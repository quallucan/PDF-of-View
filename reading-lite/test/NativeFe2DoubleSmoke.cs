// Copyright (c) 2026 quallucan · MIT
// Isolated FE2 native double-click reproduction on one fresh no-text library.
using System;
using System.Diagnostics;
using System.IO;
using System.Linq;
using System.Runtime.InteropServices;
using System.Text;
using System.Text.RegularExpressions;
using System.Threading;
using ReadingLite;
using Row = System.Collections.Generic.Dictionary<string, object>;

static class NativeFe2DoubleSmoke
{
    delegate bool EnumProc(IntPtr h, IntPtr param);
    [DllImport("user32.dll")] static extern bool EnumChildWindows(IntPtr h, EnumProc fn, IntPtr param);
    [DllImport("user32.dll")] static extern bool EnumWindows(EnumProc fn, IntPtr param);
    [DllImport("user32.dll", CharSet = CharSet.Unicode)] static extern int GetClassName(IntPtr h, StringBuilder s, int n);
    [DllImport("user32.dll", EntryPoint = "SendMessageW")] static extern IntPtr Msg(IntPtr h, int m, IntPtr w, IntPtr l);
    [DllImport("user32.dll", EntryPoint = "SendMessageW", CharSet = CharSet.Unicode)] static extern IntPtr GetText(IntPtr h, int m, IntPtr w, StringBuilder l);
    [DllImport("user32.dll", EntryPoint = "SendMessageW", CharSet = CharSet.Unicode)] static extern IntPtr SetText(IntPtr h, int m, IntPtr w, string l);
    [DllImport("user32.dll")] static extern bool PostMessage(IntPtr h, int m, IntPtr w, IntPtr l);
    [DllImport("user32.dll")] static extern bool IsWindowEnabled(IntPtr h);
    [DllImport("user32.dll")] static extern bool IsWindowVisible(IntPtr h);
    [DllImport("user32.dll")] static extern uint GetWindowThreadProcessId(IntPtr h, out uint pid);
    [DllImport("user32.dll")] static extern IntPtr GetDlgItem(IntPtr h, int id);
    [DllImport("user32.dll")] static extern IntPtr GetParent(IntPtr h);
    [DllImport("user32.dll")] static extern int GetDoubleClickTime();
    [DllImport("kernel32.dll")] static extern IntPtr OpenThread(uint access, bool inherit, uint id);
    [DllImport("kernel32.dll")] static extern uint SuspendThread(IntPtr thread);
    [DllImport("kernel32.dll")] static extern uint ResumeThread(IntPtr thread);
    [DllImport("kernel32.dll")] static extern bool CloseHandle(IntPtr handle);
    const int BM_CLICK = 0xF5, WM_COMMAND = 0x111;
    const string RetryLabel = "再试一次（新轮次）";
    const string NoTextSha = "9fba194c7e3e715d909fe107310ba283f264713a124d120a01ecd3230637e57b";
    static readonly IntPtr zero = IntPtr.Zero;
    static Process app;
    static IntPtr window;
    static string Class(IntPtr h) { var b = new StringBuilder(128); GetClassName(h, b, b.Capacity); return b.ToString().ToLowerInvariant(); }
    static string Text(IntPtr h)
    {
        int n = (int)Msg(h, 14, zero, zero); if (n <= 0) return "";
        var b = new StringBuilder(n + 1); GetText(h, 13, (IntPtr)b.Capacity, b); return b.ToString();
    }
    static IntPtr FindOn(IntPtr parent, Func<IntPtr, bool> pred)
    {
        var found = zero; EnumChildWindows(parent, (h, p) => { if (!pred(h)) return true; found = h; return false; }, zero); return found;
    }
    static IntPtr Find(Func<IntPtr, bool> pred) { return FindOn(window, pred); }
    static bool Has(string text) { return Find(h => IsWindowVisible(h) && Text(h).Contains(text)) != zero; }
    static void Require(bool ok, string code) { if (!ok) throw new Exception(code); }
    static void Wait(string code, Func<bool> ready)
    {
        var timer = Stopwatch.StartNew();
        while (timer.ElapsedMilliseconds < 90000)
        {
            if (app.HasExited) throw new Exception("APP_EXIT");
            if (ready()) return;
            Thread.Sleep(50);
        }
        throw new Exception(code);
    }
    static IntPtr Button(string label) { return Find(h => IsWindowVisible(h) && Class(h).Contains("button") && Text(h) == label); }
    static void Click(string label)
    {
        IntPtr b = zero; Wait("BUTTON_NOT_FOUND", () => (b = Button(label)) != zero && IsWindowEnabled(b)); PostMessage(b, BM_CLICK, zero, zero);
    }
    static IntPtr FileDialog()
    {
        var found = zero;
        EnumWindows((h, p) => { uint pid; GetWindowThreadProcessId(h, out pid);
            if (pid == app.Id && h != window && IsWindowVisible(h) && Class(h) == "#32770") { found = h; return false; } return true; }, zero);
        return found;
    }
    static void ChoosePdf(string path)
    {
        Click("选择 PDF…"); IntPtr dialog = zero; Wait("FILE_DIALOG_NOT_FOUND", () => (dialog = FileDialog()) != zero);
        var edit = FindOn(dialog, h => IsWindowVisible(h) && IsWindowEnabled(h) && Class(h) == "edit");
        Require(edit != zero, "FILE_NAME_EDIT_NOT_FOUND"); SetText(edit, 12, zero, path);
        var accept = GetDlgItem(dialog, 1);
        if (accept != zero) PostMessage(accept, BM_CLICK, zero, zero); else PostMessage(dialog, WM_COMMAND, (IntPtr)1, zero);
        Wait("FILE_DIALOG_DID_NOT_CLOSE", () => FileDialog() == zero);
    }
    static void RetryAndWaitCycle()
    {
        var retry = Button(RetryLabel); Require(retry != zero && IsWindowEnabled(retry), "RETRY_NOT_AVAILABLE");
        PostMessage(retry, BM_CLICK, zero, zero); var timer = Stopwatch.StartNew(); bool started = false;
        while (timer.ElapsedMilliseconds < 10000)
        {
            if (!IsWindowEnabled(retry)) started = true;
            if (started && IsWindowVisible(retry) && IsWindowEnabled(retry)) return;
            Thread.Sleep(1);
        }
        throw new Exception("RETRY_CYCLE_NOT_OBSERVED");
    }
    static void Open(string exe)
    {
        var info = new ProcessStartInfo(exe) { WorkingDirectory = Path.GetDirectoryName(exe), UseShellExecute = false };
        info.EnvironmentVariables["PATH"] = ""; app = Process.Start(info);
        app.PriorityClass = ProcessPriorityClass.RealTime;
        Wait("MAIN_WINDOW_NOT_FOUND", () => { app.Refresh(); window = app.MainWindowHandle; return window != zero; });
        Require(Text(window).StartsWith("PDF-of-View"), "PRODUCT_BRANDING");
    }
    static void Close()
    {
        Require(app.CloseMainWindow() && app.WaitForExit(8000), "WINDOW_DID_NOT_CLOSE");
        Require(app.ExitCode == 0, "APP_EXIT_CODE"); app.Dispose(); app = null;
    }
    static int Main(string[] args)
    {
        Console.OutputEncoding = new UTF8Encoding(false);
        try
        {
            Require(args.Length == 3 && (args[2] == "normal" || args[2] == "delayed"), "DOUBLE_ARGS"); Open(args[0]); Wait("EMPTY_LIBRARY", () => Has("测试库为空"));
            ChoosePdf(args[1]); Wait("NO_TEXT_IMPORT", () => Has(NoTextSha) && Has("没有可用文本层，不启用 OCR"));
            Click("生成阅读卡"); Wait("INITIAL_FAILURE", () => Button(RetryLabel) != zero && IsWindowEnabled(Button(RetryLabel)));
            RetryAndWaitCycle(); // Separate single-click positive: exactly one additional turn.
            Thread.Sleep(2000);
            var retry = Button(RetryLabel); Require(retry != zero && IsWindowEnabled(retry), "RETRY_NOT_AVAILABLE");
            int threshold = GetDoubleClickTime(); Require(286 < threshold, "DOUBLECLICK_THRESHOLD");
            var clickTimer = Stopwatch.StartNew();
            IntPtr actions = GetParent(Button("设置 / 数据…"));
            Require(actions != zero, "DOUBLE_ACTIONS_HANDLE");
            bool sawDisabled = false, sawReenabled = false;
            long firstPost = Stopwatch.GetTimestamp();
            Require(PostMessage(retry, BM_CLICK, zero, zero), "DOUBLE_FIRST_POST_FAILED");
            var transitionTimer = Stopwatch.StartNew();
            while (transitionTimer.ElapsedMilliseconds < threshold)
            {
                if (!IsWindowEnabled(actions)) sawDisabled = true;
                else if (sawDisabled) { sawReenabled = true; break; }
                Thread.SpinWait(100);
            }
            Console.WriteLine("DOUBLE_ACTIONS disabled=" + sawDisabled + " reenabled=" + sawReenabled + " current=" + IsWindowEnabled(actions));
            Require(sawDisabled && sawReenabled, "DOUBLE_ACTIONS_TRANSITION");
            long secondPost = Stopwatch.GetTimestamp();
            double postInterval = (secondPost - firstPost) * 1000.0 / Stopwatch.Frequency;
            Console.WriteLine("DOUBLE_TIMING postMs=" + ((int)postInterval));
            Require(postInterval < threshold, "DOUBLE_POST_INTERVAL");
            if (args[2] == "delayed")
            {
                uint pid, threadId = GetWindowThreadProcessId(window, out pid);
                IntPtr thread = OpenThread(0x0002, false, threadId);
                Require(thread != zero && SuspendThread(thread) != UInt32.MaxValue, "DOUBLE_SUSPEND_FAILED");
                try
                {
                    secondPost = Stopwatch.GetTimestamp();
                    postInterval = (secondPost - firstPost) * 1000.0 / Stopwatch.Frequency;
                    Require(postInterval < threshold, "DOUBLE_POST_INTERVAL");
                    Require(PostMessage(retry, BM_CLICK, zero, zero), "DOUBLE_POST_FAILED");
                    Thread.Sleep(600); // Force processing after the threshold while the post was inside it.
                }
                finally
                {
                    ResumeThread(thread);
                    CloseHandle(thread);
                }
            }
            else
            {
                secondPost = Stopwatch.GetTimestamp();
                postInterval = (secondPost - firstPost) * 1000.0 / Stopwatch.Frequency;
                Require(postInterval < threshold, "DOUBLE_POST_INTERVAL");
                Require(PostMessage(retry, BM_CLICK, zero, zero), "DOUBLE_POST_FAILED");
            }
            long secondReturn = Stopwatch.GetTimestamp();
            Thread.Sleep(1000); Close();
            using (var host = new HostPipe(Path.GetDirectoryName(args[0])))
            {
                var list = (object[])host.Call(new { op = "list" }).GetAwaiter().GetResult();
                string version = null; foreach (Row row in list) if (Convert.ToString(row["sha"]) == NoTextSha) version = Convert.ToString(row["version"]);
                Require(version != null, "HOST_VERSION_NOT_FOUND");
                var view = (Row)host.Call(new { op = "open", version = version, includeBlocks = false }).GetAwaiter().GetResult();
                var turns = ((object[])view["turns"]).Cast<Row>().ToArray();
                Require(turns.All(t => Convert.ToString(t["state"]) == "failed" && Convert.ToString(t["reason"]) == "NO_EXTRACTABLE_TEXT") &&
                        turns.Select(t => Convert.ToString(t["id"])).Distinct().Count() == turns.Length, "DOUBLE_TURN_CONTENT");
                Console.WriteLine("BUTTON_DOUBLECLICK postInterval=" + ((int)postInterval).ToString() + " ms returnInterval=" + ((int)((secondReturn-firstPost)*1000.0/Stopwatch.Frequency)).ToString() + " ms / threshold " + threshold + " ms; mode=" + args[2] + "; turns=" + turns.Length);
                if (turns.Length == 4) { Console.WriteLine("FE2_DOUBLE_RED RETRY_DOUBLECLICK_DUPLICATE"); return 1; }
                Require(turns.Length == 3, "DOUBLE_TURN_COUNT_" + turns.Length);
            }
            Console.WriteLine("PASS FE2 native retry double-click: initial + single + one double-click retry = 3 distinct failed turns");
            return 0;
        }
        catch (Exception e) { Console.Error.WriteLine(Regex.IsMatch(e.Message, "^[A-Z0-9_,-]+$") ? e.Message : "DOUBLE_SMOKE_FAILED"); return 1; }
        finally { if (app != null && !app.HasExited) { app.CloseMainWindow(); if (!app.WaitForExit(4000)) app.Kill(); } }
    }
}
