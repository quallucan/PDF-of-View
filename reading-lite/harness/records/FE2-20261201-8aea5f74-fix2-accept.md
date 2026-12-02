# FE2 fix2 独审：accept｜三种失败原因在实窗和原轮历史中可区分

2026-12-01（UTC+08:00）。独审会话 `8aea5f74-3fbc-4e21-a7f3-4692b2ea7994`，审过退回版，未参与候选实现；整改会话 `01a22d9e-0cd4-7631-90d2-de32dbaadf85`。**接受本次 fix2 的 FE2 阅读工作流。上次唯一中等阻塞项关闭；没有遗留阻塞项。** 另有一项低严重度的重复读取，见下文。不批准门禁、真实模型质量或发行。

## 裁决所依据的实际正反例

同一实窗驱动先跑退回包 fix1，再仅更换为送审包 fix2。相同的 1,150 B 全降级件，在 fix1 复现 `FE2_RED DISPLAY_ONLY_GUIDANCE_MISSING,DISPLAY_ONLY_HISTORY_MISSING`（退出 1），此前各检查已走到 `POINT_READ`。fix2 退出 0。两次都实际启动 ZIP 内 EXE、经原生文件对话框选件，用同包 Host 核对落库结果。

|冻结输入与动作|fix2 的验收与观察|
|---|---|
|整篇无文本：栅格件 `9fba194c7e3e715d909fe107310ba283f264713a124d120a01ecd3230637e57b`，默认全部范围|即时说明整篇未提取、不启用 OCR。重开阅读卡控件仍说明没有可用文本层；不是“已有文本可展示”。不会产生答案。|
|仅选页无文本：两页混合件 `a14c287fdec85c6f716c2e8580031ce907db0f8b7a628a91aaa56c406d36ca84`，选第 2 页主动生成|第 1 页有 7 个可引用块，第 2 页 0 块。即时及重开都明确是第 2 页，提示换页，不否定整篇。Host 仅一轮 `page=2 / failed / NO_EXTRACTABLE_TEXT`、0 引文；没有借用第 1 页或演示的答案。|
|已有文本但不能可靠引用：全降级件 `f6550e9e3393ee3f509d9db6d6bc7697732101e2170d6585a26a3c33ea0e9277`，默认全部范围|原文正常字符和“不供精确引用”标记可见。即时和重开的阅读卡均说明“已有文本可展示，但本轮没有可可靠引用的块”，不再要求换数字 PDF。Host `partial`、1 页、1 个非空降级块、0 个合格块；恰 1 个 `page=null / failed / NO_EXTRACTABLE_TEXT`、0 引文。|

**独立补证：用 fix2 重开 fix1 留下的原轮。** 在一个全新临时父目录，将两包解到不同程序子目录，以同一个相邻测试库先后启动（不同版本不同时打开）。用 fix1 分别对全降级件、栅格件各点一次全篇生成，关窗，按 SHA 记录两个失败轮 ID；全降级件此时确实误报整篇无文本。再用 fix2 打开同库，在窗口选回两篇，各为原来的 1 轮，历史已分别给出正确原因。随后仅对全降级件**选第 1 页主动追问一次**，即时及再次重开的对话页均正确拒答。Host 读回为原来的两个卡 ID 加这一个追问 ID（两篇各 2/1 轮），0 引文；`open(includeBlocks:false)` 的 `blocks=[]`，卡/对话文案与含块读取一致。生成器、临时驱动编译、运行退出 `0/0/0`；驱动源 SHA `43a7ff9f246a8ce190bcb89039abea085658a66bab3ccfe716725380aa006ee5`。这不是让新版本重新发送来“修好历史”。

**既有 FE2 行为未退化。** 在演示正对照，第 1 页主动生成中文卡，选中短引与 `locate(b4, p1)` 一致；同篇追问、关窗重开保留对话。全范围超限不截断，改第 1 页再点重试可成功，不恢复旧范围；取消后第一次主动重试仍新增独立轮。另以同一按钮层驱动在新库运行：早期 FE2 包在第一次重试返回后 **294 ms** 发第二击，共 4 个失败 ID；fix2 为 **282 ms**、共 3 个失败 ID，系统双击阈值均 500 ms。各含初次生成和单击正对照。这里是对真实控件定向 `BM_CLICK`，不是全局鼠标或费用测试。

## 本轮新发现

**低，不阻塞｜多条同范围失败历史会重复读取相同源块。** `app/presentation.mjs` 的 `view()` 在每条 `NO_EXTRACTABLE_TEXT` 分支内调用 `store.source(..., {includeBlocks:true})` 或 `store.page(...)`。用上述全降级件在专属临时库建立全篇 3 轮、第 1 页 2 轮失败，关库再开；给这两个 Store 方法加只计数并转发的包装，调用一次 `view(store, version, false)`：实际读取全篇块 3 次、第 1 页 2 次，返回正文块 0、引文 0，5 条原因均正确。随包 Node 探针退出 0，源 SHA `3f940a1c478fb726e0dfca998cd6f30a91394ef1c7d5c42210c4faea69662d23`。未测得用户可见超时，不据此推断大库耗时。若后续优化，可在一次投影内按范围复用“是否有可展示文本”的结果；复跑此例，同一范围最多取块一次，文案、原 ID 与 `blocks=[]` 不变。本轮不改产品。

## 提交、候选与样本身份

- 仓库根 `E:/Working/PDF-of-View`；HEAD `419323634caa5a0141882bf9567b378fd05209ee`，保留已有 dirty 树；`reading-lite/` 未跟踪，未以 HEAD 代替包身份。事件 `00059` [fix1 退回](FE2-20261201-8aea5f74-fix1-reject.md) → `00060` [fix2 begin](FE2-20261201-01a22d9e-fix2-begin.md) → `00061` [fix2 submit](FE2-20261201-01a22d9e-fix2-submit.md) 的记录 SHA 均匹配。送审记录 SHA `3c0b8b2e7eb6fa50f878e8d97bbe836510687d2010baeb217b1fc0bc627cc387`。
- 唯一候选 `reading-lite/dist/fe2-20261201-01a22d9e-fix2/ReadingLite-win-x64.zip`，37,526,278 B，SHA-256 `769911e11dfb9f001319d9a7117fdafea31d44abe9b4371ff3175960b2c51aff`。同目录前缀的 `-fix1` 对照包 `bc9fa1f5f690e0705ba952b84557bb39da690e1846440f5a4206c014fbde9076`；无后缀的早期 FE2 包 `ef6ef4d2dd7cbb30c6f1b0d3de404979f14b03e9c438fc1614792afa180a8ecd` 仅作双击 RED。
- ZIP 与展开目录 **257/257** 文件大小和 SHA 相同，解包 100,336,923 B。相对 fix1 内容仅变 `ReadingLite.exe`（`6c0ac9eb4c6dc593b433862db86e90de74017e725df28baee30865253b59a3f7`）和 `app/presentation.mjs`；唯一 PDF 为 1,947 B 自造演示 `8b3c49197a7de1240b2cbde26bf74ee524b34587bfb90f97d34df2bb5db736b9`。无登记样本副本、三种合成对照、测试库或驱动。
- 复算源：`ui/ReadingLite.cs` `1b251ec49e8960e037f7b056f6b94095babdb2df624de5377db62dea39e204b8`，`app/presentation.mjs` `f46b8c40d64624baf98f34def9f0af64f0f9a1cf600878274d5bee50c15133af`（与 ZIP 同字节）。前者按实际发送的范围查可展示块，后者按历史轮自身的范围分类；`reader` 仍在请求生成前拒绝零合格块。两套驱动与包装器、种子、全降级生成器、README 与送审 SHA 相符；主驱动 `43ce43bc28c7ecfae9fa45e8f7a2a8381429e43e28f7c5c2bc43c3fde9c9b91c`，双击驱动 `9004de953790f33ed6e84771edbd707e41696c5ea049f9edc08b132ab60f5e78`。未重新构建产品。
- `python reading-lite/harness/corpus.py list` 验证前后退出 0，8 个 SHA 和大小逐个未变。**N** `72431d26489450db993513a92320d0f73180b66c9e155ea7efc8e140bb834ba3`，4,420,121 B：实窗选入 9 页，选第 1 页只得本地 `FIXTURE_SAMPLE_ONLY`，恰一失败轮。**A** `aeff0ccc3e091dbbbb074ada8ff3618db7047facd8a6e189071eb19a280b898a`，8,710,823 B：实窗选入 55 页、选第 4 页，局部异常 `b770` 可见，保持 0 轮。**L** `69baf9bc753f5f57de496d45a74faee9f3afaee13df50e7b8228db1a9aa769fb`，5,722,151 B，仅参与 FE1 超页失败对照。其余 5 篇仅核 SHA/大小，未做实窗或生成。真实样本验证不靠演示替代；中文生成正例仅证明明示的离线固定回答路径。

## 可复跑命令与范围

Windows x64 `10.0.26200`，Python `3.13.12`，随包 Node `v24.22.2`（EXE SHA `1c331340fa6cac5e4294725959070a143fa0507195a78ad77eed7943f719aac9`）。从仓库根以独立 argv 传入上述 ZIP 路径及样本 SHA，无 shell 插值。下表均为独审亲跑。

|命令（占位符对应上文的完整值）|实际退出及结果|
|---|---|
|`python -B reading-lite/harness/fe2-check.py --zip <zip> --normal <N> --target <A>`|fix1 **1**（63.78 s），只有两项预期业务 RED；fix2 **0**（61.97 s）。复核 compiled-driver 输出绑定的包、驱动/包装器、种子与生成器指纹。|
|`python -B reading-lite/harness/fe2-double-check.py --zip <zip>`|早期 FE2 **1** `RETRY_DOUBLECLICK_DUPLICATE`；fix2 **0**，阈值、计时和数量见上。|
|`python -B reading-lite/harness/fe1-check.py --zip <fix2> --normal <N> --target <A> --over-limit <L>`|**0**；N `b1/p1`、A `b809/p4` 的 Host↔原文控件匹配，错块/空控件对照、L 的失败保持、重开选回均通过。|
|`<随包 node> reading-lite/test/windows-smoke.mjs fe2-20261201-01a22d9e-fix2`|**0**；真实进程 `99708 → 71580`，重开后精确选区与两轮对话仍在，专属临时测试库 40,708 B。|
|`<随包 node> --test --test-concurrency=1 --test-reporter=tap <card.test.mjs> <pi.test.mjs> <library.test.mjs> <be1.test.mjs>`|**0**；64/64 pass，0 fail/cancelled/skipped/todo。`LITE_BUILD=fe2-20261201-01a22d9e-fix2`；前两组为仓内源码离线测试，后两组在临时镜像用同字节测试文件读取实际解包模块，不在候选目录建库。|

未测人工视觉、干净 Windows、其他平台、真实供应商质量和费用。未启动 OCR、读取凭据或正式库、外发论文、安装、提交或推送；本次专属临时库和驱动已回收。登记前再次核对包、源、样本及事件末端未变。`flow.py status` 仍为 `FE2 / review`；`python reading-lite/harness/flow.py check FE2 accept` 退出 0，仅预检投影 `FE2 done`。依本记录登记、回读状态后停止，不启动 FE3。
