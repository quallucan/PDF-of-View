// Copyright (c) 2026 quallucan · MIT
// External driver: the shipped EXE has no test mode. Inspect only controls of the two processes we launch.
using System;
using System.Diagnostics;
using System.IO;
using System.Linq;
using System.Runtime.InteropServices;
using System.Collections.Generic;
using System.Text;
using System.Threading;

class NativeSmoke
{
    delegate bool EnumProc(IntPtr h, IntPtr param);
    [DllImport("user32.dll")]
    static extern bool EnumChildWindows(IntPtr h, EnumProc fn, IntPtr param);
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
    static readonly IntPtr zero = IntPtr.Zero;
    static Process app;
    static IntPtr window;
    static string Class(IntPtr h)
    {
        var b = new StringBuilder(128);
        GetClassName(h, b, 128);
        return b.ToString().ToLowerInvariant();
    }
    static string Text(IntPtr h)
    {
        int n = (int)Msg(h, 14, zero, zero);
        var b = new StringBuilder(Math.Min(65535, n + 1));
        GetText(h, 13, (IntPtr)b.Capacity, b);
        return b.ToString();
    }
    static IntPtr Find(Func<IntPtr, bool> pred)
    {
        var r = zero;
        EnumChildWindows(window,
                         (h, p) =>
                         {
                             if (!pred(h))
                                 return true;
                             r = h;
                             return false;
                         },
                         zero);
        return r;
    }
    static void Wait(string step, Func<bool> ready)
    {
        var timer = Stopwatch.StartNew();
        while (timer.ElapsedMilliseconds < 25000)
        {
            if (app.HasExited)
                throw new Exception(step + ": early exit " + app.ExitCode);
            if (ready())
                return;
            Thread.Sleep(75);
        }
        var status = new List<string>();
        Find(h =>
             {
                 if (Class(h).Contains("static"))
                     status.Add(Text(h));
                 return false;
             });
        throw new Exception(step + ": " + String.Join(" | ", status));
    }
    static bool Has(string text)
    {
        return Find(h => IsWindowVisible(h) && Text(h).Contains(text)) != zero;
    }
    static void Click(string label)
    {
        IntPtr btn = zero;
        Wait(label, () =>
                    {
                        btn = Find(h => IsWindowVisible(h) && IsWindowEnabled(h) &&
                                        Class(h).Contains("button") && Text(h) == label);
                        return btn != zero;
                    });
        PostMessage(btn, 0xF5, zero, zero);
    }
    const string quote = "The reported benchmark duration was 2.0 s under Condition R.";
    const string question = "文中报告的时长和条件是什么？";
    static void CheckQuote()
    {
        Click("定位选中引文 → 原文");
        Wait("exact selected source quote",
             () => Find(h =>
                        {
                            if (!Class(h).Contains("richedit") || !IsWindowVisible(h))
                                return false;
                            var word = (int)Msg(h, 0xB0, zero, zero);
                            int a = word & 65535,
                                b = (word >> 16) & 65535; // RichEdit reports selection offsets with one char
                                                          // per paragraph; WM_GETTEXT expands CRLF.
                            var text = Text(h).Replace("\r\n", "\n");
                            return b > a && b <= text.Length && text.Substring(a, b - a) == quote;
                        }) != zero &&
                   Has("PDF 第 1 页 · b4"));
    }
    static void Open(string exe)
    {
        var info = new ProcessStartInfo(exe) { WorkingDirectory = Path.GetDirectoryName(exe),
                                               UseShellExecute = false };
        info.EnvironmentVariables["PATH"] = "";
        app = Process.Start(info);
        Wait("main window", () =>
                            {
                                app.Refresh();
                                window = app.MainWindowHandle;
                                return window != zero;
                            });
    }
    static void Close()
    {
        bool sent = app.CloseMainWindow();
        if (!sent || !app.WaitForExit(8000))
            throw new Exception("window did not close (close sent=" + sent + ")");
        if (app.ExitCode != 0)
            throw new Exception("app exit code " + app.ExitCode);
        app.Dispose();
        app = null;
    }
    static int Main(string[] args)
    {
        Console.OutputEncoding = new UTF8Encoding(false);
        try
        {
            Open(args[0]);
            Wait("fresh library", () => Has("测试库为空"));
            Click("导入演示 PDF");
            Wait("actual PDF", () => Has(quote));
            Click("生成阅读卡");
            Wait("card", () => Has("作者主张：" + quote));
            CheckQuote();
            var q = Find(h => Class(h).Contains(".edit.") && IsWindowVisible(h));
            if (q == zero)
                throw new Exception("missing question box");
            SetText(q, 12, zero, question);
            Click("发送本篇追问");
            Wait("question + answer", () => Has(question) && Has("答：在 Condition R 下"));
            int pid = app.Id;
            Close();
            Open(args[0]);
            Wait("two persisted turns",
                 () => Has("本机读回 · 2 轮") && Has("作者主张：" + quote));
            CheckQuote();
            var tabs = Find(h => Class(h).Contains("systabcontrol"));
            if (tabs == zero)
                throw new Exception("missing tabs");
            PostMessage(tabs, 0x100, (IntPtr)0x27, zero);
            PostMessage(tabs, 0x101, (IntPtr)0x27, zero);
            Wait("saved chat visible", () => Has(question) && Has("答：在 Condition R 下"));
            int reopened = app.Id;
            Close();
            Console.WriteLine(
                "PASS real WinForms processes {0} -> {1}; imported PDF; card; exact selected quote b4/page " +
                "1 before and after close; user question + saved answer; 2 turns on reopen",
                pid, reopened);
            return 0;
        }
        catch (Exception e)
        {
            Console.Error.WriteLine(e.Message);
            return 1;
        }
        finally
        {
            if (app != null && !app.HasExited)
            {
                app.CloseMainWindow();
                if (!app.WaitForExit(4000))
                    app.Kill();
            }
        }
    }
}
