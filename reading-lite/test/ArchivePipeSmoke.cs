// Copyright (c) 2026 quallucan · MIT
// Uses the existing WinForms HostPipe class without starting a window or using a real provider.
using System;
using System.IO;
using System.Linq;
using System.Threading.Tasks;
using Row = System.Collections.Generic.Dictionary<string, object>;

namespace ReadingLite
{
static class ArchivePipeSmoke
{
    static void Require(bool ok, string code)
    {
        if (!ok) throw new Exception(code);
    }
    static bool Code(string text)
    {
        return System.Text.RegularExpressions.Regex.IsMatch(text ?? "", "^[A-Z][A-Z0-9_]{1,63}$");
    }
    static void CopyPackage(string from, string into)
    {
        // Only the trusted installed app directory in a harness-owned temporary root, not its sibling library.
        Directory.CreateDirectory(into);
        foreach (string src in Directory.EnumerateFiles(from))
            File.Copy(src, Path.Combine(into, Path.GetFileName(src)), false);
        foreach (string src in Directory.EnumerateDirectories(from))
            CopyPackage(src, Path.Combine(into, Path.GetFileName(src)));
    }
    static async Task Run(string pkg, string archive, string parent)
    {
        string version, sha, archiveId, restoredDir;
        string cardId = Guid.NewGuid().ToString(), askId = Guid.NewGuid().ToString();
        const string quote = "The reported benchmark duration was 2.0 s under Condition R.";
        const string prompt = "只查阅附带的自造示例？";
        using (var source = new HostPipe(pkg))
        {
            Require(((object[])await source.Call(new { op = "list" })).Length == 0, "PIPE_NOT_EMPTY");
            version = (string)await source.Call(new { op = "import", path = Path.Combine(pkg, "sample", "conference-review.pdf") });
            var card = (Row)await source.Call(new { op = "send", id = cardId, version = version, action = "card", page = 1 });
            var ask = (Row)await source.Call(new { op = "send", id = askId, version = version, action = "ask", page = 1, question = prompt });
            Require((string)card["state"] == "ok" && (string)ask["state"] == "ok", "PIPE_FIXED_REPLIES");
            var hit = (Row)await source.Call(new { op = "locate", version = version, turn = cardId, e = "e1" });
            sha = (string)hit["sha"];
            Require((string)hit["quote"] == quote && (string)hit["block"] == "b4", "PIPE_LIVE_QUOTE");
            var exported = (Row)await source.Call(new { op = "archiveExport", path = archive });
            archiveId = (string)exported["archiveId"];
            Require((int)exported["schemaVersion"] == 1 && (int)exported["turns"] == 2 &&
                    (int)exported["sources"] == 1 && (int)exported["objects"] == 2, "PIPE_EXPORT_SHAPE");
            try
            {
                await source.Call(new { op = "archiveExport", path = archive });
                throw new Exception("PIPE_ALLOW_OVERWRITE");
            }
            catch (IOException e)
            {
                Require(e.Message == "ARCHIVE_EXISTS", "PIPE_ERROR_SHAPE");
            }
            var restored = (Row)await source.Call(new { op = "archiveRestore", path = archive, into = parent });
            restoredDir = (string)restored["directory"];
            Require((string)restored["archiveId"] == archiveId &&
                    System.Text.RegularExpressions.Regex.IsMatch(restoredDir, "^reading-lite-restored-[A-Za-z0-9]+$"), "PIPE_RESTORE_SHAPE");
        }
        string restoredPkg = Path.Combine(parent, restoredDir, "ReadingLite");
        CopyPackage(pkg, restoredPkg);
        using (var restored = new HostPipe(restoredPkg))
        {
            var opened = (Row)await restored.Call(new { op = "open", version = version });
            var turnIds = ((object[])opened["turns"]).Select(t => (string)((Row)t)["id"]);
            Require(turnIds.SequenceEqual(new[] { cardId, askId }) && (string)opened["sha"] == sha &&
                    ((string)opened["chat"]).Contains(prompt), "PIPE_RESTORED_HISTORY");
            var hit = (Row)await restored.Call(new { op = "locate", version = version, turn = cardId, e = "e1" });
            Require((string)hit["quote"] == quote && (int)hit["page"] == 1 && (string)hit["block"] == "b4", "PIPE_RESTORED_QUOTE");
        }
        Console.WriteLine("PASS actual HostPipe Unicode JSON; demo only; archived 1 source / 2 turns; fresh Host retained quote b4/page 1");
    }
    static int Main(string[] args)
    {
        try
        {
            Require(args.Length == 3, "PIPE_ARGS");
            Run(args[0], args[1], args[2]).GetAwaiter().GetResult();
            return 0;
        }
        catch (Exception error)
        {
            Console.Error.WriteLine(Code(error.Message) ? error.Message : "PIPE_SMOKE_FAILED");
            return 1;
        }
    }
}
}
