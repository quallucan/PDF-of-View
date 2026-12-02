// Copyright (c) 2026 quallucan · MIT
// FE1 external driver: real WinForms + system OpenFileDialog; no product test mode or content logging.
using System;
using System.Collections.Generic;
using System.Diagnostics;
using System.IO;
using System.Runtime.InteropServices;
using System.Text;
using System.Text.RegularExpressions;
using System.Threading;
using ReadingLite;
using Row = System.Collections.Generic.Dictionary<string, object>;

static class NativeFe1Smoke
{
    delegate bool EnumProc(IntPtr h, IntPtr param);
    [DllImport("user32.dll")]
    static extern bool EnumChildWindows(IntPtr h, EnumProc fn, IntPtr param);
    [DllImport("user32.dll")]
    static extern bool EnumWindows(EnumProc fn, IntPtr param);
    [DllImport("user32.dll", CharSet = CharSet.Unicode)]
    static extern int GetClassName(IntPtr h, StringBuilder s, int n);
    [DllImport("user32.dll", EntryPoint = "SendMessageW")]
    static extern IntPtr Msg(IntPtr h, int m, IntPtr w, IntPtr l);
    [DllImport("user32.dll", EntryPoint = "SendMessageW", CharSet = CharSet.Unicode)]
    static extern IntPtr GetText(IntPtr h, int m, IntPtr w, StringBuilder l);
    [DllImport("user32.dll", EntryPoint = "SendMessageW", CharSet = CharSet.Unicode)]
    static extern IntPtr SetText(IntPtr h, int m, IntPtr w, string l);
    [DllImport("user32.dll")]
    static extern bool PostMessage(IntPtr h, int m, IntPtr w, IntPtr l);
    [DllImport("user32.dll")]
    static extern bool IsWindowEnabled(IntPtr h);
    [DllImport("user32.dll")]
    static extern bool IsWindowVisible(IntPtr h);
    [DllImport("user32.dll")]
    static extern uint GetWindowThreadProcessId(IntPtr h, out uint pid);
    [DllImport("user32.dll")]
    static extern IntPtr GetDlgItem(IntPtr h, int id);

    const int BM_CLICK = 0xF5, WM_COMMAND = 0x111, WM_LBUTTONDOWN = 0x201, WM_LBUTTONUP = 0x202;
    const int CB_GETCOUNT = 0x146;
    const int LB_GETTEXT = 0x189, LB_GETTEXTLEN = 0x18A, LB_GETCOUNT = 0x18B;
    const int LB_GETTOPINDEX = 0x18E, LB_GETITEMHEIGHT = 0x1A1;
    static readonly IntPtr zero = IntPtr.Zero;
    static Process app;
    static IntPtr window;
    static string expectedTitle;

    static string Class(IntPtr h)
    {
        var b = new StringBuilder(128);
        GetClassName(h, b, b.Capacity);
        return b.ToString().ToLowerInvariant();
    }
    static string Text(IntPtr h)
    {
        int n = (int)Msg(h, 14, zero, zero);
        if (n <= 0) return "";
        if (n > 16000000) throw new Exception("TEXT_LIMIT");
        var b = new StringBuilder(n + 1);
        GetText(h, 13, (IntPtr)b.Capacity, b);
        return b.ToString();
    }
    static IntPtr FindOn(IntPtr parent, Func<IntPtr, bool> pred)
    {
        var found = zero;
        EnumChildWindows(parent, (h, p) =>
        {
            if (!pred(h)) return true;
            found = h;
            return false;
        }, zero);
        return found;
    }
    static IntPtr Find(Func<IntPtr, bool> pred)
    {
        return FindOn(window, pred);
    }
    static bool Has(string text)
    {
        return Find(h => IsWindowVisible(h) && Text(h).Contains(text)) != zero;
    }
    static void Require(bool ok, string code)
    {
        if (!ok) throw new Exception(code);
    }
    static void Wait(string code, Func<bool> ready)
    {
        var timer = Stopwatch.StartNew();
        while (timer.ElapsedMilliseconds < 90000)
        {
            if (app.HasExited) throw new Exception("APP_EXIT");
            if (ready()) return;
            Thread.Sleep(100);
        }
        throw new Exception(code);
    }
    static void Click(string label)
    {
        IntPtr button = zero;
        Wait("BUTTON_NOT_FOUND", () =>
        {
            button = Find(h => IsWindowVisible(h) && IsWindowEnabled(h) &&
                               Class(h).Contains("button") && Text(h) == label);
            return button != zero;
        });
        PostMessage(button, BM_CLICK, zero, zero);
    }
    static IntPtr FileDialog()
    {
        var found = zero;
        EnumWindows((h, p) =>
        {
            uint pid;
            GetWindowThreadProcessId(h, out pid);
            if (pid == app.Id && h != window && IsWindowVisible(h) && Class(h) == "#32770")
            {
                found = h;
                return false;
            }
            return true;
        }, zero);
        return found;
    }
    static void ChoosePdf(string path)
    {
        Click("选择 PDF…");
        IntPtr dialog = zero;
        Wait("FILE_DIALOG_NOT_FOUND", () => (dialog = FileDialog()) != zero);
        var edit = FindOn(dialog, h => IsWindowVisible(h) && IsWindowEnabled(h) && Class(h) == "edit");
        Require(edit != zero, "FILE_NAME_EDIT_NOT_FOUND");
        SetText(edit, 12, zero, path);
        var accept = GetDlgItem(dialog, 1);
        if (accept != zero) PostMessage(accept, BM_CLICK, zero, zero);
        else PostMessage(dialog, WM_COMMAND, (IntPtr)1, zero);
        Wait("FILE_DIALOG_DID_NOT_CLOSE", () => FileDialog() == zero);
    }
    static int PageChoices()
    {
        var combo = Find(h => IsWindowVisible(h) && Class(h).Contains("combobox"));
        return combo == zero ? -1 : (int)Msg(combo, CB_GETCOUNT, zero, zero);
    }
    static void Current(string sha, int pages, int turns, string stage)
    {
        Wait(stage + "_SHA", () => Has(sha));
        if (turns >= 0)
            Wait(stage + "_TURNS", () => Has("本机读回 · " + turns + " 轮"));
        Wait(stage + "_PAGE", () => Has("—— PDF 第 " + pages + " 页 ——"));
        Wait(stage + "_CHOICES", () => PageChoices() == pages + 1);
    }
    static string CurrentVersion()
    {
        var match = Regex.Match(Text(Find(h => IsWindowVisible(h) && Text(h).Contains("PDF SHA-256"))),
                                "版本 ([0-9a-f-]{36})");
        Require(match.Success, "CURRENT_VERSION_NOT_VISIBLE");
        return match.Groups[1].Value;
    }
    static string FailureText()
    {
        string result = null;
        Find(h =>
        {
            if (!IsWindowVisible(h) || !Class(h).Contains("static")) return false;
            var text = Text(h);
            if (!text.Contains("PDF_PAGE_LIMIT")) return false;
            result = text;
            return true;
        });
        return result;
    }
    static string ItemText(IntPtr list, int index)
    {
        int n = (int)Msg(list, LB_GETTEXTLEN, (IntPtr)index, zero);
        if (n < 0 || n > 100000) throw new Exception("LIST_TEXT_LIMIT");
        var b = new StringBuilder(n + 1);
        GetText(list, LB_GETTEXT, (IntPtr)index, b);
        return b.ToString();
    }
    static IntPtr PaperWith(string sha, out int index)
    {
        IntPtr match = zero;
        int foundIndex = -1;
        string prefix = sha.Substring(0, 8);
        Find(h =>
        {
            if (!IsWindowVisible(h) || !Class(h).Contains("listbox")) return false;
            int count = (int)Msg(h, LB_GETCOUNT, zero, zero);
            for (int i = 0; i < count; i++)
                if (ItemText(h, i).Contains(prefix))
                {
                    match = h;
                    foundIndex = i;
                    return true;
                }
            return false;
        });
        index = foundIndex;
        return match;
    }
    static void SelectPaper(string sha)
    {
        int index;
        var list = PaperWith(sha, out index);
        Require(list != zero, "PAPER_NOT_IN_HISTORY");
        int top = (int)Msg(list, LB_GETTOPINDEX, zero, zero);
        int height = (int)Msg(list, LB_GETITEMHEIGHT, (IntPtr)index, zero);
        Require(height > 0, "PAPER_ITEM_HEIGHT");
        int y = (index - top) * height + height / 2, x = 12;
        var point = (IntPtr)((y << 16) | x);
        PostMessage(list, WM_LBUTTONDOWN, (IntPtr)1, point);
        PostMessage(list, WM_LBUTTONUP, zero, point);
    }
    static string Normalize(string text)
    {
        return text.Replace("\r\n", "\n").Replace("\r", "\n");
    }
    static string OriginalText(int pages)
    {
        string marker = "—— PDF 第 " + pages + " 页 ——", result = null;
        Find(h =>
        {
            if (!IsWindowVisible(h) || !Class(h).Contains("richedit")) return false;
            string text = Text(h);
            if (!text.Contains(marker)) return false;
            result = Normalize(text);
            return true;
        });
        Require(result != null, "ORIGINAL_CONTROL_NOT_FOUND");
        return result;
    }
    static string PageSection(string source, int page)
    {
        string marker = "—— PDF 第 " + page + " 页 ——";
        int start = source.IndexOf(marker, StringComparison.Ordinal);
        if (start < 0) return null;
        int next = source.IndexOf("—— PDF 第 ", start + marker.Length, StringComparison.Ordinal);
        return source.Substring(start, (next < 0 ? source.Length : next) - start);
    }
    static bool BlockMatches(string source, int page, string block, string expected)
    {
        if (String.IsNullOrEmpty(expected)) return false;
        string section = PageSection(source, page);
        return section != null && section.Contains(block + "  " + Normalize(expected));
    }
    static void VerifyOriginal(string root, string sha, string original, string requiredBlock,
                               out string blockId, out int page)
    {
        blockId = "";
        page = 0;
        using (var host = new HostPipe(root))
        {
            var list = (object[])host.Call(new { op = "list" }).GetAwaiter().GetResult();
            string version = null;
            foreach (Row row in list)
                if (Convert.ToString(row["sha"]) == sha) version = Convert.ToString(row["version"]);
            Require(version != null, "HOST_VERSION_NOT_FOUND");
            var view = (Row)host.Call(new { op = "open", version = version }).GetAwaiter().GetResult();
            Require(Convert.ToString(view["sha"]) == sha && Convert.ToInt32(view["turnCount"]) == 0,
                    "HOST_SOURCE_IDENTITY");
            Row selected = null;
            foreach (Row block in (object[])view["blocks"])
            {
                bool normal = Convert.ToString(block["textQuality"]) == "clean" &&
                              Convert.ToBoolean(block["quoteEligible"]) &&
                              !String.IsNullOrWhiteSpace(Convert.ToString(block["text"]));
                if (!normal) continue;
                if (requiredBlock != null && Convert.ToString(block["block"]) != requiredBlock) continue;
                selected = block;
                break;
            }
            Require(selected != null, "HOST_NORMAL_BLOCK_NOT_FOUND");
            blockId = Convert.ToString(selected["block"]);
            page = Convert.ToInt32(selected["page"]);
            string expected = Convert.ToString(selected["text"]);
            Require(BlockMatches(original, page, blockId, expected), "WINDOW_HOST_TEXT_MISMATCH");
            Require(!BlockMatches(original, page, blockId + "_WRONG", expected),
                    "WRONG_BLOCK_NEGATIVE_CONTROL");
            Require(!BlockMatches(original, page, blockId, ""), "EMPTY_TEXT_NEGATIVE_CONTROL");
        }
    }
    static void Open(string exe)
    {
        var info = new ProcessStartInfo(exe) {
            WorkingDirectory = Path.GetDirectoryName(exe), UseShellExecute = false
        };
        info.EnvironmentVariables["PATH"] = "";
        app = Process.Start(info);
        Wait("MAIN_WINDOW_NOT_FOUND", () =>
        {
            app.Refresh();
            window = app.MainWindowHandle;
            return window != zero;
        });
        Require(Text(window).StartsWith(expectedTitle), "PRODUCT_BRANDING");
    }
    static void Close()
    {
        bool sent = app.CloseMainWindow();
        Require(sent && app.WaitForExit(8000), "WINDOW_DID_NOT_CLOSE");
        Require(app.ExitCode == 0, "APP_EXIT_CODE");
        app.Dispose();
        app = null;
    }
    static int Main(string[] args)
    {
        Console.OutputEncoding = new UTF8Encoding(false);
        try
        {
            Require(args.Length == 5, "FE1_ARGS");
            expectedTitle = args[4];
            Require(expectedTitle == "Reading Lite" || expectedTitle == "PDF-of-View", "FE1_TITLE_ARGS");
            const string demoSha = "8b3c49197a7de1240b2cbde26bf74ee524b34587bfb90f97d34df2bb5db736b9";
            const string quote = "The reported benchmark duration was 2.0 s under Condition R.";
            var problems = new List<string>();
            Open(args[0]);
            Wait("EMPTY_LIBRARY", () => Has("测试库为空"));
            Click("导入演示 PDF");
            Wait("DEMO_IMPORT", () => Has(demoSha) && Has(quote));
            Click("生成阅读卡");
            Wait("DEMO_CARD", () => Has("作者主张：" + quote) && Has("回答已保存"));

            ChoosePdf(args[1]);
            Current("72431d26489450db993513a92320d0f73180b66c9e155ea7efc8e140bb834ba3", 9, 0, "NORMAL");
            string normalOriginal = OriginalText(9);
            Require(!Has("作者主张：" + quote), "DEMO_HISTORY_LEAK_NORMAL");

            ChoosePdf(args[2]);
            Current("aeff0ccc3e091dbbbb074ada8ff3618db7047facd8a6e189071eb19a280b898a", 55, 0, "TARGET");
            Require(!Has("作者主张：" + quote), "DEMO_HISTORY_LEAK_TARGET");
            Require(Has("b809"), "NORMAL_TARGET_TEXT_NOT_VISIBLE");
            string targetOriginal = OriginalText(55);
            if (!Has("b770  [局部文本异常：") || !Has("不供精确引用"))
                problems.Add("DEGRADED_MARKER_MISSING");
            string targetVersion = CurrentVersion();

            ChoosePdf(args[3]);
            Wait("OVER_LIMIT_REASON_NOT_VISIBLE", () => FailureText() != null);
            string failure = FailureText();
            if (!failure.Contains(Path.GetFileName(args[3])) || !failure.Contains("导入") ||
                !failure.Contains("解析") || !failure.Contains("当前文章：") ||
                !failure.Contains(targetVersion))
                problems.Add("IMPORT_FAILURE_DETAIL_MISSING");
            Current("aeff0ccc3e091dbbbb074ada8ff3618db7047facd8a6e189071eb19a280b898a", 55, -1, "FAILED_TARGET");
            Thread.Sleep(1200);
            Require(FailureText() == failure, "IMPORT_FAILURE_NOT_PERSISTENT");

            Close();
            Open(args[0]);
            int targetIndex = -1;
            IntPtr paperList = zero;
            Wait("REOPEN_TARGET_NOT_LISTED", () =>
            {
                paperList = PaperWith("aeff0ccc3e091dbbbb074ada8ff3618db7047facd8a6e189071eb19a280b898a",
                                      out targetIndex);
                return paperList != zero;
            });
            int reopenedCount = (int)Msg(paperList, LB_GETCOUNT, zero, zero);
            Require(reopenedCount == 3, "REOPEN_HISTORY_COUNT_" + reopenedCount);
            SelectPaper("aeff0ccc3e091dbbbb074ada8ff3618db7047facd8a6e189071eb19a280b898a");
            Current("aeff0ccc3e091dbbbb074ada8ff3618db7047facd8a6e189071eb19a280b898a", 55, 0, "REOPEN_TARGET");
            if (!Has("b770  [局部文本异常：")) problems.Add("REOPEN_DEGRADED_MARKER_MISSING");
            SelectPaper("72431d26489450db993513a92320d0f73180b66c9e155ea7efc8e140bb834ba3");
            Current("72431d26489450db993513a92320d0f73180b66c9e155ea7efc8e140bb834ba3", 9, 0, "REOPEN_NORMAL");
            SelectPaper("aeff0ccc3e091dbbbb074ada8ff3618db7047facd8a6e189071eb19a280b898a");
            Current("aeff0ccc3e091dbbbb074ada8ff3618db7047facd8a6e189071eb19a280b898a", 55, 0, "REOPEN_TARGET_FINAL");
            Close();

            string normalBlock, targetBlock;
            int normalPage, targetPage;
            VerifyOriginal(Path.GetDirectoryName(args[0]),
                           "72431d26489450db993513a92320d0f73180b66c9e155ea7efc8e140bb834ba3",
                           normalOriginal, null, out normalBlock, out normalPage);
            VerifyOriginal(Path.GetDirectoryName(args[0]),
                           "aeff0ccc3e091dbbbb074ada8ff3618db7047facd8a6e189071eb19a280b898a",
                           targetOriginal, "b809", out targetBlock, out targetPage);
            Console.WriteLine("CONTENT_MATCH N " + normalBlock + " page " + normalPage +
                              "; A " + targetBlock + " page " + targetPage +
                              "; wrong-block/empty controls rejected");

            if (problems.Count > 0)
            {
                Console.WriteLine("FE1_RED " + String.Join(",", problems.ToArray()));
                return 1;
            }
            Console.WriteLine("PASS FE1 real WinForms/OpenFileDialog; demo->N(9p)->A(55p); " +
                              "A/L isolation; local degradation; persistent failure; reopen/list selection; zero sample turns");
            return 0;
        }
        catch (Exception e)
        {
            Console.Error.WriteLine(Regex.IsMatch(e.Message, "^[A-Z0-9_,-]+$") ? e.Message : "FE1_SMOKE_FAILED");
            return 1;
        }
        finally
        {
            if (app != null && !app.HasExited)
            {
                app.CloseMainWindow();
                if (!app.WaitForExit(4000)) app.Kill();
            }
        }
    }
}
