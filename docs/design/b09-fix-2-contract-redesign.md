# B09-FIX-2：分析闭环与证据体系设计整改

> 2026-11-18用户批准[执行调度修订](../plans/2026-11-18-b09-fix-2-execution-amendment.md)：F03基础检查点与最终集成分开，F04/F05可按新依赖开发，SDK可靠性单列。仅覆盖下文旧任务顺序/小切片审查节奏，技术schema/预算/独审与最终验收不变；R17仍needs_evidence。下文历史状态按原时点读取。

状态：2026-11-15用户批准设计级整改方向；本文件是供Orca/Pi落实与独立设计复核的执行规格，不是已实现架构、已批准提限或已通过审查。产品批准基线原文不改；FIX-1行政关闭但验收未过，见[结果审核](../harness/reviews/B09-FIX-1-closeout.md)。

## 1. 目标、非目标与验收原则

目标不是再调提示词让两个样本偶然过关，而是让合法候选、可修复拒绝、不可修复失败、partial持久化、账务和正式准入遵循同一套可验证协议。保留Flutter＋Host＋隔离Worker＋Pi SDK＋SQLite架构。

- 不重写全产品、不推进B10/Flutter/发行，不取消独审/真实最终验收。
- 不把reported当科学正确，不把引文词法支持当科学支持率；B13质量范围不提前宣称完成。
- 不放宽文档版本/证据绑定、人工修订保护、SSRF、秘密与期限边界，不修改golden适配某次模型回答。
- 默认延续ADR011/012、当前SDK/依赖、IPC1、旧Run可读。候选/账本/报告内部协议独立版本化；需要持久化演进时先列显式增量迁移与旧数据兼容方案，不改既有SQL字节、不在正式库执行。
- 产品D3默认/最高限额不是真实测试授权。旧评测每case4请求、2attempt、45秒，整批8请求/60秒/65536token及2048每响应等仅是历史已批准配置，所有窗口均关闭；未来精确配置必须重新授权。

## 2. 当前证据导出的设计缺陷

1. schema、description、Host交叉谓词、分类映射、collector和verifier各自表达契约，出现公开IPC旧预算、单receipt硬编码等不一致。
2. 让模型同时输出raw与程序可计算normalized；局部claim错误使全部classification不接纳；修复仅传错误码，无路径和前次候选。
3. `submit_analysis`当前ACK不代表Host验证或SDK settled。§50在工具已ACK后仍需第三请求，而修复grant只剩2；不能把“候选已到达”当可安全终止和财务完结。
4. 成功子集曾误当全账，失败续次缺收据/诊断；R8-01已补守卫但生命周期仍分散，R8-02未修。
5. 全局源码指纹把测试/collector改动扩散到B02/B04/B08实证；九叶重复build/repro；临时执行器自身错误反复中断验收。

## 3. 目标流水线及信任边界

```mermaid
flowchart LR
  A[绑定文档和受控证据上下文] --> B[模型原始候选]
  B --> C[Host确定性规范化]
  C --> D[统一ValidationReport]
  D -->|有界可修复拒绝| E[内存候选及定位反馈]
  E -->|共享余额与绝对截止| B
  D --> F[有效分项及显式partial]
  F --> G[事务校验与原子发布]
  B --> L[统一AttemptLedger]
  D --> L
  G --> L
  L --> H[collector报告]
  H --> I[正式准入与独立读回]
```

所有模型内容和引文是数据，不是指令。规范化、修复反馈与投影无凭据/网络/SQL权限。最终发布仍唯一由Host完成，发布前复核文档绑定、活动性、最早截止和人工保护。模型ACK、运输成功、Host接受、持久化成功、评测通过是五个不同事实。

## 4. S1 统一契约与确定性规范化

建立受版本和摘要绑定的规则目录，含规则ID、输入shape、约束、错误路径、作用域、可修复类别、模型侧说明及正负例。由同一目录派生schema描述/验证反馈，不能另维护一套语义相似但漂移的文字。跨字段条件能用结构化schema表达的优先表达，不能表达的用同源纯函数及契约测试。

候选协议区分：原文事实/引用、模型语义判断、宿主派生值。分类raw原样保留，确定性别名映射由Host计算；原映射接受集合不因重构扩大，模型建议与最终canonical分字段，未知映射保留unknown及原因，不猜别名。数字保留原始跨度；只在现有受审语法/精度域内确定性解析，指数/范围/不确定度/locale/非有限/溢出均需显式规则或null，不擅自舍入、换单位或补条件。

引文引用受控block及精确文本跨度（若引入offset须声明UTF-16/Unicode/字节单位并测试），由Host提取/验证原文。数字/完整单位/原条件必须由同一条完整引用支持，不跨quote拼接。旧quote候选用版本化适配器读取；不得为新协议静默重写旧Run或人工记录。cache身份包含协议/规则/提示/预算配置版本，不能加随机盐或删旧cache假装修复。

unknown与not_reported不混同：unknown表示证据不足；not_reported仍要求明确的未报告证据，不能用检索不到自动宣称论文未报告。合法unknown可持久化partial，不额外要求每项都reported。

## 5. S2 分项ValidationReport与安全partial

单一验证器产出结构化报告，建议字段：`contractVersion, candidateDigest, documentBinding, outcome, issues[], acceptedItems[], rejectedItems[], truncated`。issue含稳定`ruleId/stage/path/severity/repairability`；路径限受信枚举与有界索引，不输出任意原错误。

- 全局致命：绑定/版本不符、scope越界、非法对象/getter/proxy、越限、取消/截止及安全拒绝；不得发布其候选。
- 局部领域拒绝：单个claim/number/classification状态不合法；只拒对应项及依赖项，保留同次候选中独立验证成功项。
- 聚合投影明确区分`completed/partial/failed`，一处数字错误不能制造四个“模型分类错误”。保留完整错误因果及原attempt归属，不拼接跨文档/不同版本证据。
- 多attempt有效项合并须定义稳定item身份、冲突规则和来源；只在同文档/同协议且经过最终完整复验时合并，不以“最近一个有值”覆盖原值，人工修订始终优先。
- 旧schema兼容适配与数据库事务独立读回必须测试；partial不是成功验收，也不能作为成功财务收据。

持久化非正文报告的字节/条数限制先在F02登记；不得无限堆积。内存候选只在授权操作寿命内保留，结束释放，不默认写磁盘。

## 6. S3 真正的定点修复与SDK终态

修复输入由Host构建：前次受限候选、失败路径、规则ID及必要约束；不注入golden答案、不反馈任意异常字符串、不要求模型重新生成无关分项。修复返回带版本/候选摘要/固定目标路径的替换操作，或另一受限完整候选；F02必须选择并说明具体协议。路径、操作数、总字节、未知字段和冲突均硬拒绝，复验不能只验证变更字段。

语义拒绝是类型化领域结果，不等同工具基础设施抛错。仅完整结算、已知usage（有费用cap时费用也已知）且共享预算/截止允许的领域拒绝可进入一次修复；网络/工具异常、安全拒绝、unknown、取消、超时、耗尽不自动重试。

**§50必须单独解决：** 按两协议真实锁定SDK离线fake-fetch记录每次请求/工具/submit/最终消息/usage/settled/cleanup顺序，核实为何ACK后还发第三请求。为收证终态所需请求留出可证明余量，修复开始前验证已知最低路径可行；不足则给出`repair_not_started_budget_insufficient`，不支付一次注定不能结算的修复。模型仍可能超计划请求，任何估计不替代逐请求硬限制。

候选接收与SDK终态分离：不得通过在ACK处随意abort、吞掉尾帧、跳过usage或伪造completed receipt来减少请求。若采用受支持的受控结束机制，必须证明usage完整、流/工具尾部受限处理、worker真正settled和退出，后续派发禁止；否则保留失败终态。若原边界无法支持必要合法路径，提交明确D1变更的原因、具体数值、上界和成本，未经用户批准不提限。协议可优化但不能靠删安全检查或模型正文/思考截断通过。

## 7. S4 单一AttemptLedger与正式准入

一个Host拥有的ledger记录attempt，collector和budget/报告只作受信投影，不分别猜状态。至少区分：

```text
attemptId / attemptIndex / parentRunId / identity / grant / deadline
execution: not_started | running | completed | failed | cancelled | timed_out
candidate: absent | received | rejected | accepted
settlement: not_applicable | known | unknown
receiptRef / receiptDigest / usageKnown / knownUsage / reservations
firstFailure / cleanupOutcome / dispatchWitnesses / hostValidation
```

这是待F02精化的字段草案，不是已创建API。稳定标识不得含秘密；终态追加并保留首因，取消与cleanup不得覆写业务首因。完成一份失败attempt记录不是制造成功收据；`not_started`只有证明未派发时才能财务记0，已启动无完整收据仍unknown。已知小计、全量未知、保守预留和发起见证分栏；禁止把预留计为消费或把unknown退款释放余额。

整账known当且仅当所有实际启动attempt都有完整可核验结算；有错误不必然unknown，有完整receipt的Host拒绝仍可结算。缺失、重复、错序、来源/配置/时间不一致、unsettled或余额不守恒均拒绝。

正式verifier按政策版本接受1或2次合法attempt，检查receipt/events/ledger/result映射、每份完整性、共享requests/tokens/tools/cost/最早截止及独立读回。不是仅把数组长度放宽；产品最大3不自动变成此评测允许3。报告/准入schema版本迁移明确拒绝不兼容伪报，旧失败报告原样保留。

## 8. S5 离线真实入口契约矩阵与可诊断性

先导出可调用的生产collector/验证器边界供测试使用，CLI仍调用同一实现。不得靠AST截取片段、复制结算算法、只grep源码或mock verifier来证明全链成功。允许在明确边界注入网络、时钟和自有文件系统，核心控制流必须实际执行；另有两协议锁定SDK/loopback层与包内入口覆盖。

强制矩阵：首次成功；首次拒绝第二次成功；第二次工具失败/断流/无receipt；两次都有账但语义仍失败；attempt间取消/等号截止；ACK后续请求/拒绝未派发；缺失/重复/错序/第三次；配置或文档不同；unknown不得变known；partial人工保护及旧Run；条件合法完整表示/负例；发起计数≠发票。每个矩阵项必须覆盖到报告和正式准入，不只Orchestrator。

诊断直接源于实际validator/tool边界，输出有限固定类别与索引，不再另跑三个容易漏规则的事后观察器。若要持久化完整候选，仅限用户另明确授权的自造公开样本，记录范围/大小/生命周期/删除责任；本轮默认只有内存及非正文诊断，私人论文不默认捕获。不能收费重建不可恢复的旧参数。

## 9. S6 组件证据依赖与执行调度

组件至少分为：平台/凭据、DOI网络、模型协议/安全、分析运行时、collector/正式verifier、数据/参考、测试基础设施。边界从实际导入、动态加载、资源、锁文件、构建配置和传递依赖推导，不按目录名猜。

保留整源/最终包身份；每份证据另绑定其运行时、配置、环境范围、数据、生产与验证器依赖摘要及政策版本。新增`applicability`判定引用原报告及原hash：`valid / invalid / indeterminate`，未知依赖或漏覆盖必须重测/阻断。collector账务变化影响B09证据可信性，不能因为运行时输出相同复用其旧成功结论；公共模型安全/SDK变化须传播到B08/B09及相关包。

先影子模式对照旧严格路径A和新图，再经独立设计/代码审查和漏依赖/篡改负例验收后切换。用户已批准此整改方向，不等于当前工具已经允许复用；切换前旧政策仍生效。旧报告、原hash和关闭授权不改写/复活。B02真实包内运行时及适用系统凭据要求不删；干净Windows/另两端原生按ADR003→002原政策。

公共build/repro/types/format按完整命令、cwd、运行时、环境allowlist、输入与输出摘要、政策版本精确复用。各叶仍保留独立必测、计数和postCheck，输入变化或输出漂移立即失效；repro仍真实构建两遍，不能拿一次结果复制两份。最终整包完整性与整合冒烟不能省。失败、unknown、截断日志不得缓存成passed。

## 10. S7 统一执行器与唯一当前状态

正式执行器负责包kind/入口存在性、匹配runtime、Windows必要环境、machine-readable JSON通道、绝对窗口和授权类型、首错关闭、子进程清理、独立读回及汇总。无副作用本地预检先于凭据/网络阶段；不以预检偷做SDK预热或系统Key probe。每个阶段区分`prepare/execute/verify`，准备错误不当产品RED。实时授权必须来自用户，不从持久approved JSON推导未来权限。

当前状态紧凑快照，历史append-only事件/旧文件独立保存；缺失R8发现必须补注册。权威字段必须唯一，所有“当前”摘要从同一快照生成，历史有源/时点标记。迁移兼容既有工具读取，在负例测试及复审前不直接删除旧字段。根AGENTS维持≤4000非空白字符，仅规则与入口，不再复制每次失败全文。

## 11. 设计检查点、发布条件与权限

F02交付规则目录/候选与账本schema草案、预算/终态路径、兼容计划、证据依赖图、风险清单，由Orca独立上下文先审设计，再按[实施计划](../plans/2026-11-15-b09-fix-2.md)逐段实现。这里的检查点不是G-B/G-F/G-R，不自动批准后轮。

本轮方向授权覆盖上述设计及Orca启动后的离线整改；不需为相同方向重复问批准，但增加既有数值限额、改SDK/provider/安全协议边界、扩golden接受集合、持久化原文或破坏兼容须具体D1决定。真实请求/指定系统Key/外发/预算/绝对窗始终需要新D2。无依赖的本地步骤不因缺D2停摆；最终不能缺真实证据就passed。

完成标准：本设计S1–S7全部有实现/测试/兼容证据；1→2成功经真实collector/verifier链通过；失败全账/预算/截止可靠；旧数据/人工修订不损坏；最终源码和包有适用全回归；组件复用独审有效或明确记录仍使用严格路径及尚未完成范围（不能因此把S6标完成）；同次完整两case真实成功；累计开放项由未参与实现者逐项结论。缺一仍blocked，不以行政关闭替代。


## 12. F02 具体契约草案与独审检查点（2026-11-15原交付）

本节保留R1前初稿交付时点；修订后的当前检查点见§13及status。

本次用户启动的 Pi 执行会话已完成 F01 精确身份/逐 ID 盘点，并形成以下**待独审草案**；不是 F02 独立接受或 S1–S7 已实现：

- [ADR013 草案](../adr/013-analysis-contract-and-attempt-lifecycle.md)：21 文件消费者矩阵、raw-only 候选、有限分项报告/完整快照修复、SDK 正常终态与请求可行性、Ledger、版本/事务/旧 Run/cache、实际准入矩阵。
- [ADR014 草案](../adr/014-component-evidence-applicability.md)：组件根/失效传播、A/B 影子与激活条件、公共检查复用、统一执行器/状态兼容及 S1–S7 追踪。
- [规则目录](b09-fix-2/rules.json)、[协议 schema](b09-fix-2/contracts.schema.json)、[结果 v2 schema](b09-fix-2/analysis-result-v2.schema.json)、[JSON 例](b09-fix-2/examples.json)：均仅设计输入，未被生产导入。当前 16 个 schema 例静态核对通过，6 个跨字段/真实入口例留待 F03–F06，不作为业务 GREEN。

新增 B09-FIX-2-F02-01：持久结果 v1 的旧 4/8/65536 形状与已批准 D3 存在差异；只登记静态事实、v2 兼容方案及 F04/F06/F09 责任，未评级为独审 P2、未自闭、未改旧 v1 或新提运行时/评测额度。

证据根 artifacts/B09/B09-FIX-2/20261115T054150Z-f01-intake-f02-design/。新 F01 intake 不沿旧 current-fix-1-work 指针；bbb 源/编译/输出保持，原 2767/包/实证只是历史结果，本次不冒重跑。声明债务仍属 F08/F09，严格整源路径 A 未切换。§50 两协议 profile、原 case4 下可行性尚未实证，ACK 不当 settled。

原交付停于F02，其后独审R1为changes_requested；本段不代表仍无报告或准许F03。原初稿证据保持不变。

## 13. F02 R1修订：失败表示与单快照来源（2026-11-15原交付）

本节保留R2前交付时点；R2接受及当前实施边界见§14。

独审[FIX-2 R1](../harness/reviews/B09-FIX-2.md)的两项P2及N01全部采纳，实施会话不代审关闭。具体规范见[ADR013 §3.3/§7.1](../adr/013-analysis-contract-and-attempt-lifecycle.md)、两个设计schema与[完整配对JSON](b09-fix-2/r1-paired-examples.json)。

1. **R1-01 / S4/S5：** 保存域覆盖全部已进入case及全部Ledger record；缺receipt/events以null摘要表示，不省case。完整usage未知为null，已知小计/预留另列；未执行结果/比较/读回用有限steps和null/原因表示，failed检查也封存。成功分支仍严格两case、1/2次完整结算、共享预算/截止/真实退出、参考比较和独立读回，失败报告合法不等于准入通过。
2. **R1-02 / S2/S4/S5：** report记录attemptId和原layout，Ledger绑定candidate/validation摘要，结果projection冻结选中来源。不压紧claim索引，拒项/未遍历项使用标明宿主来源的精确unknown占位；分类逐原lN保留候选、只去重展示值。第二次非完整接受回退首eligible快照，绝不跨attempt拼事实；fatal/取消/到期禁止发布，truncated只能明确partial且不修复/成功准入。F04/F06须真实存储复验、独立读回和人工保护。
3. **N01：** 消费者类型入口纠正为packages/contracts/src/ipc.d.ts，不新建重复类型源。

新证据根：`artifacts/B09/B09-FIX-2/20261115T073758Z-f02-r1-design-revision/`。R1目标在入场时11文档/24证据及HEAD/diff均匹配；本次不改R1原件。2个设计断言先RED，修订后70/70静态schema/配对参考谓词/冻结初稿回归，skip0；不是生产业务RED/GREEN或正式verifier执行。初稿例保留历史字节，其6个初稿正例已不满足新增来源/失败字段，不声称当前全部shape兼容；产品v1原字节不改，兼容实测仍待F04/F06。

仅设计/文档/证据变更，S1–S7尚未产品实施；原安全限额/SDK/provider/SQL/golden/依赖/测试映射与bbb源码/构建产物不改。新增字段消耗原24576报告/8192Ledger/49152结果总界，不提高上界，尺寸可用性仍是后续风险。§50两协议SDK profile与原case4可行性尚未证明，ACK仍不当settled/Host接纳。

原交付再次停于F02等待独立R2，未自行放行后续。其后结论如下。

## 14. R2设计限定接受与F03-A实现边界（2026-11-15，R3前历史时点）

本节保留前次交付原范围；当前R3/F03-B以§15及status为准。

[独审R2](../harness/reviews/B09-FIX-2.md)已在匹配的修订目标上接受F02设计：R1-01/R1-02只关闭设计表示/来源缺口，N01文档路径确认；不关闭F03/F04/F06实际实现、原R8、父R5/E01、F02-01或整轮。R2-N01的首网络失败原因标注采纳，在新不可变证据版本中只修正两处reason=model_failed，原配对JSON/生成器/70条记录不改。

F03-A已把attempt收集与case预算导出为真实生产入口，完整collector提供显式unit I/O边界；测试不再截取对应源码执行，unit产物强制mock且被live validator拒绝。另补预算收据的worker实际退出/stop/严格settled守卫。上界、模型候选v1、提示/golden/SQL/SDK/provider、兼容与外部权限不变。没有在ACK结束SDK，也未证明§50原case4可行性。

这只是F03入口基础，不是单一Ledger/报告v2/正式双attempt准入闭环。新代码/测试迁移待独审，S1–S7仍全范围必需；F03未完成前不自动F04/F05。当前全源2771/2771、正式B09本地1535/1535但实证post2，均非真实provider/科学/产品整体验收。证据/新源码指纹见rounds§7和status，不把旧bbb实证重贴新hash。严格A、F08/F09声明/新包/适用必测与F09/F11独审、F10新D2均保留；本包review、父B09 blocked，不passed/批准Gate/自动后轮/Git/发行。

## 15. R3后的F03-B财务兼容切片（2026-11-15，R4前冻结时点）

本节记录c6b020ac交付，R4结论及当前修复见§16；旧Green不覆盖新增断言。

R3仅限定接受F03-A及后续不可变样例的R2-N01注释，不接受下列新代码。任务仍是F03 in_progress，不能把切片当S1–S7闭环。

- Host `AttemptLedger`唯一持有可写财务状态；AnalysisBudget、旧Run适配和collector只读投影。完整账为`complete`对象或null；已知子集/保守预留/worker fetch发起见证分栏，unknown不补0/不退款续权。配置/文档/原grant/output/settled/exit绑定拒绝不一致收据。
- 内部`pov-analysis-attempt-accounting-1`/`candidate-1-finance-bridge`受原8192字节元数据界约束，不是F02完整领域Ledger，未假造canonical candidate/ValidationReport/selected projection。旧产品schema1/SQL/历史读路径不改；其4/8/65536漂移仍是F02-01，后续F04/F06需完整迁移。
- 仅SDK正常settled并实际退出后通知Host完整receipt，先记账后观察/封存，后续wx错误不擦掉已知费用/用量，也不修复重试。`candidateReturnedToOrchestrator`是Promise交付标记，不是ACK；receiptFingerprint为规范纯数据JSON指纹，非原文件字节hash，不能混用。原相对grant与更早绝对deadline分别保存，均不延期，等号拒绝与原错误码优先级保持。
- collector封存财务侧证并从同一Host快照映射旧报告；失败report1仍有cases0/无typed steps的限制。完整report-v2、失败/未开始case及所有attempts、actual1/2正式准入负例矩阵仍未完成，旧verify-b09单receipt未改，R8/父R5/E01不关闭。
- 保留原fixture及既定hash，只新增测试代码receipt适配器；golden/annotation/候选体不改。旧源码截取的finalizer用例迁到CLI实际共享入口，原具名用例保留。当前全源2802/2802、analysis1476/1476；正式B01–B09本地均Green，B02/B04/B05/B08/B09外证post2仍blocked，非live/科学/产品验收。

精确源c6b020ac…、264/1648/139及新证据/审查目标见rounds§8、status；最终代码独审、严格A声明/新包/适用实测、F09/F11及F10新D2均未豁免。没有新预算/SDK/provider/SQL/安全界/私文外发或Git/Gate/后轮/发行授权；先独立复核新F03-B再继续未完成F03，不跳F04/F05。

## 16. R4-01旧Run逐attempt投影补齐（2026-11-15，R5前冻结时点）

R4对匹配的F03-B冻结目标给出changes_requested：Host已知总账正确，但结算后observer/wx错误支路仍把grant/null写入旧Run明细。本切片采纳该P2，不把它归咎于未实施v2或旧4/8/65536界，也不下调已知总账掩盖矛盾。

`AnalysisBudget.legacyAttemptUsage(index)`只读对应Host record，依据settlement而非charged/全局usageKnown选knownUsage或原v1未知预留适配，正常和catch统一消费。保留partial/EACCES/accepted=false、unknown不当消费/不退额，不增加可写账本或从receipt子集算账。无新域协议/SQL/schema/SDK/provider/预算/golden修改，不回写旧Run。

实际RED31/29/2及真实临时SQLite/独立读回14/12/2均skip0/exit1，后者复现已保存requests4应为2；修复后目标49/49、全源2808/2808、原2802具名保留加6。独立子进程核明细/根账、错误/partial、人工可见分支/AI父节点、notes/元数据/旧Run与完整性/FK；仅受控模型，不是实模/系统凭据或App验收。

当前303ae85c…/264/1648/139、receipt0fae1402…及九叶新声明结果见rounds§9/status。该交付时R4-01待复审，其后R5只确认该修复解决，F03/S1–S7未完成，R8/父R5/E01/F02-01、report-v2/正式1或2次准入、最终包/声明/适用实证/F09/F11仍欠。F04/F05不越依赖，F10仍无新D2，不恢复任何旧grant或Gate/Git/后轮/发行权限。

## 17. R5限定接受范围（2026-11-15）

R5在实际匹配的303ae85c/0fae1402及保存证据目标上给出accepted_limited_R4_01_fix，确认R4-01 review_confirmed_resolved，未发现新增阻断。本次仅登记该独审结论及核查未变证据，没有产品/测试/设计契约修改或重跑；不扩R2/R3范围、不改R4旧结论。

完整F03领域Ledger/ValidationReport/选中来源/result-v2、失败/未开始case及typed steps报告、1/2实际正式准入和负例仍待原依赖任务实施。继续F03不应再等待同一未变R4-01的新复审，但后续实质代码必须新RED/回归/指纹/独审；F04/F05不跳依赖，S1–S7/F09/F11、外证/新包/声明、旧R8/父R5/E01/F02-01均不因此通过。该行政核验与交接见rounds§10/status，其后新实现进展以§18为准。

## 18. F03-C1存储结构基础（2026-11-15，未完整交付v2闭环）

C1只将已受审草案的report-only九定义发布为生产schema，经现有入口显式storage作用域验证安全数据及报告内case/typed steps/refs/usage等不变量；输出scope=report_structure_only、successAdmission/artifactsVerified/hostLedgerVerified=false。对缺receipt、unknown及未执行阶段可验证申报结构，不能据申报not_started/0证明派发边界或消费。

没有collector/sealer输出v2、完整域Ledger/ValidationReport/selected/result2或新1/2正式准入；正式verifier/CLI先拒v2，不把shape正例冒充真实pipeline。旧v1/候选/SQL不改；运行界保留1024文件/8192节点/深度16/数组1000/4MiB，不使用草案4096文件形状提高运行额度。

新719代码及实际RED/GREEN/2854全源/九叶证据需新独审；R5只解决旧R4-01，S1–S7/完整F03、F09/F11/当前包/实证/声明继续欠交。详细范围、一次邻接超时保留与复查、后续交接见rounds§11和status。

## 19. R6-01报告内预留互斥（2026-11-15，回归阻断/待复审）

R6在匹配719目标指出case/root同时以knownSubtotal替代完整usage时仍可携未知预留，采纳。新54dd仅补既有存储结构内必要条件：非null case完整usage须伴四维精确零预留；整账known时根也精确零，null或近零成本不算无预留。不认证外部事实或反向推known，不要求所有失败已知账有artifact，从而保留结算后wx失败的已知消费。

业务RED60/51/9→目标60/60、types/repro0；当前analysis1542/1541/1重现原SDK fake-fetch deadline15000ms超时，根因未确认且按规则停重复执行。全源/九叶等未运行，新代码未经独审，旧719 Green不继承。完整C1/F03/领域Ledger/实际v2产出与准入、S1–S7及最终实证/包/独审仍欠；见rounds§12/status和新不足证据交接，不借本设计补记通过。
