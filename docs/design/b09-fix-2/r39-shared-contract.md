# B09-FIX-2｜R39 后的共享契约修订

**2026-11-21 UTC，待独立复核，未实施。** [R39](../../harness/reviews/B09-FIX-2.md#L3056) 对 [§56 草案](r38-shared-contract.md) 为 `changes_requested`（8 P2、1 P3）；不是对 §47 代码的新结论。本文是下一版完整判定，不改旧草案或审查原件。§47 仍冻结 `58a0a82b… / 2549c1d5…`，[R30](../../harness/reviews/B09-FIX-2.md#L2641) 与[停止条件](../../plans/2026-11-20-b09-r29-cross-layer-acceptance.md#证据与停止条件)继续生效；下面的静态反例不表示实际调用、超支、发布或损坏。

## 1. 路由与一次取样

第一批仅显式离线 **`contract_fixture` / `synthetic-direct-submit-final-2`**（下称 W2）。`AnalysisService`、Orchestrator、collector、verifier 同路，不能由 IPC、模型回调或文件缺字段激活。可产出本版 W2 证据的源只来自同版 `snapshotAnalysisSource` 的已绑定库内 parse。入口既核 `EvidenceBlock` 结构，也绑定本版数字文本 `createParsePublication` 的产物域（§4.2）；固定 M1/Eval3 走受信双样本的新库本地导入、解析、分析和独立读回。固定 dataset 身份只能由该入口完成资源核验后设置，不能由普通 builder 调用、调用方提供的 hash 或 Result 附件冒领。带源详情对照不冒称固定 M1 样本。仅有 Candidate2 transport 形状或任意直接传给 builder 的数据不能声称这个 producer profile，不改变其历史入口。产品 v1、C6 `domainReceiptEvidence`、旧 v2/unproven 和旧路由保持；W2+C6 同时启用拒绝，不降级或用于真实 SDK/provider。F06 仍暂停，未迁移路径的风险不宣告解决。

1. Host 按 §5 同源派生式登记 `attemptId/grantId`、原 grant 和最早绝对截止；调用前再次核有效性，等号拒。未授予不造 attempt；已授但未调用仍记该笔全额预留。只有越过内层调用入口，才开放本笔 `onEvent/onDiagnostic/onReceipt` 回调通道；回调只经原笔句柄投递，不信调用方给的 identity。已授未调用时根本没有本笔模型回调，Host guard 自己的操作诊断另列。关闭后回调不再读对象、改旧账或归入新笔；case 仍活动时在原身份锁存 case 协议拒绝，在后续授予或事务前读取；晚到且次笔已发不能倒推当时未授权。case 已关不等待、不追加，不撤回已提交事务。
2. `onDiagnostic` 在入口只投影原对象一次：拒 proxy/getter/非法键，取 own data，规范化后冻结。同一值给 Host 折叠及 collector 封存，`finally` 不再访问外部引用。事件同样投影一次；第一次通知把安全收据规范原字节和当时有界事件/phase 截面一并冻结。若受支持的正常返回无显式通知，则在自然交付时取返回收据作唯一通知；异常返回不造通知。显式通知后的另一次通知或正常返回收据，各在到达时取一次安全规范字节，与首次暂存的规范字节（含同一 LF 规则）比较，不比较对象 identity。只保留首次原件和固定宽度比较事实 `c`：相同安全字节的**重复显式**通知锁存协议错（正常返回同字节只是预期一致，不增位）；不同安全字节或有竞争但不能安全比较则另锁存财务反证。比较分类见 §5；不保存第二份收据或新原始槽，不用迟来的相同字节擦掉反证。晚事件不补齐首通知，关闭后不再比较。诊断 sink 或写盘错不覆盖先前拒因。
3. 每 origin 的 `sequence` 严增、`elapsedMs` 非递减，不跨 origin 相减；`trace-truncated` 后该 origin 不再有合规前缀。保留现有 origin 64、case 128 观测槽。以本 case 的一个保留计数分配 phase 槽，各次尝试只占用其原笔槽，不重置、不因缺件或写失败返还，被拒输入也耗采集槽（不保留不安全值）。首通知记录的是当时的安全保留长度 `k`，不是槽分配数或总投递量；§5 分别核窗口和全 case。`fetch-start` 只认 worker 安全投影中的正序号，不认被拦未派发的请求、尾错或工具 ACK。折叠 `n`（grant 内不同合规序号数）和 `h`（安全正观察最高序号，含顺序不合规但已见的值），后者只作保守反证。超附件槽仍在窗口内折叠有界计数/极值及故障，不加附件、也不把拒绝当零观测。形状不安全不从中摘取字段。合规截断或未见序号本身不是财务/协议矛盾；镜像内无可证矛盾不证明零派发。
4. 投递 `fetch-start(2)` 后改原对象成 3 而未再投递，只能见 2；实际再投递 3（即使在首通知后、关窗前）就要见 3。反向修改不消除先前观察。安全正序号越 grant 或超过安全通知声明的请求数是财务反证；仅形状/顺序问题阻断发布/准入，但不能抹掉一笔已有独立可信材料的财务判定。

## 2. Host 仲裁关窗、交付取样和发布（R32-01/02、R33-01/02、R35-02/04）

### 2.1 不等待不响应的内层 Promise

- **Host 持有终止权与完成句柄**。以 §3 的同一 W2 时钟，在实际调用前装好最早截止 timer 和取消监听，并同步复查活动；若已授未调用走 `uninvoked`。若调用，先绑定该次返回/抛出和 Promise 两种终结的观察器（包括吞接已封存后才到的拒绝），不能让 wrapper 无界 `await` 内层再靠 `finally` 唤醒 Host。Host 外层只等待关窗/结算/有限封存的一次性交付，不等待取消确认、不等待其他晚回调。截止 timer、取消与入口活动复查都能触发同一强制关窗；AbortSignal 单独不代表结束。保证针对运行中事件循环里的待决 Promise，不声称能抢占同步 JS 卡死、杀真实 worker 或在 OS 上证明退出。
- **一个同步竞争槽**，只有 `open → sealed`。自然终结的可信观察器处理内层 return 或 throw：若到达时未取消且 `t<E`，同步冻结（`inner_return` 或 `inner_throw`）与无正文结算材料；首通知后至此刻有效。正常返回的收据和候选均在**胜出的内层履约观察器**中同步按下条完成有界取样，不能将模型结果对象交给后来才运行的外层。定时器未被调度而入口已见 `t≥E` 时仍不得接纳新回调或认自然胜出。取消或 `t≥E` 先到、未取得自然交付时，Host 封为 `forced`，有限原因来自原 cancel/批次/Host guard，之后才发/传播取消并释放外层等待。已越时才看见 inner Promise 的完成不冒充较早已交付。自然终结已登记为胜者后，截止/取消可阻断业务，但不能改胜者或重开窗；投影拒绝转成有限结局，不能留下未交付的窗口。timer/监听解注册；迟到对象不再读取，拒绝有处理器，不重入、改账、重试封存或跨笔借用。
- **候选在交付处取一次（R35-02）**。以可信观察器实际收到履约值为准，不回溯 Promise 先前状态。抢到 `inner_return` 的同一同步步先筛有界 plain 信封，拒 proxy、异常原型和禁止键，按 own data descriptor 取 `receipt/candidate`，不执行 getter、`toJSON` 或用户代码。按现有安全候选 ingress 对收到的候选取 Host 私有不可变数据副本（受原 24,576 B、节点/深度和 `{candidate}` 总界；字符串先限字节再解析一次）；不能安全取得时只冻结有限 transport 拒因，保留原 G01/G04 分界，不强算 digest。此步只是接收及安全取样，不做依赖文档的领域裁决。在财务、封存或控制权交还之前完成，后续不再读、引用或冻结模型原对象；Host 验证和修复反馈只用此副本。正常返回后的外部 A→B 或 B→A 修改都不是再次交付。候选拒因与收据隔离：可独立安全投影且一致的收据仍照原规则结算；若整个信封不能安全检查、返回必需收据缺失或不能核同显式通知，仍按 §1 的不安全返回/竞争即 `p=4` 或 `c&4` 处理收据，不能借候选失败消除财务反证。拒因仅在通过活动性、财务和协议入口后，才由实际验证生成相应的有界报告。
- **强制封存不制造 exit 或 settled**：未调用或强制截止/取消的本笔，均无候选/领域收据、全额预留、`complete=null`、无后续授予或 Run；保留原小计及生效前已见的反证。即使强制前有临时安全 `onReceipt`，内层尚未自然交付，不能以临时声明证明清理/结算；可留下诊断 notice 原件，但 `cleanup=unknown / workerExited=null`，不是 OS 终态。到期后封存的真实失败仍须可读。
- **自然交付先结算、再查活动性**：同一冻结材料经 Host `finalizeOnce`，按原收据绑定、形状/字节界、`completed/settled/stop`、退出声明、usage/配置费率、原 grant 和正观察核一次财务；只在可信时清本笔预留、输出 known-only 领域收据。合成退出声明不是 OS 证明。自然交付例如 `E−1` 已被接收，随后执行 Host 结算/事务检查恰 `t=E` 或已取消：可信费用仍 `known` 一次，但交易拒、无新 grant/Run；**`endedAtMs` 是 Host 在本笔财务终态采样的时刻**（`finalizeOnce` 对应原 `finish/fail`），达或晚于截止时仍可为 `completed/known`。它在后续验证入口之前，不是领域裁决、文件封存或 case 结束的时刻，后续步骤不回写它。未可信财务反证/未知保留预留。封存不二次结账；外层收到冻结结果后才判选中/失败并在续授和事务前复查。
- **候选只从本笔 `inner_return` 交付**。财务 `completed/known` 不是候选 `received/accepted`。`inner_throw` 可以有已按时交付的可信显式通知并结一次，但本笔 `candidate=absent`、`candidateDigest=validationReportDigest=null`、无本笔 ValidationReport，不能成为投影选择源；`forced/uninvoked` 同样不交候选。只可能选择已有的前笔合格快照，且须满足原可回退尾因、无财务/协议/活动性拒绝。正常返回也只是前提，仍过收据、profile、活动性与领域规则；有竞争标志不进候选校验。既有库内已提交 Run 不因之后封存 I/O 回滚，不能借此选中没有返回过的当笔。
- **原因分开存放**：沿原活动性/绑定/安全拒绝和已锁存 Host 首因优先级。若同一 guard 同时发现多种失活，沿原边界次序选码，不用 timer 回调到达顺序改首因；先见的明确不可回退 Host 拒绝不能被 `MODEL_NETWORK_ERROR` 或 I/O 降级。操作失活/强制原因、profile 故障以及安全投影的有限内层尾因各有位置；不能拿 `firstFailure` 的值充整个状态。失败读端允许 `forced` 与此前锁存财务/协议故障并存，不要求首因永远等于强制触发码。

顺序固定为：**(内层已自然交付／Host 强制收束／已授未调用) → 原笔关窗 → Host `finalizeOnce` → 封存 → 外层领域验证及发布判定 → 终账/报告**。结算收据非终账；后续领域验证/选中按 §2.3 另记。W2 不走 C6 的通知期 `createDomainReceiptEvidence`/`prepare`。C6 原顺序（旧 Host 通知期 `completed/known` → inner return / finally 读取并写一次边界账及收据）不改，保留已结尾错、独立 sink 失败不退款/不重试、unknown 无领域收据的旧具名回归。W2 GREEN 不能证明 C6 或真实 SDK 已迁移。

### 2.2 先判通知 profile，再决定是否能成功

同一纯 predicate 供 W2 Host、封存和文件入口：仅以**首次安全通知及当刻事件截面**核 W2 profile，不需要 `usage` 或领域收据。Host 实际通过此判定并在关窗时复查无晚事件或确定阻断，才可进入域验证。账本的无故障位及事件数不能代替此判定。必要条件沿已有合成 profile：声明 `sdkVersion` 匹配；`modelRequests≥2`、`toolCalls≥1`；存在受限 `resourceSha256/textSha256/textCharacters/responseId/responseModel`（沿安全元数据原 null/形状语义，`textCharacters` 是正且有界 UTF-16 长度条件、不是 UTF-8 界证明）；`sessionStored=false`、`contextFileCount=extensionCount=0`；`activeTools` 有界、唯一、只允许固定工具名，观测工具须已声明。事件从 `model-start` 开始，连续、成对、无错误，有唯一成功的 `submit_analysis`，其后无新工具，最后 `model-settled`，无未闭工具，配对数等于通知 `toolCalls`。原始不安全字段不进入证据；安全通知的不充分声明或不完整事件就是可判 profile 故障。之后才比较无晚事件/重复或其它窗口拒绝。**没有通知的合法前缀不执行这项成功 predicate；缺 usage 不自动置协议位。** 纯 profile 不符不把可信费用改未知；财务缺失/越 grant 等也不靠 profile 位推定费用。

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
| 正常返回无显式通知且收据安全／缺件；首显式不安全后正常返回／抛错；另测已知 2 请求/1 工具但 `e=3` | `z=1,p=0` 和 `z=1,p=3,c=0` 单凭账即拒。`z=2/3,p=0` 仍可有真实前缀；`e=3` 的纯协议失败仍可可信结算，但不得声称已裁决（包括 G02/fatal）；`e=4` 不是顺序证明。 |
| 首笔确可修，次笔已授未调用，合法空迹；只改首笔为 accepted；再对照次笔 `events` 原件及聚合都多一条 `model-start` | 合法空迹可读，guard 照留；首笔已接纳与次笔 grant 矛盾，无需次笔裁决或首报告。伪带次笔回调同样矛盾。已调用的普通断流仍按第一行，不能把 `p=0` 当无事件或拒前笔 partial。 |
| 按时正常返回、可信收据、进入验证后 fatal：安全候选文档绑定错／摘要前传输拒绝 | 两种均 known 一次、保留领域收据；真实 fatal 报告按 §2.3 绑定、可读失败。G02 保留候选摘要，G01/G04 不凭空补摘要。均不修复、不回退、0 Run/0 AI；即使只有第二笔 fatal，前笔也不可发布。 |
| 观察到安全 A（错绑定）后原对象才变成正确 B；反向 B→A，均无第二次交付 | 只用交付所见：A→B 仍 G02，B→A 不凭晚改动拒绝可用 B；结算不随候选取样分支改变。只在域验证实际进入后才有报告。`z≠1` 却有非空返回候选诊断，即使仅标 `unavailable`，也不能当作空附件。 |
| 首笔局部拒绝后同一文档/规则下续笔再次交出同一安全候选；对照确实改变非目标或变成错绑定 | 同一非空 digest 的已裁决笔保持裁决、规则首因及可推摘要。不同 digest 的两份非 fatal 报告不得翻转已遍历非目标槽，也不能在该槽触发行数溢出；未到达的非目标后缀照留。真实 R01/G02/G03 可读且不选中、不回退；摘要前传输拒绝不是同值。 |
| 自然交付 `sealAt=E−1`，财务到 **E** 才终止；对照财务及验证入口均 `<E`、仅封存更晚 | 前者可实结、无域裁决；附带领域摘要或报告的同型失败件须拒。后者如实保留已有裁决和费用（仍不允许过期事务）。`D>E` 时把 case 到期错报批次到期同样拒，独立取消另按 §3。 |

### 2.3 验证已发生不等于可作为结果来源（R34-03）

Host 仅在本笔正常返回、可信结算、窗口及 case 无阻断且**财务终态之后的同步活动性复查**通过时进入实际候选验证。用 §2.1 同一交付快照或其有限取样拒因产出 ValidationReport1、摘要和裁决。由非递减时钟，任何已裁决笔（含摘要前 fatal）必有 `endedAtMs < E`；这个必要条件由只持 Ledger3 的读端核，不要求单纯 known 或安全副本仅 `received` 时满足。不把结束后的采样当作验证入口的证明；Host 仍须真正执行入口复查。可在到期后封存过期前已启动的裁决，发布/续授独立复查。Host 先在本笔终账锁存裁决与规则首因，再投影给报告 sink。后续封存错误或截止不覆盖既有裁决，不把校验未进入/异常未产生报告和已产生 fatal 报告混为一支。候选正文、原异常和被拒字段不多存。

| Host 验证裁决 | Ledger3 的本笔 `candidate / candidateDigest / validationReportDigest` | 可读与适用层 |
|---|---|---|
| 没有真实报告 | `absent`（未接收）或 `received`（只接收未裁决），报告摘要 null；未调用、抛错、强制或 `c≠0` 必为 `absent` 且两摘要 null | 不伪造报告；有明确校验故障的未裁决笔不能冒充仅普通内层尾错。 |
| 非 fatal | 原 `accepted`（全接纳）或 `rejected`（含可保留的 `partial`），两个摘要非空 | 先如实核绑定；是否可选中/修复还须规则、可用项、截断、活动性和选择来源。 |
| G01/G04 在算 candidate digest 前即拒 | **`fatal / null / sha`** | 只保存原有界 ValidationReport1（含真实 `candidateDigest=null`、无 layout，有限规则/path 与 Host 绑定），不是“没验证过”，也不从不安全原对象求摘要。 |
| G02/G03 在算 candidate digest 后拒，或已受控摘要的修复被 R01 拒 | **`fatal / sha / sha`** | 报告文档 binding 始终是 Host 的正确 binding；不是认错文档为已接纳。候选原文不写。 |

`fatal` 是**仅 Ledger3 新枚举**，不用可能和局部 V01 共用的 `ANALYSIS_SCHEMA_INVALID` 来猜裁决；不改 Ledger1/2、ValidationReport1、IPC 和旧枚举解释。所有已裁决笔须 `z=1`、`c=0`、财务 `completed/known`、无确定窗口拒绝，并满足 §5 在无附件时亦可核的通知截面必要条件。`fatal` 只准末笔、报告摘要必有、首因对应其实际类型的有限规则码；不续授、不回退、不带本案 Result，包括 failed 文件。只持 Ledger 的读端能按显式终态拒把 fatal 当作选择来源，不能认证缺失的报告。其余有原件时用**绑定谓词**核同 attempt、文档、scope、规则、候选摘要（含 null）、安全 ValidationReport1 及其规范摘要、裁决类型、来自规则的首因；fatal 还核该路径真实会产出的有限规则/阶段/全局路径、零接纳项，G01/G04、G02/G03 与 R01 的取样阶段分别处理，不把超时/未校验或局部规则冒报 fatal。R01 只适用于已有合法修复尝试。选择/成功用**另一个**谓词，在绑定成立后拒 fatal、复核原非 fatal 发布条件；不把旧 `validationReportMatchesAttempt` 的 nonfatal 门槛提前套在失败文件。已有摘要的文件 I/O 缺件仍是缺证，不倒推未校验或退款；已有件与账不符或篡改有限首因则拒其声明。旧 C6 与 Result2 不套新枚举。

**从已证字段正向复算固定 fatal 摘要（R39-N1）**。共用 validator 的报告构造器、规则目录和无 LF `analysisContractDigest`。`fatal/null/sha` 只可声明 G01（`ANALYSIS_SCHEMA_INVALID`）或 G04（`ANALYSIS_RESULT_LIMIT`）；已核规则版本、真实 attemptId、当前文档 binding，加 scope 就确定 schema/kind/version、单条 transport/global/envelope issue（四索引 null，`fatal/never`）、null layout/candidateDigest、空三分区和 `truncated=false`。没有报告原件也核其规范摘要：scope 已知用确值；仅 scope 不确定时逐个计算同版有限合法 scope，要求**至少一个**相容分支；同一 case 其它已绑证据可继续缩小分支。`G02/G03` 在确知各自阶段、规则、有限路径和账内非空候选摘要时也可用同一构造器，不在 G02 推断候选实际文档；R01 的 layout 等没确定不猜。相容不补缺附件，不写合成报告、不重新散列不安全候选，也不证明 Host 真执行。若可信规则资源不能绑定，仍缺证，不拿另一版本猜。所有使用层在成功分流前做可证检查。

**单报告的可达性（R37-04、R39-06）**。W2 的同一绑定谓词先验原 ValidationReport1 结构、分区、path/规则归属、顺序，再以实际 producer 的槽遍历和有界规则分支进一步排反证；供 Host 产出/导出校验、Result3 与 Eval3 失败及成功使用，不重写 ValidationReport1 的旧读。可从布局、已绑定原槽或已报规则排除的分支不得参与容量。只对完整遍历的槽用「没报告该规则」作 absence；未遍历后缀没有已执行局部校验，首个未完成槽只知道已记录前缀及下一条真实 issue 的存在。

| 槽／区间 | 规则可达性与容量的必要条件（非充分证明） |
|---|---|
| claim 局部检查 | `V01/V05/V03/V04` 同槽同规则至多一次，且 V04 仅 D1、不与 V03/number issue 并存；V02 每证据项至多一次（同路径可重复，不多于该槽可证证据容量 8）。V05 空证据和 V02 不相容。证据/number 上界（8／12）由绑定 Candidate2 schema 取，不把报告最多 64 当单槽能力；已有确值或如 V04/V05 等事实还要缩小可用基数。 |
| 同一 number（R38-05） | `normalizeRawNumber` 的宿主值**先覆盖**，再执行同一 `numberRules`。结果为 null 则跳过 normalizedValue 分支；非 null 已用相同正则和 `Number(rawText.replace('−','-'))` 求得。故 **W2 非 fatal 报告中的 N06 不可达**，包括未完成槽的已录前缀；它不参与容量或首因码来源集合。这不删旧规则目录或其它入口的 N06。每条路径至多一次：N01 早返，N05 与 N02/N03/N04 互斥，通常分支最多 `N02/N03/N04` 三条；零证据只可能 N01。保留不支持、非有限或损失精度时的 `normalizedValue=null`，不等于拒绝。 |
| label | layout `null` 才能出 C01/dimension，完整遍历的此槽必有该项；若首个未完成槽已录后续 V05，则排在前面的 C01/dimension 也必已录。非法维度的 fallback 为非空 `unknown`。三个枚举映射维度的归一值也一定非空，**仅 `disciplines/topics`** 可能有 C01/rawValue。两种 C01 不共存，每种合法项和 V05 各至多一次；标签容量为「该 dimension 可达的 C01」+「可达的 V05」（最多 2），不是 claim 的数。 |
| 截断边界 | 生产者只在试图追加第 `maxReportIssues+1` 条时截断；既有最大数 64，恰好 64 条且无额外拒因仍不截断。按实际 claim-后-label 的顺序，前 64 条只能由已遍历前缀及首个未完成槽产生。除了这些已报条数，首个未完成槽还须至少容得下一条**在已见前缀之后**的合法 issue；用该槽的规则互斥、计数及路径顺序作可证上界，不从后续槽借容量。 |

按可达分支合成容量：有 numbers 且有证据时无 V04/V05，最多 **`1(V01)+8(V02)+1(V03)+12×3=46`**；有 numbers 而零证据至多 `1+1+1+12=15`；无 numbers 时最多 `1+max(8,1)+max(V03,V04 的条数)=10`（V03/V04 互斥）。用这组上界代替 D55 的保守 60；若布局、确值或规则前缀能进一步收紧，就在同一分支中核剩余容量，不凭上界证实实际出现。读端仍按实际路径及顺序，而非仅数条。无报告原件时仍可核已登记非 fatal 首因落在该 producer 的可达 legacy 码集合；若旧码与其它可达规则共用（如 N06/N02 共码），不可仅凭码反推 N06。限定 G01/G04、G02/G03 与 R01 按上文真实 fatal 路径，不借全局规则填局部容量。

**归属已过的局部规则可证明块基数（R39-06）**。非 fatal 的全局前置已经核过所有声明的 blockId，包括后来拒绝或未遍历的槽。对同一 claim，V02（或 N02–N05 等确定存在引用的事实）证明 evidence 非空；N01 证明该 number 的 blockId 不属于**本 claim** 的 citation ID 集。二者共存已证至少两个绑定块，哪怕只有已录前缀、两 ID 都未保存。`T=1` 直接拒，`T=2` 的坏 quote 在 A、number 指向同 parse 的 B 可合法局部拒绝；无 evidence 有理由只报 N01 在 `T=1` 也可达。只用已出现的正事实或已完整遍历的可证规则缺席，N05 两条同块引文不作两块，多个 N01 可共享一个 ID。把此类最小基数与 §4.2 的已知 ID 去重数在同一 parse 取可证最大（仅在另有已证异块关系时合计），不假定匿名 ID 均为新块，不约束初选数 S。用已绑定 `contextShape`、Result 或源的 T 复验，即使没有 Result 或还未修复；`T` 缺失不填造，G01/G04/G02/G03/R01 不套非 fatal 规则事实。

**跨笔裁决（R35-03、R36-04）**。同一 W2 Ledger 的两笔共享冻结上下文、scope 和规则。封存与共享读端先按 §3 核任意续授的首笔条件，再按下表核已有证据。已有矛盾优先于缺证；不能借根为 `failed` 跳过。只有按 §2.3 核过 attempt、文档、scope、规则、候选/报告摘要、裁决与首因的报告才入表；Result3 自带的报告也须先核绑定，不能替代已有但字节不符的附件。

| 可用证据 | 同一非空 `candidateDigest` 的两个已裁决 record | 候选摘要不同的两个已裁决 record |
|---|---|---|
| 仅终账 | 同一裁决类型及规则首因；首笔局部 `rejected`，后笔不能成 `accepted` 或 `fatal`。报告含各自已派生的 ID，**两非空报告摘要不得相等**（§5）。 | 同样核各笔、续授和报告摘要不复用；不可从两个候选摘要猜布局、槽位或变更。 |
| 恰一份绑定报告 | **只替换 `attemptId` 为对方真实 ID**，用同源 `analysisContractDigest` 重算并与对方账内报告摘要比较，双方向都核。若仅次报告在，同裁决也蕴含该报告满足首笔的 `validationReportAllowsRepair`。只算摘要/可证属性，不写假报告、不恢复缺件、不充成功证据。 | 先核已有报告自身条件（首报告在则核可修）；无另一份不假定其布局。 |
| 两份报告齐 | 也核去 `attemptId` 的全报告 `sameCandidateVerdict`，不限于 outcome 或首因。 | 若次笔非 fatal，按下述冻结裁决；真实 R01/G02/G03 按原 fatal 绑定，不套局部布局/槽条件，不选中、不回退。 |

**不同候选的非 fatal 修复**：Host 仍实际用 `repairCandidateMatches` 核绑定、非 target 原值、布局和其他保护字段；安全的非 fatal 输入若不保持，产出真实 R01。读端用两份报告核 `repairReportsPreserveLayout`（含 section 顺序/kind/claimCount、label 数及非 target dimension），`target=first.rejectedItems`。合法首笔非截断，所有非 target 已接纳。次笔实际遍历的非 target 必仍 accepted，不得列 rejected 或产生该槽局部 issue。若次笔 `truncated`，原报告校验确认 `unvalidatedItems` 是顺序后缀；其首槽 `u` **触发第 65 个 issue**，必须是 target。用次报告布局及上表按验证顺序对截至 `u` 的 **target** 汇总容量（非目标贡献为 0）：总上界至少 65，且首个未完成槽上界必须覆盖其已报数再加 1。也即在已有实际前缀计数时，`已完成段实际 issue 数 + u 的可达上界 ≥65`；已录前缀后还须能有下一条。D54 的 `s6.c0→l0,l1,l2` 只过「首槽为 target」拓扑，唯一 target 容量≤46，**不是合法截断正对照**。多 target 能实际触发第 65 条的例仍允许后续未遍历的非 target 如实为 unvalidated；正好 64 未触发不截断。D55 的 `45+20` 只作可达条数的静态对照，真实截断对照仍须经实际 Host。不同 digest 不证明实际变更仅限 target 或认证私有值；Result3 仍另核 projection/selection。摘要前 G01/G04、未裁决、跨 Run 或跨规则不参与等摘要推导；缺件不倒推未执行或退款。

## 3. 两级 grant、case 进入边界和精确时间来源（R31-04、R32-04、R33-04、R34-01、R35-04）

**批次 → case**：在 `CASE_INCOMPLETE` 成功分流前先核版本、授权、配置、固定顺序、原 policy 摘要和预算来源。W2 固定两 case 及 `(requests,tools,tokens,cost)=(8,32,65536,0.1)`；按 producer 相同顺序/精度，扣前一成功 case 的已验证逐笔结算得 `left`。精确派生 `maxAttempts=2`、`maxRequests=min(4,left.requests)`、`maxToolCalls=min(16,left.tools)`、`maxTotalTokens=left.tokens`、`maxCostUsd=left.cost`、`maxOutputTokens=2048`。**仅对该固定 W2 policy**，首 case 最多结算 4 请求、16 工具，次 case 开始前最多扣这一案，故任一已授 case 的请求/工具上限分别恰为 **4/16**。这两个值由已绑定的 W2 路由本身可推，不要求从 policy 摘要反解；不能把 65,536／0.1 当每个 case 都有的确额。此前失败/unknown/不足最小额度不得出现新授予，保留合法未开始原因。前 case 小计若缺必须收据等证据，保留失败报告中的实际已知投影/预留，标缺证而不继续认可新 grant 或成功；已绑定材料反证则拒其声明，不降格为缺证。

**何时终账可确定前案扣款（R39-04）**。固定 M1 的受信数据集按 `analysisDatasetIdentity` 验 annotations/source-manifest 原字节及各自摘要，重核两份固定 PDF 原字节及许可／原顺序，要求案名和 PDF 摘要唯一对应；案序从该版本固定表取，不从路径名/自报 case 标号猜。使用已绑 `identity.datasetSha256` 与 `documentBinding.pdfSha256` 匹配可信资源和 producer 路由。仅持 Ledger3 也可分出「已证首案／已证后案／无法定位」：首案前案小计恰为零，初始 token、金额必为 65,536、0.1；后案仅在已验证前案完整财务可用时正向扣精确值，否则只有适用上界和缺证，不能假做首案或认可准入；无法定位不依据昵称推前案，固定 Eval3 有反证按身份拒，缺受信资源不准成功。原 policy、计时、权限及原件仍分别核；不反查不透明摘要，不从此推真实授权。已证首案已授未调用如只预留 `(4,16,65535,0.0999)` 已矛盾；原例首用 2/1/100/0.0001 后续笔全预留 2/15/65,436/0.0999 合乎这一层，不证明其它门槛。

**时间也来自 W2 producer，而非任选较小上限**：授权 `B=Date.parse(startedAt)` 来自开始的一次采样，必须 `D=B+60000`。W2 使用同一可注入、保守非递减的 epoch-ms 操作时间：开始取 `B` 和单调计时原点；其后以整数单调增量推进，若墙时领先则前移锚点、不因回拨延后（可写为 `offset=max(offset,wallNow−elapsedMs)`，`t=offset+elapsedMs`）。不改变旧产品/外部授权时钟。Host/collector guard、batch/Host timer、grant/关窗/结束及读回的比较用同一基准；不靠假定裸 `Date.now()` 不回拨来推事实。计算预算时一次采样；仅在样本 `<D` 才把它记为 `P`，产生 `T=min(45000,D−P)`；到期不造正额度，尚无授权预算则 `P=null`。Host 在**构造相对预算**时取一次 `H`（当前 `AnalysisBudget/AttemptLedger` 构造点、在构建 context 与绑定账之前），立即冻结相对截止 `R=H+T`，绝不在 `bindAccounting`、修复、重试封存或关联 Run 时重新采样起算。`K` 是实际成功登记绑定账的时点，Host 按 `H≤K` 且 `K` 不晚于实际 grant 保证次序；绑定只取既有两窗的最早值 **`E=min(D,R)`**。不要求 `K<E` 才登记失败账：绑定后实际失活，可封存原始 E 的真空账而不授予。`operation.json.caseClock=[P,H]` 只在 K 成功后导出与账同源的 H，无需新 K 字段；未绑定的准备记录中 `H=null` 表示**没有可归属账的时钟**，不声称本地构造没发生。文件不从 H 相等反证 K 的具体值。记 `cs=case.startedAt`、`ce=case.operationsEndedAt`；P/H 为 safe integer 或显式 null。无论有无 attempt，`B≤cs≤ce≤batch.operationsEndedAt` 且存在的 `P/H` 分别在 `[cs,ce]`；`H` 存在必有 `P≤H`、实际原 policy 及 `T`。有笔才另核 `H≤firstGrantAt<E`、`grantAt≤sealAt≤endedAtMs≤ce` 和跨笔时序（`endedAtMs` 是 §2.1 财务终态）；不从绑定时刻延后已开始的倒计时。**E 是截止计算值，不受 `E≤ce` 约束**。仅适用的成功发布/读回必须严格早于 E/D；失败可到期后结束及封存。

**入账是单一 Host 边界，不是看有没有 receipt**（[ADR013 §7.1](../../adr/013-analysis-contract-and-attempt-lifecycle.md#71-r1-01可合法保存失败的报告与成功准入严格分离)）：固定两 case 有序并互斥覆盖，准备实际尝试亦进入操作时序核对，前一 case 失败或缺证后不为下一 case 建账。因前一失败、额度或截止未尝试准备者留 `notStartedCases` 有限原因，`preparationRef=null`，不造 `P/H`。已尝试准备却在注册绑定账前失败/取消或到期者留同一 case 的 `notStartedCases`，使用有限准备/取消/到期原因及 `preparationRef=cases/<id>/operation.json`（仍是原每 case 一个 operation 槽），记录真实 `startedAt/operationsEndedAt`、`caseClock=[null,null]` 或 `[P,null]`：后者须有绑定实际 `budget.json` 及 T，二者不造 H/ledger/Run/预留。不开始指**分析未入账**，不是说没有导入或解析。Host 在 K 原子登记绑定账并关联原 H 与 E 后即进入 `cases`，哪怕还没有 grant、候选、收据；保留原 `ledgerRef/ledgerSha256`、零 attempt 数组和真实空账，不降为未开始或 mock 一个 receipt。账或准备原件封存缺失是缺证，不能把已入账伪装准备失败或向后继续；实际矛盾材料拒收。

对照（相对 B）：`D=60000, P=350, T=45000, H=378`，K 同时或迟至 1378，E 都是 **45378**、不是 46378；45377 仍可按原活动/授权条件进入，45378 等号不得授予/发布，绑定导出原 H。另测准备耗尽原相对窗仍留已绑定空账、不延时。已建空账 `cs=2, P=350, ce=1000` 时，只在 `H=378, E=45378` 同步序成立；把 H 改作 1200，E=46200 即使等式相容也拒。合法批次更早 `P=59000, H=59100, T=1000, E=D` 保留；55,000 ms 假根窗或首笔 `B+384` 却报 20,000 ms case 预算仍拒。配对验证准备前停止、无 P、已有 policy 未绑定、已入账未授权、已授权未调用。不将确定性 W2 当用户预算下限。

**关窗原因用当次守卫的同一采样复验**（R35-04）。`sealAtMs` 是仲裁者观察并冻结结局所用的采样，不是计划 timer 到时或事后写盘时间。W2 将 `close.activityCause` 限为下表原有限语义的码；`z` 已区分角色，不增加字段。`uninvoked` 沿原 collector 调用前检查顺序（批次、外部取消、较早 case）；`forced` 由 Host 仲裁（沿 Host 外部取消、相对窗、外部上限的次序），只在尚未自然胜出时使用。两者同步在该采样按优先级分类，既不凭哪个 timer 回调排在前面，也不把 deadline 触发的派生 AbortSignal 当用户取消。此前已锁存的财务/域首因以及随后外层报错独立；既有旧路由与外层 Host guard 的原码不改。

| `close.kind` | 守卫实际采用的顺序；文件至少核采样的时钟条件 |
|---|---|
| `uninvoked` | 先批次 `B09_ANALYSIS_AUTH_EXPIRED`：`sealAt≥D`；否则外部 `ANALYSIS_CANCELLED`：`sealAt<D` 且 Host 实际观察到取消；否则相对窗 `ANALYSIS_TIMEOUT`：`R≤sealAt<D`。 |
| `forced` | 先外部 `ANALYSIS_CANCELLED`：有实际取消，时间可早于 E；否则相对窗 `ANALYSIS_TIMEOUT`：`sealAt≥R`；否则批次 `B09_ANALYSIS_AUTH_EXPIRED`：`D≤sealAt<R`。K/修复均不重启计时，同步到期的无取消对照在此为相对窗、在调用前 guard 为批次。 |
| `inner_return` / `inner_throw` | `activityCause=null`，`sealAt<E`；后来才到的 guard/发布错误另记，不能回填关窗原因。 |

这里的取消是否实际发生不靠文件时间认证，文件只拒可证矛盾；Host 持有原因与触发输入，沿实际先因留存。对照 `R=E=45378,D=60000` 的 `sealAt=45378`：两种超时关窗都不可能是批次；`D<R` 到 D 先触批次、`R=D` 时按上表；晚封存不会使原原因改变。域裁决时钟用 `endedAtMs<E`，不是套用到结算、取消、case 操作结束或文件输出的统一上限。

**case → 原逐笔（R38-03）**：Host `begin` 用同一投影，从 case policy 扣本案已核且全为已知结算的**前笔**四维，`maxOutputTokens=min(policy.maxOutputTokens,remainingTokens)`，不扣当前笔后重造 grant。只持账的 W2 入口即可逐笔推出原 `Gq=4−前用请求`、`Gt=16−前用工具`；已有 grant 必为正，unknown 本笔全额预留的两项必须等于 `Gq/Gt`（包括首笔和未调用），known 则实际用量不越两项，预留仍全零。`(16,1,15)` 可读，`(16,1,1)` 仅终账已可拒；已带 policy 的 `(2,1,1)` 在 case 来源层也矛盾。首笔已授未调用只留 1/1 同样矛盾。token/金额使用所有已证原额度（首案亦可由本节的已核数据集正向得出），按 producer 顺序／精度扣本案前笔；unknown 等于这个已知原 grant，known 不越界。原额度不能确知时只验可证上界、已保留量和授予必要的正余额，不能拿全批上界冒充 exact。原合法已结零、无 cap 的 null 和历史无 policy 的旧读不变。

**每次续授先验前笔（R36-03）**：第二个 grant 的**存在**就触发，不取决于次笔调用、结算、裁决、Result 或附件。Host 在构造反馈前用真实首报告及冻结原候选核 `validationReportAllowsRepair`，通过 §4 的实际提示预留，登记 grant 前再核活动性、额度和当时已锁存的 case 拒绝。只持账先要求前笔正常返回、按时裁决、`completed/known`、满足 §5 的必要窗口条件、局部 `rejected`（含可能 partial）、两领域摘要非空、首因为可修局部规则的 legacy code；首因码可能共用，不能仅凭码证明可修。有首报告就核绑定、完整非截断、实际 target 和可修规则；缺件不补证，有 §2.3 的反证照拒。首笔 accepted/未裁决/财务未知时，次笔 `w` 全零且保留全额也矛盾。确可修而次笔已授后到等号仅 `uninvoked` 仍可读，保留小计。前笔窗外回调、后续 case 失活都不倒推授权时已阻断。

**续授最低额度不等于消费（R37-03）**。W2 首笔裁决本已证明至少 2 请求；续授存在说明当时又能保留至少 2 请求、1 工具，并通过 §4 的两份输入/输出预留。固定 `case.maxRequests=4`，故两笔时**首笔已知请求数必须为 2，次笔原请求 grant 必为 2**，即使不见原 policy 也能排除 `3+1`。次笔 unknown 全预留的 `requests` 也须恰为 2，包括 `z=0/3`。次笔 known 若可信但协议错，**实际用量**可小于 2，不能因此拒账或补成 2；声称已裁决仍须 §5 的通知条件。首笔实际 3 且没续授不矛盾，适用时留原未开始原因。

**无原件也用真实结构核最低预留（R38-03、R39-04）**。只持账时从受信 manifest/规则/producer 加 §4.1 的必有字段投影，不从「无首报告/Result/测量」跳回空信封或只有模板。两个 scope 分支各自合成，scope 未确定才取所有仍可能分支的最小值。旧固定段单份为 detail 2,262、overview 2,797 B；仅再计 `binding.pdfSha256`、`baseCandidateDigest`、`rulesSha256`、`previousCandidate.pdfSha256` 四处**各 64 B** 内容（同值各自出现，未计键、引号和结构），单份已经 ≥**2,518／3,053 B**，两份至少 **9,132／10,202 tokens**，是分项剖析而不是最终投影。令可用 token `r`、`o=min(2048,r)`；`r≥2×(Wmin+o)` 对 `r≤2048` 无解，故需留每份 2,048 输出。由此可直接拒原剩 4,122 或已证 overview 只剩 9,690 的续授，不要求有效次笔实用这些 token。续授另须留 ≥1 工具和固定 cap 下正金额余额。

只持账时按已证案序区分精确原额度与批额度上界，按同一数学规则扣本案前笔已知使用（上界差不当实际剩余）；unknown 续笔还直接以自己全预留的 token/金额核必要界。有原 policy、可证配置、上下文/首报告或实际测量时逐层用 §4 同一编码和 `reserve/settle(null)` 复核准确余额、两份预留、单请求 context 和费用；已有上界均不足时拒，即使没有附件，测量缺失或材料相符也不准成功。查不到所绑定的可信模板/配置时标缺证，不替换成别版、不从不透明 hash 倒算 body 或价格。旧路由不套此门槛。

## 4. 基础上下文、修复预留与保留事实（R32–R39）

### 4.1 共用编码投影，分开检查基础与修复

1. **Host 先构造基础提示，再考虑反馈（R38-02）**。W2 producer 的固定 `maxContextBytes=16384` 用在 `context.prompt`（受信 scope 模板＋`Bound document data` 引导＋一次 JSON 数据）的实际 UTF-8；按原规则试加/退回 block 并核最终上界，在任何领域 grant 之前完成。W2 的证据路由不接受未绑定的 builder override，也不改变其它调用方的界。**仅在可修且续授前**，取同一基础串加实际 `createRepairFeedback(...)`，守现有合成 raw 32,768 B。对同一字符串以 UTF-8 `JSON.stringify({prompt})` **只组信封一次**，按 W2 同一规则检查 body/context/token/cost，请求/工具仍在原 grant；两份至少相同输入，给每份原 `maxOutputTokens`，第一份保留全预留再核第二份，不用估计实际省下多少。应用 `ModelBudgetLedger.reserve/settle(null)` 的同源投影（不写消费账），同时遵守原工具和活动性。可证明不足则不发 grant；不能证明可行沿 `repair_not_started_feasibility_unproven`，不从文件猜私有提示字节给单笔 partial 强加原因码。首笔可修/不可修、maxAttempts=1 和合法未开始原因保留。
2. **基础提示的投影不依赖修复**。先核 manifest/模板、文档、scope、上下文形状及已有 Result3 的可证引用（§4.2）；不必等首报告或 `repairPrompt`。仅基础片段算 `L0min`，**`L0min>16384` 即矛盾**，有一笔也一样，已带上下文的真实失败仍须相容。没有基础片段可证时不造上下文失败；已构但证据缺失留缺证。不要求带源历史重建原提示或读取当前人工元数据作为旧值；能证明更多原绑定块事实则只收紧下界。随后若需核修复，再叠 §4.1.3 的反馈；在一个 scope 分支内合成，不把基础和修复不同 scope 的值混成实测。保留 `untrustedDocumentData:true`、完整 `binding`/`scope`、实际 `indexTotal/indexTruncated/contextTruncated`；`metadata` 保留必有字段/类型、`index` 有 `min(indexTotal,24)` 个必有字段外壳，`evidence` 保留 `selectedBlockCount` 个外壳；基数从同一实际 context 投影取，不由证据条数冒充。先按**已绑定 producer**的字段域建立最小形状，不把未公开但必有值降成空串；再用确值/约束替换差额。只持账或缺 contextShape 时亦保留必有键、真实绑定和每个仍合法的 scope。已登记 grant 意味基础 context 已构成：只知非空 parse 时取 `T≥1`、至少一个 index 位置，未证入选允许 `S=0`；`T/S/truncated` 的确值不由这些最小分支冒充。联合约束可保守放松，但不可把原来必有的结构删掉。若 `indexTotal/selected` 已有 Result3，必须与 Host 导出的 `contextShape` 同值。失败缺形状或来源材料时不猜 `T/S` 或成员；只用该层已证下界，不以 `{}` 冒称其准确形状。

   | 位置（R37-01） | 已绑定解析 producer 的编码域，不改变已有硬限 |
   |---|---|
   | `index[j].id`、`evidence[j].blockId` | 每个保证出现的条目均为原 `EvidenceBlock.id`，受信 `evidence-block.schema.json` 的 UUID 形状 **36 个无转义 ASCII 内容字节**，两层内容增量均为 36；不因 ID 没公开归零。index 每项另有 `pageIndex`（0..9999，未知先计 `0`）和 `preview`，不把 schema 字符数当作编码字节。 |
   | `evidence[j].text`、`index[j].preview` | 入选正文从库内块原样入内层 JSON；`validateEvidenceBlock` 要求非空且非全空白，至少一内容字节，字符上界仍沿 schema。preview 是 clip 的结果；只知独立字段时可从空内容起，若保证同块也有 evidence.text 则按下述联合分支。detail 首段不套 overview 联合结论。真实 UTF-8／JSON 硬界按实际编码，不估为单字节字符。 |
   | `previousCandidate` 的引用 ID | 首报告**非 fatal**证明已走完全局归属检查，即使局部拒绝/未遍历槽，已证存在的每个 citation.blockId、number.evidenceBlockId、label.evidenceBlockIds 的每个条目也是该 parse 的 36 B ID。两个字段引用同块也各编码一次；不能从未知匹配推任意已公开 ID、页或额外条目。摘要前拒绝、G02/G03/R01 或仅 transport 形状不充「已绑定可修首稿」证据，不由它授 grant 或推这些位置。 |

   宿主实际 `import/parse → listEvidenceBlocks → snapshotAnalysisSource` 保证上述域；W2 Result/Eval 无源读端用 §4.2 的同版 producer 约束，认不可能而不认证具体正文/归属。历史带源用原 parse；不传播到旧 C6、旧 Result、继承/人工标签或非 W2 用例。

   **元数据按来源取证（R39-03）**：通常只按 `projectedMetadata/clip` 的形状及大小范围，不用当前库头猜旧 prompt。固定 M1 的 §3 数据集/两案身份还绑定新建自有库、原 PDF 本地导入、无已有书目及编辑；该路径实际生成 `authors=[]/authorsTotal=0`、发表日值和精度为 `null`、第一单位 `null`、`manualRevision=false`；自有 note 不是人工书目修订。标题只从该版本已验 PDF 原字节的受信导入投影（`getTitle` 与原 trim/clip；或同一资源与 producer 绑定的固定公开投影）得到，不用注释、文件名或历史今日标题替代。Host 在登记前用当次实际 `source.metadata` 核已证投影；读端依该固定闭包使用同一字段值。D47 conference 的 27 B 标题只是被核对资源的实例；有界静态工件不重新解析任意 PDF 或外发原文。缺来源或部分值未证就只替换已证明的节点；其余保留最小/最大分支。不存在一项既计空串又加实际标题。

   **按实际可证明的上下文覆盖补入已有字段（R35-01、R38-02）。** 已经绑定且通过 §4.2 的本 Run 引用可证明一组不同块存在于同一冻结 parse。用这些证据求原上下文的必要编码，不把当前索引或检索顺序当旧 prompt。令 `T=indexTotal`、`I=min(T,24)`、`S=selectedBlockCount`、`N=本 Run 已证不同块数`。`I=T` 时全体已知块 ID 必在 `index` 各出现一次；`S=T` 时它们的 `blockId` 必在 `evidence` 各出现一次。独立纳入已证各集合的成员，本身不凭 `truncated` 或当前引用数猜初选；联合计量时仍保留同一块的关联，修后 target 引用虽不能回填 `previousCandidate`，其归属仍可证明在同一完整 parse；继承、人工、占位和未证真实引用不计。每个已知 index 成员用原 ID，并在已绑定 citation 能证明时用其 `pageIndex` 及下述 overview 预览长度界，不推断 `preview` 含 quote。每个已知 evidence 成员用原 ID 和可证 `text` 编码下界：同一块多条有效 quote 先取各指标的单条最大保证；**再与可证的非重叠类别下界取大，不相加或拼引文**（R39-02）。例如对有界的非转义 ASCII 字符类别（可打印、排除引号和反斜杠），逐字符取所有同块引文中该字符的最大出现次数，再把不同字符的次数相加为 A。这些位置按字符互斥，至少贡献 `(A,A,0,2A,A)`，相同引文重复不增加；按各指标与单条下界取 max，不把同字符在多引文的次数相加。不推顺序、偏移或数值语义，也不凭同块多 quote 任意充正文。相对空正文的绝对保证与非空最少 1 B **逐指标取较大者**，再减已计基础向量；不能在同一正文上既加 1 B 又加完整 quote，或按一段引文的 `g` 猜未知预览的 `g`。对 UTF-16 子串只计保证不与外围配对的部分（必要时剔除可能与外围成对的首个 low surrogate／最后一个 high surrogate），再用同源 JSON 封装度量内容相对 `""` 的增量，避免拿片段边界的假转义收费。

   `I<T` 或 `S<T` 不指定成员。子集大小 `m` 至少覆盖 `max(0,m+N−T)` 个不同已知块，两个子集的总交集至少 `max(0,I+S−T)`；这些只是各自的基数约束，不能给指定匿名块或已计的已知块再加一份交集贡献。**同一个有界成员投影**：将 `N` 个已证块标为已知，余 `U=T−N` 个匿名。一个块四类 `无/index/evidence/双属`，最后两集合恰占 `I,S`，依已证成员关系禁不可能类（无证明则保留全部可能）。每类将同一块的 ID/页/预览/正文贡献按实际出现位置合成；未知同形 ID 的固定长度不是二次增量。对每个目标逐块做 `(index数,evidence数)` 最小和投影，表至多 `(24+1)×(32+1)` 格。剩余匿名位置若需 `i` 个 index、`s` 个 evidence，用交数 `j∈[max(0,i+s−U),min(i,s)]` 的各类计数合成，不能消耗超过 U 个不同块。按各指标分别取最小，并加按 I/S 计过且不重计的 JSON 结构。`N` 只来自有界已绑结果/证明；不枚举匿名 ID 或猜来源顺序。若只有部分尺寸事实，只计算可证明的那部分，不伪造 T/S；没原件不当零，不添持久化正文、页、旧元数据或成员见证。

   **概览预览只计长度（R36-01）**。计入 overview 索引覆盖的已证块用 `preview=clip(block.text,160)`。令 `Q` 为本块单条已证引文剔除可能跨边界配对的首 low／尾 high surrogate 后的 UTF-8 长度，择最大而不拼接；上段已证 ASCII 位置数 A 亦可只作长度下界，与 Q 取大。这两种保证都不因去掉块末的 high surrogate 而失效，不推该 preview 的字符组成。若未经循环裁剪，至多去块末 high surrogate，保证片段仍在。若裁剪，最后一轮从 `160+d` B 至多删除 `ceil(d/4)` 个 UTF-16 单元，每单元至多损失 3 B，故 `160+d−3×ceil(d/4)≥158`（整数 `d≥1`）；再去末尾 high surrogate 最多损失 3 B，余 **≥155 B**。相对空字符串，本块预览按 `b=min(155,Q)` 计 `(L,C,C−L,L+C,2L−C)` 的保守增量 `(b,b,0,2b,0)`，不套引文的转义量或非扩张量、不推预览内容。先与同块 ID/页码合成 index 成员贡献，再按保证覆盖取各目标的最小和。`detail` 的 `clip(firstSegment,40)` 可在引文前遇分隔符，单凭引文不给预览正下界。

   **双属的 overview 内容联合（R38-02）**：取同一块的正文/预览内容（不含其已计引号）。预览非空时，两处各至少 1 B，联合向量至少 `(2,2,0,4,0)`；还须同时满足各自已有引文下界。预览为空时，裁剪循环不可能已运行（其结果至少 155 B）；未裁只能去掉原块唯一的尾 high surrogate。这一分支若与已证引文/确值不相容即排除，否则正文是一次内层 `\\ud800` 形转义（6 B，外层 7 B），预览空。按仍可能分支逐指标取最小，**不宣称每个未知预览非空**，不将已计 1 B、quote 与联合量再相加；单属块只计它实际那处，detail 不套此规则。有同版带源确值可折算确知成员的实际字段，不复演选择所用旧元数据。

3. **修复反馈的投影另核首报告**：先按 §2.3 绑 attempt、candidate/report 摘要、文档、scope、规则和 layout。无报告但已有续授时，亦按同一固定序列化结构：保留固定引导、全部必有键、绑得的 `contractVersion`、两个摘要、原文档三元组与 Candidate2 schemaVersion；`previousCandidate` 按相应 scope 的必有 section 与各至少一个 claim、最小分类字段；非空 `targetSlots`、`issues` 至少有一个合法序列化槽名及一条完整局部可修 issue，沿现行 producer 的有限规则/path（若已证首因则限制可达规则）。未证内容允许真实类型的最短安全分支；例如非空字符串不变成空，未知 `confidence` 可省。数组/对象分隔符按实际 grammar，缺报告不造假摘要或假 target 值，有原件时只替换相关节点，而非把额外量再叠到原节点。这是只拒不可能的模板树下界，不构造真实反馈。反馈保留固定引导、`contractVersion`、两摘要及**真实** `rejectedItems → targetSlots` 和 `issues` 数组，用首笔报告的安全值原样编码。`previousCandidate` 写必有 schema 版本、文档/parse/PDF、布局、slot 数及已知 dimension（layout 的 `null` 不是 raw `null`），各槽保留 mandatory 字段；已定位 `numberIndex` 则至少有对应项数。**使用已有结果中确知的原字段**：先验证两笔原报告、Ledger 以及结果自身结构、投影与原槽来源。`repair_accepted` 选第二笔，核 Host `repairReportsPreserveLayout`、首笔可修、第二笔完整非截断接受；对首笔非 target、两报告均 accepted 的槽，依据 Host 对非目标原值不变的规则，把 Result3 中该槽的原值**精确替代**首笔占位，不把修后 target 值、继承或人工带入。若保留的是 `fallback_previous`，选定的就是首笔，直接利用其已接纳原值，不从次笔推断；只有一笔时仍按原未开始规则。claim 只取 Candidate2 原 `state/nature/text/evidence/missingEvidenceReason/numbers`（evidence 原 `blockId/quote`，number 原 `rawText/unit/condition/evidenceBlockId`）；分类按 `source=model`、本 Run `sourceRef`、`provenance.originalSlot` 唯一对齐，再取原 `dimension/rawValue/evidenceBlockIds/missingEvidenceReason`，不把宿主 normalized/provenance/citations 或占位算成首稿。若无可用结果或原件，只按可证部分算，缺件不补值；已有矛盾的结果拒，不借根 `failed` 降档。已知值使用现成 Result3 字段，只在内存折算，不复建私有全文或新增持久化正文。

   **用规则限制同一槽的分支（R36-01）**。共享投影按绑定的 Candidate2 schema、规则及 producer 的 issue/path 语义。确值先代入，同槽约束合并，不逐 issue 另造拷贝；从完整遍历的非 fatal 首报告才可用规则 absence。截断、未校验或缺报告不得用 absence 作证、更不能因此确认可修。可证冲突或超原 schema 基数即拒，不复演私有校验。

   | 已绑定事实 | 最小形状约束 |
   |---|---|
   | 完整 claim 无 V01 | 限 `state/nature` 为原域 enum；`unknown` 的 text 为 null、numbers 空；`reported` 的 text 非空且非全空白。有 V01 不任选一种失败原因当事实。 |
   | V02、V03、V04 | 每个 V02 对应一坏 quote 项（producer 每项至多报一次）；V03 锁 `state=not_reported`，自身不证明有引用。已知该 state 且完整槽无 V03，至少一条满足原词法条件的引用。V04 锁 D1 的 `reported/reported_fact` 且 numbers 空；已知该组合而完整槽无 V04，则至少有一 number。 |
   | V05／完整槽无 V05 | V05 要求空 evidence/IDs 以及 null **或**空白理由；无 V05 时空数组只可配非空白理由，亦容许有引用分支。 |
   | N01 与 N02–N05 | `numberIndex` 证明对应项存在。N01 对该 number 提前返回，表示无**同块**引用，不等于全 claim 无引用。N02–N05、或已证存在且完整遍历而无 N01 的 number，都需要至少一同块引用。N03 的 unit、N04 的 condition 非空；N05 两者均非空且至少两条同块引用（分别支持而非同一条）。按可证最大而非按 issue/number 求和；不凭规则猜不同 ID。N06 在本版 producer 不可达（§2.3），不参加槽推断。 |
   | 完整数值分支无 N01/N02（R39-03） | 已知该数值确实遍历且无 N01/N02，则 `numericText` 找到包含完整数值 span 的原 `rawText` 及至少一条同块 quote；各位置至少一个 ASCII 数字，需计已证非扩张量 `g`。已有确值不重复计；多 number 可共用同一 quote，不能按数值条数累计引用贡献。若只有已录前缀、规则缺席不可证，保留较松分支。 |
   | label layout/C01 | 合法 dimension 作确值；layout 的 null 是非法非空 raw dimension 而非 JSON null。C01/rawValue 约束原归一化为空；不填臆造原串。 |

   数组为可证基数计一次元素/分隔符，nullable 只在仍可能分支中取各指标的最小值（N03 不能再用 `unit=null`）。共享的引用不重复计，形状占位不代表真实值；修后 target 不回填首稿。除规则能排除的分支外不臆造词法长度或私有关联。D54 的 N03、预览及无 V01 下界保留原证据范围；D55 另量 producer 必有 ID 和非空正文。
4. **同一提示的五个可加量**。令 `L(p)=utf8(p)`、`W(p)=utf8(JSON.stringify({prompt:p}))`、`b0=W('')`、`C=W−b0`。在同一有界编码投影上对 `(L,C,C−L,L+C,2L−C)` 求各自可证下界，根仅给第 2/4 项加一次 `b0`，得到 **`Lmin,Wmin,dmin,smin,gmin`**；`smin` 是从同分支求和，`gmin` 也是从同一分支计非扩张量，不能用两个独立极值相减。用受信模板和原编码器度量固定片段、标点、报告及确值，切分在 ASCII JSON 分隔符处以免拆 surrogate pair。对类型分支取逐指标 min，再合成各必有字段/数组元素；例如上下文可空串和 null 分别为 `(L,C)=(2,4),(4,4)`，候选非空 nullable 串可按 `(3,5)` 的 ASCII 最短长度或 `(4,4)` 的 null 取下界；这不是所有目标的同一最小值。尤其未知非空内容的 `2L−C` 可能为 0（如允许引号），不可用最短 ASCII 一般字符的正贡献代替。按绑定字段域分别给各指标取保守最小。未知任意内容只加能证明的量；对可证子串按其保证边界位计内外编码贡献，纯预览长度不能证明非扩张量。对封闭 schema 按既有数组/字符/数字界，还核确值的允许域；实际总编码仍受原 raw/body 硬界，不能将字符上限或独立边际当字节对。无额外关联证据时只放松，不能排除真实 producer。候选原 JSON 键重排不变编码长度，数组按原布局，不套二次外转义；D51 的 477 等样本不是通用界。
5. **授予时测量（不是消费收据）**：Host 一次从**同一个不可变提示**计算 `[rawPromptBytes, requestBodyBytes]`，用该对通过 §4.1.1 后与 grant 同冻，绑定 §5 核过的 `attemptId/grantId`、首报告摘要、policy 和 profile。Eval3 `repairPrompt` 只投影该对（首笔或无续授不造）。读端对已绑定材料要求安全整数 `Lmin≤raw≤32768`，**`max(Wmin,raw+b0+dmin,smin−raw)≤body≤min(b0+2*raw−gmin,原 request limit)`**，token/context/金额均用该 **同一 body**，绝不切换成较小估计。对本版 `gmin` 至少精确计 `Lfixed−escfixed`：manifest 绑定的 scope 模板及两段固定引导的原 C0 仅 LF；其余是两段完好的内层 JSON，只有原引号、反斜杠、LF 扩展 1 B，所以 `C=L+esc`、每片 `2L−C=L−esc≥0`。已知永不扩张的字节（如固定 Markdown/引导或 ASCII UUID 内容）再按实际字段位置计；用 §4.1.4 合成，不硬编码样本／未来模板。越上界拒自相矛盾测量，不等于实测超支。缺测量时仍可凭下界和已有余额反证；所有界通过也不认证授权或替代测量/原件。证据欠缺继续标缺，不用事后用量、模型或私有原稿反填。

**必要对照**（[D52 静态算式](../../../artifacts/B09/B09-FIX-2/20261120T144455Z-r34-contract-revision/design-static-check.json)）：保留旧 211 raw/226 B、两份至少 4,548 tokens（3,000／4,096／4,122 拒），原宽松 10,266 加固定字段即 10,326，及 `[6500,6513]` 连模板必有 19 B 转义都不足（两份至少 17,160 而非 17,122）。D51 的两个独立端点 `(5646,6174)` 与 `(5665,6155)` 不是合法可组合成 `(5646,6155)` 的量：同一骨架 `L+W≥11,820`，假的和仅 11,801；两端本身也只是静态 carrier。四个元数据空串换 null 得 `(5673,6155,469)`，所以 477 是样本测值。D47 `label-reason/conference-review` 的选中修复保留六 claim、三 label 非目标原槽，逐步提高 body 下界到 **7,739／7,878 B**，全九槽的 raw 下界为 **7,318 B**；两份至少 **19,852 tokens**，拒 `[6500,6990]` 与 18,076 余额的静态反例（原录得首笔 100 tokens，不是这组假设）。保留实际宽裕授予、下界不足、各单项过而联合不足、材料缺失、无结果／回退首笔；分别核 token/context/金额。只复算下界，不硬编码示例、不推定实际费用。

[D53 静态对照](../../../artifacts/B09/B09-FIX-2/20261120T155205Z-r35-contract-revision/design-static-check.json)复核同一 `7/7/false` 例：`[7322,7878]` 可过 D52 四项，两个各长 36 B 的去重 ID 在 index 和 evidence 中各出现一次，使 body 下界为 **8,022 B（两份 20,140 tokens）**。再计每块一条可证 quote 的最大贡献（本例 88、69 B，**不**计入 preview），得到 **8,179 B（两份 20,454 tokens）**。静态设首笔已知 45,684、剩 19,852 才能区分；原首笔仍为 100 tokens。验收时另配仅索引全覆盖而初选不足、初选全覆盖而索引截断、两者部分且证据靠工具取得、多引用同一块及 UTF-16 转义、真实余量和缺件；不把静态 carrier 写成合法提示或成功授权。

[D54 静态对照](../../../artifacts/B09/B09-FIX-2/20261120T184557Z-r36-contract-revision/design-static-check.json)：`[7623,8179]` 过 D53 四项；首报告唯一 N03 使同块引用至少一条（`L/C` 比 `[]` 增 27/35 B），unit 的 `Wmin` 另增 1 B，只计规则得 **8,215 B**。两个 overview 预览另加 157 B，两项合计至少 **8,372 B / 20,840 tokens**。再按完整首报告的无 V01 限制该 claim 的域枚举和有数时文本分支，至少 **8,392 B / 20,880 tokens**，不是实际长度或消费。条件性设已知首笔 45,082、余 20,454，实际原件首笔仍为 100。配 N01、多 number 共享引用、N05 的两同块、全/部分覆盖及 detail 不计预览。`[8000,16014]` 过下界但超过同版 `2×8000+13=16013`；配真实的转义/Unicode 编码及真实宽裕预算。

[D55 静态复算](../../../artifacts/B09/B09-FIX-2/20261121T002657Z-r37-contract-revision/design-static-check.json)：`T=S=7`，D54 已计两块。其余十个 ID `10×36`、五份入选文本至少 `5×1`，N03 原候选两个已证 ID 位置由 1 改为 36 各加 35。三个独立增量共 **435 B**，保守四下界 `(7822,8392,545,16216)→(8257,8827,545,17086)`；`[7824,8392]` 原四界可过，真实 producer 至少须保留 **21,750 tokens**（两份，各 2,048 输出），不读被拒原值。测试条件性首笔 44,656 仅余 20,880；原实物首笔仍为 100。保留真实宽裕、部分覆盖及只有 transport 的对照。两模板含引导 `(Lfixed,escfixed)` 分别为 `(2765,19)` 与 `(2232,17)`；overview `[9000,15268]` 即使四下界通过，也超过只计固定段的 **15,267 B**，不是观察到的支出。实际编码的 Unicode／转义正例保留。

[D56 静态对照](../../../artifacts/B09/B09-FIX-2/20261121T030028Z-r38-contract-revision/design-static-check.json)：同例另五个块必双属，联合下界不再允许「正文 1 B、预览 0 B」，比 D55 多 **5 B**，四界增至 **`(8262,8832,545,17096)`**，两份预留至少 **21,760 tokens**（原 21,750；设首笔 43,786 的对照仅余 21,750，真实旧首笔仍 100）。同一静态投影另得保守 `gmin=7530`，基础 `L0min=4356`；不是准确私有串、实际输入或费用。单笔 `7/7/false` 已接纳七个不同块、各有 2,048 B ASCII 引文时，单计必入选的正文和 2,513 B 模板已有 **16,849 B**，即使没修复也矛盾；部分选择或工具补证时须按保证覆盖另算，不把例值写成通用界。

[D57 静态对照](../../../artifacts/B09/B09-FIX-2/20261121T050930Z-r39-contract-revision/design-static-check.json)把同例绑定导入字段替换后，向量至少增 `(34,28,2,62,40)`，由 **21,760 到 21,816 tokens**（D56 基界仍成立；条件首用 43,776、余 21,760，实物首用仍 100）。已遍历目标数值无 N01/N02 还令该例的通用 `gmin` 由 7,530 增至 **≥7,532**，在已绑定元数据分支则 **≥7,572**，不把首稿值或支出当已知。单块七条不同字母各 2,048 B 时，初选正文仅计互斥字符类别就 ≥14,336 B；模板已使 **16,849>16,384**（不同于七个块），相同引文重复则只计一次。D57 用该文档 binding 的保守字段骨架（不计首报告／上下文确值）另得各 detail 的最小单份 ≥3,857 B、overview ≥5,283 B；这是同一投影的示例，不能当成所有绑定或所有预算的固定值。

### 4.2 上下文、引用与标签

令 `T=indexTotal, S=selectedBlockCount`，共享结构谓词先按 `scope` 分支，计数非负整数。**Overview**：`S≤min(T,32)` 且 `truncated` 必须等于 `(T>24 || S<T)`；所有块都曾进入 ranked 集，不把每 detail 的初选 2 当全局。`7/7/false` 合法，`T=4,S=2,truncated=false` 不可能。**Detail**：`S≤min(T,2)`；`T>24` 必须截断；`T≤24` 且 `S=T` 或 `S=2`，必须不截断。其余无源情况下未知实际可尝试匹配数，`T=4,S=1` 不从文件猜缺不缺。带绑定 parse 的事务/历史，在同一源/归属下核 `T` 及 intended 匹配数 `M`（detail 用同版 `analysisHeadingBlocks` 的实际最多 2 项，overview 为所有块），核 `S≤M` 及 `truncated=(T>24 || S<M)`；此外用下述真实 builder 必选数反证漏选，不用当前人工元数据复原旧 prompt。`1/1/true` 结构拒和详情 `4/1` 带源配对均保留；**M1 仍只收 overview**。parser partial、report truncated 与 context truncated 要分别保留。

**带源必选下界（R39-02）**。共享 builder 布局提供完整 index 的已知 ID/页/真实 clip 预览、scope/绑定/模板与实际 ranked 序；不用候选引文猜该序。上界 `U0` 计空 evidence 的骨架、较长 flags 和所有**可能当时的** projectedMetadata：最多四个作者、作者总数以已绑定类型界取最宽、标题/作者/日期/精度/第一单位分别按 `512/128/32/16/512` UTF-8 cap 计内层 JSON 最坏贡献（未知 C0/孤立 surrogate 保守至 6 倍，nullable 分支取较大；无需知道今日值）。已证当次字段可替换。若声称 `S<min(32,M)`，producer 没有达到 break，必按 ranked 试加**每个** eligible 块。对每次试加，把前缀中最多 S 个先前最大条目编码（含分隔符，实际连续数组不多加首逗号）与本项及 `U0` 相加；若上界 `≤16,384`，该项在任何允许旧元数据和仍相容的前缀中都必选。维护最多 32 个前缀尺寸并计必选数；若其大于 S 就拒。等号仍可选。未能证明不等于真的跳过；知道原上下文时仍核实际 builder，不用静态最坏上界改写真实选择。单块短 `Methods` 的上界 **12,783 B**，因此 `1/0/true` 不可达；长块确实不合 fit 或 detail 无匹配仍保留合法 `S=0`。无源文件不能借此补排行、页或未提供的旧元数据。

**本 Run accepted 模型标签**才抽取原四字段，共用 Candidate2 label shape（含唯一证据 ID、长度/格式）、V05 和归一化/原槽/来源复验；重复 ID、超长的定点反例不得计命中。继承/人工不套候选入参 schema，有理由缺证仍可合法 partial，显式人工覆盖、notes 和旧记录保留。

**先核产物域，再核同块一致（R39-07）**。本版 W2 绑定 `validateParseCandidate → createParsePublication`，只产小写 UUIDv8/variant 10 的 `parseArtifactId` 与 `blockId`；`coordinateQuality` 仅 `approximate/page_only`。这是在通用 EvidenceBlock 允许 `[1–8]`、`exact` 之上的本 **producer** 必然条件，不在其它来源的 `paperId/documentVersionId` 强套版本位；不改通用 schema 或旧 Run。入口和已有终账/Result 在绑定后拒错版 parse ID、引用 ID 或哪怕同块六处一致的 `exact`；无原坐标不推另一精度。带源事务／历史仍用原解析自身字段比较，ID 形状一致并非真实性。`T` 的上限仍同版 50,000。

**总数及块属性须与结果自身相容**：按共有结构入口校验 PDF/版本/parse、原槽、引用/citation 顺序与 `quoteSha256`、同 Run 来源，拒掉错绑定而非把问题块从集合滤掉。遍历每条 citation 时，以 `(pdfSha256,documentVersionId,parseArtifactId,blockId)` 为键：同键的 `(pageIndex,coordinateQuality)` 在所有分区引用中必须恒定（先比较再去重），不同合法 quote 或 quote hash 不要求相等，不跨 parse 比较；`approximate`、`page_only` 等均可如实一致保存。随后按同一绑定去重并集本 Run 已接纳 claim/citation、number 的 `evidenceBlockId`、本 Run 已接纳模型标签的 `evidenceBlockIds`。只含 ID 的引用不制造页码，继承/人工或占位不计。实际 Result3 或已构上下文（含失败材料）必须 **`T≥1`**，并分别不小于本案已接纳的不同 ID 数和 §2.3 由归属与局部规则证明的最小块数；同一绑定的 source、operation 或 Result 之间不得给出不同 T。**不要求 `S≥distinctBlockIds.size`**，工具可获得非初选块。`7/7/false` 及工具补证合法；`1/1/false` 却引用两块，或数量没变但同块出现 0/1 页、`approximate/page_only` 冲突，均可无源拒，不因重算外层 hash 通融。已构上下文按同一正总数、scope 及 §4.1 的基础 raw 界核，无上下文的准备失败留 null。按**同版 EvidenceBlock 的正文字符域**核本 Run 已接纳 quote：连续子串不能含其块文本禁止的 `U+0000–0008/000B/000C/000E–001F`（如引文中间 U+0001，即使重新算了 hash 也矛盾）；不把 TAB/LF/CR 当禁例，也不把候选 `claim.text` 当真实 block。正确页、坐标、quote 匹配和实际归属仍须按原 parse 带源核，字符合规不证子串真值，不对原被拒 quote 执行此结果层检查。

### 4.3 原候选、保留事实与尺寸各有所有者（R38-01）

| 层 | 实际持有的对象、复用的判定及边界 |
|---|---|
| Host 交付 / 候选验证 | 只对冻结的真实 Candidate2 运用 §2 的入口安全/transport 检查、UTF-8（含 `{candidate}` 的 24,576 B）、节点/深度与原 G01/G04 语义。对原候选核全体引用归属、完整作用域、原 digest，按同一单槽领域规则产生真实 ValidationReport1/投影。真包装 24,577 B 仍拒；不移动到事务，不裁原文以通过。 |
| Result3 文件、事务、历史共有结构 | 实际保存对象本身过版本、49,152 B、节点/深度、Ledger/报告各自原界、报告与选中槽分区、claim 原槽占位模板、citation 顺序/绑定和分类来源；DB 紧凑与文件规范含 LF 分别量。可从已绑定的原字段及原布局计算所称候选的**必要**包装下界（仅真实保留字段和被证规则形状，缺值取允许分支的下界、不填展示占位）；可证大于原限才反证原候选。该下界不认证拒项原文或不确定形状的摘要；可完全确定时走下述规范摘要检查。 |
| 带源的事务／缓存独立读回／历史 | 先核上述结构和同一文档/parse/PDF；对 `acceptedItems` 逐**原槽**抽 Candidate2 原字段，复用 ingress 后同一 claim/label 形状、单槽领域校验与纯规范化。以同源索引验保留的 citation、number 和 label 的所有 block 归属，quote 非空完整原子串、同一条引文支持数值／单位／条件，重算页／坐标质量／quoteSha、normalized/provenance 并对照保存值。原标签只限本 Run；不重验继承/人工为模型输入。publication 仍以绑定快照核来源变化与原分类合并／人工头保护；history 核不可变 Run/修订及原 parse，不用今日标签、notes、人工头或元数据改写。 |

W2 带源读端**不生成替代完整 Candidate2 再调用 `validateCandidateV2`**，不为未接纳标签填 `host_omitted`、不把展示 claim 占位参与 transport 字节或 issue 排序、不猜未知原值重算 digest。只用原分区和安全报告核被省略槽的结构/占位；不会说已复验其原正文。无源文件只能核已知字段和必要不变量，仍要求适用事务和独立读回证据。这是 W2 分流，旧 Result1/2 与既有 DB/IPC/SQL 不迁移。静态临界对照：真实形状包装 **24,548／24,549 B** 均在原界，读端旧替代物各多 28 B 而成 **24,576／24,577 B**，不允许后者借占位拒合法部分结果。D56 仅量独立对象；必要配对还须在实际 Host／事务／历史跑合法 partial、真原候选越界、Result 自身越界、错引文及人工保护；不从静态 sections 载体宣称已能发布。

**已保留原槽真的确定原形时核摘要（R39-01）**。Result3 的文件、发布、缓存读回、历史共用一次选中来源谓词。只有确知所选报告非 fatal、无拒项/未遍历项、按报告布局的每一原槽都由本 Run 接纳模型值唯一取回，才使用封闭 Candidate2 的精确信息。保留 claim 的原字段及 number 原四字段，分类按原 `lN` 顺序只用本 Run 原四字段；不加派生值、替身或其它来源。含文档/parse/PDF 和 schemaVersion 的这份原字段序列，唯一未保存顶层可选项是 `confidence`（在 [0,1] 的 number）。去此字段的实际原包装 `B` 若 >24,576 直接不可达；若 `24,576−B<15`，连最短 `,"confidence":0` 都装不下，**确定原字段只有已知集合**。以共享 `analysisContractDigest` 对内对象算无 LF 规范摘要，与当前所选账中候选摘要、报告与 projection 比；同长度文本变化也要拒。已能取得绑定的完整确值时亦照实比；若只得到一个可能的完整形状，它匹配可确认该形状相容，**不匹配不能排除其它合法形状**。`B=24,561` 可有 `confidence:0` 或 `1`，不可先假定必缺；有拒项或未遍历项不做这项反证。`B=24,562` 无此可选字段；D57 仅测字节/摘要，不生成 Run 或把 Result `partial`（如全部槽接纳却缺证）误作原槽缺失。无 LF 规范摘要不与 `{candidate}` 包装或文件 hash 互换，不新增持久化原候选字段。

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

**绑定身份在共享终账入口派生（R37-05）**。对 Ledger3 已核同一 `parentRunId`，严格连续 `i=1..length`、存在的每个终账 record 先用同一纯函数 `analysisStableId` 派生 `attemptId=analysisStableId('pov-attempt-1', parentRunId + ':' + i)`、`grantId=analysisStableId('pov-attempt-grant-1', parentRunId + ':' + i)`。沿现有 `SHA-256(UTF8(domain + NUL + value))` 首 16 B、UUID v8/variant 位及小写分组，不另造编码或接受任意唯一 UUID；Host `begin` 和 Ledger3 导出、Result3 事务/历史/缓存、Eval3 失败/成功共用。parentRunId 自身仍绑定 Run／case 文档身份，派生相符只证明与登记命名一致，不认证持有授权、实际调用或两个输入的私有内容。已授未调用照核，空账不造 ID。只有核过的 ID 才匹配 §2.3、§4.1 和附件；一一对应、重算聚合或交换两笔 grantId 都不能通过。旧 Ledger1/2、C6、旧记录不被新读端强制迁移。

**Ledger3 的 Host 冻结事实**：每个实际授予的终态 record 必有固定八格 `w=[z,n,h,k,e,p,f,c]`，取代旧 `dispatchWitness`，不将运行中 handle 当文件终账。

| 格 | 取值和约束 |
|---|---|
| `z` | `0=uninvoked, 1=inner_return, 2=inner_throw, 3=forced`，由 Host 关窗设一次；`z≠0` 即实际调用（取代上一草案 `i`）。`z=0` 全向量为零且只配未调用 guard 终态；不得有本笔模型回调观察（见失败文件交叉核）。 |
| `n,h` | `n=0..32`、`h=0..33`，语义见 §1。W2 按 §3 可推出每笔原请求 grant G：`n≤min(G,h)`，`f&8` 当且仅当 `h>G`；known 还核 `h≤knownUsage.requests≤G`。有损或越 G 时 `n=0,h>0` 可达（下表）；见证和 `grantWitnesses` 不当消费，仍只累计 `n`。 |
| `k,e,p` | `k/e=0..128` 为第一次通知留下的 phase/event 前缀保留长度，`p=0/1/2/3/4` 为无通知／安全显式／安全返回／不安全显式／不安全返回。`p=0` 则 `k=e=0`；只有**已调用**时无通知仍可有合法前缀。`p=2/4` 仅来自 `z=1`，这时首次通知也是关窗截面。`k` 跨本 case 共用保留槽，`e` 独立按笔，不可相加换额度。 |
| `f` | `0..31` 位掩码：1=phase 截断、2=phase 形状/顺序拒绝、4=肯定的 profile/窗口协议故障、8=`h` 越原 grant、16=`h` 越首次安全通知的请求声明。无安全声明不置 16；缺 `usage` 不推出 4；8/16 任一使本笔不可结算。 |
| `c` | `0..7` 单调 OR 掩码，0=未观察到竞争；1=另一次**显式**通知与首份安全规范字节相同；2=另一次安全显式通知或返回值有不同安全字节；4=两份通知/返回存在竞争但至少一份不安全、无法比较。允许组合，不能由后续相同回调清除。`c≠0` 必须有先前显式通知（`p=1/3`），蕴含 `f&4`；`p=3` 无首安全原件，`c` 中只能有 4 位。`c&6` 是财务拒绝，unknown/留全额预留/无领域收据；仅 `c=1` 不单独否定可信结算。正常 return 带首份同字节且没有额外通知时为 `c=0`。 |

**终态可达性（R36-02）**：Host 完成 §1–2 的首通知/竞争观察后冻结终账。Ledger3/Result3 的共享入口无附件也核下表，Eval3 不靠缺件或 `CASE_INCOMPLETE` 绕过。正常回值不是新的显式通知；若首显式不安全，就算没有第二次显式通知，胜出的正常返回也必经比较而置 `c=4`。`*` 指上表 0..7 位掩码；仍须 `c≠0 ⇒ f&4`。

| `z` | 可达的 `p:c` |
|---|---|
| `0` 未调用 | `0:0` 且整个 `w` 全零，只配未调用 guard。 |
| `1` 正常返回 | `1:*`（首显式安全）、`2:0`（返回是安全首通知）、`3:4`（首显式不安全与回值竞争）、`4:0`（第一份观察是缺件/不安全返回）。没有 `0:0`。 |
| `2` 抛错／`3` 强制 | `0:0`、`1:*`、`3:0/4`。不造返回通知，已调用无通知仍可有合法前缀。 |

`z≠1` 或 `c≠0` 时 `candidate=absent`、两个领域摘要 null；`z=0/3` 必 unknown 且 cleanup 未证明退出，`z=2` 只可能凭首安全显式通知和原财务条件可信结算。无安全首通知、财务反证位或 `c&6` 不允许 known；纯协议错仍可结可信费用。**已裁决 `accepted/rejected/fatal`** 均须 `z=1,p∈{1,2},c=0`、无确定阻断（`f` 的形状/顺序拒绝、协议故障及财务反证位均不得置；phase 截断位本身不等于阻断）、`completed/known` 且 `endedAtMs<E`。已知用量与已采信首通知一致，故须 `knownUsage.requests≥2`、`toolCalls≥1` 且 **`e≥2+2×knownUsage.toolCalls`**（start/settled 加每工具一对，允许 text delta）。对安全首通知，`e<4` 已足以判 profile 失败；有 known 用量时上述请求/工具/截面必要条件任何一项不满足也足以判失败，必须保留 `f&4`，即使无域裁决。少事件但如实留协议故障的终账仍可结可信费用，不能冒充普通可回退尾错。计数过线不证明顺序或隔离声明；有 notice/events 依切点复验 §2.2，并核无晚事件。`received` 并非裁决，不套此计数条件也不能选中。

**phase 容量与对应关系（R37-02、R38-04、R39-05）**：Host 折叠和读端重折叠用同一 origin/sequence 自动机（§1，既有 `host/worker` 两域，序号 64 只作 `trace-truncated`，标志置 `f&1`）。为每笔先求全窗已占槽下界 `B_i`：无损 `(f&3)=0` 时至少 `n+1[h>G]`，无论 `p` 与 `k`；有损时不把超容量仍见的观察当已保留，只有被绑定材料确证占槽才提高下界，未知按 0 的**下界**而非零派发。`A_i` 为该笔已绑定原件可证的保留数（原件缺则不添加），case 必有 **`Σ max(k_i,A_i,B_i)≤128`**。取 max 而非把同一次观察在切点、原件和全窗重复加；镜像也不再计。首笔显式通知 `k=0`、后续两合规见证、次笔保留 127 且有损：首笔至少两槽、合计 129 即使缺两附件也拒；若首笔仅一合规，容量 128 本项不单独拒。不能借次笔截断掩前笔已保留事实。在 `(f&3)=0` 的账内无损视图，每 origin 普通条至多 63，所以单笔 `k≤126`；若 `0<h≤G`，取得 h 的安全 `fetch-start` 自身合规，故 `n≥1`（稀疏如 `n=1,h=2` 可达，不必连续）。若 `p∈{2,4}` 才首通知，`k` 即全窗保留数，无损时须 `k≥B_i`（越 G 的最高观察本身不在 n 中）。`p=1/3` 显式切点早于关窗，`k=0,n=1` 可达；`p=0` 也可有合法回调前缀。标志显示截断/形状或顺序拒绝时不套无损界，仍保留已见反证和 §3 可证的 G。对照 126/127、真实序号 64 标记、最高值在内/在外、合法稀疏、显式通知后 phase 与 case 总槽。读端拒不相容声明，不据丢失镜像说零派发，不改费用/事务。

终账还按 §3 核**任意**次笔 grant 的首笔资格及最低预留，按 §2.3 核跨笔裁决及原汇总。有确定不可回退故障不得续笔、不得选前笔规避；一个 `firstFailure` 不承载所有事实。终账不能独证竞争投递、报告、关窗附件、原 policy 或正文；Result3 用嵌入账和已有绑定报告做相同检查，历史不依赖 Eval3 附件。三笔只作宽度载体，W2 评测最多两笔。

**不同对象的摘要相等不是同一件事（R38-06、R39-08、R39-N1）**。采用既有 SHA-256 内容绑定假设。Host 导出、Ledger3、Result3、Eval3 失败及成功先核身份，再比较已绑定材料，按对象/阶段只传播可证明的内容约束。在一个已绑 Eval3 根内跨已提供 case 与笔复验，不扫历史全库、不跨未绑定配置／版本；只有一份账或一份 Result 就核其手中范围。

| 可证对象 | 最早可作的判断 |
|---|---|
| 候选内对象的规范摘要（无 LF，包含实际文档三元组、不含 attemptId） | 两个**非 fatal** 已裁决 record 若其实际核过的 `(documentVersionId,parseArtifactId,pdfSha256)` 不同，就不能共享非空 `candidateDigest`，哪怕两报告缺失。仅当已证阶段实际检查了这三个字段，才传此约束（如 G03 在它之后，R01 基于已走完局部验证）；G02 可能在绑定失败就返回，不以该摘要证明其内容是当前文档。`received` 或摘要前 fatal 不套此关系；同文档重复交付可同摘要，需要相同冻结上下文才用 §2.3 同裁决。 |
| 已裁决报告的规范摘要（包含真实 `attemptId`，无 LF） | 不同已派生 attemptId 不能共享非空 `validationReportDigest`，不要求候选摘要相异，也不等报告原件。若有完全确定的 producer 分支，按 §2.3 正向核 fatal，或核同候选的换 ID 摘要；相符不恢复报告。 |
| known 领域收据原字节摘要（含 LF，不含 attemptId） | 相同非空 `receiptDigest` 在同绑定配置下必给出相同 `(requests,toolCalls,tokens,costUsd)`，安全 JSON 数值与 null 逐项精确比较，不用汇总舍入容差；不同摘要也可有相同用量。不因相等合并结算。 |
| 选中收据的公开字段 | Result3 的 `modelRef.responseId/responseModel` 取实际 **projection 选中** 的 known record 对应规范收据的 `?? null`，不看末笔序号。两个已绑 Result 选中同一个非空 `receiptDigest`，两字段必须相同；在有一份同摘要、已确认角色和字节的原件（包括本笔等摘要的安全 notice）时，按其直接核此对。各笔适用的配置、用途、通知/调用、时间和 grant 仍分别核，不从别笔原件认证本笔序列。 |
| 首安全 notice（可在 unknown 笔） | 与另一已绑定规范收据内容摘要相同时，可用已证的 `modelRequests` 字段（或相同已核 known 收据的请求投影）核本笔 `f&16 ⇔ h>该请求声明`；本身形状安全无有效声明时不造 0。已有本笔 notice 时独立原字节核。只反证诊断/财务标志，**不**让 unknown 入 known 结算、不把通知当授权或证明实际派发。 |

相等只传同一字节对象必有字段或确定投影，不能补附件、认定重复投递 `c` 或免独立存储读回；不同摘要不反推原因。保留 D56 换 ID 摘要、相同收据/不同已知费用的反证和不同收据/同用量正对照；失败/缺件入口也核候选三元组与选中收据，文件比较和历史验收须各用本来可持的材料。

**Eval3 绑定和校验顺序**：

1. 以 case 的 `ledgerSha256` 绑定实际终账原字节；`attemptRefs` 严格固定 case/attempt 归属、**已核派生**的 `attemptId/grantId` 双射及 `eventsDigest/receiptDigest/phaseDigest/noticeDigest`。`noticeDigest` 只绑定**首次**安全原件（`p=1/2`），无安全首通知的 `p=0/3/4` 不能带其摘要，不新存竞争收据。known 的 `receiptDigest` 是 Host 实际采信的同一份规范原字节摘要，两非空摘要均有时 **立即核 `receiptDigest=noticeDigest`**，不等原件存在；有一份原件便核归属、规范编码、原字节含 LF 及其声明摘要，known 且另一角色的摘要已证也比较。两份原件俱在则额外逐字节比较，不仅验 JSON 相同。缺件/未封存摘要按允许的 null 形状标缺证，与本笔冻结结算分开；摘要相等或另一原件匹配都不补缺件、退款或认证真实派发。一致空件不跨笔错引用；unknown 的安全诊断从不转成领域收据；旧 C6 不套此同一首通知判断。`close=[kind,sealAtMs,activityCause]` 的 `kind` 只是同笔 `z` 的文字投影，读端须相等；`forced/uninvoked` 带实际有限 guard 码，两个自然值为 null，后续活动失败另走原 operation。`repairPrompt` 仅 §4.1 的可空同一提示测量对。`caseClock`、`contextShape=[selectedBlockCount,indexTotal,truncated] | null` 在根已绑定的 `operation.json`；先按 §3 核已进入/未进入与时间，再按 §4 核预算、上下文和引用。用绑定的 `D/R/E` 及同笔 `sealAtMs` 核 §3 整张 guard 表，包括批次原因不得早于 D。领域裁决的 `endedAtMs` 另核；有限内层尾因用原 failure diagnostics 保留。
2. **先可读再成功**：在 `CASE_INCOMPLETE` 成功分流前，先核终账可达、协议必要计数、财务、时序及任意续授的前笔资格；再按 §2.3 绑定已有报告、核同摘要时单报告的换 ID 摘要与双报告的全裁决、不同摘要时双报告的非 target 保持，以及 Result3 结构、projection/selection。已有首报告就核可修；缺必要附件不遮其他可证矛盾。只使用已验证的绑定作 §4 独立于修复的基础限制、已知原形摘要及适用的续授预留反证。按 §5 比较同根所有已绑定账/结果已可证明的摘要投影（包括选中收据、非 fatal 三元组及安全 notice 请求声明），有确定矛盾不等下一件。任何本笔报告在 `z≠1` 或 `c≠0` 时都矛盾；同一关闭笔若真实有 fatal 报告，按绑定层可读、不得有 Result3 或后续笔。缺报告附件不能抹去已登记裁决，已有矛盾也不能借缺件变成可读。合法的已知普通尾错可保留**前笔** partial，不能选抛错笔。版本、两级预算、同一长度测量和同块引用矛盾均不因 failed 跳过；已知小计不因封存失败退款。缺证、矛盾和成功三者分流。
3. **区分未调用与无通知（R34-02）**：`z=0` Writer 没有模型回调，`eventsDigest/phaseDigest/noticeDigest` 写 null；若已有聚合，按 attempt 槽位留 null。读端以哈希/归属核每笔原件和所有聚合/诊断镜像：供文件版式许可的已验证空镜像仍是空；同笔 event（即使仅 `model-start`）、phase 回调（无论声明 origin 名）、首通知或其它投递计数/拒绝/截断状态凡明确来自这条 **模型回调通道**，在 `z=0` 一律矛盾。未调用的 Host 时间/取消 guard 操作诊断以独立受信来源字段分开，不塞进模型 phase/事件计数；不能凭模型对象的 `origin='host'` 伪作该类。缺必要文件按缺证处理，不以不能读的附件证明空迹。在 `z≠0,p=0` 保留已调用无通知的合法事件前缀与原可回退条件。
4. **返回候选观察与旧诊断分路**（R35-02）：W2 不运行旧三种候选事后观察器；不写非空 `candidate-diagnostics.json`、`candidate-numeric-diagnostics.json` 或 `candidate-classification-reasons.json`，根若允许这些原保留名只接纳 hash/归属均正确的 JSON `null` 空件。不以未列入根清单的文件出证，也不能将 non-null `unavailable/shape_invalid` 当空。`uninvoked/forced/inner_throw` 没有本笔返回候选，任何声称检查了它的绑定附件（包括验证报告）在失败可读层就拒；有独立来源的 guard、正常内层尾因与合法窗口观察分开保留。W2 真实验证只从交付快照形成安全、有界 ValidationReport，不加任意内容字段或原始附件；已有原件缺失仍按缺证。旧 v1/C6 保持原诊断字节和解释。
5. **有附件再复判**：仅按原归属及 hash 绑定的安全保留条目复验。每笔 `k/e` 不越相应完整保留长度，返回才首通知是整份截面；若收齐本笔 phase 且未截断/拒绝，按实际 origin、单调顺序和全窗以同源规则重折叠 `n/h`，按 §5 单 origin/全 case 容量及原 G 核可达性，包括显式通知后的合法 phase；截断/拒绝时只验可证前缀和正见证下界，不用丢失项填零。case 用 §5 的 `Σ max(k_i,A_i,B_i)≤128`，附件仅加强本笔可证下界，不把聚合镜像或截断标志重复当 phase；没附件的无损本笔仍计全窗必占槽。无损 `k` 检查不套拒绝/截断后未保留的观察；事件仍按其各笔独立界，首通知后的事件后缀禁止成功。用首次安全 notice 与切点复验 profile 和对应 ledger 事实，不从附件猜通知时间、竞争收据正文、未保留的见证或真实退出。最后才判成功准入，需全部适用 W2 证据、预算/时间、比较、真实事务与独立读回；不降级旧读。历史 Result3 只凭终账与带源事实，不冒称认证附件、SDK 或外部授权。

**尺寸只做静态核算**：[D49](../../../artifacts/B09/B09-FIX-2/20261120T052219Z-r31-contract-revision/design-byte-check.json)／[D50](../../../artifacts/B09/B09-FIX-2/20261120T063705Z-r32-contract-revision/design-static-check.json) 原算式保留。新 `z` 取代 `i` 同宽，额外 `c` 连逗号每笔 **2 B**；[D51 静态复算](../../../artifacts/B09/B09-FIX-2/20261120T074507Z-r33-contract-revision/design-static-check.json) 的三笔 Ledger 上界 **4,953 B 含 LF**、两笔等形 Result3 **14,172 B**，旧满界同形折算 **≤49,122 B**。本次不改 `w`、计时元数据格数、候选/报告大小或结果字段；`"fatal"` 短于原最长 candidate 枚举且摘要已按最宽计，失败报告复用原每笔槽，故上界不增，仍在 8,192/49,152 B 内。收据新增 0 B（旧实物 785 B，界 24,576 B）。Prep 指针只用已分配的 case operation/budget 名称，不扩大文件槽或原始观察附件；新增元数据宽度不是 Eval3 全根上界。三笔编码载体、24,576/24,577 和 49,152/49,153 均非业务成功对照。发布前按实际 UTF-8/节点/深度验原限；DB 紧凑无 LF，文件编码含 LF、hash 分别核。越界不能裁原文、收据或观察凑数，不可信结算保留预留；结果越界拒发布、保留可读账。原 phase 64/origin 与 128/case、合成事件 128/attempt、账事件 8/24 等全部保留；具体 D1 不兼容另报告，不提限。

## 6. 逐项处置与同一冻结版验收

| R39 | 采纳理由及实际入口配对（契约复核后） |
|---|---|
| 01 · P2 | 保留全部原槽且包装余量排除 `confidence` 时已知原形。配 24,562/24,561、同长事实改动、真有 confidence、略槽与原合法 partial/历史；不散列替身。 |
| 02 · P2 | 同块可证不同字符的位置不重叠；短候选块若在最坏元数据下仍 fit 根本不能漏选。配同块多条/重复、工具补证、长块、无 detail 匹配、等号和先前选中前缀。 |
| 03 · P2 | 已绑定本次 PDF 导入的标题和确定缺项、首报告的数值词法事实不是猜私稿。配固定 M1/历史可变元数据、绑定缺失、联合字节及上界和真宽裕，不保存原文。 |
| 04 · P2 | 数据集可从已有绑定定位首案；真实 feedback/context 的必有结构并非空模板。配首案缩预留、后案有/缺前账、首案已授未调用、两个 scope、首报告/结果缺失仍能反证及真实 case-expiry。 |
| 05 · P2 | 首通知后无损已见 phase 也消耗本 case 原槽。配 129/128、显式/返回切点、同笔有损和缺附件；不拿一笔截断为另一笔减槽。 |
| 06 · P2 | 同槽 `V02`/`N01` 已证明两个不同归属 ID；配 T=1/2、仅 N01、N05 两同块、已录前缀和未验证槽，失败不等结果才核。 |
| 07 · P2 | 通用结构的 `exact`／非 v8 格式不是这版数字解析的产物域。配一致伪精度、approximate/page_only、parse/block 错版本、paper/doc 不误套及带源确证。 |
| 08 · P2 | 候选确已绑不同文档必不同摘要，同选中收据则公开投影相同。配无附件、错绑定 fatal、相同候选重复、fallback/repair 选择、未知 notice 只反证窗口。 |
| N1 · P3 | 摘要前 fatal 的报告对象可由真实构造器复算。配 G01/G04 错配、未知 scope 的有限分支、缺原件仍缺证及 R01 不猜布局。 |

R30 仍为 §47 代码 `changes_requested`。R31 对 R30-N2 的独立关闭只限 §47 **133.926 秒/十组**与 §45 **201.479 秒/六组**更正；R33 只确认 R32-N2 当前说明。R35–R39 未关闭产品项。保留 R37 的解析宽度、phase `65+65`、续笔 `3+1`、C01、派生 ID／同笔通知摘要、编码上界；保留 R38 的 24,549/24,577 分流、基础上限、联合预览、4/16/15 原额、126/127、N06 和摘要角色对照。旧算式原件原样，较松下界不作可授予的证明。R29 九项及 R30–R38 产品义务未因本设计关闭：单次冻结、越 grant、自然/强制/C6、通知 1/2、竞争收据、抛错不可选、确定时间与空账、两级工具预算 `(16,1,15)/(16,1,1)/(2,1,1)`、scope/旧读与摘要各角色对照同版保留。

**先交未参与修订的独立 Orca Pi 会话审本文与 D57。** 获独立契约复核后，由原实现会话按 R29 先 01/02，再保留九项配对，按 §§1–5 用实际 Host/collector/verifier、自有 SQLite 入口补 RED → 同一共享修订 → 受影响回归 → 同一实际新 source/build 集中独审。不重做 §47、F02 或此前完成检查点；两类 P2 未独立消除且依赖未齐前不恢复 F06，不堆同类分支补丁。

W2 不证明 FIX-1 §50 两协议 SDK 请求终态：ACK 不是 Host 接受、SDK settled/退出或完整账；第三次须证明在 fetch 前被拒。SDK-R 三项、S1–S7、当前全源/严格 A 九叶、适用包/实证、F09/F11 与 F10 新 D2（精确身份、绝对窗、预算、Key、外发）仍欠。验证仍用 B09 和受影响正式叶，不用 FIX-2 轮号运行。没有旧授权恢复或新调用、凭据、Git 写入、Gate/发布或后轮决定。
