# B09-FIX-2 §82｜R51：阶段可达性、见证与限定离线 D1 提请

**仅登记与提案，未授权制样、实施或复验。** [R51 独审](../harness/reviews/B09-FIX-2.md#L3716) 对 [§81 冻版](../harness/rounds/B09-FIX-2.md#L928) `8deca08b…`／`dd3614a9…` 给出 `changes_requested`（7 P2）。[入场核对](../../artifacts/B09/B09-FIX-2/20261124T004246Z-r51-registration/entry.json) 匹配实际排敏差异、未跟踪原字节、十处前像、源／构建与保存证据。R50 七个**原例**有修正证据，R49/R47/R46 原例未见回退；不能据此接受完整 W2。采纳 R51 七项，均开放。05 为真失败可能封不成根；01–04/06–07 为不可能的绑定材料可能被读成有效失败。均为静态发现，不是新业务 RED、成功准入、超支或损库。

## 一、共用判定：在当时可达的守卫上接受原因，不从码倒推阶段

沿 [R29 验收与停止条件](2026-11-20-b09-r29-cross-layer-acceptance.md)、[ADR013 §3.3](../adr/013-analysis-contract-and-attempt-lifecycle.md#L73) 与 [§80 阶段契约](2026-11-23-b09-r50-stage-contract.md) 补齐下表。Host 持有实际时钟、逐窗口账和案级协议观察；collector 保有界操作拒因；写前预检与文件实读从同一组已绑事实核阶段可达性。不能判断的事实仍是缺证，不把 `op.cause`、`ce`、合成 ACK 或已结账当作该阶段实际发生的见证。

| 阶段 | 生产端依据 | 文件必要条件与证据上限 |
|---|---|---|
| 绑定前 → 已绑定空账 → 已授未调 → 已调 | Service 绑定前拒绝与 ledger 授予、实际派发、运行和后续检查分别决定。授予先 R 再批次；窗口查 E；Service 实际活动守卫保持自己的优先级。 | 空账只能用已绑定阶段允许的码，不能从 `ce≥D` 反证绑定前 Service 已执行。模型授予的批次码要求 `D≤at<R` 有解；真实派发、运行或返回 Service 的 `B09_ANALYSIS_AUTH_EXPIRED` 则各需自身可达证明，不套用授予优先级。 |
| 留存／拒绝观察 → 冻结唯一窗口 → 收据结算或不经结算终止 | 同一 fold 区分合规 n、安全高水位 h、槽、原始 origin。自然 throw 先冻结，无安全通知不得进入 `settleSafe`；`fail` 从锁存首因结束 pending grant。 | 封口且无拒绝时不能无见证增加 h；有拒绝只放宽该拒绝能解释的事实，不补合规 n。无安全快照后的协议拒绝是 `failed/unknown`；安全通知缺量已走结算决策则可 `completed/unknown`。保留财务硬反证、协议、尾因及 forced 胜者的原优先级。 |
| 末笔立即终止 → 继续守卫／选择 → 案级拒绝或投影 → Service 提交前守卫 → 事务 | `fixtureCanContinueAfterThrow` 与同一份前快照决定能否继续。逐笔首因不等于操作原因。关窗后、关案前，已调用笔的迟到回调属于案级观察；原守卫在编排返回和 Service 最终写边界检查，不倒灌已封窗口。 | 区分立即抛回、已继续但未发布、已提交后保留尾因。编排完成前的案级守卫在无选检查之前；Service 最终守卫只在已可能交付 outcome 时可达，不能从任意已结或 `firstFailure=null` 推能到 Service。文件最多肯定案级拒因与已绑阶段**相容**，不证明回调发生、进入事务或曾提交；落库后仍须实际比较与独立读回才有 `readbackRef`。 |
| 选择前保护槽；续笔授予前预留 | 修复仅能改首报目标槽；保留同布局、同绑定、整份报告选择。第 65 条 issue 的追加尝试会截断，首个 `unvalidated` 槽已有局部拒绝，后续未检查。 | 用首报和续报能确定的拒绝事实检查保护项，不重建未留存 issue。首报明确已接纳槽的 V05 合法证据／理由分支，各自给原 schema 骨架的 raw 和外层转义必要界；不复原值或以事后结算倒证余额。 |

## 二、逐项处置与可复核的正反断言

| 项 | 采纳依据与修订边界 | 业务验收及保留对照 |
|---|---|---|
| **R51-01 · 采纳** | `w2` 用 `ce≥D` 混用 `B09_ANALYSIS_AUTH_EXPIRED` 与 `MODEL_DEADLINE_EXCEEDED`，没有区分已绑定前、逐笔及后续守卫。以已有选路、逐笔状态和时界限定可达拒因；`ce` 只给上界，不把所有超时统一成 E 或改造真实取消优先级。 | `green/01` 的绑定空账、`R=D` 仍真超时可读，错置绑定前批次过期的反证实读拒 `B09_EVAL_TIME_INVALID`。自然双笔无选、`R<D`、晚收尾的错误模型批次码拒 `B09_EVAL_LEDGER_INVALID`。留真实 `D<R` 授予批次、已授未调等号的 `B09_ANALYSIS_AUTH_EXPIRED`、真实 E 超时及可达的提交前活动拒绝。 |
| **R51-02 · 采纳** | `workerTraceEnded` 已封 n，仍允许无拒绝时凭空抬 h。能留存 worker 标记，其前已合规观察可见；封口后抬 h 的正 fetch 必伴同次拒序。用同一 fold 的留存高水位、origin 与拒绝条件，不以通知声称请求数代替见证。 | 末窗留存 worker 标记、全案 128、`f&1` 且无 `f&2` 的真实 n=h 可读；保持绑定把 h 抬高的反证实读拒 `B09_EVAL_LEDGER_INVALID`。保留带真实拒绝的 `n=1,h=2`、Host 标记、无标记溢出、128/129 槽和 `n=1,h=3`。 |
| **R51-03 · 采纳** | `z=2,p=3` 的不安全首次通知无 `notice` 快照，锁存协议因后自然 throw，实际不经 `settleSafe`，不能因读端 settlement 决策为空放过执行态。共享 pending grant 的首因到终态映射，与有安全快照的 `known`、`unresolved`、`refused` 区分。 | 真不安全通知后自然尾错：`B09_EVAL_PROTOCOL_EVIDENCE_REQUIRED`、`failed/unknown`、无领域收据，全原预留、前笔已知量不动；反标 `completed/unknown` 实读拒 `B09_EVAL_LEDGER_INVALID`。安全通知但用量缺失的合法 `completed/unknown`、财务先因、强制关窗合法对照不收紧。 |
| **R51-04 · 采纳** | 有首选且普通末笔无通知尾错可继续时，不能再按“立即抛回”解释操作尾因；`firstFailure` 仍原样。只有实际提交的 `fallback_previous` outcome 可由 collector 用末笔尾因标记带 Result 的失败评测。 | 分路未启的真 `B09_EVAL_W2_RESULT_NOT_READY` 可读，无 Result／比较／读回，改报普通尾错的反证实读拒 `B09_EVAL_LEDGER_INVALID`。保留真立即抛回、后续守卫超时回滚 0/0、合法 fallback 1/7 与比较失败无 `readbackRef`。不强制普通尾错发布。 |
| **R51-05 · 采纳** | `w2LateCallback` 是案级事实，不能用逐笔 f、末笔空首因或存储回滚解释。按现有两个检查点共用案级守卫的可达条件；写端从内存中的实际案级拒绝取操作原因，不从已结账或 `op.cause` 反判迟到。文件只核现有绑定能证明的相容性，不认证回调真发生。 | 用合成回调、单次确定性测试边界，在两窗已冻结、报告已生成、编排合法选中后、Service 最终写守卫前且未关案时交付实际迟到观察；不制造静态回调证明，也不替换生产守卫。旧版应在实际协议拒绝后封根失败；新根可读 `B09_EVAL_PROTOCOL_EVIDENCE_REQUIRED`，两笔账不改，原 writer 未进入、独立 0 Run/0 AI，无 Result／比较／读回。核不可达链不能凭协议码放行，关案后回调不倒灌、不改变已提交结果；窗口内协议早因另测。若无法在现有绑定里区分所需状态，保留 `needs_evidence`、止于具体 D1，不加持久见证或给协议码开通用旁路。 |
| **R51-06 · 采纳** | 追加第 65 条才触发截断。以报告确定的遍历顺序核 `unvalidatedItems[0]`：即便其 issue 未留存，也有至少一条局部拒绝；首报合格的保护槽不可能未改却触发截断。只有后续未查槽不作结论，真保护变化仍应 `fatal/R01`。 | 绑定完整首报和续报的反证：前 64 条均属修复目标，第一个 `unvalidated` 却是首报合格保护项，实际读拒 `B09_EVAL_RESULT_INVALID`。真实截断由目标触发且后续含未查保护项的合法配对仍可读，保原同布局、完整保护与 `fatal/R01`。 |
| **R51-07 · 采纳** | 完整首报已接纳的 owning claim 或 label 不会同时 `evidence=[]` 且 `missingEvidenceReason=null`。按槽分别取“至少一证”与“非空理由”的合法最低 raw／外层转义，指标分别求界、不当作同一实际候选；与已证 N03 引用／单位按位置合并，不重复累计、不对其他合法 null 推值。 | 同形样本四个合格槽各至少一对字符串引号：在原 5,946 B 界上至少加 8 B 得 5,954 B；原两请求最低由 15,988 到至少 16,004 tokens。紧界反证实读拒 `B09_EVAL_USAGE_INVALID`；数值仅断言、不写死。真实 5,984 B／16,064 tokens 足额实调两次且实写 1/1、比较及独立历史一致；真不足仅一次并保留未续理由。覆盖合法两分支和 N03、有引号／转义、多字节对照，不改实际编码或 reserve。 |

**独立表示缺口，非第八项 P2。** `accepted-but-evidence-missing` 保存了 `accepted` 首报而最终 partial 的 1/1 及独立读回；同案若真实最终事务回滚，无 Result 时现有 report 和 `contextShape` 不能区分某些缺证／未保存 parse 状态与真 `completed`。保持 `needs_evidence`：不把它算入 R51-05 或 R50-06 已证回滚，不接受任意 `accepted` 自称事务失败，不补造持久字段。若解决需要新证据形态，另提最小表示、绑定与兼容负例；不在本 D1 实施。

## 三、申请的差异、验证与停止点

**请用户明确授权原 Orca Pi 执行本提案所列限定离线 D1**。仅显式 `contract_fixture / synthetic-direct-submit-final-2`、两份现存自造 MIT PDF、合成模型、`memory`、自有独占临时 SQLite 和有界非正文证据。允改范围：`services/host/src/analysis/{fixture-operation,attempt-ledger,orchestrator-v2,result-v2,service,validation-report,repair-feedback}.ts`（仅 W2 阶段、终态、报告事实；Service 只限现有守卫接线，不移守卫或改事务），`packages/contracts/src/analysis-attempt-ledger.{mjs,d.mts}`（W2 fold/终态），`tools/analysis/{collect-analysis-evidence,collect-contract-evaluation,w2-failure-evidence}.mjs`（仅 W2 内存案级观察、写前/读端接线）及限定离线定点。不改旧 v1/C6/W1、SQL／迁移、IPC、历史/cache、安全守卫优先级、持久字段或 schema 形状、预算/期限/上限、实际编码、SDK/provider、golden、数据集或成功准入。需要扩文件、改持久表示、碰其它安全或兼容边界即停，另提具体 D1；§80 D1 已用完。

1. 获准先核 §82 登记、R51、§81 的实际差异、前像与冻版。依 **01/02 活动与见证 → 03–05 自然终账、继续及案级守卫 → 06/07 冻结与预留**，先在未改 §81 写业务断言并实际取 RED。最多 **7 个新增基线业务断言、16 个最终新增定点**；01 的另一阶段放在最终对照。必须经 Host／同一账／collector／实际文件入口及适用的独立 SQLite 观察；05 用真实生产链和未进入 writer 的观察，不用人工填根。对反证取实读错收，不以无根替代；对 05 区分生产真拒绝与写前失败。保原单测试 35 秒、每案合计 170 秒外层上限，必要时分真实生产／实读但不提限；装载、制样、控制器与中断不是业务 RED。保全非零，两次同类失败无新证据即停。
2. 新源改完统一冻版，复验 R51、受影响 R50/R49/R47/R46 原例及 R29 九项、邻接、类型、双构建、格式、有限扫描。需要证明的物理前像、排敏 diff（含未跟踪原字节）、命令/退出/计数和根/附件一并封存，不借旧 Green。用包内 Node `v24.22.2` 与匹配 npm；W1 仅当两次独立新进程按原序取得编译输入与整收据，且各达 §65 原 10.616/11.154 秒的 ≤60%，才在原 **250 秒**执行一次未筛选整文件，否则记 `not_run`。不滚动取样、不重做已完成检查点。
3. 同一新源码/构建完整路径交用户在 Orca 选未参与实现的会话集中独审 **R51 七项、R29 九项**，并核 R50/R49/R47/R46 保留对照，逐项给「符合／仍冲突／缺证」。写前和实读的同一必要条件不得制造新的“真失败可产生却必拒”或“绑定不可能却可读”P2；未独立消除或相关缺证未处置，R30 同类分支停线、R42 与 F06 暂停仍保持。没有新目标或证据不重审 §81，方案不是独审接受。

FIX-2 `review`、B09 `blocked / needs_evidence`，三 Gate `not_started`，正式全源及严格 A B01–B09 九叶 `not_run`、0 工件。完整 W2、S1–S7/M1、FIX-1 §50 两锁定协议真实 SDK 终态、SDK-R、适用包／外证、F09/F11、F10 新 D2 与发行未放行。ACK 不等于 settled／Host 接纳／完整账；F10 必须新 D2 绑最终 source/build/dataset/config、绝对窗、预算、Key 与外发，旧 grant 关闭。无真实服务／DOI／凭据、Git 写、正式执行、后轮、Gate 或发布权限。ADR003→002：Windows 真实开发机包及包内运行时仍须取证，适用系统凭据须单独授权、跨进程读且只清自建；干净无预装 Node 的 VM／小范围分发留 V01/V02。macOS/Debian 原生延期不免代码/独审，签名和三端 Actions Release 只到发行要求，构建不是功能验证或发布授权。
