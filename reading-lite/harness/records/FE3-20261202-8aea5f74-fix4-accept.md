# FE3 fix4 独审：accept｜明确取消后可立即重试，连续双击仍只建一轮

2026-12-02（UTC+08:00）。独审会话 `8aea5f74-3fbc-4e21-a7f3-4692b2ea7994`；曾审查前版并提供复现附件，未参与本候选整改。实现会话 `01a22d9e-0cd4-7631-90d2-de32dbaadf85`。入场为普通单元 `current=FE3 / review`。

**接受本次 fix4。** 上轮中等阻塞项已关闭：同一冻结附件在 fix3 复现「明确取消后再点无新轮」，在 fix4 的窗内、窗外均为一次单击即产生第三个成功 ID。没有中间取消时双击只多一个 ID；取消后不点则没有新 ID。真实样本、恢复隔离及受影响回归也通过。**本次未发现阻塞性产品缺陷。** 接受只适用于下列包与本机离线范围，不是 GF 批准或发行结论。

## 取消与重试：按实际输入和保存的 ID 裁决

先在干净临时库导入随包自造演示，选第 1 页：生成卡并取消；单击重试 R1，在 R1 进行中明确点击「取消本轮」。等到已取消提示出现、重试按钮可用，再只点一次 R2。系统双击时窗为 500 ms。下表时间相对 R1，区间为 R2 投递调用前后；不是 Host 完成耗时。

|同一冻结附件与按钮序列|R1 期间点击取消|已取消且可用|R2 投递区间|实际结果|
|---|---:|---:|---:|---|
|fix3，窗内|100.64 ms|282.41 ms|359.38–360.38 ms|**退出 1**。只有 `2bd77bab…`、`7a33ac9f…` 两条取消记录；窗外额外点击才有第三轮 `ok`。|
|**fix4，窗内**|116.73 ms|306.28 ms|373.25–373.69 ms|**退出 0**。`37389f87… / cancelled → f8846a52… / cancelled → 27be9e86… / ok`，无需再点。|
|fix3，窗外|101.19 ms|266.45 ms|878.49–878.52 ms|**退出 0**，三个不同 ID。|
|**fix4，窗外**|123.84 ms|338.34 ms|941.80–943.04 ms|**退出 0**，`8af35f1c… → 1b60a30a… → b7345aff…`，第三轮 `ok`。|

原附件直接取自[上轮独审记录](FE3-20261202-8aea5f74-fix3-reject.md)，与当前 `harness/frozen-cancel.py` 字节相同。前两轮均为 `cancelled / CANCELLED`、无答案；不仅看状态栏，也核对本地导出的有序完整 ID 与关窗后同包 Host 的 `list/open`。另以送审的 `frozen-cancel-priority.py` 做同一窗内对照：fix3 在 **295.81–296.16 ms** 漏掉 R2，退出 1；fix4 在 **352.68–352.72 ms** 接受 R2，退出 0。两份脚本差异仅为把观察器和被测临时 App 的进程优先级调为 High、窗内附加等待由 65 ms 改 10 ms；断言未变。普通优先级的主证据已独立成立。

**不主动点击的反例：** 在第二次明确取消后不投递 R2，等候 1.4 秒，经 UI 导出，再关闭、重开、再次导出。始终只有 `f64408ad…` 和 `cc8516ba…` 两个原 ID，均为第 1 页、取消且无答案；最终 Host 读回一致，退出 0。观察脚本 SHA `e76617b8e5a30a7828313167814515d5f9c2b9a0d5015160de564d33bd7133f7`。

**无中间取消的反例：** 使用自造无文本件。冻结双击驱动下，旧 r4 延迟处理为 **223 ms / 4 轮 / 退出 1**；fix4 普通模式 **209 ms / 3 轮 / 退出 0**，延迟模式 **184 ms / 3 轮 / 退出 0**。三次均捕获工具栏启用→禁用→启用，第二击成功投递。再用独立驱动（普通进程优先级）逐阶段核对同一版次的失败 ID：

|包及调度|时窗内第二击投递|恢复处理或返回|初次 → 独立单击 → 双击 → 窗外单击|
|---|---:|---:|---|
|曾退回的 fix2-r3，工具栏重新启用处延迟|208.22–209.44 ms|820.79 ms|**1→2→4→5**，退出 1；多一个 ID。|
|fix4，不延迟|256.67–257.16 ms|257.16 ms|**1→2→3→4**，退出 0。|
|fix4，固定时刻延迟|257.30–257.88 ms|871.16 ms|**1→2→3→4**，退出 0。|
|fix4，工具栏重新启用处延迟|151.00–151.71 ms|759.18 ms|**1→2→3→4**，退出 0。|

独立驱动检查两次 `PostMessage` 成功、投递上界小于 500 ms；延迟时仅暂停自己启动的临时 UI 线程 600 ms，不延迟第一击、不暂停 Host。每阶段从归档取 ID，关窗再由 Host 核对；所有记录均为 `failed / NO_EXTRACTABLE_TEXT`，没有答案。fix4 的窗外单击距第二击至少 1598 ms。另在同一失败追问上改问题并把范围从全部改为第 1 页；**258.31 ms** 内再次主动重试，第三个不同 ID 使用新问题/第 1 页，未误去重或恢复旧范围，退出 0。独立驱动源 SHA `696e9356d57d9424d8e5bc9091f08858fdeaf06a956569962267f3adf1c8bf04`。

**低，证据口径，不阻塞：** 仓内双击驱动的延迟模式 `returnInterval` 包含受控等待，不是 `PostMessage` 本身耗时；其最终总数 3 也不单独证明随后窗外点击有效。上表用实际调用上下界与单独的第四阶段补足，未推断物理鼠标故障率或供应商费用。

## FE3 实窗与用户数据

- N、A 均经真实文件对话框导入。N 的题名、发表日期、有序作者、第一署名机构四项人工修改在新窗与 Host 均读回；N 9 页、A 55 页，两文在 FE3 的快照/恢复中各为 0 轮。演示的页卡和追问分别保存正确的 `card/page/card_json` 与 `ask/selected/markdown` profile；动作或范围不合适时不制造答案，点击卡片引文能在第 1 页精确选中 `b4` 原句。
- 在实际 **980×600** 窗口，普通 8 字符题名和 225 字题名从“全部”改到“第 1 页”，发送提示区域的绘制摘要均从 `226F40025AB58DEB` 变为 `16B49026C25E7D66`。同一可见提示控件含范围、Skill、fixture-v1/零外发、不可见图表说明及正确文章 SHA 前缀；只取摘要，不保存图像。设置弹窗明示明文归档、0 工具和 Skill 仅本窗口有效。关闭设置、未保存选项后失败导出不误应用 Skill 或清空重试；重复导出拒绝 `ARCHIVE_EXISTS`。
- 选择快照甲（**4 来源/4 轮/8 对象**，演示 2 轮），而程序目录内另有快照乙（多一个演示追问，合计 5 轮），并只读独占清单外的 `review-local-note.txt`。新 EXE 的路径在本次新恢复根中；整个根只有程序和新库，程序 **258/258 相对路径及 SHA** 与候选 ZIP 一致，没有乙的 manifest 或便笺。由新窗再次导出的所有文件逐字节等于甲；只改新库演示题名，原窗再次导出的所有文件仍逐字节等于乙。两个输入快照未变。
- 从空归档目录恢复返回 `ARCHIVE_LAYOUT`，目标无残留。另在临时解包中分别移走必需的 `QUICKSTART.txt`、仅改其一个字节而保持大小；两次均有 `PROGRAM_MANIFEST_CONTENT` 和“已创建但未完全打开”提示，磁盘已有新 SQLite、程序只有 1 文件，未把部分恢复报为完整成功。未改候选包或原库。扩展观察驱动编译/运行 **0/0**，源 SHA `a35e3509aaa095e41b948650580ca56debba91bea3a856b6ba719b7ef0b14bea`。

## 候选与样本身份

- 根 `E:/Working/PDF-of-View`；HEAD `419323634caa5a0141882bf9567b378fd05209ee`，已有 dirty 树与未跟踪 `reading-lite/` 保留。事件 `00074` [退回](FE3-20261202-8aea5f74-fix3-reject.md) → `00075` [begin](FE3-20261202-01a22d9e-fix4-begin.md) → `00076` [submit](FE3-20261202-01a22d9e-fix4-submit.md) 的记录 SHA 均匹配；submit SHA `2f9348b080d8b25deea3ca06c1f527c8314f70b03ed61e11c74ae2ae3de5ee82`。
- **唯一接受的候选** `reading-lite/dist/fe3-20261202-01a22d9e-fix4/ReadingLite-win-x64.zip`，37,544,031 B，SHA-256 **`9403f7609d64e4cce4dcee19094fe3d75b7880f26aaaa9f3d55b7ca1644a34d2`**。258/258 个包文件与构建目录同字节，逻辑 100,389,069 B；清单不含自身，其余 257 条路径唯一、SHA 齐全。相对 fix3（ZIP `29fa9371685e4bf9249a5a3ed8c778b1f9280fb8a0d8fa4118556462441870db`）仅 `ReadingLite.exe`（`d99ffc68edcb26a0ac9b395e63dbe5d032f059f5167e3e06ea1645029d7a408b`）及 `program-files.json`（`b6c8c8e5b89e36f41798953e6492a93303d8744c444aeb3e6ce644dffca446c7`）变化。包内唯一 PDF 是 1,947 B 自造演示，无项目样本副本、另存归档、数据库、便笺或测试驱动。
- `ui/ReadingLite.cs` SHA `93418d7d04dc2879d1b5d20b85aba7d56b3f6ea74fd6b55557a697be710d0b3e`。仅在内存移除 `cancel.Click` 的 `turn != null` 分支中 `host.Cancel(turn)` 后新增的两条字段重置语句，所得 SHA 精确等于 fix3 的 `a14fe7b851a0ee376ab531c17cdfd57ca9a54a31418dd6014a740aa2324050cc`。没有在普通失败时清空去重状态。`build.mjs`、FE1/FE3/双击包装器、FE3/双击驱动、两份取消脚本、README 和归档契约均核对送审指纹；Host/profile/archive/presentation 源核对 FE3 基线。未重建产品。
- 根目录 `python reading-lite/harness/corpus.py list` 前后退出 0。8 篇按 SHA 排序的 `sha size\n` 摘要 `0d66f4a36f090077181105d28a9eba2fda54a2275d1fbd080de1002b51ac721a`。**N** `72431d26489450db993513a92320d0f73180b66c9e155ea7efc8e140bb834ba3`（4,420,121 B），**A** `aeff0ccc3e091dbbbb074ada8ff3618db7047facd8a6e189071eb19a280b898a`（8,710,823 B），**L** `69baf9bc753f5f57de496d45a74faee9f3afaee13df50e7b8228db1a9aa769fb`（5,722,151 B，只作 FE1 超页失败对照）。其余 5 篇只核 SHA/大小。自造栅格件 `tests/fixtures/pdfs/raster-no-text.pdf` SHA `9fba194c7e3e715d909fe107310ba283f264713a124d120a01ecd3230637e57b`；演示和栅格件都没有替代真实样本覆盖。

## 复跑入口与边界

Windows x64 `10.0.26200`、Python `3.13.12`、随包 Node `v24.22.2`。以下均为独审亲跑；从仓库根把 ZIP、SHA、模式等作独立 argv 传入，不读正式库。基线 RED 与当轮候选结果分开计。

|命令|验收结果|
|---|---|
|`python -B reading-lite/harness/frozen-cancel.py <ZIP> <该ZIP完整SHA> <in或out>`|见首表。附件 SHA `1a6bbb43185cd7972f7478e5869577ba3da8d4691caaae7af3be7c89ad5dadb1`；同参数用 `frozen-cancel-priority.py … in`（`17cfe1dcd34cff6329455ed1f70a4c12c8d0aa455e405e6a8e4b4eebaa3e579f`）做第二组对照。时序不成立只能记未证，不能以此算通过。|
|`python -B reading-lite/harness/fe2-double-check.py --zip <ZIP>`，普通模式加 `--no-delay`|r4 `26dc834037e5b819a0a63cc8dbc4f9ab884e554937c389fddd421f2bb5fcdf91` 为延迟 RED；fix4 两模式均 0。独审逐阶段对照另用 fix2-r3 `73873bce8bf8e765fdf81af6e7991c2c26213497edbd5922857d9f765b4c1958`，步骤与判据见上表。|
|`python -B reading-lite/harness/fe3-check.py --zip <fix4 ZIP> --normal <N> --target <A>`|**0**，52.31 s；真实窗口和恢复产生的新窗口、设置/手改/Skill/归档矩阵通过。|
|`python -B reading-lite/harness/fe2-check.py --zip <fix4 ZIP> --normal <N> --target <A>`|**0**，49.59 s；主动点读中文卡、精确定位、同篇追问、取消/显式重试、三类缺证据提示与重开无新增。N 仅本地 `FIXTURE_SAMPLE_ONLY` 拒答，A 只读；没有非演示答案。|
|`python -B reading-lite/harness/fe1-check.py --zip <fix4 ZIP> --normal <N> --target <A> --over-limit <L>`|**0**，33.49 s；N `b1/p1`、A `b809/p4` 的同包 Host/窗口正文匹配，错块/空控件不算通过；L 超页失败保持当前文章，重开可选回。|
|`<随包 node> reading-lite/test/windows-smoke.mjs fe3-20261202-01a22d9e-fix4`|**0**，真实进程 `127452 → 121096`，精确引文、问答重开仍 2 轮，专属临时库 40,708 B。|
|`<随包 node> --test --test-concurrency=1 --test-reporter=tap <card.test.mjs> <pi.test.mjs> <library.test.mjs> <be1.test.mjs>`|**0**，64/64 pass，0 fail/cancelled/skipped/todo。前两组仓内源，后两组为同字节测试镜像及候选 ZIP 的实际解包，`LITE_BUILD=fe3-20261202-01a22d9e-fix4`。|

未测干净 Windows、其他平台、人工视觉评测、真实供应商质量或费用。未改产品、读凭据、外发、调用真实模型、安装、提交或推送；自建临时库、解包、归档及观察器均已回收。登记前再次核对 `00076`、候选源、ZIP/展开目录与样本未变；`python reading-lite/harness/flow.py check FE3 accept` 退出 0，预检投影 `FE3 done`。仅按本记录登记接受并回读，不请求或批准 GF。
