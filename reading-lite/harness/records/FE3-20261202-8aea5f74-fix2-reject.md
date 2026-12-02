# FE3 fix2-r3 独审：reject｜一次双击仍可写入两个重试轮次

2026-12-02（UTC+08:00）。独审会话 `8aea5f74-3fbc-4e21-a7f3-4692b2ea7994`，审过上一包，未参与本次实现；实现会话 `01a22d9e-0cd4-7631-90d2-de32dbaadf85`。目标为唯一普通单元 `FE3 / review`。**上次因无关便笺被占用而不能恢复的问题已关闭。唯一阻塞项为中等严重度：本次也改动了重试按钮；在系统 500 ms 双击时窗内投递两次激活，候选可写入两个不同的失败 Turn，而不是一个。** 不重开 FE2，不进入 GF。

## 中｜重试去重取决于界面什么时候处理第二击

**先用送审驱动复现。** 从根运行 `python -B reading-lite/harness/fe2-double-check.py --zip <ZIP>`，只用新临时库和自造无文本件。驱动先生成一次，再作一次独立重试，最后对同一按钮双击；预期总数为 **3**。同一驱动在旧 r4：**393 ms / 500 ms、4 个不同失败 ID、退出 1**；在本次 fix2-r3：**435 ms / 500 ms、4 个不同失败 ID、退出 1**，均报 `FE2_DOUBLE_RED RETRY_DOUBLECLICK_DUPLICATE`，不是时序前置失败。送审方报告的同包 `395 ms / 3` 是他们的通过观测；这个结果不是每次都失败，也不是稳定通过。冻结驱动首击同步 `SendMessageW`，第二次只记录 `PostMessage` 调用前的时间，不检查其返回值。以下独立对照补足实际投递和逐阶段 ID。

|同一测试意图；每次用干净库|两次投递与处理条件（相对首击，ms）|Host 不同 ID 累计：初次 → 独立单击 → 双击 → 窗外单击|
|---|---|---|
|fix2-r3，正常调度，两击均 Post 成功|首击 0–0.01，第二击 254.54–255.38；不暂停|**1 → 2 → 3 → 4**，退出 0|
|fix2-r3，固定时刻延迟处理|首击同步返回 94.87，第二击 Post 346.28–346.71，约 961.26 恢复线程|**1 → 2 → 3 → 4**，退出 0|
|fix1-r3，在工具栏从忙恢复可用时延迟处理；两击均 Post 成功|首击 0–0.04，第二击 192.35–193.11，约 803.01 恢复线程|**1 → 2 → 3 → 4**，退出 0|
|**fix2-r3**，与上一行相同的驱动、操作和调度点|首击 **0–0.02**，工具栏重新启用 **186.50**，第二击 **186.81–187.05**，约 **794.15** 恢复线程|**1 → 2 → 4 → 5**，退出 1；双击多出 **1** 轮|

最后一行初次与独立单击 ID 前缀为 `9de198e5`、`fafd1628`；双击后新出现 `5c30af86` **和** `d996b2f9`。第二击返回至少 2665 ms 后才作窗外单击，单独增加 `8b7dfa68`。每阶段用 UI 正常导出的临时 manifest 比较完整有序 ID；关窗后同包 Host 的 `list/open` 读回一致。五轮均为同一版次、同一范围的 `card / failed / NO_EXTRACTABLE_TEXT`，没有答案。这是**实际存盘的重复轮次**，不是旧状态提示、计时打印或相同 ID 的重复显示。此处为本机按钮级输入；没有测物理鼠标故障率，没有真实供应商请求或费用证据。

**可复现的调度对照：** 只对自己启动的临时 EXE 操作；不改程序、不改数据库。用真实选择器导入下列栅格件，点「生成阅读卡」得 1 轮，等「再试一次（新轮次）」可用，作一次独立单击得 2 轮；间隔大于系统双击时窗。然后：

1. 先取得重试按钮、设置按钮的直接父工具栏 `actions` 的 HWND 及所属 UI 线程；对实际重试按钮 `PostMessage(BM_CLICK)`，记录调用前后 `Stopwatch` 并检查成功。从系统窗口只读观察 `IsWindowEnabled(actions)` 的 **true → false → true**；不要等重试按钮本身再次启用。
2. 观察到工具栏重启用时，仅短暂暂停该测试窗的 UI 线程，对原重试按钮再次 `PostMessage(BM_CLICK)` 并检查成功、记录调用前后，再延迟 600 ms 恢复。两次调用都在系统 500 ms 内完成才计业务结果；没有捕捉到转换或超窗是**前置未成立**。不暂停 Host，不额外投递点击。上表两个边界用例均在普通进程优先级，第二击投递前重试按钮都仍为禁用。
3. 待界面稳定，导出观察 ID；在时窗外另作一次主动单击，再取 ID，并与最终 Host 记录比对。正常调度与固定延迟探针源 SHA `4f626f07df055e5b491ed7d1b1a24e983aac747d0a4f1db4bfee537cbfcc01f4`；工具栏转换探针 `27df627a9e43ed5c7215da756791f6d4c31268fd3b5ffce73959df34dd044946`，同一个驱动 EXE 分别操作 fix1-r3、fix2-r3。

**代码与重送判据：** `reading-lite/ui/ReadingLite.cs:149–163,322–323,486–494,537–550`。按钮在 `Toggle()` 中按**当前处理时间**及 `retryHoldUntil` 重新启用；显式 `Retry()` 进入 `Send(..., true)` 后只设置新的冷却期，`lastRetryIntent` 只赋值、不用于拒绝同一次激活。`busy` 能拒绝当前正在执行的操作，不能辨别稍后才处理的旧输入。修复需区分**输入发生的时间**与**界面重新可用的时间**，不能仅调长冷却或放宽验收时窗。重送在普通、固定延迟及上述工具栏转换处均应为 **1→2→3→4**；窗内双击只新建一个 ID，窗外有意点击及取消后的首次重试仍立即有效；改范围、改问题的主动重试仍使用当前值。不要凭同包偶尔一次通过或界面按钮变灰认定关闭。

## 恢复整改：原阻塞关闭，必需文件反例仍有效

- 同一 `fe3-check.py`、同一 N/A、默认解包、未列入清单的合成 `review-local-note.txt` 只读独占：**fix1-r3** 已导出 4 来源/4 轮/8 对象，恢复只创建了新库，错误明确点名便笺，退出 **1** `RESTORE_LOCKED_NOTE_BLOCKED`；**fix2-r3** 成功打开新窗口，退出 **0**。`CopyProgram` 对源只遍历 `program-files.json` 的条目再核 SHA，不再枚举程序根寻找同哈希文件；随包说明名称全 ASCII。
- 另在独立临时库用演示造甲（2 轮）和乙（程序目录下，增加第 3 轮且题名不同），始终只选甲。在同一个 fix2-r3 原窗依次测试**便笺关闭、独占、释放**：每次打开的新 EXE 路径都在新恢复根；程序 **258/258 个相对路径及 SHA** 与候选一致；只有程序和新库，未夹带乙的 manifest 或便笺。定位 `b4/p1` 命中；新库再导出的 manifest 和各对象与甲逐字节一致，包括两个原 ID。改新库题名不污染原库；原窗最后再导出仍与三轮乙逐字节一致。甲、乙和便笺均未被更改。
- 在同一场景、便笺独占时，分别移开临时解包内的 `QUICKSTART.txt`，和仅改变该文件一个字节（大小不变）。两次均为 `PROGRAM_MANIFEST_CONTENT`、「恢复已创建但未完全打开」：已有新 SQLite，程序目录只有 1 文件，未出现新窗口。放回正确内容后恢复正常。另用 `metadata_encoding='gbk'` 规范名解包，**fix1-r3 和 fix2-r3** 都能在便笺占用时成功，新窗读回甲，258 项完全一致。修复没有以跳过校验换取成功。
- 上述独审归档驱动最终源 SHA `eed0a3f7ba8fdbd030ae3ad6c75990eddfd9d736732a914692df8e2350073c5f`，编译 0，三组运行各退出 0。早期观察代码错用了反序列化数组类型、误认库名为 `library.db`（等待超时，实际为 `reading-lite.sqlite`）及尝试读取已退出的非直接子进程 ExitCode；不计为产品失败或通过。最终逐项核对的是新进程窗口、退出等待和数据，而非该 ExitCode。

## 候选、真实样本与其余回归

- 根 `E:/Working/PDF-of-View`；HEAD `419323634caa5a0141882bf9567b378fd05209ee`，保留 dirty 工作，未以 HEAD 代替包身份。`00068` [上轮退回](FE3-20261201-8aea5f74-fix1-reject.md) → `00069` [begin](FE3-20261201-01a22d9e-fix2-begin.md) → `00070` [submit](FE3-20261201-01a22d9e-fix2-submit.md) 三份记录的 SHA 均匹配；送审记录 SHA `b6aab49de381718b213c9e9c8dd27ad6914d9df4351a16976f5c851381945bdf`。
- **唯一候选** `reading-lite/dist/fe3-20261201-01a22d9e-fix2-r3/ReadingLite-win-x64.zip`，37,543,962 B，SHA-256 `73873bce8bf8e765fdf81af6e7991c2c26213497edbd5922857d9f765b4c1958`。ZIP 与构建目录 258/258 文件同字节，逻辑 100,389,069 B。清单 `f23f0f1cb1074512bdd6332a39a227778ecc3b3f7f2b615b091d0cb4a0222925` 与 257 个不含自身的唯一条目逐项匹配；EXE `f29644b81de0ebe8917b4ce774f70301e27854c9452df26740abce3c09a67911`。相对退回的 fix1-r3（`797668c0bb5d335f78d73d30255caff9e587541cdf1cd29132add8fda7422b99`）仅 EXE、清单内容变化，说明书改为 `QUICKSTART.txt`、字节未变。未见样本副本、外加归档、便笺、数据库或驱动入包；唯一 PDF 为 1,947 B 自造演示。双击旧 r4 对照 ZIP SHA `26dc834037e5b819a0a63cc8dbc4f9ab884e554937c389fddd421f2bb5fcdf91`。
- 源：`ui/ReadingLite.cs` `6167cafa9f7c2053600a68c38c76135793ad86bb290f598d84c2d1cab0fcc451`，`build.mjs` `2e3ebb61553a9718585e86618b21c76c2059a058eda8442b40788983c8ff2793`；`NativeFe3Smoke.cs` `a555a6905b7d93c814ebd355f30cd6d60fe1355b8b4d4b5696c5c3a6cc067d0c`，`NativeFe2DoubleSmoke.cs` `7d635f2f4c4383c18569fe46225708a42e456ff8eb80d5119384bdb5f523869a`。FE1、FE3、双击包装器与 README、归档契约指纹均符合 submit；Host、profile、archive、presentation 符合既有 FE3 源指纹。未重新构建产品。
- `python reading-lite/harness/corpus.py list` 前后均退出 0；8 篇按 SHA 排序的 `sha size\n` 清单摘要 `0d66f4a36f090077181105d28a9eba2fda54a2275d1fbd080de1002b51ac721a`。**N** `72431d26489450db993513a92320d0f73180b66c9e155ea7efc8e140bb834ba3`（4,420,121 B），**A** `aeff0ccc3e091dbbbb074ada8ff3618db7047facd8a6e189071eb19a280b898a`（8,710,823 B），**L** `69baf9bc753f5f57de496d45a74faee9f3afaee13df50e7b8228db1a9aa769fb`（5,722,151 B，仅 FE1 超页对照）。其余 5 篇仅核 SHA/大小。双击用的是合成件 `tests/fixtures/pdfs/raster-no-text.pdf`，SHA `9fba194c7e3e715d909fe107310ba283f264713a124d120a01ecd3230637e57b`；没有用它代替真实论文覆盖。

Windows x64 `10.0.26200`，Python `3.13.12`，随包 Node `v24.22.2`。以下为本轮亲跑，参数均作独立 argv；`<ZIP>` 指上列候选，基线另标。

|根目录命令|实际结果|
|---|---|
|`python -B reading-lite/harness/fe3-check.py --zip <ZIP> --normal <N> --target <A>`|fix1-r3 **1**（69.59 s）、fix2-r3 **0**（78.60 s）。真实选择器选 N 9 页、A 55 页，N 四个人工字段及两文 0 轮在新窗重读；快照甲合计 4 来源/4 轮/8 对象，其中演示 2 轮。长短题名范围提示绘制、关闭/失败导出不应用未存 Skill 或清除重试、显式保存 Skill 及相应范围/格式、重复导出 `ARCHIVE_EXISTS` 通过。|
|`python -B reading-lite/harness/fe2-double-check.py --zip <ZIP>`|旧 r4 **1**、本候选 **1**。原因、独立区分窗内/窗外的实测见首节，不计为通过。|
|`python -B reading-lite/harness/fe2-check.py --zip <ZIP> --normal <N> --target <A>`|**0**。单页主动生成中文卡、精确引文定位、同篇追问、取消与首次显式重试、三类缺证据提示、重开无新增通过；N 仅本地 fixture 拒答（非真实生成）、A 只读。|
|`python -B reading-lite/harness/fe1-check.py --zip <ZIP> --normal <N> --target <A> --over-limit <L>`|**0**。N `b1/p1`、A `b809/p4` 的同包 Host/窗口正文匹配，错块/空正文不能通过；L 失败不换文，重开可重新选中。|
|`<随包 node> reading-lite/test/windows-smoke.mjs fe3-20261201-01a22d9e-fix2-r3`|**0**，进程 `120236 → 109560`；精确引文、提问及回答重开仍 2 轮，专用测试库 40,708 B。|
|`<随包 node> --test --test-concurrency=1 --test-reporter=tap <card.test.mjs> <pi.test.mjs> <library.test.mjs> <be1.test.mjs>`|**0**，64/64 pass，0 fail/cancelled/skipped/todo。前两份为仓内源，后两份用同字节临时测试镜像及候选 ZIP 的实际解包，`LITE_BUILD=fe3-20261201-01a22d9e-fix2-r3`。|

未测真实供应商、论文生成质量/费用、人工视觉、干净 Windows 或其他平台。没有读凭据、使用正式库、外发、安装、提交或推送；自建驱动、库和归档已回收，未改产品。登记前复核 `00070`、候选、源、样本与 `current=FE3 / review` 未变；`python reading-lite/harness/flow.py check FE3 reject` 退出 0（预检投影 `FE3 fix`）。依本记录登记、回读后停止，不自行整改或操作门禁。
