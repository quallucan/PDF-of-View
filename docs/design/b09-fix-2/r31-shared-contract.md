# B09-FIX-2｜R31 共享契约修订：判定表与版本出口

**2026-11-20，待独立复核，未实施。** [R31](../../harness/reviews/B09-FIX-2.md#L2696) 对 [§48 原草案](r30-shared-contract.md) 要求整改（4 P2、1 P3），仅确认 R30-N2 元数据更正。下文为新设计目标；原草案和 R31 字节不改。产品仍是 §47 `58a0a82b… / 2549c1d5…`，其 [R30](../../harness/reviews/B09-FIX-2.md#L2641) `changes_requested` 与 [停止条件](../../plans/2026-11-20-b09-r29-cross-layer-acceptance.md#证据与停止条件) 仍生效。这里仅缩小和明确下一次共享修订，不把静态反例当实际超支、发布或损坏，也不重做原 F02。

## 1. 选择一个入口，先确立生命周期（R31-01/02/03）

**第一批仅显式离线 `contract_fixture` 新 profile `synthetic-direct-submit-final-2`**（下称 W2）。新增内部窗口格式，不是改 SDK/provider/IPC1 或允许真实调用。正常产品 v1、显式 C6 `domainReceiptEvidence`、旧内部 v2/unproven 路径与旧测试保持原路由；它们不能替 W2 出证。未迁移路径的旧风险不宣布已解决；F06 扩面和实际 ModelService/SDK worker 后续适用性仍须单独证据。`AnalysisService`、Orchestrator、collector 和 verifier 选同一版本；W2 与 C6 opt-in 同时出现直接拒绝，不隐式降级。

### 1.1 一份不可变观察，不让封存再解释外部对象

1. `AttemptLedger` 先登记 `attemptId/grantId`、原 grant、最早 deadline。内层 model 调用紧前复查批次/Host 截止（等号拒绝）和取消；已授予但未调用仍封存该笔原预留，未授予不造账。回调由已绑定本笔的 Host 窗口闭包接收，不信模型提供的 attempt ID。关闭旧笔的回调不得改旧账或计入新笔；活跃 case 按原身份锁存错误并在续授/事务前拒，已提交的事务不作事后回写。
2. 每次 `onDiagnostic` 在绑定窗口**入口**只对外部对象执行一次安全非正文投影：先拒 proxy/getter/非法键，取 own data，规范化后立即冻结。Host 和 collector 消费同一不可变值；`finally` 只保存已接纳的快照，不能再取原引用读字段。事件、通知收据也保持一次来源取样：通知当刻保存 canonical 安全收据原字节给 Host 和诊断用途，不能结算时再读调用方的原对象；返回值若另载 receipt，仅按安全快照核一致性，不允许它替换首次通知。诊断 sink 或写盘出错不替换已锁存首因。
3. 在同一窗口对规范化 phase 检查每 origin 的 sequence 严增、elapsed 非递减、`trace-truncated` 之后不再接收该 origin 为合法前缀；不同 origin 不相减。只保有界合规 phase 前缀（现有 origin 64、case 128 条观测；被拒输入也消耗采集槽），记录“截断”和“形状/顺序拒绝”两类状态。`fetch-start` 仅认 worker、正整数序号，不认未派发的被拒请求、普通尾部或 `tool-end`。窗口折叠保留 grant 内不同合规序号数与安全投影中的最高**正观察**序号。后者包含顺序异常但已取到的安全正观察，只可作为保守反证，不能充合规计数；不安全 shape 没有可采信字段。若后续观察超出附件可保留条数，用固定宽度摘要继续折叠已观察的正见证，并标截断，不能清除已锁存的矛盾，也不增加附件上限。
4. **两种输入不同**：通知前投递合法 `fetch-start(2)`，随后改原对象为 3、没有再投递：Host 和附件都只见 2；独立的下一次投递 3 则必须见 3。反向变更不得抹去先前投递的 3。没有足够序号只意味着证据有限，既不推断 0 派发，也不估算消费。合法 `trace-truncated`／空观测本身不是协议或财务错；已见不安全 shape／顺序拒绝只锁存受限的证据故障，不能凭空否定一份独立可信收据。W2 不得用该故障路径发布或成功准入；如果同时有可证正见证冲突，另判财务拒绝。

### 1.2 两层调用、一个结算点

```text
外层 Host await collector.wrapped.analyzeCandidate(本笔窗口)
  collector 发起内层 model.analyzeCandidate（活动性已复查）
    第一次 onReceipt → 安全收据入暂存，冻结当时的有界事件/相位截面
    之后同笔 phase 仍进入该窗口；晚事件/重复或矛盾通知只能锁存，不能补齐首次协议
  内层 model 已 fulfilled 或 rejected（或 grant 后实际未调用）
  → wrapper 在 return/throw 的共同收束点，先关闭该笔窗口，再同步交给 Host finalizeOnce
  → Host 完成一次财务判定；只有现在才允许读 known-only 领域收据
  → wrapper 封存非正文诊断/适用收据并向外层返回/抛错
  → Host 按已完成的同一账，做选中/失败决定；事务前再查取消、截止和 case 锁存
  → 最终账与报告封存；文件可读校验 → 业务成功准入（两件事）
```

- 外层持有账、签发关闭句柄，wrapper 只交付冻结窗口、首次安全通知和有限内层结局；不能声明 usage 已知、不能给自己 grant，也不能伪造清理证明。未显式通知的**正常返回**只有在原入口支持时才以返回收据作唯一通知（截面即关闭时点）；异常返回不造通知。通知时可锁定明确财务拒绝与 profile 失配，但不能把暂存称为 `known`、清预留、输出领域收据或允许续笔。`finalizeOnce` 必须在成功和失败两支都先做；重复关闭或失配句柄不可二次入账，异常不进入成功或执行回退绕开它。
- 第一次通知按事件前缀立即核成功 submit、配对工具数与通知的 `toolCalls`、`model-settled` 和无晚补齐；不依赖已经结算的领域收据或 `usage`。未通知的合法前缀没有这项协议错。W2 保留知/未知、协议故障、有限网络尾因彼此独立，账务矛盾即使无通知也锁存不可回退。原取消、deadline、授权、文档与安全拒绝优先级不变；不以 R31 改写真实 SDK settled/exit 语义。
- 仅已关闭且可信结算后可交出不可变**结算收据**；W2 不调用 C6 `createDomainReceiptEvidence` 的通知期 `prepare`，不为满足它而提前 `known`。W2 最终账（含验证/选中来源）另在 Host 产出，不把结算边界快照冒充终账。**旧 C6** 继续原次序：通知回调由旧 Host 结算 → inner return 或 `finally` 读 known-only 并各自尝试写一次。保留 C6 的通知后尾错已结、独立 sink 失败不退款不重试、unknown 无领域收据、边界账非终账的原具名回归；没有用 W2 GREEN 证明 C6 已迁移。

### 1.3 决策表（原入口业务 RED/GREEN 均待实施）

表中“完整预留”是**本笔原 grant**，前笔已知小计不变；`known` 独立核 receipt 绑定/usage/settled/退出声明及适用限额（合成声明不证明 OS 或计费）。下一 case 只在当前 case 已完成全部成功条件且批次可继续时允许。`可读失败` 指真实失败材料结构和绑定通过，不会得到成功准入；没有成功封存的 I/O 错不冒充“文件可读”。

| 条件及最小对照 | 结算／终因 | 回退、续笔、存储 | 文件须判定 |
|---|---|---|---|
| 首笔已结 2；续笔 grant=2；只有合法未通知前缀，普通断流 | 全量 `complete=null`，本笔完整预留，无领域收据；`MODEL_NETWORK_ERROR`，无凭空协议错 | 先前合格快照可按原规则作为 partial；自有对照 `resultRef` 有值、1 Run/7 AI；不得续笔/开下一 case | 真实失败可读，但不准入成功 |
| 唯一变化：同笔实际交付 `fetch-start(3)`，仍无通知而断流；另测只有越 grant 序号、以及 `1…32` 跨笔聚合 | 锁存财务拒绝 `ANALYSIS_USAGE_INVALID`，通常网络尾因另列；仍 `complete=null`、本笔完整预留、无领域收据，不能说实际派发 33 次 | 不回退、不续笔、不启下一 case；`resultRef=null`、0 Run/0 AI | 合法封存的矛盾观察可读但不准入；伪报为已知结算/合法 partial 的材料不同于真实失败，须拒其声明 |
| 合法 `fetch-start(2)` 之后只复用对象改成 3，通知/返回报 2；对照确实新增投递 3（在通知前或后到 close） | 第一个仅见序号 2、不同数 1，可结算；第二个不论时点都锁存不可信、保持完整预留 | 正常版本按原条件选中、发布；新投递矛盾路径 0 Run/0 AI，不回退或重授 | 文件以同一快照为准；已绑定的正见证与账/收据矛盾即拒成功；不存在的投递不虚造 |
| 工具事件一对、已 settled、可信费用/用量与 grant 一致，但通知报 2 次工具；对照完全匹配 | 仅 profile 错：结算一次 `known`，本笔零预留、领域收据有值；锁存 `B09_EVAL_PROTOCOL_EVIDENCE_REQUIRED`，不冒报财务失败 | 无回退、0 Run/0 AI，不作为下一笔或下一 case 成功依据 | 可读真实已结失败；不能因有账/有收据准入 |
| 同样不配对，但通知 `usage=null` 后普通断流；对照通知完整匹配但 usage 未知 | 两者 `unknown`、完整预留；不配对保留财务拒绝、协议故障和有限尾因。完整匹配只报原财务未知/尾因 | 两者均不回退/续笔/发布 | 失败可读，不能让缺领域收据掩盖已知协议故障 |
| 匹配的可信通知后普通尾错或只发生诊断 sink 失败（没有财务/协议/安全冲突） | 已证消费保留 `known`，单次结，普通尾因/封存错单列；不得因 I/O 重新结算或退款 | 普通尾错仅可按原规则选先前合格 partial；封存或协议安全拒绝不能伪造成功。原先取消、过期、越权仍不发布 | 缺必须文件拒准入；不得用旧快照冒充新成功 |
| 到期/取消或迟到旧笔与本次匹配失败；合法活跃对照 | 不新发；已完成账事实不反向抹除，未可信结算保留原预留，原因保持原优先级 | 取消/deadline/安全或 case 关闭违规不准后续 grant / 事务；封存前已写结果按原事务不追改 | 不把旧关闭窗、缺失附件或迟到回调当下一笔成功 |

## 2. 原 grant 来自两级确定性预算（R31-04）

1. 新报告先验证文件/版本/构建/配置/原 policy 摘要和固定两 case 顺序；在 `CASE_INCOMPLETE` 成功分流**之前**复验可证的预算。只在 W2 确定性批次策略中，以已证前一成功 case 的 `knownSubtotal` 从固定批次 `(requests=8, tools=32, tokens=65536, cost=0.1)` 逐项扣减。共享 case 投影需**精确**给出 `attempts=2`、`requests=min(4,left.requests)`、`tools=min(16,left.tools)`、`tokens=left.tokens`、`cost=left.cost`、`maxOutputTokens=2048`。已失败/unknown/无最小余量的 case 后不得出现新 case；保留原合法未开始原因和批次停止。用于精确复算的已结小计须有版本适用、已核原字节的逐笔收据交叉约束；必须依赖的既有小计若因文件未写而证据不足，保留同一 Host 实际已知账的失败投影、另标 `needs_evidence`，不拿报告自报金额继续倒算新 grant 或成功准入。已有绑定和收据足以反证时按矛盾拒收，不降格为缺证。
2. 用 Host `begin` 同一纯投影，从真实 case policy 扣按顺序已核的前笔已知四维，核本笔原 grant。已授予的未知末笔 `reserved=原剩余四维`（无 cap 为 `null`），包括授权后未调用；已知本笔复核原约束，预留全零。不能给未开始或无政策证据的旧材料重造 grant。金额只用 Host 同一顺序/精度；不累加“看见”当 usage。case 开始/实际建立预算的时钟采样不同，`0<timeoutMs≤45000`，有首笔时须证 `startedAtMs < ledger.deadlineAtMs ≤ min(batch.deadlineAtMs, startedAtMs + timeoutMs)`；**不**反推精确 `Date.now()`，未授予不编造首笔，真实到期失败终止时间可在截止处或之后。产品可独立收紧预算，不套评测固定值；历史无 policy 仍按旧必要条件读，不能取得 W2 资格。
3. 配对 `(case工具上限, 前笔用工具, 末笔预留)`：`(16,1,15)` 正常失败可读（非成功）；`(16,1,1)` 在逐笔 grant 复验拒；即使配置和摘要一起改至 `(2,1,1)`，也先在**批次→case**精确配额拒。金额/Token/请求同理手持可证有限材料，保留无 cap、真零和非确定性产品 policy 对照。

## 3. 修复可行性、结果与适用层（R30-03/06/N1、R31-N1）

- **同一 profile/编码/预留运算。** Host 以实际 `JSON.stringify({prompt})` UTF-8 长度建预留；文件只使用版本绑定的公开固定 overview 模板、绑定说明、固定反馈引导、必有字段外壳与两个 64 字符摘要的下界。以 `{}`/`[]` 表示未知可变部分的最短编码，合成一个待编码字符串再编码一次，不叠加转义、虚构旧正文或用事后收据低用量。将字节下界带入同一 context/token/cost 预留，第一份留存再核第二份；通过下界不等于通过实际预算。已有上限 2,048、两请求时：3,000、4,096、**4,122** 都须拒；仅不可省反馈的 211 字节编码进同一信封已是 226 字节，至少需 **4,548**；连 4,548 也只是下界。绑定当前公开 overview/固定外壳的静态设计样本为 3,085 编码字节，即 10,266 tokens 的可证下界；实际代码应从绑定资源和同一编码推导，不硬编码这些测值。保留真正有余额且 Host 预留成功及 R29-N1 不猜反馈长度的对照。
- **仅本 Run accepted 模型标签**抽取原四字段，用候选 label 同源 shape（唯一 ID、原 raw 长度、格式）及 V05 后再校验归一化、槽与来源；重复 ID 或超长只改单槽的反例不得重复计为命中。继承/人工不套该 schema，有理由缺证合法 partial，显式人工覆盖优先。
- **无 parse 也有必要约束。** 新结果结构层先核 `0≤selected≤min(indexTotal,2)`；`indexTotal>24` 必须截断。`indexTotal=selected≤24` 或 `selected=2, indexTotal≤24` 时，与现行初选上限合用已排除索引截断及“少选”，必须 `truncated=false`（例 `1/1/true` 拒）；`4/1` 无源时不能判断是否另有匹配，有/无截断都不从文件猜。带绑定 parse 的事务/历史才按真实匹配数和证据归属核双向关系，parser partial、report truncated 不是 context truncated；不重放旧提示或现人工数据。M1 验证器仍只收 overview；`1/1/true` 的无源对照在共用结果结构入口验证，不开放 detail 文件准入。

## 4. 版本、摘要、历史与尺寸出口

| 路由 | 写入／文件 | 事务／历史／缓存 |
|---|---|---|
| 旧产品 v1、C6、旧实验 v2 | 旧形状/时序不改。C6 边界 Ledger1/2 仍标 `receipt_boundary_not_final_domain_ledger`；历史 Eval2（window v1）按原身份可读，不出新 W2 成功证据。原 B09 provider-live v1 路由保持，拒 mock 和新 v3 | 原 v1 和合法旧 Result2/Ledger1-2 走各自原验证，历史访问不触发 ModelService。原冻结 `witness-second` 末笔 Ledger2 `observedRequests=3` 原义和字节留存；不换算；`label-reason` 的 Result2 内嵌 Ledger1 仍按旧版本读 |
| W2，明确本地合成入口 | 候选 2、ValidationReport 1、收据字节不变。新 `pov-analysis-attempt-ledger-3`、`policyVersion=pov-analysis-attempt-policy-2`；根 Eval3（`pov-analysis-evaluation-3`），每笔必须绑定其唯一窗口；authorization 根材料还须显式绑定 W2 与确定性 batch→case 策略，不以任意自报 policyVersion 激活。`verifiedScope=contract_fixture`，不能落入旧成功验证或 provider-live | Result3（候选仍 2，`contractRef.lifecycleProfileVersion=synthetic-direct-submit-final-2`）只允许内嵌 Ledger3；持久化/独立只读/历史均显式分流、同一源绑定，旧键/SQL/旧行不改。原 `schemaSha256` 保留为原候选 harness 资源包身份，不以它替代新 Result schema 的版本选择 |

**W2 序列化（拟定，供同版审查）。** 每个实际授予 record 必带 `w=[i,n,h,k,e,p,f]`，严格七个有界整数：`i=0/1` 是否实际调用；`n=0..32` grant 内不同合规序号数；`h=0..33` 安全快照中的最大正序号，0 表示未观察到；`k/e=0..128` 第一次通知所保存的 phase/event 前缀长度；`p=0/1/2/3/4` 无通知／安全显式／安全返回／不安全显式／不安全返回；`f=0..31` 标志位 1=phase 截断、2=形状/顺序拒绝、4=肯定协议故障、8=越 grant、16=与已观察通知的请求声明矛盾。若无通知 `k=e=0`，不是称实际没有事件；若授予未调用则全 0，只接受特定未调用终态，不把它当零消费/退款。`n=0,h>0` 可表示纯越 grant 的正矛盾，不标“证明未派发”。已确认矛盾必须有相应有限首因/故障；无收据也能确定 bit 8，不能凭猜测置 bit 16。用 `w` **替换**旧 `dispatchWitness`，总计字段更名 `grantWitnesses`，不静默改变旧字段意义。已知前笔 `n≤h≤实际收据请求≤grant`，未知末笔 `n≤min(grant,h)` 且不再授下一笔；按原剩余 grant 因此总计自然 ≤ case 请求上限，不能裁总数或丢矛盾去适配 32。3 record 是既有有界 Ledger 的尺寸校验，显式 W2 评测仍最多 2 笔。

**文件绑定。** `Eval3.attemptRefs` 按固定 case/attIndex 路径和同一 `attemptId/grantId` 核终账原字节 `ledgerSha256`，与 `receiptDigest/eventsDigest` 一起引用有界 phase 原件 `phaseDigest`，并绑定首次安全诊断收据的 `noticeDigest`（没有安全原件用显式 null，而非编造摘要）。`w` 在 Ledger 原字节内，不靠可选旁证做版本切换；各摘要与根清单/归属相符，禁止跨笔拷贝、摘要复用（相同原字节如空诊断前缀本身不禁止，只禁止错归属）或以 `phase=[]` 证明零派发。文件使用同源 predicate 核已绑定正见证/通知/收据；完整且无拒绝的范围可精确对 `n/h`，截断/顺序拒绝时只能验证前缀下界、摘要状态和可判的矛盾，不能反推未观察部分。新成功须有可核 W2 窗口、已列合规文件与原有完整事件/收据/读回；必需件缺失是 `needs_evidence`，不回退旧验收。失败中本来无通知、无事件或因真实 I/O 缺件可记有限缺失，不把 `failed` 当伪造 scope/identity/预算的豁免。结果历史仅持角色绑定的终账，不需要旁证附件才可读取；不声称其独立证明了附件、权限或 SDK。

**非 force 路由。** `prepare`、`run` 与 Orchestrator 复用 W2 profile/cache marker（已有 `lifecycleProfileVersion` 入 key），`expectedCacheKey` 仍严格一致；即使持久旧行误报同 key，也不能作为 W2 命中，版本不符明确拒绝而非转用旧结果/隐式真实重跑。本地 `get/history` 可读合法旧 Result2/Result1 而不执行模型。新同版本缓存仍需源/版本/上下文绑定与人工保护；collector 真实业务用原显式 `force` 生成当次报告，不将缓存命中当新验收。产品 v1/unproven 的旧非 force 行为/旧键保留。

**编码预算（静态实算，不是产品验收）。** [检查输入与输出](../../../artifacts/B09/B09-FIX-2/20261120T052219Z-r31-contract-revision/design-byte-check.json)用 Node24.22.2 实际 `Buffer.byteLength(JSON.stringify(...)+LF,'utf8')`：

- 3 条 Ledger 的编码宽度上界 **4,947 B（含 LF）**：以现有 ASCII ID/摘要界、最长枚举、安全整数、每个有限数值保守 32 编码字节和最大的 `w` 组合（允许实际状态互斥的宽度同时出现），另编码三笔终态形状 **4,237 B**。均在原 **8,192 B** 内。不给 Ledger 填裸 phase 原文、附件原件或文本；原 receipt/events/phase 外置及节点/深度限制不提。
- 收据沿原 canonical 紧凑 JSON+LF，**新增 0 B**；合法原自有实物 785 B。**24,576 B** 的原件界含 LF；超界不变成已知、不可发领域收据，只留原有有界拒因、预留和失败终态。用含 JSON 转义的合成编解码负载实算 24,576/24,577 的边界，不把负载当合法业务收据。
- Result3 外壳仅同宽版本值/同长 profile 加内嵌替换；`w` 属性（含逗号）最大 **27 B**，旧 witness 最短 **60 B**。等形状至少一笔的老合法 49,152-B 紧凑正文，含 LF 的新等形状编码保守上界 **49,120 B**。自有同形状宽度投影实算 14,168 B（旧紧凑 14,248 B，非新结果通过）；异形或原 schema 允许但总字节大的内容**仍必须**以实际编码检查，不从结构承诺一定容纳。DB 紧凑原字节不带 LF；新 `result.json` 紧凑+LF（新读回核紧凑 DB 字节，不混用文件 hash）。硬限 **49,152 B**，用 UTF-8 合成边界载荷核 49,152/49,153；越界拒 publication、保留能读的独立终账和有限错误，不裁正文、修订、定点报告或见证凑界。新结果不保证对所有应用形状及 wrapper 已验证；实际 writer/reader 边界断言待业务验证。
- 原 origin phase 64 / case 128、合成事件每笔 128、账事件每笔 8/整账 24、收据/结果/报告读取及原节点/深度限额保持。新增的是固定宽度元数据，不新增原始观察槽、不定向扩大附件。尺寸或版本与当前边界不兼容，停在该点给具体 D1 对比，不默认提高限制。

## 5. 处置与交回

| R31 项 | 采纳原因及实现时最小验证 |
|---|---|
| 01 · P2 | 只共用谓词仍可能读到被重用后的不同值，采纳一次冻结投影。按表实际运行修改 2→3、不改/重复投递、真正新增 3 及反向尝试，对比账/phase 原字节/文件结果 |
| 02 · P2 | 采用上表不可回退的越 grant 与纯协议、普通尾因拆分；真实 fixture 对照三个 `resultRef`、Run/AI 计数、原预留/已知小计/整账和准入拒因，不以同一个 `failed` 代替 |
| 03 · P2 | 给 wrapper 内层 fulfillment/rejection 及 Host `finalizeOnce` 明确先后；保留 C6 旧路由/已知尾错/双独立 sink/不重试对照，测 W2 正常与抛错都关窗后才结算/写领域收据，旧 C6 不能提供 W2 成功证据 |
| 04 · P2 | 两层预算用同源确定性函数；同一绑定报告的 16/1/15、16/1/1、2/1/1 要分层判定；对照前 case 已知与真实失败、过期/合规未开始、缺 policy 旧读与产品更紧策略 |
| N1 · P3 | 采纳无源可证等式/上界；共用结构拒 1/1/true 而不从 4/1 猜匹配，用实际带源事务和历史验证双向关系；不新增 detail 验收叶 |

R30-N2 仅据 R31 登记元数据独立关闭；§47 133,926 ms/十组、§45 201,479 ms/六组原件不改，两者均非正式 B09 时长。R30-01–06/N1 和上述 R31 项仍未实施/独立关闭，原 R29 明示的合法对照保留。独审此修订（含实际编码计划）之后才从**真实** Host/collector/verifier 和自有临时库补业务 RED，再集中实现、重跑邻接及受影响回归，用同一新 source/build 交未参与实现的 Orca 会话复核。不是为每个 helper 加审批，也不重复审 §47 或先扩 F06；两类冲突没有独立消除和依赖满足前继续暂停。

原 §50 的 ACK 并非 Host 接受、SDK settled/退出或完整账，第三次尝试在 fetch 前被挡；两协议与 SDK-R 三风险未由 W2 整改解决。S1–S7、F09/F11、严格 A 全源/九叶、当前适用包与实证、F10 新 D2（绝对窗/预算/Key/外发）保留。不为实现版本路由向用户申请默认提限或变更协议；具体超 D1 才另确认。无旧授权恢复、真实调用/凭据/发布、Git 写入、Gate 或下一轮。
