# FE3 fix1-r3 独审：reject｜恢复仍会尝试读取不在程序清单里的文件

2026-12-01（UTC+08:00）。独审 `8aea5f74-3fbc-4e21-a7f3-4692b2ea7994`；曾审查 r4，未参与本候选实现。整改实现 `01a22d9e-0cd4-7631-90d2-de32dbaadf85`。**上次四个原例均已关闭。本次退回只有一个中等严重度的产品阻塞项：在送审驱动使用的 ZIP 解包方式下，一个与归档和程序均无关、正被占用的普通便笺，就能阻止恢复后的新窗口打开。** 新库已经创建，界面也如实提示部分完成；不是原库损坏或旧的明文归档夹带再次发生。

## 阻塞项：文件名兼容处理超出了程序清单

**复现不需要改包或改清单。** 从仓库根用 `fe3-check.py` 同样的 Python `zipfile.ZipFile(zip).extractall(新临时目录)` 解开原始 r3 ZIP。257 个程序条目字节齐全；其中一个顶层中文说明文件的**解出名称**不是清单中的规范名。只用随包自造演示，通过窗口生成第 1 页的卡、追问，改题名，导出快照甲（2 轮）；原窗再改题名并增加独有追问，导出快照乙（3 轮）到程序目录内的普通子目录。另在程序根放一个自造、未列入 `program-files.json` 的 `review-local-note.txt`。**每次都只选甲**，恢复到各自空的本机父目录：

|唯一变化|实际新窗口 / 磁盘结果|
|---|---|
|便笺已关闭|新窗打开。恢复程序 258 个文件的**规范相对路径及逐文件 SHA** 与已核定候选完全一致。只见甲的两个原 Turn ID、同 version/parse 和 `b4/p1`；改新库题名不动原库。|
|同一便笺被另一进程只读独占（`FileShare.None`）|未打开新窗。提示「恢复已创建但未完全打开」，复制失败的异常**点名这个未选便笺**。新 SQLite 已存在，程序目录仅有 256 个文件，0 个额外文件。|
|释放便笺，不改包、不改归档|新窗再次打开，程序恢复为 258/258 项路径及 SHA 完全一致，甲的原 ID、题名、引文再次读回。|

三次操作后，甲、乙的文件集合与各文件 SHA 均未改变；三个恢复根均无乙的 manifest。原库保留后来第 3 轮，便笺字节不变。另用 `ZipFile(zip, metadata_encoding='gbk')` 从**同一 ZIP**解出所有规范名，同一合成便笺被独占时恢复仍成功，程序 258 件且无便笺副本。排除了归档本身错误，以及“程序目录有一个打开的文件就不能复制”的解释。未使用真实论文、私人文件或凭据做此反例。

**原因与严重度：** `reading-lite/ui/ReadingLite.cs:653–696` 的 `CopyProgram` 在顶层清单路径缺失时调用 `Directory.GetFiles(root).FirstOrDefault(f => FileSha(f) == expectedHash)`。它不是只打开一个确定的编码别名，而是依次打开无关文件求哈希，直到匹配或异常。新实现限定了**复制出的内容**，却没有同样限定这个兼容分支的**读取范围**。实测影响为有效归档恢复中断；没有观察到便笺内容被复制或外发。**中，阻塞 FE3**，因为同一受支持候选和归档能否恢复不应取决于一个清单外文件是否被占用。

**重送验收：** 保留上表的关闭→占用→释放三次对照和规范名正对照。恢复时只访问已核定的程序路径，兼容时也只访问明确、有限的已知名称；不得把扫描所有顶层文件再忽略读取错误当成修复。可在打包时消除文件名歧义，或限定别名并继续核哈希。不要求关闭、删除或移动便笺。四种情形下都应能启动只含甲的新库，程序文件集合和 SHA 与新候选完全相符，原库与两个归档不变；**真正缺失或内容不符的必需程序文件**仍须明确报错，不可跳过校验冒充成功。

## 上次退回项的复核

|原项|本次实际证据|
|---|---|
|R1 高：未选择快照乙被一起复制|同一主驱动在 r4 复现 `RESTORE_PROGRAM_DATA_LEAK`，r3 不复现。独审双快照实测进一步比对全部文件、两轮 ID、两源归档和新旧库题名，见上表。**原夹带关闭**，只余上述新出现的别名读取问题。|
|R2 中：225 字题名遮住发送前提示|同驱动 r4 报 `HINT_VISUAL_STALE`，r3 通过。独审在实际 **980×600** 窗口，以键盘 Home/End 切换全部与第 1 页；8 字符和 225 字题名时，提示区域的实际绘制摘要均由 `226F40025AB58DEB` 变为 `16B49026C25E7D66`。同一个提示控件文本含相应范围、Skill、fixture-v1/零外发、不可见图表与正确的 SHA 前 12 位。仅改变范围不新增轮次，不保存或输出图像。|
|R3 中：数据操作应用未保存的 Skill 或清除重试|主驱动 r4 报三项设置错误，r3 均通过。独审对全无文本件显式应用“同篇简要追问”，先全范围问一次，再改选第 1 页并改问题。未保存的“单页重点卡”分别经过**失败恢复、成功导出、成功恢复**，原窗仍保留已应用的追问 Skill 和重试按钮。点一次重试后，导出记录恰为 `ALL/原问题 → p1/新问题` 两个不同 ID，均为 `ask / failed / NO_EXTRACTABLE_TEXT`、同一 `selected/markdown` profile、无答案。设置明示仅本窗口生效，重开为无附加 Skill，原轮不变。|
|R4 中：双击 4 轮与计时证据不一致|冻结驱动延迟第二击处理，r4 为 **271 ms / 500 ms → 4** 个不同失败 ID，r3 为 **250 ms / 500 ms → 3**。其首击是同步 `SendMessageW`，第二击是 `PostMessageW`。独审另在默认进程优先级、不暂停 UI 的情况下使**两击均成功 `PostMessage`**，记录调用前后：第 1 击约 0 ms，第 2 击 254.2–256.3 ms，再次单击不早于 1021.1 ms。初次→独立单击→窗内两击→窗外单击累计 **1→2→3→4**，Host 最终 4 个不同失败 ID。取消后首次重试由 FE2 主矩阵验证。只证明本地按钮行为，不推断真实费用。|

**低，文档不阻塞：** `reading-lite/README.md:95` 的 FE3 复现说明仍写“3 来源/2 轮/6 对象”；当前 r3 主矩阵实际为 **4 来源/快照甲 4 轮/8 对象**，其中演示为 2 轮。不要把演示轮数当整库轮数。

## 候选、输入与可复跑命令

- 仓库根 `E:/Working/PDF-of-View`；HEAD `419323634caa5a0141882bf9567b378fd05209ee`，保留已有 dirty 树，`reading-lite/` 未跟踪。事件 `00065` [退回](FE3-20261201-8aea5f74-reject.md) → `00066` [整改开始](FE3-20261201-01a22d9e-fix1-begin.md) → `00067` [送审](FE3-20261201-01a22d9e-fix1-submit.md) 的记录 SHA 均匹配；本次送审记录 SHA `810250983b45744629b8367dbcc386f1f2c9ba60eaff0afb5c8c3dbeb0656bf6`。
- **r3**：`reading-lite/dist/fe3-20261201-01a22d9e-fix1-r3/ReadingLite-win-x64.zip`，37,544,203 B，SHA-256 `797668c0bb5d335f78d73d30255caff9e587541cdf1cd29132add8fda7422b99`。**r4 仅作对照**：`reading-lite/dist/fe3-20261201-01a22d9e-r4/ReadingLite-win-x64.zip`，37,530,345 B，`26dc834037e5b819a0a63cc8dbc4f9ab884e554937c389fddd421f2bb5fcdf91`。
- r3 ZIP 与展开目录 **258/258** 项同字节，100,389,583 B。相对 r4 仅改变 `ReadingLite.exe`（`8084a6ff88ae7cc08f1e2a91e09819bcb5e6806f545ae2fb1dbad424945cbdb7`）并新增 `program-files.json`（40,372 B，`c59079ccfe93eb615aa6be473ca03f4daf12699a9aee54e09157f6a198b1c115`）；清单不含自身，余下 257 项路径唯一、齐全、SHA 均匹配。唯一 PDF 为 1,947 B 自造演示，无用户样本副本、另存归档、SQLite 或测试驱动入包。这里核的是指定本地包，不宣称清单是数字签名。
- `ui/ReadingLite.cs` `152304c0d6fa891d5aa2095af84bf13c1b582bf2d75e4e860fc9058788afd0bb`，`build.mjs` `6b5ec3599611e34d974ccd022d2c0e5aaf791a44fed0352dbf49b5e368db8997`。FE3 driver `4bd9c36f069c03422687aa68ac18e7ea56d37b66fcf85a316f79a699664f14c7`、wrapper `5f02a95cc203b56ed400c8843778f4f8ac99f8c118d20a6d59117cbcc5b428d0`，双击 driver `8901cb0600fca1f83286ac0832c7b4c1956bbba22e2d9b35e670e7010aeee0bf`。双击 wrapper、README、归档契约及未变的 Host/profile/archive/presentation 源指纹亦已核对。未重建产品。
- `python reading-lite/harness/corpus.py list` 前后退出 0，同一组 8 个 SHA/大小不变。**N** `72431d26489450db993513a92320d0f73180b66c9e155ea7efc8e140bb834ba3`（4,420,121 B）、**A** `aeff0ccc3e091dbbbb074ada8ff3618db7047facd8a6e189071eb19a280b898a`（8,710,823 B）经真实文件对话框选入。FE3 核 N 的 9 页、人工四字段，A 的 55 页，两篇在临时归档往返中仍各 0 轮；FE2 对 N 仅本地固定拒答，A 只读。**L** `69baf9bc753f5f57de496d45a74faee9f3afaee13df50e7b8228db1a9aa769fb` 只用于 FE1 超页失败回归，另外 5 篇仅核 SHA/大小。栅格件 SHA `9fba194c7e3e715d909fe107310ba283f264713a124d120a01ecd3230637e57b`。演示没有替代真实样本。

Windows x64 `10.0.26200`，Python `3.13.12`，核验随包 Node `v24.22.2`；下表为独审亲跑，路径和样本值用独立 argv 传入。

|命令/检查|退出与结果|
|---|---|
|`python -B reading-lite/harness/fe3-check.py --zip <zip> --normal <N> --target <A>`|r4 **1**（78.95 s），五项业务 RED：`HINT_VISUAL_STALE,SETTINGS_FAILED_RETRY_CLEARED,SETTINGS_UNSAVED_APPLIED,SETTINGS_UNSAVED_RETRY_CLEARED,RESTORE_PROGRAM_DATA_LEAK`。只换 r3 **0**（58.69 s），实窗及恢复 EXE 通过，4/4/8。|
|`python -B reading-lite/harness/fe2-double-check.py --zip <zip>`|r4 **1** `RETRY_DOUBLECLICK_DUPLICATE`；r3 **0**。均达到控件重新启用及时序前置，见 R4。|
|`python -B reading-lite/harness/fe2-check.py --zip <r3> --normal <N> --target <A>`|**0**；显式点读、中文卡与 `b4/p1`、追问、取消/重试、三种无可靠文本与重开通过。|
|`python -B reading-lite/harness/fe1-check.py --zip <r3> --normal <N> --target <A> --over-limit <L>`|**0**；N `b1/p1`、A `b809/p4` 的 Host↔窗口正文匹配，错块/空控件拒绝、超页后保留原文、重开选回通过。|
|独审临时外部驱动，使用上述同一 EXE、专属库及仅自造输入|双快照/便笺三对照编译/观察 **0/0**，源 SHA `fc5882d12540f8e0d9d0d4b66860e7eae532c9f4f1ba9f0b312bac370851e995`（0 表示观察完成，不是产品通过）。规范名/提示/设置 **0/0**，`a481b109186dc6092dca22808d9e1f05a551a72ed92e644fb9a96b1af6e5392a`。先前该探针重复声明 Win32 函数，编译退出 1，未启动候选，不计业务结果。双投递/窗外单击 **0/0**，`f48533a8fc7440006e6ffebef4c54dd2ba6f2d2f5e8b01f9d0c374d4929f35b8`。|
|`<随包 node> reading-lite/test/windows-smoke.mjs fe3-20261201-01a22d9e-fix1-r3`|**0**；两个实际进程 `120320 → 69868`，精确引文和问答重开仍 2 轮，专属测试库 40,708 B。|
|`<随包 node> --test --test-concurrency=1 --test-reporter=tap <card.test.mjs> <pi.test.mjs> <library.test.mjs> <be1.test.mjs>`|**0**；64/64 pass，0 fail/cancelled/skipped/todo。前两组仓内源，后两组用测试文件同字节的临时镜像及本次实际解包，`LITE_BUILD=fe3-20261201-01a22d9e-fix1-r3`。|

未测人工视觉、干净 Windows、其他平台或真实供应商质量/费用。未改产品、触及真实凭据/正式库、外发内容、安装、提交或推送；本次自建临时库、归档和探针均已回收。登记前再次核对 `00067`、候选及相关源、样本未变，`current=FE3 / review`、`GF=locked`。`python reading-lite/harness/flow.py check FE3 reject` 退出 0，预检投影 `FE3 fix`。按本记录登记、回读后停止，不启动整改或 GF。
