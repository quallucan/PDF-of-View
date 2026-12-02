# ADR013（草案）：分析契约与 Attempt 生命周期

> 2026-11-18用户批准[执行调度修订](../plans/2026-11-18-b09-fix-2-execution-amendment.md)：F03基础检查点与最终集成分开，F04/F05可按新依赖开发，SDK可靠性单列。仅覆盖下文旧任务顺序/小切片审查节奏，技术schema/预算/独审与最终验收不变；R17仍needs_evidence。下文历史状态按原时点读取。

- 状态：**F02设计由独立R2限定接受**（见FIX-2审查R2；不是产品实现、F09/F11或整轮通过）。R1-01/02仅设计缺口关闭；原产品责任保留。后续F03-A只完成生产入口/收据基础，单Ledger与v2闭环仍待实施/独审。无D1提限或D2授权。
- 依据：[FIX-2 设计 S1–S5/S7](../design/b09-fix-2-contract-redesign.md)、[计划 F02](../plans/2026-11-15-b09-fix-2.md)、FIX-1 §48–50 与 R8。
- 入场：HEAD 419323634caa5a0141882bf9567b378fd05209ee；source bbb2859a02a8f295d0738b98446a7393ef974c3e98e326dce5232d110138c941，259/1647/137。完整身份、旧权限关闭和逐 ID 去向在 artifacts/B09/B09-FIX-2/20261115T054150Z-f01-intake-f02-design/。
- 本文及配套 JSON 仅为评审材料，不能被运行时代码导入。F02 未独立接受前不启动 F03；编号 013/014 入场时无冲突。

## 1. 规格文件与共同事实源

- [规则目录草案](../design/b09-fix-2/rules.json)：24 个稳定规则 ID、阶段、作用域、修复类别、旧码映射。F04 将经审目录移入 packages/contracts/src/analysis-contract.mjs 及声明文件；schema、工具说明、Host 报告和反馈均从该目录派生，不另写语义近似文字。
- [schema 草案](../design/b09-fix-2/contracts.schema.json)：candidate / candidateDomain / validationReport / attemptLedger / evaluationReport 等定义。形状约束不是活动性、证据真实性或财务证明；跨字段不变量在本 ADR 明列，由同目录纯函数与真实入口测试落实。
- [原初稿 JSON](../design/b09-fix-2/examples.json)保持历史字节；其中16个 shape断言仅对冻结的初稿schema有效，6个原 invariant例仍待生产验证，不再声称它们都符合本次修订形状。[R1配对 JSON](../design/b09-fix-2/r1-paired-examples.json)是本次现行草案的完整报告/Ledger/ValidationReport/结果正反例；自造设计数据，不改golden。静态schema与设计参考谓词只证明明列设计一致性，不是供应商、生产collector/verifier、数据库或独审接受。
- 现有安全事实源继续是 model-security、ADR011/012、IPC1 和存储事务守卫。新目录引用它们的版本/摘要，不复制预算/取消算法，不取消 worker/Host 的双重安全校验。

### 1.1 当前消费者与迁移责任

F01 对 receipt 的 259 个 source 路径逐个核对，并对非测试文件枚举候选/发布/准入符号；21 个命中文件与行号/哈希在 consumer-matrix.json。下面还列资源、类型和传递消费者；这不是 F07 依赖闭包完成证明。

| 当前文件/入口 | 当前字段/规则 | F03–F08 的唯一来源与迁移要求 |
|---|---|---|
| contracts/schema/analysis-result.schema.json 的 candidate、claim、number、label 与最终结果 | v1 候选和存储定义混放；模型也填 normalizedValue | 拆 v2 raw 候选、领域 schema 与 v1/v2 最终读协议；由目录派生，不改旧 v1 语义 |
| packages/contracts/src/ipc.d.ts、model-security.mjs/.d.mts | ModelReceipt、D3 预算/usage、诊断 | 原预算/receipt 来源保留；Ledger 使用受信结果，不从报告反推消费 |
| contracts/schema/commands.schema.json、envelope.schema.json | analysis.start / connection.test 的公开预算 | 不再漂移；同一规范预算冻结到 Job/Host/worker，IPC 版本仍 1 |
| packages/harness/manifest.json、prompts 两文件 | Harness3、schema hash、提示 | F04 发布新内部 harness 身份与真实资源哈希；旧资源仍可读，不加随机盐 |
| analysis/types.ts、context-builder.ts | 候选类型、schema 描述、cache、受控上下文 | 引用目录版本/摘要；不得只改说明漏改 cache 或 copier |
| analysis/candidate-rules.ts、classification.ts | 状态/数字谓词、31 个含恒等分类键 | 迁入同源纯规则；不增别名；Host 派生值与 raw 分离 |
| analysis/validator.ts 的验证及三个观察器 | 整候选/整分区拒绝、独立事后诊断 | 一个 ValidationReport；旧观察器只是兼容投影，不继续维护另一套判定 |
| analysis/budget.ts、orchestrator.ts | 重试、最后 receipt、分项丢失 | 一个 Host Ledger 负责 attempt；预算保留实际逐请求硬限制，反馈来自同次报告 |
| analysis/service.ts、source.ts | cache、源快照、事务前检查 | 发布前再次绑定完整源/人工保护/活动 lease/最早截止 |
| storage/database.ts 的 getAnalysisRun / #persistAnalysis | 重建 v1 候选并复验、原子 Run/Card/Job | 按结果版本路由；v2 用同源新验证器复验全部保留项，不能绕过存储复验 |
| models/model-service.ts 的 submit gateway / analyzeCandidate / #execute | 接收 ACK、持有内存候选、完整 receipt 返回 | ACK 仍只 received；typed 域拒绝发生在可结算返回之后，不能转成工具基础设施错误 |
| agent-worker/tools.ts、pi-adapter.ts、bootstrap.ts | 内联 schema、工具次数、prompt/idle/settled、进程协议 | 同一结构 schema；保留工具/尾帧/usage/settled 和真实退出链，不在 ACK abort |
| tools/b09-analysis-check.mjs | 动态载入 Host、两 attempt、wx 保存、收据聚合 | CLI 调同一可导出生产 collector；最终报告仅投影 Ledger，失败也保存终态 |
| tools/verify-b09.mjs | 报告 v1、单 receipt/events、配置双摘要算法 | v2 按 attempt 双射验 1/2 次；保留完整逐份/共享预算/独立读回检查 |
| tools/analysis-runtime.mjs、build-provenance.mjs、package-backend.mjs、runtime-common.mjs | 资源复制、compiler/output/source、最终包 | 添加实际新模块/资源后同步必需产物与依赖，不按 dist 相同复用整源 |
| tools/harness/{run-round.mjs,rounds.json}、tests/analysis/{collector-wrapper,review-artifact-fixture}.ts | 九叶声明、叶必测、目前截取测试边界 | 真实生产入口替代截取控制流；新用例真实登记，旧具名安全断言保留 |

## 2. 候选 v2：只让模型提交不可派生的事实

候选 schemaVersion=2；绑定字段沿 documentVersionId / parseArtifactId / pdfSha256，paperId 来自 Host 授权上下文。分区仍七类；overview 恰好七个唯一 kind，详情恰好请求的一类。每分区 1–8 claim、每 claim 0–8 quote / 0–12 number、分类最多 32；其余字符串/ID 界沿原 v1，不加 offsets。

- 模型只给 rawText、原单位/条件、原 quote、分类 rawValue 和语义状态，不给数字或分类 normalizedValue。宿主产出 canonicalValue、normalizationReason；持久结果仍分别保存原文和派生值。
- 引文继续使用 blockId + 完整原 quote；不引入新的偏移编码或模型页码。若将来引入 offset，须另列 UTF-16/Unicode/字节规则及兼容测试。本稿没有该变化。
- safe walk 在访问/克隆前拒 proxy/getter、非法原型、危险键、稀疏/额外数组属性、循环、非有限数；原有深度 16、节点 8192、数组 1000 上界和 UTF-8 字节检查保留。工具参数整个 wrapper（不只是 candidate）≤24576 字节；无模型正文截断。
- 传输 schema 仅负责有限 shape/字段白名单/尺寸/绑定格式；局部状态、nature、dimension 使用有界字符串并在同源 domain schema/纯函数判断。这样一个可读但语义错误的局部状态不会在 SDK 参数预校验阶段伪装成网络/工具失败。权限、跨文档 ID、未知字段、越限仍 fatal。**约束迁移而非接受集合放宽**：新写入必须经过 domain 复验；独审须重点检查两 schema 的分工。
- 分类完全调用现有预处理/表，不增加一个 alias，不猜作者归属。未映射 canonical=unknown 并保留 raw/原因；constructor、__proto__ 等保留查找名不给有效 canonical。freeText 两维仍仅 NFKC/trim/lowercase，不擅自下划线化。
- 数字词法、单位边界和单 quote 条件规则不放宽。派生语法仍限原正负/Unicode minus/小数/指数正则；范围、不确定度、locale 千分组等保 raw 且 canonical=null。对语法合法数使用十进制有理数等值的最短十进制 round-trip 检查，Number 必须有限、不能下溢把非零变零、整数须 safe；不一致置 null，不近似比较/换单位/舍入。此为保守派生，不新增可 reported 的原文事实集合；F04 必测精度边界。
- unknown 是合法不足状态，text=null/numbers=[]，可保存 partial；not_reported 仍需经原 not (explicitly) reported / 未报告 / 没有报告 原文明示规则，不能因搜索无结果代填。

## 3. ValidationReport、分项接纳与修复协议

### 3.1 固定分项和报告上界

Host 把原候选数组位置映射为 s<sectionIndex>.c<claimIndex> 或 l<labelIndex>，索引从 0 起，仅为候选索引，不是 PDF 页码。最多 56 claim + 32 label = 88 item。number 的错误路径指向 owning claim；一个数字错误拒整条 claim，不能删数字而保存同条可能错误的 reported 文本。独立分类和其他 claim 不受连坐。

报告含 contractVersion、rulesSha256、attemptId、candidateDigest、可信 documentBinding、scope、layout、outcome、issues、acceptedItems/rejectedItems/unvalidatedItems、truncated；没有正文。layout保存原section顺序/kind/claimCount及各原label的dimension；非法dimension只记null并拒对应label，不能因报告枚举不支持就连坐其他分项。仍最多7分区/56claim/32label，不存被拒事实或raw标签。非fatal报告必须有layout和candidateDigest；unsafe/fatal输入可为null且acceptedItems必须为空。issue只允许规则目录ID、固定stage/severity/repairability及枚举路径/有界索引，不携rawError、任意JSONPath、URL或Key。

- fatal：非法输入/字节界、文档或 parse/PDF/跨文档 block 归属不符、scope 越权、取消/截止/lease 失活。不得发布该候选；已有项也不能绕过最终事务活动检查。
- local：状态/quote/number/标签领域错误只拒owning item及依赖，不连坐无关项。非fatal时accepted/rejected/unvalidated三集合必须互斥且精确覆盖layout声明slot；未遍历项只能是unvalidated。未truncated时unvalidated必须空；fatal不可投影任何项。
- issues最多64，非正文序列化报告最多24576 UTF-8字节。遗漏/溢出须truncated=true并禁止completed、自动修复和成功准入，不用“0 issue”表示未知。已完整验证项可按§3.3保留partial，未遍历slot只能生成有标记的宿主unknown，不得写accepted。
- 候选/报告只在本操作内存寿命保存；本轮默认不落完整候选/quote/反馈。允许持久化上述有限非正文报告；按既有对象相对路径/不可变和操作清理机制处理，失败不能覆盖首因。私人原文落盘需要另一个具体授权。

### 3.2 选择“受限完整候选”，不引入通用 patch 解释器

一次语义修复传原受限候选、候选摘要、固定 owning-item 目标 slot、规则 ID/必要约束和可信绑定。反馈 + 原固定提示 + 文档上下文整体仍受已有 32768 prompt / 262144 请求体界；超界不截断正文，不开始修复。没有 golden 答案、任意异常字符串或可执行路径。

修复返回另一份完整 v2 候选，仍只 submit 一次。Host 冻结原布局、数组顺序/数量、section kind 和所有不在目标集的已验证 item 的 canonical 原始 JSON 摘要；对目标 owning claim/label 可整体替换，其内部数组仍受原界。不得新增/删除/重排顶层 item、修改绑定、未知字段、错误摘要或非目标有效项。任何冲突拒这份修复，不把局部 patch 拼成未经复验结果。

本稿不做任意跨attempt union：修复后的完整快照必须整体复验；修复失败只按下列固定政策回退先前快照。绝不从unsettled ACK候选抽新事实、last-value-wins合并或覆盖人工分支。

### 3.3 R1-02：固定slot、单一选中快照与可独立读回的投影

**选中规则（评测最多两attempt）：** eligible快照必须完整settled/真实退出且有非fatal报告、至少一个accepted item；truncated快照只能作为明确partial，不能启动修复。没有修复时选eligible的首快照（reason=initial）。修复后的整个快照仅在定点冻结条件成立、完整复验outcome=accepted且非truncated时替换首快照（repair_accepted）；第二次仍领域拒绝/partial/truncated、工具/网络失败、无receipt时，一律回退eligible首快照（fallback_previous），不择优拼第二次局部项。首快照不eligible则不生成结果，case.result标failed/host_rejected；只有分类可用也算eligible。取消、到期、绑定/安全fatal及事务活动检查仍优先禁止任何发布，即使有eligible旧快照；结果存在不代表最终事务已提交。

选中结果必带projection={attemptId,candidateDigest,validationReportDigest,selectionReason}。内嵌validationReport.attemptId及其canonical摘要必须与该projection及同一Ledger record的candidateDigest/validationReportDigest一致，且documentBinding/rules/scope一致。非选中报告可按原非正文限额独立不可变保存，Ledger只存摘要；无需被拒正文或已释放候选来找回来源。摘要是字节/结构身份，不认证模型、权限或科学事实。

- **claim不压紧、不删slot：** 结果section顺序/kind及claims长度严格等于选中report.layout；位置[i][j]的provenance.originalSlot必须是sI.cJ。accepted slot保存已验证事实（包括模型合法unknown），provenance={kind:model,originalSlot,reason:null}。rejected/unvalidated slot必须由Host写精确占位：state=unknown、nature=model_inference、text=null、evidence=[]、numbers=[]、missingEvidenceReason=host_rejected_item或host_unvalidated_item，provenance.kind=host_placeholder，reason=rejected或unvalidated。不保存被拒正文，不能把占位声称为模型accepted item。
- **全分区拒绝/仅分类可用：** 仍保留原分区及全部宿主占位，满足claims minItems=1且结果partial。全部item都无accepted时不制造一个空成功Run。
- **分类不合并来源项：** 每个accepted原lN各保留一个model candidate，provenance.originalSlot=lN，dimension须等于layout.labelDimensions[N]，source=model、sourceRef=当前Run。raw/canonical重复也不合并候选；展示values按既有规则去重/排序，candidateCount及冲突仍按原来源分组计算。没有accepted的label不制造model candidate。既有书目/历史model/人工candidate保持原source/sourceRef且provenance=null，不冒领当前attempt；manual override的values、人工作业头、notes和原字段完全保留，不从模型回填人工选择。
- **状态：** 占位、合法unknown、未映射、truncated或整账unknown至少为partial；不得把partial当成功财务收据。repair_accepted也须保留所有attempt账务及失败首因，不能只保留第二次账。truncated不得成功准入；合法非truncated partial仍按原参考比较/独立读回验收，不新增completed-only门槛。
- **存储复验：** F04/F06须重建选中快照的已接纳项及layout/来源映射，按同源规则重新验证quote/数字/分类，并核对projection→report→Ledger及全部originalSlot。旧v1读取、人工分支不适用新字段；新v2缺来源、错摘要、重编号或label去重丢来源均拒绝，不靠现有正文相似蒙混过关。

F02配对例覆盖头/中/尾拒项、全分区拒绝、重复label、truncated、后次无receipt/领域拒绝回退及错attempt/摘要/slot；其静态参考谓词不代替F04/F06真实事务、人工保护或独立读回。

## 4. SDK 正常终态与 §50 请求可行性

### 4.1 不可混同的事实顺序

Host 建 attempt/冻结 grant 与最早截止 → SDK 准备 → 每次请求预留/活动复查 → 流完整性与该响应 usage 校验 → 工具调用（计入同一工具额度）→ submit ACK（received / hostValidationPending / persisted=false）→ SDK 可能继续请求最终 assistant → prompt 返回 + waitForIdle + finalizeResponses → agent_settled/最后 stop/无工具失败 → 管理 worker 真退出 → 完整 receipt → Host domain report → 修复决策或最终事务/独立读回。

ACK 可先于 receipt；接收状态允许 received，而 execution=failed/settlement=unknown。ACK 不是接受、settled、持久化或成功。保留 ADR011 对已交付 chunk/尾帧/初始 signature/redacted 数据的完整计量；不 drain 新网络数据，不吞 cleanup/尾帧错误，不在 ACK 处随意 abort 伪造 stop。

### 4.2 两协议离线 profile 是 F05 必测，不是本稿已证明的机制

| profile 草案 | 请求/工具预期 | 准入条件 |
|---|---|---|
| direct-submit-final | 请求 1 submit，工具 ACK 后请求 2 正常 final/settled；至少 1 tool | 必须由锁定 SDK 两协议 fake-fetch 实证、无漏尾 usage/后续派发，并证明定点反馈已含该合法路径必要上下文 |
| read-submit-final | 请求 1 read，2 submit，3 正常 final/settled；至少 2 tool | 同样实证；连续 read 数目按实际 profile 保守计入，而非把所有路径说成固定 3 |
| 未知或无法证明可结算 | unknown | repair_not_started_feasibility_unproven，不读 Key、不启 worker、不发请求 |

修复前必须满足：此前 attempt 已知可结算、Host 仅领域拒绝、剩余 attempts/requests/tools/tokens/cost 且严格早于共享 deadline；用经审 profile 的最低完整路径和该次请求的保守预留核可行性。requests 不足返回 repair_not_started_budget_insufficient；这不是发起过一次失败修复的账单。profile 不替代每次 fetch 的真实硬限，模型超计划仍首错终止，完整费用可能 unknown。

§50 固定复现要求：首 receipt 2 请求；修复 grant 只剩 2；实际 read/read、submit ACK 后欲请求 3，被 MODEL_REQUEST_LIMIT 在 fetch 前拒绝。两次 read 可在同一请求产生，不能仅用工具数推 HTTP 数。分别记录请求/工具/submit/final/usage/settled/清理，证明第三次未派发；不得把它归成 batch 8 耗尽、超时、token 触限或旧 Letter 工具错误。

**尚未证明在旧 case4/batch8 下所有必要修复路径可行。** 若唯一可证明 profile 在首2后至少还要3，则拒绝开始修复；若业务必须支持该路径，F05 提交 D1 精确数值/成本/上界，不能静默提高。direct profile 的 JSON 例只是契约例，不证明 SDK 或模型会选该路径。本稿不选择新的 SDK 结束 API，不改变 SDK/provider/活动工具集合。

### 4.3 首因、失败与取消

沿现有活动性/已锁存安全错误优先级，不重新排序取消和原先受审首错。firstFailure 是受信有限码/规则的首次拒绝；后续工具/请求 cap/cleanup 单列，不能盖掉先前首因。receipt 已完整且仅 Host 拒绝可以 known；工具/网络/unknown/取消/耗尽不自动修复，费用 cap 下价格/费用未知也不修复。等号截止仍拒绝，事务也复查；已提交后不能因 lease 正确失效回滚成功。

## 5. Host AttemptLedger：所有报告只作投影

Host 在调用前创建稳定 attemptId（parentRunId + 连续 1-based index，经既有稳定 ID 算法），保留 grantId、同一 identity/config/budget/最早截止。一次只能有一个运行 attempt。collector 不再自己的计数猜是否 started，budget 的预留与已报告量也不被 collector reduce 成第二本账。

| 维度 | 允许状态/转移 |
|---|---|
| execution | not_started → running → completed / failed / cancelled / timed_out；terminal 不回 running |
| candidate | absent → received → accepted / rejected；received 可伴 execution 失败，不认证事实 |
| settlement | not_applicable 仅显式证明未派发；running 时 unknown；完整 receipt/usage/真实退出核验后 known，否则 terminal unknown |
| cleanup | not_started → exited / failed / unknown；不把 workerExited 诊断字段当 OS 退出证明 |

- 全体实际 started attempt 都完整结算，整账才 known。已开始但没有完整 receipt 保持全量 complete=null；knownSubtotal、reservations、dispatchWitnesses 分栏，unknown 不补 0、不信用退款/续权。即使未观察 fetch，除非派发边界证明未派发，也不能记 not_started/0。
- 每份 receipt 先独立快照/摘要，再安全追加。重复、错序、跨配置/身份/时间、unsettled、usage 五项不守恒、超 grant/共享预算均拒绝。request witnesses 不替代 receipt；预留不是消费。
- 产品最多 3 attempt 沿 ADR012；本评测政策只允许 1 或 2，不能用产品最大值放行第三次。Ledger 非正文终态快照 ≤8192 字节，最多 3 record；有限状态事件每 attempt ≤8/全体≤24，超界 fail-closed，不用覆盖历史状态腾位置。原 phases 按既有 origin64 / case128 独立保存。
- in-memory Ledger 可持有受信完整 receipt；持久结果只存有限状态/摘要/usage，无正文或任意本地路径。collector 单独保存 receipt/events 的 immutable wx 文件，并把 digest 与 attemptId 对应；文件引用不成为模型可控权限。
- 每条record新增有界candidateDigest、validationReportDigest（未收到安全可摘要候选/未执行settled后验证时为null）。candidate=accepted/rejected必须绑定实际域报告；received ACK但未settled不生成域报告或从中选事实。首因/usage/cleanup仍与此独立，不因有digest就宣布known。
- candidateDigest/validationReportDigest使用递归排序对象键、保持数组顺序的canonical JSON之UTF-8 SHA-256（不带换行，仅安全plain JSON）；无自摘要字段。receipt/events/ledger文件摘要则核对原文件字节，不混用两算法。F03/F04须从共同契约导出实现，不各自猜摘要编码；原配置两摘要算法不变。
- 草案字段见schema；transition、partition、identity/顺序/求和/选中来源及终态互斥由同源纯函数实现。schema检查或本次静态参考谓词不证明生产不变量已落实。

## 6. 版本、存储、旧 Run 与 cache

1. candidate v2 / ValidationReport1 / AttemptLedger1 / eval-report2分开版本化；均仍是未发布草案，R1修订不冒称兼容已落盘的生产v2。新最终AnalysisRun使用schemaVersion=2，保留旧公开字段并增加contractRef、有限validationReport/attemptLedger、projection及逐item provenance；最终总 JSON 仍≤49152 字节，任一单项或总界超限必须显式拒绝发布，不静默删除模型内容。[结果 v2 schema 草案](../design/b09-fix-2/analysis-result-v2.schema.json)给出上述新增字段及原字段；F04 才生成正式契约并完成独立读回，当前不作为生产接口。
2. 既有数据库 analysis_runs.body 是版本化 JSON：不加列、不改 001/002 SQL、不迁移重写旧记录。F04 按显式版本路由 get/persist/cache/读回；事务重建 v2 的已接纳项并重新验证文档/quote/数字/分类/人工头保护。若实际发现需 DDL，先补增量迁移设计再实施，不触正式库。
3. 历史结果 v1 按原版本 validator 只读；旧候选 v1 若显式走兼容入口，先执行旧完整规则再适配，不通过删除错误 normalizedValue 让旧非法候选变合法。没有旧会话/旧失败的自动重分析或“纠正账本”。
4. cache 新身份纳入 candidate/domain/rules/提示/响应政策与 SDK lifecycle-profile 版本及 generation；保留 ADR012 不因提高请求/时间/费用上限任意盐化的约束。完整 budget 规范值另绑定 Ledger/evidence；影响生成/可行性语义的 budget-policy 版本进入 cache，不把完整运行余额当随机 namespace。旧键不删，旧 Run 可读；force 仍须用户显式触发。

### 6.1 本次新发现的持久结果 D3 边界漂移

B09-FIX-2-F02-01（未独立评级，采纳）：当前持久 v1 的 attempt.requests≤4、usage.requests≤8、usage.tokens≤65536，与 ADR012 已批准产品默认/最高不一致。这里只是静态确定的契约差异，不声称之前真实失败由它引起；事实与去向见 design-observations.json。

新结果 v2 的 requests/tokens/toolCalls 形状同步**已经批准**的 32/2097152/64，unknown 的完整计数字段可为 null，原保守预留仅在 Ledger 单列；不改旧 v1 字节或新提运行时额度。实际评测仍 case4/batch8/65536/2048，产品上限不授评测权限。F04 必须先补真实存储入口超过旧界的 RED、v1 读取/人工保护和不一致 Ledger 拒绝，不能只改 JSON 最大值就关闭此项。

## 7. collector、正式准入与 RED/GREEN 矩阵

F03 先从现有 runAnalysisEvaluation 导出同一完整生产入口给 CLI 和测试。不得 AST 截断、复制算法、仅 grep 或 mock verifier 输出。允许注入网络/时钟/自有文件系统/临时库，导入解析、Host 控制流、报告和实际 verifier 必须执行。

### 7.1 R1-01：可合法保存失败的报告，与成功准入严格分离

每个实际进入的case必须保留ledgerRef/ledgerSha256及按Ledger顺序覆盖**全部record**的attemptRefs（ID/index/receiptDigest/eventsDigest），不是只有receipt子集。已启动case即使第一次就无receipt也不得从cases删掉。尚未进入的case在notStartedCases列固定id和有限原因（prior_failure/preparation_failed/cancelled/deadline_exceeded）；两个集合必须互斥、按原两case精确覆盖。准备阶段全部未开始可以cases=[]，但必须有两个明确notStarted条目及边界证明，不能冒充成功。

- receipt/events不存在时对应digest及聚合receiptsRef/eventsRef允许null；receipt与events独立，诊断events存在不代表settled。已知receipt子集逐份保存，missing record不补假hash、空receipt或0。failed形状最多3 record只为保存产品上界内异常轨迹，不给评测第三次权限；成功分支仍严格1或2。
- case.usage是完整usage对象或null，严格等于Ledger.totals.complete。knownSubtotal/reservations另列且等于Ledger对应栏；root.totals同样整账对象或null并新增toolCalls，root.knownSubtotal/reservations逐case求和。未知费用仍null，不把发起见证或预留放进任何消费栏；usage known也仍须校验费用cap可结算条件。
- resultRef/comparisonRef/readbackRef与steps严格对应：result.available带真实结果引用；result.failed/not_reached为null且带有限reason。comparison/readback的passed或failed带实际检查/失败诊断引用、布尔值分别true或false；not_reached为ref=null、布尔值=null及有限reason，不假装执行后失败或成功。失败检查也可封存；stage顺序必须result可用后才compare、比较通过后才readback。failed case可保留已发布的真实结果，不能用根status抹掉它。
- 保存域支持failed case、无收据、unknown全账、未比较/读回及读回失败；**合法封存不等于可通过成功准入**。成功报告必须两case全到达、无notStarted、每case状态completed或合法partial、完整1/2次receipt/events、known全账、比较/独立读回通过、真实退出/预算/最早截止及Key保留等全部原要求。truncated、0/3次、missing/duplicate/reorder、错身份/摘要、unsettled/unknown/余额不守恒明确拒绝。正式provider_live还固定system模式/真实权限和非mock，fixture形状绝不因此被放入正式叶。

正式核验顺序：文件边界/原字节hash→源/构建/配置（保留receipt JSON hash与result canonical hash两算法）→两case及未开始覆盖→结果/参考/独立读回→全部Ledger record/attemptRef一一对应、对有receipt的子集做逐份receipt/events完整性双射→选中projection/report/item来源→共享账/预算/时间。报告文件格式合法不能替代任一步。F03/F06必须真实生产入口复现本次配对例，并证明失败可保存且正式成功准入拒绝，不以本次设计参考脚本充verifier。

### 7.2 原入口与回归约束

- 旧 eval-report1 保留历史可读与原严格单次验证，不给它伪造 Ledger/重贴 v2/hash；新 v2 执行必须完整新链。旧失败 report 原样拒绝。
- 离线真实入口调用同一 verifier 的显式 contract_fixture 检查域，返回 verifiedScope=contract_fixture，不返回 provider-live/Harness passed；正式 CLI/postCheck 固定 provider_live，拒 mock/fixture。正例证明共享控制流和双 attempt 协议，不冒充真实服务成功；错误 scope 漏洞本身必须有负例。不能 mock verifier 的判定。
- F06 必测矩阵：首成；首拒后二成；第二工具失败/断流/无 receipt；两份已知但语义仍错；attempt 间取消/等号截止；ACK 后继续请求与拒绝未派发；0/3/缺/重/错序；配置/文档漂移；unknown 不得升 known；partial + 人工保护 + 旧 Run；完整条件/单引用负例；见证≠发票。每项须走最终 report 与准入，不止 Orchestrator。
- F05 还须锁定 SDK 两协议 fake-fetch 顺序/尾帧测试；F09 新包内 Node/CLI/真实临时 SQLite/独立进程读回。所有既有取消/截止/SSE/signature/预算安全负例保留；先业务断言 RED 再最小实现，准备/环境错误不算 RED。

## 8. 权限、风险和独立检查点

本稿没有执行上述产品测试，没有生产代码、SDK/依赖、golden、预算、SQL、Key 或公网操作。草案 JSON 的静态检查不是业务 GREEN。FIX-1 closed=terminated_without_acceptance，R8 两项仍未独立关闭。

独审优先检查：结构/域 schema 分层是否保持完整安全约束；保守 numeric 派生及旧 v1 兼容；88 项/64 issues/总49152 的可用性风险；完整快照修复的非目标冻结；ACK/receipt/worker 退出顺序；profile 尚未证明时禁止付费启动；Ledger 首因/unknown/预留；fixture scope 不能进入正式准入；存储 v2 尚待完整 schema 的跟踪。

独立R2已接受F02设计，现可在原离线权限内推进F03；R2-N01仅样例原因标注，后续不可变版本已修正，旧样例/70条结果保留。F03-A其后仅获独立R3限定代码接受；当前F03-B新代码仍待独审，不当整个F03完成。F09/F11是另两个检查点，不能由本稿预先通过。D1 具体越界另确认；F10 仍需最终身份/两样本外发/指定 Key/绝对窗/预算的新 D2。后轮、Gate、Actions/Release 或 Git 写操作均未授权。

## 9. F03-B阶段兼容说明（2026-11-15，非最终域契约接受）

F02上文规范不改。当前仅实施Host财务单源切片：内部`pov-analysis-attempt-accounting-1`标明`candidate-1-finance-bridge`，不是完整`pov-analysis-attempt-ledger-1`/ValidationReport/result2/eval-report2。实际book拥有grant/receipt/首因/knownSubtotal/reservations；预算、旧Run和collector同源只读投影，完整unknown为null而不是数字0或已知子集。

兼容快照只含有限绑定/状态/摘要/用量（8192字节）；receipt纯数据指纹前拒getter/proxy/额外字段/越限，不截断，非原文件字节hash。原始文件hash仍另行保留。`candidateReturnedToOrchestrator`只描述Promise交付，不代替submit ACK或领域接纳；legacyValidation只标原v1 validator结果，不是持久化发布成功。`grantId`是Host子授予标识，不是用户D2授权或可恢复余额。

完整收据只在SDK settled/managed exit后回调Host结算一次，再做observer/wx；后续写失败不能抹账或重试。deadlineAtMs保存最早绝对截止，relativeDeadlineAtMs保存原相对窗口，较短Host cap不能改写原相对grant；两者均同步检查等号拒绝，保持原错误码优先级。未加SDK终止API/新预算或在ACK时abort，§50两协议/原case4可行性仍未证明。

旧结果schema1、SQL及历史路径未迁移；usageKnown=false的旧数字仅为保守上界适配，当前collector不能以它结算。F02-01旧4/8/65536界、完整领域来源/报告v2/失败case/未执行steps/正式1或2次准入及R8闭环继续欠交。R3不覆盖新切片；R4其后对旧Run明细迁移缺口changes_requested，最新修复及回归见rounds§9/status，必须新独立复核，不自动进入F04/F05或把S1–S7/F09/F11视为通过。

R4-01补齐仅在预算兼容层提供的只读`legacyAttemptUsage(index)`：按对应Host record的settlement选knownUsage或未知v1预留上界/null，正常及错误分支共用，不从charged/全局known或receipt子集推断。已结算后错误不把known改unknown，不清错误或改成功；unknown不当已消费。该修复不变上述域契约/SQL/schema/限额，不改历史Run；真实自造SQLite与独立只读进程回归不等于provider/App或整个F03验收。

R5随后仅限定接受303ae85c上的R4-01修复，原R4 changes_requested保留；当前登记与证据复核见rounds§10/status。该有限解决不补齐本节明确欠交的完整域Ledger/report-v2/正式准入，不重开预算或外部权限；后续新代码仍需相应RED/回归/独审。

## 10. F03-C1报告保存结构（未闭环）

当前新增report-only生产schema及显式storage验证，只验证安全数据和报告内已申报的case/typed steps/ref/usage一致性；不导入本文/设计JSON到运行时代码。输出明确不验文件/Host Ledger、不是成功准入，not_started/0也不是未派发证明。实际file verifier/CLI前置拒v2，旧v1严格单receipt不变。

完整领域Ledger/ValidationReport/selected/result2、实际collector/sealer报告产出及正式1/2链仍待实施；不得将两attempt的metadata测试当§7全链矩阵。安全界保留原1024文件等限制，未以草案上限提权。新719代码及当前真实回归/九叶证据待独审，见rounds§11/status及新交接；不影响F10新D2/外证/最终包/F09/F11义务。

## 11. R6-01完整/预留互斥必要条件

R6对719的C1 changes_requested；新54dd补case非null完整usage及整账known的精确零预留必要条件，不以null或费用容差当0，亦不从全零反推known。没有要求失败形状所有receipt/events文件存在才可保持已知消费；R4/R5语义不变。

60/51/9实际业务RED后目标60/60/types/repro0，但当前analysis再次1项原deadline用例超时，停止无依据重跑，全源/九叶等未执行。新代码及全部必测/独审未齐，仍review/blocked，不把本必要条件当完整领域Ledger或C1接受；详细不足证据目标见rounds§12/status。
