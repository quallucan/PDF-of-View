// Copyright (c) 2026 quallucan · MIT
// FE3 external driver: actual source/restored EXE, fixed offline demo and local temporary archives only.
using System;
using System.Collections.Generic;
using System.Diagnostics;
using System.IO;
using System.Linq;
using System.Runtime.InteropServices;
using System.Text;
using System.Text.RegularExpressions;
using System.Threading;
using System.Drawing;
using System.Drawing.Imaging;
using System.Security.Cryptography;
using ReadingLite;
using Row = System.Collections.Generic.Dictionary<string, object>;

static class NativeFe3Smoke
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
    [DllImport("user32.dll")] static extern int GetDlgCtrlID(IntPtr h);
    [DllImport("user32.dll")] static extern bool GetWindowRect(IntPtr h, out RECT rect);
    [DllImport("user32.dll")] static extern bool SetWindowPos(IntPtr h, IntPtr after, int x, int y, int cx, int cy, uint flags);
    [DllImport("user32.dll")] static extern bool PrintWindow(IntPtr h, IntPtr hdc, uint flags);
    [StructLayout(LayoutKind.Sequential)] struct RECT { public int Left, Top, Right, Bottom; }
    const int BM_CLICK = 0xF5, WM_COMMAND = 0x111, WM_LBUTTONDOWN = 0x201, WM_LBUTTONUP = 0x202;
    const int CB_SETCURSEL = 0x14E, CB_GETCURSEL = 0x147, CB_GETCOUNT = 0x146;
    const int LB_GETTEXT = 0x189, LB_GETTEXTLEN = 0x18A, LB_GETCOUNT = 0x18B, LB_GETTOPINDEX = 0x18E, LB_GETITEMHEIGHT = 0x1A1;
    const string DemoSha = "8b3c49197a7de1240b2cbde26bf74ee524b34587bfb90f97d34df2bb5db736b9";
    const string NSha = "72431d26489450db993513a92320d0f73180b66c9e155ea7efc8e140bb834ba3";
    const string ASha = "aeff0ccc3e091dbbbb074ada8ff3618db7047facd8a6e189071eb19a280b898a";
    const string Quote = "The reported benchmark duration was 2.0 s under Condition R.";
    const string NoTextSha = "9fba194c7e3e715d909fe107310ba283f264713a124d120a01ecd3230637e57b";
    const string ManualTitle = "FE3 人工题名", ManualDate = "2024-05-06", ManualAuthors = "甲; 乙", ManualFirst = "FE3 第一机构";
    static readonly IntPtr zero = IntPtr.Zero;
    static Process app, originalApp, restoredApp;
    static FileStream noteLock;
    static IntPtr window, originalWindow;
    static int processId { get { return app.Id; } }
    static string stage = "START";

    static string Class(IntPtr h) { var b = new StringBuilder(128); GetClassName(h, b, b.Capacity); return b.ToString().ToLowerInvariant(); }
    static string Text(IntPtr h)
    {
        int n = (int)Msg(h, 14, zero, zero); if (n <= 0) return ""; if (n > 16000000) throw new Exception("TEXT_LIMIT");
        var b = new StringBuilder(n + 1); GetText(h, 13, (IntPtr)b.Capacity, b); return b.ToString();
    }
    static IntPtr FindOn(IntPtr parent, Func<IntPtr, bool> pred)
    { var found = zero; EnumChildWindows(parent, (h,p) => { if (!pred(h)) return true; found=h; return false; }, zero); return found; }
    static IntPtr Find(Func<IntPtr, bool> pred) { return FindOn(window, pred); }
    static bool Has(string text) { return Find(h => IsWindowVisible(h) && Text(h).Contains(text)) != zero; }
    static void Require(bool ok, string code) { if (!ok) throw new Exception(code); }
    static void Wait(string code, Func<bool> ready)
    {
        stage = code;
        var timer=Stopwatch.StartNew(); while(timer.ElapsedMilliseconds<120000)
        { if(app!=null && app.HasExited) throw new Exception("APP_EXIT"); if(ready()) return; Thread.Sleep(100); }
        throw new Exception(code);
    }
    static IntPtr Button(string label) { return Find(h => IsWindowVisible(h) && Class(h).Contains("button") && Text(h)==label); }
    static void Click(string label)
    { IntPtr b=zero; Wait("BUTTON_NOT_FOUND_"+label.Length,()=> (b=Button(label))!=zero && IsWindowEnabled(b)); PostMessage(b,BM_CLICK,zero,zero); }
    static IntPtr TopWindow(string title)
    {
        var found=zero; EnumWindows((h,p)=> { if(h!=window && IsWindowVisible(h)) { uint pid; GetWindowThreadProcessId(h,out pid);
            if(pid==processId && Text(h)==title) { found=h; return false; } } return true; },zero); return found;
    }
    static IntPtr WaitDialog(string title) { IntPtr d=zero; Wait("DIALOG_NOT_FOUND",()=> (d=TopWindow(title))!=zero); return d; }
    static void DialogClick(IntPtr d,string label)
    { var b=FindOn(d,h=>IsWindowVisible(h)&&IsWindowEnabled(h)&&Class(h).Contains("button")&&Text(h)==label); Require(b!=zero,"DIALOG_BUTTON"); PostMessage(b,BM_CLICK,zero,zero); }
    static List<IntPtr> Edits(IntPtr parent)
    {
        var list=new List<IntPtr>(); EnumChildWindows(parent,(h,p)=> { if(IsWindowVisible(h)&&Class(h).Contains("edit")) list.Add(h); return true; },zero); return list;
    }
    static IntPtr FileDialog()
    {
        var found=zero; EnumWindows((h,p)=> { uint pid; GetWindowThreadProcessId(h,out pid);
            if(pid==processId&&h!=window&&IsWindowVisible(h)&&Class(h)=="#32770") { found=h;return false;} return true;},zero); return found;
    }
    static void ChoosePdf(string path)
    {
        Click("选择 PDF…"); IntPtr d=zero; Wait("FILE_DIALOG_NOT_FOUND",()=> (d=FileDialog())!=zero);
        var edit=FindOn(d,h=>IsWindowVisible(h)&&IsWindowEnabled(h)&&Class(h)=="edit"); Require(edit!=zero,"FILE_EDIT");
        SetText(edit,12,zero,path); var accept=GetDlgItem(d,1); if(accept!=zero)PostMessage(accept,BM_CLICK,zero,zero);else PostMessage(d,WM_COMMAND,(IntPtr)1,zero);
        Wait("FILE_DIALOG_STUCK",()=>FileDialog()==zero);
    }
    static string ItemText(IntPtr list,int index)
    { int n=(int)Msg(list,LB_GETTEXTLEN,(IntPtr)index,zero); var b=new StringBuilder(n+1); GetText(list,LB_GETTEXT,(IntPtr)index,b); return b.ToString(); }
    static IntPtr PaperWith(string sha,out int index)
    {
        IntPtr match=zero;int found=-1;string prefix=sha.Substring(0,8); Find(h=> { if(!IsWindowVisible(h)||!Class(h).Contains("listbox"))return false;
            int count=(int)Msg(h,LB_GETCOUNT,zero,zero);for(int i=0;i<count;i++)if(ItemText(h,i).Contains(prefix)){match=h;found=i;return true;}return false;});index=found;return match;
    }
    static void SelectPaper(string sha)
    {
        int index=0;Wait("PAPER_NOT_LISTED",()=>PaperWith(sha,out index)!=zero);var list=PaperWith(sha,out index);Wait("PAPER_LIST_BUSY",()=>IsWindowEnabled(list));
        int top=(int)Msg(list,LB_GETTOPINDEX,zero,zero),height=(int)Msg(list,LB_GETITEMHEIGHT,(IntPtr)index,zero);int y=(index-top)*height+height/2;
        var p=(IntPtr)((y<<16)|12);PostMessage(list,WM_LBUTTONDOWN,(IntPtr)1,p);PostMessage(list,WM_LBUTTONUP,zero,p);
    }
    static void SelectScope(int page)
    {
        IntPtr c=zero;Wait("SCOPE_COMBO",()=> (c=Find(h=>IsWindowVisible(h)&&IsWindowEnabled(h)&&Class(h).Contains("combobox")))!=zero);
        Msg(c,CB_SETCURSEL,(IntPtr)page,zero);
        int id=GetDlgCtrlID(c);Msg(GetParent(c),WM_COMMAND,(IntPtr)((1<<16)|id),c);
        Require((int)Msg(c,CB_GETCURSEL,zero,zero)==page,"SCOPE_SELECT");
    }
    static void SelectScopeKeys(int page)
    {
        Require(page==0||page==1,"SCOPE_KEY_PAGE");IntPtr c=zero;
        Wait("SCOPE_COMBO",()=> (c=Find(h=>IsWindowVisible(h)&&IsWindowEnabled(h)&&Class(h).Contains("combobox")))!=zero);
        var point=(IntPtr)((10<<16)|10);PostMessage(c,WM_LBUTTONDOWN,(IntPtr)1,point);PostMessage(c,WM_LBUTTONUP,zero,point);
        int key=page==0?0x24:0x23;PostMessage(c,0x100,(IntPtr)key,zero);PostMessage(c,0x101,(IntPtr)key,zero);
        PostMessage(c,0x100,(IntPtr)0x0D,zero);PostMessage(c,0x101,(IntPtr)0x0D,zero);
        Wait("SCOPE_KEY_SELECT",()=> (int)Msg(c,CB_GETCURSEL,zero,zero)==page);
    }
    static void SetQuestion(string q)
    { var e=Find(h=>IsWindowVisible(h)&&IsWindowEnabled(h)&&Class(h).Contains(".edit."));Require(e!=zero,"QUESTION_EDIT");SetText(e,12,zero,q); }
    static void EditManualBiblio()
    {
        Click("修改书目");var d=WaitDialog("人工确认书目");var edits=Edits(d);Require(edits.Count==4,"BIBLIO_FIELDS");
        string[] values={ManualTitle,ManualDate,ManualAuthors,ManualFirst};for(int i=0;i<4;i++)SetText(edits[i],12,zero,values[i]);
        DialogClick(d,"保存人工字段");Wait("BIBLIO_SAVE",()=>TopWindow("人工确认书目")==zero&&Has(ManualTitle)&&Has(ManualFirst));
    }
    static void SetTitle(string title)
    {
        Click("修改书目");var d=WaitDialog("人工确认书目");var edits=Edits(d);Require(edits.Count==4,"TITLE_FIELDS");
        SetText(edits[0],12,zero,title);DialogClick(d,"保存人工字段");Wait("TITLE_SAVE",()=>TopWindow("人工确认书目")==zero);
    }
    static string HintDigest()
    {
        var label=Find(h=>IsWindowVisible(h)&&Class(h).Contains("static")&&Text(h).StartsWith("发送前核对"));
        Require(label!=zero,"HINT_CONTROL");RECT rect,wr;Require(GetWindowRect(label,out rect),"HINT_RECT");Require(GetWindowRect(window,out wr),"WINDOW_RECT");
        Thread.Sleep(100);
        using(var full=new Bitmap(wr.Right-wr.Left,wr.Bottom-wr.Top))
        {
            using(var g=Graphics.FromImage(full))
            {
                IntPtr dc=g.GetHdc();bool printed=PrintWindow(window,dc,0);g.ReleaseHdc(dc);Require(printed,"HINT_PRINT");
            }
            int x=rect.Left-wr.Left,y=rect.Top-wr.Top,w=rect.Right-rect.Left,h=rect.Bottom-rect.Top;
            using(var crop=full.Clone(new Rectangle(x,y,w,h),full.PixelFormat))
            {
                var data=crop.LockBits(new Rectangle(0,0,w,h),ImageLockMode.ReadOnly,PixelFormat.Format32bppArgb);
                var bytes=new byte[Math.Abs(data.Stride)*h];System.Runtime.InteropServices.Marshal.Copy(data.Scan0,bytes,0,bytes.Length);crop.UnlockBits(data);
                using(var sha=SHA256.Create())return BitConverter.ToString(sha.ComputeHash(bytes),0,8).Replace("-","");
            }
        }
    }
    static Dictionary<string,string> FileHashes(string root)
    {
        using(var sha=SHA256.Create())
            return Directory.GetFiles(root,"*",SearchOption.AllDirectories).ToDictionary(
                p=>p.Substring(root.Length).TrimStart(Path.DirectorySeparatorChar),
                p=>BitConverter.ToString(sha.ComputeHash(File.ReadAllBytes(p))).Replace("-","").ToLowerInvariant());
    }
    static void CheckQuote()
    {
        Click("定位选中引文 → 原文");Wait("QUOTE_SELECT",()=>Find(h=> { if(!Class(h).Contains("richedit")||!IsWindowVisible(h))return false;
            var word=(int)Msg(h,0xB0,zero,zero);int a=word&65535,b=(word>>16)&65535;var t=Text(h).Replace("\r\n","\n");
            return b>a&&b<=t.Length&&t.Substring(a,b-a)==Quote;})!=zero&&Has("PDF 第 1 页 · b4"));
    }
    static IntPtr Settings()
    { Click("设置 / 数据…");return WaitDialog("PDF-of-View 设置"); }
    static void SaveSkill(int index)
    {
        var d=Settings();var c=FindOn(d,h=>IsWindowVisible(h)&&Class(h).Contains("combobox"));Require(c!=zero,"SKILL_COMBO");
        Msg(c,CB_SETCURSEL,(IntPtr)index,zero);DialogClick(d,"保存设置");Wait("SETTINGS_SAVE",()=>TopWindow("PDF-of-View 设置")==zero);
    }
    static void DataOperation(string export,string archive,string parent,string button,int? skill = null)
    {
        var d=Settings();var edits=Edits(d);Require(edits.Count==3,"DATA_FIELDS");
        if(skill.HasValue){var c=FindOn(d,h=>IsWindowVisible(h)&&Class(h).Contains("combobox"));Require(c!=zero,"DATA_SKILL");Msg(c,CB_SETCURSEL,(IntPtr)skill.Value,zero);}
        if(export!=null)SetText(edits[0],12,zero,export);if(archive!=null)SetText(edits[1],12,zero,archive);if(parent!=null)SetText(edits[2],12,zero,parent);
        DialogClick(d,button);Wait("DATA_DIALOG_STUCK",()=>TopWindow("PDF-of-View 设置")==zero);
    }
    static void Open(string exe)
    {
        var info=new ProcessStartInfo(exe){WorkingDirectory=Path.GetDirectoryName(exe),UseShellExecute=false};info.EnvironmentVariables["PATH"]="";
        app=Process.Start(info);Wait("MAIN_WINDOW",()=>{app.Refresh();window=app.MainWindowHandle;return window!=zero;});Require(Text(window).StartsWith("PDF-of-View"),"BRANDING");
    }
    static void CloseCurrent(bool checkExit = true)
    {
        stage="CLOSE_POST";PostMessage(window,0x10,zero,zero);
        stage="CLOSE_WAIT";Require(app.WaitForExit(12000),"CLOSE_FAILED");
        if(checkExit){stage="CLOSE_CODE";Require(app.ExitCode==0,"APP_EXIT_CODE");}
        stage="CLOSE_DISPOSE";app.Dispose();app=null;window=zero;
    }
    static Row OpenHostSource(HostPipe host,string sha)
    {
        var list=(object[])host.Call(new{op="list"}).GetAwaiter().GetResult();string v=null;foreach(Row row in list)if(Convert.ToString(row["sha"])==sha)v=Convert.ToString(row["version"]);
        Require(v!=null,"HOST_VERSION");return(Row)host.Call(new{op="open",version=v,includeBlocks=false}).GetAwaiter().GetResult();
    }
    static void RequireManual(Row n)
    {
        var h=(Row)n["header"];Require(Convert.ToString(h["title"])==ManualTitle&&Convert.ToString(h["date"])==ManualDate&&
            Convert.ToString(h["authors"])==ManualAuthors&&Convert.ToString(h["first"])==ManualFirst,"MANUAL_BIBLIO");
    }
    static void VerifyBaseOnly(string root)
    {
        using(var host=new HostPipe(root)){RequireManual(OpenHostSource(host,NSha));Require(Convert.ToInt32(OpenHostSource(host,ASha)["turnCount"])==0,"BASE_A_TURNS");}
    }
    static void VerifyRoundtrip(string sourceRoot,string restoreParent,string archivePath,string secondArchive,
                                Dictionary<string,string> secondBefore,bool noTextRetried,List<string> problems)
    {
        Row sourceDemo,sourceN,sourceA;string sourceDemoId,sourceNId;
        stage="VERIFY_SOURCE";
        using(var host=new HostPipe(sourceRoot)){sourceDemo=OpenHostSource(host,DemoSha);sourceN=OpenHostSource(host,NSha);sourceA=OpenHostSource(host,ASha);
            RequireManual(sourceN);Require(Convert.ToInt32(sourceDemo["turnCount"])==3,"SOURCE_DEMO_TURNS");sourceDemoId=Convert.ToString(sourceDemo["version"]);sourceNId=Convert.ToString(sourceN["version"]);
            var noText=OpenHostSource(host,NoTextSha);Require(Convert.ToInt32(noText["turnCount"])==(noTextRetried?2:1),"SETTINGS_RETRY_TURNS");}
        var secondAfter=FileHashes(secondArchive);
        Require(secondBefore.Count==secondAfter.Count&&secondBefore.All(kv=>secondAfter[kv.Key]==kv.Value),"SOURCE_SECOND_ARCHIVE_CHANGED");
        string restoreRoot=Directory.GetDirectories(restoreParent,"reading-lite-restored-*").Single();string program=Path.Combine(restoreRoot,"ReadingLite");
        stage="VERIFY_LAYOUT";
        Require(File.Exists(Path.Combine(program,"ReadingLite.exe"))&&Directory.Exists(Path.Combine(restoreRoot,"reading-lite-test-library")),"RESTORE_LAYOUT");
        int programFileCount=Directory.GetFiles(program,"*",SearchOption.AllDirectories).Length;
        bool leaked=File.Exists(Path.Combine(program,"local-user-archive","manifest.json"));
        if(leaked)problems.Add("RESTORE_PROGRAM_DATA_LEAK");
        else Require(programFileCount==258,"RESTORE_PROGRAM_FILE_COUNT_"+programFileCount);
        Require(!File.Exists(Path.Combine(program,"review-local-note.txt")),"RESTORE_NOTE_COPIED");
        if(!leaked)Require(Directory.GetFiles(restoreRoot,"manifest.json",SearchOption.AllDirectories).Length==0,"RESTORE_UNSELECTED_MANIFEST");
        using(var host=new HostPipe(program)){var demo=OpenHostSource(host,DemoSha);var n=OpenHostSource(host,NSha);var a=OpenHostSource(host,ASha);RequireManual(n);
            Require(Convert.ToString(demo["version"])==sourceDemoId&&Convert.ToString(n["version"])==sourceNId&&Convert.ToString(demo["parse"])==Convert.ToString(sourceDemo["parse"]),"RESTORE_IDENTITY");
            var turns=((object[])demo["turns"]).Cast<Row>().ToArray();Require(turns.Length==2,"RESTORE_SELECTED_TURNS");
            Row p0=(Row)turns[0]["profile"],p1=(Row)turns[1]["profile"];
            Require(Convert.ToString(turns[0]["action"])=="card"&&Convert.ToInt32(turns[0]["page"])==1&&Convert.ToString(p0["name"])=="单页重点卡"&&Convert.ToString(p0["range"])=="page"&&Convert.ToString(p0["format"])=="card_json"&&
                    Convert.ToString(turns[1]["action"])=="ask"&&Convert.ToInt32(turns[1]["page"])==1&&Convert.ToString(p1["name"])=="同篇简要追问"&&Convert.ToString(p1["range"])=="selected"&&Convert.ToString(p1["format"])=="markdown","RESTORE_PROFILE_VALUES");
            Require(Convert.ToString(demo["chat"]).Contains("FE3_SKILL_QUESTION")&&!Convert.ToString(demo["chat"]).Contains("FE3_SNAPSHOT_B_EXTRA")&&Convert.ToInt32(n["turnCount"])==0&&Convert.ToInt32(a["turnCount"])==0,"RESTORE_HISTORY");}
        var json=new System.Web.Script.Serialization.JavaScriptSerializer{MaxJsonLength=20000000};var manifest=json.Deserialize<Row>(File.ReadAllText(Path.Combine(archivePath,"manifest.json")));
        stage="VERIFY_MANIFEST";
        Require(Convert.ToInt32(manifest["schemaVersion"])==1&&((System.Collections.ICollection)manifest["sources"]).Count==4&&((System.Collections.ICollection)manifest["turns"]).Count==(2+(noTextRetried?2:1))&&((System.Collections.ICollection)manifest["objects"]).Count==8,"MANIFEST_COUNTS");
    }
    static int Main(string[] args)
    {
        Console.OutputEncoding=new UTF8Encoding(false);
        try
        {
            Require(args.Length==7&&new[]{"closed","locked","released"}.Contains(args[6]),"FE3_ARGS");var problems=new List<string>();noteLock=null;Open(args[0]);originalApp=app;originalWindow=window;Wait("EMPTY",()=>Has("测试库为空"));
            Click("导入演示 PDF");Wait("DEMO",()=>Has(DemoSha));ChoosePdf(args[1]);Wait("N_IMPORT",()=>Has(NSha)&&Has("—— PDF 第 9 页 ——"));
            ChoosePdf(args[2]);Wait("A_IMPORT",()=>Has(ASha)&&Has("—— PDF 第 55 页 ——"));SelectPaper(NSha);Wait("N_SELECT",()=>Has(NSha)&&Has("本机读回 · 0 轮"));EditManualBiblio();
            if(Button("设置 / 数据…")==zero)
            {
                CloseCurrent();VerifyBaseOnly(Path.GetDirectoryName(args[0]));
                Console.WriteLine("FE3_RED SETTINGS_UI_MISSING,ARCHIVE_UI_MISSING,SKILL_UI_MISSING,SEND_HINT_MISSING");return 1;
            }
            Require(Has("发送前核对")&&Has("图像、曲线、公式排版和印刷页码不可见"),"SEND_HINT");
            SelectPaper(DemoSha);Wait("DEMO_SELECT",()=>Has(DemoSha)&&Has("本机读回 · 0 轮"));
            SetTitle("FE3 Test");SelectScopeKeys(0);string shortAll=HintDigest();SelectScopeKeys(1);string shortPage=HintDigest();Require(shortAll!=shortPage,"SHORT_HINT_STALE");
            SetTitle(String.Concat(Enumerable.Repeat("材料性质的多尺度分析和实验验证",15)));SelectScopeKeys(0);string longAll=HintDigest();SelectScopeKeys(1);string longPage=HintDigest();
            if(longAll==longPage)problems.Add("HINT_VISUAL_STALE");
            SetTitle("FE3 Test");
            ChoosePdf(args[5]);Wait("NO_TEXT_IMPORT",()=>Has(NoTextSha)&&Has("没有可用文本层，不启用 OCR"));
            Click("生成阅读卡");Wait("SETTINGS_RETRY_INITIAL",()=>Button("再试一次（新轮次）")!=zero&&IsWindowEnabled(Button("再试一次（新轮次）")));
            var closeSettings=Settings();PostMessage(closeSettings,0x10,zero,zero);Wait("SETTINGS_CANCEL",()=>TopWindow("PDF-of-View 设置")==zero);
            if(Button("再试一次（新轮次）")==zero)problems.Add("SETTINGS_CANCEL_RETRY_CLEARED");
            DataOperation("",null,null,"导出当前库…");Wait("EXPORT_PATH_REQUIRED",()=>Has("EXPORT_PATH_REQUIRED"));
            if(Button("再试一次（新轮次）")==zero)problems.Add("SETTINGS_FAILED_RETRY_CLEARED");
            DataOperation("",null,null,"导出当前库…",1);Wait("EXPORT_UNSAVED_REQUIRED",()=>Has("EXPORT_PATH_REQUIRED"));
            if(Has("Skill：单页重点卡"))problems.Add("SETTINGS_UNSAVED_APPLIED");
            if(Button("再试一次（新轮次）")==zero)problems.Add("SETTINGS_UNSAVED_RETRY_CLEARED");
            bool noTextRetried=Button("再试一次（新轮次）")!=zero;
            if(noTextRetried){Click("再试一次（新轮次）");Wait("SETTINGS_RETRY_DONE",()=>Has("未提取")||Has("NO_EXTRACTABLE_TEXT"));}
            SelectPaper(DemoSha);Wait("DEMO_AFTER_SETTINGS",()=>Has(DemoSha));SaveSkill(1);Require(Has("Skill：单页重点卡"),"SKILL_HINT");
            Click("生成阅读卡");Wait("PAGE_SKILL_GUARD",()=>Has("需要先选择单个 PDF 页"));
            SelectScopeKeys(1);Require(Has("仅 PDF 第 1 页")&&Has("发送前核对"),"PAGE_HINT");Click("生成阅读卡");Wait("SKILL_CARD",()=>Has("回答已保存")&&Has("作者主张："+Quote));CheckQuote();
            SetQuestion("FE3_SKILL_QUESTION");Click("发送本篇追问");Wait("SKILL_ACTION_GUARD",()=>Has("仅用于生成阅读卡"));
            SaveSkill(2);Click("发送本篇追问");Wait("SKILL_ASK",()=>Has("回答已保存")&&Has("答：在 Condition R 下"));
            DataOperation(args[3],null,null,"导出当前库…");Wait("EXPORT",()=>Has("导出完成")||Has("操作未完成"));
            Require(!Has("操作未完成"),"EXPORT_OPERATION_ERROR");
            var exportLabel=Find(h=>IsWindowVisible(h)&&Class(h).Contains("static")&&Text(h).StartsWith("导出完成"));
            Console.WriteLine("EXPORT_STATUS "+(exportLabel==zero?"MISSING":Text(exportLabel)));
            Require(Has("来源 4")&&Has("轮次 "+(2+(noTextRetried?2:1)))&&Has("对象 8"),"EXPORT_COUNTS");
            DataOperation(args[3],null,null,"导出当前库…");Wait("EXPORT_EXISTS",()=>Has("ARCHIVE_EXISTS"));
            SetQuestion("FE3_SNAPSHOT_B_EXTRA");Click("发送本篇追问");Wait("SNAPSHOT_B_TURN",()=>Has("回答已保存"));
            string secondArchive=Path.Combine(Path.GetDirectoryName(args[0]),"local-user-archive");
            DataOperation(secondArchive,null,null,"导出当前库…");Wait("EXPORT_B",()=>Has("导出完成")&&Has("来源 4")&&Has("轮次 "+(3+(noTextRetried?2:1)))&&Has("对象 8"));
            var secondBefore=FileHashes(secondArchive);
            var before=Process.GetProcessesByName("ReadingLite").Select(p=>p.Id).ToArray();
            string notePath=Path.Combine(Path.GetDirectoryName(args[0]),"review-local-note.txt");
            File.WriteAllText(notePath,"FE3 local note");
            if(args[6]!="closed"){noteLock=new FileStream(notePath,FileMode.Open,FileAccess.Read,FileShare.None);if(args[6]=="released"){noteLock.Dispose();noteLock=null;}}
            DataOperation(null,args[3],args[4],"恢复到新库并打开…");Wait("RESTORE",()=>Has("恢复完成")||Has("恢复已创建")||Has("操作未完成"));
            var restoreLabel=Find(h=>IsWindowVisible(h)&&Class(h).Contains("static")&&(Text(h).StartsWith("恢复已创建")||Text(h).StartsWith("恢复完成")||Text(h).StartsWith("操作未完成")));
            Console.WriteLine("RESTORE_STATUS "+(restoreLabel==zero?"MISSING":Text(restoreLabel)));
            if(!Has("新窗口已打开"))
            {
                problems.Add("RESTORE_LOCKED_NOTE_BLOCKED");
                if(noteLock!=null){noteLock.Dispose();noteLock=null;}
                stage="RESTORE_FAILED_CLOSE";CloseCurrent();
                var afterFailure=FileHashes(secondArchive);
                Require(secondBefore.Count==afterFailure.Count&&secondBefore.All(kv=>afterFailure[kv.Key]==kv.Value),"SOURCE_SECOND_ARCHIVE_CHANGED");
                Console.WriteLine("FE3_RED "+String.Join(",",problems.Distinct().ToArray()));return 1;
            }
            Wait("RESTORE_PROCESS",()=>Process.GetProcessesByName("ReadingLite").Any(p=>!before.Contains(p.Id)&&p.MainWindowHandle!=zero));
            restoredApp=Process.GetProcessesByName("ReadingLite").First(p=>!before.Contains(p.Id)&&p.MainWindowHandle!=zero);app=restoredApp;window=restoredApp.MainWindowHandle;
            Wait("RESTORED_LIST",()=>Has("本机读回"));SelectPaper(DemoSha);Wait("RESTORED_DEMO",()=>Has(DemoSha)&&Has("本机读回 · 2 轮"));CheckQuote();
            SelectPaper(NSha);Wait("RESTORED_N",()=>Has(NSha)&&Has(ManualTitle)&&Has(ManualFirst)&&Has("本机读回 · 0 轮"));
            SelectPaper(ASha);Wait("RESTORED_A",()=>Has(ASha)&&Has("本机读回 · 0 轮"));stage="CLOSE_RESTORED";CloseCurrent(false);restoredApp=null;
            stage="ORIGINAL_WINDOW";app=originalApp;window=originalWindow;Require(Has(DemoSha),"ORIGINAL_SWITCHED");
            string quickstart=Path.Combine(Path.GetDirectoryName(args[0]),"QUICKSTART.txt");
            if(File.Exists(quickstart))
            {
                string moved=quickstart+".moved",missingParent=args[4]+"-missing";
                File.Move(quickstart,moved);Directory.CreateDirectory(missingParent);
                try
                {
                    DataOperation(null,args[3],missingParent,"恢复到新库并打开…");
                    Wait("MISSING_REQUIRED",()=>Has("恢复已创建但未完全打开"));
                    Require(Has("PROGRAM_MANIFEST_CONTENT"),"MISSING_REQUIRED_NOT_REPORTED");
                }
                finally{File.Move(moved,quickstart);}
            }
            stage="CLOSE_ORIGINAL";CloseCurrent();originalApp=null;
            stage="VERIFY_CALL";VerifyRoundtrip(Path.GetDirectoryName(args[0]),args[4],args[3],secondArchive,secondBefore,noTextRetried,problems);
            if(problems.Count>0){Console.WriteLine("FE3_RED "+String.Join(",",problems.Distinct().ToArray()));return 1;}
            Console.WriteLine("PASS FE3 real WinForms settings/skills/manual metadata/export/new-library restore; sources=4 turns="+(2+(noTextRetried?2:1))+" objects=8; original unchanged");return 0;
        }
        catch(Exception e){Console.Error.WriteLine(Regex.IsMatch(e.Message,"^[A-Z0-9_,-]+$")?e.Message:"FE3_FAILED_"+stage+"_"+e.GetType().Name);return 1;}
        finally{if(noteLock!=null)noteLock.Dispose();foreach(var p in new[]{restoredApp,originalApp,app}.Where(p=>p!=null).Distinct()){try{if(!p.HasExited){p.CloseMainWindow();if(!p.WaitForExit(3000))p.Kill();}}catch{}}}
    }
}
