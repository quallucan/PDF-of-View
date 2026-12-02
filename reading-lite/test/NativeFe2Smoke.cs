// Copyright (c) 2026 quallucan · MIT
// FE2 external driver: actual candidate EXE, real controls/dialogs, deterministic local demo only.
using System;
using System.Collections.Generic;
using System.Diagnostics;
using System.IO;
using System.Linq;
using System.Runtime.InteropServices;
using System.Text;
using System.Text.RegularExpressions;
using System.Threading;
using ReadingLite;
using Row = System.Collections.Generic.Dictionary<string, object>;

static class NativeFe2Smoke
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

    const int BM_CLICK = 0xF5, WM_COMMAND = 0x111, WM_LBUTTONDOWN = 0x201, WM_LBUTTONUP = 0x202;
    const int CB_GETCOUNT = 0x146, CB_GETCURSEL = 0x147, CB_SETCURSEL = 0x14E;
    const int LB_GETTEXT = 0x189, LB_GETTEXTLEN = 0x18A, LB_GETCOUNT = 0x18B;
    const int LB_GETTOPINDEX = 0x18E, LB_GETITEMHEIGHT = 0x1A1;
    const string DemoSha = "8b3c49197a7de1240b2cbde26bf74ee524b34587bfb90f97d34df2bb5db736b9";
    const string NormalSha = "72431d26489450db993513a92320d0f73180b66c9e155ea7efc8e140bb834ba3";
    const string TargetSha = "aeff0ccc3e091dbbbb074ada8ff3618db7047facd8a6e189071eb19a280b898a";
    const string NoTextSha = "9fba194c7e3e715d909fe107310ba283f264713a124d120a01ecd3230637e57b";
    const string MixedSha = "a14c287fdec85c6f716c2e8580031ce907db0f8b7a628a91aaa56c406d36ca84";
    const string DisplaySha = "f6550e9e3393ee3f509d9db6d6bc7697732101e2170d6585a26a3c33ea0e9277";
    const string Quote = "The reported benchmark duration was 2.0 s under Condition R.";
    const string RetryLabel = "再试一次（新轮次）";
    static readonly IntPtr zero = IntPtr.Zero;
    static Process app;
    static IntPtr window;

    static string Class(IntPtr h)
    {
        var b = new StringBuilder(128); GetClassName(h, b, b.Capacity); return b.ToString().ToLowerInvariant();
    }
    static string Text(IntPtr h)
    {
        int n = (int)Msg(h, 14, zero, zero);
        if (n <= 0) return "";
        if (n > 16000000) throw new Exception("TEXT_LIMIT");
        var b = new StringBuilder(n + 1); GetText(h, 13, (IntPtr)b.Capacity, b); return b.ToString();
    }
    static IntPtr FindOn(IntPtr parent, Func<IntPtr, bool> pred)
    {
        var found = zero;
        EnumChildWindows(parent, (h, p) => { if (!pred(h)) return true; found = h; return false; }, zero);
        return found;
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
            Thread.Sleep(75);
        }
        throw new Exception(code);
    }
    static IntPtr Button(string label)
    {
        return Find(h => IsWindowVisible(h) && Class(h).Contains("button") && Text(h) == label);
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
    static string StatusText()
    {
        string result = null;
        Find(h =>
        {
            if (!IsWindowVisible(h) || !Class(h).Contains("static")) return false;
            string t = Text(h);
            bool status = t.StartsWith("本机读回") || t.StartsWith("未生成：") || t.StartsWith("回答已保存") ||
                          t.StartsWith("Pi 单次") || t.StartsWith("未提取：") || t.StartsWith("节选不足：") ||
                          t.StartsWith("演示边界：") || t.StartsWith("已取消本轮") || t.StartsWith("正在取消") ||
                          t.StartsWith("PDF 第 ") || t.StartsWith("操作未完成：");
            if (!status) return false;
            result = t;
            return true;
        });
        return result;
    }
    static void WaitStatus(string code, params string[] fragments)
    {
        Wait(code, () =>
        {
            string status = StatusText();
            return status != null && fragments.Any(status.Contains);
        });
    }
    static IntPtr FileDialog()
    {
        var found = zero;
        EnumWindows((h, p) =>
        {
            uint pid; GetWindowThreadProcessId(h, out pid);
            if (pid == app.Id && h != window && IsWindowVisible(h) && Class(h) == "#32770")
            { found = h; return false; }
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
    static void SelectScope(int page)
    {
        var combo = Find(h => IsWindowVisible(h) && IsWindowEnabled(h) && Class(h).Contains("combobox"));
        Require(combo != zero && (int)Msg(combo, CB_GETCOUNT, zero, zero) > page, "SCOPE_NOT_AVAILABLE");
        Msg(combo, CB_SETCURSEL, (IntPtr)page, zero);
        Require((int)Msg(combo, CB_GETCURSEL, zero, zero) == page, "SCOPE_SELECTION");
    }
    static int ScopeIndex()
    {
        var combo = Find(h => IsWindowVisible(h) && Class(h).Contains("combobox"));
        Require(combo != zero, "SCOPE_NOT_AVAILABLE");
        return (int)Msg(combo, CB_GETCURSEL, zero, zero);
    }
    static void RetryAndWaitCycle()
    {
        var retry = Button(RetryLabel);
        Require(retry != zero && IsWindowEnabled(retry), "RETRY_NOT_AVAILABLE");
        PostMessage(retry, BM_CLICK, zero, zero);
        var timer = Stopwatch.StartNew();
        bool started = false;
        while (timer.ElapsedMilliseconds < 10000)
        {
            if (app.HasExited) throw new Exception("APP_EXIT");
            if (!IsWindowEnabled(retry)) started = true;
            if (started && (!IsWindowVisible(retry) || IsWindowEnabled(retry))) return;
            Thread.Sleep(1);
        }
        throw new Exception("RETRY_CYCLE_NOT_OBSERVED");
    }
    static void Current(string sha, int pages, string stage)
    {
        Wait(stage + "_SHA", () => Has(sha));
        Wait(stage + "_PAGE", () => Has("—— PDF 第 " + pages + " 页 ——"));
        Wait(stage + "_CHOICES", () => PageChoices() == pages + 1);
    }
    static void SetQuestion(string question)
    {
        var edit = Find(h => IsWindowVisible(h) && IsWindowEnabled(h) && Class(h).Contains(".edit."));
        Require(edit != zero, "QUESTION_BOX_NOT_FOUND");
        SetText(edit, 12, zero, question);
    }
    static void CheckQuote()
    {
        Click("定位选中引文 → 原文");
        Wait("EXACT_QUOTE_SELECTION", () => Find(h =>
        {
            if (!Class(h).Contains("richedit") || !IsWindowVisible(h)) return false;
            var word = (int)Msg(h, 0xB0, zero, zero);
            int a = word & 65535, b = (word >> 16) & 65535;
            var text = Text(h).Replace("\r\n", "\n");
            return b > a && b <= text.Length && text.Substring(a, b - a) == Quote;
        }) != zero && Has("PDF 第 1 页 · b4"));
    }
    static void CancelGeneration()
    {
        var generate = Button("生成阅读卡");
        var cancel = Button("取消本轮");
        Require(generate != zero && cancel != zero, "CANCEL_CONTROLS_MISSING");
        PostMessage(generate, BM_CLICK, zero, zero);
        var timer = Stopwatch.StartNew();
        bool started = false;
        while (timer.ElapsedMilliseconds < 5000)
        {
            if (app.HasExited) throw new Exception("APP_EXIT");
            if (IsWindowEnabled(cancel))
            {
                PostMessage(cancel, BM_CLICK, zero, zero);
                return;
            }
            if (!IsWindowEnabled(generate)) started = true;
            else if (started) throw new Exception("CANCEL_CONTROL_RACE");
            Thread.Sleep(1);
        }
        throw new Exception("CANCEL_CONTROL_RACE");
    }
    static string ItemText(IntPtr list, int index)
    {
        int n = (int)Msg(list, LB_GETTEXTLEN, (IntPtr)index, zero);
        if (n < 0 || n > 100000) throw new Exception("LIST_TEXT_LIMIT");
        var b = new StringBuilder(n + 1); GetText(list, LB_GETTEXT, (IntPtr)index, b); return b.ToString();
    }
    static IntPtr PaperWith(string sha, out int index)
    {
        IntPtr match = zero; int found = -1; string prefix = sha.Substring(0, 8);
        Find(h =>
        {
            if (!IsWindowVisible(h) || !Class(h).Contains("listbox")) return false;
            int count = (int)Msg(h, LB_GETCOUNT, zero, zero);
            for (int i = 0; i < count; i++) if (ItemText(h, i).Contains(prefix))
            { match = h; found = i; return true; }
            return false;
        });
        index = found; return match;
    }
    static void SelectPaper(string sha)
    {
        int index; var list = PaperWith(sha, out index);
        Require(list != zero, "PAPER_NOT_IN_HISTORY");
        Wait("PAPER_LIST_DISABLED", () => IsWindowEnabled(list));
        int top = (int)Msg(list, LB_GETTOPINDEX, zero, zero);
        int height = (int)Msg(list, LB_GETITEMHEIGHT, (IntPtr)index, zero);
        Require(height > 0, "PAPER_ITEM_HEIGHT");
        int y = (index - top) * height + height / 2, x = 12;
        var point = (IntPtr)((y << 16) | x);
        PostMessage(list, WM_LBUTTONDOWN, (IntPtr)1, point);
        PostMessage(list, WM_LBUTTONUP, zero, point);
    }
    static int VisibleTurnCount()
    {
        string status = StatusText();
        var match = Regex.Match(status ?? "", "本机读回 · (\\d+) 轮");
        Require(match.Success, "TURN_COUNT_NOT_VISIBLE");
        return int.Parse(match.Groups[1].Value);
    }
    static void ShowChat()
    {
        var tabs = Find(h => IsWindowVisible(h) && Class(h).Contains("systabcontrol"));
        Require(tabs != zero, "TABS_NOT_FOUND");
        PostMessage(tabs, 0x100, (IntPtr)0x27, zero);
        PostMessage(tabs, 0x101, (IntPtr)0x27, zero);
    }
    static void Open(string exe)
    {
        var info = new ProcessStartInfo(exe) { WorkingDirectory = Path.GetDirectoryName(exe), UseShellExecute = false };
        info.EnvironmentVariables["PATH"] = "";
        app = Process.Start(info);
        Wait("MAIN_WINDOW_NOT_FOUND", () => { app.Refresh(); window = app.MainWindowHandle; return window != zero; });
        Require(Text(window).StartsWith("PDF-of-View"), "PRODUCT_BRANDING");
    }
    static void Close()
    {
        bool sent = app.CloseMainWindow();
        Require(sent && app.WaitForExit(8000), "WINDOW_DID_NOT_CLOSE");
        Require(app.ExitCode == 0, "APP_EXIT_CODE");
        app.Dispose(); app = null;
    }
    static Row OpenHostSource(HostPipe host, string sha)
    {
        var list = (object[])host.Call(new { op = "list" }).GetAwaiter().GetResult();
        string version = null;
        foreach (Row row in list) if (Convert.ToString(row["sha"]) == sha) version = Convert.ToString(row["version"]);
        Require(version != null, "HOST_VERSION_NOT_FOUND");
        var view = (Row)host.Call(new { op = "open", version = version, includeBlocks = false }).GetAwaiter().GetResult();
        Require(Convert.ToString(view["sha"]) == sha, "HOST_SOURCE_IDENTITY");
        return view;
    }
    static void VerifyHost(string root, int demoTurns, List<string> problems, bool noTextRetryExercised)
    {
        using (var host = new HostPipe(root))
        {
            var demo = OpenHostSource(host, DemoSha);
            var turns = ((object[])demo["turns"]).Cast<Row>().ToArray();
            Require(turns.Length == demoTurns, "REOPEN_BACKGROUND_TURN");
            Require(turns.Count(t => Convert.ToString(t["state"]) == "cancelled") == 1,
                    "CANCELLED_TURN_COUNT");
            Row cancelled = turns[turns.Length - 2], retried = turns[turns.Length - 1];
            Require(Convert.ToString(cancelled["state"]) == "cancelled" &&
                    Convert.ToString(cancelled["reason"]) == "CANCELLED" &&
                    Convert.ToString(retried["state"]) == "ok" &&
                    Convert.ToString(cancelled["id"]) != Convert.ToString(retried["id"]),
                    "EXPLICIT_NEW_TURN_RETRY");
            int expectedScopeFailures = problems.Contains("RETRY_RESTORED_OLD_SCOPE") ? 2 : 1;
            Require(turns.Count(t => Convert.ToString(t["reason"]) == "SCOPE_TOO_LARGE") == expectedScopeFailures,
                    "RETRY_SCOPE_TURN_COUNT");
            var pointCard = turns.FirstOrDefault(t => Convert.ToString(t["action"]) == "card" &&
                Convert.ToString(t["state"]) == "ok" && Convert.ToInt32(t["page"]) == 1);
            Require(pointCard != null, "POINT_READ_CARD_NOT_SAVED");
            var point = (Row)host.Call(new { op = "locate", version = Convert.ToString(demo["version"]),
                turn = Convert.ToString(pointCard["id"]), e = "e1" }).GetAwaiter().GetResult();
            Require(Convert.ToInt32(point["page"]) == 1 && Convert.ToString(point["block"]) == "b4",
                    "POINT_READ_WRONG_PAGE_OR_BLOCK");

            var noText = OpenHostSource(host, NoTextSha);
            var noTextTurns = ((object[])noText["turns"]).Cast<Row>().ToArray();
            Require(noTextTurns.Length == (noTextRetryExercised ? 2 : 1),
                    "NO_TEXT_SINGLE_RETRY_COUNT");
            Require(noTextTurns.All(t => Convert.ToString(t["state"]) == "failed" &&
                                         Convert.ToString(t["reason"]) == "NO_EXTRACTABLE_TEXT") &&
                    noTextTurns.Select(t => Convert.ToString(t["id"])).Distinct().Count() == noTextTurns.Length,
                    "NO_TEXT_FAILURE_NOT_SAVED");

            var mixed = OpenHostSource(host, MixedSha);
            Require(Convert.ToString(mixed["status"]) == "partial" && Convert.ToInt32(mixed["pageCount"]) == 2,
                    "MIXED_SOURCE_SHAPE");
            var mixedTurns = ((object[])mixed["turns"]).Cast<Row>().ToArray();
            Require(mixedTurns.Length == 1 && Convert.ToString(mixedTurns[0]["state"]) == "failed" &&
                    Convert.ToString(mixedTurns[0]["reason"]) == "NO_EXTRACTABLE_TEXT" &&
                    Convert.ToInt32(mixedTurns[0]["page"]) == 2 && ((object[])mixed["refs"]).Length == 0,
                    "WRONG_PAGE_POINT_READ_ACCEPTED");
            string mixedCards = Convert.ToString(mixed["cards"]);
            if (!mixedCards.Contains("所选 PDF 第 2 页") || !mixedCards.Contains("不表示整篇"))
                problems.Add("PAGE_NO_TEXT_HISTORY_MISSING");
            string mixedVersion = Convert.ToString(mixed["version"]);
            var p1 = (Row)host.Call(new { op = "page", version = mixedVersion, page = 1 }).GetAwaiter().GetResult();
            var p2 = (Row)host.Call(new { op = "page", version = mixedVersion, page = 2 }).GetAwaiter().GetResult();
            var p1Blocks = ((object[])p1["blocks"]).Cast<Row>().ToArray();
            Require(p1Blocks.Length == 7 && p1Blocks.All(b => Convert.ToBoolean(b["quoteEligible"]) &&
                !String.IsNullOrWhiteSpace(Convert.ToString(b["text"]))) && ((object[])p2["blocks"]).Length == 0,
                "MIXED_PAGE_TEXT_SHAPE");

            var display = OpenHostSource(host, DisplaySha);
            Require(Convert.ToString(display["status"]) == "partial" && Convert.ToInt32(display["pageCount"]) == 1,
                    "DISPLAY_SOURCE_SHAPE");
            var displayTurns = ((object[])display["turns"]).Cast<Row>().ToArray();
            Require(displayTurns.Length == 1 && Convert.ToString(displayTurns[0]["state"]) == "failed" &&
                    Convert.ToString(displayTurns[0]["reason"]) == "NO_EXTRACTABLE_TEXT" &&
                    displayTurns[0]["page"] == null && ((object[])display["refs"]).Length == 0,
                    "DISPLAY_FAILURE_SHAPE");
            string displayCards = Convert.ToString(display["cards"]);
            if (!displayCards.Contains("已有文本可展示") || !displayCards.Contains("没有可可靠引用的块") ||
                displayCards.Contains("本篇没有可用文本层")) problems.Add("DISPLAY_ONLY_HISTORY_MISSING");
            string displayVersion = Convert.ToString(display["version"]);
            var displayPage = (Row)host.Call(new { op = "page", version = displayVersion, page = 1 }).GetAwaiter().GetResult();
            var displayBlocks = ((object[])displayPage["blocks"]).Cast<Row>().ToArray();
            Require(displayBlocks.Length == 1 && !String.IsNullOrWhiteSpace(Convert.ToString(displayBlocks[0]["text"])) &&
                    Convert.ToString(displayBlocks[0]["textQuality"]) == "degraded" &&
                    !Convert.ToBoolean(displayBlocks[0]["quoteEligible"]), "DISPLAY_BLOCK_QUALITY");

            var normal = OpenHostSource(host, NormalSha);
            var normalTurns = ((object[])normal["turns"]).Cast<Row>().ToArray();
            Require(normalTurns.Length == 1 && Convert.ToString(normalTurns[0]["state"]) == "failed" &&
                    Convert.ToString(normalTurns[0]["reason"]) == "FIXTURE_SAMPLE_ONLY",
                    "FIXTURE_BOUNDARY_NOT_SAVED");
            var target = OpenHostSource(host, TargetSha);
            Require(Convert.ToInt32(target["turnCount"]) == 0, "TARGET_UNEXPECTED_GENERATION");
        }
    }
    static int Main(string[] args)
    {
        Console.OutputEncoding = new UTF8Encoding(false);
        try
        {
            Require(args.Length == 6, "FE2_ARGS");
            var problems = new List<string>();
            Open(args[0]);
            Wait("SEEDED_DEMO", () => Has(DemoSha) && Has("本机读回 · 6 轮"));
            Require(Has("固定回答演示") && Has("零外发") && Has("不提供真实模型开关"),
                    "FIXTURE_PROVIDER_NOT_VISIBLE");

            SelectScope(1);
            Click("生成阅读卡");
            WaitStatus("CARD_FAILED", "回答已保存");
            Require(Has("作者主张：" + Quote) && Has("节选：PDF 第 1 页"), "CHINESE_PAGE_CARD");
            Require(!Has("\"evidence\"") && !Has("\"claims\""), "RAW_JSON_VISIBLE");
            CheckQuote();
            SetQuestion("FE2_PAGE_QUESTION");
            Click("发送本篇追问");
            WaitStatus("ASK_FAILED", "回答已保存");
            Require(Has("FE2_PAGE_QUESTION") && Has("答：在 Condition R 下"), "SAME_ARTICLE_CHAT");

            SelectScope(0);
            SetQuestion("FE2_ALL_SCOPE_LIMIT");
            Click("发送本篇追问");
            WaitStatus("SCOPE_FAILURE_NOT_SHOWN", "SCOPE_TOO_LARGE", "节选不足");
            string scopeStatus = StatusText();
            if (!scopeStatus.Contains("节选不足") || !scopeStatus.Contains("单个 PDF 页") ||
                !scopeStatus.Contains("未静默截断")) problems.Add("SCOPE_GUIDANCE_MISSING");
            SelectScope(1);
            if (Button(RetryLabel) == zero)
            {
                Click("发送本篇追问");
                WaitStatus("PAGE_SCOPE_SEND_FAILED", "回答已保存");
            }
            else
            {
                RetryAndWaitCycle();
                Thread.Sleep(100);
                string retryStatus = StatusText();
                if (retryStatus.Contains("回答已保存"))
                    Require(ScopeIndex() == 1, "RETRY_VISIBLE_SCOPE_MISMATCH");
                else
                {
                    problems.Add(ScopeIndex() == 0 ? "RETRY_RESTORED_OLD_SCOPE" : "RETRY_CURRENT_SCOPE_FAILED");
                    SelectScope(1);
                    Click("发送本篇追问");
                    WaitStatus("PAGE_SCOPE_SEND_FAILED", "回答已保存");
                }
            }

            SelectScope(1);
            CancelGeneration();
            WaitStatus("CANCEL_RESULT_NOT_SHOWN", "CANCELLED", "已取消本轮");
            string cancelStatus = StatusText();
            if (!cancelStatus.Contains("已取消本轮") || !cancelStatus.Contains("再试一次"))
                problems.Add("CANCEL_GUIDANCE_MISSING");
            if (Button(RetryLabel) == zero)
            {
                problems.Add("EXPLICIT_RETRY_MISSING");
                Thread.Sleep(600);
                Click("生成阅读卡");
            }
            else Click(RetryLabel);
            WaitStatus("EXPLICIT_RETRY_FAILED", "回答已保存");

            ChoosePdf(args[3]);
            Wait("NO_TEXT_IMPORT", () => Has(NoTextSha) && Has("没有可用文本层，不启用 OCR"));
            Click("生成阅读卡");
            WaitStatus("NO_TEXT_FAILURE_NOT_SHOWN", "NO_EXTRACTABLE_TEXT", "未提取");
            string noTextStatus = StatusText();
            if (!noTextStatus.Contains("未提取") || !noTextStatus.Contains("不启用 OCR"))
                problems.Add("NO_TEXT_GUIDANCE_MISSING");
            bool noTextRetryExercised = Button(RetryLabel) != zero;
            if (noTextRetryExercised)
            {
                RetryAndWaitCycle(); // Single-click positive control; native double-click runs in a fresh-library driver.
            }

            ChoosePdf(args[4]);
            Wait("MIXED_IMPORT", () => Has(MixedSha) && Has("—— PDF 第 1 页 ——") && PageChoices() == 3);
            SelectScope(2);
            Click("生成阅读卡");
            WaitStatus("MIXED_PAGE_NO_TEXT_NOT_SHOWN", "NO_EXTRACTABLE_TEXT", "未提取");
            string mixedStatus = StatusText();
            if (!mixedStatus.Contains("所选 PDF 第 2 页") || !mixedStatus.Contains("请换页") ||
                !mixedStatus.Contains("不表示整篇")) problems.Add("PAGE_NO_TEXT_GUIDANCE_MISSING");
            Require(!Has("作者主张：" + Quote), "WRONG_PAGE_POINT_READ_ACCEPTED");
            Close();
            Open(args[0]);
            int mixedIndex;
            Wait("MIXED_REOPEN_NOT_LISTED", () => PaperWith(MixedSha, out mixedIndex) != zero);
            SelectPaper(MixedSha);
            Wait("MIXED_REOPEN", () => Has(MixedSha) && Has("failed："));
            if (!Has("所选 PDF 第 2 页") || !Has("不表示整篇") || Has("本篇没有可用文本层"))
                problems.Add("PAGE_NO_TEXT_HISTORY_MISSING");
            Require(!Has("作者主张：" + Quote), "WRONG_PAGE_HISTORY_ACCEPTED");

            ChoosePdf(args[5]);
            Wait("DISPLAY_ONLY_IMPORT", () => Has(DisplaySha) && Has("Display only") &&
                                             Has("不供精确引用") && PageChoices() == 2);
            Click("生成阅读卡");
            WaitStatus("DISPLAY_ONLY_FAILURE_NOT_SHOWN", "NO_EXTRACTABLE_TEXT", "未提取");
            string displayStatus = StatusText();
            if (!displayStatus.Contains("已有文本可展示") || !displayStatus.Contains("没有可可靠引用的块") ||
                displayStatus.Contains("本篇没有可用文本层")) problems.Add("DISPLAY_ONLY_GUIDANCE_MISSING");
            Require(!Has("作者主张：" + Quote), "DISPLAY_ONLY_ANSWER_ACCEPTED");
            Close();
            Open(args[0]);
            int displayIndex;
            Wait("DISPLAY_REOPEN_NOT_LISTED", () => PaperWith(DisplaySha, out displayIndex) != zero);
            SelectPaper(DisplaySha);
            Wait("DISPLAY_REOPEN", () => Has(DisplaySha) && Has("failed："));
            if (!Has("已有文本可展示") || !Has("没有可可靠引用的块") || Has("本篇没有可用文本层"))
                problems.Add("DISPLAY_ONLY_HISTORY_MISSING");
            Require(!Has("作者主张：" + Quote), "DISPLAY_ONLY_HISTORY_ACCEPTED");

            ChoosePdf(args[1]);
            Current(NormalSha, 9, "NORMAL");
            SelectScope(1);
            Click("生成阅读卡");
            WaitStatus("FIXTURE_FAILURE_NOT_SHOWN", "FIXTURE_SAMPLE_ONLY", "演示边界");
            string fixtureStatus = StatusText();
            if (!fixtureStatus.Contains("演示边界") || !fixtureStatus.Contains("未发送"))
                problems.Add("FIXTURE_GUIDANCE_MISSING");

            ChoosePdf(args[2]);
            Current(TargetSha, 55, "TARGET");
            SelectScope(4);
            Require(Has("b770  [局部文本异常："), "TARGET_DEGRADATION_NOT_VISIBLE");

            SelectPaper(DemoSha);
            Wait("DEMO_SELECTED", () => Has(DemoSha) && StatusText() != null && StatusText().StartsWith("本机读回"));
            int before = VisibleTurnCount();
            ShowChat();
            Wait("CHAT_NOT_READ_BACK", () => Has("FE2_PAGE_QUESTION") && Has("答：在 Condition R 下"));
            Close();
            Open(args[0]);
            int reopenedIndex;
            Wait("REOPEN_DEMO_NOT_LISTED", () => PaperWith(DemoSha, out reopenedIndex) != zero);
            SelectPaper(DemoSha);
            Wait("REOPEN_DEMO_SHA", () => Has(DemoSha));
            Wait("REOPEN_DEMO_STATUS", () => StatusText() != null && StatusText().StartsWith("本机读回"));
            int after = VisibleTurnCount();
            Require(after == before, "REOPEN_BACKGROUND_CALL");
            ShowChat();
            Wait("REOPEN_CHAT_NOT_VISIBLE", () => Has("FE2_PAGE_QUESTION") && Has("答：在 Condition R 下"));
            Close();
            VerifyHost(Path.GetDirectoryName(args[0]), before, problems, noTextRetryExercised);
            Console.WriteLine("POINT_READ selected PDF page 1 + explicit generate -> card and b4/page 1; mixed page 2 rejected");

            if (problems.Count > 0)
            {
                Console.WriteLine("FE2_RED " + String.Join(",", problems.Distinct().ToArray()));
                return 1;
            }
            Console.WriteLine("PASS FE2 real WinForms: page card; Chinese render; exact citation; same-article ask; " +
                              "scope/no-text guidance; cancel; explicit new-ID retry; N/A boundaries; reopen without new turns");
            return 0;
        }
        catch (Exception e)
        {
            Console.Error.WriteLine(Regex.IsMatch(e.Message, "^[A-Z0-9_,-]+$") ? e.Message : "FE2_SMOKE_FAILED");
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
