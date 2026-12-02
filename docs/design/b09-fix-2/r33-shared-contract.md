# B09-FIX-2｜R33 后的共享契约修订

**2026-11-20 UTC，待独立复核，未实施。** [R33](../../harness/reviews/B09-FIX-2.md#L2782) 对 [§50 草案](r32-shared-contract.md) 为 `changes_requested`（5 P2）；仅确认 R32-N2 的当前元数据说明已核正，不是对 §47 代码的新结论。本文是下一版完整判定，不改旧草案或审查原件。§47 仍冻结 `58a0a82b… / 2549c1d5…`，[R30](../../harness/reviews/B09-FIX-2.md#L2641) 与[停止条件](../../plans/2026-11-20-b09-r29-cross-layer-acceptance.md#证据与停止条件)继续生效；下面的静态反例不表示实际调用、超支、发布或损坏。

## 1. 路由与一次取样

第一批仅显式离线 **`contract_fixture` / `synthetic-direct-submit-final-2`**（下称 W2）。`AnalysisService`、Orchestrator、collector、verifier 同路，不能由 IPC、模型回调或文件缺字段激活。产品 v1、C6 `domainReceiptEvidence`、旧 v2/unproven 和旧路由保持；W2+C6 同时启用拒绝，不降级或用于真实 SDK/provider。F06 仍暂停，未迁移路径的风险不宣告解决。

1. Host 先登记 `attemptId/grantId`、原 grant 和最早绝对截止；调用前再次核有效性，等号拒。未授予不造 attempt；已授但未调用仍记该笔全额预留。回调只能经原笔窗口句柄投递，不信调用方给的 identity。关闭后回调不能改旧账或归入新笔；case 仍活动时给原身份锁存 case 协议拒绝，在续授/事务前读取。case 已关不等待、不追加，不撤回已提交事务。
2. `onDiagnostic` 在入口只投影原对象一次：拒 proxy/getter/非法键，取 own data，规范化后冻结。同一值给 Host 折叠及 collector 封存，`finally` 不再访问外部引用。事件同样投影一次；第一次通知把安全收据规范原字节和当时有界事件/phase 截面一并冻结。若受支持的正常返回无显式通知，则在自然交付时取返回收据作唯一通知；异常返回不造通知。显式通知后的另一次通知或正常返回收据，各在到达时取一次安全规范字节，与首次暂存的规范字节（含同一 LF 规则）比较，不比较对象 identity。只保留首次原件和固定宽度比较事实 `c`：相同安全字节的**重复显式**通知锁存协议错（正常返回同字节只是预期一致，不增位）；不同安全字节或有竞争但不能安全比较则另锁存财务反证。比较分类见 §5；不保存第二份收据或新原始槽，不用迟来的相同字节擦掉反证。晚事件不补齐首通知，关闭后不再比较。诊断 sink 或写盘错不覆盖先前拒因。
3. 每 origin 的 `sequence` 严增、`elapsedMs` 非递减，不跨 origin 相减；`trace-truncated` 后该 origin 不再有合规前缀。保留现有 origin 64、case 128 观测槽，被拒输入也耗采集槽。`fetch-start` 只认 worker 安全投影中的正序号，不认被拦未派发的请求、尾错或工具 ACK。折叠 `n`（grant 内不同合规序号数）和 `h`（安全正观察最高序号，含顺序不合规但已见的值），后者只作保守反证。超附件槽仍在窗口内折叠有界计数/极值及故障，不加附件、也不把拒绝当零观测。形状不安全不从中摘取字段。合规截断或未见序号本身不是财务/协议矛盾；镜像内无可证矛盾不证明零派发。
4. 投递 `fetch-start(2)` 后改原对象成 3 而未再投递，只能见 2；实际再投递 3（即使在首通知后、关窗前）就要见 3。反向修改不消除先前观察。安全正序号越 grant 或超过安全通知声明的请求数是财务反证；仅形状/顺序问题阻断发布/准入，但不能抹掉一笔已有独立可信材料的财务判定。

## 2. Host 仲裁关窗、可结算和可发布（R32-01/02、R33-01/02）

### 2.1 不等待不响应的内层 Promise

- **Host 持有终止权与完成句柄**。以 §3 的同一 W2 时钟，在实际调用前装好最早截止 timer 和取消监听，并同步复查活动；若已授未调用走 `uninvoked`。若调用，先绑定该次返回/抛出和 Promise 两种终结的观察器（包括吞接已封存后才到的拒绝），不能让 wrapper 无界 `await` 内层再靠 `finally` 唤醒 Host。Host 外层只等待关窗/结算/有限封存的一次性交付，不等待取消确认、不等待其他晚回调。截止 timer、取消与入口活动复查都能触发同一强制关窗；AbortSignal 单独不代表结束。保证针对运行中事件循环里的待决 Promise，不声称能抢占同步 JS 卡死、杀真实 worker 或在 OS 上证明退出。
- **一个同步竞争槽**，只有 `open → sealed`。自然终结的可信观察器处理内层 return 或 throw：若到达时未取消且 `t<E`，同步冻结（`inner_return` 或 `inner_throw`）与无正文结算材料；首通知后至此刻有效。正常返回收据的首次投影/一致性核查也在这次有界收束中。定时器未被调度而入口已见 `t≥E` 时仍不得接纳新回调或认自然胜出。取消或 `t≥E` 先到、未取得自然交付时，Host 封为 `forced`，有限原因来自原 cancel/批次/Host guard，之后才发/传播取消并释放外层等待。已越时才看见 inner Promise 的完成不冒充较早已交付。自然终结已登记为胜者后，截止/取消可阻断业务，但不能改胜者或重开窗；投影拒绝转成有限结局，不能留下未交付的窗口。timer/监听解注册；迟到对象不再读取，拒绝有处理器，不重入、改账、重试封存或跨笔借用。
- **强制封存不制造 exit 或 settled**：未调用或强制截止/取消的本笔，均无候选/领域收据、全额预留、`complete=null`、无后续授予或 Run；保留原小计及生效前已见的反证。即使强制前有临时安全 `onReceipt`，内层尚未自然交付，不能以临时声明证明清理/结算；可留下诊断 notice 原件，但 `cleanup=unknown / workerExited=null`，不是 OS 终态。到期后封存的真实失败仍须可读。
- **自然交付先结算、再查活动性**：同一冻结材料经 Host `finalizeOnce`，按原收据绑定、形状/字节界、`completed/settled/stop`、退出声明、usage/配置费率、原 grant 和正观察核一次财务；只在可信时清本笔预留、输出 known-only 领域收据。合成退出声明不是 OS 证明。自然交付例如 `E−1` 已被接收，随后执行 Host 结算/事务检查恰 `t=E` 或已取消：可信费用仍 `known` 一次，但交易拒、无新 grant/Run；`endedAtMs` 可达或晚于截止。已知费用的执行状态可为 `completed`，不据此宣称业务成功。未可信财务反证/未知保留预留。封存不二次结账；外层收到冻结结果后才判选中/失败并在续授和事务前复查。
- **候选只从本笔 `inner_return` 交付**。财务 `completed/known` 不是候选 `received/accepted`。`inner_throw` 可以有已按时交付的可信显式通知并结一次，但本笔 `candidate=absent`、`candidateDigest=validationReportDigest=null`、无本笔 ValidationReport，不能成为投影选择源；`forced/uninvoked` 同样不交候选。只可能选择已有的前笔合格快照，且须满足原可回退尾因、无财务/协议/活动性拒绝。正常返回也只是前提，仍过收据、profile、活动性与领域规则；有竞争标志不进候选校验。既有库内已提交 Run 不因之后封存 I/O 回滚，不能借此选中没有返回过的当笔。
- **原因分开存放**：沿原活动性/绑定/安全拒绝和已锁存 Host 首因优先级。若同一 guard 同时发现多种失活，沿原边界次序选码，不用 timer 回调到达顺序改首因；先见的明确不可回退 Host 拒绝不能被 `MODEL_NETWORK_ERROR` 或 I/O 降级。操作失活/强制原因、profile 故障以及安全投影的有限内层尾因各有位置；不能拿 `firstFailure` 的值充整个状态。失败读端允许 `forced` 与此前锁存财务/协议故障并存，不要求首因永远等于强制触发码。

顺序固定为：**(内层已自然交付／Host 强制收束／已授未调用) → 原笔关窗 → Host `finalizeOnce` → 封存 → 外层发布判定 → 终账/报告**。结算收据非终账；后续领域验证/选中另记。W2 不走 C6 的通知期 `createDomainReceiptEvidence`/`prepare`。C6 原顺序（旧 Host 通知期 `completed/known` → inner return / finally 读取并写一次边界账及收据）不改，保留已结尾错、独立 sink 失败不退款/不重试、unknown 无领域收据的旧具名回归。W2 GREEN 不能证明 C6 或真实 SDK 已迁移。

### 2.2 先判通知 profile，再决定是否能成功

同一纯 predicate 供 W2 Host、封存和文件入口：仅以**首次安全通知及当刻事件截面**核 W2 profile，不需要 `usage` 或领域收据。必要条件沿已有合成 profile：声明 `sdkVersion` 匹配；`modelRequests≥2`、`toolCalls≥1`；存在受限 `resourceSha256/textSha256/textCharacters/responseId/responseModel`（沿安全元数据原 null/形状语义，`textCharacters` 是正且有界 UTF-16 长度条件、不是 UTF-8 界证明）；`sessionStored=false`、`contextFileCount=extensionCount=0`；`activeTools` 有界、唯一、只允许固定工具名，观测工具须已声明。事件从 `model-start` 开始，连续、成对、无错误，有唯一成功的 `submit_analysis`，其后无新工具，最后 `model-settled`，无未闭工具，配对数等于通知 `toolCalls`。原始不安全字段不进入证据；安全通知的不充分声明或不完整事件就是可判 profile 故障。之后才比较无晚事件/重复或其它窗口拒绝。**没有通知的合法前缀不执行这项成功 predicate；缺 usage 不自动置协议位。** 纯 profile 不符不把可信费用改未知；财务缺失/越 grant 等也不靠 profile 位推定费用。

表中完整预留指**原本笔 grant**；前笔已知小计不动。`可读失败`不是成功文件准入。正常/失败均用实际入口验证；下表不宣称已经执行。

| W2 输入及配对 | 财务、封存与业务判定 |
|---|---|
| 首笔已结 2；本笔 grant=2，未通知仅合法前缀，普通断流 | 未知、全预留、无领域收据、原 `MODEL_NETWORK_ERROR`、不凭空报 profile 错。仍可按原规则保留先前合格 partial（自有配对 1 Run/7 AI）；根不可成功，且不续笔/不开下一 case。 |
| 同样断流但已正观察 3；再测纯越 grant 以及实际见 `1…32` | `ANALYSIS_USAGE_INVALID`，尾因另存；本笔未知/原预留、无领域收据、0 Run/0 AI、无续授。失败账可读；`n≤2, h=32` 不说整账派发了 33 次。伪报 known/合法 partial 则拒其声明。 |
| 原对象改 2→3 未重新投递；只改为确实新投递 3（首通知前或后） | 前者只见 2 且 `n=1`，合格收据可结算；后者矛盾未知、不可回退或发布。两端按同一冻结观察，不可由复用、反向修改或截断消去。 |
| 完整一对 submit 和 `model-settled`，安全通知报 **1 请求**、费用独立可信；对照只报 **2 请求**，其余财务各相容 | 1：实结 1 一次、领域收据有、`B09_EVAL_PROTOCOL_EVIDENCE_REQUIRED`、无 Run，不改写为 2；2：可按常规进入业务判断。工具数错、隔离声明错但财务可信同属纯协议失败。 |
| 同一 **1 / 2 请求**对照均为 `usage=null` 后网络尾错；另设完全未通知合法前缀 | 两种有通知均完整预留/无领域收据，不可回退或发布。1 有 `ANALYSIS_USAGE_INVALID`（财务缺失）+ profile 故障 + 网络尾因；2 无凭空 profile 故障，仍财务未知。通知时报工具数错/无终态与 1 请求同类。未通知另按首行。 |
| 续笔显式可信收据后正常 `inner_return` 并交出合格修复；对照仅改为 `inner_throw` 普通尾错 | 返回可按原验证 `repair_accepted`；抛错可结一次、保留领域收据，但本笔无候选/报告/选中，普通尾错只可按原规则保留合格前笔。把成功返回改成抛错但留本笔领域摘要或 projection 的文件，即使根为 failed 也矛盾。封存 sink 单独失败不是内层抛错、不退款、不重结；缺件拒成功。 |
| 同样首通知可信、无相反 phase，继续显式投递同字节 A 或不同安全字节 B，并按时回首份；另测无法安全比较与多次投递 | A：仅协议失败，本笔结一次、领域收据有；B：财务反证另锁存，本笔 unknown、原预留、无领域收据，之后同字节不能清位；不安全竞争同样不结。均无 Run/续授，首因和尾因分栏；`noticeDigest`、首因、profile 位可以相同，读端必须见 `c`，不靠用量结论反推观察。 |
| 一直 pending 不处理 AbortSignal；或虽已通知但一直 pending；到 E 或先取消 | timer/取消实际唤醒外层，一次强制关窗，保留原预留与先前小计/锁存；无领域收据、无 exit 证明、0 Run/0 AI。晚 return、throw、回调不动账、不串笔、无非处理拒绝。测试真实入口且不靠加外部 runner timeout 判通过。 |
| 首通知与自然交付已收齐，最终 Host 检查刚好 E 或取消；另测到 E 才观察到未抢先登记的 return、已授未调用、授权前空账 | 已自然交付且财务可信：known 一次、准入/发布否；未抢先交付：强制未知；已授未调用 `w` 全零且原预留；授权前没有该笔。都无新 Run 或续授，不把耗时失败误判不可读。 |

## 3. 两级 grant、case 进入边界和精确时间来源（R31-04、R32-04、R33-04）

**批次 → case**：在 `CASE_INCOMPLETE` 成功分流前先核版本、授权、配置、固定顺序、原 policy 摘要和预算来源。W2 固定 `(requests,tools,tokens,cost)=(8,32,65536,0.1)`；按 producer 相同顺序/精度，扣前一成功 case 的已验证逐笔结算得 `left`。精确派生 `maxAttempts=2`、`maxRequests=min(4,left.requests)`、`maxToolCalls=min(16,left.tools)`、`maxTotalTokens=left.tokens`、`maxCostUsd=left.cost`、`maxOutputTokens=2048`。此前失败/unknown/不足最小额度不得出现新授予，保留合法未开始原因。前 case 小计若缺必须收据等证据，保留失败报告中的实际已知投影/预留，标缺证而不继续认可新 grant 或成功；已绑定材料反证则拒其声明，不降格为缺证。

**时间也来自 W2 producer，而非任选较小上限**：授权 `B=Date.parse(startedAt)` 来自开始的一次采样，必须 `D=B+60000`。W2 使用同一可注入、保守非递减的 epoch-ms 操作时间：开始取 `B` 和单调计时原点；其后以整数单调增量推进，若墙时领先则前移锚点、不因回拨延后（可写为 `offset=max(offset,wallNow−elapsedMs)`，`t=offset+elapsedMs`）。不改变旧产品/外部授权时钟。Host/collector guard、batch/Host timer、grant/关窗/结束及读回的比较用同一基准；不靠假定裸 `Date.now()` 不回拨来推事实。计算预算时一次采样；仅在样本 `<D` 才把它记为 `P`，产生 `T=min(45000,D−P)`；到期不造正额度，尚无授权预算则 `P=null`。Host 建立**已绑定 run identity 的账**时一次采样 `H`，产生有效截止 **`E=min(D,H+T)`**。`operation.json.caseClock=[P,H]` 只投影实际采样，safe integer 或显式 `null`。记 `cs=case.startedAt`、`ce=case.operationsEndedAt`，无论有无 attempt，必核 `B≤cs≤ce≤batch.operationsEndedAt` 且存在的 `P/H` 分别在 `[cs,ce]`；`H` 存在必有 `P≤H`、实际原 policy 及 `T`。有笔才另核 `H≤firstGrantAt<E`、`grantAt≤sealAt≤endedAt≤ce` 和跨笔时序；**E 是未来的截止，不受 `E≤ce` 约束**。仅适用的成功发布/读回必须严格早于 E/D；失败可到期后结束及封存。

**入账是单一 Host 边界，不是看有没有 receipt**（[ADR013 §7.1](../../adr/013-analysis-contract-and-attempt-lifecycle.md#71-r1-01可合法保存失败的报告与成功准入严格分离)）：固定两 case 有序并互斥覆盖，准备实际尝试亦进入操作时序核对，前一 case 失败或缺证后不为下一 case 建账。因前一失败、额度或截止未尝试准备者留 `notStartedCases` 有限原因，`preparationRef=null`，不造 `P/H`。已尝试准备却在注册绑定账前失败/取消或到期者留同一 case 的 `notStartedCases`，使用有限准备/取消/到期原因及 `preparationRef=cases/<id>/operation.json`（仍是原每 case 一个 operation 槽），记录真实 `startedAt/operationsEndedAt`、`caseClock=[null,null]` 或 `[P,null]`：后者须有绑定实际 `budget.json` 及 T，二者不造 H/ledger/Run/预留。不开始指**分析未入账**，不是说没有导入或解析。Host 原子登记绑定账、H 和 E 后即进入 `cases`，哪怕还没有 grant、候选、收据；保留原 `ledgerRef/ledgerSha256`、零 attempt 数组和真实空账，不降为未开始或 mock 一个 receipt。账或准备原件封存缺失是缺证，不能把已入账伪装准备失败或向后继续；实际矛盾材料拒收。

对照：55,000 ms 根窗即使工作全在窗内也拒；`firstGrantAt=B+384` 不得配 20,000 ms 相对预算。合法近截止 `P=B+59000, H=B+59100, T=1000, E=D` 保留。已建空账 `cs=B+2, P=B+350, ce=B+1000`：`H=B+378, E=B+45378` 可读失败；`H=B+1200, E=B+46200` 即使等式成立仍拒，因采样在结束后。配对验证准备前停止、准备期无 P、预算已落盘无 H、已入账未授权、已授权未调用，不把 W2 固定窗当用户预算下限，旧/产品 policy 不套。

**case → 原逐笔**：Host `begin` 同一纯投影，从 case policy 扣有序、已核前笔的四维，保留用途与 `maxOutputTokens=min(policy.maxOutputTokens,remainingTokens)`。有 grant 未可信结算，逐维保证 `reserved=原剩余`（无金额 cap 时为 `null`），包括未调用；可信结算复验原 grant，预留全零，不能从事后用量重造 grant。`(case工具上限, 已用, 末笔预留)=(16,1,15)` 是合法可读失败；`(16,1,1)` 在逐笔层拒，`(2,1,1)` 先被 case 来源拒。请求/token/金额同理，保留合法真零、无 cap 及历史无 policy 的旧读。

## 4. 修复预留与 Result3 的可证输入（R32-03/05、R33-03/05）

### 4.1 同一编码、两个证据层

1. **Host 去授予之前**使用实际 `context.prompt + createRepairFeedback(...)`，守现有 raw prompt 32,768 B。对同一字符串以 UTF-8 `JSON.stringify({prompt})` **只组信封一次**，按 W2 同一规则检查 body/context/token/cost，请求/工具仍在原 grant；两份至少相同输入，给每份原 `maxOutputTokens`，第一份保留全预留再核第二份，不用估计实际省下多少。应用 `ModelBudgetLedger.reserve/settle(null)` 的同源投影（不写消费账），同时遵守原工具和活动性。可证明不足则不发 grant；不能证明可行沿 `repair_not_started_feasibility_unproven`，不从文件猜私有提示字节给单笔 partial 强加原因码。首笔可修/不可修、maxAttempts=1 和合法未开始原因保留。
2. **文件的可反证下界**由同一固定模板/绑定拼接/反馈编码器投影，先核角色摘要、首笔 ValidationReport（绑定 attempt、candidateDigest、report digest、文档、scope、规则及 layout）及已绑定上下文形状。保留 `untrustedDocumentData:true`、完整 `binding`/`scope`、实际 `indexTotal/indexTruncated/contextTruncated`；`metadata` 保留必有字段/类型、`index` 有 `min(indexTotal,24)` 个必有字段外壳，`evidence` 保留 `selectedBlockCount` 个外壳；正文、预览、未知元数据/未公开 ID 用其类型允许的最短 JSON 编码，不存或猜原值。若 `indexTotal/selected` 已有 Result3，必须与 Host 导出的 `contextShape` 同值。失败缺这些元数据时只用已绑定值及可证缺证路径，不以 `{}` 冒称其准确形状。
3. 反馈保留固定引导、`contractVersion`、两摘要及**真实** `rejectedItems → targetSlots` 和 `issues` 数组，用首笔报告的安全值原样编码；`previousCandidate` 不是 `{}`：写必有 `schemaVersion`、绑定的文档/parse/PDF ID、layout 的 section kinds、每 section claim 数、label 数及已知 dimension（`null` 表示原字串未知，不写成 raw `null`）。保留各 mandatory 字段，已定位 `numberIndex` 的 claim 至少有对应项数；只对其余未知 raw 字段使用可证型/宽度下界（如必非空字符串的 1 个 ASCII 字符、许可空数组、不假造 optional `confidence`）。分别求 UTF-8 raw 与一次信封后的下界；未知类型分支可有不同的最短取值（如 `null` 对比单字符非空串，raw 与信封的结果不同），不能把某一投影的长度误作另一下界。数组/键排序不改变长度，JSON 转义实际计入；占位不是业务候选或旧提示。不得以该投影推出受保护私人文本完全相同或合成 profile 已可由锁定 SDK 跑通。
4. **同一提示的联合下界**：以原编码量 `L(p)=utf8(p)`、`W(p)=utf8(JSON.stringify({prompt:p}))`、`b0=W('')`，额外转义 `delta(p)=W(p)−L(p)−b0`。同一公开投影分别求 `Lmin`、`Wmin` 和 `dmin`；**不能**以 `Wmin−Lmin−b0` 作 dmin，极小值未必用同一未知取值。沿实际拼接与 JSON grammar 计算必有片段（公开模板/引导、固定标点和键、绑定/报告的确定值、必有的字符串外引号等）的转义贡献；用 ASCII 结构分隔的片段，使 UTF-8/JSON 转义增量可相加，不把 surrogate pair 拆开。已生成的内层 JSON 字符串按原样计其外层转义；未知类型/可选项分别取有保证的最小增量（例如 nullable 可能为 `null`，未知字符本身额外贡献可为 0，但必有 JSON 引号仍计）。不搜/重建私有提示，不把先转义后的 prompt 再套一层预留。
5. **实测对（不是消费收据）**：W2 对实际授予的第二笔，Host 一次从**同一个不可变提示**计算 `[rawPromptBytes,requestBodyBytes]`，使用该对通过 §4.1.1 检查并随 grant 冻结，绑定 `attemptId/grantId`、首笔 report digest、policy 和 profile；既不让模型/报告倒算，也不靠已用费用或私人原文。Eval3 本笔 `repairPrompt` 投影该对，第一笔或未 grant 无此测量。文件首先用已绑定公开下界反证，再核 `[raw,body]` 为整数且 `raw≥Lmin`、`body≥max(Wmin,raw+b0+dmin)`、`raw≤32768`、`body≤min(6*raw+b0,原 request limit)`，才以**同一个 body** 做两份同源预留。以上是可证的必要关系，不认证任意改写文件或外发授权。实际量缺件不补值；即使公开下界通过，也不能替代测量成功准入。

**必要对照**：旧仅反馈下界 211 raw / 226 B 信封，输出每请求 2,048，两份至少 4,548 tokens；3,000／4,096／4,122 都拒。旧 `{}` 宽松算式为 3,085 B / 10,266 tokens；仅加入必有 `untrustedDocumentData` 即 3,115 B / 10,326 tokens，足以拒余额 10,266。D47 `label-reason` 首例绑定 + scope 达 3,412 B，再加真实目标/问题即 3,641 B / 11,378 tokens；再按上述外壳/布局只会增强下界。另测伪对 `[6500,6513]`：分别满足 D50 的 5,646/6,155，却声称零额外转义。**仅**模板和两引导已有 `15+2+2=19 B`，该 raw 最少 6,532 信封字节、两份至少 17,160 tokens，而非声称的 17,122；加入必有结构会得到更强下界。复测单项紧边界、仅缺转义的负例、测量缺证和真实同次两份有余量；分别对 token、context、金额做正反例。这些数只静态复算，不硬编码或推定真实费用。

### 4.2 上下文与标签

令 `T=indexTotal, S=selectedBlockCount`，共享结构谓词先按 `scope` 分支，计数非负整数。**Overview**：`S≤min(T,32)` 且 `truncated` 必须等于 `(T>24 || S<T)`；所有块都曾进入 ranked 集，不把每 detail 的初选 2 当全局。`7/7/false` 合法，`T=4,S=2,truncated=false` 不可能。**Detail**：`S≤min(T,2)`；`T>24` 必须截断；`T≤24` 且 `S=T` 或 `S=2`，必须不截断。其余无源情况下未知实际可尝试匹配数，`T=4,S=1` 不从文件猜缺不缺。带绑定 parse 的事务/历史，在同一源/归属下核 `T` 及 intended 匹配数 `M=analysisHeadingBlocks(...).length`（detail 已按 2 截取，overview 为全块），核 `S≤M` 及 `truncated=(T>24 || S<M)`，不重放旧正文或用当前人工元数据推旧 prompt。`1/1/true` 结构拒和详情 `4/1` 带源配对均保留；**M1 仍只收 overview**。parser partial、report truncated 与 context truncated 要分别保留。

**本 Run accepted 模型标签**才抽取原四字段，共用 Candidate2 label shape（含唯一证据 ID、长度/格式）、V05 和归一化/原槽/来源复验；重复 ID、超长的定点反例不得计命中。继承/人工不套候选入参 schema，有理由缺证仍可合法 partial，显式人工覆盖、notes 和旧记录保留。

**总数还要容纳本结果自己的引用**：新结果共用结构入口，在 PDF/版本/parse、原槽和同 Run 来源交叉核对后，去重并集本 Run 已接纳 claim 引用/citation 和 number 的 `evidenceBlockId`、本 Run 已接纳模型标签的 `evidenceBlockIds`；继承、人工或占位不计，也不能静默丢掉错绑定的引用。对实际 Result3（含失败文件保留的 Result3）核 **`T≥1` 且 `T≥distinctBlockIds.size`**。相同 ID 跨 claim/label 重复只记一次；**不要求 `S≥distinctBlockIds.size`**，工具可取得非初选块。`7/7/false` 合法；只改总数和 `contextShape` 成 `1/1/false` 而自身有两 distinct 块的材料，按基数拒，不依赖访问 parse。已构上下文按同一正总数和 scope 核，根本未构上下文的准备失败明记 null，不造一块；带源仍要核真实数量、页码、坐标、quote 和证据归属。

## 5. 显式版本、读端证据与宽度

| 路由 | 写／读行为 |
|---|---|
| 旧 v1 / C6 / 旧 v2/unproven | 原收据/账时序、SQL、cache 键及 Result1/2、Ledger1/2、Eval2 旧读分流不变；C6 保留 `receipt_boundary_not_final_domain_ledger`。`witness-second` 冻结 Ledger2 的 `observedRequests=3`、`label-reason` 的 Result2/Ledger1 原义不改，不换算为 W2。原 provider-live v1 拒 mock/W2/v3。 |
| W2 明确离线 | `pov-analysis-attempt-ledger-3` / `pov-analysis-attempt-policy-2`，Result3（`contractRef.lifecycleProfileVersion=synthetic-direct-submit-final-2`）仅嵌 Ledger3，Eval3 `pov-analysis-evaluation-3`，显式根授权绑定 W2 和固定 batch→case 策略。Candidate2、ValidationReport1、ModelReceipt 字节、IPC1 和旧 SQL 不变。W2 `prepare/run`、非 force 缓存同验（现有 lifecycle 入 cache key）；旧错版同 key 明确拒，不隐式重跑，`get/history` 独立旧读不调用模型；collector 用本次 `force`，不拿 cache hit 证明新验收。 |

**各摘要的角色（R32-N1）**：不是一组可互换的 hash。新版本 schema 从受信当前构建的版本表（显式 Result3 条目，所用 schema 资源入源/构建/包闭包）选择，绝不用输入的 `schemaSha256` 充版本开关；以后读历史仍按被绑定的版本选择。

| 字段 | 被散列的对象及比对方（均 SHA-256） |
|---|---|
| `Result3.harnessSha256` / `Ledger3.identity.harnessSha256` | **原 layout 的 `packages/harness/manifest-v2.json` 字节**；比绑定 harness 版本的 manifest，manifest 再核原 prompt 等资源；实物例 `de5dd1ad…`。 |
| `Result3.schemaSha256` | 保留字段及其旧语义：**Result2 schema 文件原字节**，不是候选规范，也不是 Result3 schema 的 hash。比 `manifest-v2.analysisSchemaSha256`/绑定 harness 的原 Result2 resource（`5808494a…`），不改旧 key 部分。 |
| `manifest-v2.candidateSchemaSha256` | Candidate2 schema 原文件字节（`d490303a…`）；只核该候选资源原件，不拿原字节代替注解后候选。 |
| `Ledger3.identity.candidateSchemaSha256` | 读 Candidate2 资源及由规则目录注入 `description` 后的有界**规范对象**，使用同源 `analysisContractDigest`（例 `b0ccf20a…`），比实际同版 harness 产生的 candidate shape。规则/配置/预算/数据集另按原角色校验。 |

**Ledger3 的 Host 冻结事实**：每个实际授予的终态 record 必有固定八格 `w=[z,n,h,k,e,p,f,c]`，取代旧 `dispatchWitness`，不将运行中 handle 当文件终账。

| 格 | 取值和约束 |
|---|---|
| `z` | `0=uninvoked, 1=inner_return, 2=inner_throw, 3=forced`，由 Host 关窗设一次；`z≠0` 即实际调用（取代上一草案 `i`）。`z=0` 全向量为零且只配未调用 guard 终态。 |
| `n,h` | `n=0..32`、`h=0..33`，语义见 §1。`n≤min(grant,h)`（有所授原 grant 时核精确界），允许未知末笔 `n=0,h>0`；known 另核 `h≤receipt.requests≤grant`。`grantWitnesses` 只求和 `n`，按剩余 grant 受界，不能超后裁数。 |
| `k,e,p` | `k/e=0..128` 为第一次通知留下的 phase/event 前缀保留长度，`p=0/1/2/3/4` 为无通知／安全显式／安全返回／不安全显式／不安全返回。`p=0` 则 `k=e=0`，不是说无事件；`p=2/4` 仅来自 `z=1`。 |
| `f` | `0..31` 位掩码：1=phase 截断、2=phase 形状/顺序拒绝、4=肯定的 profile/窗口协议故障、8=`h` 越原 grant、16=`h` 越首次安全通知的请求声明。无安全声明不置 16；缺 `usage` 不推出 4；8/16 任一使本笔不可结算。 |
| `c` | `0..7` 单调 OR 掩码，0=未观察到竞争；1=另一次**显式**通知与首份安全规范字节相同；2=另一次安全显式通知或返回值有不同安全字节；4=两份通知/返回存在竞争但至少一份不安全、无法比较。允许组合，不能由后续相同回调清除。`c≠0` 必须有先前显式通知（`p=1/3`），蕴含 `f&4`；`p=3` 无首安全原件，`c` 中只能有 4 位。`c&6` 是财务拒绝，unknown/留全额预留/无领域收据；仅 `c=1` 不单独否定可信结算。正常 return 带首份同字节且没有额外通知时为 `c=0`。 |

终账共享读端直接核：`z≠1` 或 `c≠0` 时 `candidate=absent` 且两个领域摘要均 null，不能作为 Result3 选中来源；`z=0/3` 必 unknown 且 cleanup 未证明退出，`z=2` 不套该财务限制（known 只在首安全显式通知及原条件可信时）。无安全首通知、存在财务反证位或 `c&6` 的终态不允许 known；有确定不可回退故障则不续笔、不能选前笔规避。值与原有限原因可解释但不要求用一个 `firstFailure` 同时表示不同事实。只持 Ledger3 能核这些逻辑、同一账/窗口及汇总一致性，不会据 `c` 独立证明另一次真实投递，也不替代首份收据/报告或原 policy。Result3 同版读按 Ledger 中 `z`/candidate/选择来源核，历史不依赖 Eval3 附件。这里三笔仍仅作宽度载体，W2 评测最多两笔。

**Eval3 绑定和校验顺序**：

1. 以 case 的 `ledgerSha256` 绑定实际终账原字节；`attemptRefs` 严格固定 case/attempt 归属、`attemptId/grantId` 双射及 `eventsDigest/receiptDigest/phaseDigest/noticeDigest`。`noticeDigest` 只绑定**首次**安全原件，不新存竞争收据。known 时领域收据必须是 Host 已采信的同一份规范原字节（有齐附件须核 `receiptDigest=noticeDigest`）；原件缺失标缺证，不补摘要或改账。一致的空字节可重复但不跨笔错引用。`close=[kind,sealAtMs,activityCause]` 的 `kind` 只是同笔 `z` 的文字投影，读端须相等；`forced/uninvoked` 带实际有限 guard 码，两个自然值为 null，后续活动失败另走原 operation。`repairPrompt` 仅 §4.1 的可空同一提示测量对。`caseClock`、`contextShape=[selectedBlockCount,indexTotal,truncated] | null` 在根已绑定的 `operation.json`；先按 §3 核已进入/未进入与时间，再按 §4 核预算、上下文和引用。自然交付 `<E`、强制超时 `≥E`（取消可早于）；有限尾因用原 failure diagnostics 保留。
2. **先可读再成功**：在 `CASE_INCOMPLETE` 成功分流前，核同笔 `z`、财务含 `c`、领域摘要、实际存在的绑定 ValidationReport 与 Result3 projection/selection。任何绑定的本笔报告（即使不被选中或根为 failed）在 `z≠1` 或 `c≠0` 时都矛盾；其它情形确有领域摘要但封存原件缺失，按缺证而非新造报告或强行清掉历史事实。若其余条件允许，已知尾错的真实失败文件可以带合格**前笔** partial，不能选抛错笔。路径、版本、两级预算和已经可判的不一致也都不因 failed 而跳过。存在缺件不可声称齐全，可信的已知小计不因封存缺件/失败标记退款；缺证不等于矛盾或成功。
3. **有附件再复判**：phase 完整且未拒可重折叠 `n/h`，截断/顺序拒绝时只验前缀下界和可证矛盾，空 phase 不证明无派发。所绑定 `k/e` 不越保留长度（返回才通知则是整份截面）；显式通知后可有 phase 后缀且仍核正见证，事件后缀禁止成功。用首次安全 notice 与切点复验 profile 和对应 ledger 事实，不从附件猜通知时间、竞争收据正文、未保留的见证或真实退出。最后才判成功准入，需全部适用 W2 证据、预算/时间、比较、真实事务与独立读回；不降级旧读。历史 Result3 只凭终账与带源事实，不冒称认证附件、SDK 或外部授权。

**尺寸只做静态核算**：[D49](../../../artifacts/B09/B09-FIX-2/20261120T052219Z-r31-contract-revision/design-byte-check.json)／[D50](../../../artifacts/B09/B09-FIX-2/20261120T063705Z-r32-contract-revision/design-static-check.json) 原算式保留。新 `z` 取代 `i` 同宽，额外 `c` 连逗号每笔 **2 B**；[D51 静态复算](../../../artifacts/B09/B09-FIX-2/20261120T074507Z-r33-contract-revision/design-static-check.json) 的三笔 Ledger 上界 **4,953 B 含 LF**、两笔等形 Result3 **14,172 B**，旧满界同形折算 **≤49,122 B**；仍分别在 8,192/49,152 B 内。收据新增 0 B（旧实物 785 B，界 24,576 B）。Prep 指针只用已分配的 case operation/budget 名称，不扩大文件槽或原始观察附件；新增元数据宽度不是 Eval3 全根上界。三笔编码载体、24,576/24,577 和 49,152/49,153 均非业务成功对照。发布前按实际 UTF-8/节点/深度验原限；DB 紧凑无 LF，文件编码含 LF、hash 分别核。越界不能裁原文、收据或观察凑数，不可信结算保留预留；结果越界拒发布、保留可读账。原 phase 64/origin 与 128/case、合成事件 128/attempt、账事件 8/24 等全部保留；具体 D1 不兼容另报告，不提限。

## 6. 逐项处置与同一冻结版验收

| R33 | 处置理由与真实 RED/回归交接 |
|---|---|
| 01 · P2 | 采纳：结算收据不是候选来源。用合格自然返回、可信显式收据后抛错（前笔可选/本笔不可选）和强制关窗配对；文件既测 ref/终账 kind 单改，也测二者一致声称抛错却带本笔报告或选中，根 `failed` 也拒。 |
| 02 · P2 | 采纳：首原件不能区分同字节重通知和财务矛盾。A/B 和不安全竞争都从绑定回调实际进入，核 `c`、首因、known/unknown、原预留与是否有领域收据；混合顺序和迟到通知不改已知事实，不存第二份原件。 |
| 03 · P2 | 采纳：两项单独最小不是同一提示。静态可复算转义反例；真实路径测同次测量、单项过但联合不足、两个保留预留槽和缺件。保留无正文、token/context/金额各自边界。 |
| 04 · P2 | 采纳：空账也不能有结束之后的真实采样。核尚未准备、准备失败未采样、policy 已算未建账、已建未授及授后未调用五种；对照 `H=378` 可读与 `H=1200` 拒（`ce=1000`，相对 B），不要求未来 E 落在 case 内。 |
| 05 · P2 | 采纳：本 Run 自带引用已反证过小总数。核 `7/7/false`、同一引用去重、增加仅本 Run accepted 标签引用、继承及人工不计、工具补证 `S<distinct`、伪小或零 T；事务/历史仍须真实 parse。 |

R33 只确认 R32-N2 的当前说明改正，R31 对 R30-N2 的独立关闭仍只限 §47 **133.926 秒/十组**与 §45 **201.479 秒/六组**更正；无产品项关闭，R30 仍为 §47 代码的 `changes_requested`。R30-01–06/N1、R31 五项及 R32 的产品义务保留为未实施/未独立关闭；R29 原九项和有效对照仍在同版矩阵。单次冻结、越 grant、自然/强制与 C6、通知 1/2、确定时钟、两级工具预算 `(16,1,15)/(16,1,1)/(2,1,1)`、scope/旧读与摘要各角色对照不删。

**先交未参与修订的独立 Orca Pi 会话审本文与 D51。** 获独立契约复核后，由原实现会话按 §§1–5 用实际 Host/collector/verifier、自有 SQLite 入口补 RED → 同一共享修订 → 受影响回归 → 同一实际新 source/build 集中独审。不重做 §47、F02 或此前完成检查点；两类 P2 未独立消除且依赖未齐前不恢复 F06，不堆同类分支补丁。

W2 不证明 FIX-1 §50 两协议 SDK 请求终态：ACK 不是 Host 接受、SDK settled/退出或完整账；第三次须证明在 fetch 前被拒。SDK-R 三项、S1–S7、当前全源/严格 A 九叶、适用包/实证、F09/F11 与 F10 新 D2（精确身份、绝对窗、预算、Key、外发）仍欠。验证仍用 B09 和受影响正式叶，不用 FIX-2 轮号运行。没有旧授权恢复或新调用、凭据、Git 写入、Gate/发布或后轮决定。
