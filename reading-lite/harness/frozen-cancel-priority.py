# Windows x64 / Python 3.11+; run from the repository root. No product build or external model.
from pathlib import Path
import hashlib, os, subprocess, sys, tempfile, zipfile
pkg, expected_sha, mode = sys.argv[1:]
pkg = Path(pkg).resolve(strict=True)
if mode not in ('in', 'out') or hashlib.sha256(pkg.read_bytes()).hexdigest() != expected_sha:
    raise SystemExit('Expected one known local ZIP, its SHA-256, and in or out')
lite = Path.cwd() / 'reading-lite'
helper = lite / 'test/NativeFe3Smoke.cs'
if hashlib.sha256(helper.read_bytes()).hexdigest() != 'a555a6905b7d93c814ebd355f30cd6d60fe1355b8b4d4b5696c5c3a6cc067d0c':
    raise SystemExit('Unexpected smoke helper; explicitly review its replacement first')
base = helper.read_text(encoding='utf8').split('    static void VerifyBaseOnly(')[0]
tail = r'''    const string R="再试一次（新轮次）";
    [DllImport("user32.dll")] static extern int GetDoubleClickTime();
    static double M(long t,long origin){return (t-origin)*1000.0/Stopwatch.Frequency;}
    static long T(){return Stopwatch.GetTimestamp();}
    static string[] Ids(Row[] t){return t.Select(x=>(string)x["id"]).ToArray();}
    static Row[] Snapshot(string parent,string name){var p=Path.Combine(parent,name);DataOperation(p,null,null,"导出当前库…");Wait("NOT_EXPORTED",()=>File.Exists(Path.Combine(p,"manifest.json"))&&Has("导出完成"));var j=(Row)new System.Web.Script.Serialization.JavaScriptSerializer{MaxJsonLength=8000000}.DeserializeObject(File.ReadAllText(Path.Combine(p,"manifest.json")));var ts=((object[])j["turns"]).Cast<Row>().ToArray();Require(Ids(ts).Distinct().Count()==ts.Length,"IDENTITY");Console.WriteLine("SNAP "+name+" "+ts.Length+" "+String.Join(",",ts.Select(t=>((string)t["id"]).Substring(0,8)+":"+t["state"])));return ts;}
    static void End(string exe,string sha,Row[] ts){CloseCurrent();using(var host=new HostPipe(Path.GetDirectoryName(exe))){var v=OpenHostSource(host,sha);Require(Ids(((object[])v["turns"]).Cast<Row>().ToArray()).SequenceEqual(Ids(ts)),"HOST_IDS");}}
    static long Post(IntPtr b){Require(b!=zero&&PostMessage(b,BM_CLICK,zero,zero),"POST_FAILED");return T();}
    static void Ready(IntPtr b){Wait("BUTTON_DISABLED",()=>b!=zero&&IsWindowVisible(b)&&IsWindowEnabled(b));}
    static long CancelActive(IntPtr cancel){long start=T();while(M(T(),start)<1500&&!IsWindowEnabled(cancel))Thread.SpinWait(50);Require(IsWindowEnabled(cancel),"CANCEL_NOT_ENABLED");Thread.Sleep(45);Require(IsWindowEnabled(cancel),"CANCEL_WINDOW_MISSED");return Post(cancel);}
    static int SeparateCancel(string exe,string tmp,bool inside){
       Process.GetCurrentProcess().PriorityClass=ProcessPriorityClass.High;app.PriorityClass=ProcessPriorityClass.High;
       Click("导入演示 PDF");Wait("DEMO",()=>Has(DemoSha)&&Has("本机读回 · 0 轮"));SelectScopeKeys(1);IntPtr gen=Button("生成阅读卡"),cancel=Button("取消本轮");Post(gen);CancelActive(cancel);Wait("INITIAL_CANCEL",()=>Button(R)!=zero&&IsWindowEnabled(Button(R))&&Has("已取消本轮；未保存答案"));var one=Snapshot(tmp,"first-cancel");Require(one.Length==1&&(string)one[0]["state"]=="cancelled","INITIAL_NOT_CANCELLED");IntPtr retry=Button(R),g=GetParent(Button("设置 / 数据…"));Ready(retry);int th=GetDoubleClickTime();long f0=T(),f1=Post(retry),cc=CancelActive(cancel);long stat=T();while(M(T(),stat)<2000){if(IsWindowEnabled(retry)&&IsWindowEnabled(g)&&Has("已取消本轮；未保存答案"))break;Thread.Sleep(1);}Require(IsWindowEnabled(retry)&&Has("已取消本轮；未保存答案"),"SECOND_NOT_CANCELLED");long ready=T();Thread.Sleep(inside?10:th+100);Require(IsWindowEnabled(retry),"GUIDANCE_BUT_DISABLED");long s0=T(),s1=Post(retry);Console.WriteLine(String.Format("CANCEL_RETRY first=0..{0:F2} interveningCancel={1:F2} cancelledAndReady={2:F2} deliberateRetry={3:F2}..{4:F2} threshold={5}",M(f1,f0),M(cc,f0),M(ready,f0),M(s0,f0),M(s1,f0),th));Require(inside?M(s1,f0)<th:M(s0,f1)>th,"TIMING_NOT_ESTABLISHED");Thread.Sleep(2000);var after=Snapshot(tmp,"after-explicit-cancel-and-retry");Require((after.Length==2||after.Length==3)&&Ids(after).Take(1).SequenceEqual(Ids(one))&&after.Take(2).All(t=>(string)t["state"]=="cancelled"&&(string)t["reason"]=="CANCELLED"&&t["answer"]==null),"CANCEL_HISTORY");if(after.Length==3){Require((string)after[2]["state"]=="ok","NOT_SUCCESS");End(exe,DemoSha,after);Console.WriteLine("EXPLICIT_RETRY_ACCEPTED");return 0;}Ready(retry);Post(retry);Wait("DEFERRED_RETRY_FAIL",()=>Has("回答已保存"));var later=Snapshot(tmp,"late-recovery");Require(later.Length==3&&(string)later[2]["state"]=="ok"&&Ids(later).Take(2).SequenceEqual(Ids(after)),"RECOVERY_HISTORY");End(exe,DemoSha,later);Console.WriteLine("EXPLICIT_RETRY_DROPPED_AFTER_SEPARATE_CANCEL");return 1;
    }
    static int Main(string[] args){Console.OutputEncoding=new UTF8Encoding(false);try{Open(args[0]);Wait("EMPTY",()=>Has("测试库为空"));return SeparateCancel(args[0],args[1],args[2]=="in");}catch(Exception e){Console.Error.WriteLine(Regex.IsMatch(e.Message,"^[A-Z0-9_]+$")?e.Message:"OBSERVER_ERROR");return 2;}finally{if(app!=null)try{if(!app.HasExited){app.CloseMainWindow();if(!app.WaitForExit(4000))app.Kill();}}catch{}}}
}
'''
with tempfile.TemporaryDirectory(prefix='pov-cancel-review-') as temp:
    t = Path(temp); cs = t/'Review.cs'; driver = t/'Review.exe'
    with zipfile.ZipFile(pkg) as z: z.extractall(t)
    cs.write_bytes((base+tail).encode('utf8'))
    csc = Path(os.environ['SystemRoot'])/'Microsoft.NET/Framework64/v4.0.30319/csc.exe'
    subprocess.run([str(csc), '/nologo', '/codepage:65001', '/platform:x64', '/main:NativeFe3Smoke',
                    '/r:System.Windows.Forms.dll', '/r:System.Drawing.dll', '/r:System.Web.Extensions.dll',
                    '/out:'+str(driver), str(lite/'ui/ReadingLite.cs'), str(cs)], check=True, cwd=t)
    result = subprocess.run([str(driver), str(t/'ReadingLite/ReadingLite.exe'), str(t), mode],
                            cwd=t, timeout=160, env=dict(os.environ, TEMP=str(t), TMP=str(t)))
    raise SystemExit(result.returncode)
