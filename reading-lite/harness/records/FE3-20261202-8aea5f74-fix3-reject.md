# FE3 fix3 独审：reject｜明确取消一次重试后，下一次主动单击可能被吞掉

2026-12-02（UTC+08:00）。独审 `8aea5f74-3fbc-4e21-a7f3-4692b2ea7994`；审过前版，未参与本候选实现。实现 `01a22d9e-0cd4-7631-90d2-de32dbaadf85`。目标为普通单元 `FE3 / review`。**上一版在延迟处理时双击多建一轮的问题已关闭；恢复隔离也保持通过。本次唯一阻塞项是中等严重度的反向错误：重试期间用户明确点过「取消本轮」，界面已提示可再试、按钮已启用，随后的一次单击仍可能不创建新轮次。**

## 中｜把取消之后的新操作当作之前的双击

用随包自造演示、第 1 页、无附加 Skill，在普通优先级下操作真实 WinForms，不暂停线程。先生成卡，明确取消，得到第一个 `cancelled` ID。点「再试一次」记为 R1；**在 R1 进行中点击另一个按钮「取消本轮」**，等到状态显示「已取消本轮；未保存答案」并且重试按钮已启用，再单击一次重试，记为 R2。没有改变文章、页或动作。R2 是对**第二个已取消 ID**的首次主动重试；预期结果是 `cancelled → cancelled → ok`，而不是按同一按钮双击。

|同一 fix3，系统阈值 500 ms；时间相对 R1|R1 期间投递取消|确认已取消、重试按钮可用|R2 实际投递区间|R2 后的 Host 结果|
|---|---:|---:|---:|---|
|独审综合驱动，窗内|125.51 ms|389.69 ms|459.48–459.60 ms|**2** 个取消 ID，没有第三轮；退出 1|
|同驱动，窗外|278.05 ms|756.87 ms|1368.43–1369.11 ms|**3** 个不同 ID，第 3 轮 `ok`；退出 0|
|文末可复跑附件，窗内|79.43 ms|375.80 ms|443.63–443.75 ms|**2** 个取消 ID，`EXPLICIT_RETRY_DROPPED_AFTER_SEPARATE_CANCEL`；退出 1|
|同附件，窗外|120.01 ms|402.00 ms|1003.29–1003.74 ms|**3** 个不同 ID，第 3 轮 `ok`；退出 0|

两次窗内投递均成功返回。附件反例中，初始记录 `014c224d…`、R1 的记录 `f28e8ed8…` 都是 `card / p1 / cancelled / CANCELLED` 且无答案。R2 后等候 2 秒并经正常 UI 导出，仍只有这两条；不改任何设置，窗外再点一次才出现 `02c977f7… / ok`。对照中第 3 个 ID `4de46709…` 不需这次额外点击。每阶段比较完整 ID 及先后顺序，关窗后由同包 Host `list/open` 再核对。不是把旧提示、正在处理或模型失败误记成漏重试。没有真实模型调用或扣费证据。

这不是每次都失败：另一短探针在靠近阈值的 492.6–493.3 ms 得到了第 3 轮；另一运行的 551.4–552.5 ms 没有建立窗内前置，记未证，不计通过或失败。裁决取上表两次实际丢轮和各自同包正对照，不以单次接近边界的计时推断所有用户行为。

**原因与重送验收。** `reading-lite/ui/ReadingLite.cs:284–294,476–485,529–546`：重试按版本/动作/页/问题/Skill 比对 `lastRetryIntent` 和消息时间；取消处理只通知 Host，没有标明这次明确取消已经结束上一次输入。R2 可以在分配新 GUID 前直接返回，既无 Turn 也无原因。应区分“同一重试的第二击”和“用户明确取消后对新结果的第一次重试”。不能靠延长时间、忽略所有快速单击，或在每次失败一结束就无条件清空去重状态来修。

- **有中间取消：** 文末附件 `in` 和 `out` 都应一次 R2 即有 3 个 ID，前两轮 `cancelled / CANCELLED`、无答案，第三轮 `ok`；不要要求用户等到 500 ms 或再点一次。前置未成立单列。
- **无中间取消：** 保留下面三个调度对照，窗内双击只新增一个 ID、窗外有意单击再新增一个；保留取消原始生成后的首次重试和改页/改问题后的当前值。该发现属于正在送审的 FE3 改动，不重开 FE2。已停在审查，不自动循环整改。

## 已关闭：原双击反例与恢复隔离

- **冻结驱动。** `python -B reading-lite/harness/fe2-double-check.py --zip <ZIP>`；加 `--no-delay` 为不人为延迟。确认工具栏从启用到禁用再启用，并检查两次 `PostMessage` 成功。延迟处理时：r4 **174 ms/4 轮/退出 1**，退回的 fix2-r3 **202 ms/4 轮/退出 1**，fix3 **170 ms/3 轮/退出 0**。不延迟时 fix2-r3 与 fix3 分别 **199 ms/3**、**230 ms/3**，都退出 0。驱动的 `returnInterval` 在延迟模式包含 600 ms 等待，不是投递调用耗时；该驱动在双击后关窗，没有计量之后再单击的增量。
- **独审补足投递上下界和窗外单击。** 同一无文本件、实际按钮、普通优先级。按“初次 → 独立单击 → 双击 → 窗外单击”逐阶段导出，最后以同包 Host 对完整 ID。fix2-r3 在工具栏重新启用处延后处理：第二击 153.04–153.28 ms 投递，754.74 ms 恢复线程，**1→2→4→5**。fix3 不延迟（256.63–257.41 ms）、固定时刻延迟（255.68–256.37 ms 投递，867.14 ms 恢复）及工具栏转换处延迟（160.53–161.23 ms 投递，772.78 ms 恢复），三次均为 **1→2→3→4**，退出 0；窗外单击距第二击分别至少 1687、2357、2265 ms。都为不同的 `failed / NO_EXTRACTABLE_TEXT`，无答案。另改范围及问题后在 **299.67 ms** 内主动重试，第三个 ID 保留**新问题/第 1 页**而非原问题/全部，退出 0。独审综合驱动源 SHA `aac3053fb3fae14c5ef4f2cedda5e6eaeed9940ec444d6d1cc861f8d749960f6`。
- **恢复。** 经真实选择器导入 N/A、保存 N 四个人工字段；设置选择、长题名下切范围的实际绘制、出错导出不应用未保存 Skill 或清除重试、重复导出 `ARCHIVE_EXISTS` 均按预期。快照甲 **4 来源/4 轮/8 对象**（演示 2 轮）；程序目录另存的乙多一个演示追问。仅选择甲、清单外便笺被只读独占时，恢复到新 EXE，演示原引文可定位 `b4/p1`，N/A 各 0 轮。独审追加新窗与原窗分别再次导出，**全部 manifest 与对象字节分别等于甲和乙**，两个源快照不变；整个新恢复根只有程序和新库，程序 **258/258 规范路径及 SHA** 同候选，未夹带乙或便笺。
- 在独审临时解包里，分别移开必需的 `QUICKSTART.txt`、只改其中一个字节（大小不变）。两次均明确 `PROGRAM_MANIFEST_CONTENT`，已创建独立 SQLite、程序各只 1 文件，没有报告完整恢复。试毕还原临时文件，未动候选。扩展归档观察驱动源 SHA `9845318cc33150d75b1e21bb092124f3ea7b057ccc11b828124ba7d193d2f590`，编译/运行 0/0。

## 身份、样本与回归

- 仓库根 `E:/Working/PDF-of-View`，HEAD `419323634caa5a0141882bf9567b378fd05209ee`；保留原 dirty 树，不以 HEAD 替代未提交候选。`00071` [退回](FE3-20261202-8aea5f74-fix2-reject.md) → `00072` [begin](FE3-20261202-01a22d9e-fix3-begin.md) → `00073` [submit](FE3-20261202-01a22d9e-fix3-submit.md) 各自记录 SHA 均匹配；submit SHA `54f5d497ec1bb9d4349a8e1a71f3a01ea0693a52f5cf0337c259c7589753f2d5`。
- **唯一候选** `reading-lite/dist/fe3-20261202-01a22d9e-fix3/ReadingLite-win-x64.zip`：37,544,019 B，SHA-256 `29fa9371685e4bf9249a5a3ed8c778b1f9280fb8a0d8fa4118556462441870db`。包与构建目录 258/258 文件同字节，100,389,069 B。相对 fix2-r3（ZIP SHA `73873bce8bf8e765fdf81af6e7991c2c26213497edbd5922857d9f765b4c1958`）仅 `ReadingLite.exe`（`51c96161aa730dcba30c1536545b669961c46c3aed52c3ec71b28b9049b4ece1`）和 `program-files.json`（`5a2a46f9d6f514c09346c0385f49a651c00aba5bb7972ecae3d47a10c6f59da7`）变化；清单不含自身，257 个路径唯一且哈希匹配。只含 1,947 B 自造演示 PDF，未见用户样本、归档、便笺、数据库或驱动入包。r4 对照 ZIP SHA `26dc834037e5b819a0a63cc8dbc4f9ab884e554937c389fddd421f2bb5fcdf91`。
- `ui/ReadingLite.cs` `a14fe7b851a0ee376ab531c17cdfd57ca9a54a31418dd6014a740aa2324050cc`，`build.mjs` `2e3ebb61553a9718585e86618b21c76c2059a058eda8442b40788983c8ff2793`；双击驱动 `71e81e2cbe8e767d7b2749416ea7d0fe189fd3c5a8b0bbbb8ab73082df20b83a`，包装器 `844a4341d2c887acafbf47f92b62c83c3561fffc2da7a38de7172480268f0f0a`。FE3 驱动/包装器、FE1 包装器、README、归档契约与 submit 指纹相符；Host/profile/archive/presentation 源指纹与 FE3 基线相符。未重新构建产品。
- 根目录 `python reading-lite/harness/corpus.py list` 前后退出 0，8 篇按 SHA 排序的 `sha size\n` 摘要 `0d66f4a36f090077181105d28a9eba2fda54a2275d1fbd080de1002b51ac721a`。**N** `72431d26489450db993513a92320d0f73180b66c9e155ea7efc8e140bb834ba3`（4,420,121 B、9 页），**A** `aeff0ccc3e091dbbbb074ada8ff3618db7047facd8a6e189071eb19a280b898a`（8,710,823 B、55 页），**L** `69baf9bc753f5f57de496d45a74faee9f3afaee13df50e7b8228db1a9aa769fb`（5,722,151 B，仅 FE1 超页失败对照）。另外 5 篇只核身份。双击用自造栅格件 `9fba194c7e3e715d909fe107310ba283f264713a124d120a01ecd3230637e57b`，连续取消用随包演示；均未代替 N/A。

Windows x64 `10.0.26200`、Python `3.13.12`、随包 Node `v24.22.2`。下列均为独审亲跑，路径和选择器参数分开传入：

|命令（根目录）|退出与实际结果|
|---|---|
|`python -B reading-lite/harness/fe3-check.py --zip <fix3 ZIP> --normal <N> --target <A>`|**0**，52.61 s；实窗设置、手改、Skill、归档、新窗以及上述 4/4/8。|
|`python -B reading-lite/harness/fe2-check.py --zip <fix3 ZIP> --normal <N> --target <A>`|**0**，49.69 s；中文点读卡、精确引文、同篇追问、三类无可靠文本、取消原始生成后首次显式重试、重开无新增。N 仅本地 `FIXTURE_SAMPLE_ONLY` 拒答，A 只读。它没有取消 R1 再点 R2，不能抵消本次反例。|
|`python -B reading-lite/harness/fe1-check.py --zip <fix3 ZIP> --normal <N> --target <A> --over-limit <L>`|**0**，32.90 s；N `b1/p1`、A `b809/p4` 的同包 Host/窗口正文匹配，错块/空串不通过，超页后不换文，重开可选回。|
|`<随包 node> reading-lite/test/windows-smoke.mjs fe3-20261202-01a22d9e-fix3`|**0**，真实进程 `118400 → 123352`；精确引文、问答重开仍 2 轮，临时库 40,708 B。|
|`<随包 node> --test --test-concurrency=1 --test-reporter=tap <card.test.mjs> <pi.test.mjs> <library.test.mjs> <be1.test.mjs>`|**0**，64/64 pass，0 fail/cancelled/skipped/todo。前两组为仓内源；后两组用同字节测试文件临时镜像及 fix3 ZIP 实际解包，`LITE_BUILD=fe3-20261202-01a22d9e-fix3`。|

未测人工视觉、干净 Windows、其他平台、真实供应商或费用。未读凭据、触及正式库、外发、安装、改产品、提交或推送。临时库/论文副本、解包和驱动已回收。登记前复核最新事件仍为 `00073`，样本、源、ZIP 与展开目录未变，`current=FE3 / review`、`GF=locked`。`python reading-lite/harness/flow.py check FE3 reject` 退出 0，仅预检投影 `FE3 fix`；只登记本独审，回读即止。

<details>
<summary>可复跑附件：相同按钮序列，唯一变量为 R1 与 R2 之间的等待</summary>

将下面代码保存到本机自建临时目录的 `frozen-cancel.py`（UTF-8、LF；原脚本 SHA `1a6bbb43185cd7972f7478e5869577ba3da8d4691caaae7af3be7c89ad5dadb1`）。从仓库根分别运行 `python -B <脚本路径> <可信候选ZIP> <该ZIP完整SHA> out` 和 `python -B <脚本路径> <可信候选ZIP> <该ZIP完整SHA> in`。它只编译外部观察器，每次解包到新临时目录，不使用项目论文。退出 0 表示 R2 建了期望的第 3 轮；1 表示已核实 R2 丢失且窗外恢复成功；2 表示时序/观察前置不成立或结果不符合试验形状，不能据此判通过。本机已在同一候选各运行一次，见上表。若更换基础驱动，须先核对助手函数，而非直接删除 SHA 校验。

```python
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
       Click("导入演示 PDF");Wait("DEMO",()=>Has(DemoSha)&&Has("本机读回 · 0 轮"));SelectScopeKeys(1);IntPtr gen=Button("生成阅读卡"),cancel=Button("取消本轮");Post(gen);CancelActive(cancel);Wait("INITIAL_CANCEL",()=>Button(R)!=zero&&IsWindowEnabled(Button(R))&&Has("已取消本轮；未保存答案"));var one=Snapshot(tmp,"first-cancel");Require(one.Length==1&&(string)one[0]["state"]=="cancelled","INITIAL_NOT_CANCELLED");IntPtr retry=Button(R),g=GetParent(Button("设置 / 数据…"));Ready(retry);int th=GetDoubleClickTime();long f0=T(),f1=Post(retry),cc=CancelActive(cancel);long stat=T();while(M(T(),stat)<2000){if(IsWindowEnabled(retry)&&IsWindowEnabled(g)&&Has("已取消本轮；未保存答案"))break;Thread.Sleep(1);}Require(IsWindowEnabled(retry)&&Has("已取消本轮；未保存答案"),"SECOND_NOT_CANCELLED");long ready=T();Thread.Sleep(inside?65:th+100);Require(IsWindowEnabled(retry),"GUIDANCE_BUT_DISABLED");long s0=T(),s1=Post(retry);Console.WriteLine(String.Format("CANCEL_RETRY first=0..{0:F2} interveningCancel={1:F2} cancelledAndReady={2:F2} deliberateRetry={3:F2}..{4:F2} threshold={5}",M(f1,f0),M(cc,f0),M(ready,f0),M(s0,f0),M(s1,f0),th));Require(inside?M(s1,f0)<th:M(s0,f1)>th,"TIMING_NOT_ESTABLISHED");Thread.Sleep(2000);var after=Snapshot(tmp,"after-explicit-cancel-and-retry");Require((after.Length==2||after.Length==3)&&Ids(after).Take(1).SequenceEqual(Ids(one))&&after.Take(2).All(t=>(string)t["state"]=="cancelled"&&(string)t["reason"]=="CANCELLED"&&t["answer"]==null),"CANCEL_HISTORY");if(after.Length==3){Require((string)after[2]["state"]=="ok","NOT_SUCCESS");End(exe,DemoSha,after);Console.WriteLine("EXPLICIT_RETRY_ACCEPTED");return 0;}Ready(retry);Post(retry);Wait("DEFERRED_RETRY_FAIL",()=>Has("回答已保存"));var later=Snapshot(tmp,"late-recovery");Require(later.Length==3&&(string)later[2]["state"]=="ok"&&Ids(later).Take(2).SequenceEqual(Ids(after)),"RECOVERY_HISTORY");End(exe,DemoSha,later);Console.WriteLine("EXPLICIT_RETRY_DROPPED_AFTER_SEPARATE_CANCEL");return 1;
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
```

</details>
