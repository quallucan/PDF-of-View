# B09-FIX-2 审查记录

## R1 — F02 设计检查点：两项 P2，需修订后复审

审查日期：2026-11-15；记录时间：2026-11-15T07:28:32.841Z。

**结论：F02 changes_requested；整轮仍 needs_evidence，不通过 F02，不放行 F03。** 当前目标是设计草案，不是产品整改完成件。下述两项是静态可定位的契约缺口，不是本会话运行测试或真实服务得到的失败。F09/F11、父 B09、任何 Gate 均未通过；不修改 status、任务状态或原审查结论。

### R1.1 审查者、独立性及权限

- 可见身份为 pi 宿主 API AI 助手；本会话未获可核验的精确 provider/model 标识，不能声称已验证 GPT-6 Astra。没有切模型、读取认证、创建 Agent 或嵌套会话；不重新索取 00 已人工放行的身份材料。
- 本可见对话只有此前只读工具不可用的暂停及本次审查，未包含设计/实现上下文，本助手未参与被审 F00/F01/F02 设计、产品实现或真实执行。本次按与实现分离的审查上下文工作；这是可见会话范围的说明，不以文件/hash/模型名称认证独立性，也不自称继承旧 R8 审查者身份。
- 先读 ADR003，再读 ADR002；另读实际 AGENTS、status 当前 repairRound、FIX-2 轮次/计划/设计、主计划 B09、ADR009–012 的适用边界、ADR013/014 草案、FIX-1 closeout/R8 和交接原件。未把旧历史“当前”当权限。
- 未运行测试、AJV 校验脚本、build/typecheck、产品 CLI、SDK、正式 verifier、SQLite 查询、凭据/probe、DOI/provider 请求或任何收费复现。未读/hash/copy key.ps1 或副本；未修改 Git、环境、依赖、源码、测试、status 或 Gate。唯一有意仓库写入是本报告，原审查历史不改。

### R1.2 精确目标、真实差异及新增文件

证据根 E = `artifacts/B09/B09-FIX-2/20261115T054150Z-f01-intake-f02-design/`。

- 起始和写入前 HEAD：`419323634caa5a0141882bf9567b378fd05209ee`；index 空。审查前 Git 状态为 **29 项 tracked 改动、291 项 untracked**，包含大量此前工作；不是本轮 320 个文件的补丁。只记录被排除敏感路径的 Git 条目，不读取其内容。
- F01 入场排 Key 的 tracked HEAD binary diff：1347078 字节，SHA-256 `2cd28472fc8753f1dc8fe8b5703bb71410a2697c58bd8866a68440e7b201860d`（保存入场原件）。当前实际重新读取的同域 diff：1352478 字节，SHA-256 `654c5838e87f78294bca3bc43e7c58f04d13673093e37f2aedd538985049a666`，与 E/review-fingerprints.json 一致。
- E/review-fingerprints.json 自身 SHA-256：`0b96bab4f3d58366f0c5f1af65a91c031cdb16f34384d46e0d59a900213d81e0`。其中 **11/11 文档、24/24 证据文件**当前字节匹配；11 份 phase patch 及 5 份修改前快照亦匹配。没有用 tracked diff 代替未跟踪文件审阅。
- 对 E/entry-baseline.json 的 326 个公共文件逐字节比对：321 未变、5 个已声明文档/状态变化、0 缺失；另有 6 个已声明新增文档。独立读取了新 ADR013/014、两个 schema、rules 和全部 22 个 example（重复结构按差异分析），不是只看文件名或 diff stat。
- 四个 Markdown 修改件另以实际 git diff --no-index 对入场快照与当前文件读取差异；status 用前后 JSON 逐字段比较。其他轮次、三个 Gate、repairRoundHistory 未变；原开放 finding ID 无删除，仅新增既有交接所述 F02-01。整棵历史 dirty 树不归属本次设计改动。
- 当前 build-manifest SHA-256：`4409e33da9eaab131af5a8e3b1f7eb7a04ed6fa8a878ec75eeaaa3cdb8877242`。只读逐项比较其清单，**259 source、1647 compiler inputs、137 outputs**全部字节相符；source map 的摘要仍为 `bbb2859a02a8f295d0738b98446a7393ef974c3e98e326dce5232d110138c941`。这只是已列文件的字节身份比对，不是重建依赖闭包、build:repro、包运行或正式准入重跑。
- 设计文件清单如下；M/A 仅按 E/phase-changes.json 相对 F01 入场定义（5 M + 6 A），不等于相对 Git HEAD 的新增状态。

| 当前目标文件 | SHA-256 |
|---|---|
| `docs/adr/013-analysis-contract-and-attempt-lifecycle.md` | `efc5b54c366af652ba5bda04534469404dbaf860a4e7da059eca1266130e52cd` |
| `docs/adr/014-component-evidence-applicability.md` | `95b989ef8fd72e9e0f1a024c2c98ea203963d802804c25ac73b8924654c735a4` |
| `docs/design/b09-fix-2-contract-redesign.md` | `a038a81ff6978786e3b786d05a5d3ed5618ca45a39040b043847fa528f2c1414` |
| `docs/design/b09-fix-2/analysis-result-v2.schema.json` | `98960ada3c32a608bd933eced0b77b51113b4527e2db39a1c756aa30ef98ebb1` |
| `docs/design/b09-fix-2/contracts.schema.json` | `6a928f5c6e1da0d7bd474da81a54a1842f5a830ffa1c8bcad7cfdf69c9cd2bc6` |
| `docs/design/b09-fix-2/examples.json` | `081529e221cd7db696f3aebf780da49de7eceea6da68653fed9e4b92e1c91617` |
| `docs/design/b09-fix-2/rules.json` | `5cf25a1ec18f6041efbb1cec49fe0754d0700dfc0d2f285a8cff8807eb80c08b` |
| `docs/harness/project-memory.md` | `e288153426e1341c11c98958d3f41102f811f4afeede74176760a0a151a5b08d` |
| `docs/harness/rounds/B09-FIX-2.md` | `efe9c4e4900b8313c275eb7fa996d6ac5819a80e23b3399927d7259578a4f2fb` |
| `docs/harness/status.json` | `74611079cc475027a3cffb2e05da1ddc3190969dfc283e5303ddef34b3d030b9` |
| `docs/plans/2026-11-15-b09-fix-2.md` | `01fc23a02b99654a14889642ffe9c68fc72a8682972453487e23e09ed94a85c8` |

原 R8 对 a8feaa 的限定接受不覆盖 bbb 账务增量或本次设计。R8-01/02、父 B09-R5-01/E01、声明债务及 F02-01 的后续责任继续保留；本报告不代为关闭。

### R1.3 P2 — B09-FIX-2-R1-01：缺收据失败无法按同一报告契约完整表达

**位置：** docs/design/b09-fix-2/contracts.schema.json:809–847（usage）、1283–1312（attemptRef）、1314–1453（case）；对照 ADR013:33、108–112、129–135 和 examples.json 的 ledger-ack-received-not-settled。

**静态事实：** Ledger 明确允许已启动 attempt 的 receiptDigest/knownUsage 为 null、settlement=unknown；但 case.attemptRefs 中每项都必需非空 receiptDigest/eventsDigest，case.usage 又引用 requests/toolCalls/tokens 均为非 null 整数的 usage。即使 case.status=failed，也必需 resultRef/comparisonRef/readbackRef 等成功后段引用；没有相应失败分支或未到达原因。ADR013 同时要求失败保存终态，以及 ledger/result/receipt/events 的对应关系。二者尚未形成可执行的一致契约。

**触发条件/推演（未执行）：** 重用设计本身的 §50 形态：attempt1 有完整账但 Host 拒绝，attempt2 已派发、收到 ACK 后请求上限失败，无完整收据；whole usage unknown，比较/独立读回可能未到达。要在报告中保留这个已启动 case 和两个 attempt，第二个 attemptRef 没有可填写的真实 receiptDigest，完整 case.usage 也不能用 null。只保留已有 receipt 子集会失去全 attempt 对应；写假摘要/数字会伪造事实；省略整个 case 又退回“实际启动但 cases0”的可诊断性缺口。根 totals 可为 null 并不能解决 case/attempt 层的表示冲突。

**影响：** F03 要贯通的单 Ledger、失败 unknown 和正式报告会在接口处再次分裂。这里不是要求 failed 报告通过成功准入，而是要求失败事实能够合法、无损地封存，再被成功准入明确拒绝。当前唯一 evaluationReport 的 schema 形状正例使用 cases=[]，因此保存的 16/16 并未覆盖任何完整 case，更未覆盖此失败路径；它明确只声称形状检查，没有冒充 live。

**最小修订：** 在 F02 冻结成功/失败报告分支（或明确版本化的伴随 failure 契约），保证每个实际启动 case/attempt 均可引用 Ledger。缺收据、unknown 完整 usage、未执行 comparison/readback 用类型化 null/原因表示；已知小计与预留另列。若 attemptRefs 专指已结算子集，必须明确其与全部 Ledger attempts 的覆盖关系及失败入口，不能仍宣称全体 receipt 双射。成功分支保留原 1/2 次完整结算、预算/截止/真实退出/独立读回要求，不放宽通过门槛。

**后续必要负例：** F02 增加非空 case 的单次/两次成功、首 attempt 无 receipt、首 known 后续 unknown、比较未到达和读回失败的完整 JSON 正/反例；F03/F06 让这些情形走真实 collector→报告→正式 verifier，失败报告必须可保存且拒绝成功准入，不能漏 case、补零或造 receipt。无需为设计修订提额或收费复现。

### R1.4 P2 — B09-FIX-2-R1-02：原 slot/attempt 到最终 partial 的投影与来源绑定未冻结

**位置：** ADR013:54–69、99–112、116–119；docs/design/b09-fix-2/contracts.schema.json:707–807（ValidationReport）、848–1147（attempt）；docs/design/b09-fix-2/analysis-result-v2.schema.json:371–438（claim）、489–603（finalSection/classificationCandidate）。

**静态事实：** acceptedItems/rejectedItems 只记原候选 sN.cN/lN 索引。ValidationReport 没有来源 attemptId；Ledger attempt 只有 candidate 状态，没有 candidateDigest/validationReport 摘要关联。最终 claim 没有原 slot/来源字段；分类仍以 Run 级 sourceRef（样例为 synthetic-run）表示来源，而非原 lN 或 attempt。草案没有定义这些索引经过拒项删除、宿主 unknown 补位、分类归并后如何对应，也没有规定多次领域拒绝时最终选择哪个已验证快照及如何绑定其报告。additionalProperties=false 使实现不能临时添字段而仍声称遵守此草案。

**触发条件/推演（未执行）：** 同分区原 c0 被拒、c1 有效，l0 有效；修复失败后按设计保留先前有效项。若压紧 claims，原 s0.c1 变成结果 claims[0]；若保留位置并生成宿主 unknown，则需说明该占位不是模型 accepted item。若整分区均拒绝但分类可保留，finalSection.claims 的 minItems=1 同样需要确定的宿主投影规则。再遇两次均有已结算领域拒绝时，仅凭两个 rejected 状态和一份未绑定 attempt 的报告，无法核验保留事实究竟来自哪个快照。当前成功型 result 例未规定这些情况。

**影响：** S2 承诺的“保留原 attempt 来源”和 S4 的 result/ledger/report 对应关系不足以实施/独立读回；实现者必须另外发明身份、补位或快照选择政策。不能把这个接口缺口留到 SQLite 复验时只校验事实文本，或依赖已经释放且默认不落盘的完整候选恢复原位置。此项不声称当前生产 v1 已因新设计发生数据损坏。

**最小修订：** 选择并明确一种无歧义、受限投影：固定原 slot 并标明宿主占位，或持久化受限 originalSlot→结果位置映射；为最终选中快照绑定来源 attemptId/candidateDigest/报告摘要，并说明与 Ledger 的一致性。冻结多次拒绝、修复失败、truncated、整分区全拒/仅分类可用时的选择及状态规则；不要求任意跨 attempt union，不保存被拒正文，不覆盖人工分支。可以采用等价的确定性编码，不强制某个字段命名。

**后续必要负例：** F02 提供上述 partial 的完整结果与报告/Ledger 配对例；F04/F06 验证头/中/尾拒项、全分区拒绝、标签归并、后次无 receipt 与后次领域拒绝后的回退，存储复验及独立读回必须能核验原 slot 和来源，不能接受错 attempt/错摘要/重编号漂移。旧 v1 读取、notes/人工元数据/人工分类与 human 可见头保持不变。

### R1.5 P3 — B09-FIX-2-R1-N01：消费者矩阵有不存在的类型文件路径（非阻断）

ADR013:22 写 contracts/src/ipc-types.ts；按表中 packages/contracts 根解释，当前不存在该文件。本次读取得到 ENOENT，实际 ModelReceipt 类型位于 **packages/contracts/src/ipc.d.ts:211**。修正文档并在 F03 的消费者迁移清单指向实际文件；不应按错误路径创建重复类型源。此项不单独阻断 F02，不是产品运行失败。

### R1.6 其他审查维度与可限定认可之处

| 维度 | 本次静态结论/边界 |
|---|---|
| 任务与 Gate | F01 完成仅限入场，F02 待审、F03 未启动、F10 无新 D2；正式叶仍 B09，非 FIX-2 新叶。FIX-1 terminated_without_acceptance 与旧开放项未被抹去。S1–S7/F00–F12 路由保留；不放行 B10/Flutter/Gate。 |
| 三端与发行 | ADR014:105 正确保留 ADR003→002：开发机真实包可用于当前 Windows；包内 runtime、适用系统凭据跨进程读取/仅自建清理及单独授权不免除。干净/no-Node、独立 VM/小范围分发到 V01/V02；macOS/Debian 原生延期但代码/独审不延期。签名/三端 Actions Release 只在发行到期，构建不是功能验证或发布授权。未把延期当 passed。 |
| 传输/领域、安全限额 | ADR013 把局部枚举错误移至领域验证，但未知字段/unsafe object/绑定/24576 wrapper 等仍全局拒绝；需要后续真正双层消费者负例，不以 schema 编译替代。规则保留同一完整 quote 同时支持数字/单位/条件，不扩大别名/golden，不靠模糊数值比较。保守 numeric 解析及 49152/24576/8192 叠加上界风险已披露，不因本次审查自动提限。 |
| SDK/账务 | ACK≠Host 接纳≠settled≠receipt；两协议锁定 SDK profile 未证明时禁止启动修复、首错/尾帧/usage/真实退出不省略，这些方向合理。profile 可行性在 F05，非本次证据；不能把原 case4/batch8 写成已足够。P2-01/02 未解决前不能把这些方向当完整契约接受。 |
| 历史四字段与人工保护 | 已核对 unchanged history-card 的 title/authors/publicationDate/firstAffiliation 与 analysis/source.ts:52–61；history-query.ts:174–183 的发表日期排序未改为导入时间回退。新设计保留 v1 读、cache/force、人工分支和事务复验，不改 001/002 SQL；本次没有重认证整个 B06/B07 或执行历史/人工编辑测试。新 partial 投影仍受 P2-02 约束。 |
| 证据定位 | 引文仍 blockId+quote，PDF/版本/parse/hash 绑定，页索引和 coordinateQuality 从 parser/Host 派生；未让模型生成页码/offset。数据库原有读回/重建路径已静态核对；v2 迁移和分项来源尚待实现与独立读回。 |
| 备份/GC | 本次无备份/GC 产品增量，不把未到期的 B12 当已实现。AGENTS 及批准设计§6.2 的一致 SQLite 快照、GC 先保护/固定对象、manifest 最后提交和新目录恢复仍有效；没有授权复制活动 DB/WAL 或改正式库。未执行 S3/WebDAV/跨端恢复。 |
| 密钥/网络 | 新设计不增加领域网络/文件/SQL 权限；DOI 公网固定地址/TLS/重定向与用户内网备份信任域继续区分。原 Key 保留、旧 grant/余额关闭，不以 approved JSON 续权；未知 usage 不补零。未进行凭据或外发操作，也不把字节哈希称授权/身份认证。 |
| 证据复用 | ADR014 保持严格整源 A；未知动态依赖 indeterminate，公共缓存不得减叶必测，F07/F09 独审后方可启用。这只是设计方向，现有 import inventory 不是闭包完成证明，旧报告不可重贴新 hash。 |

既有 B09-FIX-2-F02-01 的持久 v1 4/8/65536 与 ADR012 产品上限漂移已在草案明确登记，v2 方向不等于新额度授权。本次不把它当已经修复或独立关闭，也不把历史未知参数/费用/SDK 根因猜成已恢复。

### R1.7 验证证据等级、未核验项及工具记录

1. E/draft-schema-check-v2.json 与只读审阅的 check-draft-schema-v2.mjs 一致：21 schema 入口、16 个 shape 例预期吻合，另 6 个 invariant 例明确延后。不是空跑，但仅 shape；本审查没有重跑。尤其 report 正例 cases=[]，不能证明单次/两次 case 到报告/准入的完整契约。
2. 未执行任何产品测试，因而**不提供本审查 tests passed/failed/skip 数字**。旧 2767/2767、包/真实服务结果保留原目标；当前声明债务、全链 SQLite、两协议 SDK、包内 CLI、最终整包和同次两 case 真实成功仍须 F03–F11 到期取证。缺证据不改 passed，也不把 macOS/Debian 延期或开发机非干净环境误当本阶段新增阻断。
3. 实际只读 Git：rev-parse HEAD、status --porcelain=v1 -uall、diff --cached（空）及排 Key 的 HEAD binary diff 均退出 0；入场快照→当前的四份 Markdown diff --no-index 均退出 1（表示有差异，不是测试失败）。采用 --no-ext-diff/--no-textconv，GIT_OPTIONAL_LOCKS=0；未调用 Git 写操作。保存的原 git diff --check 结果只读核对，不冒称本次重跑。
4. 文件/JSON/哈希分析通过 context-mode 宿主的 fs/crypto 与 Git 完成，不导入/执行项目模块。该辅助通道显示系统 Node v24.13.0，不冒称已核验 Node24.22.2 下的新项目验证，更不声称历史原生问题修复。上次 DeltaBox read/PowerShell 均未启动，本次未修其环境；改用可用的独立读取通道。
5. 审查辅助脚本曾有一次多余括号的 JS 语法错误（修正读取脚本后成功），以及 R1-N01 所述文档路径 ENOENT；均发生在只读辅助分析，不充业务 RED。没有因这些错误触发项目测试、安装或外部调用。

### R1.8 交回原实现会话

1. 先在 F02 修订 P2-01/P2-02 的报告/来源/投影契约、配对 JSON 样例与追踪要求；顺带修正 N01。保留本 R1 与所有旧记录，不在审查会话实施修复。
2. 重新冻结本轮真实 diff、文档与证据哈希，再交未参与修订的审查上下文复核。**重要发现未获复核接受前，不开始 F03。** 本报告不是新的测试/凭据/网络/费用/依赖/提限授权。
3. F02 后仍须按原依赖实施 F03–F09；F10 需最终身份下新的明确 D2，旧授权和余额不续用。F09/F11、父 B09、Gate、Git 提交/推送、后轮及发行均不由本报告通过。

本报告创建前再次核对 HEAD/index/目标 tracked diff 与 11+24 个冻结输入，均一致；报告是新普通文件，未预先存在可覆盖的审查历史。后续审查应追加，不重写本 R1。

---

## R2 — F02 修订设计限定接受；一项非阻断样例标注，整轮仍需证据

审查日期：2026-11-15；写入前冻结核对时间：2026-11-15T08:29:02.641Z。

**结论：F02 设计检查点范围限定接受，附 R2-N01 非阻断备注。R1-01/R1-02 的设计缺口已解决，R1-N01 文档路径已纠正；不是产品修复、测试、F09/F11、父 B09 或 Gate 通过。** 原实现会话可据本结论登记设计检查点，再按既有授权和依赖进入 F03；本审查会话不更新 status、不实施整改。FIX-2/父 B09 的整体验收仍为 **needs_evidence / blocked**，原 R8-01/02、父 R5/E01、F02-01、声明债务及后续必测不因设计接受关闭。

### R2.1 审查者、独立性与操作边界

- 本会话原生工具子进程白名单可见 `PI_MODEL=gpt-6-astra`、`PI_PROVIDER=openai-codex`、`PI_SESSION_ID=01a1de4b-4f3f-7748-b52f-90d5630c8697`。这是宿主暴露的标识，不是后台路由、订阅、作者或模型身份认证；辅助 context-mode 进程未继承这些字段，不以其空值推断换模型。未读认证文件或要求重新补交 00 已人工放行的身份材料。
- 本次可见会话从用户审查指令开始，没有设计/实现上下文；本助手未参与被审设计修订、产品实现或真实执行。按与实现分离的独立审查上下文工作；不冒充 R1 原审查会话，不靠模型名或 hash 认证独立性。未切模型、创建 Agent、嵌套会话或 worktree。
- 先读 ADR003，再读 ADR002；核对实际 AGENTS、status 当前 repairRound、FIX-2 任务/计划/设计、主计划 B09、ADR009–012 适用规则、ADR013/014、R1、FIX-1 closeout 及本次交接与原件。旧历史“当前”不恢复权限。
- **未运行任何测试或项目验证脚本**，包括 AJV/check-design、生成器、Vitest、build/typecheck、正式 verifier/collector、SDK、SQLite 或包内产品 CLI；未访问凭据、DOI/provider、远端存储或正式库。只执行文件读取、JSON/差异分析、字节哈希及只读 Git。未读/hash/copy 用户 key.ps1 或副本，未安装/升级工具或改权限。唯一有意仓库写入为本报告追加，保留 R1 原字节。

### R2.2 精确目标与增量归属

本次证据根 E2 = `artifacts/B09/B09-FIX-2/20261115T073758Z-f02-r1-design-revision/`；旧 F01 根 E1 = `artifacts/B09/B09-FIX-2/20261115T054150Z-f01-intake-f02-design/`。

- 起始及写入前 HEAD 均为 `419323634caa5a0141882bf9567b378fd05209ee`，分支 main，index 空。起始 Git 状态为 **29 项 tracked 改动、293 项 untracked**；这些大量历史工作不是本轮补丁。敏感路径只在名称统计中排除，不读取内容。
- 当前排 Key 的实际 tracked HEAD binary diff：**1356567 字节**，SHA-256 `54ae8783b7dc04b319def2c62e1dc846be574b5cfe85b0aa449d14386e03c4db`，与 E2 冻结目标一致。正式核对命令使用 `--no-ext-diff --no-textconv HEAD --binary -- . :(exclude)key.ps1 :(exclude)**/key.ps1`，Git optional locks 关闭；没有 Git 写操作。
- E2/review-fingerprints.json 自身 SHA-256 为 `35ed761d6b039aee0f7e748c5c6c62c1e554387f40159e3e55a12dbf54bea162`。其 **13/13 文档、72/72 证据**均与当前字节匹配；文档集合摘要为 `9e2866f784fbe5fb4cbbfa91c9643ccc1c6f5e993c14c291dbd8f5428fe5b10e`。该集合包含追加前的 R1，不能要求追加后的报告仍等于旧整文件 hash。
- R1 原件 **18164 字节 / SHA-256 `8fc72bb3a224e998f70426939dad3f83e3ff3f82a74a7e1f8287db100aa6d755`**；E2/before 留有相同原件。E1 的 24 份证据亦未变。
- 逐份重新计算 E2/before → 当前的九份 `git diff --no-index`，实际 patch 均与 E2/phase-changes.json 对应摘要一致（退出 1 表示存在差异）。读取了核心 ADR/schema/状态 patch 和当前文件，不只看 diff stat。增量为 **9 个既有文档/设计/状态文件变化 + 1 个新增配对 JSON**；phase-changes.json SHA-256 `f1c970e4f204888d450f5622f6c7f1b8ebf7e4932d139b4b7aff9f11fa0365a0`。
- 公共清单共 334 路径；相对本次修订入场，唯一新增公共文件是 `docs/design/b09-fix-2/r1-paired-examples.json`，无旧路径缺失。实际解析了该 **718047 字节**文件及全部 26 组配对，按重复结构/负例差异审阅，并读生成器和参考检查器；没有以 tracked diff 替代新增文件检查。
- E1 的 326 个公共文件中，321 不变、5 个已声明文档变化、0 缺失。其他轮次、三个 Gate 及 repairRoundHistory 的前后 JSON 相同，旧发现未被本次删除。
- 当前 `services/host/dist/build-manifest.json` SHA-256 仍为 `4409e33da9eaab131af5a8e3b1f7eb7a04ed6fa8a878ec75eeaaa3cdb8877242`；其所列 **259 source / 1647 compiler inputs / 137 outputs**全部逐文件字节相符，source 仍为 `bbb2859a02a8f295d0738b98446a7393ef974c3e98e326dce5232d110138c941`。这是列出文件的身份核对，不是依赖闭包认证、重新构建、完整回归或包运行。

主要现行设计输入（完整 13 文件清单以以上已核对的 review-fingerprints 为准）：

| 文件 | SHA-256 |
|---|---|
| `docs/adr/013-analysis-contract-and-attempt-lifecycle.md` | `7bfaae8ab3a206479aaf2ab5615b35b128c9b903e59a678d3a6197164c39d5d3` |
| `docs/adr/014-component-evidence-applicability.md` | `12d6c8f0f7fbf4b1e80421208ca121134b1d659150776ff43a6ae9738416c5fe` |
| `docs/design/b09-fix-2-contract-redesign.md` | `2db134443a49e3566a5aaa8635991822986dfdca2ee65106ac09f7c8e9f39787` |
| `docs/design/b09-fix-2/contracts.schema.json` | `fb2a99fdda33c4d39298fc454f89ae6f18b5089fd5a1e3260e98ee830981399b` |
| `docs/design/b09-fix-2/analysis-result-v2.schema.json` | `07c4d7871066e971c2e343c70241ff22ba3e8548ecc96ea64b685222ea287226` |
| `docs/design/b09-fix-2/r1-paired-examples.json` | `a2e3b2238c62cdc5305592865d1a7e1dfcf80261a8578513e2dcf43612fc54ef` |
| `docs/harness/status.json` | `b1ecd8632a787a2b38a1efc70a4533a4e0cbea846874a9e12495250aa5a84602` |

### R2.3 R1 逐项复核结论

| ID / 原严重性 | 当前静态依据与结论 | 不在本次关闭范围 |
|---|---|---|
| R1-01 / P2 | **设计层解决。** ADR013:147–159 与 contracts.schema.json:707–712、1358–1524、1525–1716 给出可空 receipt/events 摘要、全部 record 引用、完整 usage 或 null、独立小计/预留、typed steps、未开始 case。失败后已有结果也能保留；保存合法与成功准入分离。成功分支仍需两 case、1/2 次完整结算及比较/读回，未把 unknown 变成子集数字。新配对不再只用 cases=[]。 | F03/F06 真正 collector→报告→verifier 的失败封存、逐份/总账、缺重错序/第三次与 scope 隔离仍须实现和验证；R8-01/02 未关闭。 |
| R1-02 / P2 | **设计层解决。** ADR013:71–85、111–128 与 report/ledger/projection/provenance 字段给出 attempt/候选/报告摘要对应、固定 claim 原槽、精确宿主占位和逐原 lN 来源。第二次非完整接受回退首 eligible 快照，不跨 attempt union；fatal/取消/到期仍禁止发布。头中尾拒项、仅分类、标签重复、truncated、后次无 receipt/领域拒绝回退及来源漂移有实际配对材料。 | F04/F06 必须实现存储重建/逐项复验、人工保护、旧 v1 路由及独立读回。当前正文仅冻结契约，不能证明生产已符合。 |
| R1-N01 / P3 | **文档项解决。** ADR013:22 已指向实际 `packages/contracts/src/ipc.d.ts`；该文件:211 起确有 ModelReceipt。没有创建重复 ipc-types.ts。 | 未来消费者迁移仍须核对实际代码接线。 |

以上关闭的是 R1 所指 **F02 设计表示/来源规范缺口**，不将其后续实现责任或其他旧问题一并关闭。保持原报告历史，不把 R1 初稿结论回写成通过。

### R2.4 P3 — B09-FIX-2-R2-N01：首 attempt 网络失败样例仍沿用 Host 拒绝原因（非阻断）

**位置：** `docs/design/b09-fix-2/r1-paired-examples.json:3635–3640` 对照 `:3696–3727`；E2/`make-paired-examples.mjs:126–132`（并派生同文件 units 中的 R1-01 case）。

**事实/触发条件（静态推演，未执行）：** `first-attempt-no-receipt-comparison-not-reached` 从 allRejected 样例生成后，将 attempt 改为 execution=failed、candidate=absent、firstFailure=MODEL_NETWORK_ERROR，并清空 validationReports；但未更新 `steps.result.reason`，仍为 `host_rejected`。此例没有候选或 Host 域报告，不应把未产出结果的原因标成 Host 已拒绝候选。schema 已有 `model_failed`，无需新增字段或提限。

**影响：** 参考正例的阶段原因不准确，若直接迁入 F03/F06 会固化误标；当前检查器只校验形状/部分关联，未检查这一原因对应。Ledger 保留了真实示例首因，usage 仍 null、根仍 failed，所以未造成全账伪 known 或成功准入；**不重新阻断 R1-01 的可表示性设计接受，也不主张已发生产品运行故障。**

**最小修复：** 原实现会话在后续证据版本修正生成逻辑及派生样例，使此路径使用 `model_failed`（或明确 not_reached 的正确阶段原因），补 absent/无域报告/网络失败到步骤原因的断言；正式生产入口覆盖同一情形。保留本次冻结原件与 70 条历史结果，不覆盖旧日志来“维持绿色”。在将样例复用为生产回归预期前完成即可；不要求收费复现。

### R2.5 其他审查维度与边界

| 维度 | 本次结论 |
|---|---|
| 任务/Gate | 本轮仅 F02 修订，无产品改动；F03–F09 尚未完成，F10 无新 D2。FIX-1 terminated_without_acceptance、旧发现及父 B09 阻断保留。正式叶仍 B09，不新增 FIX-2 Harness 叶。F02 接受不是后轮、Flutter、Gate、Git 或发行授权。 |
| 三端/发行 | ADR014 正确保留 ADR003→002：B02/B13/G-B 可用 Windows 开发机真实包，包内核验 runtime、适用系统凭据跨进程读/仅自建清理和单独授权不免除。干净/no-Node、独立 VM/小范围分发到 V01/V02；macOS/Debian native 延期但代码/独审必需。签名及三端 Actions Release 在发行到期；build 不冒充功能验证或发布授权。 |
| 历史四字段/人工保护 | 当前 history-card 必需四字段及 analysis/source.ts:52–61 未变；history-query.ts:174–183 的发表日期排序不回退成导入时间。v2 设计保留 notes/人工元数据/人工分类、人工作业头、旧 Run/cache，旧 SQL 不改。未执行历史/人工编辑/真实存储测试，不重认证全 B06/B07。 |
| 证据/数字 | 仍绑定 PDF/version/parse/block/quote，pageIndex/coordinateQuality 由 parser/Host 产生；固定槽是候选索引，不是 PDF 页码。单条完整引用同时支持数字/单位/条件，不扩 alias/golden、不用近似比较或科学正确性断言。派生值精度及 partial 存储复验留 F04/F06。 |
| SDK/预算 | ACK 不等于 Host 接纳/settled/receipt；§50 两协议锁定 SDK profile 尚未证明，不能说原 case4 足够。修复需可结算、有余量且严格早于最早截止；unknown/网络/工具/取消/耗尽不盲重试。产品最多 3 不放宽评测 1/2 次；ADR011 累计流界、ADR012 分账及费用 unknown 保留。 |
| 密钥/网络 | 本次不增领域文件/SQL/网络权限；保留系统或明确 memory 模式、凭据隔离与关闭 grant/Key 保留。DOI 公网固定地址/TLS/逐跳预算与用户内网备份为不同信任域。没有密钥读取、探针或内容外发；hash 不认证授权。 |
| 备份/GC | 无 B11/B12 产品增量，不宣称已验证备份；批准设计§6.2/6.3 的一致 SQLite 快照、GC 先保护/固定对象、manifest 最后提交、新目录恢复仍有效。不复制活动 DB/WAL，不触正式库或远端。 |
| 证据复用/声明 | ADR014 仍明确严格整源 A；依赖图 indeterminate，F07 影子/负例及 F09 独审生效前不能复用旧外证免测。最终包、叶必测和声明债务不减少；本报告追加也不是声明回归已完成。 |

### R2.6 保存的验证记录与未核验项

1. **只读核对的历史命令，不是本会话执行：** E2/design-red-command.json 记录包内 Node 调 check-design.mjs --units-only，exit 1；design-red.json 为 2/0/2/skip0，分别对应旧 schema 拒失败字段及接受无来源结果。green-first 的 AJV strictTypes 编译失败单列，不当业务 RED。design-green-final.command.json 记录同一包内 Node 调 check-design.mjs，exit 0。
2. 从 E2/design-green-final.json 的 checks 逐项重新统计：2 个 schema、26 个配对形状、26 个设计参考谓词、16 个冻结初稿形状，合计 **70/70、failed0，记录声明 skipped0**；28 schema 入口。输入四文件 hash 与当前相符。实际新 JSON 为 14 正/12 反配对；反例的错 attempt/候选与报告摘要、删槽/伪来源、标签槽、unknown→小计、缺重错序及错误回退均有具体变异，不是零用例或占位通过。
3. 70 包含保留的初稿回归；其中 6 个原正例不再符合新草案形状已明确列出，不算生产 v1 兼容通过。check-design.mjs 未导入生产 collector/verifier，配对的 mock=true/evidenceMode=contract_fixture、synthetic 身份及摘要明确。其有限参考谓词不验证所有生产安全/时间/权限不变量，R2-N01 正是其未覆盖的原因关联；不得把这组静态成功当完整准入或 SDK/SQLite 实测。
4. **本会话不提供测试通过计数。** 未重跑以上静态断言，也未运行产品测试、正式叶、两协议 SDK、包内 CLI、SQLite/独立进程读回、真实系统凭据或两 case live。F03–F11 对应必测仍待实际实现、授权和验证；旧 2767/包/§50 外证仅保留原范围。
5. 实际只读辅助核对使用先经 SHA-256 比对的现有包内 Node v24.22.2，hash 为 `1c331340fa6cac5e4294725959070a143fa0507195a78ad77eed7943f719aac9`，只调用内置 fs/crypto/child_process，不 import 项目模块。初始 context-mode 辅助通道显示系统 v24.13.0，不能当项目运行时验证或原生问题修复。其文件接口出现相对路径 ENOENT/错误项目根约束拒绝，未调整权限；仓库阅读使用本会话可用的原生 read。另一次辅助查找不存在的顶层 dist 退出 1，随后按已读清单实际路径 services/host/dist 完成身份核对；均非业务 RED/测试失败，也未触发安装或重试产品操作。

### R2.7 交回原实现会话

1. 保留本报告及所有旧证据；登记 R1-01/R1-02 **设计层已接受**、R1-N01 文档已纠正，R2-N01 为非阻断跟进。不要将后续产品责任、旧 R8/父 R5/E01 或 F02-01 一起关闭。
2. 原实现会话按计划收束 F02，并在既有离线授权内进入 F03 的业务 RED→最小实现→GREEN；不得直接运行这些设计参考谓词来替代生产 collector/verifier 全链。先修正 R2-N01 再将相应样例作为回归预期，变更须新冻结身份并保留旧结果。
3. 后续 F04/F06 补齐来源投影、旧 v1/人工保护及独立读回；F05 证明两协议 SDK 正常终态/原预算可行性，不能在 ACK 伪成功。F07/F08 未生效前严格 A 不变；F09/F11 仍须新的适用独审。
4. F10 仍须最终身份下新的明确 D2；本报告不授权 Key/probe/DOI/provider、费用、提限、SDK/provider 切换、原文落盘或扩大 golden。Windows 当前必测不能因 VM/其他平台延期而免除；无齐备证据不得把整轮标 passed，不自动 B10/Flutter/Gate/Actions/Release/commit/push。

本 R2 只追加审查结论；status、源码、测试及 Gate 均由原实现/授权流程处理。本会话在此交接，不继续实施。

## R3 — F03-A 生产入口/收据基础限定接受；整个 F03 与整轮仍未通过

### R3.1 对象、独立性与结论范围

- 审查日期：2026-11-15；追加前最后身份复核时间为 `2026-11-15T10:03:53.116Z`。本次依据 status、最新任务/计划及交接，审查 **F03-A 新代码、测试迁移和 R2 登记**，不是重新把 F02 设计结论套到新代码，也不是整个 F03/FIX-2 完成验收。下文 E3 指 `artifacts/B09/B09-FIX-2/20261115T083341Z-f02-r2-sync-f03-entry/`。
- **独立性声明：**本可见会话承接此前只读审查上下文，没有参与此次 F03-A 代码、测试或证据生成的实现；所读实现交接是审查输入，不是继承实现者身份。未切模型、未创建/委派 Agent。原生会话环境显示 `PI_MODEL=gpt-6-astra`、`PI_PROVIDER=openai-codex`、`PI_SESSION_ID=01a1de4b-4f3f-7748-b52f-90d5630c8697`；辅助沙箱子进程不暴露这些变量，不能据此推断换模。上述仅为可见环境标识，不认证实际路由、订阅或人员身份，也不声称这是与此前 R2 不同的审查者。
- **结论：`accepted_limited_F03_A_code_review`。**本次实际增量中未发现需要新增阻断发现的缺陷；入口抽取、收据守卫及所迁移断言在下述范围可接受。R2-N01 仅在新样例标注范围确认解决。此结论不是测试执行证明，不可登记为 F03 completed、S1–S7 完成、F09/F11 通过、父 B09 passed、Gate 批准或发行许可。
- **整体仍为 `blocked / needs_evidence`。**Host 单一 AttemptLedger、预算/collector/result 同源投影、失败保留的 report-v2、实际 1/2-attempt 正式准入及全部负例尚未实现；旧 `verify-b09` 单 receipt 限制仍在。R8-01/02、父 R5/E01、F02-01 和声明回归债务继续开放。本审查不修改 status/Gate，不将实现中任务标完成。

### R3.2 冻结目标与变更归属

| 项目 | 本次只读核对结果 |
| --- | --- |
| HEAD / index | `419323634caa5a0141882bf9567b378fd05209ee`；main；index 空。 |
| 实际工作树 | 29 项 tracked 修改、295 项 untracked；这些包含既有历史，不能全部归本轮。 |
| 排 Key 的真实 HEAD diff | 1,361,084 bytes；SHA-256 `fca1177405b63b888c0abd3581f8a728ffab598010c1b4ba1638626487c3ab8a`。使用 `git diff --no-ext-diff --no-textconv HEAD --binary -- . :(exclude)key.ps1 :(exclude)**/key.ps1`，不读取/hash/copy Key 或副本；tracked diff 不包含 untracked 内容。 |
| 本阶段实际增量 | E3/entry.json 的 334 个原公共文件中，16 个变化、318 个不变；另有 2 个公共新增，无删除。逐一比较 `before/` 与当前文件生成真实 no-index diff，16/16 与所存 patch/hash 相符；不是仅采信清单。 |
| 新增文件 | `tools/analysis/collect-analysis-evidence.mjs`、`tests/analysis/collector-entry.test.ts` 均已阅读实际内容，未因 untracked 漏审。E3 的新证据也单独核对，不计作这两个公共新增。 |
| 冻结清单 | E3/review-fingerprints.json SHA-256 `b409149d3cde39beb527b137f3240765275f8c234757a5e5f7b641b272158df1`；targetFingerprint `825924c1ed60f33eb60e5500912ead37429ed617fac627bc4bd6f6d00bc15375`。24/24 target、156/156 artifact、2/2 formal artifact 字节匹配。 |
| 当前源 | `3db8d940964b320134edfa05f1b42f647b230ad1b961c274805f1b0e743a201c`；build manifest 所列 261 source、1647 compiler inputs、137 outputs 均匹配。只证明所列字节身份，不证明依赖闭包完整或本审查重新构建。 |
| build receipt | `services/host/dist/build-manifest.json` SHA-256 `8cfc723b99fea657c06a726285e9dda535c7b5baad794b2eb96acbd74e0d5e8b`。旧 `bbb…` 外证不能覆盖新 `3db8…`。 |
| 正式 B09 输入 | 当前 result.json 的 269 个 inputSha256 均匹配；正式结果仍 blocked，不能因为输入匹配就改判 passed。 |
| 追加前历史报告 | 33,829 bytes，SHA-256 `386cd488b649335afb0aae0d3d8e0a41232f367da3f171c6b5699e029975c11d`；其中原 R1 前 18,164 bytes SHA-256 仍为 `8fc72bb3a224e998f70426939dad3f83e3ff3f82a74a7e1f8287db100aa6d755`。本 R3 在其后追加，不回写旧意见。 |

16 个已有文件的归属为：7 个登记/设计文档（ADR013/014、FIX-2 设计、project-memory、round、status、plan）；9 个源码/测试/声明文件（budget、CLI、rounds.json、collector-accounting、collector-wrapper，以及 classification/output/phase/session-timeout 四个测试）。未把历史 worker/数据库/凭据/网络代码变化算作本次实现，也未借本次局部审查重新接受那些历史增量。

### R3.3 代码与测试迁移的具体判断

1. **收据完整性：**`services/host/src/analysis/budget.ts:87–104` 在原请求数、工具数、status 校验上增加严格 `settled === true`、`finishReason === 'stop'`、`workerExited === true`。不合格时沿原 `fail()` 将 usage 标未知并禁止修复，不是补零或伪造 worker 退出；额度、最早截止/等号拒绝未放宽。新 `collector-entry.test.ts` 两条业务负例直接调用实际 AnalysisBudget；它们证明该信任边界过去错误接受不完整收据，不证明历史真实网络/SDK 失败根因。
2. **同一生产入口：**新 `collect-analysis-evidence.mjs` 是原 attempt 收集逻辑的抽取，CLI 通过 `createAnalysisAttemptCollector` 使用它；case budget 亦直接调用 `analysisCaseBudget`。检查了 active 在 dispatch 前/返回后执行、第三 attempt 拒绝、attempt 路径隔离、case 累计 128 phases、迟到回调隔离、返回 receipt 原样保留，以及写诊断失败不覆盖已有 attempt 失败的逻辑。2 attempts、case 4 requests、16 tools、45 秒及外层绝对窗口均未扩大。新 prefix 检查仍经 portablePath；生产 sink 仍 `wx`。这不是 Host Ledger/全链 firstFailure 投影已经完成。
3. **完整 collector 控制流与 unit 边界：**`tools/b09-analysis-check.mjs:432–487` 的显式 I/O 边界取代测试 AST/Function 重建；CLI 不传第二参数。只要注入参数不是 undefined，报告固定 `mock=true`，不能用注入对象把它改为 false。`collector-accounting.test.ts` 直接 import 并调用完整生产函数；正式 `validateAnalysisEvaluationReport` 的首层 mock 拒绝有调用断言。该测试替身仍包括模型、AnalysisService、FS、授权/身份与读回，**不是**真实 SDK/SQLite/系统凭据/授权认证，也不是 eval-v2 contract_fixture 已接通。普通 JSON 标志/hash 不防止开发者事后改写，不能免除逐份外证核验。
4. **迁移没有以删例掩盖失败：**collector-wrapper 直接导入生产工厂；classification 改为断言 `active→dispatch→active→observer`；output 改为实际失败事件封存及正文 canary 不落盘；phase 改为失败 finally 中的实际阶段记录；session-timeout 改为实际预算函数与原边界值。前后两次全源结果的 2771 个具名断言集合相同，9 条初始失败可对应到这四个文件的源码位置/AST 锁定，未删/skip 或增加超时。该确认依据代码与保存结果，不是本审查重新运行这些断言。
5. **Harness 边界：**`tools/harness/rounds.json` 仅将新测试加入 B09 必测，将新模块/测试加入 B01–B09 严格输入；没有新增 FIX-2 Harness 叶、减少原必测或移除 postCheck。B01–B08 当前声明/适用外证欠项仍须收束，2771 全源记录不替代所有正式叶或平台实证。

### R3.4 发现处置与未关闭责任

| ID / 严重性 | 本次处置、定位与最低后续要求 |
| --- | --- |
| `B09-FIX-2-R2-N01` / P3 | **仅样例标注范围确认解决。**结构比较旧 `docs/design/b09-fix-2/r1-paired-examples.json` 与 E3/r2-paired-examples.json，恰有 `/units/0/value/steps/result/reason` 和 `/scenarios/3/value/report/cases/0/steps/result/reason` 两处从 `host_rejected` 改为 `model_failed`；其他值不变。读过新 correction/check 脚本与 2 RED→2 GREEN 记录，未执行。旧样例/生成器/70 条记录保留，没有覆盖旧错误证据。后续采用新版本和原因关联断言；生产 v2 原因投影仍归 F03/F06，不随本次样例关闭。 |
| R1-01/02、R1-N01 | status/ADR/计划对 R2 的登记没有超出设计/文档范围；允许保持该限定关闭。产品失败表示、partial 来源、旧 v1/人工保护及存储读回仍待实现，不能借 `independentClosed` 消去实现责任。 |
| R8-01/02、父 R5/E01、F02-01 | **仍未关闭。**本次入口与 receipt 守卫不是 Ledger/report-v2/正式双 attempt 准入，也不是两协议 SDK 正常终态/原预算可行性的证明；保留原 ID、级别和归属，不重复创建同义发现或降级。 |
| 新增发现 | 本次限定增量未发现需新增的可操作缺陷；不据此推断未实现部分或全产品无缺陷。没有执行新复现，故不提供“复现已通过”声明。 |

### R3.5 保存的验证证据，而非审查者执行结果

读取原命令 JSON、stdout/stderr、Vitest 逐项结果和正式 result/tests；23 份 `*-command.json` 对应的已存输出 hash 未发现不一致。以下均是**实现会话已保存记录**，各组重叠不得相加：

| 记录 | 保存的真实命令/结果及审查解释 |
| --- | --- |
| R2-N01 | 核验包内 Node 执行 `check-model-failure-reason.mjs`：旧输入 2/0/2，exit 1；新不可变输入 2/2/0，exit 0；只算静态标注检查。 |
| F03-A 初始 RED | `node node_modules/vitest/vitest.mjs run tests/analysis/collector-entry.test.ts --reporter=json --outputFile=…/f03-entry-red-tests.json`：3 条均失败、skip/todo0、exit 1；其中两条实际 receipt 未抛错为业务 RED，导出 undefined 为结构 RED，不混作三条业务失败。 |
| 目标 GREEN | `f03-entry-green-command.json` 指定 entry/budget/semantic-repair/collector-accounting 四文件：88/88、skip/todo0、exit 0。 |
| 初次类型/全源失败 | typecheck 初次 exit 2 为故意伪 receipt 的测试类型转换问题，修复测试 cast 后 exit 0，未放松产品类型。初次全源 2762/2771、9 failed、exit 1；失败记录保留，不当环境问题或收据业务 RED。 |
| 迁移与最终全源 | migration-target 四文件 203/203、exit 0；随后 `node node_modules/vitest/vitest.mjs run --reporter=json --outputFile=…/full-source-current-tests.json` 为 **2771/2771、87 files、failed/skip/todo0、exit 0**。逐 assertion 重算与总数一致，无 failed-but-no-failed-assertion 的套件记录；具名集合未减少。 |
| 当前共享检查 | 核验 Node 直接运行 `tools/build.mjs --reproducible`、`node_modules/typescript/bin/tsc --noEmit -p tsconfig.json`、Prettier 指定范围 `--check`、`tools/check-secrets.mjs`，最终保存 exit 均为 0。有限 secret 模式扫描不是完整安全审计；审查未重建或重扫。 |
| 正式 B09 | `node tools/harness/run-round.mjs B09`；`artifacts/B09/win32-x64/verify-1794733227609-f4019aa3-ac84-4ef4-b13c-4860c47a6e15/` 的 tests 为 **1535/1535、46 files、failed/skip/todo0**；analysis-evaluation-evidence postCheck exit 2，整体 **blocked / ACCEPTANCE_EVIDENCE_REQUIRED / exit 2**，不是正式 B09 GREEN。 |

本会话未运行测试、build/repro/typecheck/formatter/secret scan、正式 collector/verifier、SDK、SQLite 或平台实测。辅助只读脚本经核验的现有包内 Node `v24.22.2` 执行 fs/crypto/child_process 的文件、JSON、hash 与 Git 读取，不导入项目模块；可执行文件 SHA-256 为 `1c331340fa6cac5e4294725959070a143fa0507195a78ad77eed7943f719aac9`。一次审查摘要脚本的括号语法错误退出 1，修正后读取完成；它不是产品复现/业务 RED，不混入上述计数。没有安装依赖、改变环境、读取 Key/Orca 认证或发起网络操作。

### R3.6 产品、平台及权限边界

- 已按 ADR003→ADR002 复核：干净 Windows/no-Node 仍在 V01/V02 的独立 VM/小范围分发到期；开发机包可用于相应开发检查，不免除真实包内 runtime、适用系统凭据跨进程读回/自建清理与单独授权。E3 没有新当前包/凭据验收，不能拿旧包贴新 hash。macOS/Debian 原生延期不免除代码/独审；本次不宣称两端原生通过。签名/三端 Actions 产物仍是发行阶段义务，构建不是功能验证或发布授权。
- 本阶段未改 IPC/旧 SQL/schema/分类规则/候选归一化/存储手工修订/历史 metadata/备份实现；标题、发表时间、第一署名机构、旧 Run 可读、人工修订不覆盖以及 PDF/hash/version/parse/block/page 绑定等原不变量不变。没有本次增量不等于这些领域已经最终验收；F04/F06 的人工保护、partial 来源及独立读回仍欠证。
- 未扩大 SDK/provider、累计 SSE/帧/正文界、评测额度/golden/原文落盘或模型工具权限。DOI 的公网固定地址/TLS/逐跳限制与内网备份分域不变；一致 SQLite 快照、先 GC 保护/固定对象、manifest 最后提交、新目录恢复也不因本次审查而免验。
- ADR014 只接受设计，F07/F08 尚未实施生效；**严格整源路径 A 继续有效**。最终包/适用外证/受影响叶声明及 F08/F09 债务未清；本报告追加也不自行清偿声明债务。F10 没有绑定最终身份的新 D2，旧 grant/名义余量继续关闭、Key 按约保留，禁止自动 probe/live/DOI/收费重试。

### R3.7 交回原实现会话

1. 仅登记 **F03-A 独立代码检查点限定接受**及 R2-N01 样例标注范围确认解决；保持 F03 in_progress、父 B09 blocked、F09/F11 未通过和全部剩余产品责任。不将本结论登记为“当前全部代码/外证已独审通过”。
2. 在原离线授权和依赖顺序内继续未完成 F03：实际 Host Ledger→预算/collector/result 投影→失败可封存 report-v2→真实生产 collector 到正式 verifier 的 1/2-attempt 正反矩阵。新增业务用例须实际 RED→实现→GREEN，不能靠设计参考谓词或这些 unit 替身替代；变更后新冻结身份、保留旧日志并另审适用增量。
3. 不跳到 F04/F05 来绕过 F03，亦不提前关闭后续旧 v1/人工修订/来源/SDK/预算可行性责任。最终收束受影响叶、当前包/适用实测及 F09/F11；F10 另取新 D2，不自动读 Key、联网、提限、换 SDK/provider 或扩大 golden。
4. 本次只追加本报告；未改 status、源码、测试、Gate 或实现证据。交回原实现会话处理后续，不自动 B10/Flutter/Gate/commit/push/Actions/Release。

## R4 — F03-B 财务兼容切片：一项 P2，需修订后复审

### R4.1 对象、独立性与结论

- 审查日期：2026-11-15。按 ADR003→ADR002 顺序阅读，再核对 AGENTS、status、轮次§8、计划、设计§15、ADR013/014 与新交接。当前对象明确为 **F03-B Host 财务单源兼容切片**，不是整个 F03/FIX-2 完成验收。下文 E4 指 `artifacts/B09/B09-FIX-2/20261115T105354Z-f03-b-host-attempt-accounting/`。
- **独立性：**本可见会话沿用 R2/R3 的只读审查上下文，未参与此次代码、测试或证据生成的实现；实现交接只是审查输入，不是继承实现者会话。未切模型、未建/委派 Agent，不声称另一个新审查者身份。原生环境可见 `PI_MODEL=gpt-6-astra`、`PI_PROVIDER=openai-codex`、`PI_SESSION_ID=01a1de4b-4f3f-7748-b52f-90d5630c8697`；仅记录可见标识，不认证实际模型路由、订阅或人员身份。
- **本次结论：`changes_requested`，F03-B 暂不接受。**发现一项本切片内的 P2：完整收据已结算后发生观察/写入错误，旧 Run attempt 明细仍写授予量和未知 token/cost，与已知总账不一致。不是用未交付的完整 v2 作为新增缺陷，也不撤销旧 R2/R3 在各自冻结目标上的限定结论。
- 父 B09/整个 FIX-2 继续 **blocked / needs_evidence**；F03 仍 in_progress。R8-01/02、父 R5/E01、F02-01、F08/F09 声明/包/适用实证债务不关闭。F09/F11、Gate、发行均未通过；本审查不修改这些状态。

### R4.2 新发现

#### B09-FIX-2-R4-01 / P2 — 已结算后失败仍把 grant 写入旧 Run attempt，破坏同源财务投影

**定位与目标身份**

- 主位置：`services/host/src/analysis/orchestrator.ts:203–226`，尤其 `:219–225` 的 catch 分支；相关新结算时点为 `:135–141`，根 usage/财务快照在 `:323`、`:340`。
- 主文件 SHA-256：`da6df25435b7aeb96f87bef3573e041d3d6a49db8d0bad4903b7cc0711ecb5e3`。
- 触发入口：`tools/analysis/collect-analysis-evidence.mjs:65–75,94–105,145–149`；覆盖缺口：`tests/analysis/attempt-ledger.test.ts:99–159`。

**问题及影响**

新 onReceipt 路径先执行 `budget.finish(receipt)`，使 Host record 的 settlement/knownUsage 已确定，再进行 observer 或必需的 wx 保存。这一改动正确保留已知消费；但 orchestrator 后续 catch 仍无条件追加旧逻辑：`requests=limits.maxRequests`、`tokens=null`、`costUsd=null`。它没有从当前 Ledger record 投影，且不区分此次错误前是否已经完整结算。

因此会产生同一 Run 的矛盾表示：根 `usage.usageKnown=true`、requests/tokens/cost 来自已知消费，但 `attempts[i]` 却记录保守授予上限并丢掉已有 token/cost。暂存的 `attemptAccounting` 侧证正确，不能修正持久化的旧 Run 明细：`AnalysisService` 仍将 `outcome.result` 原样交存储，而既有 `validateAnalysisResultStructure` 及 `database.ts:#persistAnalysis` 没有将这些 attempt 数字与财务 record 对账。这里是 **F03-B 改变结算时点后漏迁移的 known-path 投影**，不是只在未知消费时沿用已披露的 v1 上界适配；也不是旧 4/8/65536 最大值问题。

根总量本身仍正确，未据此认定实际供应商多扣/少计、预算越权或历史付费失败根因；影响是历史/导出所依赖的逐 attempt 财务信息不再与同一 Run 的已知总账一致。

**触发条件与静态可推导结果（本审查未执行复现）**

1. 沿已有 `preserves completed paid usage after a required %s failure without retrying` 两个场景，设置 maxRequests=4、maxAttempts=2、maxTotalTokens=1000；收据使用现有 adapter 的有效配置，实际 requests=2、tokens=100、costUsd=0.0001，settled/stop/workerExited 均满足。
2. 生产 attempt wrapper 通知 Host 结算后，使 observer 抛 EACCES，或使 `/model-receipt.json` 的必需保存抛 EACCES；保持未取消、未过期。
3. 从当前控制流可推得：只调用模型一次，Run 为 partial、failureCodes 含 EACCES；Ledger complete 为 2/100/0.0001、reservations 为零，根 usage 为 known；但 `result.attempts[0]` 是 requests=4、tokens=null、costUsd=null。此例完全在旧 schema 数值界内，不能用 F02-01 上限债务解释。
4. 现有两条测试只核根 usage、modelRef 和 Ledger record/complete，没有核 `result.attempts[0]`。保存的 2802 条 GREEN 因而不能排除此缺口。本段为源码及现有 fixture 的静态推导，不是假称审查者已跑 RED 或写库读回。

**最小修复与需要补的证据**

- 旧 Run 的逐 attempt 财务字段也由对应 Host Ledger record 的兼容投影产生。record 为 known 时使用 knownUsage 的 requests/tokens/cost，保留 accepted=false、EACCES 和 partial；仅真正 unknown 时使用已披露的 v1 保守适配。不要另增可写计数或从 receipt 子集再算一本账。
- 不宜只看 `charged`：finish 对合法但 usage/cost 未知的收据也可能返回；应依据 record 的结算状态。不能通过把已知总账降成 unknown、删除 attempt、清掉错误或改为成功来消除不一致。
- 原实现会话先在上述两个现有场景补逐 attempt 与 Ledger/根 usage 一致的业务断言，记录实际 RED→修复→GREEN；再补一个首 known、后 unknown 的反例防止将预留冒充消费，并在自造临时库核验旧 Run 写入/独立读回仍保留正确明细、错误和人工分支。当前 schema 已容纳 known 数字，此修复不需要改旧 SQL、提限或提前实施完整 result-v2。
- 相关回归及当前身份重新冻结后交独立复审；本会话不改源码/测试、不自行执行复现。

### R4.3 身份、实际差异与未跟踪文件

入场核对时间 `2026-11-15T13:09:37.430Z`；追加前于 `2026-11-15T13:25:02.732Z` 再核，目标未漂移。

| 项目 | 核对结果 |
| --- | --- |
| HEAD / branch / index | `419323634caa5a0141882bf9567b378fd05209ee` / main / index 空。 |
| Git 状态 | 29 项 tracked 修改、298 项 untracked；包含大量既有历史，不能全部算作本切片。porcelain-v1/-z/全部未跟踪的原输出 SHA-256 为 `0e9e83e3d410d39591e631c0e2c6365a643f7df00140ebd2049e9067ba4fd34c`。 |
| 实际 HEAD diff | 排除 Key 路径的 binary diff 为 1,365,087 bytes，SHA-256 `b2917935139b0e1a8ddfb63fc0029faf0b83a081a0a27d31661a381a9f3eca7d`。实际命令为 `git diff --no-ext-diff --no-textconv HEAD --binary -- . :(exclude)key.ps1 :(exclude)**/key.ps1`；不含 untracked 内容。 |
| 本切片公共增量 | entry 的 336 个公共基线文件中 27 个改变、309 个不变；另增 3 个文件。phase-changes 与实际当前 hash/entry 前像相符，没有把历史 dirty 树归为本轮。 |
| 三个新增文件 | `services/host/src/analysis/attempt-ledger.ts`、`tests/analysis/attempt-ledger.test.ts`、`tests/analysis/accounted-model-fixtures.ts` 已阅读全文，不依赖 git diff 漏过新增实现。 |
| 冻结清单 | E4/review-fingerprints.json SHA-256 `63911e1ab8f16bd42cf2ec382c2162b70c933ea387a3ad7421fda6ce63f43b07`；52/52 target、148/148 artifact、136/136 formalArtifact 字节匹配。 |
| source / build | 当前 source `c6b020ac5575838f86d51f3a3221a1095c62a39907f3349e46f418b789460542`；264 source / 1648 compiler inputs / 139 outputs 全部与清单 hash 相符，并按实际文件 hash 的排序 JSON 重算 source 摘要一致。receipt SHA-256 `8be6d5f36579092b81bf2e09c8ee18cdb03dcf5dbecb7aadf9d4ea4c9184fddd`。这是身份核对，不是重新 build、依赖闭包证明或外部授权认证。 |
| 历史报告 | 追加前 48,360 bytes，SHA-256 `a92d1fe172cf2cf2708c6163565242be41aa47d570ec79b9d33ec9bf3168d139`；原 R1/R2 前 33,829 bytes SHA-256 仍为 `386cd488b649335afb0aae0d3d8e0a41232f367da3f171c6b5699e029975c11d`。本 R4 只在 R1–R3 后追加。 |

**实际 diff 的取得方式：**17 个修改文件有 E4/before 前像，已校验前像 hash 并读取/比较真实 no-index diff。另 10 个测试没有该目录的前像，且不在 HEAD 中，未假称只靠 HEAD diff 已审：其中 9 个仅 fixture import/折行改变，在内存逆向替换 import、恢复折行后逐字节 hash 与 entry 原值一致；没有写回这些文件。`review-r1.test.ts` 则找到历史公共代码副本，SHA-256 `aa8b2310b94708b4c4d0520c5ed8bf3ae744e0e2d4ef083352c3781c9556f0ed` 与 entry 相符，再比对实际 diff；采用的副本位于 `artifacts/B09/windows-x64/20261107T173347Z-r3-code-review-sync/current-public/tests/analysis/review-r1.test.ts`。故前像定位问题已解决，不凭未知前像推断“只换 import”，也不把历史副本的旧验收权限恢复。

### R4.4 其他代码判断及限制

- Ledger 的可写财务状态集中到 Host；预算总量和 collector 总量改由其投影。complete/null、knownSubtotal、reservations、dispatchWitnesses 分栏，不能将见证或预留当发票。配置/原 grant/输出、严格 settled/stop/exit、重复结算、未知不得开始下一次等守卫，以及拒 proxy/getter/toJSON/额外字段的受界纯数据摘要实现已阅读。R4-01 指出的旧 Run attempt 支路尚未完成同源迁移。
- `ModelService.analyzeCandidate` 的新 onReceipt 位于 `await #execute` 之后；既有链仍经 SDK 正常结果、managed exit/清理和完整 receipt。未增加 SDK 终止 API，未在 submit ACK abort。相对 grant 与更早绝对 deadline 分开；没有将恢复原 300000/12000 两层边界误称提限。两协议 profile/§50 case4 可行性仍须 F05 证明，本切片不提供真实 SDK 终态新验收。
- collector 校验 Host binding、policy、attempt 数、receiptFingerprint/knownUsage 对应后投影财务侧证；canonical receiptFingerprint 与原 artifact 字节 hash 明确分开。unit I/O 仍强制 mock=true；正式 live validator 的拒绝不能冒充 eval-report2/contract_fixture 准入已完成。旧 report1 的失败 cases0/无 typed steps、正式 verifier 的单 receipt 限制是已披露剩余项，不在本次重复创建同义发现。
- 原 fixtures.ts 的 `b56febea7d6b1c8ab53da21c8459f9447ce0222bf2a5330541eab61a8ec69dd3` 字节恢复并保持。新 adapter 只校正测试收据配置和 Host 通知，不变 candidate/annotation/golden。旧 finalizer 五条具名用例改调 CLI 同一个导出函数，原 stop-after-close/独立 sealing 时间断言保留；它们仍是 unit I/O，不是 SDK/凭据实证。
- Harness 只增加真实新模块/测试/adapter 的 B01–B09 严格输入及 B09 新测试，没有删除原必测、放宽时限或移除 postCheck；没有新建 FIX-2 叶或启用组件缓存复用。严格整源 A 不变。

### R4.5 保存的测试/命令证据（本审查未执行）

31 份 `*-command.json` 对应的 62 份 stdout/stderr hash 相符；最终全源/typecheck/format/有限 secret scan 与 B01–B09 命令均记录相同的当前 source/build 前后身份。九叶 result.json 的全部声明输入逐份匹配当前文件（B01–B09 分别为 277/278/276/276/278/278/278/271/272 项）；这不替代缺失的外证。

- 保存的初始业务 RED 为 `host-accounting-red-tests.json`：2/0/2、skip/todo0，命令 exit 1，分别针对超原 output grant 与错配置不能触发付费修复；不是仅 import 新模块失败。
- 当前 analysis 为 **1476/1476，42 文件**；全源 `node node_modules/vitest/vitest.mjs run --reporter=json --outputFile=…/full-source-final-tests.json` 为 **2802/2802，88 文件，failed/skip/todo0，exit 0**。逐 assertion 重算相符，未见隐藏失败套件；相对 R3 的 2771 具名用例多重集合无删除/改名、增加 31 条。各组计数重叠，不相加。
- 阶段性失败保留且不当业务 RED：首次消费者绝对截止优先级回归；首全源 2800/2791/9 中相对 grant 回退、旧 AST-finalizer setup 及 fixture hash 问题；后续测试期望/I/O 双桩转发/动态 import、JS 类型推断错误，见 regression-summary.failedHistory。当前 GREEN 不消除 R4-01 未覆盖的断言。
- 最终 repro/typecheck/format/有限 secret scan 保存 exit 0；repro 通过正式叶的真实 build-repro 步骤记录，非以单构建代替。有限扫描 235 文件/0 发现不是完整安全审计。审查者只读这些记录，未执行上述命令。

| 正式叶 | 各叶本地 tests（skip0） | 保存的正式结果 |
| --- | --- | --- |
| B01 | 53/53 | passed，exit 0；不是 Gate/发行批准 |
| B02 | 171/171 | blocked，windows-acceptance post2 |
| B03 | 58/58 | passed，exit 0；不是 Gate/发行批准 |
| B04 | 241/241 | blocked，public-doi-acceptance post2 |
| B05 | 261/261 | blocked，parsing-comparison post2 |
| B06 | 118/118 | passed，exit 0；不是 Gate/发行批准 |
| B07 | 135/135 | passed，exit 0；不是 Gate/发行批准 |
| B08 | 325/325 | blocked，live-provider-evidence post2 |
| B09 | 1566/1566 | blocked，analysis-evaluation-evidence post2 |

正式记录来自 `node tools/harness/run-round.mjs Bxx`，不是伪 FIX-2 叶。B09 精确目录为 `artifacts/B09/win32-x64/verify-1794745598248-2f4fbdf0-e2e8-46b9-b081-bfec896adce2/`；其余路径由 E4/formal-current-summary.json 与冻结清单逐份绑定。所有到期外证/新包/适用实测及最终独审没有因此通过。

### R4.6 产品、平台、安全与未核验范围

1. **ADR003→002：**B02/B13/G-B 可以使用真实开发机包，不提前索取干净 Windows/无预装 Node VM；该兼容性验证仍在 V01/V02 独立 VM/小范围分发到期。真实包内 runtime、适用系统凭据跨进程读回/仅自建清理与单独授权不减。macOS/Debian 原生延期但代码/独审必需；本切片为共享 Host/Node 契约，不宣称两端原生实测。签名及三端 Actions Release 产物只在发行阶段要求，build 不等于功能验证或发布授权。
2. **历史/证据/人工保护：**本阶段未改历史四字段规则（标题、发表时间、作者、第一署名机构）、页码/坐标来源或分类规则。Service 仍在事务前核 source/活动状态，存储仍重建候选/核 citation 绑定，human current revision 保护分支保留；未改旧 SQL/schema 或正式库。这里的静态检查不抵 F04/F06 的 v1/v2 兼容、来源投影和人工保护实测，R4-01 正是旧 Run 财务明细仍有缺口。
3. **备份/GC：**没有本阶段备份代码增量，不虚构已验证 B11/B12；一致 SQLite 快照、先 GC 保护/固定不可变对象、manifest 最后提交、新目录恢复等原要求继续有效。不复制活动 db/WAL、不触远端备份。
4. **密钥/网络/预算：**未变系统安全存储或明确 memory 模式、DOI 公网固定地址/TLS/逐跳限制、内网备份信任域和领域工具白名单；未改 SDK/provider/依赖、累计 SSE/正文安全界、评测预算或 golden。grantId 不是 D2，财务快照不恢复余额；旧 grant 全闭、Key 按约保留，F10 仍需绑定最终身份的新明确 D2。
5. **本会话未核验项：**未运行任何测试、build、正式 collector/verifier、SDK、SQLite/独立读回、包或系统凭据/网络实测，未执行 E4 的 capture/summarize/freeze 脚本。辅助检查仅以已先核验的现有包内 Node v24.22.2（SHA-256 `1c331340fa6cac5e4294725959070a143fa0507195a78ad77eed7943f719aac9`）读取公共文件/JSON/hash 和只读 Git/具名代码文件定位，不导入项目模块。没有读/hash/copy Key 及副本、读取 Orca 认证、安装依赖、改变环境或发起外部操作。需要行为复现时须另核测试范围/副作用并使用隔离目录。

### R4.7 交回原实现会话

- 记录 `B09-FIX-2-R4-01 / P2 / changes_requested`，先补同源逐 attempt 投影的业务 RED 并修复；不要只更新“已实现”布尔值或把已知账降为 unknown。保留现有报告/失败证据，重新绑定代码、测试及 source/build 后复审。本会话不代为实现或改 status。
- 其后继续依赖顺序内未完成 F03：完整领域 Ledger/ValidationReport/选中来源/result-v2、失败及未开始 case/typed steps 的 report-v2、实际 1/2-attempt 到正式 verifier 的全矩阵；不要跳到 F04/F05 或将财务切片冒充 S1–S7、F09/F11 接受。
- 当前本地叶声明已有新记录，但不自行消除 F08/F09 迁移/最终新包/适用 Windows 实测、外证及独审债务。旧 `bbb…`、R3 的 `3db8…` 证据不能贴当前 `c6b020…` 身份继承；后续修复的新身份亦须重新判断适用性，严格整源 A 保持。
- 本 R4 只追加审查报告，保留 R1–R3；不批准 Gate，不自动真实 API/DOI/Key/probe、收费重试、B10/Flutter、Git 提交/推送、Actions/Release 或发布。等待用户回原实现会话修复/收束。

## R5 — R4-01 逐 attempt 财务投影修复：限定接受

### R5.1 对象、独立性与结论

- 日期：2026-11-15。先读 ADR003→ADR002，再核 AGENTS、status、轮次§9、计划对应执行记录、设计§16、ADR013/014、R4及新交接。当前明确目标是 **R4-01 修复增量**，不是整个 F03/FIX-2 验收。E5 指 `artifacts/B09/B09-FIX-2/20261115T133259Z-r4-attempt-detail-projection/`。
- 可见环境仍为 `PI_MODEL=gpt-6-astra`、`PI_PROVIDER=openai-codex`、`PI_SESSION_ID=01a1de4b-4f3f-7748-b52f-90d5630c8697`。本会话沿用 R2–R4 的审查上下文，未参与此次修复实现/测试生成；不声称与 R4 是不同审查者，也不以环境变量认证实际路由、订阅或人员身份。没有切模型或创建/委派 Agent。
- **结论：`accepted_limited_R4_01_fix`。**在本节绑定的当前代码和保存证据范围内，`B09-FIX-2-R4-01 / P2` 确认解决（`review_confirmed_resolved`）；未发现新的阻断问题。仅解除该逐 attempt 投影缺陷，不以本结论扩大旧 R2/R3 的范围、重写 R4 的旧目标结论或把完整 F03 标完成。
- 本次是静态代码/证据复审，**不是审查者执行测试通过、F09/F11、整轮 passed 或 Gate 批准**。父 B09 继续 blocked / needs_evidence，F03 in_progress，F10 没有新 D2。R8-01/02、父 R5/E01、F02-01、最终声明/新包/适用实证及独审债务保留。

### R5.2 当前目标与实际增量

入场核对 `2026-11-15T14:31:49.216Z`，追加前于 `2026-11-15T14:46:46.447Z` 再核，目标未漂移。

| 项目 | 当前身份与核对 |
| --- | --- |
| HEAD / branch / index | `419323634caa5a0141882bf9567b378fd05209ee` / main / index 空。 |
| Git 状态 | 29 项 tracked 修改、298 项 untracked；porcelain-v1/-z/全部未跟踪原输出 SHA-256 `0e9e83e3d410d39591e631c0e2c6365a643f7df00140ebd2049e9067ba4fd34c`。路径状态与 R4 末次相同，不将大量旧 dirty 工作归为本增量。 |
| 实际 HEAD diff | `git diff --no-ext-diff --no-textconv HEAD --binary -- . :(exclude)key.ps1 :(exclude)**/key.ps1`：1,367,509 bytes，SHA-256 `26672ef5e2cd23d59ada5e53854c4bdc9c77474befd61412745df798869b54a0`。该 diff 不包含 untracked 内容，不能单独代表审查范围。 |
| 阶段差异 | E5/entry.json 的339个公共前像中，11个改变、328个不变；无新增公共文件或删除。11个均有匹配 entry hash 的 before/前像，已生成并核对实际 no-index diff；包括当前仍未跟踪的代码/测试。变更为2产品＋2既有测试＋7登记文档，不是整棵 dirty 树。 |
| 清单身份 | E5/phase-changes.json SHA-256 `9533648d6c64f0cf5a48ba09a199555340dd4d92837a4b97e5d28efb1f81212d`；E5/review-fingerprints.json SHA-256 `932c7c2559981e2b68f06490eb327c5065aa61724567147c4be67a3736fcdc1d`。44/44 target、133/133阶段 artifact、136/136 formal artifact 字节匹配。 |
| source / build | source `303ae85c0cb564f6db91ccc0581e9a519d547b255fbb19181a347111482d7c91`；264源/1648编译输入/139输出逐份匹配，并用实际文件 hash 的排序映射重算 source 摘要一致。`services/host/dist/build-manifest.json` SHA-256 `0fae14020ada2ba60750d4857cdab3f5c79f137904c574af6ee5f07916a708ae`。 |
| 历史及保护项 | 16/16保护项与 entry 原字节一致，包括 Ledger、存储、旧 SQL/schema、ModelService、安全契约、依赖、Harness 映射、原 fixture/adapter、批准设计/计划及报告。追加前 R1–R4 报告65150 bytes，SHA-256 `4b86baaaa144316ffe15a90fdd5ad536a0d095593104e3b9c0b8d284d6f2a010`；本次只在其后追加。 |

四个产品/测试增量文件的 SHA-256：

| 文件 | SHA-256 |
| --- | --- |
| `services/host/src/analysis/budget.ts` | `d79ce8474e43b91838ad964a23298fef5af28dbea673596ef465e2b3f9339a3b` |
| `services/host/src/analysis/orchestrator.ts` | `a22bf490ebea3513e98ad027b05f74f9748fbcc7db6715b77a60bd7cb7243e07` |
| `tests/analysis/attempt-ledger.test.ts` | `b02c51570df1ac0e7ec4fe94858174ae10843efbc1f62d7078cdd87ab6a1288b` |
| `tests/analysis/persistence.test.ts` | `79648a020faa9a96626fdaae2cb1ada7efb3364db61adcfa60a99e7b3fedf445` |

哈希/清单匹配只证明所检查字节一致，不证明作者、授权、完整依赖闭包或实际模型服务行为。旧 c6/3db/bbb 的外证不能贴当前303身份继承。

### R5.3 R4-01 的处置依据及复现范围

**原问题与触发条件不改写：**有效完整 receipt 已在 Host 结算，随后 observer 或必需 receipt 保存抛 EACCES，旧 catch 将 grant=4/null/null 写进 attempt，而根账是已知2/100/0.0001。R4定位与 P2 严重性保留为历史。

**最小修复已落实：**

1. `budget.ts:82–104` 的 `legacyAttemptUsage(index)` 只读对应 Host record；检查安全整数/正索引、有记录、非 running，known 分支返回该记录的 knownUsage，unknown 分支返回原 v1 请求预留上界及 null token/cost。它不是按全局 usageKnown 或 charged 猜结算状态，也没有第二套可写计数。
2. `orchestrator.ts:187–192,217–222` 的正常验证与 catch 分支均改为同一投影。既有 accepted/codes、EACCES、partial、已知根 usage 和退出/取消/截止检查未删除；没有将 known 降为 unknown、清错改成功、退款续权或增加重试。
3. Ledger 原实现未变：snapshot 克隆有界纯数据，finish 按真实结算状态保存 knownUsage/清预留，缺 usage 或有成本上限但成本未知时仍 unknown。因此返回投影的新对象不能修改内部账本；前 known、后 unknown 不会抹掉第一条已知明细，也不会把第二条预留当已消费。
4. `attempt-ledger.test.ts:100–286,329–360` 为原两个故障场景增加精确逐 attempt 对账，并补 known→unknown、已通知但 usage/受限成本未知、不可变/缺失或运行中索引。没有仅调整期望值去适应旧 grant，也没有把 fixture 改成 requests=4 来掩盖差异。
5. `persistence.test.ts:257–469` 的新增两个场景经过真实 `AnalysisService.run`/存储事务及 `get`，再以 `process.execPath` 启动不同 PID、同 Node 版本的只读原生 SQLite 子进程。读回检查明细/根账、partial/EACCES/accepted=false、零预留、人工可见 revision/新 AI 父分支、notes、旧 Run 字节 hash、完整性/FK；父进程另核 getPaper 前后相等和读历史不调模型。

**真实/替身界限：**模型与 receipt 是受控 fixture；observer/save 中的 EACCES 是注入故障，不是 OS ACL 或真实供应商故障实测。生产 collector/Host/SQLite 持久化及独立子进程读回并非返回预制 result 的 mock。库来自 owned 临时 fixture，人工分支 SQL 只是该库的布置，未改旧 SQL 文件或正式库；PDF/解析证据仍是受控样例。不能据此宣称真实模型、实际 PDF 质量、App、系统凭据或包运行通过，也不修补既有历史 Run。

本次没有新增 finding，不以缺少整个 v2 的交付重复制造 R4-01 同义缺陷。完整迁移和正式准入仍由下列未完成任务负责。

### R5.4 保存的 RED/GREEN、正式结果与未核验项

本审查未执行这些命令。20份 `*-command.json` 与40份 stdout/stderr hash 匹配；最终14项 analysis/全源/types/format/有限扫描及九叶命令均记录当前 source/build 前后相同。早期 RED、format --write、目标 GREEN 和初次 types 的旧 build 身份，以及 repro 的重建前后变化，已与当前完整回归区分，未把前者冒充新编译产物实证。

| 保存证据 | 核对结果与含义 |
| --- | --- |
| E5/r4-attempt-detail-red-tests.json | 31 total /29 passed /2 failed，skip/todo0，exit1；失败在原两个场景的 attempt 明细比较，不是 import/setup。 |
| E5/r4-persisted-detail-red-tests.json | 14/12/2，skip/todo0，exit1；两条均为 `expected 4 to be 2` 的持久化明细断言。 |
| E5/r4-target-green-tests.json | 49/49、2文件、failed/skip/todo0，exit0；范围包含上文受控错误下的真实临时 SQLite/子进程读回。 |
| E5/r4-analysis-current-tests.json | 1482/1482、42文件，failed/skip/todo0，exit0。 |
| E5/r4-full-source-current-tests.json | 2808/2808、88文件，failed/skip/todo0，exit0；逐 assertion 重算一致，未见隐藏失败文件。相对 E4 的2802具名用例多重集合无删除/改名，增加6条。各组重叠，不相加。 |
| 共享检查 | `tools/build.mjs --reproducible`、`tsc --noEmit -p tsconfig.json`、原范围 Prettier --check、`tools/check-secrets.mjs` 保存 exit0；repro 输出明确重复构建输入/输出 hash 一致。235文件/0发现的有限秘密扫描不是完整安全审计。 |

实际项目命令保存为已核验 Node 执行 `node_modules/vitest/vitest.mjs run`（带对应范围及 JSON 输出），正式叶为 `tools/harness/run-round.mjs Bxx`，没有伪 FIX-2 叶。九份 result.json 的 inputSha256 全部匹配当前文件；B01–B09分别277/278/276/276/278/278/278/271/272项，汇总与原件一致，未改原必测或 postCheck。

| 正式叶 | 本地断言（failed/skip/todo0） | 原始正式结果 |
| --- | --- | --- |
| B01 / B03 / B06 / B07 | 53/53；58/58；118/118；135/135 | 各自本地正式 passed、exit0；不当本审查执行或 Gate批准 |
| B02 | 171/171 | blocked，windows-acceptance post2 |
| B04 | 241/241 | blocked，public-doi-acceptance post2 |
| B05 | 261/261 | blocked，parsing-comparison post2 |
| B08 | 325/325 | blocked，live-provider-evidence post2 |
| B09 | 1572/1572、47文件 | blocked，analysis-evaluation-evidence post2 |

B09精确原件为 `artifacts/B09/win32-x64/verify-1794751137049-3e5104a9-181d-4e80-9c2e-32a61398065e/result.json` 与同目录 tests.json；其余八叶由 E5/formal-current-summary.json 绑定，已逐份读取原 result/断言及校验声明输入。五个 blocked 均仍为 `ACCEPTANCE_EVIDENCE_REQUIRED`，不能把本地 GREEN 改叫整体验收 passed。

**本会话执行边界：**没有运行测试、build/types/format/secret scan、collector/verifier、SQLite、SDK、包、系统凭据或任何联网/收费操作；没有执行 E5 的生成/冻结脚本。辅助检查仅使用宿主授权的仓库只读工具及先核 hash 的现有包内 Node v24.22.2（`1c331340fa6cac5e4294725959070a143fa0507195a78ad77eed7943f719aac9`）读取公共文件/JSON/hash、只读 Git，不导入产品模块。context 辅助工具的根目录错配导致拒绝后停止该通道，未改权限/配置；若干只读摘要的转义/字段选择错误在核对实际结构后纠正，不算业务 RED 或产品测试失败。没有读取/hash/copy Key及副本、Orca认证、系统凭据，未安装依赖、修改环境或使用 Proma 记忆。

### R5.5 平台、产品不变量及交接

- **ADR003→002：**Windows干净/无预装Node的独立VM和小范围分发仍在V01/V02；B02/B13/G-B可用真实开发机包。核验包内runtime、适用系统凭据跨进程读回/仅自建清理和单独授权不减。macOS/Debian原生延期但同等代码/独审必需；本修复是共享Host逻辑，不声明两端原生已测。签名及三端Actions Release产物只在发行阶段到期，构建不等于功能验证或发布授权。
- **历史与人工：**未改标题/发表时间/作者/第一署名机构规则，也未改PDF/version/parse/block/page绑定、引用/分类校验或存储人工保护。新增测试的getPaper相等、人工可见分支/notes/旧Run保存，只证明其受控场景，不是实际论文四字段质量或F04/F06全部来源/兼容责任的验收。
- **备份与安全：**没有备份/GC实现增量，一致SQLite快照、先保护/固定对象、manifest最后提交及新目录恢复仍为到期要求。没有改DOI公网地址固定/TLS/逐跳限制、内网备份信任域、系统安全存储/memory模式、领域白名单、SDK/provider、累计SSE/正文/参数安全界、预算、提示或golden。旧grant/余量继续关闭，Key按约保留；F10需绑定最终身份、两样本外发、指定Key、绝对窗口及预算的新D2。
- **交回原实现会话：**可依据本 R5 仅登记 R4-01 的限定独审解决，保留 R1–R5/原RED/旧身份，不将整个 F03 标完成。继续 F03 的完整领域Ledger/ValidationReport/选中来源/result-v2、失败/未开始case及typed steps的report-v2、实际1/2-attempt正式准入与完整负例；不能跳 F04/F05 或提前接受 S1–S7/F09/F11。
- 严格整源A继续有效，F07/F08组件复用政策未启用。当前本地声明记录不清除最终新包/适用Windows实证、外证、迁移/声明与F09/F11债务。后续改代码须按新身份重新回归/判断适用性及独审，不能继承本 R5 或旧包的通过说法。
- 本会话只追加报告，不改源码、测试、status/Gate或实现证据，不自动Git写操作、真实调用、B10/Flutter、Actions/Release或公开发布。等待用户回原实现会话登记并继续获批范围内的收束。

## R6 — F03-C1 报告保存结构基础：一项 P2，需修订

### R6.1 目标、独立性与结论

- 日期：2026-11-15。先读 ADR003→ADR002，再读 AGENTS/status、轮次§11、对应计划执行记录、设计§18及相关规范、ADR013/014、新交接与前次报告。实际目标是 **F03-C1 的 report-v2 保存结构校验及正式入口拒绝边界**，不是完整 F03。E6 指 `artifacts/B09/B09-FIX-2/20261115T153511Z-f03-c-report-storage-contract/`。
- 本可见会话沿用 R2–R5 的审查上下文，未参与 C1 实现或证据生成；不是从实现者上下文自审，也不声称换了一个不同审查者。可见 `PI_MODEL=gpt-6-astra`、`PI_PROVIDER=openai-codex`、`PI_SESSION_ID=01a1de4b-4f3f-7748-b52f-90d5630c8697`；仅记录环境标识，不认证实际路由/订阅/人员。未切模型、未创建或委派 Agent。
- **结论：`changes_requested`，C1 暂不接受。**新增 `B09-FIX-2-R6-01 / P2`：case 与根完整 usage 同时被改成已知小计时，非零未知预留仍可与“完整已知”共存并获 storage_validated。这是 C1 自身报告内账务一致性缺口，不要求它提前完成附件核验、Host 完整 Ledger 或成功准入。
- R5 对旧目标 R4-01 的限定解决不重开；当前登记仍为 review_confirmed_resolved / blocking=false / independentClosed=true。父 B09 继续 blocked / needs_evidence，F03 in_progress；R8-01/02、父 R5/E01、F02-01及剩余 S1–S7、声明/包/适用实证/F09/F11 债务不关闭。F10 无新 D2，不是整轮 passed 或 Gate 批准。

### R6.2 新发现

#### B09-FIX-2-R6-01 / P2 — 完整 usage 与未知预留缺少互斥校验，可把已知子集包装成全账

**位置与依据：**

- `tools/analysis/evaluation-report-contract.mjs:192,210–218,221–226`；文件 SHA-256 `93b4c671f1e0abb06a9a85969353fb05327e913469daba27374e97af64d730e7`。
- `:192` 只要求非 null 的 case.usage 等于该 case 的 knownSubtotal；`:210` 仅以所有 case.usage 非 null 推导 known；`:214` 只核 reservations 的根/子求和。没有检查“完整 usage 已知”与“仍有未知预留”是否互斥。
- ADR013§5/§7.1 要求完整 usage 与已知子集/未知预留分栏，case.usage 对应 Ledger.totals.complete，不能把子集升级成完整账。现有未改的 Host Ledger 在 finish 中将 known record 的 reservation 清零，其 `validateAttemptAccounting` 也明确拒绝 known record 带非零 reservation。C1 不读取 Ledger 文件，仍可以检查报告已经声明的这项内部矛盾；不需要认证外部事实才可拒绝。

**触发条件与静态推导（本审查未执行复现）：**

使用 `tests/analysis/evaluation-report-v2.test.ts` 已有 `report()` 工厂所产生的合法 `known-first-unknown-second-receipt-absent` 控制（保留它对时间和文件索引的调整），只作以下联合变化：

```ts
const r = report('known-first-unknown-second-receipt-absent');
r.cases[0].usage = { ...r.cases[0].knownSubtotal };
r.totals = { ...r.knownSubtotal };
r.totalsKnown = true;
// 不修改 failed 状态、attemptRefs、notStartedCases 或任何 reservations。
```

原 knownSubtotal 是 requests=2 / toolCalls=1 / tokens=100 / costUsd=0.001；case 与根仍保留未知预留 requests=2 / toolCalls=1 / tokens=150 / costUsd=0.002，第二 attempt 的 receiptDigest 仍为 null。

从当前 schema 与控制流可推得：failed 分支允许 usage 对象，形状仍合法；case.usage 等于 knownSubtotal；known 被推为 true；根的两个小计/预留求和与 totals 比较也全部满足。函数将返回 `storage_validated`，并给出 modelRequests=2、totalTokens=100、estimatedCostUsd=0.001，而不是拒绝仍带未知预留的“完整已知”声明。这没有进入或执行真实 provider、SDK、库或正式 CLI。

同类缺口也可由一个已知正例同时增加 case 与根的 reservations 触发；只改根 reservations 会被现有求和检查拦住，不能覆盖联合自洽但语义矛盾的输入。

**影响及测试缺口：**

现有具名用例 `does not upgrade unknown complete usage to the known subset` 只改根 totals/totalsKnown，case.usage 仍为 null，因此只验证根/子不一致会被拒绝；未覆盖上述同时改 case 与根的输入。46/46、2854/2854 的保存 GREEN 不能证明本缺口已覆盖。

问题限于 C1 存储结构结果及其返回的申报用量：`successAdmission/artifactsVerified/hostLedgerVerified=false` 并未被绕过，正式 v2 CLI 仍拒绝，未据此认定已经能取得 Harness passed、实际多扣/少计或恢复付费权限。但“不认证外部证据”不能替代本模块承诺的报告内 known/null/预留一致性。

**最小修复与所需回归：**

1. 在同一个生产 storage 校验入口补 case 级必要条件：非 null 的完整 usage 除等于 knownSubtotal 外，只能伴随明确全零的未结算预留；根保持逐 case 汇总与完整/null一致。不能仅校验根求和，也不能把 null 或近零费用容差视为“没有预留”。零预留只是必要条件，不能反过来据此认证真实 known 或将 unknown 自动改 known。
2. 保留原合法失败形状。尤其**不要简单新增“所有 digest 非 null 才允许失败报告中 usage 已知”**：完整 receipt 已在 Host 结算、后续 artifact 写入失败仍可能有已知费用，这正是 R4/R5 保护的情形。该问题应依据互相矛盾的 complete/预留栏拒绝，而不是把无文件一概改成 unknown。
3. 原实现会话经实际生产入口补上述联合变异的业务 RED，再最小修复/GREEN；另覆盖 requests/tools/tokens/cost 预留逐维的联合变异、真正 unknown 保持 complete=null、已知全零预留正常通过，以及已结算后 artifact 失败仍可保存已知消费。正式 file/CLI 的 v2 前置拒绝继续保留。
4. 不清空预留、删除失败 attempt、改字段凑通过，不修改旧证据或旧 SQL、不提预算/安全界。按新身份回归和冻结后复审；本会话不实施修复、不执行该复现。

### R6.3 当前身份、真实 diff 与新增未跟踪文件

入场 `2026-11-15T16:31:20.704Z`，追加前 `2026-11-15T16:46:35.115Z` 再核，目标未漂移。

| 项目 | 当前核对 |
| --- | --- |
| HEAD / branch / index | `419323634caa5a0141882bf9567b378fd05209ee` / main / index 空。 |
| Git 状态 | 29项 tracked 修改、302项 untracked；porcelain-v1/-z/全部未跟踪原输出 SHA-256 `7af1ccfd647ddc3fcb96523c4ad1c11d9ccec1b252f76fd71b186d860387d89e`。保留历史 dirty 工作，未全部归为本阶段。 |
| 实际 HEAD diff | `git diff --no-ext-diff --no-textconv HEAD --binary -- . :(exclude)key.ps1 :(exclude)**/key.ps1`：1,371,447 bytes，SHA-256 `337fadf1ebeb7da0b72f87ab78c54acf39e889fb2c10084246c3c2fb69b167c0`；不包含 untracked 内容。 |
| 阶段增量 | entry 的339个公共前像中9个变化、330个不变；另增4个源/测试文件，无删除。已有增量是 verifier、Harness 映射及7份登记文档，不是整个旧 dirty 树。 |
| 冻结清单 | E6/review-fingerprints.json SHA-256 `bb1894e867707c5a0cbcf17f6c7658d3b514da923a5004a62c9eeba07b9ac466`；30/30 target、102/102阶段 artifact、136/136 formal artifact 匹配。phase-changes.json SHA-256 `fc4fc530fb55f7bd67cf73ce5d61ffcbfc311570a6a6d5429ef5a079589b7091`。 |
| source / build | source `71998fdff8a647c88fa8272da01fe9d1716062d2c21b371d40c705e447f08ff5`；268源/1648编译输入/139输出逐份匹配，并按实际文件 hash 排序映射重算 source 一致。build receipt SHA-256 `a97280d04e6500582ffcb004183c324577fa9d112abb09e8028016a7a3ed1bfc`。输出未变不表示可继承旧303外证。 |
| 旧报告 | 追加前78097 bytes，SHA-256 `6ce6f5ac20e8a6bb3d8bda2df5cbf48833cf5442c26d24bda246389645243df7`；R1–R5原文不改。 |

七份文档有本阶段匹配 hash 的 before/前像，已核实际 no-index diff；status 的差异是 C1 指针、范围与证据登记，没有改变任务 status、Gate、liveAuthority 或 R4-01 的关闭字段。verifier 与 rounds.json 没有本阶段 before 副本，但已分别找到 `artifacts/B09/B09-FIX-2/20261115T133259Z-r4-attempt-detail-projection/before/tools/verify-b09.mjs`、同目录 `tools/harness/rounds.json`，其 hash 分别为 entry 要求的 `b3a6ca760200b9c63d628bdcf54c9954eff244d77f21ac0b209710c45b09699c` / `5ca04ebea933bcf36e518c11de766f9496dfde443f73d6dc8b3a8195c436b3ce`；据此前像审实际 diff，故该定位缺口已解决，未假称只看 HEAD diff 足够。

四个新增文件均按完整代码或完整 JSON 解析/来源对照检查：

| 新文件 | SHA-256 |
| --- | --- |
| `packages/contracts/schema/analysis-evaluation-v2.schema.json` | `bbbd25828b70774089cb13c99d630ed17889a69d6fc97b806401c48c3372f37a` |
| `tools/analysis/evaluation-report-contract.mjs` | `93b4c671f1e0abb06a9a85969353fb05327e913469daba27374e97af64d730e7` |
| `tests/analysis/evaluation-report-v2.test.ts` | `a8afa3543d964d20b41b783a8e84fe34540b86ab988c338a19992ea12076b352` |
| `tests/analysis/report-v2-metadata-fixture.json` | `2d07f6ec4b9e5c1131dafc80fb0c7075cae87eb0b790a7f23369dec12b9f979d` |

当前 `tools/verify-b09.mjs` SHA-256为 `89c97d1c82d5c1ef212add166b148a92c61e65707a84090113dba79a534e8278`。哈希核对不认证作者、外部授权、依赖闭包或服务真实性。

### R6.4 其他静态判断及范围限制

- schema 的九个定义逐项与 F02 contracts.schema.json 对应定义一致；设计源 SHA-256 `fb2a99fdda33c4d39298fc454f89ae6f18b5089fd5a1e3260e98ee830981399b`。运行模块读取独立生产 schema，不动态读设计文件；没有发布 candidate2/result2 或迁移旧 SQL。新 schema 单独的4096文件形状界不被用来提运行权限，storage 仍限制1024文件。
- 入口检查版本的自有数据 descriptor；v2 只由显式 context.scope=storage 调用安全快照/结构函数。快照拒 proxy/accessor/toJSON/危险键/异常原型/稀疏数组等，并保留8192节点、深度16、数组1000、4MiB界；不截断或回显原始 AJV 错误。有限费用求和容差没有用于论文数字/单位/条件比较。
- file verifier 在 JSON 解析后、读取申报附件之前明确拒绝 v2；CLI/默认/provider_live/contract_fixture 调用不能把 storage_validated 当 passed。旧 v1 的严格单 receipt/events 检查没有放松；其双 attempt 不兼容仍是后续责任。
- case/未开始集合覆盖、连续唯一 attemptRefs、步骤/ref/布尔三态及顺序、ISO/时间序列、相对路径与索引摘要绑定均已检查；这些只是申报内部关系，不能认证磁盘字节、receipt、未派发边界或 Host 状态。R6-01 是其中完整/预留关系漏检，不能被这些其他检查抵消。
- 六份新 fixture 的 report metadata 与历史 R1 配对样例逐份相同，文件明确标明无 receipts/results/Ledger/实际边界见证，测试只调整自造时间与索引。没有读取真实论文、扩 golden、执行新 DB/SDK 或实现实际 collector/sealer；两 attempt metadata 正例不是实际首拒后二成链，也不是领域失败原因投影的证明。
- rounds.json 的语义差异仅为 B01–B09 各新增这四个 sourceFiles，B09 新增该测试文件；未删必测、改时限/postCheck、启组件缓存或增加 FIX-2 叶。严格整源A保持。

### R6.5 保存的执行证据：非审查者重跑

23份命令记录与46份 stdout/stderr hash 匹配。核对原 JSON 的逐 assertion、failed 文件与 skip/todo，未发现零用例冒充通过或隐藏失败文件。各组重叠，不相加。

| 范围 | 保存结果及含义 |
| --- | --- |
| v2-storage-red → target-green | 44/34/10、exit1 → 44/44、exit0，skip/todo0。9个合法 metadata 存储断言及1个 proxy 无副作用边界失败；不是缺导出/import错误。 |
| v2-formal-boundary-red → storage-green | 46/44/2、exit1 → 46/46、exit0。旧路径已拒 v2，但先触不存在附件而报 ENOENT；本 RED 证明的是前置明确拒绝码，不证明旧 v2 曾可正式 passed。 |
| 初次邻接 analysis | 1528/1527/1、exit1：原 connection-deadline 的 openai-completions / cap=undefined / payload-first / delta=-1 用例15000ms超时；失败保留，不能抹成全绿。 |
| 新隔离与最终邻接 | 同文件72/72后，analysis-current-final为1528/1528、43文件；两者exit0、skip/todo0。相关实现/测试/调度/时限未变，根因未确认，不声称修好SDK或环境。 |
| 最终全源 | full-source-current-tests.json：2854/2854、89文件，failed/skip/todo0、exit0。对旧303目标2808具名用例的多重集合无删除/改名，增加46；不因此关闭未覆盖的R6-01。 |
| 共享检查 | repro双构建、typecheck、format --check、有限secret scan均有保存exit0；239文件/0发现不是完整安全审计。生成路径/5处TS2339联合访问错误另列，不算业务RED。 |

早期44/46目标测试及直接 noEmit typecheck 位于重建之前，记录旧0fa build，不冒充新编译产物验证；其源模块范围与时间顺序已披露。重建后最终全源、邻接和九叶均绑定719/a972前后身份，九叶各自 types/build/repro等真实步骤exit0。未以输出相同直接继承旧303结果。

正式命令是核验 Node 执行 `tools/harness/run-round.mjs Bxx`。各原 result.json 的 inputSha256 与当前文件匹配，B01–B09分别281/282/280/280/282/282/282/275/276项。

| 正式叶 | 本地断言（failed/skip/todo0） | 原始正式结果 |
| --- | --- | --- |
| B01 / B03 / B06 / B07 | 53/53；58/58；118/118；135/135 | 各本地正式passed、exit0；不是本审查执行或Gate批准 |
| B02 | 171/171 | blocked，windows-acceptance post2 |
| B04 | 241/241 | blocked，public-doi-acceptance post2 |
| B05 | 261/261 | blocked，parsing-comparison post2 |
| B08 | 325/325 | blocked，live-provider-evidence post2 |
| B09 | 1618/1618、48文件 | blocked，analysis-evaluation-evidence post2 |

B09原件为 `artifacts/B09/win32-x64/verify-1794758954353-19c4df84-734d-45d4-b793-0c2ff9e3cc65/result.json` 与同目录tests.json；其余路径由E6/formal-current-summary.json绑定，已逐份核原件。五个blocked仍为ACCEPTANCE_EVIDENCE_REQUIRED，无新的适用外证通过。

**本会话未执行：**测试、build/types/format/扫描、正式collector/verifier、AJV验证器、SDK、SQLite、包、系统凭据、网络或收费调用均未运行；没有执行E6的capture/materialize/freeze等写入脚本。辅助程序只使用先核hash的现有包内Node v24.22.2（SHA-256 `1c331340fa6cac5e4294725959070a143fa0507195a78ad77eed7943f719aac9`）读取公共文件/JSON/hash及只读Git，不导入产品模块。一次只读哈希工具超时后仅续查未完成部分，前像路径/汇总字段选择经检查实际结构后纠正，均不是业务RED。context工具工作区错配拒绝后停止该通道，未改权限/配置；使用宿主已授权仓库工具完成读取。没有读/hash/copy Key及副本、Orca认证、系统凭据，未安装依赖或改环境。

### R6.6 平台、不变量与交回原实现会话

- **ADR003→002：**干净Windows/无预装Node的独立VM与小范围分发仍在V01/V02到期；B02/B13/G-B可用真实开发机包，但核验包内runtime、适用系统凭据跨进程读回/仅自建清理及单独授权不减。macOS/Debian原生延期但同等代码/独审必需；C1是控制端共享结构校验，不声明原生功能已测。签名/三端Actions Release产物只在发行阶段要求，构建不等于功能验收或发布授权。
- **产品保护：**本增量未改历史标题/发表时间/作者/第一署名机构、PDF/version/parse/block/page证据绑定、分类/人工修订/notes或旧Run读取，亦未改存储SQL。保存结构校验不是数据库写入实现或新人工保护实测，F04/F06责任不减。备份/GC没有本轮实现，不借此宣称通过；一致SQLite快照、先保护/固定不可变对象、manifest最后提交、新目录恢复继续必需。
- **安全与权限：**未改SDK/provider、预算/累计SSE/正文等安全界、DOI公网固定地址/TLS/逐跳验证、内网备份信任域、凭据安全存储/memory规则或领域白名单。旧grant/余量全闭，Key按约保留；新D2仍须绑定最终身份、两样本外发、指定Key、绝对窗口和预算。storage字段或hash不授权限。
- **下一步：**原实现会话登记R6-01并按上述同源入口补业务RED→最小修复→GREEN/相关回归→新冻结身份，交独立复审。保持R4-01的既有限定解决，不改旧报告/旧失败证据，不以新本地GREEN清除外证债务。
- 随后仍须按依赖完成完整F03：领域Ledger/ValidationReport/selected/result2、实际collector/sealer、失败/未开始case及全部attempt报告、实际1/2次正式准入及完整负例。不能跳F04/F05或把C1当S1–S7/F09/F11已交；严格A、最终声明/新包/适用Windows实测及独审义务保留。
- 本R6只追加报告，不改源码、测试、status/Gate或实现证据，不自动Git写操作、真实调用、B10/Flutter、Actions/Release或公开发布。等待用户回原实现会话修复/收束。

---

## R7 — R6-01定点修复及两轮诊断证据限定复审（2026-11-16）

### R7.1 结论、身份与边界

**结论：`needs_evidence`。** 新54dd目标的R6-01定点逻辑符合此前最小修复建议，本次静态审查未发现新的代码缺陷；但普通analysis仍有未解释的重复超时，当前全源、共享检查及严格路径A九叶未完成。诊断GREEN不替代必测，不能接受当前C1目标、关闭完整F03/FIX-2或批准Gate。本次不将R6-01登记为`independentClosed=true`，保留其P2、`implemented_pending_independent_review`及blocking状态；这不要求重复制造已具备的定点RED，也不把回归超时归因于该修复。

- 本会话承接R1–R6审查，未参与本次产品修复或诊断实现；不是第七个不同审查者。可见环境为`PI_MODEL=gpt-6-astra`、`PI_PROVIDER=openai-codex`、session `01a1de4b-4f3f-7748-b52f-90d5630c8697`；仅记录可见值，不认证底层路由、订阅或人员身份。没有自行切模型、创建/委派Agent。
- 按ADR003→002及AGENTS/status、当前轮次§12–14、计划执行记录、设计§19与ADR013/014定位范围：仅R6-01的1个产品模块＋既有测试，以及后续诊断的真实性/适用性。完整领域Ledger、实际v2产出与正式准入没有作为已完成提交，不将这些既存欠项重复制造成新finding。
- 本次只追加本报告，未运行测试或诊断。下列测试、构建及CPU数据全部是读取实现方已保存原件后核对的结果，不是审查者重跑通过。

### R7.2 当前目标、真实增量与冻结链

证据根简称：

- **E7**：`artifacts/B09/B09-FIX-2/20261115T171320Z-r6-reservation-mutual-exclusion/`，重点为`R6-fix-review-and-blocker-handoff.md`、`finding-disposition.json`、`entry.json`、`phase-changes.json`、`regression-summary.json`、`formal-current-summary.json`及`review-fingerprints.json`。
- **D1**：`artifacts/B09/B09-FIX-2/20261115T175312Z-deadline-diagnosis/`，重点为诊断summary/report、coverage更正与`diagnosis-fingerprints.json`。
- **D2diag**：`artifacts/B09/B09-FIX-2/20261116T001739Z-worker-covered-deadline-diagnosis/`，重点为`worker-diagnosis-report.md`、summary、原command/tests/profile/capture及`worker-diagnosis-fingerprints.json`。**D2diag只是目录简称，不是模型调用D2授权。**

入场读取与写前`2026-11-16T00:56:03.036Z`复核一致：HEAD `419323634caa5a0141882bf9567b378fd05209ee`、main、index空；29个tracked改动、302个untracked。原始porcelain-v1/-z/全部未跟踪状态SHA-256为`7af1ccfd647ddc3fcb96523c4ad1c11d9ccec1b252f76fd71b186d860387d89e`。实际HEAD binary diff为1,376,142 bytes、SHA-256 `c79336142e9d95879e8805d798e093b554b2041a0fdf5c5ab9b6d98a193d1336`，匹配最新冻结；使用no-ext-diff/no-textconv及明确排除PowerShell、.env路径的只读查询，未读取Key及副本。HEAD diff不覆盖untracked正文，不能单独代表审查目标。

以E7入场343个公共文件作基线逐项核对：**9变、334不变、无新增/删除公共文件**。9项仅为上述产品模块/测试及7份登记文档（ADR013、ADR014、设计、project-memory、轮次、status、计划）。检查了两份真实产品/测试no-index diff和文档变化；前像均有匹配入场hash的E7/before，不把29/302个历史dirty项统归本阶段。最新诊断新增setup/config/canary/helper位于自有artifact，不是新产品入口；相关实际内容和冻结hash另查。

| 当前绑定项 | SHA-256 |
| --- | --- |
| 实际重新枚举并排序哈希的source（268文件） | `54dd3b0d78ab355860d7bd57de8639ebfaa48b5e2ec78b6db376f80b923bbc42` |
| `services/host/dist/build-manifest.json` | `eb101fb3054fc5c38611d7885462b250d14074067702b44dd6451738da18cf49` |
| `tools/analysis/evaluation-report-contract.mjs` | `59b6c247d487e8477a7afd4be55c4cc11e7b0caaaa163cc4f1b684476c417861` |
| `tests/analysis/evaluation-report-v2.test.ts` | `fe69d2f0d4229fdc91bb2cdf671295f6a85b58fcf7517e22511daf7809b0587b` |
| E7/review-fingerprints.json | `ed57be1bf1af542abf6d107d8412a661d38a275222b5628968d4581a9f0bf7e9` |
| D1/diagnosis-fingerprints.json | `1785c9ad188695681c590a8af2a905990f8cfb323bf2dafa7426ede0333aa59d` |
| D2diag/worker-diagnosis-fingerprints.json | `2d5c275fb93354e80baec611c83cfc41de53a31ce4f21342c9b91e2ad4f40ad5` |

268 source、1648 compiler inputs、139 outputs共2055条映射逐项匹配实际文件；没有仅凭构建输出未变继承旧719证据。冻结核对的细节是：E7 target **26/30**当前匹配，D1 target **11/15**当前匹配；各自不匹配的同4份文件为project-memory、rounds、status、plan，均是后续诊断登记。它们由最新D2diag target **15/15**绑定，前像在各阶段before且匹配各entry。E7→D1的29个可映射公共目标、D1→D2diag的13个可映射公共目标均承接一致；不是未经解释的源码漂移，也不能把旧冻结说成全体仍匹配。E7 **49/49**、D1 **49/49**、D2diag **42/42** artifact hash匹配；当前formal artifact数为0，非已执行0条测试通过。

追加前R1–R6全文为95,321 bytes、SHA-256 `701a71c8ebfe4e1e97e1ab1ce0f13d7f4f2c1f70cf176eb3f20d014d3d159bf2`；本R7保留该完整前缀，不回写旧结论。报告追加是预期的review文件hash变化，不重新伪装旧冻结为当前完整快照。

### R7.3 R6-01/P2定点审查：静态修复符合建议，接受仍待证据

**位置：**`tools/analysis/evaluation-report-contract.mjs:28,195–201,218–226`；新增测试位于`tests/analysis/evaluation-report-v2.test.ts:101–235`。原R6条件是同时把case.usage和根totals提升为knownSubtotal、totalsKnown=true，却保留未知预留，旧校验因仅求和及非null判known而漏拒绝。

当前增加`isZeroReservation`，对requests/toolCalls/tokens/costUsd逐维使用`=== 0`：

1. case的非null完整usage仍须等于knownSubtotal，另外必须伴随四维精确零预留；根unknown时也逐case检查，不允许已知case藏在另一unknown case之下。
2. 整账known时根预留也必须精确零，堵住原费用求和容差可能容纳的微小正根预留。null、`1e-15`等不算无预留；原费用求和容差没有改为论文事实的模糊匹配。
3. 零预留仅是必要条件，不反向把null usage升为known；不修改输入、不清预留/删attempt，不要求所有receipt/events附件都存在才允许保存已结算消费。失败形状仍可保留known，R4/R5保护没有倒退。

新增14条中，9条针对联合提升、四维预留、null/微小费用、仅根微小预留及混合known/unknown根；另5条保留真正unknown、零不认证known、正常known全零，以及单双attempt结算后附件保存失败的合法形状。使用现有生产storage入口，检查输入未被改写；附件失败正例是**合成metadata控制**，不是新增真实SDK、EACCES、数据库或供应商账单证明。

正式file verifier/CLI、schema、安全快照/运行限额、旧v1及R4-01的Host代码没有本增量变化。storage结果仍不认证Host Ledger/外部附件、不构成successAdmission，正式v2仍前置拒绝；未以修复内部一致性为名扩成正式放行。

### R7.4 已有回归阻断与缺少的必测（不是新增代码finding）

核对E7原7份command及14份stdout/stderr hash，逐assertion复核计数、退出码、失败消息与零skip/todo；没有隐藏的无失败断言却failed的suite。记录为：

| 保存命令/结果 | 核对结论 |
| --- | --- |
| `r6-reservation-red`：60/52/8，exit1 | 8个`expected function to throw`；混合根负例自身shape当时不合法，不能把该条计为第9个业务RED |
| `r6-reservation-red-valid`：60/51/9，exit1 | 修正负例case为failed、产品尚未修改后，9个业务拒绝断言均真实失败 |
| `r6-target-green`：60/60，exit0 | 定点GREEN，原46条保留＋14；非整阶段通过 |
| `tsc --noEmit -p tsconfig.json`、`tools/build.mjs --reproducible` | 保存exit0；双构建stdout确认输入/输出hash一致 |
| 普通`vitest run tests/analysis`：1542/1541/1，43文件，exit1 | 原connection-deadline用例再次15000ms超时；零skip/todo，当前仍非GREEN |
| 当前全源、format-check、有限secret scan、严格A的B01–B09 | **未执行**；正式摘要9叶均`not_run_current_regression_blocked`、counts=null，不引用旧719的2854/1618/九叶结果 |

目标测试/noEmit在重建之前，虽源码已为54dd，其时构建收据仍a972；不能把它们说成对新eb编译产物的执行验证。重建后的普通analysis前后身份均54dd/eb。两文件的Prettier `--write`记录也不等于全项目`format:check`。原analysis的1528个具名断言全部保留＋14，无删除/换名；计数保留不改变本次1项failed。

**明确需要证据的阻断：**现有`CURRENT_CONNECTION_DEADLINE_REGRESSION`。定位E7/`analysis-current-tests.json`及`analysis-current-command.json`，失败全名为`R6 public connection deadline reaches actual locked SDK fake-fetch dispatch, not just final Job rejection openai-completions cap=undefined at payload-first delta=-1 stops new fetch after the persisted Job deadline`，错误为`Test timed out in 15000ms`。它是在核验Node24.22.2、原配置普通analysis、新54dd/eb目标上保存的失败，与前阶段同例；这只是已发生条件，不是稳定复现配方。本会话没有复现，不认定是本补丁、SDK、缓存、时钟或环境中的某个唯一根因。

最小后续工作不是提时限、skip、预热掩盖或不断刷GREEN，而是基于新增诊断假设与有效观测获取实质证据，处置回归后补原配置的必测、共享检查和严格A九叶，再按最终身份冻结交独审。当前资料不足以撤销该阻断，亦不足以独立关闭R6-01接受流程。

### R7.5 两轮诊断证据：覆盖已改善，原故障未解决

D1原6份command/12份日志hash匹配；暂时观察源为219b…，不能标成54dd生产执行。保存的文件72/72与三次analysis1542/1542均未复现；撤除观察后实际构建恢复54dd/eb，当前全部源/编译输入/输出及原test/config已匹配。旧外部CPU profile覆盖仅约372ms、无目标/SDK/adapter frame，原资料已更正为覆盖不足，不据此排除卡顿或认定原问题已修。

D2diag检查了实际`worker-probe.setup.ts`、诊断config、canary及runner/summary逻辑，并核4份command/8份日志、原test JSON、CPU nodes和capture：

- setup在**目标Vitest worker**使用本地`inspector.Session`，无TCP调试监听；继承原测试配置与15000ms测试/钩子限制。观察包装调用真实adapter并返回原Promise，不替换应用signal；有限events≤256、pending async≤8192，仅阶段/type/id/定时器创建栈等元数据。CPU采样与observer会改变观测条件，不能据诊断成功证明原时序问题消失。
- 文件诊断72/72：worker PID68072，CPU profile **957.388ms**，实际nodes含SDK **460**、adapter **9**个frame；analysis诊断1542/1542：PID12548、**881.109ms**、SDK **445**、adapter **9**。profile hash吻合、adapter call/resolve均有记录、无events丢弃或async溢出。上述是profile持续时间；Vitest目标断言时长分别约969.76/893.75ms，不能混同为上轮启动进程的短profile。
- 独立`timeout-canary.test.ts:4–6`故意等待未解决Promise、100ms时限；保存**1/0/1、exit1**是预期自测，不是业务RED或原必测失败。PID50660在约106.86ms保存context-abort快照（13个pending PROMISE），随后capture reason=`test-context-abort`、profile125.786ms；SDK/adapter frame为0且无adapter调用，符合未调用应用的控制。相同用例标题用于触发探针，不表示它执行了原connection-deadline用例。
- canary只验证此可处理超时路径的先快照/封存机制，不证明已抓到原故障，也不是所有死锁、阻塞或worker强杀场景都可捕获的保证。受控模型子进程double不是原生模型worker退出/真实provider验收。

因此可以确认新诊断样本确有目标worker/SDK覆盖，且采样器的独立超时路径有效；**不能确认原超时根因、产品已修或普通analysis已GREEN**。最新summary、轮次与status仍如实保留这些限制。诊断次数/测试组有重叠，不能相加为新全源计数；未将diagnostic config当正式Harness已申报入口，也未运行其中任何capture/rebuild/freeze等脚本。

### R7.6 状态、产品保护及交回实现会话

- **状态：**父B09 blocked/needs_evidence、修复包review、F03 in_progress继续；R4-01的R5限定解决不重开。status的`currentCodeReviewFlagScope`明确旧`currentFixIndependentlyReviewed`仅指旧303上的R4-01，当前phase独审标记false，不能借旧true或本次静态意见关闭R6-01。报告未替实现会话修改这些登记。
- **平台：**ADR003→002不变；干净/无Node Windows独立VM与小范围分发在V01/V02到期，B02/B13/G-B可用真实开发机包，但包内runtime、适用系统凭据跨进程读回/仅自建清理和单独授权不能省。macOS/Debian原生延期不免代码/独审；签名与三端Actions Release产物是发行阶段要求，构建不是功能实测或发布许可。本次没有新包、原生平台或凭据实测。
- **不变量：**本增量未动历史标题/发表时间/作者/第一署名机构、PDF/version/parse/block/page绑定、分类/notes/人工修订、旧Run读取或SQL；不据此声称F04/F06新存储、人工保护及独立读回已完成。备份GC未纳入本次实现验收，一致SQLite快照、先保护/固定不可变对象、manifest最后提交和新目录恢复仍必需。
- **权限：**未扩SDK/provider/预算、累计SSE/正文/参数限额、golden、DOI公网固定地址/TLS/逐跳验证、内网备份信任域或领域工具白名单。旧grant/余额全闭、Key按约保留；F10的新D2仍须另绑最终身份、两样本外发、指定Key、绝对窗口及预算。诊断代码存在不构成自动运行授权。
- **本会话实际操作：**仅读取、Git只读查询及核验Node内置fs/JSON/crypto数据核对，未导入产品模块。Node为现有包内v24.22.2、SHA-256 `1c331340fa6cac5e4294725959070a143fa0507195a78ad77eed7943f719aac9`，不是当前新包验收。没有执行测试、build/typecheck/format/扫描、collector/verifier、AJV、SDK、SQLite、系统凭据、网络或收费调用；没有读/hash/copy Key及副本或Orca认证、安装依赖/改环境、Git写操作。context工具已知工作区拒绝不再尝试，未改权限配置。
- **交接：**回原实现会话登记本R7 `needs_evidence`，保留全部失败/诊断与R1–R7，不把“静态修复符合建议”写成独审接受。先在明确诊断范围与停止条件下获得新实质证据，再恢复当前必测与新冻结/独审；此报告不自行授权下一次运行。随后按依赖完成完整F03的领域Ledger/ValidationReport/selected/result2、实际collector/sealer、失败/未开始case及全部attempt、实际1/2正式准入矩阵。F04/F05不得跳依赖，S1–S7、当前包/适用实证/声明/F09/F11债务不减；不自动进入B10/Flutter、Gate、Actions/Release或公开发布。

---

## R8 — R6-01限定解决；本地回归补齐，历史超时与阶段验收仍需证据（2026-11-16）

### R8.1 独立性、范围及处置

**限定结论：`accepted_limited_R6_01_fix`。** 在未变的54dd源码及本次新增的、身份匹配的普通全源/共享检查/九叶本地证据范围内，确认`B09-FIX-2-R6-01`的P2定点修复解决。没有新增产品代码finding。**这不是完整C1、F03、FIX-2或B09通过，不是审查者执行测试通过，也不是Gate批准。**

| 对象 | 本次独立处置 |
| --- | --- |
| R6-01：非null完整usage与未结算预留可同时成立 | `review_confirmed_resolved`，仅该finding可由原实现会话登记`independentClosed=true / blocking=false` |
| R7所缺的当前普通全源、共享检查及严格A九叶本地执行 | 已补齐并核对保存原件；不再沿用“这些本地命令未执行”的历史描述 |
| `B09_FIX2_CURRENT_CONNECTION_DEADLINE_REGRESSION` | **`needs_evidence / blocking=true`保留**；根因未确认，本R8不批准忽略/接受其残余风险 |
| 五项外证、完整C1/F03/S1–S7及父B09 | 未满足部分仍blocked/needs_evidence；本次不关闭 |

将两项分开不是撤回R7：R7在当时缺少普通全源/共享检查/九叶证据，且有普通analysis失败，故未接受；本R8新增依据是**原配置普通回归及声明输入的实际原件**，不是诊断GREEN或单纯相同HEAD。R6-01修复边界明确且未动SDK/调度/时限，最新普通必测覆盖了该守卫及邻接代码，因此可独立关闭该内部一致性finding；与此同时，没有证据支持把历史超时称为已修，故其单独阻断不消失。不得为取得这个限定结论再制造一轮相同RED或重复刷绿。

本会话连续承接R1–R7审查，未参与本次实现、诊断或回归执行，不是新的第八名审查者。可见环境仍为`PI_MODEL=gpt-6-astra`、`PI_PROVIDER=openai-codex`、session `01a1de4b-4f3f-7748-b52f-90d5630c8697`；这不认证底层路由、订阅或人员身份。未自行切模型、创建/委派Agent。先读ADR003→002，再按AGENTS/status、轮次§15–16、计划及设计§19、ADR013/014确定范围；这些设计章节中的“未运行”描述属于旧冻结时点，最新执行以当前status与下述证据为准，历史原件不回填。

### R8.2 身份、真实变化与证据链

本次证据根 **E8**：`artifacts/B09/B09-FIX-2/20261116T020938Z-r7-regression-completion/`。重点为`current-review-handoff.md`、`diagnostic-plan.json`、`entry.json`、`phase-changes.json`、`regression-summary.json`、`formal-current-summary.json`、`summary-coverage-error.json`及`review-fingerprints.json`。

入场`2026-11-16T07:56:56.134Z`和写前`2026-11-16T08:17:42.553Z`核对一致：HEAD `419323634caa5a0141882bf9567b378fd05209ee`、main、index空，29个tracked改动和302个untracked；原始porcelain-v1/-z/全部未跟踪状态SHA-256为`7af1ccfd647ddc3fcb96523c4ad1c11d9ccec1b252f76fd71b186d860387d89e`。实际HEAD binary diff为1,378,379 bytes、SHA-256 `caab821ae0e2794a58933697eaceeabf9aded2f7c916b17086e5e7f8b89b70fb`，匹配E8冻结；使用no-ext-diff/no-textconv并排除PowerShell/.env路径的只读查询，未读取Key及副本。

不能以HEAD不变或这份不含untracked正文的diff代替范围核对。本次逐项比较E8入场343个公共文件，**仅4份登记文档变化、339份不变，无新增/删除公共文件**：status、rounds、plan、project-memory。四份实际no-index diff与匹配entry hash的before前像均已核查；没有把历史29/302个dirty项归为本次实现。相对R7，产品/原测试/config/依赖声明没有变化；本轮新的诊断setup/config/reporter/runner/汇总/冻结脚本和输出在自有artifact内，已检查实际内容与hash，不把它们当产品入口或正式Harness参数。

| 绑定项 | SHA-256 |
| --- | --- |
| 实际重新枚举/排序计算的268文件source | `54dd3b0d78ab355860d7bd57de8639ebfaa48b5e2ec78b6db376f80b923bbc42` |
| `services/host/dist/build-manifest.json` | `eb101fb3054fc5c38611d7885462b250d14074067702b44dd6451738da18cf49` |
| `tools/analysis/evaluation-report-contract.mjs` | `59b6c247d487e8477a7afd4be55c4cc11e7b0caaaa163cc4f1b684476c417861` |
| `tests/analysis/evaluation-report-v2.test.ts` | `fe69d2f0d4229fdc91bb2cdf671295f6a85b58fcf7517e22511daf7809b0587b` |
| E8/review-fingerprints.json | `3a5992d7556e051da58b4ed0e91125551ff8b8b3d7265c5d05f669cea304fa21` |
| E8/phase-changes.json | `bd41bb672457c00d7a9eb14ef0d883f088e4521b76f8c1391d00f27bccaf62ee` |
| E8/full-source-current-tests.json | `7c7c6e3acc25e39ea55ad19a80fe596cdd9d74b2f752ca5b394006f416c5543b` |

E8 **25/25 target、89/89 artifact、136/136 formal artifact**均匹配；268 source/1648 compiler inputs/139 outputs共2055条映射逐项匹配。上阶段行政同步的16份artifact也匹配，R7原报告未改。追加前R1–R7全文110,589 bytes、SHA-256 `00412bbab33f4920a96ff8a314aad2f0dfd9334cf75ede7189d4ed525d09d123`，本R8保留完整前缀；之后review文件hash变化是本次正常追加，不重写旧冻结。

### R8.3 R6-01/P2为何可限定确认解决

位置仍为`tools/analysis/evaluation-report-contract.mjs:28,195–201,218–226`及`tests/analysis/evaluation-report-v2.test.ts:101–235`，字节与R7所审目标一致，并再次检查当前判定路径。

- 原缺陷条件为：将case.usage与根totals共同提升成knownSubtotal并设totalsKnown=true，却保留未知预留。现在非null case usage除须等于knownSubtotal，还须四维reservations精确`=== 0`；即便根因其他case而unknown，也逐case检查。
- 整账known时根预留同样精确零，不能利用费用求和容差混入`1e-15`，null也不算无预留。零预留不反向认证known，不清输入/删attempt，不拼成完整账、不退款续权。
- 已结算后附件保存失败仍可保持known；没有要求所有receipt/events digest齐全才准保存失败形状。R4/R5既有限定解决保持，不由本修复重新降为grant/null或无端重开。
- 9个拒绝负例与5个合法/不反推known控制全部仍在；已有60/51/9业务RED及60/60定点GREEN由R7核过，本次普通全源再次包含原入口的60/60。14项增量未删/换名；旧46项同样保留。

storage仍只校验申报结构，返回`report_structure_only`及`successAdmission/artifactsVerified/hostLedgerVerified=false`；正式v2 file verifier/CLI前置拒绝不变，旧v1及安全快照/运行限额不放宽。合成metadata、包括单双attempt附件失败正例，不认证实际Host总账/供应商消费、真实数据库保存或实际1/2次正式准入。本次仅关闭内部完整usage/预留互斥的P2，不扩大为这些后续能力已交付。

### R8.4 新普通回归与正式叶：核保存原件，不是审查者重跑

核对E8的**16份command、32份stdout/stderr hash**、执行参数、退出码、signal/error、前后source/build身份；均绑定54dd/eb，且无signal/error。普通全源命令是核验Node执行`node_modules/vitest/vitest.mjs run --reporter=json --outputFile=…/full-source-current-tests.json`，**没有诊断config/setup/reporter**。原`vitest.config.ts`仍forks/1 worker、fileParallelism=false、test/hook 15000ms、passWithNoTests=false；原`tests/live/**`独立分域排除不变，真实外证责任没有转为skip。

- 普通全源原JSON：**2868/2868、89文件，failed/skip/todo=0，全部文件与suite通过，exit0**。逐assertion与具名多重集合比较，旧719的2854全部保留＋14，无删除/换名，不只相信摘要或截断计数。
- analysis **1542/1542、43文件**及report-v2 **60/60**是该普通全源的子集，**不是本次又执行了一次独立analysis/target命令**。原超时的完整具名例本次为passed，duration约817.8283ms；这证明此次普通观察成功，不证明历史15000ms故障根因已修。
- `tools/build.mjs --reproducible`、`tsc --noEmit -p tsconfig.json`、仓库Prettier `--check`及`tools/check-secrets.mjs`均有保存exit0；双构建stdout确认输入/输出hash一致，有限扫描239文件/0 findings，不是完整安全审计。直接工具入口与已保存argv如实记录，不冒称执行了不同npm命令。

逐叶核原`result.json`/`tests.json`、所有执行step、声明testFiles与实际文件集合、原result和摘要的inputSha256/normalizedManifest身份，并逐文件重新hash声明输入：

| 叶 | 本地断言（均全通过，skip/todo0） | 当前声明输入数 | 正式结果 |
| --- | ---: | ---: | --- |
| B01 | 53 | 281 | passed，exit0 |
| B02 | 171 | 282 | blocked，windows-acceptance post exit2 |
| B03 | 58 | 280 | passed，exit0 |
| B04 | 241 | 280 | blocked，public-doi-acceptance post exit2 |
| B05 | 261 | 282 | blocked，parsing-comparison post exit2 |
| B06 | 118 | 282 | passed，exit0 |
| B07 | 135 | 282 | passed，exit0 |
| B08 | 325 | 275 | blocked，live-provider-evidence post exit2 |
| B09 | 1632，48文件 | 276 | blocked，analysis-evaluation-evidence post exit2 |

所有声明文件集合匹配；各叶build/types/format/secrets/build-repro/tests步骤exit0，五个post的reason均为`ACCEPTANCE_EVIDENCE_REQUIRED`。没有移除postCheck、减少必测或把post名称当reason；四叶本地正式passed不是Gate批准，五叶blocked没有变passed。B09原件目录为`artifacts/B09/win32-x64/verify-1794797289123-d73e717b-66c9-4d10-8156-77817d83be0d/`。测试组相互重叠，不相加；当前输入匹配不表示最终包/外证/声明对账或F08/F09/F11已完成，严格整源路径A仍适用。

### R8.5 历史超时与诊断覆盖：不予关闭的具体原因

历史普通失败原件仍位于`artifacts/B09/B09-FIX-2/20261115T171320Z-r6-reservation-mutual-exclusion/analysis-current-tests.json`，本次重核其hash为`1566a63107b4f56aea6d93fcf8f186b35930ec09a2909b3e55fd5c1f0681f2ce`，与原冻结一致；对应command及两份日志也一致。原1542/1541/1/skip0及`openai-completions cap=undefined at payload-first delta=-1`的15000ms超时没有被改写。它是历史单独analysis观察，不应冒充当前普通全源仍失败；反之，当前全源通过也不能抹去历史风险。

本轮diagnostic-plan预先分开“最多1文件＋1analysis的新信息诊断”与缺失的原配置必测；两次诊断已用完，没有依据汇总覆盖错误继续追加实验。只读检查了实际passive setup/parent reporter/config/runner及两个汇总脚本：不vi.mock adapter、不预导入SDK；loader观察转发原Promise，但新增then观察/CPU采样仍可能影响时序，不能宣称零干扰。局部Session.connect不开放TCP调试端口，events/pending及模块元数据有界，不采论文正文、请求体或凭据。

| 保存诊断 | 实际worker观察 | 实际parent观察 | 可用性 |
| --- | --- | --- | --- |
| 文件72/72 | PID80264，profile1259.314ms，观察1210.5466ms；SDK511/adapter11 frames | PID80012，同task，profile1171.099ms | 满足原80%时间覆盖门槛，仅此正常控制 |
| analysis1542/1542 | PID80800，profile1044.124ms，观察998.302ms；SDK432/adapter11 frames | PID68904，同task，但profile40ms、ready/result间0.3502ms | **父侧不合格，双侧覆盖不成立** |

原profile nodes、task/PID、时长及完整metadata/native import start/end已复核；无events丢弃/async溢出。正常控制中的metadata约1–1.5ms、两个native import合计约0.77–0.99秒，仅描述这些正常样本，不证明父进程等待、worker导入或时钟竞态都已排除。完整analysis的父/worker profile时间范围也无交集，同task不能替代真正同时覆盖。

`summary-coverage-error.json`保存了初版汇总`exit1 / PROFILE_COVERAGE_INVALID`及先写出的name-set/formal两份部分输出。原脚本仍在；恢复脚本核对而不覆盖这两份输出，保留80%合格阈值，将已知不合格父profile记录为`parentTimeCoverageVerified=false / pairedCoverageVerified=false / diagnosticToolCoverageComplete=false`，而不是把它提升为合格。允许发布独立有效的普通回归摘要，不等于诊断覆盖guard通过；该汇总错误不是产品业务RED，也不能计入16份成功/外证阻断命令后声称“所有命令都成功”。

安装/缺失标记的point字段被observer名称覆盖这一小缺陷已披露，本次不以这些标记作为覆盖证明，而核实际完整start/end和profile。**新setup没有触发或另行验证失败期capture，旧canary不能背书新setup。** 本R8不认证它为全面可靠的通用诊断器，更不能认证SDK/环境根因。

因此继续保留`B09_FIX2_CURRENT_CONNECTION_DEADLINE_REGRESSION`的blocking状态，原失败严重性与来源不由“未复现”抹掉。后续若要关闭，需能支持处置的异常期/因果证据；如继续采样，先明确假设、次数/停止条件，验证父/worker真实重叠及新失败路径，不放宽门槛或再为GREEN反复运行。本报告不授权下一次运行，也不隐含批准残余风险接受。这个未解决项不再被捆绑为要求重写已验证的R6-01守卫。

### R8.6 不变量、操作边界与交回原实现会话

- **平台范围：**ADR003→002原样保留。干净/无预装Node的Windows独立VM与小范围分发在V01/V02到期；B02/B13/G-B可用真实开发机包报告，但包内runtime、适用系统凭据跨进程读回/仅自建条目清理与单独授权不减。macOS/Debian原生延期不免同等代码/独审，未测不标passed。签名和三端Actions Release产物是发行阶段要求；本次构建不等于功能验证、当前新包验收或发布许可。
- **产品保护：**没有本轮产品/SQL/schema改动。历史标题/发表时间/作者/第一署名机构、PDF/version/parse/block/page定位、分类/notes/人工修订、旧Run读取保护不减；不能由未改代码宣称F04/F06已完成。备份GC未在本次验收：一致SQLite快照、先保护/固定不可变对象、manifest最后提交及新目录恢复继续必需。SDK fake-fetch、loopback和自造SQLite的本地机制不是实际provider、系统Key、真实App或适用原生包证明。
- **权限安全：**未扩SDK/provider、累计SSE/正文/参数/预算、安全限额、golden或领域工具权限；DOI公网地址固定/TLS/逐跳限制与内网备份分域不变。旧grant/余额全闭、Key按约保留；F10仍需新的最终身份、指定Key、两样本外发、绝对窗口和预算授权。没有因本次限定接受而新增真实模型/凭据/probe/DOI/内容外发许可。
- **审查者实际操作：**只执行读取、Git只读查询、核验Node内置fs/JSON/crypto核对，未导入产品模块；仅追加本报告。使用的现有包内Node为v24.22.2、SHA-256 `1c331340fa6cac5e4294725959070a143fa0507195a78ad77eed7943f719aac9`，不是当前新包实测。未运行测试、build/typecheck/format/扫描、诊断/capture/summarize/freeze脚本、AJV、collector/verifier、SDK、SQLite、网络或凭据操作；没有读/hash/copy Key及副本/Orca认证、安装依赖、改权限环境、Git写操作。辅助读取曾有路径空格/转义错误及一次输出过大，已纠正并重新聚合核对，不是业务RED或产品失败；没有依据截断计数给结论。已知context工具工作区拒绝通道未重试或改配置。
- **交接：**原实现会话可只将R6-01登记为R8限定解决，保持R1–R7及旧失败原件，不把R7历史决定改成accepted。保留SDK超时阻断、五项外证、父B09 blocked/needs_evidence、修复包review及F03 in_progress；其他宽泛“已审/通过”标记不得超出本R8范围。完整领域Ledger/ValidationReport/selected/result2、collector/sealer实际产出、失败/未开始case及全部attempt、实际1/2正式准入矩阵仍欠，F04/F05不越依赖，S1–S7、当前包/适用实证/最终声明/F09/F11责任不减。不自动进入B10/Flutter、Gate、Actions/Release或公开发布；等待用户回原实现会话收束/继续获准工作。

---

## R9 — F03-C2 receipt优先封存的限定审查（2026-11-16）

### R9.1 结论、独立性与范围

**结论：`needs_evidence`。** 当前C2的receipt顺序、一次写入尝试、required诊断隔离及首错误保留，在本次实际增量静态检查中未发现有依据的新增代码缺陷；保存的业务RED/目标GREEN也支持这些局部行为。但存在新的受管SDK邻接超时，最终源码没有普通全源/analysis及严格A九叶运行证据，不能接受C2、完整C1/F03/FIX-2，更不能宣布父B09或Gate通过。此结论**不是**`accepted_limited`，也不把执行失败臆断成已定位的产品代码finding。

- 审查者为当前连续承担R1–R8报告的会话，未参与相应产品实现；不是九个不同审查者，也不是仅切模型后的实现自审。可见环境为`PI_MODEL=gpt-6-astra`、`PI_PROVIDER=openai-codex`、session `01a1de4b-4f3f-7748-b52f-90d5630c8697`，不据此认证实际底层模型、订阅或人员身份；未自行切模型/创建Agent。
- 本次先按ADR003→ADR002读取平台规则，再核AGENTS、status、FIX-2实际轮次/计划及相关批准设计、ADR013/014、C2计划/交接。范围是R8登记之后的F03-C2新增量，不重开R5/R4-01或R8/R6-01的既有限定解决，也不将其扩展为当前新源码的接受。
- 最新状态为父B09 `blocked`、repair `review`、`F03_C2_receipt_evidence_implemented_regression_blocked`、F03 `in_progress`、`currentCodeIndependentlyReviewed=false`、`currentPhaseIndependentlyReviewed=false`、`liveAuthority=false`。F00–F02 completed，F04–F09 pending，F10 blocked，F11/F12 pending。本审查不更改这些登记。
- 证据根以下记为**E9**：`artifacts/B09/B09-FIX-2/20261116T093914Z-f03-attempt-evidence/`。主要入口为`C2-plan.md`、`C2-review-and-regression-handoff.md`、`entry.json`、`phase-changes.json`、`final-regression-summary.json`、`formal-final-summary.json`、`managed-native-failure-evidence.json`、`interim-reconstruction-proof.json`及`review-fingerprints.json`。

### R9.2 实际目标、前像与冻结核验

入场核验时间`2026-11-16T11:03:17.969Z`，追加前身份复核`2026-11-16T11:25:42.647Z`；HEAD均为`419323634caa5a0141882bf9567b378fd05209ee`、分支main、index为空，29 tracked dirty/303 untracked。排除PowerShell及常规.env路径的HEAD binary diff为**1,382,196字节**，SHA-256 `07d4c429b96ed1a882fe48d1ee2a79c7772ce09a2fd192c756c7e06919c3db54`；porcelain-v1/-z全未跟踪状态SHA-256 `c282a2d35dc1eb27a0e05f5c4d78834291dab4d819a0c60ce59291265a8be52e`。报告本身未跟踪，不能以这些摘要不变代替报告正文核验。

- 相对E9入场343个公共文件，**8变、335不变，另新增1个测试，无删除**。增量只有：生产`tools/analysis/collect-analysis-evidence.mjs`；已有`classification-diagnostics.test.ts`、`collector-accounting.test.ts`；新增`attempt-evidence.test.ts`；Harness声明；status/round/plan/project-memory四份登记。没有把整树历史dirty归于C2。
- 核对了实际`git diff --no-index`、保存前像与entry摘要，读取新测试全文；四份登记亦核实际差异。source集合相对旧268文件仅4个已有路径变动及新增该测试，其余源路径不变。Harness结构对比确认：B01–B09的sourceFiles各恰好新增一次该测试，B09的testFiles也恰好新增一次；移除这些增项后与前像完全相同，checks/postCheck/timeout/其他轮次未改，没有新增FIX-2叶或启用组件复用政策。
- 追加前**18/18 target、95/95阶段artifact、8/8受管SDK原生artifact**摘要均匹配。上一R8行政同步冻结及其17份artifact也匹配。独立枚举当前source并按既有规则重算，不只是信manifest；**269 source、1648 compiler inputs、139 outputs，共2056条映射**逐项匹配当前文件。映射数不是2056个互不重叠文件，也不证明其代码已全部执行。
- 追加前R1–R8报告完整126,674字节，SHA-256 `66c516c79bc7ad588ee328487c8ef93578932c5c9a063cff0eafad75512659d7`。本R9只追加，旧报告/冻结/失败不回写；追加后原target中的报告项预期变化，旧摘要仅适用于此前全文/当前保留前缀。

| 绑定项 | 本次核对的SHA-256 |
| --- | --- |
| 当前source fingerprint | `015eb86548169233b3b2f226e4cf047a2d6e7fd7b700ae669dfa0e94d4ffde88` |
| `services/host/dist/build-manifest.json` | `99f5b289e9e48d483e2c74c1a602669ab7cd2e481bbc03ccd852b6c3281947c5` |
| `tools/analysis/collect-analysis-evidence.mjs` | `5c318d1086592b08f97649a141508bf19c5c7793ab69c77c6f6d4197a367687c` |
| `tests/analysis/attempt-evidence.test.ts` | `b733356bd00a79b73485e73c2d712f53d02c708417a26cd685658520f3056970` |
| `tests/analysis/classification-diagnostics.test.ts` | `ce8b893d22b48bdbbd5a360a6cb97b4183490811bbda0447be5c56fcebcfe09d` |
| `tests/analysis/collector-accounting.test.ts` | `5e5d60b5e7941fd1d3ac62daeb958e5c90d1556616e43ab07809ba84905497d2` |
| `tools/harness/rounds.json` | `b8d87fa17f391a63d16cb38fa7798a83763be0326447a9322d6c0b79f0463400` |
| E9 `review-fingerprints.json` | `b55bd1b29a6cf129315f01a879133f74e30427e97edbe9554b76c99e0e820a32` |
| E9 `phase-changes.json` | `4320ee17fff42738998dd6a90346eeaf79e5119eaa951caae181c5d20c92b0cd` |
| E9 `final-regression-summary.json` | `ebef5a3cbbafbc0d9ddb8c67e317d7c733d088e0a998b3390d6cab3d370c9275` |
| E9 `local-target-final-tests.json` | `60a9c01977399587df547a16850014facafe3f946f892bc05f56c037213728d2` |

### R9.3 当前代码检查：局部保护成立，不等于完整sealer/正式准入

主要位置：`tools/analysis/collect-analysis-evidence.mjs:66–85,126–179`；新`tests/analysis/attempt-evidence.test.ts`（falsy矩阵约203行，真实owned wx约274/305行）。相邻核对包括Host budget/orchestrator、`ModelService`的receipt回调、CLI同用的`runAnalysisEvaluation`、optional分类诊断保存器及现有wrapper。

1. **顺序与财务来源。** `notifyReceipt`仍先调用Host同步`onReceipt`，再调用`saveReceipt`，之后才进行候选观察；回调和返回路径保留去重及原活动性检查。写入失败不能撤销此前Host已知结算，也不由文件存在反向认证known。完整collector单元邻接还检查失败不产生额外分析调用、已知消费不被退款/变unknown；未知仍保守，不改grant/剩余量算法。
2. **恰好一次是写入尝试，不是保证写成功。** `receiptSaveAttempted`在调用原不可覆盖sink之前置位；成功/EACCES/EEXIST后finally均不重试、不覆盖既有文件。Host拒收先抛错时finally仍可首次尝试保存原receipt供诊断，但不把该文件当Host接受凭据；无receipt则不造空receipt/摘要/零用量。现有wx语义也不自动构成崩溃一致性、目录fsync或完整持久化成功证明。
3. **required封存相互独立、原错误优先。** receipt兜底、attempt/phase/candidate/numeric等已有诊断分别进入`seal`，前一写失败不再阻止后一尝试；模型/Host/观察/receipt等原路径已失败时仍抛原异常，否则才抛首个required封存异常。显式`sealFailed`与异常值分离，`null/undefined/false/0/''`也不会因真假判断吞掉；已保存对应RED和控制例。optional classification reason仍由原观察性保存器隔离，不因它失败将成功操作翻成失败。
4. **受测入口和负例未替换成副本。** 新测试直接调用生产collector，已有两文件仅迁移真实文件顺序断言/补完整评测入口邻接；未改成AST截断、复制算法、grep或mock verifier输出。新的完整`runAnalysisEvaluation`用例仍明确是unitIO注入，不能冒充真实provider或正式准入；真实owned临时文件的wx/缺文件读回也不等于真实模型/系统凭据/全部生产I/O。
5. **不扩大本切片。** 本次没有新增artifact种类、events/正文/完整候选落盘，没有更改Host账本、SQL/schema、SDK/provider、工具权限、累计SSE/参数/正文限额、预算或截止。finance bridge不变成完整领域Ledger；域ValidationReport、选中来源/result2、失败/未开始case及全部attempt报告、外部附件/Host Ledger认证、实际1/2次正式准入仍欠。C1 `storage_validated / report_structure_only`与正式v2 fail-closed边界不因早写receipt而消失。

上述是限定静态意见，不是新的独立接受或运行成功证明。没有为凑数量新建P1/P2/P3代码finding，也没有要求仅为获得另一次RED而重写未见缺陷的守卫。

### R9.4 保存的RED/GREEN及共享检查：本审查未运行

核对E9的**16份项目command、32份stdout/stderr**与保存摘要，读取原测试JSON并按具名assertion重新计数；无signal/error执行异常不代表exit全部为0。各命令保留其自身source/build before/after，不能统一贴最终99收据。

| 保存证据 | 原始结果及适用范围 |
| --- | --- |
| `receipt-evidence-red-tests.json` | 16总/2过/14败，exit1、skip/todo0。13项行为断言失败；另1项为先创建自有测试目录、因旧封存顺序未保存receipt而读回ENOENT，属于目标缺陷暴露，不是环境setup失败。 |
| `receipt-evidence-green-tests.json` | 首组三文件129/129、exit0、skip/todo0。两个完整评测入口邻接在之后补入，不虚称其另有独立RED。 |
| `receipt-evidence-neighbor-tests.json` | 中间源码4c07，9文件326总/325过/1败、exit1、skip/todo0；1失败文件。JSON层级suite计数为27过/2败，不能说全部suite成功。具体SDK超时见R9.5。 |
| `falsy-seal-red-tests.json` | 21总/16过/5败、exit1，均为required sink抛falsy值却未拒绝，断言`expected false to be true`；不是无用例/import错误。 |
| `local-target-final-tests.json` | 当前015源码的7个非SDK目标文件268/268、exit0、skip/todo0；20/20层级suite通过，无失败文件。直接collector三文件136是其子集，不另相加。 |

最终7文件为attempt-evidence **21**、classification-diagnostics **89**、collector-accounting **26**、persistence **14**、evaluation-report-v2 **60**、budget-job **12**、semantic-repair **46**。按文件路径＋完整具名断言多重集合比对R8原普通全源：这些既有文件中的**245个旧断言全保留，新增23个**（21个新receipt用例＋2个完整collector单元邻接），没有删例/换名替换旧例。旧文件顺序断言迁移符合本次明确的receipt优先要求，不把顺序修改藏成“原测试完全未变”。

- 保存的最终noEmit、实际repro双构建、仓库format:check、有限secret scan均exit0；双构建stdout为`Host build repeated with identical input/output hashes`，有限scan **240文件/0 findings**，不是完整安全审计。类型准备期TS2322（负例false settled与静态literal true不符）及非唯一edit失败已分列，不当业务RED。
- **最终目标/noEmit均发生在最终repro之前**，命令前后构建收据是中间`fc2c2b7905f541fceed28b47793b037bc1124b252b6b4c5561d35c9f2021ebb7`，虽源码已为015，也不能声称新99编译产物已接受这些目标或全源运行。随后repro才将收据转为99，format/scan的前后为015/99。
- 当前没有普通全源/analysis/严格A九叶执行结果，也没有当前正式artifact。`formal-final-summary.json`九叶均`not_run_current_sdk_regression_blocked`、`executedCurrent=false`、`counts=null`，不是0用例通过。独立核旧九叶inputSha256，均存在本次4个已有源/声明变动，旧映射均缺新增测试；旧54dd的2868全源/B09 1632/九叶GREEN不能继承到015。F07/F08未生效，编译outputs未变亦不能绕过严格整源A。
- SQLite/独立子进程读回的14个既有保护用例是在本次非SDK目标中运行的受控证据，不是本审查亲跑、供应商账单、系统Key、真实Flutter或当前原生包验收。各组及子集重叠，不相加制造覆盖数。

### R9.5 受管SDK异常期证据、准确身份与剩余缺口

原失败完整用例为`B09 actual pinned managed SDK limit failures, local fixtures only preserves response_bytes diagnosis through actual worker exit without credentials/content leakage`，位于`tests/analysis/output-diagnostics.test.ts`；错误`Error: Test timed out in 15000ms.`。它直接经过真实受管`ModelService.connectionTest`/锁定SDK/自造loopback，和新receipt封存单元链不同；现有证据不足以把失败归因于C2写入逻辑，也不能据此豁免整个新目标的回归。

1. **运行时与事后构建分开。** 该命令前后源码均为`4c07d8770979b5816da11b8181468744ee6091c5ff449a501b668b795e1e6879`，前后构建收据仍为旧`eb101fb3054fc5c38611d7885462b250d14074067702b44dd6451738da18cf49`。随后`repro-current`才为同4c07生成fc2收据；最终015又加入falsy修正。交接已正确披露，不能把326/325/1叫做015运行，也不能说原失败命令运行于fc2/99。
2. **事后重建可核，但不是当时快照。** `reconstructed-interim/`中的2个源文件、source.json及build-manifest是失败后在artifact内重建。独立核其269个source映射、按规则重算4c07、核fc2原字节摘要，并确认compiler/output映射与当前相同；`interim-reconstruction-proof.json`摘要为`1afa413b8e91c1d1fff10f97fea4f4b72047b67dfa43ac311d14ea3b41ac4078`。这些匹配支持重建准确性，不倒写采样时间、不证明重建产物曾执行SDK、不补失踪的运行时异常栈；本审查没有执行重建脚本或恢复源码。
3. **有真实异常期边界，不是根因。** 原生记录器8份文件全部匹配冻结。response_bytes场景中fixture请求观察0，Host约17ms spawn、82ms boot/run-sent；worker只见run-start/runtime-start，未观察session-ready/fetch；Host约14951ms cancelled、14952ms abort-sent、15467ms worker-close/SIGKILL。9条phase未drop/truncate，但各origin单调时钟不能直接相减。晚期capture的`MODEL_CANCELLED / workerExited=false`和SIGKILL反映取消/清理后果，不是首因、正常settled receipt或完整结算证明。
4. **不能由场景名或0观察值越推。** response_bytes是预定测试场景，不证明已收到响应体或触发该限额；没有ready/fetch只定位已观察边界，不能直接证明SDK import死锁、某个包/环境唯一故障或与旧connection-deadline同根。该证据为真实受管本地worker、memory合成Key和自造loopback，不是真实provider/system凭据；0 fixture请求不成为生产未派发/退款续权凭证。
5. **停止和适用性如实保留。** 失败之后没有隔离重跑该SDK例求绿，未继续全源/九叶/包验证；之后仅作本地falsy修正及非SDK目标/共享检查，不能用其268 GREEN抹去超时。新增异常期记录比仅有正常诊断样本更有信息，但没有能关闭根因/残余风险的证据。旧Vitest worker/parent profile或旧canary不能背书这个实际受管worker的异常捕获覆盖。

因此继续保留：

| 项目 | R9处置 |
| --- | --- |
| `B09_FIX2_CURRENT_MANAGED_LIMITS_REGRESSION` | 新执行阻断继续unresolved/blocking=true，需要进一步证据；不是本审查新造的独立代码finding。 |
| `B09_FIX2_CURRENT_CONNECTION_DEADLINE_REGRESSION` | 历史needs_evidence/blocking=true保留；未证同根，不合并抹消，也未接受残余风险。 |
| `B09-FIX-2-R4-01`、`B09-FIX-2-R6-01` | 现有review_confirmed_resolved/independentClosed=true/blocking=false维持，仅沿原R5/R8范围；不无据重开，不扩成当前C2接受。 |
| C2、完整C1/F03/FIX-2及父B09 | 仍需当前必测、SDK处置、完整实现/外证及独审；本次不accepted，不passed，不批Gate。 |

### R9.6 产品/权限边界及交接

- **产品不变量未豁免。** 本次未动历史标题/发表时间/作者/第一署名机构、PDF/version/parse/block/page绑定、数值完整同源引用、分类/notes/人工修订或旧Run读取路径；不据此宣称F04/F06已完成。Host唯一数据库写入口、IPC/幂等/租约/取消/最早绝对截止及到期等号拒绝保持；没有SQL/迁移/正式库操作。备份GC不在本切片验收：一致SQLite快照、先保护/固定对象、manifest最后提交、新目录恢复仍必需。
- **平台到期矩阵仍按ADR003→002。** 干净/无预装Node Windows VM及小范围分发在V01/V02到期，当前B02/B13/G-B可使用真实开发机包报告，但包内runtime、适用系统凭据跨进程读回/仅自建条目清理和独立授权不减。macOS/Debian原生延期不免代码/独审，未测标未测；签名/三端Actions Release为发行阶段要求。当前源码repro不等于新包功能验证、真实App或发布许可。
- **安全与授权不扩。** DOI公网地址验证/固定地址/TLS/逐跳限制与内网备份分域不变；未改SDK/provider、预算/安全限额、golden或领域工具权限。旧grant/余额关闭、Key按约保留；新真实模型/DOI/系统Key/probe/凭据/论文外发仍须明确范围、绝对窗口和预算授权。本报告不授权诊断重跑、接受SDK残余风险或进入后轮。
- **本审查实际只读核查并追加本报告。** 辅助运行仅已核验Node v24.22.2的内置fs/JSON/crypto及只读Git；runtime SHA-256 `1c331340fa6cac5e4294725959070a143fa0507195a78ad77eed7943f719aac9`，不冒称当前新包实测。没有导入产品模块或执行项目测试、build/types/format/扫描、SDK、SQLite、collector/verifier、诊断、capture/finalize/reconstruct/freeze脚本；没有网络/凭据操作、Key及副本/Orca认证读取/hash/copy、依赖安装/环境修改、Git写操作。已知context工具工作区拒绝通道未重试/改权限。辅助字段选择与摘要核对不当业务RED，结论不依赖截断计数。
- **交回原实现会话：**登记R9 `needs_evidence`及本次精准目标，不自批C2或关闭上述两项执行阻断。若继续诊断，先基于当前runtime-start之后缺ready/fetch的新证据列明假设、对真实受管worker的有效覆盖、次数/停止条件及当次权限；不要盲刷GREEN、提时限、skip、预热或无依据改SDK。取得足以处置阻断的证据后，按最终新身份补当前必测/严格A九叶、适用包与实证，再继续完整F03领域Ledger/ValidationReport/selected/result2、collector-sealer及实际1/2正式准入；F04/F05不越依赖，S1–S7/F09/F11不减。五项旧外证仍欠，旧正式叶结果不贴新身份；不自动进入B10/Flutter、Gate、Actions/Release或公开发布。

---

## R10 — C2 receipt基础及当前回归证据复审（2026-11-16）

### R10.1 限定结论与独立性

**代码切片结论：`accepted_limited_C2_receipt_evidence`。** 仅接受当前3d271079/1648c107目标中，生产collector的**Host结算后优先保存既有receipt、至多一次不可覆盖写入尝试、required诊断独立封存与原错误保留**这一C2基础，以及两处与之对应的旧测试顺序迁移。R9缺少的当前普通全源、最终构建后运行和严格A九叶本地证据已补齐，并经本次只读复核；不是继承旧GREEN或以诊断正常代替必测。

**累计验收结论仍为`needs_evidence / blocked`。** 两项SDK历史风险分别继续blocking，未确认根因、未证同根、未接受残余风险。本R10不接受完整C1/F03/FIX-2、完整领域Ledger/report-v2生产封存与正式1/2次准入，不证明SDK稳定性、真实provider/系统凭据/当前包/真实App通过，更不批准任何Gate。新增一项**P3登记文档意见R10-N01**，不阻断上述有限代码接受；未发现有依据的新增产品代码finding。

- 当前会话连续承担R1–R9审查，未参与对应实现；不是十个不同审查者，也不是实现会话仅切模型后的自审。可见环境`PI_MODEL=gpt-6-astra`、`PI_PROVIDER=openai-codex`、session `01a1de4b-4f3f-7748-b52f-90d5630c8697`；这些不认证实际底层路由、订阅或人员身份。未自行切模型或创建Agent。
- 本次依次读取ADR003→ADR002，再核AGENTS、status、FIX-2轮次（含最新§20）、计划及必要设计/ADR013–014约束。以status和新交接确定实际目标，不把旧“当前”段落恢复为权限。最新phase为`F03_C2_current_local_green_re_review_pending_SDK_risks_open`，父B09 blocked、repair review、F03 in_progress、liveAuthority=false；本审查不写这些状态。
- 新证据根以下记为**E10**：`artifacts/B09/B09-FIX-2/20261116T120731Z-managed-worker-capture/`。主要入口：`C2-rereview-handoff.md`、`diagnostic-plan.json`、`mandatory-order-migration-plan.md`、`regression-summary.json`、`formal-current-summary.json`、`managed-*-coverage.json`、`capture-bounds-audit.json`及`review-fingerprints.json`。

### R10.2 HEAD、真实增量与原件身份

入场核验`2026-11-16T13:13:31.816Z`，追加前复核`2026-11-16T13:51:35.571Z`。HEAD始终`419323634caa5a0141882bf9567b378fd05209ee`、main、index为空，29 tracked dirty/303 untracked。排除PowerShell及常规.env路径的HEAD binary diff为**1,384,500字节**，SHA-256 `18532f78aef52fe3e64d3e65004ce09a3f2c9c6e184f799522c0880a5cee8190`；porcelain-v1/-z全未跟踪状态摘要仍为`c282a2d35dc1eb27a0e05f5c4d78834291dab4d819a0c60ce59291265a8be52e`。状态条目/HEAD相同不代表内容未变。

- 相对E10入场**344个公共文件，6变、338不变，无新增/删除源码路径**：两份既有测试，及status/round/plan/project-memory四份登记。source的269文件中仅两测试变化，其余267不变；生产、配置、SDK、SQL/schema、预算、golden未变。历史整树dirty不是本次补丁。
- 已核实际`git diff --no-index`与保存前像，不只看HEAD diff；两测试前像匹配entry.source，四登记前像及9份入场snapshot匹配entry.publicFiles。既有未跟踪C2生产模块/新receipt测试亦按当前正文或此前审阅后未变的精确摘要核对；本次新增artifact诊断/执行/汇总/冻结脚本已只读检查，未运行。
- 追加前**26/26 target、125/125阶段artifact、136/136正式artifact、25/25新原生metadata**摘要均匹配。旧C2的95份阶段/8份异常期原生证据，以及R9行政同步17份artifact全部保留匹配；旧失败、旧冻结及R9没有被替换成成功。
- 按既有sourceFingerprint规则重新枚举实际source并重算，与manifest一致；**269 source＋1648 compiler inputs＋139 outputs＝2056条映射**逐项匹配。这里是映射条数，不是互不重叠文件数；输出未变本身不授复用权限。
- 追加前R1–R9报告全文**145,208字节**，SHA-256 `6a5e165ab0b88b5f15e31e11c925d802f79be7a54d894e60f2f1b4e2d1112dca`。R10只追加，旧全文作为当前保留前缀；写后旧冻结target中报告项应出现预期变化，不宣称该旧摘要仍是新全文摘要。

| 本次绑定项 | SHA-256 |
| --- | --- |
| 当前source | `3d27107920a4c4e4d9c6f21386dbc454d7a24169d6f82f37fec860fc73c56c3e` |
| `services/host/dist/build-manifest.json` | `1648c107db23e1483bdbbc5ea2de1511d4edf9d650a97e7b49a1e919d117af05` |
| `tools/analysis/collect-analysis-evidence.mjs`（与R9相同） | `5c318d1086592b08f97649a141508bf19c5c7793ab69c77c6f6d4197a367687c` |
| `tests/analysis/attempt-evidence.test.ts`（与R9相同） | `b733356bd00a79b73485e73c2d712f53d02c708417a26cd685658520f3056970` |
| `tests/analysis/candidate-contract.test.ts` | `7ac0516863246a9bd58cb161ce1f774a272870ff1f5b86dc679fca3412b28b83` |
| `tests/analysis/numeric-contract.test.ts` | `d5874702e59e9746cea8abda3adfae830e3040142c8b2a4139c67dee4fa63710` |
| E10 `review-fingerprints.json` | `5a2d72a030c201cc48c2246b7d7c68d49f02002f2894a92f28ac4b37594480f2` |
| E10 `entry.json` | `04ff7bdd20b744300c49f8301bb5b30c50ba4c287f1b16726b1b18adb77782ca` |
| E10 `phase-changes.json` | `e82b5a4a49f9acc8a900ab70e8f96d0e0178d027c45d9c2d64fb9a7fba0ec3f3` |
| E10 `regression-summary.json` | `b5499fe2dec0221f38e2c833511d2250ad489472ff89789df09bcbca0d2eaaba` |
| E10 `formal-current-summary.json` | `65c11f3c5b08bc483d093fbc7b0a46fc6658d564dccd91d9d7b2c6f6a2abc7c0` |
| E10 `full-source-final-tests.json` | `b76e7f3ed35c587089a2dc09e2ffb695f113d79baecca5af2c803330cdf08b7c` |

### R10.3 代码和两处断言迁移

重新检查`collect-analysis-evidence.mjs:66–85,126–179`及相关真实调用链，R9的局部静态意见继续成立：同步Host onReceipt先结算，receipt写入先于候选观察；写入尝试标记在sink前置位，失败不被finally重试或覆盖；Host拒收可留下原诊断receipt，但文件存在不认证known；无receipt不制造假记录/零消费。required诊断各自尝试，已有操作异常优先，否则抛首封存异常；显式sealFailed不吞falsy异常，optional分类观察隔离不变。没有新账本、退款续权、收费修复重试或ACK处伪终止。

本次实际代码差异只有：

1. `tests/analysis/candidate-contract.test.ts:684–688`：原前2项断言改为前3项，新增receipt首项，原attempt/phase两项均保留。其返回对象同一性、调用次数、receipt集合、诊断issueCount及不泄漏two_words等断言未删。
2. `tests/analysis/numeric-contract.test.ts:569–576`：完整6项列表仅将receipt从末尾移至首位；其余成员/次序不变，receipt对象相等、诊断scope/issueCount、调用次数及错误路径保护保持。

两项符合已批准C2的明确顺序要求，是遗漏旧期望的迁移，不是为了通过而放宽Host/数值规则。最初全源失败已保存，不虚称新产品业务RED；也不将原合成receipt/内存save的契约用例冒充SDK或文件系统实测。R9的21个receipt行为用例、完整collector unitIO邻接及真实owned wx控制仍保留并进入当前普通必测。

**接受边界：**“恰好一次”是每attempt至多一次写入尝试，不保证I/O一定成功或崩溃后fsync耐久；完整领域Ledger/ValidationReport/selected/result2、全部attempt与失败/未开始case报告、实际report-v2 sealer、附件/账本认证及正式1/2次准入仍未交。C1 report_structure_only与正式v2 fail-closed不因本R10消失；原R4-01/R6-01只沿R5/R8限定解决，不重开或扩张。

### R10.4 当前普通必测及严格A：核保存原件，非审查者重跑

逐份核对**20份command/40份stdout-stderr摘要**、原测试JSON/具名断言/文件集合/退出状态和各自source/build before/after。没有signal、timedOut或执行器error不等于所有exit为0；本次保留最初full exit1及五项正式外证exit2。

| 保存运行 | 核得结果/适用身份 |
| --- | --- |
| `managed-canary-tests.json` | 1/1，属于捕获能力控制，不是产品业务RED；见R10.5。 |
| `managed-application-tests.json` | 31项中1 passed、30 skipped（明确名称选择），仅诊断，不计普通必测通过。 |
| `full-source-current-tests.json` | 原配置015/99，2891总/2889过/2败、90文件、skip/todo0；两失败正是上述旧顺序AssertionError，4个层级suite失败。SDK历史具名例本次未失败。 |
| `order-migration-target-tests.json` | 3d源码、旧99构建收据，5文件294/294、skip/todo0；发生在最终repro之前，不冒称新构建产物已测。 |
| `full-source-final-tests.json` | 最终3d/1648，2891/2891、90文件、281/281层级suite通过、skip/todo0；最终repro及noEmit之后。 |

- 最终repro于`12:26:13.402Z`结束，随后noEmit；普通全源`12:26:23.961Z`启动、`12:30:00.037Z`结束（2026-11-16 UTC），前后均3d/1648。命令为原`node_modules/vitest/vitest.mjs run --reporter=json --outputFile=…/full-source-final-tests.json`，没有诊断config/setup/preload/名称筛选；根config仍tests/**/*.test.ts、原tests/live/**显式排除、passWithNoTests=false、单fork worker、test/hook各15000ms。live排除不当真实证据豁免，相关正式post继续阻断。
- 独立比对实际90文件与当前source中默认必测文件集合，完全一致。按文件＋完整具名断言**多重集合**，R8原2868全部保留＋23；初次失败与最终2891集合完全相同。R8原JSON摘要仍`7c7c6e3acc25e39ea55ad19a80fe596cdd9d74b2f752ca5b394006f416c5543b`，不是修改历史基线凑数。迁移未删例、改名或降低失败检测。
- **analysis1565/1565、44文件是上述全源子集**，未另跑analysis求绿。原connection-deadline具名例786.7981ms、managed response_bytes具名例888.8282ms passed，只能证明此次普通观察，不证明历史根因修复。294、1565、2891、九叶及既有268/136互有重叠，不相加。
- 最终实际repro/noEmit/format/有限scan均保存exit0。双构建stdout为`Host build repeated with identical input/output hashes`；有限scan240文件/0 findings，不是完整安全审计。各九叶又实际执行其声明共享检查，没有用相同输出跳过步骤。
- `entry.json#preparationError`的额外括号说明没有对应保留命令/输出；`entry-annotation-correction.json`已明确撤销其作为执行事实的效力。只保留原entry作审计，不认定该事件发生、不计入RED或20次项目命令。实际2个顺序失败与其他退出均有原件。

九叶原`result.json`与该命令stdout JSON相同；原tests逐断言全过、suite无失败、skip/todo0。独立按manifest生成声明输入集合，核实际testFiles集合及**2529条输入摘要**，无漂移；normalizedManifest SHA-256为`528809bb0a8f4835a09bd663b9a6a3fb6c91a7cf20c3e59cb001f9224125d36e`。

| 叶 | 本地通过/总数 | 文件数 | 声明输入 | 正式结果 |
| --- | ---: | ---: | ---: | --- |
| B01 | 53/53 | 2 | 282 | passed，exit0 |
| B02 | 171/171 | 9 | 283 | blocked，windows-acceptance exit2 |
| B03 | 58/58 | 4 | 281 | passed，exit0 |
| B04 | 241/241 | 8 | 281 | blocked，public-doi-acceptance exit2 |
| B05 | 261/261 | 11 | 283 | blocked，parsing-comparison exit2 |
| B06 | 118/118 | 3 | 283 | passed，exit0 |
| B07 | 135/135 | 4 | 283 | passed，exit0 |
| B08 | 325/325 | 5 | 276 | blocked，live-provider-evidence exit2 |
| B09 | 1655/1655 | 49 | 277 | blocked，analysis-evaluation-evidence exit2 |

各叶build/types/format/secrets/build-repro/tests均exit0；五post的reason均`ACCEPTANCE_EVIDENCE_REQUIRED`，不是执行崩溃或可忽略warning。四叶的正式passed不批准Gate。B09原件目录：`artifacts/B09/win32-x64/verify-1794833265362-02bf535f-f94b-4496-adb4-2b5893d7b36a/`。

因此R9时“当前全源/最终构建后测试/九叶尚未执行”的**本地执行缺口现已补齐**，不能继续把它们写为未运行；但不能因此把五外证、当前包/适用原生实证、最终声明/F09/F11及完整阶段验收写成完成。严格整源A仍有效，F07/F08复用政策未启用。

### R10.5 真实父子捕获：具体证据与不可越推的限制

只读检查新preload、parent setup、canary/config、run-probe、coverage/bounds和汇总脚本，并核原profile/metadata，不执行这些脚本。实际应用入口是`services/agent-worker/dist/pi-adapter.js`，不是另一个offline bootstrap或仅Vitest协调进程。`ModelService`原spawn/abort/500ms强杀逻辑、`pi-adapter`的runtime→session-ready→请求/退出链未变；Host看门狗`15000 + limits.timeoutMs`、本例worker配置10000ms与Vitest15000ms是不同层，不能把晚期取消当唯一根因。

| 控制/选择 | 实际child / 其parent | child profile / 观察区间 | parent profile / 重叠 | SDK / adapter profile节点 |
| --- | --- | --- | --- | --- |
| owned canary | 39304 / 70560 | 38.344ms / 26.8745ms | 655.983ms / 38.344ms | 0 / 0 |
| 原managed response_bytes选择 | 65912 / 80208 | 1037.837ms / 1025.4877ms | 1258.632ms / 1037.837ms | 527 / 14 |

独立重算pid/ppid/recorded childPid、唯一spawn、ready早于父观察boot、原profile区间及80%门槛；两组child profile均完全落在真实父profile区间，节点数按原profile重数，并非样本数/调用数。child开始在parent spawn后、parent捕获在child后，无profile error、drop/overflow/截断。不是仅同task或有文件就认定覆盖。

- **canary的真实范围。** 它是自造、无SDK/provider的IPC child，测试自己发送abort并设等价500ms SIGKILL，不是生产ModelService对历史故障的完整复现。abort快照和profile终点早于close，退出时可读其专属原件，快照至SIGKILL close约506.1877ms；仅说明该新preload在这个可处理abort的控制中能封存。不能保证同步死锁、事件循环完全阻塞或任意强杀均有记录，也不证明fsync/独立kill调用时刻。
- **应用选择是预期限额拒绝，不是成功分析。** 原用例通过意味着正常启动后得到MODEL_OUTPUT_LIMIT/response_bytes、真实worker正常结束错误路径、1个自造fixture请求；parent worker-phase与同次原生记录的phase/sequence/workerElapsedMs逐项一致。它未复现原15000ms卡顿，未给出其因果解释；也不是connection-deadline的异常期采样、settled receipt或账单证明。
- **侵入性明确。** 测试边界mock包装spawn但实际启动真实child/SDK，仅加显式`--import`；本地inspector不开TCP，无SDK预导入/预热或正文/Key/环境转储。同步registerHooks、profiler、async hooks及快照写入会改变加载/事件处理时序；“原信号/500ms未修改”不应解读为观察零开销或完全被动。不能用这次未复现排除原异步loader问题。
- **有界数据只对本次原件确认。** 11个捕获文件中metadata最大4049字节、profile最大463755字节，实际均低于128KiB/4MiB计划界；7个执行工具文件hash/mtime与audit一致，mtime早于首canary，未见事后改写。这不是外部签名/执行身份认证。child writer有128KiB硬拒；parent共享writer仍仅有4MiB界，**没有metadata专用128KiB写时守卫**。该局限已披露，本次仅认可实际小文件，不能把它升级为通用限额保证；以后若复用须先落实明确限额/新工具版本与有界控制，不改本次已执行脚本/原件或自动续跑。
- **25份原生metadata不是25次诊断/收费调用。** 实际分组为诊断1、初全源8、最终全源8、正式B09 8。核hash、文件名时间/mtime与命令和对应测试文件区间、模式对应的passed断言及有限原生数据，均匹配；它们均是loopback预期失败记录、不是财务收据。JSON reporter stdout只有报告路径提示，未声称存在stdout evidenceRef回链；归属按上述保存绑定及记录器逻辑确认，不将时间分组当独立身份认证。

执行次数是预登记1 canary＋1应用选择，之后无新增诊断；初次普通全源失败后有具体旧期望差异、保留前像和迁移计划才做新身份回归，并非无证据反复重跑SDK求绿。诊断仍绑定015/99，未贴最终3d/1648。当前普通必测独立于这些诊断setup；诊断局限不抹掉有效普通回归证据，也不能关闭SDK风险。

### R10.6 新意见：R10-N01 / P3 — 现行文档摘要仍指向R9执行缺口

- **位置：**`docs/harness/rounds/B09-FIX-2.md:3,24`；`docs/plans/2026-11-15-b09-fix-2.md:14–15`。对照status的当前phase/source/strictWholeSourceEvidenceDebt、轮次§20及计划末条执行记录。
- **事实与影响：**轮次开头仍以“当前”称R9/015并写“当前缺普通全源/analysis/strict A九叶”，F03当前状态行也说全源九叶欠；计划§0仍指015/99及“当前全源/analysis/九叶仍未执行”。但最新登记与本次已核原件明确为3d/1648且本地必测已执行。读现行导航可能误判需重复同一执行，或混淆新旧目标；权威status及最新证据正确，未形成产品放行/权限扩大，所以评级P3、**不阻断本R10有限代码接受**。
- **只读复现条件：**在上述冻结目标同时打开这些“当前”行、status当前字段与E10原结果即可重现；不需要运行测试/SDK或任何外部操作。
- **最小修复：**由原实现会话同步现行导航摘要/F03行/计划§0，标明当前3d/1648本地执行已齐、R10仅C2基础限定接受，并继续明确两SDK/五外证/完整阶段blocked。R9当时needs_evidence及历史§19/原失败/冻结必须保留，不回写为当时已通过；若保留旧开头文字，应明确其是R9时点而非当前。无需借此提前实现F08状态生成器、修改正确产品逻辑或制造业务RED；按实际声明输入核对行政更新的证据适用性。
- **关闭条件：**现行摘要与唯一status/最新目标和实际执行范围一致，旧历史字节保留在既有报告/前像中，不扩为完整F03或SDK风险接受。本审查未代修文档/status。

### R10.7 分项处置、产品边界与交回实现会话

| 项目 | R10处置 |
| --- | --- |
| C2 receipt基础＋两处测试迁移 | `accepted_limited_C2_receipt_evidence`，只限本报告目标/范围；不是完整collector/sealer或F03完成。 |
| 当前普通全源/最终构建后测试/严格A九叶本地执行 | 缺口已补齐，认可保存证据的身份与计数；不冒称本审查重跑，也不代替外证。 |
| `B09_FIX2_CURRENT_CONNECTION_DEADLINE_REGRESSION` | needs_evidence/blocking=true保留，历史根因未证，residualRiskAccepted=false。 |
| `B09_FIX2_CURRENT_MANAGED_LIMITS_REGRESSION` | unresolved/blocking=true保留；正常捕获＋当前GREEN不是异常原因证明，不与前项无据合并。 |
| `B09-FIX-2-R4-01` / `B09-FIX-2-R6-01` | 维持R5/R8原限定解决，不重开，不扩成SDK/C1/F03接受。 |
| R10-N01 | P3登记同步意见，交实现会话处理，非产品代码finding。 |
| 父B09、完整FIX-2/C1/F03、五外证与最终阶段 | 仍blocked/needs_evidence；repair review、F03 in_progress，不批Gate。 |

**产品及平台不变量：**本增量未改历史标题/发表时间/作者/第一署名机构、PDF/version/parse/block/page绑定、同条完整证据支撑数值/单位/条件、人工分类/notes/修订与旧Run读取。Host唯一数据库写入口、IPC/幂等/租约/取消/最早绝对截止及到期等号拒绝不减；没有SQL迁移或正式库操作。备份GC仍未在本切片验收：一致SQLite快照、先保护/固定不可变对象、manifest最后提交、新目录恢复继续必需。DOI公网验证/固定地址/TLS/逐跳与内网备份分域保持，模型外发/备份无应用层端到端加密的披露责任不减。

ADR003→002继续生效：干净/无预装Node Windows独立VM和小范围分发在V01/V02到期；B02/B13/G-B可用真实开发机包报告，但核验包内runtime、适用系统凭据跨进程读取/仅自建条目清理及单独授权仍必需。macOS/Debian原生延期不免代码/独审，未测不标passed；签名及三端Actions Release产物只在发行阶段要求。此次Windows控制端普通/loopback/受控SQLite证据不等于真实provider、系统Key、Flutter App、新包功能或发布许可。

**审查实际操作：**已核验随包Node v24.22.2，SHA-256 `1c331340fa6cac5e4294725959070a143fa0507195a78ad77eed7943f719aac9`；仅用内置文件/JSON/hash计算与只读Git，不导入产品模块，不将此旧包内Node核验说成当前新包实测。未执行项目测试、build/types/format/扫描、SDK、SQLite、collector/verifier、诊断或artifact内capture/summarize/audit/freeze脚本。没有网络/凭据操作、读取/hash/copy用户Key及副本/Orca认证、依赖安装/环境修改或Git写操作。context-mode一次仍因错误工作区拒绝访问，已停止该通道，未修改权限/配置或反复尝试；后续用授权的仓库只读工具。唯一仓库写入为追加本报告。

**交接：**原实现会话登记R10限定接受及R10-N01，保留R9在旧证据时点的needs_evidence，不把宽泛“已审”字段覆盖到完整C1/F03/S1–S7。两项SDK处置仍需真实故障期/可重复因果证据，或由有权用户另行明确决定残余风险；本报告不代为接受、不续诊断次数/授权、不提时限/skip/预热刷绿。继续已批准F03依赖范围时，完整领域Ledger/ValidationReport/selected/result2、report-v2实际生成封存、全部attempt与失败/未开始case、实际1/2正式准入及负例仍必交；F04/F05不越依赖。新包/适用实证/最终声明/F08–F09–F11及F10绑定最终身份的新D2不豁免；旧grant/余额均关闭，Key按约保留，不自动真实模型/DOI/system Key/probe/私文外发、B10/Flutter、Gate、Git、Actions/Release或公开发行。等待用户回原实现会话执行登记、修复或收束。

---

## R11 — F03-C3/v1评测终态封存独立复审（2026-11-16）

### R11.1 限定结论、目标及独立性

**`accepted_limited_C3_terminal_sealing`。** 本次在匹配的6797c0bf/12aaca56目标上，仅接受`runAnalysisEvaluation`的case资源所有权转移、最外catch与共享finalizer的**首个已捕获操作错误保留、资源抛错后的独立后续清理、Host账务投影不可得时的诚实表示、必要证据/失败记录/最终report的单次写入尝试**及相应测试/声明。本轮未发现有依据的新增产品代码finding；不以无问题凑新编号。另确认**R10-N01/P3的现行导航过期问题已解决**，可由原实现会话登记独审关闭。

**累计结论仍为`needs_evidence / blocked`。** 以上不是完整F03/C1/FIX-2、领域Ledger/ValidationReport/selected/result2/report2、实际1/2次正式准入、SDK残余风险、当前包/原生实证或Gate接受。本地必测原件齐备不等于五项外证已过，也不是本审查执行测试通过。

- 当前会话连续承担R1–R10，只参与对应审查、未参与产品实现；不是十一个不同审查者，不是实现会话仅切模型后的自审。继承的是审查历史和实现方交接原件。可见`PI_MODEL=gpt-6-astra`、`PI_PROVIDER=openai-codex`、session `01a1de4b-4f3f-7748-b52f-90d5630c8697`；不据此认证底层模型、订阅或人员身份。未自行切模型/创建Agent，不重复索取00已人工放行材料。
- 已先读ADR003→ADR002，再核AGENTS、status、FIX-2轮次/计划、设计S1–S7及ADR013/014、模型分工和新交接。当前phase为`F03_C3_terminal_sealing_local_green_pending_independent_review`，父B09 blocked、repair review、F03 in_progress、liveAuthority=false；当前代码/阶段独审标记在入场时均false。没有把R10旧3d目标接受继承到新C3。
- 本次证据根以下记为**C3**：`artifacts/B09/B09-FIX-2/20261116T150000Z-f03-terminal-sealing/`。主要入口`C3-plan.md`、`C3-review-handoff.md`、`entry.json`、`phase-changes.json`、`regression-summary.json`、`formal-current-summary.json`、`red-reconstruction-proof.json`、`managed-native-current-index.json`和`review-fingerprints.json`。

### R11.2 起始Git、实际diff、新文件及冻结

入场`2026-11-16T16:06:31.254Z`，追加前复核`2026-11-16T16:35:19.814Z`，未漂移。HEAD为`419323634caa5a0141882bf9567b378fd05209ee`、main、index空；**29 tracked dirty/304 untracked**。排除PowerShell及常规.env路径的HEAD binary diff为**1,389,759字节**，SHA-256 `71cc1d9c258c4acea91e2e5787f43f53e5dda52bdd1bff0211cfaa8bb156b3ff`；porcelain-v1/-z全未跟踪状态SHA-256 `d275e694cb07c4651fec65796d454b067f8402003fabb52b16c26fa1490e7cef`。整树dirty包含历史工作，不归为本次补丁。

- C3入场344个公共文件中**7变、337不变，另新增1测试，无公共文件删除**。变化是一个生产模块、一个既有测试、Harness声明、status/round/plan/project-memory四份登记；新文件为`tests/analysis/evaluation-finalization.test.ts`。独立枚举Git公共路径后，另两个不在公共基线的路径为既有Key和构建cache；不读取/hash/copy Key，构建cache不冒充source证据。
- 已看实际`git diff --no-index`，核7个修改前像及9份snapshot与entry相符；已完整读取新391行测试、修改模块与相关调用链，并只读检查新artifact执行/汇总/重建/冻结脚本。未只依赖HEAD diff或摘要陈述，未执行这些脚本。
- 按`runtime-common.mjs`既有规则独立枚举source并重算：**270 source/1648 compiler inputs/139 outputs，共2057条映射全部匹配**；source相对入场是3个既有路径变＋1新增测试。其余源码、SDK/provider/依赖、C2 attempt wrapper、Host finance、SQL/schema/golden/预算/时限均未改。映射数不是互不重叠文件数，输出相同不授整源证据复用权限。
- 追加前**19/19 target、102/102阶段artifact、136/136正式artifact、16/16原生metadata**摘要匹配。R10行政同步20份artifact，上一C2补回归的125阶段/136正式/25原生原件也全部保留匹配。原失败不被成功记录覆盖。
- R1–R10完整报告仍**167,248字节**，SHA-256 `38cfdefff988e54b2caa5ed6d798011b4fe87285115b733eb8fd5cff24089d52`。本R11只追加；旧hash用于该保留前缀，不能继续当新全文hash。报告未跟踪，追加不一定改变HEAD diff/porcelain，故另核正文前缀。

| 绑定项 | SHA-256 |
| --- | --- |
| 当前source | `6797c0bf9824ffd1436124b9c6fbb17375fe5a4a0776d5f0a3e73a7e794fefb1` |
| `services/host/dist/build-manifest.json` | `12aaca56ccb01caadcd830cbb269478c8efbcd2501aed08a4d225cf6ddb9752d` |
| `tools/b09-analysis-check.mjs` | `4a62f14c78bc413b0c48ad3c10ab28c314d4a640f157503c6951d404b2f14da7` |
| `tests/analysis/collector-accounting.test.ts` | `8e2671d5e042e65cff76b0c8bfe6fe6814b931cdc2e9c823375bff2f422fc941` |
| `tests/analysis/evaluation-finalization.test.ts` | `7e456963d173653eaea7f6c3c80c22c1e24c1c1baf3e593b6669511e704fef9f` |
| `tools/harness/rounds.json` | `7d7bcc4e2698a14e0cdcc3a8705a27a2e22ba04092e776848243fcd6c14d4510` |
| C3 `review-fingerprints.json` | `61ee0601c6cc1074024c4cd9bfd047d730be0cd391e8782c5de7d8111bb7f191` |
| C3 `entry.json` | `8ee7bf1bbdceaa9703fc50ced9ea55c0b15625c1e3fa26ac88f6e6420d8d498b` |
| C3 `phase-changes.json` | `e339579c83f363cac4357c7e826c0196d522bf326642e3ba0081d778d51653ce` |
| C3 `regression-summary.json` | `eb00ab70ebd585fb8b545288f8c7456f9ed7ce9e12b9b16ffa486412ed4be903` |
| C3 `formal-current-summary.json` | `9f0589560f73a3832590200b9089462f2ac7330b4481d75479ed1da6591affaa` |
| C3 `full-source-final-tests.json` | `3efbb4dfd8351c97754fa97df279963683214f8164c4ced362ecc0049e55b2e6` |

### R11.3 生产路径、负例及接受边界

**1. 首因及异常数据（`tools/b09-analysis-check.mjs:447–468,907–929,959–967`）。** `evaluationFailureCode`先排proxy，再取own data descriptor，不调用code getter/toString，不保存raw message/stack/path。保留既有大写字母/数字/下划线1–128字符的受限码策略，不声称新增了严格枚举目录。`closeAnalysisResource`把任意拒绝（包括null/undefined/false/0/空串）转为失败码并置权限关闭未确认。最外catch只锁存操作码，不再在未保护的catch里投影/保存失败文件；finalizer的latch只在首因尚为null时填码，后续错误令报告failed但不覆盖首因。

这里的首因是**进入最外catch/传入finalizer的已捕获操作失败**，不是声称本次已统一导入/解析/模型/所有域诊断的完整因果协议；没有重排既有领域/活动性检查。完整域报告及全链首因仍须F03/F04/F06落实。

**2. 资源所有权（`:850–858,969–984`）。** case尾部在close前先将相应变量清空；该close抛错后finally不再重试同一实例，仍会尝试另一个尚持有的资源。finalizer逐个捕获model/library错误，不能因一个抛错跳过后续封存。`priorResourceClosureUnconfirmed`在关闭前保存已有false，`not_owned`不反证先前关闭成功；`closed`只是该close调用完成，不能据它补造SDK settled/财务receipt或系统凭据实证。已检查真实ModelService.close的worker取消/等待/broker关闭，以及Library.close的数据库/互斥关闭邻接，未改其实现。

“独立”指某个关闭**抛错/拒绝后**仍执行后续，不是并行关闭、无限等待保证或进程强杀时必能保存；历史SDK卡顿风险仍单列。权限未确认时报告failed且permissionsClosedAfterOperation=false，不能通过正式准入。

**3. Host账务来源（`:985–1035`及原refreshAccounting）。** 仍只调用Host `projectAttemptAccounting`，不新增collector可写账本。投影本身抛错/不可取得时，根完整usage标unknown/null，index明确projectionAvailable=false/totals=null；不把旧subtotal/0认证为全账。投影能取得但账本unknown时，只表示投影可用，不表示整账known；原knownSubtotal/reservations/dispatchWitnesses仍分栏。后续close/wx/index/hash失败不擦掉可取得的已知消费，也不回写Host快照、退款、续权或启动修复。原R4-01/R6-01的限定保护未被重开/替换。

**4. 单次必要封存（`:1036–1106`）。** accounting index及失败诊断、evaluation-finalization、failure、文件hash/index、report各自保护；failureSaveAttempted在sink前置位，原失败文件碰撞不覆盖/重试。没有前错时，首个必要封存错误同样使最终返回失败。一个hash失败后仍处理其余独立合法文件；相对路径、唯一项、64hex摘要和1024列表上界拒绝，不以截断列表冒充完整。后出现的索引错误可首次生成failure并单独索引该新文件，不重复遍历或重试失败hash；report写失败最多再尝试此前尚未写过的failure，绝不重写report。

**5. 非正文观察的准确含义（`:1040–1053`）。** 新`evaluation-finalization.json`仅包含有限码/固定资源和账务状态，明确`notReportV2OrFinancialReceipt`、`snapshotBeforeFileIndexAndReport`、`reportSaveOutcomeNotObserved`。没有候选/quote/请求body/Key/任意路径。后续index/report失败可能发生在这份快照之后，不能拿快照里的null首错或saved账务index推断最终成功。`wx`是单次不可覆盖**尝试**，不是原子提交、fsync耐久性或最终文件必存在的证明；错误携带reportPath也不是落盘成功收据。本切片不接受完整v2 sealer或崩溃恢复协议。

**测试实际边界。** 新24例直接import同一生产finalizer，真实自有临时目录、真实wx碰撞/读回；资源close、projection、枚举/hash/EACCES为显式边界注入，不冒充OS ACL/真实ModelService关闭故障。既有collector helper只扩故障边界并加6例，调用完整生产`runAnalysisEvaluation`；Import/Parser/Model/Analysis/FS/readback仍是unitIO doubles，生产强制mock=true、正式validator拒绝它。未复制finalizer算法、截取AST/eval或mock verifier结果。

正常控制、原操作失败＋双close失败、close/null等falsy、危险错误对象、Host投影失败、known消费＋真实index碰撞、failure/report碰撞、必要观察失败、枚举/hash失败、库外路径/重复/越量/坏摘要等覆盖均保留；追加5个守卫控制在初GREEN之后，未虚称它们有另外的业务RED。完整真实1/2次report准入、失败/未开始case及全部attempt报告仍不是这些用例已经证明的内容。

### R11.4 保存的RED、当前回归及严格整源A

以下均为**实现方保存原件的只读审查，不是审查者执行**。已逐份核21份command及42份stdout-stderr摘要、退出/原始计数、source/build前后身份。三次Prettier --write准备步骤的source确有变化，不能说所有命令前后同源；最终普通/正式运行均为当前6797/12aaca56，未继承R10旧2891 GREEN。

| 原件 | 独立核得结果与限制 |
| --- | --- |
| `terminal-red-tests.json` | 51总/27过/24败、2文件、层级suite1过/4败、skip/todo0、exit1；21个Assertion，另3个测试表达式问题，不全计产品RED。 |
| `terminal-red-assertions-tests.json` | 同一具名集合51/27/24、2文件、同suite计数、skip/todo0、exit1；24失败均Assertion，生产仍入场版本。6个完整collector邻接＋18个finalizer行为失败，不是无法import新模块。 |
| `terminal-green-tests.json` | 6a154…源码、旧1648构建收据；4文件113/113、13/13层级suite、skip/todo0、exit0。 |
| `terminal-target-final-tests.json` | 最终6797源码、旧1648构建收据；8文件291/291、23/23层级suite、skip/todo0、exit0；在最终repro前。 |
| `full-source-final-tests.json` | 最终6797/12aaca56；91文件2921/2921、284/284层级suite、skip/todo0、exit0；在最终repro/noEmit后。 |

- 初RED的两次PRIVATE_GETTER/PRIVATE_PROXY来自把原样抛出对象交给Vitest断言格式化器，不据此声称产品调用了getter/proxy；另一次为直接解引用不存在的新观察。`red-observation.json`已单列，修表达式后原产品重跑一次得到真正Assertion RED。有效RED的典型原件为`expected 'EACCES' to be 'B09_EVAL_RECEIPT_REQUIRED'`、报告缺失、原错误逸出及未生成必要观察，不是环境/setup失败。
- 有效RED JSON SHA-256为`50bb987597c96761189955d0de05b20c0d4232605b669eae35c0ec0d10c30f55`。独立逐项核270条重建source map、保存前像及重建测试，得到`8c6520862aa83e3c644593f2ddae7e67fc54e049aad6f6b4e7daaa14de57da07`，与原RED command前后匹配；生产前像为`8d4ac1d609842fbb6ec9bc8ad0dfe20e71dd678ae5703368413275d14c9971c7`。`red-reconstruction-proof.json` SHA-256 `de9346bfab739d2d2d5d6a64dd1e6740c670417c6428a78bc53597dda0bb7dfd`。这是**事后重建，不是当时快照/新执行**，未恢复产品文件或重跑RED。
- 本审查另以当前source map仅换回该19例测试前像，独立得到初GREEN的`6a154cfebe63880ed25989a2e26300c38dda9720e82512dce15dc548b6cad010`，精确匹配保存command；由此核实初GREEN到最终版本仅补测试守卫矩阵，不把113的执行贴最终身份。此推导同样不是当时采样或新构建。
- 最终repro结束`2026-11-16T15:21:01.248Z`，noEmit结束`15:21:05.400Z`；原配置普通全源`15:21:13.955Z`启动、`15:24:52.190Z`结束，前后均6797/12aaca56。没有诊断setup/preload、名称筛选、预热或改timeout。根配置仍tests/**/*.test.ts、原tests/live/**单列排除、passWithNoTests=false、单fork worker、test/hook各15000ms；live不测仍由外证post阻断，不声称免验。
- 实际默认必测文件集合与原JSON的91文件精确相同。独立按路径＋fullName**多重集合**核R10原2891全留＋30＝新finalizer24＋旧collector6，无删例/换名替换。**analysis1595/45文件是2921的子集**，不是额外analysis执行；291/113/B09及九叶均与全源重叠，不相加。
- 保存的repro/noEmit/仓库format及有限scan均exit0；repro stdout确认双构建输入/输出相同，scan仅241 source/config文件/0 findings，非完整安全审计。21命令中两RED exit1、五post exit2保留，不因无signal/error就称全部exit0。

**严格A九叶。** 从当前manifest独立生成testFiles/输入集合，核原result与stdout JSON一致、原tests的文件/suite/每条断言、各step退出状态及**2538条输入摘要**。normalizedManifest SHA-256 `705584fa457ad6f1df43382147eadbbda4af683a05afb58e3a15c8e49f37c8cb`。去除九叶sourceFiles和B09 testFiles各一次的新测试后，整个manifest与前像一致；checks/postChecks/timeout及其他轮次未改。

| 叶 | 本地通过/总数 | 文件 | 声明输入 | 正式结果 |
| --- | ---: | ---: | ---: | --- |
| B01 | 53/53 | 2 | 283 | passed，exit0 |
| B02 | 171/171 | 9 | 284 | blocked，windows-acceptance exit2 |
| B03 | 58/58 | 4 | 282 | passed，exit0 |
| B04 | 241/241 | 8 | 282 | blocked，public-doi-acceptance exit2 |
| B05 | 261/261 | 11 | 284 | blocked，parsing-comparison exit2 |
| B06 | 118/118 | 3 | 284 | passed，exit0 |
| B07 | 135/135 | 4 | 284 | passed，exit0 |
| B08 | 325/325 | 5 | 277 | blocked，live-provider-evidence exit2 |
| B09 | 1685/1685 | 50 | 278 | blocked，analysis-evaluation-evidence exit2 |

各叶build/types/format/secrets/build-repro/tests均实际保存exit0，断言及suite全过、skip/todo0；五post均`ACCEPTANCE_EVIDENCE_REQUIRED`，不是warning，也不是九叶全部验收通过。B09原件：`artifacts/B09/win32-x64/verify-1794843303125-9638e9da-1620-436e-b64f-dd798fe39888/`。四叶passed不批准Gate；F07/F08组件复用政策仍未启用，当前包/外证和最终声明不能因dist未变继承旧整源身份。

**准备记录的证据限度。** `freeze-preparation-error.json`陈述首轮冻结guard曾exit1/HISTORICAL_DOCUMENT_CHANGED，原因是历史章节边界少一个LF，随后恢复原LF、未放宽guard。该记录没有另附此次失败的原始command/stdout/stderr，本审查**不将陈述升级为已独立核验的失败执行**，也不计入上述21条命令或业务RED。可独立确认的是现有冻结脚本守卫、最终原件，以及轮次§4起/计划原执行记录起的旧历史全文前缀确实保留；最终冻结与实际目标已逐项另核，不依赖该失败陈述取得通过。

### R11.5 SDK观察与仍未满足的证据

本次没有新的诊断实验；16份新原生metadata来自普通全源8＋正式B09 8，不是16次收费/诊断调用。核各文件hash、模式、文件名时间/mtime与命令和`output-diagnostics.test.ts`区间、对应passed具名断言：8种模式各出现两次，均1个自造fixture请求，MODEL_OUTPUT_LIMIT/workerExited=true、phase seen/stored14/14、rejected/dropped0，文件3632–3756字节；明确notFormalAcceptanceOrReceipt。绑定是保存的时间/模式/原记录器关系，不冒称stdout存在evidenceRef、不可伪造身份或财务账单。

原配置普通运行中，connection-deadline具名例约**720.5448ms**、managed response_bytes具名例约**967.3005ms** passed。这只能证明当前正常观察，**不复现/解释历史15000ms卡顿，不确认两风险同根，不接受残余风险**。旧R9的4c07/eb异常期记录及R10的捕获能力/覆盖局限继续保留；不能把已有正常profile/canary当本次异常期诊断。

以下仍是阻断而非本R11重复制造的代码finding：

- `B09_FIX2_CURRENT_CONNECTION_DEADLINE_REGRESSION`：needs_evidence、blocking=true、rootCauseConfirmed=false、residualRiskAccepted=false。
- `B09_FIX2_CURRENT_MANAGED_LIMITS_REGRESSION`：unresolved、blocking=true，同样未证根因/未接受风险；不与上一项无据合并或用当前GREEN自闭。
- 完整领域AttemptLedger/ValidationReport/selected/result2、实际report-v2全部已进入/未开始case和全部attempt封存、正式1/2次准入及完整负例矩阵未交。旧report1仍存在失败case/typed steps表示限制；正式v2仍先以`B09_EVAL_V2_ADMISSION_NOT_IMPLEMENTED`拒绝，旧v1严格单receipt未扩成双次。有限终态观察不是这套协议的替代品。
- 五外证、当前新包/适用Windows实证、最终声明/F08–F09–F11、其余S1–S7及F10最终身份的新D2仍欠。当前代码切片可限定接受，不据此将父B09、F03或任何Gate标passed/approved。

### R11.6 R10-N01处置、平台/产品边界和交接

**R10-N01 / P3：`review_confirmed_resolved`，仅现行导航同步。** 已核R10行政同步根`artifacts/B09/B09-FIX-2/20261116T141144Z-r10-limited-acceptance-sync/`，sync摘要`81ced5111ae262035d974c6ab0f97f59bb6a7849eda0b18c43328b1083d8d9c3`、20份artifact及入场衔接匹配。当前`docs/harness/rounds/B09-FIX-2.md:3,24,60`和`docs/plans/2026-11-15-b09-fix-2.md:14–15`已分别说明当前6797/12aaca56、实际本地执行、R10旧C2限定范围和两SDK/五外证/完整阶段阻断，不再称R9/015或全源/九叶未执行为当前。status当前目标一致；Gate、非B09轮次、B09在repairRound之外的字段和非F03任务在本次C3均未改。

原复现条件是同时读现行摘要与status/最新原件即可发现时点矛盾；现已不能在本目标按原条件复现。最小修复（同步现行摘要、保留历史）已落实，不需要改产品代码、制造RED、重复SDK或提前实现F08生成器。原R10/P3与R9 needs_evidence历史保留；可在实现会话据本R11登记`independentClosed=true/blocking=false`，本审查没有代写status。R4-01、R6-01仍只按R5/R8原限定解决，R10的C2接受不重开也不扩张。

**产品不变量。** 本次未改历史一文一卡的标题/发表时间/作者/第一署名机构，不拿导入时间替发表日期；PDF/version/parse/block/page与同一完整quote支持数字/单位/条件的规则、人工分类/notes/修订/旧Run读取与无模型历史保护保持。Host仍唯一数据库写入口，未改SQL/旧schema或触正式库；IPC、幂等、租约、取消、最早绝对截止及到期等号拒绝不减。receipt文件/ACK/资源关闭观察均不是Host领域接纳、SDK settled或发票；unknown不补0/退款/续权。

备份GC不在本切片交付，仍必须一致SQLite快照、先GC保护/固定不可变对象、manifest最后提交及新目录恢复，不能直接覆盖活动库。DOI公网地址校验/固定地址/TLS/逐跳限制与内网备份不同信任域保持；凭据仍系统安全存储或明确memory，模型外发和备份无应用层端到端加密须如实说明。本次非正文观察未新增论文正文持久化、私文外发或任意文件/网络/代码权限。

**ADR003→002不变。** 干净/无预装Node Windows独立VM与小范围分发在V01/V02到期；B02/B13/G-B可用真实开发机包报告，但包内运行时、适用系统凭据跨进程读取/仅自建条目清理与单独授权不减。macOS/Debian原生延期不免同等代码/独审，未测须明确延期/预览，不能标passed。签名及三端Actions Release产物仅发行阶段到期，构建不等于功能验证/发布许可。本C3通用Node控制流不豁免三端原有适配/包要求，也不把当前Windows控制端unit/loopback/受控SQLite当真实App或新包实证。

**本审查实际操作与交回。** 使用核验Node v24.22.2（SHA-256 `1c331340fa6cac5e4294725959070a143fa0507195a78ad77eed7943f719aac9`）的内置文件/JSON/hash计算和只读Git，不导入产品模块。未运行项目测试、build/types/format/扫描、SDK、SQLite、collector/verifier或artifact内脚本；未联网/读凭据、读取/hash/copy Key及副本/Orca认证、安装依赖/修改环境、Git写操作或创建Agent。此前context-mode工作区拒绝未被改权限绕过，本次未重复该通道；一次辅助只读命令的字符串转义准备错误已纠正，不是产品RED或测试执行。唯一仓库写入是追加本报告并验证旧前缀。

原实现会话登记**R11仅C3/v1终态切片的限定接受及R10-N01解决**，保持完整C1/F03/整轮、两SDK、五外证/包/最终阶段未接受；不以宽泛当前“已审”字段覆盖全部S1–S7。后续在原离线权限内按依赖交齐领域Ledger/ValidationReport/选中来源、实际report2、全case/attempt和1/2准入；F04/F05不越依赖。SDK后续诊断须另有具体假设、信息增益、真实失败期覆盖、次数/停止条件及所需授权，不自动续用旧次数、提时限/skip/预热刷绿；若要接受残余风险，由有权用户明确决定，不能由本报告暗中批准。F10需最终身份、指定Key/两样本外发、绝对窗口和预算的新D2；旧grant/余额均关闭且Key按约保留。不自动真实模型/DOI/system Key/probe/私文外发、B10/Flutter、Gate、Git、Actions/Release或公开发行。交回原实现会话登记与后续修复/收束。

## R12 — F03-C4领域Ledger读契约与报告绑定：一项P2，需修订（2026-11-17）

**本次结论：`changes_requested`。** 新增 **`B09-FIX-2-R12-01 / P2`**：报告绑定遗漏未完结attempt开始时间的case结束上界；`execution=running / endedAtMs=null`可携带晚于`case.operationsEndedAt`的开始时间，仍被标记`ledgerMetadataValidated=true`。这是已交付C4接收侧的一致性缺口，不是要求提前交完整Host写端，也不是SDK超时根因判断。当前C4不予限定接受，须定点修复、补真实入口负例及新身份回归后复审。

已独立核对实施方保存的当前普通全源**3008/3008、92文件**、strict A九叶本地结果及完整身份；这些执行记录有效，**不等于本审查运行了测试或排除了缺失负例**。不得把本次changes_requested改写成“当前全源/九叶未执行”。累计仍`needs_evidence / blocked`：三项SDK风险、五项外证、完整F03/S1–S7、最终包/适用实证及最终独审均未关闭；父B09保持blocked，无Gate批准。

### R12.1 审查身份、实际目标与冻结核对

本会话连续承担R1–R12审查，未参与本C4产品实现或测试迁移；不是十二位不同审查者，也不是实现会话仅切模型后的自审。可见环境仍为`PI_MODEL=gpt-6-astra / PI_PROVIDER=openai-codex`，session=`01a1de4b-4f3f-7748-b52f-90d5630c8697`；这些字段只说明可见环境，不认证底层模型、订阅、人员或路由。未切模型、创建/委派Agent。

按ADR003→ADR002、AGENTS/status、实际轮次§24/实施计划及ADR013§5/§7、设计S4/S5核本次接收侧切片。入口为`artifacts/B09/B09-FIX-2/20261117T001859Z-f03-domain-ledger-contract/`（下称C4根），已读取计划/交接、生产模块/声明/schema、新测试全文、真实diff、前像、冻结及原执行证据；artifact内执行器、schema生成/汇总/冻结脚本只读，不执行。

入场记录与复核锚点`2026-11-17T02:28:55.511Z`一致：HEAD=`419323634caa5a0141882bf9567b378fd05209ee`，分支main，index空，**29 tracked dirty / 308 untracked**。过滤PowerShell及常规.env路径的HEAD binary diff为**1,399,563字节**，SHA-256=`109f31a4fcedc5bb56f8012988afb3ef134d3c5c9271410dd7b39f2ef78962c2`；porcelain-v1/-z/全未跟踪状态摘要=`591d2238c1c91c5b1121a96d22109fd9a6606509c43966d07fea5d00ddd8389f`。HEAD/diff不涵盖未跟踪正文，不能只凭状态行数判断没变。

相对C4入场345个公共路径，**10变/335不变，另4个新增**；10个已有文件前像逐项匹配entry。实际source增量为6个已有路径＋4个新增，不把整树历史dirty归本次：

- 新`packages/contracts/schema/analysis-attempt-ledger-v1.schema.json`、`packages/contracts/src/analysis-attempt-ledger.mjs`、同名`.d.mts`及`tests/analysis/ledger-report-binding.test.ts`。
- 修改`packages/contracts/package.json`、`tools/analysis/evaluation-report-contract.mjs`、`tools/build-provenance.mjs`、`tools/harness/rounds.json`及两个旧fixture测试`tests/platform/r1-regressions.test.ts`、`tests/storage/migration-text.test.ts`。
- 另4登记为status/round/plan/project-memory；旧审查、设计、Host财务桥、C2/C3、SDK/provider/依赖、SQL、golden和预算/时限未改。已核Gate、非B09轮次、B09在repairRound外字段及非F03任务保持。

| 绑定项 | SHA-256 |
| --- | --- |
| 当前source，274文件 | `6ea5fd91d1a4239486b04f1f57848e6901daf2e2bb613a8b44a5dca29d2f4669` |
| `services/host/dist/build-manifest.json` | `ca7fb28f626f0f49c354fc29d69ce6469bab8926998f53412d08201de776db8b` |
| 新Ledger生产schema | `40e851f8c1fd16d7e72c17d44c8eeee1543e9609b56ce37f78764b9552ea3336` |
| `packages/contracts/src/analysis-attempt-ledger.mjs` | `8eb3d635a9fe612acc67c66217cbec712dc0118dd306c8dbdc351bbd962726c3` |
| 同名`.d.mts` | `5c4c92bc8f20993c8e55a9ca0eaec60fac802d9183b542c4340c8892dc51fe7b` |
| `tools/analysis/evaluation-report-contract.mjs` | `655bda7a5855abd496fa6ab92317c49d74bb73c6d6b72f3eee9814f77bcd23fe` |
| `tests/analysis/ledger-report-binding.test.ts` | `4edc064bf49c551cae58bbd0bed95be136fa7dc4110f8c4baa7d2b5294e78361` |
| C4 `review-fingerprints.json` | `2118d68f79b0a08240400134bb032b4a7920e8c04e66ea9ad7a69f8c4bbf4370` |
| C4 `regression-summary.json` | `64a6df8001af22ce038e40f6dec9c105c4635ffa1f79da9ea10a3652e1d1d06f` |
| C4 `formal-current-summary.json` | `025624cf21bcf0a76e6a9298844e4fc4bc9aef481862b9c104f88ed9fd4856c7` |

独立枚举当前源目录后重算274文件map/指纹，并逐项核**274 source＋1648 compiler inputs＋142 outputs＝2064映射**；25 targets/136阶段artifact/136正式artifact/24原生artifact均匹配。原1648 compiler inputs和139旧outputs未变，新3个required契约资源进入输出绑定；这不许可跨整源复用旧GREEN。上述是摘要映射数，不是互不重叠文件数或执行证明。

上一R11行政同步根`20261116T223855Z-r11-limited-acceptance-sync/`的sync摘要`ee858fdd84888644480969a530a30a92bfd5b61f2052d6d0fd945271fa47d8f6`及19份artifact保持；C3的102阶段/136正式/16原生原件亦全匹配。轮次§4起、计划原F01执行记录起的历史正文前缀保留。追加前R1–R11全文**190171字节/hash `2d931fdb4f3a61f1ba00ba80e44721a0be1ee006a089dd201a752df0bd573326`**不变，本节仅追加；报告本来未跟踪，因此追加后Git diff/porcelain可能不变，必须另核旧前缀和正文hash。

### R12.2 新发现：B09-FIX-2-R12-01 / P2

**标题：为无结束时间的attempt补齐case操作结束上界。**

- **位置：** `tools/analysis/evaluation-report-contract.mjs:172–173`，`compareLedgerFiles`中的时间绑定。相邻允许路径为`packages/contracts/src/analysis-attempt-ledger.mjs:189–205`；现有测试构造可复用`tests/analysis/ledger-report-binding.test.ts:475`的`failedLast()`以及`:117–125`的`seal/check`。
- **触发条件：** 显式`scope=storage`并提供完整、hash正确的`ledgerFiles`；某failed case的最后一条记录为`running/unknown`、`endedAtMs=null`，`startedAtMs`晚于该case的`operationsEndedAt`，但仍早于Ledger的`deadlineAtMs`。保留完整usage=null、原knownSubtotal/reservations、attemptRefs和receiptDigest=null，不需要伪造known消费或放宽文件hash。
- **实际缺口（静态路径推导，未执行复现）：** 当前只检查`startedAtMs >= case.startedAt`和**非null时**的`endedAtMs <= case.operationsEndedAt`。共同Ledger验证允许最后一条running记录的结束时间为null，且只在自身范围核开始时间/最早截止。两层组合后，没有任何检查拒绝上述“case操作已结束以后才开始”的记录，最终仍返回`storage_validated / ledgerMetadataValidated=true`。终态记录通常会被结束时间检查间接挡住，所以现有终态/重叠/截止用例未覆盖此null分支。
- **影响/评级边界：** C4已经承诺所供Ledger与report的时间一致性，却能给矛盾声明出具一致性结果；该接收侧在进入后续生产写端前须修，故P2。`successAdmission/artifactsVerified/hostLedgerVerified`仍false，正式v2仍前置拒绝；**不声称已绕过正式准入、真实Host期限、实际多付费用或造成数据损坏**。也不把此finding与任一SDK超时合并。

可交原实现会话的最小负例（使用本次既有测试helper；以下只是建议测试文本，不是审查执行所得RED）：

```ts
const f = failedLast();
const c = f.r.cases[0];
const a = f.ledgers[0].attempts[0];
Object.assign(a, {
  execution: 'running',
  endedAtMs: null,
  startedAtMs: Date.parse(c.operationsEndedAt) + 1,
});
seal(f, 0); // 更新精确Ledger文本及两处原字节hash，不制造hash失配
expect(() => check(f)).toThrowError('B09_EVAL_LEDGER_INVALID');
```

该既有fixture中case开始为`00:00:01.000Z`、操作结束为`00:00:04.000Z`，Ledger截止为`00:00:46.000Z`；变异开始`00:00:04.001Z`仍满足共同Ledger的截止条件。其余合法失败结构、unknown全量、预留、摘要/身份及两case覆盖不动，因此拒绝应来自**新增时间绑定**而不是其他守卫。把开始时间移至整个报告endedAt之后但仍早于该Ledger截止也可沿同一遗漏路径；这不是另一个finding。

**最小修复：** 在报告绑定层，对每个非null `startedAtMs`独立要求`case.startedAt <= startedAtMs <= case.operationsEndedAt`，不能依赖endedAt非null间接证明上界；保留原endedAt检查和Ledger严格`startedAtMs < deadlineAtMs`（到期等号拒绝）。无需修改旧SQL、扩大schema/预算或改SDK。不得为回避此分支一律丢弃无receipt/unknown记录、把running伪写completed、把unknown补零或抹除已知子集。

**验收条件：** 先在当前生产报告入口得到上述业务断言RED，再最小修复到GREEN；补结束上界+1及窗口内允许声明的配对控制，区分case结束边界与绝对deadline等号。保留原单/双attempt、失败/缺收据、known/unknown/精确零预留、原字节hash和present-invalid负例；修复后按新source/build补适用目标、原配置全源、共享检查及严格A受影响叶并冻结，不贴本次6ea5/ca7的旧GREEN。本审查不代修、未执行该负例、未登记实现完成或关闭。

### R12.3 其余已核静态行为及范围限制

以下是本目标已读代码/原件支持的范围说明，不构成绕过R12-01的C4接受：

1. **生产schema不是运行时读取设计稿。** 五定义闭包`attempt/attemptLedger/documentBinding/nullableDigest/usage`逐项与F02草案一致，运行时只读本包生产schema。共同safe snapshot拒proxy/accessor/toJSON/危险键、非法原型、循环、稀疏/额外数组属性及非有限值，保留深度16/节点8192/数组1000及8192/24576/49152字节选项；未增加正文持久化或提限。canonical递归按键排序、数组保序、无换行，直接输出字符串避免数字样键被JSON.stringify(object)重排。
2. **原文本与结构hash分开。** `readAnalysisAttemptLedger`限8192 UTF-8字节并检查字符串可无损编码，JSON解析后扫描解码同名键，拒普通/转义重复key；再做共同验证，返回原文本byteSha256。它不读取调用者路径或认证实际磁盘/Host来源；不得把调用者交来的文本核对升级为真实附件已验证。
3. **财务是声明检查，不是第二本账。** 连续index、ID/grant唯一、前一条必须known才可有下一条、not_started声明互斥、候选/报告摘要相容、known必须完整receipt摘要/usage及completed/exited声明、精确零预留、unknown不得带knownUsage、全体/子集/预留/见证求和均有守卫。观察请求大于knownUsage.requests拒绝，小于可以只是观察子集；不把witness当发票。费用求和容差不用于论文事实，预留和known互斥仍精确零；不从零预留反证known。not_started/workerExited/known字段只是被核声明，不证明实际派发、OS退出、SDK settled或grant余额。
4. **可选绑定不能present-invalid降级。** 提供own `ledgerFiles`后经安全快照、每个已进入case恰一份且无额外文件、原字节hash、report可见parent/policy/source/dataset/document/parse/PDF、全record与attemptRefs顺序/ID/index/receiptDigest以及usage/subtotal/精确reservations匹配；时间上界缺陷见R12-01。未提供仍原report-only。未认证report未提供的paper/harness/rules/config/budget可信源、实际grant、候选/ValidationReport/receipt/events内容，也未核事件转移轨迹。
5. **输出边界保持。** 有文件时新增`ledgerScope=supplied_ledger_bytes_and_report_consistency_only`、`grantsReportsReceiptsAndEventsVerified=false`；原`scope=report_structure_only`及`successAdmission/artifactsVerified/hostLedgerVerified=false`不变。实际`verifyAnalysisEvidence`/CLI仍以`B09_EVAL_V2_ADMISSION_NOT_IMPLEMENTED`先拒v2，旧v1严格单receipt未扩成双次。失败形状允许保存产品上界3条声明，不授权评测第三次。
6. **测试与资源是真入口但非全链。** 新87例直接import现有`validateAnalysisEvaluationReport`及共同契约，不复制验证算法或mock verifier判定；真实自有临时目录wx碰撞/原文本读回仅证明该文件I/O控制。主要Ledger/report为自造metadata，旧Host `accountingSnapshot()`只用于确认finance-bridge不能冒充domain Ledger；不等于新Host写端、真实SDK/SQLite报告生成、provider、系统凭据、App或当前包验收。两个旧fixture仅复制三份实际新required契约字节，原断言/名称/资源/时限未删；build-provenance没有降级required。

### R12.4 保存的业务RED、准备/fixture失败与当前回归

以下均为**实施方保存原件的只读核验，不是审查重跑**。已逐条核28份command、56份stdout/stderr摘要及16份测试报告原始assertion；signal/error均null不代表退出码全0。文件数、层级suite和断言数分开，以下target/analysis/full/九叶互有重叠，不相加。

| 原件（C4根） | 保存结果与身份/限制 |
| --- | --- |
| `ledger-binding-red-tests.json` | 44总/2过/42败，1文件，2层级suite失败，skip/todo0、exit1。42条均`AssertionError: expected [Function] to throw an error`，既有入口忽略ledgerFiles而没有拒绝；非缺import/export或setup。 |
| `ledger-binding-green-tests.json` | 104/104、2文件、4/4 suite、exit0；较早edb467e1源码，build仍旧12aaca56，不贴最终身份。 |
| `witness-cover-red-tests.json` | 45/44/1、1文件、exit1；真实入口对“观察3但known receipt声明2”未拒，随后加最小上界guard。 |
| `ledger-target-final-tests.json` | 283/283、9文件、25/25 suite；0c0cfeed源码，build仍旧12aaca56，最终fixture迁移之前。 |
| `full-source-final-tests.json` | **初次普通全源**3008/3000/8、92文件、288 suite中282过/6败，skip/todo0、exit1；0c0cfeed/8938f5e3。文件名final不表示它是当前最终GREEN。 |
| `fixture-migration-target-tests.json` | 353/353、11文件、32/32 suite、skip/todo0、exit0；最终6ea5源码，build尚8938，发生于最终repro前。 |
| `full-source-after-fixture-tests.json` | 最终6ea5/ca7，**3008/3008、92文件、288/288 suite、skip/todo0、exit0**；最终repro/noEmit之后的原配置普通全源。 |

**RED身份。** 初RED当时保留`red-test-snapshot.ts`及271-source map，270旧source逐项未变。独立由entry＋新测试前像重算为`e0ae8f0f7935ed5adf4c31c3a11f744016a103a8350d61e9545c5f95acd5343b`，与原command前后及原map相符；快照hash=`c2eb925596ec370ba363383e01767ac6c595e61b841d847f43312fcb50ac37b9`。初RED中标题提及无收据的缺文件例，实际用receipt-present fixture；缺收据正反控制是后来补充，不能倒称初RED已覆盖它。

witness RED的两变文件前像保留于`witness-red-snapshot/`。用当前274-source map换回这两文件及两个后续fixture迁移前像，独立重算`d47be3fd5057c626a7419e886fccfac2e78ced29552a208a5075da8c2bfb54dc`，与原command前后匹配；这是**事后完整map重建，不是当时完整快照或新执行**。没有恢复产品树/重跑脚本。原44＋新witness1之外的42例是后补控制，合计87，不虚构全部都有单独业务RED。

**准备/初次全源失败分栏。** 原`typecheck-target.stdout`为`TS2339: Property 'attemptAccounting' does not exist on type 'AnalysisBudget'`，新测试改用实际`accountingSnapshot`；exit2保留，不计业务RED。四次Prettier `--write`准备命令确实改变了source，不能说所有command前后都不变。

初普通全源8败中：6项r1-regressions为`Error: MISSING_BUILD_ENTRY`，1项migration-text为`AssertionError: MISSING_BUILD_ENTRY`；新增required后，两个隔离fixture遗漏了3份契约资源。真实diff只补资源复制，未删required/放宽断言，修复方向与缺口对应，但不是新产品业务RED。另一项catalog的`Error: Test timed out in 15000ms.`是独立SDK episode，不归因于fixture缺资源。原失败流及`mandatory-failure-observation.json`、迁移前像/计划保留；计划先限定只做fixture迁移及一次新源码普通必测/正式叶，无隔离catalog诊断或预热刷绿。

**最终执行顺序。** repro结束`2026-11-17T00:53:07.587Z`（原stdout：`Host build repeated with identical input/output hashes`），noEmit结束`00:53:18.403Z`；普通全源`00:53:26.670Z`—`00:57:27.173Z`，前后source/build均6ea5/ca7。原命令为核验Node运行`node_modules/vitest/vitest.mjs run --reporter=json --outputFile=.../full-source-after-fixture-tests.json`，无名称筛选、诊断config/setup/preload。根配置仍tests通配、原live显式排除、`passWithNoTests:false / forks / maxWorkers:1 / fileParallelism:false`及test/hook各15000ms，未提限或skip。

原2921个“文件路径＋fullName”多重集合全部保留，新增87全在新Ledger测试；初失败/最终3008集合相同。analysis **1682/46文件是3008子集**，不是另跑刷绿。全仓format及有限scan244 source/config/0 findings均exit0；有限扫描不是完整安全审计。当前最终全源原件SHA-256=`8b9e99a1ee52404b16a2246cb47ad09107df97cc89d604916f6c11bc811717da`，初失败原件SHA-256=`e12129f30c7dff2e4ff670528417c984566fcb8e4db8b8fc9461b69e1bc8516e`，历史失败没有被最终GREEN覆盖。

### R12.5 当前严格A九叶及三项SDK阻断

独立核九叶声明testFiles与实际原JSON文件集合一致、原result与stdout一致、**2574条申报输入hash**均匹配当前字节。移除九叶source各新增4路径及B09 testFiles新增1路径后，整个manifest与前像完全相同，normalized摘要=`705584fa457ad6f1df43382147eadbbda4af683a05afb58e3a15c8e49f37c8cb`；未删checks/postChecks、未减少旧必测、未新增FIX-2正式叶。

| 叶 | 本地通过/总数 | 文件 | 声明输入 | 正式结果 |
| --- | ---: | ---: | ---: | --- |
| B01 | 53/53 | 2 | 287 | passed，exit0 |
| B02 | 171/171 | 9 | 288 | blocked，windows-acceptance exit2 |
| B03 | 58/58 | 4 | 286 | passed，exit0 |
| B04 | 241/241 | 8 | 286 | blocked，public-doi-acceptance exit2 |
| B05 | 261/261 | 11 | 288 | blocked，parsing-comparison exit2 |
| B06 | 118/118 | 3 | 288 | passed，exit0 |
| B07 | 135/135 | 4 | 288 | passed，exit0 |
| B08 | 325/325 | 5 | 281 | blocked，live-provider-evidence exit2 |
| B09 | 1772/1772 | 51 | 282 | blocked，analysis-evaluation-evidence exit2 |

各叶build/types/format/secrets/build-repro/tests保存exit0、assertion及suite全过、skip/todo0；五post的reason均`ACCEPTANCE_EVIDENCE_REQUIRED`，不是warning，也不是九叶全部验收通过。B09原件目录为`artifacts/B09/win32-x64/verify-1794877722989-f3f96c3b-2d50-486b-a34e-8765c203309f/`。四叶passed不批准Gate，组件适用性/共享复用政策未启用，仍严格整源A。

**第三SDK风险不能被C4或当前GREEN消除。** `tests/agent/provider-contract.test.ts:149–164`的真实bundled catalog用例，在初0c0c/8938普通全源记录15000ms超时（原assertion duration约15537.4219ms）。它先await `modelsList`，之后才检查`networkRequests===0`；故障未返回至该断言，不能据标题/未执行断言宣布实际0请求、完整清理或正常退出。没有该故障的真实父子PID/profile/ready/cleanup捕获；旧analysis-worker canary/profile不能替它补证。当前最终正常catalog约745.993ms、connection-deadline约1204.8432ms、managed response_bytes约925.991ms passed，只是当前正常观察，不证明历史根因修复或同根。

已直接核24个新原生metadata：初全源8＋最终普通全源8＋正式B09 8；每组8种mode各一，均1个自造fixture请求、`MODEL_OUTPUT_LIMIT / workerExited=true`、phase seen/stored14/14、rejected/dropped0，文件3632–3756字节，hash及mtime落在对应保存命令区间，明确`notFormalAcceptanceOrReceipt`。这是时间/模式/原记录器对应关系，不冒称不可伪造执行身份或stdout直接evidenceRef回链。**它们不是catalog故障覆盖、24次新诊断、付费请求或账单。** 本阶段保存命令中没有新的SDK诊断实验；本审查也没有执行任何实验。

以下继续分列，不能无据合并、自闭或暗中接受残余风险：

- `B09_FIX2_CURRENT_CONNECTION_DEADLINE_REGRESSION`：needs_evidence / blocking，历史同例15000ms故障仍未证根因。
- `B09_FIX2_CURRENT_MANAGED_LIMITS_REGRESSION`：unresolved / blocking，历史4c07/eb受管worker异常期证据保持，正常限额结果不解释当时卡顿。
- `B09_FIX2_CURRENT_SDK_CATALOG_REGRESSION`：needs_evidence / blocking，新增执行风险，不是本R12新代码finding；rootCauseConfirmed/residualRiskAccepted/independentlyClosed均false。

后续诊断须另列具体假设、新信息、真实目标父子/故障期覆盖、次数/停止条件和所需授权；既有次数、正常canary和旧grant不能自动续用。若拟接受残余风险，须有权用户明确决定，本报告不授权。

### R12.6 旧结论、产品/平台边界及交回

R11仅原6797/12aaca56的C3/v1终态限定接受；R10-N01已按R11登记`review_confirmed_resolved / independentClosed=true / blocking=false`，本次核对保持。R5的R4-01、R8的R6-01及R10的C2限定范围不重开、不扩张，原R9 needs_evidence及所有失败按时点保留。R12-01是新C4输入一致性问题，不改写旧接受，也不借新finding恢复旧本地执行缺口。

**仍欠交：** Host领域Ledger生产写端和受信事件转移（8/24界）、实际ValidationReport内容/摘要接线、selected/result2/provenance、实际v2 collector/sealer全部进入/未开始case及全部attempt产出、真正1或2次正式成功准入和完整负例矩阵。C1结构、C2 receipt、C3终态和本C4读契约不能互相拼成整F03通过；F04/F05不越依赖。五外证、当前新包/适用Windows实证、最终声明/F08–F09–F11、其他S1–S7及F10新D2仍欠，旧R8-01/02、父R5/E01、F02-01等责任不删除。

本diff未改历史一卡四字段（标题/发表时间/作者/第一署名机构）、PDF/version/parse/block/page及同一完整quote支持数字/单位/条件、人工分类/notes/修订/旧Run与无模型历史读取；不是重新认证全部功能。Host仍唯一DB写入口，旧SQL/旧Run不重写，IPC/幂等/租约/取消/事务前活动复查及最早绝对截止等号拒绝不减。ACK、结构digest、receipt文件或cleanup声明不等于事实接受/SDK settled/发票；unknown不补0、退款或续权。

备份GC未由本切片实现/验收，仍须一致SQLite快照、先GC保护/固定不可变对象、manifest最后提交及新目录恢复；不复制活动db/WAL或覆盖活动库。DOI公网验证/已验地址固定/TLS/逐跳和用户内网备份保持不同信任域。凭据仍只用系统安全存储或明确memory，不进提示/argv/env/日志/库/备份；模型外发与备份无应用层端到端加密须如实说明。新契约没有授权论文正文/完整候选落盘或任意文件/网络/代码执行。

ADR003→002保持：干净/无预装Node Windows独立VM和小范围分发在V01/V02到期；B02/B13/G-B可用真实开发机包，但包内运行时、适用系统凭据跨进程读取/仅自建条目清理和单独授权不减。macOS/Debian原生延期不免代码和独审，未测标延期/预览，不能写passed；签名/三端Actions Release产物到发行阶段要求，构建不等于功能验证或发布许可。本次通用Node契约/Windows控制端保存测试不冒充三端原生实证、真实Flutter或新包验收。

**实际操作及交接：** 仅用已核验Node24.22.2（SHA-256 `1c331340fa6cac5e4294725959070a143fa0507195a78ad77eed7943f719aac9`）的内置文件/JSON/crypto及只读Git核数据；未导入/调用产品模块，未运行项目test/build/types/format/扫描、AJV、SDK、SQLite、collector/verifier或artifact执行脚本。本轮context-mode文件入口因工作区指向Orca安装目录而拒绝后已停止该通道，未改权限/配置；辅助只读汇总的语法/字符串转义错误不计产品RED或测试执行。未联网、读取/hash/copy Key及副本/Orca认证、操作系统凭据、安装依赖/改环境或Git写入。唯一仓库修改是追加本报告，保持R1–R11完整字节前缀。

交回原实现会话登记 **R12 `changes_requested`及R12-01/P2**，维持父B09 blocked / repair review / F03 in_progress；不要写C4 accepted或用宽泛“已审”字段覆盖完整阶段。先按R12-01补业务RED、最小时间绑定修复及新身份适用回归/冻结，再交未参与实现者复核；不必无故重开同一未变旧finding或重复索要已保存的6ea5本地执行。三SDK风险独立处理，修复本P2不关闭它们；后续完整F03及最终阶段继续按依赖交付。无新真实模型/DOI/system Key/probe/私文外发授权，F10须最终source/build/dataset/config、指定Key/两样本外发、绝对窗口与预算的新D2；旧grant/余额全闭、Key按约保留。本报告不批准Gate、B10/Flutter、Git、Agent、Actions/Release或公开发行。

## R13 — R12-01开始时间上界修复：限定接受（2026-11-17）

**本次限定结论：`accepted_limited_R12_01_fix`。** 在当前f523/8ac4目标上，确认 **`B09-FIX-2-R12-01 / 原P2：review_confirmed_resolved`**；独立开始时间上界已补齐，原null-ended/running绕过条件不再成立，配对控制及当前适用本地回归原件齐备。未发现本增量新增的有依据代码finding。可由原实现会话据本节登记该finding的`independentClosed=true / blocking=false`，本审查不代写status。

接受仅限**报告绑定的一条上界条件、12个新增控制及其当前保存回归证据**；不是Host领域写端、完整C1–C4/F03协议、正式1或2次准入、SDK残余风险、当前新包或整轮验收。R12对修前6ea5/ca7的`changes_requested`原文保持；本节只解除其R12-01，不把历史C4条目或全局“已审”字段扩成全部通过。累计仍 **`needs_evidence / blocked`**，父B09保持blocked，无Gate批准。

### R13.1 独立性、现行目标与实际增量

本会话此前仅承担R1–R12审查及报告写入，未参与本定点产品实现或测试追加；继续作为相对实施会话独立的审查上下文，不是十三位不同审查者，也不是实现会话仅切模型后的自审。可见环境：`PI_MODEL=gpt-6-astra`、`PI_PROVIDER=openai-codex`、session=`01a1de4b-4f3f-7748-b52f-90d5630c8697`。这些环境值不认证底层模型、订阅、人员或路由；未切模型、创建/委派Agent。

本轮先读ADR003→ADR002，再读AGENTS、status、实际轮次§25/计划及必要ADR013§5/§7、设计S4/S5。现行交接为`artifacts/B09/B09-FIX-2/20261117T024748Z-r12-case-time-bound/R12-fix-review-handoff.md`（目录下称R12修复根），不是旧6ea5的C4交付。入场status为`F03_C4_R12_01_case_time_bound_fixed_local_green_pending_independent_review`，parent blocked / repair review / F03 in_progress / liveAuthority=false；当前fix独审标记及finding关闭标记均false，未由实施者自闭。

入场`2026-11-17T04:17:46.428Z`与追加前`04:28:07.506Z`核对一致：HEAD=`419323634caa5a0141882bf9567b378fd05209ee`，main，index空，**29 tracked dirty / 308 untracked**。过滤PowerShell与常规.env路径的HEAD binary diff为**1,402,284字节**，SHA-256=`d37dec582a9079fa685cb7dfe0cbf42b772684ac571ac11e6f26d2da4e2eb32f`；porcelain-v1/-z/全未跟踪状态摘要仍`591d2238c1c91c5b1121a96d22109fd9a6606509c43966d07fea5d00ddd8389f`。状态条目/HEAD未变不代表正文未变，未跟踪源码已另核，不只看HEAD diff。

相对349个入场公共路径，**6变/343不变，无新增或删除公共源码路径**：

- 产品仅`tools/analysis/evaluation-report-contract.mjs`新增一条比较条件。
- `tests/analysis/ledger-report-binding.test.ts`仅追加helper/describe和12例，原**26812字节全文前缀**完整保留。
- 另4登记为status/round/plan/project-memory。生产与测试前像均与entry及R12目标匹配，真实`git diff --no-index`与正文已读；没有把整树历史dirty归为本补丁。

已独立枚举源目录并重算274-source map/指纹，逐项核**274 source＋1648 compiler inputs＋142 outputs＝2064映射**。21 targets/97阶段artifact/136正式artifact/16原生artifact写前全部匹配；compiler inputs及142个输出映射与入场原样相同，但source确实改变，不能据输出未变跨整源继承旧GREEN。

| 绑定项 | SHA-256 |
| --- | --- |
| 当前source，274文件 | `f523fa110d03e2309ac61be3cfa4dfb399bbd0c977023d077dac623c0ccaae26` |
| `services/host/dist/build-manifest.json` | `8ac40bf9080f35dd97bbfa8c99a714fc2b8a4ae69878540269494248965cf3cd` |
| `tools/analysis/evaluation-report-contract.mjs` | `d5e3d5a94aba14cf222c210e9a583884cad5da9b1d2449d776ed6dfe7f0af947` |
| `tests/analysis/ledger-report-binding.test.ts` | `7165b40da6070f47fff3df37d54ea0ff7293e7be95895280999e3d60808914eb` |
| 修复根 `review-fingerprints.json` | `6cabe9bddb0b731eb9a8d654312e13af82cba2e2fd275d6918194ef3f06515a2` |
| 修复根 `regression-summary.json` | `960faabc2904075f40e4be0e576615754cdc9c2602caa966ae8e5bd2dcdafa8e` |
| 修复根 `formal-current-summary.json` | `0b58adb56e6027b9919d21cd2bdb83160ba1ca3c509cbb00cfee86e33928515d` |
| 修复根 `red-preparation-snapshot.json` | `fad61e1038732e2cfb8c41b0800ba95881ca046d16848f26d343e0504d44ea9d` |

旧C4根`20261117T001859Z-f03-domain-ledger-contract/`的冻结摘要`2118d68f79b0a08240400134bb032b4a7920e8c04e66ea9ad7a69f8c4bbf4370`及136阶段/136正式/24原生原件均保持，包含旧业务RED、TS准备错误、资源fixture失败/迁移和catalog超时。轮次§4起、计划原F01执行记录起的历史正文前缀保留；Gate、非B09轮次、B09除repairRound和新增R12-01登记外的字段、全部旧finding及非F03任务保持。没有自批Gate或扩张旧接受。

追加前R1–R12报告**215388字节/hash `ed837548568e6d55adbd4275399ba963b2843995950176adaa6ec8819dec314e`**未变，其中R1–R11前190171字节/hash2d931fdb…保持。本节仅追加，旧全文hash今后适用于保留前缀；报告本来未跟踪，追加后Git状态/diff可以不变，不能拿它们替代旧前缀核验。

### R13.2 R12-01逐项复核与解决范围

**原位置/条件：** `tools/analysis/evaluation-report-contract.mjs`的`compareLedgerFiles`只核开始下界和非null结束时间的上界。共同Ledger允许最后一条`running / unknown / endedAtMs=null`，因此case-end+1或report-ended+1（仍早于Ledger截止）的开始时间可被标为一致；原P2不涉及实际Host超额付费或SDK根因。

**当前最小修复位置：`tools/analysis/evaluation-report-contract.mjs:173`。** 新增：

```js
(a.startedAtMs !== null && a.startedAtMs > time(c.operationsEndedAt)) ||
```

实际代码保留前一条开始下界与后一条结束上界，调用前已完成case时间的有限/ISO/顺序验证；`readAnalysisAttemptLedger`仍先核非null开始时间为合法整数。所有非null开始时间独立受`case.startedAt <= startedAtMs <= case.operationsEndedAt`约束，不再依赖endedAt是否存在。旧R12构造现在会在这条分支拒绝为`B09_EVAL_LEDGER_INVALID`；这是静态逻辑与保存的真实入口执行证据共同支持的结论，不是审查者另行复现。

**等号含义分开：** case操作结束是观察窗口边界，允许同一毫秒；共同Ledger的`startedAtMs >= deadlineAtMs`拒绝仍在原`:191–202`范围内，未改成到期等号可用。未改schema、共同Ledger、Host预算、最早截止、时钟、SDK或任何数值限额。对`not_started`的null开始声明仍按原契约处理；未删除unknown/无receipt/running记录、伪写completed、补零消费或抹去已知子集/预留。

**新增测试：`tests/analysis/ledger-report-binding.test.ts:840–956`。** 已读全部追加正文及相邻`failedLast/seal/check`真实入口链：

- 单/双attempt各覆盖case-end+1和report-ended+1，共4个拒绝例。重封精确Ledger文本和两处hash；共同Ledger自身仍合法，无Ledger字节的旧storage范围也保持原义，排除了错hash/错身份造成“假负例”。没有复制算法、AST/eval或mock verifier返回。
- 单/双attempt在case-end等号、前1ms，共4个允许例；另外保留case-start下界1例、Ledger deadline前1ms/等号2例、未提供Ledger文本1例，共8个配对控制。deadline控制真正延后case窗口和下一case的时间/摘要，避免在到达deadline守卫前先因case窗口不合而拒绝。
- 等号/窗口内控制保持`running/end=null/unknown/receiptDigest=null/knownUsage=null`、完整usage仍null，单/双情形的knownSubtotal和全部attemptRefs不丢；输入未被验证器改写。输出仍`successAdmission=false`，未提供Ledger时不制造`ledgerMetadataValidated`。

因此本次最小修复和R12要求相符，**R12-01在此限定范围`review_confirmed_resolved`**，没有新增finding。共同读契约仍只认证所供声明/字节一致性，不认证Host来源、真实grant、候选/ValidationReport/receipt/events内容、事件历史、dispatch/OS退出或SDK settled；正式v2前置拒绝、旧v1严格单receipt及所有非准入旗标保持。本结论不把未交的领域写端/正式准入补成已完成。

### R13.3 保存的RED→GREEN与当前普通全源

以下均为**实施方保存原件的只读核验，审查者未运行项目测试**。已核19份command/38份stdout与stderr摘要、12份原始测试报告的逐断言/文件/suite计数；无signal/error不等于exit全0。只有本业务RED exit1和五外证exit2为非0，没有以setup、跳过、零用例或隐藏hook失败充GREEN。另存的行政`freeze-execution`为exit0，stdout/stderr/manifest摘要匹配，明确不计这19条产品检查或业务RED。

| 原件（修复根） | 保存结果及适用身份 |
| --- | --- |
| `r12-time-bound-red-tests.json` | **99总/95过/4败**、1文件、5层级suite中3过/2败、skip/todo0、exit1；08ba1a7f源码，build仍旧ca7。4败均为`AssertionError: expected [Function] to throw an error`，对应单/双case-end+1与report-ended+1；原87和新增8个配对控制均已过。 |
| `r12-time-bound-target-tests.json` | **365/365**、11文件、33/33 suite、skip/todo0、exit0；当前f523源码，build当时仍ca7，发生于最终repro前。99个Ledger测试全部在此实际通过，不把365贴成最终build之后的执行。 |
| `full-source-final-tests.json` | 当前f523/8ac4，**3020/3020、92文件、289/289 suite、skip/todo0、exit0**；最终repro/noEmit之后的原配置普通全源。 |

RED原件hash=`4c5f4d1028be13b5b85e0e4f747994282b7226f222c64953ca5e0ae0ff0a3585`；最终目标hash=`64c75afdd554db0395fdb56f37497d9242fcbd034c7b6384c09eb287686e679f`；最终全源hash=`6732ae97b0ad480533a1016714d80f7608447b40c498245b9ffb5266be8f9c83`。

**同期RED身份。** `red-preparation-snapshot.json`记于`2026-11-17T02:53:20.759Z`，两文件mtime为`02:53:20.688Z / 02:53:20.728Z`，早于真实RED命令`02:53:27.679Z`。独立由entry只替换新增测试字节重算274-source map，得`08ba1a7f0b149434b10280cb0800dd1014129f6b1b47c79927e1d545e44500aa`，与保存完整map及原command前后相同；273个其他source未变，生产前像hash仍`655bda7a5855abd496fa6ab92317c49d74bb73c6d6b72f3eee9814f77bcd23fe`。测试快照与当前测试全文同hash7165b40d…，证明修复后未靠另改断言求绿。这是本阶段记录的RED前快照链，不是事后恢复产品/补跑或不可伪造的外部身份认证；R12报告内静态建议仍不倒记成审查执行。

**执行顺序。** 最终repro`02:57:31.816Z`—`02:58:01.634Z`，原stdout为`Host build repeated with identical input/output hashes`；noEmit结束`02:58:11.154Z`；普通全源`02:58:28.261Z`—`03:02:10.791Z`，前后f523/8ac4。原命令为核验Node运行`node_modules/vitest/vitest.mjs run --reporter=json --outputFile=.../full-source-final-tests.json`。命令和根配置没有新名称筛选、诊断config/setup/preload；执行器记录继承环境并前置核验Node目录，不把该记录当全部环境或平台身份认证。

根配置仍tests通配/原live显式排除、`passWithNoTests:false / forks / maxWorkers:1 / fileParallelism:false`，test/hook各15000ms。独立枚举默认应跑的92文件与原报告精确一致；旧3008个“路径＋fullName”多重集合全保留，新增12全在既有Ledger测试。analysis **1694/46文件是3020子集**，不是另外一次analysis或诊断运行；目标、全源和九叶互有重叠，不相加。全仓format、有限244 source/config文件扫描0 findings均保存exit0；有限扫描不是完整安全审计。

### R13.4 严格A九叶与旧证据适用性

`tools/harness/rounds.json`与入场字节相同，未新增叶、删必测、改checks/postChecks或放宽时限。九叶实际testFiles集合与原JSON一致，result与stdout一致，**2574条申报输入摘要**逐项匹配当前文件。源虽只改两路径，仍执行了严格整源A，不启动尚未独审生效的F07/F08复用政策。

| 叶 | 本地通过/总数 | 文件 | 声明输入 | 正式结果 |
| --- | ---: | ---: | ---: | --- |
| B01 | 53/53 | 2 | 287 | passed，exit0 |
| B02 | 171/171 | 9 | 288 | blocked，windows-acceptance exit2 |
| B03 | 58/58 | 4 | 286 | passed，exit0 |
| B04 | 241/241 | 8 | 286 | blocked，public-doi-acceptance exit2 |
| B05 | 261/261 | 11 | 288 | blocked，parsing-comparison exit2 |
| B06 | 118/118 | 3 | 288 | passed，exit0 |
| B07 | 135/135 | 4 | 288 | passed，exit0 |
| B08 | 325/325 | 5 | 281 | blocked，live-provider-evidence exit2 |
| B09 | 1784/1784 | 51 | 282 | blocked，analysis-evaluation-evidence exit2 |

各叶build/types/format/secrets/build-repro/tests实际原件为exit0，断言及suite全过、skip/todo0；五post均`ACCEPTANCE_EVIDENCE_REQUIRED`，不是warning或九叶验收全过。B09原件：`artifacts/B09/win32-x64/verify-1794885113786-3eaf43e6-db23-497e-988b-fb7e372e77be/`。四叶passed不批准Gate。R12已认可的旧6ea5/ca7的3008/九叶执行仍有效地描述旧目标，本次既没有倒写它们为未执行，也没有拿它们替代f523的新回归。

### R13.5 三SDK风险及尚未交付的范围

本次16份新原生metadata只属于普通全源8＋正式B09 8：每组8种mode各一，均1个自造fixture请求、`MODEL_OUTPUT_LIMIT / workerExited=true`、phase seen/stored14/14、rejected/dropped0，3632–3755字节，hash及mtime落在对应保存命令窗口，明确`notFormalAcceptanceOrReceipt`。归属依据保存的时间/模式/原记录器，不冒称stdout直接evidenceRef回链或不可伪造身份；它们不是16次新诊断、收费请求、财务receipt，更不是catalog或其他历史异常期覆盖。

当前普通全源中catalog约740.678ms、connection-deadline约884.3808ms、managed response_bytes约893.2242ms passed；只说明当前正常观察。新时间绑定不在SDK执行/取消/导入/清理路径内，也没有相关根因实证。以下继续各自blocking，不与本P2或彼此无据合并：

- `B09_FIX2_CURRENT_CONNECTION_DEADLINE_REGRESSION`：needs_evidence，历史同例15000ms卡顿根因未证。
- `B09_FIX2_CURRENT_MANAGED_LIMITS_REGRESSION`：unresolved，历史4c07/eb受管worker异常及证据限度保留。
- `B09_FIX2_CURRENT_SDK_CATALOG_REGRESSION`：needs_evidence，旧0c0c/8938的catalog超时未捕获真实故障父子PID/profile/ready/cleanup；未到达networkRequests断言不能据标题推实际0请求或正常退出，旧analysis canary不能替代。

三项rootCauseConfirmed均false，残余风险未接受；本次没有新增SDK诊断，正常GREEN不关闭它们。后续须另有具体假设、信息增益、真实目标/失败期覆盖、次数及停止条件和所需授权，不能自动续用旧诊断次数、预热/隔离刷绿、提时限/skip。残余风险决定须由有权用户明确作出，本节不代授权。

完整Host领域Ledger写端/受信事件转移（8/24界）、ValidationReport生产接线、selected/result2/provenance、实际report-v2全部已进入/未开始case和每attempt生成封存、正式1/2成功准入及全链负例矩阵仍欠。C1结构、C2 receipt、C3终态、C4读侧及本定点修复不能拼成整F03完成；F04/F05不越依赖。五外证、当前新包/适用Windows实证、最终声明/F08–F09–F11、其他S1–S7及F10最终身份新D2仍欠。R8-01/02、父R5/E01、F02-01等既存责任不删除，FIX-1仍terminated_without_acceptance。

### R13.6 产品/平台护栏与交接

本增量仅增加评测元数据一致性拒绝，不改变科学事实/论文数字比较。历史一卡四字段、发表时间不以导入时间替代、第一署名机构不猜测、PDF/version/parse/block/page和同一完整quote支持数字/单位/条件、人工分类/notes/修订/旧Run及无模型历史保护的相关源均未改；此处说明diff范围，不冒充重新实测全部产品功能。Host唯一DB写入口、SQL/不可变对象边界、IPC/幂等/租约/取消/事务前复查及最早截止等号拒绝不减。ACK、所供字节hash、cleanup声明不是Host接纳/SDK settled/账单，unknown不补零、退款或续权。

备份GC仍须一致SQLite快照、先保护/固定对象、manifest最后提交、新目录恢复，不复制活动db/WAL或覆盖活动库；该功能未由本切片实现/验收。DOI公网验证/固定已验地址/TLS/逐跳与内网备份不同信任域保持。凭据只用系统安全存储或明确memory，不进argv/env/提示/日志/库/备份；模型外发与备份无应用层端到端加密仍须披露。无新增正文/完整候选持久化、外发或任意文件/网络/代码权限。

ADR003→002保持：Windows干净/无预装Node独立VM及小范围分发在V01/V02到期，B02/B13/G-B可用真实开发机包，但包内runtime、适用系统凭据跨进程读取/仅自建清理及单独授权不免。macOS/Debian原生继续延期但代码/独审必需，未测明确延期/预览，不写passed；签名和三端Actions Release产物仅发行阶段到期，构建不等于功能验证或发布授权。通用Node时间比较及控制端保存测试不替代三端原生实测、Windows真实Flutter或当前包验收。

**本审查实际操作：** 使用已核验Node24.22.2，SHA-256=`1c331340fa6cac5e4294725959070a143fa0507195a78ad77eed7943f719aac9`，仅内置文件/JSON/crypto和只读Git核数据，读取必要源/证据文本；未导入/调用产品模块，未运行项目测试、build/types/format/扫描、AJV、SDK、SQLite、collector/verifier、capture/summarize/freeze等artifact脚本。此前context-mode工作区错配的拒绝通道本轮未重试，未改其权限/配置。未联网、读取/hash/copy Key及副本/Orca认证、操作系统凭据、安装依赖/修改环境、Git写入或创建Agent。唯一仓库写入是追加本报告并核旧前缀，未修改源码、测试、status或Gate。

**交回原实现会话：** 登记R13 `accepted_limited_R12_01_fix`及R12-01 `review_confirmed_resolved / independentClosed=true / blocking=false`，保留原P2与R12修前changes_requested历史，不因旧章节保留再称当前未修，也不把限定接受扩大为完整C4/F03/SDK/整轮通过。R5/R8/R10/R11及R10-N01旧限定处置保持。父B09继续blocked，按原依赖继续未完成F03和最终阶段；后续源再变须绑定新适用回归，不能复贴本次3020/8ac4。三SDK另行处理，F10仍需最终source/build/dataset/config、指定Key/两样本外发、绝对窗口与预算的新D2；旧grant/余额均关闭，Key按约保留。本报告不授权真实模型/DOI/system Key/probe/私文外发、B10/Flutter、Gate、Git、Actions/Release或公开发行。等待用户回原实现会话登记与后续处理。

## R14 — C5 Host领域生产器基础与当前catalog失败：需要证据（2026-11-17）

**结论：`needs_evidence`，累计`blocked`。当前C5没有获得限定接受。** 静态复核未发现本增量新增的有依据代码finding；但当前8d997020/adec9f6c的普通全源实际为**3071总/3070过/1败**，catalog用例15000ms再次超时，**当前严格A九叶均未执行**。局部416 GREEN、构建成功及文件hash相符不能补齐该缺口，亦不能接受三SDK风险、完整F03或整轮。父B09保持blocked，repair review / F03 in_progress，无Gate批准。

这次是既有catalog风险的**同名用例再次发生**，不是已证明相同根因；不另造重复代码finding或虚定严重性，也不假称已证与C5有关/无关。R13已关闭的R12-01及R11已关闭的R10-N01保持，旧R5/R8/R10/R11/R13各自限定接受不重开、不扩到当前C5。

### R14.1 审查身份、目标与冻结

本会话连续承担R1–R13审查及报告追加，未参与C5产品实现、新测试编写或实施运行；本轮仍是相对实现会话独立的只读审查，不是实现会话切模型后自审，也不是十四位不同审查者。可见`PI_MODEL=gpt-6-astra / PI_PROVIDER=openai-codex`，session=`01a1de4b-4f3f-7748-b52f-90d5630c8697`；仅记录环境声明，不认证底层模型、订阅、人员或路由。没有切模型或创建/委派Agent。

已先读ADR003→ADR002，再核AGENTS、status、round当前§27/计划F03及最新执行记录、ADR013§5/§7和设计S4/S5/S6、模型绑定。真实目标是`artifacts/B09/B09-FIX-2/20261117T054906Z-f03-host-domain-ledger-producer/`（下称C5根）的`C5-plan.md`、`C5-review-handoff.md`和冻结原件；不是R13原f523目标。status已如实登记`F03_C5_Host_domain_producer_needs_evidence_catalog_timeout_pending_independent_review`，当前独审接受标记false、liveAuthority=false；实施方未预建R14或自批通过。

入场`2026-11-17T07:03:59.215Z`，追加前复核`07:25:23.725Z`：main，HEAD=`419323634caa5a0141882bf9567b378fd05209ee`，index空，**29 tracked dirty / 309 untracked**。排除PowerShell及常规.env路径的HEAD binary diff为**1,413,800字节**，SHA-256=`b508b3d1a7c464047e8dc03bb72ca3c0246d214d861aa895ed7ccb2f97cc9380`；porcelain-v1/-z/全未跟踪状态摘要=`af4e3648eadfea78c35612d10f63dd5641e181e7a734b4540c4969a5494c8d65`。起始与写前身份一致，未将整树历史dirty视为本阶段补丁；HEAD/状态相同不能替代正文校验。

相对349个entry公共文件，**7变/342不变＋1新增**，无删除。两生产文件、Harness及4登记变化；唯一新增公共路径是`tests/analysis/domain-ledger-producer.test.ts`，其604行含末尾空行的全文已读，不只看git diff。已有路径真实`git diff --no-index`/前像及9份before快照均匹配entry；两生产文件全新增逻辑及必要财务/调用者上下文已读。

独立枚举源树重算**275-source**及指纹，与manifest精确相同。写前21 target/101阶段artifact/**0当前正式artifact**/8原生artifact全部匹配；**275 source＋1649 compiler inputs＋142 outputs＝2066映射**逐项核验。旧274-source中271保持，变更仅attempt-ledger、budget、rounds，另加新测试；compiler inputs为原两TS变更＋既有`analysis-attempt-ledger.d.mts`新纳入；输出仅这两Host模块的`.js/.d.ts`共4项变化。没有schema、SQL、SDK/provider、锁依赖、预算、golden、旧fixture或既有测试正文修改。

| 当前绑定项 | SHA-256 |
| --- | --- |
| source，275文件 | `8d997020ec5061dc2895d419955bb06b39d0e780e8b59cfe81a84bc4f62ac1de` |
| `services/host/dist/build-manifest.json` | `adec9f6c57fad2081eb16870dbc14a0056f06b02b73c50141b6ad90c4d650e2d` |
| `services/host/src/analysis/attempt-ledger.ts` | `9d020b317682630d1d413671dd7d53625cfe5ce0ff7656a4705ea11476930c62` |
| `services/host/src/analysis/budget.ts` | `1717c1a142fe1ad88039bde18677caaf0d4dd77ae5bd6fabd6b3a2fa0e4bbb0f` |
| `tests/analysis/domain-ledger-producer.test.ts` | `25b3e7fb69ec66864f45a4d44879974076ac98a3be913c4b1a8116c80a03b85b` |
| C5根 `review-fingerprints.json` | `ae306d5b3a406673a71f02c50ecea6670e7f0abe30248fb27fb15a25c83dae54` |
| C5根 `regression-summary.json` | `853c3f96d62d50a53533930d63c6da33aefe45f90db4035e4b0618ead3ad1894` |
| C5根 `formal-current-summary.json` | `9f31b092a3e250031ad3e17cb3e645c06ee9e3c7807b11dae7c935e841feaa21` |

以上为映射核验，不是2066次测试/独立文件数或构建执行证明。实际执行另核如下，不从hash相同推GREEN。

### R14.2 静态代码复核：同源投影成立，仍只是基础切片

**绑定与调用入口。** `budget.ts:65–86`的可选第三参数直达同一本`AttemptLedger`；旧两参数仍是finance bridge，未静默升级。`attempt-ledger.ts:359–453`先安全快照domain选项、拒未知字段/null/getter/proxy，再核四字段documentBinding与已有财务binding一致、规范化ModelConfig的provider/model/api及旧receipt配置摘要、新canonical配置摘要、实际规范化budget摘要；全部通过才安装binding/最早deadline/domainIdentity，拒绝时无半绑定。它核的是Host声明之间的一致性，不读取PDF/数据库或认证source/harness/schema/rules/dataset资源文件，更不授予模型权限。

共同快照返回null-prototype，原`validateModelConfig`要求普通对象且pricing保留枚举顺序。新代码只在共同安全检查之后取原own data描述和键序，用已克隆值重建普通对象，再走原配置验证；没有放宽原型、getter、proxy或未知字段，也没有把旧`JSON.stringify(validateModelConfig(...))`摘要改成canonical摘要。外部domain/config变异及输出快照变异不反写私有身份；identity不另存第二份金额。

**财务/收据。** `attempt-ledger.ts:578–594,639–662,749–796`在原receiptData安全快照后固定`JSON.stringify(r)+'\n'`文本及其UTF-8 hash；这是**新生成的安全快照文本**，不是网络原帧或调用者原JSON属性顺序。旧不带LF的`receiptFingerprint`不改名为原文件hash。文本≤24576字节；+LF超限时锁存领域失败，仍继续原Host结算，不擦known费用/已知子集/首因，也不以证据文件存在反推known。无receipt仍unknown/null；返回的字符串和新对象不能供调用者改写已保存文本，重复finish在无pending处拒绝，前次收据在续次unknown或领域输出失败后仍可独立取回。

领域快照直接读**同一私有records/totals**并过已有共同reader；完整账、knownSubtotal、reservations、witnesses没有另一套可写财务累加。没有receipt不补0，价格未知不伪造金额，不退款/续权。cleanup仅对原Host已known的结算投影exited；失败分支的`workerExited`诊断布尔不会被提升为OS退出证明。相邻`model-service.ts:676–701,776–792`仍是既有SDK settled/managed exit后的Host-only onReceipt边界，本切片没有增加OS探测或认证能力；合成receipt直调预算不证明该真实边界已经执行。

**有限观察与缺口。** `attempt-ledger.ts:699–748`的candidate观察只接受当前pending attempt，一次received，digest是64hex或null；跨attempt/重复/终态后观察拒绝。旧`receivedCandidate()`和legacyValidation不推成ACK、accepted/rejected或域报告；validationReportDigest仍null。`orchestrator.ts:96–113`实际仍只传两参数，未自动接入新domain观察/快照；因此不能把导出API可调用说成现有App/v2 worker全链已用它。

新增事件只含started/candidate_received/receipt_observed/execution_terminal类型，无时间戳、receipt/events内容双射或完整受信转移证明。8/24静态拒绝保护存在，不覆盖历史腾位置，原SDK64/128 phases不变；当前公共路径每attempt至多4种此类事件，测试的有限轨迹/数组克隆不冒充打满8/24后的溢出执行证据或完整ADR013生命周期矩阵。

**禁止继续grant的检查。** `attempt-ledger.ts:464–488`在同一canBegin内调用领域投影预检，领域表示错误会锁存并阻止后续grant，不再依赖消费者先读取快照。begin原活动性和两绝对截止的前后检查保留，等号拒绝；budget.finish仍先记账后check，不抹去已付消费。

共同firstFailure枚举尚不能表示财务侧所有旧码（如EACCES/ANALYSIS_USAGE_INVALID）。当前遇到这些情况会拒domain输出并保留原finance/独立收据，不能称完整失败报告闭环；这一限制已在C5计划/交接明确披露，没有静默重映射首因、放宽schema或宣称整F03交付。此处核实fail-closed实现及待交责任，**不是接受该缺口为最终产品状态，也不另造重复finding**。后续须在完整领域契约/生产接线中明确设计与补测。

静态未见本增量新增的有依据缺陷；这不代表当前代码限定接受，也不证明trusted ValidationReport、selected/result2/provenance、实际v2 collector/sealer/正式1或2次准入已完成。

### R14.3 原始执行、RED身份与负例覆盖

以下是**实施方保存结果的只读核验，不是审查者重跑**。核16 command/32 stdout-stderr流及8测试JSON，实际6个非0：初业务RED、两个实施中失败、TS准备错误、preflight RED、当前全源失败。各command signal/error为null不等于全部exit0；一条Prettier `--write`将d47425d2源码变成最终8d997020，不能声称所有命令前后源码不变。另存freeze-execution的exit0及两流/manifest摘要已核，只是行政封存，不充业务测试。

| 保存原件（C5根） | 真实结果与性质 |
| --- | --- |
| `domain-binding-red-tests.json` | **13总/1过/12败**，1文件，2层级suite均败，skip/todo0、exit1；12条均`AssertionError: expected [Function] to throw an error`，旧bind忽略第三参数，合法绑定控制已过。不存在新导出/import失败冒充业务RED。 |
| `domain-binding-green-tests.json`、`domain-binding-green-config-order-tests.json` | 各**13/12/1**，同一合法绑定控制抛`ANALYSIS_USAGE_INVALID`，exit1；是实施失败，不是两个新业务RED。共同快照null原型与旧配置检查不兼容；只改pricing顺序的那次尚未越过config原型检查，不能说已观察另一个运行期根因。 |
| `domain-binding-green-safe-config-tests.json` | **13/13**，1文件、2/2 suite，exit0；feb715c5源码/旧8ac4 build。原13具名控制保留。 |
| `domain-producer-controls-tests.json` | **93/93**，3文件、10/10 suite，exit0；当时新producer43＋旧ledger35＋budget15，为中间控制，不是最终全部51或另一次全源。 |
| `producer-preflight-red-tests.json` | **51/50/1**，1文件、3层级suite中1过/2败，skip/todo0、exit1；未先读domainSnapshot时，EACCES后canRepair仍true，实际`expected true to be false`。随后只在同一grant入口加预检，不以消费者行为兜底。 |
| `producer-target-tests.json` | **416/416**，12文件、36/36 suite，skip/todo0、exit0；8d997020源码、仍旧8ac4 build，最终repro前。旧365路径＋fullName多重集合全部保留＋51，不把去重名字数当断言数。 |
| `full-source-final-tests.json` | **3071/3070/1**，93文件、292层级suite中290过/2败，skip/todo0、exit1；当前8d997020/adec9f6c，最终repro/noEmit之后。唯一失败为下节catalog。 |

`producer-types-controls.stdout`真实14处`TS2532: Object is possibly 'undefined'`、exit2，是新测试非空标注准备错误，不能计为业务RED；修正后的当前noEmit均exit0。新增51不宣称每例都独立RED；有效初12个拒绝与后1个preflight拒绝有原断言失败，其他为配对/后补控制，两个中间合法控制失败也不改写成预期RED。

**同期快照核验。** 初RED前`red-preparation-snapshot.json`记录`06:04:29.772Z`，两生产前像及新测试在同毫秒附近落盘，命令始于`06:04:30.038Z`；274旧source全部未变。独立重算完整275-map得`66a584f142c33fb3809a74549b713c65195c603d2017b45dc4adab5ed693d5b6`，与保存map及command前后相同。preflight快照`06:18:24.206Z`早于命令`06:18:24.440Z`，三份当时源文件加其他不变/前像重算得`988892a8d6913798dd1d4428a02b0291abd4390d1380908b0b18a6d36cb6d438`，同样匹配。只读核字节，没有执行capture脚本、恢复旧产品或补跑；时间/摘要链不认证外部身份或不可伪造执行。

**新51例证据等级。** 调用实际AnalysisBudget→同一AttemptLedger及生产共同reader，未复制算法或mock verifier判定。覆盖错误/安全身份、普通原型/旧pricing键序、拒绝后可重新合法绑定、输出隔离、known→unknown/两份known、重复结算、2次评测/3次产品上限、当前candidate观察、诊断≠退出、旧v1隔离、24576文本/+LF边界、见证超receipt、截止等号先记账和无快照读取时禁止新grant。自造H/Q、时钟、receipt不是模型/账单/真实文档证据；临时目录使用真实wx/重复写拒绝及fs读回，但读回在**同一测试进程**，不是独立PID/SQLite/实际collector封存或正式v2准入。没有扩大golden接受集合。

### R14.4 当前必测失败及适用性缺口（非新代码finding）

**原件定位：** C5根`full-source-final-command.json`/两流/`full-source-final-tests.json`和`mandatory-failure-observation.json`；失败用例代码为`tests/agent/provider-contract.test.ts:149–164`。错误`Error: Test timed out in 15000ms.`，Vitest duration **15535.8417ms**。发生于当前普通全源，不是零用例/skip、准备失败或新producer断言失败。

实际双build repro`06:29:31.165Z`—`06:29:53.544Z`，stdout为`Host build repeated with identical input/output hashes`；noEmit结束`06:29:57.354Z`；原配置普通全源`06:29:57.600Z`—`06:34:13.470Z`，前后8d/adec。命令为核验Node运行`node_modules/vitest/vitest.mjs run --reporter=json --outputFile=.../full-source-final-tests.json`，没有名称筛选/诊断config/setup/preload；执行器继承环境并前置核验Node目录，不把这一声明认证为全部环境。原tests通配、live排除、forks/maxWorkers1/fileParallelism false及test/hook15000ms均未改。

独立枚举93个默认必测文件与JSON集合一致；旧**3020个具名多重集合全保留＋51**，新producer51均pass。analysis **1745/47全过只是3071子集**，不是另一轮独立analysis，也不能用它掩盖agent目录失败。目标/中间/全源重叠，不加总。全仓format和有限245文件扫描0 findings保存exit0；有限秘密模式扫描不是完整安全审计。

该用例先await实际`modelsList({provider:'anthropic',limit:2})`，再断言catalog来源/范围/SDK1.4.0及networkRequests0；超时未到这些断言，不能据标题推实际0网络、无认证、cleanup完成或正常退出。SDK/catalog测试/时限字节未改也**不证明C5与故障无关**，更不能确认为C5导致或与旧0c0c/8938同根。没有故障期父子PID/ready/请求数/profile/cleanup证据；本次不是稳定复现配方或根因复现。

**当前九叶没有执行。** `formal-current-summary.json`明确B01–B09 countsAvailable=false/counts=null/exit=null、0 formal命令/0当前正式artifact。Harness diff只增加九叶source各一次新测试及B09必测一次；移除这10个申报位置后与前像完全相同，归一JSON摘要=`b9ef771a34ba4b4e34103b4db49ae3c7b4e356a46e91705b93ffd89521c0ee39`。未删checks/postChecks/旧必测、未新建FIX-2正式叶或提时限。

保存失败后停止SDK隔离求绿、全源再跑和九叶；当前根虽有执行器脚本文本，不等于运行过它们。本次五项外证只是**仍欠义务**，不是五个新exit2。旧f523/8ac4的3020、B09 1784、2574申报输入仍作为旧时点原件保存，不能补当前275-source目标GREEN。严格整源A继续，F07/F08复用未启用。当前source的普通全源/受影响九叶/外证没有齐备，故既不能标passed，也不能给本C5限定接受。

| 关键执行证据 | SHA-256 |
| --- | --- |
| 初业务RED JSON | `7b49d60328870ad249cf69a51bb231f630b47dd7f3e1acd3e869ae8dc0a65fdd` |
| preflight RED JSON | `4d664b18ff5c1b2f3e855a9a047deaa5d7c97d718b3da5179e43cee197872754` |
| 最终416目标JSON | `b6fd26ca7115080563be8ab6afcfb3e4e003073068fed9da971ab14d3170fb2d` |
| 当前3071全源JSON | `0dd2344dc742cdab327774de3f8f920d91a358356ffc44cff2d1005ef8675f98` |
| 当前mandatory-failure-observation | `76ac4bbfd5e698aaa6f4a88a475c305fca2e1dbfdab3d561baa55d9a43a2517a` |

**最小后续处置不是猜代码修复：** 保存本失败和当前身份，按既有catalog风险追加本次发生；若需诊断，先明确新假设/信息增益、真实目标父子/失败期覆盖、次数/停止条件及所需授权。不得由审查会话直接重跑，也不以提时限、预热、skip或重试刷绿代替原因/风险处置。可确认的修复或后续证据须绑定届时source/build，再补适用原配置全源/严格A九叶；本段是缺口清单，不是新执行、凭据或诊断授权。

### R14.5 历史保留、三SDK与未完成任务

R13行政同步根`20261117T052357Z-r13-limited-acceptance-sync/`的20份artifact及sync摘要`fe64b743e307d4e5651af4da62ff38cf485e2eaa0b00a08985d0704b498afe85`匹配entry；R13原修复根的97阶段/136正式/16原生原件保持。R12-01和R10-N01当前均`review_confirmed_resolved / independentClosed=true / blocking=false`；旧finding集合、Gate、非B09轮次、B09除repairRound外字段及非F03任务不变。round§4起/plan原F01执行记录起历史前缀保持。未变的旧修复不重新制造RED/独审要求，但旧接受也不覆盖新C5。

C5新增8份managed-native只有本次普通全源其他限额用例的记录，8 mode各一、各1个自造fixture请求，`MODEL_OUTPUT_LIMIT / workerExited=true`，phase seen/stored14/14、rejected/dropped0、3632–3755字节；hash匹配且mtime均落全源命令窗口。明确notFormalAcceptanceOrReceipt，归属是保存时间/模式/原记录器关系，不是stdout直接回链、收费账单或catalog故障覆盖。没有新SDK诊断、canary/profile；普通其他用例的正常worker-close不能证明catalog那个worker正常退出。

继续分列：

- `B09_FIX2_CURRENT_CONNECTION_DEADLINE_REGRESSION`：needs_evidence / blocking；旧15000ms历史故障根因未证。
- `B09_FIX2_CURRENT_MANAGED_LIMITS_REGRESSION`：unresolved / blocking；旧4c07/eb异常期及采样局限保留。
- `B09_FIX2_CURRENT_SDK_CATALOG_REGRESSION`：needs_evidence / blocking；旧0c0c/8938与本次8d/adec同名失败分别保留，根因/相互因果及C5因果未证。

三项均未确认根因、未接受残余风险，不无据合并或因局部GREEN自闭；风险条目中带f523等旧source的正常观察只按那个源/时点理解。本审查不续旧诊断次数/授权，也不代用户接受风险。

完整Host领域失败表示/受信状态转移、可信ValidationReport/accepted-rejected/selected/result2/provenance、worker v2候选观察接线、实际report-v2全部进入/未开始case和全attempt生成封存、正式1/2准入及完整负例仍欠。当前只是同一财务账上的opt-in基础，不能把C1结构/C2 receipt/C3终态/C4读侧/C5基础拼成整F03通过。F04/F05不越依赖；五外证、当前新包及适用Windows实证、最终声明/F08–F09–F11、其他S1–S7、F10新D2和R8-01/02、父R5/E01、F02-01等责任继续保留。FIX-1终止不是passed。

### R14.6 产品/平台、安全边界与交回

未改历史一卡四字段（标题/发表时间/作者/第一署名机构）、发表时间不以导入时间替代、机构不猜测、PDF/version/parse/block/page及同一完整quote支持数字/单位/条件、人工分类/notes/修订/旧Run/无模型历史和重复导入保护的相关实现；这只是diff范围核对，不是重新认证所有产品功能。Host仍唯一DB写入口，无旧SQL/旧Run改写；IPC、幂等、租约、取消、事务前检查及最早绝对截止等号拒绝不减。收据digest、candidate received、cleanup声明或文件写成均不等于事实接受、SDK settled或财务发票，unknown不补0/退款/续权。

备份GC仍须一致SQLite快照、先保护/固定不可变对象、manifest最后提交、新目录恢复，不能复制活动db/WAL或覆盖活动库；未由本切片验收。DOI公网地址验证/固定已验地址/TLS/逐跳与用户内网备份保持不同信任域。凭据只用系统安全存储或明确memory，不进argv/env/提示/日志/库/备份；没有正文/完整候选新持久化或任意文件/网络/代码权限，外发及备份无应用层端到端加密仍须如实说明。

ADR003→002保持：干净/无预装Node Windows独立VM和小范围分发到V01/V02；B02/B13/G-B可用真实开发机包，但包内runtime、适用系统凭据跨进程读/仅自建条目清理及单独授权不免。macOS/Debian代码/独审仍必需，原生延期须标未测/预览，不改为passed；签名/三端Actions Release产物只在发行阶段到期。当前通用Node代码和Windows控制端保存测试不冒充另两端原生实证、Windows Flutter或新包验收；构建不等于功能验证或发布许可。

**实际操作与报告保全：** 辅助成功核验仅使用已核验Node24.22.2（SHA-256 `1c331340fa6cac5e4294725959070a143fa0507195a78ad77eed7943f719aac9`）的内置文件/JSON/crypto和只读Git，未导入/调用产品模块。一次辅助版本查询路径笔误exit127、一次inline括号语法错误exit1及临时唯一名字计数的更正，仅为审查辅助读取/汇总问题，不计产品RED或项目测试；正确目标多重集365→416已另核。context-mode既有工作区错配通道未重试，未改权限。未执行项目test/build/types/format/扫描、AJV、SDK、SQLite、collector/verifier或capture/register/summarize/freeze脚本，未联网、读/hash/copy Key及副本/Orca认证、操作系统凭据、改依赖环境或Git写入。

唯一仓库写入为追加本节；追加前R1–R13 **234258字节/hash `b3fbfc6469a7ae2c53c4baeb74f358d61e541a35335fa1ffc66c7a7d5a5a8cca`**及R1–R12前215388字节/hash ed837548…完整。旧完整报告hash以后适用于保留前缀；报告未跟踪，Git状态/diff不变不能替代正文核验。未修改源码、测试、status或Gate。

**交回原实现会话登记R14 `needs_evidence`（8d997020/adec9f6c）及上述适用性缺口。** 本次没有新增代码finding/定点修复命令；不能把“已完成只读审查”写成当前C5 accepted、全F03/整轮passed或SDK风险接受。父B09继续blocked，旧R12-01/N01关闭和其他限定不重开；在原权限/依赖下处理三SDK和当前必测债务、完整F03及最终阶段，不自动越F04/F05、B10/Flutter或Gate。F10仍须绑定最终source/build/dataset/config、指定Key/两样本外发、绝对窗口和预算的新D2；旧grant/余额全闭，Key按约保留。无真实模型/DOI/system Key/probe/私文外发、Agent/模型切换、Git、Actions/Release或公开发行授权；等待用户回原实现会话处理。

## R15 — catalog捕获基础与正常路径证据复核（2026-11-17）

**本次新捕获执行器结论：`changes_requested`，新增P2 `B09-FIX-2-R15-01`。累计仍为 `needs_evidence / blocked`，未接受当前C5、完整F03或FIX-2。** 新问题位于artifact-only执行器的启动截止守卫，不是新增C5产品代码缺陷，也不是历史catalog超时的原因判定。两次保存执行均在所列窗口内，其正常捕获事实不因这个静态发现而改写为失败；但不能接受当前执行器已完整落实“不在截止时刻及以后新启动”的边界。

本节只审新捕获代码、原件及登记适用性，没有重跑测试/诊断。未变8d997020/adec9f6c的R14结论保持：普通全源3071/3070/1、当前严格A九叶未执行；新catalog选定单例1过/65未选择不能替代。三SDK风险仍分别blocking；R13原R12-01、R11 R10-N01及其他旧限定关闭不重开、不扩大。

### R15.1 身份、目标及实际变更范围

本会话连续承担R1–R15审查，未参与本次捕获helpers、产品或测试实现；不是十五位审查者，也不是实现会话切模型后的自审。可见环境为`PI_MODEL=gpt-6-astra`、`PI_PROVIDER=openai-codex`、`PI_SESSION_ID=01a1de4b-4f3f-7748-b52f-90d5630c8697`；只记录可见值，不认证底层模型、路由、人员或订阅，未切模型/委派Agent，不重复索取00已人工放行的身份材料。

按ADR003→ADR002、AGENTS、status、FIX-2轮次/计划/设计及model-bindings核定范围。当前交付为轮次§29及`20261117T100757Z-catalog-managed-capture`，不是重新交付一份C5产品修复。status仍父B09=`blocked`、repair=`review`、F03=`in_progress`、`liveAuthority=false`，F04/F05依赖未解除。本节写前状态phase为`F03_C5_catalog_capture_control_verified_no_reproduction_R14_needs_evidence`；审查者不代改它。

- 入场记录时间`2026-11-17T10:52:50.138Z`，写前复核`11:20:43.376Z`；HEAD均为`419323634caa5a0141882bf9567b378fd05209ee`，main、index空，29项tracked dirty/309项untracked。porcelain-v1/-z/全部未跟踪状态摘要为`af4e3648eadfea78c35612d10f63dd5641e181e7a734b4540c4969a5494c8d65`。
- 使用无ext-diff/textconv的HEAD binary公开diff，排除PowerShell及常规.env路径：**1420778字节**，SHA-256 **`98a6b2c2037e0a938cea49040d0bdb7a8671d599de4eeb07f1e1160988ef9645`**，与新包`finalHeadDiff`一致。它不包括未跟踪正文，未把历史整树dirty归为本次补丁，也未读取/hash/copy Key及副本。
- 对R14登记入场保存的350项公共文件逐项比对：**4变/346不变，无新增或删除公共文件**。变化仅`docs/harness/status.json`、`docs/harness/rounds/B09-FIX-2.md`、`docs/plans/2026-11-15-b09-fix-2.md`、`docs/harness/project-memory.md`，包含R14行政同步及本次诊断登记。新artifact目录另审，不能从Git状态名称相同推出正文或artifact不变。
- 两阶段各5份before均匹配相应前像；读了当前三份Markdown真实diff，并逐字段核status变化。当前诊断登记没有改变repairRound之外的状态/Gate/其他轮次、非F03任务、原C5实现记录、R14独审、当前必测记录或原两SDK风险；旧catalog风险只新增`latestNormalCapture`，旧诊断完整移入`previousBoundedDiagnosis`。R14行政同步的25份原件保持；当前该旧freeze的4个文档target变化有新前像承接，不宣称旧target全部仍相同。
- 独立枚举并重算当前**275 source文件**，与保存map逐项及顺序一致；**275 source＋1649 compiler inputs＋142 outputs＝2066**映射全匹配。当前新freeze的**23 target/56阶段artifact/0正式artifact**逐项匹配；15份capture是56阶段artifact的子集，不相加。13份新`.mjs/.ts`辅助代码（含config、setup、控制test及行政脚本）全文已读，但没有执行任何一份。原C5的101阶段/0正式/8原生原件仍原字节。

新目录简称 **E25**：`artifacts/B09/B09-FIX-2/20261117T100757Z-catalog-managed-capture/`。以下均为SHA-256：

| 绑定项 | 摘要 |
|---|---|
| 当前source（275） | `8d997020ec5061dc2895d419955bb06b39d0e780e8b59cfe81a84bc4f62ac1de` |
| `services/host/dist/build-manifest.json` | `adec9f6c57fad2081eb16870dbc14a0056f06b02b73c50141b6ad90c4d650e2d` |
| E25 `review-fingerprints.json` | `ef7d44ba36b301ee205d98a2999fecc917716f40bed598b6d897039d5725368a` |
| E25 `diagnostic-plan.json` | `44cabc710e5dd86b3e36ed0c4ff37c2b53d9c5f92c7a37812f4b08450c7dd3df` |
| E25 `diagnosis-summary.json` | `3c86ada16c9fd4258f8e94ffc32ea894945ea09c2e1eab5cb9a4cc6769c97c80` |
| E25 `run-diagnostic.mjs` | `7b57284f599a1571d2a7db4254b23e051b6bbc29255bdeec96c41331eab66a4f` |
| E25 `catalog-parent.setup.ts` | `1d47fd91970cd3a5720e89f9fcdb6ac2526795ac33f2cfa3810b357e19c93be9` |
| E25 `catalog-child-probe.mjs` | `56db544fef513439c81472aa7b422e1d32065dab47e832c7e2acdf6481da9300` |
| E25 `canary-tests.json` | `454c88b2e803a19da96be154c1482264bc801c186409a1e68a9901abc8f683fd` |
| E25 `catalog-tests.json` | `e3000c3cdf3facf0bdd129c648a88b7fc6c56a46ca9e737a0dd3693cda87f0f2` |
| E25 `canary-coverage.json` | `4d627492f4e82010a347e70f2aeacb88a5d58223525a4c4050615967919dfdfe` |
| E25 `catalog-coverage.json` | `b27c364025334ff3cbc95d14d45f3adf5b28d143251be82d71357b96509894a7` |

上述产品source/build不包含新artifact helpers，不能用2066项映射冒充helper执行字节也已同期固定。`diagnosis-summary.captureIdentityLimit`已经披露：8份执行/控制helper的hash在两次运行后封存，只有文件mtime早于执行、配置/命令引用等佐证，**没有同时pre-run helper hash manifest**。本审查核的是现存封存代码及保存数据的一致性，不把实现会话“运行后未改”的叙述或mtime升级为独立认证的当时执行字节。R14同步披露的Prettier CLI历史单文件pin不足也不被新捕获补齐。

### R15.2 新发现：启动截止检查早于异步预检，跨窗仍可派发

**`B09-FIX-2-R15-01` — P2，要求修正新诊断执行器的最后启动检查。**

- **位置：** `artifacts/B09/B09-FIX-2/20261117T100757Z-catalog-managed-capture/run-diagnostic.mjs:2`（本文件主体为一长行），`Date.now()`检查到`await sourceFingerprint(...)`、`startedAt`、`spawnSync(...)`的控制流；相邻`tools/runtime-common.mjs:77–102`确为包含逐文件异步读取的sourceFingerprint。`summarize-diagnosis.mjs:2`、`freeze-review.mjs:2`的事后时间检查不能防止已经发生的启动。
- **契约：** 本目录`diagnostic-plan.json.noNewStartsAtOrAfter`要求到期及等号不再启动新诊断；截止是`2026-11-17T10:46:40.005Z`。这是本次离线诊断自己的停止界，不是F10/D2或真实API调用授权。
- **实际代码路径：** 只有一次`Date.now()`截止判定，位于`await sourceFingerprint(process.cwd())`之前。源码/构建一致性核验完成后才取新的`startedAt`、写`*-started.json`并直接`spawnSync` Vitest，没有再次检查该截止。异步文件核验或其后的同步I/O若跨过截止，原检查为真通过而实际启动已到期；source/build仍完全一致并不能阻断这个路径。

关键顺序摘录（仅展示，未运行/改写原脚本）：

```js
if (Date.now() >= Date.parse(plan.noNewStartsAtOrAfter))
  throw Error('NEW_DIAGNOSTIC_WINDOW_EXPIRED');
// canary gate ...
const source = await sourceFingerprint(process.cwd());
// source/build equality checks ...
const startedAt = new Date().toISOString();
writeFileSync(/* one-shot started marker */);
const r = spawnSync(process.execPath, args, /* ... */);
```

**可复现条件/预期（静态推导，审查者未执行）：** 在新的受控执行器测试中，让时钟在第一次检查时为截止前1ms，并挂起源码核验；核验返回相同map时把时钟推进到截止等号或之后。当前路径仍会调用派发函数，甚至保存一个已到期的startedAt；正确行为必须是不派发。用注入时钟、延迟核验及spawn替身即可检验，不需要等真实时间、加载SDK、开SQLite或调用网络。只测“脚本入口就已过期”不能覆盖这一跨异步边界。

**最小修正：** 在新版本中保留早期预检，完成所有可能阻塞/异步的身份和canary核验后，于真正spawn前再次读取时间并拒绝`now >= noNewStartsAtOrAfter`；若写once marker也可能跨窗，写后、派发前仍需最后检查。失败不自动重试或返还/重建slot。补截止前允许、异步跨到等号/之后拒绝且spawn次数为0的成对控制；区分这些执行器控制负例与SDK/产品业务RED。不要修改已封存E25脚本/原件来让旧hash“继承修正”，以新版本及新前像交付。

**影响限定：** 这是当前封存helper代码的可达停止界缺口，不声称本次实际越窗、发生真实外发、泄露凭据或有收费调用。下节两次保存命令均远早于截止；其1过的原结果和数据保持。它也不能解释旧15000ms catalog、connection deadline或managed-limit异常。本轮没有运行到期负例，没有以正常canary/catalog通过冒充此边界已测。修正该工具不会自动解除C5必测债务或三SDK风险。

### R15.3 新捕获代码可确认的范围及限制

除R15-01外，本次范围内未新增有依据的代码finding；以下为对现存helpers和相关未变入口的静态核对，不是完整工具/产品验收：

1. **真实目标而非替代SDK：** `catalog-parent.setup.ts:4–5`委托原`node:child_process.spawn`，只对实际adapter/owned canary入口追加一个明确本地`--import`，保留原command/其他args/options，限制一个匹配child；包裹原`ModelService.prototype.modelsList`只标进入、返回/抛出。parent profiler在原fixture之前开始，不是拿Vitest协调器或其他SDK用例充当父进程。`catalog.config.ts:3`继承正式Vitest配置，只选择原provider-contract文件及artifact setup；run命令再按原catalog标题选一个用例。未改正式test/hook 15000ms、Host catalog watchdog 15000ms、500ms强杀grace或产品内存/SDK/provider预算。
2. **未把catalog等同分析会话：** 原用例`tests/agent/provider-contract.test.ts:149–164`先`await owned()`，再调用modelsList。`tests/library/fixtures.ts:80–91`及storage fixture创建/清理自有临时SQLite库，没有选入`parsed()`的论文导入流程。`ModelService`构造器为空、catalog路径不调用凭据broker；`services/host/src/models/model-service.ts:624–628`仍经真实worker，`services/agent-worker/src/pi-adapter.ts:1008`走catalog分支。`:81–112`的锁定SDK1.4.0、空credential接口、in-memory models store、`allowModelNetwork=false/refreshOnCreate=false`不变；无SDK预导入/预热替代结果。
3. **写入硬界现在在代码中：** parent `save`在每次wx前按metadata **131072**或profile **4194304**字节拒绝；child metadata默认131072，profile另在wx前检查4194304。不是旧E16 parent“实际文件恰小于128KiB、写时仅4MiB”的同一限制。两侧事件256、child pending8192/timer sample32及dropped/overflow/truncated记录可见，越界不自动截成完整证据；异常吞捕获的分支不能单凭函数返回证明落盘成功，必须以原件及coverage失败处理。当前只确认现存守卫及本次小文件在界内，没有新增打满限额/磁盘失败/任意强杀的动态负例证明。
4. **本地观察且有侵入性：** child使用builtin inspector Session、不开放TCP；module/async hooks及Undici channel只记有限类别/计数，未记录IPC正文、Key、完整环境或论文。profile仍含代码URL/函数信息，不能扩大捕获到未授权私人输入。hooks、profiler、同步wx和modelsList包装均可能改变时序；正常路径不排除原故障。
5. **阶段含义没有升级：** module load-end仅代表文本加载，不能当SDK求值或runtime-ready；`result`/disconnect不等实际OS退出。child在disconnect另存快照，正常等beforeExit停止profile，父侧独立观察close。13秒unref checkpoint不延长产品时限，但如果触发只封前段并标`notFullTailCoverage`；本次未触发。不能由本次数据保证迟启动、同步阻塞、IPC已断开后尾段或任意SIGKILL都能捕全。
6. **控制不是原故障：** canary只启动自有无SDK子进程，收到boot后主动发送abort，等待约500ms后SIGKILL；不是原15秒Vitest超时或真实SDK卡住。child在abort停止采样，后续等待强杀的约500ms不在其profile内。“profile重叠100%”只表示两个保存profile区间相交覆盖child profile，不是控制整个生命周期、更不是历史故障期100%覆盖。
7. **网络字段仍有限：** `listModelCatalog`的`networkRequests: 0`是原返回字段声明；通过它的断言不等价于系统级网络审计。child的Undici request-create事件0是另一有限观察，不覆盖所有网络协议。两者均不是发票、usage结算、provider实测或新的外发许可。

### R15.4 原执行、原件及独立重算（非审查者运行）

保存计划先于执行：entry/plan文件mtime为`10:16:40.007Z/.009Z`，计划内部窗为`10:16:40.005Z—10:46:40.005Z`。只列1次owned canary及控制合格后1次原catalog；canary coverage保存于`10:25:36.741Z`，早于catalog开始。`diagnosis-closed.json`在`10:29:50.588Z`声明两slot耗尽、remainingRuns=0；不是可续用剩余时间的grant。

两份原command、四个stdout/stderr摘要、两份测试JSON均核对；exit均0、signal/error null，前后source8d997020/build adec9f6c一致。以下计数逐assertion重算，不以摘要success布尔或suite数代替实际用例数：

| 原执行 | 命令窗口UTC | 用例结果 | 层级与范围 |
|---|---|---|---|
| `canary-command.json` | 10:25:34.908—10:25:36.548 | 1/1，failed/skip=0；duration630.6807ms | 1文件/1suite；自有无SDK控制，非业务RED |
| `catalog-command.json` | 10:26:05.843—10:26:09.753 | 总66，**仅1 passed、65 skipped/未选择**，failed=0；选定例duration约955.1076ms | 1文件；JSON报告5层级suite通过不表示66例执行/必测通过 |

原命令分别使用`--config E25/canary.config.ts`、`--config E25/catalog.config.ts --testNamePattern "lists a bounded page from the actual bundled SDK catalog without authentication/network"`和JSON reporter；不是无筛选普通回归。`canary-command.json`摘要为`835ee8f73719e4d3de3a61e4891c49fa62930b822f96637ea324b7876bcfa178`，`catalog-command.json`为`a2eec82f88d332e51e4907ee1c1f12fc0a6a0e37874fc72dc6c5c281c98c1f34`。

独立读取4份CPU profile、对应metadata/ready/close/kill及coverage重算PID、区间、node URL计数、sample引用和文件大小：

| 保存样本 | parent→child / child.ppid | parent profile | child profile / 两profile重叠 | SDK/adapter node条目 |
|---|---|---:|---:|---:|
| owned canary | 91772→80812 / 91772 | 626.520ms | 18.359ms / 18.359ms（100%） | 0 / 0 |
| 原catalog正常路径 | 93056→94764 / 93056 | 947.374ms | 772.708ms / 772.708ms（100%） | 361 / 4 |

- parent的spawn记录、child pid/ppid及ready互相对应，每组只有1次匹配spawn。catalog profile的adapter URL确为`file:///E:/Working/PDF-of-View/services/agent-worker/dist/pi-adapter.js`；361/4为profile中匹配URL的node条目数，不是361次请求、独立调用次数或完整账单。child的5/508个sample引用均能在各自node集合找到；profile头与metadata保存的起止值一致。
- canary原件显示abort快照到kill约**500.1049ms**、kill到close约**9.2635ms**；child capture/profile的mtime早于parent killWallMs，close.signal为SIGKILL，捕获reason为abort-message。只证明这条可响应事件循环的控制路径，不能补历史故障期的退出/清理事实。
- catalog child reason为before-exit，非predeadline partial；parent保存了实际close code0/signal null，随后原modelsList返回2项，再finally。该次code0退出和方法返回有原件支持，不推广到两次历史catalog故障或其他SDK异常。disconnect、beforeExit和close在报告中分开。
- 共**15个捕获文件＝11 metadata＋4 profiles**（canary8、catalog7）。最大metadata **4410字节**，最大profile **379196字节**；逐项hash/大小核对、mtime均在各自command窗内。两组parent/child profileError均null，event drop、async overflow和timer truncation均0。文件hash/mtime是本地一致性佐证，不是不可伪造的OS/执行身份认证。
- 只用同一parent的hrNs相减，重算ready→modelsList **27.5724ms**、进入→spawn **14.5486ms**、spawn→boot **88.7065ms**、boot→catalog-send **0.221ms**、send→result **734.4391ms**、result→观察close **34.5502ms**、close→modelsList返回 **2.3974ms**，与summary相同。第一段含fixture及观察器开销，send→result包括IPC和初始化/listing，不能改称某一纯SDK import耗时或故障根因。

`syntax-preflight.json`保留8条准备性exit0记录，不是8项产品测试、业务RED或同时helper hash清单。外层`freeze-execution.json`保存`10:39:17.108Z—10:39:18.845Z`的exit0及两流，流摘要和指向ef7d44ba…的manifest摘要已核；它是行政封存，不是第三次诊断、普通全源或正式叶执行。本审查没有运行该freeze、preflight、coverage/summarize或旧capture脚本。

### R15.5 当前证据缺口及责任不变

本次正常捕获新增了原catalog真实父子和阶段观察，不再只是另一managed-limit用例的profile；但**旧15秒异常未复现，没有故障期parent/child PID、ready、profile、请求数或cleanup的新原件，也没有确认根因/产品或SDK修复。** 不能将正常约955ms与旧15535.8417ms差异直接归因为预热、环境唯一问题、SDK import死锁或C5有关/无关。

- 当前普通原件仍为`20261117T054906Z-f03-host-domain-ledger-producer/full-source-final-tests.json`：**3071总/3070过/1败，93文件，292层级suite中290过/2败，未选择/skip为0**。独立重读断言确认唯一失败仍是原provider-contract catalog的`Test timed out in 15000ms`，duration **15535.8417ms**。保存的普通全源结果不因本次有筛选/有hook的正常诊断变成GREEN。
- 当前`formal-current-summary.json`九叶均`not_executed_after_current_full_source_sdk_failure`，countsAvailable=false、counts=null、actualCommandExit=null，**0 formal执行/0当前正式artifact**；不是零例通过或9次失败。B02/B04/B05/B08/B09五项外证仍欠，但本次没有五个新post exit2。旧f523/8ac4的3020、B09 1784及旧九叶保留为旧目标事实，不跨源贴到8d/adec。
- `B09_FIX2_CURRENT_CONNECTION_DEADLINE_REGRESSION`、`B09_FIX2_CURRENT_MANAGED_LIMITS_REGRESSION`、`B09_FIX2_CURRENT_SDK_CATALOG_REGRESSION`仍分别blocking，未确认同根、未接受残余风险。新R15-01单列为捕获执行器问题，不合并成第四个SDK根因，不重开原R4-01/R6-01/R10-N01/R12-01。
- 完整Host领域失败表示/受信转移、可信ValidationReport及accepted/rejected/selected/result2/provenance、worker/v2接线、实际report-v2所有case/attempt封存、正式1/2准入及全链负例仍欠。C1–C5分段成果不相加成整F03通过，F04/F05不越依赖。
- S1–S7、五外证、当前新包/适用Windows实证、最终声明/F08–F09–F11及F10新D2等仍未齐；既存R8-01/02、父R5/E01、F02-01责任保留。FIX-1的terminated_without_acceptance不是passed；严格整源A继续，未启用F07/F08复用或新的Gate豁免。

### R15.6 产品边界、报告保全与交回

本次未变产品/正式测试/全仓配置/SQL/schema/SDK/provider/依赖或预算，历史一卡四字段、发表时间不替换为导入时间、第一署名机构不猜测、PDF/version/parse/block/page及同一完整quote支持数字/单位/条件、人工修订/notes/分类/旧Run/无模型历史保护均没有被这次diff改动；这不是重新验收全部功能。Host仍唯一DB写入口，IPC/幂等/租约/取消/事务前复查及最早截止等号拒绝不减；candidate ACK、hash、文件存在、诊断result/close不自动等于事实接受、SDK完整结算或发票，unknown不补0/退款/续权。

备份仍要求一致SQLite快照、先GC保护/固定不可变对象、manifest最后提交和新目录恢复，不能复制活动db/WAL或覆盖活动库；当前捕获不验收备份GC。DOI公网地址验证/固定已验地址/TLS/逐跳与用户内网备份不同信任域；凭据仅系统安全存储或明确memory，禁止进argv/env/提示/日志/库/备份，外发及备份无应用层端到端加密须如实披露。新诊断本地inspector不等于授权外发profile或读取用户认证。

ADR003→002继续适用：干净Windows/无预装Node独立VM及小范围分发到V01/V02；当前可用真实开发机包，但包内runtime、适用系统凭据跨进程读/仅自建条目清理及单独授权不免。macOS/Debian代码/独审仍需、原生标延期/未测；不提前索取发行签名或三端Release产物，也不把通用Node控制端观察充当另两端原生、Windows Flutter、新包实测或公开发行许可。

**实际操作：** 仅使用read、核验Node24.22.2的内置文件/JSON/crypto等只读数据处理及只读Git；Node SHA-256为`1c331340fa6cac5e4294725959070a143fa0507195a78ad77eed7943f719aac9`，路径沿既有FIX-1配套包，仅作本地核验工具，不冒充当前新包。未导入产品模块或执行项目test/build/types/format/扫描、AJV、SDK、SQLite、collector/verifier或artifact执行器。入场context-mode读取因错误工作区边界被拒绝后即停用，未改权限/配置或反复尝试；被截断的入口阅读已用分段普通读取补齐，不计产品RED。无网络、Key及副本/Orca认证读取、系统凭据、环境安装、模型/Agent或Git写入操作。

本节唯一仓库写入是追加`docs/harness/reviews/B09-FIX-2.md`；追加前全文R1–R14 **257465字节/hash `db8e003ef8f908b082a6ddc3b8a5194be89d07b8856f4b167114dba50b00e6c1`**，R1–R13前234258字节/hash b3fbfc64…完整，历史结论/原件不改。旧全文hash此后适用于保留前缀；报告未跟踪，Git diff/status不变不能代替正文核验。未修改源码、测试、status、Gate或实施证据。

**交回原实现会话：**

1. 登记R15对新捕获执行器的`changes_requested`及P2 R15-01；C5仍R14 `needs_evidence`，父B09 blocked / repair review / F03 in_progress。不得把“数据一致、正常父子捕获已核”写成捕获工具全部边界/C5/整轮通过。
2. 在新版本处理最后spawn前的截止复查及受控成对负例，保留E25所有旧helpers/命令/失败历史/hash；补下一次执行前的helper/config/runner等精确依赖清单，不回填旧pre-run manifest。该修复可与真实SDK调用分开，不必为了修控制守卫重复正常catalog求绿。
3. 任何后续故障期诊断仍需新具体假设/信息增益、真实目标父子/覆盖、次数/停止界及所需授权；E25两slot及旧诊断均已关闭，本报告不续次数、不延长窗口、不授权重跑。获得可确认修复/新证据或有权风险决定后，再按届时source/build及原配置补全源、共享检查和严格A适用九叶，最终完整F03及外证/包/平台/独审齐备才可申请收束。

审查交付完成不等于测试通过；R15-01修复不等于原SDK异常修复，轮次通过不等于Gate批准。本节不授权F10真实模型/指定Key/两样本外发、DOI/system Key/probe、后轮/B10/Flutter、Git/Actions/Release或发行；旧grant/余额不续用，Key按约保留。等待用户交回原实现会话处理。

## R16 — R15-01执行器最后启动截止修复复审（2026-11-17）

**结论：`accepted_limited_R15_01_fix`。确认P2 `B09-FIX-2-R15-01`在本次新版本中得到限定解决，未新增有依据的代码finding。累计仍为 `needs_evidence / blocked`，当前C5未接受，父B09不通过，亦无Gate批准。** 本结论只适用于新`run-diagnostic-v2.mjs`的最终启动截止检查及所核受控回归，不把旧E25原脚本改判为安全，也不接受SDK根因/残余风险、完整诊断体系、F08或F03。

审查者没有运行测试、VM、诊断或任何artifact脚本。以下RED/GREEN均为实现会话保存的执行，核对了原流、前像、运行前依赖清单及当前代码，不能表述为“审查者测试通过”。本次修的是开发侧artifact执行器，不是source8d997020产品代码；不以新控制测试替代原3071/3070/1或当前九叶未执行。

### R16.1 独立性、目标与变更归属

本会话连续承担R1–R16只读审查，未参与相应产品/新helper/测试实现；不是十六位审查者，也不是实现会话仅切模型后的自审。可见`PI_MODEL=gpt-6-astra`、`PI_PROVIDER=openai-codex`、session `01a1de4b-4f3f-7748-b52f-90d5630c8697`；这些值不认证底层路由、人员、模型或订阅。未自行切模型、创建或委派Agent，不重新索取00已人工放行材料。

先完整读取ADR003→ADR002及AGENTS，核status、FIX-2轮次§30/当前计划和必要S4–S7/F07–F09边界。最新交付是：

`artifacts/B09/B09-FIX-2/20261117T115628Z-r15-launch-deadline-guard/`（下称 **E26**）。

入场`2026-11-17T12:52:40.258Z`，追加前核验`13:02:56.971Z`：HEAD **`419323634caa5a0141882bf9567b378fd05209ee`**、main、index空；29项tracked dirty/309项untracked。porcelain-v1/-z/全未跟踪状态摘要仍`af4e3648eadfea78c35612d10f63dd5641e181e7a734b4540c4969a5494c8d65`。排除PowerShell及常规.env路径的无ext-diff/textconv HEAD binary公开diff为 **1425701字节**，SHA-256 **`639a02e21603987925135773872272ba847fbcc07aafb6b7d8417915594cce22`**，与新freeze相符；该diff不包括未跟踪正文，未据此省略新artifact或把历史整树dirty归为本次修复。

核对结果：

- 350项公共基线经前像承接后，**4变/346不变，无公共新增/删除**；只变status、round、plan、project-memory四份登记。新artifact目录单独检查，10份`.mjs`源码全文已读，包括完整v2/VM/tests/控制入口及行政捕获、登记、汇总、冻结脚本；没有执行它们。
- 六份before对应四登记、完整R15报告、旧E25 runner，全部匹配前像。读取了旧runner到v2的真实diff、新测试全文、VM增量及三份Markdown真实diff；status结构核对表明repairRound外仅新增R15-01一项finding，其他旧findings、Gate、轮次及非F03任务不变。C5、三SDK、R14产品独审、R12-01和N01等既有限定保持；`latestIndependentCaptureReview=R15`与产品`latestIndependentCodeReview=R14`明确分域，并非把R15漏登记。
- 当前登记为`implemented_pending_independent_review / blocking=true / independentClosed=false`，未由实施者自闭；本节不代改status。父B09=`blocked`、repair=`review`、F03=`in_progress`、`liveAuthority=false`，F04/F05依赖未解除。
- 独立枚举重算275-source与保存map完全一致；**275 source＋1649 compiler inputs＋142 outputs＝2066**逐项匹配。新freeze **29 target/46阶段artifact/0正式artifact**全匹配；旧E25全部56原件保持，其中15capture为其子集。旧C5的101阶段/8原生原件也保持，不能将这些集合相加为新增执行数量。

以下SHA-256绑定本次接受范围；产品source不包含artifact helper，不能只用产品指纹代替后者：

| 项目 | SHA-256 |
|---|---|
| 未变source（275文件） | `8d997020ec5061dc2895d419955bb06b39d0e780e8b59cfe81a84bc4f62ac1de` |
| 未变`services/host/dist/build-manifest.json` | `adec9f6c57fad2081eb16870dbc14a0056f06b02b73c50141b6ad90c4d650e2d` |
| E26 `run-diagnostic-v2.mjs` | `0fa83ab68ad97d71a795ad1fc46361a6e5768b60ca567b11f456b1dd0a3a3a78` |
| E26 `controlled-vm.mjs` | `e4a1552f8e52c68ad74146ae776b37c1cb7da2db0f82e07dbbb82231ea8eea1a` |
| E26 `runner-deadline.test.mjs` | `903e1e45d376492117af086e53f249899e252e53643cba7e878b4d753e5f90a7` |
| E26 `run-controlled-tests.mjs` | `cb1b6fd719ea3bcb1f6a704100bb3b98718879c7220cefcb4cf34ee81b4831e9` |
| E26 `validation-summary.json` | `6e7eb36c4e188486a49c77ca3846309640d6b08889d25bdc9281b9f471f9bb01` |
| E26 `review-fingerprints.json` | `0c95ec27295112265165b45c21f68e38eca41cb1281e9fb9d3ad300022821a58` |
| 未修改E25旧`run-diagnostic.mjs`/本次RED基线 | `7b57284f599a1571d2a7db4254b23e051b6bbc29255bdeec96c41331eab66a4f` |

### R16.2 R15-01的修复判定

**原发现：** E25 runner只在异步sourceFingerprint之前检查截止；身份/构建读取或once marker写入跨到截止等号/之后时，仍可spawn。R15没有声称旧两次正常捕获实际越窗，也没有把此问题归为SDK超时原因。本次确认的是新版本修复，旧原件及R15 `changes_requested`历史不改。

**修复位置：** E26 `run-diagnostic-v2.mjs:12–18,19–32`，尤其`:26–32`。

1. `windowCheck()`要求安全整数时间，明确`now >= deadline`拒绝，早期预检仍保留；非法deadline、legacy/closed计划等前置拒绝可见。
2. `await sourceFingerprint`、构建核验、10项显式helper/config/runner依赖读取与hash检查、args/options准备及wx pre-run记录全部位于最终派发检查之前。
3. 在上述预检完成后复查，再wx写once marker；**marker之后重新`const dispatchAtMs=windowCheck()`，下一语句才是唯一`spawnSync(process.execPath,args,options)`**，二者之间没有新的await、文件读取/写入或参数准备。修复覆盖原发现遗漏的异步核验及marker自身跨窗，而不是只多测“入口已过期”。
4. marker后因截止拒绝，不删除、返还、重建slot或自动重试；已消耗标记在新调用入口先拒绝，即使受控时钟回退也不会再次派发。`reservedAt`与最后检查得到的`startedAt/dispatchAt`分开，不把预留成功冒充child启动或结算。
5. 保留固定canary/catalog任务，不接受任意命令；必须显式指定新capture目录、v2未关闭计划、固定标题及一各一次的限额，默认不指向E25。entry构建路径固定，Node身份和所列依赖先核。新pre-run记录标`notAuthorization=true`，不是从磁盘JSON自行生成用户授权。

**复现条件的对应控制：** 旧源在虚拟时间99通过首次检查，异步核验/build读/marker写将时钟推进到截止100或101，五例旧代码实际调用派发替身一次；新源同例要求0次并得到截止错误。前1ms允许、身份不符拒绝、已消耗slot拒绝的配对仍在。这与R15提出的最小修正和反例相符，足以确认该定点缺陷在0fa83ab6…新版本解决。

**限定：** 最后的用户态时钟读取与内核进程创建不是原子事务，不能宣称克服任意OS暂停、全局时钟变化或完整撤销/取消协议；本次也未验收一个通用实时授权执行器。10项显式依赖pin不是完整传递依赖/F07适用性政策。新的真实capture配置/端点/授权/完整父子捕获仍须按届时范围核定，不能用此结论恢复旧E25 slot或跨到真实模型/Key操作。

### R16.3 受控执行确实测了完整脚本，但不是SDK实证

`controlled-vm.mjs:3–5`从文件读取完整runner源，交`SourceTextModule`连接/求值，没有AST截取函数、Function重建算法或复制最终截止逻辑。SyntheticModule把被测脚本的fs/sourceFingerprint/child_process明确换成内存I/O、可推进时间的异步身份核验和spawn替身；其他已列Node builtin按明确接口提供，未知import拒绝。首次读取实际entry、Node二进制、build及脚本源属于测试准备；runner内部的写和被诊断child派发不落到真实FS/OS。

因此这里的mock是公开的边界控制，不冒充真实SDK或managed child。`realChildrenDispatched:0`字面字段本身不是证明；本审查还读了完整linker和spawn实现，核对实际被测代码只得到该替身。Node测试程序及其测试worker确实启动，外层wrapper实际写manifest/TAP/command原件；不能把“没有真实诊断子进程”写成“完全没有Node进程或文件写入”。

三个保存命令均使用核验Node24.22.2及：

`--experimental-vm-modules --test --test-reporter=tap --test-concurrency=1 --test-timeout=15000 E26/runner-deadline.test.mjs`

没有名字过滤或skip。原TAP按逐条ok/not ok、编号、名字多重集及尾部计数独立重算：

| 保存命令 | UTC开始—结束 | tests/pass/fail | 退出与层级 |
|---|---|---|---|
| `deadline-red-command.json` | 12:07:03.513—12:07:04.268 | **12/7/5** | exit1；5个ERR_ASSERTION，actual1/expected0的派发次数错误 |
| `deadline-green-command.json` | 12:10:01.254—12:10:01.993 | **12/12/0** | exit0，同12个名字、相同harness/test |
| `deadline-regression-command.json` | 12:14:15.859—12:14:17.092 | **24/24/0** | exit0，包含原12＋新12，不与前组相加 |

三次cancelled/skipped/todo均0，signal/error均null；TAP suites=0只是使用顶层Node test而无describe suite，**实际有12/24条执行，不是零用例通过**。五个RED分别是异步身份核验跨等号/之后、build读跨等号、marker写跨等号/之后；均为`testCodeFailure / ERR_ASSERTION / expected:0 / actual:1`，没有import/setup失败来充RED。它们是执行器行为RED，不是产品或SDK业务RED。

RED→首次GREEN期间harness和12例测试逐字节不变，只有新runner从旧源副本变为v2；从首次GREEN到24例回归，runner仍同0fa83ab6…，测试保留原2693字节完整前缀，新增12例；VM只新增helper/manifest读取推进时钟及同写集合上的重放能力，没有把最终守卫复制到harness代测。新增覆盖包括旧/closed/无效计划、catalog canary gate、依赖漂移、pin→marker→最后clock→派发的次序、消耗slot后时钟回退，以及manifest/helper读取跨窗的拒绝与允许配对。后补12例不倒记为最初独立RED。

原流SHA-256：RED stdout `3867863a76cda52630ac8e235cdc456d3e2928daec7fb10c14853c7ce76dca75`；GREEN stdout `3969f58ccca930d382cac8a3fae8c4513a98b41174e6e93ef4e66b95a74fb898`；回归stdout `aec8552aaa098b19fcd03c9e2efca5f139ef1e0426dae4b01f3443ef01a1e7e9`，均与command对应。**三份stderr均为空；ExperimentalWarning实际在TAP stdout注释中**。交接§3称“见原stderr”定位不准确，本节以原流纠正；这是非阻断的记录定位说明，不据此制造setup失败、代码finding或重跑要求。

### R16.4 运行前清单、事后源副本及冻结核对

每次控制运行的pre-run manifest固定7项文件的hash/字节数（runner、VM、测试、控制入口、旧E25 runner、package-lock、runtime-common），另绑Node身份、产品source/build及精确argv；3组共21项文件映射逐项对应其版本。wrapper是先同步wx保存清单，再取command.startedAt并spawn测试，未把本轮新控制又降为仅事后helper hash。

| 清单 | 保存capturedAt UTC | SHA-256 |
|---|---|---|
| `deadline-red-pre-run-manifest.json` | 12:07:03.452 | `d8c66a9f016447d623d0ccf845bb4495828b262cf8e986071d8b4763c772f759` |
| `deadline-green-pre-run-manifest.json` | 12:10:01.219 | `bbf1fa5a4661c6f8e5cab56e72f67501327906902c42609aeb1df470cd5c09b3` |
| `deadline-regression-pre-run-manifest.json` | 12:14:15.792 | `5a008a8facaaa0e99eee9a033b48b3b6f268157fdbbb1f59475a405c5fda7297` |

三份清单hash均与command引用匹配，args/Node/source/build一致。RED/首次GREEN各四份源副本分别约在12:08:33、12:11:19保存，晚于各自执行结束而早于后续阶段；它们与相应运行前hash匹配，不能改称副本也在运行前落盘。RED runner确与旧E25全文同7b57284f…；RED/GREEN的VM为c7469c49…、测试为5b3e7515…，新回归对应表中e4a1552f…/903e1e45…，最终runner与首次GREEN不变。

清单的capturedAt字段早于command.start；文件mtime在RED/GREEN分别约晚于startedAt 1/2ms，回归同毫秒，故不声称“所有mtime均早于开始”，也不单凭毫秒mtime推断事后补造。依据是所供wrapper的同步写序、实际清单/原命令摘要与对应源副本共同绑定；它们仍是本地证据，不升级为签名执行认证。旧E25仅post-run helper hash及旧Prettier CLI历史pin限制没有被回填修正。

`validation-summary.json`另保存4次Node `--check` exit0、空流/null signal/error；是四个辅助代码的语法检查，不是产品typecheck/build/SDK测试。外层freeze实际窗口`12:45:17.022Z—12:45:17.898Z`，exit0、两流及freeze脚本前后hash匹配，并指向0c95ec27…新manifest；只是行政封存，不当第四次控制测试或正式准入。当前没有E26 `diagnostic-plan.json`或实体`controlled-future-capture`目录：虚拟计划/目录只存在VM内，没有新的可用SDK窗口/slot。

### R16.5 未解除的当前必测及产品义务

本次没有产品/正式测试/全仓配置/SQL/schema/SDK/provider/预算/golden/依赖环境变化，没有新真实SDK、catalog、canary、SQLite、凭据、网络、包或普通必测执行。artifact控制证据不能补这些层级；不因source/build不变而把原失败改成GREEN。

- 当前8d997020/adec9f6c普通全源仍**3071/3070/1、93文件**，唯一catalog `Test timed out in 15000ms`、duration **15535.8417ms**。原C5全源和101阶段/8原生原件保持；analysis子集或新24控制不与它合并计数。
- 当前严格A的B01–B09仍未执行，counts/exit均null，0当前正式artifact。五项外证仍欠，不写成五个新exit2；旧f523/8ac4的3020/B09 1784等依旧只是旧目标历史。F07/F08复用政策没有因此启用。
- connection deadline、managed limits、catalog三个SDK风险分别blocking，原故障期父子/请求数/cleanup及根因/残余风险处置仍缺。本次没有新的SDK故障期观察，不能由最后启动守卫修正推导SDK故障已修或C5因果已排除。旧E25两次窗内正常捕获和其有限覆盖继续按R15原范围保留。
- 当前C5还是opt-in基础；领域失败表示/受信转移、可信ValidationReport/accepted-rejected/selected/result2/provenance、worker v2、实际report-v2全case全attempt封存及正式1/2和完整负例未齐。完整F03/S1–S7、当前新包/适用Windows实证、外证、最终声明/F08–F09–F11及F10新D2继续欠交；F04/F05不越依赖，旧R8-01/02、父R5/E01、F02-01责任保留，FIX-1终止不变为passed。

### R16.6 边界、保全与交接

本次范围没有改历史一卡四字段（标题、发表时间、作者、第一署名机构），不允许导入时间替代发表时间或猜机构；PDF/version/parse/block/page及同一完整quote支持数字/单位/条件、人工修订/notes/分类/旧Run/无模型历史/重复导入保护不减。Host仍唯一DB写入口，无旧SQL重写；IPC/幂等/租约/取消/事务前复查及最早绝对截止等号拒绝保留。这是变更范围核对，不是重新验收这些全部产品功能。

备份GC仍须一致SQLite快照、先保护/固定不可变对象、manifest最后提交及新目录恢复，不复制活动db/WAL、不覆盖活动库；本次未验收。DOI公网验证/固定已验地址/TLS/逐跳与用户内网备份不同信任域。凭据仅系统安全存储或明确memory，不进argv/env/提示/日志/库/备份；外发及备份无应用层端到端加密的披露义务不变。

ADR003→002保持：干净/无预装Node Windows VM及小范围分发到V01/V02，当前可用真实开发机包；包内runtime、适用系统凭据跨进程读/仅自建条目清理及单独授权不免。macOS/Debian代码/独审必需、原生延期标未测，不写passed；签名及三端Actions Release产物只在发行阶段要求。通用Node/VM控制不替三端原生、Windows Flutter或新包实测，构建不等于功能验证/发布许可。

**审查实际操作：** 只读文件和已核验Node24.22.2的内置文件/JSON/crypto等数据核验、只读Git；Node SHA-256为`1c331340fa6cac5e4294725959070a143fa0507195a78ad77eed7943f719aac9`，仍沿既有FIX-1配套runtime作控制端工具，不冒充当前新包。未导入/调用产品模块或执行Node测试/VM/语法检查、项目build/types/format/扫描、AJV、SDK、数据库、collector/verifier、artifact capture/register/summarize/freeze。既有context-mode错误工作区通道未重试或改权限；无Key及副本/Orca认证读取、网络、凭据生命周期、依赖环境或Git写操作。

唯一仓库写入为追加本节。追加前R1–R15 **281193字节/hash `43b873606550e98427b853239122b7c79a9eed22f43f08fe815223fda70f1db6`**，R1–R14前257465字节/hash db8e003e…完整；既有报告与旧失败/冻结原件保留。旧全文hash此后适用于保留前缀，报告未跟踪，不能用Git状态/diff不变替代正文核验。未修改源码、测试、status或Gate。

**交回原实现会话登记：** 可依据本节把R15-01按新runner **0fa83ab6…**登记为`review_confirmed_resolved / independentClosed=true / blocking=false`，限定于该缺陷；本审查不代写状态。保留旧E25 **7b57284f…**及R15旧目标changes_requested历史，禁止重新调用已关闭scope或把新修复hash贴到旧执行。当前C5/R14仍needs_evidence，三SDK/必测/完整F03及最终义务不关闭，父B09继续blocked，无Gate批准。

后续如需故障期诊断，仍须新具体假设/信息增益、真实目标/覆盖、次数/停止界及所需授权；本次限定接受不增加slot、不授权实际dispatch或恢复旧窗口/余额。届时修复/证据须绑定当时源/构建并补原配置全源、共享检查和适用严格A九叶；F10仍须最终身份、指定Key/两样本外发、绝对窗和预算的新D2。无自动B10/Flutter/后轮、模型/Agent、Git/Actions/Release或公开发行权限。等待用户交回原实现会话处理。

## R17 — F03-C6 Host收据原字节与非最终边界快照复审（2026-11-17）

**结论：`needs_evidence`；累计仍 `needs_evidence / blocked`。未新增有依据的代码finding，不为必测缺失制造P2；但本节不作C6切片接受、完整F03通过或Gate批准。** 新源4f6cc3ad/4933abcd的普通全源及严格A九叶均未执行。已核的651例相关回归与独立保存的自造元数据控制不能替代它们；旧8d/adec的3071/3070/1只能保留为历史源故障，不能贴到新源作为已执行结果。

审查者没有执行测试或复现。以下命令、RED/GREEN、真实wx及读回均为实现会话保存的执行；本次只读代码和原件并重新计算摘要/计数/对应关系，不表述为“审查者运行通过”。R16仅接受未变artifact执行器R15-01，不能继承成新产品collector的接受。

### R17.1 独立性、入场及目标身份

本会话持续承担R1–R17只读审查，未参与C6产品、新测试或本阶段helper实现；不是十七位审查者，也不是实现会话仅切模型后的自审。可见`PI_MODEL=gpt-6-astra`、`PI_PROVIDER=openai-codex`、session `01a1de4b-4f3f-7748-b52f-90d5630c8697`，不据此认证后台模型、路由、人员或订阅。未切模型/provider、创建或委派Agent，不重复索取00已人工放行材料。

先完整读取ADR003→ADR002、AGENTS及模型分工，核status、轮次§31–32、计划F03及依赖、设计S1–S7和ADR013/014相关契约。当前交付：

`artifacts/B09/B09-FIX-2/20261117T145033Z-f03-domain-receipt-collector/`（**E28**）。

入场`2026-11-17T16:06:30.868Z`，追加前`16:41:07.942Z`再核：HEAD **`419323634caa5a0141882bf9567b378fd05209ee`**、main、index空；**29 tracked dirty/311 untracked**。porcelain-v1/-z/全未跟踪状态SHA-256 **`ffa6ff9ee7ddf63aa0d60fb450a23646b07de909254b10581aa2ea67a6481154`**。排除PowerShell及常规.env路径、无ext-diff/textconv的HEAD binary公开diff为 **1435815字节**、SHA-256 **`3356135be59586ed45bc2a09b03cdcc5eb86c82f44972bdfa61244e91fb95959`**，与freeze相符。该diff不含未跟踪正文；新模块/测试已全文读取，没有只看Git diff或把历史dirty当本次补丁。

辅助控制端Node为既有已核验包内 **v24.22.2**，SHA-256 **`1c331340fa6cac5e4294725959070a143fa0507195a78ad77eed7943f719aac9`**，路径仍为FIX-1配套`B02/配套 smoke 包 & 账务整改/runtime/node.exe`。这里只作本地数据核验，不冒称当前新产品包实测。

| 当前绑定项 | SHA-256 |
|---|---|
| source（277文件） | `4f6cc3adb77ee3468b16afeda681a7e935c612bbe92c10044c3477a4a72ab36d` |
| `services/host/dist/build-manifest.json` | `4933abcda5f258381979f3295be98a53e92942a47d081a403860f4f4a3e425b9` |
| 新`tools/analysis/domain-receipt-evidence.mjs` | `efb908a74569d735322566f6833f5376649c906453412f62798fa17b15dcc748` |
| `tools/analysis/collect-analysis-evidence.mjs` | `6f61ea0fee7c25027f0961e0fb614f282886aa8cda69c58b331c915974d0e1d3` |
| `tools/b09-analysis-check.mjs` | `b373bb63269e2f04f130e7a7361883d15164345b4658a03a5eebf51f7aa44616` |
| 新`tests/analysis/domain-receipt-collector.test.ts` | `881031d8af30723ccce5777e43ba354c0c0fa93abcf310b0f86f831570f21e6c` |
| `tools/harness/rounds.json` | `a896145a897aff3eab765ad2ca84deba2bdd515b618fbfb48bb61d0541186ac0` |
| E28 `review-fingerprints.json` | `13952a453ff4964642b7903b375e8fdf064f1bf94c79b56739d1542f44717a58` |
| E28 `regression-summary.json` | `6b5fdc42396ae1eb85dd999f766266adefb1ec31c156edc31154e15266402ba8` |
| E28 `supplemental-validation-summary.json` | `9958dcbd2ae6f2ea92a9e2fe81c891b8f7adc80f53566b34a3c2eb353652dd81` |

### R17.2 实际差异、前像和行政承接

- E28入场350项公共基线：**7变/343不变＋2新增，无旧公共文件删除**。7变为collector、factory、Harness映射及status/round/plan/project-memory四登记；新增为上表helper和64例测试。旧275-source中只改3项、272项保持，新增2项。独立遍历源目录重新组成277-map，摘要及每项与manifest一致；**277 source＋1649 compiler inputs＋142 outputs＝2068**逐项匹配当前构建，不由“输出匹配”推导旧回归适用。
- 8份物理before均匹配入场字节：entry先声明7份，factory前像为后来补存的第8份，mtime `14:53:57.600Z`，其hash等于入场factory/RED前map。没有以额外前像冒充entry原已列8项，也没有丢失这个真实diff所需基线。
- 完整读取两份新公共源码、collector全文、factory实际差异/CLI调用及C6的11份新增`.mjs`辅助代码；后者只读，未运行capture/prepare/run/register/summarize/check/freeze/owned-control。Harness去掉九叶各2项新source和B09唯一新test后，与前像全对象精确相同，归一SHA **`6a99c430ffa12ff55e31062198d3e863ad0305f5eace8034b569b1a257d36b01`**；未减少旧测试/check/post/timeout或改Gate。
- 当前Git公共清单另有既存生成文件`tsconfig.tsbuildinfo`，不在350公共基线或277源map内。将当前porcelain仅去掉这两份新源码记录，精确复算到入场 **af4e3648…**，证实其原已存在；不将它误算为第三个新实现文件，也不由当前未pin缓存宣称完整传递依赖已审。
- 核四登记真实差异：status根只有B09.repairRound变化，其他轮次、Gate/旧发现及非F03任务不变；新旧执行分开记录，`previousMandatoryExecutionBeforeC6`保存8d失败，当前not_run/null。round旧§4–31和plan全部既有执行记录按字节完整保留。
- R16行政承接E27：`20261117T141011Z-r16-limited-acceptance-sync/sync-fingerprints.json` SHA **`14ea0aa036f05855a17c97616169205cca6f941c5eb58b780dd32cd0110f04ad`**，21行政原件保持；30旧target的后续登记/源码/新build差异有E28入场与本次变更对应，不谎称旧target此时全相同。R15-01确为`review_confirmed_resolved / independentClosed=true / blocking=false`，原0fa83ab6…未变；原E25缺陷版本、关闭slot及R15历史不改。R16警告定位更正已作为新说明采纳，未覆盖旧E26交接或原流。
- 新freeze **35 target/120阶段artifact/0正式/0新managed SDK artifact**匹配；owned控制17文件为120内子集，不相加。C5旧101阶段/8原生原件也保持，不能因它们仍可读而认证新源。

### R17.3 代码核查：只读同账边界，不构造第二本账

**入口及选项：** `tools/b09-analysis-check.mjs:439–448`在spread前检查新选项，再调用同一生产collector；`domain-receipt-evidence.mjs:22–63`检查plain/own enumerable data descriptor，要求精确`snapshot,receipt,saveText`三项同步非Proxy函数，present-null/undefined/unknown/symbol/accessor不回退为legacy。`collect-analysis-evidence.mjs:56–69`在模型调用前检查显式own同步Host onReceipt。这里针对新选项和Host callback，不声称对任意其他Host options建了通用无getter/权限schema。

**结算与原首因：** collector`:85–105`仍先调用Host onReceipt，再原`model-receipt.json`独立一次保存；C6要求回调返回undefined，不把Promise/非void返回当同步通知完成。`:125–132`在模型promise返回、候选观察前保存新侧证；模型在receipt callback之后抛错、Host完成结算后抛错或旧receipt sink失败时，`:147–203`的finally仍分别尝试各新旧工件。原模型/Host/receipt错误优先，falsy用显式flag保留，不靠truthiness；没有新begin/settle/减预留/退款/续权操作。

**原字节与同次绑定：** helper`:85–154`先用共同reader验证完整Host Ledger，安全快照receipt evidence，检查当前record数量/index、attemptId、receiptDigest、实际UTF-8/raw SHA、≤24576及固定compact JSON+LF编码；再把解析收据的安全结构摘要与本次通知收据比较。重复key/pretty替代/额外LF/变异metadata不能仅重算外层hash放行。known/completed、settled/stop/workerExited声明及requests/toolCalls/totalTokens/cost与同record相符才准备成功。没有把通知/ACK/文件存在升为known。

**once与非最终边界：** helper`:155–186`在准备/写入前将每个sink标记为尝试失败状态，准备失败也缓存，包括throw undefined/null/false/0/空串；两个工件独立至多一次，某一写错不压另一份及原diagnostics。Ledger文本含LF限8192，不截断。collector`:213–215`只返回浅克隆的标量I/O观察，不能改回内部record或Host财务；`returned`只证明同步sink返回，不单独证明文件存在、fsync或OS退出。

新文件名`receipt-boundary-ledger.json`与`domainArtifacts.scope=receipt_boundary_not_final_domain_ledger`明确非最终；共同Ledger schema未因此变成新“最终状态证明”。该边界随后可与Host的firstFailure/候选观察不同；后续真实v2链仍须封存最终case/all-attempt Ledger。新层只验证可信Host回调所供数据的一致性，无法密码学认证其来源、资源或SDK历史；不能用自造workerExited字段代替OS证据。

**实际接线未完成：** `tools/b09-analysis-check.mjs:721–730`的正式CLI调用仍未提供domainEvidence；`orchestrator.ts:96–113`仍两参数bindAccounting。测试调用的是可用的新opt-in生产函数，而不是实际App/live默认已启用。旧Host `budget.ts:55–86`和`attempt-ledger.ts:578–662`仍拥有结算、原字节及完整/unknown状态；本次未变。7个原财务失败码无法表达为领域枚举的问题没有被猜映射/扩schema掩盖。

因此，本次静态检查没有形成可复现的新代码finding；但这一结论不覆盖完整终态/受信事件/ValidationReport/accepted-rejected/selected/result2/provenance/实际worker-v2与正式准入。没有为了凑finding给缺证据另编严重性、复现或补丁。

### R17.4 保存RED/GREEN及原输入身份

读取了5份完整测试JSON并按逐assertion重算，均无skip/todo；命令signal/error均null，两个exit1为真实行为期待失败，非setup/import/零用例：

| 原件 | total/pass/fail | 文件/层级suite | 实际结果及身份 |
|---|---:|---:|---|
| `c6-red-tests.json` | **14/1/13** | 1/2 | exit1；ebb232a3/旧adec，275旧source未改，只新增测试 |
| `c6-first-green-tests.json` | **14/14/0** | 1/2 | exit0；8fe6742f/旧adec，与RED测试全文相同 |
| `c6-control-red-tests.json` | **64/60/4** | 1/3 | exit1；664a70ce/旧adec，扩展Host callback边界控制 |
| `c6-control-green-tests.json` | **64/64/0** | 1/3 | exit0；6fb480ab/旧adec，与控制RED同测试全文 |
| `c6-related-final-tests.json` | **651/651/0** | 13/46 | exit0；格式后4f6/4933，实际repro/noEmit之后 |

初RED的13败：5个缺2/4份工件的AssertionError、3个应throw却未throw的AssertionError、5个promise应拒却resolve的Vitest期待失败。新helper当时不存在，但测试只导入既有factory/Host预算，因此不是缺新模块充RED；default v1允许控制已过。

控制RED的4败：3个应在模型派发前拒绝的async/getter/Proxy Host callback，实际迟到`ANALYSIS_BUDGET_STATE`而不是所期待协议错误；1个非void通知实际resolve。后面的not-called spy断言未到达，不能倒说RED已观察到0调用。生产修正为pre-dispatch descriptor/函数检查及非void返回拒绝后，同64例通过。

原14个名字在64及最终组中保持；control RED/GREEN和最终新文件64名字多重集精确相同、64个唯一。651由**587个旧具名断言＋64新例**构成：12个旧测试文件与入场原字节相同，按路径＋fullName多重集在旧8d全源中逐一对应。不是将14/64/651或旧全源相加；64中后补控制也不全称独立RED。

新测试全文覆盖同一真实AnalysisBudget/生产factory/共同reader，模型和收据、时钟均明确合成，文件是自造临时目录wx。可核的一次/两次、原receipt优先、两sink独立/falsy/准备缓存、EACCES/EEXIST、24576及+LF超界、摘要/重复key/pretty/metadata变异、usage未知不升级、观察克隆/第三次不派发/非最终快照/候选正文不落盘均有断言。新unknown例是收到usage=null收据，不扩大说已覆盖完整F03“首无receipt、后续unknown到最终report/verifier”的全链。

关键原件SHA-256：

- 初RED：`f2c0704467a8f1a90fd62bae307843fdbec2cc8d5f7b51d1d728686db07e3515`；首次GREEN：`0350e55bf8af5ab3215779ba8de2772d5dd54d18efecb6ad0b7f0e1873129582`。
- 控制RED：`a1876a4e3de2303a8eb18aaa8130b5f289597230ab0cda4ac8617c8747aea792`；控制GREEN：`6fc7c590329d1ed121c43566030c4b98ccdb52ced043704ae49a145e9db47610`。
- 最终651：`af5fb3128f0ca20beb368b396989f76986eac54c0c6d544a25ba304a3ffb56a7`。

RED前map/测试原文在`14:59:44.434Z`保存，先于`14:59:44.758Z—14:59:46.095Z`实际RED命令；`red-preparation.json` SHA **`45dad26e9b6ab9ee2dc8e988a12579677ae6a43d23f1d030305498435e278d4c`**。初测试和首次GREEN副本同 **1166865b…**；首次GREEN执行`15:04:00.254Z—15:04:01.511Z`，其副本mtime `15:06:34.626Z`，是运行后对应副本，不伪写同期原文快照。64例控制RED/GREEN副本同 **80fd9a1a…**，分别对应`15:11:43.995Z—15:11:45.588Z`和`15:14:06.450Z—15:14:07.969Z`。

### R17.5 命令/回归真实性与有限依赖证据

核对**12个Node command、24条原流、12份pre-run及3323项源版本映射**：每份pre-run原hash与command引用相符，source map有对应当前/前像/各阶段源副本，Node版本/hash和精确argv一致；直接入口文件hash另pin。没有把汇总中的5796或行政23检查计数当产品用例数，也没有运行这些汇总脚本取得“独审执行”成绩。

- 前11个核心命令的3046项映射，加built控制277项＝3323。两个exit1仅上述RED，其余exit0；outer freeze另列，不算第13次产品测试。
- `c6-types-initial`于`15:18:02.238Z—15:18:07.527Z`退出0；`c6-format-write`于`15:18:56.557Z—15:18:57.060Z`把source **bead9213→4f6cc3ad**，不能声称全部命令前后源码相同。
- `tools/build.mjs --reproducible`于`15:23:29.918Z—15:24:00.945Z`实际走两次build与输入/输出比较分支，stdout为`Host build repeated with identical input/output hashes`，收据 **adec→4933**。早期Vitest是源执行，旧adec不能冒称当时新源已构建。
- 最终`node_modules/typescript/bin/tsc --noEmit -p tsconfig.json`于`15:24:55.766Z—15:24:59.958Z`退出0；随后明确列13测试文件的Vitest run于`15:25:00.225Z—15:25:06.909Z`，651全部通过，未用名称过滤或skip冒充全源。
- Prettier正式`--check`于`15:25:07.176Z—15:25:10.160Z`退出0；`tools/check-secrets.mjs`于`15:25:10.426Z—15:25:10.592Z`退出0，原流明确**247 source/config、0 findings，非完整安全审计**。
- freeze外层`15:54:38.438Z—15:54:39.407Z`实际exit0、null signal/error，脚本前后hash/两流/最终manifest 13952a45…绑定相符；只证明保存的行政封存，不证明产品准入。

pre-run pin覆盖所列source、Node及直接入口，不是完整传递依赖、整个执行器当时字节或F07适用性政策；本地hash/mtime和记录也不是签名执行身份认证。旧E25只有post-run helper hash及历史Prettier pin缺口不回填。`scope-note.json`所述先前ad-hoc schema查询无持久exit/原流，不能补造该执行或将其充业务RED。

### R17.6 built Host自造工件控制：可读回，不是真实SDK

`E28/owned-built-host-control.mjs`确实导入本次build的Host AnalysisBudget及同一生产factory，不是复制结算算法。保存命令`15:44:26.877Z—15:44:27.175Z`、exit0、4f6/4933；**1个case、2次合成model边界调用**，没有真实SDK/managed child/供应商/网络调用。脚本中的SDK1.4.0、workerExited=true、资源H与usage都是公开的合成声明，不能解释为OS退出、实际资源、外发或账单证明。

16份实际元数据加1索引现均可读，属于120阶段原件的17项子集。索引SHA **`3a9aff70206d96e3997fd6f16e5e7b1d96cd09046e4e9e9f81e4cd14ed35f39b`**；逐文件hash/bytes、raw receipt与Ledger/观察记录的attemptId/index/摘要及usage对应重算一致：

| attempt | 原字节receipt | boundary Ledger | record数 | 同账完整量（仅合成控制） |
|---|---:|---:|---:|---|
| 1 | 747字节 | 1792字节 | 1 | requests1/tools0/tokens2/cost0.000002 |
| 2 | 747字节 | 2423字节 | 2 | requests2/tools0/tokens4/cost0.000004 |

两record均completed/known、candidate absent、validationReportDigest=null；没有accepted或选择事实。共同reader确由保存脚本实际调用；审查者只对原JSON/字节作内置数据核验，未重新执行reader/AJV。原legacy pretty收据和Host固定文本数据相同而键插入顺序不同，字节摘要本来不同；辅助核验最初以JSON.stringify插入键序比较返回false，拆项后用结构比较确认一致。这是审查数据比较方法修正，不是产品失败/新RED。

真实wx及同进程读回比仅sink returned多一层可查文件证据，但不是独立PID SQLite读回、应用包、Windows系统凭据或三端实测。新测试的临时目录按自造清理，不能谎称所有临时样本仍在仓库；持久控制的这16份是另行保存的自造元数据，不存候选/quote，也不计入651。

### R17.7 缺证据、历史责任与下一步

**当前必要缺口定位：** `E28/current-mandatory-status.json:4–17`及status.currentMandatoryExecution。source **4f6cc3ad/4933abcd**的普通全源、B01–B09严格A九叶都是 **not_run，counts/exit=null，0正式artifact**；五外证本次未执行，不能写成五个新exit2。新代码引入后已经登记声明回归债务，F07尚未激活，651/构建不替此缺口。

旧8d/adec的3071/3070/1、93文件、catalog 15000ms超时/duration15535.8417ms仍是原时点真实失败；新C6没有运行这项，不能说当前新源也已失败一次或已排除C6因果。三SDK仍分列且与前像相同：

- `B09_FIX2_CURRENT_CONNECTION_DEADLINE_REGRESSION`：needs_evidence/blocking。
- `B09_FIX2_CURRENT_MANAGED_LIMITS_REGRESSION`：unresolved/blocking。
- `B09_FIX2_CURRENT_SDK_CATALOG_REGRESSION`：needs_evidence/blocking。

历史故障期父子PID/覆盖、请求数/cleanup及根因/残余风险决定仍不足；C6不是SDK修复，也不能把原正常捕获或651当故障解释。旧E25 remainingRuns=0，没有新的SDK计划、slot或窗口；缺这些输入只阻断相关操作，不用盲跑正常路径求绿。

F03仍欠完整领域失败/受信转移、实际ValidationReport及accepted-rejected/selected/result2/provenance、worker-v2、最终全case全attempt report-v2生成封存与正式1/2双射及负例；完整S1–S7、五外证、当前新包、适用Windows/系统凭据、最终声明/F08–F09–F11、F10新D2未完成。F04/F05不越依赖。R4-01、R6-01、R10-N01、R12-01、R15-01原独审闭项不重开、不扩大；旧R8-01/02、父R5/E01、F02-01责任继续，FIX-1仍terminated_without_acceptance。

**交回原实现会话：** 登记实际R17审查已发生、当前C6结论needs_evidence/尚未接受、无新增代码finding；只更新真实范围，不把无新finding写成mandatory passed或阶段accepted。无需为同一未变R15-01重跑RED。后续SDK故障工作另列新具体假设/信息增益、真实目标/失败期覆盖、次数/停止界及所需授权；届时修复/证据须绑定当时源/构建，补原配置全源、共享检查和适用严格A九叶，之后再请求相应独审。未完成域链按原依赖继续，涉及限额/SDK/provider/外部安全边界或正文/golden等具体变化仍须相应D1；本报告不授新调用权限。

### R17.8 产品/平台边界与报告保全

本切片不改历史一卡四字段（标题、发表时间、作者、第一署名机构）、PDF/version/parse/block/page及同一完整quote支持数字/单位/条件的规则，不猜机构或用导入时间代发表日期；不改人工notes/分类/元数据/旧Run/无模型历史、重复导入、Host唯一DB写入口、旧SQL、IPC/幂等/租约/取消/事务前检查与最早绝对截止等号拒绝。这里是变更范围核对，不是全部这些功能重新验收通过。

备份GC仍为一致SQLite快照、先保护/固定不可变对象、manifest最后提交、新目录恢复，不复制活动db/WAL、不覆盖活动库；本次未验收。DOI公网地址验证/固定已验地址/TLS/逐跳与用户内网备份不同信任域。凭据仅系统安全存储或明确memory，不进argv/env/提示/日志/库/备份；模型外发及备份无应用层端到端加密仍须如实说明。

ADR003→002继续：干净/无预装Node Windows独立VM及小范围分发到V01/V02，B02/B13/G-B可用真实开发机包，但包内runtime、适用系统凭据跨进程读取/仅自建条目清理及单独授权不免。macOS/Debian原生延期，代码及独审不免、未测不写passed；签名和三端Actions Release产物只在发行阶段要求。构建不等功能验证或发布许可，当前缺包/必测仍blocked，不临时要求延期资源来替代真正缺口。

本次只读文件/只读Git及核验Node内置文件/JSON/crypto/util等数据处理，未导入产品模块、运行测试/VM/语法检查、build/types/format/秘密扫描、AJV/reader、SDK/数据库/collector/verifier、artifact执行器或外部操作。本轮context-mode显式cwd可用于限定数据核验；未修改权限/配置、重试旧被拒的文件通道或升级工具。未读/hash/copy Key及副本/Orca认证，无系统凭据、probe/DOI/外发、依赖环境、Git/Actions/Release写操作。

唯一仓库写入是追加本节；R1–R16完整 **299404字节/hash `f0011bd76eeacfb21d37d2091d69266c0c965f7067aa5915e3e86147b5865d1d`**及R1–R15前281193字节/43b87360…保留，历史失败/冻结原件不改。报告未跟踪，不能用Git状态或HEAD相同代替正文前缀核验；旧全文hash此后仅适用于保留前缀。未代改源码、测试、status或Gate。

审查交付完成不等于测试或产品通过。父B09保持blocked / repair review / F03 in_progress / liveAuthority=false；无Gate批准，不自动F04/F05/后轮/B10/Flutter、模型/Agent、Git/Actions/Release或发行。F10仍须最终身份、指定Key/两样本外发、绝对窗口和预算的新D2，旧grant/余额不续用，Key按约保留。等待用户交回原实现会话处理。

## R18 — M1 离线业务链集中独审：需整改；整轮仍需要证据（2026-11-18）

**代码结论：`changes_requested`（1 项 P1、7 项 P2）。验收结论：`needs_evidence / blocked`。** 本次审的是 §34 的新 M1，不是再次审 R17 的 C6。实现方保存的 2+1 次合成响应确实经过 Host、SQLite 和文件 verifier；它证明一条正路径可走通，不证明错误版本、权限拒绝或不一致的证据必定被挡住。尤其是正式 v1 入口的结果版本边界需要先修。未接受 M1、F04/F05/F03-INTEGRATE、父 B09 或任何 Gate。

### 审查身份与可复核的差异

本次是未参与该实现的独立审查会话，没有沿用实现对话，也不冒署 R1–R17 的审查者。宿主可见 `PI_MODEL=gpt-6.2-astra`、`PI_PROVIDER=openai-codex`、session `01a1ec7b-d2d1-7117-abd2-cccc387a9c53`；这是可见标签，不是后台路由、订阅或人员身份认证。未切模型、建 Agent 或委派审查。先读 ADR003→002，再按 `status.rounds.B09.repairRound`、轮次 §34、B09 主计划、FIX-2 计划及 11-18 调度修订、S1–S7、ADR013/014 确认目标。

以下 **M** 指 [`artifacts/B09/B09-FIX-2/20261118T002019Z-base-m1-integration/`](../../../artifacts/B09/B09-FIX-2/20261118T002019Z-base-m1-integration/)。本次独立做了字节比较，不以同 HEAD 代替同代码：

| 对象 | 本次核对结果（SHA-256） |
|---|---|
| 实现入场 → 当前 | 均为 `main` / `419323634caa5a0141882bf9567b378fd05209ee`，index 空。入场源码 `4f6cc3ad…` / 构建 `4933abcd…`，不是当前身份 |
| 当前工作树 | 29 tracked 修改、330 untracked；`status --porcelain=v1 -z --untracked-files=all`：`f76ed10b72c7bf02df95faa1eed65d1e40d495c3532307cefbeea86b2da86fd0`；仅去掉 M1 的 16 条新增记录即与 `M/entry.json` 的入场状态摘要相同 |
| 真实 HEAD diff | `--no-ext-diff --no-textconv HEAD --binary`，按冻结参数排除 PowerShell / `.env` 类路径；1,460,240 字节，`29b57e4bd468d3dff73ae025492aecd103d403bb8b8359e8a29d67164f9a584e`，与 `M/final-public.diff` 逐字节相同。入场对应 diff：`3daf76eb01e3edd4052e66afbeac784bbdeec552a597a956ba82a84ca5bf21de` |
| 本阶段增量 | `M/implementation-incremental.diff` 299,699 字节，`aec07293b14506a62fa4fe37c1663b0abb780c06727b3e6991d3501463079254`。302 份物理前像匹配；25 项改变＝20 份既有 source＋4 份登记＋构建收据，另有 16 份新增 source，无旧 source 删除。其余 dirty 不归为本轮所改 |
| 当前源码 / 构建 | 按源码目录、固定根文件及排除规则重新逐文件组成 293 项，`fc8b3a3d87502081d45a3c0cb9b2e1c4ed6135bf111c47cfa428f61b23e94a9f`；`services/host/dist/build-manifest.json`：`2a2e63f9ea989dc0c4e28436d3ea4b3a9295ec977a83faf8aa77055c61890a40`。293 source、1654 compiler inputs、157 outputs 均匹配 |
| 逐文件索引 | `M/review-fingerprints.json`：`170b89574d8a5a9ae845233b0350f49641d8fccc5ba89bbd6e3537be9e2547b5`；`targetFiles` 41 项、`artifactFiles` 680 项与原件匹配。`M/validation-summary.json`：`abfe9e753717d609d2ec3745893e3ff4a953fc7d2539b6e8b7606fc2b590c8da`。这些是本地一致性证据，不是签名或 F07 依赖认证 |

另外检查了前像到现行 Host/存储/构建/测试/准入入口的实际差异，以及 **Git diff 不含的新增文件正文**：2 个契约 schema、规则模块及声明、manifest 及 2 份提示、4 个 Host 模块、2 个 collector/verifier 模块、3 份测试。关键文件 `orchestrator-v2.ts`：`308efe9c01ac86a56af5c278a5b7df5fb25d05f26c68650adc02fe9a5b32b5c0`；`collect-contract-evaluation.mjs`：`d4207f9d0ccf166da5bda67b16c59f5b6bf73c951ff4abe96df2df3cbce09025`；`verify-contract-evaluation.mjs`：`f247fa89106695db3df5d9436df19af3068c5a72968fd1e5cb8412151a49ae49`。九叶各去掉新增的 16 项 source，B09 再去掉 3 个新 test，`rounds.json` 与前像对象完全相同，未删原必测、post、超时或改 Gate。

### 代码发现与最小修复

以下为从当前代码、结构约束及已存工件推导的触发条件，**审查者没有执行这些负例**。所提回归均可先使用自造数据，不需要真实账号、正式库或网络。

**R18-01 · P1｜正式 v1 准入只锁住报告版本，没有锁住结果版本。** `tools/verify-b09.mjs:237–245,304–316,334–338,398–408`；`services/host/src/analysis/validator.ts:192–205`。正式入口拒绝顶层 report-v2 是对的，但 report-v1 逐 case 调用的通用结果校验器本轮已从 v1-only 变成同时接受 v2。若其余 v1 前提满足，引用一份同 case、同配置、同用量的单 attempt result-v2 时，这一分支不再因结果版本错误而拒绝，也不走 v2 的 Ledger/report/profile 核验。v1 仍要求实际的其余凭据/收据等字段；**不是说本次 `mock:true` 的 report-v2 可原样通过正式叶**。现有新负例只将顶层 v2 传给默认入口。**最小修复：**在正式 v1 分支显式要求每份 `result.schemaVersion === 1` 或使用仅 v1 的校验器；在其他条件齐备的 v1 自造文件控制中，单测混版拒绝，同时保留旧 v1 正例、独立 fixture-v2 正例和默认拒 v2。

**R18-02 · P2｜第二次发生安全拒绝，Host 仍可发布先前快照。** `services/host/src/analysis/orchestrator-v2.ts:271–282,299–331`、`service.ts:145–167`；ADR013 §3.3。首份已结算、有可保留项但需修复；若第二次返回 `MODEL_SCOPE_INVALID` 或 `MODEL_RESOURCE_DENIED`，活动时钟尚有效，账本可合法记录该失败，但它们不在 catch 的重新抛出清单内。随后选择 `fallback_previous`，事务没有得知这次安全拒绝，仍可写 partial Run/Card。这里没有断言发生过越权请求；错误的是**拒绝之后的发布决策**。另一个可见症状：`M/owned-controls/current-first-missing/cases/conference-review/` 中 Ledger 的首因是 `MODEL_NETWORK_ERROR`，`operation.json` 的 cause 却是后生的 `ANALYSIS_NO_ACCEPTED_ITEMS`；原账没有丢，但上层不能把后一项当根因。**最小修复：**区分禁止发布的安全/身份/活动性终态与允许回退的普通工具/网络失败，用受信错误分类作决定，保留首因和另列的结果状态。补“首次可用＋第二次安全拒绝→账仍在、无新 Run/修订”和普通第二次无收据仍正确回退的配对负例。

**R18-03 · P2｜事件工件依赖 receipt 才入列，成功路径又直接保存事件正文。** `tools/analysis/collect-analysis-evidence.mjs:83–110,142–145` 是既有收集器；新消费者 `tools/analysis/collect-contract-evaluation.mjs:296–320` 把 `collection.traces[attemptIndex-1]` 当完整事件来源。无 receipt 的 attempt 即使已有 model/tool 事件也不进入 `traces`，新 report 写 `eventsDigest=null`；失败侧诊断可能仍有脱敏观察，并非整个系统从未看到事件。反之，有 receipt 时原 event 对象直接写逐次及聚合 JSON；`NormalizedModelEvent` 本就允许 `text-delta.text`（`packages/contracts/src/ipc.d.ts:204–209`），而新 verifier `:280–291` 不拒这种正文。另见 `orchestrator-v2.ts:60–68,320,416`：一个符合大写字符正则、但不在有限错误目录的字符串可随回退结果进入 `failureCodes`，虽然 Ledger 自己有白名单。当前自造正例没有展示秘密泄漏；问题是非正文边界没有被代码保证。**最小修复：**按 attempt 开始建有界、无正文的事件记录，不以收到收据为条件；仅保留白名单字段/工具/顺序，文本只取长度，持久失败码统一用有限集合；verifier 同验。用无秘密哨兵检查成功与无收据两路，后者仍保留可用事件但绝不升级结算。无需记录私人候选来修。

**R18-04 · P2｜已能断定余额不足的修复仍会开始。** `services/host/src/analysis/orchestrator-v2.ts:283–298` 对合成 profile 只验 2 requests、1 tool 和 `2 * maxOutputTokens`；`attempt-ledger.ts:466–483` 对费用只验还有正余额。既有 `packages/contracts/src/model-security.mjs:760–793` 的真实预留还计请求字节和价目。首 attempt 已知、剩余费用大于零但连一次输出额度的保守费用下界都不够时（或剩余 token 不足以容纳带完整反馈的必要请求时），当前仍可执行第二次 `begin/analyzeCandidate`。这不是声称真实 SDK 已超额扣费，后续逐请求硬限仍在。**最小修复：**生成有界反馈后，用同一预算规则核已知的最小可结算路径、输入/输出预留和费用；不足不建第二条 started 记录，无法证明则记 `feasibility_unproven`。保留原硬限及未知账，并补“余额为正但不足”控制，而非提限。

**R18-05 · P2｜fixture-verifier 核了最终消费，却未充分核每个 case 当时的限额。** `tools/analysis/verify-contract-evaluation.mjs:141–160,242–245,264–271`。产品 `validateAnalysisBudget` 允许省略 `maxCostUsd`；评测却有明确费用 cap。该字段缺失时，两个与之作 `>` 的判断不会拒绝，事后全批实际费用很小也不能证明 case 本身有限额。类似地，`policy.timeoutMs <= 45000` 与 `l.deadlineAtMs <= a.deadlineAtMs` 分开检查，未拒绝比**首 attempt 开始＋case timeout**还晚的 Ledger 截止，即使配套摘要一致。**最小修复：**在评测域强制有限且在共享余额内的 case cap；验证可信起算时刻与两层最早截止，至少拒上述不可能的时间组合。补“预算已重绑、金额字段缺失”及“批内但超 case 时限”负例，而非只验未重绑的 hash 漂移。不改变产品可选费用 cap，也不把预留当账单。

**R18-06 · P2｜报告摘要一一相符，不足以证明选中了合法的那一次。** `services/host/src/analysis/result-v2.ts:69–91` 和 `tools/analysis/verify-contract-evaluation.mjs:292–306`。`initial` 只要求选中 index 1，不要求没有修复；一份真实双 attempt 回退结果仅把原因从 `fallback_previous` 误标为 `initial`，其余账与来源不动，结构门仍不拒绝。`repair_accepted` 也只验选中 index 2 的自身状态。文件 verifier 对**非选中**报告比对 ID、摘要和 outcome，却未像 Host 写端 `attempt-ledger.ts:741–760` 那样比对该报告的完整文档绑定；另一文档/范围的首报告即使与记录的摘要彼此一致，仍不是本次修复依据。**最小修复：**从完整有序记录和各自报告验证允许的选择转移、逐次 documentBinding/scope，区别单次初选、合法二次替换和整份回退；给原本自洽的双次控制增加错原因、先前无可修复拒绝、非选中报告错绑定负例。无须持久化被拒正文。

**R18-07 · P2｜写库复验没有重算分类展示和人工覆盖。** `services/host/src/analysis/result-v2.ts:150–188,231–264`、`services/host/src/storage/database.ts:836–846,917–928`；正常生产投影见 `classification.ts:81–110`。若待写 result 的当前模型候选/slot 均正确，但某维 `values`、`manual` 或 `candidateCount/conflict` 与该库快照的候选/人工选择矛盾，schema 仍能合法；复验只重建候选，最后逐 slot 的内容比较仅针对 claim，矛盾的展示字段可写入 Run 并在历史中读出。**与改写 `library_settings` 或覆盖 human revision 是两件事**；后两项不是本次发现。**最小修复：**在事务已有 `source.labels/overrides` 上按原调和函数重算并比对整个分类投影；历史读回验证快照内部关系，不用今天的人工设置回填昨天的 Run。补“保留合法候选，仅展示/人工位冲突→事务拒绝”的自有库负例，并保留人工改后旧 Run 可读。

**R18-08 · P2｜独立读回进程不受剩余窗口约束。** `tools/analysis/collect-contract-evaluation.mjs:173–189,328–355,425–439`。case 在 `active()` 前已打开库；比较后直接 `spawnSync` 做 SQLite 读回，既无最后派发检查，也无子进程 timeout。比较结束正好到期仍可启动；子进程阻塞时父进程卡在同步等待，不能按时封存失败。事后 verifier 拒绝过期报告并不能回收已启动操作。**最小修复：**在开库及 spawn 前检查绝对截止（等号拒绝），给自建子进程剩余时间内的有界等待、终止及退出观察；超时只做必要清理/失败封存，不标读回通过、不启动下个 case。用受控时钟/自有子进程验证边界，不需要 SDK 或正式库。

### 已存执行证明了什么

- 读取并按 assertion 重算 14 份 Vitest JSON。最终 `M/m1-final-regression-tests.json`（`3e452ca14b7d827789711338830a86fba9f7cb1277971223576c69e727b590f5`）在当前 source/build 下 **1130/1130、32 文件、106 suite、0 failed/skip/todo，exit 0**。其中 23＋14＋11＝48 个新增例；旧 C6 的 651 个路径＋用例名按多重集仍在，不能加到 1130 上。宽回归 1124/1116/8、后来 1129/1127/2 等非零退出仍在旧的相应输入下，不把准备错算作业务 RED。
- 对照实际命令、两流长度和摘要；M 内 45 组 command/90 条流包括封存等行政步骤，不是 45 次产品回归。最终双构建、noEmit、format、有限 262 文件扫描均有各自 exit 0；format/扫描在最终源、双构建之前。记录中的控制 Node 24.22.2 的二进制 hash 与 `1c331340…` 相符。本审查未运行这些命令，也不把有限扫描解释为完整安全审计。
- `M/owned-controls/current-success/report.json`：`f35acc33c82d9ea3f62e12b60d787e69117259caefb8a93d0aec2d0258a4b13a`。第一份 PDF 的 N03 指到 `s6.c0`，随后整份第二快照被选；第二份 PDF 一次选中。生成器确实调用 built Host 导入、解析、事务及独立进程只读 SQLite，实际文件入口返回 **contract_fixture** 限定结果。另三份持久控制分别保存“第二次无 receipt / 第一次无 receipt / 两次语义失败”：前两者完整账为 null，最后一项保留已知 4 requests，均未取得成功准入。结构可保存不等于成功。
- 自造 `modelFactory` 依据 annotation 和调用次数出候选，events、SDK 版本、`workerExited`、usage 均为合成声明；这不证明模型理解反馈、真实 SDK stop/退出、真实网络或账单。新测试确有实际断言（如 `pipeline-e2e.test.ts` 检查反馈的 slot/规则、人工可见头、note、旧 Run）；此次不是运行空测试，也不是将 fixture 改称 provider-live。实施方声明的 `execution-evidence-scope.json` 限制仍适用。

### 不受本次结论替代的边界及交接

- 当前链按文档版本/PDF hash/parse/block 验证，引用页及定位质量取自解析块；数值、完整单位、条件须出自同一引用。检查的是词法/来源，不是 B13 科学正确性。历史一卡四字段仍是标题、发表时间、作者、第一署名机构或明确缺失（`library/metadata.ts:177–205`），不是用导入时间/猜测的第一作者单位代填。v1、旧 SQL、人工卡片头、notes、无模型打开历史的契约未取消；不能由一条独立读回推得全部人工分类已受保护，见 R18-07。
- 本增量未改 DOI 的公网地址核验、固定已验地址、TLS/逐跳重定向，也未改平台凭据适配或备份 GC。用户内网备份与 DOI 是不同信任域；仍需先保护 GC、建立一致 SQLite 快照并固定对象、manifest 最后提交、恢复到新目录，不复制活动 db/WAL。没有测试备份恢复、真实凭据或网络，不据此判通过。
- `M/current-mandatory-status.json`：普通全源、严格 A 的 B01–B09 九叶都是 **not_run，counts/exit=null，0 formal artifact**；不是五次新的 post2 或旧 `8d…` 的通过/失败。F07 复用未生效。BASE 仅开发就绪；七个财务失败码的领域表示、完整 F06 矩阵、worker-v2/ModelService ingress、两协议 SDK profile/§50、connection/managed/catalog 三项 SDK-R、当前包和五外证、最终声明及 F09/F10/F11 等仍欠。R8-01/02、父 R5/E01、F02-01 不自闭，R17 的旧范围和已限定关闭项不重判，FIX-1 行政终止不等验收。
- ADR003→002：干净/无预装 Node 的 Windows VM 与小分发到 V01/V02；B02/B13/G-B 可用真实开发机包报告，但包内 runtime、适用系统凭据跨进程读取/仅自建项清理和单独授权不免。macOS/Debian 原生延期，代码与独审不免。签名和三端 Actions Release 产物到发行阶段才要求；构建不等于功能验证，更不是发布授权。

**交回原实现会话：**先锁住正式 v1 的结果版本，再处理 R18-02～08；用已有自造夹具分别证明拒绝和仍允许的路径，冻结新 source/build，提交实际差异、负例及相应执行证据再复审。SDK-R 只是提案，F10 仍需新 D2；不续用旧 slot、窗口或余额。原会话按实际证据登记，本会话不代改 status、Gate 或任何源码/测试。全程仅静态读码、只读 Git 和本地数据/摘要核验；未运行项目测试、数据库、SDK、collector/verifier、外部服务或工件脚本，未读/hash/copy Key/副本或认证材料。唯一仓库写入是追加本节，R1–R17 原 321,817 字节（`5b64ac5bb0add085f5be72127494fd2b4507bd359a8013f1a23e83a2f00072a3`）保留。等待用户回原实现会话，不自动跨轮或发布。

## R19 — R18 整改增量独立复审（2026-11-18）

**代码：`changes_requested`（5 项 P2）；验收：`needs_evidence / blocked`。** 原 P1 的正式 v1 版本守卫已修，不再报告为可达的混版代码缺陷；仍欠一对经过正式文件入口的版本回归。此次确认了安全拒绝不发布、分类写库重算、读回派发有界等具体修复。不能把这些确认扩大为全部八项验收：生产者和文件 verifier 对“证据完整、可以成功”的判断仍有分歧。

### 身份、目标和改动归属

本次是**原 R18 审查会话**对原实现会话整改的复审，未参与实现；不是第二位新审查者，不是 F09/F11。可见 `PI_MODEL=gpt-6.2-astra`、`PI_PROVIDER=openai-codex`、session `01a1ec7b-d2d1-7117-abd2-cccc387a9c53`，仅记录宿主标签，不证明后台模型路由。未切模型、建 Agent 或委派。按 ADR003→002、`AGENTS.md`、`status.rounds.B09.repairRound`、轮次 §35、计划及 11-18 执行修订、ADR013/014 确定本次只审**整改后的 M1 离线增量**；不以同一 HEAD 重审未变 C6 或继承旧结论。

以下 **D** 指 [本次冻结目录](../../../artifacts/B09/B09-FIX-2/20261118T050000Z-r18-remediation/)。依据 [入场记录](../../../artifacts/B09/B09-FIX-2/20261118T050000Z-r18-remediation/entry.json)、[指纹](../../../artifacts/B09/B09-FIX-2/20261118T050000Z-r18-remediation/review-fingerprints.json)和 [R18 处置表](../../../artifacts/B09/B09-FIX-2/20261118T050000Z-r18-remediation/finding-disposition.json)，独立比较所得：

| 核对对象 | 结果 |
|---|---|
| 入场 → 复审前 | 均为 `main` / `419323634caa5a0141882bf9567b378fd05209ee`、空 index。29 tracked 修改 / 330 untracked；`status --porcelain=v1 -z --untracked-files=all` 的 SHA-256 同为 `f76ed10b72c7bf02df95faa1eed65d1e40d495c3532307cefbeea86b2da86fd0`。路径状态相同，内容不同。 |
| 实际 HEAD diff | 按冻结参数 `--no-ext-diff --no-textconv HEAD --binary` 并排除 PowerShell / `.env` 类路径。入场 1,460,240 字节 / `29b57e4bd468d3dff73ae025492aecd103d403bb8b8359e8a29d67164f9a584e`，与上次终态一致；当前 1,470,079 字节 / `15a8af30e03ebd854d9899a5adcf98ae598a36df837e472eca1efa140039660c`，与 `D/final-public.diff` 字节相同。 |
| 真正的阶段增量 | 300 份物理前像均匹配。从前像重建的 19 项 diff 与 `D/implementation-incremental.diff` 完全相同（131,969 字节 / `b0fcdedc65a984a1590b644c3d47a561fe1a032cbea524a57f06f79e1769fa1f`）。15 份 source 含 8 份 Host/存储、5 份工具、2 份既有测试，**全是 Git 未跟踪、但整改前已经存在的文件**，另有 3 份状态/轮次登记和 build receipt。已对照正文，不把它们当 15 个新文件；阶段内没有新增或删除 source。`tools/harness/rounds.json` 未改；status 除本 repairRound 外对象相等。轮次文档更新了两处当前说明并追加 §35，不是整份文件字节不变。 |
| 源码和构建身份 | 旧 R18 仅对 `fc8b3a3d… / 2a2e63f9…` 有效。重新枚举并按路径逐项计算 293 个 source，当前 **`372eb015bb05677ca674788ab983c1cf9b79faf7d623454bb2626d04c9fae5c6`**；`services/host/dist/build-manifest.json` **`318953fb2651d1d97415faa44a674d4eb793d7d170c220f43945fc61f52aba01`**。1654 个 compiler inputs、157 个 outputs 无失配。 |
| 冻结索引 | `D/review-fingerprints.json`：`8a27b914c5e5b61a0e80808b61de9d66fd57b457e2f36a12e578474393649f77`；追加本节前 20 个 target（含旧审查原件）、501 个 artifact 均与实际字节相符。`D/validation-summary.json`：`b3cb212751dad6e813ac859779a43e5d01b3b4fb2925bb39836604aa38844f92`。这是本地一致性核验，不是签名或测试。 |

### 原 P1：代码已限定版本，不能把守卫测试写成文件入口测试

`tools/verify-b09.mjs:237–246,299–316` 在正式 report-v1 的**每个 case**调用 `validateAnalysisResultStructure(result, 1)`；`services/host/src/analysis/validator.ts:192–213` 先取自有版本数据字段，再按期望版本分派，编译产物 `dist/analysis/validator.js:162–172` 同义。通用历史读仍可接受两版本；显式 `contract_fixture` 验 result-v2，默认 `provider_live` 仍先拒顶层 report-v2。**原 R18-01 的混版通路已被代码切断。**

**R19-E1｜原 P1 的文件级回归证据不足（不是新 P1）。** `tests/analysis/pipeline-e2e.test.ts:180–195` 确实使用 Host 生成的两种结果，但自己向 validator 传入 `1`。若仅正式调用点以后漏传该实参，这个用例仍绿。`m1-report-admission.test.ts:388–405` 测的是顶层 v2 的两种 scope；50/50 的邻接回归也不是其他条件齐备的 v1 混版文件负例。仓内已有 `tests/analysis/review-r1.test.ts:3–32` 的完整离线文件测试入口（其中来源/构建见证是测试替身），此文件不在最终 35 份清单内。**交实施方：**先用隔离、仅供单测的自有文件确认 v1 正例能走到正式逐 case 检查，再让同一入口仅因结果版本不对而报 `B09_EVAL_RESULT_INVALID`；保留显式 fixture-v2 正例和默认拒 v2。不要签发或存档可作真实调用授权的材料，也不要把这一测试计作 provider-live 实证。

### 其余七项整改的复核范围

| 原项 | 本次确认与保留 |
|---|---|
| R18-02 安全拒绝与首因 | `attempt-ledger.ts:179–201`、`orchestrator-v2.ts:313–336` 改为仅允许有限普通失败回退；原列举的 scope/resource 拒绝和 session-policy 拒绝不会写 Run/修订。首次无收据时 `operation.cause` 与 `resultFailure` 分列，常规后次工具/网络失败仍可回退但不抹去未知账。确认原具体修复，不据此关闭七个旧财务码的领域表示或完整失败矩阵。 |
| R18-03 事件与失败码 | 每次派发独立建记录，成功及无收据两路只留事件类型、序号、长度等，异常生成端采用有限码；无收据不再必然丢事件。写库/文件端的码值复验和共用 collector 对旧入口的影响仍见 R19-01/02。 |
| R18-04 修复前预算 | `repair-feedback.ts:45–93` 先用完整反馈算字节，再用既有 `ModelBudgetLedger` 做两次请求和一次工具的只读投影；第一份预留在第二次检查时未释放。`orchestrator-v2.ts:286–312` 不足则不建第二条记录。确认余额为正但不足的原负例；这只适用于显式合成 profile，不是 SDK 请求体/费用或 §50 已证明可行。文件端见 R19-03。 |
| R18-05 case 限额 | `verify-contract-evaluation.mjs:148–174` 强制正且有限的费用 cap，检查共享余额、工具及 `min(批截止, 首次开始 + case timeout)` 这一必要上界。已挡住原两类不可能记录；产品可选费用 cap 未被改成强制。读回时间是另一操作，见 R19-05。 |
| R18-06 选中转移 | `result-v2.ts:83–130` 已区分单次 `initial`、二次替换/回退；文件端逐报告核文档、scope、规则、首拒可修性。原错原因、错文档、错范围负例已处理。两报告之间尚有一项可直接从留存资料核验的冻结关系，见 R19-04。 |
| R18-07 分类和人工保护 | `database.ts:836–848`、`result-v2.ts:186–212,312–324`、`classification.ts:18–46`：写端以事务中的候选、raw、书目来源和 overrides 重算**整个**分类投影，读端只验证历史快照内可恢复的关系，不用今天的人工设置补昨天的 Run。实施方四种错字段事务拒绝、后改人工设置旧 Run 仍可读的断言对应原问题。确认这项修复，不作全库/所有人工功能验收。 |
| R18-08 自有进程截止 | `collect-contract-evaluation.mjs:185–195,351–400` 的开库前、子进程派发前、子进程返回后均有对应检查；等待取剩余时间与 5 秒较小值，超时终止并记失败。等号零派发、受控超时、下个库不创建有执行记录。确认**显式 fixture 运行路径**的原派发问题已修，不外推旧 v1 收集器、真实 worker 回收或所有读回证据。 |

### 当前代码发现及最小整改

以下均为静态可达条件，**不是本审查会话已执行的复现**。没有观察到真实凭据泄漏、越权外发、SDK 超额或正式库损坏。

**R19-01 · P2｜共用的 128 事件截断改变了旧 v1 成功路径。** `tools/analysis/collect-analysis-evidence.mjs:18,169–179,194–205` 只保存前 128 项；`tools/b09-analysis-check.mjs:703–714,786–805,832–836,891–894` 中 v1 仍只使用 `traces`，不看 `incomplete`。正常有限流若有较多小 text delta，`model-settled` 可排在第 128 项之后，仍未到 Host 的 1024 消息界（`model-service.ts:444–481`；worker 按 delta 发事件）。在其余条件正常时，收集器可写 `passed`，自己的正式 verifier 却因末项不是 `model-settled` 而拒绝（`verify-b09.mjs:380–391`）。前像只给失败诊断截取 128 项，成功轨迹原本保留到终态。这影响**新生成的 v1 文件**，不是使旧文件变得不可读。**最小整改：**分开失败诊断样本上限与已有界的、去正文的 v1 协议见证；不能完整见证时不得产出成功 case。补 128 边界两侧、同一 collector 与文件入口一致的控制，不保留正文、不提高模型/IPC 限额。

**R19-02 · P2｜有限失败码只在生成结果时成立，写入和读回不验证。** 正常生成者 `orchestrator-v2.ts:313–326,412–422` 已过滤异常码，原无收据泄漏路径已修。但 `packages/contracts/schema/analysis-result-v2.schema.json:203–211,853–861` 对 `failureCodes[]` 和 `attempts[].codes[]` 只限字符串长度；`result-v2.ts:137–150` 对照旧 attempt 展示字段时漏了 `codes`，事实重验也不看这两列。其他事实、归属、账都正确，仅在待写结果诊断列含目录外的自造短文本，或展示码与该 attempt 的 `firstFailure` 不同，仍无相应拒绝条件。`database.ts:836–847,917–932` 存的是整个 JSON；fixture 文件端也依赖同一结构校验。风险是持久诊断夹带正文/与账矛盾，不是说当前已存正例含秘密。**最小整改：**v2 结构/发布入口共用有限的领域码和调度原因，逐次 `codes` 按实际 `firstFailure` 核对；根级集合仍允许其他真实领域 issue/未开始修复原因，不伪造消费。以非秘密哨兵检查实际写端和文件端的拒绝，保留真实的已知码及旧 v1 字节。

**R19-03 · P2｜同一合成 profile 在修复前要求两次请求，成功准入却允许只报告一次。** `repair-feedback.ts:62–82` 和 ADR013 §4.2 区分提交请求与 ACK 后的 final 请求；`verify-contract-evaluation.mjs:196–201,260–293` 明确限定 `synthetic-direct-submit-final-1`，却只要求 `modelRequests >= 1`。`collect-analysis-evidence.mjs:68–95` 的成功判定要求某个成功的 submit `tool-end`，没有核对应的 `tool-start` 或与 receipt 的工具计数守恒。故声明一次请求的完整合成收据，或缺工具起点但序号连续的轨迹，并不因与所称 profile 矛盾而被这条链拒绝。现有只改一份 receipt 的用例因其与其他记录失配即被拒，未检验内部一致但不符合 profile 的声明。**最小整改：**在这个具名 fixture profile 的成功判定及文件复验共享请求下界、工具起止及计数关系；用自有模型边界给出一致正例和不完整终态负例。不要从事件数推算账单，不把该下界推广为真实 SDK 已证策略。

**R19-04 · P2｜两份验证报告各自合法，仍可能不是一次合法的定点修复。** `repair-feedback.ts:109–135` 的 Host 生产路径冻结 section 顺序/kind、每 section 的 claim 数、label 数量及非目标项；`verify-contract-evaluation.mjs:294–323` 却逐份比较本报告的身份、摘要和可修性，然后直接累计。若同一文档/范围的首拒与次接受报告各自分项完整，但二者记录的 section 顺序或 claim 数不相容，当前文件校验没有相互比对，仍可认作 `repair_accepted`。这不表示 Host 真的接受过改变布局的候选。**最小整改：**对两份已留存的有限报告比对 Host 要求不变的布局（包括非目标 label 的维度，允许目标 item 的合法替换）；给出同文档、各自合法但布局不相容的配对负例。只证明能从报告证明的部分，不要求恢复被拒候选正文。

**R19-05 · P2｜collector 和文件 verifier 对独立读回“通过”的定义不一致。** `collect-contract-evaluation.mjs:54–55,372–413` 的子进程计算 `analysisRunId/revisionCount/allAI`，父端 `valid` 却只核正常退出、结果摘要、note/paper、完整性、外键及当前时间等；例如读回明确报告 `allAI=false`、其余均好时，仍可写 `readback.passed=true` 并进入下一 case。文件 verifier `:206–220` 会拒这份读回。反方向，文件端只在 `:114–118,168–170,254–257` 核全批、Ledger 和模型 attempt 的时间：子进程的读回完成时点没有单列，若 case 操作止时已到 case 截止但仍在批窗口内，仅凭 `child.status=0/timedOut=false` 无法判定读回发生在 case 截止前。不能把封存稍晚直接判为子进程确实逾时，也不能据此证明按时。**最小整改：**生成及准入复用同一组读回通过条件（含 Run、七项 AI 修订及子进程状态），用有界的读回完成观察与 case/batch 双截止核对，区别后续本地封存；批开始已经同钟锚定，文件端不应再容许 `60001` 毫秒的批授权上界。补“正常退出但业务检查失败→不启动下个 case”及“已结束 attempt、读回等号/过期→不准入”，保留正常独立 PID 正例。

### 执行证据和不在本次结论内的事项

- 校验 `D/` 的 23 组 command 和 46 条 stdout/stderr 长度及摘要（含登记命令，不是 23 次产品回归），按 assertion 重算 10 份 Vitest JSON。`D/r18-related-regression-tests.json`（`51726f22a33711f6786a3b7bd0c3e073e4efdf3fe8f41a75eaaa7e2f04369c74`）是**实施方**在本目标上的 **1259/1259、35 文件、119 suite、0 failed/skip/todo、exit 0**。旧 1130 个路径＋用例名多重集全部保留；差额为原两文件新增 12+11 例及扩跑三个既有文件 53+35+18 例。另两混合文件只选了 49 个纯诊断例（通过），14 个 SDK 例未选，不是整文件通过。单项 P1 RED 实跑 1 失败、14 未选；Host 的有效 RED 15/26、文件固定时钟后的 RED 9/22 与后续 GREEN 可分辨，准备错误/类型错误不算业务 RED。各组不相加冒充唯一覆盖。双构建、noEmit、格式、有限扫描各有当前 exit 0，不等于全功能验证。
- `D/owned-controls/current-success/report.json`（`0ff07da82fa6889af954731f64929508ef31edd98cb25d97c337b015f3b12951`）的 46 个文件引用匹配。两 PDF、2+1 attempts：生成器按 annotation 供应合成候选与收据，实际经导入/解析、Host、SQLite/独立子进程及文件 verifier；其返回 `contractAdmission=true`、`providerLiveAdmission=false`、`harnessPassed=false`。`current-second-missing/report.json`（`f588e6e1349c783514793532298b24016fcb273563e4b1796f587a4302aeea7c`）的 25 个引用匹配；第二次无 receipt 仍有两条无正文事件，完整账 null、已知小计 2 requests、剩余预留另列，未开始另一 case，准入拒绝。此次持久控制是这两份；第一次无收据、两次语义失败另见当前测试断言，不把 R18 旧工件冒充本轮重跑。合成 `workerExited`、usage 与 SDK 版本不是 OS 回收、账单或两协议终态证明；ACK 不等于 settled。
- 历史四字段（标题、发表时间、作者、第一署名机构或明确缺失）、不以导入时间补发表时间、证据归属 PDF/version/parse/block 与解析页/坐标、同一引用内的数值/完整单位/条件仍是原契约。v1 旧 Run、人工卡头、分类选择、notes 与不触发模型的历史读回须保留。此次变化集中在上述 Host/证据路径；未改备份的一致快照、GC 保护/固定对象、manifest 最后提交及新目录恢复，未改 DOI 的公网核验、固定已验地址/TLS/逐跳控制或三端凭据适配。用户内网备份不等于 DOI 信任域。没有将未改或未测项判为实测通过。
- `D/current-mandatory-status.json`：当前普通全源、严格 A 的 B01–B09 九叶 **not_run，counts/正式 exit=null，0 formal artifact**。F07 复用未生效。F03-BASE 仅有限开发就绪；F03/F04/F05/F03-INTEGRATE 仍进行中。worker-v2/ModelService 入口、两协议 §50、SDK-R 三个独立 blocking 风险、完整 F06、S1–S7、外证/当前包和声明、F09/F11 仍欠，F10 无新 D2。旧 R8-01/02、父 R5/E01、F02-01 不自闭。
- ADR003 覆盖 ADR002 的干净 Windows 硬前置：B02/B13/G-B 可用开发机真实包，但包内 runtime、适用且单独授权的系统凭据跨进程读取/仅自建项清理不免；干净 VM、无预装 Node 与小分发到 V01/V02。macOS/Debian 原生延期，代码及独审不免。签名及三端 Actions Release 产物只在发行阶段要求，构建不等于实测或发布批准。

**交回原实现会话：**优先补 R19-E1 的正式调用点负例及 R19-01 的旧入口回归，再处理 R19-02～05。保留正确的拒绝、正例和已知/未知账，冻结新 source/build 与真实增量后再申请复审。本会话只读代码、只读 Git、核本地文件和摘要；没有运行项目测试、SDK、collector/verifier、数据库、构建、工件脚本或外部服务，没有读取/hash/copy Key 或认证材料。唯一仓库写入为追加本节；R1–R18 的 339,268 字节（SHA-256 `a2ad20a4c71f8250d305aadf9a2906b262ad64f1864b7d892ac4a1be4890908d`）保留。未代改源码、测试、status 或 Gate；FIX-2 仍 `review`、父 B09 仍 `blocked`。不恢复旧 grant/额度/窗口，不启动下一轮或发行。

## R20 — §36：R19 整改增量独立复审（2026-11-18）

**代码：`changes_requested`（6 项 P2）；验收：`needs_evidence / blocked`。** R19-E1 的正式 v1 文件入口证据已补，R19-01 的 128 条截断问题已修，原 P1 不重开。R19-02～05 所列具体负例现在也能被拒绝，但“最终报告被拒”与“未在证据不完整时启动修复、发布 Run 或继续下一 case”不是同一事实。最直接的反例就在本目标的缺工具起点控制：整批正确失败，第一份文档却已经完成第二次 attempt 并持久化 `repair_accepted`。这发生在自有 fixture 库，不是一次真实供应商调用。

### 审了哪一份代码

本会话是**未参与实现的原 R18/R19 审查会话**，不是另一个新审查者或 F09/F11。交接记录称整改由 Sol Orca Pi 实施；本会话可见 `PI_MODEL=gpt-6.2-astra`、`PI_PROVIDER=openai-codex`、session `01a1ec7b-d2d1-7117-abd2-cccc387a9c53`，只记宿主标签，不认证后台路由或人员身份。未切换模型、建 Agent 或委派。按 ADR003→002、`AGENTS.md`、`status.rounds.B09.repairRound`、轮次 §36、FIX-2 计划及 11-18 执行修订、ADR013/014 确定本次目标。以下 **D** 指[冻结目录](../../../artifacts/B09/B09-FIX-2/20261118T083800Z-r19-remediation/)；主要入口为[整改交接](../../../artifacts/B09/B09-FIX-2/20261118T083800Z-r19-remediation/R19-remediation-handoff.md)、[逐项处置](../../../artifacts/B09/B09-FIX-2/20261118T083800Z-r19-remediation/finding-disposition.json)、`entry.json`、`phase-delta.json` 与 `review-fingerprints.json`。

| 核对对象 | 独立核对结果（追加本节前） |
|---|---|
| HEAD 与工作树 | 入场及复审均为 `main` / `419323634caa5a0141882bf9567b378fd05209ee`，index 空。29 tracked 修改 / 330 untracked → 29 / 331；porcelain-v1 全路径 NUL 流 SHA-256 从 `f76ed10b72c7bf02df95faa1eed65d1e40d495c3532307cefbeea86b2da86fd0` 变为 `904c264c94826341eb64b5ba254793b1e48f0ff89d344106f76ea1203d77cafe`。 |
| 真实 diff | 排除 PowerShell / `.env` 类路径的入场 HEAD diff 与 R19 终态相同：1,470,079 字节 / `15a8af30e03ebd854d9899a5adcf98ae598a36df837e472eca1efa140039660c`。当前排敏 HEAD diff 与 `D/final-public.diff` 字节相同：1,482,479 字节 / `6834b5fcd32289389158c7cbc593bc37db7098b4c5a5ed98a2aba5563fde7a77`。这不是本阶段改动清单。 |
| 阶段增量 | 299 份物理前像匹配。前像→实际文件重建的 25 项 diff 与 `D/implementation-incremental.diff` 字节相同：142,680 字节 / `5330639434ebea69a94e4637b1874f71e5900b5bc5505ac6362c12b4c03edc82`。20 份既有 source 变化（19 份入场已未跟踪，1 份 tracked `tools/harness/rounds.json`）；唯一新增 source 为 `tools/analysis/contract-readback.mjs`，SHA-256 `8bc718db0dec56faf488251d6f7a47d355e5d3f175905cb4fb3e7c93f2611d40`，无删除。另 3 份状态/轮次登记及 1 份 build receipt。九叶各只增这一个源输入；去除此项后 rounds 配置与前像相等，测试列表、阈值、postChecks 未变。status 除本 repairRound 外相等。 |
| 身份与封存 | R19 只审 `372eb015… / 318953fb…`。当前 294 份 source，**`51ce274e793a93829489d284836807bd1a1ae5101c7315a005662f2010d28d39`**；`services/host/dist/build-manifest.json` **`855e4bba198e597f51b58f2db1df2f9ffaa09543d65e32dfcea60d84da1d195f`**。1654 份 compiler inputs、157 份 outputs、26 个 target、730 个本阶段 artifact 及上阶段 501 个封存 artifact 逐项匹配。当前指纹文件 `de0e1df0a8b911554064fe1ff126eaaf1293eb0bdb1c8a68da809f946e8779c0`；`validation-summary.json` 为 `e668edda456613c04c7c49d3a0183fbde7b1234e8fa1d4ac4d8bcf699a6a260c`。这是本地字节比对，不是签名或独立执行。 |

### R19 各项的限定处置

- **E1、01：原问题在本目标得到解决。** `tools/verify-b09.mjs:237–246,299–316,333–381` 对 v1 每个 case 指定 `validateAnalysisResultStructure(result, 1)`。`tests/analysis/review-r1.test.ts:19–94` 用正常两 case 文件及两个不同位置的真实 Host result-v2 经过 `verifyAnalysisEvidence`；漏掉该实参时同组 1 正例通过、两项“应拒绝”断言因实际准入而失败；恢复后负例只报 `B09_EVAL_RESULT_INVALID`。核对了该变异的原字节、去实参摘要、恢复摘要及配对输入差异；不是审查者操作变异。测试替代来源/构建见证并自造读回文件，不认证 grant、凭据或线上调用。显式 fixture-v2 正例、默认 `provider_live` 拒顶层 v2、通用旧 Run 读取不变。`collect-analysis-evidence.mjs:19–24,75–88,171–177,240–250,283–294`、`tools/b09-analysis-check.mjs:839–849` 将 v1 脱敏成功轨迹与 128 条失败诊断采样分开；128/129/1024 有终态，缺终态/超过 1024 不报成功，不抹已知收据，fixture 轨迹仍至多 128。不将这说成旧 v1 已支持两 receipt。
- **02：有限码与逐次投影已接入事务写、历史读及文件入口。** `packages/contracts/schema/analysis-result-v2.schema.json:203–210,851–858` 引用 Ledger 的有限码；`services/host/src/analysis/result-v2.ts:138–152` 核对 `codes` 为 `firstFailure` 的单项或空。`pipeline-e2e.test.ts:417–488` 含拒写后无行、正例落库、损坏历史拒读；`m1-report-admission.test.ts:449–468` 不依赖陈旧结果哈希触发拒绝。目录外文本及仅改展示码的旧反例不再成立；不等于两份一致的首因就一定正确（R20-02）。没有扩充或猜测七个旧财务码。
- **03：具名 profile 的成功谓词统一。** `repair-feedback.ts:47–85` 和 `collect-analysis-evidence.mjs:93–138` 使用同一两请求下界；后者核连续元数据、submit 配对、无未闭合工具，且配对数等于 receipt 工具数。collector 与文件 verifier 确实都用它；一请求、起止不配或计数矛盾不能获得最终 fixture 准入。谓词的**执行时机**及它读取的**收据快照**另见 R20-01/03。两请求不是对真实协议的证明，不能用工具或事件数推账。
- **04：原可见布局反例已拒。** `validation-report.ts:119–141` 与 `repair-feedback.ts:101–145`、`verify-contract-evaluation.mjs:303–329` 共用顺序/kind、各 section claim 数、label 数及非目标维度比对；Host 仍冻结非目标候选内容。换 section 顺序、claim 数或非目标 label 维度均有文件负例；合法目标 label 从非法维度（报告为 null）改为正确维度有实际生成正例。R20-04 不要求文件端恢复正文。
- **05：正常退出已不等于通过。** `contract-readback.mjs:9–34` 同时检查 Run、结果摘要、7 项 AI 修订、note/paper、完整性/FK、子进程状态及有界时间。跨进程确由 `spawnSync` 调用；测试包括真实子进程返回后替换一个业务字段的负例，不是损坏真实用户库。文件端拒读回时间缺失、早于最后 attempt、截止等号/过期及同钟 `60001ms` 批窗；允许已按时读回、仅随后封存较晚。尚有一项业务读发生在完成打点之后（R20-05）。

### 本目标尚需整改的 6 项 P2

下列位置为当前 source 的行号。R20-01 有当前实施方工件印证；其余是沿实际入口逐步检查所得的**条件性代码发现**，不是审查者已经复现的库损坏、计费、逾时或安全事件。注明既有逻辑被新判定沿用之处，不把它们一概归为 §36 新引入的回归。

1. **R20-01 · P2｜首个 attempt 不符合所称 fixture profile，仍启动语义修复并提交其结果。** `tools/analysis/collect-analysis-evidence.mjs:217–235,262–280` 通知结算后把候选交给 Host；`services/host/src/analysis/orchestrator-v2.ts:217–230,267–313` 看已知账、领域拒绝及下一次预算可行性，不知道首个见证已不完整。新谓词在 `tools/analysis/collect-contract-evaluation.mjs:439–458` 才运行，此前 `analysis/service.ts:145–165` 已提交事务。`D/owned-controls/frozen-missing-tool-start/` 明确显示：两个 attempt、已知 4 requests，库中结果 `completed / repair_accepted`，比较及独立读回为真；最后才记 `B09_EVAL_PROTOCOL_EVIDENCE_REQUIRED`，不启动**下一 case**。`tests/analysis/m1-report-admission.test.ts:469–507` 的“一请求”控制也按两次调用计账。依据 ADR013 §4.2–4.3，首个 attempt 不是仅有可修领域拒绝时，不能据此申请第二次。**最小整改：**在显式 fixture 通路结算并保存真实收到的收据后、把候选用于修复决策前，检查本次完整 profile；不满足时保留有限失败见证与已知账，不再派发第二次或发布其修复结果。分别断言“未开下一 attempt”和“未开下一 case”，保留正常 2+1；不要把缺事件说成欠费、真实 SDK 失败或 OS 未退出。

2. **R20-02 · P2｜`codes` 和 `firstFailure` 可一起与同次已保留报告矛盾。** `result-v2.ts:82–103,137–152` 的 `initial` 分支确认选中记录，随后只核两个码字段相等；`packages/contracts/src/analysis-attempt-ledger.mjs:223–246` 不对 `completed/known` 记录核领域首因。于是单次 `accepted`、报告无 issue，却在记录及展示两处一致声称领域拒绝，不能被这两层排除。反向，单次选中的非 fatal 拒绝报告已有第一条规则，写库/读回也未比对其对应码；文件端 `verify-contract-evaluation.mjs:320–328` 只对 rejected 做了该比对。生产写端 `attempt-ledger.ts:790–795` 实际按报告首规则记码。**最小整改：**在拥有对应领域报告的校验边界共用这个关系；完整成功的选中 attempt 不应声称同次领域拒绝，选中拒绝报告应与可证的真实首因一致。补“两处同改、彼此相等”在事务、历史、文件端的成对控制；不拿后次网络错误覆盖前次首因，不从未留存报告反推整份 `failureCodes`。

3. **R20-03 · P2｜逐 attempt 的收据已快照，case 汇总仍保留模型方可变引用。** `collect-analysis-evidence.mjs:217–235,262–267,357–365` 将原对象加入 `receipts`；Host 在 `attempt-ledger.ts:604–625` 已独立序列化。`collect-contract-evaluation.mjs:312–325,345–347,439–447` 封存单份用 Host 字节，封存汇总和新 profile 检查却用前一数组。若一个合成适配器在第二次调用复用收据对象、只更新该次的 `responseId`，第一笔账和其原字节并未改变，汇总里的第一笔却也变了；请求/工具数不变时生成端仍可报成功，文件端 `verify-contract-evaluation.mjs:241–254` 会因汇总与原字节内容不等而拒。它不是 Host 多扣账。**最小整改：**按 attemptId 从 Host 已快照的同一份收据产生汇总和 profile 比对；另列无收据/未知，不制造占位消费。以复用或延迟改变原对象的自有适配器核对两份独立见证和值不变的账，不降低文件端的相等要求。

4. **R20-04 · P2｜同一候选摘要竟可被文件端解释为一次成功纠错。** `validation-report.ts:234–249,300–330,432–445` 对绑定文档、同一 scope/规则下的候选做确定性领域判定；`attemptId` 标识报告，不影响某一 claim/label 是否合格。`verify-contract-evaluation.mjs:303–329` 检查每份报告与各自 record、两份报告的布局和首拒原因，却不检查 `repair_accepted` 所声称的改变：若两次 **candidateDigest 相同**、首次可修拒绝、第二次转为完整接受，即便两份报告各自一致，也不可能是该 Host 在同一冻结输入上产生的转移。不是说当前正例用了同一候选。**最小整改：**在选中修复结果及两报告文件核验处拒绝该矛盾，补拒绝→接受同摘要负例，保留实际改目标后的正例和相同候选仍被拒的合法回退。摘要不同仅是必要条件，不能证明非目标正文不变。

5. **R20-05 · P2｜最后一项 SQLite 业务读取未被读回完成时刻覆盖。** `collect-contract-evaluation.mjs:61–63,371–383,402–429` 在 `spawnSync` 返回后立刻取 `completedAtMs`，子进程查了 Run、修订与 note，却没查 paper；`paperPreserved` 稍后由父进程再次调用 `db.getPaper` 得到。`storage/database.ts:239–246,490–494` 表明这是实际 SQL，并非已有字节的封存。若子进程返回时仍在窗内，而该读取在较早的 case 截止等号或以后才完成、全批仍在窗内，布尔值和早打的时间能同时通过共享谓词与文件端（`:218–225`）。**最小整改：**优先把绑定 paper 的保留校验放进同一只读子进程，以其返回时间包住全部业务读取；或明确区分父读并在最后一次必要读取之后打点。补“最后业务读压线→拒”和“仅随后本地封存压线→仍可接受”。不以封存时刻替代，不加长 5s/60s 窗口。

6. **R20-06 · P2｜collector 没有用领域报告的 `truncated` 决定能否继续 case。** `collect-contract-evaluation.mjs:290–292,439–458,539–556` 已拿到每次报告，成功条件仍只有 outcome、比较、读回、已知账和收据/事件 profile。`tools/b09-analysis-check.mjs:267–325` 比的是指定分区、D0/D1 和期望标签，不证明所有其他 slot 都已验证。若参考项已满足，其他非参考项触及 issue 上限，Host 可依法保留 `partial`；它不能据以成功准入（ADR013 §3.1/§3.3）。所选报告截断，或第二次截断而回退到可比较的首份结果时，collector 仍可能继续下一 case 乃至写整批 `passed`，文件端 `verify-contract-evaluation.mjs:206,303–315` 却明确拒绝。这个遗漏在前像也存在，本轮重写的成功条件没有消除。**最小整改：**在启动下一 case 前检查全部相应报告存在且非截断；保留合法 partial Run、各次账和失败工件。用参考比较仍通过的截断例与非截断合法 partial 配对，不改 golden、不把所有 partial 一概判失败。

### 执行证据、剩余门槛及交接

- 核对了 **38** 份 command 的 **76** 条 stdout/stderr 长度和摘要、**15** 份 Vitest JSON 的逐断言计数。不是 38 场产品测试。实施方**最终身份**两组为 1280 + 45 = **1325/1325，36 文件、122 suites，0 failed/skip/todo，exit 0**；前 1259 个具名例全保留，39 个新增、另纳入 27 个既有例。三个混合文件另选 60 个非 SDK 例并通过，17 个 SDK 例未选，不算整文件或额外一轮全量。除 E1 的变异 RED 外，v1 事件组有 6 个业务 RED，Host/文件扩展组有 27 个；准备/类型/manifest 错误不算业务 RED，三个中断执行 counts 未知，其中一次选入的 3 个 SDK 假传输用例不能确认是否执行。双构建、noEmit、格式、有限 263 文件扫描有 exit 0，不是包实测或完整安全审计。
- `D/owned-controls/frozen-success/report.json`（`99463bf8b5d504f281ec41f4b47cd22b4c60f136ee5ef0ec98318ffa048432fe`，46 个引用匹配）：两份合成 PDF，首拒后二成 / 单次接受；模型与收据合成，导入/解析、Host 事务、SQLite 独立 PID 及文件 verifier 则走实际实现。`contractAdmission=true, providerLiveAdmission=false, harnessPassed=false`。`frozen-second-no-receipt`（25 个引用匹配）保留次笔无收据的脱敏事件、完整账 null、首笔已知 2 requests、预留另列；`frozen-missing-tool-start`（29 个引用匹配）的已知小计为 4，详见 R20-01。两份失败报告的正式 fixture 文件入口均报 `B09_EVAL_CASE_INCOMPLETE`；ACK、合成 `workerExited` 和 usage 不证明 SDK settled、OS 回收、收费或用户许可。
- 本身份普通全源、严格 A 的 B01–B09 九叶均 **`not_run`，正式 counts/exit=null，0 formal artifact**。`r19-frozen-m1-file-command.json` 的 45 例耗时 **444.539s**；`tools/harness/rounds.json:2990,3345` 把该文件列入 B09，步骤限时 **300s**。这是有实测依据的正式运行风险，不是 B09 已跑超时。整改时减少重复取证开销并在原配置下核可行性，不以删例、跳过或提限消除红灯。F07 复用未生效，旧身份的 Green 不可贴新 hash。
- 历史四字段（标题、发表时间、作者、第一署名机构或明确缺失），PDF 哈希/version/parse/block 与解析器页/坐标，数字/单位/条件须有同一引用支持；不得以导入时间补发表时间，或以模型推定第一机构。人工卡片、元数据、分类选择、notes 和不触发模型的旧 Run 必须保留。阶段未改旧 SQL/v1 schema、科学 golden、备份一致快照/GC 固定对象/manifest 最后提交/新目录恢复、DOI 公网与固定地址/TLS/逐跳验证或三端凭据适配；内网备份不是 DOI 信任域。这些不是本轮新增的实测通过项。
- ADR003→002：B02/B13/G-B 可用 Windows 开发机真实包；包内 runtime、单独获准的系统凭据跨进程读取及仅自建项清理仍必需。干净 Windows/no-Node、VM、小分发在 V01/V02；macOS/Debian 原生延期，代码及独审不免。发行阶段才要求签名和三端 Actions Release 产物。F03-BASE 仅有限就绪，F03/F04/F05/F03-INTEGRATE 仍进行中；worker-v2/ModelService、两协议 §50、七财务码、完整 F06、S1–S7、适用包/外证/声明和 F09/F11 都不能由本次替代。SDK-R 的 connection/managed/catalog 风险分别阻断，无新 slot/绝对窗；F10 无新 D2。原 R8-01/02、父 R5/E01、F02-01 不自闭。

**交回原实现会话：**先在 fixture 的单次 attempt 边界修 R20-01/03，再把领域报告、首因与准入条件对齐（02/04/06），把最后一项业务读取纳入双截止（05）。保留已证明的拒绝、正常 1/2 次及已知/未知账；按新 source/build 冻结真实增量和配对控制后再申请复审。本会话没有运行项目测试、构建、SDK、collector/verifier、数据库、工件脚本、外部服务或凭据操作；不读/hash/copy Key 或认证材料。唯一仓库写入为追加本节，保留 R1–R19 原 **357,298 字节** / SHA-256 **`66e2112869133c066fa608cc7eeb378161afa909dd028480b828d60e9647e03b`**。不代改源码、测试、status、Gate 或授权；FIX-2 仍 `review`、父 B09 仍 `blocked`，不批准 M1、后轮或发行。

## R21 — §37：R20 整改增量独立复审（2026-11-18）

**代码：`changes_requested`（5 项 P2，另有 1 项 P3 诊断问题）；验收：`needs_evidence / blocked`。** R20 的六组原反例在新身份上均有针对性的修复与配对证据。尤其是“缺工具起点仍启动第二次并写 Run”：这次自有工件明确只有一次派发、已知 2 requests、0 Run / 0 AI 修订。不能把该正反控制扩大为“任何已通知收据的异常路径都在发布前检查了终态”：新门槛位于模型 Promise **正常返回后**。下文将可确认的修复、仍可达的条件和未实测的门槛分开。

### 审查身份与目标

本次沿用**未参与实现的原 R18–R20 审查会话**，不是第二位审查者，也不是 F09/F11。整改交接记载实施方为用户启动的原 Sol Orca Pi。宿主可见 `PI_MODEL=gpt-6.2-astra`、`PI_PROVIDER=openai-codex`、session `01a1ec7b-d2d1-7117-abd2-cccc387a9c53`；仅为可见标签，不认证人员或后台路由。未切模型、建 Agent 或委派。按 ADR003→002、`AGENTS.md`、`status.rounds.B09.repairRound`、轮次 §37、FIX-2 计划及 11-18 执行修订、设计和 ADR013/014 锁定本次范围。以下 **D** 指[本阶段冻结目录](../../../artifacts/B09/B09-FIX-2/20261118T145000Z-r20-remediation/)；入口为[交接](../../../artifacts/B09/B09-FIX-2/20261118T145000Z-r20-remediation/R20-remediation-handoff.md)、[逐项处置](../../../artifacts/B09/B09-FIX-2/20261118T145000Z-r20-remediation/finding-disposition.json)、`entry.json`、`phase-delta.json` 与 `review-fingerprints.json`。

| 身份核对 | 独立比对结果（追加本节前） |
|---|---|
| HEAD、index、工作树 | 入场及复审均为 `main` / `419323634caa5a0141882bf9567b378fd05209ee`，空 index，29 tracked 修改 / 331 untracked。全路径 porcelain-v1 NUL 流 SHA-256 均为 `904c264c94826341eb64b5ba254793b1e48f0ff89d344106f76ea1203d77cafe`；路径状态相同，文件内容不同。 |
| HEAD diff 与真正增量 | 排除 PowerShell / `.env` 类路径：入场 diff 与 R20 终态逐字节相等，1,482,479 字节 / `6834b5fcd32289389158c7cbc593bc37db7098b4c5a5ed98a2aba5563fde7a77`；当前与 `D/final-public.diff` 相等，1,493,379 字节 / `30d4ac72fa6a4a9d1c2f0496ba66c6c7bb0fc70593db0a0e38821c7cb0afdc15`。核过 300 份物理前像；从前像重建的 13 项增量与 `D/implementation-incremental.diff` 相等，116,138 字节 / `cedfc961af9d9b39350cbe9853e7478ba17719bb6dd5f12d07c0147efc6dbefb`。 |
| 归属 | 9 份 source：Host 的 `attempt-ledger / orchestrator-v2 / result-v2 / service / validation-report`，工具 `collect-contract-evaluation / verify-contract-evaluation`，测试 `pipeline-e2e / m1-report-admission`。**这 9 个文件都是 Git 未跟踪但入场已存在**，不是 9 个新文件；本阶段无新增或删除 source。另 3 份状态/轮次登记和 build receipt。九叶已声明这 9 个输入，`tools/harness/rounds.json` 字节不变；status 除本 repairRound 外相等。 |
| 源码、构建、工件 | R20 只审 `51ce274e… / 855e4bba…`。重新枚举并核对 294 个 source，当前 **`39efa9d07256fc51883489a3f53fee64bdf8614f72bec38915da0d47780494d3`**；`services/host/dist/build-manifest.json` **`3c6e966417548edf0b25afd683ad91e68b00ab5f59c05d581163f863a109a7cb`**。1654 个 compiler inputs、157 个 outputs、14 个 target、563 个阶段 artifact 及上阶段 730 个封存 artifact 均匹配。`D/review-fingerprints.json` SHA-256 `6c12516457f7db8defa67b4bf987cded04e1b132b77b00cb899ec1f071398c6e`，`D/validation-summary.json` 为 `63f7cd9ba5dfeb4d66b501c1e78960c649478ed8c9f56dedc295a6f31150cbed`。前次封存的审查文件与本次入场的差别是合法追加的 R20；其 R1–R19 前缀亦核对相符。 |

### R20 哪些结论可以改变

- **01 / 03，正常返回路径：** `orchestrator-v2.ts:184–198,225–249,287–293,396–403` 先让 Host 结算，对齐回调与返回收据，再拿当次 Host 快照检查 fixture，之后才做领域验证；所选响应信息也取自该快照。`collect-contract-evaluation.mjs:310–319,345–395` 用 attemptId 配对、查重复/剩余项、核原字节摘要，从同一收据导出聚合；缺收据不造占位消费。首笔坏轨迹无续次，正常返回的第二笔坏轨迹也不再提交修复或旧快照；复用同一收据对象仍留存两个不同响应 ID。这里确认的是上述具体条件，不是响应异常、通知时序或文件层的所有身份关系。
- **02 / 04，记录和选中报告：** `validation-report.ts:74–97`、`attempt-ledger.ts:769–796`、`result-v2.ts:84–125`、`verify-contract-evaluation.mjs:300–318` 共用首规则对应首因，选中 accepted 必须无首因；逐次码和 `firstFailure` 一起改、但和真实报告矛盾的例在事务写、历史读及文件端被拒。`repair_accepted` 的候选摘要必须改变；同摘要且实际仍是同一拒绝的合法回退被保留。没有要求恢复被拒正文，也没有用摘要不同证明正文正确。
- **05，最后一次业务读取：** `collect-contract-evaluation.mjs:61–86,268,409–466` 把绑定 paper ID 与分析前取得的摘要传给只读子进程；paper、Run、修订和 note 的 SQL 都在该进程内完成，不再在父端完成打点后查询 paper。子进程返回后经共享读回条件核早于 case/batch 最早截止、最长 5 秒；60 秒批窗不变。`m1-report-admission.test.ts:854–914` 用实际子进程配受控时钟区分“业务读压线”和“仅后续封存较晚”。不是 OS 模型 worker 回收证明。
- **06，截断与合法 partial：** `collect-contract-evaluation.mjs:374–389,488–515,586–605` 对全部实际 attempt 要求有匹配且非截断的领域报告才可报成功、启动下一 case。`m1-report-admission.test.ts:790–853` 的首份截断、第二份截断而回退均保留可比较的 partial、1 Run / 7 AI 修订和实际账，但终止批次；非截断合法 partial 及相同拒绝回退仍能通过 fixture。未把全部 partial 当失败。旧 v1 文件版本守卫、单 receipt 限制及显式 fixture-v2 / 默认拒 v2 的入口分流未放松；R19-E1/01 的历史结论不重写。

### 仍需原实现会话处理

前五项为**静态条件性发现**，不是审查者实际运行出的越权、收费、错账或坏库。重用的既有代码与 §37 新接入的判断分别标明；没有将未交的整个 F06 或真实 SDK 测试当作这些代码发现的依据。

**R21-01 · P2｜收据通知时未固定当时的终态见证，模型异常返回时又跳过检查。** ADR013 §4.1/§9 规定终态在收据前。既有 `tools/analysis/collect-analysis-evidence.mjs:217–250,262–280,300,362–367` 在通知时保留同一事件数组；通知后、Promise 返回前仍接收事件。§37 的 `orchestrator-v2.ts:201–245,332–352` 只在 `await` 正常返回后检查最终数组。因而有两个可区分的结果：① 若自有适配器先通知 receipt、稍后才送达 `model-settled` 然后正常返回，目前会把“返回时齐全”误作“通知时已齐全”，可继续使用该候选。② 若首份可回退、第二笔收据已通知但轨迹不完整，随后 Promise 以普通 `MODEL_NETWORK_ERROR` 拒绝，该笔根本不进入新检查；catch 可按普通模型错误回退，`service.ts:145–166` 可先提交首份快照，最终 collector 才因协议不完整拒绝。不是第二份候选被发布，也不同于真正**无收据**时允许的回退。现有两次坏 profile 测的是正常返回。**最小修复：**在显式 fixture 的通知边界记下当次有界终态见证及后到事件，保留 Host 结算，不让晚到终态补证；正常、异常返回都应先尊重已锁存的协议不完整，再决定能否回退/提交。以同一合法事件次序的早/晚通知、第二笔已通知后异常/确无收据成对检查派发、写库和已知小计；不修改真实 SDK 或 v1 的协议。

**R21-02 · P2｜合成收据所报 SDK 版本与报告不一致时，生成端和文件端仍会作相反决定。** `collect-contract-evaluation.mjs:87–90,202,312–318,488–515` 固定报告 `sdkVersion=1.4.0`，但用于候选前门槛和批次成功的 `isSuccessfulFixtureAttempt`（`collect-analysis-evidence.mjs:93–138`）并不比较该版本。Host 财务校验 `attempt-ledger.ts:602–699` 也不负责此声明。即使一份形状有效的合成收据明确填了另一版本，只要其他条件满足，候选仍可使用、继续下一 attempt/case；而 `verify-contract-evaluation.mjs:267–298` 会明确拒绝同一收据。**最小修复：**将已规定的版本一致性放入两端共用的 fixture 收据条件，在允许候选前检查；保留原始收据和已知账。用只差声明版本的正反对照，不要求为此安装或运行 SDK，更不从版本字符串推断真实 SDK 身份。

**R21-03 · P2｜文件准入没有核对结果中“选中的响应”是否来自选中的收据。** Host 现在用选中收据生成 `modelRef.responseId/responseModel`（`orchestrator-v2.ts:238–245,287–293,395–403`）。文件端 `verify-contract-evaluation.mjs:190–209,241–257,300–318` 分别检查配置、每份原收据与聚合、报告与 Ledger，却未对照这两个响应字段。若同一文档的两笔响应标识不同，选中第二笔的结果错列第一笔的响应标识，即使读回诚实地证明了“所存结果就是这一份”，文件端也不能发现归属错误。当前 `frozen-reuse-receipt` **没有**该错误：结果确实对应第二笔。**最小修复：**文件端以 `projection.attemptId` 找到已经核过的收据，只比较该笔的两个响应字段，保持原有未报告即 `null` 的语义。用不同响应标识分别检验二次选中和首份回退；不要求所有模型都有非空、唯一的供应商 ID。

**R21-04 · P2｜首因码一致不能使含全局 fatal issue 的报告成为可发布的局部 partial。** `validation-report.ts:41–97` 检查分区及报告顶层 `outcome`，新函数按首条 `ruleId` 取码，却未对非 fatal 报告中的每条 issue 核实它确为对应局部槽位的拒绝。只有决定是否修复时的 `:100–140` 有更强检查；`result-v2.ts:84–96` 的单次 `initial` 不经过它。规则目录的全局 G01 和局部 V01 甚至都映射到 `ANALYSIS_SCHEMA_INVALID`。因此一份单次、非截断、其余投影合法的 partial 若同时记载全局 fatal issue，即使展示码、首因和报告摘要一致，也不应被事务/历史或 `verify-contract-evaluation.mjs:300–318` 认作合法领域结果。正常 Host 生成器对全局错误确实走 `failure(...)`，并非本轮观察到它生成了这种报告。**最小修复：**在共享的报告复验处核规则、stage、severity、scope/槽位与 outcome 的可共存关系；全局 fatal 不得出现在可发布的 partial，不能只核有限码，也不要把所有 `repairability=never` 都当成全局 fatal。配对合法局部拒绝与自相矛盾的报告；保留截断时真实的未验证槽位。

**R21-05 · P2｜两次候选摘要相同且都拒绝时，文件端可接受不相容的两份判定。** R20-04 的“同摘要却转接受”已修；其对照不是“任意两份拒绝报告都可回退”。`verify-contract-evaluation.mjs:300–318` 在第二份非截断报告仍为局部拒绝时只比布局，并各自核首因；不比较同摘要下两次实际拒绝了哪个槽位、哪条规则先失败。`result-v2.ts:110–126` 对两笔均拒的回退也只要求第二个首因属于领域码。同一文档、scope、规则及同一份完整候选经确定性 `validateCandidateV2`，不能在没有截断时无故得出另一套分项或领域首因。`m1-report-admission.test.ts:833–853` 是**两次相容**拒绝的正确正例。**最小修复：**同摘要且均有完整非截断报告时，比较能复验的分项、规则和首因（排除本来就不同的 attemptId）；仅持有选中报告的存储边界只核两笔记录已能证明的关系。补“两份分别合法、本应同判却异判”负例并保留原正例；不要简单禁止重复提交同一候选或要求保存原文。

**R21-N1 · P3｜辅助诊断把“没有到达领域验证”写成了“结果非法”。** 当前可直接核对 `D/owned-controls/frozen-second-no-receipt/cases/conference-review/operation.json`：`cause=MODEL_NETWORK_ERROR`、`resultFailure=null`，却另有 `validationFailure=B09_EVAL_RESULT_INVALID`。第二笔无收据、无领域报告，首笔合法 partial 已保留；`collect-contract-evaluation.mjs:498–507,575–590` 把“并非每次都有报告”的准入条件直接当成结果错误。它**没有**导致误准入或抹掉首因，故单列为诊断问题。建议让未到达与已检查但结果矛盾有不同表示，同时保持不启动下一 case、完整账 null 和原始网络首因。

### 执行证据与不批准的事项

- 核过 **19 份 command / 38 条 stdout、stderr** 的长度和摘要，按单项断言重算 **6 份 Vitest JSON**。实施方最终同身份整文件 **1283 + 55 = 1338/1338，36 文件、122 suites，0 failed/skip/todo，exit 0**。上次 1325 个路径＋具名断言全保留，增加 3 个 Host 例及 10 个 M1 文件例，不是所有老断言的内容都不变。另三个混合文件只选了 60 个非 SDK 例，17 个 SDK 例未选。定点 RED 的源码相对入场仅两份测试变化，实际 14 失败、4 个配对通过、71 未选；同组 GREEN 是 18/18 已选例通过，不是 89 例全跑。双构建、noEmit、格式、有限 263 文件扫描有当前 exit 0，不是完整安全审计或功能实测。
- **61.900 秒的含义：** `m1-report-admission.test.ts:32–54,361–386` 在真实正例及首次文件准入之后，仅在该文件内对同 root 复用已实际核验的 build 数据，结束再做真实 provenance 比对。中间各例仍走业务和文件校验，但不等于每次重新验证全部编译输入/产物。没有替换 verifier 的业务判定，四次独立产物命令不经 Vitest 的替身。单文件由旧目标 444.539s 降至 61.900s，未改 B09 300s 步骤限时，**不是**正式 B09 的耗时或结果，也不是激活 F07 复用。
- **当前四个持久控制：** `D/owned-controls/frozen-success`、`frozen-reuse-receipt`、`frozen-second-no-receipt`、`frozen-missing-tool-start` 分别 **46 / 46 / 25 / 16** 个报告文件引用均匹配。另核逐笔收据原字节、聚合、事件摘要、实际有报告的 attempt/候选/报告摘要及选中记录。两个正例均为两 PDF、2+1 次合成响应，经实际导入/解析、Host、SQLite 独立 PID 和文件 verifier，`contractAdmission=true / providerLiveAdmission=false / harnessPassed=false`。第二笔无收据的负例保留该笔无正文事件、首笔 2 请求已知小计、预留另列；首笔缺起点的负例仅派发一次、已知 2 请求、无 Run、无 AI 修订。两个负例均未启动另一个 case，文件端报 `B09_EVAL_CASE_INCOMPLETE`。这些是**实施方**的存档，不是审查者重跑。合成 ACK/receipt/workerExited/usage 不证明真实 SDK settled、OS worker 退出或账单。
- **门槛不变：** 普通全源与严格 A 的 B01–B09 九叶均 `not_run`，正式 counts/exit 为 null，0 个正式工件。F03-BASE 只是有限开发就绪，F03/F04/F05/F03-INTEGRATE 仍进行中；worker-v2/ModelService、两协议 §50、七财务码的领域表示、完整 F06、F07/F08、S1–S7、当前包/适用外证与声明、F09/F11 均不能由本次代码审查替代。SDK-R 的 connection/managed/catalog 三项仍分别阻断，无新范围、窗口或 slot；F10 无新 D2。既有 R8-01/02、父 R5/E01、F02-01 不自闭。
- 本增量未改 v1/SQL、科学 golden、历史四字段（标题、发表时间、作者、第一署名机构或明确缺失）、PDF/version/parse/block 及解析器页/坐标、同一引用支持数值/完整单位/条件的要求。人工卡头/元数据/分类、notes、旧 Run 及无模型历史读取仍须保护。备份一致快照、GC 固定对象、manifest 最后提交、新目录恢复与 DOI 公网/已验地址/TLS/逐跳控制均未改；用户内网备份非 DOI 信任域。这些未改项不报作新实测。ADR003→002：B02/B13/G-B 可用 Windows 开发机真实包，但包内 runtime、单独授权的系统凭据跨进程读及仅自建项清理不免；干净 Windows/no-Node、独立 VM、小分发留 V01/V02。macOS/Debian 原生延期，不免代码和独审；签名及三端 Actions Release 产物只在发行阶段到期，构建不是功能或发行授权。

**交回原实现会话：**优先处理收据通知/异常返回边界，再统一两端对同一笔收据和领域报告的判断，保留已有的成功、停止与合法回退。以同一冻结 source/build 提交上述配对控制和真实增量再复审，无需调用真实服务或恢复旧授权。本会话仅核本地文件与只读 Git，没有运行项目测试、构建、数据库、SDK、collector/verifier、工件脚本或外部服务，未读/hash/copy Key 或认证材料。唯一仓库写入为追加本节；保留 R1–R20 的 **375,655 字节**（SHA-256 `159c2dca75fa653a0a2c405109dbaf05022dd9c7e3fc756775c637fc1cef4fd6`）。未修改源码、测试、status 或 Gate；FIX-2 仍 `review`、父 B09 仍 `blocked`，不批准 M1、后轮或发行。

## R22 — §38：R21 整改的离线复审（2026-11-18 冻结目标）

**代码：`changes_requested`（5 项 P2）；验收：`needs_evidence / blocked`。** R21 的原反例在这次冻结目标上有修复证据。尤其是第二笔已通知收据、终态不完整、随后抛出网络错误的归档控制：Host 保留两笔共 4 个已知请求，没有提交旧 Run 或 AI 修订，也没有进入下一 case。这解决了生成端在该条件下错误回退的问题。它不证明文件准入会检查通知后发生的所有错误，也不证明损坏的历史记录必被拦截。下列发现是对当前代码的静态判断，不是审查者复现或一次已发生的泄露、错账或错发。

### 身份、范围与增量归属

本次沿用**未参与实现的 R18–R21 审查会话**；交接记载整改由用户启动的原 Sol Orca Pi 实施。本会话不是第二位审查者，不替代 F09/F11。宿主可见 `PI_MODEL=gpt-6.2-astra`、`PI_PROVIDER=openai-codex`、session `01a1ec7b-d2d1-7117-abd2-cccc387a9c53`，仅为可见标签，不认证后台路由或人员身份。未切模型、创建 Agent 或委派。按 ADR003→002、`AGENTS.md`、`status.rounds.B09.repairRound`、实际轮次 §38、FIX-2 计划及 11-18 执行修订、设计与 ADR013/014 锁定目标。以下 **D** 指[本次冻结目录](../../../artifacts/B09/B09-FIX-2/20261118T161700Z-r21-remediation/)；[实施交接](../../../artifacts/B09/B09-FIX-2/20261118T161700Z-r21-remediation/R21-remediation-handoff.md)和[逐项处置](../../../artifacts/B09/B09-FIX-2/20261118T161700Z-r21-remediation/finding-disposition.json)是待核声明，不代替源码、文件或执行证据。

| 核对项 | 追加本节前的结果 |
|---|---|
| Git | 入场及复审为 `main` / `419323634caa5a0141882bf9567b378fd05209ee`；index 空，29 项 tracked 修改、331 项 untracked。porcelain-v1 全路径 NUL 状态流 SHA-256 `904c264c94826341eb64b5ba254793b1e48f0ff89d344106f76ea1203d77cafe`。路径状态不变不代表内容不变。 |
| HEAD diff | 排除 PowerShell、`.env` 类路径。`D/entry-public.diff` 与前轮终态逐字节相同，1,493,379 字节 / `30d4ac72fa6a4a9d1c2f0496ba66c6c7bb0fc70593db0a0e38821c7cb0afdc15`；实取当前 diff 与 `D/final-public.diff` 相等，1,505,057 字节 / `ae57485726f95f6eb813979f9f33c1dea27b72705f0b033d699125d6f1ed5625`。两者都不包含未跟踪源码的内容。 |
| 真正的 §38 增量 | 300 份物理前像逐项匹配；从前像重建的 **14 项**差异与 `D/implementation-incremental.diff` 逐字节相等（98,104 字节 / `b5cf423a618604d6e7bbaaea6f8f1bd4c434b1e16e8da3504d292c54a2b8d402`）。10 份源码：契约 `analysis-contract.mjs/.d.mts`，Host `orchestrator-v2 / result-v2 / validation-report`，工具 `collect-analysis-evidence / collect-contract-evaluation / verify-contract-evaluation`，测试 `m1-report-admission / pipeline-e2e`。**10 份均在入场时已存在且未跟踪；没有新增或删除源码。** 其余是 status、两份轮次登记、Host build receipt。九叶原已声明这些输入，`tools/harness/rounds.json` 未改；status 去掉本 repairRound 后与前像相同。 |
| 冻结身份 | R21 仅审 `39efa9d0… / 3c6e9664…`。本次独立枚举 294 source 得 **`41e1a96e527b646b3fd9689c27e460f513b18277e3f86c684d6b6300c97df49c`**；`services/host/dist/build-manifest.json` **`0457cadb3d978d4d524d851ab08177f7cc76c8e2214e1e32733bd9ed7b132867`**。1654 compiler inputs、157 outputs、15 target、656 个本阶段及 563 个上阶段封存 artifact 均匹配。逐文件前后哈希见 `D/phase-delta.json`（`1f1deb761d6346e4bfd0757bfdad2ca0139954cdb90d10e18306aa3745a96112`）；`D/review-fingerprints.json` 为 `f7665f41bc6c5fe94898f5cfe4a6219c946cb3e204e03229eddcfa5fd486318a`，`D/validation-summary.json` 为 `14812c7da8f3db7d1be6ff46eb04ff48f61e2be36e809d2c2674ec020546c6bf`。均为本地字节身份，不是签名。 |

### R21 六项的限定结论

- **01 / 02：** `collect-analysis-evidence.mjs:93–138,219–260` 仅在显式 fixture 通知收据时封闭该笔事件窗口；后到事件不再补进轨迹，只记不完整。`orchestrator-v2.ts:193–213,239–257,345–366` 让 Host 先结算，正常返回在使用候选前复核；已结算后遇可回退的普通错误，也先查通知时及返回前的见证。命名 profile 的 SDK 声明由生成与文件谓词共用。归档中通知过早、缺工具起点、版本不符各只派发一笔，保留已知 2 请求、0 Run / 0 修订；已通知后异常的两笔保留 4 请求、0 Run / 0 修订。`m1-report-admission.test.ts:758–835` 还覆盖通知时完整但随后有晚到事件再抛错。不把版本字符串当 SDK 实测。
- **03：** `verify-contract-evaluation.mjs:298–306` 按 `projection.attemptId` 对照已核验的那张收据，比较 `responseId`、`responseModel`；二次选中与首份回退不再借用另一笔的标识。`m1-report-admission.test.ts:838–864,902–926` 保留未报告即 `null`，没有要求供应商 ID 唯一或非空。
- **04 / 05：** `validation-report.ts:44–147,175–200` 的共用复验拒绝全局 fatal 混入非 fatal 报告、错 stage、把拒因指向已接受槽位等原反例；局部不可修不一概升 fatal，截断仍可保存为产品 partial。`verify-contract-evaluation.mjs:307–329` 对同摘要完整报告只排除 `attemptId` 后比较其余内容；存储端 `result-v2.ts:119–128` 已拒同摘要拒绝却首因不同。事务及损坏历史负例在 `pipeline-e2e.test.ts:590–685`；合法同判回退仍保留。不可由此推断两层已核完手上所有可证关系（见 03–05）。
- **N1：** `collect-contract-evaluation.mjs:499–518,583–609` 已区分未到达验证和已有材料互相矛盾。`D/owned-controls/frozen-second-no-receipt/cases/conference-review/operation.json` 实际为 `cause=MODEL_NETWORK_ERROR`、`validationFailure=null`、`notReachedValidationAttempts=[2]`；保留首份 partial、2 请求已知小计、完整账 `null` 和另列的预留。旧问题不再记为当前诊断错误。

### 仍需整改的静态发现

**R22-01 · P2｜Host 已拒绝的收据对象仍会写入诊断文件。** `tools/analysis/collect-analysis-evidence.mjs:213–239,321–327` 在通知 Host 前保存适配器交来的对象引用；如果 Host 因对象结构不安全而抛错，`finally` 仍用同一对象写 `model-receipt.json`。Host 的字段白名单和纯数据快照在 `services/host/src/analysis/attempt-ledger.ts:321–334,603–625`；fixture 的文件写入却直接序列化对象（`tools/analysis/collect-contract-evaluation.mjs:149–161`）。因此**财务上正确拒绝，不等于文件里只剩准许的元数据**：不合规的额外字段可能落盘，序列化也可能访问本应拒绝的访问器。这是前像已有、与本次通知路径共用的问题；未发现七个自有工件有此情况，也没有读取或证实任何真实秘密。**最小修复：**诊断写入只接收已过字段、纯数据及大小检查的不可变快照；连安全快照也没有时只记有限失败码/索引，不再序列化原对象。用自有无敏标记区分“安全可保存但未完整结算”和“结构不安全不可保存”；不要为 unknown 补账，也不要丢掉已经安全结算的原字节。

**R22-02 · P2｜文件准入只看到通知前的事件，没有核对已留存的晚到标记。** `collect-analysis-evidence.mjs:247–260` 有意不把通知后的事件加入数组。若通知前数组已以 `model-settled` 正常结束，单看该数组无法知道之后是否又有事件。生成端以 `trace.incomplete` 拒绝，并在 `collect-contract-evaluation.mjs:583–609` 把受影响的 attempt 索引写入 `operation.json`。文件端 `verify-contract-evaluation.mjs:65–92,241–257,298–305` 校验所列文件的哈希，但只对事件数组及收据运行成功谓词，未要求或读取这项标记。故一份其余成功材料齐全、**自身又明记晚到事件**的报告，文件端不能用这项矛盾拒绝它。现有失败报告在顶层即被拒，不能测试这个成功分支。**最小修复：**使通知窗口的完整性成为显式 fixture 文件准入的必要、按次绑定的见证；缺证或记有晚到事件时不得成功。配对保留“及时终态且无晚到”与“同样的已封存终态但另记晚到”，不保存晚到正文，不改 v1 或真实 SDK。

**R22-03 · P2｜同候选回退时，存储端还能核验第二份报告摘要，却只比较了首因。** `result-v2.ts:84–128` 在 `fallback_previous`、两笔同候选且都拒绝时接受相同的 `firstFailure`，不校验第二条 `validationReportDigest` 是否对应同一判定。首份报告完整、非截断且就在 Run 内；按当前确定性契约，第二份的唯一预期差别是 **attemptId**（`validation-report.ts:195–200`，写端 `attempt-ledger.ts:768–796`）。因此不用读取被拒正文，也不用从摘要反推报告：用首份报告和第二个 ID 即能算出所期望的摘要。若第二条首因仍对但摘要与期望不符，文件端有双报告会拒，事务/历史入口 `database.ts:759–781,834–846` 却接受这种内部矛盾。**最小修复：**仅对上述同候选、实际完成领域判定的回退关系，比对按第二个 ID 计算的报告摘要；配对合法同判和“首因相同、次报告身份不符”。不要把要求套到缺收据、缺领域报告或不同候选。

**R22-04 · P2｜候选摘要改变时，文件端允许原本冻结的非目标项由接受变成拒绝。** Host 的 `repair-feedback.ts:101–145` 校验所有非目标项的内容未变；规则、绑定及 scope 相同且两次都完整验证时，首份已接受的非目标槽位必然仍被接受。文件端 `validation-report.ts:203–224` 只比布局和非目标标签维度，`verify-contract-evaluation.mjs:316–327` 又仅在**相同摘要**时比较完整判定。条件是首份有可修局部拒绝、第二份候选摘要不同、仍拒绝并回退；即使后份把原先已接受的非目标槽位列作拒绝，而两份报告各自结构正确，文件端仍缺这一项跨报告检查。不同摘要本身并非错误。**最小修复：**两份完整非截断报告间要求首份 `acceptedItems` 在第二份仍被接受；可修改的仍是首份拒绝目标。用“仅目标改变并仍被拒”的合法回退作对照。这里只验证报告能证明的判定，不宣称能据此证明非目标正文逐字相同。

**R22-05 · P2｜局部规则 V04 仍能被挂在不适用的分区。** 目录 `packages/contracts/src/analysis-contract.mjs:84–89` 和生产判定 `validation-report.ts:444–450` 明确 V04 只适用于 **D1** 的数值要求。新 `localIssueSlot`（同文件 `:44–73,110–119`）检查 claim 索引、stage、严重度等，但未利用报告自带的 `layout.sections[sectionIndex].kind`。因而局部 partial 的被拒槽位即使位于 `methods` 等非 D1 分区，仍可被一条 V04 解释；码和摘要一致并不能使这个原因成立。事务重验的是保留的事实，不会重验已被占位的被拒正文（`result-v2.ts:309–333`）；文件端亦调用这一共享报告读者。**最小修复：**在共用复验处核对这条已知的规则适用条件及对应路径，不增加科学规则或扩大 golden。配对“D1 缺数值”与“非 D1 槽却声称 D1 缺数值”，保留合法局部拒绝和人工内容。原 R21 的全局/局部混用确已修复，这里是另一条可直接从报告布局核验的矛盾。

### 测试真实性、任务边界与交接

- **实施方执行，本会话未重跑。** 逐份核对 22 份 command 的 argv、执行入口文件摘要、退出和 44 条 stdout/stderr 的长度/摘要；从 6 份 Vitest JSON 重数具名断言。定点 RED 相对入场只改两份测试：**13 项业务失败、4 个配对通过、86 未选**；同组修后 17/17 已选通过。最终整文件 **1287＋65＝1352/1352，36 文件、122 suites，0 failed/skip/todo、exit 0**；原 1338 个路径＋具名用例保留，新增 Host 4、文件 10。另三个混合文件选中 60 个非 SDK 例通过、17 个 SDK 例未选，不算整文件通过。双构建、noEmit、格式与有限 263 文件扫描 exit 0，不是包实测或完整安全审计。
- **控制的适用范围。** `D/owned-controls/frozen-{success,reuse-receipt,second-no-receipt,missing-tool-start,receipt-before-settled,wrong-sdk-declaration,notified-then-error}` 依次有 **46 / 46 / 25 / 16 / 16 / 16 / 25** 个报告引用；已核其字节摘要、当次 Ledger/原收据/事件、实际已有的报告与选中响应。两份正例均为两 PDF、2+1 次合成响应，经实际导入/解析、Host、临时 SQLite 独立进程读回及文件 verifier，只得到 `contractAdmission=true / providerLiveAdmission=false / harnessPassed=false`。五份负例均未开下一 case，文件入口拒 `B09_EVAL_CASE_INCOMPLETE`。七组自有控制不经 Vitest 替身；M1 单文件的 72.873s 则包含该测试文件内复用已核验的 build 见证（前后真实校验），不是正式 B09 在 300s 限时下的运行结果。合成 ACK、`workerExited`、usage 均不是 SDK settled、模型 worker 的 OS 退出或账单。
- **未扩大验收。** `tools/verify-b09.mjs:216–246` 仍只在显式 `contract_fixture` 才交给 v2 文件入口，默认 `provider_live` 拒绝 v2；旧 v1 正式单收据约束未改。普通全源及严格 A 的 B01–B09 九叶均 `not_run`，counts/exit=null，0 正式工件；F07 复用未激活。F03-BASE 只是有限开发就绪，F03/F04/F05/F03-INTEGRATE 仍进行中。真实 worker-v2/ModelService、两协议 §50、七财务码、完整 F06、S1–S7、当前包及适用外证/声明、F09/F11 仍欠；SDK-R 的 connection/managed/catalog 三风险分别阻断，无新 slot/绝对窗，F10 无新 D2。旧 R8-01/02、父 R5/E01、F02-01 不自闭。
- **产品及平台边界。** 本增量未改 v1/SQL、科学参考、标题/发表时间/作者/第一署名机构或明确缺失、PDF/version/parse/block 与解析器页/坐标、同条引用支持数字/完整单位/条件的要求；不以导入时间替代发表时间或猜机构。人工卡片修订、元数据、分类、notes、旧 Run 的无模型读取仍须保留。备份的一致快照、GC 固定对象、manifest 最后提交与新目录恢复，以及 DOI 公网固定已验地址/TLS/逐跳检查、内网备份独立信任域、三端凭据适配均未改；这些不是新增实测。ADR003→002：B02/B13/G-B 可用开发机真包，仍须包内 runtime、单独授权的系统凭据跨进程读及仅清理自建项；干净 Windows/no-Node、独立 VM 和小分发留 V01/V02。macOS/Debian 原生延期，不免代码和独审；签名与三端 Actions Release 产物仅发行阶段到期。构建不是功能或发布授权。

**交回原实现会话。** 先修不安全收据的诊断保存和通知窗口的文件见证，再在现有共享报告/存储入口补三项一致性约束及配对负例。提交同一新身份的物理前像、实际增量和产物再复审，不需要真实服务、凭据或新预算。本会话未执行项目测试、构建、SDK、数据库、collector/verifier、工件脚本或外部调用，未读/hash/copy Key 或认证材料。仓库仅追加本节；R1–R21 原 **393,238 字节**（SHA-256 `10e490ba01544cdb6fb9271741356ae40db5599a8adc03b4b48f42959d1b65fc`）保留。不改源码、测试、status、Gate 或 index；FIX-2 仍 `review`、父 B09 仍 `blocked`，不批准 M1、Gate 或发行。

## R23 — §39：R22 五项整改的离线复审（2026-11-18 冻结目标）

**代码：`changes_requested`（5 项 P2 静态发现）；验收：`needs_evidence / blocked`。** R22 五个原反例在本次身份上均有针对性修复证据。仍有两条重要界线：适配器的一笔调用返回，不等于同一 case 再也收不到该笔事件；拒绝生成成功报告，也不等于已经保存了失败账本。下面单列当期工件确证的失败保存缺口 E1，不把它重算成新的财务码或新的测试失败。

### 审的是哪一份实现

依据 ADR003→002、`AGENTS.md`、`docs/harness/status.json` 的 `rounds.B09.repairRound`、实际轮次 §39（`docs/harness/rounds/B09-FIX-2.md:607`）、FIX-2 计划、11-18 执行修订、设计及 ADR013/014。本次沿用**未参与实现的原 R18–R22 审查会话**，不是第二位审查者，也不是 F09/F11。交接记载实施方为用户启动的原 Sol Orca Pi。宿主可见 `PI_MODEL=gpt-6.2-astra`、`PI_PROVIDER=openai-codex`、session `01a1ec7b-d2d1-7117-abd2-cccc387a9c53`；这是可见标签，不是后台路由或人员认证。没有切模型、建 Agent 或委派。

下称 **D** 为[本次冻结目录](../../../artifacts/B09/B09-FIX-2/20261118T173655Z-r22-remediation/)。[实施交接](../../../artifacts/B09/B09-FIX-2/20261118T173655Z-r22-remediation/R22-remediation-handoff.md)与[五项处置](../../../artifacts/B09/B09-FIX-2/20261118T173655Z-r22-remediation/finding-disposition.json)均与实际文件对照，不单凭声明判定。

| 核对项 | 追加本节前的字节核验 |
|---|---|
| Git 与前一身份 | `main` / `419323634caa5a0141882bf9567b378fd05209ee`；index 空。29 项 tracked 修改、331 项 untracked；全路径 porcelain-v1 NUL 状态流 SHA-256 `904c264c94826341eb64b5ba254793b1e48f0ff89d344106f76ea1203d77cafe`。R22 只审 `41e1a96e… / 0457cadb…`，即使 HEAD 和路径状态相同也不沿用结论。 |
| 真正增量 | `D/before/` 的 300 份物理前像匹配 `entry.json`。重建 13 项差异，与 `implementation-incremental.diff` 逐字节相同：93,823 字节 / `284d697e477eab01ef779ee79b98b6fb0848470412fa53318a534975d6e6c38a`。**9 份原有未跟踪源码改动，无新增/删除源码**：Host `attempt-ledger / orchestrator-v2 / result-v2 / validation-report`；工具 `collect-analysis-evidence / collect-contract-evaluation / verify-contract-evaluation`；测试 `m1-report-admission / pipeline-e2e`。其余是两份轮次登记、status 及 Host build receipt。九叶 `sourceFiles` 已声明全部九份源，`tools/harness/rounds.json` 未变；status 去掉本 repairRound 后与前像相同。其余既有 dirty 改动不归于本次。 |
| HEAD diff | 排除 PowerShell 和 `.env` 类路径。`D/entry-public.diff` 等于上阶段终态：1,505,057 字节 / `ae57485726f95f6eb813979f9f33c1dea27b72705f0b033d699125d6f1ed5625`；实取当前 diff 等于 `D/final-public.diff`：1,516,340 字节 / `bd064acceb2e69a9103ff62103a33b23ffa52fbeb5104970f325fe3a05d4cd06`。该 diff 不包含未跟踪源的内容。 |
| 本次冻结身份 | 独立枚举 294 source 得 **`2926f0d9dfdb234ebdde0236040740c0a6da1ec2c1b5aa6a7e6563426afbc04d`**；`services/host/dist/build-manifest.json` **`a01243b881d1cbf5a967b3194b3424fba1dac9101c235a2c7831a79d92774ae5`**。1654 compiler inputs、157 outputs、14 target、668 份本期及 656 份上期封存工件匹配。逐项前后身份见 `D/phase-delta.json`（`2c6d08b809cdf23926c7d5eb41cb12b9947395e450a06c0fed27c3350c302216`）；`D/review-fingerprints.json` 为 `50833579c4cdfee52f49aa47008e47a89118ff89c892ec0802d20e65f5904ff1`，`D/validation-summary.json` 为 `7d333231af4dcd8a11d9f38adf21868ad551acc6ac24b61e731f9d0f4f1281ba`。本地摘要不是签名。 |

### R22 五项：哪些反例已经拒绝

- **01 收据诊断。** `tools/analysis/collect-analysis-evidence.mjs:218–257,334–350` 在显式 fixture 的 sink 前固定字符串，不再在 `finally` 序列化原收据引用。`services/host/src/analysis/attempt-ledger.ts:207–293,321–367` 与 `orchestrator-v2.ts:209–224` 拒绝额外字段、访问器、非法嵌套及超过含 LF 在内的 24,576 字节上界；`tests/analysis/m1-report-admission.test.ts:833–901` 的访问器读次为零。两组自有负例区分了“不安全，连诊断收据也没有”与“`usage=null`，只留安全诊断”。这解决了原对象误写，不代表字段值契约、已入包诊断文件或失败全账均通过。
- **02 通知窗口。** `tools/analysis/collect-contract-evaluation.mjs:494–507,609–621` 按次关联窗口与 `attemptId`、原事件文件摘要；`tools/analysis/verify-contract-evaluation.mjs:231–281` 实际读取 `operation.json`。原事件字节仍以 settled 结束，但另有已记录晚到/不完整索引、缺窗口、串 attempt 或错摘要时，成功分支拒绝。`frozen-late-after-settled` 的第二笔是在适配器返回**之前**产生晚到事件：保留 4 个已知请求、0 Run/AI 修订、不启下一 case。它不覆盖已经返回的前一笔在同一 case 内又发回事件。
- **03 同摘要回退。** `services/host/src/analysis/result-v2.ts:84–133` 对实际到达领域验证的同摘要二次拒绝，使用选中首报告和第二个 ID 复核 `validationReportDigest` 与首因，不套给无收据或不同候选。`tests/analysis/pipeline-e2e.test.ts:686–769` 经过真实事务入口和损坏历史读入口；同时保留合法 partial、人工分类及 note。不是从摘要恢复被拒正文。
- **04 非目标项。** `verify-contract-evaluation.mjs:335–361` 在两份完整、同绑定的报告间检查首份 `acceptedItems` 仍全部接受；同候选还须同判。`m1-report-admission.test.ts:949–1021` 区分“只改目标、仍拒绝而合法回退”与已接受的 claim 或分类槽变为拒绝。不据此宣称两份报告证明了非目标正文逐字相同。
- **05 V04 位置。** `services/host/src/analysis/validation-report.ts:44–71` 现只把 V04 接到 D1 的 claim、字段 `numbers`、`numberIndex=null`。文件与事务/历史均走共享读者；原非 D1、错误字段反例已拒，合法 D1 缺数值仍可生成局部 partial。

### 仍需整改：条件、影响与最小修复

以下五项为静态结论。没有运行变异或复现，没有证据显示当前归档发生了泄露、错账、错发或用户库损坏。

**R23-01 · P2｜白名单检查了字段名，但若干字段仍可装入不属于它们的值。** `attempt-ledger.ts:337–366` 对 `activeTools` 只查元素是字符串；对其余大部分字段通用地放行 null、字符串、数字或布尔值。`packages/contracts/src/ipc.d.ts:237–242` 对 `sessionStored`、`contextFileCount`、`extensionCount` 则有明确的 `false/0/0` 声明。例如计数栏中的普通文本仍会被当作安全元数据写盘。即便没有任意文本，一张自称启用了持久会话、或自称没有活动工具却见证了 submit 的收据，在其余结算条件成立时，也未被 fixture 成功谓词排除（`collect-analysis-evidence.mjs:93–139`；`verify-contract-evaluation.mjs:291–328`）。**最小修复：**保存前按字段检查实际数据类型和允许的工具名；成功准入再核有限隔离声明及事件用到的工具确在声明内。区分“可安全记录但声明不成功”与“连诊断值也不合规”；保留已知结算和合法 `usage=null` 诊断。不要求合成 fixture 声明与旧 v1 完全相同的工具清单，不把声明当作 OS 隔离证明。

**R23-02 · P2｜同一 case 尚在运行时，已返回那一笔的迟到事件会被静默丢弃。** `collect-analysis-evidence.mjs:264–277,333–335` 先查 `finished` 并返回，之后才有 `eventAfterReceipt/incomplete` 标记。若第一笔正常通知、返回并获准修复，而**第一笔的**事件回调在第二笔正在执行、尚未发布时到达，这个回调仍在当前操作内可观察，却不会留下标记。Host 核当次见证（`orchestrator-v2.ts:197–206,251–265`），最终窗口又来自上述标记（`collect-contract-evaluation.mjs:494–507`）；因此两份表面完整的窗口可被当作成功。**最小修复：**在本 case 有效期内，对已封闭 attempt 的事件只锁存按次违规位，不取正文；在仍可阻止的派发/发布边界及封存前复核。用“前笔按时结束且无后续回调”与“它的回调在第二笔结束前到达”配对。不要无限等待未来事件、追溯撤销已合法完成的事务或延长截止。

**R23-03 · P2｜文件端检查的是领域收据，不是随成功报告收进来的诊断收据。** 生成器在 `collect-analysis-evidence.mjs:218–251` 写 `attempts/N/model-receipt.json`。文件入口 `verify-contract-evaluation.mjs:65–73,257–296` 虽核所有声明文件的摘要，但做安全形状检查的是另一份 `domain-model-receipt.json`；聚合也是与后者对照。若同一报告内诊断副本与正确的 Host 收据不一致，单文件摘要均匹配也不能发现该矛盾。两个实际正例中副本**确实相同**，并非已发现坏文件。**最小修复：**对成功材料中列入收据诊断的那份文件，按同 attempt 核安全规范和字节一致性；若把它定义为可选，至少不可让已列入且不一致的副本随成功报告获认可。仅比较既有有界材料，不把诊断提升为财务来源，也不对安全但结算未知的失败样本强求领域收据。

**R23-04 · P2｜文件成功分支不排除 `operation.json` 明报的领域验证失败。** 写端 `collect-contract-evaluation.mjs:510–536,594–621` 在成功时各阶段无失败，且没有未到达验证或截断的 attempt。读端 `verify-contract-evaluation.mjs:231–251,335–361` 已核通知窗、`protocolFailure` 及各份实际报告，却不对照同文件的 `validationFailure`、`notReachedValidationAttempts`、`truncatedAttempts`。因此材料一面有两份完整验证报告，一面又明记某笔未到达验证，仍缺针对这组互斥事实的拒绝。**最小修复：**成功入口把这些有限字段与实际报告、步骤核对；同样不得同时声称本次 result/readback 失败和成功。不能要求账本中每笔 `firstFailure` 都为 null——首笔确实被领域拒绝、修复后成功或合法回退都是正例。

**R23-05 · P2｜同一 D1 槽仍可同时被报告为“没有数字”和“某个数字有错”。** `validation-report.ts:451–476` 仅在 `numbers` 为空时产生 V04；带 `numberIndex` 的数字规则仅在遍历实际数字时产生。共享读者 `:44–71,117–127` 逐条核归属并检查被拒槽有理由，但不同理由落在同一槽就不再检查是否互斥。两类理由各自字段和分区正确、却属于**同一 claim** 时，不可能来自这次生产判定。事务及历史只重验保留的事实（`result-v2.ts:311–340`；`services/host/src/storage/database.ts:759–785,834–846`）；文件也用同一报告读者。**最小修复：**按槽拒绝 V04 与必须有具体数字项的理由并存。保留不同 claim 各自合法、以及同一 claim 确可共存的多种理由；不读取被拒正文，不改科学规则或 golden。

### E1：拒绝成功不等于封存失败（已有 F04 / F03-INTEGRATE 债务的当期实证）

`D/owned-controls/frozen-unsafe-receipt/` 与 `frozen-safe-unknown-usage-checked/` 的实际输出均只进入首个 case/首笔，0 Run、0 AI 修订，**没有** `report.json`、`attempt-ledger.json` 或该笔 `events.json`，结果是 `B09_EVAL_LEDGER_REQUIRED`，不是文件 verifier 对一份失败报告作了拒绝。前者保留有限 `receiptDiagnosticFailure` 及诊断事件样本、没有收据文件；后者有 `usage=null` 的诊断收据，`attempt-diagnostics.json` 为 `[]`。不能把这两项算成 ADR013 §7.1 的完整失败封存，也不能推断消费为零。

原因可定位：`attempt-ledger.ts:711–714,847–896` 保留财务首因 `ANALYSIS_USAGE_INVALID`；当前 `analysis-attempt-ledger-v1.schema.json` 的 `failureCode` 不表示它，领域投影失败不应被改写成另一个原因。`orchestrator-v2.ts:151–164,368–376` 先取领域快照，`collect-contract-evaluation.mjs:327–350` 对空或落后一笔的 `latest` 先退出，随后才有最终账本、收据和事件的逐笔保存。**若问题发生在已有一笔已知结算之后**，已有诊断副本不等于持久的已知小计；首份领域账本也不能当成全部尝试。这一续次条件是静态判断，不是上述两个首笔工件的观察。按原任务接回财务首因、已结算原收据及有界失败投影，分别验证首笔与续笔、已知小计/全账 null/预留分列；在领域表示完成前如实标缺，不猜映射、不建第二本账、不把停止下一 case 说成完整保存。

### 执行证据及不能批准的事项

- **实施方执行，审查者未重跑。** 核 24 份 command（含登记）与 pre 的 argv、入口文件摘要、退出码及 48 条 stdout/stderr 字节数/摘要；逐份从 7 份 Vitest JSON 重数断言。定点 RED 时相对入场仅改两份测试：14 个业务失败、5 个配对通过、99 未选。首次复测有 3 个 note 断言将 SQLite 序列化值当成对象，保留非零退出；纠正该断言后同组 19/19。最终整文件 **1290＋77＝1367/1367**（36 文件、122 suites、0 failed/skip/todo，退出 0）。按路径＋具名断言多重集合保留原 1352 个，新增 Host 3、文件 12。三个混合文件另选 60 个非 SDK 例、17 个 SDK 例未选，不能并作整文件通过。首轮安全 unknown 控制器摘要读取失败另行保留，不是产品 RED；入场采证超时亦不计测试。
- **工件覆盖。** `D/owned-controls/frozen-{success,reuse-receipt,second-no-receipt,receipt-before-settled,late-after-settled}` 有 **46/46/25/16/25** 个报告引用，另两组无报告如 E1。已比对实际文件摘要、逐次账本、诊断与 Host 收据字节、聚合、按次窗口及原事件摘要、已有验证报告与适用读回。两个正例均是两 PDF、2+1 合成响应，经过实际导入/解析、Host、临时 SQLite 独立进程读回及文件 verifier，仅得 `contractAdmission=true / providerLiveAdmission=false / harnessPassed=false`。次笔**确无收据**的对照保留首份 partial、已知 2 请求、另列预留、完整账 null，首因是网络错误；通知过早/次笔通知后晚到两例分别保留已知 2/4 个请求，无 Run/AI 修订。三项有报告的负例均未开下一 case，文件入口拒 `B09_EVAL_CASE_INCOMPLETE`。合成 ACK、settled、workerExited 和 usage 不是 SDK 终态、模型子进程 OS 回收或账单。
- 锁定 Node 24.22.2 的双构建、noEmit、格式、有限 263 文件扫描退出 0，不是完整安全审计或随包实测。M1 单文件 **61.021 秒**：`m1-report-admission.test.ts:32–53,411–433` 只在先真实核 build、真实正例准入后对该文件同 root 矩阵复用见证，结束再真实核；指定读回负例另有时钟/子进程注入。七组独立产物命令不经 Vitest 替身。B09 的 300s、读回的 5s、合成批次的 60s 未放宽；单文件耗时不是正式 B09 耗时，F07 复用未启。
- **产品范围未扩。** 本增量未改 v1/SQL/科学参考；历史仍要求标题、发表时间、作者、第一署名机构或明确缺失，不借导入时间或猜测机构。事实须绑定 PDF hash/version/parse/block 及解析器页/坐标；数字、完整单位、条件须同一引用支持。人工修订、元数据、分类、notes 及无模型读旧 Run 不因重跑改写。备份一致快照/GC 固定对象/manifest 最后提交/新目录恢复、DOI 公网固定已验地址/TLS/逐跳控制与内网备份独立信任域、三端凭据适配均非本次变更，不记作新增实测。
- **阶段与权限。** 默认 `provider_live` 仍拒 v2（`tools/verify-b09.mjs:216–246`），合成入口不授 D2。普通全源及严格 A 九叶 B01–B09 仍 `not_run`，正式 counts/exit=null、0 正式工件。F03-BASE 只属开发就绪；F03/F04/F05/F03-INTEGRATE 仍在进行。worker-v2/ModelService、锁定 SDK 两协议 §50、七财务码、完整 F06、F07/F08、S1–S7、当前包和适用实证/外证/声明、F09/F11 均不借本节接受。SDK-R 的 connection/managed/catalog 风险分别阻断，无新范围、绝对窗或 slot；F10 无新 D2。FIX-1 的终止不是接受；父 R5/E01、R8-01/02、F02-01 不自闭。
- ADR003→002：B02/B13/G-B 的 Windows 开发证据可用真实开发机随包报告，仍须核包内 runtime、另获系统凭据跨进程读及仅清理自建项的授权。干净/无预装 Node 的 Windows 独立 VM 和小分发留 V01/V02；macOS/Debian 原生实测延期，不免代码与独审。签名及三端 Actions Release 产物仅发行阶段到期；编译、业务实测、独审、Gate 与公开发行分别判断。

**交回原实现会话。** 先处理收据实际字段与两份文件的一致性、同 case 跨 attempt 的晚到标记，再补 operation/验证报告的互斥约束；将 E1 随原财务表示债务取证。配对正负例后交新身份、物理前像、阶段 diff 和封存工件再审，不需要真实 provider、系统凭据或新增预算。本审查只读 Git/源码/归档，没有执行项目测试、构建、SDK、数据库、collector/verifier、工件脚本或外部调用，未读/hash/copy Key 或认证材料。仓库只追加本节，R1–R22 原 **408,960 字节**（SHA-256 `1dfe72207cefe5ea39243b2484f76171d476a77efdbccf05916dd0b362f91a08`）保留；不改源码、测试、status、Gate 或 index。FIX-2 仍 `review`、父 B09 仍 `blocked`；不批准 M1、Gate 或发行。

## R24 — §40：R23 五项整改与 E1 首笔／续笔证据复审（2026-11-19 冻结目标）

**代码：`changes_requested`（6 项 P2，另有 1 项 P3 失败诊断）；验收：`needs_evidence / blocked`。** R23 五个原反例在新身份上都有针对性的修复证据。尤其是前一笔的**事件**在第二笔执行中迟到：归档显示已知 4 个合成请求，0 Run、0 AI 修订，未开下一 case。但同样发生在两笔之间的重复**收据通知**仍有一条不留下失败标记的路径。E1 的首笔和续笔现在都有证据：Host 的账务观察正确保留了未知量，最终失败账本仍未写出。不能把其中一件事当成另一件事通过。

### 身份、前像和实际改动

本次沿用未参与实现的原 R18–R23 审查会话；交接记载整改由用户启动的原 Sol Orca Pi 实施。不是第二位审查者，不替代 F09/F11。宿主可见 `PI_MODEL=gpt-6.2-astra`、`PI_PROVIDER=openai-codex`、session `01a1ec7b-d2d1-7117-abd2-cccc387a9c53`，不据此认证人员或后台路由。没有切换模型、建 Agent 或委派。依据 ADR003→002、`AGENTS.md`、`status.rounds.B09.repairRound`、实际轮次 `docs/harness/rounds/B09-FIX-2.md:616`、FIX-2 计划、11-18 执行修订、设计和 ADR013/014 锁定范围。

下称 **D** 为[本期工件目录](../../../artifacts/B09/B09-FIX-2/20261119T002811Z-r23-remediation/)。[整改交接](../../../artifacts/B09/B09-FIX-2/20261119T002811Z-r23-remediation/R23-remediation-handoff.md)和[逐项处置](../../../artifacts/B09/B09-FIX-2/20261119T002811Z-r23-remediation/finding-disposition.json)是待核声明；下列身份来自实际文件，不是签名。

| 核对项 | 追加本节前的结果 |
|---|---|
| Git 与历史 | 入场及复审均为 `main` / `419323634caa5a0141882bf9567b378fd05209ee`，index 空；29 项 tracked 修改、331 项 untracked。porcelain-v1 全路径 NUL 状态流 SHA-256 `904c264c94826341eb64b5ba254793b1e48f0ff89d344106f76ea1203d77cafe`。R23 只审 `2926f0d9… / a01243b8…`。 |
| 实际阶段增量 | `D/before/` 的 300 份物理前像匹配 `entry.json`。逐文件重建 **15 项**差异，与 `implementation-incremental.diff` 逐字节相等：105,979 字节 / `bcc5de1c5ea84f7af03f568dd7577ad39fe4d85484394d4e6b81f30562cc09c9`。**11 份源码均为入场时已存在的未跟踪文件，无新增或删除源码**：契约 `analysis-contract.mjs/.d.mts`；Host `attempt-ledger / orchestrator-v2 / service / validation-report`；工具 `collect-analysis-evidence / collect-contract-evaluation / verify-contract-evaluation`；测试 `m1-report-admission / pipeline-e2e`。其余是两份轮次登记、status 及 Host build receipt。九叶 `sourceFiles` 原已列全，`tools/harness/rounds.json` 未变；status 去掉本 repairRound 后与前像相等。未将其余 dirty 工作归于本期。 |
| 排敏 HEAD diff | 排除 PowerShell 和 `.env` 类路径。`D/entry-public.diff` 等于上期终态：1,516,340 字节 / `bd064acceb2e69a9103ff62103a33b23ffa52fbeb5104970f325fe3a05d4cd06`；当前实取 diff 等于 `D/final-public.diff`：1,529,078 字节 / `b6397e97b0431a108c11742457b00b884d714f13f148eaf61eb69e03e5fb824b`。二者均不能代替未跟踪源的内容比对。 |
| 本期冻结值 | 独立枚举 294 source：**`90ea44c7087f351414f067d6b54a9e145e688e5f2aed904eb513939f452d4bfd`**；`services/host/dist/build-manifest.json`：**`4a49986bbc49088a5ceaffd33299178923546677a209832eb45e7290f2d10769`**。1654 compiler inputs、157 outputs、16 target、664 份本期工件及 668 份上期封存工件匹配。逐文件前后哈希见 `D/phase-delta.json`（`1bba0020f35a625d53d50e46f60baac0e092e943219b10a8f7582e26146535bc`）；`D/review-fingerprints.json` 为 `bb76d0eceb8da82c8d89935fbe233e747fb58816c320c1e2524cd0534f7556cf`，`D/validation-summary.json` 为 `4be4dfdc42439f0138c8997632b7bc00d8aa0913b0eb34f70f82ed0e8c65de8a`。 |

### 对 R23 原反例的结论

- **01 — 诊断值与隔离声明。** `services/host/src/analysis/attempt-ledger.ts:336–424` 按字段拒绝原来可写入的非数值计数和未知工具；`tools/analysis/collect-analysis-evidence.mjs:90–144` 核 `false/0/0`、声明工具去重和实际使用工具的包含关系。已知消费、但声明持久会话的首笔保留 2 请求，不接纳候选、不写 Run；许可工具子集不必等于旧 v1 全清单。此处确认的是已查字段的反例，不是对缺字段或任意标识字符串的背书。
- **02 — 前一笔的晚到事件。** `collect-analysis-evidence.mjs:270–292,408–411` 记在原笔，不保留迟到正文；`orchestrator-v2.ts:75–86,205–208,279–283,400–403` 及 `service.ts:158–165` 在派发、使用候选、最终选择和同步事务前读取 case 状态。`frozen-previous-attempt-late-event` 的窗口实为第一笔不完整并有迟到、第二笔事件完整，`eventsAfterReceiptAttempts=[1]`、`notReachedValidationAttempts=[2]`。另有实施方的派发前／提交前定点检查；不要求等候 case 关闭后的未来回调或撤销已合法提交的事务。
- **03 / 04 — 文件准入。** `tools/analysis/verify-contract-evaluation.mjs:231–260,267–315` 对登记在实际 attempt 标准路径上的诊断副本与该笔 Host 收据比原字节；诊断可选，不作结算来源。成功 `operation.json` 的 cause、结果／读回／协议／验证失败须为 null，未到验证、截断和迟到的索引须为空。`m1-report-admission.test.ts:1216–1256` 的两种坏副本及六种矛盾声明均到达真实业务判定；没有错误地要求已合法修复的首笔没有领域首因。
- **05 — 同一 D1 claim 的数字理由。** `services/host/src/analysis/validation-report.ts:96–133` 以 owning slot 为单位核 V04 和带具体数字索引的理由不能并存。`pipeline-e2e.test.ts:817–878` 覆盖正常事务、损坏历史读、合法多理由 partial 及 note；文件配对在 `m1-report-admission.test.ts:1257–1285`。不同 claim 的问题没有相互连坐。

### 需要原实现会话处理的发现

下列为冻结源码的**静态判断**；条件用于界定问题，不是本会话实测。八组工件均未显示据此发生了泄露、重复扣费、错误发布或历史库损坏。

**R24-01 · P2｜已结束 attempt 的重复收据通知没有使仍活动的 case 失败。** `tools/analysis/collect-analysis-evidence.mjs:231–236` 对 `finished || receiptNotified` 抛错，却只在 `!finished` 时标记本笔不完整。与 `:273–282` 的晚到事件不同，这条路径不锁存 case 故障。如果第一笔已正常通知并返回，第二笔期间适配器又送来第一笔的收据通知，且调用方处理了这次回调异常，那么 Host 随后的 `checkCaseProtocol` 仍为真；它不会重复扣费，但仍可能选择、写入并准入结果。现有跨笔控制送的是 `onEvent`，不是 `onReceipt`。**最小修复：**同 case 有效期内，重复／跨次收据通知应先在原笔及 case 锁存有限协议故障，再拒绝调用；不读取或保存第二份对象、不重结算。配对正常 2+1 与同 case 内重复通知，沿用事务前检查；操作关闭后的回调不追溯影响结果。

**R24-02 · P2｜请求的 provider/model 标识在诊断落盘前只查长度。** 新守卫 `attempt-ledger.ts:339–349` 接受任一非空、长度在界内的字符串，而实际配置 `packages/contracts/src/model-security.mjs:305–312` 对这两个标识有明确字符集及长度。两者并非允许自由文本的供应商响应标识。当收据误将普通描述文本放在这两栏时，快照会成功；Host 后续绑定不符会拒绝结算（`attempt-ledger.ts:738–745`），但 `collect-analysis-evidence.mjs:239–261,357–361` 仍会在 `finally` 写该诊断。因此财务拒绝不能证明写盘内容只含合法标识。**最小修复：**诊断快照前复用既有请求标识语法，不合法只记有限码；把“标识语法合法但不匹配当次配置”留给绑定验证。勿向 `responseId/responseModel` 套用请求别名规则，也不把字段语法称作全部内容的排敏证明。

**R24-03 · P2｜安全的诊断快照被当作完整成功收据，但没有核必需字段是否出现。** `packages/contracts/src/ipc.d.ts:211–242` 的 `resourceSha256`、`textSha256`、`textCharacters` 不是可选字段。`attempt-ledger.ts:364–385,415–424` 只遍历已有字段；`collect-analysis-evidence.mjs:90–144` 的成功谓词及 `verify-contract-evaluation.mjs:303–350` 不再要求这三项。于是适配器版本漂移漏掉其中一项、其他结算和轨迹均正常时，生成和文件成功路径都缺少拒绝依据。这与供应商未报告响应 ID 可为 null、fixture 不必有真实 worker PID 是不同事项。**最小修复：**区分“可安全保存的部分诊断”与“足以支持合成成功的完整声明”；在生成和文件共用的成功入口检查必需字段存在且合规，不读正文或重建 SDK 资源，不因缺非财务元数据抹掉已经确定的已知用量。

**R24-04 · P2｜文件入口判定时用的字节不一定是已核清单摘要的那一份。** `verify-contract-evaluation.mjs:45–85` 先遍历清单读文件算 SHA，再异步核 build/source；`json()` 及后续 `artifact()` 会重新打开文件，却不保证交给业务判定的这次读取仍符合该清单摘要。例如 `:231–260` 的窗口和失败状态来自后读的 `operation.json`，`:309–314` 的诊断副本同样再读。若证据目录在一次校验中被另一个进程更新，可把一版的字节身份与另一版的语义合在一个 `contract_verified` 里。生成方用 `wx` 不等于读侧取得不可变快照。**最小修复：**让业务解析／副本比较仅消费按其清单哈希核过的**同一份有界字节**；允许每次读后核该 buffer，不必缓存全目录。保留对其余声明文件的完整性检查。稳定目录作正例，读取期间内容变化须拒绝或始终只判原快照；不放宽时间、文件数或大小上界。

**R24-05 · P2｜清单中多出的按次收据没有被反向核对到 Ledger。** `tools/analysis/evaluation-report-contract.mjs:135–175,208–218,243–277` 核对 `attemptRefs` 与 Ledger；`verify-contract-evaluation.mjs:64–72,267–315` 核所有文件的 SHA，但按次收据／诊断副本只遍历 Ledger 已有记录。若报告本身还列有另一个 attempt 槽的领域收据或诊断副本，而账本、refs 和聚合仍只列合法的 1/2 笔，那个文件没有归属检查，成功准入也不反映这项矛盾。文件存在不是第三次派发或第三笔费用的证明。`m1-report-admission.test.ts:1876–1897` 的第三笔负例改的是 `attemptRefs`，不是这种清单矛盾。**最小修复：**仅对成功报告声明的按次证据命名空间作反向对照；每份领域收据必须归属一个实际 record，每份可选诊断副本若列出也必须有对应 record。拒绝孤立项，而非扫描未声明文件、强制保存可选诊断或从文件增记消费。

**R24-06 · P2｜同一 claim 的报告仍可给出生产规则不可能同时产生的理由。** `services/host/src/analysis/validation-report.ts:441–465` 中，V03 要求 `state=not_reported`，V04 要求 `state=reported`；V05 的 claim 原因要求引文为空，V02 则只能在遍历已有引文时产生。读端 `:117–133` 按槽核了 V04 与具体数字项，却没有核这两组互斥前提。只要槽位本身确属拒绝，单个理由的路径、首因和报告摘要均可各自合法。事务／历史只重新验证被保留的事实（`result-v2.ts:254–265,331–340`），文件端同用报告读者，无法据被占位的正文解释这种自相矛盾。**最小修复：**在共享报告读者按同一 owning claim 核已经能从规则推出的状态／引文互斥，不重验缺失正文。保留不同槽的合法组合、同槽可共存的 V02＋V04 以及真正的截断 partial；不扩科学规则或 golden。

**R24-N1 · P3｜已观察到的协议违规会因另一笔账未知而不记入 `protocolFailure`。** `tools/analysis/collect-contract-evaluation.mjs:499–515,599–626` 将这栏整体限于 `ledger.totals.known`。若前一笔的事件在修复期间明确迟到，第二笔又在收据前普通网络失败，case 的迟到索引非空，最终 Host 检查会阻止回退发布（`orchestrator-v2.ts:373–403`），但操作记录的 `protocolFailure` 可仍是 null。这是失败说明不一致，不是成功绕过。**最小修复：**区分“单因缺收据而未证完整”和“已经观察到肯定性违规”；后者可独立记有限码，不覆盖各笔首因、不填未知消费。保留仅无第二笔收据时 `protocolFailure=null` 的对照。

### E1 与实际执行证据

- **E1 仍开放，不能再以“没有续笔证据”概括。** `tests/analysis/pipeline-e2e.test.ts:881–920` 的当前归档断言显示：首笔／续笔 `usage=null` 时 Host 都保留 `firstFailure=ANALYSIS_USAGE_INVALID`、`settlement=unknown`、完整账 null；已知请求小计分别 0／2，预留分别 4／2。首笔的 0 **仅指已知小计**。领域回调分别无当前快照／落后一笔，不是最终账。与此对应，`D/owned-controls/frozen-{unsafe-receipt,safe-unknown-usage,safe-unknown-usage-second}` 都报 `B09_EVAL_LEDGER_REQUIRED`，无最终 Ledger、逐次 `events.json` 或 `report.json`。第一组连本笔诊断收据也不保存；后两组留安全诊断，续笔组仍有首笔 2 请求的诊断副本。三组均未开下一 case，实施方计数为 0 Run / 0 AI 修订。它们**没有进入**文件 verifier，不是三份已完整封存并被拒的失败报告。F04/F03-INTEGRATE 仍须处理七财务码的领域表示和失败封存；不猜映射、不建第二账本。
- **另外五组有报告。** `D/owned-controls/frozen-{success,reuse-receipt,second-no-receipt,previous-attempt-late-event,session-stored}` 分别有 **46/46/25/25/16** 个清单引用。已核原字节哈希、按次 Ledger、领域与诊断收据、窗口／事件摘要、聚合、实际已有的验证报告、选中响应及适用读回。两正例都是两份 PDF、2+1 合成响应，经过实际导入解析、Host、临时 SQLite、独立 PID 读回和文件 verifier；只得 `contractAdmission=true / providerLiveAdmission=false / harnessPassed=false`。真正无第二笔收据时，首笔 partial 保留、已知 2 请求、预留另列、全账 null、次笔首因为 `MODEL_NETWORK_ERROR`；另两组已知 4／2 请求且无 Run/AI 修订。三份失败报告均未开下一 case，文件入口报 `B09_EVAL_CASE_INCOMPLETE`。合成 ACK、settled、workerExited 和 usage 不是 SDK 终态、模型进程 OS 退出或账单。
- **以上执行均由实施方归档，本审查没有重跑。** 核 22 份 command（含登记）的 argv、入口文件摘要、退出和 44 条输出流的字节数／摘要，按 6 份 Vitest JSON 重数具名断言。RED 相对入场只改两份测试：20 项业务失败、7 个配对／E1 对照通过、114 未选；修后定点 27/27。最终受影响整文件 **1295＋95＝1390/1390**（36 文件、122 suites、0 failed/skip/todo、exit 0）；旧 1367 个具名例全部保留，新增 Host 5、文件 18。另三个混合文件只选 60 个非 SDK 例，17 个 SDK 例未选。锁定 Node 24.22.2 的双构建从 RED 构建收据开始、产生本期构建收据并比较输出；noEmit、格式和有限 263 文件扫描退出 0。均非正式叶或完整安全审计。
- M1 单文件 **110.971s**。`m1-report-admission.test.ts:32–53,441–463` 在实际正例准入后，仅本文件同 root 的矩阵复用 build 见证，结束再真实核验；另有指定负例的时钟／子进程注入。八个自有控制命令不经这个 Vitest 替身。原 5s 读回、60s 批次和 300s B09 配置未放宽；不能据此推正式 B09 耗时或启用 F07。

### 边界与交接

本增量未改 v1/SQL、科学参考、历史四字段（标题、发表时间、作者、第一署名机构或明确缺失）及人工数据约束；不可用导入时间补发表时间、不可推测机构。事实仍须绑定 PDF 哈希、版本、parse、block 及解析器页／坐标；数字、完整单位、条件须获同一引用支持。保留人工修订、分类、元数据、notes 和无需模型的旧 Run 读取。备份一致快照、对象 GC 固定、manifest 最后提交、新目录恢复，DOI 公网已验地址固定／TLS／逐跳控制、内网备份独立信任域、三端凭据适配，本期均未改，不重复记作新增实测。

正式全源和严格 A 九叶 B01–B09 均 `not_run`、正式 counts/exit=null、0 正式工件；默认 `provider_live` 对 v2 仍拒绝。F03-BASE 只表示有限开发就绪，F03/F04/F05/F03-INTEGRATE 仍在进行。真实 worker-v2/ModelService、SDK 两协议 §50、完整 F06、F07/F08、S1–S7、当前包及适用实证／外证／声明、F09/F11 均未接受。SDK-R 的 connection/managed/catalog 三风险分别阻断，无新范围、绝对窗或 slot；F10 无新 D2。旧 R8-01/02、父 R5/E01、F02-01 不自闭；FIX-1 终止并非通过。

按 ADR003→002，B02/B13/G-B 的 Windows 开发证据可以来自开发机真实随包报告，仍须核验包内 runtime，单独获准做系统凭据跨进程读取和仅清理自建项；干净／无预装 Node 的 Windows 独立 VM 与小范围分发在 V01/V02 到期。macOS/Debian 原生验证延期，代码和独审不免；签名及三端 Actions Release 产物仅发行阶段到期。构建、业务实测、独审、Gate、发行是不同结论。

**交回原实现会话。** 优先修活动 case 的重复收据和收据保存／成功两道检查，再核文件实际消费的字节与按次归属，补共享报告的互斥和失败说明；E1 随原责任取证。请以同一新 source/build 提交物理前像、阶段 diff、逐文件身份和配对样本重新申请复审，不需真实服务、系统凭据或新预算。本次只追加此普通报告，R1–R23 的 **426,829 字节**（SHA-256 `1d69da3236115d447cd43314871f1fd1d1ccdf2d7efc317315318331d9d0e01a`）保留。未运行项目测试、构建、数据库、SDK、collector/verifier、工件脚本或外部服务，未读/hash/copy Key 或认证材料；不改源码、测试、status、Gate 或 index。FIX-2 仍 `review`，父 B09 仍 `blocked`，不批准 M1、Gate 或发行。

## R25 — §41：R24 七项整改及 E1 失败封存复审（2026-11-19 冻结目标）

**代码 `changes_requested`；验收 `needs_evidence / blocked`。** R24 的六项 P2 与一项 P3，针对各自原反例均有修复证据。最重要的剩余区别是：第二笔**仅缺收据**时允许保留合格的首笔 partial；第二笔在失去收据前**已观察到协议错序**时，不应走相同的发布路径。当前报告能记录后一种违规，Host 在提交前却不一定能看到它。以下七项 P2、一项 P3 是对本次冻结代码的静态判断，不是八次已发生的故障。E1 有首笔和续笔工件，单列为证据缺口，不重算作新发现。

### 审查身份与变更归属

沿用未参与实现的原 R18–R24 审查会话，不是第二位审查者。宿主可见 `PI_MODEL=gpt-6.2-astra`、`PI_PROVIDER=openai-codex`、session `01a1ec7b-d2d1-7117-abd2-cccc387a9c53`；这些标签不认证人员或后台路由。交接记载实施方为用户启动的原 Sol Orca Pi。本会话未切模型、建 Agent 或委派。范围来自 ADR003→002、`AGENTS.md`、`status.rounds.B09.repairRound`、[实际轮次 §41](../rounds/B09-FIX-2.md#L625)、FIX-2 计划及 11-18 执行修订、契约设计与 ADR012/013/014。不是 F09/F11。

下称 **D** 为[本期归档目录](../../../artifacts/B09/B09-FIX-2/20261119T033213Z-r24-remediation/)。已将[交接](../../../artifacts/B09/B09-FIX-2/20261119T033213Z-r24-remediation/R24-remediation-handoff.md)、[逐项处置](../../../artifacts/B09/B09-FIX-2/20261119T033213Z-r24-remediation/finding-disposition.json)与实际文件对照。哈希表示本机字节，不是签名。

| 核对项 | 追加本节前的结果 |
|---|---|
| 入场与工作树 | `main` / `419323634caa5a0141882bf9567b378fd05209ee`，index 空。29 项 tracked 修改、331 项 untracked；porcelain-v1 全路径 NUL 状态流 SHA-256 `904c264c94826341eb64b5ba254793b1e48f0ff89d344106f76ea1203d77cafe`。R24 只覆盖 `90ea44c7… / 4a49986b…`，不覆盖本期。 |
| 实际增量 | `D/before/` 的 **300 份物理前像**重建 **13 项**差异，逐字节等于 `implementation-incremental.diff`（95,133 字节 / `c8758cacb2fcda848b0a25524654c76001b3cf85be9359369b8907797829b158`）。**9 份源码／测试在入场时已存在且未跟踪**：契约 `model-security.mjs/.d.mts`；Host `attempt-ledger / validation-report`；工具 `collect-analysis-evidence / collect-contract-evaluation / verify-contract-evaluation`；测试 `pipeline-e2e / m1-report-admission`。另两份轮次登记、status 和 Host build receipt。无新增／删除源码。九叶 `sourceFiles` 原已列入这九份，`tools/harness/rounds.json` 未改；status 去掉本 repairRound 后与前像一致。没有把其余 dirty 改动归给本期。 |
| 排敏 HEAD diff | 不查 PowerShell／`.env` 类内容；`entry-public.diff` 等于上期终态：1,529,078 字节 / `b6397e97b0431a108c11742457b00b884d714f13f148eaf61eb69e03e5fb824b`；当前实取等于 `final-public.diff`：1,542,837 / `02fc4afdc7c2f56c3ad1bd98a5434e485d498ce2dfa7d06b45bb28fdbe721e65`。两者均不能代表未跟踪源的内容。 |
| 本期身份 | 独立枚举并核对 294 source：**`f511f121a468bce92c0de6688a6f9a225d2201347b0e8ec0b65db434080d56fb`**；`services/host/dist/build-manifest.json`：**`c0fa0a7a87099df47d85a7fd6031592109e918d41056137611d7f7e792c25c54`**。1654 compiler inputs、157 outputs、14 target、717 本期及 664 上期封存工件匹配。[逐文件前后哈希](../../../artifacts/B09/B09-FIX-2/20261119T033213Z-r24-remediation/phase-delta.json)文件哈希 `0a1bfacec34a9abe94ac44dc8ca3c2207be506c2c26a8fa4052dc4e567b75c12`；`review-fingerprints.json` 为 `0bd2e5cfd1400e13f776b09e4b73faaee67e56ba40a91605ed2aefbd3b56a142`；`validation-summary.json` 为 `957e7377c38008a9ec6a87fe77c83df58bbf437e12972036bc9134878ad5d218`。 |

### 七项原反例：哪些已修

- **R24-01 / N1：** `tools/analysis/collect-analysis-evidence.mjs:245–253,290–300,426–437` 先把重复收据记到原笔和活动 case，再拒绝该回调，不读取重复对象或重结算。`collect-contract-evaluation.mjs:498–517,615–630` 能在账未知时独立记下已观察的窗口违规。实际归档中，重复通知记在第一笔；前一笔晚到而第二笔无收据时，协议违规与第二笔的 `MODEL_NETWORK_ERROR` 同时保留。没有把所有无收据都算成违规。
- **R24-02 / 03：** `packages/contracts/src/model-security.mjs:285–289,312–314` 与 `services/host/src/analysis/attempt-ledger.ts:342–349` 共用请求标识语法，不套给响应 ID。描述文本不能再进入诊断收据；合法但与当次绑定不符的别名仍是另一种财务拒绝。`collect-analysis-evidence.mjs:90–118` 区分可安全留存的部分诊断与成功所需的字段：缺 `resourceSha256 / textSha256 / textCharacters` 不再成功，已有已知结算不抹；响应标识可为 null，无需真实 PID。
- **R24-04 / 05：** `tools/analysis/verify-contract-evaluation.mjs:51–68,75–103` 将每次读取的有界工件 buffer 按清单哈希核准后才交给解析／比较；所列文件仍全部初验。两阶段间自有 `operation.json` 内容改动已有负例。`:128–149` 用已与 Ledger 对过的 refs 反查所列按次目录，当前第三槽、额外第二槽与 `01` 槽均拒。未列的可选诊断不强求，目录多一个文件也不是多次派发或消费的凭证。这两项不等于根报告已成为原子快照。
- **R24-06：** `services/host/src/analysis/validation-report.ts:118–138` 按 owning slot 拒 V03＋V04、V02＋V05，保留 V04 与具体数字索引的旧互斥。不连坐不同 claim，V02＋V04 在同槽仍可合法共存。`tests/analysis/pipeline-e2e.test.ts:881–957` 经正常事务与损坏历史入口，另有 `m1-report-admission.test.ts:1540–1565` 文件负例；没有靠重读被拒正文解释矛盾。

### 当前发现：位置、触发条件和最小修复

**R25-01 · P2｜第二笔收据前的明确事件错误，可只阻止文件准入而未阻止 Host 写库。** `collect-analysis-evidence.mjs:294–310,426` 对迟到事件锁存 `fixtureCallbackFault`，对窗口内已观察到的事件序号错误只置 `trace.incomplete`。若第一笔已有可回退 partial，第二笔先出现明确错序、随后在收据前普通网络失败，`orchestrator-v2.ts:373–405` 的当次见证检查以 `charged` 为条件；最终选择与 `service.ts:158–165` 提交前的 case 检查又只看到前一个标志。因而可能写出首份 Run/AI 修订，然后 collector 才在 `collect-contract-evaluation.mjs:513–517` 标 `protocolFailure` 并停止后续 case。**最小修复：**把已经确定的窗口协议错误同步给 Host 的同一个 case 检查；不要把单纯缺收据或正常中断前缀当成肯定性错误。配对验证“仅无次收据可回退”与“本笔已错序再断流不写库”，二者都保留首笔小计、次笔网络首因及未知整账。当前工件证明的是**前笔晚到**的控制，不是这个条件。

**R25-02 · P2｜配置价格与收据估算不一致时，Host 和文件可以取得同一个错误金额。** ADR012 §2 与 `packages/contracts/src/model-security.mjs:804–841` 给出了按 input/output/cacheRead/cacheWrite 和绑定价格求配置估算的口径。`attempt-ledger.ts:720–787` 核费用非负、来源和上限，之后把收据自报的 `estimatedCostUsd` 写入 `knownUsage`；`verify-contract-evaluation.mjs:180–182,372–402` 再把该数与 Ledger 对照，没有核它与**这份 usage、这份价格**相容。费率非零、usage 非零但适配器错用旧费率报零时，两处可同时认可，剩余修复预算也可能高估；文件端也未复核 Host 在有费用 cap 时必须有 pricing 的前置。**最小修复：**在唯一财务入口与文件复验共用纯金额一致性检查，保留既有浮点口径、零费率和合法未知；拒不一致的成功结算，不重建第二本账、不把估算说成发票、不凭错误金额释放预留。六组有报告控制的 **11** 份实际领域收据按其绑定费率复算相符，未观察到错账。

**R25-03 · P2｜有界读取从子工件才开始，根报告与 Ledger 引用在预检前已被使用。** `tools/verify-b09.mjs:223–242` 先按路径查根报告大小，再读取解析；显式 v2 分支把路径传给 `verify-contract-evaluation.mjs:70–73` 再次无限额地整文件读取。普通目录在两读之间被更新时，选版本与业务消费不是同一份有 4 MiB 上界的字节。另在 `:101–119`，`r.cases.map(...)` 逐项打开 Ledger 后才调用报告校验；即使目录稳定，形状非法的重复 case 也会先产生超出两 case 合同的读操作。最终报错不能追回已经进行的 I/O 或分配。**最小修复：**从已打开的普通文件一次有界读取根报告，让路由与 fixture 消费同一份快照；在解引用前先核 case 个数／唯一性和引用形状，Ledger 按其 8192 字节域界取证，仍保留合法清单的全量完整性检查。无需缓存全目录、放宽限制或改变默认 live 对 v2 的拒绝。

**R25-04 · P2｜清单哈希正确不等于领域收据真是 Host 能写出的原字节。** Host 的 `attempt-ledger.ts:280–290,415–424,705–717` 逐层排序对象键，再用紧凑 UTF-8 JSON＋LF 固定收据。文件端 `verify-contract-evaluation.mjs:325–345,358–370` 将解码字符串和解析对象的 `JSON.stringify` 对照；它保留文件原键序，且普通 UTF-8 解码会替换坏编码。随后调用 `snapshotFixtureModelReceipt` 却弃用返回的序列化。故清单／Ledger／诊断都一致，也不足以拒绝一份**不是 Host 序列化形式**的领域收据。**最小修复：**成功入口用既有 Host 快照产生的 UTF-8 buffer 与已核摘要的原 buffer 比字节，不把解析后的等价对象或替换字符当原件；各索引、可选副本和原字节摘要仍要核。11 份现存领域收据均是正确格式；不要求供应商签名，不改变旧 v1 的序列化契约。

**R25-05 · P2｜报告能把正确的拒绝码指向生产者不可能报告的字段。** `validation-report.ts:44–80` 核规则、阶段、slot 与数字索引，除 V04 外未检验规则对应的 `path.field`。例如 N03 由 `:248–254,475–486` 的 `number_unit` 产生，字段只能是 `unit`；同一拒绝 claim、同一 numberIndex 却写为 `rawText` 时，首因和槽位仍能相符。`verify-contract-evaluation.mjs:413–439` 及事务／历史的共享读者因而可能认可一份**定位错误**的报告，虽然 Host 正常生成时不会给出该路径。**最小修复：**在共享读者按现有生产规则核允许的 area/field/索引，最好与生产者共用映射；保留一个规则确有多种合法位置的情况（如 C01），不重读被拒正文、不改单项科学判断。

**R25-06 · P2｜截断 partial 的“已查／未查”边界可以与实际遍历顺序矛盾。** `validation-report.ts:405–430,431–432,516–518` 在第 65 条理由本要加入时才截断，保留 64 条；当前未完成项和之后的项只进 `unvalidatedItems`，之后不会再接纳新项。读者 `:83–138` 只验集合覆盖与是否非空，不验这个断点。一个仍有合理首因及已接纳项的部分报告，可以宣称已截断、却只有少量理由，或在一个未查槽之后又声称查完并接纳后续槽。`result-v2.ts:254–265,311–340` 只重验保留事实，不证明原始遍历曾到达那些位置。**最小修复：**按本规则版本的确定顺序核非 fatal 截断的必要条件：理由已满、未完成的槽构成末段、断点之后无已验项；断点当项可带已收集的部分理由。保留 `m1-report-admission.test.ts:1812–1852` 的合法 64 理由、可保存但不可成功准入的 partial。不要求所有 partial 都截断，也不把恰有 64 条的完整报告一概判截断。

**R25-07 · P2｜持久结果的验证摘要可与它自己的领域报告相反。** `orchestrator-v2.ts:409–416,469–474` 在选中快照确有领域拒绝时写 `validation.evidence='missing'`，partial 的 `validation.numbers` 为 `unknown`。`analysis-result-v2.schema.json:164–189` 只规定单字段枚举；`result-v2.ts:159–176,237–249,311–340` 检查 partial 状态及保留项，却没有按相同口径检查这两项摘要。已有数字拒绝及 Host 占位的 partial，因而有可能在事务、历史或文件结果中同时宣称数字／证据均 `passed`。这不是模型科学结论错误，而是同一结果对用户给出两种验证结论。**最小修复：**共享读者至少拒绝能由结果自身确定的矛盾；保留因预算未知、上下文或解析不全而 partial 的区分，不笼统把所有 partial 的证据都写成 missing。配对检查合法结果、摘要矛盾的事务及历史，不回写旧 Run。

**R25-N1 · P3｜合成成功仍允许不可能的最终文本长度声明。** `attempt-ledger.ts:336–340,376–382` 与 `collect-analysis-evidence.mjs:90–107` 合起来对 `textCharacters` 只要求在场且为非负安全整数。真实生产器 `services/agent-worker/src/pi-adapter.ts:895–898,918–923` 拒空白最终答复并限定最终文本 32768 UTF-8 字节。因此声明长度为 0 或超过 32768 个 UTF-16 码元都不可能是该完成声明；它们却不会单因这一点而失去 fixture 成功资格。**最小修复：**只在成功谓词核能从元数据推出的必要上下界；诊断仍可留安全字段、已知消费不受影响。码元数合规不能证明 UTF-8 字节数合规，更不能把全程 text-delta 的长度之和当作最终一条回复或要求持久化正文。

### 归档执行、控制与 E1

**这是实施方的执行，审查者未重跑。** 已核 27 份 command 与 pre 的 argv、入口摘要、退出及 54 条 stdout/stderr，从 8 份 Vitest JSON 独立重数。相对入场仅改两份测试的 RED：**15 个业务失败、10 个配对／E1 对照通过、133 未选**。初次修后定点虽为 25/25，但同身份 noEmit 因测试将 Buffer 传给收字符串的摘要函数而退出 2；该次非零保留，不算产品 RED。最终改动只在该测试文件，定版重新定点 **25/25**。整文件 **1297＋110＝1407/1407**（36 文件、122 suites，无失败/skip/todo，退出 0）；保留旧 1390 个具名断言，新增 Host 2、文件 15。另四个混合文件只选 87 个非 SDK 例（49＋11＋27），56 未选，不记为四个整文件通过。

锁定 Node 24.22.2 的双构建输入输出一致；定版 noEmit、格式、有限 263 文件扫描退出 0，非完整安全审计。M1 文件 **82.744 秒**，不是正式 B09 时长。`m1-report-admission.test.ts:32–53,461–483` 在真核 build 和真实正例准入后仅为同 root 测试矩阵复用构建见证，结束再真核；变更期间读文件的负例有显式钩子，另有指定时钟／读回子进程注入。九组自有控制命令不经 Vitest 替身；没有放宽读回 5s、批次 60s 或 B09 300s。

| D/owned-controls/（实施方） | 归档实际证明 |
|---|---|
| `final-success`、`final-reuse-receipt` | 各 46 个报告引用；两 PDF、2＋1 合成响应、真实 Host／导入解析／临时 SQLite 与独立进程读回、实际文件 verifier。均仅 `contractAdmission=true / providerLiveAdmission=false / harnessPassed=false`。复用对象仍保留各次原收据与相应响应标识。 |
| `final-second-no-receipt` | 25 个引用，保留首份合法 partial，首笔已知 2 请求、预留 2、完整账 null；次笔无收据，`cause=MODEL_NETWORK_ERROR`、`protocolFailure=null`。 |
| `final-previous-attempt-repeat-receipt`、`final-late-then-no-receipt`、`final-missing-declaration` | 分别 **25／23／16** 个引用。重复通知记 `unexpectedReceiptAttempts=[1]`，已知 4 请求，不重扣。前笔晚到＋次笔无收据：迟到索引 `[1]`，已知 2／预留 2、完整账 null，次笔保留网络首因。缺声明仍已知 2。三组均为 0 Run／0 AI 修订。**这三组与上一行**均未开下一 case，实际文件入口拒 `B09_EVAL_CASE_INCOMPLETE`。 |
| **E1**：`final-unsafe-receipt`、`final-safe-unknown-usage`、`final-safe-unknown-usage-second` | 三组均为收集阶段 `B09_EVAL_LEDGER_REQUIRED`，无最终 Ledger、逐次 `events.json` 或 `report.json`，未进文件 verifier，0 Run／0 AI 修订，不开下一 case。非法请求标识连本笔诊断收据也不保存；安全 `usage=null` 留诊断，续笔组另有首份 2 请求的诊断副本。 |

六组有报告控制已比对所列实际文件摘要、13 个事件窗口、11 份领域与诊断收据、逐次／聚合、9 份已有领域验证报告及 4 份成功读回。首／续笔安全无 usage 的 Host 断言在 `pipeline-e2e.test.ts:957–997`：`firstFailure=ANALYSIS_USAGE_INVALID`，已知请求小计分别 0／2，预留分别 4／2，完整账均 null。首笔的 0 **只指已知小计**。`attempt-ledger.ts:767–780,905`、`orchestrator-v2.ts:165–176`、`collect-contract-evaluation.mjs:341–350` 与上述缺件相符：落后一笔的领域快照和诊断副本都不是最终失败账。E1 仍交 **F04/F03-INTEGRATE** 处理七个财务码的版本化表示与封存；不猜映射，不虚填 0，不创建第二本账。

### 未通过的门槛与交接

- 普通全源及严格 A 九叶 B01–B09 仍 `not_run`，正式 counts/exit=null，0 正式工件。默认 `provider_live` 对 v2 仍拒。F03-BASE 仅开发就绪；F03/F04/F05/F03-INTEGRATE 在进行。真实 worker-v2/ModelService、锁定 SDK 两协议 §50、完整 F06、F07/F08、S1–S7、当前包及适用实证／外证／声明、F09/F11 均未接受。SDK-R 的 connection/managed/catalog 分别阻断，没有新范围、绝对窗或 slot；F10 无新 D2，FIX-1 终止未接受。父 R5/E01、R8-01/02、F02-01 不因本节自闭。
- 这九份变更未动旧 SQL/v1、科学 golden 或备份／DOI／平台适配。历史一文一卡，标题、发表时间、作者、第一署名机构缺则标缺，不用导入时间代替发表时间、不猜机构；事实绑定 PDF hash/version/parse/block 与解析器页／坐标，数字、完整单位、条件须同引文支持。`storage/database.ts:780–819,834–912` 在相应实际读写入口复验来源与引用；人工分支、分类、元数据、notes 和无模型读旧 Run 的要求不变。备份一致快照／GC 固定对象／manifest 最后提交／新目录恢复、DOI 公网已验地址固定／TLS／逐跳限制及内网备份独立信任域均无本期新增实测。
- ADR003→002：B02/B13/G-B 可用 Windows 开发机的真实随包报告，仍须核包内 runtime、单独获准的系统凭据跨进程读及仅清理自建项。干净／无预装 Node 的 Windows 留 V01/V02 独立 VM 与小分发；macOS/Debian 原生延期，代码和独审不免。签名及三端 Actions Release 产物仅发行阶段到期。构建、功能、Gate 与发布授权分别判断；合成 settled、workerExited 和 usage 不是 SDK 终态、OS 退出或账单。

**交回原实现会话。** 优先统一 Host 与 collector 对已知协议故障的处理，核费用后再作修复预算决定；文件入口与领域读者按上述条件补配对正负例。E1 随原财务责任单列，不用临时诊断代替最后一笔账。请以同一新 source/build、物理前像、阶段 diff 与封存工件再审，不需真实 provider、系统凭据或新预算。本审查只读代码／Git／归档；未运行项目测试、构建、SDK、数据库、collector/verifier、工件脚本或外部服务，未读/hash/copy Key 或认证材料。仓库只追加本节，保留 R1–R24 原 **445,419 字节**（SHA-256 `691efe007dfec455e06f7610e14f1fb707e3cbb7760065635d6a9ddf25bfd342`）。不改源码、测试、status、Gate 或 index；FIX-2 仍 `review`，父 B09 仍 `blocked`，不批准 M1、Gate 或发行。

## R26 — §42：R25 整改后 M1 离线业务链复审（2026-11-19 冻结目标）

**代码 `changes_requested`；验收 `needs_evidence / blocked`。** R25 的 7 项 P2、1 项 P3 对各自原反例均有修复证据。尤其是第二笔**序号错误后断流**与**仅断流**，归档已实际区分：两者都是已知 2 请求、预留 2、完整账 null；前者没有 Run 或 AI 修订，后者能保留首笔 partial。剩余的提交风险是：序号可以连续，但回调内容已经违反工具起止关系。本次列 **8 项 P2、1 项 P3**，是对所审入口的静态判断，不是九次已发生的故障，也不都由本期引入。E1 另列：有失败观察，不等于有最后一笔失败账。

### 身份、范围与冻结核对

沿用未参与实现的 R18–R25 审查会话，不是第二位审查者；实施方据交接为用户启动的原 Sol Orca Pi。当前宿主可见 `PI_MODEL=gpt-6.2-astra`、`PI_PROVIDER=openai-codex`、session `01a1ec7b-d2d1-7117-abd2-cccc387a9c53`；不以环境标签认证后台路由或人员。无切换模型、建 Agent 或委派。范围取自 ADR003→002、`AGENTS.md`、`docs/harness/status.json` 的 `rounds.B09.repairRound`、[实际轮次 §42](../rounds/B09-FIX-2.md#L634)、FIX-2 计划及 11-18 执行修订、契约设计和 ADR012/013/014。审的是离线 M1 接口，不是 SDK-R、F09 或 F11。

下称 **D** 为[本期归档](../../../artifacts/B09/B09-FIX-2/20261119T051339Z-r25-remediation/)。已对照 [R25 整改交接](../../../artifacts/B09/B09-FIX-2/20261119T051339Z-r25-remediation/R25-remediation-handoff.md)、`entry.json`、`finding-disposition.json`、原件与当前文件。以下 SHA-256 是本机字节身份，不是签名。

| 核对项 | 审查者追加前实核 |
|---|---|
| 仓库／入场 | `E:/Working/PDF-of-View`，`main` / `419323634caa5a0141882bf9567b378fd05209ee`，index 空；29 项 tracked 修改、331 项 untracked；porcelain-v1 全路径 NUL 流 `904c264c94826341eb64b5ba254793b1e48f0ff89d344106f76ea1203d77cafe`。R25 所审为 `f511f121a468bce92c0de6688a6f9a225d2201347b0e8ec0b65db434080d56fb` / `c0fa0a7a87099df47d85a7fd6031592109e918d41056137611d7f7e792c25c54`，不是本次身份。 |
| 实际增量 | 核 **300 份物理前像**，独立逐路径重建 **15 项**差异；拼合字节等于 `implementation-incremental.diff`：116,228 字节 / `ea713591ebe81dfa4689a0e88fefbfb674b91a1f790f388e81371068fdcc18fe`。[phase-delta.json](../../../artifacts/B09/B09-FIX-2/20261119T051339Z-r25-remediation/phase-delta.json) 自身 `25f24985511ea4edcfc83b20d27841968db279b775ac8ad07885d519b80cdd24`。11 份源码／测试入场时均已存在且未跟踪：`packages/contracts/src/model-security.{mjs,d.mts}`；Host `attempt-ledger.ts`、`result-v2.ts`、`validation-report.ts`；测试 `pipeline-e2e.test.ts`、`m1-report-admission.test.ts`；`tools/analysis/{collect-analysis-evidence,evaluation-report-contract,verify-contract-evaluation}.mjs` 与 `tools/verify-b09.mjs`。余为两份轮次登记、status、Host build receipt，无增删源码。B01–B09 各自的 `sourceFiles` 原已含全部 11 份；`tools/harness/rounds.json` 未改；两版 status 去掉本 repairRound 后相等。其余 dirty 路径不计为本期成果。 |
| 排敏 HEAD diff | 未读 PowerShell／`.env` 类内容；本期 `entry-public.diff` 等于上期终态，1,542,837 字节 / `02fc4afdc7c2f56c3ad1bd98a5434e485d498ce2dfa7d06b45bb28fdbe721e65`；当前实取等于 `final-public.diff`，1,556,884 字节 / `20960f78b186e9137d49e1983db7e97b540ab80237090cc5ae9c3d1ef50ccb96`。两份 diff 都不能代替未跟踪源码的逐文件核验。 |
| 最终身份 | 独立枚举 **294** 个 source 输入并重算总指纹 **`07e65e27705bf68934913cf393ab296c4dfde63f32cc43f18f7796e358eb26c1`**；`services/host/dist/build-manifest.json` **`f2dcbcf9813849aee8e2cced83b83691a87a7527e014b9fc5220375ca060e0d6`**。**1654** 个所列 compiler inputs、**157** 个 outputs、**16** 个 target、**703** 个本期及 **717** 个上期封存工件逐文件匹配。本期目录另两件是清单本身及封存后核验记录；`review-fingerprints.json` / `post-freeze-checks.json` / `validation-summary.json` 分别为 `fb725bdcb4ecc29929d7acfa24cae079cd1a5898704e804d2f1fd94bb2b147c9` / `606a2dac6751c2ea7527f22041d693a885ff7f2c17e399778bf974d01255e6aa` / `9a7593e73ed80d7f47f7b96b165e27c7b11d23d1d33b0ba0e61ab518b5a60211`。 |

### R25 原反例的处置边界

- **01：** `tools/analysis/collect-analysis-evidence.mjs:293–312,428–432` 将已置 `incomplete` 的活动窗口交给同一个 case 检查；`services/host/src/analysis/orchestrator-v2.ts:400–405` 最终选择、`service.ts:158–165` 同步写入前都检查。实施方自有 `final-second-out-of-order-no-receipt` 实际投的是重复序号；它阻止写库，又不覆盖第二笔的 `MODEL_NETWORK_ERROR`。正常的无次收据不受连坐。
- **02：** `packages/contracts/src/model-security.mjs:724–751` 共用四类 token 的每百万费率公式和随请求数有界的浮点误差；`attempt-ledger.ts:577–587,775–808` 使用绑定时保存的价格；文件入口 `tools/analysis/verify-contract-evaluation.mjs:155–160,370–390` 检 fixture 正金额上限有价格，并按同口径复验。错误报零不再结算；合法浮点、真零费率、无价格且无费用 cap 各有配对。估算不是发票。
- **03／04：** `tools/verify-b09.mjs:223–246` 将同一次有界读取的根报告用于路由和 v2 业务；`evaluation-report-contract.mjs:37–53,207–233`、`verify-contract-evaluation.mjs:47–98` 先验两 case、唯一标识和 Ledger 引用，再开所列工件；根为 4 MiB、Ledger 为 8192 字节，合法清单仍全核。默认 `provider_live` 对 v2 仍拒 `B09_EVAL_V2_ADMISSION_NOT_IMPLEMENTED`。`verify-contract-evaluation.mjs:300–354` 把已核摘要的领域收据与 Host 快照 UTF-8 原 buffer 比较，拒不同键序与坏编码；可选诊断若列出须字节相等。只证这些文件，不证目录或构建原子性。
- **05／06：** `validation-report.ts:44–99,126–174` 把局部规则与合法字段、area、索引相联；N03 不能再指 `rawText`，C01 仍有两个合法字段。非 fatal 截断须已保留 64 个理由，未验项恰是有序末段，只有断点当项可带部分理由。原短理由和断点前后调槽均有事务／历史负例。完整报告恰有 64 条不因此算截断；真正截断的 partial 可保存而不作成功文件。
- **07／N1：** `result-v2.ts:158–191,210–250` 现在从选中报告及保留的 claim／本 Run 标签核 `validation.evidence`，并按状态核 `validation.numbers`；不把所有 partial 的证据都写成 missing。已知数字拒绝／占位却称 passed 的事务、历史与文件原反例被拒。`collect-analysis-evidence.mjs:91–115` 成功声明要求 `textCharacters` 在 1–32768 UTF-16 码元；不能据此声称 UTF-8 字节已验，也不从所有 delta 的总长还原最终答复。零长度保留已知消费而不进入候选发布。

### 当前发现：位置、触发条件与最小修复

**R26-01 · P2｜无次收据时，连续编号仍可能掩盖已经发生的工具协议错误。** `collect-analysis-evidence.mjs:293–312` 对窗口内事件只在投影失败、超界或序号不连续时置 `incomplete`。而 `:129–158` 的完整成功判定还要求一次 `tool-end` 有已打开的同名工具。若首笔已有合格 partial，第二笔在没有相应 start 的情况下先收到 end（序号连续）再普通断流，这个前缀已不可能补成合法成功序列。无收据时 `orchestrator-v2.ts:373–405` 不查已结算见证；case 标志仍健康，`service.ts:158–165` 可能回退写 Run/AI。`collect-contract-evaluation.mjs:505–517` 在整账 unknown 时也可能只记普通缺收据；最终失败报告仍不能成功准入，这不撤销已经写入的结果。**最小修复：**让合成 profile 中已经确定、不可由后续事件补正的前缀错误同步进入同一个 case 标志；与完整见证共用起止规则。有 start 尚无 end 的正常中断不同于无 start 的 end。配对检查写库行数、协议原因及网络首因，不能以事件推账或一概取消正常 partial。这与已修的序号错误不是同一输入。

**R26-02 · P2｜Host 没有把“合法未知价格”和“不符合绑定价格的声明”完全分开。** `attempt-ledger.ts:739–750,758–808` 只有在 `cost !== null` 才调用绑定费率检查；无费用 cap 时，完整 usage、明确配置了价格、但收据给 `estimatedCostUsd=null`，仍可能置 `settlement='known'`、清除预留并留下 `knownUsage.costUsd=null`。真实生产器 `model-security.mjs:880–889`、`services/agent-worker/src/pi-adapter.ts:905–927` 在 usage 已知且有 pricing 时会给配置估算，`priceSource` 也由该配置决定。反方向，有 cap 时若自报金额超过 cap、但按绑定 usage 和费率的金额并未超过，`:766–770` 会先把未验证的数字归为 `ANALYSIS_BUDGET_EXHAUSTED`。两者都不是旧反例“错报 0 且低于 cap”；没有观察到真实超支。**最小修复：**v2 的唯一财务入口先区分 usage、定价是否存在及来源，再判断金额可信性；只用可信金额判费用超限。保留确实超限、零费率、无定价无 cap 可知 token／金额 null、缺 usage 保留预留的原语义，不改变旧 v1，不覆盖更早的真实拒因。文件 fixture 的费用 cap 恒为正；不要以文件通过替无 cap 的 Host 路径背书。

**R26-03 · P2｜报表绑定的 build receipt 不一定是刚验证的那份字节。** `tools/build-provenance.mjs:183–200` 先读并解析 manifest，再异步逐项核 source、compiler inputs、outputs，返回解析对象。collector `tools/analysis/collect-contract-evaluation.mjs:107–116,199–204` 和 verifier `tools/analysis/verify-contract-evaluation.mjs:80–92,447–453` 随后按路径**重新取** `buildReceiptSha256`；最后核的是先读对象的 source 指纹。若该路径在两步间被另一份收据替换，报告绑定的摘要与实际完成输入输出核验的收据可以不是同一版本；source 字段相同不能证明两份收据都通过了核验。**最小修复：**在已有 provenance 入口将原 manifest buffer 的 SHA 与从该 buffer 解析、已核完的 receipt 一起返回，采集与准入消费同一对；不要通过重排 JSON 推原字节摘要。用目录稳定／正常换版做配对，不要求冻结整个文件系统，不动九叶阈值。本期实核的固定工件没有这种漂移。

**R26-04 · P2｜报告声明的 scope、规则位置可以与自己的 layout 矛盾。** `validation-report.ts:381–390,415–423,529–537` 的生产者只给 overview 七个唯一 kind、详情恰给请求的一种；非法标签维度记为 null，才报 `C01/dimension`。共享读者 `:69–99,105–156` 主要检查槽存在、字段合法。文件入口 `verify-contract-evaluation.mjs:229–248,404–423` 比的是 report 与 result 的 scope 相等；`tools/b09-analysis-check.mjs:267–283` 的标注比较查七个 kind，不查它们是否与 scope 相称。因此一份仍含七分区却同时声明为详情的结果和报告，可通过这些检查；正常 Host 的带源复验会拒。另一个能从同一 layout 判断的反例是 `C01/dimension` 指向一个**已记录合法维度**的被拒标签。**最小修复：**共享报告读者对非 fatal layout 核作用域与分区集合，并用保留的维度区分 C01 两种位置；fixture 入口核实际请求的 `overview`。不规定 overview 的分区排列、不删合法详情、真非法维度或 `C01/rawValue`。既有单独改前一份报告 scope 的负例不是上述双方同错的情形。

**R26-05 · P2｜首因仍可随报告中的理由重排而改变。** `validation-report.ts:429–453,459–500,529–544` 按 section、claim、最后 label 的确定顺序追加局部理由；`validationReportFirstFailure`（`:200–219`）取第一条的旧码。读者 `:142–174` 已核断点末段及各理由归属，却不核理由的 owning slot 是否按遍历顺序出现。若两个被拒槽各有不同旧码，即使分区和每条字段都合法，顺序颠倒、首因跟着后一个槽时，`attempt-ledger.ts:877–904` 或持久／文件读者仍可能把同一份错误顺序当作首因依据。**最小修复：**按 layout 生成数值型槽次序，核非 fatal 理由序列与生产遍历兼容，再取第一条；不可把输入排序后“修复”首因。配对不同槽、合法同槽多个理由、截断断点；不推断不可见的拒绝正文或武断去重。

**R26-06 · P2｜文件准入能漏过结果自身的引文定位矛盾。** `orchestrator-v2.ts:423–435` 从各 claim 的 evidence 顺序生成 `section.citations`；对每条都带 block、文档版本／parse／PDF、原 quote 摘要及解析器页定位。`analysis-result-v2.schema.json:501–543,580–586` 只验形状；`result-v2.ts:158–191` 和文件入口 `verify-contract-evaluation.mjs:229–261` 不把这两份投影对照。保留有引用的 claim，却漏掉对应 citation 或引用另一文档的定位时，标注比较仍能看到 claim 的引文；读回的 result 摘要是一致性见证，不说明定位正确。实际数据库另在 `services/host/src/storage/database.ts:789–819,885–912` 按真实块和解析器位置复验，**不是数据库已放行错误定位**。**最小修复：**在文件也会调用的共享结构检查中，核可由结果本身推出的条数、次序、block、绑定三字段及 quote 摘要；真实页／坐标仍只能由绑定的解析源验证，不猜。五份实际结果的 **34 条**引文投影对得上，未见串文档。

**R26-07 · P2｜读者验证了 `partial → numbers=unknown`，却可能接受本应 partial 的 `completed`。** `orchestrator-v2.ts:409–415,469–474` 明确把绑定解析工件 `status='partial'` 作为 partial 原因，即使被选内容都通过。`result-v2.ts:245–251` 接受 `completed/passed` 时没有解析源，尚可理解；但事务／历史调用的 `validateResultV2Facts`（`:259–272,318–345`；`database.ts:780–788,834–847`）已取得同一 parse，仍未核这一条件。`tests/analysis/pipeline-e2e.test.ts:140–154,1195–1206` 证明生产者在给定 partial 解析时会生成正确摘要，不是拒绝矛盾持久结果的反例。结果内另有可知的覆盖关系：overview 将全部源块纳入候选排序，`selectedBlockCount < indexTotal` 时不能宣称上下文未截断（`context-builder.ts:200–218,233–260`）。**最小修复：**结构层核能从 scope 和计数推出的必要关系；带源层核同一 parse 的 partial 不可报 completed。配对事务／历史与真正完整 parse；不要以今天的设置或别的 parse 重判旧 Run，也不要把 parser partial 的有效证据一律改成 missing。

**R26-08 · P2｜文件的分类标注比较可能把旧模型标签算给本次分析。** `services/host/src/analysis/classification.ts:76–110` 明确区分本 Run 的 model candidate（`sourceRef=runId`，有原槽）与继承项（旧 `source/sourceRef`，`provenance=null`）。`result-v2.ts:212–239` 也只把本 Run 的标签计入已接纳槽。可 `tools/b09-analysis-check.mjs:299–314` 比较期望分类时只要 `source==='model'` 和规范值相等；`verify-contract-evaluation.mjs:247–251` 再用同一比较器重算。若某预期值只存在于旧 model candidate、本次未接受该值，仍可能得本次分类通过。**最小修复：**v2 评分只认属于本 `analysisRunId`、对应本维 accepted 原槽的模型候选；保留旧候选、人工展示值和冲突信息，不能为了比较而删除或重写它们。旧 v1 不套 v2 槽规则，不扩科学 golden。两组合成正例共 **14** 项预期分类均可由当次 Run 的已接纳槽满足，没有据此扣减本期实际正例。

**R26-N1 · P3｜离线 operation 可以自称发生过 SDK 调用而未被文件入口指出。** `collect-contract-evaluation.mjs:630–633` 写 `realSdkCalls:0`、`notSdkExitOrBillingProof:true`，`verify-contract-evaluation.mjs:264–296` 核 scope、所有失败及窗口字段时却不核这两个声明。若自有 operation 与离线身份直接矛盾，而其他证据一致，入口仍可给合同准入。**最小修复：**在显式 fixture 成功入口核这两个固定声明，并保留输出 `providerLiveAdmission=false / sdkOrOsExitOrBillingVerified=false / harnessPassed=false`。检查声明一致不证明实际未联网，当前工件也未据此取得 live 权限。

### 归档执行、失败控制与证据缺口

**执行来自实施方，不是审查者实测。** 已核 26 组 command/pre 的 argv、入口摘要、退出／signal 与 **52** 条 stdout/stderr，按 **8** 份 Vitest JSON 重数。只改两份测试、生产逻辑未动时，首轮为 20 fail、7 pass、152 未选：**17 个业务 RED**，另 3 个是测试漏导 `sha` 的 ReferenceError；补导后这三个正对照在旧生产逻辑下为 3/3，不算产品修复。修后第一次 noEmit 因 `m1-report-admission.test.ts(1640,17)` TS2532 退出 2，原件保留；定版改动仅此测试断言，重新双构建、类型和定点 **27/27**（152 未选）。

同源整文件 **1307＋121＝1428/1428**，36 文件、122 suites，无失败／skip／todo，exit 0；旧 1407 个具名断言全保留，新 21（Host 10、文件 11）。另外四个混合文件仅选 49＋11＋27＝**87** 个纯离线例、56 未选，非四个整文件或 SDK 通过。锁定的 Node 24.22.2 双构建输入输出一致；定版 noEmit、格式、限 263 个文件的秘密扫描退出 0，非完整安全审计。M1 单文件 **85.443 秒**不是正式 B09 时长。`m1-report-admission.test.ts:32–94,477–499` 只在该测试矩阵的真实正例后复用同 root 构建见证，结束再真实核验；有指定的读文件观察、时钟／子进程注入。九组自有控制不经此 Vitest 替身。5s 读回、60s 批次与 300s B09 均未放宽。

| `D/owned-controls/` | 实际工件与可支持的结论 |
|---|---|
| `final-success`、`final-reuse-receipt` | 各 46 个引用；两 PDF、2＋1 个合成响应、真实导入／解析、Host、临时 SQLite、独立进程读回和文件 verifier。均仅 `contractAdmission=true / providerLiveAdmission=false / harnessPassed=false`；复用对象仍固定各笔原收据和响应标识。 |
| `final-second-no-receipt` | 25 个引用。保留 `fallback_previous` partial，前笔已知 2／预留 2、全账 null，第二笔网络首因，`operation.cause=MODEL_NETWORK_ERROR`、`protocolFailure=null`。 |
| `final-second-out-of-order-no-receipt`、`final-empty-final-text` | 23／16 个引用。前者账务与普通缺收据相同，第二笔 Ledger 首因仍 `MODEL_NETWORK_ERROR`，**operation** 另报协议失败、`incompleteEventTraces=[2]`；后者一笔已知 2、无预留，长度 0 阻断成功但不抹账。两组都为 0 Run／0 AI 修订。连同上一行，三组均未开下一 case，实际文件入口拒 `B09_EVAL_CASE_INCOMPLETE`。 |
| 已有 **E1**：`final-unsafe-receipt`、`final-safe-unknown-usage`、`final-safe-unknown-usage-second`、`final-wrong-estimate-second` | 四组均在收集阶段 `B09_EVAL_LEDGER_REQUIRED`，无最终 Ledger、出错该次 `events.json` 或 `report.json`，未进文件 verifier；0 Run／0 AI 修订，未开下一 case。非法请求标识连本笔诊断收据也没有；安全无 usage 可留诊断，次笔错估算留 100 tokens／自报 0 的不可信金额，两种续笔组另有首笔 2 请求的诊断副本。它们都不是最后一笔领域收据。 |

五组有报告控制的 **156 个引用、11 个逐次窗口、9 对领域／诊断收据、8 份已有领域验证报告与 4 份成功读回**已核实际字节、逐次／聚合关系及适用的投影摘要；9 份领域收据按 Host 紧凑排序 UTF-8＋LF 及绑定费率均相符。`pipeline-e2e.test.ts:1004–1080` 的 Host 对照在首／续笔安全无 usage 时均观察到 `firstFailure=ANALYSIS_USAGE_INVALID / settlement=unknown / complete=null`，已知请求小计 0／2、预留 4／2；次笔错估算也保留首笔 2 请求和次笔 2 请求预留。首笔的 0 **不是整账为零**。`attempt-ledger.ts:775–791,923–971`、`orchestrator-v2.ts:165–176`、`collect-contract-evaluation.mjs:341–350` 说明了缺件原因：现行领域 `failureCode` 不能表示全部金融／操作首因，空或落后一次的 `latest` 不能封为最终账。E1 仍交 **F04/F03-INTEGRATE** 做七个未表示码的版本化表示及实际失败封存；不猜映射、不补零、不建第二本账。

### 任务、产品与平台边界；交回原实现会话

- FIX-2 仍 `review`、父 B09 仍 `blocked`；status 的 `R25_seven_P2_one_P3_implemented_pending_independent_rereview` 是实施方冻结时的投影，本审不改。F03-BASE 仅开发就绪，F03/F04/F05/F03-INTEGRATE 进行中。普通全源、严格 A 的 B01–B09 九叶仍 `not_run`，正式 counts／exit=null、0 正式工件，F07 复用未生效。真实 worker-v2/ModelService、锁定 SDK 两协议 §50、完整 F06、F07/F08、S1–S7、当前包及适用实证／外证／声明仍欠。SDK-R 的 connection、managed、catalog 分别阻断；F10 无新 D2。FIX-1 终止非接受，R8-01/02、父 R5/E01、F02-01 均不自闭。
- 这 11 个变更未动旧 SQL／v1 schema、科学 golden、备份 GC、DOI 或三端凭据适配。历史一文一卡，标题／发表时间／作者／第一署名机构缺则标缺，不以导入时间代发表时间，不猜机构；事实绑定 PDF hash/version/parse/block 与解析器页／坐标，数字、完整单位、条件须获同一引文支持。实际数据库复验不等于文件端已核所有定位；保留旧 Run、原人工修订、元数据、分类及 notes，历史打开不触发付费分析。备份须一致快照、先固定 GC 对象、manifest 最后提交、恢复到新目录；DOI 公网已验地址固定／TLS／逐跳控制不同于内网备份信任域。以上非本期新实测。
- ADR003→002：B02/B13/G-B 开发阶段可用 Windows 开发机真实随包报告，但仍须核包内 runtime；真实系统凭据跨进程读须单独授权，只清理自建项。干净／无预装 Node 的 Windows 独立 VM 与小分发留 V01/V02，macOS/Debian 原生实测延期但不免代码与独审；签名及三端 Actions Release 产物到发行阶段才要求。合成 ACK、settled、workerExited、usage 不证明 SDK 终态、OS 退出或账单。构建、合同准入、正式叶、Gate 与发布授权彼此独立。

**交回原实现会话：**先补 R26-01 的前缀故障和 R26-02 的定价分支，配对“必须阻止发布”与“合法 partial／未知仍保留”；再把构建收据、分项理由、定位、分类与完整性检查落实到相应真实入口。E1 单列交付最终失败封存，不能以诊断或落后快照替代。请以同一新 source/build、物理前像、阶段 diff 和配对工件申请复核；无需真实 provider、系统凭据或新预算。本审查只读核 Git、源码和归档，未运行项目测试、构建、SDK、数据库、collector/verifier 或工件脚本，未联系外部服务或读/hash/copy Key／认证材料。仓库只追加本节，保留 R1–R25 原 **465,555 字节**（`a6904560a750d0bc186715a200e3924e0c1f10e2806703127eeb78828bc18494`）；不改源码、测试、status、Gate 或 index，不批准 M1、F09/F11 或发行。

## R27 — §43：R26 整改后的 M1 离线业务链独审（2026-11-19 冻结目标）

**代码 `changes_requested`（6 项 P2、1 项 P3）；验收 `needs_evidence / blocked`。** R26 的 8 项 P2、1 项 P3，对原报告列出的触发条件均有修复和配对证据。最有区分力的是三组无次收据的工件：普通断流、已 start 未 end 均保留首笔 partial；没有 start 却收到 end 时没有写入 Run 或 AI 修订。三者保留相同的已知小计、预留和次笔网络首因。本次仍不能接受：合法且已知的用量可能无法封存；独立读回也不能区分正确的 AI 修订与正文错配的 AI 行。新发现是静态判断，不是七起已发生的故障；财务 E1 有实物，单列而不重复计数。

### 所审身份与改动归属

依据：ADR003→002、`AGENTS.md`、`docs/harness/status.json` 的 `rounds.B09.repairRound`、[轮次 §43](../rounds/B09-FIX-2.md#L643)、FIX-2 计划及 11-18 执行修订、契约重设计、ADR012/013/014。沿用未参与实现的原 R18–R26 审查会话，不是第二位审查者；实施方据交接为用户启动的原 Sol Orca Pi。本会话宿主可见 `PI_MODEL=gpt-6.2-astra`、`PI_PROVIDER=openai-codex`、session `01a1ec7b-d2d1-7117-abd2-cccc387a9c53`，不据此认证后台路由或人员。未切换模型、建 Agent 或委派。

下称 **D** 为 [`artifacts/B09/B09-FIX-2/20261119T072933Z-r26-remediation/`](../../../artifacts/B09/B09-FIX-2/20261119T072933Z-r26-remediation/)。已核 `R26-remediation-handoff.md`、`entry.json`、物理前像、当前文件、`finding-disposition.json` 和执行原件。下列 SHA-256 是本机字节身份，不是签名。

| 项目 | 审查者追加前核得 |
|---|---|
| Git | `E:/Working/PDF-of-View`，`main`，入场及当前 HEAD `419323634caa5a0141882bf9567b378fd05209ee`；index 空。29 项 tracked 修改、331 项 untracked；porcelain-v1 全路径 NUL 流 `904c264c94826341eb64b5ba254793b1e48f0ff89d344106f76ea1203d77cafe`。这不是阶段改动数。 |
| 冻结身份 | R26 所审 source/build 为 `07e65e27705bf68934913cf393ab296c4dfde63f32cc43f18f7796e358eb26c1` / `f2dcbcf9813849aee8e2cced83b83691a87a7527e014b9fc5220375ca060e0d6`。本次独立枚举 **294** 个源输入，重算 source **`e135bfc520783c2eb7cb29e62584f745525427e2a4456e6591dc2fbfc9591082`**；`services/host/dist/build-manifest.json` **`4069c36caeda6fda505335b76a107a4411ebca32edae2e8fd4724223b795adbf`**。所列 **1654** 个编译输入、**157** 个输出、**17** 个冻结目标、**735** 个本期及 **703** 个上期封存工件逐文件匹配。本期目录另两件为指纹清单与封存后核验记录。 |
| 真实 diff | 不读 PowerShell／`.env` 类内容。`entry-public.diff` 等于上次 `final-public.diff`：1,556,884 字节 / `20960f78b186e9137d49e1983db7e97b540ab80237090cc5ae9c3d1ef50ccb96`。实际排敏 HEAD diff 等于本次 `final-public.diff`：1,571,047 / `ecfb24c696e2b029cfcf843c1257213690e930b8fd966fcb9b0cfb1da6da1b22`。从 **300** 份物理前像另行逐路径重建 **16** 项差异，拼合等于 `implementation-incremental.diff`：115,885 / `ee46f2df9360c357f78e390b8026404aae14cf4b3cae9e337685a8dbad2fe01f`。无增删源；其余 dirty 路径未归给本期。 |
| 工件定位 | `phase-delta.json`：`e9155ca54280b40e5200df2d75db6dfcae5674e819d1c6bb4cdbbbc5a8b2b2b1`；`review-fingerprints.json`：`a0a0351963df27c1e6333fdf7fc9171992799185de5e07964bb1625faf8094bb`；`post-freeze-checks.json`：`ac1261628c27d447cce062b5b7ebd48ce66c1b554b8fceb25f17ecde7dff6f2d`；`validation-summary.json`：`20139ceba6f6eb79cd98e4804e142f7a6c37a151e8a952c7de6de91620fea08a`。 |

16 项中，**12 份是入场时已存在的未跟踪源码／测试**：`services/host/src/analysis/{attempt-ledger,result-v2,validation-report}.ts`、`services/host/src/storage/database.ts`、`tests/analysis/{m1-report-admission.test,pipeline-e2e.test,storage-fixture}.ts`、`tools/analysis/{collect-analysis-evidence,collect-contract-evaluation,verify-contract-evaluation}.mjs`、`tools/b09-analysis-check.mjs`、`tools/build-provenance.mjs`。其余为两份轮次登记、status、Host build receipt。九叶 `sourceFiles` 原已各含这 12 份，`tools/harness/rounds.json` 未变；两版 status 除本 repairRound 外相等。此归属指实际字节增量，不指派未跟踪文件最初的作者。

### R26 原反例的复核

| R26 项 | 限定确认 |
|---|---|
| 01 工具起止 | `tools/analysis/collect-analysis-evidence.mjs:88–123,165–181,317–343,458–463` 将同一状态检查用于活动前缀和完整见证；未配对 end 锁存在原次，已 start 尚无 end 不等于配对错误。`orchestrator-v2.ts:373–407`、`service.ts:158–165` 在回退选择／写入前检查。下述三份落盘对照分开了网络首因、协议故障和能否发布。 |
| 02 费用 | `attempt-ledger.ts:739–818` 在 v2 先核规范 usage、绑定价格、来源和估算，再用可信金额判断费用 cap；可信 token 超限仍独立。`pipeline-e2e.test.ts:1081–1194` 等区分有定价却报 null、无定价却称用户价、错报超 cap 与可信真超 cap；保留零费率、浮点容差、无定价且无 cap 的已知 token／金额 null。估算不等于账单。 |
| 03 构建身份 | `tools/build-provenance.mjs:183–209` 从同一原 buffer 解析 receipt 并算 SHA，输入／输出核完才返回两者；`collect-contract-evaluation.mjs:106–117`、`verify-contract-evaluation.mjs:76–89` 不再重开路径取 fixture 报告摘要。测试注入两次不同观察，解析器仍能独立读；自有正例无此替身。不证包、整目录或所有旧入口原子。 |
| 04、05 报告 | `validation-report.ts:64–75,112–131,173–195,408–410` 核非 fatal 的 scope/分区集合、`C01/dimension` 所指维度及理由拥有槽次序；fixture 另要求 `overview`。详情单分区、overview 不同排列、真 null 维度和同槽多理由未被一概排除。跨槽重排已拒，非对槽内任意顺序背书。 |
| 06、07 结果 | `result-v2.ts:63–68,192–211,280–293` 核引文次序、数量、block、文档版本/parse/PDF 和 quote 摘要；overview 少选不得自称未截断。`database.ts:74–92,802–814,870–872` 的事务及历史入口用绑定 parse 拒 partial 解析上的 completed，只转换已识别的领域错误。真实页／坐标由带源读写另验，合法 parser partial 可保有效证据。 |
| 08、N1 评分与声明 | `tools/b09-analysis-check.mjs:299–331` 在 v2 只计本 Run、本维 accepted 原槽的模型标签，保留 v1 和人工／继承项；两组正例共 14 项预期分类均有当次命中。`verify-contract-evaluation.mjs:262–269` 核 `realSdkCalls=0` 与 `notSdkExitOrBillingProof=true`。声明一致不证明实际未联网。 |

### 本次发现：触发条件、影响与最小修复

**R27-01 · P2｜首个 case 正好用完批次 token，第二个 case 已开库，整批却没有最终报告。** `tools/analysis/collect-contract-evaluation.mjs:226–237,250–300` 只在开下一库前判上次失败或到期，待导入／解析、写 note 和建立 model 边界后才计算 `left`。若首 case 合法成功、已知用量恰为共享的 65,536 tokens，且费用和时间仍合规，Host 的 token 超限判的是 `>` 而非 `>=`，这个结果可以成立。下一 case 的 `maxTotalTokens=0` 使 `model-security.mjs:693–712` 的预算校验抛错；外层只有 `finally` 关库，`collect-contract-evaluation.mjs:634–661` 的根报告写入到不了。此处**无需第二笔模型派发，也没有未知 usage**；问题是已知的首例和下一例为何未运行不能作为完整失败批次交付。**最小修复：**从上一 case 的最终账在下次开库前查可用余额；不能授予合法下一笔时，按契约表示未开始原因并封存 failed 报告，保留首例的账、结果和读回。不要把已成功的首例改记失败、补假 attempt 或提高预算。以恰好用完和仍有可行余额作配对，核下一库、调用数和实际文件准入。

**R27-02 · P2｜可配置的费用上限被误当成一切已知费用的表示上限。** ADR012 §1 的 0–100 是**可选 `maxCostUsd`**；未设该项不等于硬上限 100。`model-security.mjs:347–356,693–719,855–871` 允许不配 cap，绑定价格每百万 token 各不超过 100,000。例：在合法 token 数内，2,000 个 input 按每百万 60,000、其余费率 0，已知估算为 120。v2 Host 的 `attempt-ledger.ts:767–818` 可以核实收据、结为 known 并清该次预留；但 `analysis-attempt-ledger-v1.schema.json:396–409,486–497` 对逐次／累计 `usage.costUsd` 一律限 100。`attempt-ledger.ts:934–982` 的 `domainSnapshot()` 随即拒绝，`orchestrator-v2.ts:403–410` 无法用这本已结算的账生成结果。即使每笔不超 100，合法合计超过也一样。**最小修复：**将授予上限与按合法 token/费率可表示的已知金额分开，按显式契约版本同步 Host 与读者。配对无 cap 合法单笔／累计、显式 cap 真超限、无定价和零费率；不截为 100，不改为 unknown，不增加费用授权。固定 0.10 cap 的 fixture 不覆盖此产品 Host 分支；未观测真实消费。

**R27-03 · P2｜两个覆盖计数彼此相等，仍可能都与绑定的解析源不符。** `context-builder.ts:181–204,233–260,298–302` 用该 parse 的 `source.blocks.length` 作为 `indexTotal`，索引至多列 24 块；索引没列全也会置 `truncated`，即便正文都被选中。`result-v2.ts:63–68` 只比较结果自报的两个数；有源的 `validateResultV2Facts`（`:280–293`；`database.ts:802–814,861–872`）也没核总数。例：源有 7 块而 overview 报 `6/6、未截断`；或 25 块都选中却报 `25/25、未截断`。前者在事务／历史已有证据可拒；后者即使只读该版本的结果也能识别，不能因此显示 `completed/passed`。**最小修复：**带源时核总数等于本 Run 的原 parse 块数，结构层共用该版本索引上限和截断必要条件；用 24/25、真实详情少选、真实 parser partial 配对。不要取今天的 parse／人工设置重判旧 Run。两组正例实际均为 `7/7、未截断`，未见上述错报。

**R27-04 · P2｜文件核了引文摘要，却没有核已接纳数字与同一引文本身相符。** `result-v2.ts:192–211` 查 citation 与 claim evidence，只用 `normalizedValue === null` 判数字不足；`analysis-result-v2.schema.json:287–354` 对数值和规范化原因分别验形状。文件入口 `verify-contract-evaluation.mjs:221–251` 调这层结构与参考比较；`tools/b09-analysis-check.mjs:283–298` 比的是 D1 的 `rawText/unit/condition`。所以保留正确 `rawText=10.5`、误存派生值 `105`，或把该 number 的 `evidenceBlockId` 指向本 claim 没有的引文时，文件仍可能认作命中。文件已有 raw 和 quote，不需原 PDF 就可发现这些矛盾。正常数据库带源路径 `result-v2.ts:294–314,340–365` 会重算 accepted claim；**不是数据库已放行错误数值**。**最小修复：**共享结果检查对保留的 model 数字复用 `normalizeRawNumber` 和 `numberRules`（`analysis-contract.mjs:380–410,427–439`），同时核派生值／原因及同一条同块引文对原数、完整单位和条件的支持。保留合法不能无损派生的 null、原词法与占位语义，不扩大科学 golden，不把文件核对称为真实页定位。

**R27-05 · P2｜同一条 claim 内颠倒两个数字理由，仍可改变 Ledger 首因。** `validation-report.ts:173–195,228–247` 只要求 owning slot 序号不递减，再取首条理由的旧码。生产者 `:516–522` 按 numberIndex 遍历；同一数字的单位和条件皆不匹配时，`analysis-contract.mjs:384–409` 先给 N03、后给 N04。若记录中二者反序，同一槽、同一 numberIndex、字段和修复性仍对；报告与 record 一致地声称 `ANALYSIS_CONDITION_MISMATCH` 时，`attempt-ledger.ts:887–914` 或持久读端可能将其当作原首因，实际应为 `ANALYSIS_UNIT_MISMATCH`。`pipeline-e2e.test.ts:1231–1249` 拒的是**不同槽**的重排。**最小修复：**按既有生产顺序核槽内可确定的阶段、数字索引和规则先后，再取首条；不排序输入，不要求拒绝正文，不误删同槽合法多理由、多个坏 quote 的重复理由或第 64 条截断前缀。

**R27-06 · P2｜读回的“七份 AI 修订”只核行存在和来源，没有核修订正文属于本 Run。** `database.ts:1020–1042` 的写端保存修订的 `analysisRunId`、`content:section` 和 `validation`。`collect-contract-evaluation.mjs:61–84,448–480` 的独立进程按 `(revisionId,cardId)` 却只取 `source`；`contract-readback.mjs:13–25` 接受 count=7/allAI，`resultSha256` 是 **analysis_runs.body** 的摘要。若自有库一份修订行仍在、仍为 ai，仅 body 误属旧 Run 或内容缺失，这些条件、SQLite 完整性和外键都可满足；`getAnalysisRun`（`database.ts:773–845`）重验 Run 的引文后返回，也未对照这些修订行。**最小修复：**在同一个限时只读子进程中逐个核实际且不同的修订、行与正文身份、本 Run、分区内容及验证摘要；让父级／文件入口要求相应有限见证，不另存一份正文。历史使用不可变修订引用，不要求该引用等于今天的可见卡头。以仅改变一份修订 body 的自有反例配对真实正例及保留人工头的旧 Run。四份成功读回支持 Run 摘要、AI 行存在、note/paper 等原断言，**未观察到损库或人工修订被覆盖**。

**R27-N1 · P3｜顶层 `failureCodes` 可与逐次记录和报告相反。** `orchestrator-v2.ts:323,346–370,395,492` 从实际拒因及未开始修复的有限原因生成它；`analysis-result-v2.schema.json:203–210` 仅限枚举及长度，`result-v2.ts:144–161` 查的是每笔的 `attempts[i].codes`。例如单笔 `initial`、报告 `accepted`、无修复或首因，却在顶层列 `MODEL_RESOURCE_DENIED`，结构／历史／fixture 文件均未因这一矛盾拒绝。**最小修复：**核从所选报告／Ledger 能推出的必要关系和不可能的成功组合；文件有各次报告时可核得更严。不可简单等同于所有 `firstFailure`：一次报告可有多个码，未开始修复有独立原因，`repair_accepted` 也须保留前次拒因。两份 `letter-experiment` 实物此栏均为空，两份成功修复实物均保留 `ANALYSIS_UNIT_MISMATCH`。

### 执行原件与 E1

**执行主体是实施方；审查者未重跑。** 核了 **31** 组 command/pre 的 argv、入口摘要、前后身份、exit／signal 及 **62** 条 stdout/stderr，并由 **9** 份 Vitest JSON 重数。原生产字节下只改三份测试／夹具：19 个业务 RED、14 通过、169 未选，另一个 fail 是 `field.candidates is not iterable`；修正该夹具后仍在旧生产逻辑取得第 20 个业务 RED。首次 noEmit 的 TS2339（`m1-report-admission.test.ts(1753,41)`，exit 2）及首次修后定点 32/34（exit 1）均保留：前者是类型错误；后二项分别是测试多算了解析器的独立 manifest 读取、存储返回 `STORAGE_TRANSACTION_FAILED` 而非相应的验证拒绝码。没有用准备错误充业务 RED。

定版重新双构建、类型及定点 **34/34**（169 未选）。同源整文件 **1316＋136＝1452/1452**，36 文件、122 suites、0 fail/skip/todo、exit 0；按文件及完整用例名核原 1428 均保留，新增 Host 9、M1 文件 15。四个混合文件另选 **49＋11＋27＝87** 个离线例，56 未选；不记作整文件或 SDK 通过。锁定 Node 24.22.2、定版双构建输入输出一致、noEmit、格式、限 263 文件扫描通过；扫描不是完整安全审计。`m1-report-admission.test.ts:33–75,516–541,612–633` 在真实正例准入后为本文件矩阵复用同 root 已验 build 见证，结束再真验；换版测试注入 manifest 观察，另有时钟／子进程控制。下列九组自有控制不经 Vitest 替身。单 M1 文件 **100.184s** 不是正式 B09 时长，5s／60s／300s 均未放宽。

| D/owned-controls 下的工件 | 实际支持的结论 |
|---|---|
| `final-success`、`final-reuse-receipt` | 各 **46** 引用；两份自造 PDF 实际导入解析，2＋1 合成响应经 Host、临时 SQLite、独立 PID 读回和文件 verifier。复用对象仍保各次不同响应标识；只给 `contractAdmission=true / providerLiveAdmission=false / sdkOrOsExitOrBillingVerified=false / harnessPassed=false`。 |
| `final-second-no-receipt`、`final-second-open-tool-no-receipt` | 各 **25** 引用。次笔最后事件分别是 `text-delta`／`tool-start`，已知请求 2、预留 2、全账 null、Ledger 次笔首因 `MODEL_NETWORK_ERROR`、`protocolFailure=null`；各存 1 Run／7 AI 修订的 `fallback_previous` partial。 |
| `final-second-unstarted-end-no-receipt` | **23** 引用。连续编号的无 start `tool-end` 后断流，财务同上，次笔网络首因不丢；operation 独立报 `B09_EVAL_PROTOCOL_EVIDENCE_REQUIRED`、`incompleteEventTraces=[2]`，0 Run／0 AI 修订。三份负报告均未开下一库，文件入口拒 `B09_EVAL_CASE_INCOMPLETE`。 |
| `final-unsafe-receipt`、`final-safe-unknown-usage`、`final-safe-unknown-usage-second`、`final-wrong-estimate-second` | 四组均在收集阶段 `B09_EVAL_LEDGER_REQUIRED`，0 Run／0 AI 修订、不开下一 case。实物无最终 `attempt-ledger.json`、失败当次 `events.json`、该次领域收据及 `report.json`，未到文件 verifier。非法标识不留本笔诊断收据；安全无 usage 可留诊断，错报费用的 100 tokens／自报 0.2 是不可信声明，续笔两组另有前笔 2 请求的诊断副本。 |

五份报告共核 **165 个文件引用、12 个逐次事件窗口、9 对领域／诊断收据、9 份领域验证报告、6 份已选结果及 4 份成功读回**。9 对收据原字节符合 Host 编码并按绑定价格复算相符，6 份结果内 40 条引文与 claim 投影一致，4 个保留的 D1 数字派生与原数一致。以上只对封存样本成立。`pipeline-e2e.test.ts:1006–1080,1125–1191` 的 Host 测试观察区分 `firstFailure=ANALYSIS_USAGE_INVALID`、`settlement=unknown`、`complete=null`、首／续笔已知请求小计 0／2 与预留 4／2；错报超 cap 不当成可信超限。首笔的 0 不是整账为零，诊断也不是领域收据。`attempt-ledger.ts:934–982`、`orchestrator-v2.ts:165–176`、`collect-contract-evaluation.mjs:338–354` 解释了 E1：领域快照还不能表示全部真实首因，空或少一次的 `latest` 不能当终账。**E1 仍归 F04/F03-INTEGRATE**：`ANALYSIS_USAGE_INVALID`、`B09_ANALYSIS_AUTH_EXPIRED`、`B09_EVAL_ATTEMPT_LIMIT`、`EACCES`、`EEXIST`、`ENOSPC`、`EPERM` 须有版本化表示及实际首／续笔失败封存，不猜码、不补零、不建第二本账。

### 任务与交接

- FIX-2 仍 `review`，父 B09 仍 `blocked`。status 的 `R26_eight_P2_one_P3_implemented_pending_independent_rereview` 是**实施方冻结时的状态**，本审不回写。F03-BASE 只表示开发就绪，F03/F04/F05/F03-INTEGRATE 仍在进行。普通全源、严格 A 的 B01–B09 均 `not_run`、正式 counts／exit=null、工件 0；F07 复用未生效。真实 worker-v2/ModelService、锁定 SDK 两协议 §50、完整 F06、F07/F08、S1–S7、当前包及适用实证／外证／声明欠交。SDK-R 的 connection、managed、catalog 分别阻断，F10 无新 D2；F09/F11、后轮、Gate 和发行均未接受。FIX-1 是终止非接受，不自闭 R8-01/02、父 R5/E01 或 F02-01。
- 本增量未改 SQL/v1 schema、科学 golden、备份 GC、DOI 及三端凭据适配。历史一文一卡，标题／发表时间／作者／第一署名机构缺则标缺，不以导入日代发表日，不猜机构；事实绑定 PDF hash/version/parse/block，页／坐标由解析器给出。重跑不覆盖人工分支、元数据、分类或 notes，打开历史不触发付费重跑。备份取一致快照、先固定 GC 对象、manifest 最后提交、只恢复到新目录。DOI 公网地址固定／TLS／逐跳控制与内网备份是不同信任域。这些是保留要求，不是 §43 新增实测。
- ADR003→002：B02/B13/G-B 开发期可用 Windows 开发机真实随包证据，但实际包内 runtime 及另行授权的系统凭据跨进程读、只清自建条目不可省。独立干净／无预装 Node 的 Windows VM 与小分发留 V01/V02；macOS/Debian 原生延期，代码和独审不免；签名及三端 Actions Release 产物只在发行阶段到期。构建、合成 ACK/settled/workerExited/usage 均不是 SDK 终态、OS 回收、账单、Gate 或发布授权。

**交回原实现会话。** 先做批次耗尽与无 cap 已知费用的配对，E1 单列做版本化失败封存，再验证实际事务、损坏历史行和文件准入。请以同一新 source/build、物理前像、阶段 diff 及正反工件申请复审，无需 provider、系统凭据、新预算或复活旧 grant。审查者只读核 Git、源码及归档，未运行项目测试、构建、数据库、SDK、collector/verifier 或归档脚本，未联系外部服务或读/hash/copy Key／认证材料。仓库仅追加本节，保留 R1–R26 原 **489,314 字节**，SHA-256 `2cdc5bdf6d3408aad84ae8a8471cdcfd95e9063e2f7273e4621cf2d2fb7eda48`；不改源码、测试、status、Gate 或 index。

## R28 — §44：R27 整改与 E1 最终失败封存的 M1 离线独审（2026-11-19 冻结目标）

**代码：`changes_requested`（8 项 P2、1 项 P3）；验收：`needs_evidence / blocked`。** R27 六项 P2 和一项 P3 的原反例均有对应修复证据。R23-E1 的证据已实质改变：七个首因可按版本表示；五组指定失败确有最终领域账、失败当次事件、根失败报告和文件准入拒绝。**不能再写成“这五组缺账”，也不能据此写成“任何已开始的失败都能落账”。** 本次首要问题是 Host 已授予一笔、collector 尚未登记观察时到期，仍能丢掉最终失败报告。下列新发现均为静态判断；没有观测到实际超支、外发、损库或正式叶误放行。

### 审查人、冻结目标与归属

- 这是沿用 R18–R27 的审查会话，没有参与 §44 实现；不是再增加一位独立审查者。实施方据交接为用户启动的原实现会话。可见环境自报 `PI_PROVIDER=openai-codex`、`PI_MODEL=gpt-6.2-astra`、session `01a1ec7b-d2d1-7117-abd2-cccc387a9c53`；不认证人员或后台路由。未切模型、未创建或委派 Agent。
- 依据 ADR003→002、`AGENTS.md`、`status.json` 的 `rounds.B09.repairRound`、`B09-FIX-2-current.md` 和实际轮次文件 §44、FIX-2 计划／执行修订／设计、ADR012–014。只审本次冻结的 R27 整改和限定 E1，不复用 R27 对 §43 的决定。
- 下文 **D** = `artifacts/B09/B09-FIX-2/20261119T093622Z-r27-remediation/`。核 `R27-remediation-handoff.md`、`finding-disposition.json`、`entry.json`、`before/`、清单与现树。`main` / HEAD `419323634caa5a0141882bf9567b378fd05209ee`，index 空；29 条 tracked 修改、331 条 untracked，porcelain-v1 全路径 NUL 流 SHA-256 `904c264c94826341eb64b5ba254793b1e48f0ff89d344106f76ea1203d77cafe`。排敏 HEAD diff（排除 PowerShell、`.env` 类路径）实核等于 `final-public.diff`：1,588,191 字节 / `80d6cf8f9f8548dcbef82ccdae6c34e7ac43302c327e3e7f5f53f46829d56786`；`diff --check` 无报错。`entry-public.diff` 与 §43 终态逐字节相等（1,571,047 / `ecfb24c696e2b029cfcf843c1257213690e930b8fd966fcb9b0cfb1da6da1b22`）。路径状态或 HEAD 相同均不代替字节证明。
- 逐路径核 **300** 份物理前像，重建 **24** 项差异：`implementation-incremental.diff` 150,726 字节 / `f41751e575cbe0960bfbd011c5afc17c774f546808e477b77464398a686f49d6`，与封存字节相同。源集合无增删，**20 份均为入场已有、HEAD 不含、现仍 `??` 的文件**：`packages/contracts/schema/{analysis-evaluation-v2,analysis-result-v2}.schema.json`；`packages/contracts/src/{analysis-attempt-ledger,analysis-contract,model-security}.{mjs,d.mts}`；`packages/harness/manifest-v2.json`；`services/host/src/analysis/{attempt-ledger,context-builder,result-v2,validation-report}.ts`；`services/host/src/storage/database.ts`；`tests/analysis/{domain-ledger-producer,m1-report-admission,pipeline-e2e}.test.ts`；`tools/analysis/{collect-contract-evaluation,contract-readback,verify-contract-evaluation}.mjs`。其余为两轮次登记文件、`docs/harness/status.json`、受忽略的 `services/host/dist/build-manifest.json`。不将其他 dirty 路径、这些未跟踪文件的初创或全部历史归给本期。
- 入场 source/build `e135bfc520783c2eb7cb29e62584f745525427e2a4456e6591dc2fbfc9591082` / `4069c36caeda6fda505335b76a107a4411ebca32edae2e8fd4724223b795adbf`；**本次** `e9ce932971b572e258898c977bf16d957c8b2dd81a1d1ccfecdd1b12ff62048b` / `a7a5f8bc0abd4266ee576dd7a8f6ab53a92766a225ea9c6084c6063932b064ca`。独立枚举 source 范围、重算映射指纹，逐项对照实际 **294 source / 1,654 compiler inputs / 157 outputs / 25 target / 956 本期及 735 上期封存工件**；D 另两件为清单自身和封存后核验。九叶 `sourceFiles` 原已各含 20 份，`tools/harness/rounds.json` 原字节不变；去掉本 repairRound 后两版 status 相等。v2 Harness manifest 本期只动 `analysisSchemaSha256`，不是更改提示词或科学 golden。
- `phase-delta.json` / `review-fingerprints.json` / `post-freeze-checks.json` / `validation-summary.json` 的 SHA-256 依次为 `6cb38fcbe22a462799ffeb5a41e840f419f5d3c9ebe0fbd05ff05a92ae1a6d67` / `d6d2344d855316b9e7442ea0c37749cb3888ff75d1b15b31c8d4563bfee518be` / `f10b8826394d312380938a99dcb0ced96a845ffe4603cc502a6e4854872534ff` / `17aad91e5be52697307f09393ad0a99e1b680b2400d05dff5037e1db8eb1adb9`。哈希是本机字节身份，不是签名、作者或授权证明。

### R27 原反例与执行证据（只确认列明范围）

| 项 | 本版与对照 |
|---|---|
| R27-01 | `tools/analysis/collect-contract-evaluation.mjs:231–263` 开下一库前从已结小计判额度。首例用完 65,536 tokens 保留成功结果、账和读回，下一例 `budget_exhausted`；尚余 100 的配对实际开第二库并完成。没有制造第二次授予。 |
| R27-02 | `packages/contracts/src/analysis-attempt-ledger.mjs:20–70` 对已知金额与预留分开设界；Host `attempt-ledger.ts:739–825,943–985` 从同一账选择版本，不改实际 cap、费率或预留。`pipeline-e2e.test.ts:1128–1188` 的无 cap 单笔 120 和 60＋60 能提交、历史可读；显式 cap=100 的真实超限仍拒，单笔 60 可继续用 v1；原零费率、无 pricing、错误估算等对照保留。是配置估算，不是账单。 |
| R27-03 / 04 | `result-v2.ts:117–122,229–240,348–358` 配合 `context-builder.ts:201–221`：带源核本 Run 的 parse 块数；24 可全列、25 即使正文全选也须标索引截断。每个保留数字重算 `normalizeRawNumber` 及 `numberRules`，拒错派生值、原因、错块和拼接证据；保留合法 null 派生与宿主占位，不从文件声称真实页坐标。 |
| R27-05 | `validation-report.ts:63–83,195–216,544–555` 在跨槽走序之外核槽内 claim／label 阶段及 numberIndex、规则先后；旧 `N03,N04` 倒置或两 numberIndex 倒置，即使同步改首因也拒。不排序输入，不禁止多个坏 quote 的重复 V02 或真实截断前缀。 |
| R27-06 | `packages/contracts/src/analysis-contract.mjs:6–34`、`database.ts:802–831`、`collect-contract-evaluation.mjs:62–91,431–509`、`contract-readback.mjs:13–26`：限时只读子进程按不可变引用核不同 AI 修订、行/正文 ID、Run、时间、section 与 validation；父级和文件要求 `revisionBodiesMatch=true`。改一份修订正文、保留 7 行及 AI 来源，有实际反例；v2 历史不取今天的人工头当旧修订。 |
| R27-N1 | `result-v2.ts:64–101,195–216` 区分只有选中报告的 Run 与有全部报告的文件，后者 `verify-contract-evaluation.mjs:425–441` 再核各次理由。单笔 accepted 凭空列 `MODEL_RESOURCE_DENIED` 和已修复却删除首笔真实拒因均拒；保留一次多码、合法未开始原因。 |

**执行主体为实施方。** 实核 37 组 command/pre 的 argv、入口摘要、源与构建前后身份、时长、exit/signal 和 74 条 stdout/stderr；由 10 份 Vitest JSON 重数。`r27-boundaries-red` 用入场生产字节，仅先改两个测试文件，16 个业务 RED／18 个通过／190 未选。存储负例的 soft 断言同时保留了未获 `INVALID_ANALYSIS_RESULT`（测试设回滚哨兵）和坏历史未被拒绝；不说坏行已提交。`r27-e1-red` 是另一阶段，不冒称全树仍是入场版本：相关 Host Ledger、共享 Ledger 与原 schema 尚未改，7 个明确码在 Host 读投影报 `ANALYSIS_LEDGER_INVALID`，两项真实文件链报 `B09_EVAL_LEDGER_REQUIRED`；9 fail／197 未选。

修后初次整组 1,332/1,334，旧断言仍要求不可表示或从领域出口取被拒收据；仅迁移相应断言后重绑定版。第一份自有控制 `r27-sealed-owned-success` 非零是普通 JSON 对象与 null 原型对象的深比较差异；保留 `owned-controls/final-success/`，不能当第十三个成功。修正控制器副本核序列化等价；不改产品代码、不跳过文件 verifier。定版定点 **44/44**、240 个未选；整文件 **1,334＋148＝1,482/1,482**，36 文件、122 suites、0 fail/skip/todo、exit 0。按文件和完整用例名核上版 1,452 项：1 条 R23-E1 标题迁移且继续覆盖两种输入，增 Host pipeline 11／领域账 7／M1 文件 12。四个混合文件另选 49＋11＋27＝87 个离线例，56 未选，不计入整文件或 SDK 通过。

锁定 Node v24.22.2 的可执行文件哈希与归档相符；有双构建输入/输出一致、noEmit、格式、限 263 文件扫描（非完整安全审计）。M1 单文件 113.093s（上期 100.184s），不是 B09 的 300s 正式时长。`m1-report-admission.test.ts:33–75,160–235,543–570,603–624` 在真实正例准入后才在本文件复用 build 见证、结束再实核；有受控 manifest、时钟和子进程分支，修订正文负例在测试自有库改一行并由实际子进程读。以下十二组自有控制不经此 Vitest 替身。5s 读回、60s 批次、300s B09 均未放宽。

### 最终文件与 E1 实证

下表均在 `D/owned-controls/verified-<名称>/`。逐一比对 `report.json` 的实际引用字节、逐次 Ledger、事件窗口、可用收据与验证报告、结果/读回及 `control-summary.json`；没有运行其中脚本或开库查询。

| 名称（清单引用数） | 观察与边界 |
|---|---|
| `success` (46)、`reuse-receipt` (46)、`token-headroom` (37) | 两份 PDF 实际导入解析、真实 Host/临时 SQLite、独立进程读回、文件 verifier；前两组各 2＋1 个合成响应、6 个已知请求；后组 1＋1、4 个请求，65,436＋100 tokens。复用收据对象仍区分响应标识。三者仅 `contractAdmission=true`，`providerLiveAdmission/sdkOrOsExitOrBillingVerified/harnessPassed=false`。 |
| `token-exhausted` (20) | 1 个合成响应、2 个请求、65,536 tokens 已知，无预留；首例 completed，保留 1 Run/7 AI 修订及实际读回；未开第二库/模型工厂。根 failed，文件拒 `B09_EVAL_CASE_INCOMPLETE`。 |
| `second-no-receipt` (25)、`second-open-tool-no-receipt` (25)、`second-unstarted-end-no-receipt` (23) | 各次笔网络中断；最后事件依次为 text-delta、尚未结束的 tool-start、没有 start 的 tool-end。已知请求 2、预留 2、完整账 null、次笔 `MODEL_NETWORK_ERROR`。前两组合法回退，存 1 Run/7 AI 修订，`protocolFailure=null`；末组独立协议故障、`incompleteEventTraces=[2]`、0/0。三者均无第二库，文件拒不完整。 |
| `unsafe-receipt` (13)、`safe-unknown-usage` (14) | 均有首笔 v2 最终失败账、当次 events、失败根报告。前者非法标识：无诊断或领域收据，另有协议故障；后者安全形状、usage=null：只有诊断收据，无协议故障。首因 `ANALYSIS_USAGE_INVALID`；已知请求小计 0、预留 4、全账 null，**0 不是总消费**。 |
| `safe-unknown-usage-second` (24)、`wrong-estimate-second` (24)、`operation-eacces-second` (23) | 保留首笔已结 2 个请求及领域收据；次笔预留 2、全账 null。前两者首因为 `ANALYSIS_USAGE_INVALID`，次笔安全诊断分别是 null usage 或 100 tokens 自报 0.2（不是可信金额）；末者在合成模型边界注入 `EACCES`，次笔有事件、无收据、首因不改。三者均无失败当次领域收据。 |

五组 E1 都是 0 Run/0 AI 修订、下一例 `prior_failure` 未开库；**都到达文件入口并被 `B09_EVAL_CASE_INCOMPLETE` 拒绝**。这比 R27 四组收集即停多出了最终失败账和根报告；拒绝成功并不等于 verifier 认证了所有诊断或原生故障。七码的逐个注入对照在 `tests/analysis/domain-ledger-producer.test.ts:158–201`；不是七种真实 OS 故障全链路实测。合计十二份根报告、15 个 case、**320 个引用、23 个按次事件窗口、15 对领域/诊断收据、15 份按次验证报告、9 份已选结果、7 份成功读回**。已结收据原字节为 Host 排序紧凑 UTF-8＋LF、估算与绑定价格相符；结果的 61 条引文投影、7 个保留数字与同引文一致。7 份读回各有成功退出的独立 PID、7 个 AI 行、修订正文/Run 摘要、note/paper 见证。这些是封存样本，不是科学验证；例如 `verified-success` 的 conference D0 虽标 reported，其引文是论文元数据，不能用测试的状态命中证明数据可用性内容正确。

### 本次发现：触发条件、影响与最小修复

**R28-01 · P2｜Host 已建账、collector 尚未登记事件时到期，已有的终账仍会被丢弃。** `services/host/src/analysis/orchestrator-v2.ts:205–209,243–266` 先 `budget.begin()` 再调包装模型；`tools/analysis/collect-analysis-evidence.mjs:232–251` 却先 `active()`，后 `++attemptIndex` 和开观察窗。若最早批次截止恰在两处之间到达，包装层可在实际模型调用前抛 `B09_ANALYSIS_AUTH_EXPIRED`。Host catch 已能以该码终结并 emit 同一笔 v2 账（`orchestrator-v2.ts:374–394,523–533`）；但 `collect-contract-evaluation.mjs:268–273,360–370` 要求 Host 笔数等于包装层计数，否则抛 `B09_EVAL_LEDGER_REQUIRED`，到不了根 `report.json`。**这不是开库前的准备失败，也不需要磁盘故障。** 若是第二笔，首笔已知消费也不能随批交付。**最小修复：**用 Host 实际授予的 attempt 身份关联观察窗。对能证明“本笔已开始、模型未获调用／无已观察事件”的情况，保留原首因、已知小计、完整预留、`eventsDigest=null` 并封存 failed；其他串次、重复、落后一笔的快照仍拒。不要虚构事件、域收据、退款或再派发。配对建账前到期与建账后、包装层登记前到期，核模型调用数、最终账和实际失败文件。

**R28-02 · P2｜先收到不可结算的通知、再发生普通网络错误，操作首因会变成无依据的协议错误。** `attempt-ledger.ts:788–825` 对形状安全但无 usage 的通知锁存 `ANALYSIS_USAGE_INVALID`、返回 unknown、不生成领域收据。`budget.ts:54–59` / `orchestrator-v2.ts:213–241` 将此次通知标作 `charged`，再用不存在的领域收据取见证，故 `fixtureValidAtReceipt=false`。若在截止内、事件顺序和工具配对都对，适配器在通知后**抛 `MODEL_NETWORK_ERROR` 而非正常返回**，`:374–395` 仍据 `charged && !fixtureValidAtReceipt` 改报 `B09_EVAL_PROTOCOL_EVIDENCE_REQUIRED`。Ledger 首因未丢；但 collector `:525–540,623–639` 以 resultFailure 当 cause，且因全账未知、未观察到坏事件，独立的 `protocolFailure` 反为 null。无 usage 本身不是事件协议违规。**最小修复：**分开“通知已处理”“财务已结算”和“有肯定的协议违规”；在不可结算分支保留真实财务首因及独立后续错误，不发布、不退款、不允许回退。配对安全无 usage 后正常返回／抛错、已结算后带真协议故障／抛错；不要使早先的协议或活动性保护失效。五组 E1 中的安全无 usage 是正常返回对照，不是上述组合。

**R28-03 · P2｜v2 失败账读端仍接纳当前 Host 明确禁止的财务状态。** `services/host/src/analysis/attempt-ledger.ts:598–624,652–692,796–825` 不许在七个扩展首因后再开一笔；已开始而收据未结算时仍占预留，没有可作为领域证据的收据摘要。`tests/analysis/domain-ledger-producer.test.ts:474–501,595–619` 特别区分了**已知消费后**记 EACCES（钱不能被抹、不能新授）与**被拒通知**（可诊断，不是领域收据）。共享读者 `packages/contracts/src/analysis-attempt-ledger.mjs:203–221,279–323` 对前笔只问 settlement 是否 known；对 unknown 只排除 knownUsage。因此 v2 声明可在 known＋EACCES 后又列一个真正 started 的 record；也可把已启动的 `ANALYSIS_USAGE_INVALID / unknown` 写成预留请求 0、带非空领域 receiptDigest，只要相关小计和引用跟着一致。`tools/analysis/evaluation-report-contract.mjs:172–205,315–342` 仍可给这种失败材料 `ledgerMetadataValidated`。这**不会令 Host 真的续权、整账变 known 或文件成功准入**，但会把一份自相矛盾的失败账当作可读的一致记录。**最小修复：**在新版本的共享读契约核上述可由记录本身决定的必要关系：扩展终因后的新授予、未结算却出现领域收据、已授予 unknown 却释放必要请求预留均拒；合法已知＋后续 I/O 错误保留那笔钱，诊断仍可独立保存。不要追溯收紧旧 v1 对不透明诊断／声明的读法（`ledger-report-binding.test.ts:574–583`），也不要从缺失的原 grant 猜确切退款额。

**R28-04 · P2｜提高可表示的金额后，逐笔已知金额未受该笔 token 能产生的最高估算约束。** `packages/contracts/src/analysis-attempt-ledger.mjs:38–51` 按产品**最大**总 token 和最高费率统一放宽 v2 usage 金额；`:279–323` 只核逐笔形状、非空、合计与预留。`services/host/src/analysis/result-v2.ts:195–215,345–358` 再核 Run 与这本账一致，不核按笔可推的上界。例：单笔已知 **1,000 tokens / USD 120**，即便不知这次具体定价，按版本当前所有类别每百万最多 100,000，最高也只可能是 **USD 100**（`model-security.mjs:291,347–360,724–752`）。这类 v2 Run 的账、总计和显示值彼此一致时，事务／历史读端没有因此拒绝的条件。不是 R27-02 已修的 **2,000** input 按 60,000 得 120 的合法情形，也不是 fixture 正例出现了错账；真实 Host 结算、fixture 成功文件端有绑定费率时还会复算。**最小修复：**v2 逐笔先核 cost 不超过按当笔 tokens 和该版本最高费率可达的保守界（保留合法浮点累加容差、真零及无价 null），再按原账求和；有绑定实际价格的入口仍按实际价格严核。不要拿 100 当隐含 cap、用今天配置回算旧账或改写历史。

**R28-05 · P2｜detail 可以声称选择了该版本根本不会选出的正文块数。** `context-builder.ts:209–221,246–260` 对非 overview 的 `required` 只取一个 kind；匹配正文的列表先 `.slice(0,2)`，且不会像 overview 一样追加其余块。`result-v2.ts:117–122,348–358` 现在核 `selectedBlockCount ≤ indexTotal`、24 块索引界和带源真实总数，未核 detail 的选择上界。例如原 parse 确有 7 块，详情却报 `selectedBlockCount=7 / indexTotal=7`；即使读的是正确原 parse，仍可误示该详情读入了全部 7 块。**最小修复：**让生产与读端共用本版本 detail 选择上界；有源时可再用原匹配集给出更紧的必要上界。保持合法 detail 的 0/1/2 个选择及 overview 的不同政策，不把之后工具可检索的块等同于初始正文块，不以今天的元数据重做旧上下文。九份已选实物都是 overview 7/7，不是 detail 反例实测。

**R28-06 · P2｜文件能核数字，却仍能把没有明示引文的 D0 `not_reported` 算作命中。** 生产端 `validation-report.ts:519–552` 和 `packages/contracts/src/analysis-contract.mjs:362–369` 对已接纳 claim 有内容可判的规则：例如 `not_reported` 必须有一条引文明示缺报，`reported` 正文不能空白。`result-v2.ts:222–242,257–274` 对已接纳项核 provenance、数字、引用顺序和摘要；`analysis-result-v2.schema.json:400–485` 没有给 model claim 加相同状态约束。文件端 `verify-contract-evaluation.mjs:221–258` 调结构验证再跑 `b09-analysis-check.mjs:280–286`，D0 比较只看 state。因此在其余工件相互一致、Letter 的 D0 引文存在且非空、但完全没有缺报标记时，文件仍可能给 `EXPECTED_D0_STATE` 这一项记命中。真实带源数据库复验会拒此候选；这不是发现已写坏论文或要求模型证明科学因果。**最小修复：**将不需查库、结果本身足以判断的 claim 状态／明示缺报／无引文理由等既有规则共用到结构或文件读端；用同一状态、带／不带已有明示语句的引用及合法 unknown/占位作对照。不要增加 golden 同义词、拼接引文或把有限词法核对写成科学正确性。

**R28-07 · P2｜数字理由即使已排序，同一数字仍可同时声称“无引文”和“引文的单位不符”。** `packages/contracts/src/analysis-contract.mjs:412–442` 在找不到该 claim 的同块引文时，直接返回唯一的 `number_reference`（N01），**不会**继续检查单位 N03。`validation-report.ts:42–83,195–228` 虽核顺序，却按 owning claim 汇总规则，未禁止同一个 `(sectionIndex,claimIndex,numberIndex)` 下有序的 N01＋N03；`:258–272` 据此算摘要码与首因。非选中报告或已拒槽无需保留正文，如果这样的报告和 Ledger 首因一致，`attempt-ledger.ts:900–924` 及读端可接受不可能的诊断，甚至把本应仅有的单位拒绝改成 `ANALYSIS_EVIDENCE_UNKNOWN` 为首。**最小修复：**按数字索引核生产规则的早返回/互斥关系，再取首因；不用找回被拒正文。配对同一 numberIndex 的不可能组合与不同数字分别有 N01、N03 的真报告；不全槽去重，不破坏重复坏 quote 或第 64 条停在半槽的真实前缀。

**R28-08 · P2｜结果里已看得出的重复修订引用，文件仍能接受“七份不同正文均匹配”的声明。** 生产者 `orchestrator-v2.ts:416–425` 每分区用不同修订 ID；写端 `database.ts:932–943,1037–1061` 用稳定卡 ID、实际不可变修订行，历史端 `:815–832` 和读回子进程 `collect-contract-evaluation.mjs:72–80` 都显式核不同引用。文件端只在 `result-v2.ts:219–228` 核分区布局/claims 数，在 `contract-readback.mjs:13–26` 核 `revisionCount=7/allAI/revisionBodiesMatch`，没有对**交付的 result.sections 本身**作等价自洽检查。两个不同 kind 引同一 revisionId，SQLite 主键决定那不可能是两份分别匹配两个分区的不可变正文；其它摘要/见证声明一致也不能消除矛盾。**最小修复：**共享 v2 结构验证先核当前 Run 内修订 ID 唯一，卡引用与生产者的 paper/version/kind 推导相符；保留真子进程查正文而不是以 Set 检查代替。用重复修订引用对照正常七引用及后来显示人工头的历史。九份结果中的修订 ID 各自确实不同；未见库损坏，修的不是 SQLite 本身。

**R28-N1 · P3｜有完整预算的文件，仍可省略实际必有的“不再修复”原因。** `orchestrator-v2.ts:335–350` 对可修 partial 的首笔，若还有 attempt 名额但请求已用尽，会写 `repair_not_started_budget_insufficient`。`result-v2.ts:73–86` 为独立 Run 保留“只有原报告的码”选项，这是合理的：Run 可能是产品 `maxAttempts=1`。但 `verify-contract-evaluation.mjs:193–217,433–441` 已知本 fixture 的 `maxAttempts=2`、逐笔请求和 case policy；一次 attempt 时只核报告代码前缀。例如首笔用完 case 的 4 请求，仅拒绝非必需的一项、有可修 eligible partial、比较及读回均过，摘要去掉该 budget reason 仍不因这个矛盾被拒。**最小修复：**文件侧在这类能从实际 policy、Ledger 和报告确定的分支核必要原因；保持预算不足和可行性未证实的区别，不给其它不确定分支编造原因，也不要求 `maxAttempts=1` 或本来不许修复的 Run 写该码。

### 任务、其他边界与交回

- `status.json` 的 `R27_six_P2_one_P3_and_E1_offline_implemented_pending_independent_rereview` 是实施方冻结投影，独审不回写。FIX-2 仍 `review`、父 B09 `blocked`。F00/F01/F02/F03-BASE 只完成既定范围，F03/F04/F05/F03-INTEGRATE 进行中。普通全源及严格 A 的 B01–B09 均 `not_run`、正式 counts/exit=null、正式工件 0；F07 复用未生效。真实 worker-v2/ModelService、锁定 SDK 两协议 §50、完整 F06、F07/F08、S1–S7、当前包和适用实证/外证/声明仍欠；SDK-R 的 connection、managed、catalog 分别阻断，F10 无新 D2。M1、F09/F11、后轮、Gate、发行均未接受。FIX-1 终止非接受；R8-01/02、父 R5/E01、F02-01 不因此自闭。
- 本期未改旧 SQL/v1 schema、SDK、DOI、三端凭据适配、科学 golden 或备份 GC。历史一文一卡，标题/发表时间/作者/第一署名机构显示或标缺；不拿导入日当发表日、不猜机构。证据绑定 PDF hash/version/parse/block，页及可靠坐标由解析器给出。事务保留人工作为当前卡头、原元数据、人工分类及 notes；查旧 Run/缓存不自动付费重跑。备份一致快照、先固定 GC 对象、manifest 最后提交、恢复到新目录；DOI 公网固定地址/TLS/逐跳重验与用户内网备份是不同信任域。列出的是产品要求与本增量边界，不是对备份、网络或三端给出新实测。
- 按 ADR003→002：开发期 B02/B13/G-B 可用 Windows 开发机的真实随包报告；包内 runtime 和另获授权的系统凭据跨进程读取、只清理自建项不能豁免。干净／无预装 Node 的 Windows 独立 VM 和小分发留 V01/V02；macOS/Debian 原生实测延期，不免代码与独审；签名与三端 Actions Release 产物在发行阶段到期。合成 ACK/settled/workerExited/usage 不证 SDK 终态、OS 回收或账单；从此前包使用已核 Node 也不是此次软件包的整体验证。

**交回原实现会话。** 优先 R28-01/02：配对到期时点及通知后抛错，保住同一本真实终账、失败首因和未观察字段；再补 v2 账读端与结果／文件的一致性检查。各反例保留真实入口 RED/GREEN、同源整文件与逐文件冻结差异，不需真实服务、凭据、新预算或恢复旧 grant。审查者只读核源码、Git 和归档；未运行项目测试、构建、数据库、SDK、collector/verifier 或工件脚本，未联系外部服务或读/hash/copy Key／认证材料。唯一仓库写入是向普通、非链接、单硬链接的本报告追加本节；R1–R27 原 **510,920 字节** / `409bd3eb774c10f3460b919384072c609f489640ae945b655480ead1e41e22d6` 保留，不改源码、测试、status、Gate 或 index。

## R29 — §45：R28 整改后的 M1 离线业务链独审（2026-11-19 冻结目标）

**代码：`changes_requested`（8 项 P2、1 项 P3）；验收：`needs_evidence / blocked`。** R28 八个 P2 和一个 P3 的原反例均有修复证据。批次等号到期时，已授予但未调用的那一笔现在有真实终账；安全的无 usage 通知后普通断流，也能保留财务首因。不要把这两种情形或 §44 已封存的五组 E1 再报成缺件。尚不能接受整条链：例如派发见证与收据请求数冲突时，Host 会先改成已结算，再在导出时拒绝自己的账，collector 因而拿不到最终失败报告。下列 R29 发现来自静态审查，不是本次实测事故；未观察到真实超支、外发、损库或正式叶误放行。

### 冻结范围、差异与独立性

- 审的是 `docs/harness/rounds/B09-FIX-2.md:661` 的 **§45**，不是 §44 或后续计划。依据 `status.json` 的 `rounds.B09.repairRound`、`B09-FIX-2-current.md`、实际轮次、FIX-2 计划、2026-11-18 执行修订、设计和 ADR012–014；平台要求按 ADR003→002 和 `AGENTS.md`。沿用未参与实现的 R18–R28 审查会话，不增加独立审查人数。实施方据交接为用户启动的原实现会话。可见环境自报 `PI_PROVIDER=openai-codex`、`PI_MODEL=gpt-6.2-astra`、`PI_SESSION_ID=01a1ec7b-d2d1-7117-abd2-cccc387a9c53`，不认证人员或后台路由。未切模型、建 Agent 或委派。
- 下文 **D** = `artifacts/B09/B09-FIX-2/20261119T143456Z-r28-remediation/`。对照 `R28-remediation-handoff.md`、`finding-disposition.json`、`entry.json`、`before/`、阶段差异、封存清单及工作树。`main` / HEAD `419323634caa5a0141882bf9567b378fd05209ee`，index 空；29 条 tracked 修改、331 条 untracked，全部路径 porcelain-v1 NUL 流 SHA-256 `904c264c94826341eb64b5ba254793b1e48f0ff89d344106f76ea1203d77cafe`。排除 PowerShell／`.env` 类路径，`entry-public.diff` 与 §44 `final-public.diff` 字节一致，1,588,191 / `80d6cf8f9f8548dcbef82ccdae6c34e7ac43302c327e3e7f5f53f46829d56786`；当前排敏 HEAD diff 与 D 的 `final-public.diff` 一致，1,606,398 / `a8ba86b640f85ce64d1ce023ba39978471f9a46127e144b816dea9120ca6e45e`，`diff --check` 无报错。路径状态或 HEAD 相同都不能代替字节核对。
- 入场 source / Host build 为 `e9ce932971b572e258898c977bf16d957c8b2dd81a1d1ccfecdd1b12ff62048b` / `a7a5f8bc0abd4266ee576dd7a8f6ab53a92766a225ea9c6084c6063932b064ca`；**所审终态**为 `a6b538c3dfd02fa2a9f051c75753faa02d97b9ef166a7085464087ff6b8f3ca1` / `717f22f7ebac438d8c7090f73338ef3b82bba9aa4d3b3d828ea23432f9e2fd06`。独立枚举 source 范围，重算映射指纹，核 300 份物理前像；按路径重建 **18 项**差异，等于 `implementation-incremental.diff` 的 118,755 字节 / `115c1e0ca4420cc1bb49ec2ed2485343188557be438c8edda58e26f7871f88ed`。
- 其中 **14 份是入场已有、HEAD 不含、现仍 `??` 的源或测试**：`packages/contracts/src/analysis-attempt-ledger.mjs`、`packages/contracts/src/analysis-contract.{mjs,d.mts}`、`services/host/src/analysis/{context-builder,orchestrator-v2,result-v2,types,validation-report}.ts`、`tests/analysis/{domain-ledger-producer,m1-report-admission,pipeline-e2e}.test.ts`、`tools/analysis/{collect-analysis-evidence,collect-contract-evaluation,verify-contract-evaluation}.mjs`。未增删源。其余为两个轮次登记、`docs/harness/status.json`、ignored 的 `services/host/dist/build-manifest.json`。不把其他 dirty 路径、文件初创或历史作者归给本期。九叶 `sourceFiles` 原已各含这 14 份；`tools/harness/rounds.json`、v1/v2 JSON schema、v2 Harness manifest 及 golden 未改；去掉该 repairRound 后两版 status 相等。
- 逐项核 **294 source / 1,654 compiler inputs / 157 outputs / 19 target / 673 本期及 956 上期封存工件**。编译输入及输出的路径集合未变，分别有 6 和 9 个摘要改变；没有因此把旧测试借给新目标。D 另两件为清单本身和封存后核验。`phase-delta.json`（逐文件前/后 SHA）为 `b84634ac8ed49cbfbe0f1c0cb92e598725409a6111c885a6ef63e3ca36e6c384`；`review-fingerprints.json` 为 `aeb4c628be59f5ef66a740102740f1807ca7fe06f205e35df4e03e73abc6e27e`；`post-freeze-checks.json` 为 `45a8cf764936af3d56e7fc7a9a57be1ee1f03e29e97f581b4d7376a22180bb69`；`validation-summary.json` 为 `ec0efa4c7aa2bb26286c50971f6242fb7f1832d89dcbd4096047f38c09d0ae58`。哈希是本机字节身份，不是签名或授权。

### R28 的原问题：本版确认到哪里

| 原项 | §45 的修复与证据边界 |
|---|---|
| 01、02 | `orchestrator-v2.ts:208–244,260–279,387–415`、`collect-analysis-evidence.mjs:233–271,327–336`、`collect-contract-evaluation.mjs:335–342,362–386,545–559`：窗口在批次活动检查前登记，按 Host 的 attemptId/grantId 核对应关系；已授予但未调用只容许受限终态，不补事件、收据或退款。`finish` 正常处理但留下 unknown 后再抛普通网络错时，以账本首因为准；已结算且见证不完整仍报协议故障。见下表五份实际失败报告，不外推到其他时点、通知或错误组合。 |
| 03、04 | `packages/contracts/src/analysis-attempt-ledger.mjs:99–109,228–238,298–317`：v2 拒扩展终因后再有 started、已开始 unknown 却无请求预留或声称有领域收据；已知金额受本笔 tokens × 允许的最高费率及相对浮点容差约束。`domain-ledger-producer.test.ts:202–259`、`pipeline-e2e.test.ts:1128–1192,1212–1229` 等配对：已知后 EACCES 可读，1,000 tokens / USD 120 拒；足量 tokens 的合法 USD 120、两次已结 60、真零、null 和上界附近的浮点不误拒。未变更真实费率、cap 或旧 v1 的不透明诊断。 |
| 05、06 | `context-builder.ts:149–156,220–228` 与 `result-v2.ts:121–129,382–388` 共用 detail 选择上界；`pipeline-e2e.test.ts:1193–1211` 使用真实只匹配一块的详情，拒报 3 或 2。`result-v2.ts:244–269` 对当前 model claim 重核既有状态规则、非空白 quote、明示缺报及 D1 要求；`m1-report-admission.test.ts:880–913` 的文件入口拒 Letter 无标记的 D0 或空白 reported 正文。保留合法 unknown 和 Host 占位，不扩科学词表。 |
| 07、08 | `validation-report.ts:217–241` 对每一具体 numberIndex 核早返回互斥；同数字 N01＋N03 拒，不误拒不同数字分别报错、重复坏 quote 或真截断前缀。`result-v2.ts:227–243` 先核本 Run 修订 ID 唯一、卡 ID 从 paper/version/kind 稳定推导。文件负例实际进入 verifier；历史及独立进程仍查不可变修订正文（`database.ts:802–832`、`collect-contract-evaluation.mjs:62–91`），未用 Set 或当前人工头代替正文。 |
| N1 | `verify-contract-evaluation.mjs:433–453` 对单笔可修、已耗尽 case 上限的明确分支要求 `repair_not_started_budget_insufficient`。实际 4 请求 partial 能准入；从文件删除原因或改为 feasibility-unproven 均拒。不因此要求 `maxAttempts=1` 的独立产品 Run 报这个码。 |

### 实施方运行与实物；不是审查者复跑

- 核对 **31 组完整 command/pre、62 条 stdout/stderr、11 份 Vitest JSON** 的入口、argv、时长、退出、源和构建前后身份及逐条计数；另有一个未配成 command 的 pre。`r28-boundaries-red` 在入场生产字节仅先改三份测试，18 fail / 6 pass / 284 未选：其中 16 个业务 RED，2 个详情断言是夹具误把匹配数当小于 2。修正后 `r28-detail-red` 在原生产代码得另 2 个业务 RED，80 未选。存储负例有回滚哨兵和坏历史行对照；不声称旧逻辑实际提交了坏行。
- 两份 noEmit 非零原件（`r28-first-types` 的 TS18048、`r28-target-types` 的 TS2339，均 exit 2）不是业务 RED。修后 `r28-retry-targeted` 22/24，两处重复写 clean Run 的夹具报 `ANALYSIS_RUN_IMMUTABLE`；`r28-sealed-targeted` 一度 24/24。首轮宽组 `r28-sealed-host-and-v1` 是 **1,345/1,346**，Host 回调 getter 被读 1 次而期待 0；在 spread 前恢复既有 domain 回调 descriptor 检查后重绑，非零记录未删，不把这次回归算通过。
- 定版定点 **25/25**（347 未选）；相关整文件 **1,346＋160＝1,506/1,506**（36 文件、122 suites、0 fail/skip/todo、两个命令 exit 0）。按文件和完整用例名含重复次数，旧 1,482 条全留，新增 pipeline 4、领域账 8、M1 文件 12。四个混合文件另选 49＋11＋27＝87，56 未选；不是 SDK 通过，也不和定点／整文件重复相加。定版锁定 Node v24.22.2（可执行文件 SHA-256 `1c331340fa6cac5e4294725959070a143fa0507195a78ad77eed7943f719aac9`），双构建同输入/输出、noEmit、格式、限 263 文件扫描通过；不是完整安全审计。M1 单文件 **201.479s**（§44 为 113.093s），不证明 300s 的正式 B09 足够，5s 读回、60s 批次均未放宽。
- `tests/analysis/m1-report-admission.test.ts:33–75,160–241,550–574,576–630`：真验正例后在本文件内复用经核的 build 见证，退出再实核；有受控 manifest、时钟、子进程分支及自有报告变体，不是每个变体重新建包查库。六组自有控制调用实际 Host、SQLite、collector、文件 verifier，无该 Vitest provenance 替身；到期控制用受控 Date 和包裹真实 `AttemptLedger.begin` 的时钟钩子，模型始终合成。不是原生时序或系统凭据实测。

**六组封存**（D 的 `owned-controls/verified-<名称>/`，括号为根清单引用数）。逐个核了根报告、引用原字节、Ledger、按次摘要、窗口、已有收据/事件/验证报告及适用的结果、读回；控制摘要与相应命令 stdout 相符。

| 名称 | 实物中的结果 |
|---|---|
| `deadline-before-first-grant`（6） | grant 前等号到期，模型调用 0，真实空账/空窗口，无 event／receipt，`cause=ANALYSIS_TIMEOUT`、无协议故障。这里的空账不能移给已授予的两组。 |
| `deadline-after-first-grant`（11） / `deadline-after-second-grant`（22） | 末笔有真实身份，`failed / unknown / B09_ANALYSIS_AUTH_EXPIRED`，派发见证 0，事件与领域收据摘要均 null、无当次事件文件；总账 null。前者模型调用 0、已知请求小计 0／预留 4；后者只调用第一笔，保留已结 2、次笔预留 2。没有把“未观察”说成退款或实付 0。 |
| `unknown-then-network`（24） / `known-incomplete-then-network`（25） | 均保留已结首笔。前者第二笔有安全 `usage=null` 诊断收据、无领域收据，首因及 operation.cause 为 `ANALYSIS_USAGE_INVALID`；尾因 `MODEL_NETWORK_ERROR` 在当次有限诊断中，`protocolFailure=null`，已知 2／预留 2、全账 null。后者第二笔已结但窗口止于 `tool-end`，cause 与 protocolFailure 为 `B09_EVAL_PROTOCOL_EVIDENCE_REQUIRED`；保留已知 4、零预留。以上五份失败根报告都是 0 Run/0 AI，下一例 `prior_failure`、未开下一库，文件实际拒 `B09_EVAL_CASE_INCOMPLETE`。 |
| `case-requests-exhausted-retry`（37） | 首例四请求、一笔可修的非必需项拒绝，partial 和 budget reason 均保留；次例两请求、一笔 completed。两例都落 Run 和七份修订、实际独立读回。只得到 `contractAdmission=true`；`providerLiveAdmission`、`sdkOrOsExitOrBillingVerified`、`harnessPassed` 均为 false。原 `verified-case-requests-exhausted/` 有报告和 pre，130s 是**六控制外层批工具**时限；该次缺最终 command/控制摘要，exit 未知，不作第七组成功，不说产品超时。 |

六份完整报告共 **7 个 case、125 个引用、9 个 attempt 窗口、7 份当次事件、6 对领域/诊断收据、另 1 份仅诊断收据、5 份逐次验证报告、2 份结果和 2 份成功读回**。已结收据原字节为紧凑排序 UTF-8＋LF，分项与绑定费率复算相符。两份读回各核 7 个不同修订、`allAI/revisionBodiesMatch`、Run 摘要、note/paper、完整性/FK、正常退出 PID 与截止时间；不是本审查者打开数据库。14 条引文投影、2 个保留 D1 数字与同引文一致；Letter D0 有明确缺报句，conference 的 reported D0 引的是 metadata。对照能证明状态/词法及管线，不证明科学内容正确。§44 五个 E1 实物仍属原身份；§45 不以它们替代本版六份控制，也不丢弃其历史证据。

### 本次冻结代码的发现（静态；位置均为 §45）

**R29-01 · P2｜授予后、模型调用前只查批次截止，较早的 case 截止仍有空档。** `tools/analysis/collect-contract-evaluation.mjs:155–157,269–271,307–317` 有 60s 批次和最多 45s 的 case；`services/host/src/analysis/orchestrator-v2.ts:114–122,205–212,260–275` 将两者的最早截止传给包装层。`tools/analysis/collect-analysis-evidence.mjs:270,329–336` 虽先登记窗口，却只调用检查**批次**截止的 `active()` 就将 `modelInvoked` 置真并调用模型。若 grant 返回后时钟恰到较早的 case 截止、但批次仍有时间，合成边界可以收到一次本不应开始的调用；传入 signal/deadline 不是调用前已拒绝的证据，排队的 timer 也不保证此刻已触发。后面的 Host 活动性检查可阻止发布，不能撤销调用。现有三组时钟控制切到 `authorization.json.deadlineAtMs`，没有区分这两个时刻。**最小修复：**保留先按真实 grant 登记，在实际调用前用 Host 传入的最早截止和取消状态作最终检查；相应调整 `collect-contract-evaluation.mjs:374–383` 的“未调用”终态判定，保留原有限原因、已知小计、预留与空摘要，不把所有失败均放行。对照 case 先到、两截止重合及尚未到期三种情况；不涉及真实 provider。

**R29-02 · P2｜派发见证多于收据声明的请求时，同一本账可在最终导出时失效。** `collect-analysis-evidence.mjs:364–372` 转交 phase；`services/host/src/analysis/attempt-ledger.ts:695–706` 对本笔合规的 worker `fetch-start` 按不同 requestIndex 计数。`:725–755,808–827` 核收据请求不超过 grant，却不在结算前核这些已观察的见证。例如 case grant=4，有三个不同请求的见证、收据只报两请求，其余 usage/绑定/事件均正常：当前 writer 先设 `known`、清预留、建立领域收据；共享 reader `packages/contracts/src/analysis-attempt-ledger.mjs:298–310` 明确拒绝 `observedRequests > knownUsage.requests`。`attempt-ledger.ts:943–992` 锁存投影失败，`orchestrator-v2.ts:165–176,334–337,403–410,546–552` 发不出终账；collector `:362–386` 只得到 null 或前一笔快照，无法写根报告。三次见证不是三次已计费，也不表示发现实际超支。**最小修复：**在修改已知小计、释放预留、生成领域收据**之前**核这个必要条件；矛盾时从同一账出可表示的失败、保留预留和合规诊断，不裁掉见证、不反推账单，也不采信自相矛盾的已知消费。配对重复同一 index、少于／等于收据计数与多于计数，核首/续笔到真正的失败文件。这里是新的 E1 边界，不是 R28 所修“批次等号到期少一窗”。

**R29-03 · P2｜Host 在收据回调内抛出财务拒绝后，适配器的普通尾错仍会误导操作首因。** 区别于 R28-02 的 `finish` **正常返回 unknown**。`services/host/src/analysis/attempt-ledger.ts:342–377,725–751,830–849` 允许形状安全的配置摘要进入绑定检查；若摘要与本笔不符，会锁存 `ANALYSIS_USAGE_INVALID` 并抛错。`orchestrator-v2.ts:227–244` 的 `receiptProcessed=true` 在 `budget.finish` 返回之后才设。若是第二笔、首笔有合格的 partial，适配器接到该回调拒绝后以普通 `MODEL_NETWORK_ERROR` 结束，事件次序都合法且未到期，`:387–416` 将按网络错尝试回退，而不是按账中不可回退的财务首因停止。`result-v2.ts:182–199` 会因第二笔的真正首因再拒该回退，`orchestrator-v2.ts:531–532`、`collect-contract-evaluation.mjs:142–153,646–656` 可使根操作原因变作 `ANALYSIS_RESULT_INVALID`。**账内首因仍在，结构复验也阻止写库**；缺陷是调用者误入回退、根报告错责，不是已发布坏 Run。**最小修复：**明确记录本笔收据处理是未进入、已被 Host 拒绝还是已结算；若只是普通尾错，先尊重 Host 已锁存的不可回退原因，尾错另留诊断。保留取消／安全／到期检查和真正的协议故障；用正常返回 unknown、回调抛拒绝后断流、从未通知而断流配对。

**R29-04 · P2｜已有结算通知但缺终态事件，全账未知时可漏报独立协议故障。** `tools/analysis/collect-analysis-evidence.mjs:88–123,289–327` 在通知时关闭窗口，但按序到达 `tool-end`、尚无 `model-settled` 是合法的**未通知前缀**，不会置 `trace.incomplete`。此时若实际收到形状安全且自报 settled 的 `usage=null` 通知，然后普通断流、不再有事件，则“通知到来时缺终态事件”已经可判。`orchestrator-v2.ts:241–244` 只在已知结算时核 notice-time 见证；`collect-contract-evaluation.mjs:535–559` 用领域收据（本笔为 null）算出窗口不完整，又因整账 unknown、无锁存标记而写 `protocolFailure=null`。这不同于**没有**通知且只观察到合法前缀，也不同于本次两个分别只改变 usage 或终态事件的控制。**最小修复：**在收到本笔通知时独立核对已知的事件次序／终态，锁存肯定的窗口故障；不让它取决于是否有领域收据，也不因 usage=null 自行判协议违规。分别保留财务首因、网络尾因和独立协议码；不发布、不重扣，普通无收据前缀仍可按原规则处理。

**R29-05 · P2｜v2 未结算的已启动记录可以保留一个请求、却声称其余必要预留已释放。** `services/host/src/analysis/attempt-ledger.ts:599–625,639–674,808–815` 只有剩余 requests、tools、tokens 都正且有 cap 时剩余金额也正，才授予；整份 grant 入预留，只有可信结算才一并清零。`packages/contracts/src/analysis-attempt-ledger.mjs:298–317,320–340` 对 v2 的 started/unknown 只要求请求预留 ≥1 且无领域收据；`analysis-attempt-ledger-v1.schema.json:467–499` 被 v2 沿用的预留 shape 各栏可为 0。故例如 `ANALYSIS_USAGE_INVALID / unknown`、请求仍预留 2，却把 token 或 tool 预留置 0，并在合计维持一致，`tools/analysis/evaluation-report-contract.mjs:164–204,315–342` 不因此拒该失败材料。不是 Host 实际退款或成功准入。**最小修复：**对这一版本真实已启动且未结算的 grant 核必要的正 token/工具预留；有 cap 的金额不能是零余额，没有 cap 的 null 不误拒。有绑定原 policy 时才能核精确余额；不能反推消费、收紧旧 v1 或混淆未开始／已结算的合法零预留。

**R29-06 · P2｜详情少选了实际匹配块却报“未截断”，带源写入和历史读回仍不会因覆盖矛盾而拒。** `services/host/src/analysis/context-builder.ts:149–156,220–229,255–271` 对 detail 从绑定 parse 得到至多两块的初始候选；任一未纳入即令 `contextTruncated=true`，索引超 24 块也是独立的截断条件。`services/host/src/analysis/result-v2.ts:121–129,379–389` 对 detail 只查“不超过匹配数”。例如 §45 的真实背景详情源恰匹配一块、索引不截断，把 `selectedBlockCount=1` 改为 0 而保留 `truncated=false`、原 completed；现有事务／历史事实复验并不从这对字段看出漏选。这个反例**不是** R28-05 的“选了太多”。**最小修复：**带绑定源时共同推导此版本的必要截断关系：少于应尝试的匹配数或索引被截就不能报 false。保留无匹配的 0、实际 1/2、因提示字节界少选且真正 truncated，以及 parser partial；不要用今天的元数据重放旧提示。

**R29-07 · P2｜当前 Run 的分类标签没有证据也没有缺证理由，文件仍可把它计作参考命中。** `services/host/src/analysis/validation-report.ts:597–618` 对模型 label 的 `evidenceBlockIds=[]` 且没有非空白 `missingEvidenceReason` 明确拒为 V05。`services/host/src/analysis/result-v2.ts:305–354` 虽核本 Run、accepted 原槽、维度及归一值，却只以空证据标 `missingEvidence`，不要求理由。`tools/b09-analysis-check.mjs:299–331` 的比较仍可命中该 accepted label。触发条件：合法 partial 的其他必需项、引文、读回声明和摘要都一致，当前模型的一条必需分类无证且理由为 null。文件可认可生产端不会接纳的原槽，带源事务复验则会拒；这不是科学判断，也不是继承标签应补理由。**最小修复：**在共享结果读端，对**本 Run 的模型 label**共用既有 V05 的可判条件，缺证有明确理由仍可 partial；不把这个限制套给历史书目／人工标签，不删当前用户 override。实际文件入口配对有理由、无理由及 inherited 三类。

**R29-08 · P2｜成功文件只核修复的最终实际用量，没排除连最低预留都不可能授出的第二笔。** `services/host/src/analysis/repair-feedback.ts:45–97` 的合成 profile 要求至少两请求：用剩余 tokens 和每请求输出上限建只读投影，第一份预留不释放再查第二份。`packages/contracts/src/model-security.mjs:801–827` 每次至少预留 `maxOutputTokens`，另加实际提示字节。文件 `tools/analysis/verify-contract-evaluation.mjs:186–217,359–391,409–431` 查两个已结算用量、可修报告和布局，却未在两笔之间核这项**不依赖被拒正文也能算出的下界**。例如首笔后尚余 3,000 tokens、2 个请求及足够工具/金额，policy 每请求输出 2,048：不计任何提示，两份预留也至少 4,096，producer 必拒派第二笔；两份实际收据仍可能声明使用量都在上限之内、并给下一 case 留出余额。其余清单/报告一致时，文件可据这样的材料接受 `repair_accepted`。这是合同文件的误准入，不是看见实际超支。**最小修复：**在核第二笔之前用首笔已结余额和同一 profile 核可证明的预留下界；有完整受信输入时才作更精确的判定。保留真正有余量的修复、首次运行的不同策略；不落被拒正文，不把预留计作消费，不提预算。

**R29-N1 · P3｜一次 eligible partial 尚余非零余额，文件可把“不再修复”的说明整条省掉。** 已修的 R28-N1 是四个请求**耗尽**；这里是首笔用了 3/4，请求剩 1，其他各项都没碰顶。`orchestrator-v2.ts:350–385` 和 `repair-feedback.ts:30–41,65–73` 在这个正常活动分支，要么先因反馈本身超界记 `repair_not_started_feasibility_unproven`，要么因剩余请求少于 profile 最低两请求记 `repair_not_started_budget_insufficient`；没有“未再尝试且无说明”的成功分支。`result-v2.ts:84–92` 给 policy 未知的独立 Run 保留仅报告码的选项合理，但文件 `verify-contract-evaluation.mjs:433–453` 在 3/4 时也仅要求报告码前缀。即使其他参考项、状态和读回一致，**完全无**未开始原因的单笔可修 partial 仍可能准入。**最小修复：**仅在文件已证 `maxAttempts=2`、单笔 eligible/可修、成功封存时要求一个真实的未开始原因；若可进一步确定才核具体码，不臆测反馈长短，也不强加给不可修或 `maxAttempts=1` 的历史结果。

### 任务边界与交回

- `rounds.B09.repairRound.phase=R28_eight_P2_one_P3_offline_implemented_pending_independent_rereview` 是实施方冻结投影；本审不回写。FIX-2 仍 `review`、父 B09 `blocked`。F00/F01/F02/F03-BASE 在既定范围完成，BASE 仅表示开发就绪；F03/F04/F05/F03-INTEGRATE 进行中。普通全源、严格 A 的 B01–B09 为 `not_run`、正式 counts/exit=null、0 正式工件，F07 复用未生效。真实 worker-v2/ModelService、锁定 SDK 两协议 §50、完整 F06、F07/F08、S1–S7、当前包及适用实证/外证/声明仍欠；SDK-R 的 connection、managed、catalog 分别阻断，F10 没有新 D2。M1、F09/F11、后轮、Gate 和发行均未接受；FIX-1 的终止非通过，R8-01/02、父 R5/E01、F02-01 不因此关闭。
- 对历史／人工的核对：`services/host/src/library/history-query.ts:184–237` 和 `library/metadata.ts` 将标题、发表时间、作者、第一署名机构及缺失状态与导入时间分开；历史一文一卡，不猜机构、不以导入日代发表日。`analysis/service.ts:116–166`、`storage/database.ts:774–857,932–1061` 保留历史/缓存读取、源与事务活动性检查、不可变 AI 修订及人工卡头；不从今天的人工分类、metadata 或 notes 重构旧判定。实际坐标和页须核所属 PDF hash/version/parse/block 的解析记录，降级页级不变；不把文件里的坐标声明或合成 ACK 当作实测。没有更改旧 SQL、SDK、科学 golden、备份 GC、DOI 或平台凭据适配。
- 备份仍要一致快照、先固定 GC 对象、manifest 最后提交、恢复到新目录；DOI 公网地址校验/固定已验地址、TLS、逐跳重验，和内网备份是不同信任域。本期没有做这些功能或原生三端实测。按 ADR003→002，B02/B13/G-B 开发期可用 Windows 开发机真实随包报告，包内 runtime、单独授权后的真实系统凭据跨进程读取和仅清理自建项不能免；干净无预装 Node 的 Windows 独立 VM 与小分发在 V01/V02。macOS/Debian 原生延期，不免代码及独审；签名条件与三端 Actions Release 产物到发行阶段取证。构建、有限扫描、合同准入、Gate 批准和发布授权不是同一件事。
- 六份报告只证明列明的路径。开库、解析或实际写盘本身失败也未获本期穷尽验证；例如 `collect-contract-evaluation.mjs:261–291,690–705` 的准备与最终封存不在同一个失败转报告分支。不把不可写介质当作已成功封存，不借旧 grant，不给未观测派发、费用、worker 退出或原生故障补证明。

**交回原实现会话。** 先处理 R29-01/02 的最早截止及失败终账，再分别核通知结果、协议故障、剩余预留和结果/文件的必要条件。每个反例保留实际入口的正负对照、原始非零和同一新 source/build，附物理前像与逐文件哈希再交独审。不需要真实 provider、凭据、更多额度或放宽 5s/60s/300s。审查者未执行项目测试、构建、数据库、collector/verifier、工件脚本或外部服务，未读/hash/copy Key 或认证材料。唯一仓库写入是对普通非链接、单硬链接的本报告追加本节；首次长命令在 Python 解析阶段即失败、未写入，随后每段从已核哈希以 append 模式写入。R1–R28 原 **537,334 字节** / `9b6f84541017b779288527ced3c790c93abb7df214d71dceceeaa24533b89bc0` 不变，不改源码、测试、status、Gate 或 index。

## R30 — §47：R29 九项整改的同版独立复审（2026-11-20 UTC）

**代码：`changes_requested`；验收：`needs_evidence / blocked`。触发跨层验收表的停止条件：暂停同类分支补丁和 F06 扩面，回到共享契约。** §47 确实修复了 R29 所举的到期后调用、先结算再拒见证、部分财务首因丢失等具体情形。但 Host 仍可产生共享读端无法表示的失败账；文件也仍可接受 Host 不可能授予的修复。下列反例是静态判定，未执行或构造这些报告，不是观察到真实超支、外发或损库。

### 对象、独立性与字节边界

- 本次是未参与实现的独立 Pi 审查会话，未沿用实现会话上下文，未切换模型、创建 Agent 或委派。环境可见 `PI_PROVIDER=openai-codex`、`PI_MODEL=gpt-6.2-astra`、`PI_SESSION_ID=01a1f735-18f3-774a-92c3-fcf0a825666f`；这是宿主自报，不认证后台模型或人员。先读 ADR003→002，再按 `AGENTS.md`、`status.rounds.B09.repairRound`、[轮次 §47](../rounds/B09-FIX-2.md)、B09 主计划、FIX-2 设计、ADR012–014、11-15 计划、11-18 修订及 [R29 九项验收表](../../plans/2026-11-20-b09-r29-cross-layer-acceptance.md)定位。R29 审的是 §45，不把其结论套给 §47。
- 以下 **D** = [`artifacts/B09/B09-FIX-2/20261119T183245Z-r29-cross-layer/`](../../../artifacts/B09/B09-FIX-2/20261119T183245Z-r29-cross-layer/)。起始及审查 HEAD 均为 `419323634caa5a0141882bf9567b378fd05209ee`，`main` 比本地 `origin/main` ahead 1；index 空。追加审查前有 29 条 tracked 修改、332 条 `??`；路径状态 NUL 流 SHA-256 `1d99387d3793a58246596da88942de06cbe1927e25a57069f3e1e665a87f9a1d`。§45→本期入场的排敏 tracked diff 变化只在 `.pi/prompts/pov-fix.md`、`document-baselines.json` 和 `status.json`；本期入场→终版的 tracked diff 变化只在 `status.json`，不能据此说产品未改。
- 入场 source/build：`a6b538c3dfd02fa2a9f051c75753faa02d97b9ef166a7085464087ff6b8f3ca1` / `717f22f7ebac438d8c7090f73338ef3b82bba9aa4d3b3d828ea23432f9e2fd06`。**实审终版：`58a0a82bfd9f00093d3ed2e23365d289fb399c3a152bbb7d7b5c7ce2b92b3972` / `2549c1d588d568a2d750e97605c126b79b41bc690964e00b18cf0d58b764ba88`**。独立枚举源码集合，重算摘要；逐份核 294 source、1,654 compiler inputs、157 outputs、18 个目标、303 份物理前像、845 件本期清单工件及 673 件上期清单工件；均匹配。编译输入、输出各有 5、8 份内容变化，无路径增删。哈希是字节身份，不是签名。
- 根据每一份物理前像和工作树重建 17 份实际差异，逐字节等于 D/`implementation-incremental.diff`（95,781 字节，SHA-256 `abbdd490b3fbebca993a73dfa4b7b1760b21cc69b99986fc1abe1951df2b9ea8`）。排除 PowerShell/`.env` 类路径的当前 `git diff HEAD --binary` 等于 D/`final-public.diff`（1,611,198 字节，`9c8f4e538cc613e2081f6d9be2149c06c6d69143dfc277f721ec8e8b25a82cf8`），`diff --check` 无报错。逐文件前/后哈希见 [phase-delta.json](../../../artifacts/B09/B09-FIX-2/20261119T183245Z-r29-cross-layer/phase-delta.json)（`4cbf40791a6115638fdf6a145247c604a5fff90e8138cc5a2ea560b7b5963bfa`）；`review-fingerprints.json` 为 `88da5cdf894c9a75079f041fffdd90a603378ab15777a3ec4b035789e1655ed8`。
- 实读的 **13 个源/测试均为 HEAD 不含、入场已存在的未跟踪文件**：`packages/contracts/src/analysis-attempt-ledger.mjs`；`services/host/src/analysis/{attempt-ledger,orchestrator-v2,repair-feedback,result-v2,validation-report}.ts`；`tools/analysis/{collect-analysis-evidence,collect-contract-evaluation,verify-contract-evaluation}.mjs`；`tests/analysis/{domain-ledger-producer.test,m1-report-admission.test,pipeline-e2e.test,storage-fixture}.ts`。另 4 份是轮次及 current 摘要、status、ignored 的 Host build manifest。没有新增源、改旧 SQL/golden 或改正式叶映射，B01–B09 的 `sourceFiles` 各已含这 13 份；去掉 `repairRound` 后两版 status 相等。其他既有 dirty 工作及这些文件的创建不归为本期整改。

### 按 R29 验收表逐项判断

判定限于本冻结、显式 `contract_fixture` 与各层实际可见的材料。「能封存失败」不等于「成功准入」；表内控制名均在 D/`owned-controls/`。

| R29 项 | 本版判定及依据 |
|---|---|
| 01 截止/取消 | **符合所列离线条件。** grant 登记在先，`collect-analysis-evidence.mjs:373–382` 在调用前查 batch、signal、Host 最早截止，等号不调用；`collect-contract-evaluation.mjs:362–393` 区分授权前空账和授权后末笔。`case-expiry` 保留前笔 2 请求、末笔预留 2；`cancelled` 保留首笔预留 4；两者该笔均无事件/领域收据、无 Run。`m1-report-admission.test.ts:745–851,906–1005` 另有活动、共同到期和 grant 前对照。不是原生时序或真实调用实测。 |
| 02 见证/收据 | **原 1/2/3 个不同索引例符合；跨笔及文件仍冲突（R30-01/02）。** `attempt-ledger.ts:698–716,740–769` 改为先拒再导出。`witness-first/second` 的当次原始 phase 为 `1,1,2,3`、不同见证 3，收据声明 2；两份失败账可读、全量 unknown、无领域收据、不写 Run；前笔小计分别 0/2。少于、等于、重复索引见领域账整文件。 |
| 03 财务首因 | **符合所列三种通知路径。** `orchestrator-v2.ts:227–245,281–295,395–432` 区分进入与正常返回，不用普通网络尾错覆盖 Host 已锁存的拒绝。`rejected-tail` 末笔错配置后的根因和账内均为 `ANALYSIS_USAGE_INVALID`；正常返回 unknown 与未通知断流对照见 `m1-report-admission.test.ts:1009–1131`。`unnotified-prefix` 保留首笔 partial 和 7 份 AI 修订，全账仍未知，文件拒成功。 |
| 04 通知时协议 | **缺 settled 的原例符合；完整性仍有漏报（R30-05）。** `unknown-notice-prefix` 实物同时保留财务首因、`B09_EVAL_PROTOCOL_EVIDENCE_REQUIRED` 和普通网络尾诊断；没有把未通知的合法前缀或单纯 `usage=null` 报成协议故障。 |
| 05 未结算预留 | **归零原例符合；带绑定预算的失败文件仍冲突（R30-04）。** `analysis-attempt-ledger.mjs:312–324` 的 v2 正数检查与 `m1-report-admission.test.ts:1132–1157` 拒三个维度归零；无 cap 的 null、已结合法零、v1 行为有对照。 |
| 06 详情覆盖 | **少选不报截断的原例符合；反向声明仍不一致（R30-N1）。** `result-v2.ts:124–130,379–398`；`pipeline-e2e.test.ts:1211–1262` 的零/一/两匹配、正文或索引真截断走自有 SQLite 写入口及历史读。负例用回滚哨兵和自有坏行，不声称真的提交了坏业务。无源文件不能当作重演解析。 |
| 07 本 Run 分类 | **V05 原例符合；当前模型标签的可读形状仍宽于写端（R30-06）。** `validation-report.ts:387–397,610–624` 与 `result-v2.ts:328–351` 共用缺证理由规则。`label-reason` 中有理由的缺证标签为合法 partial；文件负例拒 null/空白理由，事务/历史用例保留人工 override，继承标签不冒领本 Run 的命中。 |
| 08 修复最低预留 | **3,000 tokens 的原例符合；紧边界仍冲突（R30-03）。** `token-floor` 首笔用 62,536/65,536，未再调修复，合法 partial 有独立读回；低金额文件对照拒，`label-reason` 首例的有余额修复准入。均不是 SDK 收据或真实账单。 |
| N1 未开始原因 | **符合所列条件。** `verify-contract-evaluation.mjs:448–472`；`one-request-left` 实物在 3/4 请求后有明确未开始原因，文件测试拒完全省略；实际耗尽方能限定预算原因。不可修、独立单次策略及反馈长度不可知时未一概强制第二笔或指定原因。 |

### 尚存分歧：位置、最小条件与修复方向

**R30-01 · P2｜每笔索引能表示，不保证整本失败账能导出。** `attempt-ledger.ts:434–446,698–716,740–769,960–1006` 逐笔重置 Set，只挡单个索引超过全局 32；总见证是各笔大小相加。两版共享 schema 的 `totals.dispatchWitnesses` 上界均为 32（`analysis-attempt-ledger-v1.schema.json:412–416`、`analysis-attempt-ledger.mjs:34–52`）。条件：首笔已结 2 请求且有 1 个见证；续笔在诊断条数界内收到 32 个不同、各自不超过 32 的索引，收据仍只报 2。Host 会正确拒绝这笔消费，但同一本账的投影总数是 **33**，共享读端必拒；`orchestrator-v2.ts:165–177,413–425,552–563` 无法交出终账，collector 即便留有前笔快照也与两个窗口数不符（`collect-contract-evaluation.mjs:362–393`）。这是假设诊断矛盾而非实际派发 33 次。反过来，稀疏见证只有索引 3 时，Set 大小是 1，也不能据此把只声明 2 的收据结算为 known：worker 的索引是本次 `httpCalls` 序号，不是无序 ID（`pi-adapter.ts:397,435–440,923`）。**最小修复：**在共享契约区分不同索引数、已见序号与可表示的矛盾终态；按本笔 grant/收据核序号，跨笔越界也必须能从同一账导出失败。保留原小计、完整预留、合规见证及越界诊断；不得截数凑 32、把见证当消费或借机提请求限额。保留已有续笔见证 3 的实物作为对照。

**R30-02 · P2｜收据通知后、调用返回前的相反派发见证可被写端与文件共同漏掉。** `collect-analysis-evidence.mjs:295–326,333–371` 对晚到的 `onEvent` 锁存错误，但 `onDiagnostic` 只查 `finished`。已结算的 Host 在 `attempt-ledger.ts:698–700,802–806` 不再接收本笔 phase。条件：正常事件/2 请求收据已通知，在同一边界返回前又交付同笔三个不同索引的有效 `fetch-start` 诊断。它们仍可进入该笔 `phase-diagnostics.json`，而已结账及成功窗口不表明矛盾；不需要推断这些调用实际发生在通知之前还是之后。文件 `verify-contract-evaluation.mjs:73–75,318–407` 哈希了附件、核了事件与收据，却没用**已提供的**本笔 phase 下界核账：即使只有收据前的三份见证，Host 本应拒绝的组合在文件端也不因这条矛盾而拒。原 `witness-second` 的 phase 文件与二请求对照可用于定位；没有说这份真实失败报告已被误准入。**最小修复：**定义单一的本笔见证窗口和有限矛盾标志，直到该次终态交付都能阻止使用矛盾收据发布/续笔。文件对已绑定、可判的正见证作同源必要检查；缺失/截断不反推零，不重算发票，不把普通收尾诊断一概当派发。

**R30-03 · P2｜修复文件按零输入字节计算，但 Host 的序列化信封不可能为零。** `repair-feedback.ts:29–42,50–69,96–109`：Host 用 `JSON.stringify({prompt})` 的 UTF-8 字节，文件入口传 0；`model-security.mjs:801–835` 按字节加每请求输出上限，首份预留不释放再查第二份。条件：首笔已结后尚有 2 请求、**4,096 tokens**、每响应上限 2,048，工具/价格/窗口足够，其余文件和小用量收据一致。文件的两份预留恰好能放下；即使不计任何提示或反馈正文，仅空 `{"prompt":""}` 也有 13 字节，Host 至少需 **4,122 tokens**，绝无第二笔 grant。`verify-contract-evaluation.mjs:304–318` 因而未排除不可能的 `repair_accepted`。**最小修复：**从同一版本的实际编码及必有的公开提示/反馈字段推导可证字节下界，用于 token、context 和金额三处；不能把零正文当零信封，也不要求保存或猜测被拒正文。配对旧 3,000、恰够裸输出、真正有余额三档。

**R30-04 · P2｜失败文件带着原预算，仍可把未结算预留缩为另一个正数。** D/`owned-controls/unknown-notice-prefix` 的 `budget.json` 经账内摘要绑定；16 个工具额度，首笔真实已结 1，末笔 unknown 的真实预留为 **15**（请求 2、token 65,436、金额 0.0999）。若该笔与各级合计一致声称工具只预留 **1**，v2 正数检查和合计均成立；Host 的 `attempt-ledger.ts:639–674,824–830` 没有这种部分释放转移。`evaluation-report-contract.mjs:164–205,315–342` 只核账与根的相互一致，`verify-contract-evaluation.mjs:73–98,189–216` 在失败报告上先返回 `B09_EVAL_CASE_INCOMPLETE`，不取文件中已有的 policy 核预留。因此矛盾材料可通过失败账的读检查，**不是**说它变成了成功业务。**最小修复：**有可核绑定的 policy 和前笔已知小计时，在区分业务成功/失败之前核原 grant 各维；没有这些材料时维持仅必要条件的读法。保留独立旧 v1、无 cap 的 null、已结零及原失败实物。

**R30-05 · P2｜已出现 settled 事件不等于这一通知的协议证据相符。** `collect-analysis-evidence.mjs:99–123,154–181,298–312` 只在通知时对 `!fixtureState.settled` 锁存；本 profile 还要求成功 submit、成对工具数与收据相符。条件：仅有一对成功 submit 并有终态事件，形状安全、自报 completed/settled 的通知却报 **2** 次工具且 `usage=null`，随后普通断流。协议矛盾不需要 usage 就可判；但 `orchestrator-v2.ts:242–245` 在 unknown 时不核该见证，`collect-contract-evaluation.mjs:546–566` 无领域收据、全账非 known、无 incomplete 标志，可以留下 `protocolFailure=null`。财务首因仍为 `ANALYSIS_USAGE_INVALID`，不是错误发布。**最小修复：**在通知当刻用已固定的有界事件和安全诊断收据核可判的完成条件，协议事实与财务首因、普通尾因分别保留；不能要求先生成领域收据。保留完整匹配而 usage 未知、以及未通知合法前缀两种对照。

**R30-06 · P2｜同一当前模型标签，候选要求唯一证据 ID，结果文件不要求。** `analysis-candidate-v2.schema.json:279–295` 的 `evidenceBlockIds` 有 `uniqueItems`；`validation-report.ts:456–471` 在接纳前验 transport。结果的通用分类形状没有该限制（`analysis-result-v2.schema.json:593–640`）；`result-v2.ts:328–351` 对本 Run 只检查槽位、归一值和 V05。条件：已接纳的当前标签含两次同一合法 blockId，其他分类与参考项一致。文件 `verify-contract-evaluation.mjs:229–251` 可继续把它计为命中；Host 不可能接纳此候选，带源复验重建标签后也会拒（`result-v2.ts:436–451`）。这不是引文是否科学支持标签的主观判断。**最小修复：**对当前模型槽提取原始字段，共用候选 label 的可判 shape（含唯一性及原 raw 长度界）再作 V05；不要收紧继承/人工项的通用存储 schema。正例保留有理由缺证和人工选择，负例只改变同槽证据 ID 的重复性。

**R30-N1 · P3｜详情也可无故声称被截断。** 在 `pipeline-e2e.test.ts:1211–1262` 的一匹配、索引未截、唯一匹配已选场景，`context-builder.ts:246–271` 必产 `truncated=false`；`result-v2.ts:382–398` 只拒「少选却报 false」，不拒相同计数却报 true、摘要随之为 partial。这会使带源写入/历史错误声称覆盖不全，而非漏掉真实截断。**最小修复：**在有绑定 parse 的本版本，用可知的索引截断与实际少选共同核双向关系；不要把 parser partial 或报告截断当作上下文截断，不重建历史提示。

**R30-N2 · P3｜当前机器摘要混入 §45 的时长和控制组数。** D/`register.mjs:87–88` 直接沿用旧 `runtimeRisk`。D/`current-mandatory-status.json:26–32`、`validation-summary.json:712–718` 和 status 的 `repairRound.currentMandatoryExecution.runtimeRisk` 在新身份下写 201,479 ms、六组；本期 `frozen-m1-file-command.json` 起止差为 **133,926 ms**，有十个 `control-*-command.json`。不影响源绑定，也不改变正式项 `not_run`。**最小修复：**原实现会话从同一冻结命令投影当前值，把旧数字标作历史并保留引用；追加更正，不覆写已封存的原工件。两次单文件时长都不是正式 B09 耗时。

### 证据实物、未核验项与交回

- 只读核了 D 中 39 对 command/pre、78 份 stdout/stderr 和 14 份 Vitest JSON。实施方 Node v24.22.2（可执行文件记录 SHA-256 `1c331340fa6cac5e4294725959070a143fa0507195a78ad77eed7943f719aac9`）的同冻结相关整文件为 **1,360 + 176 = 1,536/1,536**，36 文件、122 suites、0 fail/skip/todo；按文件及完整名含重数，旧 1,506 保留，新增 30。另 87 个筛选例、56 未选，不加进整文件。首轮 4 个 `finish()` 返回值误断言、后续 2 个计数快照误断言及一次 `SOURCE_MISMATCH` 不是业务 RED；定版前还有 1,183/1,184 的旧语义失败，未抹去。双构建、noEmit、格式、有限扫描的原命令为 exit 0，不是审查者复跑、全源通过或完整安全审计。
- 逐份核十个控制根报告中 **13 case、264 文件引用、19 个窗口、17 份当次事件、12 份领域/16 份诊断收据、12 份验证报告、7 份结果、6 份独立进程读回**的对应关系。六组失败 0 Run/0 AI；未通知的合法前缀一组落 1 Run/7 AI 但仍拒成功；三组仅合同准入。六次成功读回记录各有 7 个不同修订、正文匹配、人工 note/paper 保留、完整性/FK、正常子进程退出和时限证据。D/`owned-control.mjs` 用合成模型和自有 SQLite，经实际 Host、collector、文件 verifier，没有 Vitest provenance 替身；时钟/取消通过包裹真实入口注入。Vitest 文件自身有 build 见证复用及受控文件/子进程分支（`m1-report-admission.test.ts:33–162`）。这些均非真实 SDK、OS 凭据、费用或科学质量证明。`verify-b09.mjs:239–250` 只在显式 fixture 路由用此准入，不是 provider-live 放行。
- 产品边界未因此更改。`history-query.ts:197–238`、`library/metadata.ts:167–208` 一文一卡，标题、发表时间、作者、第一署名机构显示或标缺，不以导入日代发表日。`database.ts:782–857,876–892,1016–1058` 对历史/事务按原 PDF hash、文档版本、parse/block 复核引文、解析页/坐标质量与不可变修订；不把无源文件当坐标真值，不用今天的 notes/人工头/分类替代历史。数值、单位、条件仍要求同引文。备份一致快照、先保护 GC/固定对象、manifest 最后提交、恢复新目录是后续义务；本期未改或实测备份。DOI 的公网地址校验/固定连接、TLS/重定向逐跳预算与用户内网备份仍为不同信任域；未新增网络/凭据权限。
- 父 B09 仍 `blocked`、FIX-2 机器状态 `review`；F03-BASE 只是开发就绪。严格 A 的全源、B01–B09 九叶 **未跑**，正式计数/退出 `null`、0 正式工件；未用旧 Green 补位。§50 锁定 SDK 两协议/真实 worker 终态、SDK-R 三项、F06 完整矩阵、F07/F08、当前包与适用外证、F09/F11 和 F10 新 D2 仍欠。R8-01/02、父 R5/E01、F02-01 及旧 E1 的限定边界不由这次扩展或关闭。ADR003→002：Windows 开发机真实包报告可用于 B02/B13/G-B，包内 runtime、独立授权的系统凭据跨进程读及仅自建条目清理保留；无预装 Node 的干净 Windows 独立 VM/小范围分发在 V01/V02。macOS/Debian 原生延期，不免代码/独审；签名条件及三端 Actions Release 产物到发行阶段。构建不是功能验证、Gate 或发布授权。

**交回原实现会话。** 请先用上面的最小条件说明同一账、同一份通知和同一 profile 的判定归属：哪些证据足以拒结算/发布、怎样封存真实失败、文件在哪一步复核；再安排修订和同版正负对照，不继续堆分支或扩 F06。本审查不执行项目测试、构建、数据库、collector/verifier 或工件脚本，未联网，未读/hash/copy Key 或认证材料。唯一仓库改动是本报告追加 R30；原 R1–R29 前缀 **564,654 字节** / `569af08c0c5a0f5bd8db41758b33eb493f0a22a3201b5e44ea5c7946ba96af1b` 保留，未改源码、测试、status、Gate 或 Git index。

## R31 — §48：R30 共享契约草案与 N2 更正的独立复核（2026-11-20 UTC）

**草案：`changes_requested`（4 项 P2、1 项 P3）；R30-N2：仅元数据更正独立核实。** 将「失败账可读、费用可结算、Run 可发布、文件可准入成功」分开是正确的。尚不能据草案为几个关键输入写出唯一预期，尤其是：**没有收据，但已经看见超出本笔授权的派发序号时，不能当作普通断流发布前笔 partial。** 这次不是重审 §47 代码；其 R30 `changes_requested` 不变。R30-01–06 和 N1 没有新实现或验收结果。停止条件未解除。

### 审查对象和现场

- 沿用的是写 R30 的**独立审查会话**，未参与 §48 设计、登记或产品实现，未沿用实现会话，未切换模型或创建 Agent。宿主可见 `PI_PROVIDER=openai-codex`、`PI_MODEL=gpt-6.2-astra`、`PI_SESSION_ID=01a1f735-18f3-774a-92c3-fcf0a825666f`；不是后台身份认证。依据 [§48](../rounds/B09-FIX-2.md#L686)、[R29 停止规则](../../plans/2026-11-20-b09-r29-cross-layer-acceptance.md)、ADR013 及原执行修订，评的是[草案](../../design/b09-fix-2/r30-shared-contract.md) **12,367 字节 / `32fea02df8539afc56058e52383d51a277b92d04c2dc6d0ec7f85f911b6deb3f`**，以及 [§48 三份记录](../../../artifacts/B09/B09-FIX-2/20261120T044314Z-r30-shared-contract/)。以下 **D47** 指 [原冻结证据](../../../artifacts/B09/B09-FIX-2/20261119T183245Z-r29-cross-layer/)。
- 起始 HEAD `419323634caa5a0141882bf9567b378fd05209ee`，`main` 比本地 `origin/main` ahead 1，index 空。报告追加前 29 条 tracked 修改、333 条未跟踪；路径状态 NUL 流 SHA-256 `9b895717b53cb593a5ffe523b03a46d7e6be47e43f73ea0c593ad8a877140af8`。去掉**新增未跟踪草案这一条**即逐摘要还原 §47 的 29/332。轮次、current 摘要、审查报告和 §47 那 13 份产品/测试原已未跟踪；§48 三份工件在 ignored 目录，不能靠 `git diff` 识别。排除 PowerShell/`.env` 类路径的真实 HEAD diff 为 1,613,189 字节 / `8298526c00ecb66bad4c5d229065837d7ea5b76ecf8a29c13d7e6f1f2310d557`；与 §47 终版相比只变 `docs/harness/status.json` 的 tracked diff，`diff --check` 无报错。
- 独立从 §47 前像及增量还原 §47 轮次、current 与 status 后比对：§48 新增草案 49 行；轮次只追加 8 行；current 摘要替换 3 行；status 变化仅在 `repairRound`。16 个任务的依赖与状态逐项相等（其中四个任务只换 `phase` 描述）。§48 四份目标文档与 `post-sync-checks.json:53–58` 的哈希相符。枚举并逐份哈希 294 源、1,654 编译输入、157 输出、303 物理前像、D47 的 845 件和上期 673 件清单原件均相符。无新产品冻结：source `58a0a82bfd9f00093d3ed2e23365d289fb399c3a152bbb7d7b5c7ce2b92b3972`，build receipt `2549c1d588d568a2d750e97605c126b79b41bc690964e00b18cf0d58b764ba88`。哈希只能确定字节，不认证授权或执行。

### 草案尚需答清的判定

以下是**静态契约反例/合法对照**，不是实测事故。源码行号指上述未变工作树，用于说明接口及已有保护，不是把旧代码再算作本轮改动。

**R31-01 · P2｜同一派发观察须快照一次，不能只共用谓词。** 草案 `:18–22,38–39` 约定共用规范化和摘要，但未规定 Host 计数和 collector 附件取的是**交付当刻的同一个值**。现接口 `tools/analysis/collect-analysis-evidence.mjs:363–371,450–458` 保存传入的对象引用、最后才投影；`services/host/src/analysis/attempt-ledger.ts:698–716` 则当即规范化。条件：显式合成入口在 grant=2 时投递一份合法 `fetch-start(2)`，随后复用该对象、将序号改为 3，**没有第二次投递**，收据报 2。即使将结算移到交付末尾，Host 可观察到 2，而封存文件观察到 3；两边各自用同一函数仍会作相反判断。反向复用也不能抹掉已交付的矛盾。实际 ModelService 有自己的安全投影（`models/model-service.ts:295–305`）；此处不是声称真实 SDK 篡改对象。**最小修订：**在本笔入口只取一次安全、不可变的非正文投影，用它更新窗口并封存允许保留的前缀；截断或每 origin 顺序拒绝分别记录，不在 `finally` 重新解释外部对象。配对「2 后改对象为 3」与「确实再投递 3」，分别核同一账、同一 phase 和文件判定；不扩大附件界。

**R31-02 · P2｜财务矛盾、仅协议矛盾和普通尾错需要不同的发布判定。** 草案 `:14,18–22,38–42` 的「有真实冲突则 unknown」和「未通知前缀可保留 partial」未给以下交叉输入一个可执行的判定。D47 的 `owned-controls/unnotified-prefix/control-summary.json` 是合法对照：上笔已结 2，本笔留 2 请求、无收据、普通网络首因，落 1 Run/7 AI 修订，根报告仍失败。若在同样的未通知前缀里**实际交付本笔 `worker/fetch-start(3)`** 再断流，已经可以对照原 grant=2 判错，毋须等收据或完整事件。两种输入都应 `complete=null`、前笔小计不动、本笔留完整预留；只有前一种可按原规则回退。仅令本笔 unknown、末尾 verifier 拒成功，阻止不了早已提交的 Run（`attempt-ledger.ts:197–211`；`orchestrator-v2.ts:395–440`；`service.ts:160–166`）。反方向，已有 `tool-count-disagrees` 对照：可靠收据、用量及 grant 一致，只是事件一对而通知报两次工具，既有预期为 **known 一次、协议失败、无 Run**，不是抹掉费用（`tests/analysis/m1-report-admission.test.ts:1730–1779`、D47/`frozen-m1-file.json`）。**最小修订：**写明三类事实各自对结算、回退、续笔/下一例和事务的影响。超 grant 即使未通知也在本笔锁存为不可回退，普通尾因另列；仅 profile 失配禁止业务、不推翻独立可信财务；用量本就未知再加协议错须保留两者。按三种输入核 `resultRef`、Run/AI 行数、终账与文件拒绝原因，不以同一个 `failed` 断言覆盖三种结局。

**R31-03 · P2｜“交付时结算”须说清是哪个调用返回，尤其不能与 C6 的已知收据快照互等。** 草案 `:9–10,20–22,47–49`：在通知里不结算是解决迟到见证的方向；但现有边界有两层 Promise。collector 在内层 model 返回后、自己向外层 Host 返回前（异常时在 `finally`）调用 sealer（`collect-analysis-evidence.mjs:382–398,427–442`）；C6 `domain-receipt-evidence.mjs:85–117,146–178` 在这里向 Host 取 **completed/known** 账和领域收据，准备失败缓存不重试。若共享 Host 要等外层 `await model.analyzeCandidate` 结束才结算，一份完全正常的收据在 sealer 处还是 pending；若为照顾 sealer 把 `known` 提前挪回通知，则重新打开 R30-02。§48 的显式 fixture **未启用**这个 C6 选项（`collect-contract-evaluation.mjs:298–308`），不能用其 GREEN 证明兼容。**最小修订：**说明各版本/入口适用的关窗点、谁交付给谁、何时由 Host 唯一结算、之后何时才允许读 known-only 快照。若本次只换显式新窗口，写清旧 C6/v1 继续按旧顺序且不能替新版出证；若共用新窗口，须在正常返回和抛错两支都先关窗并完成一次 Host 判定，再做相应的已知收据封存。保留 `domain-receipt-collector.test.ts:230–294,540–561` 的合法通知后尾错、独立 sink 失败不退款/不重试、unknown 不造领域收据及边界账非终账对照。

**R31-04 · P2｜文件证明“原预留”不能止于预算文件与自身摘要一致。** 草案 `:9,26,41` 的原例 16−1=15 正确；还少一层：这个显式 fixture 的 **case policy 是由批次剩余量确定生成** 的，并非任意未超批次的子预算。`tools/analysis/collect-contract-evaluation.mjs:239–246,309–319`：首例批次剩 32 个工具，case cap 固定为 `min(16,32)=16`。若同一失败材料将首例 cap 也宣告为 2，首笔已结 1、续笔预留 1，账与该 policy 摘要、合计、批次上界都可一致；但这不是该 producer 能给出的原 grant。只把 `verify-contract-evaluation.mjs:189–215` 的摘要/上界核验搬到失败分流前，再按所报 policy 算差，不能识别它。**这是矛盾失败账可被认作正常封存，不是成功准入，更不是超支。** 最小修订：该版本先从固定批次规则及此前已证实的 case 小计核**可确定**的 case 配额，再从此 policy 及前笔已知小计核 attempt 原预留。配对原件（16、1、15）、仅减预留（16、1、1）、连同所报 case cap 一起变小（2、1、1）；明确在哪一级拒。只适用于已绑定的确定性策略：不对用户可单独收紧的产品预算套固定 16，也不从缺失的时钟采样或旧材料反造精确 grant。

**R31-N1 · P3｜无 parse 不能复演选块，但不等于不能判断任何详情计数矛盾。** 草案 `:12,32,44` 将无 parse 文件层一概列作不适用。`context-builder.ts:24–25,149–155,211,251–271` 给出本版本公开界：索引取前 24 块，detail 初选最多 2。只就自报关系，若 `indexTotal=selectedBlockCount=1`，则既不可能截索引，也不可能遗漏另一个应尝试块；`truncated=true` 内部矛盾，不需要文档正文。反之总数 4、仅选 1 时，无 parse 不能知道还有没有第二个匹配。**最小修订：**无源结构层核可证明的界或等式，带绑定 parse 的事务/历史才核真实匹配数和证据归属。M1 文件 verifier 本来只收 overview（`verify-contract-evaluation.mjs:229–232`），不用为了这个对照放行 detail 或新增正式叶。

### 已明确的部分，以及下次应保留的对照

| R30 项 | 本次限定判断 |
|---|---|
| 01 / 02（见证） | 分开合法不同序号数、最高序号与越 grant 事实，可以表示「前笔 1 个、末笔 1–32、末笔授权 2」而不把 33 写成请求数。稀疏索引 3 不等于一份与 2 请求相容的收据；重复不重复计、真正的尾部非派发不算。可表示性仍须经过 R31-01–03 和下述版本出口，不是代码关闭。 |
| 05（通知） | 第一次安全通知冻结事件而非冻结随后全部 phase，是正确方向；一对 submit、通知报两次、usage 未知后断流的财务首因/协议故障/普通尾因应分栏。不得靠事后补 settled、第二次通知或前笔事件补齐。保留完整匹配但 usage 未知、仅协议错但费用可信、已关旧笔迟到和重复通知不重复计费对照。 |
| 03（修复可行性） | 接受按**同一编码**做 Host 实值与文件必要下界，先留第一份再验第二份。4,122 仅是两份空信封的示意，不是本 profile 可行门槛。可多用一个区分性断言：仅 `repair-feedback.ts:29–39` 不含任何论文/被拒候选的固定反馈文字，UTF-8 为 211 字节，单独放入实际 JSON 信封已有 226 字节；两份输出各 2,048，仅此即至少 **4,548**。因此余额 4,122 虽过空壳也必须拒；4,548 本身亦不证明足够。另留原 3,000、4,096 与真实有余额成功对照；同样喂入 context、金额预算。不要持久化提示、重复计算转义或用实际低消费补授权。 |
| 04（原预留） | 已开始 unknown 保留原四维、无金额 cap 为 null、known 的预留清零、授权前不建虚记录；失败也在完整性/可证绑定之后、成功分流之前校验。还须补 R31-04 的 case 来源。文件无 policy 只做其可证检查，不因没有第二领域收据抹掉第一份。 |
| 06 / N1（结果） | 接受仅对本 Run 已接纳模型槽抽取四个原字段，共用候选标签 shape、唯一 ID/原长度及 V05，再验来源；不对继承或人工项施加候选限制。有理由缺证仍可 partial。带源 detail 按同一初选规则核双向 `truncated`，不要混用 parser partial、report truncated；无源边界按 R31-N1 限定。 |

**版本与尺寸的出口：**不要把摘要可选等同于新旧判定可互换。D47/`owned-controls/witness-second` 中旧 Ledger2 的末笔 `observedRequests=3`；`label-reason` 的合法 Result2 内嵌 Ledger1，两者都是 window v1。`analysis-attempt-ledger.mjs:61–72,213–215,275–278,330–345`、`analysis-result-v2.schema.json:265–270` 有显式版本和计数/状态关系。新版若只见越 grant 的序号，可能有 **0 个 grant 内合法序号却有肯定性冲突**；须用有界、绑定的事实表示，不能叫「证明未派发」。在落地前列出新写→账/文件/事务/历史及旧读的版本对应：新准入需要的窗口摘要不可缺失后退读旧版；附件缺失/截断不能推出 0 或补全覆盖；真正旧结果可历史读而不获新证据资格。若版本影响 cache 能否作为当前结果，覆盖 `service.ts:96–136` 的非 force 路由；不删除旧键。给出 3 record/窗口最坏情况下**实际编码含必要换行**的账 ≤8,192、原始收据 ≤24,576、结果 ≤49,152 及原 phase/event 上限对照。没有认定旧账可原地改义，也未批准提限、迁移或新 D1。

### N2、证据限度与交回

- [更正记录](../../../artifacts/B09/B09-FIX-2/20261120T044314Z-r30-shared-contract/intake-and-metadata-correction.json) `:73–115,116–227` 与 [当前必测投影](../../../artifacts/B09/B09-FIX-2/20261120T044314Z-r30-shared-contract/current-mandatory-status.json) 对得上。重算两次单文件命令的 UTC 起止差、对照各自 command/pre、退出和 source/build，再核 §47 十个不同控制命令与原清单集合相等、§45 六个不同控制命令确属旧版。**§47 = 133,926 ms / 十组；§45 = 201,479 ms / 六组。** status 当前投影与更正件一致，两份旧误报文件的原 SHA 保留；本报告仅就 **R30-N2 的元数据勘误**接受，不改 status 的待审登记。没有把两次时长当正式 B09 的 300,000 ms 预算实测。
- §47 原两份整文件 Vitest JSON 为 1,360 + 176 = **1,536/1,536**、0 fail/skip/todo；另 87 个筛选例不加。七组文件拒成功、三组仅 `contract_fixture` 准入。它们是实施方旧证据，含合成 model；不是草案的 RED/GREEN、SDK/provider 或应用原生实测。§48 无新测试/构建证据。严格 A 全源及 B01–B09 九叶 `not_run`，正式计数/退出 `null`、0 正式工件。FIX-2 `review`，父 B09 `blocked / needs_evidence`；G-B/G-F/G-R 全为 `not_started`。M1、S1–S7、§50 两协议真实终态（ACK 非 settled；欲第 3 请求在 fetch 前被挡）、SDK-R 三项、适用包/外证、F09/F11 及 F10 新 D2 仍欠。
- 本阶段没有新的平台、SQL、历史或备份实现。历史一文一卡的标题、发表时间、作者、第一署名单位显示或标缺（`library/history-query.ts:197–238`、`library/metadata.ts:167–208`）；带源事务/历史核 PDF hash、版本、parse/block/page 与解析坐标，数值/单位/条件不跨证据拼接；不覆盖 notes、人工头和分类，旧 Run 不因打开而再分析（`storage/database.ts:782–888`、`analysis/result-v2.ts:377–472`）。一致 SQLite 快照、先保护 GC/固定对象、manifest 最后提交、恢复新目录仍是要求，不是本次备份实测。DOI 公网固定已验地址/TLS/逐跳预算与用户内网备份保持两种信任边界。ADR003→002：B02/B13/G-B 可用开发机真实随包报告，但包内 runtime、单独授权的系统凭据跨进程读和仅自建条目清理必需；干净无 Node 的 Windows VM/小范围分发在 V01/V02。macOS/Debian 原生延期，不免代码/独审。签名条件与三端 Actions Release 在发行阶段核，构建不是功能通过或发行授权。

**交回原实现会话：**先把上述冲突输入和合法对照补成一份共享判定表，写明关窗、结算、可回退、落库和文件拒绝的次序及适用版本；边界明确后，才按原计划在真实入口做业务 RED → 一组共享修订 → 同一新 source/build 集中独审。保持 F06 暂停，不续旧授权，不提前批准 Gate。本轮仅静态读/算哈希及追加本报告，未运行项目测试、构建、collector/verifier 或封存脚本，未开数据库、联网或使用凭据。R1–R30 原前缀 **584,836 字节 / `169688d1205190f30cda4e75f3f7bdc668402fa2ef941e36e925ae89786b5512`** 保留；未改源码、测试、status、Gate 或 Git index。

追加后复核：R31 起于第 2696 行，R1–R30 前缀、§48 四份文档、三份工件、源/编译/输出、排敏 tracked diff 及空 index 均未变。上文四份文档哈希的完整定位为 [`post-sync-checks.json:50–55`](../../../artifacts/B09/B09-FIX-2/20261120T044314Z-r30-shared-contract/post-sync-checks.json#L50)。

## R32 — §49：W2 共享判定表与静态尺寸核算的独立复核（2026-11-20 UTC）

**结论：§49 草案 `changes_requested`（5 P2、2 P3）。** 新稿已经把「无通知的普通断流可以保留前笔 partial」和「无通知、但已见超 grant 的派发序号，不能发布」分开，也明确了正常返回及抛错时由谁关窗、谁结算。仍有可以从同一组材料推出不同判定的地方：例如，把 detail 的 2 块上限用于共用结果入口会拒绝本轮须保留的合法 overview；反过来，文件按草案的修复预算下界仍不能拒绝一类**由公开字段就能证明**不可能取得的 grant。这不是 §47 代码复审，未观察到新的真实调用、超支、落库或损坏。

### 审的是什么

- 对象：[轮次 §49](../rounds/B09-FIX-2.md#L694) 的[修订稿](../../design/b09-fix-2/r31-shared-contract.md)，**23,703 字节 / SHA-256 `8179b97146cbaac185e71464284d45ea4b46dd0713274d3a277c8c33a4069f34`**，以及[§49 设计工件](../../../artifacts/B09/B09-FIX-2/20261120T052219Z-r31-contract-revision/)（下称 D49）。前一版 `32fea02d…` 仅为对照。沿用写 R30/R31 的**独立审查会话**，没有参与 §49 修订或产品实现，未沿用实现会话、未切模型或委派。宿主可见 `PI_PROVIDER=openai-codex`、`PI_MODEL=gpt-6.2-astra`、`PI_SESSION_ID=01a1f735-18f3-774a-92c3-fcf0a825666f`；只报告可见值，不认证后台身份。
- `main` 比本地 `origin/main` ahead 1，HEAD `419323634caa5a0141882bf9567b378fd05209ee`，index 空。追加前 **29 tracked 修改、334 未跟踪**，porcelain NUL 流 `103f86cd8f6e94ab0b71dec35f02767f767c4ea40c0d079c25c065eeaef82704`；只去掉新稿路径即得 §48 的 `9b895717…`。轮次、current、审查报告和此前那 13 份源/测试已是未跟踪，不归作 §49 新实现。实际排敏 HEAD 二进制 diff **1,614,788 B / `d88ff7d75ad08f15a550ce9fb8b8beaa044f15c8bab3615a41a7dc3b7bc8fd19`**；与 §47 原 diff 相比仅 `docs/harness/status.json` 的 tracked 差异块变化，`diff --check` 无报错。§49 轮次追加 8 行，原轮次前缀哈希与 §48 相同；从 §47 原 diff 还原 status 比对，`repairRound` 外数据未变，16 项依赖和任务状态未变，与 current 表相符。
- D49 实有 **6 个 ignored 文件**：`entry.json`、`design-byte-check.mjs/.json/.stderr`、`check-sync.mjs`、`post-sync-checks.json`；其中 `.stderr` 为空，不能把清单的「3 个静态工件」当作该目录总数。尺寸脚本 / 输出 SHA-256 分别为 `222ad216959af82269da6bca3f0390d599fcf8b95b5c708944d3623b3a184a2c` / `0a884b44b75d0ba4ac332838c40038384fb38a22408047bb99acbefaeec9e97f`。逐份核四份目标文档、八项计算输入、§48 三原件；独立枚举 294 源，核 1,654 编译输入、157 输出、303 物理前像、[D47](../../../artifacts/B09/B09-FIX-2/20261119T183245Z-r29-cross-layer/) 的 845 件和上期 673 件清单原件。仍是 source `58a0a82bfd9f00093d3ed2e23365d289fb399c3a152bbb7d7b5c7ce2b92b3972` / build receipt `2549c1d588d568a2d750e97605c126b79b41bc690964e00b18cf0d58b764ba88`。字节相同不是重新执行或新的授权。

### 尚待定稿的判定（行号指 §49 草案；代码用于核实旧接口语义）

**R32-01 · P2｜内层不返回时谁关闭窗口？关窗时失去活动性又是否抹掉费用？** `:19–33,46–47,87` 的 `finalizeOnce` 位于内层 fulfilled/rejected 或已授未调用的共同出口。显式合成边界也是异步的：一笔已调用，内层既不交收据也不响应取消、Promise 仍待决。现有 `model-security.mjs:415–459` 只发 AbortSignal，`collect-analysis-evidence.mjs:374–389` 等待内层 Promise；触发 signal 不等于该 Promise 已拒绝。只在 return/throw 处收束，就没有时限内交出失败账的路径，外层也不能保证交回控制。**不同对照**：完整可信收据已在截止前暂存，无矛盾，内层确实结束，Host 处理关窗时恰好 `now==deadline`。这是不能发布，不是把可独立确认的消费变成 unknown；旧 `budget.ts:57–60` 专门先记账再查活动性，`domain-ledger-producer.test.ts:726–737` 保留 2 请求。W2 的通知期反而还没有所谓「已完成账事实」，不能只说“不撤销已结算”。**最小修订：**明确内层完成与 Host 最早截止/取消的仲裁、只交付一次及迟到回调的归属。对仍悬而未决且无可信结算的调用，Host 能有界收束为原预留、无领域收据/无 Run/无续授，不把停止等待冒称 worker 已退出；对窗口已完整交付且财务可信者，结算一次，再独立拒过期/取消的事务。保留已授未调用、窗口内迟到正矛盾和原首因优先级，不能以强制关闭制造成功。

**R32-02 · P2｜通知时可判的 profile 矛盾不只工具配对与 settled。** `:32,41–45,68–70` 的检测清单及对照仍少一个不依赖费用的事实：本合成 direct-submit/final profile 至少要 2 个模型请求（`packages/contracts/src/analysis-contract.mjs:43–50`、`collect-analysis-evidence.mjs:129–180`；新稿 `:57` 自身也是两请求）。取完整、合法的一对 submit 及 `model-settled`，通知 `modelRequests=1, toolCalls=1`，无相反 phase，`usage=null`，之后普通断流。事件个数、工具数和终态都对，**通知的 1 却已不可能完成这个 profile**。应保留原预留/财务未知、`B09_EVAL_PROTOCOL_EVIDENCE_REQUIRED` 和网络尾因，不能套用“完整匹配、只报未知/尾因”一行；`f` 的协议位应能表达，毋须新领域收据。只把 usage 换成独立可信且合预算，预期是 **known 一次、协议失败、零 Run**，不是把请求数强改为 2；旧 `m1-report-admission.test.ts:1730–1779` 的 `one-request` 是该方向的具名对照。**最小修订：**把通知时可独立判定的 profile 条件（含请求数下界、允许的工具/隔离声明等）从依赖完整财务的成功判定中分出来，同源用于 Host、窗口摘要和文件。列出 `1/2 请求 × usage 已知/未知`，与完全未通知的合法前缀分开；仅因没有通知或缺 usage 不反推协议错。

**R32-03 · P2｜3,085 B 是下界，但不是文件手里已有公开材料能证明的下界全貌。** `:57`、D49/`design-byte-check.mjs:95–109` 将整段绑定数据缩成 `{}`，同时将修复目标与问题均缩成 `[]`。`context-builder.ts:235–254` 在同一字符串中**必写** `untrustedDocumentData:true`、`binding`、`scope`；`repair-feedback.ts:29–39` 使用前笔 ValidationReport 的 `rejectedItems/issues`，成功修复的文件已经绑定该报告。保留同一模板、反馈引导与两个摘要，按真实 UTF-8 `JSON.stringify({prompt})` **只编码一次**：原算法 3,085 B；仅将 `{}` 换成必有的 `{"untrustedDocumentData":true}` 就为 **3,115 B**。两份各留 2,048 输出，余额 **10,266 tokens** 恰过草案数字，但仅此常量已需 **10,326**。在 D47/`label-reason` 首例的公开绑定上，仅加 `binding/scope` 后为 3,412 B；再用该笔公开的目标槽和问题为 3,641 B（两份 **11,378**），仍未计正文、私人元数据或完整候选。算术上的下界没有错；把它送入唯一的文件拒绝检查，会漏掉手头证据已足以反证的 `repair_accepted`。**最小修订：**让同一编码投影消费已绑定且必写的公开字段/报告值；只对真正未知的部分使用类型正确的下界，不硬编码本例数字。若要证明**实际**预留可行，只能另凭 Host 在发 grant 时绑定的有界非正文测量，不能把任何下界通过、事后低消费或报告自述当授权。保留 3,000/4,096/4,122/4,548、上述紧边界和真实充足余额，分别核 token、context、金额；不用存私人提示。

**R32-04 · P2｜确定性批次的截止也有可证来源，不只是一个上限。** `:51–53,66,88` 对工具/请求/token/金额改为精确复算是对的，但时钟条件仍能容纳这个 producer 无法产生的声明。`collect-contract-evaluation.mjs:154–157` 从**同一次采样**得出 `startedAt` 和 `D=start+60000`（`contract-readback.mjs:5`）；旧文件只查 `0<D-start≤60000`（`verify-contract-evaluation.mjs:143–148`）。D47/`label-reason` 的两例账截止距批次起点为 45,378/45,997 ms，两次读回在 651/1,211 ms，批次业务结束在 1,216 ms。若仅将 W2 同型材料的批次窗报为 **55,000 ms** 并保持绑定一致，所有这些工作仍在窗内，但没有这种固定 producer 授权。case 也不必猜精确 `Date.now()`：在同一正常前进的时钟上，预算采样不晚于首笔开始 `t1`，故 `T=min(45000,D-t预算) ≥ min(45000,D-t1)`。首例 `t1=start+384`、`D=start+60000`，必为 `T=45000`；若连 policy 和账一起报 `T=20000, ledger.deadline=start+20378`，仍满足草案所列 `t1 < deadline ≤ t1+T`。**最小修订：**只对该固定版本校验精确批次窗；case 用已证采样次序的上下界，或绑定 Host 实际预算采样/有效 deadline 以免依赖系统时钟单调假设。保留真实临近批次截止的短 case、授权前空账和到期后封存的失败，不把约束变为用户预算下限或要求失败在截止前结束。两个例都是静态反例，不是曾有一批越时运行。

**R32-05 · P2｜detail 的选块上限不能装到每个新结果上。** `:59,66,89` 写的是“新结果结构层先核 `selected≤min(indexTotal,2)`”，却没有先按 `scope` 分支。本次 M1 **只收 overview**。`context-builder.ts:149–155,211–272` 对每个 detail 初选最多 2；overview 还会补入其余块，正文选择最多 32。D47/`label-reason` 两例的实际结果都是 `overview, selected=7, indexTotal=7, truncated=false`；静态尺寸投影用的正是其一。照字面共用前置条件，这两个同型的合法 Result3 即使其余输入全对，也在事务/读回/文件结构入口必拒。反过来，在总数 4 的 overview 里只选 2 时本应 `truncated=true`，不能从“选满 2”推成 false。**最小修订：**用同一 `scope` 分支决定无源可证关系。overview 对所有块排队，用自己的 32/24 上限和少选条件；仅 detail 用 2，保留 `1/1/true` 拒及 `4/1` 不能无源猜匹配。带 parse 再验真匹配及证据归属；不要为 detail 打开 M1 成功文件路由。

**R32-N1 · P3｜`schemaSha256` 绑定的是哪份原字节。** `:65–66,72,78` 把旧字段描述为“原候选 harness 资源包身份”。`context-builder.ts:333–362` 与 `orchestrator-v2.ts:476–482` 实际写的是 **Result2 schema 文件**的原字节摘要；旧 verifier `:241–243` 与 harness 的同一值比较。已核 D47 的 Result2：该值 `5808494a…`，manifest/harness 为 `de5dd1ad…`，原 Candidate2 schema 为 `d490303a…`，账内经过规则描述处理的候选规范摘要又为 `b0ccf20a…`。这些不是同一身份。显式版本选择新版 schema 是正确的；问题是按描述实现/审计会核错对象。**最小修订：**在版本表逐栏列明字段、原字节/规范化对象和比对方；若 v3 保留旧值，应准确称为绑定的旧 Result2 资源，另明确 Result3 schema 由哪一版受信资源选择/校验（不必增加摘要字段）。保留旧 hash/cache 键与旧读；交叉放错角色的摘要应拒。

**R32-N2 · P3｜机器记录仍同时说 N2 已独审和未独审。** `docs/harness/status.json:7853` 的 `currentCodeReviewFlagScope` 仍写 R30-N2 更正 “not independently reviewed”；`:8439,11838–11843`、D49/`entry.json` 和 §49 则按 R31 记录该元数据项独立关闭。**最小修订：**原实现会话只同步当前说明：R30 审 §47 代码、R31 审 §48 原稿并限于元数据接受 N2、§49 的契约结论另列。不要改 R30/R31 封存件，不以本次报告替换 `latestIndependentCodeReview` 或关闭任一产品项。

### 本稿可保留之处、尺寸与交回条件

| 主题 | 限定判断 |
|---|---|
| R31-01/02、R30-01/02 | 单次冻结外部观察、区分合规去重数 `n` 和最高正观察 `h`、截断/顺序拒绝/越 grant 各记，能区分复用对象 `2→3` 未再投递和确实新投递 3。前笔已结 2、末笔 grant=2 而见证 1…32，末笔 `n≤2,h=32`；整账不必把 33 当消费/截数。无通知普通断流的自有对照是 1 Run/7 AI，已有越 grant 则要求 0/0；二者都留前笔小计与本笔全额预留，根均不准入成功。纯工具配对错但可信消费应 known，不可回退。缺失/截断不证明零派发。均为设计结论，不是 W2 已执行。 |
| R31-03/04 | 内层已返回或抛错时，wrapper 关闭 → Host 一次结算 → sink → 外层处置的次序明确；保留旧 C6 的 `completed/known` 收据边界，不把它当终账，W2+C6 同时启用拒绝。两级预算 `(16,1,15)` 合法失败，`(16,1,1)` 在逐笔层拒，`(2,1,1)` 在 case 来源层拒；不套给可收紧的产品 policy。仍须补 R32-01/02/04。 |
| 结果与版本 | 本 Run accepted 模型标签按候选原四字段、唯一证据 ID/长度、V05、槽与来源验；不伤有理由缺证、继承与人工覆盖。旧 `witness-second` 的 Ledger2 `observedRequests=3` 和 `label-reason` 的 Result2/Ledger1 保留原义。新 Eval3/Result3/Ledger3、W2 和显式合成授权须同路，不凭缺字段降级；`prepare/run` 以及非 force 命中要同验，错版拒而不隐式重跑，`get/history` 独立旧读。原 provider-live 不收 mock/v3。 |
| 字节 | 独立用 schema 的字段宽度和旧原件重算：三笔 Ledger **4,947 B 含 LF**（8,192 内）；收据实物 **785 B 含 LF**（界 24,576）；旧结果紧凑 14,248 B、新形状投影 **14,168 B 含 LF**；同形状替换属性最大 27 B 对原最小 60 B，旧满界换算 **≤49,120 B**。4,237-B 三笔示例只是编码载体：前两笔各报 1 请求，不能据此证明两次成功 profile 或可续笔；W2 评测最多两笔。24,576/24,577、49,152/49,153 的合成载荷只是字节边界，不是合法业务收据/结果。真实 writer 应在**发布前**核各自实际编码、节点和深度；读回区分 DB 紧凑无 LF 与文件含 LF；旧 C6 的 +1 LF 不退已知账（`domain-receipt-collector.test.ts:507–526`）不是 W2 成功对照。保留原每 origin 64/case 128 phase、每笔 128 个合成事件及账事件 8/24，不加界。 |

- §49 无产品代码、构建或业务 RED/GREEN。实施方 §47 原整文件 **1,360/1,360 + 176/176**，0 fail/skip/todo，M1 单文件 **133,926 ms/十组控制**；不是本次复跑、W2 测试或正式 B09 的 300,000 ms 预算实测。§45 的 201,479 ms/六组仍属旧版。静态脚本的 exit 0 以及行政自链接检查的首次 exit 1 都不是业务测试结果。严格 A 全源及 B01–B09 九叶仍 `not_run`、正式计数/退出 `null`、0 正式工件。FIX-2 `review`，父 B09 `blocked / needs_evidence`；F06 暂停；G-B/G-F/G-R 均 `not_started`。§50 两协议真实 worker 的 ACK 非 settled、第三请求须在 fetch 前被挡；SDK-R 三项、S1–S7、M1 整体、适用包与外证、F09/F11、F10 新 D2 仍欠。
- 本次无新的平台、历史、备份或网络实现，未把静态复核说成功能实测。历史按一文一卡显示或标缺标题、发表时间、作者、第一署名单位，不以导入时间替代；事务/历史须核 PDF hash、版本、parse/block/page、解析坐标，数值/单位/条件不跨证据拼接；只读旧 Run、保留 notes、人工修订和分类（`library/history-query.ts:197–238`、`library/metadata.ts:167–208`、`storage/database.ts:782–892`、`analysis/result-v2.ts:377–472`）。备份一致 SQLite 快照、先 GC 保护/固定对象、manifest 最后提交、恢复新目录；DOI 公网地址校验/固定已验地址/TLS/逐跳预算与用户内网备份不同域。ADR003→002：B02/B13/G-B 可用开发机真实随包链路，但包内 runtime、单独授权的系统凭据跨进程读与仅清理自建条目不可免；干净无 Node Windows VM/小范围分发在 V01/V02。macOS/Debian 原生延期，代码/独审不豁免。三端 Actions Release 及签名条件在发行阶段核；构建不是功能通过、Gate 或发布许可。

**交回原实现会话。** 请把以上反例与合法对照并回同一份表，先钉死超时关窗与费用、通知时可证的 profile 故障、可证预算来源及按 scope 的结果规则，再在原权限内从真实离线入口做业务 RED → 一组共享修订 → 同一新 source/build 的集中独审。保持 R30 停止条件，不堆 §47 分支补丁、不恢复 F06、不申请默认提限或续旧授权。本次仅只读检查/内存哈希与编码计算及追加本报告，未运行产品、测试、构建、collector/verifier 或工件脚本，未开库、联网或接触凭据。R1–R31 原前缀 **601,706 B / `d3d4d32c60035c85241570e0a9466806f03e8d15244805ae575202c374fb6ba2`** 保留，未改源码、测试、status、Gate、封存原件或 Git index。

## R33 — FIX-2 §50：W2 修订稿和 D50 的独立审查（2026-11-20 UTC）

**草案 `changes_requested`（5 项 P2）；R32-N2 当前元数据说明已核正。** §50 已答清 R32 所举的挂起调用、单请求通知、55 秒批次和合法 `7/7` overview 等原例。剩下的问题集中在同一笔事实能否在下一层被识别：例如，可信的显式收据可以先于内层抛错，但该笔没有交出候选，不能成为已接纳修复的来源。以下是静态反例，不是实测事故，也不是宣布旧 §47 的产品项已关闭。

### 对象与基线

- 本次对象是[轮次 §50](../rounds/B09-FIX-2.md#L702) 引用的[新稿](../../design/b09-fix-2/r32-shared-contract.md) **31,017 B / SHA-256 `db7d8c9911426b44b64eedad9d2adcac269a70d13ad3bccc17806bd1cd4cb83a`** 及 [D50 静态工件](../../../artifacts/B09/B09-FIX-2/20261120T063705Z-r32-contract-revision/)。不是 §49 旧稿、§47 代码复审或 FIX-1 §50 的 SDK 实验。沿用写 R30–R32 的独立审查会话，未参与本次设计、登记或产品实现，未沿用实现会话、未切模型、建 Agent 或委派。宿主可见 `PI_PROVIDER=openai-codex`、`PI_MODEL=gpt-6.2-astra`、`PI_SESSION_ID=01a1f735-18f3-774a-92c3-fcf0a825666f`；不是后台身份认证。
- HEAD `419323634caa5a0141882bf9567b378fd05209ee`，`main` 比本地 `origin/main` ahead 1，index 空。追加前 **29 tracked 修改、335 未跟踪**；路径状态 NUL 流 `4ba2dee3e773e3c404ca1c37a5b91644a727710674370c8876c04abd3e9c1efd`。去掉本期唯一新增的未跟踪路径（新稿），即还原 §49 的路径状态 `103f86cd…`。轮次、current、审查报告及 §47 那 13 份源/测试是既有未跟踪工作。排除 PowerShell/`.env` 类路径后实际 HEAD 二进制 diff **1,615,096 B / `64bdf0f70afb500b09d45600c041dca34a86c8fa427c44c3ad149eeabe799d02`**；与 §47 的实际 diff 分块比对，变化仅在 tracked 的 `docs/harness/status.json`。除 status 的 diff 哈希 `868227f2…` 与送审前相同，`diff --check` 无报错。轮次只追加 8 行（2,270 B），§49 轮次前缀未变；重建 §47 status 比对，`repairRound` 以外未变。16 项任务的依赖和状态与入场、current 表相同。
- D50 实有 6 个 ignored 文件：`entry.json`、`design-static-check.mjs/.json/.stderr`、`check-sync.mjs`、`post-sync-checks.json`。静态脚本 / 输出 SHA-256 为 `686eb703b3943124421f10a57347496a04e9a0b623c842790105be3c8cec2323` / `4e0cb1967f9add8d023f13b762e857e251c4252eb4196a5a277740c64c7f7dac`，stderr 为空。核了 [4 份目标文档的哈希](../../../artifacts/B09/B09-FIX-2/20261120T063705Z-r32-contract-revision/post-sync-checks.json#L17)、17 项静态输入、D49 六份工件及八项输入、D48 三份原件；独立枚举 294 源、核 1,654 编译输入 / 157 输出、303 前像及 D47 的 845 件和上期 673 件清单材料。产品身份仍是 source `58a0a82bfd9f00093d3ed2e23365d289fb399c3a152bbb7d7b5c7ce2b92b3972` / build receipt `2549c1d588d568a2d750e97605c126b79b41bc690964e00b18cf0d58b764ba88`。哈希用于定位，不证明执行或授权。

### 需要修订的五处判定

下列行号指 §50 新稿；源码及 [D47 自有控制](../../../artifacts/B09/B09-FIX-2/20261119T183245Z-r29-cross-layer/owned-controls/) 用于确定真实入口和合法对照，不将其冒称 W2 的实测。

**R33-01 · P2｜`inner_throw` 可以有已知收据，却不能为本笔提供候选。** `:19–24,39,86–88` 对 `forced/uninvoked` 禁止候选，对 `inner_throw` 明示禁止的是 `safe return` 型收据。D47/`label-reason` 首例第二笔是**显式**通知后返回 `{candidate,receipt}`，终账为 `known/accepted`，`repair_accepted` 选该笔（`owned-control.mjs:89–99`）。在同形的 W2 文件中仅把 `close.kind=inner_return` 换为 `inner_throw`，`p=1`、关窗时间和收据仍符合列出的局部约束；但这次抛错不可能交出被选中的修复。实际接口只在正常返回后取 candidate；reject 分支只处理尾因（`collect-analysis-evidence.mjs:382–410`；`orchestrator-v2.ts:294–310,350–356,393–440`）。**最小修订：**在文件可读层就把同笔 close 与 `candidate`、两个领域摘要及选中来源交叉核：该 W2 入口的 `inner_throw` 不得有本笔返回候选、验证报告或把本笔选作结果；返回才有的安全/不安全通知（`p=2/4`）也都不能来自抛错。不要反向要求抛错即财务 unknown：显式可信通知后普通尾错可实结，且只可能按原规则回退到**前笔**合格快照。配对合法 `inner_return→repair_accepted`、`inner_throw→known/无本笔候选`，以及根标 failed 却声称选中抛错笔的矛盾件；不能只在成功分流处拒最后一种。

**R33-02 · P2｜重复同字节与出现另一份收据，对费用的后果不同，但窗口没有保留区别。** `:10,21–22,28,86–88`：不同的竞争收据不能结算；仅协议错不抹可信消费。取首通知安全、财务可信、无相反 phase；内层在窗内再次显式通知，随后按时返回首份收据。A 再投递首份相同安全字节；B 只将第二次投递换为另一份形状安全、请求声明不同的收据。两者均禁发布、禁续授；A 应按首份可信材料结一次，B 应 unknown、留原预留。按现有字段，两者可具有相同的 `noticeDigest`（首份）、`p=1`、`k/e`、`n/h=0`、协议 bit 4 和 `inner_return`；bit 16 定义为 **phase 的 h** 超首通知，并不表示两次声明不同。原 `unexpectedReceiptAttempts` 也只记是否意外通知（`collect-analysis-evidence.mjs:289–311`、`collect-contract-evaluation.mjs:667–676`）。`knownUsage/receiptDigest` 是要验证的结论，不是第二次比较的证据；只看首因也会丢失先已有 profile 故障、后又有财务矛盾的组合。**最小修订：**在单次取样时锁存有界的收据比较结果，如无竞争／同字节／出现不同安全字节／不安全，随本笔 identity 绑定，后来的相同通知不能冲掉曾经的不同。Host 判财务、文件核失败投影用同一事实；如仅在 Eval 元数据保存，就标明仅持 Ledger 的读端不能独立核它。无需再存第二份收据正文或增加原始观察槽；以 A/B 的已知小计、预留及领域收据是否存在作区分，不是两个 `failed` 即通过。

**R33-03 · P2｜修复测量必须是同一个提示的两种长度。** `:57–62,88` 已加入真实授 grant 时的 `[raw,body]`，并分别检查公开下界。D50 投影的两种取值独立复算分别为 `(5,646,6,174)` 和 `(5,665,6,155)`；取各自下界本身正确。漏洞在二元组的联合检查只有通用的 `raw+13≤body≤6*raw+13`。例如 `[6500,6513]` 过两项下界，且恰过空信封关系，却意味着**整段提示没有一个字符需要 JSON 转义**。只取版本绑定的 overview 模板、`Bound document data` 引导及修复引导，不看任何私有内容，三段分别已有 15、2、2 B 必付的额外转义（`context-builder.ts:227–254`、`repair-feedback.ts:29–39`）。故同一 raw 为 6,500 B 的提示仅计这三段，body 就至少 **6,532 B**；各留 2,048 输出，两份所需至少 **17,160 tokens**，不是所报的 **17,122**。余额取后者且工具、context、金额不先触限时，现表中的文件算式不能拒，Host 则不能授这样的修复。这不是要用文件认证任意改写的 Host，也不是要求重新获取私人提示：测量对自身已有公开反证。**最小修订：**同一编码投影除 raw/body 单项外，还算必有结构对 `body−raw−13` 的最小转义增量，未知部分只取有保证的贡献；验证同一测量对再做两请求预留。19 只是三个常量的独立反例，不是新的硬编码总数。保留真实同次测量的宽裕正例、仅差转义开销的负例及缺测量仅缺证的失败路径，不改额度、不把低消费当授权。

**R33-04 · P2｜零 attempt 时，真实的预算采样仍不得晚于该 case 结束。** `:45–51,88,99` 的 `B≤caseStart≤P≤H≤firstGrantAt` 在有首笔时有右边界，空账时没有。例（相对批次起点、单位 ms）：`caseStart=2, P=350, T=45000`，已建账、首 grant 前取消，case 在 `1000` 结束。不改该结束时间，若文件报 `H=1200, E=46200`，仍有 `P≤H` 和 `E=min(60000,H+T)`，又没有首 grant 或 close 可比；这是**case 结束后才创建预算**，不是合法空账。对照 `H=378,E=45378`，取消后可如实封存空账，不虚构派发或预留。旧报告的时间核查给每笔设 `case.operationsEndedAt` 上界，但空数组不进入该循环（`evaluation-report-contract.mjs:195–204,249–266`）；已建账后、授权前的空账确有具名对照（`m1-report-admission.test.ts:906–958`）。**最小修订：**不论是否有笔，真实存在的 `P/H` 必落在本 case 已记录的操作时间区间内，存在 `H` 时要有相应 `P/T`；不能把**未来的截止 E**误当作必须在 case 结束前的采样。交接也请区分：尚未采样；已算 policy、未建账；已建账但未授权。准备期已写 `budget.json` 不等于已有 Host Ledger（`collect-contract-evaluation.mjs:261–320,356–363`）；沿 ADR013 §7.1 给未进入/准备失败明确归属，实际已进入的 case 不得因无 receipt 删除，已建账的保留原账，未建账的不编 `H`。这项是矛盾**失败材料**的可读检查，不是批次超时或成功放行实测。

**R33-05 · P2｜结果自报的总块数不能小于它自己引用的不同块数。** `:58,66,68,88` 按 scope 区分 32/2 的修订正确；但 `T=indexTotal` 表示同一 parse 的**全体**块，不只是初选。D47/`label-reason` 的两个 overview 都是 `7/7/false`；仅数结果内与本 Run 同 PDF/版本/parse 的 claim 引用，就分别有 **2、3 个不同 blockId**。首例若改为 `T=S=1,truncated=false`，相应 `contextShape` 也报相同三元组，新 overview 公式成立，两个不同的已绑定块却不可能来自总共一个块的 parse。核这一点不需要读正文或重演检索。写端还要求 `source.blocks.length>0` 且块 ID 唯一（`context-builder.ts:190–212,245–271`）；文件的既有逐引用核验和带源历史的总数核验分别在 `result-v2.ts:276–300,379–397`。**最小修订：**在新结果/文件共用结构入口，对已生成 Run 核 `T≥1` 且 `T≥` 本 Run 同一绑定下已引用的不同块 ID 数；相同 ID 多处引用只算一次，本 Run 已接纳的模型标签依其绑定计，人工/继承来源不要混入。**不要约束 `S≥引用数`**：工具可以取得不在初选中的证据。保留 detail 少选、工具补证、overview `7/7/false`；真实页码、坐标、引文内容仍须带源核验。不要对根本没有上下文的准备失败杜撰一个正数。

### 已核实的修订、未核验范围及交回

| 上轮项 | 本次限定判断 |
|---|---|
| R32-01 / 02 | 挂起 Promise 不再掌握关窗权。自然交付在 `E−1` 胜出时，后来到 `E` 可实结但不可发布；到 `E` 才交付则不能反算早到。未调用/强制停等不证明退出。首通知的 `1/2 请求 × 费用已知/未知` 已区分，工具/隔离/profile 与可信财务分栏。仍保留未通知普通断流可回退前笔，见本笔超过 grant 的序号则不可回退；同一观察快照一次，截断不补零。C6 旧边界不是 W2 终账。以上是可用的设计预期，配 R33-01/02 后再从真实入口验证。 |
| R32-03 / 04 / 05 | 公开绑定、布局、`targetSlots/issues` 已纳入；6,155 是该示例的信封下界，不是实际提示。每请求含输出 8,203、两份 16,406；示例每百万 4 的两份预留为 0.065624。文件不能用下界代替真实测量。固定 `D=B+60000`、`T=min(45000,D−P)`、`E=min(D,H+T)` 已能区分 55 秒假窗、过短预算及合法近截止例。overview 与 detail 不再互套选块上限。尚缺的分别是 R33-03/04/05 的跨字段条件。 |
| R32-N1 / N2 | 摘要角色表与真实资源相符：manifest `de5dd1ad…`，Result2 原字节 `5808494a…`，Candidate2 原字节 `d490303a…`；静态提取 24 项规则中进入描述的 22 项，重算注解后候选规范摘要 `b0ccf20a…` 与账相同。`status.json:7853,8439,11793–11849` 的当前说明不再同时声称 N2 已核及未核。仅确认说明修正；R30-N2 仍仅为 §47 **133,926 ms/十组**与 §45 **201,479 ms/六组**的元数据更正。R30 仍是最新代码审查。 |

- D49 的 Ledger3/Result3 形状未在 D50 增字段；三笔 Ledger 宽度上界 4,947 B、收据旧实物 785 B、结果等形投影 14,168 B/旧满界折算 ≤49,120 B 的适用范围不扩大。D50 所报 80 B/case、100 B/ref 是**本次列出的新增元数据字段**的紧凑编码宽度，不是 Eval3 根文件最大尺寸。保留 8,192 / 24,576 / 49,152 B、phase 64/origin 和 128/case、合成事件 128/笔、账事件 8/24；若调整窗口字段，需要重核实际编码和读端，不默认提限。保留 Result1/2、Ledger1/2、Eval2 和 C6 旧读；W2 新版本不靠缺字段降级，非 force 缓存错版不隐式重跑，不把 `contract_fixture` 当 provider-live。
- D50 仅有静态算式与身份检查，无产品 RED/GREEN 或新 build。§47 已保存的整文件为 1,360/1,360 + 176/176，0 fail/skip/todo；M1 单文件 133.926 秒不是正式 300 秒预算实测。这是实施方的旧离线证据，不是本轮复跑或 SDK/OS/账单证明。严格 A 全源、B01–B09 九叶仍 `not_run`、正式计数/退出 `null`、0 正式工件；FIX-2 `review`，父 B09 `blocked / needs_evidence`，G-B/G-F/G-R 均 `not_started`。FIX-1 §50 两协议仍须证 ACK 非 settled、欲第 3 请求在 fetch 前被挡；M1 整体、SDK-R 三项、S1–S7、适用包与外证、F09/F11、F10 新 D2 均未因此完成。
- 本轮没有新的平台、历史、备份、密钥或网络实现。历史一文一卡须显示或标缺标题、发表时间、作者、第一署名单位（`library/history-query.ts:198–230`、`library/metadata.ts:177–206`）；按 PDF hash、版本、parse/block/page、解析坐标和不可变修订核实，不跨证据拼数值/单位/条件，不用今天的 notes、人工头或分类重建旧结果，打开历史不调模型（`storage/database.ts:772–891`）。备份须一致 SQLite 快照、先做 GC 保护/固定对象、manifest 最后提交、恢复到新目录；DOI 公网固定已验地址/TLS/逐跳校验与用户内网备份不同域。均未在本轮开库或原生实测。按 ADR003→002，B02/B13/G-B 可用开发机真实随包报告，仍须包内 runtime、单独授权的系统凭据跨进程读及只清理自建条目；无预装 Node Windows VM/小范围分发在 V01/V02。macOS/Debian 原生延期不免代码/独审，签名条件与三端 Actions Release 在发行阶段核，构建不是功能验证、Gate 或发布授权。

**交回原实现会话。** 保留已明确的仲裁、profile 判定和旧读路由，把上述条件补进同一张表。有界采集记录什么、只有终账能证明什么、绑定附件多证明什么，要分别写明。契约检查点明确后再按原计划做实际 Host/collector/verifier/自有库的业务 RED、集中修订和同一新 source/build 独审；两类 P2 未独立消除且依赖未齐前，保持同类补丁及 F06 暂停。不续旧授权，不改任务/Gate。本次只读文件、做内存哈希/算式并追加此报告，未执行项目测试、构建、collector/verifier 或工件脚本，未开库、联网或用凭据。R1–R32 原前缀 **618,829 B / `d6b4a2f7547442a4714beadf8c01c9f95557880bf77d27ab4d5bed6b1ee713cc`** 保留。

## R34 — FIX-2 §51：R33 修订稿及 D51 静态证据独立审查（2026-11-20 UTC）

**设计稿 `changes_requested`：5 项 P2、1 项 P3。** R33 的五个原例在新稿中都有了明确答案；下列差异不是重报原例。最直接的一例：首笔只有一个修复目标，结果文件却已经保留了其余九个不得改动的条目。用这些既有字段复算，指定修复至少要预留 **19,852 tokens**，文件按草案列出的投影在 **18,076** 即可通过该项检查。没有在产品中运行或观察到虚假准入、超支或损库。

### 审查对象与归属

- 据 [FIX-2 §51](../rounds/B09-FIX-2.md#L710)、[当前摘要](../rounds/B09-FIX-2-current.md)、`status.json:11793–11849` 和[停止规则](../../plans/2026-11-20-b09-r29-cross-layer-acceptance.md)，本次只审[§51 新稿](../../design/b09-fix-2/r33-shared-contract.md) **37,800 B / SHA-256 `9f135a0ba6393b423a3ce313eee15bd3f20b582413a3c3330d908187f868a510`** 和 [D51](../../../artifacts/B09/B09-FIX-2/20261120T074507Z-r33-contract-revision/)。未重审 §47 产品或 FIX-1 §50 SDK。沿用撰写 R30–R33 的独立审查会话，未参与本次设计、行政同步或实现；未沿用实现上下文、切模型、建 Agent 或委派。宿主可见 `PI_PROVIDER=openai-codex`、`PI_MODEL=gpt-6.2-astra`、`PI_SESSION_ID=01a1f735-18f3-774a-92c3-fcf0a825666f`；只记录可见值，不认证后台身份。
- HEAD `419323634caa5a0141882bf9567b378fd05209ee`，`main` 比本地 `origin/main` ahead 1，index 空。**29 tracked 修改、336 未跟踪**；路径状态 NUL 流 `32e62a0b0189d36854f6a8b3e756f6c61366c7b00d06f7526ee17b901a0aee59`，去掉新稿即还原 §50 的 `4ba2dee3…`。通读了未跟踪新稿；轮次、current、审查历史及 §47 的 13 份源/测试均为既有未跟踪文件。排除 PowerShell/`.env` 类路径后，实际 HEAD 二进制 diff **1,615,322 B / `adc7530b4e778d762195c8fb3ce9fe929ec301247bfeb84048fb42f6c0068a4b`**；逐块与 §47 封存 diff 比对，tracked 变化仅 `docs/harness/status.json`，剔除该文件后为 `868227f2acf3e76b9c0718a56506302c7bdfc9c813b7acd2b17cdaf76a4effdd`，`diff --check` 无报错。还原 §47 status 后，`repairRound` 之外未变，16 项任务的依赖和状态未变；§51 轮次只追加 8 行／2,233 B。
- 核对了 [D51 四份文档指纹](../../../artifacts/B09/B09-FIX-2/20261120T074507Z-r33-contract-revision/post-sync-checks.json)、实际 9 个 ignored 文件（含 `static-first-attempt/` 三件），`entry.json` / `post-sync-checks.json` 分别为 `b4859a8c8ae49163b5150a7c8214adf423d4f2ee67aee1d002e99a2f4607e0d4` / `961362b6f99d4110a8323539fc8419fc74a721ca9e48baff0fcadafab70db99e`。最终静态脚本 / 输出为 `1b5f8b19599a7647454f56895c7fcb024d10953cbf5a9847a7252e4304496b42` / `4301a25463c57468f9f47d7a384e07ef7cf17e3941ac48270d38553aa8fb199f`。第一次 stdout 空，stderr 为 `dim.candidates is not iterable`；入场件记退出 1，按五维读取后记退出 0。两次都是设计脚本，不是业务 RED/GREEN，本次未执行它们。
- 独立枚举／哈希 294 个源文件，与源清单及 build 内清单逐项相同；核 1,654 编译输入、157 输出、303 物理前像、§47 的 845 件及上期 673 件、D48/D49/D50 的 3/6/6 件和 D49/D50/D51 的 8/17/11 项静态输入。§47 source `58a0a82bfd9f00093d3ed2e23365d289fb399c3a152bbb7d7b5c7ce2b92b3972` / build receipt `2549c1d588d568a2d750e97605c126b79b41bc690964e00b18cf0d58b764ba88` 不变。R33 对 §50（`db7d8c99…`）的结论不移作 §51 或产品独审。

### 发现与最小修订

除另标外，行号指新稿；D47 例均为自有旧版附件，只用来确定形状和对照。下述条件应在同一共享判定中处理，不是六次分支补丁。

**R34-01 · P2｜登记账本不能重启已在走的 Host 倒计时。** `:18–21,49–53` 将 `H` 定义为登记**已绑定** Run 账的采样，并用 `H+T` 算截止。真实 Orchestrator 却是先 `new AnalysisBudget`，再构建上下文、取 identity，之后才 `bindAccounting`；相对截止在构造时已确定，bind 只取更早值（`services/host/src/analysis/orchestrator-v2.ts:98–138`、`attempt-ledger.ts:466–478,518,583–601`）。以批次起点为 0，`D=60000, P=350, T=45000`，预算于 378 创建、于 1378 绑定。原最早截止是 **45378**，不是 **46378**。在 45378 恰好能区分：按绑定时重算仍有一秒，原 Host 已不得授予／发布；反之保持原截止却把绑定时刻填作 H，文件等式又拒真实账。这与墙钟回拨无关。**最小修订：**区分“原相对时钟从何时起算”和“case 何时进入 `cases`”。可在计时开始时只取一次值，成功登记后才随账导出；或使登记与原计时在不推迟原守卫的同一点发生。未绑定的准备失败仍不伪造账。覆盖两时刻相同、有间隔、原截止前一毫秒／等号，保留真正批次较早的对照，不给修复或准备工作续时。

**R34-02 · P2｜`uninvoked` 不仅没有通知，也没有来自本笔模型的事件。** `:20,43,97–100,107–109` 对 `z=0` 要求全零向量；另规定 `p=0,k=e=0` 不代表没有事件。后一句对**已调用**是对的，却不足以核未调用的附件。以 D47 `case-expiry` 的第二笔为形状：保留未调用 guard、unknown、前笔已知 2、末笔预留 2、`w` 全零、无领域收据。在正确槽位的事件附件和聚合里一致声明一个 `model-start, sequence=1`，引用/摘要相符，不会改变 `n/h`，也不违反通知切点 `e≤length`；但模型根本没被调用。旧生产端对此有明确的 `!modelInvoked && trace.events.length !== 0` 拒绝（`tools/analysis/collect-contract-evaluation.mjs:366–388`；调用边界 `collect-analysis-evidence.mjs:374–383`）。**最小修订：**文件在失败可读分流核 `z=0 ⇒ 本笔没有任何实际模型回调观察`；核事件原件/聚合及确属同一回调通道的 phase、notice，不把只记 Host 守卫的操作诊断或空附件当模型投递。配对 `z=0` 的合法空迹、同笔多一条 `model-start` 的矛盾失败，以及 D47 `unnotified-prefix` 所示的**已调用**、无通知但有合法事件前缀的普通断流。第三种仍可按原规则保留前笔 partial，不能一律删事件或报协议错。

**R34-03 · P2｜失败文件中真实的 fatal 验证报告，不等于可供发布的报告。** `:22,103,107–109` 将实际存在的报告核验前移，但没有指定“已经执行验证并得到 fatal”的读法。例：`z=1,p=1,c=0`、合规通知和可信结算；正常返回有界安全候选，仅 `documentVersionId` 与受信绑定不符。Host 先算 candidate digest，再产生 G02/fatal（零 accepted），调用 `onValidationReport` 并把非空的两个摘要和 `rejected` 写账，然后拒业务。报告本身保存的是 **Host 的正确 binding**，不是声称错文档已通过。见 `validation-report.ts:400–431,452–471`、`orchestrator-v2.ts:338–349`、`attempt-ledger.ts:912–940`。现有 `validationReportMatchesAttempt` 首项却是 `report.outcome !== 'fatal'`（`validation-report.ts:293–305`），供发布/准入；原 collector 也把报告另存（`collect-contract-evaluation.mjs:426–433,566–584`）。把这个 matcher 原样前移，会把一份完整且应可读的失败件判为矛盾。相反，若只核摘要，不核 fatal 来源，也不能证明可选中。**最小修订：**分开“fatal 报告是否如实绑定本笔”和“能否作为成功来源”。区分 G02 等可安全摘要的候选与 G01/G04 在算摘要前即拒的输入：后者可留绑定的有限失败诊断，不补候选摘要或冒称未执行验证。两类均保留已知费用、零 Run、不得续授；篡改首因/绑定、借 fatal 报告作选中，或 `z=2` 却声称有本笔返回报告，仍应拒。具名对照见 `tests/analysis/validation-report.test.ts:103–119,195–225`，不是这次已跑的 W2 例。

**R34-04 · P2｜有选中结果时，修复输入并非只知布局；两个最小长度也不一定能同时取得。** `:61–67,107–109`。`repairCandidateMatches` 要求非目标原槽 canonical 内容不变（`repair-feedback.ts:123–165`）；Result 保留已接纳 claim 的原字段及模型标签原四字段（`result-v2.ts:397–447`、`classification.ts:67–87`）。D47 `label-reason/conference-review` 首报告的目标只有 `s6.c0`；`s0.c0`–`s5.c0` 和 `l0`–`l2` 均已接纳，次笔为 `repair_accepted`。文件由此已知这九槽也是**首笔**反馈中的值，并非要从 hash 还原私人提示。用同一 UTF-8 信封、剔除 Host 派生值/provenance、其余未知处仍取宽松下界：仅还原六个非目标 claim，body 已至少 **7,739 B**；再用三条本 Run 标签，raw 至少 **7,318 B**、body 至少 **7,878 B**（独立下界），两份各留 2,048 至少 **19,852 tokens**。草案例 `[6500,6990]` 满足 D51 给出的三项门槛，恰耗 **18,076** 的两份预留。静态令首笔已结 47,460、余额 18,076，其他维度充足，则文件列出的测量/预算条件不拒，Host 不能授；**原实物首笔只有 100 tokens，并非已发生该输入**。

即便暂不使用最终结果，D51 的宽松语法也能反证 `[5646,6155]`：它满足 `Lmin/Wmin/dmin` 的三个不等式，但 raw 恰为最小时，19 处 nullable 候选值各须取一个无需转义的单字节字符。换成 `null` 每处 raw 加 1、body 减 1；D51 两个端点是 `(5646,6174)` 和 `(5665,6155)`，不是 `(5646,6155)`。在此骨架上两者之和至少 **11,820**，所报仅 **11,801**。**最小修订：**先按选择原因及原槽，带入确实可知的非目标字段，再按同一编码对可变分支求条件界（例如廉价的 `min(raw+body)`），不要只拼三个边际值。仅在证据可判时拒；未知被拒项、人工/继承项不反推，缺结果的失败仍按已有材料判断。保存宽裕、实际测量的正例与边界负例，三维 token/context/金额用同一 body，不持久化任何新正文，也不把下界通过当授权。

**R34-05 · P2｜同一 parse 的同一块不能在结果中得到两个页码。** `:71–75,108–109` 的 `T≥distinctBlockIds.size` 正确，但去重之前还可发现块属性冲突。D47 `label-reason` 首例有 2 个不同 ID，其中同一 ID 被六个分区引用，六处均 `pageIndex=0, coordinateQuality=approximate`。仅将第二处页索引写为 1，其余引用、摘要绑定、`T=S=7`、引用基数、引文 hash 不变；或仅把同块的一处质量改成 `page_only`。这两种情况**不需要知道哪一处为真**就能拒。Host 从唯一的 `source.blocks` 条目取这两个字段，事务/历史都据实际块比对（`orchestrator-v2.ts:453–470`、`storage/database.ts:844–862,939–956`）；无源结构入口逐条核 binding/quote，但不核同块两次的页/质量相等（`result-v2.ts:279–301`）。**最小修订：**对同一 `(PDF,version,parse,blockId)` 在现有引用遍历中核 `pageIndex/coordinateQuality` 恒定，再取基数；变体即使重绑外层文件哈希也先拒结构。一个块的不同合法 quote/quoteSha256 不要求相等，不同 parse 不互比；某页是否真的正确、坐标和文本仍须带源检查。保留 `S<distinct` 工具补证及页级降级。

**R34-N1 · P3｜D51 的 `477` 是一个取值的转义量，不是该投影已证明的通用下界。** `design-static-check.mjs:72–96` 对四个元数据字段固定填空字符串，只枚举候选的 nullable 分支。`context-builder.ts:108–138` 实际允许 `title/publicationDate/publicationDatePrecision/firstAffiliation` 为 `null`，`library/metadata.ts:167–205` 有相应缺值路径。维持 D51 的其余骨架，只将四个 `""` 改为 `null`：`(raw,body,delta)=(5665,6155,477) → (5673,6155,469)`。因此不能据这段脚本要求每个同形投影 `delta≥477`；这也**不证明真实 D47 提示恰为 469**，已绑定业务值反而可能提高下界（见 R34-04）。**最小修订：**按每个字段实际允许的类型分别取有保证的增量，补这个静态对照，或将 477 明标为样本测量而非下界。固定段 `15+2+2=19` 和拒 `[6500,6513]` 的原结论不受影响，保留原 D51 两次运行与原输出。

### 已明确的判定与验收边界

- **R33-01/02 原例：** `inner_throw` 只可能从显式可信通知得到本笔 known，不能交出本笔候选/报告；可回退时只能选合格前笔。按同一规范收据字节（含 LF）比较：窗内同字节重通知 `c=1` 只拒协议，可信费用结一次；不同/不安全竞争 `c&6` 留全预留，无领域收据；组合按位锁存。正常返回同字节不是重通知。已关窗、case 仍活动时的原笔迟到回调是 **case** 拒绝，不回写 `c` 或归入下一笔；保留 `m1-report-admission.test.ts:2189–2225,2334–2362` 的“次笔已发后旧笔回调”对照，不由最后一个故障标志倒推回调早于次笔授予。强制结束等待不证明 worker 退出；截止前已自然交付的可信费用不随发布被拒而抹除。旧 C6 收据边界仍非 W2 终账。
- **R33-03/04/05 原例：** `[6500,6513]` 已会被拒；只算三处固定转义就至少需 body 6,532 B、两份 17,160 tokens。未尝试准备、准备失败无 P、已有 policy 无绑定账、已入账未授予、已授未调用已分开；`ce=1000` 能拒 `H=1200`，不强加 `E≤ce`。两个旧 overview 的去重基数分别为 2/3，`7/7/false` 合法，`1/1/false` 却含两块必拒。只对本 Run 的已接纳模型来源应用候选字段约束，保留真正缺证、有理由的 partial、继承及人工覆盖。
- 八格 `w` 的最宽紧凑字段较 D49 从 27 B 到 29 B。复算三笔 Ledger 载体含 LF **4,953 B**、两笔 Result 等形样本 **14,172 B**、旧满界等形折算 **≤49,122 B**；非完整 Eval3 最大尺寸或业务可行性证明。旧收据样本 785 B 不增。保持 8,192/24,576/49,152 B、phase 64/origin 与 128/case、合成事件 128/笔、账事件 8/24；实际写入仍验编码、节点、深度，区分 DB 无 LF 与文件原字节。保留旧 v1、C6、Result2/Ledger1–2/Eval2、非 force 错版拒绝且不隐式付费重跑；W2 仅显式离线，不冒充 SDK/provider-live。
- §47 原 command 载 1,360/1,360 与 176/176，0 fail/skip/todo，十组控制；单文件 133,926 ms 不是正式 B09 的 300 秒实测。§51 没有产品 RED/GREEN。全源和严格 A 的 B01–B09 九叶仍 `not_run`，正式计数/退出 `null`、0 正式工件。R30 仍是最新产品代码 `changes_requested`；R31 只关闭 R30-N2 旧耗时/组数元数据，R33 只确认当前说明。FIX-2 `review`、父 B09 `blocked / needs_evidence`，G-B/G-F/G-R `not_started`。M1、FIX-1 §50 两协议（ACK 非 settled、第 3 请求须在 fetch 前挡住）、SDK-R 三项、S1–S7、适用包及外证、F09/F11、F10 新 D2 未被替代。
- 无新平台、历史、备份、凭据或网络代码。历史一文一卡仍须显示或标缺标题、发表时间、作者、第一署名单位；不以导入时间代替发表时间，不跨证据拼数字/单位/条件；按文档、解析产物、块和不可变 AI 修订复核，不用当前人工头/notes/分类重写旧 Run，历史打开不调模型。备份一致 SQLite 快照、先保护 GC/固定对象、manifest 最后提交、恢复新目录；DOI 公网固定已验地址/TLS/逐跳预算与用户内网备份区分，均非本轮实测。依 ADR003→002：B02/B13/G-B 可用真实开发机包报告，仍须包内 runtime、单独授权的系统凭据跨进程读取与只清理自建条目；干净无 Node Windows VM 与小范围分发在 V01/V02。macOS/Debian 原生延期不免代码及独审；签名条件、三端 Actions Release 在发行阶段核，构建不等于功能验证或发布授权。

**交回原实现会话。** 把上述正反例和各自能使用的证据补入同一判定表。契约检查点明确后再用实际离线 Host、collector、verifier、自有库做业务 RED，统一修订，在同一新 source/build 核对受影响回归和独立读回；两类跨层 P2 未独立消除且依赖未齐前，继续暂停同类补丁和 F06 扩面。本次只读文件、作内存哈希/编码计算并追加本报告；未执行测试、构建、collector/verifier 或工件脚本，未开库、联网、用凭据、改变任务/Gate 或重启旧授权。R1–R33 原 **634,635 B / `a5c003dfe6fe45587fff93fd104b34755340ecc83ca42ceb91d17eee8798fe9b`** 前缀保留。

## R35 — FIX-2 §52：R34 六项修订与 D52 静态证据独审（2026-11-20 UTC）

**设计稿 `changes_requested`（4 项 P2）。** R34 的六个原例在新稿中都有了答复，D52 给出的四项长度下界也能独立复算。仍有一个直接影响修复授权的差异：同一份结果证明索引和初选正文都含两个已知块 ID；仅计 ID，两份预留就至少为 **20,140 tokens**，并非文件按所列条件可接受的 **19,852**。另三项涉及交付候选的取样、同候选的前后裁决，以及失败账的时钟。以下是静态判定及合法对照，不是已发生的超支、错误写入或产品实测。

### 目标与基线

- 按 ADR003→002、`AGENTS.md`、[轮次 §52](../rounds/B09-FIX-2.md#L718)、[current](../rounds/B09-FIX-2-current.md)、`status.json:7536,8321,11793–11849`、[停止规则](../../plans/2026-11-20-b09-r29-cross-layer-acceptance.md)定位。只审[本次完整草案](../../design/b09-fix-2/r34-shared-contract.md) **45,617 B / SHA-256 `f1cb0eb374372710f6d2efe74ca5b6fb73f917d8a86babe9efcd2141026df585`** 与 [D52](../../../artifacts/B09/B09-FIX-2/20261120T144455Z-r34-contract-revision/)。对照了 FIX-2 计划、M1 执行修订、设计及 ADR012/013/014；不是 §47 产品复审、FIX-1 §50 SDK 实验或 Gate 审批。沿用写 R30–R34 的独审会话，未参与 §52 的设计、实现或登记，未沿用实现会话上下文，未切模型、建 Agent 或委派。宿主可见 `PI_PROVIDER=openai-codex`、`PI_MODEL=gpt-6.2-astra`、`PI_SESSION_ID=01a1f735-18f3-774a-92c3-fcf0a825666f`；不把环境标签当后台身份认证。
- HEAD `419323634caa5a0141882bf9567b378fd05209ee`，`main` 比本地 `origin/main` ahead 1，index 空。29 个 tracked 修改、337 个未跟踪文件；路径状态 NUL 流 `0d7227130c9aa26209a82c2abb6aa1f03433044c1b52a40b5e8d7a27427325d6`，仅去掉 §52 新稿即为 §51 的 `32e62a0b…`。实际读取了未跟踪新稿，并与 §51 原稿作 no-index 比对（27 行删、44 行增）；既有 13 个 §47 源/测试为未跟踪，`dist/build-manifest.json` 是 ignored，不是第 14 个新增源码。排除 PowerShell/`.env` 类路径的真实 HEAD 二进制 diff **1,615,314 B / `3481b83e4f7424bb6774362cb696580502799b1033cd905e5a32b248e1331b53`**；与 §47 封存 diff 逐块比，仅 `docs/harness/status.json` 块变化，除 status 为 `868227f2acf3e76b9c0718a56506302c7bdfc9c813b7acd2b17cdaf76a4effdd`。从 HEAD 和 §47 hunk 还原 JSON 后，`repairRound` 外相等；16 项任务依赖/状态与 §47、D52 入场及 current 表相符。§52 轮次只追加 8 行／2,256 B，旧前缀匹配。
- 核实 D52 四份目标文档及六个 ignored 文件。`entry.json` / `post-sync-checks.json` 分别为 `2046c2ddf42dad59a02a4bf1095939aba48a87fcab169e4a46073ab79ddc8a24` / `4ce6a0267f29c11ea51a6a3d23189e261bbcf77881ba12066db03e80b46a59c4`；`design-static-check.mjs` / `.json` 分别为 `4a4530b0b0f13be17eafb66094a1e238a40ca151c2d74661394da152e28813ab` / `40e594271abfc5ff0a18265accfa8c539193f647de3b0606ae76f8959e396c2f`，stderr 空。登记的 Node 24.22.2 和 exit 0 只属于实施方静态算式；未执行其脚本，D51 先前的非零原件也未覆盖。
- 独立枚举并哈希 294 份产品源，与冻结清单、build 内 source 相同；核 1,654 编译输入、157 输出、303 物理前像、§47 和上期清单 845/673 件、D48–D51 的 3/6/6/9 件，以及 D49–D52 的 8/17/11/11 项静态输入。§47 source `58a0a82bfd9f00093d3ed2e23365d289fb399c3a152bbb7d7b5c7ce2b92b3972` / build receipt `2549c1d588d568a2d750e97605c126b79b41bc690964e00b18cf0d58b764ba88` 未变；机器登记的代码独审仍是 R30，设计独审登记为 R34 对 §51、`appliesToRevisedContract=false`。

### 发现、对照与最小修订

**R35-01 · P2｜修复反馈计入了已知槽，原上下文却漏算了同一结果已证明存在的块。** 新稿 `:77–82,86,90,122–125`；D52 `design-static-check.mjs:99–103,139–148`。`label-reason/conference-review` 有 `T=S=7, truncated=false`，仅 2 个不同的已接纳引用块 ID，各为 36 个无须转义的 ASCII 字节。Host 取源的前 24 块作索引，并将入选块的完整 `blockId/text` 写入 `evidence`；源块 ID 唯一（`services/host/src/analysis/context-builder.ts:190–225,245–271`）。本例两个集合都覆盖了整个 parse，故这两个 ID **在每个集合里至少各出现一次**。这不要求知道排列，也不把六次引用同一块算六次。D52 已计的是反馈 `previousCandidate` 中的 ID，索引 `id` 与正文 `blockId` 仍按空串算，是提示的另外两个位置。

独立复算：全九槽的 `(Lmin,Wmin,dmin,smin)=(7318,7878,535,15200)`。`[7322,7878]` 的和为 15,200、转义增量 543，能过草案四项。只把必有 ID 放回原上下文，`body≥7878+2×(36+36)=8022`，两份各留 2,048，至少 **20,140**。再仅取每块最长的一条已接纳引文，本例分别 88、69 个无须转义的 ASCII 字节；只有源块实际含这段引文才会接纳（`validation-report.ts:558–561`，事务/历史亦用该绑定）。全选时正文必含它们，故 `body≥8179`、两份至少 **20,454**；不要求 preview 含整段引文，不把不同引文相加。设首笔已知 45,684、剩 19,852，原 fixture 每百万费率均为 1、contextWindow 32,768，其他维度不妨碍小值通过；Host 不可能为这个结果的真实提示授予该修复。**原首笔实际是 100 tokens**；这不是新收据或一次实测准入。

**最小修订：**将 `contextShape`、绑定引用及字段的保证出现位置一并输入现有长度投影；分别核索引和正文的覆盖，按不同块使用已知 ID 和可证文本长度，不还原私有全文。`S<T` 或 `T>24` 时不可凭“有引用”就认定它属于相应子集；工具补证仍合法。缺结果的失败只用已有证据。验收保留全覆盖的紧界反例、部分覆盖/工具补证及有真实余量的正例。19,852 仍是较松的必要下界，不是否定 D52 的加法，也不把提高后的下界当成授权。

**R35-02 · P2｜首次正常交付后，不能再向模型对象索取“本笔返回的候选”。** 新稿 `:9–10,18–25,45–58,123–125` 明确了收据的取样点，却只在外层验证处说“用同一安全快照”。两层之间有结算、封存和控制权交还。原 wrapper 在 `tools/analysis/collect-analysis-evidence.mjs:382–402` 多次取 `r.candidate` 后仍交回 `r`；Host 在 `orchestrator-v2.ts:294–310` 才从 `response.candidate` 取值，`validation-report.ts:450–472` 的快照只保护这次读取。以一次可信正常交付为界：观察器此时看到文档绑定错误的安全候选 A；在外层验证前，原持有者把它改为绑定正确且其余规则均满足的 B，无第二次交付。若快照在交付时则 G02/fatal、无 Run；若只保留引用则可把 B 当返回值并发布。两者的合成收据、结算和关窗种类完全可以相同。反向改动也不应抹去真实交付。此例指 **Host 观察到交付之后** 的修改，不要求读取尚未到达观察器的 Promise 历史。

还有一个可在文件端判定的区别：D47 `case-expiry` 第二笔三个 `candidate-{diagnostics,numeric-diagnostics,classification-reasons}.json` 的内容都是 JSON `null`；`label-reason` 正常返回的对应件则是带 `status=unavailable, reason=shape_invalid` 的对象。后者表示 **观察器运行了但不能给出诊断**，并非没有观察，也不是 Host 的 G01。若未调用笔保留后者，即使 event/phase/notice 都空，仍与这一生产路径矛盾；这些原件不是模型回调或 ValidationReport。见 `collect-analysis-evidence.mjs:272–287,391–402,459–480`。

**最小修订：**在胜出的 `inner_return` 观察处，对适用的返回信封和候选取一次有界、无 getter/proxy 副作用的 Host 私有内存副本，或留下该阶段的有限取样拒因；不冻结调用方对象、不新增正文落盘。所有后续诊断/域校验只用该副本；真正进入域验证后才形成报告，不能预先宣告 fatal，候选或 sink 故障不抹掉可信费用。`uninvoked/forced/inner_throw` 没有本笔自然返回候选，拒声称**检查了该返回候选**的材料；允许格式规定的空件和有独立来源的 guard/尾错。若 W2 不使用旧的三类诊断，则明确不接纳它们作当笔观察，不改 v1/C6。

**R35-03 · P2｜同一修复候选不能从已判局部错误变为绑定/冻结 fatal。** 新稿 `:45,53–58,118,123` 把 fatal 单笔的报告、费用、摘要及末笔位置区分开了，但旧的“同候选同裁决”检查原先只在 nonfatal 成功路径。例：D47 `label-reason` 首报告 `partial`、唯一目标 `s6.c0`、规则 N03；在同一 Run、同一受信上下文/规则内，第二笔若及时正常返回 **相同的规范候选**，文档/parse/scope 与所有非目标槽未变。若执行验证，局部裁决须与首笔一致（换 `attemptId`，不是沿用报告摘要）。不能如实写出同一非空 `candidateDigest`、第二笔 `fatal/R01/ANALYSIS_INPUT_CHANGED`。同理，原来已过绑定和 scope 的该值，不能突然触发 G02/G03。仅核第二份 fatal 的规则/阶段/全局路径、零接纳、首因和各自摘要，会把不可产生的失败报告当成如实可读；根标 failed、零 Run 不构成解释。

依据：`validation-report.ts:331–356,464–499`，`repair-feedback.ts:123–165`，`orchestrator-v2.ts:312–349`；旧 `verify-contract-evaluation.mjs:417–438` 与 `tests/analysis/m1-report-admission.test.ts:3084–3148,3189–3205` 已有确定性对照，但不覆盖新失败路由。**最小修订：**对同一已绑定上下文且已裁决的两笔，先核可证的跨笔关系，再分失败可读/成功。首笔可修且两非空候选摘要相同，不能在次笔登记上述 fatal；有两份报告时按忽略 `attemptId` 的原同裁决谓词比。真实改变受保护项造成 R01、真的错绑造成 G02/G03，都应可读且不选中；不要求真实 R01 必须保持原布局。G01/G04 在摘要前拒，null 不作相等候选的证据。缺附件不补值，仅凭不同 digest 也不能声称知道哪个私有字段变了。

**R35-04 · P2｜有结算不代表在其后还有时间启动域验证。** 新稿 `:19–25,49,58,64–68,122–125` 已正确保留“自然交付先于截止，但 Host 结算时刚好到期”的已知费用。尚须将**财务终止的时刻**与文件所声称的**后续域裁决**相连。现有 record 的 `endedAtMs` 在 `AttemptLedger.finish/fail` 采样（`attempt-ledger.ts:802–809,848–863`），并非最终写报告的时间；Host 在财务返回之后再 `active()`，通过后才调用 `validateCandidateV2`（`orchestrator-v2.ts:294–311`）。按稿内非递减时钟，`E=45378, sealAt=45377, endedAtMs=45378`，可信收据可结一次，随后任何验证入口检查都已不能 `<E`。此时再宣称本笔有 G02/fatal 报告，即使 `z=1,c=0`、收据和摘要完整、根失败，也与 Host 顺序矛盾。不能因为“失败可到期后封存”而接纳这个阶段。反之，财务及验证入口均早于 E、稍后封存或业务失败超过 E，不应被这条判定拒绝。

**最小修订：**固定 `endedAtMs` 的采样含义；若沿现有财务终止语义，已发生的域裁决必有 `endedAtMs<E`，不对单纯 known、整 case 结束或文件封存一刀切。若要另取时刻，须写清哪个事实可供只读端验证，不能从最终文件时间倒推。另用同一对时钟核 `close.activityCause` 自身：例如本例 `D=60000`，在 45378 可因 case 到期，不能声称当刻批次已过期；取消可更早，同时到期仍按所属 guard 的原优先级。区分关窗原因、域首因和后来才到的操作错误，均不重开原窗、不退款。

### 复核结果及交接范围

- **R34-01/02：原例已处理。** H 是最终绑定那本账的相对预算构造采样，不是 `AnalysisService` 只为取得 policy 所建的临时对象或后续登记 K。`H=378` 时，`K=378/1378` 都只到 45378；临近批次的 `P=59000,H=59100` 则取 D。未绑定、已建空账、已授未调用分开；`z=0` 不得有本笔模型回调，Host 取消/时间诊断另列。已调用但无通知的普通断流仍可保留合格前笔 partial。case 仍活动时收到旧笔迟到回调，不回写旧 `w`；只有原笔索引也不能倒推回调一定早于续授。
- **R34-03：原例已处理。** G01/G04 摘要前拒、G02/G03 摘要后拒和修复 R01 不再跌入非 fatal 发布 matcher；新 `candidate=fatal` 只在 Ledger3。真实已知费用保留、不能续授/回退/发布，封存缺报告是缺证而非没验证。只持 Ledger 不声称看过报告正文。R35-02/03/04 分别处理“交付了哪个值、同值能否有另一裁决、此时是否还能开始验证”。
- **R34-04/05/N1：原例已处理。** 独立用同一模板、引导、绑定、原槽及 UTF-8 信封复算：仅布局四项 `(5646,6155,469,11820)`；加六 claim 为 `(7182,7739,529,14928)`；再加三 label 为 `(7318,7878,535,15200)`。nullable 元数据反例成立，477 不再是通用下界；`[5646,6155]`、`[6500,6513]` 和全九槽的 `[6500,6990]` 均会被相应约束拒。只核本 Run accepted 的模型来源，人工/继承不算。复核同块六处页/质量一致、两个 case 的合法 overview；重复块可有不同引文，不强加 `S≥不同引用数`。真正的页、坐标与文本仍须带源复验。
- 八格 `w` 不增宽，`"fatal"` 的 JSON 为 7 B，小于原最宽 10 B；D49–D51 的静态 Ledger 三笔载体 **4,953 B 含 LF**、两笔结果例 **14,172 B**、旧满界同形换算 **≤49,122 B** 不因这个枚举增加。仍验实际编码、深度/节点，DB 紧凑无 LF 与文件含 LF 的哈希分开。不扩大 8,192/24,576/49,152 B 及观察/事件上界。W2 仅显式 `contract_fixture / synthetic-direct-submit-final-2`；旧 v1、C6、Ledger1/2、Result1/2、Eval2、cache 非 force 错版不隐式重跑与历史读取保留。合成收据不证明 SDK 终态、OS 退出、真实费用或系统凭据。
- §47 原两份 command 及 Vitest JSON 的断言分别 **1,360/1,360** 和 **176/176**，退出 0、无 fail/skip/todo；十组自有控制，单文件 133,926 ms 不是正式 B09 的 300,000 ms 实测。§52 没有业务 RED/GREEN。全源及严格整源 A 的 B01–B09 九叶 `not_run`，正式计数/退出 `null`、0 正式工件。FIX-2 `review`，父 B09 `blocked / needs_evidence`，G-B/G-F/G-R `not_started`。M1、FIX-1 §50 两协议（ACK 非 settled，欲第 3 请求须在 fetch 前阻止）、SDK-R 三项、S1–S7、适用包和外证、F09/F11、F10 新 D2 均未由此获得验收；未启用 F07/F08 替代严格 A。
- 未见新的平台/历史/备份/凭据/网络实现。历史卡仍按标题、发表时间、作者、第一署名单位显示或标缺，不以导入日期冒充发表时间（`library/history-query.ts:198–230`、`library/metadata.ts:167–206`）。按 PDF hash、版本、parse、块、页及不可变修订核对，不从多个引用拼出数值/单位/条件，不用当前人工头、分类或 notes 重建旧 Run，历史打开不调模型（`storage/database.ts:772–891`）。备份仍须一致 SQLite 快照、先保护 GC/固定对象、manifest 最后提交、恢复到新目录；DOI 公网固定已验地址、TLS 和逐跳校验不等同用户内网备份的信任边界。本次均无运行证明。ADR003→002 允许 B02/B13/G-B 使用开发机真实随包报告，包内 runtime、单独授权的系统凭据跨进程读和只清理自建条目不免；干净无预装 Node 的 Windows VM/小范围分发在 V01/V02。macOS/Debian 原生延期不免实现与独审，签名条件与三端 Actions Release 到发行阶段核，构建不是功能通过或发布授权。

**交回原实现会话。** 请将四组条件与合法对照补入同一张判定表，列清 Host 在何时采样、哪条矛盾单凭账可判、哪条需要绑定附件；无需新增私有正文或修改原 D52 数字。设计复核后再由原实现会话从实际离线 Host/collector/verifier 与自有库取业务 RED、统一修订、同版回归和独立读回，提交同一新 source/build 独审。不恢复同类分支补丁或 F06 扩面，不改任务/Gate、不续授权。本次只读文件、做内存哈希和编码算式并追加本报告，未运行产品测试、构建、collector/verifier 或工件脚本，未开库、联网或使用凭据。追加前 R1–R34 **651,296 B / `8f9d165aa7fb0d1535e8990f8c52c60a05e116cf1a23a6579aff0f54f910479f`** 保留。

## R36 — FIX-2 §53：R35 后的共享契约与 D53 静态证据独审（2026-11-20 UTC）

**§53 设计稿 `changes_requested`（4 P2、1 P3）。** R35 四个原例均有明确答复；D53 的 20,454 tokens 算式成立，但同一份首笔报告已经排除了它采用的部分最短字段。即使不读被拒正文，Host 与文件入口仍可能对修复授予作不同判断。另外，关窗记录、续笔授予和跨笔裁决都有不必等附件齐全就能识别的矛盾。这些是对判定表的静态反例，不是实测的超支、错误发布或数据库事故。**产品代码仍以 R30 对 §47 的 `changes_requested` 为准。**

### 对象、身份及实际差异

- 按 ADR003→002、`AGENTS.md`、[轮次 §53](../rounds/B09-FIX-2.md#L726)、[current](../rounds/B09-FIX-2-current.md)、`status.json` 的 `rounds.B09.repairRound.r30StopContract` 与[停止规则](../../plans/2026-11-20-b09-r29-cross-layer-acceptance.md)定位。只审[§53 新稿](../../design/b09-fix-2/r35-shared-contract.md) **55,780 B / SHA-256 `52d72555117f0b14ef8f6b795d61e39323e119165df4c0ea8d27b32fee8fb916`** 和 [D53](../../../artifacts/B09/B09-FIX-2/20261120T155205Z-r35-contract-revision/)；FIX-2 计划、执行修订、设计、ADR012/013/014 及冻结实现只作对照。沿用写 R30–R35 的独立审查会话，未参与 §53 的设计、实现或登记，未切换模型、创建 Agent 或委派。宿主可见 `PI_PROVIDER=openai-codex`、`PI_MODEL=gpt-6.2-astra`、`PI_SESSION_ID=01a1f735-18f3-774a-92c3-fcf0a825666f`；这些标签不认证后台身份。
- 实际 HEAD `419323634caa5a0141882bf9567b378fd05209ee`，`main` 比本地 `origin/main` ahead 1；index 空，29 个 tracked 修改、338 个未跟踪文件。路径状态 NUL 流 SHA-256 `9830fa37c85dc9734eb8c3d03915795992fe59d42e7566980f6379df8ba5b61c`；仅去掉新稿就还原 §52 的 `0d722713…`。直接读了未跟踪新稿，与 §52 原稿 no-index 比对为增 46、删 24 行；不是从 tracked diff 猜新稿内容。§47 的 13 个增量源/测试本已未跟踪；`services/host/dist/build-manifest.json` 是 ignored 构建收据。排除 PowerShell/`.env` 类路径的实际 HEAD 二进制 diff **1,615,289 B / `a3e8e6b99105f4d538b1b7b3c11cc4aec542594ef6a14aeb84473d24e4ec1f69`**，相对 §47 仅 `docs/harness/status.json` 块变化；再去 status 为 `868227f2acf3e76b9c0718a56506302c7bdfc9c813b7acd2b17cdaf76a4effdd`。以 HEAD 和 §47 hunk 还原 JSON，`repairRound` 外相同；16 项任务依赖/状态与 §47、D53 入场及 current 相符。轮次仅追加 8 行/2,052 B，旧前缀匹配。
- 核 D53 四份目标文档和六个 ignored 工件。`entry.json` / `post-sync-checks.json` 分别为 `2c5effb3fa8b7053bc62f5c1a5226b33c26c9801926421578ae397f45c8cfe3f` / `79d244b796f500cc34b1e0212761c95021f3cb7abc5a9c9258af343f62a89331`；`design-static-check.mjs` / `.json` 为 `1c749e24378145e97e1290418bddc2e2d5539c2ddcbeb679c294e96449ea5e18` / `68f7b9e5faf32b52c9b105e3be34812f8387a4d3a8dc51abd9ae622ce14db1a2`，stderr 空。核新稿、轮次、current、status 的原字节及收束清单，不把 `check-sync.mjs` 的自述当产品验证。登记 Node 24.22.2、exit 0 属实施方静态算式；本审查没有执行这些脚本。
- 独立枚举并哈希 294 份源，与构建及冻结清单一致；核 1,654 个编译输入、157 个输出、303 份物理前像、845/673 个冻结工件、D48–D52 的 3/6/6/9/6 件及 D49–D53 的 8/17/11/11/13 项静态输入。§47 source `58a0a82bfd9f00093d3ed2e23365d289fb399c3a152bbb7d7b5c7ce2b92b3972` / build receipt `2549c1d588d568a2d750e97605c126b79b41bc690964e00b18cf0d58b764ba88` 未变。机器登记的代码独审是 R30，设计独审是 R35 对 §52、`appliesToRevisedContract=false`；本审查不改登记。

### 发现、合法对照与最小修订

**R36-01 · P2｜修复预算：已绑定规则和 overview 预览还能证明必有字节。** 新稿 `:92–105`；D53 `design-static-check.mjs:89–106,121–126` 延用 D52 `design-static-check.mjs` 的 `makeCandidate` 与空预览。D47 `label-reason/conference-review` 的首报告完整且仅以 N03 拒 `s6.c0` 的第 0 个 number。`numberRules` 在没有同块引用时直接返回 N01；若 `unit=null`，任何该块的引用都通过 unit 条件，不会产 N03（`packages/contracts/src/analysis-contract.mjs:426–455`，`services/host/src/analysis/validation-report.ts:558–588`）。所以**原目标 claim 至少有一条同块引用，且该 number 的原单位是非空字符串**。无需知道 ID、引文、单位的值，也不用把修后的 target 值带回首稿。

D53 对全九槽加已证块的四项下界 `(Lmin,Wmin,dmin,smin)=(7619,8179,535,15802)` 可以复算。`[raw,body]=[7623,8179]` 的和为 15,802、额外转义为 543，能过这四条。以最短形状计，一条引用相对 `[]` 至少多 27 个 raw 字节、35 个外信封字节；单位从可取的 `null` 限定为非空串，使外信封下界再增 1。只凭 N03，`body≥8215`，两份各留 2,048，至少 **20,526 tokens**，不是 20,454。

同例还有**另一个位置**：`T=S=7`，两个已知块都在 overview 索引里，`preview=clip(block.text,160)`（`context-builder.ts:108–121,211–219`）。不是说预览含该引文，而是能证明预览的**长度**：未裁时不会因移除尾部孤立 high surrogate 而删掉已证的 88/69 个 ASCII 引文字节；若裁过，最后一次从 `160+d` 字节删至多 `ceil(d/4)` 个 UTF-16 单元，每单元至多减少 3 个 UTF-8 字节，故余量至少 158 B，再移除末尾 high surrogate 仍至少 155 B。因而两个预览至少贡献 88+69 B；这是索引 `preview`，不是重复收费已算的 `evidence.text`。仅计预览为 `body≥8336`；与 N03 的独立位置合计 **`body≥8372`，两份至少 20,840 tokens**。这些仍是必要下界，不是准确提示长度或账单。

**判别及最小修订：**条件性设首笔已知 45,082、余 20,454，原费率每百万 1、contextWindow 32,768，所列测量按现表可过预算；Host 连上述必要预留都不能满足。实物首笔是 **100** tokens，不是 45,082。让同一长度投影消费已绑定规则所蕴含的最小形状，以及按 scope/成员关系能证明的预览长度；不记正文、不推预览内容、不把多条引用相加，不套用到按分隔符取首段的 detail。保留 N01 无同块引用、部分覆盖不能指定成员、材料缺失及有真实余量的对照。

**R36-02 · P2｜即使没有附件，八格窗口也能排除两类不可能的终态。** 新稿 `:10,19–23,30,53,135–149`。其一，胜出的 `inner_return` 必检查返回收据：无显式通知时，是安全返回 `p=2` 或不安全/缺必需收据 `p=4`；已有显式通知则保留 `p=1/3` 并比较。故 `z=1,p=0` 不能解释成“合法未通知前缀”。特别是首份显式通知不安全 `p=3`，其后正常返回时已经发生不能安全比较的竞争，不能仍为 `c=0`。这不要求去读迟到对象。

其二，若本笔声称**已经域裁决**，Host 已通过通知时刻的 W2 profile。首安全通知留在账上的 `e` 至少容得下 start、settled 和每个工具的一对 start/end；同笔 known 收据贡献的 `requests≥2`、`toolCalls≥1`，故 `e≥2+2×knownUsage.toolCalls`。例如按时正常返回、已知 2 请求/1 工具、`e=3,c=f=0` 不能同时有 `accepted`，也不能有声称进入验证的 G02/fatal。`tools/analysis/collect-analysis-evidence.mjs:99–128,151–181` 要求完整配对，不可能用三条事件完成这一轨迹。**最小修订：**把 `z/p/c` 的可达组合及由 `e` 和 known 用量可直接否定的 profile 条件前移到 Ledger3/Result3 共享入口，不只在 Eval3 收齐 notice/events 时检查，也不以自报的无故障位作证明。足够的 `e` 仍不能证明顺序正确；纯协议错可结可信费用一次，无域裁决/选中。`z=2,p=0` 普通断流、`z=3,p=0` 强制收束以及已调用但未通知时有真实前缀，仍分别按原规则读。

**R36-03 · P2｜只要第二笔 grant 已存在，首笔就必须具备续授资格，不论第二笔有没有裁决。** 新稿 `:45,53–64,86,99,141–147`。`:64` 对持账读端给出的首笔 `rejected` 检查以“两笔均已裁决”为条件。取首笔本身合法 `inner_return / completed / known / accepted`，随后记录一个已授未调用、在 E 被 guard 拒的第二笔，`w` 全零、无第二份报告、全额预留，根失败且无 Result。第二笔单看像真的超时，但首笔 `checked.ok` 后 Host 已退出循环，根本不会生成修复反馈或进入第二次 `begin`（`orchestrator-v2.ts:208–211,352–392`；`validation-report.ts:308–328`）。即使两笔时序、四维余额都对，或首报告文件丢失，首笔已登记 `accepted` 就足以否定这次续授。

**最小修订：**用“第二个 grant 存在”触发对**前一笔**的检查，而非由后笔是否调用、结算、产报告或有 Run 触发。账上先要求前笔为按时自然返回、已知、无阻断的局部 `rejected` 且有相应摘要；有首报告再核非截断、确有可修目标并通过 `validationReportAllowsRepair`。仅凭 `rejected` 不认证可修，缺件不补证。D47 `case-expiry` 是合法对照：首笔确以 N03 局部拒绝、已知 2，次笔已授未调用并预留 2，可读但不发布。后来才到的旧笔回调也不能倒推次笔授予时已被阻断。

**R36-04 · P2｜跨笔报告有三种证据量，不是只有“两个摘要”或“两份原件齐”。** 新稿 `:48,62–64,99,141,145–146`；D53 `design-static-check.mjs:135–141`。同一冻结上下文和规则，若两个已裁决 record 有相同非空候选摘要，**任一份已绑定报告**加另一笔 ID 就能计算另一份应有的规范摘要。以 D47 首报告示算，原规范摘要 `72a480628c52a4646a4c34eb782257934fe090144156dc5479e168d9a85553c8`；只换成该次笔 `attemptId` 后为 `845c627a644b4bffd4bbf93aad156fdac2cf02fd11b0671023b3dbc81cf74915`。若两笔同候选、都记 `rejected` 和同一首因，但次笔账内报告摘要与推导值不符，哪怕次报告封存失败、没有 Result，也已经有反证。实物两笔候选**不同**，此等式不套在其实物次报告上。旧 `result-v2.ts:158–202` 已对选前笔的同候选回退做过这种单份报告核对；不应只在有该类 Result 时适用。

反方向，两份原件齐但候选摘要**不同**也有能核的事：首笔只拒 `s6.c0`，`s0.c0` 为已接纳非目标；若次笔为非截断、非 fatal 的已裁决修复，不能又把 `s0.c0` 列为 rejected。同上下文/规则且非目标原值不变，裁决不会翻转；若非目标原值或受保护布局确已改变，Host 给的是 R01/fatal，而非这份普通局部报告。见 `repair-feedback.ts:123–165`、`orchestrator-v2.ts:312–349`、原成功文件检查 `verify-contract-evaluation.mjs:417–438`。这不是从不同 hash 猜哪个私有字段变了，而是比较两份报告已公开的槽。

**最小修订：**统一失败/成功入口：只有账时核可证的状态和首因；有一份已绑定原件且同非空候选时，换 ID 重算规范报告摘要；两份都有时，同候选核去 ID 后的全裁决，不同候选的非 fatal 修复核受保护布局及已经实际遍历的非目标槽。区分因截断而未遍历的后缀、真正改变 target、真实 R01/G02/G03 和摘要前 G01/G04。推导摘要相符不等于补回缺件，不写合成报告，不退款。

**R36-N1 · P3｜长度对的上界还在按任意 JS 字符串，而非本版 W2 提示检查。** 新稿 `:92–101`。两个受信模板及前后固定引导中的原始控制字符仅 LF；其余内容来自两段 `JSON.stringify`，控制字符和孤立 surrogate 已在内层转义。再套 `{prompt}` 时，引号、反斜杠和 LF 最多每个原字节变 2 B，故本版必有 `body≤2×raw+13`。`[8000,16014]` 过所列四个下界和 `6×raw+13`，却超过 16,013；与真实余量无关。这个方向是虚高测量，**不单凭它断言少预留或超支**。建议按实际绑定模板和编码形式取上界；合法含引号、反斜杠、换行及 Unicode 的测量仍应以实际编码通过，不将本版系数当任意字符串或未来模板的性质。

### 原例复核、保留范围与交接

- R35-01 原例：两个 36 B 块 ID 的上下文位置和每块一条可证引文确已分别计数，两份预留从 19,852 到 20,140 再到 20,454；部分覆盖按 `max(0,m+N−T)`，不能从工具引用推定特定初选成员。R35-02 原例：胜出的自然交付观察处取一次有界私有候选副本或有限拒因，之后不重读调用方对象；候选拒因不污染独立可信收据。旧三份诊断 JSON `null` 和 `unavailable/shape_invalid` 非空对象不再混为一谈。W2 承诺的行为尚无实现/业务 RED；不得由 D53 推断真实执行过快照或终止过 worker。
- R35-03 原例：同一非空候选已裁决两次，不得从局部拒绝变成 fatal 或 accepted；两份齐时忽略 `attemptId` 核同裁决。R35-04 原例：`E=45378, sealAt=45377, endedAtMs=45378` 可结可信费用但不能再启动域验证；若财务及验证入口都早于 E，之后才封存不抹掉既有裁决。自然关窗不回填后来原因；调用前与已调用强制 guard 在 `R=D` 的优先级有别，文件时间不能证明外部取消发生。上述答复只适用于原反例，不关闭 R30 产品项。
- 未改变版本/cache/历史边界：W2 仅显式离线 `contract_fixture / synthetic-direct-submit-final-2`，不与 C6 同开，不以旧版缓存隐式触发收费重跑。Ledger1/2、Result1/2、Eval2、C6 及 provider-live 旧义保留。D53 未增八格宽度；三笔账 **4,953 B 含 LF** 是尺寸载体，不授权第三笔；两笔结果例 **14,172 B**、旧满界同形换算 **≤49,122 B**，不是 Eval3 根上界。仍核实际编码、深度/节点、8,192/24,576/49,152 B 硬界，文件原字节含 LF 与 DB 紧凑无 LF 分别核。`storage_validated` 不是成功文件准入，合成收据不证明 SDK、OS 退出、实际账单或系统凭据。
- §47 旧两份 command 为 **1,360/1,360 + 176/176**，exit 0、无失败、跳过或 todo；133,926 ms/十组是旧范围，非 §53 复跑或正式 B09 时限实测。全源及严格 A 的 B01–B09 九叶 `not_run`，正式计数/退出 `null`、0 正式工件。FIX-2 `review`，父 B09 `blocked / needs_evidence`，G-B/G-F/G-R `not_started`。M1、S1–S7、FIX-1 §50 两协议（ACK 非 settled，欲第 3 请求须在 fetch 前阻止）、SDK-R 的 connection deadline / managed limits / catalog、适用包/实证、F09/F11 及 F10 新 D2 仍欠；不激活 F07/F08 复用或恢复旧授权。
- 没有新增平台、历史、SQL、备份、密钥或网络实现。历史卡按标题、发表时间、作者、第一署名单位显示或标缺，不以导入日代发表日；事实按 PDF hash、版本、parse、块、页和解析坐标绑定，不能跨引文拼数值/单位/条件，旧 Run 不从当前人工头、分类或 notes 重写，打开历史不调模型。备份仍须一致 SQLite 快照、先保护 GC 和固定对象、manifest 最后提交、恢复到新目录；DOI 公网固定已验地址、TLS 与逐跳限制不等于内网备份信任域。ADR003→002：开发机真实随包报告可用于 B02/B13/G-B，包内 runtime、单独授权系统凭据跨进程读与只清理自建条目不免；干净无预装 Node 的 Windows VM/小范围分发移至 V01/V02。macOS/Debian 原生延期不免实现/独审；发行签名条件和三端 Actions Release 到发行阶段核。以上无新增实测，构建不代表功能通过或发布授权。

**交回原实现会话。** 请只修订同一张 W2 判定表，明确 Host 在何时判定、账本单独能拒什么、有一份/两份绑定原件各多知道什么。不要用更多公开样本冒充私人提示、把下界通过当授权，或用 `B09_EVAL_CASE_INCOMPLETE` 覆盖已证矛盾。契约检查点后再以实际离线 Host/collector/verifier 和自有临时库取业务 RED、统一修订、同版回归及独立读回，交新 source/build 集中独审。停止规则仍在，不重做 §47/F02，不恢复同类分支补丁、F06 或 Gate。本次未执行产品测试、构建、collector/verifier 或工件脚本，未开库、联网或使用凭据；仅追加本报告。R1–R35 前缀 **668,090 B / `84793c0ac831e77bbaa1acce01af02236e3164fcd146862693bc006a8c03e4c8`** 保留。

## R37 — FIX-2 §54：R36 后的共享契约与 D54 静态证据独审（2026-11-21 UTC）

**§54 设计稿 `changes_requested`（5 P2、1 P3）。** R36 的五个原例均有答复，D54 的 **20,880 tokens** 算式也成立；但同一份材料和受信解析格式已能证明两份预留至少要 **21,750 tokens**。另外，有些不可能的窗口、续授、报告及身份，不需要等附件收齐才可否定。下文是对共享判定表的静态反例，不是发现实际超支、错发 Run 或损库。**§47 产品代码的独审仍是 R30 `changes_requested`；本轮没有产品复审或 FIX-1 §50 SDK 实验。**

### 审查对象与入场核验

- 按 ADR003→002、`AGENTS.md`、[轮次 §54](../rounds/B09-FIX-2.md#L734)、[current](../rounds/B09-FIX-2-current.md)、`status.rounds.B09.repairRound.r30StopContract` 及[停止规则](../../plans/2026-11-20-b09-r29-cross-layer-acceptance.md)定位，只审[§54 新稿](../../design/b09-fix-2/r36-shared-contract.md)和 [D54](../../../artifacts/B09/B09-FIX-2/20261120T184557Z-r36-contract-revision/)。沿用写 R30–R36 的独立审查会话，未参与 §54 起草、实现或登记；没有切换模型、创建 Agent 或委派。宿主 shell 可见 `PI_PROVIDER=openai-codex`、`PI_MODEL=gpt-6.2-astra`、`PI_SESSION_ID=01a1f735-18f3-774a-92c3-fcf0a825666f`，不据此认证后台身份。
- 实际 HEAD `419323634caa5a0141882bf9567b378fd05209ee`，`main` 比本地 `origin/main` ahead 1；index 空，29 个 tracked 修改、339 个未跟踪文件。Git 路径状态 NUL 流 SHA-256 `74ea9b8fca735bf22fdc2e991cb3a933336c37b7ef3e798ae38d398bdf238a9a`；去掉本版新稿即还原 §53 的 `9830fa37c85dc9734eb8c3d03915795992fe59d42e7566980f6379df8ba5b61c`。排除 PowerShell/`.env` 类路径的实际 HEAD 二进制 diff **1,615,410 B / `b141d53cf79d98a32f07a802df19309f64a63295a8584b1df48f7c65c5768617`**，`diff --check` 无输出。与 §47 已封 diff 逐块比，仅 `docs/harness/status.json` 块变化；排除 status 的 SHA-256 仍为 `868227f2acf3e76b9c0718a56506302c7bdfc9c813b7acd2b17cdaf76a4effdd`。§47 的 13 个增量源/测试是原有未跟踪文件，ignored 的 `services/host/dist/build-manifest.json` 不是新增源码。
- 实读未跟踪新稿 **65,167 B / `45fb6b0ba6d6c3843f4b1bfc0561e0b4cb75a52fa3caaffe1c5690ef9700fe5e`**；相对 §53 原稿（55,780 B / `52d72555117f0b14ef8f6b795d61e39323e119165df4c0ea8d27b32fee8fb916`）的 no-index diff 增 58、删 20 行。另三份文档的实物 SHA-256：轮次 `ecd6a6c6e1d96eb9ace88a714fb492df49b07b44f644692115a889886808c6f0`，current `8f98c81051a6080c4648f43f7d134284e0ec4653b858d989ede4f0486d01da56`，status `f5fe77427f875faa38eada0f16f41d8b555cd3cc0ced0cb23238af0769aa1d44`；四份均与 D54 post 相符。轮次仅追加 8 行 / 2,389 B，前缀匹配。用 HEAD 与 §47 hunk 还原对比，status 在 `repairRound` 外未变；16 项任务依赖/状态与 §47、D54 entry/post 和 current 一致。入场机器登记是 **R30 对 §47 代码、R36 对 §53 草案**，后者 `appliesToRevisedContract=false`，不是本次 R37 结论。
- D54 六个文件均为 ignored 实物。`entry.json` / `post-sync-checks.json` 为 `833a2ec84a4c8ddaf2ec689aa3b71d2fed6b75ed87029e540a8c5c745c7f0301` / `f7a4d2dc50266d9a6680ea5481afd615159ce9aa56eb245cf7e3d847426eab86`；`design-static-check.mjs` / `.json` 为 `6c748c2f7d1b904b57662bbbeeb7fbad0a4ae97cf0b2aa6082134a23c1cdc9b9` / `d2e2e5a915a6ba321cc8168f966bf999e092126ece9239332899cb6d5704d086`，`.stderr` 为 0 B；`check-sync.mjs` 为 `7b471c86b0ae153ce63aa8f3c572c095b34d6ddaffbd0689b6b3735e96eab89a`。登记 Node 24.22.2 / exit 0 仅属提交方的静态算式。审查者没有执行这些脚本。
- 独立枚举并比对 294 个源文件，核 1,654 个编译输入、157 个输出、303 份物理前像、845/673 个冻结工件；D48–D53 的 3/6/6/9/6/6 件、D49–D54 的 8/17/11/11/13/15 项输入哈希匹配。§47 产品 source `58a0a82bfd9f00093d3ed2e23365d289fb399c3a152bbb7d7b5c7ce2b92b3972` / build receipt `2549c1d588d568a2d750e97605c126b79b41bc690964e00b18cf0d58b764ba88` 不变。以下行号的“新稿”均指 `docs/design/b09-fix-2/r36-shared-contract.md`。

### 发现与最小修订

**R37-01 · P2｜修复预留把真实解析块当作可用空 ID、空正文的普通 JSON 字符串。** 新稿 `:103–112,124–132`；D54 `design-static-check.mjs:32–59,76–89` 沿用 D53 的已知块增量和 D52 的空外壳。W2/M1 的输入不是任意调用方传给 context builder 的对象：`tools/analysis/collect-contract-evaluation.mjs:274–297` 实际导入、解析并从库取源；`services/host/src/analysis/source.ts:15–26`、`services/host/src/storage/database.ts:316–370` 校验同 parse 的块。`packages/contracts/schema/evidence-block.schema.json:27–30,68–73` 约束块 ID 为 36 个 ASCII 字节，且文本非空；`services/host/src/storage/parsing-contracts.ts:113–116` 还拒全空白，`services/host/src/parsing/artifacts.ts:76–85,102–113` 的 producer 写同形 ID。`context-builder.ts:211–219,245–271` 将每个索引 ID、每个入选 ID 和其全文写在各自位置。即使某个 ID 从未在 Run 里公开，仍知道它占多少字节。

以 D47 `label-reason/conference-review` 的绑定结构在内存复算（不构造实际私人提示）。`T=S=7`，两个已证块的 ID/同块最长引文 88、69 B 以及两处 overview 预览在 D54 已收费；余下 **5 个 index ID + 5 个 evidence ID** 比 `""` 至少多 `10×36=360 B`，五个尚未计正文的入选块各至少再多 1 B。另在 `previousCandidate`，首笔非 fatal 且唯一 N03：全局归属检查早于局部裁决（`validation-report.ts:464–505,558–581`），所以该 number 的 `evidenceBlockId` 和至少一条同块引用的 `blockId` 都必须是该 parse 的块 ID。即使是同一个 ID，**两个字段**原先各仅按 1 B 计，各至少再多 35 B。不推它等于任一已公开 ID，不借修后 target 的值。

D54 的 `(Lmin,Wmin,dmin,smin)=(7822,8392,545,16216)` 复算相符。仅加上述三个互不重叠的增量 `360+5+70=435`，已可得保守界 **`(8257,8827,545,17086)`**。`[raw,body]=[7824,8392]` 的和 16,216、额外转义 555，能过 D54 四界；两请求各留 2,048 时，D54 算 20,880，实际连此必要界都要 **`2×(8827+2048)=21,750 tokens`**。判别条件：静态设首笔 44,656、总额 65,536、余 20,880；费率每百万 1、contextWindow 32,768，不是金额或单请求 context 先挡住。实物首笔仅 **100**，既非 44,656，也没有实测超支。

**最小修订：**先按绑定 producer 的块格式为所有保证存在的位置计基数和最短字节，再用已知 ID、引文、页及规则仅替换差额；候选先区分通过归属检查的非 fatal 与未到该阶段的输入。`S<T` 不推特定成员，缺绑定不猜数量，不为未知预览多收费。保留真实宽裕 grant 和只有 transport 类型、不能证明来自该 parse 的对照。不提限、不新增原始内容，不把下界通过当作授权。

**R37-02 · P2｜`k` 不只是单笔的 0..128：它受通知切点和全 case 的同一批保留槽约束。** 新稿 `:9–12,163–176,182–188`；D54 `design-static-check.mjs:113–119` 只分别检查 `z/p/c` 和 event 数 `e`。首笔若 `w=[1,1,1,0,4,2,0,0]`，可配足两请求、一工具、无竞争及按时结算；但 `p=2` 表示返回即首通知也即关窗，`k=0` 表示整个窗口没有保留 phase，`f=0` 又排除截断/拒绝。合规的一个 `fetch-start` 不可能同时计入 `n=1`。即使没有 phase 原件，**账本自己的声明已矛盾**；这不是用空附件推断零派发。另一个只持账的例子：同一 case 两笔各报 `k=65`；两截面至少用了 130 个互不相借的保留槽，超过 128。即使截断，已经保留的两份前缀也不能凭空多出槽。冻结 collector 的 `capturedCasePhases` 在建本 case wrapper 时初始化，续笔不重置（`tools/analysis/collect-analysis-evidence.mjs:227,363–370`）。

**最小修订：**在 Ledger3 及其 Result3/Eval3 读端核 `Σk≤128`；首通知来自返回且 phase 完整、无拒时核 `n≤k`，有原件再按 origin、顺序及全窗重折叠。`k` 是保留数，不是总投递数；不对截断时未保留的观察套无损等式。`p=1` 可在显式通知后、关窗前才观察到合法 phase，此时 `k=0,n=1` 并非同一矛盾；`p=0` 合法网络前缀亦保留。`e` 是每笔 event 截面，不能拿来凑 case 的 phase 总量。此检查否定不相容的账，不据此重算财务或撤回交易。

**R37-03 · P2｜第二 grant 不只证明首笔可修，还证明当时至少能再预留两请求；未知末笔自己保留了这个额度。** 新稿 `:77,95–103,176–183` 对只有账的读端列了前笔裁决、窗口、已知费用和可修首因，却未把续笔最低请求数落在这一级。设首笔真实形状为按时 `completed/known/rejected`、2 对应的最小协议门槛已过，实际声明 **3 请求、1 工具**、局部可修；case cap 为 4。若次笔在 E 前已获 grant，后来未调用，`w` 全零、unknown，`reservation.requests=1`，两笔合计正好是 4，`reserved=原剩余` 也对，但 Host **绝不会授出这第二笔**。`repair-feedback.ts:72–108` 在 `begin` 前检查 `maxRequests≥minModelRequests=2`；`orchestrator-v2.ts:352–392` 才可能回到下一次 `begin`。不用读取提示或缺失的次报告来区分。

**最小修订：**对显式 W2 的任何第二个 grant，先核能从现有账证明的必要条件：unknown 次笔全预留的 `requests` 不得小于 2；在固定 W2 case cap 至多 4 时，按时已裁决的首笔至少用 2，且须留至少 2，故有续授的首笔只能用 2。能取得原 policy 时再核逐维精确余额、两份提示的 token/context/金额及当时失活条件。不要把最低**预留**误作次笔实际消费，亦不从不透明 policy hash 恢复余额。D47 `case-expiry` 首报告真 N03、首笔已知 2、末笔超时 unknown 预留 2，仍是可读不发布的对照；首笔用了 3 而**没有**第二 grant 也不因本条矛盾。

**R37-04 · P2｜“第一个未验证槽是 target”不足以证明此处可能溢出；报告还给出了产生 issue 的容量。** 新稿 `:65–73,114–124,183`；D54 `design-static-check.mjs:131–136` 对首笔仅拒 `s6.c0` 的布局，将次笔 `rejected=[]`、`unvalidated=[s6.c0,l0,l1,l2]` 记为拓扑 `ok:true`。作为“首槽是否 target”的局部算式没错，**不能当作这个布局的合法截断对照**。不同候选的非 fatal 修复要保持其余槽；它们在相同上下文下不贡献任何局部 issue。单个 claim 的证据最多 8、number 最多 12（Candidate2 schema `:134–140,154–160`）。V01/V05/V03/V04 各最多一次，V02 每个引用至多一次；每个 number 即使保守允许一次 N06，N01 单独早返，N05 与 N02/N03/N04 互斥，其余分支最多 4 条。因此这一 target 最多 `4+8+12×4=60` 条，连 **65** 条的截断触发点都到不了。见 `validation-report.ts:510–539,543–581`、`analysis-contract.mjs:426–455`。不能通过改非目标填足：那会走 R01/fatal，不是所称的普通裁决。

一份报告本身也有可证的规则限制。例如 `layout.labelDimensions[i]=venueType` 却以 `C01/rawValue` 拒该标签，无法由本版 Host 产生：三种枚举映射维度返回已知非空别名或字符串 `unknown`，只有 `disciplines/topics` 的自由文本归一化可能为空（`analysis-contract.mjs:267–317,487–502`、`validation-report.ts:608–624`）。`snapshotValidationReport` 的唯一槽/顺序检查与 `validationReportAllowsRepair` 的 domain/target 检查本身不区分这两种来源。这里不需要知道 rawValue。

**最小修订：**把绑定报告的规则、路径、重复次数和可遍历槽容量交给同一个 W2 验证谓词。单份先核本槽能否产生所报规则；两份齐且次笔非 fatal，再按首笔 target 的前缀容量判断次报告能否走到第 65 条。标签与 claim 分开，不把任一容量上界当充分条件。多 target 真达到截断时，允许之后未遍历的非目标后缀；恰 64 条不截断。保留自由文本空映射的真实 C01、只改 target、真正 R01/G02/G03 及摘要前拒绝；不复建被拒私有值或改旧 ValidationReport1 的历史解释。

**R37-05 · P2｜附件之间 ID 一一对应，不足以证明它是这本账的 grant。** 新稿 `:9,65–71,97,126,178–183`。ADR013 §5 及 `services/host/src/analysis/attempt-ledger.ts:658–665,1103–1117` 从 **本账 `parentRunId`＋连续 1-based index＋两个不同的固定域**确定 `attemptId`、`grantId`。旧成功 verifier 已重算（`tools/analysis/verify-contract-evaluation.mjs:335–345`）；旧通用 Ledger 检查连续序号/分别唯一（`packages/contracts/src/analysis-attempt-ledger.mjs:211–237`），并非同一谓词。只交换两笔的 `grantId`，仍各唯一，各自的引用也可能一致，收据、报告和逐笔金额都不必不同，却不是 Host 在这两个 index 所登记的 grant。失败无 Result、次笔未调用或只有历史内嵌账时照样可证，不能留给成功 verifier 最后才核。独立按 `context-builder.ts:366–384` 复算 D47 `label-reason` 两对均匹配；同一父 Run 下第一 grant 是 `d5997ade-2ca9-8d81-acbb-73abf95e151e`，第二是 `7247fb39-cc76-81a0-9722-9cc5a4f42d3d`，不能互换。

**最小修订：**将这两个有版本的派生式放进 W2 Ledger3 共同入口，Host 导出、Result3 事务/历史、Eval3 失败和成功同验；再用已核 ID 绑定测量、报告与附件。结果相符只证命名一致，不认证调用或授权。按同一原则明确新稿 `:182` 的收据比较：known 且已有两个非空摘要时，`receiptDigest≠noticeDigest` 已经是反证，不等两份字节都在；有一份规范原件可核它对应的摘要。两摘要相同仍不能补缺件，俱在须验原字节含 LF。D47 同笔 notice/domain 各 785 B、逐字节相同，不要求跨笔收据相等。只对新 W2 的首安全通知与已采信收据如此要求，不把旧 C6 或 unknown 诊断认证成领域收据。

**R37-N1 · P3｜编码上界仍把已知不会扩张的模板字节算作可扩张。** 新稿 `:125–126,132`，D54 `design-static-check.mjs:95–111`。本版 `W=13+L+esc`，`esc` 只数原提示中的引号、反斜杠、LF。对 manifest 绑定模板加两段固定引导独立度量：overview 为 `Lfixed=2765, escfixed=19`，detail 为 `2232,17`。其余内容最多逐字节扩一倍，单凭固定段就有 `W≤13+2L−(Lfixed−escfixed)`。例如 overview `[9000,15268]` 过新稿上界 18,013 和上述下界，却超过固定段允许的 **15,267 B**。这是可识别的虚高测量，不单凭它指称超支。建议将 `2L−C`（`C=W−13`）作为同一编码投影的另一个可加最小量，首先精确计固定段，其余仅取可证贡献；不硬编码样本或约束未来模板。真实含转义与 Unicode 的提示仍按实际编码。

### 原例、证据边界及交接

- **R36 原例逐项：**① 独立按实际两层 JSON、D47 首报告与九个非目标原槽算出 D54 的 body 下界 8,179 → 仅 N03 8,215／仅预览 8,336 → 两者 8,372 → 加无 V01 的域分支 8,392；分别对应两份 20,454／20,526／20,768／20,840／20,880。② 返回无显式通知不许 `z=1,p=0`，首显式不安全后正常返回必 `c=4`；2 请求/1 工具而 `e=3` 不得已裁决，`e=4` 不证明配对正确。③ 第二 grant 即查前笔、包括已授未调用，首笔 accepted 不可续授。④ 同一非空候选已裁决时，仅把 D47 首报告的 attemptId 换为次笔 ID，规范摘要为 `845c627a644b4bffd4bbf93aad156fdac2cf02fd11b0671023b3dbc81cf74915`；相符不恢复缺件，实际两候选不同，不以此否定实物。两份齐可核非目标槽不能翻转。⑤ 两个绑定模板、两段引导的原始 C0 只有 LF，`[8000,16014]` 超过 `2×8000+13`，R36-N1 的原例已答。答复原例不等于产品关闭。
- **四种判定分别保留：**真实失败可读，不等于财务可信、可发布 Run 或文件成功准入；缺件不补证，反证不降成 `B09_EVAL_CASE_INCOMPLETE`。W2 只限显式离线 `contract_fixture / synthetic-direct-submit-final-2`；不与 C6 同开，不由 IPC、旧版非 force cache 或缺字段激活。Result1/2、Ledger1/2、Eval2、provider-live 及 C6 保持旧义。无新字段宽度证明需要提限：4,953 B 三笔账仅是尺寸载体，14,172 B 两笔结果例、旧满界同形 ≤49,122 B 不是 Eval3 全根上界；仍须核实际 8,192/24,576/49,152 B、深度和节点界，区分文件含 LF 与 DB 紧凑编码。
- **测试及任务状态：**§47 旧 command、Vitest JSON 的整文件数为 **1,360/1,360 + 176/176**，exit 0，0 failed/pending/todo；133,926 ms / 十组仅属旧范围，未在 §54 重跑。严格 A 全源及 B01–B09 九叶 `not_run`、正式计数和退出 `null`、0 正式工件。FIX-2 `review`，父 B09 `blocked / needs_evidence`，G-B/G-F/G-R `not_started`。M1、S1–S7、FIX-1 §50 锁定 SDK 两协议（ACK 非 settled，第 3 请求在 fetch 前拒）、SDK-R 的 connection deadline / managed limits / catalog、适用包及外证、F09/F11、F10 同次两 case 的新 D2 均未因本次审查完成。F07/F08 未激活复用，`liveAuthority=false`。
- **范围外不声称通过：**无新增 SQL、平台、历史、备份、凭据或网络实现/实测。历史卡的标题、发表时间、作者、第一署名单位显示或标缺，不以导入日代发表日；引文按 PDF hash、版本、parse/block/page 和解析坐标复验，不跨引文拼数字/单位/条件。旧 Run 绑定不可变 AI 修订，不以当前人工头、分类或 notes 覆盖，历史打开不调模型。备份要求一致 SQLite 快照、不复制活动 db/WAL，先保护 GC/固定对象、manifest 最后提交、恢复到新目录。DOI 公网固定已验地址、TLS/逐跳预算不放宽为内网备份信任域；凭据不进参数、日志或证据。ADR003→002：开发机真实随包报告可用于 B02/B13/G-B；包内 runtime、单独授权的系统凭据跨进程读取和只清理自建条目仍必需。干净无预装 Node 的 Windows VM、小范围分发留 V01/V02；macOS/Debian 原生验证延期不免代码与独审，签名条件/三端 Actions Release 在发行阶段核。构建不是功能通过、Gate 或发布授权。

**交回原实现会话。** 请把五项 P2 和一项 P3 合入同一张 W2 判定表：按真实 producer 列字段最小/最大编码，按窗口/整 case 列截面容量，按 grant 存在列最低额度，按报告规则列可达输出，按原件可得性列最早能重算的身份与摘要；保留各合法对照，不再靠单个样本放宽或收紧旧读。契约检查点后才按 R29-01/02 先取实际离线 Host/collector/verifier/自有临时库的业务 RED，统一整改、同一新 source/build 回归和集中独审。两类 P2 未独立消除且依赖未齐前不恢复同类分支补丁或 F06，不重做 §47/F02，不推进 Gate。本轮未执行产品测试、构建、collector/verifier 或工件脚本，未开库、联网或使用凭据；仅追加本报告。R1–R36 前缀 **684,730 B / `9f1b55da6dbef29fee03bf9c6d4bdd88e8a10cb8467497cf3ffb1cbd86607a24`** 保留。

## R38 — FIX-2 §55：R37 后的共享契约与 D55 静态证据独审（2026-11-21 UTC）

**§55 设计稿 `changes_requested`（6 P2）。** R37 六个原例均有答复；D55 的 **21,750 tokens** 是成立的下界，不是实际消费，也还不是这些材料能证明的全部。最直接的跨层冲突是：同一个本可保留的 partial，只因读端给已拒标签填了较长的占位值，就会被当成模型提交超限。另有仅凭终账、报告或已保留引用就能确定的反证，不应等附件齐全才判。以下是静态判定，不是已观察到的错账、超支或损库。**§47 产品代码仍以 R30 `changes_requested` 为准；本轮不是产品或 FIX-1 §50 SDK 复审。**

### 送审身份与实际差异

- 按 ADR003→002、`AGENTS.md`、[轮次 §55](../rounds/B09-FIX-2.md#L742)、[current](../rounds/B09-FIX-2-current.md)、`status.rounds.B09.repairRound`、[R29 停止规则](../../plans/2026-11-20-b09-r29-cross-layer-acceptance.md)及 FIX-2 计划/执行修订定位；仅审[§55 新稿](../../design/b09-fix-2/r37-shared-contract.md)和 [D55](../../../artifacts/B09/B09-FIX-2/20261121T002657Z-r37-contract-revision/)。沿用写 R30–R37 的独立审查会话，未参与本稿起草、实现或登记。shell 可见 `PI_PROVIDER=openai-codex`、`PI_MODEL=gpt-6.2-astra`、`PI_SESSION_ID=01a1f735-18f3-774a-92c3-fcf0a825666f`；不据此认证后台身份。未切模型、创建 Agent 或委派。
- HEAD `419323634caa5a0141882bf9567b378fd05209ee`，`main` 比本地 `origin/main` ahead 1，index 空；29 个 tracked 修改、340 个未跟踪文件。Git 路径状态 NUL 流 SHA-256 `aa7aa8e4b4553972ebfcfcd25277a2cc89a3002bc540e9498b212364ace542ee`；去掉本版新稿即还原 §54 的 `74ea9b8fca735bf22fdc2e991cb3a933336c37b7ef3e798ae38d398bdf238a9a`。排除 PowerShell/`.env` 类路径的 HEAD 二进制 diff **1,615,440 B / `b1f6e099c61e4b2ac8def2b18dfbcb98949ad408f916af0b55a72b235b059c6b`**，`diff --check` 无输出；与 §47 封存 diff 比 29 块，仅 status 块不同，去 status 为 `868227f2acf3e76b9c0718a56506302c7bdfc9c813b7acd2b17cdaf76a4effdd`。§47 的 13 个增量源/测试是旧有未跟踪文件，不是 §55 实现；ignored 的 `services/host/dist/build-manifest.json` 是构建收据。
- 实读未跟踪新稿 **76,342 B / `a56e92ce88a14f31105d9ec55e01f0b17c8e4f4a386a01e381723f6b9fa5a98a`**；相对 §54 的 65,167 B / `45fb6b0ba6d6c3843f4b1bfc0561e0b4cb75a52fa3caaffe1c5690ef9700fe5e`，no-index diff 增 56、删 26 行。轮次/current/status 实物 SHA-256 依次为 `773858610be042aca1c10bfe75d1de56fb1865c63a3fe920fd1d2a080674c097`、`0f6fc8551e3ff35d03a4506405318ffa99ae0cbe35a2f2559f98f37059e214a2`、`4eca9472c8cce4ff5a386904646f3eb1a6bbe5bb5d2c815c16012c178a7af743`；四份与 D55 post 一致。轮次原前缀匹配，仅追加 8 行 / 2,519 B。由 HEAD 与 §47 hunk 还原的 status 在 `repairRound` 外相同；16 项任务依赖和状态与 §47、D55 entry/post、current 一致。入场登记仍是 **R30 审 §47 代码、R37 审 §54 草案**，后者 `appliesToRevisedContract=false`，未预登记本次结论。
- D55 九个 ignored 实物均核原字节。`entry.json` / `post-sync-checks.json`：`e9776c2c5ba02d18c9f1415d597fc04c9a357ad271a667a406337c4a74a9358d` / `71f08759481c12dbabaef1e79bbd09b28b3029ae1ff14da199419053c8f128cf`；`check-sync.mjs`：`05b9bdb331279bbd84d9f0b04534111166bf62f274c809808308c73ef797ec1f`；最终 `design-static-check.mjs` / `.json`：`ce5bd52070e3eb775bdfa50f817ec2f111b951925f682405eaa8eb3cac0ab9cb` / `29fc9e95b12a14fbcb24d3dcde7b1ae7091dfce94e19df5d37763be9add9c24d`，stderr 空。`first-run-static-error/` 三件保留：脚本 `62140574461b301a1aa35dd6de44e15d427e0cf1e5b4e951c84dc1ce664df53f`、stdout 空、stderr `60e74b71a64e0e2dcb3761ef033ba5cb2eb1049f381602898b058f820ab63bb4`；`SyntaxError: Identifier 'truncated' has already been declared`。两版脚本差在局部函数重名及其引用。登记 Node 24.22.2、首次 exit 1、最终 exit 0，只是提交方静态算式，不是业务 RED/GREEN。审查者未执行脚本。
- 独立核 294 个源、1,654 个编译输入、157 个输出、303 份物理前像、845/673 个既有冻结件；D48–D54 的 3/6/6/9/6/6/6 件、D49–D55 的 8/17/11/11/13/15/22 项静态输入匹配。产品 source `58a0a82bfd9f00093d3ed2e23365d289fb399c3a152bbb7d7b5c7ce2b92b3972` / build receipt `2549c1d588d568a2d750e97605c126b79b41bc690964e00b18cf0d58b764ba88` 未变。下文“新稿”行号均指 `r37-shared-contract.md`。

### 发现与最小修订

**R38-01 · P2｜事务和历史核的是保留下来的事实，不应把读端占位物当成当初的模型提交，再收一次 24,576 B 入场费。** 新稿 `:20–24,59–65,135,161–165,217` 要保留合法 partial、原候选和 Result 的各自尺寸，却没区分这两个测量对象。冻结实现 `services/host/src/analysis/result-v2.ts:374–450` 为未接纳标签补 `dimension=d??'invalid'`、`rawValue='host_omitted'`、`missingEvidenceReason='host_omitted'`，再把整个替代候选交给 `validateCandidateV2`。`validation-report.ts:450–465` 对整个 `{candidate}` 核 24,576 B；`storage/database.ts:75–92,801–816,875–890` 在写入和历史读回都走此路。原模型没有提交这些占位字节。

静态尺寸对照：overview 七分区共 12 个已接纳 claim，分布 `2,2,2,2,2,1,1`，`reported/model_inference`、非空短理由、空证据和 numbers；这是有缺证理由的 partial，不是假称有引文。另一个标签只有非法 dimension 一项 C01，原 dimension、rawValue、理由各为一个 ASCII 字节，IDs 空；报告 layout 对该标签为 null。仅以合规长度的 ASCII claim 文本调一个字节，各槽 ≤2,048 字符。两次**原**包装可分别为 **24,548 / 24,549 B**，都未超界。读端把同一标签的三串换成 7/12/12 字节，必多 `(7−1)+(12−1)+(12−1)=28 B`：伪包装变成 **24,576 / 24,577 B**。后者的内部对象仅 24,563 B，却在包装检查得 G04，继而被映为 `INVALID_ANALYSIS_RESULT` / `INVALID_STORED_ANALYSIS`。可用首笔已知 3 请求、1 工具、可修但不再续授作为单笔对照。其投影 sections 仅 25,815 / 25,816 B，有空间容纳短报告、单笔账和其他字段；不是在挑战 Result 的 49,152 B 限制。这里量的是自造形状，没有运行 Host、声称真的生成过 Run 或认证最终文件成功。

**最小修订：**在 W2 区分真实入口 `{candidate}`、已保留的 Run 和带源的逐原槽事实复验。原候选在交付处仍严格限字节、节点、深度，原包装 24,577 B 仍拒；事务/历史对已接纳原字段、绑定引文与派生值用同源规则，不因被省略的标签/claim 的替代拼写而改变结论。不存被拒正文、不靠提限、截短文本或改旧历史过关。保留真实错引用、人工头保护和 Result 自身超界的拒绝对照。

**R38-02 · P2｜同一块在初始上下文中的正文和预览有关联；而且初始上下文本身有预算，即使从未修复。** 新稿 `:118–133,148–165`；`services/host/src/analysis/context-builder.ts:108–123,157–174,211–219,230–271`、`orchestrator-v2.ts:98–115`。预算有两道：先用绑定的 scope 模板构造初始 prompt（本入口缺省 **16,384 B**，逐块超限则撤回），之后才可能拼反馈并检 **32,768 B**。§4.2 的计数/截断等式不替代第一道。例：overview 声称 `T=S=7,truncated=false`；七个不同已绑定块各有一条本 Run 接纳的 2,048 B ASCII 引文。七块必全在初选；只计七处正文与已核 overview 模板就有 `7×2048+2513=16,849 B`，还没算引导、索引或 JSON。Host 根本不能产生所称上下文。单笔 initial 没有 `repairPrompt` 也已矛盾。只知其中某块由工具取得、`S<T` 的例不能这样全算。另一个无源可判的边界：`evidence-block.schema.json:68–73` 禁止块正文含 U+0001；已接纳引文若**中间**含该码位，无论 `quoteSha256` 如何一致都不可能是其子串。TAB/LF 不是这个反例；合规字符也不证明原文确含该引文。

对 D55 本身：绑定的 D47 `label-reason/conference-review` 的 `T=S=7`、两块最长可证引文 88/69 B、六 claim 和三标签已知非目标原槽、首报告唯一 N03。独立按 JSON/UTF-8 重算，D55 的 `360+5+70=435 B` 和四界 **`(8257,8827,545,17086)`** 均成立。但另五个块也都**同时**出现在 index 和 evidence。一个未知非空正文若 overview 预览非空，两处内容在内外编码各合计至少 2 B；若预览为空，新稿自己证明经过裁剪的预览至少 155 B，故这里只可能是未裁、去掉唯一末尾 high surrogate。该单元在内层 JSON 已是 6 B 转义，在外层是 7 B，而不是原计的 1 B。两分支均比「正文 1、预览 0」多至少 1 B；**不是断言每个未知预览非空**。只计这五个尚未补过的位置，四界已至少 **`(8262,8832,545,17096)`**，两份各留 2,048 输出要 **21,760 tokens**。条件性设首笔 43,786、总额 65,536、余 21,750（费率每百万 1、contextWindow 32,768），少 10；实物首笔仍是 **100**。D55 不含整例第五指标的测量结果，不把四界通过说成五界认证。

**最小修订：**把基础 prompt 的可证 raw 下界单独交给 context 构造上限，再将同一投影用于修复信封。对保证同属两个集合的位置分支合计，只补尚未计过的差额；部分覆盖按可证交集、同块多引文不拼接，detail 不套 overview 预览规则。核属于绑定解析格式的字符约束；正确页、坐标、匹配文本仍须带源。不新存预览、旧元数据或私有提示，不把满足下界当授权。

**R38-03 · P2｜无原 policy 或首报告时，固定两 case 的请求/工具额仍可精确推出；修复也不可能只有空信封。** 新稿 `:88–92,106–112,118–119,149,207–212`，D55 `design-static-check.mjs:100–111`；`tools/analysis/collect-contract-evaluation.mjs:234–258,307–317`、`services/host/src/analysis/attempt-ledger.ts:641–678,1141–1161`、`repair-feedback.ts:72–108`。首 case 最多用 4 请求、16 工具；第二 case 如获准，前面最多只有这一个已结 case，故 `8−前用≥4`、`32−前用≥16`。所以**任一已获授的 W2 case** 的两个上限恰为 **4、16**，不是任选的 `≤4、≤16`。只持 Ledger3，若唯一首笔已授未调用却仅预留 1 请求、1 工具，或首笔已知用 2 请求/1 工具、续笔 unknown 预留 2 请求/**1 工具**，汇总自洽也不是原 grant；后例工具必须 **15**。这并不要求实际消费等于 grant，亦未从摘要倒算整份 policy。

同层的 token 反例：即使不知道 scope，W2 的已绑定 manifest 也只可能用两个受信模板之一。用实际模板加两段固定引导计量，detail 的 `Lfixed=2232,escfixed=17`、overview 为 `2765,19`。单份 body 至少分别为 `13+2232+17=2262`、`13+2765+19=2797`，未计任何变量。故**不知道 scope 也至少需 8,620 tokens**，知道 overview 则至少 **9,690**；不是 §3 只给无附件读端的 4,122。以合法形状的首笔已知、局部可修，次笔已授未调用，余量只留 4,122、请求/工具/金额皆充足为对照：D55 的局部 `projectedRepair` 记 true 只代表过其裸信封门槛，绝非合法授予。精确计费、实际长度和原件仍未得到。

**最小修订：**按显式 W2 路由在共享终账层先用已证明的两个定额和模板下界：任一 unknown 笔保留 `4−本案前用请求、16−本案前用工具`；任一续授核两次固定部分，已知 scope 取对应值、未知取共同最小。有 policy/首报告/结果再加相应精确约束，tokens/金额不可一概当首 case 额度。D47 `case-expiry` 的首用 2/1、续笔 unknown 预留 2/15 和 65,436 tokens 是合法形状；仅协议错的 known 次笔可以实用少于 2 请求。旧无 W2 policy 路由不收紧。

**R38-04 · P2｜无损 phase 的每个 origin 只有 63 个普通序号；最高安全观察与合规观察也不能互不相干。** 新稿 `:9–12,189–205,215`；`packages/contracts/src/model-security.mjs:463–506,530–548,582–600`；`tools/b09-analysis-check.mjs:350–390`。仅有 `host/worker` 两 origin，各自严格递增，序号 64 只准 `trace-truncated`，它必置截断位。因此 `(f&3)=0` 时单笔 `k≤2×63=126`。举例 `w=[1,0,0,127,4,2,0,0]`，可另配正常已知 2 请求/1 工具；`Σk≤128`、`n≤k` 均满足，**仅凭账**已知不可能有 127 条无损前缀。另例 `w=[1,0,1,1,4,2,0,0]`：未截断未拒、原 grant ≥1，已见最高 worker `fetch-start(1)`，它自己就是 grant 内的一个合规序号；不能同时 `n=0`。反过来仅收到序号 2 则可 `n=1,h=2`，并非要求序号无缺口。

**最小修订：**让终账与有附件重折叠共用 origin/序号的同一状态约束。无损时核普通容量；`0<h≤grant` 且全窗无拒/无截断时核 `n≥1`，返回才首通知时，若 `h>grant`，该条不在 `n` 中，完整 `k` 至少还要容纳这一次。显式通知后才到的 phase 仍可 `k=0,n=1`；保留截断标记、顺序拒绝或越 grant 导致 `n=0,h>0` 的相容分支，不把不全的镜像当零派发或退费依据。

**R38-05 · P2｜W2 的 number 已由 Host 先规范化；N06 在此 producer 的局部报告中不可达，不只是不许据它续授。** 新稿 `:65–74,84,137–147`；`services/host/src/analysis/validation-report.ts:44–57,571–581`，`packages/contracts/src/analysis-contract.mjs:426–455,474–486`。`Object.assign(n, normalizeRawNumber(n.rawText))` 紧邻、先于 `numberRules`。语法不支持、非有限、精度丢失均返回 null，跳过 N06 检查；非 null 时已经通过同一正则，且存入的正是 `Number(rawText.replace('−','-'))`。故 N06 的两个产生条件都为假。单份已裁决非 fatal 报告即使槽、numberIndex、路径 `rawText`、stage 和 `never` 均合表，仅报告 N06 仍是反证；不能把它当普通不可修拒绝而删除该槽。旧规则目录有 N06，不等于这条新路由会产出它。

**最小修订：**在 W2 单报告的可达规则集合排除 N06，截断容量也不借它。N01 单独早返，N05 与 N02/N03/N04 互斥，每数最多 3 条；有数字时无 V04，V05 与 V02 不共存，单 claim 最宽松已是 `1(V01)+8+1(V03)+12×3=46`，不是用 60 来推第 65 条仍可能。问题不是保守数字 60 单独有错，而是明知不能执行的分支仍能充报告/溢出的原因。D55 的 `45+20` 没用 N06，只是算术对照，不据此否定真实多 target 截断。保留未解析数字 `normalizedValue=null`、真实 N02/N03/N04/N05 和恰 64 不截断，不改变旧版本及其他入口的 N06 语义。

**R38-06 · P2｜按笔派生身份后，仍应按散列对象区分跨笔相等的含义：报告含 attemptId，领域收据不含。** 新稿 `:76–82,183,203–215`；`services/host/src/analysis/validation-report.ts:394–425`、`packages/contracts/src/analysis-attempt-ledger.mjs:191–208`、`services/host/src/analysis/attempt-ledger.ts:799–852`。在本契约采用的 SHA-256 内容绑定前提下，两已裁决笔有不同的已派生 attemptId；真实规范报告包含该字段，**不可能共用一个报告摘要**，即使两笔候选、裁决和首因相同。两附件都缺时不是只能看裁决/首因：若所报两非空摘要相等，已可拒。独立用 D47 首报告仅换次笔 ID，规范摘要由 `72a480628c52a4646a4c34eb782257934fe090144156dc5479e168d9a85553c8` 变为 `845c627a644b4bffd4bbf93aad156fdac2cf02fd11b0671023b3dbc81cf74915`。这是换 ID 对照，实物两候选不同。

反之，`knownUsage` 是采信收据中 `modelRequests/toolCalls/usage.totalTokens/estimatedCostUsd` 的确定投影。同一绑定配置下，若两笔 known 的**领域收据摘要相同**却一笔报 `2/1/100/0.0001`，另一笔报 `2/1/101/0.000101`，二者不可能同时是同一内容的投影；即使逐笔预算、总账和各自 notice/domain 摘要都互相配上也不行。D47 `label-reason` 两笔实物是**不同**收据摘要、相同四项用量；不要求逆命题。不同自有控制的首笔还可出现相同收据字节而有不同父 Run，不可仅按 hash 合并两次真实结算或认证一次实际投递。

**最小修订：**将这两条写入全部 W2 终账/Result/Eval 入口：不同已证 attemptId 的报告不能复用同一非空摘要；相同可信收据摘要只能有相同财务投影。原件若在，逐笔另验含 LF 原字节、来源和绑定；相符不补缺件，不把 unknown 的诊断收据升为 known，也不代替显式通知是否重复的窗口事实。

### 原例处置、验证边界与交回

- R37 六个原例已答：① 十个未知 ID、五份非空正文和候选两处 ID 已按出现位置补差，原 **21,750** 算式成立；② 返回即首通知且无损的 `k=0,n=1` 和整 case `65+65` 已拒，显式通知后的晚 phase 未误拒；③ 有第二 grant 时首用 3、余 1 已拒；④ `venueType/C01/rawValue` 和单 target 假溢出已拒，`45+20` 不冒称 Host 实测；⑤ 独立派生 D47 两 grant 为 `d5997ade-2ca9-8d81-acbb-73abf95e151e`、`7247fb39-cc76-81a0-9722-9cc5a4f42d3d`，不能交换；首笔 notice/domain 各 785 B、含 LF 相同，有两摘要即能拒不同；⑥ 两模板与引导的固定编码复算相符，`[9000,15268]` 超 overview 固定上界 15,267 B。以上不关闭任何新产品项。
- 真实失败可读、财务可信、可发布 Run、文件成功准入仍分四项。缺证不认证；手中已有反证则不能降为 `B09_EVAL_CASE_INCOMPLETE`。W2 仅 `contract_fixture / synthetic-direct-submit-final-2`，不由 IPC、旧缓存、缺字段或 C6 激活；保留旧 Result1/2、Ledger1/2、Eval2、C6 和 provider-live 旧义。字节上限仍为账 8,192、候选/收据对应 24,576、结果 49,152，含 LF 文件与 DB 紧凑编码各验自身对象；三笔宽度 4,953 B 不是第三次授权。
- §47 旧整文件 Vitest JSON/command 是 **1,360/1,360 + 176/176**，exit 0，0 failed/pending/todo；133,926 ms / 十组控制仅属原范围，未复跑。全源及严格 A 的 B01–B09 九叶 `not_run`，正式计数/退出 `null`，0 正式工件。FIX-2 `review`，父 B09 `blocked / needs_evidence`；G-B/G-F/G-R `not_started`。S1–S7、M1、FIX-1 §50 锁定 SDK 两协议（ACK 非 settled，第三请求须在 fetch 前拒）、SDK-R 的 connection deadline / managed limits / catalog、适用包与外证、F09/F11、F10 同次两 case 新 D2 仍欠，F07/F08 未启用复用、`liveAuthority=false`。
- 未增加平台、历史、备份、凭据或网络实测。历史一文一卡的标题、发表时间、作者、第一署名单位须显示或标缺，不用导入日补发表日。事实需同 PDF hash、版本、parse/block/page 和解析坐标，不跨引文拼数字/单位/条件；旧 Run 绑定不可变 AI 修订，不用当前 notes、人工头或分类重写，不触发模型。备份需一致 SQLite 快照，不复制活动 db/WAL；先保护 GC/固定对象，manifest 最后提交，恢复到新目录。DOI 公网已验地址固定、TLS 和逐跳重定向/预算，与内网备份分域；凭据不进参数、日志或证据。ADR003→002：B02/B13/G-B 可用开发机真实随包报告；包内 runtime、另行授权的系统凭据跨进程读取及只清自建条目不豁免。干净无预装 Node 的 Windows VM 和小范围分发在 V01/V02；macOS/Debian 原生验证延期不免实现与独审；签名条件与三端 Actions Release 到发行阶段核。构建不是功能通过、Gate 或发布许可。

**交回原实现会话。** 先把上述六项纳入同一张 W2 判定表，特别标出「原候选」与「读端替代物」、「基础上下文」与「修复信封」、仅凭账即可判定与必须持原件才能判定的界线。保留各自合法对照和 R37 六个原例；不要改封存件或再贴旧测试。契约检查点后才从实际离线 Host/collector/verifier/自有 SQLite 先取 R29-01/02 的业务 RED，再统一整改、回归、在同一新 source/build 集中独审九项。两类 P2 未独立消除且依赖未齐前，同类分支补丁和 F06 扩面继续暂停；不重做 §47/F02，不推进 Gate。本轮未运行产品测试、构建、collector/verifier 或工件脚本，未开库、联网或使用凭据。只追加本报告；R1–R37 前缀 **704,257 B / `4f7ebcfb22a43855027dd68912a46c923a64aff0f7a36250dd6701618befa830`** 保留。

## R39 — FIX-2 §56：R38 后的共享契约与 D56 静态证据独审（2026-11-21 UTC）

**仅对 §56/D56：`changes_requested`（8 P2、1 P3）。** R38 六个原例均有针对性答复，D56 的 **21,760 tokens** 下界成立。但有些输入，现有证据已经足以区分“Host 不可能生成”和“仍缺原件”。例如，在候选只剩 14 B 空间且所有槽都保留时，读端实际上知道完整候选；在两笔共用的 128 个 phase 槽中，首通知后的见证也占槽。另有一组可由本次受控导入证明的修复预留下界为 **21,816**，不是事后消费。这些是判定表的静态分歧，不是观察到的超支、错发或损库。**产品独审仍是 R30 对 §47 的 `changes_requested`；不是 FIX-1 §50 SDK 复审。**

### 目标、独立性与证据身份

- 依 ADR003→002、`AGENTS.md`、[轮次 §56](../rounds/B09-FIX-2.md#L750)、[current](../rounds/B09-FIX-2-current.md)、`status.rounds.B09.repairRound`、[停止规则](../../plans/2026-11-20-b09-r29-cross-layer-acceptance.md)、FIX-2 计划/执行修订及 ADR013/014，目标只含[新稿](../../design/b09-fix-2/r38-shared-contract.md)和 [D56](../../../artifacts/B09/B09-FIX-2/20261121T030028Z-r38-contract-revision/)。沿用写 R30–R38 的独立审查会话，未参与 §56 起草、实现或登记。shell 可见 `PI_PROVIDER=openai-codex`、`PI_MODEL=gpt-6.2-astra`、`PI_SESSION_ID=01a1f735-18f3-774a-92c3-fcf0a825666f`；这是宿主可见信息，不是后台身份认证。未切模型、创建 Agent 或委派。
- HEAD `419323634caa5a0141882bf9567b378fd05209ee`，`main` 比本地 `origin/main` ahead 1；index 空。实际 29 个 tracked 修改、341 个未跟踪文件；路径状态 NUL 流 SHA-256 `98e9999b8de883520464c9f443d89df95ed633434401b316d2c88f40905f9088`，去掉新稿还原 §55 的 `aa7aa8e4b4553972ebfcfcd25277a2cc89a3002bc540e9498b212364ace542ee`。排除 PowerShell/`.env` 类路径的 HEAD binary diff **1,615,440 B / `d7e16c3f6b01e5743166d5b4020a7550e491fa7894296198ae75b79ecc401259`**，`diff --check` 无输出；同 §47 的 29 块相比只有 status 块变，排除 status 为 `868227f2acf3e76b9c0718a56506302c7bdfc9c813b7acd2b17cdaf76a4effdd`。D56 entry 的同字节数、不同哈希 `b1f6e099…` 是同步前值，post 才与实际工作树相符。§47 的 13 份增量源/测试原已未跟踪；ignored 的 `services/host/dist/build-manifest.json` 是构建收据。
- 实读未跟踪新稿 **87,110 B / `fd81a66b35a39819c2f1d4c265bd7f3e7771dfbf69ca28a9c44542829ea12fda`**；相对 §55 的 `a56e92ce88a14f31105d9ec55e01f0b17c8e4f4a386a01e381723f6b9fa5a98a`，no-index diff 增 61、删 36 行。轮次/current/status 分别 **157,748 / 2,236 / 865,447 B**，SHA-256 `6f59d1322269b52568569fc1110a018e74cdcdf1c82cae22df009937d40c0ff8` / `7371aabad1f0917510398faa16a80fb84219589756c780a58ec4230e0a9a87a1` / `a1ea71ddac1729d58b73d1c4c6086eda1cc2fd9451531e4017331d2fd437c4ce`。轮次原前缀匹配，追加 8 行 / 2,591 B。由 HEAD 与 §47 hunk 还原的 status 在 `repairRound` 外相同；16 项任务的依赖/状态在 §47、实际 status、D56 entry/post、current 相同。入场登记是 R30 审 §47、R38 审 §55（`appliesToRevisedContract=false`），未预记 R39。
- D56 九个 ignored 实物逐件核原字节。`entry.json` / `post-sync-checks.json` 为 `684aa54e7dc8ee6be0606ae96b13af54a85fd3e2355b70c13a513b52c0fcac7e` / `6571ec1455b4de92dc9125c8876bf595f06b1c7e1b43bfb4d6677718d85fdb87`；`check-sync.mjs` 为 `25ae735c97b6550e2dd5dd8d0a5a83bff568abedf5594b5a84924b9dfe312f4f`。最终 `design-static-check.mjs` / `.json` 为 `a2c9e5bb4447c9d9f211363e3dd49910bc217c4ead160bb147e820b46db59e7b` / `6dfcdcb3036b01fad3b0f85742ee7b121e694533264d40f10ed6bac8f8090ec5`，stderr 空。`first-run-static-error/` 原脚本 `df13c64cc8617b7c0fc4e5525d6d19757a2e50beaf236a52bf8a34d5ef8705c6`、stdout 空、stderr `06c337928ba8605874b7f7fd8f0298b9917627421eb3bb92d2a73646bd950dc7`：`TypeError: field.candidates is not iterable`。两脚本的实质差异是改为遍历五个分类维度，不再把分类汇总键当维度。登记 Node 24.22.2、首跑 exit 1、终跑 exit 0，均非业务 RED/GREEN；审查者未执行脚本。
- 独立核 294 个源、1,654 个编译输入、157 个输出、303 份物理前像及 845/673 个冻结件；D48–D55 各 3/6/6/9/6/6/6/9 件、D49–D56 各 8/17/11/11/13/15/22/19 项静态输入匹配。§47 产品 source `58a0a82bfd9f00093d3ed2e23365d289fb399c3a152bbb7d7b5c7ce2b92b3972` / build receipt `2549c1d588d568a2d750e97605c126b79b41bc690964e00b18cf0d58b764ba88`；`review-fingerprints.json` 为 `88da5cdf894c9a75079f041fffdd90a603378ab15777a3ec4b035789e1655ed8`。下文行号“新稿”指 `r38-shared-contract.md`，D47 算例只引用旧封存事实，不把旧账改称 W2。

### 发现及最小修订

**R39-01 · P2｜原槽全保留时，包装上限有时已排除最后一个未知字段，候选摘要便可直接核验。** 新稿 `:139,175–181`；`packages/contracts/schema/analysis-candidate-v2.schema.json:411–466`、`services/host/src/analysis/validation-report.ts:450–472,581–605,609–626`、`orchestrator-v2.ts:441–475,527–546`。Candidate2 是封闭对象；选中报告所有槽 accepted、无未验证槽，按原序取回 claim 和本 Run 标签四字段后，未保存的顶层可选字段只有数值 `confidence`。在非空对象加上最短的 `,"confidence":0` 也要 **15 B**。若无此字段时 `{candidate}` 已有 **24,562 B**，它不可能存在；无须猜 confidence、私有拒项或模型 JSON 的空白/键序。此时应前向计算的是**内对象的无 LF 规范摘要**，不是包装的文件 hash。

静态对照：沿 D56 的七区 12 个 `reported/model_inference` claim（`2,2,2,2,2,1,1`）、非空缺证理由、空分类，均可过局部规则，Result 可因缺证为 partial；调 ASCII 文长且每条不超 2,048。无 confidence 的包装 24,562 B，已保留 sections 25,911 B。把一条已接纳文本中的一个普通字母换为另一字母，包装大小及局部裁决均不变，但此对原候选的摘要分别是 `f2dfe5ba0e10a4a6cb722cf4d72f7cb3051e1a59b6723bebeb6d658cd161ab6c` / `9e28e97b93e2e935505f314e87c2757dd80b99e659ab8b18ae8c71547a9e96d8`。报告、账和 projection 之间摘要相等，不能让后者的事实声称来自前者。**最小修订：**Result3 文件、写入、缓存和历史共用“所选原槽已齐＋可选字段已定”的有限分支，此时核摘要；即使允许的原形不唯一，确知的完整形状也可用于比对，但不得以一个猜值的不符拒收。无字段包装 **24,561 B** 时带 `confidence:0` 恰为 **24,576**，两种都不可先排除；有省略项也不能用占位造完整前像。保留 R38 的合法 partial，不新增持久字段、不提限。

**R39-02 · P2｜基础提示的 16,384 B 限制，既能排除“必选不进”，也能排除“明明必选却声称漏选”。** 新稿 `:120–137,165–171,178–181`；`services/host/src/analysis/context-builder.ts:108–142,211–271`、`validation-report.ts:552–564`。

- **只持结果时。** §56 对同块多引文只取单条最大值。若 overview `T=S=1`，七个已接纳 claim 的引文都指这**同一块**，每条为不同 ASCII 字母重复 2,048 次，则块至少含七种字母**各** 2,048 个。并非假定引用顺序、不重叠偏移或拼接引文；逐字母数出现次数就得到正下界。正文及模板已要 **14,336+2,513=16,849 B**。静态候选包装 **16,037 B**；按“单条最长”及 155 B 预览做出的基础长度对照仅 **5,440 B**（不是实际 prompt）。与 R38 的“七个不同块”不同。合法对照是七处复用同一引文：只能算一次；D47 实物一块六处是同一条 88 B，另一块一处 69 B，不受此例否定。
- **有绑定 parse 时。** 仅一个已绑定短块 `Methods`，overview `T=1,S=0,truncated=true` 符合 `S≤M` 和 `truncated=(S<M)`，但 builder 不可能跳过它。按 36 B 绑定 ID、页 0、四个作者槽、十位 `authorsTotal` 和较长布尔值，正文与预览都放入时的空元数据字符串外壳及模板为 **3,263 B**；全部可裁元数据串合计上界 `512+4×128+32+16+512=1,584` UTF-8 B。即按 6 倍 JSON 转义，并给最多八处 `""→null` 各多留 2 B，仍 **≤12,783 B**。不需要查询今日元数据。若块本身长到放不入，或 detail 根本无匹配，`S=0` 可以合法。

**最小修订：**已证同块引文除单条最长外，对可证不相容的位置计安全下界（如分别统计少数不相同 ASCII 字符的最大必有次数再求和，与已有界取大），不求全文/顺序，不用于证明数值语义。带源端增加“所有可能旧元数据下试加仍必能放入”的必要选择数；无法判定的仍留未知。按初选覆盖算，不把工具取到的块都当初选。

**R39-03 · P2｜固定 M1 导入已绑定的元数据，应进入修复预留；它不是今日书目，也不是私有首稿。** 新稿 `:112–121,139–153,163`；D56 `design-static-check.mjs:178–211`；`tools/analysis/collect-contract-evaluation.mjs:106–118,233–236,261–325`、`services/host/src/import/import-service.ts:81–143,415–461`、`storage/database.ts:1346–1361`、`analysis/source.ts:23–52`、`library/metadata.ts:167–205`、`analysis/context-builder.ts:122–140`。D56 让标题、发表日、精度和第一单位各自可为空串或 null、人工标志可 true/false。对无源历史这么放松不会误拒；但 D47 `label-reason/conference-review` 这个**新建自有库、固定 PDF 本地导入、无书目编辑**的 producer 分支，作者数组为空、发表日及精度和第一单位为 null，`manualRevision=false`。自有 note 不把书目变成人工修订。按 `source-manifest.json` 核 PDF 原字节（1,947 B / `8b3c49197a7de1240b2cbde26bf74ee524b34587bfb90f97d34df2bb5db736b9`），在该文件原 xref/trailer 的 Info `3 0` 可核到不需转义或裁切的 **27 B** 标题，和自有注释相符。没有运行 PDF 引擎、读取库或用注释代替 PDF 身份。

独立按内/外 UTF-8 复算 D56 的基础 `(4356,4570,193,8926,3988)`、修复 `(8262,8832,545,17096,7530)`，以及五个双属块带来的 **+5/+5/0/+10/0**。只把上面五个元数据值代入原分支，按 `(L,W,d,s,g)` 补差 **`(+34,+28,+2,+62,+40)`**，修复下界至少 **`(8296,8860,547,17158,7570)`**。原五界允许的长度对 `[8264,8832]` 不是这条导入路径的测量。条件首用 43,776、总 65,536、余 21,760，价格各每百万 1、contextWindow 32,768；两份各留 2,048 输出至少要 **21,816 tokens**，差 **56**；实物首用仍为 **100**。此外，不依赖标题：首报告在目标 number 只有 N03、无 N01/N02，`analysis-contract.mjs:388–405,426–455` 的匹配要求原 `rawText` 含完整数值 span，至少一条同块 quote 也含这个 ASCII 数字。两处必有的不扩张字节使 D56 的通用本例 `g≥7532`，不能让 `[9000,10483]` 仅靠原 `g=7530` 的上界过线。不是把引文中数值加两次到同一字段。

**最小修订：**共享投影区分“仅有 schema”“有单报告的词法事实”“还绑定这次导入的确定字段”；按出现位置替换而非重复计数。导入路径/元数据来源不确定时不猜标题、manual 或重建历史；不要求新存任何私有正文。预留是授予时的必要条件，不据此认证实际提示、账单或调用。

**R39-04 · P2｜没有 policy/报告附件，不等于只知道请求、工具和两段模板。** 新稿 `:88,106–114,125–129,139`；`tools/b09-analysis-check.mjs:151–186`、`tools/analysis/collect-contract-evaluation.mjs:233–258,275–284,307–325,338–347`、`services/host/src/analysis/repair-feedback.ts:25–41,82–108`、`attempt-ledger.ts:641–678`。两条彼此独立的必要判定：

1. Ledger3 带 `identity.datasetSha256` 和 `documentBinding.pdfSha256`；本版受信数据集可得时，按两公开文件原字节重算 dataset `395722d36a44a1258c58c376e71cccfd8c7086a8ee5784253fa096f33560a53c`，固定第一案 conference 和第二案 letter 的 PDF 哈希不同。绑定第一案即知**前案扣款为零**：已授未调用首笔全预留必须是 `(4,16,65536,0.1)`，不能是 `(4,16,65535,0.0999)`。这是从有序数据集和绑定正向派生，不反解 policy hash。第一案前笔实用 2/1/100/0.0001，则 unknown 续笔应留 2/15/65,436/0.0999，D47 `case-expiry` 与此相容。第二案不能一概取全批 token/金额；不能解析数据集时也不凭 case 昵称定序。
2. 即使不能定 case/scope，续授的存在已证明实际修复反馈必含 `baseCandidateDigest`、`rulesSha256`、`previousCandidate.pdfSha256` 三处，基础数据另有 `binding.pdfSha256` 一处。四个 64 B 无转义内容均不在两段引导/模板内，且同值出现在不同位置仍各占字节。**只算这 256 B**，单份 body 在 detail/overview 已分别至少 **2,518/3,053 B**，对应两份至少 **9,132/10,202 tokens**，不是无附件处列的 8,620/9,690 就用尽了可证界。例如已证 overview、首用 55,846、次笔 unknown 留 9,690 tokens，与原模板下界相等而 Host 不能授予；不是要求可信但协议错的次笔实际消耗到此数。还未计必有字段名、布局与首个 target/issue。

**最小修订：**只持终账也按受信数据集定位“确知第一案／只知后案／未知”，分开精确额度和上界。把上下文、修复反馈的**无原件也必有的结构**投影一次；有更多原件只补差。保留缺件分流，不用 policy digest 当授权、不把 batch cap 当每案实额、不对旧非 W2 收紧。

**R39-05 · P2｜共享的 128 个 phase 槽必须按每笔完整窗口的可证最小占用求和，而非只加首通知的 `k`。** 新稿 `:9–12,205–209,219–223,240`；`tools/analysis/collect-analysis-evidence.mjs:226–227,363–370`、`packages/contracts/src/model-security.mjs:530–548,582–600`；D56 `design-static-check.mjs:226–239`。取已按时、可修的首笔 `w=[1,2,2,0,4,1,0,0]`，首个安全显式通知时 0 条 phase，随后无损地见两个不同的 grant 内 fetch 序号，结算 2 请求/1 工具，无晚**事件**。次笔返回才首通知，`w=[1,0,0,127,4,2,1,0]`，可把第 64 序号留给某 origin 的 `trace-truncated`。各笔单看不违反 D56 相关界、`Σk=127`；但首笔两次无损观察至少占两槽，次笔自己声明保留 127 条，合计至少 **129>128**。哪怕缺两份 phase 附件，这个组合也不是实际账。不能把次笔的截断位借给首笔掩掉两次已保留观察。

**最小修订：**每笔先取 `max(k, 已绑附件保留数, 可证全窗已占槽下界)` 再跨笔求和；无损笔至少 `n+1[h>G]`，不论 `p` 是否为显式切点。只在材料证明时收紧有损笔，不把实际未保留的观察算成安全附件。`p=1,k=0,n=1` 本身仍可达；1 加 127 的容量边界不因此拒，亦不证明事件配对正确。不据此结费、退款或把第三次请求当授权。

**R39-06 · P2｜非 fatal 报告本身能证明用了至少两个不同的绑定块；不能只对已接纳结果的 ID 求基数。** 新稿 `:63–74,129–133,143–149,167–171`；`services/host/src/analysis/validation-report.ts:473–504,552–581`、`packages/contracts/src/analysis-contract.mjs:426–436`。同一完整 claim 先报 `V02/evidence`，随后其 number 报 `N01/rawText`：前者证明至少一条声明的 citation，后者早返表示**没有一条** citation 的 blockId 等于该 number 的 evidenceBlockId。两个 ID 都通过了先行全局归属检查，故即使两者私有原值都没存，`T≥2`。若绑定的 `operation.contextShape` 或 Result 说 `T=1`，单报告已矛盾；不必等该槽修复成功或恢复被拒 quote。仅核每数≤3、单槽≤46、规则顺序与 `T≥已接纳不同ID数` 会漏掉它。

**最小修订：**共享单报告谓词把已证的“非空引用集合／与该集合异块”送给同一 parse 基数约束；前缀只用已经出现的正事实。`T=2` 时坏 quote 在 A、number 指向同 parse 的 B，是合法局部失败；`T=1`、空 evidence、有缺证理由时单独 N01 也可达。N05 的两条同块引文不等于两个块，不将多个 N01 逐个当不同 ID，也不向 G01/G04 强加绑定前提。

**R39-07 · P2｜多处引用一致的 `exact` 仍不可能来自本版数字 PDF 解析发布路径。** 新稿 `:7,125–131,169–179`；`packages/contracts/schema/evidence-block.schema.json:27–40,75–77`、`services/host/src/storage/parsing-contracts.ts:143–157`、`parsing/artifacts.ts:76–85,95–130`、`storage/database.ts:375–387`、`analysis/orchestrator-v2.ts:450–470`。通用 EvidenceBlock/Result schema 容纳 `exact`，但本版 `createParsePublication` 先 `validateParseCandidate`，明确拒 `coordinateQuality==='exact'`；它不是已验证字形的解析器。D47 conference 实物第一块有六处 `0/approximate`。若这六处**一致**声称 `0/exact`，同键恒定、页和引文 hash 均相容，但该 producer 无法生成，不能让文件先认可“精确”而仅让事务带源拒。相同边界还适用于 ID：此发布器派生的 **parseArtifactId 和 blockId 均是 UUIDv8**，不是任意满足通用 `[1-8]` 正则的 UUID。不能把这个版本要求移到不同来源的 documentVersionId/paperId。

**最小修订：**在明确绑定该发布器的 W2（特别是固定 M1 导入/解析）先核其产物域，再做同块恒定性和带源匹配。`approximate` 和 `page_only` 均可合法，只有绑定源能判某块具体是哪一个；不将通用 EvidenceBlock、旧 Run 或未来其他解析器全局禁 `exact`。不从哈希推坐标、不造框。

**R39-08 · P2｜跨 case 的候选摘要及“选中收据”的公开元数据，也是可比较的投影。** 新稿 `:76–84,225–240`；`services/host/src/analysis/validation-report.ts:457–499`、`orchestrator-v2.ts:441–442,483–490`、`tools/analysis/verify-contract-evaluation.mjs:227–243,397–412`。新表已核跨笔报告 ID 和等收据的四个财务数，但未把下列必然关系传给失败/缺件入口：

- 同一受信 SHA-256 内容绑定假设下，非 fatal 候选摘要覆盖原 `documentVersionId/parseArtifactId/pdfSha256`，且三个字段已和 Host 逐一匹配。两个已绑 case 的三元组若不同，两笔**非 fatal** 裁决不可能共用同一非空 `candidateDigest`，即使报告附件都缺、`validationReportDigest` 各不相同。D47 两案 PDF 分别为 `8b3c4919…` / `8a0445f5…`；这不是“不同 attemptId ⇒ 候选必不同”。同文档原候选再次交付仍可同摘要；错文档交给另一案并真实得到 G02 时可以复用原候选摘要，不能以该 fatal 证明其内容等于当前绑定。
- `Result.modelRef.responseId/responseModel` 是**选中笔**可信收据字段的 `?? null` 投影。两个 Result 已绑定的选中收据摘要若相同，财务四数相等而这两个字段有一个不同，已足判矛盾，不需两份领域收据原件；有一份相同摘要的原件或本笔同摘要的安全 notice 时，还能正向核其可见值。§47 文件入口在原件俱全时本就按选中笔比较。D47 conference 两笔实结均 `2/1/100/0.0001`，实际不同收据的 responseId 分别以 `-1` / `-2` 结束，`repair_accepted` 用 `-2`；回退则看首笔，不看序号最大的收据。相同道理，unknown 笔的**诊断** notice 若与另一已知收据同字节，可比较已有的请求声明与 `h` 是否要求 `f&16`，却不能将 unknown 升为 known。

**最小修订：**按字节对象分别列“已证明包含的字段、各阶段实际核过的绑定、谁消费该投影”。同时检查同一报告中不同 case；不把跨 case 变成跨历史全库搜索，不合并结算，不借别笔的原件认证本笔投递或补缺件。

**R39-N1 · P3｜有些 fatal 报告的规范摘要可在附件缺失时正向复算。** 新稿 `:52–65,225–237`；`services/host/src/analysis/validation-report.ts:394–472`、`packages/contracts/src/analysis-att​​empt-ledger.mjs:191–208`（函数 `analysisContractDigest`）。G01/G04 的报告没有候选摘要、layout 或槽正文；绑定、attemptId、scope、规则版本确定时，剩余包括唯一 issue、path、空数组和 `truncated=false` 均由 producer 固定。用 D47 conference 第一笔已派生 ID、正确文档绑定、overview 作静态对照：G04 的规范报告 **857 B / `176c875b608af447234a90fc0c2c65f0ea5b6eaba4d04b52fa7f0846eb446a14`**，G01 同宽但为 `aef696e0fced00ae7afdaaab959ea82b038d5671451c7343f6ddb3be2ce57606`。`fatal/null/sha` 配 G04 的有限首因却带 G01 摘要，不能一律按“等原件”处理。这不影响 fatal 本来就不得发布，影响的是失败证据能否如实标记。**最小修订：**在完全确定的分支正向求摘要；仅 scope 未知可对有限合法 scope 核可能集合。匹配不证明原件存在或认证真实验证；不套到仍有未知布局的 R01，也不去散列不安全候选。

### 原例处置与交回

- R38-01 的 24,549 B 真包装不再因 24,577 B 读端替身拒收；真原包装 24,577 仍拒。R38-02 已独立核基础提示上限、引文禁码、五处双属差额及 21,760。R38-03 的 W2 case 4/16、续笔 2/15、模板与引导下界对原例成立。R38-04 的单笔 126/127、`0<h≤G⇒n≥1` 及显式通知后可有 phase 已区分。R38-05 按实际覆盖规范化排除 N06；46/15/10 是不同分支的上界，恰 64 不等于截断。R38-06 的不同已裁决 ID 不复用报告摘要、同收据的已知财务投影相等均成立；独立换 ID 复算 `845c627a644b4bffd4bbf93aad156fdac2cf02fd11b0671023b3dbc81cf74915`。这些答复不关闭新发现，也不关闭 R30 的产品项。
- 分开判断：真实失败可封存/读回、费用可信可结算、能写 Run、文件成功准入。§47 整文件旧记录 **1,360/1,360 + 176/176**、0 failed/pending/todo、exit 0；133,926 ms / 十组仅属原范围，未复跑。全源及严格 A 的 B01–B09 九叶 `not_run`、正式计数/退出 `null`、0 正式工件。FIX-2 `review`，父 B09 `blocked / needs_evidence`，G-B/G-F/G-R `not_started`。M1 整体、S1–S7、FIX-1 §50 两协议 SDK 终态（ACK 非 settled，第 3 请求须在 fetch 前拒）、SDK-R 的 connection deadline / managed limits / catalog、适用包与外证、F09/F11、F10 同次两案新 D2 仍欠；F07/F08 未激活证据复用，`liveAuthority=false`。
- 本轮未新增平台、凭据、网络、备份或原生功能实测。历史一文一卡标题、发表时间、作者、第一署名单位显示或标缺，不用导入时间补发表日。事实按 PDF/版本/parse/block/page 及坐标证明；人工头、notes、原 AI 修订分离，读历史不重跑模型。备份用一致 SQLite 快照，不拷活动 db/WAL，先保护 GC/固定对象，manifest 最后提交、恢复到新目录。DOI 公网固定已验地址、TLS/逐跳重定向和预算，不与内网备份混域；凭据不进参数、日志、证据。ADR003→002：开发阶段可用 Windows 开发机真实随包报告，包内 runtime 和单独授权的系统凭据跨进程读、只清自建条目不免；干净无预装 Node 的 Windows VM/小范围分发在 V01/V02，macOS/Debian 原生延期不免实现与独审，签名条件和三端 Actions Release 到发行阶段核。构建不是功能通过或发布授权。

**交回原实现会话。** 请在同一张 W2 表中，把“从哪些已绑定字节/字段能确定什么”与“不能从缺件推出什么”写在对应入口，保留上述合法对照；不要增加私有正文或为样例改硬限。契约检查点后才按 R29-01/02 先取实际离线 Host/collector/verifier/自有 SQLite 业务 RED，再统一整改、回归、同一新 source/build 集中独审九项。两类 P2 未独立消除且依赖未齐前，同类分支补丁与 F06 扩面继续暂停，不重做 §47/F02，不推进 Gate。本次未执行产品测试、构建、collector/verifier 或工件脚本，未开库、联网或使用凭据。唯一仓库写入为追加本报告；R1–R38 **724,966 B / `c05c07a4312dffb0f74e2afaa3e3b88d8efeb5347fa24340405ea4970fd561a5`** 原前缀保留。

定位补注：R39-N1 的规范摘要函数见 [`packages/contracts/src/analysis-attempt-ledger.mjs:191–208`](../../../packages/contracts/src/analysis-attempt-ledger.mjs#L191)。上文该处路径中的零宽字符不是文件名的一部分。

## R40 — FIX-2 §57：R39 后的共享契约与 D57 静态证据独审（2026-11-21 UTC）

**仅对 §57/D57：`changes_requested`（10 P2）。** R39 的八项 P2 和一项 P3 的原例都有对应修订；D57 所报 **21,816 tokens** 是所列材料支持的修复预留下界，不是授权或消费。仍有同一输入在 Host 和读端得到不同判定的情形。例如，后笔确实保留了 127 条 phase 时，前笔已见的两条不同派发不能仅因该笔标过截断就从占槽数中消失。另有无需任何额外附件就可确定的候选摘要集合、额度和报告字段。以下是对设计的静态反例，不是运行 W2 后发现的事故。**产品结论仍是 R30 对 §47 的 `changes_requested`（6 P2、2 P3）**；不以本审查关闭代码项或接受 M1。

### 送审目标与证据身份

- 按 ADR003→002、`AGENTS.md`、[轮次 §57](../rounds/B09-FIX-2.md#L758)、[current](../rounds/B09-FIX-2-current.md)、`status.rounds.B09.repairRound`、FIX-2 计划/执行修订和 [R29 停止规则](../../plans/2026-11-20-b09-r29-cross-layer-acceptance.md)，只复核[新稿](../../design/b09-fix-2/r39-shared-contract.md)及 [D57](../../../artifacts/B09/B09-FIX-2/20261121T050930Z-r39-contract-revision/)。下文“新稿”行号均在 `r39-shared-contract.md`。沿用写 R30–R39 的审查会话，未参与 §57 起草、实现或登记；没有切模型、创建 Agent 或委派。shell 可见 `PI_PROVIDER=openai-codex`、`PI_MODEL=gpt-6.2-astra`、`PI_SESSION_ID=01a1f735-18f3-774a-92c3-fcf0a825666f`，不是后台模型身份认证。
- 实际 HEAD `419323634caa5a0141882bf9567b378fd05209ee`，`main...origin/main [ahead 1]`，index 空。29 个 tracked 修改、342 个未跟踪文件。完整 porcelain v1 NUL 流 15,041 B / `bce84a0fe5aba1620d8a382c0f2eba84893654659f87c1bbccde8025b4d8e9fe`；去新稿还原 §56 的 `98e9999b8de883520464c9f443d89df95ed633434401b316d2c88f40905f9088`。除一项排敏路径外，逐份读了 341 个未跟踪文件的原字节作身份核对；入场按上述路径序 `JSON.stringify(path→sha256)` 的 SHA-256 为 `8d5ab2e3661f3d3f5e8a02108bf22f81ec8a7315bb9cc3e935e7ea7825147ded`（包含追加前的本报告，不是产品指纹）。§47 的 13 个增量源/测试原已未跟踪，不算 §57 新实现。
- 独立取排除 PowerShell/`.env` 类路径的 HEAD binary diff：**1,615,556 B / `75264ad77bbd6a31ddcf4ab47a9df0b71b707ca9def5c35b3276a138aee9f473`**，`diff --check` 无输出。与 D47 `final-public.diff` 分块比对，29 块中只变 `docs/harness/status.json`；排除 status 为 `868227f2acf3e76b9c0718a56506302c7bdfc9c813b7acd2b17cdaf76a4effdd`。D57 entry 的 1,615,440 B / `d7e16c3f…` 是同步前值，post 才匹配现场。不以路径状态或 tracked diff 代替未跟踪稿、ignored 构建收据和工件内容。
- 新稿实物 **101,958 B / `9e50195af543517c383ac44f83c951e3946a6ddb859b862fa75ffaa18a2d88b3`**。旧稿 87,110 B / `fd81a66b35a39819c2f1d4c265bd7f3e7771dfbf69ca28a9c44542829ea12fda`，no-index 比较增 58、删 35 行。轮次/current/status 分别 **160,240 / 2,284 / 865,560 B**，SHA-256 `d56307770493c01a0e548bb18661fe018a9489b58c60a09d3091661ea9b9e794` / `23a6d60314d91a766a2b0c63fcae1d7cba371fd9ac412adbce6ed555fa1501a5` / `ff12ed91c147ca57b167889c5f2316b4af35dd420097c8e12175a1e3c352f7fe`。轮次旧前缀匹配，只追加 8 行 / 2,492 B。用 HEAD 与 D47 的 status hunk 还原 §47：`repairRound` 外相同；16 项任务依赖/状态与 §47、D57 entry/post、current 相同。机器登记仍是 R30 审 §47、R39 审 §56，`appliesToRevisedContract=false`，未预记 R40。
- D57 九件逐份核原字节。`entry.json` / `post-sync-checks.json` 为 `96fa71b41bcbb6b6179fd17bd8ba7ce35510d113681747f8f9d2b465172f4833` / `24ec3b618789f9ebe3e0e419f13ac25eff57b88e12981245d4a16517df199d56`，`check-sync.mjs` 为 `9c4d873ee1d8f3a8381321940628522a8fdcfaf39f440a8b679ad654c4460a95`；最终 `design-static-check.mjs` / `.json` 为 `ede96f8f89c3c615b11b9ad4b2cb2ae69dafb6aecb37cfaa57547cfeeebfc6bc` / `e6fac8652e34bbc4a0873606e30fe0e3d6a1a01db962357cd9a1c747d2f84354`，stderr 空。`first-run-static-error/` 原脚本 `e176a03aafcb4daae1afe1e56cac0c62db1cdac18d33618e0110e4e1fa86493f`、stdout 空、stderr `1ab14d66c760a516f4c7019cb15cb1165258333c5f28e9ecb8d7cf7b9608147b`。原错误是 xref/trailer 匹配的 `assert.ok(m)`；后版接受 trailer 后实际空白，限在 Info 对象内解 UTF-16BE hex 标题。登记 Node 24.22.2、先 exit 1 后 exit 0，不是业务 RED/GREEN；本次没运行这些脚本。
- 重新枚举并散列 294 源、1,654 编译输入、157 输出，核 303 个物理前像及 845/673 个冻结件。D48–D56 各 3/6/6/9/6/6/6/9/9 件、D49–D57 各 8/17/11/11/13/15/22/19/25 项静态输入匹配。§47 产品 source `58a0a82bfd9f00093d3ed2e23365d289fb399c3a152bbb7d7b5c7ce2b92b3972` / ignored `services/host/dist/build-manifest.json` `2549c1d588d568a2d750e97605c126b79b41bc690964e00b18cf0d58b764ba88`；`review-fingerprints.json` 197,058 B / `88da5cdf894c9a75079f041fffdd90a603378ab15777a3ec4b035789e1655ed8`。下述 D47 指 [§47 自有封存材料](../../../artifacts/B09/B09-FIX-2/20261119T183245Z-r29-cross-layer/owned-controls/label-reason/)，借其公开字段作对照，不把旧 Run 当作已运行的 W2。

### 判定表仍需修订的地方

**R40-01 · P2｜后笔还有保留槽，就能证明前笔的投递发生在 case 容量耗尽前。** 新稿 `:9–12,223–225,238,260`；D57 `design-static-check.mjs:191–196`；`tools/analysis/collect-analysis-evidence.mjs:226–227,363–370`。`capturedCasePhases` 只增不减，满了以后不会又给后笔 127 槽。沿 D57 自己的第三组：首笔 `w=[1,2,2,0,4,1,1,0]`（显式首通知时 k=0；本笔有截断，仍已见两个不同 grant 内 fetch），次笔 `w=[1,0,0,127,4,2,1,0]`。D57 把首笔已占下界降为 0，得 127。若首笔已用尽容量，次笔一条也留不下；若次笔确能留下 127，首笔那两次投递必各消费过一槽，**至少 2+127=129>128**。无须取得任一 phase 原件。合规截断位单独不阻断首笔局部裁决，所以不能靠“不会有第二笔”消解此例。

最小修订：在 Ledger3 开始按笔序检查容量；区分“曾投递／占用采集槽”和“仍有安全原件可读”。对任何已证其后还分配了槽的前笔，至少算其不同合规序号及已证额外投递的占槽数，与 `k/A_i` 取不重计的下界；后笔没有正保留证据时，不把满额以后的观察硬加成第 129 个**已保留**槽。Result3/Eval3、导出及历史读同表。首笔无损仅一见证、次笔 127 的原合法容量对照保留；`f&1` 不因这个判断自动成为财务拒绝。

**R40-02 · P2｜候选原形不唯一，也可能只剩三个合法摘要；已证存在的 `confidence` 还必须计回修复输入。** 新稿 `:85–88,147,162–174,193–198`；Candidate2 schema `:411–466`，`services/host/src/analysis/validation-report.ts:450–472`，`repair-feedback.ts:25–39,127–150`。所有原槽均已唯一保留，去 confidence 的包装 `B=24,561`：剩 15 B，除 `,"confidence":` 的 14 B，只能再放一字节数。在 `[0,1]` 中规范序列化只有 `0`、`1`（负零同 `0`）。连同缺字段，**恰三个候选规范字节串**。用 D57 的七区 12 claim 载体复算，三个内对象摘要分别为 `cf10b95aec5726eb7e8e94b2a76c6dc07e8b31283b68d84ff9510cafddda020f`、`085f7457ca56c2b8fe52f45508b3f7c9fc277c3ecdbb71e0b8b6badfb6ec274c`、`67072d0b294cde6cab7aa130b7d8ea1653c24f95244879cd82d90cc3742722f9`。`confidence:0.1` 的摘要 `5b9cd494921f3b9b0514128c8f0268f203537f24a3d327bb7ad1aed7d859c641` 对应该包装 **24,578 B**，不能因“有多种原形”留作相容。三种合法分支均不可先排除，不能只试缺字段就判假。

另一后果与临界尺寸无关。原槽齐全时，若无字段分支的规范摘要与声明不同，则相容的原稿**必含** confidence，即使不知道取值。`repairCandidateMatches` 检查 `base.confidence === value.confidence`；选中非 fatal 修复能证明首稿也含它。D47 实物选中内对象的无字段摘要为 `3ad24ac9a8d26e97de730731de4502e4bd52e0b1cee614a24842d3d887fe640f`，与原账相符（包装 3,399 B）。只作配对：同形两笔都带 `confidence:0` 时选中摘要为 `751c3a9e0d17189f0e534e5aa69bf71cb3394ed3578933d956f2157b9cdf5ee1`，包装 3,414 B；不改变局部规则，须各绑各自的候选/报告摘要。该字段在反馈内至少增加五量 `(15,17,2,32,13)`；D57 同形文件下界变为 **`(8311,8877,549,17190,7585)`**。`[8298,8860]` 可过原五界，却不是此分支的测量。条件首用 43,720、余 21,816、费率均每百万 1、contextWindow 32,768 时，两份各加 2,048 输出至少 **21,850 tokens**，仍少 34。实物首用仍是 100。

最小修订：文件、事务、缓存及历史共用“允许分支集合”检查。分支确实很小时穷尽；一般情况只正向比已知原形、传播能证明的存在/缺席与下界，不枚举浮点数、不从不透明摘要猜值、不重建省略槽。Host 仍按实际首稿作预留；原稿无字段、余额充足及 R38 合法 partial 不误拒。

**R40-03 · P2｜同一字母表的引文仍可能已证不能重叠；带源的必选数也不能让必跳过的块占据前缀。** 新稿 `:126–145,174,178–180`；`services/host/src/analysis/context-builder.ts:108–142,211–271`；D57 `design-static-check.mjs:116–139`。无源 overview、`T=S=1`，七条已接纳引文各 2,048 ASCII B，每条仅首位一个 `X`，其余为一个 `b` 与 2,046 个 `a`，七条的 `b` 位置各异。逐字符最大次数之和只得 2,048。但同起点须同串，异起点若重叠，后一个 `X` 就会在前串内部，矛盾。故无需拼接、猜顺序或检查源文本，就知同块至少有 **14,336 B**。候选包装 16,037 B，在原界内；仅加 overview 模板就 **16,849>16,384 B**，builder 不可能声称已选这一个块。七次同一串或确有前后缀重叠的引文不可直接相加。这是候选语法/共享上下文对照，不冒领固定 M1 样本身份。

带源另例：overview 排名为一个长 `Metadata` 块，再两个 1 B 非空普通块；`T=3`。首块正文 16,393 B，单独也必跳过。即便取 D57 同一最宽元数据，用三个真实索引外壳与至多 160 B 首预览，两短块一起的基础 raw 上界也仅 **13,140 B**，故 `S=1,truncated=true` 不可达，`S=2,true` 可达。将前缀里的最大长条目当作可能的先前入选会漏掉这个证明。最小修订：无源给显然互斥的出现位置计不重复的保证值（如唯一首标记的等长不同串，重复先去重），不求任意字符串的最短拼接。带源先排除必不 fit 的条目，再求剩余前缀；也可按旧元数据**编码长度**的有界可行区间核同一贪心选择及 flags，不猜旧字段内容。先核基础提示，再谈修复；真正太长、无 detail 匹配或工具另取仍合法。

**R40-04 · P2｜即使缺 `budget.json` 或 caseClock，较早的 case 截止也能确定 policy，而不仅是额度上界。** 新稿 `:92–100,112–120,255–257`；`tools/analysis/collect-contract-evaluation.mjs:235–258,309–327`，`services/host/src/analysis/orchestrator-v2.ts:97–118,148–164`，`attempt-ledger.ts:554–574,632–656`。`H≥P`、`E=min(D,H+T)`、`T=min(45000,D−P)`。若已绑 `E<D`，取 `T=D−P` 会有 `H+T≥D`，不可能；故 **`T=45000,H=E−45000`**。任何已授笔在时刻 A 更有 `0<E−A≤45000`，只持账也能核；等于 45,000 时 `T=45000,H=A`。不能等两项时钟附件都在才核这些结论。

已证固定首案，policy 另六个字段全定。D47 conference 的 `E−B=45,378<D−B=60,000`；用 `(maxAttempts=2,maxRequests=4,maxToolCalls=16,maxTotalTokens=65536,maxOutputTokens=2048,maxCostUsd=0.1,timeoutMs=45000)` 正向复算规范对象摘要为 `cf185912c1026fe6de21392fe5241217b718cf98286c1442f3a78800fbb281dc`，与账相符；仅改 44,999 得 `66adbe1833e1a024a5f39e9e009ff762c1d00dd0d99e46af1b1526252fbef76f`，不是“policy 原件缺”。同根两案若前案已知花了正 token，后一 policy 的 `maxTotalTokens` 必变，也不能沿用相同的 `identity.budgetSha256`，哪怕个别精确值尚缺。最小修订：Ledger3/Result3 核账内时差，Eval3 先交叉已知窗、案序、已核前案小计与 policy 摘要；确定全对象才前向算，不逆散列、不补附件。`E=D` 的晚准备（如 `P=59000,H=59100,T=1000`）不得强取 45 秒；两份确实等值的 policy 不因案号不同就必异。

**R40-05 · P2｜不同候选、只剩首报告，也可能已确定次笔接受报告的每一个字段。** 新稿 `:65,80–88,147,246–247,257` 明说不同候选恰一报告时“不假定其布局”；`services/host/src/analysis/validation-report.ts:330–359,473–514,518–538,608–635`，`repair-feedback.ts:127–162`。非 fatal 次笔已通过修复冻结，其 section 顺序、claim 数、label 数不是未知；只有 target label 的 dimension 可改。首报告仅拒 claim 而没有 label target，次笔账报 `accepted`，则 layout 全等，issue/拒项/未遍历项均空，`truncated=false`，`acceptedItems` 是**按遍历顺序**的所有槽；次笔 ID 与不同的 candidateDigest 已在账内。无需次报告或 Result 就能散列。

D47 首报告仅拒 `s6.c0`，三标签均受保护。用首报告和两记录推出次接受报告（不读次报告作输入），得无 LF **1,102 B / `a423b03ae97ce27be738b0c0b03b0ba420c6370ba9b83971211a4a2a221133ef`**，再与封存次账/原件交叉一致；原附件字节 hash 是 `d84cca00…`。仅颠倒 `acceptedItems` 得 `0225af4ff4949e9725ee3d6c3d1b8ee3542e25f022f7de56f210b0df5972a4c9`，也与首报告摘要不同，但不是这次修复的次报告。反向若只有次笔非 fatal 报告，至少仍能将已知 section/claim/label **数量**代回首稿反馈骨架，不退到“每区一个 claim、分类可空”。最小修订：按非 fatal 冻结传播布局；接受分支确定时核规范摘要，局部有未知时只传已定字段。改变目标标签维度、次笔仍局部拒绝、G01/G02 或真实 R01 均不能照抄整份接受报告。缺附件仍缺证，不能藉复算给成功准入补件。

**R40-06 · P2｜一个槽没有遍历完，不表示其中较早的 number 也没有遍历完。** 新稿 `:67–78,149–157,186`；`services/host/src/analysis/validation-report.ts:473–504,514–538,552–581`，`packages/contracts/src/analysis-contract.mjs:426–440`；D57 `design-static-check.mjs:198–199` 只按规则 ID 作基数例。已录 `N01@numberIndex=1`，说明同 claim 的 `n0` 存在且遍历已结束；若此前无 `N01@n0`，`n0` 必有同块 citation。`n1` 的 N01 恰说明其 ID 不属于**任何**本 claim citation。故不必另有 V02/N02–N05，单这组路径前缀就证 **T≥2**。

可达前缀：首区 8 个 claim 的坏 quote 共报 `7×8+7=63` 个 V02（均可同一块 A）；次区一条 claim 引 A 的 `0`，`n0` 指 A 并通过，`n1,n2` 均指 B。第 64 条是 `N01@n1`，下一条才触发截断，所以此槽是第一个 unvalidated。静态包装 7,095 B；`T=2` 可有此拒绝报告，`T=1` 则 Host 不可能得到同一前缀。其他 claim 的 V02 不能借给这一槽。最小修订：以 `(slot,检查阶段,numberIndex,规则序)` 为已遍历边界；对确已越过的 number 用 absence，对同一未完成 number 之后的规则和未到槽不作负推断。`T=1`、本 claim 有理由但无引用、`N01@n0`（或连续两数都 N01）仍合法。失败 Eval3 只要已有报告与 T 就核，不要求先有可发布 Run。

**R40-07 · P2｜固定双样本的页域和解析配置比通用发布器更窄。** 新稿 `:7,94,131–137,182–186`；`tools/analysis/collect-contract-evaluation.mjs:271–287`，`services/host/src/parsing/parser-service.ts:39–49,92–96,158–176`，`services/parser-worker/src/pdfjs-text.ts:254–264,282–305`，`services/host/src/import/import-service.ts:80–90,419–448`。对已经证明固定 M1 路由和 PDF 原字节的文件，重核两自有 PDF 的 xref（1730、1746），trailer `/Root 2 0 R` → catalog `/Pages 1 0 R` → 唯一 kid `5 0 R`（`/Type /Page`，父为 `1 0 R`），`/Count 1`。两案 `pageIndex` 只能为 **0**，不用读库或跑 PDF 引擎。D47 conference 同块六处若一致报 `1/approximate`，v8、同块恒定、通用页号范围都对，仍是不存在的第二页。固定 collector 没有 parser config override：即使只绑定到默认 producer、不知具体页树，已知 `T≤20,000`、页号小于 1,000；新稿写的 50,000 是通用上限。`T=20,001` 不能由该默认 worker 登记。固定新库的 `paperId/documentVersionId` 又是 `randomUUID()` 的 v4，不是 parse/block 的 v8，也非任一通用版本位均可。

最小修订：先取通用域，再与**已证的**导入/解析配置、原 PDF 页域相交；在失败文件、选中引用及带源事务/历史分别按手中事实核验。多页 PDF 的第 2 页、另一合法配置或非此新库来源不套双样本限制；版式、实际段落与坐标质量仍只凭原 parse，不凭“第一页”认证定位。

**R40-08 · P2｜固定新库没有继承分类或人工覆盖；这是来源事实，不是给人工标签加 V05。** 新稿 `:7,137,182,193–196`；`tools/analysis/collect-contract-evaluation.mjs:271–297`，`services/host/src/import/import-service.ts:94–149,419–448`，`services/host/src/library/metadata.ts:93–100`，`analysis/source.ts:26–60`，`analysis/classification.ts:18–44,47–119`，`storage/database.ts:645–653,876–891`（后四个简称均在 `services/host/src/`）。固定本地首导的 `bibliography` 无 candidate，`rawLabels=[]`；新库默认 `classificationOverrides={}`，之后只有自有 note；analysis 取源前未提交另一 Run。因此选中快照的分类内容应恰是本 Run 已接纳标签的分组，五维均 `manual=false`，无继承项/旧 subject、无截断或跨来源冲突。模型 raw/normalized 未变不能证明一个 `manual=true` 是真的。

D47 conference 的 `topics` 实物是空值、空候选、计数 0、`manual=false`。只改 `manual=true`，其余全部不动，仍是通用分类结构；按“若 manual 就以保存的 values 为 override”复核会保留空覆盖，原候选摘要、各槽、证据及比较命中数都不变，而该源无法产生它。最小修订：固定来源已证时，文件/历史可用原分组器以**已证空**的继承和覆盖重算整份分类；发布仍核当次真实冻结源。普通库确有人工空覆盖时 `manual=true,values=[]` 必须可读；不查今天的人工头替换旧值，不擅删人工分类或 notes。

**R40-09 · P2｜安全 notice 已能证明 profile 必错时，unknown 也得保留协议故障，不能只比较 `f&16`。** 新稿 `:28–40,223–226,236,248–260`；`tools/analysis/collect-analysis-evidence.mjs:99–120,128–183`。仅持账就有一例：G=4，`w=[3,1,2,0,4,1,16,0]`。首安全显式通知存在；置 16 表示 `h=2` 大于有效请求声明，所以该声明必 `<2`，违反 W2 的最小请求数。财务 unknown、原预留、无 Run 都不能使 `f&4=0` 变正确。只因未知消费就不核声明，丢失的是一个**已确定**的协议拒因。

另例：同根较早合法 known 的收据给出 2 请求/2 工具，后一笔首安全 notice 摘要相同，即使两原件皆缺，也知后笔通知声明 2 工具。若后笔 `e=4,h=0`，则 `4<2+2×2`，无须知道 usage 就应置 4；只核“`h` 未越请求声明”不够。对照 `e=6` 只过数量、不证顺序，forced 仍 unknown；反之只有 `h=3` 越声明，不足以推出该声明 `<2`。一个可独立核的正例：首通知来自正常返回、已裁决、`e=4,toolCalls=1` 时四个投影事件唯一，只能 start/submit-start/submit-end 无错/settled，序号 1–4。若沿用已绑定的原编码 `JSON.stringify(events,null,2)+'\n'`，正向 event 文件为 **301 B / `3df13e48d88fe759b2e621c861e40ba817c6f7c2104c73af895559ce5624de58`**（D47 两次确实同值）；不是“有四条就一定成功”。最小修订：把首通知**可证明的声明范围**与事件截面一起送同一 profile 谓词，包括由标志或同摘要已核材料推出的字段；确定的编码可反证错误附件摘要，不能补原件、认证 delivery/退出、或将 unknown 结算成 known。

**R40-10 · P2｜跨案还需区分文档快照摘要、软件源指纹与缓存键。** 新稿 `:204–216,242–257`；`services/host/src/analysis/context-builder.ts:105–107,210–220,272–294`，`orchestrator-v2.ts:68–73,122–164,467–490`，`service.ts:103–127,139–154`；`storage/database.ts:772–813,865–891`。在本契约的 SHA-256 内容绑定前提下，`Result.sourceSha256` 是含文档三元组和 paperId、块、元数据等的冻结**文档快照**摘要；`Ledger.identity.sourceSha256` 是**软件**源指纹。`Result.cacheKey` 的输入也显式包括 PDF hash、文档版本、原 parse 及文档快照摘要、scope 等。两个已绑定的不同 PDF 的 Result 不可能共用非空的文档快照摘要或 cacheKey；同一软件指纹则是正常的。无需在今天的库重建源，也无需从 hash 求原内容。

原 D47 两案的 Result 文档摘要为 `1e8bf48e…/1f2b5a10…`，缓存键 `ade7b8f2…/c925a7b1…`，两账的软件源均 `58a0a82b…`。仅把后一案前两项中的一项报成前案值，不动两案各自的候选、报告和选中收据；新稿的跨案表对这些列均无判定，发布时比原 source 或真实 cache 入口却不会生成这份对应关系。最小修订：在已绑 Eval3 根按**摘要对象**核相等所蕴含的必含字段；有原冻结输入/配置时按原版本重算，非 force 命中另核实际所求 key 和版本。单独历史 Run 不扫全库，不要求文档摘要等于软件指纹。原文档/上下文不变的重复 Run 可同 key，不据同 key 合并账单或证明本次新执行。

### 原例复核、证据强度与交接

- R39-01 的 24,562/24,561 B 分界、R39-02 的互异 ASCII 字母 14,336 B 与单 `Methods` 块即使按最宽元数据也仅 12,783 B 均成立。R39-03 的绑定标题为 27 B（另一案 29 B）；D56 修复五界加元数据 `(34,28,2,62,40)` 及两处可证明数字的非扩张量后确为 `(8296,8860,547,17158,7572)`，两份至少 **21,816**。R39-04 的首案 4/16/65,536/0.1、以及仅四处摘要加固定段就达单份 2,518/3,053 B 成立；独自按 D57 有界字段骨架复算最低 detail/overview 为 3,857/5,283 B。这些都不是测得的模型请求体。
- R39-05 的**无损**首笔两条加次笔 127 原例已排；R39-06 同槽 V02+N01 证明异块、R39-07 非 v8 或 `exact` 非此发布器产物、R39-08 两案非 fatal 的候选三元组和选中收据的 response 字段、R39-N1 摘要前 fatal 的前向检查均获答。独立规范编码 G04（overview，conference 首笔）为 857 B / `176c875b608af447234a90fc0c2c65f0ea5b6eaba4d04b52fa7f0846eb446a14`，G01 为 `aef696e0fced00ae7afdaaab959ea82b038d5671451c7343f6ddb3be2ce57606`。不能用匹配的合成对象补缺失的报告。R40 不重新打开上轮原例，把不同触发条件列在上文。
- **额外的带源对照，非对无源文件的要求：** D47 conference 的冻结 parse blob 5,925 B / `47bce25fb2b579454cb3d4eabecf1d8a68f99ca77d87e9fd9818250df9862fe8`；从公开发布字段核回 parse candidate 的规范摘要 `1ddf84a03a80397c4ad2806bfe7b5db10e9341cc80bacfa75064898498504532`、派生 parse/block ID、原文档/PDF 和页。不是从别一 Run 的标题或相同 PDF 猜此 parse。七块正文各 88/73/71/69/83/82/55 B，均在 160 B 内，`I=S=T=7`，index 预览及入选正文在两处各实有 521 B。只折算长度：本次导入/模板/两集合齐证的基础 `(L,W,d,s,g)=(5108,5316,195,10424,4913)`；用它**替换** D57 对同基础的保守贡献 `(4390,4598,195,8988,4028)` 而非再加一次，原无 confidence 例的修复可证至少 `(9014,9578,547,18594,8457)`，两份 **23,252 tokens**。该额外材料是封存的解析对象，不是 Eval 根每次必有的附件；既不认证原私有修复稿，也不证明实际花了 23,252。读的是自有不可变文件，无 SQLite 连接、无 PDF 引擎、无模型调用。
- 入场 R1–R39 为 **749,699 B / `f90e2bd9d897b480ccdce5f896beced34e38ca24ecdaa2d4232d84af9bc3ddba`**；R1–R38 的 724,966 B 前缀仍为 `c05c07a4312dffb0f74e2afaa3e3b88d8efeb5347fa24340405ea4970fd561a5`。本次唯一仓库写入是其后追加本节。未运行产品测试、构建、collector/verifier 或任一工件脚本，未开库、联网、使用凭据、改 index/status/Gate。旧 **1,536/1,536、133.926 秒／十组**仅属 §47，非复跑、非正式 B09 300 秒测试。严格 A 全源与 B01–B09 九叶 `not_run`，正式计数/退出 `null`、0 正式工件。FIX-2 `review`，父 B09 `blocked / needs_evidence`，三 Gate `not_started`，`liveAuthority=false`。
- 本轮不新增跨平台、历史功能、备份或外部服务实证。历史四字段应显示或标缺，不以导入日代发表日；冻结事实、AI 修订和人工头/notes 分开，读历史不唤模型。备份仍需一致 SQLite 快照、GC 固定后提交 manifest、恢复新目录；DOI 公网固定地址/逐跳验证与内网备份分域，秘密不入参数、日志或证据。依 ADR003→002，B02/B13/G-B 可用 Windows 开发机真实随包报告，但须核包内 runtime、单独授权系统凭据跨进程读且仅清自建；干净无 Node 的 VM/小范围分发在 V01/V02，macOS/Debian 原生验证延期不免代码与独审，三端 Actions Release 产物和签名条件到发行验收。构建不是功能验收或发布授权。

**交回原实现会话。** 请登记 R40 只审 §57/D57，在同一张 W2 表修订上述十处，逐行标出 Host、Ledger3、Result3、Eval3、事务/缓存/历史持有哪些证据，何时应判反证、何时仍缺原件；保留合法失败、既有正对照和硬限。提交有准确身份的新稿独审，不回写旧稿/原件。契约检查点之后才先补 R29-01/02 的实际离线 Host／collector／verifier／自有临时 SQLite 业务 RED，再统一整改、回归、同一新 source/build 集中复审 R29 九项。两类 P2 未独立消除且依赖未齐前，继续暂停同类分支补丁和 F06，不重做 §47/F02。M1、FIX-1 §50 两锁定 SDK 协议的真正终态（ACK 非 settled）、SDK-R 三项、S1–S7、适用包/实证、F09/F11 与 F10 新 D2 仍欠；不推进 Gate 或发布。

## R41 — FIX-2 §58：R40 后的共享契约与 D58 静态证据独审（2026-11-21 UTC）

**仅对 §58/D58：`changes_requested`（9 P2）。** R40 的十个原例均有对应修订；带 `confidence` 的 **21,850 tokens** 与另有同次 parse、无该字段的 **23,252 tokens** 是两个不同条件的预留下界，都不是消费。仍不能据此进入产品整改检查点。例如，首笔已知消费可以给同配置的最高费率定下界，使一次看似有 token、也有正金额余额的修复根本不可能获授。以下是设计判定的静态反例，未观察到真实超支、错发、数据损坏或 W2 执行。**产品最后独审仍是 R30 对 §47 的 `changes_requested`（6 P2、2 P3）。**

### 对象、独立性和现场核对

- 依据 ADR003→002、`AGENTS.md`、`status.rounds.B09.repairRound`、[轮次 §58](../rounds/B09-FIX-2.md#L766)、[current](../rounds/B09-FIX-2-current.md)、FIX-2 计划/执行修订及 [R29 停止条件](../../plans/2026-11-20-b09-r29-cross-layer-acceptance.md)，本次只审[新稿](../../design/b09-fix-2/r40-shared-contract.md)及 [D58](../../../artifacts/B09/B09-FIX-2/20261121T094405Z-r40-contract-revision/)。下文“稿”均指该文件；D47 指 [§47 自有 label-reason 冻结材料](../../../artifacts/B09/B09-FIX-2/20261119T183245Z-r29-cross-layer/owned-controls/label-reason/)，用来核字段及编码，不给旧 Run 换版本。沿用写 R30–R40 的审查会话，未参与 §58 起草、实施或状态登记；未切换模型、创建 Agent 或委派。shell 可见 `PI_PROVIDER=openai-codex`、`PI_MODEL=gpt-6.2-astra`、`PI_SESSION_ID=01a1f735-18f3-774a-92c3-fcf0a825666f`；这不是后台身份认证。
- 实际 `main...origin/main [ahead 1]`，HEAD `419323634caa5a0141882bf9567b378fd05209ee`，index 空。29 个 tracked 修改、343 个未跟踪文件；porcelain v1 NUL 流 **15,089 B / `8fb3ed1cde1b20b3dd7ffcda18b6b2da092b4daa19e7f2019b9e7177f60d0411`**，去本轮唯一新稿还原 §57 的 `bce84a0f…`。未读取或散列排除的 PowerShell/`.env` 类内容；342 个非敏感未跟踪文件逐份核实原字节，按上述路径序 `JSON.stringify(path→sha256)` 入场为 `3801d9332d9b4236e1fa395c5d95ce714277e718b5b4f38486284a74d3533e68`，不含本报告为 `271f59a383def8d4fd72d7278e344c3b79676d140a630e38f009a53285369a7d`。这不是产品指纹。按 §57 旧轮次/current、旧报告前缀还原未跟踪映射，匹配 `8d5ab2e3…`；§47 的 13 个源/测试不是本轮新增。
- 实取排敏 `git diff HEAD --binary`（无 ext-diff/textconv）：**1,615,580 B / `e4a7cde25a67024f46c3a5c3e50341da850eda1605e44aef0a9ee2a28c1d26ad`**，`diff --check` 空。与 D47 `final-public.diff` 的 29 个块逐块比较，仅 `docs/harness/status.json` 不同；去 status 为 `868227f2acf3e76b9c0718a56506302c7bdfc9c813b7acd2b17cdaf76a4effdd`。D58 entry 的 1,615,556 B / `75264ad7…` 是同步前值，post 匹配现场。由 HEAD 和 D47 status hunk 还原后，`repairRound` 外相同；16 项任务的前置/状态与 §47、D58 entry/post、current 一致。机器登记 R40 审 §57、`appliesToRevisedContract=false, implemented=false`；没有预登记 R41。
- 新稿 **119,835 B / `e42a312146fcf4c2056c8c3e210a39a659ea435a4d9ea8444c71f0764aeac2fe`**；上版 101,958 B / `9e50195af543517c383ac44f83c951e3946a6ddb859b862fa75ffaa18a2d88b3`，no-index 增 90、删 40 行。轮次/current/status 分别 **162,822 / 2,154 / 865,583 B**，SHA-256 为 `0becce1110527c235fdf70b6b520e02653c2923b8214176b9fb989a387fb3d6f` / `938a0ba83adb626510fa7abb52c73c398d26740b92acbc633ab1e178b213d6f0` / `ad1116cac342a3b5a85f6e249ed137f88c0344d296c9c0f9191c1329db20dd0a`。轮次仅追加 8 行/2,582 B，旧前缀未变。入场 R1–R40 报告 **776,543 B / `c6952ecc0289b07934b6230e416df6232dfa2adcbabf70ceb068dbf78e7656cf`**，其中 R1–R39 的 749,699 B 为 `f90e2bd9d897b480ccdce5f896beced34e38ca24ecdaa2d4232d84af9bc3ddba`。
- D58 十二件均核原字节。[entry](../../../artifacts/B09/B09-FIX-2/20261121T094405Z-r40-contract-revision/entry.json) / [post](../../../artifacts/B09/B09-FIX-2/20261121T094405Z-r40-contract-revision/post-sync-checks.json)：`8dd8ca0c43cdb63750612d293143405134e0b23dd9b3c5dab4376952358b379a` / `7c1f61b9c52718dff6be56f14913d8775217cbd0ccd1b8afd9454520be15e4b0`；`check-sync.mjs` `d41fc9ae98e578aa946b27d6000fe9c5388a6cd83ea4f5c9d9c9bf511a6ee434`。最终 `design-static-check.mjs`/`.json` 为 `bf096703e63ec23998d0fa7b0392eaca17524381f7f030ca468a1c629636af75` / `a303137cb7290bab0a338f6bcfa1cb1a289e91b2e60554d548951f43df300ce4`，stderr 空。首次误取旧 Result 的字段，实际 `[undefined,undefined,7]` 非 `[7,7,7]`，`AssertionError` 在原脚本 `:221:8`；原脚本/空 stdout/stderr 仍在。`first-success-before-slot-refinement/` 三件也在：改取 `rf.context` 后静态成功，最终版另补首窗空槽与后窗饱和对照。登记 Node 24.22.2、exit 1→0→0；本审查未执行任何一版脚本，均不是业务 RED/GREEN。
- 独立枚举并按内容散列 294 源、1,654 编译输入、157 输出；核 303 个物理前像、845/673 个冻结件、D48–D57 各 3/6/6/9/6/6/6/9/9/9 件、D49–D58 各 8/17/11/11/13/15/22/19/25/32 项静态输入。§47 source **`58a0a82bfd9f00093d3ed2e23365d289fb399c3a152bbb7d7b5c7ce2b92b3972`**；ignored `services/host/dist/build-manifest.json` **`2549c1d588d568a2d750e97605c126b79b41bc690964e00b18cf0d58b764ba88`**；`review-fingerprints.json` 197,058 B / `88da5cdf894c9a75079f041fffdd90a603378ab15777a3ec4b035789e1655ed8`。未见产品漂移，不是产品复审。

### 必须修订的判定

**R41-01 · P2｜没有价目原件，已知消费仍可能证明余额不足以续授。** 稿 `:22,94–96,118–126,132,170,293`；`packages/contracts/src/model-security.mjs:681–695,727–757,809–837`，`services/host/src/analysis/attempt-ledger.ts:754–825`、`repair-feedback.ts:61–122`。结算估算按四类非负 token 乘各自费率；续授预留按四种费率的**最大值**。对同一已绑定配置，这两条规则不能各自只在原收据、原价目齐备时使用。

取已定位固定首案/overview 的条件例：首笔 `known=(2 请求,1 工具,10000 tokens,$0.05)`，原 cap `$0.10`，尚有 55,536 tokens、`$0.05`。若最高费率不超过每百万 `$4.95`，任何四类拆分在允许的求和及每请求舍入误差内，估算都达不到 `$0.05`（上界约 `$0.0495`）。故最高费率必大于 4.95。只用稿中四处摘要的旧弱界，修复两请求也至少预留 10,202 tokens，费用已大于 **`$0.0504999`**。Host 不可能授第二笔；账/结果即使没有价目、测量或收据，都不应把这个矛盾仅列缺件。反向也可核：若掌握 D47 的同价四档（均为每百万 1），100 tokens 的 known 估算只能在 `$0.0001` 的原舍入容差内，不必等到知道四类如何拆分才拒 `$0.0002`。D47 实物是 100 / `$0.0001`，不是上面的假设。**最小修订：**复用原结算与预留公式，将已知金额/正 token 所证的费率下界传给同配置的预留，将实际绑定费率给出的估算区间传回 known 账。按原容差向外放宽；零 token 不做除法、unknown 不补价或补账，低下界不证明能授。允许真实低费率、充足余额及单笔纯协议失败的可信结算。

**R41-02 · P2｜前笔不可能因 case 满额截断时，截断标记本身是一次独立投递。** 稿 `:11,255–259,277–283,317`；D58 `design-static-check.mjs:47–62`；`tools/b09-analysis-check.mjs:353–391`、`tools/analysis/collect-analysis-evidence.mjs:363–370`、`packages/contracts/src/model-security.mjs:493–506,535–545`。取首笔 `w=[1,1,1,0,4,1,1,0]`，次笔 `w=[1,0,0,127,4,2,1,0]`，其它首笔可修/额度条件成立。后笔确实保留 127，证明前笔没有耗尽 case 槽。于是前笔的位 1 不能来自满额后投递；在此 capture 中只能来自 `trace-truncated`。它不是那一次 `worker/fetch-start`。稿的 `max(r,m)` 得 `1+127=128`，实际至少 **`1 个 fetch + 1 个标记 + 127 = 129`**，无附件亦可拒。**最小修订：**按位 1 的实际可达成因分支计数；后笔正占槽排除饱和分支后，标记与已证不同 fetch 投递合计，再与已保留数取大，不能把已含标记的附件再加一次。D58 的一见证正对照首笔明确 `f=0`，`1+127` 就这一约束仍相容；若饱和仍可能，不从位 1 硬造标记，更不据此否定可信费用。

**R41-03 · P2｜已裁决的安全显式首通知也能确定整份四事件摘要。** 稿 `:28–30,54,269–275,303–308`；`tools/analysis/collect-analysis-evidence.mjs:42–67,99–120,128–183,338–361`、`collect-contract-evaluation.mjs:154–174,414–454`。稿只列 `p=2` 的确定文件，告诫 `p=1` 不猜晚后缀。但本笔**已裁决**还意味着：首安全通知当刻 profile 通过、无晚事件阻断，关窗后不能再往旧文件写事件。故 `p=1,e=4,knownUsage.toolCalls=1` 且已裁决时，所有四个事件在通知前，后缀必空；晚到的 phase 不是 event。唯一有序投影也是 start / submit-start / 无错 submit-end / settled。独立按原键序及 pretty JSON＋LF 编码为 **301 B / `3df13e48d88fe759b2e621c861e40ba817c6f7c2104c73af895559ce5624de58`**。若两笔都如此，原每笔非空的聚合 `[events1,events2]` 为 **691 B / `95f00a66f02ff8db46bbed15d58176e1bb0918d9536fd1d2aa4a86394ee6920a`**（与 D47 字节相符；不推它的 W2 通知来源）。错误的非空文件摘要是反证，不是等原件来了才可判。**最小修订：**条件改为“完整通知前缀唯一，且另有证据确定后缀为空”，包括正常返回作首通知或已裁决的显式通知；聚合只在所有槽确定且版本规定该编码时正向核。只有 `p=1,e=4` 而无上述条件、确有协议故障或未知尾部时，不推整文件；相符不能补附件或认证 SDK/退出。

**R41-04 · P2｜修复测量缺少由已冻结原槽给出的 raw 上界。** 稿 `:132–133,155–170,184,218–231`；`services/host/src/analysis/repair-feedback.ts:18–40,127–162`、`validation-report.ts:500–508,608–629`，`packages/contracts/schema/analysis-candidate-v2.schema.json` 的 `$defs.label`。五下界及 `body≤13+2×raw−gmin` 只将 body 与一个自报 raw 关联；两数同增仍可能过关。若持同次 parse 与第一份报告、选中结果，剩余原字段有时已有很小的**最大**宽度。

用 D47 conference 公开选中原槽、同次七块与导入元数据作静态配对；这不是它实际首拒 N03 的那笔。设首报告完整、唯一拒项 `l0`，只报 V05，布局给定 `venueType`；第二笔修复全接受。首稿所有其它槽受保护，已证无 `confidence`。首稿 `evidenceBlockIds=[]`；该标签未定的只有 `rawValue`（≤160 个 Unicode 码点）和空白理由（≤128 个码点或 null），不用猜内容。基础 raw 确为 5,108 B；首报告/引导在 `previousCandidate` 之外为 692 B；以两处内容宽度为零作计数原点（不是合法候选）内对象 3,335 B。每码点最多 6 个内层 JSON 内容字节，null 分支也容在这个上界，故 **`raw≤5108+692+3335+6×(160+128)=10863`**。内存的无证无理由首槽对照产生 `[9147,9709]`；把两者各加 3,000 得 `[12147,12709]`，不减任何五项下界余量、也不过已知 32,768 raw/context 界；两份仅需 29,514 tokens，在所取宽裕费率/余额下过预留，但这个 raw 根本不可由该原形产生。**最小修订：**同一编码树对已证基础、反馈外壳、原候选包装上限和剩余有限字段也传保守上界；有原 `repairPrompt` 对即取交集，保留逗号、键、nullable 和跨编码层的实际宽度。未知基础/未保留槽不得代入此样本确值；不重建私人首稿，不把偏大申报解释成真实消费。

**R41-05 · P2｜R01 不能抄首报告的布局，但也不可能没有自己的布局。** 稿 `:58–67,84–90,304`；`services/host/src/analysis/validation-report.ts:149–155,255–279,448–508,626–640`、`orchestrator-v2.ts:312–341`。G01/G04 和 G02/G03 在赋 `layout` 前返回；R01 却只在次候选已经通过全局绑定、scope、归属并形成**非 fatal**局部报告后，才因不保持修复条件转为 fatal。转换清空三个槽分区并替换 issue，**没有清空 layout 或改写 truncated**。所以合法修复尝试后的 `fatal/非空候选摘要/报告摘要`，即使唯一 R01 的 stage、path、首因均对，已有报告若 `layout=null` 或 layout 本身不满足本笔 scope，仍非此 producer 产物；泛型 fatal 形状和重新散列均不能使其成立。**最小修订：**按产生 fatal 的具体阶段分开核 layout：R01 核自身非空且满足原 scope/数量域，不要求等于首报告（改变受保护布局恰可触发 R01）；G01–G04 核 null。不能一律要求 R01 `truncated=false`，因为局部验证截断后再发现破坏冻结也可转 R01；不恢复被替换的旧 issues，不据此选中、回退或退款。

**R41-06 · P2｜缓存键可正算，并不要求手里有完整旧 `AnalysisSource`。** 稿 `:237–246,295–304,326`；`services/host/src/analysis/source.ts:38–60`、`context-builder.ts:105–107,272–294`、`orchestrator-v2.ts:97–116`，`services/host/src/storage/database.ts:772–813,865–891`。`analysisSourceHash` 需要当时的快照；key 构造器却只取快照的**摘要值**、`source.artifact` 七个投影字段、文档/PDF 和已绑定配置/版本/生成参数等。缺原书目头或标签时，可能无法认证 `sourceSha256` 的真值，但仍能反证“这个 cacheKey 来自这个声明的 sourceSha256”。一个 Result 就够，无须另一案撞出相等 key。

独立用 D47 conference 声明的文档摘要、原 parse 的 `id/documentVersionId/pdfSha256/parserVersion/configSha256/objectSha256/status`、原配置和固定 builder 输入，未重建旧 `source.metadata` 或 labels，复得原 key **`ade7b8f2e1eee38094829e9ae50da9301e18f5da1bb4f8f1e81f885499bdc42d`**。其余输入全部相同时，仅把 lifecycle 换为稿中 W2 版本，正算为 **`6a9c53e9c0236aa130766241b38d52c2c2f687273baca08547372da589db8374`**，不是旧 key；这是编码对照，非新缓存记录。**最小修订：**分别列出文档摘要及 key 各自的必需输入，哪个对象的输入已齐就正算哪个；用原七字段投影，不把含 `createdAt/pages` 的整份 parse artifact 误作 key 输入。没有原配置或所需 parse 字段不猜，不要求无源 Eval3 另交 parse；非 force 仍核实际所求 key，重复执行同 key 不合账、不证明新调用。

**R41-07 · P2｜W2 的 Run 与 AI 修订标识也有自己的生成域。** 稿 `:200–210,215–220,251,303–304`；`services/host/src/analysis/orchestrator-v2.ts:123–151,444–472`、`attempt-ledger.ts:654–665`、`result-v2.ts:228–245`；`packages/contracts/schema/analysis-attempt-ledger-v1.schema.json:292–313`、`analysis-result-v2.schema.json:38–56,552–576`。此 Orchestrator 在绑定账**之前**就以 `randomUUID()` 产生 Run ID，生成每份已选 AI section 时同样生成 `revisionId`。二者均为小写 UUIDv4/variant 10，不是任意契约 ID；card/attempt/grant 则各按已有域派生。已入账零笔若声明 `parentRunId='audit'`，没有任何子 ID 可供双射检查，但此路由也不可能产生它；有笔时从这个字符串正确派生 v8 仍不能修正父 ID。另，给同一 section/AI 行一个各处一致但 v8 的 `revisionId`，唯一性、同卡对齐和候选/报告摘要都不反映此错。**最小修订：**在 W2 Ledger 入口核父 ID 的生成域，结果/事务/缓存/历史另核 `analysisRunId` 等同父值、每个本 Run AI `revisionId` 的域及原唯一性。v4 形状不认证随机性或执行；不检查其它 producer、旧 Run、人工修订是否采用这一生成器。

**R41-08 · P2｜固定新库首次发布的 AI 修订不能有父修订。** 稿 `:7,36–46,198,218–220,299–308`；`services/host/src/storage/database.ts:813–832,1008–1057`、`storage/migrations/001-initial.sql:8–11`，`packages/contracts/src/analysis-contract.mjs:7–31`，`tools/analysis/collect-contract-evaluation.mjs:61–94,455–474`、`contract-readback.mjs:9–32`。新稿已用“新库、无旧 Run”排除了分类人工覆盖；对同次不可变 AI 行，同一事实也有后果。写端在**插入前**找该卡上一个 AI 修订。固定新库、每种 section 唯一、只有本次首次发布时，七条的 `parent_revision_id` 和正文 `parentRevisionId` 均须 null。只比正文与行相等不检查历史；例如两处同指本行，复合外键的键存在，`matchesStoredAnalysisRevision` 的父值相等检查也成立，但该写端不可能选到尚未插入的自己。无需到今天的卡头寻找依据。

**最小修订：**事务及独立只读库入口按已证首次发布查这七条的身份、父值及正文；一般 AI 续修可有同卡较早 AI 父，不得改人工头或强置 null。另区分“找到了七条指定修订”和“这次孤立库的净新增恰为 1 Run/7 AI”：现有 `revisionCount=revisions.filter(Boolean).length` 不是全库/该操作的行数对照。按原 R29 的独立行数证据核 1/7 或 0/0，只在已证单写、已知前态和相应提交分支上用；根报告失败或提交后的 I/O 失败不蕴含 0/0。无库的文件只能核所见收据，不能从 `revisionBodiesMatch=true` 推未核的谱系或补读库证明。D47 自有 controls 的行数是旧记录，本次未开 SQLite。

**R41-09 · P2｜已知所有降级条件均为假时，不能把已完成 Run 读作 partial。** 稿 `:54–63,184–198,215–220,303–308`；`services/host/src/analysis/orchestrator-v2.ts:440–450,478–513`、`validation-report.ts:514–581,608–637`、`result-v2.ts:347–367,386–399`。原 writer 的 `partial` 是精确析取：整账未知、选中验证非全接受、选中验证缺证、报告截断、context 截断或原 parse 为 partial。只写“有任一条件必须 partial”漏掉反方向。D47 conference 选中次笔，全接受、各已接纳 claim/数值/标签均无上述缺证，账已知、`context=7/7/false`，同次绑定 parse 明示 `completed`。只将结果状态投影为 `partial`、`validation.numbers` 随为 `unknown`，其它事实不变，单向的结构/带源谓词未指出矛盾；真实 Host 此处只能写 `completed/passed`。首笔曾被拒不属于选中结果的降级条件。

**最小修订：**在有原 parse 状态及全部选中事实的事务、缓存、历史或 Eval3 分支，用同一状态函数双向核；缺一项时只传能证明的方向。真实 unknown、缺证、截断、原 parse partial 均保留，不施加 completed-only 准入。没有 parse 状态的文件不能仅因报告全接受就拒 partial。Run 的 completed/partial 与评测比较、读回、整批通过是不同判定。

### 上轮原例及交接边界

- R40-01–03：原首笔两派发加后笔 127 的 129 槽已处理；D58 正控的首笔无截断。独立规范编码得到缺/0/1/0.1 的包装宽 `24561/24576/24576/24578` 和四个不同摘要，与 D58 对上。同首标记、每条首位以外无该标记的七条互异 2,048 B 串不能错位重叠，同块至少 14,336 B；带源必跳长项不占两个短项的前缀。13140 B 上界不是实测提示长度。
- R40-04–06：固定首案 `E−B=45378` 确定 45,000 ms；正算 policy 为 `cf185912c1026fe6de21392fe5241217b718cf98286c1442f3a78800fbb281dc`，与 44,999 不同。仅用已绑首报告/两账按槽原序复算次接受报告，规范 1,102 B / `a423b03ae97ce27be738b0c0b03b0ba420c6370ba9b83971211a4a2a221133ef`。第 64 条 `N01@n1` 与此前 `n0` 已遍历无 N01 可证本槽有异块；不从未到的检查推事实。
- R40-07–10：两固定 PDF 的单页与默认 20,000 块/1,000 页、导入 v4 与 parse/block v8 分域；固定新库的空继承/覆盖；安全 notice 已能证明的请求/工具不足及 `p=2` 唯一四事件；两案文档摘要、缓存键与软件指纹各按其对象比较。原例均有对应规则；不把 fixture 模型当 SDK 或账单。
- 费用复核：在已证两稿有 `confidence` 的条件分支，五界从 `(8296,8860,547,17158,7572)` 加 `(15,17,2,32,13)` 成 `(8311,8877,549,17190,7585)`，两份 **21,850**；原无字段样本仍为 **21,816**。独立用冻结的 5,925 B parse blob `47bce25fb2b579454cb3d4eabecf1d8a68f99ca77d87e9fd9818250df9862fe8`，七块共 521 B、均在 preview 界内，真实基础五量 `(5108,5316,195,10424,4913)` **替换**旧基础 `(4390,4598,195,8988,4028)`，原无字段分支至少 `(9014,9578,547,18594,8457)` / **23,252 tokens**。没有将两个条件样本累加，未读或保存私人修复提示，未赋予新授权。
- 唯一仓库写入是向本文件追加 R41；未改产品、测试、设计、status、任务图、Gate、封存件或 index。未运行产品测试、构建、工件脚本、collector/verifier 或 SDK，未开库、联网或使用凭据。§47 **1,536/1,536、133.926 秒/十组**为旧限定证据，非本次复跑。严格 A 全源及 B01–B09 九叶 `not_run`，正式计数/退出 `null`、0 正式工件。FIX-2 `review`，父 B09 `blocked / needs_evidence`，三 Gate `not_started`，`liveAuthority=false`。
- 本轮没有新增三端、历史功能、备份或外部服务实证。历史一文一卡的标题、发表时间、作者、第一单位显示或标缺，不能用导入日补发表日；核不可变原 parse/块/页及 AI 修订，不以当前人工头/notes 重写旧 Run。备份仍需一致快照、先固定对象防 GC、最后提交 manifest、恢复到新目录。DOI 的已验证公网地址、TLS/逐跳验证与内网备份分域，凭据不进参数或证据。依 ADR003→002，Windows 开发机的真实随包报告仍须有包内 runtime 及单独授权的系统凭据跨进程读取/仅自建条目清理；干净无 Node 的 VM/小范围分发到 V01/V02。macOS/Debian 原生验证延期不免实现及独审；三端 Actions Release 构建及签名条件到发行验收，构建不是功能通过或发布授权。

**交回原实现会话。** 请登记 R41 只审 §58/D58，在同一张 W2 判定表修订上述九项，列明每一入口真正持有的字段、可证反例和缺件情形，保留原合法失败和正对照。以新稿/新静态材料的真实指纹再送独审，不回写旧稿/工件。契约检查点之后，才先补 R29-01/02 的实际离线 Host／collector／verifier／自有临时 SQLite 业务 RED，随后统一整改、回归，用同一新 source/build 集中独审 R29 九项。两类 P2 未独立消除且依赖未齐前，不恢复同类补丁或 F06。M1、S1–S7、FIX-1 §50 两协议 SDK 终态、SDK-R、适用包与外证、F09/F11 和 F10 同次两案新 D2 仍欠；不推进 Gate。

## R42 — FIX-2 §59：R41 后的共享契约与 D59 静态证据独审（2026-11-21 UTC）

**仅对 §59/D59：`changes_requested`（7 P2、1 P3）。** R41 的九个原例在新稿中均有对应修订。仍有两种影响交付的差异：已经能证明 Host 不可能授予或结算的情况，被留给缺件分支；以及原步骤不可能产出所要求的读回证明。后者在 §47 的两份旧失败报告中已有可核的步骤和引用，不能靠给 `readback.json` 增字段解决。这些是设计反例，不是本次观察到了错收费用、改库或用户数据损坏。**最新产品代码结论仍是 R30 对 §47 的 `changes_requested`（6 P2、2 P3）；不是 M1 或 Gate 验收。**

### 对象、独立性与身份

- 按 ADR003→002、`AGENTS.md`、`status.rounds.B09.repairRound`、[轮次 §59](../rounds/B09-FIX-2.md#L774)、[current](../rounds/B09-FIX-2-current.md)、B09 计划、FIX-2 计划/执行修订及 [R29 停止条件](../../plans/2026-11-20-b09-r29-cross-layer-acceptance.md)定位；只审[§59 新稿](../../design/b09-fix-2/r41-shared-contract.md)（以下“稿”）及 [D59](../../../artifacts/B09/B09-FIX-2/20261121T125521Z-r41-contract-revision/)。D47 指 [§47 冻结目录](../../../artifacts/B09/B09-FIX-2/20261119T183245Z-r29-cross-layer/)。沿用写 R30–R41 的审查会话，未参与 §59 修订、实现或登记，未切模型、创建 Agent 或委派。shell 可见 `PI_PROVIDER=openai-codex`、`PI_MODEL=gpt-6.2-astra`、`PI_SESSION_ID=01a1f735-18f3-774a-92c3-fcf0a825666f`，不是后台身份认证。
- 入场 `2026-11-21T13:54:41.426Z`：`main...origin/main [ahead 1]`，HEAD `419323634caa5a0141882bf9567b378fd05209ee`，index 空。29 个 tracked 修改、344 个未跟踪文件；porcelain v1 NUL 流 15,137 B / `dc9e894dc1d72f3ab7256157f10ec2e2f85ef8c8aa7bc890730c0de0c7f1889b`。除排敏 PowerShell/`.env` 类外逐份散列 343 个未跟踪文件原字节；按 Git 路径序 `JSON.stringify(path→sha256)` 为 `f9171b14b446d76a1788a1fad907ba9676f7484fe1cb9485306f1976182c7aba`，不含本报告为 `140eed4e6568d33a6e03d9b01fb2ef37830d9da406c6d4ea4afc6d8947f76519`。去唯一新稿即还原 §58 路径状态 `8fb3ed1c…`；再还原 §58 轮次/current 和 R1–R40 报告前缀，未跟踪内容映射回到 `3801d933…`。§47 既有未跟踪源/测试不是本次实现。未读或 hash 排除的敏感文件。
- 实取排敏 `git diff HEAD --binary`（无 ext-diff/textconv）：**1,615,512 B / `1a062cd9504e59b2011792e702166a8460323fb7a3e9682a78b90218058f9faf`**，`diff --check` 空。D59 entry 的 1,615,580 B / `e4a7cde2…` 是登记前，post 匹配现场。与 D47 `final-public.diff` 按 29 个实际 diff 块比较，仅 `docs/harness/status.json` 块不同；去 status 为 `868227f2acf3e76b9c0718a56506302c7bdfc9c813b7acd2b17cdaf76a4effdd`。由 HEAD 原件加 D47 的 status hunk 还原，`repairRound` 外相同，16 项任务的依赖/状态与 §47、D59 entry/post、current 一致。机器仅登记 R41 审 §58、`appliesToRevisedContract=false, implemented=false`，不是预先接受 §59。
- 新稿 **132,273 B / `b64d7e73d245b4440839f3044a82f62b0a4775d4898ede700d133c7c5608e50e`**，相对 §58（119,835 B / `e42a3121…`）增 64、删 31 行。轮次/current/status 分别 165,222 / 2,214 / 865,516 B，SHA-256 为 `7284fbedbb689539a4d2ceb9ee747ae44b7c29ebc45c80c90fe7592b410a6b80` / `e1af747e140b657abf979a1cf3268d68fe0bb66acd2f2f0b92ad2d98afb1cc63` / `ad70131ec6a548950074bccd785c7346f3089f83bf439edea6612bbb678234a4`；轮次仅追加 8 行/2,400 B。入场 **R1–R41 原文 799,589 B / `c2802a7a270a97c6af00298123461edef6883536bda63399ef769657d8a128a9`**、3,244 LF，无 CR；其中 R1–R40 的 776,543 B 为 `c6952ecc0289b07934b6230e416df6232dfa2adcbabf70ceb068dbf78e7656cf`。
- D59 六件逐份核原字节：[entry](../../../artifacts/B09/B09-FIX-2/20261121T125521Z-r41-contract-revision/entry.json) / [post](../../../artifacts/B09/B09-FIX-2/20261121T125521Z-r41-contract-revision/post-sync-checks.json) 为 `180dda4d82f598a1f256ccb44a31dded1a51cac95f5fe22d7053323b3f4e6e8a` / `9b25e58cb83ad8019004c2b3e8aac75d862e27562ec9ca0e5dbd20b77c7ca6e4`；`check-sync.mjs` 为 `eddbe1436bb30a23288ba7b386b5be121d7a0669773202db04bd84203320cfd5`；`design-static-check.mjs` / [结果](../../../artifacts/B09/B09-FIX-2/20261121T125521Z-r41-contract-revision/design-static-check.json) 为 `5d2679e8b47e6068a662e2c85d1a353832033346d10f144053b8b3333cc33864` / `652e4b1b410cba0b7104ef3638a7cc0862647e84b59558cdc0b25517411f15b2`，stderr 空。登记包内 Node v24.22.2、原可执行文件 SHA-256 `1c331340fa6cac5e4294725959070a143fa0507195a78ad77eed7943f719aac9`、原静态命令 exit 0；本审查未执行这两个脚本。
- 另从目录枚举/原字节核 294 源、1,654 编译输入、157 输出、303 物理前像、845/673 冻结件；核 D48–D58 各 3/6/6/9/6/6/6/9/9/9/12 件及 D49–D59 各 8/17/11/11/13/15/22/19/25/32/28 项静态输入。产品 source `58a0a82bfd9f00093d3ed2e23365d289fb399c3a152bbb7d7b5c7ce2b92b3972`、ignored `services/host/dist/build-manifest.json` `2549c1d588d568a2d750e97605c126b79b41bc690964e00b18cf0d58b764ba88`，与 D47 `review-fingerprints.json`（197,058 B / `88da5cdf894c9a75079f041fffdd90a603378ab15777a3ec4b035789e1655ed8`）一致。没有发现可归属本轮的产品增量。

### 必须修订的判定

**R42-01 · P2｜已绑定配置确无价目时，连首笔 grant 也不可能存在。** 稿 `:97–109,121–137,337–338,351`；`services/host/src/analysis/orchestrator-v2.ts:137–153,188–211`、`attempt-ledger.ts:492–591`；`tools/analysis/verify-contract-evaluation.mjs:91–100,131–155`。区分“没拿到配置原件”和“原件在、规范化后确无 `pricing`”。固定 W2 有金额 cap；Host 先绑定账，检查活动性，再在 `while`/`begin()` **之前**拒 `ANALYSIS_PRICE_UNKNOWN`。故已核后一种配置的文件，哪怕只声称首笔已授未调用、`w` 全零、`knownUsage=null`、留满 4/16/65,536/$0.10，仍已有授权反证。它不是等待 receipt 才能判的 unknown。旧 verifier 的无价检查在整批成功分流之后；把它原样移到所有失败的绑定入口也不对，会把零笔真实失败拒掉。

**最小修订：**在按实际配置判断的“注册绑定／授予”两行分开写：若无价已证且 cap 存在，已注册、尚无 grant 的失败可读；存在任何 grant 则拒其声明。其余守卫先触发时不强改首因。只有 opaque `configSha256` 不推缺价；四费率明确为零是**有价目**，余额及其它守卫满足时可授。D47 原 fixture 是四档均 1，不是无价反例。只凭账而无定价事实时留缺证，不修改或补造原配置。

**R42-02 · P2｜有价目、无分桶时，非负整数 token 也能排除区间内部的费用。** 稿 `:129–137,338,351`；`packages/contracts/src/model-security.mjs:347–370,681–695,727–757`、`services/host/src/analysis/attempt-ledger.ts:766–825`；D59 `design-static-check.mjs:37–63`。设已绑定的合法配置四档为 `input=1,output=3,cacheRead=1,cacheWrite=3`（每百万美元费率按“美元/百万 tokens”计），本笔 `q=2,T=100`。令 k 为两档高价 token 的合计，必为 0…100 的整数；同一原估算只可能在 **`(100+2k)/1,000,000`** 的原舍入容差内。`$0.000101` 在新稿 `$0.0001…0.0003` 的连续外包区间内，却与最近值相差约 `$0.000001`，远大于原容差（相邻 `$0.000102` 的容差约 `2.3×10⁻¹⁹`）。这笔不能是 Host 的 known；不需知道到底是哪一桶消费了几枚 token。

**最小修订：**除连续上下界外，价格已知时先合并同价桶；两价分支直接限整数 k，按原计算向外容纳舍入，若无任一相容整数则拒。`T=1` 时也只需比较至多四个桶。一般多价、数值边缘或缺配置时可保守留不确定，不要求无界枚举、倒算私人用量或据某个可行拆分认账。`$0.000100/0.000102` 均有拆分，只是相容；D47 的 100/$0.0001 和 D59 的余额反例不变。这条从已结费用排反证，不是另一个授权额度。

**R42-03 · P2｜返回才首通知、整窗无丢弃时，已分给合规标记和见证的槽必须进入 `k`。** 稿 `:11,286–289,309–317,341,352`；D59 `design-static-check.mjs:65–77`；`tools/analysis/collect-analysis-evidence.mjs:359–370`、`tools/b09-analysis-check.mjs:353–391`。首笔可修、`G=4,w=[1,1,1,1,4,2,1,0]`；后笔**确实保留**一条普通 phase，例如 `w=[1,0,0,1,4,2,0,0]`。后笔的 `k=1` 排除首笔满额，首笔 `f&2=0` 排除形状或顺序拒绝。位 1 因而必有一条合规 `trace-truncated`，与 `n=1` 的 worker fetch 是两次不同且均被保留的投递。`p=2` 是返回处首通知，`k` 就是整窗保留数，**不能为 1**。草案会算出 `b₁≥2`、全案至少 3 槽，未超 128；但只在 `f&3=0` 时把下界带回 `k`。标记本身被保留，不是丢了这个标记。

**最小修订：**对返回首通知，用已证的“未溢出／确知合规且已保留”分支把不同保留项的下界同时施加给 `k`，不只施加给总分槽 `b`。正对照：前窗 63 次合规普通 phase（仅一次 fetch）及第 64 个合规标记、`k=64`，后窗仍可留 1；显式通知 `p=1` 在 fetch/标记前发生则当时 `k` 可为 0。未证明分槽或被拒的输入仍不能全算留存；位 1 本身不否定可信费用。

**R42-04 · P2｜零新增的负例证明不能借用“比较通过后”的业务读回槽。** 稿 `:36–46,253–255,338–341,358`；ADR013 `:150–156`；`tools/analysis/collect-contract-evaluation.mjs:61–94,453–483,516–541`、`tools/analysis/evaluation-report-contract.mjs:282–295`；D47 `owned-control.mjs:106–116`。新稿要求在原 `readback.json` 槽、原时限绑定独立净增观察；但业务 readback 必须在 Result 可用且比较通过后，子进程也先按 Run ID 取行，找不到即失败。两个原件直接区分：D47 `owned-controls/witness-second/report.json` 是 **无结果、比较/读回均 `not_reached`、`readbackRef=null`**，旁路 `control-summary.json.rows=[0,0]`；`unnotified-prefix/report.json` 是 **有结果、比较 failed、读回同样 `not_reached/null`**，旁路却为 `[1,7]`。两份 `revisionBodyReadbacks=0`。旁路是原控制器另开库的计数，不是该槽/子进程执行过。即使已确认隔离前态，也不能同时保留原阶段语义、让该槽记一次成功的负例读回；到 E 才失活时也没有新的窗内成功读取时间。

**最小修订：**把“本次成功业务的独立 Result/七修订读回”与“失败控制在合法范围内的库副作用核对”分别指定所有者、表示和时限。比较没通过照留 `not_reached/ref=null`；可用已准自有负例控制的独立只读证据另绑原操作/库前态，明确它不是 Eval3 成功槽，不为取证延长 E/D。没做或做不到就写净增未核验；根失败不推 0/0，计到 1/7 也不推成功。无需改旧报告、另开真实库或扩权。

**R42-05 · P2｜首次发布的 AI 修订可以全部找齐，用户可见的卡头却没有指向它们。** 稿 `:232,249–255,338,358`；`services/host/src/storage/database.ts:972–1057`、`storage/migrations/001-initial.sql:8–11`、`packages/contracts/src/analysis-contract.mjs:7–31`、`tools/analysis/collect-contract-evaluation.mjs:72–90`。在原文指定的**新库、首次发布、无人工头且无并发**分支，writer 的 `visible=section.revisionId`，同时写 `cards.current_revision_id` 与 `cards.body.currentRevisionId`。仅设一张卡这两个位置为 null，留七条 AI 行/内容/空父和 1/7 净增不变：卡头列可空，不会因此产生 FK 违规；现有子进程只查指定的 `card_revisions`、paper、note，新增的 `aiParentsMatch` 也不是卡头检查。D47 conference 的 metadata 卡按公式为 `b92877e0-a007-8794-ab3e-4cecc05aa5ec`，本次引用的修订为 `3c76709b-c26a-429f-b6cf-d0c56583ebe5`；前者不是后者，也不能拿修订自身字段代替读卡头。没有改动该库。

**最小修订：**在有已知前态的事务和紧随其后的独立读回，核每张卡归属原 section/文档、卡列与正文一致且均指向该分支的预期可见头。普通有人工头的重跑必须保留**原人工头**，不强求指向新 AI；以后打开任一旧 Run 仍取不可变旧 revision，不与今天的卡头强等。无库的文件仅能核已经实际执行并绑定的结论，不能从计数或 FK 推出头正确。

**R42-06 · P2｜`paperPreserved=true` 证明不了历史卡的四个书目字段未变。** 稿 `:150–153,212,232,253–255,358`；`services/host/src/library/history-query.ts:198–225`、`library/metadata.ts:167–208`、`analysis/source.ts:25–60`、`import/import-service.ts:95–144`；`tools/analysis/collect-contract-evaluation.mjs:78–89,286–296,505–517`。该收据只比 `papers.body` 哈希。历史卡的标题、发表时间、作者、第一单位，却由 `paper.bibliographicRecordId` **指向的另一行**经 `metadataView` 得出。固定本地首导有原 PDF 标题、无发表日；若同 ID 的原书目正文标题变成缺失，论文行、指针、note、1/7 净增、AI 谱系与 FK 均可保持。即使事务入口在写入前核过原 source，也不等于独立读回核过提交后的书目。旧 `label-reason` 的 true 不能证明它没有检查的字段。

**最小修订：**固定隔离操作在写前绑定所选书目记录身份及四字段（含缺失/来源，可用有界摘要），写后独立按同一记录和历史投影核；与 `paperPreserved`、note 及 AI 行分别报告。允许按原 writer 另增本 Run 模型分类记录，不能误以书目表行数必须不变。发表时间仍不能用导入时间，第一单位不猜作者单位。普通库后来合法人工更正不是旧 Run 失败，不以今天元数据恢复旧提示。无需输出私人书目信息或启动模型。

**R42-07 · P2｜已接纳引文中的 U+FFFD 可证明原数字文本 parse 不可能是 completed。** 稿 `:7,200–224,247–251,338,359`；`services/parser-worker/src/pdfjs-text.ts:79–96,262–320,325–346`、`services/host/src/storage/parsing-contracts.ts:100–110,122–174`、`services/host/src/analysis/validation-report.ts:551–565`、`orchestrator-v2.ts:440–451,501–509`。限于**有证据声明出自该 pdfjs-text producer**、按原规则接纳的真实块引用：若非空 quote 含替换字符 `U+FFFD`，块全文必含它。worker 对有块的页，几何缺失就记 `PAGE_GEOMETRY_UNRELIABLE`，否则本页任一块含此字符即记 `UNSUPPORTED_TEXT_ENCODING`。两条分支都使原 parse 为 `partial`；出错而整页无块的路径不能提供这条引用。故即使没有 parse 状态附件，一个声称六项均未降级、`status=completed` 的绑定 Result 已自相矛盾。不是说通用 schema 拒此字符，也不是说两份固定 PDF 实物出现过它。

**最小修订：**从已核 producer 及**接纳的原引文**把可证的 parse 降级项传给同一选中状态函数；带原 parse 再核真实块、页、原因。真实 `partial` 保留，且无需将 `validation.evidence` 强改 missing；仅在模型自己的 claim.text、未接纳的坏 quote 或其它 producer 中出现这个字符，不作此推断。没有此字符亦不证明 parse completed；孤立 `page_only` 也可能只是字号/几何估计不可用。

**R42-N1 · P3｜正确 cacheKey 和 manifest 摘要不能给错误的 `harnessVersion` 背书。** 稿 `:264–277,331–338,356`；`packages/harness/manifest-v2.json:1–10`、`services/host/src/analysis/context-builder.ts:272–294,315–363`、`orchestrator-v2.ts:475–483`、`result-v2.ts:119–136`、`packages/contracts/schema/analysis-result-v2.schema.json:66–80`。版本展示值不以这个字段名另入 key，writer 直接抄已核 manifest 的 `harnessVersion`。保留该 manifest `de5dd1ad…` 及所有 key 输入，仅把展示从 `b09-analysis-4` 换为 `b09-analysis-5`，key 正算仍相同、字符串形状也相容，但不是该版本 writer 的结果。这是来源标注错误，不是已有两套实现、预算或 SDK 的反证。**最小修订：**Result3/文件/库有已绑定的版本表或 manifest 时，另核显示版本和该资源相等；按原版本读历史，不以自报版本选 schema，也不把正确显示值当执行证明。

### 已答原例、未核验事项与交接

- R41-01–03：D59 的条件首用 10,000 tokens/$0.05 给最高费率下界约 5，最低 10,202 tokens 两份预留约 **$0.05101 > $0.05**；不是 D47 实际首用 100/$0.0001。原 1 fetch + 1 标记 + 后 127 的 **129>128** 现有判定；本轮 R42-03 是未超总容量却与本笔切点冲突。逐字节核 D47 两笔四事件及聚合，依原 JSON 缩进加 LF 分别为 **301 B / `3df13e48d88fe759b2e621c861e40ba817c6f7c2104c73af895559ce5624de58`**、**691 B / `95f00a66f02ff8db46bbed15d58176e1bb0918d9536fd1d2aa4a86394ee6920a`**；不推真实 SDK 投递或退出。
- R41-04–07：独立按冻结公开输入和原编码复算 **`5108+692+3335+6×288=10863 B`**；假设只拒 l0/V05 的相容宽度 `[9147,9709]` 与虚涨 `[12147,12709]`（两份 29,514 tokens）可区分，不是旧实物的 N03 首拒。R01 自身非空 layout/原 truncated 与 G01–G04 早拒现已分开；正确版本的 cacheKey 只需其七项 parse 投影及其它 key 输入，实物旧 key `ade7b8f2…`、仅换 lifecycle 的 `6a9c53e9…` 均可正算。Run/AI 的 v4 与 attempt/grant/card 的派生域已分开。没有补造原稿、账单或缓存命中。
- R41-08/09：固定新库无先前 AI 父与净增概念现已区分；原正控制有七条指定修订的读回，不能替代 R42-04–06。D47 conference 真实原 parse completed、选中第二笔且六项降级均假，此分支必须 completed；历史同批另一案合法 partial 不受损。没有把缺 parse 一概解释为 completed 或 partial。
- **执行边界：**只审档案及源码、读字节、做内存算术；未运行产品测试、构建、collector/verifier、D59 工件脚本、SDK 或 parser；未开 SQLite、联网、用凭据或操作用户库。复看 §47 的 14 份 Vitest JSON：两次冻结整文件 **1,360/1,360 + 176/176 = 1,536/1,536**，无 fail/pending/todo；筛选、跳过和中间非零结果未累计为本次覆盖。133.926 秒/十组为旧限定证据。D59 静态脚本 exit 0 不是业务 RED/GREEN。严格 A 的全源、B01–B09 九叶均 `not_run`，正式计数/退出 `null`、0 正式工件，F07/F08 未启用复用。
- **平台与其它边界：**本次未新增三端或外部实证。B02/B13/G-B 可用开发机真实 Windows 包报告，但仍须核包内 runtime 的路径/版本/哈希，系统凭据跨进程读及仅清自建条目须另授权；干净无预装 Node 的 Windows VM 与小范围分发在 V01/V02。macOS/Debian 延期的是原生实测，不免实现和独审；签名条件、三端 Actions Release 产物到发行阶段，构建不是功能通过或发布授权。引用仍按同 PDF/文档版本/parse/block/page 及解析坐标核，数值/单位/条件不跨引文拼接。B11 备份需一致快照、GC 保护及固定对象、manifest 最后提交、恢复到新目录；DOI 须校验公网地址、TLS 和每跳重定向，与内网备份分域。凭据不进参数/日志/工件。这些没有本轮验收，也不在本轮开工。

**交回原实现会话。** 请登记 R42 仅审 §59/D59，先明确负例净增和成功业务读回各在哪里取证；在同一张 W2 判定表补上授予前有价条件、结算整数域、全窗 `k`、可见卡头/书目、可证 parse 降级与显示版本。按 Host、Ledger3、Result3、Eval3、事务/缓存/历史列出手中事实，保留所有合法失败与缺件分支；新稿和新静态材料绑定新指纹送独审，不改旧档。本审查只向本文件追加 R42，不改产品、测试、轮次、status、任务图、Gate、封存件或 Git index。契约检查点通过后，原实现会话才先补 R29-01、再补 R29-02 的实际离线入口 RED，然后统一整改、回归，用同一新 source/build 集中复审原九项。两类 P2 未独立消除且依赖未齐前，不恢复同类补丁或 F06。FIX-2 `review`、父 B09 `blocked / needs_evidence`、三 Gate `not_started`、`liveAuthority=false`；M1、S1–S7、FIX-1 §50 两锁定协议的 SDK 真正终态、SDK-R 三项、适用包/外证、F09/F11 与 F10 新 D2 仍欠。

## R43 — FIX-2 §60：失败取证与成功读回、A/B 两项限定独审（2026-11-21 UTC）

| §60 送审项 | 独立判定 | 允许原实现会话做什么 |
|---|---|---|
| **A · R29-01 最早截止** | **可进入限定离线验证** | 先取真实 Host 授予与 collector 调用边界的成对证据，区分授予前、授予后未调用、已经调用。 |
| **B · R29-02 失败终账** | **可进入限定离线验证** | 在 A 之后，按实际每笔 grant、全调用窗的见证及原收据，验证同一本账能否拒绝矛盾结算、导出失败且被文件入口正确区分。 |

**接受的是可检验的预期结果，不是实现或测试通过。** [§60 计划](../../plans/2026-11-21-b09-evidence-and-first-slice.md#L17)连同 [§59 对应条款](../../design/b09-fix-2/r41-shared-contract.md#L7)、[R42](#L3246) 和指定原件，足以给这两项写出会失败也会通过的业务断言。不需要先重写 §59；不接受整稿，不关闭 R42 八项或 R30 的产品发现。§47 已修的原例若仍绿，就记原例绿，不以缺新版本号、环境错误或人为改坏期望制造 RED。

### 目标如何绑定

- 先按 ADR003→002、`AGENTS.md`、`status.rounds.B09.repairRound.r30StopContract.boundedReview`、[实际轮次 §60](../rounds/B09-FIX-2.md#L782)、[current](../rounds/B09-FIX-2-current.md)及 FIX-2 计划、[R29 表和停线条件](../../plans/2026-11-20-b09-r29-cross-layer-acceptance.md)定位。送审计划 **6,178 B / SHA-256 `cdfc397e798f191a906ffd79b567d62fd66d96d0b0955af24ceedcc674cb7548`**。§59 仍为 132,273 B / `b64d7e73d245b4440839f3044a82f62b0a4775d4898ede700d133c7c5608e50e`，不是新版整稿。沿用写 R30–R42 的审查会话，未参与 §60 起草、登记或产品实现；重启前后 shell 可见 `PI_PROVIDER=openai-codex`、`PI_MODEL=gpt-6.2-astra`、`PI_SESSION_ID=01a1f735-18f3-774a-92c3-fcf0a825666f`。是环境自报，不是后台认证；未切模型、创建 Agent 或委派。
- HEAD `419323634caa5a0141882bf9567b378fd05209ee`，`main...origin/main [ahead 1]`，index 空。29 个 tracked 修改、345 个未跟踪；porcelain v1 NUL 流 **15,194 B / `6e900cb5dcc5cf8c16f55c618748d9a38f4d30a420511e6e21effb885c39b9bf`**。排除 PowerShell/`.env` 类敏感内容，344 个非敏感未跟踪文件逐份核原字节；按 Git 路径序的内容摘要映射为 `0abe7c6f595a2bd336926e6cbca9fbf0bba8044ab31744dc208fc4231463e03e`，不含本报告为 `9980b87509c5f6e7701fa652cecaa28b22d161aedf77cae379a9a5866911efee`。去新计划即回到 §59 路径状态；还原当期轮次/current、审查前报告前缀后，内容映射亦匹配。旧的未跟踪源/测试未计为本轮新增。
- 实取排敏 `git diff HEAD --binary`（无 ext-diff/textconv）：**1,617,352 B / `45a55f20d85a85a4e1f10ffdc03c9cb06146d1100ff3fd0b3c25c1fd4d2a5905`**，`diff --check` 空。与 §47 冻结的 29 块逐块比，这次不同的是 **两块**：`docs/harness/document-baselines.json` 有 §60 计划/current 和 R42 报告基线；`docs/harness/status.json` 登记 R42 与两项待审。不是此前的“只有 status”。去这两块为 `668da882079767791d037dcb4379d7f183666b926afaeec5a8a0b2fc58a312f2`。由 HEAD 加 §47 的 status hunk 还原核对，`repairRound` 外仅父 B09 的 `nextAction` 调度文字变；16 项依赖/状态与 §47、D59、current 一致。轮次只在 §59 原字节后增 268 B。当前轮次/current/status/文档基线 SHA-256 依次为 `029bf6eac5476b0380e870eaa93810d534401e327260007087254bc787daa697` / `6c9f3405b7f17ee8e424bc3d30fb12c1bd9204bbf2f8e5d1e06546b580761aad` / `97e081a56e36e4fb000e841cf4f4eaa69a98213d35c881fa744d31f68969f5b2` / `339a2161f23b9b884a258529a4c9edad332b77d9a28b5a1f3b5d7b0f44e55a2d`。
- 独立枚举、散列 294 源文件，核 1,654 编译输入、157 输出、303 物理前像及 845/673 冻结件。§47 source **`58a0a82bfd9f00093d3ed2e23365d289fb399c3a152bbb7d7b5c7ce2b92b3972`** / ignored 包构建收据 `services/host/dist/build-manifest.json` **`2549c1d588d568a2d750e97605c126b79b41bc690964e00b18cf0d58b764ba88`** 未漂移。以下 D47 指[同版冻结交接及原件](../../../artifacts/B09/B09-FIX-2/20261119T183245Z-r29-cross-layer/R29-rereview-handoff.md)。恢复时仍只有 R1–R42，原 **820,252 B / `8f905545ba831647dc0377412eed5813a85b2d15515bddd9b7b366ca2b9bb4fc`**。这是本次追加前的报告身份，不是 §60 计划的摘要。

### 两类读回：拿实际文件而不是根状态作证

逐件比了 D47 冻结清单、三份 `report.json` 的全部 **24 / 25 / 46** 个文件引用、首案原账、操作、步骤、可用的 Result 和独立读回。下列 `rows` 均是 `owned-control.mjs:106–126` 中控制器**另开同一个首案库**后数出的 `analysis_runs / card_revisions` 总行数；不是两案之和，也不是先后两次测量。

| D47 `owned-controls/` 原件（report / control-summary SHA-256） | 生产步骤与旁路分别证明什么 |
|---|---|
| [witness-second](../../../artifacts/B09/B09-FIX-2/20261119T183245Z-r29-cross-layer/owned-controls/witness-second/report.json) · `8f0d7f18ba6d343af56af2627c749b8b42f2d01f1b925814c005bcd6315d1a3a` / `40ae82c11345f3ca5871bbd0fce2645010a39391c409619e98657df5e6789215` | 首案 `result=failed`，比较/读回 `not_reached`，三个引用均 null。末笔有诊断通知、无领域收据，`ANALYSIS_USAGE_INVALID`；旁路 `[0,0]`，业务修订正文读回 0 次。 |
| [unnotified-prefix](../../../artifacts/B09/B09-FIX-2/20261119T183245Z-r29-cross-layer/owned-controls/unnotified-prefix/report.json) · `29aa212b221bcc4404ab8d75a261ce5a57b7aaf656513334306892ea5da9e90a` / `42377c4070001021160464b022368677cde5e573f739dc0265a29050338ea4e4` | 首案有真实 partial Result，比较 failed、有比较引用，读回仍 `not_reached / null`；末笔未通知、普通网络尾错，旁路 `[1,7]`、正文读回 0 次。两份失败账均保首笔 `(2 请求,1 工具,100 tokens,$0.0001)`，末笔预留 `(2,15,65436,$0.0999)`；文件都拒成功，**并非同一发布结局**。 |
| [label-reason](../../../artifacts/B09/B09-FIX-2/20261119T183245Z-r29-cross-layer/owned-controls/label-reason/report.json) · `8f3505d40004c1d6e90a70f1a20db5d81909a47f3326b2c5d4556772f314bda9` / `9e85d9888e63ffac0eebd102a0082abe1141485ec1bfa7d77073cf6c29d64194` | 两案均先有 Result 且比较通过，再各有一个 `readbackRef`；各自绑定 Run/Result、7 条指定 AI 修订、正文匹配、子进程 exit 0 且完成早于两期限。**2 次**是两个 case 各一次读回，不是只有两条修订。首案旁路 `[1,7]`；准入四标志为 `contractAdmission=true`，`providerLiveAdmission/sdkOrOsExitOrBillingVerified/harnessPassed=false`。 |

`collect-contract-evaluation.mjs:61–94,453–541` 和 `contract-readback.mjs:9–32` 表明业务子进程按 **Run 和指定修订**读取；比较未通过、没派出子进程或期限不足，不能签发成功读回。§60 `:7–15` 给 R42-04 的证据归属已经足供 A/B 使用：只在原获准的**新隔离库、单写者**，由负例控制器将前态与事后只读计数绑定同一库/case/操作及独立控制的允许时段，才记净增；要断言 AI 净增，须区分 AI/人工行或证明隔离前提。缺前态、后态、绑定或合法时间，只报观察量和“净增未核验”。不得把旁路塞入业务 `readbackRef`，不得延长 E/D 或另开未授权时间窗；0/0 净增也不证明没有任何瞬时动作或改动其它表。这是证据分工获得限定接受，不是 R42-04 已在产品实现。

### A · 最早截止：判定、入口和可区分的结果

[§60 A](../../plans/2026-11-21-b09-evidence-and-first-slice.md#L21)；§59 `:9,18–25,97–123,337–341`。入口为 `runContractAnalysisEvaluation` → 实际 `AnalysisService.run`（自有文档、memory、force、不命中旧 cache）→ `runAnalysisV2` / `AttemptLedger.begin` → `collectAnalysisAttempts` 最后一层调用前检查 → 合成模型入口；随后按同笔封存并经真实的 `verifyAnalysisEvidence(..., {scope:'contract_fixture'})`。见 `orchestrator-v2.ts:97–151,188–211,249–283`、`attempt-ledger.ts:593–696`、`collect-analysis-evidence.mjs:242–279,373–382`、`collect-contract-evaluation.mjs:266–270,309–393`。测试只注入时钟、取消和自有模型，**实际调用次数在内层入口记**；以原笔 `attemptId/grantId` 同时对账、窗口、根文件。零事件或无 Run 单独均不证明未调用。

- 最早绝对截止 `E=min(D,H+T)`，批次 `D=B+60000`、`T=min(45000,D−P)`；H 是最终 Host 预算构造时刻，不是绑定时刻或第二笔开始。在同一非递减时基上，授予前到期不造该笔（已绑定且首授前可有真空账），不得与已授未调的零模型回调混为一类。`t<E` 且未取消才可越过最后边界；case 先到 `t=E<D` 为未调用 `ANALYSIS_TIMEOUT`；批次与 case 同到 `t=D=E`，此处批次检查在先，为 `B09_ANALYSIS_AUTH_EXPIRED`。`t<D` 已有实际外部取消则按调用前守卫顺序记 `ANALYSIS_CANCELLED`；期限 timer 的派生信号不是用户取消。已经进入模型后的强制终止另判，不能凭相同尾因改记 `uninvoked`。
- 已授未调保原 ID、完整原 grant 预留、`knownUsage=null`、整账 `complete=null`，无本笔候选/领域收据/模型回调，不续授、不发布；W2 的 `z=0` 八格全零，guard 自身诊断另列。排除发布不抹前笔已结量。D47 `case-expiry` 实物双授、仅首笔实际进入；`E−B=45400 ms<D−B=60000 ms`，末笔 `endedAtMs=E`、预留 `(2,15,65436,$0.0999)`。`cancelled` 首授、实际入口 0 次，保 `(4,16,65536,$0.10)`。这是旧路由的成功防护对照，不是新 W2 跑数。
- 已有用例 `tests/analysis/m1-report-admission.test.ts:745–851,906–1005` 应保留原有效、等号和取消预期。需要新配对时，可在实际授予后比较“最后检查时同一操作时钟仍为 E−1”与“单调时间已达 E、墙时回拨且 timer 尚未回调”：只有前者可进入模型。§59 `:101,111–118` 给出可核的时钟与原因；§47 的 `Date.now()` 检查不是单调时钟的证明。这是**待观察**的业务差异，不预填 RED；测试不得绕过 `begin()`、由测试替 Host 造 grant，或把 E−1 能调用说成必然能发布。

### B · 失败终账：判定、入口和可区分的结果

[§60 B](../../plans/2026-11-21-b09-evidence-and-first-slice.md#L22)；§59 `:9–12,18–26,35–44,283–299,309–317,337–341`。在同一入口走真实 `AttemptLedger.observePhase / finish / fail / domainSnapshot` → 生产 collector 封存 → 共享账读端 `readAnalysisAttemptLedger` → 真实文件 verifier。核 `attempt-ledger.ts:434–446,698–769,802–860,958–1006`、`collect-analysis-evidence.mjs:295–326,359–391`、`collect-contract-evaluation.mjs:362–455`、`evaluation-report-contract.mjs:164–204,282–342`、`verify-contract-evaluation.mjs:73–98`。读取**导出自同一本账的终态**；仅从夹具写一份“理应如此”的 JSON、只比较文件 hash，或只看到 `B09_EVAL_CASE_INCOMPLETE` 都不够。

- 以首案有价配置、有效 grant、实际收据声明 `q=2` 为对照，首笔 `G=4`，合格首笔用 2 后续笔 `G=2`。`[1]`、`[1,2]`、`[1,1,2]`（每次投递有独立递增的 phase sequence）分别为少、等、合法重复；**仅此条件**不拒可信结算。`[1,1,2,3]` 与声明矛盾，首笔 W2 `n=3,h=3`；续笔 `n=2,h=3`，多出的 3 越 grant，也越声明。旧 `witness-second` 的 Ledger2 `observedRequests=3` 是旧语义，不能改成 2。将 requestIndex 重复与 sequence 重复分开：D47 `owned-control.mjs` 用 `sequence=i+1`；旧单元 `domain-ledger-producer.test.ts:140–192` 的 `phase(n)` 同时用 n 作 sequence，不能拿它单证 W2 的合法重投。
- **计数小于声明也能反证。** 在原首笔只见合规索引 2（`n=1,h=2`）和只见索引 3（`n=1,h=3`）之间，只变正观察；`q=2` 时后者必拒，不等收齐三条。完整安全通知后、内层自然返回前的同笔 phase 也进这次判定；原对象改值而未重新投递、或真正关窗后的回调，不是新的本笔见证。可与 R30-01 的首笔 1 个、续笔 `1…32` 配对：旧总数会到 33；W2 在各自 grant 内计 `n`，另保 `h=32` 和越界事实，不裁掉诊断、不增上限、不造第三笔。以上是针对现存跨层分歧的**预期**，不是新执行了这些轨迹。
- 有矛盾在可信结算、释放预留或出领域收据**之前**拒；诊断通知可留但不采信，已知小计不动，矛盾笔 `unknown`、整账 null、原四维预留不变，不回退选前笔、不发布/续授；首因与普通网络尾错分列。生产者导出的这种失败须可解析、可被 collector 写成根文件，文件不得成功准入；反过来，材料本身已证明 `h>q` 却报 known 的，是**账与证据矛盾**，不是仅因失败或缺附件而不可成功。若无通知也无越 grant 的正反证，不能猜 q 或断言退款；`unnotified-prefix` 的合法前笔 partial 和旁路 1/7 是必要反向对照。

### 哪些 R42 依赖本次判定，哪些仍须另验

| R42 项 | A/B 本次使用的条件，不扩大为关闭 |
|---|---|
| 01 · 价格与 grant | 两片都先绑定实际 `authorization.config` 与本笔 policy。固定有金额 cap，**原配置确无 `pricing` → 不可能有 grant**；若先绑定后拒，可留零笔账。缺配置原件不能推确无价，四档显式零价也不等于无价。不能从已写的正预留反推授予合法。 |
| 02 · 可结费用 | A 的合格前笔和 B 的可信对照取实际分桶/同配置费率。D47 四档均 1，90+10+0+0=100，估算 `$0.0001`。只持总量而已知两档 1/3 且 T=100 时，理想值只能是 `(100+2k)/10⁶`，k 为 0…100 整数；`$0.000101` 不在原舍入容差内，不作已知消费。续笔还须真实非 fatal 可修首报告、反馈及两份预留可行，不能用事后小用量追认。 |
| 03 · 切点与槽 | A 已授未调全零，无模型 phase；有正模型回调即反证。B 以实际顺序、同笔归属完整重折叠；显式首通知的 `k` 不是全窗。返回才首通知、已排除满额丢弃且无形状/顺序拒绝时，独立的 fetch 和合规截断标记均已保留，`k≥2`，不是只要求全案槽 ≥2。没有这些条件不拿截断/缺件当零，也不凭标记否定独立可信费用。 |
| 04 · 副作用 | 两片的零净增断言均须上述独立前/后态；合法失败读回与未执行步骤不互换。无可靠绑定则该条缺证，不能报整片实测通过。 |
| 05、06、07、N1 | 此次有效调用、费用相容或“不发布”均**不以**卡头、书目未变、Run 必为 completed 或展示版本正确为前提。若要作这些正向声明，05 必核卡头列和正文/原人工头；06 必按所选书目记录核标题、发表时间、作者、第一署名机构及缺失状态；07 必核绑定 parse 与接纳引文可证的降级；N1 必核 manifest 与显示版本。不得从找到七行、`paperPreserved`、原文件通过或正确 cacheKey 借证。四项在其事务/历史/文件责任中仍开放。 |

**交回原实现会话，顺序 A → B。** 仅在原授权下使用已核包内 Node、自有双样本、合成模型、隔离临时库和真实入口取上述离线证据；保存源/构建指纹、实际输入、命令退出/计数、不可变报告和独立观察。§47 已实现的 profile 为 `synthetic-direct-submit-final-1`（`packages/contracts/src/analysis-contract.mjs:45–50`）；新 W2 是设计目标，不能重标旧账、用新 schema 缺失充业务 RED，或凭本审查恢复同类产品补丁。依赖/权限不够时停在该断言，不重写整稿。仍须在同一新 source/build 集中复审原九项；**R30 停线及 F06 暂停不变**。

本次只读代码/工件字节及内存核算，唯一仓库写入为追加本报告；未跑产品测试、构建、脚本或模型，未以 SQLite 打开库、未联网或操作凭据。旧冻结整文件 1,360/1,360 加 176/176，无 fail/pending/todo，133.926 秒/十组仍仅 §47 的限定记录。正式全源及严格 A 九叶 `not_run`、计数/退出 null、0 正式工件；M1、S1–S7、FIX-1 §50 两协议 SDK 终态、SDK-R 三项、适用包/外证、F09/F11、F10 新 D2 仍欠。FIX-2 `review`、父 B09 `blocked / needs_evidence`、三 Gate `not_started`、`liveAuthority=false`，不改 status/index，不批准发布。

历史证据仍绑定 PDF/文档版本/parse/block/page 和解析坐标，不跨引用拼数字、单位和条件；不拿导入日代替发表日，不以今天的人工头/笔记覆盖旧 Run。备份仍须一致 SQLite 快照、先保护 GC 并固定对象、最后提交 manifest、恢复到新目录；DOI 的公网地址、TLS、逐跳校验与内网备份分域，凭据不进参数/日志/工件。这些都没有本次新增实测。B02/B13/G-B 可用 Windows 真实开发机包报告，仍核包内 runtime 路径/版本/哈希，系统凭据跨进程读取及仅清自建项须单独授权；干净无 Node 的 VM/小范围分发在 V01/V02。macOS/Debian 原生延期不免代码和独审，签名条件与三端 Actions Release 产物留发行验收，构建不等于功能通过或发布授权。

## R44 — FIX-2 §61：四个离线反例与配对原件的独立复核（2026-11-21 UTC）

**结论：A 的 1 个、B 的 3 个业务 RED 均有同一冻结版的原件支持。证据成立，产品未通过。** A 在最早截止已到时仍进入内层合成模型；B 有两份已能反证结算的文件被准入，另一笔被 Host 正确拒结，却不能从原账导出失败报告。四个反例不是四项新缺陷计数。保留 R30 对 §47 产品的 `changes_requested`、R42 对 §59/D59 的 `changes_requested`（7 P2、1 P3）；R43 接受的只是 §60 先 A 后 B 的取证范围。本次不重新初审 §60，不接受 W2 设计或 M1。

### 审了什么版本

- 本 Pi 会话未参与产品实现、§61 控制器编写、执行或登记，也没有沿用实现会话上下文。shell 可见 `PI_PROVIDER=openai-codex`、`PI_MODEL=gpt-6.2-astra`、`PI_SESSION_ID=01a1fedc-845e-7745-a3da-524e7126effb`，仅是环境自报；未切模型、未建 Agent、未委派。按 ADR003 → 002、AGENTS、[机器源](../status.json#L11871)、[实际轮次 §61](../rounds/B09-FIX-2.md#L786)、[§60 计划](../../plans/2026-11-21-b09-evidence-and-first-slice.md)、[R29 验收表](../../plans/2026-11-20-b09-r29-cross-layer-acceptance.md)及[共享契约相关条款](../../design/b09-fix-2/r41-shared-contract.md#L95)界定目标。下文 **D61** 是[本次原件索引](../../../artifacts/B09/B09-FIX-2/20261121T154008Z-r43-bounded-validation/validation-summary.json)，不是正式 Harness 工件。
- 起始与审查 HEAD 均为 `419323634caa5a0141882bf9567b378fd05209ee`，`main` 相对本地 `origin/main` 领先 1，未暂存任何变更。**不是干净 checkout**：29 个 tracked 修改、345 个未跟踪文件。实取排敏 `git diff --no-ext-diff --no-textconv HEAD --binary` 为 **1,619,219 B / `f0f2588525d8de27e65e14456296d0c563b4619cc93a34ace2a1dda662a7abe5`**，`diff --check` 空。与 §47 `final-public.diff` 按 29 个文件块比，仅 `document-baselines.json` 和 `status.json` 不同，前者自 §60 未变。另对登记前 `status-before-registration.json` 与现文件取实际差异：仅父 B09 的 `nextAction/repairRound` 有改动，16 项任务的依赖和状态与旧图、current 投影一致。
- porcelain v1 的 NUL 原串 SHA-256 `6e900cb5dcc5cf8c16f55c618748d9a38f4d30a420511e6e21effb885c39b9bf`。排除敏感路径，按 Git 顺序逐件核 344 个未跟踪文件原字节，路径→摘要映射的 SHA-256 为 `b6ffd73bdc18d385bc6dd4322d208dee46bdfb12b8ad0f7139457a6e768c632b`（不含本报告为 `684944756746f5a058b2712d2b18044df4fb8bf4b2ad07c6667e3f811c908a1f`）。仅还原原 round/current 和审查前缀身份即与入场归一化映射相同；未将既有未跟踪源码、测试或用户文件算作 §61 新实现。§61 的工作树登记是 `docs/harness/status.json`、`rounds/B09-FIX-2.md`、`rounds/B09-FIX-2-current.md`（后两者在 `docs/harness/`）；新执行原件在 Git 忽略的 D61，已直接查看而非依赖 Git diff。轮次保留 §60 的 165,490 B 前缀；当前这三份登记的 SHA-256 依次为 `82c8deded889902e94930932a88941b712fbb0ae6d44239cd89087452365faa0`、`4dd3929e41a6956c6dce8bf8f84430caa11268dfefd1cab8c4c1ef1c1b59467e`、`5d9e808a12bf88ea8480216c6c367c23d116a0264feb1fd46ee3a4a93a835881`。
- 独立枚举、散列 **294** 个源文件得 `58a0a82bfd9f00093d3ed2e23365d289fb399c3a152bbb7d7b5c7ce2b92b3972`；重核收据列出的 **1,654** 个编译输入、**157** 个输出，`services/host/dist/build-manifest.json` 为 `2549c1d588d568a2d750e97605c126b79b41bc690964e00b18cf0d58b764ba88`。20 份命令的 Node 路径均绑同一配套包二进制，实物 SHA-256 `1c331340fa6cac5e4294725959070a143fa0507195a78ad77eed7943f719aac9`；执行记录版本 v24.22.2。不是重建或应用包验收。执行两侧 `intake/pre-registration` 除时点外一致，指定的 154 份旧控制材料匹配。§60 计划 / §59 原稿仍为 `cdfc397e798f191a906ffd79b567d62fd66d96d0b0955af24ceedcc674cb7548` / `b64d7e73d245b4440839f3044a82f62b0a4775d4898ede700d133c7c5608e50e`。
- D61 `validation-summary.json` **117,387 B / `d605c936ed4df9c7166ed36064fbbdbb8c5aa1ae0306f9a49936acf3933707bc`**，737 项逐件 SHA-256 匹配；[实现交接](../../../artifacts/B09/B09-FIX-2/20261121T154008Z-r43-bounded-validation/R43-evidence-handoff.md)为 `78078f17583694cd0446037b221376c1b826ebbda4d8321b417c2f52d26c1fb8`。本报告原 R1–R43 共 **837,687 B / `1d3401a244c5bf492b69607eef6458cbdb9cb11f4989adc86fa5fafb9aec9c8b`**；本次仅追加 R44。

### 退出、入口和两种读回

逐项对 `matrix.mjs`、`pre/command/verdict`、原始 stdout/stderr、`observed.json` 和实际存在的根文件核对。20 项各一次，按记录的起止时点先 8 A 后 12 B、无重叠。**15 exit 0、5 exit 1**：其中 4 个非零停在业务断言；`a-active` 原命令停在 `control.mjs:254`，把记录的 `reservation` 读成 `reservations`，得到 `undefined`。其原始两案账、两份读回和 fixture 准入均在出错前生成；`control-v2.mjs:236,254` 只改这两个字段读取。正控制按原件确认，**命令仍是非零，未重跑，不算第 16 个 exit 0**。

这是 `synthetic-direct-submit-final-1`，不是拟议的 W2、Vitest 全套或真实 SDK。`control-v2.mjs:68–109,113–169,190–198` 委托原 Host 的 `bind/begin/domainSnapshot`，记录内层入口；合成候选和收据由模型替身提供，不替 Host 授权、结算或发布。生产 collector 的确走本地两份 MIT 样本、实际导入/解析与 `AnalysisService.run`（`collect-contract-evaluation.mjs:266–352`）；对有根的才调用 `verifyAnalysisEvidence(..., {scope:'contract_fixture'})`。核 **19 根、519 个根内文件引用**，按 case/Run/文档/attempt/grant 对回原账、窗口、phase 与可用收据：**9 份获合同准入（含 2 份错准），10 份拒成功，1 项无根未到 verifier**。失败根的 `B09_EVAL_CASE_INCOMPLETE` 不表示完整的成功分支检查已执行。准入的 `providerLiveAdmission`、`sdkOrOsExitOrBillingVerified`、`harnessPassed` 均为 false。

- **业务读回**：9 个双案根共 18 次。原 `readbackRef` 逐份绑对应 Result 摘要、Run、7 个指定 AI 修订正文、子进程退出 0、结束早于两截止；比较不通过或未到达时没有成功读回。`collect-contract-evaluation.mjs:61–94,453–541` 按指定修订查库，不是检查卡头或四字段。错误准入的两个根也确有读回，不能据此洗白财务矛盾。
- **失败副作用旁路**：控制器在导入/解析后、分析前读同一自有库，分析结束后按原定独立 40 s 单调观察窗读后态（`control-v2.mjs:37–67,161–190`）。核 29 组新库身份 `ref/dev/ino/birthtimeNs`、case/文档/Host Run 与前后计数；观测完成均在 8.04 s 内，分别算 `analysis_runs`、AI 与非 AI 修订净增。没有以 SQLite 打开库补证，没有延长 E/D，也未把旁路放进业务 `readbackRef`。净增为零仅指这几项，不证明未调用、无瞬间动作或全库不变。

### A · 最早截止（R29-01，P2：回拨条件下仍可调用）

**配对成立。** [有效边界](../../../artifacts/B09/B09-FIX-2/20261121T154008Z-r43-bounded-validation/runs/a-edge-valid/observed.json)与[回拨反例](../../../artifacts/B09/B09-FIX-2/20261121T154008Z-r43-bounded-validation/runs/a-edge-rollback/observed.json)是各自真实首授后的同一相对边界，不是跨进程共用一个 UUID 或绝对时间。两边 `grant<E<D`，最后墙时均为本案 `E−1`，派生 signal 未取消；单调样本分别为 `E−1`、`E`。回拨案 `E=1795276367780`，**内层实际进入 1 次，期望 0**，该笔存有一个 `model-start`。两模型进入后都故意抛 `MODEL_NETWORK_ERROR`，同一事件字节、无收据、零 fetch 见证、首案净增 0/0，根都拒成功。这既不是 OS 回拨实验，也不是一次实际网络派发或扣费。

原对照没有失效：`a-before-grant` 是已绑定、首授前到期的真空账，不是已授未调；`a-case-first/second` 在 case 等号不调用该笔（续笔案首笔已调用），`a-batch-tie` 的调用前首因为 `B09_ANALYSIS_AUTH_EXPIRED`，`a-cancel-first` 为 `ANALYSIS_CANCELLED`。已授未调均保原 ID 与全额预留；首笔为 `(4,16,65536,$0.1)`，续笔保前笔已知 `(2,1,100,$0.0001)` 和本笔 `(2,15,65436,$0.0999)`，不把未知结算写为零。

**位置与最小修复责任：**`orchestrator-v2.ts:97–120,201–210,249–281` 确定最早截止并传给 collector；`attempt-ledger.ts:467–477,593–600` 默认墙时；`collect-contract-evaluation.mjs:269–270`、`collect-analysis-evidence.mjs:373–382` 最后仍看 `Date.now()` 和 signal。Host 和实际派发前守卫应使用同一个保守非递减的操作时基与已冻结的 `E=min(批次截止,Host原相对截止)`；在 `t=E` 即拒，不依赖 timer 恰好先执行，不把期限信号当用户取消，不重置授予或事务期限。保留 E−1 可调用而不保证可发布的对照。这里证实的是 R30 原等号对照**以外**的反例，不改写原结果。

### B · 失败终账（R29-02，R30-01/02 的 P2 冲突仍在）

首授 `G=4`、续授 `G=2`，原收据均声明 `q=2`（有通知的用例）。两笔位置的 `[2]`、`[1,2]`、`[1,1,2]` 均不因见证数量被拒，重复的是 `requestIndex` 而非投递 `sequence`；通知前 `[1,1,2,3]` 则均拒结，保留原预留和小计，能导出可读失败账，文件拒成功。以下三种分歧不能合称“文件验证失败”：

| 反例与严重性 | 配对、原件和实际影响 | 位置与最小修复责任 |
|---|---|---|
| [首笔稀疏越声明](../../../artifacts/B09/B09-FIX-2/20261121T154008Z-r43-bounded-validation/runs/b-first-sparse/observed.json) · R30-01 / P2 | 对比 `b-first-under`：通知和事件字节相同，单条见证从序号 2 变为 3。虽只有一个不同索引且 3 未越首授 4，**3 已越声明 2**。Host 仍结 `known`、清预留、出领域收据，文件仍 `contractAdmission=true`。 | `pi-adapter.ts:397,437` 给的是请求序号；`attempt-ledger.ts:698–716,740–749` 只比集合大小；`analysis-attempt-ledger.mjs:301–309` 也只见数量。Host 须用本笔可信正观察的最高序号同时核原 grant 和 `q`；文件有绑定 phase 原件时也须执行可判的反证，不能等见齐 3 个才拒。 |
| [续笔通知后矛盾](../../../artifacts/B09/B09-FIX-2/20261121T154008Z-r43-bounded-validation/runs/b-second-late/observed.json) · R30-02 / P2 | `b-second-repeat` 仅有 `[1,1,2]` 合法。`b-second-over` 与 `late` **续笔完整 phase 原字节相同**（`38d9d36f…`），诊断收据也相同（`9af770a9…`）。前者在通知前投递 3，拒结；后者在通知正常返回后、内层返回前才投递同笔 3，却结 `known`、获文件准入。先后关系来自控制器 `:126–135,151–156` 与调用记录，不是由 phase 文件中相同的 elapsed 值推测。 | `collect-analysis-evidence.mjs:295–326,359–371` 仍收诊断，而 `orchestrator-v2.ts:227–245` 已在通知处结算；`attempt-ledger.ts:698–700,802–832` 清了 pending。`verify-contract-evaluation.mjs:73–90,318–407` 核了文件哈希/事件/收据，未核这个已提供的正反证。按原笔绑定单一交付窗口；首通知只冻结材料，不释放预留，在自然交付或强制关窗后判一次。collector 与文件共用有界规则，晚到的确定矛盾不能发布或续授；真正窗外回调不串笔。 |
| [跨笔 33 个见证无法导出](../../../artifacts/B09/B09-FIX-2/20261121T154008Z-r43-bounded-validation/runs/b-second-cross-window/observed.json) · R30-01 / P2 | 相比可导出的 `b-second-over`，同样的首笔已结 2、见证 1；续笔改为 `1…32`、声明仍 2。Host **正确拒结**，同一账的普通快照见原小计、次笔 `ANALYSIS_USAGE_INVALID/unknown`、全预留、`complete=null`，首案净增 0/0。`domainSnapshot` 首次报 `ANALYSIS_LEDGER_INVALID`，再次为锁存的 `ANALYSIS_USAGE_INVALID`；collector 报 `B09_EVAL_LEDGER_REQUIRED`。物理上没有根或终账文件，`admission=null`，不是 verifier 已拒该文件。 | `attempt-ledger.ts:434–446,693–716,958–1006` 将逐笔不同索引数相加；共享 schema `analysis-attempt-ledger-v1.schema.json:412–416` 的总上界是 32，v2 继承；`collect-contract-evaluation.mjs:362–395` 不能用较早快照填尾笔。共享契约应分别表达 grant 内不同序号数、已见最高序号/越界事实；同一本账必须能有界导出完整失败态，再由文件拒成功。不得截成 32、提请求上限、补造终账或把 33 当实际请求数。 |

两份错准根的首案都实际净增 **1 Run / 7 AI**，并继续了下一 case；准入不是“仅读到诊断”。两者预期都是：矛盾笔未知、不出领域收据、不释放四维预留，不用前笔回退发布。相反，`b-second-unnotified` 没有通知，也没有越 grant 的正反证；普通断流合法保留首笔 partial，根失败、比较失败、无业务读回，旁路仍为 **+1/+7**。不能为消除错准而一律禁止 partial，或把所有失败根都解释为零副作用。

### 留给原实现会话的决定

1. **只登记本次证据，先 A 后 B 明确共享修订范围。** A 由 Host 负责时基/原 grant 与未调用终态，collector 用同一时基守最后调用边界；B 由同一 AttemptLedger 负责逐笔观察、关窗、结算及可读失败投影，collector 负责绑定顺序/原件，读端对手上可证矛盾拒绝。用上面四个原例及合法邻例作验收条件；结合 §59 已有条款只处理必要依赖，不另写一套文件判定或默认重写整稿。R43 的 20 项执行额度已用完；本报告不是续跑、恢复同类产品补丁或扩 F06 的授权。R30 停线不解除；按计划最终仍需同一新 source/build 集中复审九项。
2. **R42 八项不借证关闭。** 01–03 在本片只用了已绑定有价配置、四费率皆 1、实际分桶 `90/10/0/0` 与有序 phase；`$0.0001` 是合成估算，非账单，不证明缺价/离散费率或一般槽位边界。04 仅确认本批独立前后态与业务读回分工。05/06 仍须核实际卡头、原人工修订及所选书目四字段（标题、发表时间、有序作者、第一署名机构，含缺失状态；不以导入日或作者归属替代）。07/N1 仍须核已绑定 PDF/版本/parse/block/page、解析器坐标/页级降级与 manifest 显示版本；不跨引文拼数字、单位、条件。不用 7 行、`paperPreserved` 或一个合成 note 宣称历史/人工选择完整。
3. **验收和权限不动。** §47 的 1,536/1,536 仅为旧相关回归；正式全源及严格 A 的 B01–B09 九叶均 `not_run`、计数/退出 null、0 正式工件。FIX-2 `review`，B09 `blocked / needs_evidence`；S1–S7、M1、FIX-1 §50 两协议 SDK 真正终态（ACK 非 Host 接受/SDK settled）、SDK-R、适用包/实证、F09/F11、F10 新 D2 及三 Gate 均未放行。两案是 memory 模式、自有库、合成模型，不验证真实 Key、供应商、OS 退出或费用。DOI 的公网校验、TLS/逐跳固定地址与内网备份分域；备份仍先 GC 保护/固定对象、一致 SQLite 快照、manifest 最后提交、恢复至新目录，本次不验收这些路径。Windows 开发阶段可用真实开发机包，仍核包内运行时；系统凭据跨进程读及仅清自建项需单独授权。干净无 Node 的 Windows VM/小范围分发留 V01/V02；macOS/Debian 原生延期但实现/独审必需。签名条件和三端 Actions Release 产物到发行阶段再验，构建不等于功能验证或发布授权。

本审查只读源码、Git 差异和已保存工件，在内存比较字节与记录；未执行项目脚本、测试、构建或 verifier，未开库、联网、访问凭据或运行真实模型。唯一仓库写入是本报告；不改 status、Gate 或任何原件。请用户回原实现会话按上述停线和证据边界收束。

## R45 — FIX-2 §62：先 A 后 B 的共享修订范围独立审查（2026-11-21 UTC）

**仅接受[§62 提案](../../plans/2026-11-21-b09-r44-ab-revision-scope.md)界定的修订范围：A 可作为时基与调用前守卫的规格；在这个边界上，B 可作为逐笔关窗、结算与失败读回的规格。** 两片均能区分应拒和应保留的情形，没有发现阻止这份范围交接的新问题。这不是接受 §59/W2 整稿，不是修复、测试或 Gate 通过。R30 对 §47 产品仍为 `changes_requested`，R42 对 §59 的 7 P2、1 P3 未关闭；[R44](#L3361)只确认 §61 的四个反例。下面的配对是未来新目标的判据，不是新跑数。

### 目标与独立性

沿用写 R44 的审查会话，未参与 §62 起草、登记或产品实现，未沿用实现会话上下文。shell 可见 `PI_PROVIDER=openai-codex`、`PI_MODEL=gpt-6.2-astra`、`PI_SESSION_ID=01a1fedc-845e-7745-a3da-524e7126effb`，是环境自报；未切模型、创建 Agent 或委派。按 ADR003→002、AGENTS、[活动机器状态](../status.json#L11923)、[轮次 §62](../rounds/B09-FIX-2.md#L796)、FIX-2 计划和 [R29 停线规则](../../plans/2026-11-20-b09-r29-cross-layer-acceptance.md)确定目标，没有再初审 §60 或重判 §61。

- 起始与审查 HEAD 均为 `419323634caa5a0141882bf9567b378fd05209ee`，`main` 相对本地 `origin/main` 领先 1；暂存区无变更，29 个 tracked 修改、346 个未跟踪文件。实取排敏 `git diff HEAD --binary`（禁 ext-diff/textconv）**1,620,368 B / `9c3805ee73c9073d3a94452b99da14a2ab35d5c52cf94afd62622810fe5f5758`**，`diff --check` 无输出。去 `status.json` 后摘要 `7b79edf95c533a79cef063b522a5f92d64acb6c112893580cfbad66917633b0b` 与 R44 入场相同。与登记前 status 原字节逐项比，变化仅在父 B09 的 `nextAction/repairRound`；16 项任务的依赖和状态、新 current 投影及三 Gate 一致。机器登记的是 §61 证据已审，**不是** §62 已实现、已授权执行或产品已接受。
- 本次唯一新增的 Git 可见路径是 §62 提案，直接读原文 **7,550 B / `0f415d8149da3a7451fa1583efd0a8113fb28569082a638d467cf877443e42e6`**；另有 round/current/status 三处登记。porcelain v1 NUL 原串 SHA-256 `411fded374486ec5e70d625ed2500506f4a3e5ccbb5ab6861fc081f9d595dd90`；345 份非敏感未跟踪文件按 Git 路径序的原字节摘要映射为 `059c6ec849b3dbe1fe6189837336644c66c7b1c2899a7e04bcff628211621963`。去新提案、按先前 round/current 和报告前缀归一即回到 R44 入场映射。round 保有 §61 原 168,012 B。四份送审文件的摘要均与 [D62 登记后原件](../../../artifacts/B09/B09-FIX-2/20261121T163409Z-r44-scope-registration/post-registration.json)匹配（该原件 SHA-256 `4c8eaeb73f00c4aa7acae401598f89da480ef6ab07b2960eeedd270589c67e7a`）。已另看 Git 忽略的登记脚本增量：修的是生成后才存在的自引用链接检查，不是业务 RED 或测试覆盖。
- 独立枚举的 294 个源文件得 `58a0a82bfd9f00093d3ed2e23365d289fb399c3a152bbb7d7b5c7ce2b92b3972`；1,654 个编译输入与 157 个输出匹配，构建收据 `2549c1d588d568a2d750e97605c126b79b41bc690964e00b18cf0d58b764ba88`。§59 草案仍是 `b64d7e73d245b4440839f3044a82f62b0a4775d4898ede700d133c7c5608e50e`。D61 索引 `d605c936ed4df9c7166ed36064fbbdbb8c5aa1ae0306f9a49936acf3933707bc`、737 项封存摘要及所引 154 份旧控制材料仅核身份。未见本次产品/测试增量；既有未跟踪源码不是本轮新实现。追加前 R1–R44 共 **853,834 B / `2b0bb25660dd62baf3a965a94e8709504ec107c0c4d1cdac4e25bc1cbaa0fc7c`**。

### A：调用能否开始，由哪一次时钟检查决定

[提案 :7–9](../../plans/2026-11-21-b09-r44-ab-revision-scope.md#L7) 与[§59 :97–119](../../design/b09-fix-2/r41-shared-contract.md#L97)给出了同一判定。批次截止为 `D`，Host 在构造实际相对预算时取得 `H`，冻结 `E=min(D,H+T)`；不是在绑定或续授时重新起算。操作时钟以单调增量推进，墙时可以把它推前，不能因回拨让它后退或停在 `E−1`。Host 持有时钟、原 grant 和终态；collector 在**真正调用内层模型前**用同一时基和实际取消状态复查。调用前批次已到优先报批次到期，否则区分外部取消与较早 case 到期；已经调用后的强制关窗用其自身的仲裁顺序，不凭哪个 timer 先回调倒推首因。

`a-edge-valid / a-edge-rollback` 在各自墙时 `E−1` 下，只有操作时钟也 `<E` 且未取消的分支可进入；最早截止已到，即便 timer 尚未回调也不进入。绑定但从未授予是零笔账；已授未调须有该笔 ID、原四维预留、`knownUsage=null` 和前笔小计，无本笔模型回调/收据/发布；已调后普通失败不可改记未调用。保留首/续授等号、批次同到期、真取消三类邻例。进入不保证可以发布或完成读回。§47 的 `analysis/budget.ts:13–20`、`orchestrator-v2.ts:97–120,201–210`、`model-security.mjs:415–459`、`collect-analysis-evidence.mjs:373–382`、`analysis/service.ts:66–80,148–176` 说明只改某个 `Date.now()` 或仅看派生 signal 不够。这是既有 R29-01 截止问题的最小共同边界，不是新增缺陷或原生时钟验证。

### B：什么可结算，什么可读，什么仍须拒绝

[提案 :13–16](../../plans/2026-11-21-b09-r44-ab-revision-scope.md#L13)把观察、关窗及唯一结算交给同一本 Host AttemptLedger；collector 不另算账。安全投递由原笔句柄取样一次；首通知只冻结通知原件和当时截面，**不清预留**。自然交付或强制关窗一次胜出，包含通知后、自然返回前的同笔正观察；已关窗的回调不改旧账、不串入新笔。仅协议不符可阻止发布而不抹去独立可信费用；自然交付先胜且结算可信，稍后事务到期仍拒写，不退款。反之只有通知就被强制关窗，不得据通知伪造 settled、退出或可信结算。

| 已有 P2 的最小条件 | 新目标必须区分的结果 |
|---|---|
| R30-01：首笔 `G=4,q=2`，只观察索引 `[2]` 对 `[3]` | 两边不同索引数都为 1；只有后者最高序号越 `q`。应保留其正反证、该笔 unknown/全预留，无领域收据或发布；不是从一个见证推三次收费。 |
| R30-02：续笔 `G=q=2`，先 `[1,1,2]`，索引 3 在通知前或通知后、自然交付前到达 | 两种 3 均应拒结，不能以首通知切短整笔；没有 3 的合规重复仍可结。区分重复索引与重复 sequence，也区分原对象事后变值与实际再投递。文件能从**整窗已绑定的 3**反驳 known；单凭相同 phase 字节不能认定投递在通知前还是后。 |
| R30-01：首笔一个见证、已结 2；续笔合规递增投递 `1…32`，声明 2 | 对这个新表示，续笔 grant 内不同序号数 `n=2`，安全最高序号 `h=32`；保留越界事实、前笔已知 `(2,1,100,$0.0001)` 和续笔原预留 `(2,15,65436,$0.0999)`。从**原账**导出可读失败根，文件到达后拒成功；不是裁掉第 33 个观察、扩大 schema 额度，或把无根写成 verifier 已拒。未通知、无越界且普通断流时，原可回退条件仍可保留前笔合法 partial；失败根不证明零净增。 |

实际分界在 `attempt-ledger.ts:434–446,694–716,740–749,802–832,958–1006`、`orchestrator-v2.ts:227–245`、`collect-contract-evaluation.mjs:362–417` 与 `verify-contract-evaluation.mjs:73–98,318–407`。**未来须分别证明写端和读端**：正确拒结的 Host 出一份可读失败账，只证明一种输入；不能凭其根返回 `B09_EVAL_CASE_INCOMPLETE` 就认定读端会拒绝一份谎称 known 的账。后者的负例应保持新目标的版本、身份与附件摘要绑定正确，只让已给的正见证与结算矛盾；即便根标 failed，也须在成功/失败分流前识别矛盾。必要原件真缺则记缺证，不补零、不造根、不据相容材料认证收费。[§59 :335–341](../../design/b09-fix-2/r41-shared-contract.md#L335)已有这个次序，无需重写整稿。

### 必要依赖与交回

- **定价、切点与副作用（R42-01–04）**：有金额 cap、已绑定配置确无价时可以有已注册空账，不可能有 grant；只有配置摘要不能推出无价，四档零价不是缺价。可信金额按实有分桶和原费率核算；例如总量 100、费率只有 1/3 时，`$0.000101` 不在任何 `(100+2k)/10⁶`（整数 `0≤k≤100`）的原容差内。不把区间内相容当账单。返回才首通知且已证无丢弃/拒绝时，一条已保留 fetch 加另一条已保留标记要求本笔 `k≥2`；显式通知在两者前则 `k=0` 可达。这里的 `k` 是通知切点，不是全部分槽数。负例副作用另绑同一自有库、case、操作、前后态和原允许时段；缺一不报净增。成功业务读回仍须比较通过后由独立子进程按 Run/修订执行，未到达留 `readbackRef=null`，不续窗补证。以上是本片必要判据，不关闭 R42。
- **版本与其余责任**：按[§59 版本分流 :259–264](../../design/b09-fix-2/r41-shared-contract.md#L259)，新契约只限显式离线 fixture；若采用 W2 路由，Ledger3/Result3/Eval3 同版绑定，不以缺字段降级。D61 是 `synthetic-direct-submit-final-1`，旧账仍按原语义，旧 v1/C6 的通知期收据、历史 Result/cache/SQL 不重解释，不靠新路由 GREEN 消除未迁移风险。R42-05/06 的卡头、原人工头/笔记、所选书目的标题/发表时间/作者/第一署名机构及缺失状态，不由七行或 `paperPreserved` 代证；07/N1 的 PDF/版本/parse/block/page、解析坐标及降级、manifest 显示版本也不由账单或缓存键代证。不得跨引文拼数字、单位、条件，不以导入日代替发表日。若下一步要对这些项目作正向声明，相应事务/历史/文件证据就是前置，不能据本报告豁免。
- **不扩权或提前索证**：本次没有平台、密钥、网络或备份实测。B02/B13/G-B 仍可用 Windows 真实开发机包；包内 runtime 的路径/版本/哈希、系统凭据的跨进程读及仅清自建项与单独授权仍必需。干净无 Node 的 VM 与小范围分发在 V01/V02；macOS/Debian 原生延期不免代码/独审。签名条件及三端 Actions Release 产物在发行阶段到期，构建不是功能验证或发布授权。DOI 仍逐跳核公网地址、固定地址与 TLS，和内网备份分域；备份先保护 GC、取一致 SQLite 快照并固定对象，manifest 最后提交，恢复到新目录，排除凭据。这些路径没有本轮改动或新通过结论。

**交回原实现会话：登记“§62 修订范围限定接受，先 A 后 B”，不要登记为已获准改产品或执行测试。** 若要落实，先明确新目标、采用的显式路由、涉及的写端/读端、配对及适用实施/执行授权。R43 的 20 项额度已耗尽，R30 停线和 F06 暂停保持；最终仍要在同一新 source/build 集中复审原九项。§47 的 1,536/1,536 只是旧相关回归；正式全源、严格 A 九叶 `not_run`，计数/退出 null、0 正式工件。FIX-2 `review`，B09 `blocked / needs_evidence`，三 Gate `not_started`；S1–S7、M1、FIX-1 §50 两协议真正 SDK 终态、SDK-R、适用包与外证、F09/F11、F10 新 D2 均未放行。本审查只追加此报告；未执行产品脚本、测试、构建、verifier 或登记脚本，未开库、联网或操作凭据，未改 status、Gate、源码或原始证据。

## R46 — §72 最终冻版：R29 九项集中独审（2026-11-22 UTC）

**`changes_requested`，仅针对显式离线 W2。** §61 的四个原反例在这套新字节上已有修正对照：到期不进入模型；稀疏和迟到的越界见证不再被结算；跨笔 `1 + 32` 可以导出原账。合法前笔 partial 也能实写。但仍有三种 Host 可产生、collector 却不能封成根的失败，以及三种文件有足够证据反驳、却仍可当作可读材料的声明。均为 P2，条件列在下文。**不解除 R30 停线，不扩 F06。** 未发现 W2 打开 `contractAdmission` 或 `provider_live`；误认可读材料不等于业务成功、发生真实请求或收费。

### 审的是哪套字节

本会话沿用 R44/R45 的**审查**上下文，未参与 §63–72 实现、测试、冻结或交接编写。可见环境自报 `PI_PROVIDER=openai-codex`、`PI_MODEL=gpt-6.2-astra`、`PI_SESSION_ID=01a1fedc-845e-7745-a3da-524e7126effb`，不是后台身份认证；未切换模型、委派或新建 Agent。依据 ADR003→002、AGENTS、[机器状态](../status.json#L12006)、[§72](../rounds/B09-FIX-2.md#L869)、[R29 验收表](../../plans/2026-11-20-b09-r29-cross-layer-acceptance.md)、[§63 范围](../../plans/2026-11-22-b09-r45-bounded-implementation.md)和[离线 D1 边界](../../../artifacts/B09/B09-FIX-2/20261122T152126Z-r45-w1-profile/R29-readiness.md)。下文 **D** = [§72 工件目录](../../../artifacts/B09/B09-FIX-2/20261122T161652Z-r29-repair-d1/R29-review-handoff.md) 所在目录。不是重审 §59 草案、W1 产品或完整 W2 成功准入。

| 入场检查 | 独立核对结果（SHA-256） |
|---|---|
| Git / 未跟踪文件 | HEAD `419323634caa5a0141882bf9567b378fd05209ee`，`main` 领先本地 `origin/main` 1，空 index；29 个 tracked 修改、351 个未跟踪文件。排敏真实 `git diff HEAD --binary`（禁 ext-diff/textconv）1,630,116 B / `4c497a0b0e92eb55bc1bfc7309950f0552e1a621d68631235cbacb7bea167755`，排敏 `diff --check` 无输出；按路径比较 350 个非敏感未跟踪文件原字节映射 `b37963110accbb7db6bcb775b7d479a7307ad3744363115b634e7a8d424459b4`。排除项不读、不散列。 |
| 源、构建与前像 | 独立枚举 298 源并核原字节 `b65a5914d346c036e0a8c11530e1b811204ecd80fa694a0322b9610f7cdaddb5`；1,655 编译输入、160 输出匹配 `services/host/dist/build-manifest.json` `68c602eaa032a7fc61ec55e44e82e6b23987960bb5fc9af0bf28c8a321dc5c8c`。相对 §47 是 23 个源修改（均找到原字节前像）、4 个新增、无删除，不是把整棵脏树作为本片改动。相对 §71 是七个源修改；以 D/`before` 实物逐行重建的 `D1-repair-source.diff` 为 `bafad684a6c4b0139ea2e1f786dde4af2a4ecad1a7aaf3aa30a5e6e751b2251a`。 |
| 登记与证据 | D/`review-fingerprints.json` `aa8b4b5c6084ee183823cc7e40308b1e36485c89952d6e3b02d96ae169703e4f`；D/`validation-summary.json` `00227db5a48f2f813e8dca49f0a3c243347c0e68f4f342a067bc785b29fab075`。原索引 1,369 项匹配，登记的三份文档匹配；核对了 Git 忽略的输入脚本、命令、观察和真实存在的根/附件，不只看 handoff。追加前 R1–R45 共 865,456 B / `e4a767f554fffefd8b4cc469c66e9022ad89aaf74c4a44de9b4c342613aab9d6`。 |

**原执行记录，并非本审查重跑：**A 分组 6/6、11/11、8/8，B 分组 17/17、5/5、3/3，存储 4/4、修复 8/8（另一个 focus 1/1）；部分 A 是时钟诊断，不是每条都产 Eval3。邻接 Vitest 原 JSON 有 5 文件、319 个 passed 断言；W1 是未按名筛选的单文件 176 个 passed、0 跳过、exit 0，138.313 s／原 250 s。类型、双构建、格式及有限扫描有同版记录。D 索引内 62 份 `command.json` 含三次 exit 1：`red` 是 §71 的业务差异（实得 0/0，对照要求 1/1）；初次 `repair` 的编码键序/费率对照不成立；`finance-cuts` 的共用目录碰撞不是产品 RED。逐根再查时，65 份 `report.json` 的 879 个附件引用中，5 个摘要差异**都在这一次碰撞的** `finance-cuts/bound-reserve-rejection/report.json`；不用它作有效负例，另存的 `finance-isolated` 三份独占对照才可归因。没有补造或改写失败文件。正式全源和 B01–B09 九叶不在这些计数内。

### R29 九项逐项判定

| 项 | 在最终冻版可作的判定 |
|---|---|
| 01 截止与调用 | **调用边界符合；空账封存仍冲突（R46-01）。** `dispatch` 的 valid / monotonic-cutoff、case/批次等号、取消，`a-files-1/2` 的未授、已授未调、已调尾错均可区分；续笔等号保留前笔已知及原预留，不从零行反推未调用。 |
| 02 逐笔见证与收据 | **原稀疏/跨窗例符合；文件计数仍冲突（R46-02）。** `b1f` 里同样只见一个序号，2 可与 `q=2` 相容，3 不可；续笔 3 在通知前或后分别是 `k=4/3`，都拒结。跨窗末笔 `n=2,h=32` 保留原额，前笔 2 请求未抹，真实失败根可读；`second-legal-repeat` 及另绑 known/phase 的拒绝副本不是同一性质的证据。 |
| 03 财务首因/普通尾错 | **写端三组符合；文件仍冲突（R46-03）。** `finance-isolated` 见真实 unknown、不可回退、旁路 0/0；`partials/ordinary-prefix-published` 是未通知普通尾错，只有前笔可选，实增 1 Run/7 AI。比较失败的邻例仍实增 1/7、`readbackRef=null`，事务到期回滚的邻例是 0/0。 |
| 04 通知时协议 | **通知截面的正反判定符合；三种原因完整读回受 R46-03 阻断。** 同为 `usage=null`，有终态的合规截面不因此置协议位，缺终态后断流的 `e=3,f=4` 保留协议错和独立网络尾因；`profile-only-known` 的单请求不足以证明协议成功，却能保留可信财务。不能用任何一例证明实际 SDK settled。 |
| 05 unknown 的完整预留 | **符合本 W2 有 cap 的判据。** 真实续笔保留 `(请求 2，工具 15，tokens 65436，美元 0.0999)`，已知小计另列；三个归零副本在共享账/文件端被拒。文件还逐维核原 policy 扣前笔后的确额（`w2-failure-evidence.mjs:434–447,546–564`）。W2 固定 cap；无 cap 的 null、v1 及已结零只在相应旧契约解释。 |
| 06 详情覆盖 | **正常、少选、无匹配符合；W2 真截断正例缺证。** `storage-detail` / `storage-pairs/coverage-and-identity` 绑定原解析 2/7、未截断，少选在事务、独立历史和文件分别拒绝；文件所拒的是已有的投影矛盾，不是重演 parse。`owned-no-heading-match` 是明确的合成 parse：0/1、未截断，确有存储/读回。在场 parse 的 `T>24 或 S<M` 双向检查见 `result-v2.ts:605–635`。D 中所有 operation 只有 7/7、2/7、0/1，`truncated` 全为 false；邻接中的 `indexed-prefix/body-prefix` 属 Result2。不能称本版 Result3 已实测真截断；也不主张代码已误判这一分支。 |
| 07 模型标签、继承与人工 | **符合所列限定对照。** V05 拒无证无理由的本 Run 槽，不计命中；有明确理由的标签可保留 partial。`legacy-manual-labels` 同一 D1 真事务增 1/1，负例三入口分别 `INVALID_ANALYSIS_RESULT` / `INVALID_STORED_ANALYSIS` / `B09_EVAL_RESULT_INVALID`；核的是实际旧 Run 字节、AI 父、人工卡头及正文和改变今日 override 后的旧快照，不是用行数代证。 |
| 08 事前修复预留 | **原 token/金额配对符合；仍冲突（R46-05/06）。** `repair2/3` 足额两次进入、选 `repair_accepted`，实写 1/1，比较后的独立历史读回有原件；余额不足不授次笔，两个财务内部相容的副本拒 `B09_EVAL_USAGE_INVALID`。仍未排除不可能的编码长度；已 grant 的修复也可能产生不能封存的真实领域拒绝。 |
| N1 未开始原因 | **符合所列已发布单笔 partial 的判据。** 剩 1 请求、请求耗尽均有 `repair_not_started_budget_insufficient`；删掉应有原因的已绑定副本拒 `B09_EVAL_RESULT_INVALID`。`single-attempt-policy`、`accepted-but-evidence-missing` 均不添原因。没有任何可选槽的失败不是这种 partial，见 R46-04。 |

### 仍需修订的六处：位置、最小条件、责任归属

下列是**静态分支结论**，不是六个新执行的 RED。每项均给出可沿用的已封存邻例；未构造新文件、未开库。`verify-b09.mjs:244–263` 只有在 W2 失败读校验返回后才附 `failureReadback` 并抛 `B09_EVAL_CASE_INCOMPLETE`；共用预检若在 `w2-failure-evidence.mjs:984–994` 先抛出，写端没有根，不应记作「实际文件已拒」。

1. **R46-01 · P2｜缺价的真实空账可因稍晚结束而丢根。** [Host 先查活动再查价目](../../../services/host/src/analysis/orchestrator-v2.ts#L285)；[collector 后采 `endedAtMs`](../../../tools/analysis/collect-contract-evaluation.mjs#L542)。沿 `a-files-1/missing-price`：已绑定、有金额 cap、确无价，最后守卫在 `E−1`，Host 报 `ANALYSIS_PRICE_UNKNOWN`，没有 grant；只让 collector 的结束采样到 `E`。文件[把 `ce>=E` 当作缺价判定时已过期](../../../tools/analysis/w2-failure-evidence.mjs#L691)，合法零笔终账在写根前报 `B09_EVAL_TIME_INVALID`。**最小修复：**核已绑配置、零 grant 和曾有有效检查时刻的必要条件；若要认证先后须用作决定的采样，不把 case 结束时间替作该采样。保留到期时才首查的真正超时、显式零价、真缺配置三条界线。
2. **R46-02 · P2｜有顺序拒绝、无溢出时，文件仍允许虚增合规索引数。** `packages/contracts/src/analysis-attempt-ledger.mjs:268–296` 在顺序检查**前**计最高值 `h`、**后**才把合规索引计入 `n` 并保留 phase。D/`b2-last/rejected-order-positive-high` 原件为 `w=[1,1,3,1,4,1,18,0]`，只有一条保留的 `fetch-start(2)`；重复 sequence 的 3 提高 `h`，不增加 `n`。位 1（溢出/标记）未置，所以每个合规输入都已保留。只令账内 `n=2` 并使总见证数一致，原收据、phase、`h`、错误位及预留都不动：[文件第一遍](../../../tools/analysis/w2-failure-evidence.mjs#L204)只拒 `kept.n>n`，[第二遍](../../../tools/analysis/w2-failure-evidence.mjs#L625)因位 2 跳过相等检查。由此可将不存在的第二种合规见证当可读事实，尽管财务仍 unknown。**最小修复：**在已证无溢出且原附件齐时，对 `n` 重折叠取等；对 `h` 保留顺序不合规正观察所需的下界语义。不能为求两个数相同而丢掉真实 3，或把真正缺失/溢出当零。
3. **R46-03 · P2｜文件能把已证财务拒绝改报成网络尾错。** `attempt-ledger.ts:920–937,1103–1140` 对已安全通知但用量缺失/估价不可信的自然交付保留 `ANALYSIS_USAGE_INVALID`。D/`finance-isolated/unknown-incomplete-notice-throw` 是现成配对：次笔 `p=1,e=3,f=4`，通知 `usage=null`，尾因 `MODEL_NETWORK_ERROR`。真账的预留、协议位和尾因都正确。保持这些附件，仅让账内首因和 `operation.cause` 同报网络尾错：[文件](../../../tools/analysis/w2-failure-evidence.mjs#L528)核协议位、unknown 和原预留，却只在序号/竞争财务反证、known 协议错或未通知等分支限定首因；`op.cause===tail.firstFailure` 又能满足后段检查。错价但协议无错的通知后断流同理，不能据尾错声称可回退。**最小修复：**从同一结算判定导出可确定的拒因种类，与 `firstFailure`、通知协议位、内层尾因分别比对；区分超原额度与缺用量/错价，不把所有 unknown 定成一种错。保留未通知的合法前笔 partial 和纯协议错的 known。
4. **R46-04 · P2｜无一可选槽时，正确的 case 拒绝写不成失败根。** 在 `repair2/single-attempt-policy` 的显式单笔 D1 路由，保留活动窗、完整事件及可信结算；候选只给一个单位不符的 D1 claim、无分类。空分类合法；报告是非 fatal `rejected`、零 accepted，逐笔首因是 `ANALYSIS_UNIT_MISMATCH`。按 `orchestrator-v2.ts:454–478,583–585`，这次不能选中、不能续授，**操作**报 `ANALYSIS_NO_ACCEPTED_ITEMS`；collector 明确认识此码（`:227–233`）。[Eval3 预检](../../../tools/analysis/w2-failure-evidence.mjs#L661)却要求它等于末笔局部首因，此处又不是 deferred 或失活，因 `B09_EVAL_LEDGER_INVALID` 不写根。**最小修复：**用已绑报告和确无可选快照核 `NO_ACCEPTED_ITEMS`，将 case 结果与逐笔拒因分别保存；不伪造 partial、不放任任意不等原因。
5. **R46-05 · P2｜修复违反保护槽产生的真实 R01 报告被当作不可读。** D/`repair3/fit-tokens-then-contradiction` 首报告仅 `s0.c1` 是 target，`s0.c0` 已接纳。足额次笔即使修好目标，只要还改了 `s0.c0` 的合法原值，就不能使用新候选。`orchestrator-v2.ts:426–464` 明确产生有候选摘要的 `fatal/R01` 并交原账；`attempt-ledger.ts:1258–1264` 记录报告摘要及首因 `ANALYSIS_INPUT_CHANGED`。**正确的业务结果是拒绝发布，而费用仍已结。** [失败读端](../../../tools/analysis/w2-failure-evidence.mjs#L586)对每份报告无条件调用[明确排除 fatal 的可选性谓词](../../../services/host/src/analysis/validation-report.ts#L293)，因此连真实失败文件也不能由写端预检封存（`B09_EVAL_RESULT_INVALID`）。**最小修复：**分开「此报告确实绑定本笔」与「此笔可选/可续授」；仅允许符合本笔阶段、绑定、摘要和首因的真实 fatal 作为末笔失败材料，无 Result、无续授，不动已结账。不得简单删掉旧结果的 nonfatal 发布守卫。
6. **R46-06 · P2｜续授读端信了一个编码器不可能产生的信封字节数。** D/`repair3/fit-tokens-then-contradiction` 的 D1 实物 `repairPrompt=[5612,5984]`（raw/body UTF-8 B）。[Host](../../../services/host/src/analysis/repair-feedback.ts#L48)用 `JSON.stringify({prompt})` 并连续预留两份；[文件](../../../tools/analysis/w2-failure-evidence.mjs#L598)只要求 `raw+13 ≤ body ≤ 6×raw+13`，然后以**声明的** body 作精算。仅固定 `packages/harness/prompts/section-detail-v2.md` 就有 13 个 LF，这 13 个字节在外层 JSON 中各多一个转义字节；还没计 feedback 或任何私人内容。故 `raw=5612,body=5625` 明确不可能。按原同价 1、输出上限 2048，让首笔已用 50,190 tokens，余 **15,346** 且 2 请求、工具/金额足够：文件的两份 `2×(5625+2048)=15346` 恰好能放下；仅按上述公共字节就至少需 **15,372**，真实原测量需 **16,064**。实际次笔只用 10 tokens 不能倒证获授；各级已结用量/收据相符、无伪造业务读回也不能消除矛盾。**最小修复：**对同一字符串的 raw/body 先用受信 scope 模板、固定反馈及绑定报告可证的编码关系排反证，再用共用 `reserve` 判断 token/context/金额；不保存被拒正文，不从短的下界推可授。原足额及 3,000-token 不足对照都须保留。

### 证据边界与交回

- SQLite 的业务 `readbackRef` 来自比较通过后、窗内独立只读进程核本 Run 与修订；自有负例控制器的同库前后态是在**控制**时段记录的旁路净增，不延长模型时窗，不填业务引用。`storage-pairs` 用传入坏值调用真实事务、在自有库副本验证坏历史，不声称坏行曾进入原业务库；`backup()` 用于该负例副本，不是 B11 备份/恢复或 GC 验收。
- 本片可核本 Run 的引用绑定、同块数值/单位/条件、绑定 parse 的页/坐标质量与样本中的人工头；不据一个样本或 `paperPreserved` 宣称历史四字段（标题、发表时间、有序作者、第一署名机构及缺失状态）已全面验证，不以导入日或作者归属补缺。未知坐标要降级到页，人工书目/标签/笔记、manifest 显示版本等 R42 责任不借证关闭。DOI 的逐跳公网校验/固定地址/TLS 与内网备份分域；备份保护 GC、取一致快照并固定对象、manifest 最后提交、恢复到新目录且排除凭据，本轮无这类新实证。
- 遵循 ADR003/002：B02/B13/G-B 可用真实 Windows 开发机包，须核包内运行时；系统凭据跨进程读取、只清自建项与单独授权仍在。此处为合成模型、memory、自造样本；控制脚本用锁定 Node 不等于新包验收。干净无预装 Node 的 Windows VM/小范围分发在 V01/V02；macOS/Debian 原生延期，代码与独审不免。签名条件、三端 Actions Release 产物在发行阶段要求，构建不等于功能验证或发布授权。

**交回原实现会话：登记 R46，保留已修原例，按 R29 停止规则先明确上述写端/读端的共享判据与失败终态，再提有范围的修订/复验。** 本报告不续 §61 额度或给新执行授权；不恢复同类分支补丁，不按总用例数关闭 R30/R42。FIX-2 保持 `review`，B09 保持 `blocked / needs_evidence`；正式全源和严格 A 的九叶 `not_run`、计数/退出 null、0 正式工件。M1、S1–S7、FIX-1 §50 两协议真正 SDK 终态、SDK-R、适用包/外证、F09/F11、F10 新 D2 与三 Gate 均未放行。本次只读 Git、源文件和已保存工件，唯一仓库写入为追加本报告；没有运行项目、测试、构建或 verifier，没有开库、联网、访问凭据或修改 status/Gate。

## R47 — §74 同冻独审：R46 六项原例与 R29 九项（2026-11-23 UTC）

**结论：`changes_requested`。** R46 的六个原反例在新冻版都有有效的修正对照；R29-06 缺的 Result3 真截断也已补到。仍有七项 P2 静态分歧，包括两种 Host 会产生、写端预检却不能封存的失败，以及文件手中已有反证却仍可读的声明。**这不是七次新执行的 RED，也没有发现 W2 开放业务成功或真实服务准入。** R30 停止条件仍成立，F06 不扩面。

### 目标与证据身份

本会话沿用 R44–R46 的**审查**上下文，未参与 §73/74 实施、运行取证、登记或编写交接。宿主环境自报 `PI_PROVIDER=openai-codex`、`PI_MODEL=gpt-6.2-astra`、`PI_SESSION_ID=01a1fedc-845e-7745-a3da-524e7126effb`；不是后台身份认证。未切换模型或创建、委派 Agent。依据 ADR003→002、AGENTS、[机器状态](../status.json#L7536)、[实际 §74](../rounds/B09-FIX-2.md#L883)、[§73 有界计划](../../plans/2026-11-22-b09-r46-bounded-revision.md)、[R29 验收表](../../plans/2026-11-20-b09-r29-cross-layer-acceptance.md)及 ADR013 的单快照选择规则。只审显式离线 `contract_fixture / synthetic-direct-submit-final-2` 的同版 Ledger3 / Result3 / Eval3；不将 §59 草案整份当作本片已批准的实现范围。下文 **D** 为[本次工件目录](../../../artifacts/B09/B09-FIX-2/20261122T190813Z-r46-bounded/R46-review-handoff.md)所在目录。

| 核对对象 | 独立核对结果（摘要均为 SHA-256） |
|---|---|
| Git 与入场工作树 | `main`，HEAD `419323634caa5a0141882bf9567b378fd05209ee`，领先本地 `origin/main` 1，index 空。29 个 tracked 修改、352 个未跟踪文件；排敏真实 `git diff HEAD --binary`（禁 ext-diff/textconv）1,635,064 B / `829bd2cf71bf5f7c0e13b6a60c53eecad91092ad970c6fc89afa584d75d96315`，排敏 `diff --check` 无输出。351 个非敏感未跟踪文件原字节映射 `a7660d571ea90d9b99b0fd07d6f0285d083dbbd16937d18f0c239129994c7032`；排除项不读、不散列。除 status 外的排敏 tracked diff 仍与 §73 登记相同。原脏树不算本片新改动。 |
| 源、构建与前像 | 独立枚举 298 源，原字节映射 `210e4ab5baac9f481a5a5f7fe3433b57275b54d8929d3c58f3c0ba64abed6cfe`；1,655 编译输入和 160 输出均匹配 `services/host/dist/build-manifest.json` `996a3ec8d69456bf404ddb86d621f08a5c45865650d1136af13be4549c99ed01`。相对 §72 只有六源修改，无新增/删除；六者均未跟踪，单看 tracked diff 会漏掉全部产品变化。以 D/`before` 的原文件逐行重建 `R46-W2-source.diff`：25,170 B / `c706e20dddf67781a9f71009b7deacc301381932421e8b5b03f477d3f85b537f`。逐路径前后摘要见[最终指纹](../../../artifacts/B09/B09-FIX-2/20261122T190813Z-r46-bounded/review-fingerprints.json)。 |
| 登记与封存 | D/`review-fingerprints.json` `0d54d8261d79e88009d0ff9ad51a185aaf6350677314bac3eaf4d45f83c971fb`；D/`validation-summary.json` `ac4633facb88d5077d4a9e22074ce3a74671312fe916136e872bcb4b9264e0cb`。核对 §73 入场/登记、§72 原索引 1,369 项、新索引 1,753 项和三份登记文件；新目录 85 份根（含旧版 RED 及反证副本）的 1,121 个附件引用均能按各自原字节匹配。未打开目录中的库。追加前 R1–R46：882,885 B / `6858a9757ccb14a74405664535edc32f65fd916a477fa6755f15b900c02b4fb8`。 |

**执行记录归原执行会话，本审查未重跑。** 76 份 `command.json` 对照各自 pre、源/构建及日志：68 次 exit 0、8 次 exit 1。六次非零是 §72 原冻的业务 RED：01/04/05 无根；02/03/06 的矛盾副本实际返回带 `failureReadback` 的 `B09_EVAL_CASE_INCOMPLETE`。另两次是截断夹具准备失败、初次 W1 探针读旧路径 `ENOENT`；组合工具中断的 `red/06/pre.json` 没有最终计数，不能另算一次业务 RED，06 采用 `red-isolated`。行政封存脚本的 `sourceFiles` 映射错误也不是业务失败。

§74 新定点 11/11（上限 12）。同冻 A 三组 6/6、11/11、8/8；B 三组 17/17、5/5、3/3；存储 4/4、修复 8/8。邻接 Vitest 原 JSON 为 5 文件、319/319。类型、双构建、格式和 267 文件有限扫描有对应原记录。W1 初次无采样、未跑整文件；重试脚本只换收据路径，两个进程编译输入采样 4.654/3.858 s、整收据 3.435/3.444 s，满足原 ≤60% 门槛。随后未筛选整文件 176/176、零跳过、exit 0、145.493 s／原 250 s；与 §72 的 176 个断言名及次序相符。包内控制 Node 原文件摘要为 `1c331340fa6cac5e4294725959070a143fa0507195a78ad77eed7943f719aac9`，记录版本 v24.22.2 / npm 11.6.2。没有拿旧报告贴新 hash，也不能把这些离线记录算作正式九叶。

### R46 六项：已修的原差异与仍在的边界

| 项 | 本冻版原件及判定 |
|---|---|
| 01 缺价空账 | **原例符合。** `green/01`：最后 Host 检查 `E−1`、collector 结束 `E`，真无价、零授予/调用、0/0，缺价根可读；去掉配置附件不可读。`01-equality` 首查等号真超时，`01-zero-price` 实调一次且金额已知为 0。不同截止先后次序仍有 R47-01。 |
| 02 合规见证数 | **原例符合。** `green/02`：真实 `n=1,h=3` 得以保留，无溢出时虚报 `n=2` 的绑定副本被文件拒 `B09_EVAL_LEDGER_INVALID`。未把被拒观察 3 当第二个合规索引。`h` 的来源仍有 R47-02。 |
| 03 财务首因 | **原例符合。** `green/03`、`03-estimate`、`03-overgrant`：不完整通知缺 usage / 完整通知错价分别保留 `ANALYSIS_USAGE_INVALID`，可信量超 grant 保留 `ANALYSIS_BUDGET_EXHAUSTED`；尾因均 `MODEL_NETWORK_ERROR`，仅第一案有通知协议位。三份把财务首因改成尾错的副本均被文件拒。结算终态及可信通知后抛错的邻例见 R47-03/04。 |
| 04 零可选项 | **单笔原例符合，跨笔选择仍冲突。** `green/04` 的操作 `ANALYSIS_NO_ACCEPTED_ITEMS` 与逐笔 `ANALYSIS_UNIT_MISMATCH` 分存、0/0；去报告拒 `B09_EVAL_ARTIFACT_REQUIRED`，有可选项却改报无槽的 `01-zero-price` 副本也拒。反向声明和两笔均未获选见 R47-05。 |
| 05 保护槽 R01 | **真实拒绝原例符合。** `green/05` 的两笔均已结，末笔 `fatal/R01`、`ANALYSIS_INPUT_CHANGED`，无 Result、0/0；绑定副本把全局字段 `scope` 改成 `binding` 被拒。不能把同一候选误报保护槽变更，见 R47-06。 |
| 06 修复输入长度 | **原 `body=raw+13` 副本已拒，事前授权判据仍冲突。** `green/06` 足额两次实调、选择 `repair_accepted`，真写 1/1 并独立读回；长度副本未冒造业务读回，被文件拒 `B09_EVAL_USAGE_INVALID`。还存在能由同一公开编码反证的紧边界，见 R47-07。 |

### R29 九项：同一冻结版的集中判定

| 项 | 符合／仍冲突／缺证及范围 |
|---|---|
| 01 调用前最早截止 | **调用点符合；失败封存仍冲突。** `dispatch`、`a-returns`、`a-files-1/2` 区分了有效、回拨、等号、取消及已授未调；不能从 0 行倒推 0 次调用。R47-01 是已经正确拒调但不能写根。 |
| 02 整窗见证 | **Host 配对符合；文件仍冲突。** `b1f` 合法稀疏/重复、通知前后越界、跨窗 `1+32` 都有原件；后者次笔 `n=2,h=32`，不结该笔、不抹前笔、可读但拒成功。R47-02 并非要求把 `n` 当 `h`。 |
| 03 财务首因与回退 | **拒不可信财务、保留合法前笔的原例符合；终态读回仍冲突（R47-03/04）。** `partials/ordinary-prefix-published` 是未通知普通断流，实际选前笔、增 1 Run/7 AI；比较失败的邻例也增 1/7 但业务 `readbackRef=null`，事务截止回滚则是 0/0。 |
| 04 通知时协议 | **截面判定符合；已通知后尾因与首因的绑定仍冲突（R47-04）。** `finance-isolated` 与 `green/03*` 的 `e=3/4` 分开，`usage=null` 本身不置协议错；`profile-only-known` 协议失败仍有可信小计。合成时序不是 SDK 终态。 |
| 05 unknown 全预留 | **符合本 W2 有 cap 的限定判据。** `finance-isolated` 续笔保留 2 请求、15 工具、65,436 tokens、$0.0999，前笔已知小计另列；三个按维归零的绑定负例实际被拒。无 cap 的 null、显式零价、已结零和缺配置仍不同。 |
| 06 详情覆盖 | **符合；R46 所记截断缺证在本片已补。** `green-projection/r29-06-truncated` 是同一已批准 PDF 的派生分块，实际经 Result3 D1，`S=2,T=25,truncated=true`；候选报告 accepted、结果 partial，事务 1/1，比较后独立历史一致。反标未截断拒事务/文件。`storage-detail` / `coverage-and-identity` 的原解析 2/7 未截断、少选的事务/历史/文件拒绝，以及明确合成的 0/1 无匹配也在。**2/25 证明这条真实写读链，不证明原生 parser 自然产生这次截断。** |
| 07 模型标签与人工保护 | **符合所列配对。** `storage-pairs/legacy-manual-labels` 区分 V05 无证无理由／有理由的本 Run 标签与继承项；反证分别拒事务、独立历史、文件。比对旧 Run、AI 父、人工头和正文、后改 override 前的历史快照，不只看行数。 |
| 08 事前修复预留 | **原 token/金额不足与足额配对符合，仍冲突（R47-05/06/07）。** `compat/repair-prevent` 不发不可行次笔；`compat/repair-fit` 足额才两次进入、选后笔、增 1/1，两份事前余额不足的绑定副本被拒。不能用次笔事后低用量证实事前可授；拒绝的修复也必须能据实封存。 |
| N1 未开始原因 | **符合所列已发布单笔 partial 配对。** 剩 1 请求和请求耗尽均保留 `repair_not_started_budget_insufficient`；去理由的副本拒。`single-attempt-policy`、`accepted-but-evidence-missing` 不强加二次尝试原因。无可选结果不是这一类 partial。 |

### 七项静态发现：条件、影响与最小修订点

以下均在上述 source/build 的**显式离线**入口按源码追踪，未构造/执行新副本。写端在 `tools/analysis/w2-failure-evidence.mjs:983–993` 先预检再写根；没有根不说成 verifier 已拒。读端在 `tools/verify-b09.mjs:251–263` 仅在共享校验返回后才抛带 `failureReadback` 的 `B09_EVAL_CASE_INCOMPLETE`。下文「误读」指认可一份不可能的**失败材料**，不是成功准入、真实收费或数据库被改。

1. **R47-01 · P2｜批次先到，两次活动采样跨过等号时，正确的未授予超时不能封根。** `orchestrator-v2.ts:186–197,288` 依次调用 `budget.check()` 和 `window.check()`；后者按最早截止 `E` 抛 `ANALYSIS_TIMEOUT`（`fixture-operation.ts:123–128`）。例如批次截止 `D=B+60000`，预算采样 `P=B+20000`，Host 构账 `H=P+10`，故相对截止 `R=H+40000=D+10`、`E=D`。已绑定、未授予，第一检查在 `D−1`，第二检查在 `D`，collector 收尾也在 `D`。没有调用或预留，但 `w2-failure-evidence.mjs:690–699` 要求 **`ce≥R`** 才认该超时，写前报 `B09_EVAL_TIME_INVALID`。这不是已修的缺价误判，也不是允许等号调用。**最小修订：**以实际可发该码的守卫和 `E` 核时间必要条件，分清相对截止与最早截止；保留取消、批次拒绝和真正窗内缺价的配对，不放宽派发。
2. **R47-02 · P2｜无溢出且没有任何已留存的 worker phase，仍能宣称该 worker 的正索引已越界。** 在 `createFixturePhaseFold`（`packages/contracts/src/analysis-attempt-ledger.mjs:259–295`），只有安全归一化的 `worker/fetch-start` 提高 `h`；顺序拒绝需要**同一 origin 先有合法前项**。无溢出、附件齐且只含一条 `host-start` 时，任何首次安全 worker phase 都会被保留；不安全值不能贡献正 `h`。以 `green/02` 的首笔 grant 4、收据声明 2 为邻例，`k=1,n=0,h=3,f=18` 与上述完整附件矛盾。`w2-failure-evidence.mjs:157–175,609–627` 核 `n=0`，却因顺序/形状错位 `f&2` 只核 `h` 下界，仍可把不存在的 3 当作拒结的财务反证。**最小修订：**重折叠时保留是否曾有可作顺序前项的 worker 观察；已证无损且不存在该前项，就不能以顺序拒绝解释额外的 `h`。保留原 `fetch-start(2)` 后拒 3 的真例及确有丢失的窗口；不是遇到错误位就一律令 `h=n`。
3. **R47-03 · P2｜文件拿到了结算决定，却没有核它决定的 execution。** `attempt-ledger.ts:553–566,1189–1199,1228–1245` 明确分两路：可信量超 grant 是 `refused`，`fail()` 后为 `failed/unknown`；缺用量或无法信任估价是 `unresolved`，先置 `completed` 再保留 unknown。D/`green/03-overgrant` 和 `green/03` 两个次笔即如此，都是自然抛错、有安全通知、无候选。`w2-failure-evidence.mjs:506–528` 取共享判定的 `code`、用量和预留，没取上述 execution；账的 `fixtureWindowShape`（`:340–348`）也未约束这种 `z=2,p=1` 的 execution。仅把前者写成 `completed` 或后者写成 `failed`，原收据、原因、全预留和尾错仍能通过这些判断。**最小修订：**在有完整绑定依据的自然结算路径，以共享决定核 `execution` 与 `settlement` 的配对；不要把所有 unknown 改成 failed，或用合成 cleanup 证明 OS 退出。
4. **R47-04 · P2｜安全通知已可信结算、无协议/财务故障时，文件仍可把不可回退的尾因读成普通网络失败。** D/`b2-last/grade-after-natural` 次笔 `w=[2,1,1,1,4,1,0,0]`、known、无候选；原 `innerFailure` 和逐笔首因都是 `MODEL_NETWORK_ERROR`，根只报 `B09_EVAL_W2_RESULT_NOT_READY`，没有发布。按 `attempt-ledger.ts:1039–1055` 和 `orchestrator-v2.ts:519–563`，这一支没有更早拒因，Host 应采用实际内层错误。若绑定诊断指向 `ANALYSIS_INPUT_CHANGED` 而账仍报原网络首因，`w2-failure-evidence.mjs:496–505,537–543` 只检查它是有限码，仅 `p=0` 才比对首尾；`:636–643` 仍按账内普通码称可延后选择前笔。这与已绑定尾因相反。**最小修订：**安全通知、自然 throw、可信结算且无更早锁存故障时，从同一关窗决定核实际尾因、首因和是否可回退；已有财务/协议先因时不要求二码相等，未通知的合法 partial 保留。
5. **R47-05 · P2｜「某槽通过」不等于「本链选中了某个快照」。** 按 ADR013 §3.3 及 `orchestrator-v2.ts:451–465,570–574`，首笔须至少一槽通过；次笔只有**整份**通过且未截断才能取代首笔。沿 `green/04` 的 D1 单位拒绝和 `green/06` 的足额双笔：首笔两条 claim 均单位不符、无分类；续笔保持布局，只修好一条。两笔可信结算，报告依次 `rejected`（0 槽）、`partial`（1 槽）；Host 没有选中任何快照，操作报 `ANALYSIS_NO_ACCEPTED_ITEMS`，末笔仍是 `ANALYSIS_UNIT_MISMATCH`。`w2-failure-evidence.mjs:654–685` 却要求所有报告都是零槽的 `rejected`，真实失败写前报 `B09_EVAL_LEDGER_INVALID`。反向在已封的 `green/04` 单笔零槽中，若操作声称是逐笔单位错而非无可选项，`:677–678` 又会仅因等于末笔首因而认可。**最小修订：**用同一首/续笔选择规则折叠已绑报告，再校验 case 终态；既不选次笔局部项，也不把局部拒因当作操作结果。保留真实失活优先级、致命拒绝和合法前笔 partial。
6. **R47-06 · P2｜相同候选摘要仍可被文件判作次笔改动了受保护内容。** D/`green/05` 的首/续笔候选摘要实际不同；R01 的 `repair/global/scope` 路径正确。若两笔声明**同一**非空候选摘要、同一文档/规则/布局，则相同规范候选不会改变受保护槽或顶层数据，首笔已有的局部拒绝也不会变成 R01（`repair-feedback.ts:176–216`、`orchestrator-v2.ts:427–445`）。`w2-failure-evidence.mjs:559–575` 与 `validation-report.ts:345–356` 逐笔核报告摘要、末笔 R01 形状和首笔可修，却没有比对两候选摘要；绑定好的「同候选却改保护槽」在无 Result 路径仍可读。Result 选择路径已有同摘要的确定性约束，不能只在有 Result 时才拒这种矛盾。**最小修订：**把同绑定、同候选摘要的确定性检查用于失败分流；同摘要不能产这个 R01。不同摘要本身并不证明改保护槽，也不要强求真实 R01 的两份布局完全相同。
7. **R47-07 · P2｜修复预留仍可依赖低于公共 JSON 结构必需长度的声明。** `repair-feedback.ts:34–60` 只计模板前缀、反馈前缀与末尾 `}`。在 `green/06` 的绑定报告上，这三段的 UTF-8 长度分别为 2021、669、1 B，外层 JSON 必需额外转义分别为 15、56、0 B。原 `[raw,body]=[5612,5984]`；新谓词实际下界 `5612+13+71=5696`。但 `context-builder.ts:246–263` **总是**在第一前缀之后附上 `JSON.stringify(data)`；仅固定键 `"untrustedDocumentData"` 的两个引号就另需 2 B，与已计前缀不重叠。故相同 raw 的 body 至少 5698，即使不知道任何正文/元数据值。按原同价 1、输出 2048，两请求、首笔已用 50,048 tokens、余 15,488 时，声明值使 `2×(5696+2048)=15488` 恰可授，公共字节已证至少需 **15,492**；原实测需 16,064。文件在 `w2-failure-evidence.mjs:578–596` 直接以该声明调共用 `reserve`，可认可 Host 不可能授予的续笔材料。**最小修订：**从同一生产编码推导含必有的上下文对象和候选结构的 raw/body 必要界，在绑定余额上再算两份预留；不要逐个补换行特例、恢复私人提示或以次笔事后 10 tokens 倒证授权。不认证未保存的正文或真实账单。

### 未验收部分与交回

- 侧读的 0/0、1/1、1/7 是自有同库同案前后态；只有实际到达比较后独立历史读回才有业务 `readbackRef`。绑定 parse、PDF/版本/block/page 和页级降级可在所列样本核对；不能由一份 `paperPreserved`、一条 note 或修改行数认证全部历史的标题、发表时间、有序作者、第一署名机构及缺失状态，不能以导入时间/推断作者归属补空。原始文档/人工修订、真实 UI、跨平台历史无新增整项验收。
- 本片不改 SQL、IPC、旧 Result2/cache 或成功入口；旧 v1/C6/W1 与 `provider_live` 不解释为本 W2。没有凭据、真实网络或备份实测。DOI 逐跳公网验证、固定已验地址与 TLS，和用户内网备份分域；备份的 GC 保护、一致 SQLite 快照、固定对象、manifest 最后提交、新目录恢复和排除密钥等原义务不豁免。有限扫描不是安全审计。
- ADR003/002：B02/B13/G-B 可用真实 Windows 开发机包，但包内 runtime 路径/版本/哈希、真实系统凭据跨进程读取、仅清自建条目及专门授权仍须分别取证。干净无预装 Node 的 Windows VM／小范围分发留 V01/V02；macOS/Debian 原生验证延期，不免代码与独审。发行签名和三端 Actions Release 产物在发行阶段要求，构建不证明功能或发布授权。

**交回原实现会话登记 R47 `changes_requested`。** 保留已修六例、2/25 真截断和合法邻例。先把最早活动检查、整窗结算/原因、整链选择与事前编码下界的写读判据说清，再就限定目标、配对与执行权限提请；不要按新增分支逐个补判后自动解停。本报告不授新 D1/D2，不关闭 §47/R30 或 §59/R42。FIX-2 仍 `review`、B09 `blocked / needs_evidence`、F06 暂停；正式全源/严格 A 的 B01–B09 九叶 `not_run`、计数/退出 null、0 正式工件。M1、完整 W2、S1–S7、FIX-1 §50 两协议真实 SDK 终态、SDK-R、适用包/外证、F09/F11 与 F10 新 D2 均未放行，三 Gate `not_started`。本次唯一仓库写入为追加此节；没有运行项目代码、测试、构建、verifier 或登记脚本，没有开库、联网、触碰凭据或更改 status/Gate。

## R48 — §75 限定离线 D1 提案：范围与验收条件独审（2026-11-23 UTC）

**审查通过，仅限[§75 提案](../../plans/2026-11-23-b09-r47-shared-predicates.md)的修订范围与验收条件。** 七项均能追溯到 [R47](#L3540) 的具体反例，并给出能区别正确与错误处理的对照。我没有发现必须退回提案修改的阻断项。**R47 对 §74 代码的 `changes_requested` 及其 7 项 P2 原样有效。** 用户本次「确认」答的是“只审方案，不授权实施”；不是原实现会话的新 D1、复验许可或 Gate 批准。

### 审查对象和独立性

沿用 R44–R47 的审查会话：本会话提出过 R47 发现，未参与 §75 方案起草、登记或产品实现，未沿用实现会话上下文。可见环境自报 `PI_PROVIDER=openai-codex`、`PI_MODEL=gpt-6.2-astra`、`PI_SESSION_ID=01a1fedc-845e-7745-a3da-524e7126effb`，非后台身份认证；未切模型或委派 Agent。依据 ADR003→002、AGENTS、[机器状态](../status.json)、[实际轮次 §75](../rounds/B09-FIX-2.md#L890)、[R29 停止条件](../../plans/2026-11-20-b09-r29-cross-layer-acceptance.md)及 [ADR013 §3.3](../../adr/013-analysis-contract-and-attempt-lifecycle.md#L73)。本次不是再审 §74 产品，也不是接受 §59 整份设计。

| 入场项 | 实际核对（SHA-256） |
|---|---|
| Git 和真实差异 | HEAD `419323634caa5a0141882bf9567b378fd05209ee`，`main` 领先本地 `origin/main` 1，index 空；29 个 tracked 修改、353 个未跟踪文件。排敏 `git diff HEAD --binary`（禁 ext-diff/textconv）1,638,335 B / `b7940e0cece449194024b45c179dcfb9fdd16ee2a60f16c1935bcb0b25f9f8d2`，`diff --check` 无输出。352 个非敏感未跟踪文件按路径的原字节摘要映射 `584a2a1a7c56ef538ec447d1bfa09938369aaaf8e3796bdeb5b3e91914f2aa4a`；排除项不读、不散列。 |
| 新方案与原工作树的区别 | 相对 §74 送审时，唯一新增的 Git 可见路径是本方案，12,081 B / `8cd30d2d8567a5607946ba5fdda9cfb3c113ea4fa5c42cba7ea6652fa50a5aae`。其余未跟踪差异为轮次追加、current 更新和此前的 R47 报告追加；tracked 的本段增量限于 status。对照 [§75 登记原件](../../../artifacts/B09/B09-FIX-2/20261123T013247Z-r47-registration/post-registration.json) 与三份文档前像，机器状态变化限于 B09 的 `nextAction/repairRound`，未改变 Gate。登记检查器首次误把 ADR 的 `###` 标题当作无效链接，原 exit 1 已保留，是行政检查失败，不是业务 RED。 |
| 未变的产品和证据 | 独立枚举 298 源、核 1,655 编译输入与 160 输出；源 `210e4ab5baac9f481a5a5f7fe3433b57275b54d8929d3c58f3c0ba64abed6cfe`，构建收据 `996a3ec8d69456bf404ddb86d621f08a5c45865650d1136af13be4549c99ed01`。§72/74 索引的 1,369/1,753 项及 §74 的 85 根、1,121 个附件引用匹配；其中也有旧目标和负例副本，不能都算本版正例。追加前 R1–R47 共 902,877 B / `9c52665af6835f29c00a88fbf8917823bdf1d734a49a89fe755b92d08e5347a1`。 |

### 七项是否已有可执行的判据

下表是对[方案第 22–28 行](../../plans/2026-11-23-b09-r47-shared-predicates.md#L22)的审查，不是运行结果。旧观察以[§74 交接](../../../artifacts/B09/B09-FIX-2/20261122T190813Z-r46-bounded/R46-review-handoff.md)为索引；这里只用来辨认邻例和基线。

| 原 P2 | 接受的条件，以及不能混同的结果 |
|---|---|
| R47-01 活动检查 | 批次先到、`E=D<R`，授予前两次检查由 `D−1` 跨到 `D`：要见零 grant、零实调、零增量的 `ANALYSIS_TIMEOUT` **可读根**。`ce≥E` 只说明该守卫可能超时；`ce<E` 不支持这个解释。不能把派发／强制关窗的时刻和优先级一并放宽。相对截止、同时到期、取消、`E−1` 真缺价分开。 |
| R47-02 见证来源 | `createFixturePhaseFold` 只有安全 worker 正 fetch 能提高 `h`；顺序拒绝还需本笔同 origin 前项。无损且只留 Host phase，却声称 worker `h=3` 的绑定根须拒账；真实 worker 先见 2 后因顺序拒 3，可保留 `n=1,h=3`。无错无损的精确匹配不放宽；截断标记与确有槽位丢失也不互作证明。 |
| R47-03 结算与执行 | 在有绑定通知的自然关窗，以**同一次**财务决定分别核 `execution` 和 `settlement`。缺 usage／不可信估价的 `completed/unknown` 与可信量超 grant 的 `failed/unknown` 都可读；只互换 execution 的完整副本须在文件入口被拒。二者都不释放未结预留，也不能据此认证 worker 真退出。 |
| R47-04 首因与尾因 | 可信通知后自然 throw、无更早绑定拒因时，应按实际有限 `innerFailure` 判首因和回退资格。不允许把已绑的 `ANALYSIS_INPUT_CHANGED` 解释为普通网络错误；有证的财务或协议首因则不强求与尾因相等。已通知的 `grade-after-natural` 可读但未发布，和未通知普通断流时可写的前笔 partial（旧例 1 Run/7 AI）分别保留。不能区分时按提案停止，不从 `known` 或零行数推断。 |
| R47-05 整链选择 | 同上下文，各笔分别绑定**自己的** attempt/grant 与报告，不要求两笔 grantId 相同。首笔零可选项、续笔只修好一项时，两笔都可结算，`rejected → partial` 却没有选中快照：操作报 `ANALYSIS_NO_ACCEPTED_ITEMS`，逐笔保留规则首因，无 Result/比较/业务读回，旁路 0/0。反向的单笔零槽冒报逐笔原因也须拒；首笔可选及次笔整份接纳另作对照。已知真正失活或 fatal 时不能强套无槽原因。 |
| R47-06 保护槽 | 同绑定、同规则、同一非空候选摘要，不能在续笔失败材料中声明保护槽被改为 `fatal/R01`；应由实际文件入口拒 `B09_EVAL_RESULT_INVALID`。保留不同候选真正触发的末笔 R01（已结、无发布），以及原样重交的领域拒绝。摘要不同本身不是篡改证明。 |
| R47-07 事前预留 | 原 Host 编码及两请求 `reserve` 不改。文件核公共上下文、索引 `min(T,24)`、选中数 `S`、首报告布局和反馈必有结构的字节下界，不能只数模板换行。R47 紧边界：余 15,488 tokens，原声明恰可放入，但仅计另一必有键的两引号已至少需 15,492，须拒 `B09_EVAL_USAGE_INVALID`；实际足额 1/1 仍须保留。raw 下界和额外转义下界要各自对所有合法隐值成立，例如未知的可空字符串不能拿空串的两个引号当作 `null` 分支必有的转义。未发现反证不等于证明授予，不重建正文或拿事后消费倒证预算。 |

### 执行边界与交回

- 方案把**正确拒绝业务但能写根**，与**已有根却含绑定矛盾**作为两种验收：前者经真实文件入口返回带 `failureReadback` 的 `B09_EVAL_CASE_INCOMPLETE`，后者因相应语义矛盾被拒、没有 `failureReadback`。缺附件、摘要没同步或写前预检无根，都不能充当后者的证据。旁路同库前后态不填业务 `readbackRef`；须先比较、再由独立进程完成实际历史读回。
- 只有**另获明确授权**后，才可在原两份自造 MIT PDF、合成模型、memory、独占临时库、显式 W2 路由内，依 01 → 02–04 → 05–07 推进；基线新增业务断言最多 7、最终新定点最多 14，不是必凑的跑数。准备失败、非零、中断须留原件；同类失败两次无新信息、现有证据无法区分因果、需新增持久字段或扩大边界时停止。最终同一新源/构建，携物理前像、真实差异及未跟踪源，一次复核 R47 七项和 R29 九项，保留 R46 六个原例及 2/25 派生解析截断。旧 319/319、W1 176/176 不借用；W1 须重新两次有序取证均达 §65 对应基线的 ≤60%，才可按原 250 秒一次未筛选，否则 `not_run`。
- 方案不改旧 SQL、IPC、旧结果/cache、历史或成功准入；历史四字段（标题、发表时间、有序作者、第一署名机构及缺失状态）、PDF/版本/parse/block/page 与坐标降级、人工头/标签/笔记保护，均不能由行数或一份样本整体认证。DOI 的逐跳公网校验、固定地址/TLS 与内网备份分域；GC 保护、一致 SQLite 快照、固定对象、manifest 最后提交、新目录恢复及排除密钥等无新实证。ADR003→002 的 Windows 开发机包仍须核包内运行时路径/版本/哈希；系统凭据跨进程读、仅清自建条目及单独授权不免。干净无预装 Node 的 VM/小范围分发留 V01/V02；macOS/Debian 原生延期、代码和独审仍需；签名与三端 Actions Release 产物只在发行阶段要求。

**交接：请原实现会话只登记 R48「§75 范围与验收条件通过」，将是否执行该 D1 留给用户单独决定。** 不关闭 R47 七项或 R30/R42，不解停 F06。FIX-2 仍 `review`，B09 `blocked / needs_evidence`；正式全源及严格 A 的 B01–B09 九叶 `not_run`、计数/退出 null、0 正式工件。完整 W2、M1/S1–S7、§50 两协议真实 SDK 终态、SDK-R、适用包/外证、F09/F11、F10 新 D2 和三 Gate 均未放行。本次只追加此报告，未改源码、测试、status 或 Gate；未执行项目代码、测试、构建、verifier 或登记脚本，未开库、联网或访问凭据。

## R49 — §77 显式离线 W2：R47 七项、R29 九项同冻复审（2026-11-23 UTC）

**结论：`changes_requested`。** R47 七个原反例在这次冻结版上均有修正对照；R46 六个原例及 R29-06 的派生解析截断未见回退。但沿同一 Host、账本和 Eval3 文件入口，仍有 **7 项 P2**：两处会使真实失败写不成根报告，五处会把已有绑定事实不能支持的材料读作可读失败。它们是静态发现，不是七次新 RED，也不是成功准入、真实收费或数据库损坏。本版不能据此解除 R30 停线或恢复 F06。

### 对象、独立性与证据身份

沿用 R44–R48 的**审查会话**。我参与了前次发现和提案独审，没有参与 §77 实现、制样、运行、冻结或交接编写，未沿用实现会话上下文。宿主环境自报 `PI_PROVIDER=openai-codex`、`PI_MODEL=gpt-6.2-astra`、`PI_SESSION_ID=01a1fedc-845e-7745-a3da-524e7126effb`；不是后台身份认证。未切换模型、创建或委派 Agent。按 ADR003 → ADR002、AGENTS、[机器状态](../status.json)、[实际轮次 §77](../rounds/B09-FIX-2.md#L902)、[§75 方案](../../plans/2026-11-23-b09-r47-shared-predicates.md)、[R29 验收表](../../plans/2026-11-20-b09-r29-cross-layer-acceptance.md)和 [ADR013 §3.3](../../adr/013-analysis-contract-and-attempt-lifecycle.md#L73)核对。只审 `contract_fixture / synthetic-direct-submit-final-2` 及其显式存储分路；不把 §59 整稿当作已批准实现。

- 起始及追加前均为 `main` / HEAD `419323634caa5a0141882bf9567b378fd05209ee`，相对本地 `origin/main` 领先 1，index 空。实际 29 个 tracked 修改，排敏 `git diff HEAD --binary`（禁 ext-diff/textconv）**1,640,880 B / `a447115d22137db01a2107a1e67bbff115b862decd16c45e8d4aa6e2f373652d`**，`diff --check` 无输出；排除登记文档后 `2f13e540416258969f939179e8e4694d1313ffdf40c358fe8c1b68347cbdfe91`。353 个未跟踪文件中核了 352 个非敏感文件，按路径的原字节摘要映射 `c8180d1669a3307f2051831c7662d00859877ae63be3fd3f181a85e6141279c6`。敏感文件不读、不散列。
- 以下 `D/` 指[本冻交接目录](../../../artifacts/B09/B09-FIX-2/20261123T041619Z-r47-bounded/R47-review-handoff.md)。相对 §74 恰九处产品源修改、无源增删，**九处全部是 Git 未跟踪源**。以 `D/before/` 实物重建 [阶段 diff](../../../artifacts/B09/B09-FIX-2/20261123T041619Z-r47-bounded/R47-W2-source.diff)，**28,615 B / `afd72c885da5767dcb9569b0e28ce22c13ff91255676f4f3ad69751fbbc8c4db`**；涉及 contracts 账本及声明、Host 的账本/时钟/上下文/编排/修复反馈/报告和 Eval3 预检／读端。逐文件前后摘要见[指纹](../../../artifacts/B09/B09-FIX-2/20261123T041619Z-r47-bounded/review-fingerprints.json) `9d438c554b2e584203b9994f31a3b5abbea464ef9b8169b27db523d69b61bccc`。与入场未跟踪映射相比，除此九源只变动轮次及 current；未把既有 dirty 文件算成本次实现。
- 独立枚举 298 源，核 1,655 编译输入、160 输出：源 **`f5488335808c3159102e96c912ec5ece45a632fc7693cb22adaebd8a3c8f7e54`**，构建收据 **`5b98204c70d59a076f4101175c1d129d8fe592e4f50dc6b0a57c99d426a197fc`**。§72/74 两旧索引的 1,369/1,753 项及[本冻索引](../../../artifacts/B09/B09-FIX-2/20261123T041619Z-r47-bounded/validation-summary.json) `c8b9d7afd10afa8bb2d3b64670566754b0aae9cf7a9a726b8639b74499eb84b3` 的 2,169 项匹配；109 份根的 1,462 个附件引用匹配原字节。根中含旧冻 RED 和反证副本，非 109 个业务正例。追加前 R1–R48 **912,154 B / `bb44f20387ef17cb31b34a1d756b9f8f64f6538b38e3b3c963fac97a0c19eda8`**。

### 原执行记录证明了什么

88 份 `command.json` 中 81 次 exit 0、7 次 exit 1。七个非零均属 **§74 原冻**的业务断言：`red/01`、`red/05` 是正确拒绝业务但写前预检失败，无根；`red/02、03、04、06、07` 的矛盾副本则已经有根，却被文件入口读作带 `failureReadback` 的 `B09_EVAL_CASE_INCOMPLETE`。两者都不是放行成功。§77 新定点 **13/13**，R46 兼容组 **11/11**，均有同冻命令、断言与观察；不是审查会话重跑。

| R47 项 | §77 原反例判定（路径均在 D/） |
|---|---|
| 01 | **原例符合。** `green/01` 的 `E=D<R`、活动采样 `D−1 → D`、零 grant/调用、0/0；空账 `ANALYSIS_TIMEOUT` 可读，结束早于 E 的声明拒 `B09_EVAL_TIME_INVALID`。进入 `begin()` 后另有 R49-01。 |
| 02 | **原例符合。** `green/02` 只有 `host-start` 及一次不安全输入；真实 `n=h=0` 可读，无 worker 前项的正 `h` 被拒。`b2-last/rejected-order-positive-high` 的真 `n=1,h=3` 保留。全案槽数另见 R49-02。 |
| 03 | **原例符合。** `green/03`、`03-overgrant` 的通知分别决定 `completed/unknown`、`failed/unknown`，只与决定相反的 execution 均被拒；未结预留和前笔小计不动。整窗反证先于通知结算时另见 R49-03。 |
| 04 | **原例符合。** `green/04` 的可信通知后普通尾错可延后保留前笔但未发布；与账不合的绑定尾因被拒。`04-typed-tail` 的真实 `ANALYSIS_INPUT_CHANGED` 不可回退，两笔已结、0/0。操作级原因仍见 R49-04。 |
| 05 | **原例符合。** `green/05` 两笔自然已结，`rejected(0) → partial(1)` 仍无选中快照；操作 `ANALYSIS_NO_ACCEPTED_ITEMS` 与末笔 `ANALYSIS_UNIT_MISMATCH` 分存。`05-single` 拒把逐笔原因当作操作原因，`05-keeps-first` 保留前笔而不选后笔局部项。无 Result 路径的修复前提、选中后的事务失败见 R49-05/06。 |
| 06 | **原例符合。** `green/06` 不同候选真正改保护槽，`fatal/R01`、已结、无发布；同一非空候选摘要与该 R01 的矛盾被拒。`06-unchanged` 原样重交并未变成 fatal。摘要不等不证明保护条件成立。 |
| 07 | **原例符合。** `green/07` 足额时两次实际调用本地模型，选择 `repair_accepted`，净增 1 Run/1 AI，比较后独立历史一致。原 `[5612,5696]` 反证拒 `B09_EVAL_USAGE_INVALID`；`07-boundaries` 覆盖 raw 下界和可空/转义/多字节对照。已绑 N03 对原候选结构还有确定信息，见 R49-07。 |

R46 六个原例未见回退：`compat/r46-01*` 区分 `E−1` 真缺价、等号与显式零价；`r46-02` 不把拒序的高索引另算一笔合规见证；`r46-03*` 区分缺 usage、错估价与可信超 grant，保留协议位与实际尾错；`r46-04` 单笔零可选可读、去报告拒绝；`r46-05` 真 R01 可读、错全局路径拒绝；`r46-06` 原长度反证拒、足额实写 1/1。兼容组第 11 个定点是 R29-06 的 2/25，不是第七个 R46 发现。

### 七项静态发现与最小修订

以下以 `tools/analysis/w2-failure-evidence.mjs` 简称 `w2`。写端先 `verifyFailure` 再写根（`w2:1005–1016`）；实际文件入口只有读校验返回后才抛带 `failureReadback` 的 `B09_EVAL_CASE_INCOMPLETE`（`tools/verify-b09.mjs:251–263`）。下文没有新造副本、注入故障、打开 SQLite 或执行 verifier。

1. **R49-01 · P2｜授予前的到期被改报为预算耗尽，空账不能封根。** `orchestrator-v2.ts:301–305` 在活动检查后调 `budget.begin()`；`attempt-ledger.ts:801–849` 的 `begin()` 先 `check()`，再经 `canBegin()` 第二次 `check()`。若真实余额充足、尚无首笔，第一采样 `<E`、第二采样恰到 `E`，内层会把时间异常吞为 `false`，外层抛 `ANALYSIS_BUDGET_EXHAUSTED`，还未创建 grant。与 `green/01` 不同，错在授予入口的复查而不是收尾时间。`w2:97–103,874–881` 对这种空账直接报 `B09_EVAL_W2_TERMINAL_NOT_READY`，不可能留下正确的到期根。**最小修复：**让实际授予使用可区分活动失败与额度不足的同源检查，保留实际时基、等号拒调及原守卫优先级；不要把耗尽加进空账许可列表掩盖错因。
2. **R49-02 · P2｜无溢出时，确定被拒的 phase 也占一槽，文件却只核已留存数。** `attempt-ledger.ts:1068–1074` 在投影前分配全案 128 槽；`packages/contracts/src/analysis-attempt-ledger.mjs:255–295` 的形状/顺序拒绝置 `f&2`，不向附件追加该项；槽满后再收到任何输入都会另置 `f&1`。因此，两笔合计已留存 128 项、均未置丢失位，末笔又明确有一次 phase 拒绝，至少需要 129 个槽，不可能由 Host 产生。末笔即便有 worker 前项，也解决不了这个容量矛盾。`w2:620–653` 以 `max(k,seen.count,allocated)` 累加，无损窗口未给已证拒绝留槽，仍可能认可这类失败账。**最小修复：**用分配方的语义计算全案已耗槽下界；确定无溢出时区分「占槽且留存」和「占槽但被拒」。确有损失时只核可证界，别把合法截断标记或跨窗 `1+32` 当作超额发票。
3. **R49-03 · P2｜整窗财务矛盾在收据结算前拒绝，execution 反而失去约束。** 以 `b1f/first-sparse-reject` 为据：真实 `w=[1,1,3,1,4,1,16,0]`，安全观察 3 超通知所报 2。Host 在 `attempt-ledger.ts:1136–1141` 拒绝，未进入 `settleSafe`；`rejectClosed`/`fail`（`:1010–1019,1276–1294`）只会得 `failed/unknown`、`ANALYSIS_USAGE_INVALID`、全预留。`w2:515–544` 对该分支置 `settlement=null`，虽核首因与预留，却只在有 settlement 决定时才核 execution；共享账形状对这个自然返回、有通知的 unknown 也不限定为 failed。同一窗若宣称 `completed/unknown`，与 Host 确定终态矛盾。**最小修复：**让结算前的窗口拒绝也投影确定的 execution/settlement 对；保留无可信 usage 的真实 `completed/unknown`，不把所有 unknown 一律改 failed。
4. **R49-04 · P2｜可读账保存了不可回退尾因，操作级仍可把它覆盖成稍晚的活动失败。** `green/04-typed-tail` 已绑定自然 throw、全额可信结算、尾因及逐笔首因均为 `ANALYSIS_INPUT_CHANGED`。`orchestrator-v2.ts:540–565` 在回退资格检查直接抛出该因，不再进入 `active()` 或发布；collector `collect-contract-evaluation.mjs:487–495` 保存这个操作错误。`w2:676–708` 却仅因末笔 `settlement==='known'` 就允许活动失败解释该根，包括 `ANALYSIS_CANCELLED`。已知费用不证明走到后续守卫；更晚的 `ce` 也不能改写一个已经返回的拒因。**最小修复：**根据关窗胜者、首尾因和是否实际可能回退，先决定还能否进入下一活动阶段，再对该阶段适用时间/取消判据。保留未通知普通尾错后真正进入事务的回滚例。
5. **R49-05 · P2｜无 Result 的双笔材料未先核修复布局，就被拿来计算整链选择。** `repair-feedback.ts:277–306`、`orchestrator-v2.ts:427–449` 要求非 fatal 续笔通过冻结检查；例如同一 D1 首笔两槽，续笔改变 claimCount，就算余下某槽局部合格，也须转 `fatal/R01`。`w2:565–598,654–677` 核了两份报告各自绑定、同摘要一致性，却不检查不同摘要的两份非 fatal 报告是否保持布局。`repairReportsPreserveLayout` 到 `w2:770–780` 只在有已发布 `repair_accepted` 时才用。故在 `green/05` 一类无 Result 的两笔路径，「首笔零槽可选、续笔 partial 但改变布局」仍能按普通的整链无选处理，而不是必然的保护拒绝。**最小修复：**把两笔非 fatal 报告可证明的冻结前提放在共用选择之前，不分有无 Result；真正的末笔 R01 不要求两份布局相同，也不以不同摘要推断具体哪段正文变了。
6. **R49-06 · P2｜自然修复已选中，但最终事务回滚时，真实失败不能导出。** 以 `green/07` 的足额 `repair_accepted` 为正对照：两笔自然已结、末笔 `firstFailure=null`。若随后的 `AnalysisService.run` 最终事务失败且已回滚（`service.ts:179–197`，`storage/database.ts:1364–1377`），业务错误可为 `STORAGE_TRANSACTION_FAILED`。collector 未取得 outcome，因此不生成 Result/比较/读回，仍须保留原已结账（`collect-contract-evaluation.mjs:487–498,542–559`）。`w2:676–708` 却只给 `eligiblePartial` 放行这种存储原因；`result-v2.ts:89–104` 的该分支要求**未通知且 unknown 的末笔 throw**，不含自然已结的修复。于是写前报 `B09_EVAL_LEDGER_INVALID`。**最小修复：**将「合格快照已选且可到达事务」与「事务已提交」分开，为前者的可表示失败保留原原因和账，禁止借此制造已发布附件；不要全局放行任意存储错误。正对照的 1/1 不是回滚路径的行数证据。
7. **R49-07 · P2｜首报告的 N03 已证明原候选至少有一条引用，修复编码下界仍按空 evidence 计。** `green/07` 的 D1 首报告含 `s0.c1` 的 N03。`packages/contracts/src/analysis-contract.mjs:592–613` 在无同块引用时直接返回 `number_reference`，不会产 `number_unit`；故该报告必有至少一个 `{blockId,quote}` 引用，不需要知道两个字符串的私有值。`repair-feedback.ts:44–104,146–160` 由 issue 推导了 numbers 长度，却仍取 `evidence.minItems=0`。仅这一个必有对象的两个键和两个字符串值，相比空数组就另有 **8 B** 必要外层转义，和反馈中序列化的 issues 不重叠。`07-boundaries` 同结构测得转义下界 311 B；`raw=5612` 时当前式子给 body 下界 5,936 B，而仅用这条已绑规则即至少 5,944 B。在原两请求、每请求预留输出 2,048 的同价条件下，这是 **15,968 与至少 15,984 tokens** 的事前区别，实际足额对照为 16,064。`w2:597–615` 用较小声明预留，会认可落在此差额内、Host 实不可能授予的续笔材料。**最小修复：**在公共编码骨架中使用完整、未截断报告已经确定的最少引用数等规则事实，再做原 `reserve`。不重建引用、不拿实际后笔消费倒证、不把通过必要界当作授信。

### R29 九项逐项判定与交回

| 项 | 结论及同冻依据 |
|---|---|
| 01 最早截止 | 派发点与原例符合（`dispatch`、`a-returns`、`a-files-1/2`、`green/01`）；**授予阶段仍冲突**，见 R49-01。零调用不等同于一律没有 grant。 |
| 02 见证与声明 | 稀疏、重复、通知前后越界及 `1+32` 配对符合；次笔 `n=2,h=32` 不结、不抹前笔。**文件仍冲突**：槽占用及整窗拒绝的终态见 R49-02/03。 |
| 03 首因与回退 | `partials/ordinary-prefix-published` 合法未通知断流写 1/7；比较失败邻例也写 1/7 但 `readbackRef=null`，事务到期回滚为 0/0。已知首因与操作／事务终态仍有 R49-03/04/06，不能概括为所有失败都无写。 |
| 04 通知时协议 | **通知截面配对符合**：`finance-isolated` 和 `compat/r46-03*` 分离不完整通知、财务首因和网络尾错，缺 usage 本身不置协议位，纯协议错可有可信小计。**跨到操作原因仍冲突**（R49-04）；合成通知不证明 SDK settled。 |
| 05 未结全预留 | **限定符合**。有 cap 时按维保留原 grant（续笔 2 请求、15 工具、65,436 tokens、$0.0999），前笔已知另列，按维归零反证拒。未延伸到旧无 cap 账；无 cap 的 null、缺配置及显式已结零不混同。 |
| 06 详情覆盖 | **限定符合**。`compat/r46-r29-06-truncated` 的 Result3 D1 为 2/25、真截断、partial，净增 1/1 且独立历史相符；反标未截断拒事务／文件。另有原解析 2/7、覆盖矛盾的事务/历史/文件拒绝和合成 0/1 无匹配。2/25 是同一自有 PDF 的派生分块，不称原生 parser 自然生成该例。 |
| 07 模型分类与人工 | **所列配对符合**。`storage-pairs/legacy-manual-labels` 核 V05 无证无理由与有理由，分别处理本 Run、继承与人工标签；旧 Run、AI 父、人工头/正文及 override 快照的对照保留，不用当前人工选择重画历史。 |
| 08 续笔授权 | `compat/repair-prevent` 的 token/金额不足不续，`compat/repair-fit` 和 `green/07` 的实际足额才续；**修复授权与后续失败的文件判据仍冲突**（R49-05/06/07）。 |
| N1 未开始原因 | **所列配对符合**。剩一个请求与请求耗尽均记 `repair_not_started_budget_insufficient`；单笔策略和无可修项不强加原因，不把整链无选称为已发布 partial。 |

同冻原记录另有 A 6/6、11/11、8/8，B 17/17、5/5、3/3，存储 4/4、修复 8/8；邻接 Vitest 原 JSON 为五文件 **319/319**。类型、双构建、格式、267 文件有限扫描有原件。W1 两次不同进程编译输入 3.663/3.710 s、整收据 3.387/3.307 s，均达 §65 对应原基线 ≤60%；随后未筛选整文件 **176/176、零跳过、128.456 s／原 250 s、exit 0**，断言名和次序与 §74 相同。控制运行记录为包内 Node v24.22.2（SHA-256 `1c331340fa6cac5e4294725959070a143fa0507195a78ad77eed7943f719aac9`）及 npm 11.6.2。只承认这些命令实际覆盖的本地链路；模型响应是合成的，ACK、`workerExited`、已知费用或构建均不认证真实 SDK/OS 终态或账单。

本片未改旧 SQL、IPC、历史/cache 或平台分路。同案同库的旁路增量不替代比较后的独立业务读回；样本绑定 PDF/版本/parse/block/page 不证明所有坐标均可靠，坐标降级及人工保护仍按原契约。一份 note 或 `paperPreserved` 不能整体验收标题、发表时间、有序作者、第一署名机构及缺失状态。DOI 的逐跳公网验证、固定地址/TLS 与内网备份分域；备份的一致 SQLite 快照、GC 保护、固定对象、manifest 最后提交、新目录恢复及排除密钥，无新增实证。ADR003/002 允许 B02/B13/G-B 取真实 Windows 开发机包报告，仍核包内运行时路径/版本/哈希；真实系统凭据跨进程读取、仅清自建条目及单独授权不豁免。干净无预装 Node 的 Windows VM／小范围分发留 V01/V02，macOS/Debian 原生延期不免代码和独审；签名及三端 Actions Release 产物只在发行阶段要求，构建不是功能验证或发布授权。

**交回原实现会话登记 R49 `changes_requested`。** 先依据上述最小条件明确授予、整窗终账、全链选择、最终事务与预留各自的写读规则；若需实施或复验，另提限定 D1。保留七个已修原例、合法 partial、R46 及 R29 的同冻原件，不按新增分支自动解停。FIX-2 仍 `review`、B09 `blocked / needs_evidence`，R30/R42 未关，F06 暂停；正式全源／严格 A 的 B01–B09 九叶 `not_run`、计数与退出 null、0 正式工件。完整 W2、S1–S7/M1、§50 两协议真实 SDK 终态、SDK-R、适用包／外证、F09/F11、F10 新 D2、三 Gate 与发行均未放行。本次唯一写入为追加本节，未改源码、测试、status、Gate 或原始证据；未执行项目代码、测试、构建、verifier 或登记脚本，未开库、联网或访问凭据。

## R50 — §79 显式离线 W2：R49 七项与 R29 九项同冻独审（2026-11-23 UTC）

**结论：`changes_requested`。** R49 的七个原反例在 §79 均有修正对照；R47、R46 已修原例未见回退。但同一冻结版还有 **7 项静态 P2**：一项会让已进入最终事务的单笔 partial 在回滚后写不成根报告；六项会让文件把与已绑定事实矛盾的材料读成可读失败，包括把不可能获准的第二笔读作已产生的业务结果。不是七次新 RED，不是开放成功准入，也不证明真实扣费或损库。R30 停线和 F06 暂停应保留。

### 审查身份与冻结对象

本会话延续 R44–R49，参与了前次发现及方案审查，**未参与 §79 实现、制样、执行、冻结或交接编写**。可见宿主自报 `PI_PROVIDER=openai-codex`、`PI_MODEL=gpt-6.2-astra`、`PI_SESSION_ID=01a1fedc-845e-7745-a3da-524e7126effb`，不作为后台身份认证；未切换模型或委派 Agent。按 ADR003 → ADR002、AGENTS、[status](../status.json)、[实际轮次 §79](../rounds/B09-FIX-2.md#L915)、[§78 限定方案](../../plans/2026-11-23-b09-r49-terminal-contract.md)、[R29 验收及停止条件](../../plans/2026-11-20-b09-r29-cross-layer-acceptance.md)和 [ADR013 §3.3](../../adr/013-analysis-contract-and-attempt-lifecycle.md#L73)复核。用户给原实现会话的 D1 不是本会话的运行授权。

- `main` / HEAD `419323634caa5a0141882bf9567b378fd05209ee`，相对本地 `origin/main` 领先 1、index 空。29 个 tracked 修改；排敏 HEAD binary diff（禁 ext-diff/textconv）**1,645,315 B / `50cf2749b63ad8d47b2c84faabd122a9c14f6aa3e302f7de444aaa8eb949a563`**，`diff --check` 无输出；除登记文档外的 diff 为 `2f13e540416258969f939179e8e4694d1313ffdf40c358fe8c1b68347cbdfe91`。354 个未跟踪文件中 353 个非敏感文件逐路径核原字节，追加前映射 `d160db0de416ea6d8fd4288bc8ed66bf960ec7d31861e8e675c2c2fc0afcd25e`。不读、不散列敏感文件或库原件。
- `D/` 指[§79 交接目录](../../../artifacts/B09/B09-FIX-2/20261123T083341Z-r49-bounded/R49-review-handoff.md)。与 §77 比无源增删，恰九个未跟踪产品文件变更：contracts 的 attempt-ledger 及声明、Host 的 attempt-ledger/budget/orchestrator-v2/repair-feedback/result-v2/validation-report 和 `tools/analysis/w2-failure-evidence.mjs`。核 `D/before/` 实物与各文件前后摘要；重建的[阶段 diff](../../../artifacts/B09/B09-FIX-2/20261123T083341Z-r49-bounded/R49-W2-source.diff) **18,397 B / `388429d9b60f478f73efc9eed13067384858c1be4e0f4ea193b637ab883e6829`**。与 D1 入场的非敏感未跟踪映射相比，除九源外仅轮次及 current 变动，不归并用户既有 dirty 工作。
- 实核 298 源 / 1,655 编译输入 / 160 输出；源 **`f9dfe737c5039ee32ee4d56a474edd9b35f9e0a696c2e05da81d6174d37c969d`**，构建收据 **`81b13de23db6210261e9065b014d307741ec90a752c00ac43edad333e8bd0bc2`**。[前后指纹表](../../../artifacts/B09/B09-FIX-2/20261123T083341Z-r49-bounded/review-fingerprints.json) `870a2337eb33320bb6da262f663cab0c36b71e0ac957a82815571dad1f6eb492`；[原件索引](../../../artifacts/B09/B09-FIX-2/20261123T083341Z-r49-bounded/validation-summary.json) `6bcac225330c2a9055d7a151c4c0430e40c71d7bc0da4133e60b02e57f797f3f`。§72/74/77/79 的 1,369/1,753/2,169/2,561 项及本目录 130 份根的 1,757 个附件引用匹配；根数包括历史 RED 和负例副本，不是正例数。追加前 R1–R49 **931,114 B / `aadaef40914df80ac0ca9b2bf06037cfd62ff1e00dda9446f9ef6e13e319455a`**。

### R49 七项：原例判定与实测边界

104 份 `command.json` 为 96 次 exit 0、7 次 exit 1、1 次 exit 2。七次 exit 1 是 **§77 的业务 RED**：`red/01` 在授予前把到期报成耗尽，`red/06` 在真实双笔修复事务回滚后被预检拒绝，均 0/0、无根；另外五项是有根的矛盾副本被实读为带 `failureReadback` 的 `B09_EVAL_CASE_INCOMPLETE`。其中 07 的原合法对照已实写 1/1，不能给矛盾副本记一次成功准入。首次类型检查 TS2304（缺少 `permitsPreviousAnalysisSnapshot` 名称）是 exit 2；另存的入场 npm 路径检查 exit 1 不在这七个业务 RED 中。以下是原实现会话运行的证据，不是本次重跑。

| R49 项 | §79 原例判定（路径相对 D/） |
|---|---|
| 01 授予原因 | **原例符合。** `green/01` 在 `begin` 内从 `E−1` 到 `E=R<D`，保留 `ANALYSIS_TIMEOUT`；`01-batch` 的 `D<R` 保留 `MODEL_DEADLINE_EXCEEDED`，两者均零 grant、零调用、0/0、空账可读。`01-before` 在 `E−1` 真授予并调用，缺 usage 不结。文件对截止先后的另一处漏判见 R50-01。 |
| 02 全案槽数 | **原例符合。** `green/02` 留存 `64+63`，另有一次占槽但未留存的拒绝，合计 128；再声称留存一项而无损的 129 槽副本实读拒 `B09_EVAL_LEDGER_INVALID`。`02-overflow` 的真实 `64+64`、末窗 `f=3` 仍可读。有损且有终止标记时另见 R50-02。 |
| 03 结算前拒绝 | **原例符合。** `green/03` 的 `w=[1,1,3,1,4,1,16,0]` 在收据结算前即被拒；真实 `failed/unknown`、`ANALYSIS_USAGE_INVALID`、全额预留、无领域收据，反标 `completed` 被实读拒 `B09_EVAL_LEDGER_INVALID`。这不改变缺 usage 的合法 `completed/unknown`。强制关窗见 R50-03。 |
| 04 操作与尾因 | **原例符合。** `green/04` 两笔已结，末笔绑定自然 throw 与首因 `ANALYSIS_INPUT_CHANGED`；操作保留真尾因、0/0，冒报更晚 `ANALYSIS_CANCELLED` 被实读拒。普通尾错可走后续守卫，不等于一定能发布前笔。自然选中后的操作原因见 R50-04。 |
| 05 无 Result 布局 | **原例符合。** `green/05` 同布局 `rejected→partial` 但整链无可选；已绑定的非 fatal 续报将 D1 的 2 槽改成 3 槽，实读拒 `B09_EVAL_RESULT_INVALID`。`05-protected` 真实改布局为 `fatal/R01`、不发布、失败可读。布局未变不证明保护槽内容或验证结果未变，见 R50-05。 |
| 06 最终事务 | **原例符合。** `green/06` 两笔自然已结，真正选中 `repair_accepted`。`pairs.test.mjs:206–236` 在实际 SQLite 写入后、COMMIT 前抛测试错误，原事务回滚一次；同库独立观察 0/0。已知小计 4 请求、2 工具、110 tokens、$0.00011，预留归零；`STORAGE_TRANSACTION_FAILED` 可读，无 Result/比较/读回。无可选及未启相应存储分路的同码副本均实读拒。单笔事务仍见 R50-06。 |
| 07 事前编码 | **原例符合。** `green/07` 的 N03 确认至少一条引用，原 `[5612,5936]`、余 15,968 tokens 的副本实读拒 `B09_EVAL_USAGE_INVALID`。足额对照用真实 `[5612,5984]` 续笔、选 `repair_accepted`，实写 1/1；`07-insufficient` 同为余 15,968，确实未续、保留原因，`initial` partial 实写 1/1。两例均比较通过且有同案独立业务历史读回。N03 对 unit 类型的必要界另见 R50-07。 |

**回退检查。** §79 新定点 **14/14**。`compat/r47-*` **13/13**：空账跨 E；无 worker 前项不能虚报正 h；缺量/超 grant 的 execution；普通/类型化尾错；整链无选与保留首笔；同候选不变 R01；编码下界与可空/多字节对照均保留。`compat/r46-*` **11/11**：E−1 缺价与等号/零价分开，拒序的 `n=1,h=3` 不虚增 n，财务首因/协议位/网络尾因分存，单笔无可选、真 R01、旧预算反证及足额 1/1 未见回退；第 11 个定点是 R29-06 的派生截断。上述“符合”只指各自的已修原例。

### 仍需修改：七项静态 P2

下文 `w2` = `tools/analysis/w2-failure-evidence.mjs`。同一 `verifyFailure` 用于写前检验（`:1022–1033`）及实读；`tools/verify-b09.mjs:249–263` 只在实读正常返回后才抛带 `failureReadback` 的 `B09_EVAL_CASE_INCOMPLETE`。以下反例来自冻结代码与原件的对照推导；**没有制作新副本、注入故障或运行 verifier**。

1. **R50-01 · 空账：相对截止不晚于批次时，仍能声称批次授予错误。** `attempt-ledger.ts:835–852,879–889` 的 `check` 与 `begin` 最后采样都先判 `now≥R`，再判 `now≥E`。在空账、未取消、`R=D` 时，授予点不可能返回 `MODEL_DEADLINE_EXCEEDED`：到等号只能是 `ANALYSIS_TIMEOUT`。例如与 `green/01-batch` 同样的 `P=B+20000`、`T=40000`、`ce=D`，但 `H=P` 而非 `P+10`，就已由绑定值确定 `R=D`。`w2:726–737` 对这个批次码只查 `ce≥D`，会将相矛盾的空账读作失败。**最小修复：**对该阶段、该码要求有可能命中 `D≤at<R`（必要条件 `D<R` 且 `ce≥D`）；保留真实 `D<R`、`window.check()` 可在 E 报超时及已授未调的不同优先级，不拿结束时间当决策时刻。
2. **R50-02 · 有损窗口：已留存的 worker 截断标记仍能被用来解释不可能的合规见证。** `packages/contracts/src/analysis-attempt-ledger.mjs:260–307` 在拒序前更新 h，但只有通过顺序检查才向索引集合加入 q。留存了 worker `trace-truncated`，就证明在该标记之前成功观察的 worker phase 均拿到槽、已留存（全案分配只增不减）；该标记之后任何 worker phase 都不能再增加 n。`w2:166–189,624–659` 在 `f&1` 且可能溢出时只要求重放 `seen.n≤n`。以 `green/02-overflow` 的 `64+64`、末窗 `f=3` 为界：若末个留存 worker phase 是合法终止标记、此前只见合规 fetch 1，收据报 2，文件仍容 `n=2,h=2`。拒绝的 2 可以解释 h，不能解释 n。**最小修复：**重放时分别保留各 origin 已证的终止状态，worker 已封口时以其留存合规集合约束 n；不要将全案有损位当作任意新增见证，也不要拒绝无此标记的真实溢出或 `1+32`。
3. **R50-03 · 强制关窗：确定的协议拒因可被改写成纯取消。** Host `attempt-ledger.ts:1023–1032,1049–1077,1323–1340` 在 forced 关窗依次选整窗财务拒绝、协议拒绝、最后才是守卫原因。若安全通知时事件尚不完整（`p=1,f&4`，无财务冲突），随后外部取消触发 `z=3`，`close[2]=ANALYSIS_CANCELLED` 可以是真，但逐笔首因只能是 `B09_EVAL_PROTOCOL_EVIDENCE_REQUIRED`、`failed/unknown`、全预留。`w2:494–500,516–565` 确认协议位，却仅在已知用量时据此限定首因；这一路不走自然结算，也不满足 `(f&6)===0`。账形状按**自报**首因核 execution，故可容 `cancelled/unknown` 并把操作也读成纯取消。`b2-first/forced-after-notice` 是无协议故障的合法取消，不应改判。**最小修复：**共用 forced 的窗口拒因优先级，由已绑的窗及 close 决定首因和对应 execution，分别保留取消胜者、协议事实及预留。
4. **R50-04 · 自然选中后，无 Result 的失败根可以没有操作原因。** `green/06` 的末笔 accepted、`firstFailure=null` 是正确记录，操作的事务拒因却必须是另一件事。`w2:377–393,665–724` 对 `op` 只验键集等结构，随后以 `op.cause !== tail.firstFailure` 为必要拒绝条件；两者均为 `null` 时，无 Result 的失败根也会通过。同一已启存储的双笔自然修复还可被解释为 `B09_EVAL_W2_RESULT_NOT_READY`，因为 `deferredNatural` 只看有无选择，而此处已通过实际分路的门槛，且不是单笔非 partial 守卫（`orchestrator-v2.ts:565–597`）。**最小修复：**先要求失败操作有生产端能给出的有限非空原因，再依已绑的选择及分路判定拒因是否可达；不能把末笔无错等同于操作失败原因。保留 `green/06-closed-route` 的真实未启分路拒绝。
5. **R50-05 · 布局相同仍可虚报原保护槽从合格变为不合格。** `repair-feedback.ts:285–324` 只允许改首报告的 rejected 槽；`validation-report.ts:617–681` 在同一上下文按槽检查 claim。两份**未截断**的非 fatal 报告中，首笔已接纳的 claim 不可能在续笔突然产生新的 N03：原字节没变则局部结果不变，字节变了就应是 `fatal/R01`。例如首报 `s0.c0` 合格、仅 `s0.c1` 可修（见 `compat/r47-05-keeps-first`）；若续报摘要不同、布局不变，却把 `s0.c0` 改判 N03、`s0.c1` 改判合格，`w2:575–600,665–686` 只核各自绑定、同摘要一致性及布局，仍可在无 Result 路径按 `fallback_previous` 延后处理。真实同摘要原例没有这个变化。**最小修复：**在选择前核非目标槽可证的验证结果不变；对截断只用已验证的事实，真 R01 不强求同布局，不推断未保存的私文。
6. **R50-06 · 合法单笔 partial 进入最终事务，回滚后仍不能封根。** `green/07-insufficient` 已证明这条路确实能到 `putFixtureAnalysisResult`：自然一笔已结，首报有可选项，余额不足未续，选 `initial`，业务实写 1/1。若**同一最终事务**像 `green/06` 那样在提交前失败，`service.ts:177–199`、`storage/database.ts:1364–1377` 会回滚并抛 `STORAGE_TRANSACTION_FAILED`；collector 无 outcome，故不产 Result/比较/读回（`collect-contract-evaluation.mjs:487–498,542–558`）。可是 `w2:687–724` 只收未通知普通尾错的 `eligiblePartial` 或 `naturalSelection==='repair_accepted'`；此例两者都不是，末笔自己的 `ANALYSIS_UNIT_MISMATCH` 也不是事务错，写前必拒 `B09_EVAL_LEDGER_INVALID`。**最小修复：**由显式存储分路、首报已证明的 partial 及合法选择共同确认事务可达性，不以“一笔/两笔”代替；失败保留真实操作码和已结账，不补发布附件。§78 只兑现双笔修复的回滚；此处是静态扩邻，不把它写成又一次实测 0/0，也不泛放所有 `initial`。
7. **R50-07 · N03 还证明对应 number 的 `unit` 不为 null，续笔预算下界仍偏低。** `packages/contracts/src/analysis-contract.mjs:592–614` 在非空同块 quotes 上检查单位；`n.unit===null` 对每条都为真，不能产生 `number_unit`。该字段在 pinned transport schema 只可能为字符串或 null。对 `green/07` 首报 `s0.c1.n0` 的 N03，不仅引用对象存在，**原单位值的两枚字符串引号也必有**。`validation-report.ts:403–415` 和 `repair-feedback.ts:44–108,145–166` 只传了按 claim 的引用下界，numbers 按长度生成，转义成本仍可为 unit 选 null。`compat/r47-07-boundaries` 的同结构转义下界是 319 B；在 `raw=5612` 时，当前 body 下界 `5612+13+319=5944`，仅这两枚引号就使必要 body **至少 5946 B**。按 `reserve(bytes)`（`packages/contracts/src/model-security.mjs:801–836`），两请求各预留输出 2048，对应 **15,984 vs 至少 15,988 tokens**。在这个差额内，`w2:600–619` 仍可能把 Host 不可能授予的第二笔读作成立；真实足额对照需要 16,064。**最小修复：**用完整首报把非空约束绑定到具体 numberIndex，仅在该位置排除 null，再按原编码/预留核必要界；不读取单位原值，不据后笔消费倒推，不把其他合法 null 改成字符串。

### R29 九项：按原验收行交回

| 项 | §79 判定 |
|---|---|
| 01 最早截止 | **派发原例符合；空账文件仍冲突**（R50-01）。`dispatch`、`a-returns`、`a-files-1/2` 保留 case/batch 等号拒调、有效期与取消、已授未调的本笔预留；`green/01*` 另证授予前到期与真实有效调用。 |
| 02 整窗见证 | **已测稀疏/重复、通知前后与越界配对符合；有损证据仍冲突**（R50-02）。`b1f/second-cross-window` 次笔 `n=2,h=32` 保留前笔小计并拒结，本笔全预留、无领域收据；`b2-last/rejected-order-positive-high` 的真 `n=1,h=3` 不误拒。 |
| 03 首因与回退 | **部分符合，跨到操作仍冲突**（R50-03/04/06）。`partials/ordinary-prefix-published` 未通知普通断流合法写 1/7，比较通过后独立读回；比较失败邻例也已写 1/7，但 `readbackRef=null`。`deadline-rolls-back` 是事务到期真回滚 0/0，不可将三者并作失败未写。 |
| 04 通知协议 | **自然关窗截面符合；强制关窗仍冲突**（R50-03）。`finance-isolated` 区分缺 usage、估价不可信、缺终态事件和真实尾错；通知/ACK 非结算，已知财务量本身不证明协议完备。 |
| 05 未结全预留 | **限定符合。** 有 cap 的未结续笔按原 grant 保留 2 请求、15 工具、65,436 tokens、$0.0999，与前笔已知量分列；按维归零的副本被拒。无 cap 的 null 不等于零；缺价格与显式零价也不同。本片没有给旧无 cap 路由重新出具实测结论。 |
| 06 详情覆盖 | **限定符合。** `storage-detail`、`storage-pairs` 的 2/7、无匹配 0/1 及事务/历史/文件拒覆盖矛盾有对照。`compat/r46-r29-06-truncated` 的 D1 **2/25、truncated、partial** 来自同一自有 PDF 的派生分块，净增 1/1，比较后独立历史相符，反标未截断被拒。不是原生解析器自然产生 2/25 的证据。 |
| 07 分类与人工历史 | **所列配对符合。** `storage-pairs/legacy-manual-labels` 区分 V05 无证无理由与有理由、本 Run 与继承/人工；核旧 Run、AI 父链、人工卡头/正文和旧标签快照，不以当前 override 回填历史。 |
| 08 续笔事前授权 | **实测足额/不足符合；仍冲突**（R50-05/07；选中后的事务另见 R50-06）。`compat/repair-prevent`、`compat/repair-fit` 分别核 token/金额，`green/07*` 有两笔与一笔的真实 1/1 读回；不能以当次消费低于余额替代调用前预留。 |
| N1 未开始原因 | **所列配对符合。** `one-request-remains` 与 `request-allowance-exhausted` 均保留 `repair_not_started_budget_insufficient`；单尝试策略或无可修项不造原因。`green/07-insufficient` 是合法保留首笔的已发布 partial，不是无选或回滚。 |

同冻记录：A **6/6、11/11、8/8**，B **17/17、5/5、3/3**，存储 **4/4**，修复 **8/8**，邻接五文件 **319/319**。最终类型、双构建、格式及 267 文件有限扫描有原件。包内控制 Node v24.22.2（`1c331340fa6cac5e4294725959070a143fa0507195a78ad77eed7943f719aac9`），匹配 npm CLI 11.6.2。W1 两次单独进程按原顺序：编译输入 3.772/3.714 s，整收据 3.408/3.397 s，分别低于原基线 10.616/11.154 s 的 60%；随后一次未筛选整文件 **176/176、零跳过、130.631 s／原 250 s、exit 0**。断言名与顺序和 §77 一致。这不是正式全源或严格 A 的 B01–B09 九叶：两者仍 `not_run`，正式计数/退出 null、0 正式工件。

**交回原实现会话登记 R50 `changes_requested`。** 请先用同一张阶段表明确空账授予原因、全窗可证事实、操作失败与发布/事务的到达条件、以及完整首报对编码的必要约束，再提交限定修订范围；不续用 §78 地方额度。FIX-2 仍 `review`、B09 `blocked / needs_evidence`，R30/R42 未关，F06 暂停，三 Gate `not_started`。完整 W2、S1–S7/M1、FIX-1 §50 两协议的真实 SDK 终态、SDK-R、包/外证、F09/F11、F10 新 D2 及发行均未获放行。两份自造 MIT PDF、合成模型和临时库不认证 SDK/OS 退出或账单；行差与 `paperPreserved` 不替代独立读回或纸目字段、坐标及人工历史的整体验收。DOI 公网逐跳验证与内网备份仍分域，无新增备份/恢复实证。ADR003/002 的开发机包须核包内 runtime；系统凭据跨进程读、仅清自建及单独授权不免。干净无 Node 的 Windows VM/小范围分发留 V01/V02，macOS/Debian 原生延期不免代码与独审，签名/三端 Actions Release 仅发行阶段要求。

本次只追加本节，未改源码、测试、机器状态、Gate 或证据原件。未执行项目代码、测试、构建、verifier 或登记脚本，未开库、访问凭据、联网或执行 Git 写操作。

## R51 — §81 显式离线 W2：R50 七项与 R29 九项同冻独审（2026-11-23 UTC）

**结论：`changes_requested`。** §81 对 R50 七个原反例都有修正证据，包括单笔 `initial` partial 在实际最终事务回滚后能封存失败账。R49、R47、R46 已修的原例未见回退。但还有 **7 项静态 P2**：一项会把可达的提交前协议失败挡在根报告之外（R51-05）；六项会把与 Host 阶段、见证、验证或预留相矛盾的材料读成有效失败。它们不是七次新业务 RED，也不是成功准入、真实超支或损库。R29 的 01、02、03、04、08 仍有冲突，05、06、07、N1 仅所列配对符合。

### 身份、权限与冻结对象

本会话延续 R44–R50，参与过前次发现及方案审查，**未参与 §81 实现、制样、运行、冻结或交接编写**。宿主可见 `PI_PROVIDER=openai-codex`、`PI_MODEL=gpt-6.2-astra`、`PI_SESSION_ID=01a1fedc-845e-7745-a3da-524e7126effb`，不是后台身份认证。未切换模型、建会话或委派 Agent。按 [ADR003](../../adr/003-development-vs-release-validation.md) → [ADR002](../../adr/002-platform-validation-and-release-builds.md)、AGENTS、[状态](../status.json) `rounds.B09.repairRound`、[实际轮次 §81](../rounds/B09-FIX-2.md#L928)、[§80 阶段契约](../../plans/2026-11-23-b09-r50-stage-contract.md)、[R29 验收/停线表](../../plans/2026-11-20-b09-r29-cross-layer-acceptance.md)与 [ADR013 §3.3](../../adr/013-analysis-contract-and-attempt-lifecycle.md#L73)确定范围。R50 审的是 §79，不是本冻。给原实现会话的 D1 不授权审查者复测。

- `main`，HEAD `419323634caa5a0141882bf9567b378fd05209ee`，领先本地 `origin/main` 1，index 空，工作树非干净。核 29 个 tracked 差异；排敏 `git diff HEAD --binary`（禁 ext-diff/textconv）**1,650,129 B / `d977533dc5decd751bbd6da4ae85cc7916ed5913b609ca4b0f774fc42a12169e`**，`diff --check` 无输出，除登记文档为 `2f13e540416258969f939179e8e4694d1313ffdf40c358fe8c1b68347cbdfe91`。355 个未跟踪文件中 354 个非敏感文件按路径核原字节；追加前映射 `c46c78c2aa5482fe66b11bb4d489ab1255320110ef44ef62c6acaeec11af6a05`，不含本报告的映射 `d4c0cdb78995b59a015d7cf69a7319ab3b44021a18022fc1aa448998c3dd5ee0`。R1–R50 前缀 **950,980 B / `e16c494618775d03bc67119e83e2849c6bbd5a39a7fe09910423035f28e9fc9c`**。
- 下称 `D/` 为[本冻交接目录](../../../artifacts/B09/B09-FIX-2/20261123T154356Z-r50-bounded/R50-review-handoff.md)。[入场](../../../artifacts/B09/B09-FIX-2/20261123T154356Z-r50-bounded/entry.json) `7b435efcd372794a94d345979de6148f98776e985a55441a874fcaf33a6d7d33`；§80 方案 `7c0068816a4701eed17c2fd871c5f982974d0e2451632f665032a57ce1371a39`。对照 §79 源 `f9dfe737…`／构建 `81b13de2…` 无源增删。十处产品差异**全在未跟踪源**：`packages/contracts/src/analysis-attempt-ledger.{mjs,d.mts}`、`services/host/src/analysis/{attempt-ledger,fixture-operation,orchestrator-v2,repair-feedback,result-v2,validation-report}.ts`、`tools/analysis/{collect-contract-evaluation,w2-failure-evidence}.mjs`。从 `before/` 物理前像重建[阶段 diff](../../../artifacts/B09/B09-FIX-2/20261123T154356Z-r50-bounded/R50-W2-source.diff)：**24,354 B / `9c2eeeec7edc58793fd41fd68356907c9cec0ece91b3ddd0e1c6bdd8e301de0f`**。入场到封存，除十源外，未跟踪映射仅轮次及 current 文档变动；不把原有 dirty 工作归给本轮。
- §81 源 **`8deca08b77515ecadbd51f6289b9befbc83d61554f3b091bd315315dfde849e8`**、`services/host/dist/build-manifest.json` **`dd3614a9020b57083f19d2bf4181f46572066ca0b6c9d4acccab760228db4ba8`**。实核 **298 源 / 1,655 编译输入 / 160 输出**。[指纹表](../../../artifacts/B09/B09-FIX-2/20261123T154356Z-r50-bounded/review-fingerprints.json) `1e5632b7f8f16ea225fb097bcae52b88bf4fd07e992bc8f57e0b11a11b2fe56d`、[原件索引](../../../artifacts/B09/B09-FIX-2/20261123T154356Z-r50-bounded/validation-summary.json) `b6a3d9d42b9b20da532f1f83b1d93d3291556d1078ed1a6198b167bc697acf42`。§72/74/77/79/81 索引的 1,369/1,753/2,169/2,561/3,200 项匹配；本目录 **156 个根、2,101 份附件绑定**核到对应原件。根含基线、取消/中断及反证副本，不能当作 156 个正例。

### R50 七项：哪些已由实际业务断言确认

以下均是**实现会话保存的运行记录**。144 份 `command.json` 中 136 次 exit 0、8 次 exit 1。七次是 **§79** 的业务 RED：`read-negative-red-split/{01,02,03,04,05,07}` 在文件入口读到 `B09_EVAL_CASE_INCOMPLETE` 且有 `failureReadback`；`red-split/06` 则在实际事务回滚后写前拒 `B09_EVAL_LEDGER_INVALID`，**没有根，不是实读拒绝**。第八次是初轮 `red/01` 的取消（fail 0、cancelled 1）；`red/02` 外层中断，有根而无最终退出/计数，初轮 `03` 未跑，均不计业务断言。核 `baseline-initial-interruption.json`、各案 `pre.json`、命令、原始计数和根字节，不推断唯一耗时原因。

新冻 **13/13 定点**：`case-green/<案>/case.json` 串起实际生产/自有库观察与 **13 份正读、8 份反读**。中间计划只定位文件与预期；文件进程的 `file-observation.json` 绑定计划及实际根的 SHA。核原每测试 35 s、每案总限 170 s，分步基线与绿案最长分别 57.450 / 46.229 s。合法失败账拒两种成功准入；反读拒绝无 `failureReadback`。下表路径相对 `D/`。

| R50 项 | §81 判定与限定对照 |
|---|---|
| 01 空账截止 | **原例符合。** `green/01`：`begin` 中 `E−1→E=R=D`，无 grant、未调用、0/0，`ANALYSIS_TIMEOUT` 可读；错批次码拒 `B09_EVAL_TIME_INVALID`。`compat/r49-01-batch` 在 `D<R` 真为批次码，`compat/r47-01` 是后一次窗口采样的超时，不能混用。另一操作阶段见 R51-01。 |
| 02 worker 封口 | **原例符合。** `green/02` 两窗留存 64+64，末窗 `w=[1,1,2,64,4,1,3,0]`，有拒序，`h=2` 而 `n=1`；冒报 `n=2` 实读拒 `B09_EVAL_LEDGER_INVALID`。`02-host-marker` 的 Host 标记不封 worker，真 `n=2` 可读。不能据此任意抬高 `h`，见 R51-02。 |
| 03 forced 首因 | **原例符合。** `green/03` 的 `close[2]=ANALYSIS_CANCELLED`，`w=[3,1,1,1,3,1,4,0]`，不完整通知使首因/操作为 `B09_EVAL_PROTOCOL_EVIDENCE_REQUIRED`、`failed/unknown`；纯取消副本读拒 `B09_EVAL_LEDGER_INVALID`。`03-finance` 的 `f=28` 保留更早财务拒绝 `ANALYSIS_USAGE_INVALID`；`b2-first/forced-after-notice` 的无早因真取消可读。三者都不是收费终态。 |
| 04 操作原因与阶段 | **原例符合。** `green/04`、`04-unreachable` 两笔已结、已选 `repair_accepted`、启用存储，真实写后、COMMIT 前回滚 0/0。合法事务码可读，`null` 和 `B09_EVAL_W2_RESULT_NOT_READY` 分别拒 `B09_EVAL_REPORT_INVALID` / `B09_EVAL_LEDGER_INVALID`。`compat/r49-06-closed-route` 的真未开放分路可读。未发布时仍有其他错配，见 R51-01/04/05。 |
| 05 保护槽 | **原例符合。** `green/05` 原同布局、无 Result 的两笔可读；完整非 fatal 续报把首报已接纳的 `s0.c0` 改报 N03，被实读拒 `B09_EVAL_RESULT_INVALID`。`05-protected` 的真正保护内容变化为 `fatal/R01`、`ANALYSIS_INPUT_CHANGED`，0/0、不发布。截断发生的那个槽另见 R51-06。 |
| 06 单笔事务 | **原例符合。** `green/06` 只授调一次，事务前所见 `initial` partial 保留 `repair_not_started_budget_insufficient`；原 writer 写后提交前失败，回滚一次，同库独立进程计数 0 Run/0 AI。`read-positive-green/06/file-observation.json` 的实读原因 `STORAGE_TRANSACTION_FAILED`，已知 2 请求、1 工具、49,552 tokens、$0.049552，预留零；无 Result、比较或 `readbackRef`，未续理由不补造进根。`06-completed` 的真未就绪与所称事务失败分开；无故障 `07-insufficient` 真写 1/1 并独立读回。仅覆盖可证明的 partial。 |
| 07 N03 事前预留 | **原例符合。** `green/07` 的 N03 同时约束该 claim 有同块引用且 `s0.c1.n0.unit` 非 null。声明 `[5612,5944]`／余 15,984 tokens 的副本被实读拒 `B09_EVAL_USAGE_INVALID`；实际 `[5612,5984]`，足额 16,064 时有两次调用。`07-insufficient` 余 15,984，只有首笔；两份合法结果各写 1/1、比较通过且独立历史一致。可空、转义、多字节配对保留；首报中另外四个已接纳槽见 R51-07。 |

### R51 新发现：全部为静态 P2，不是本次实测

下称 `w2` 为 `tools/analysis/w2-failure-evidence.mjs`，`host/` 为 `services/host/src/analysis/`。`w2:1038–1049` 先运行同一 `verifyFailure` 再写根，文件入口 `tools/verify-b09.mjs:249–263` 只在实读返回后附 `failureReadback`。因此下面要区分两种后果：**真失败写不成根**与**不可能的事实被读作可读失败**。本次没有制作矛盾副本、注入故障或运行 verifier。

1. **R51-01 · P2｜把案末已到 D 当成任何阶段都能报批次到期。** `w2:719–758`；`host/attempt-ledger.ts:878–891`、`fixture-operation.ts:53–59,141–156`、`orchestrator-v2.ts:193–197,565–567`、`service.ts:80–96,164–180`。`green/01` 已有 Host 绑定、空账、`ce=R=D`。在这个点，授予检查先判 R，窗口只报超时；既无 grant 可以派发，又无 outcome 可以交服务提交。`B09_ANALYSIS_AUTH_EXPIRED` 可能在**绑定前**拒案，但那时 collector 没有这份账。读端却仅凭 `ce≥D` 就容许该码。非空也有同类证据：`compat/r47-05/05` 是自然双笔整链无选，`R<D`；即使拖到 `ce≥D`，选择前的 `budget.check()` 不能报 `MODEL_DEADLINE_EXCEEDED`，无选也到不了服务的批次守卫。**最小修复：**按“已绑定、是否有 grant、是否可选、是否可能返回服务”限定守卫及其码；模型批次码须有 `D≤at<R` 的可能。保留已授未调 `a-files-1/batch-equality` 的真 `B09_ANALYSIS_AUTH_EXPIRED` 和窗口在 E 的真超时；不要用 `ce` 伪造决策时刻。
2. **R51-02 · P2｜worker 已封口且无拒序时，`h` 也不能凭空增加。** `packages/contracts/src/analysis-attempt-ledger.mjs:260–310`、`w2:166–188,625–659`。槽单调分配，能留存 worker 的 `trace-truncated`，其前合规 worker 观察必已留存。其后若有正 fetch 抬高 `h`，同一次输入必被顺序检查拒绝、置 `f&2`。取两窗共留存 128、末窗留存 worker 标记、此前仅见索引 1，`f&1` 有而 `f&2` 无；此时 `n=h=1`。当前只用 `workerTraceEnded` 锁 `n`；末窗 `noOverflow=false` 时，即使 grant 和安全通知都声明 2，也可收 `n=1,h=2`。这是假见证，不是少收费或多收费的实证。**最小修复：**从同一 fold 导出封口后 `h` 可否再增长的必要条件，无拒绝则须等于留存高水位。保留 `green/02` 带拒序时真 `1/2`、仅 Host 封口和无标记的溢出对照。
3. **R51-03 · P2｜首次通知连安全快照都没有，随后自然 throw，仍能误报 `completed/unknown`。** `host/attempt-ledger.ts:1022–1047,1088–1099,1170–1191,1364–1381`；`packages/contracts/src/analysis-attempt-ledger.mjs:318–360`、`w2:500–554`。触发为 `z=2,p=3`：首次显式通知形状不安全，无竞争、无财务越界，随后自然断流。此时 `terminal.notice=null`，不会进 `settleSafe`；`f&4` 锁存协议首因，Host 对 pending grant 走 `fail`，必为 `failed/unknown`、全额预留。读端虽确定首因，却因无安全收据使 `settlement=null`；账形状对自然 throw 仅在 `p=0` 时约束这类 execution，故仍可读成 `completed/unknown`。**最小修复：**将“未进入结算而以首因结束”与“进入结算但 usage 不足”分开，在前者共享从首因到 execution 的映射。保留 `finance-isolated` 中安全通知缺 usage 的合法 `completed/unknown`；不要把缺 usage 自身判为协议错。
4. **R51-04 · P2｜已走普通尾错回退，未发布的操作仍可只报尾错。** `host/orchestrator-v2.ts:543–586`、`tools/analysis/collect-contract-evaluation.mjs:485–537`、`w2:669–747`。首报已有合格项，末笔为未通知、无协议/财务反证的 `inner_throw/MODEL_NETWORK_ERROR`，`fixtureCanContinueAfterThrow=true`。在这条链上 Host 不会直接以该尾错结束：分路未开报未就绪，已开则继续守卫/投影/事务；只有拿到已提交的 fallback outcome，collector 才用末笔码标记**带 Result**的失败评测。`naturalSelection='unavailable'` 却使 `attemptFailure` 单凭 `op.cause===tail.firstFailure` 成立，即便无 Result、比较、读回也放过。实物对照是 `partials/ordinary-without-write-opt-in`（未就绪）、`ordinary-prefix-published`（1/7）及 `deadline-rolls-back`（超时回滚），不是三份网络尾错未发布。**最小修复：**分开“立即抛回”“继续但未发布”“已发布并保留尾因”；不要改逐笔首因，也不要强令普通尾错一定发布。
5. **R51-05 · P2｜可达的案级迟到回调拒绝可能写不出失败根。** `tools/analysis/collect-analysis-evidence.mjs:149–177,411–420`、`host/orchestrator-v2.ts:101–111,565–567`、`host/service.ts:164–183`、`tools/analysis/collect-contract-evaluation.mjs:485–493`、`w2:694–747,1038–1049`。以 `green/04` 已证明可选的双笔自然 `repair_accepted` 为参照：若两窗已冻结、校验报告已产生，且**在服务最终写守卫前、全案尚未关闭时**收到已调用笔的迟到回调，collector 置 `w2LateCallback`，不改已封窗口。`assertFixtureCaseProtocol` 会以 `B09_EVAL_PROTOCOL_EVIDENCE_REQUIRED` 拒绝，尚无 Result 或事务提交；这不是窗内 `f&4`，也不是事务回滚。此时两笔可保持已结，末笔 `firstFailure=null`；文件预检的活动码、逐笔码和存储码都接不住这个操作原因，会报 `B09_EVAL_LEDGER_INVALID` 而不写根。**最小修复：**把仍开放的案级协议守卫列入可到达的阶段，与逐笔关窗和关案后忽略回调分开；无案级见证时只能核可达性，若需证明事件确曾发生而现有材料不能区分，登记 `needs_evidence`，不倒填逐笔标志或放开任意协议码。此时序未在本审中注入或测得。
6. **R51-06 · P2｜首个 `unvalidated` 槽并不是完全没检查的后缀。** `host/validation-report.ts:185–209,472–481,634–657`、`host/repair-feedback.ts:293–337`、`w2:575–602,669–709`。第 64 条 issue 填满数组并**不会**立即截断；对当前槽再调用 `append`、试写第 65 条时才设置 `truncated`，`processItem` 把该槽列为 `unvalidatedItems[0]`。若 64 条全记在前面的修复目标，首个未验证槽却是首报已接纳的保护项，即使该槽未留下 issue，也已证明其产生了至少一条拒绝。保护内容与上下文不变不可能得此结果；真的改了保护内容则应 `fatal/R01`。当前 `repairReportsPreserveProtectedVerdicts` 只比 `next.issues`，这种非 fatal 矛盾仍可走 `fallback_previous` 的延后分路。**最小修复：**把“触发截断的第一槽”作为可证的局部拒绝事实核保护性；仅后续槽才完全未检，不要求其与首报结论相同。
7. **R51-07 · P2｜完整首报还证明四个合格槽不能同时取“空证据且 null 原因”。** `host/validation-report.ts:401–424,509–517,675–683,735–746`、`host/repair-feedback.ts:44–116,139–169`、`packages/contracts/src/model-security.mjs:801–835`、`w2:605–622`。`green/07` 的首报明确接纳 `s0.c0,l0,l1,l2`。每个槽要么至少一条证据，要么有非空 `missingEvidenceReason`，否则出现 V05；两种合法取值对该槽都至少多一对 JSON 字符串引号。当前外层转义骨架却能四处同时取 `[]` 和 `null`。同形的 `compat/r47-07-boundaries` 记录现下界 `outerEscapeBytes=321`；在已计 `s0.c1.n0` 的 N03 后，给定 raw 5,612 B，body 尚须从 `5612+13+321=5946` 至少加 **8 B 至 5,954**。两笔请求各预留 body+2,048，故 **15,988 不够，至少 16,004 tokens**（实际 16,064）。差额内仍可能把 Host 不可能授予的续笔读作已产生的修复结果。**最小修复：**按首报已证槽，对“有证据 或 有理由”的合法分支分别求 raw/外层转义下界，再逐槽合计；不恢复引文、理由、单位或元数据，不把必要下界当实际用量或授予凭证。

**另列表示缺口，不并作新 RED。** `compat/repair-prevent/accepted-but-evidence-missing` 实证 `accepted` 首报、上下文未截断，但结果因缺证为 `initial` partial，确曾写 1/1 并读回。若这种事务回滚而没有 Result，`w2:689–718` 不能仅凭首报和 `contextShape` 区分它与 `green/06-completed`；未保存的 parse 状态也有同类限制。按 §80 保留 `needs_evidence`，不把它算进 R50-06 已证回滚，更不把所有 `accepted` 都视为可提交。

### R29 九项：不把原例通过扩成整项验收

| 项 | §81 判定与证据（相对 D/） |
|---|---|
| 01 授予／实际派发 | **仍冲突。** `dispatch`、`a-returns`、`a-files-{1,2}` 证有效才实调、等号/取消拒调、已授未调保留身份与全额预留；缺价决定与稍晚收尾分开。R50-01 原例符合，空账和不可达守卫的操作码见 R51-01。 |
| 02 不同请求与收据 | **仍冲突。** `b1f`、`b2-first`、`b2-last` 保留稀疏、重复、通知前后越界、真 `n=1,h=3`；`second-cross-window` 首笔小计仍在，末笔 `n=2,h=32` 拒结且保留预留。128 槽、worker/Host 标记对照成立，封口后的 `h` 见 R51-02。 |
| 03 断流与发布 | **仍冲突。** `partials/ordinary-prefix-published` 真提交 1 Run/7 AI，比较通过后独立历史读回；`ordinary-comparison-fails` 同样提交 1/7 但 `readbackRef=null`；`deadline-rolls-back` 才是回滚 0/0。已选后单笔/双笔回滚另有实物。未发布原因与案级协议守卫见 R51-04/05。 |
| 04 通知与首因 | **仍冲突。** `finance-isolated` 分开正常缺 usage、不可信估价、缺终态事件、有限网络尾因；`green/03*` 核强制关窗胜者不覆盖财务/协议早因。形状不安全通知后自然 throw 的 execution 见 R51-03。 |
| 05 未结全预留 | **所测范围符合。** `finance-isolated` 有 cap 的未结续笔仍留 2 请求、15 工具、65,436 tokens、$0.0999，前笔已知小计另列；归零反证被拒。无 cap 的 null、缺价、零价格及已结零不是同一事实；本显式有 cap 分路不认证旧无 cap 路由的新实测。 |
| 06 详情覆盖／截断 | **所测范围符合。** `storage-detail`、`storage-pairs` 的原生 2/7、派生无匹配 0/1、事务/历史/文件拒绝各有定位。`compat/r46-r29-06-truncated` 的 Result3 D1 **2/25、truncated、partial** 来自同一自有 PDF 的派生分块；实写 1/1、独立历史一致，反标未截断被拒。不是原生解析自然产生 2/25 的证明。 |
| 07 分类／人工继承 | **所测范围符合。** `storage-pairs/legacy-manual-labels/storage-observation.json` 及对应事务/历史/文件区分本 Run 的 V05 无证无理由与明确理由，保留旧 Run、AI 父链、人工头/正文与旧标签快照。不以人工 override 或当前分类重建旧事实。 |
| 08 修复选择与余额 | **仍冲突。** `compat/repair-fit`、`repair-prevent`、`green/07*` 核 token/金额与实际授予、R50 的保护槽和 N03 原例。新的截断保护槽、V05 分支必要界见 R51-06/07；不以实际低消费倒证续授。 |
| N1 未开始修复 | **所测范围符合。** `compat/repair-prevent/{one-request-remains,request-allowance-exhausted}` 保留 `repair_not_started_budget_insufficient`，单尝试/无可修项不造原因；`green/06` 的事务前观察与 `green/07-insufficient` 的已发布首笔分别核，不拿失败根无该字段充成功历史。 |

同冻兼核：`compat/r49-*` **14/14**（七原例含授予先后、128/129 槽、财务执行状态、不可回退尾因、布局、双笔事务和引用编码），`compat/r47-*` **13/13**（双守卫采样、拒序高位、估价、尾因、整链选择、保护摘要、编码），`compat/r46-*` **11/11**（缺价、见证、财务与操作原因、R01、预留及派生截断）。各有本冻命令/计数及对应旧断言脚本摘要，不借用旧 Green。A **6/6、11/11、8/8**，B **17/17、5/5、3/3**，存储 **4/4**、修复 **8/8**；邻接五文件 **319/319**。类型、重复构建、格式、267 文件有限扫描均有原件。控制 Node v24.22.2，来自登记包内 `runtime/node.exe`，SHA `1c331340fa6cac5e4294725959070a143fa0507195a78ad77eed7943f719aac9`，配 npm CLI 11.6.2。W1 两次独立新进程按原顺序采样：编译输入 3.948/4.102 s，整收据 4.401/4.702 s，均 ≤原基线 10.616/11.154 s 的 60%；其后一次未筛选整文件 **176/176、零跳过、168.250 s／原 250 s、exit 0**。断言名/顺序同 §79。以上不是本次复测，亦不是正式全源或严格 A 的九叶。

### 交接与未放行范围

**交回原实现会话登记 R51 `changes_requested`。** 建议先在同一阶段表分开已绑定/授予、封口后仍能观察什么、逐笔失败/继续/提交前案级拒绝，再补上已验证槽和首个未验证槽分别能证明什么；材料不能分辨的真路径单列，不用新增持久字段或再次逐个放宽错误码来代替契约决定。§80 D1 不续用；如需制样、运行或扩界，另报目标、隔离、副作用与停止条件并获授权。本报告不授权修订或复验。

FIX-2 保持 `review`，父 B09 `blocked / needs_evidence`。§47/R30、§59/R42 未关，同类补丁停线，F06 暂停；F03/F04/F05/F03-INTEGRATE 仍进行中，SDK-R、F10 `blocked`，G-B/G-F/G-R `not_started`。正式全源及严格 A 的 B01–B09 九叶 `not_run`，正式计数/退出 null、0 正式工件。完整 W2、S1–S7/M1、FIX-1 §50 两协议真实 SDK 终态、适用包/外证、F09/F11、F10 新 D2、发行均未放行。仅限 `contract_fixture / synthetic-direct-submit-final-2`、两份自造 MIT PDF、合成模型、`memory`、独占临时 SQLite；ACK、合成 `workerExited`、假定价格都不证明实际 SDK/OS 退出、提供方账单或科学正确性。

本 diff 未改 SQL、IPC、cache、历史或旧 v1/C6/W1 解释。行数、`paperPreserved`、一条 note 不能认证历史卡的标题、发表时间、有序作者、第一署名机构及缺失呈现，不以导入时间或推断补空；PDF 哈希/版本/parse/block/page 和坐标降级须有绑定证据。独立读回只说明该配对的 Run/修订/人工历史，不外推所有重跑。DOI 逐跳公网验证、固定地址/TLS 与用户内网备份分域；一致 SQLite 快照、GC 保护与固定对象、manifest 最后提交、恢复到新目录及排除密钥没有新增整项实证。ADR003/002 未豁免真实 Windows 开发机包、包内运行时路径/版本/哈希或适用系统凭据真实模式、跨进程读、仅清自建和单独授权；干净无 Node 的 Windows VM/小范围分发留 V01/V02，macOS/Debian 原生延期不免实现及独审，签名与三端 Actions Release 只在发行阶段到期。

本次仅追加此审查报告，未改源码、测试、status、Gate 或原件；未运行项目代码、测试、构建、verifier 或登记脚本，未开库、访问凭据/PowerShell/私文、联网或执行 Git 写操作。

## R52 — §83 显式离线 W2：R51 七项与 R29 九项同冻独审（2026-11-24 UTC）

**结论：`changes_requested`。** R51 七个原反例在 §83 均有修正证据，R50/R49/R47/R46 的具名原例未见回退。仍有 **7 项静态 P2**：其中两条可达的业务拒绝可能写不出根；另五条使文件读端仍可能把与阶段、请求见证、报告或预留相矛盾的材料认作**可读失败**。它们不是本审跑出的 RED，也不表示发生过错扣、越权调用、成功准入或损库。没有 Result 的部分单笔回滚仍须单列 `needs_evidence`。

### 目标、独立性与原字节

送审对象是 [§83](../rounds/B09-FIX-2.md#L942)，不是 [R51](#L3716) 已审的 §81。[状态](../status.json) `rounds.B09.repairRound.phase=section83_R51_bounded_W2_same_freeze_ready_for_independent_review`。按 [ADR003](../../adr/003-development-vs-release-validation.md) → [ADR002](../../adr/002-platform-validation-and-release-builds.md)、AGENTS、[FIX-2 任务/计划](../../plans/2026-11-15-b09-fix-2.md)、[执行修订](../../plans/2026-11-18-b09-fix-2-execution-amendment.md)、[R29 验收／停线](../../plans/2026-11-20-b09-r29-cross-layer-acceptance.md)、[ADR013 §3.3](../../adr/013-analysis-contract-and-attempt-lifecycle.md#L73) 及 [§82 本片方案](../../plans/2026-11-24-b09-r51-stage-reachability.md) 确认范围。后者 SHA-256 `c4580759d724219c43d42289e376c8bdb698d427e6c75f2d092e7194983f2496`；[§82 登记](../../../artifacts/B09/B09-FIX-2/20261124T004246Z-r51-registration/post-registration.json) `e621bb4295314937e9875cd4e739201bf59f118f02c6121c5736e655731065ef`。设计中的完整 W2 义务不作本片已实现项。

本会话延续 R44–R51，参与过前次发现与方案审查，**未参与 §83 的实现、制样、运行、冻结或交接编写**。宿主可见 `PI_PROVIDER=openai-codex`、`PI_MODEL=gpt-6.2-astra`、`PI_SESSION_ID=01a1fedc-845e-7745-a3da-524e7126effb`；这是可见标识，非后台认证，亦非另找了一个全新审查者。未切模型、未新建或委派 Agent。§82 D1 仅授原实现会话，不是审查重跑授权。

- `main`，HEAD `419323634caa5a0141882bf9567b378fd05209ee`，相对本地 `origin/main` 落后 0／领先 1，index 空，工作树非干净。29 项排敏 tracked `git diff HEAD --binary`（禁 ext-diff/textconv）**1,655,133 B / `9dcf049cb062ce3fd14464a516219633b0dddadec29c6b2ab4cef999daca71bc`**；`diff --check` 无输出；除登记文档后仍为 `2f13e540416258969f939179e8e4694d1313ffdf40c358fe8c1b68347cbdfe91`。356 个未跟踪项中逐项核 355 个非敏感文件原字节，追加前映射 `c6f44e268594a80a5b522c7301dfd8b42b180e7c03aa6647b64d461a39e05558`，除本报告为 `db3729f54865bdd3fd2f9e8109993c20b13f4c7eadd58f78925f205455916ff4`。R1–R51 前缀 **974,510 B，3,782 行，SHA-256 `2c4f0dafa0e5e2421781f619ca58953be87365e54236975f96e0cee4d775f157`**。
- 下称 `D/` 为[本次冻结目录](../../../artifacts/B09/B09-FIX-2/20261124T010434Z-r51-bounded/R51-review-handoff.md)。[entry.json](../../../artifacts/B09/B09-FIX-2/20261124T010434Z-r51-bounded/entry.json) `2d677f8efcc3d5a20f5a8b763ee9a8b33964f157d684e65a12c9989d0934a4b2`。与 §81 的源 `8deca08b…`／构建 `dd3614a9…` 相比，源集合无增删，12 个允许路径的物理前像中恰有九源改变，**全是未跟踪源**：`packages/contracts/src/analysis-attempt-ledger.{mjs,d.mts}`、`services/host/src/analysis/{attempt-ledger,fixture-operation,repair-feedback,validation-report}.ts`、`tools/analysis/{collect-analysis-evidence,collect-contract-evaluation,w2-failure-evidence}.mjs`。从 `before/` 与现场重建[阶段 diff](../../../artifacts/B09/B09-FIX-2/20261124T010434Z-r51-bounded/R51-W2-source.diff)，**16,624 B / `b9cf714b8fbdbcae4492b73fe2c13717689230e9e63d528bfe95b2bc408cf06a`**。`service.ts`、`orchestrator-v2.ts`、`result-v2.ts` 是本审的重要生产对照，但不是本片改动；不把历史 dirty 源算入本片。
- §83 源 **`a84af241790fa6aa6f017d9ee85e7ed5493c521f13585c5109db42ee9540a5e0`**，`services/host/dist/build-manifest.json` **`3a8b448d93e235cf60d11808449bade6a4161a17fa99ed0fa85e9443ce4ffe5c`**，298 源／1,655 编译输入／160 输出。[指纹](../../../artifacts/B09/B09-FIX-2/20261124T010434Z-r51-bounded/review-fingerprints.json) `d20b4d81c3e00293ebe519216a93b38baaed1941af030d05e5abce7ae37e0af2`；[原件索引](../../../artifacts/B09/B09-FIX-2/20261124T010434Z-r51-bounded/validation-summary.json) `3b9c88dcb03d43c8916e2f985e8dedd39bee0f795b7757a7f248fc346bb127b4`。六层 §72/74/77/79/81/83 索引分别为 1,369／1,753／2,169／2,561／3,200／3,696 项，本冻 **175 个根／2,377 份附件绑定**；含旧版基线与矛盾副本，不是 175 个绿案。

### R51 七项原例：§81 的 RED、§83 的正反读

以下是**实现会话保存的原件**，不是审查者重跑。179 份 `command.json` 中 172 次 exit 0、7 次 exit 1。六次业务非零在 §81 `read-negative-red-split/{01,02,03,04,06,07}`：矛盾材料被实读为带 `failureReadback` 的 `B09_EVAL_CASE_INCOMPLETE`，并非成功准入。另一次 `red-split/05/05/R51-observation.json`：实际 Service 拒迟到回调、writer 进 0 次、独立行差 0/0，写前 `B09_EVAL_LEDGER_INVALID`，**无根，不算文件读拒**。另存的编辑匹配失败和首次封存器错拿最终 runner 比对基线（exit 1）不是业务 RED；`run-at-red.py` 与 13 份基线命令 pin 一致，未以补跑代替原记录。

§83 **14/14 新定点**（上限 16），`D/case-{red-split,green}/<案>/case.json` 关联生产/自有库观察及单独文件进程。核计划 SHA、实际根 SHA、入口返回码、`failureReadback`：14 次正读均拒两种成功准入，8 次反读均无 `failureReadback`。原 35 s／测试、170 s／案未提高；基线与最终定点单案最长分别 30.500 s、16.457 s。路径以下相对 `D/`。

| R51 项 | §83 判定（仅该原例） |
|---|---|
| 01 守卫阶段 | **符合。** `green/01` 的 `E−1→E=R=D` 绑定空账、零 grant／调用、0/0，真 `ANALYSIS_TIMEOUT` 可读，错 `B09_ANALYSIS_AUTH_EXPIRED` 拒 `B09_EVAL_TIME_INVALID`。`01-no-selection` 双笔自然无选、`R<D, ce=D`，不能冒报模型批次码；`01-service-batch` 则已真选 `repair_accepted` 并交回 Service，真实批次守卫可读。内层自己抛出的同名码另见 R52-01。 |
| 02 worker 封口 | **符合。** `green/02` 两窗各留 64，末窗留 worker `trace-truncated`，`w=[1,1,1,64,4,1,1,0]`；无拒序而抬 `h=2` 实读拒 `B09_EVAL_LEDGER_INVALID`。保留 `compat/r50-02` 有拒序真 `1/2`、`r50-02-host-marker` 仅 Host 封口及 `r49-02-overflow` 真溢出。未封口的 `n/h` 联动另见 R52-05。 |
| 03 不安全首次通知后自然 throw | **符合。** `green/03` 末笔 `w=[2,1,1,1,4,3,4,0]`，无安全通知或领域收据，真实 `failed/unknown`、全原预留、协议首因，有限 `MODEL_NETWORK_ERROR` 另存；冒报 `completed` 被拒。`finance-isolated` 的安全通知缺 usage 已进入结算，仍可合法 `completed/unknown`。 |
| 04 已继续不等于立即抛回 | **符合。** `green/04` 有首选，普通末笔未通知断流后未开分路，操作 `B09_EVAL_W2_RESULT_NOT_READY` 可读；仅报逐笔 `MODEL_NETWORK_ERROR` 的反证被拒。`04-immediate` 无可选前笔，真立即抛回同一尾码仍可读。 |
| 05 案级迟到回调 | **符合，文件仅证相容。** `green/05` 两窗已封、已选 `repair_accepted`，实际交接中回调使 Service 在入事务前报 `B09_EVAL_PROTOCOL_EVIDENCE_REQUIRED`；writerEntries=0、同库独立 0/0，两笔已结（4 请求、2 工具、110 tokens、$0.00011），无预留、Result、比较或 `readbackRef`。写端的拒绝来自实际案级检查的内存 latch，不是回填 `f`；`read-positive-green/05` 实读失败根，但文件本身不能证明回调发生。`05-unreachable` 拒错置协议码；`05-after-close` 已提交 1/1、有比较及独立读回，关案后回调不改根或行差。 |
| 06 首个未验证槽 | **符合。** `green/06` 首报四个目标，续报 64 条留在 `s0.c1/c2/c3`，真由目标 `s0.c5` 触发截断；未查的保护项 `s0.c6` 留在后缀。首个未验证项改报已接纳保护项 `s0.c4`，实读拒 `B09_EVAL_RESULT_INVALID`。真改保护内容的 `fatal/R01` 仍可读；目标槽是否还可能追加第 65 条另见 R52-06。 |
| 07 V05 编码分支 | **符合。** `green/07` 首报接纳 `s0.c0,l0,l1,l2`；即使只取每槽「有证据或有理由」的下界，body 已需 ≥5,954 B、两请求 ≥16,004 tokens。`[5612,5946]`／余 15,988 的副本拒 `B09_EVAL_USAGE_INVALID`；实际 `[5612,5984]`、两请求需 16,064，足额实调两次。`07-insufficient` 只首笔、保留未续理由，`07-reason` 核非空理由、转义与多字节。三个正例均实写 1/1、比较及独立历史一致。若文件还绑定了修复结果，已知条件不只 V05，见 R52-07。 |

### R52 新发现：两条真失败可能无根，五种矛盾可能可读

下称 `host/` 为 `services/host/src/analysis/`，`w2` 为 `tools/analysis/w2-failure-evidence.mjs`。`w2:1067–1084` 先预检再写根；`tools/verify-b09.mjs:249–263` 只在实际读验返回后给出 `failureReadback`。以下给的是**静态触发条件、影响和最小修复边界**，未制造样本、注入故障或调用 verifier。

1. **R52-01 · P2｜自然尾错的码被当成 Host 守卫码，真实逐笔失败可能无根。** `host/attempt-ledger.ts:147–158,219–290,1087–1098,1171–1191,1365–1375`、`host/orchestrator-v2.ts:543–558`、`w2:521–555,736–748`。在 `green/04-immediate` 这一无前选、未通知、无财务或协议反证的阶段，内层也可在 `at<E` 自然抛出有限目录内的 `MODEL_DEADLINE_EXCEEDED`。Host 原样保留 `innerFailure`，pending grant 以该首因 `timed_out/unknown`、全预留，不再去跑授予守卫。若案也在 D 前结束，预检却强要 `boundActivity`；同源抛出 `B09_ANALYSIS_AUTH_EXPIRED` 时又强要 `close[2]` 同码，而自然 `inner_throw` 的该栏必为 null。于是操作本可如实失败，根却可能写不出。**最小修复：**先以已绑 `close`、`innerFailure`、通知和结算决定首因来源；只对确属 Host 取样的阶段应用各自 R/D 条件。内层的有限标签不证明 Host 真的过期，更不授权回退；保留空账、已授未调及真 Service 批次守卫对照。
2. **R52-02 · P2｜自然选中的投影也会在入事务前校验失败，却只给普通尾错回退封存该原因。** `host/orchestrator-v2.ts:574–611,613–626,702–712`、`host/result-v2.ts:238–276`、`tools/analysis/collect-contract-evaluation.mjs:485–495`、`w2:711–729,769–778`。显式存储／修复分路、`maxAttempts=1`、一份有合格项的 `partial` 首报足以进入 `initial` 投影。候选的 24,576 B 上限并不保证 Result3 在 49,152 B 内：overview 七区每区四个 claim，27 个合格槽每槽八条有归属的短引文，另一个局部拒绝；重复引用未被 candidate schema 禁止。这样的候选可在原入口界内，而仅 216 个定位记录中的三份 36 字节 ID 及两份 64 字节摘要就有 **50,976 B**，还未计键名或正文。真实校验会在返回 Service **之前**报 `ANALYSIS_RESULT_INVALID`，不是已提交后比较失败，也不是事务回滚。`precommitFailure` 却只在 `eligiblePartial`（普通 throw 后回退）时接受此码；自然选择的写前预检会拒 `B09_EVAL_LEDGER_INVALID`。**最小修复：**单列已进入投影、未交回 Service 的验证拒绝；写端据实际阶段，文件仅验与已绑投影相容。保留 Result 大小上限、分路及无选拒绝，不靠放大上限或写一个假 Result 作证。此例首报已证 partial，与下述 `accepted` 表示缺口不同。
3. **R52-03 · P2｜自然正常返回、未裁决时，只要两个原因字段相同就可冒报超时。** `host/fixture-operation.ts:33–44,160–174`、`host/orchestrator-v2.ts:405–424`、`w2:139–148,531–555,676–685,738–748`。`b2-last/natural-winner-deadline` 单笔 `inner_return` 真已结，`f=0`、无领域裁决，`close` 和财务终态在 E 前，实际后续活动检查到 E 才报 `ANALYSIS_TIMEOUT`，`ce=E`。对于同一正常返回阶段，若连已绑案末也在 E **之前**，且无内层 throw，Host 不可能因时间到 E 报该码。读端在 `continued=false` 时的 `attemptFailure` 仅对两种批次码附加限制；`op.cause===tail.firstFailure==='ANALYSIS_TIMEOUT'` 即可放过，不消费 `boundActivity=false`。**最小修复：**对正常返回后、未形成裁决的首因，要求有对应的收据／协议决定或可达的验证前活动检查；不能只核两栏相等。保留真 `ce=E`、独立取消和已取样内层尾错各自的语义。
4. **R52-04 · P2｜可继续普通尾错并不等于能越过紧随其后的活动检查。** `host/attempt-ledger.ts:1171–1191,1365–1375`、`host/orchestrator-v2.ts:193–197,543–584`、`w2:631–637,688–729,745–778`。如 `green/04` 有前选、末笔未通知且 `inner_throw/MODEL_NETWORK_ERROR`，其 `close.at` 可在 `E−1`，`fail()` 的下一次取样 `endedAtMs` 却已到 E。取 `E=R<D`、未取消；财务仍未知，前笔小计不动。非递减时钟下，catch 中的 `active()` 此时**必**在到分路／案级检查前报 `ANALYSIS_TIMEOUT`。读端承认该 `close≤endedAtMs≤ce`，却仍可凭 `canContinueAfterThrow` 接受未开分路的 `B09_EVAL_W2_RESULT_NOT_READY`，或把更后面的案级协议拒绝当作相容。**最小修复：**分开「允许进入下一检查」与「该检查还有可能通过」，使用末笔终态作后续检查的时间下界、`ce` 作上界；并非要求自然关窗和结算同刻。保留 `partials/deadline-rolls-back` 已通过前面检查、在实际事务才到期的另一条路。
5. **R52-05 · P2｜即便 worker 未封口，无拒序的隐藏新索引也不能只抬 `h` 而不增 `n`。** `packages/contracts/src/analysis-attempt-ledger.mjs:260–310,333–355`、`w2:165–188,637–674`。两窗共留满 128 个槽、末窗未留 worker 终止标记，worker 已留的 grant 内不同正索引只有 `{1}`；本笔 grant 和安全收据都允许 2。若 `f&1`、**无 `f&2`**，且又声称看见更高的 grant 内索引 2，该观察没有被拒，只能进入同一个 `Set`，使 `n≥2`。现有溢出分支分别核 `kept.n≤n`、`kept.h≤h`；`n=1,h=2` 仍与所有单独的宽界相容，但与这组已留材料矛盾。**最小修复：**在同一 fold 的投影中合并两条约束：无拒绝且 `kept.h<h≤grant` 时，`n` 至少比 `kept.n` 大一。不要误伤有拒序的 `compat/r50-02`、越 grant 仅抬高水位、重复索引及未见证但可独立结算的消费。此项是见证失真，不是派发或账单实证。
6. **R52-06 · P2｜首个未验证槽即使是修复目标，也必须还有第 65 条可追加。** `host/validation-report.ts:185–246,476–488,640–664,698–709`、`packages/contracts/schema/analysis-candidate-v2.schema.json:154–160`、`packages/contracts/src/analysis-contract.mjs:591–624`、`w2:575–606`。如 `green/06`，完整首报允许改 `s0.c3`；只看保护项不能判断这个目标是否真能触发截断。若第 64 条已是该目标槽最后一个合法 number（索引 11）的 **N04**，该 number 的 N05 不可能再发：N04 证明没有支持 condition 的引用，N05 却以 `hasCondition` 为前提。它后面也没有第 13 个 number 或其它 claim 检查。因此若有第 65 条，只能在**后面的槽**；当前槽应已完成并列为 rejected。读端核了 64 条、顺序、后缀及保护项，却仍可能把当前目标列为 `unvalidatedItems[0]`，读成非 fatal 的延后回退。**最小修复：**用已留最后一次检查、规则互斥和原 schema 容量，核触发槽是否至少还可能有一条未留 issue；不猜它是哪一条，也不补查真正未遍历的后缀。`green/06` 的第 64 条在 `s0.c3.n7`，真触发者是 `s0.c5`，不可据此拒真案。
7. **R52-07 · P2｜已有 Result 的修复文件，仍按“不知道保护项取值”的下界认续授。** `host/repair-feedback.ts:45–100,114–138,172–193,335–353`、`host/validation-report.ts:402–427`、`host/result-v2.ts:410–445`、`w2:611–630,797–827`。`green/07` 的 `s0.c0` 首报已接纳、非目标；绑定的 `repair_accepted` Result3 同槽明确 `state=reported`、`text` 为字符串，另有一条引用和一个数值。非 fatal 修复要求保护槽原内容不变，故即使不读提示，也已知首笔 `text` 不是 null。现有 `forEscapes` 骨架却可在这槽为 `text` 取 null，之后验 Result 时不再收紧该预留。只计文本必有的两枚引号（其余可证结构暂不加），同形首报的 `outerEscapeBytes=329` 就要至少再加 2；给定 raw 5,612 B，body 下界从 **5,954** 至少升至 **5,956**，两请求各加 2,048，故 **16,004 tokens 仍不够，至少 16,008**，真配对为 16,064。**最小修复：**读端有已绑定 Result 时，把可确知未改的模型原槽类型／数量与首报按位置合并，再验事前 raw 与转义两种必要界；不将 placeholder、继承／人工项、修复目标的新值或事后用量倒推成首笔原文或授予。无 Result 的文件不得假装具有这份证据。

**另列 `needs_evidence`，不计作第八项发现。** `compat/repair-prevent/accepted-but-evidence-missing` 能以未截断的 `accepted` 首报实写 `initial` partial，比较后有独立历史。若它在事务中回滚而无 Result，报告和 `contextShape` 并不总能区分「缺证／parse 本身 partial」和真 completed。不能把这种假定回滚算入 R50-06 已证的回滚，更不能把 R51-05 的 *writerEntries=0* 当回滚。需要区分这些情形时另提最小证据需求，而不是放开所有 `accepted`。

### R29 九项在 §83 的逐项判定

| 项 | 判定、正例与证据边界 |
|---|---|
| 01 授予／派发 | **仍冲突。** `dispatch`、`a-returns`、`a-files-{1,2}` 及 `green/01*` 分开空账、已授未调的等号及全预留、有效实调、取消。原守卫对照成立；同码来源、早收尾误认超时及继续后活动下界见 R52-01/03/04。 |
| 02 见证与收据 | **仍冲突。** `b1f`、`b2-first`、`b2-last` 保留稀疏、重复、通知前后、越界及拒序；`b1f/second-cross-window` 第二笔真 `n=2,h=32`，不抹第一笔 2 请求／1 工具／100 tokens 的已知量。未封口窗仍可报不可能的 `n/h` 组合（R52-05）。 |
| 03 断流与发布 | **仍冲突。** `partials/ordinary-prefix-published` 真 1 Run／7 AI，经比较再独立读回；`ordinary-comparison-fails` 也已提交 1/7，但 `readbackRef=null`；`deadline-rolls-back` 才是回滚 0/0。已继续、能出投影、能交回 Service 是三关；投影本身的真拒绝与必先到期见 R52-02/04。 |
| 04 通知、财务与尾因 | **仍冲突。** `finance-isolated`、`green/03`、`compat/r50-03*` 已分开不安全通知、可信通知缺 usage、forced 财务／协议首因与普通尾因。能封 `compat/r47-04-typed-tail` 的 `ANALYSIS_INPUT_CHANGED`，不保证同一有限目录的批次标签也可如实作为内层尾因封存（R52-01）；不能混同内层拒绝与 Host 到期。 |
| 05 保留原 grant | **所测范围符合。** `finance-isolated` 与跨窗案的已知小计独立，未结续笔保留 2 请求、15 工具、65,436 tokens、$0.0999；分维归零不合法。有 cap 的四维、无 cap 的 null、缺价与显式零价、已结零不混用；旧无 cap 路由无本片新实测。 |
| 06 详情覆盖 | **所测范围符合。** `storage-detail`、`storage-pairs/coverage-and-identity` 核原生 2/7、派生无匹配 0/1 与源事务／历史／文件的不同证据。`compat/r46-r29-06-truncated` 的 D1 **2/25、truncated、partial** 实写 1/1、独立历史一致，来自同一自有 PDF 的**派生分块**，不冒充原生解析自然截断。 |
| 07 分类及人工修订 | **所测范围符合。** `storage-pairs/legacy-manual-labels/storage-observation.json` 区分本 Run 的无证无理由／有理由、人工／继承，核旧 Run、AI 父链、人工头／正文和旧标签快照；`green/07-reason` 的模型理由另有实际结果。不拿人工值补模型证据。 |
| 08 修复选择／余额 | **仍冲突。** `compat/repair-fit`、`compat/repair-prevent`、`green/06`、`green/07*` 有可修、真不足／足额及保护对照；截断能否发生在所称目标、已绑保护槽能证明多少预留见 R52-06/07。消费不能逆证授予。 |
| N1 未续理由 | **所测范围符合。** `compat/repair-prevent/{one-request-remains,request-allowance-exhausted}` 与 `green/07-insufficient` 保留 `repair_not_started_budget_insufficient`；单尝试及无可修项不凭空加原因。未发布的逐笔账不是带该理由的成功业务读回。 |

同冻兼容原件：R50 **13/13**（另核 `r50-file-compat` 全部 13 次正读、8 次反读的实际根／计划绑定），R49 **14/14**、R47 **13/13**、R46 **11/11**；对照本冻计数、退出与旧断言脚本 SHA，而非搬用旧 Green。A **6/6、11/11、8/8**；B **17/17、5/5、3/3**；存储 **4/4**、修复 **8/8**、邻接五文件 **319/319**；类型、双构建、格式与 267 文件有限扫描有原件。实现方控制 Node `v24.22.2` 来自登记包内 `runtime/node.exe`（完整路径见 `D/entry.json:node.executable`），SHA-256 `1c331340fa6cac5e4294725959070a143fa0507195a78ad77eed7943f719aac9`，npm CLI `11.6.2`。`w1-condition.json` 的两进程编译输入 3.757／3.730 s、整收据 3.384／3.401 s，均达原基线 10.616／11.154 s 的 ≤60%；随后一次未筛选 W1，**176/176、零跳过、132.454 s／250 s、exit 0**，断言名和顺序与 §81 相同。均为限定离线结果，不替代正式全源或九叶。

### 交还与保留边界

**请原实现会话登记 R52 `changes_requested`，不要据此直接修补或复测。** 先在同一张阶段表标清：错误码由谁产生、哪个守卫一定先执行；有界保留以外哪些观察仍须互相一致；有／无 Result 各能证明哪些原槽事实。对真失败无法封根和不可能材料被读作失败分别处置；别用扩大错误码名单、增加持久正文或重建隐值替代证据。§82 D1 不续用；新制样、复现、实现或扩界须另报隔离、额度、副作用和停止条件并获授权。

FIX-2 仍 `review`、父 B09 `blocked / needs_evidence`；R30／R42 未关，同类分支补丁停线，F06 `pending`／暂停，F03/F04/F05/F03-INTEGRATE 进行中，SDK-R、F10 `blocked`。`current-mandatory-status.json` 明列正式全源及严格 A 的 B01–B09 九叶 `not_run`、正式计数与退出 null、0 正式工件，G-B/G-F/G-R `not_started`。显式 `contract_fixture / synthetic-direct-submit-final-2`、两份自造 MIT PDF、合成模型、`memory`、独占临时 SQLite 不代表 provider_live、完整 W2、S1–S7/M1 或 FIX-1 §50 的两协议真实 SDK 终态；ACK ≠ Host 接纳／完整结算，合成 `workerExited` 与配置价格不证明 OS 退出、提供方账单或科学正确性。成功准入、适用包和外证、F09/F11、F10 新 D2、Gate 与发行均未放行。

三端契约未借本片改释旧 v1/C6/W1、历史/cache、SQL 或 IPC。行差、`paperPreserved` 或 note 摘要不能证明历史卡的标题、发表时间、有序作者、第一署名机构及缺失呈现；不得拿导入时间或推断补缺。PDF 哈希／文档版本／parse／block／page 及坐标不可靠时的页级降级、重跑不覆盖人工内容，各按实际绑定取证。DOI 的逐跳公网地址验证、固定已验地址及 TLS 与用户内网备份分域；一致 SQLite 快照、GC 保护、固定对象、manifest 最后提交、恢复新目录及排除密钥均无新增整项验收。

ADR003/002 保留开发机真实 Windows 包、包内 runtime 路径／版本／哈希、适用系统凭据真实模式、跨进程读、仅清理自建条目及单独授权；干净无预装 Node 的 Windows VM／小范围分发在 V01/V02 到期，macOS/Debian 原生延期不免实现与独审，适用签名及三端 Actions Release 只在发行阶段到期。构建不等于功能验证或发布授权。

本次仅追加本报告；未改源码、测试、status、Gate 或证据原件，未运行项目代码、测试、构建、verifier 或登记脚本；未开库、读／散列凭据或 PowerShell、访问私文、联网或执行 Git 写操作。

## R53 — §85 显式离线 W2：R52 七项与 R29 九项同冻独审

**结论：`changes_requested`。** R52 的七个原例在 §85 均有修正证据；R51、R50、R49、R47、R46 的具名原例未见回退。另有 **4 项静态 P2**：一处真实的 Service 拒绝可能写不出失败根；三处可能把自相矛盾的材料读成有效失败。它们不是本审跑出的业务 RED，也不是成功准入、超支、越权调用或损库的证据。部分单笔 `accepted` 回滚的表示缺口仍是 `needs_evidence`。

### 审查对象与归属

按 [ADR003](../../adr/003-development-vs-release-validation.md) → [ADR002](../../adr/002-platform-validation-and-release-builds.md)、`AGENTS.md`、[机器状态](../status.json) 与[实际轮次 §85](../rounds/B09-FIX-2.md#L956) 确认对象。送审 phase 为 `section85_R52_bounded_W2_same_freeze_ready_for_independent_review`。对照 [FIX-2 计划](../../plans/2026-11-15-b09-fix-2.md)、[执行修订](../../plans/2026-11-18-b09-fix-2-execution-amendment.md)、[R29 跨层验收／停线](../../plans/2026-11-20-b09-r29-cross-layer-acceptance.md)、[ADR013 §3.3](../../adr/013-analysis-contract-and-attempt-lifecycle.md#L73) 和 [§84 方案](../../plans/2026-11-24-b09-r52-stage-facts.md)（SHA-256 `b5152052b44c09a1a87a04df3b191babb59ea2c48b3a0cd843cb8eaadc38eaba`）。[R52](#L3784) 审的是 §83，已由 [§84 登记](../../../artifacts/B09/B09-FIX-2/20261124T044124Z-r52-registration/post-registration.json)（`dce533fd8a8b5e8578d53ac074131de4e463d86b42c8723c46437f5d3d54eee5`）；不把上次结论直接套到 §85。

沿用 R44–R52 的**审查会话**，参与过前次发现与方案审查，未参与 §85 的实现、制样、运行、冻结或交接编写。宿主可见 `PI_PROVIDER=openai-codex`、`PI_MODEL=gpt-6.2-astra`、`PI_SESSION_ID=01a1fedc-845e-7745-a3da-524e7126effb`；这是可见标识，不是后台独立性认证。未切模型、新建会话或委派 Agent。「同意授权」及对 02 的「重试」只给原实现会话，不授本审重跑权。

- 实见 `main`、HEAD `419323634caa5a0141882bf9567b378fd05209ee`；相对本地 `origin/main` 落后 0／领先 1，index 空，工作树非干净。29 项排敏 tracked `git diff HEAD --binary`（禁 ext-diff/textconv）：**1,660,429 B / `57411adbd2d5608e50ce2575ad94ac3d705a3b5d955d259eb30d2def4267733d`**；`diff --check` 无输出。除登记文档的 diff 为 `2f13e540416258969f939179e8e4694d1313ffdf40c358fe8c1b68347cbdfe91`。357 个未跟踪路径中逐一核 356 个非敏感文件原字节；追加前映射 `b92139ccb2ca6f10c4edaad540f51ab29a6eeb91f8cd947c363cfe41261ad206`，除本报告 `bad310019a9e1a73ccf6619cf538eac3b1212b71be94657f95f37366a5bc6955`。R1–R52 历史前缀 **999,262 B、3,854 行、SHA-256 `29b2e6032d89bcbcb936d8245ce6397d9a731765e2a1db4872fe5a5a2f0e504f`**。
- 以下 `D/` 指[本冻交接目录](../../../artifacts/B09/B09-FIX-2/20261124T044959Z-r52-bounded/R52-review-handoff.md)。[入场](../../../artifacts/B09/B09-FIX-2/20261124T044959Z-r52-bounded/entry.json) `0cc65308043c90264a05cf6bb3e6b2f59c481ae2eaf4d86a2a650d0a15b584b0`。相对 §83 的 `a84af241…`／`3a8b448d…`，源集合无增删；十个改动全在未跟踪文件：`packages/contracts/src/analysis-attempt-ledger.{d.mts,mjs}`、`services/host/src/analysis/{attempt-ledger,fixture-operation,orchestrator-v2,repair-feedback,result-v2,validation-report}.ts`、`tools/analysis/{collect-contract-evaluation,w2-failure-evidence}.mjs`。`before/` 物理前像与现场重建的[阶段 diff](../../../artifacts/B09/B09-FIX-2/20261124T044959Z-r52-bounded/R52-W2-source.diff) 为 **23,933 B / `f934ef287da8b21516a2a9a0b67fb4af6bccf76ae4b03e26dd862a2e4391e756`**。入场至冻结，除十源外未跟踪映射仅轮次和 current 变动。Service、SQL／事务及 `model-security.mjs` 是生产对照，不属于这十处改动。
- §85 源 **`ccb4f81888fbf6cfb8b4e3bbd44487834d914cefc561072b22465f6e959e19fa`**；`services/host/dist/build-manifest.json` **`c87665df222b1da4d1d661741fa200c2f38d0856d9e243e88f3bccb09452729e`**。逐字节核 298 源／1,655 编译输入／160 输出。[送审指纹](../../../artifacts/B09/B09-FIX-2/20261124T044959Z-r52-bounded/review-fingerprints.json) `86c0ce6ed40fc896aeb2a979148d7225ce9f46d7c4ac8a9a5ffd2d10b18839e9`；[证据索引](../../../artifacts/B09/B09-FIX-2/20261124T044959Z-r52-bounded/validation-summary.json) `6e45229c4d74f246e7f829c239313992fe72c20b1549d280b152315ea00ff230`。复核 §72／74／77／79／81／83／85 七层原件索引 1,369／1,753／2,169／2,561／3,200／3,696／**4,257** 项。本冻 **198 个根、2,706 份附件绑定**，含旧版基线和矛盾副本，不是 198 个通过场景。

### R52 七项：旧冻的 RED 与新冻的读验

以下为**实现会话保存的结果，不是审查者复测**。216 份 `command.json` 中 207 次 exit 0、9 次 exit 1。7 次是 **§83 业务 RED**：`red-split/01`、`red-split-quote-retry/02` 真拒绝后，写前 `B09_EVAL_LEDGER_INVALID`，无根，不是文件实读拒；`read-negative-red-split/{03,04,05,06,07}` 的矛盾文件被错读为带 `failureReadback` 的 `B09_EVAL_CASE_INCOMPLETE`，也不是成功准入。另两次非零：02 首次制样未到裁决，读缺失附件 `ENOENT`，没有候选字节数，不能说已测到大小边界；新冻 `compat/r49-07` 在原 35 s 取消（fail 0、cancelled 1），`compat-once/r49-07` 同断言同限续接，根因未定。另存 `seal-preparation-observation.json` 的 here-document／`SyntaxError` 是封存准备中断，非产品执行。均未用后来的通过覆盖原记录。

§85 新定点 **14/14**（上限 16）。由 `D/case-green/<案>/case.json` 串到生产观察、实际根、`read-{positive,negative}-green/<案>/file-observation.json`，核计划 SHA、根 SHA、返回码：**14 次正读**均只承认可读失败，两种成功准入均为 false；**8 次反读**均有指明的拒码、无 `failureReadback`。保留每测试 35 s、每案 170 s；业务基线和最终定点的案级最长分别为 61.030 s 和 16.074 s。行差来自保存的同库独立计数；行差不是业务读回。

| 原例 | §85 判定与适用范围（路径相对 `D/`） |
|---|---|
| R52-01 内层码归属 | **符合。** `green/01` 和 `01-inner-auth` 在 E 前各真实授予并调用一次，自然 `inner_throw`，`close[2]=null`。内层 `MODEL_DEADLINE_EXCEEDED` 为 `timed_out/unknown`，内层 `B09_ANALYSIS_AUTH_EXPIRED` 为 `failed/unknown`；均保全预留、0/0。只换操作原因的副本拒 `B09_EVAL_LEDGER_INVALID`。不是 Host 到期，亦不授权回退。 |
| R52-02 投影拒绝 | **符合。** `green/02` 候选包装 22,539 B，27 个合格 claim 有 216 个定位，光三份 36 B ID 和两份 64 B 摘要就有 50,976 B，超过 Result3 的 49,152 B。真实 `ANALYSIS_RESULT_INVALID` 发生在编排交回 Service **之前**；writerEntries=0、独立 0 Run／0 AI、已结 2 请求／1 工具／100 tokens／$0.0001，无 Result、比较或业务读回。`02-size-ok` 则交回 Service、writer 进 1 次，overview 真写 **1/7**、比较与独立历史一致。读端只能判阶段相容，不证明触发的具体校验；不得称大例为事务回滚。 |
| R52-03 裁决前活动 | **符合。** `green/03` 自然返回且已结算，尚无领域裁决，`close.at≤endedAtMs<E`；后置检查至 E 才真报 `ANALYSIS_TIMEOUT`，0/0。将案末声明在 E 前的矛盾实读拒 `B09_EVAL_LEDGER_INVALID`；不因同名码否认 R52-01 的已绑内层来源。 |
| R52-04 继续后的必经检查 | **符合。** `green/04`、`04-late-protocol` 的普通末笔 `MODEL_NETWORK_ERROR` 在 `E−1` 关窗、结算终态已到 `E=R<D`；可以进入下一次 `active()`，却不可能通过它。操作 `ANALYSIS_TIMEOUT` 可读；未开分路和更晚案级协议码两个反证均拒，保前笔小计、末笔全预留、0/0。`compat/r51-05` 的案级迟到拒绝与 `partials/deadline-rolls-back` 的真事务回滚仍是不同阶段。 |
| R52-05 同窗 `n/h` | **符合。** `green/05` 两窗各留 64、无 worker 封口或拒序，末笔 `w=[1,1,1,64,4,1,1,0]`；只抬高 `h` 的副本被拒。`05-hidden` 的真新索引则是 `n/h=2/2`，已知消费来自收据而非见证。无拒序时的新索引联动已修；能否再出现新索引还有序号上限，见 R53-02。 |
| R52-06 截断触发者 | **符合。** `green/06` 第 64 条在 `s0.c3.n11/N04`，真正尝试追加的是后面的 `s0.c5`；把已走完的 c3 声称为首个未验证项，实读拒 `B09_EVAL_RESULT_INVALID`。`06-same-slot` 同位置最后留 N03，随后 N04 可在 c3 触发，真截断可读。未查后缀不补判，保护内容真的改变仍以 `fatal/R01` 拒。 |
| R52-07 绑定修复结果后的预留 | **符合。** `green/07` 的 `repair_accepted` Result 只给未改模型原槽提供类型与数量。保首报 N03、V05 后，本例 raw 下界 4,465 B、外层转义增量下界 353 B；给定 raw 5,612 B，body ≥5,978 B，两请求至少 **16,052 tokens**。旧 `[5612,5954]`／余 16,004 拒 `B09_EVAL_USAGE_INVALID`；实际 `[5612,5984]`／16,064 足额，两笔后真写 1/1 并独立读回。`07-reason` 保真实理由、转义和多字节；`07-no-result` 真无 Result，不借模型槽，错报可达投影被拒。已绑定的是首笔回退结果时见 R53-04。 |

### R53 静态发现：一条真实拒绝可能无根，三种矛盾仍可能可读

下称 `host/` 为 `services/host/src/analysis/`，`w2` 为 `tools/analysis/w2-failure-evidence.mjs`。`w2:1100–1120` 先预检、后写根；`tools/verify-b09.mjs:249–263` 在真实读验返回之后才附 `failureReadback`。以下只依据 §85 源码及所列同冻对照，**没有造矛盾文件、改库、注入故障或运行 verifier**。

1. **R53-01 · P2｜已交回 Service 后，真实的输入变更拒绝不能封根。** `host/service.ts:152–184`、`host/source.ts:26–64`、`host/attempt-ledger.ts:219–290,315–322`、`tools/analysis/collect-contract-evaluation.mjs:484–496`、`w2:715–800`。`green/07` 型的 `repair_accepted` 已选、已结、投影合法，末笔首因是 null。如果在编排使用源快照后、Service 再读前，同一自有库的 Host 收到一项真实的人工分类覆盖变更，文档／parse 不必换，`analysisSourceHash` 已会不同。在仍有时间、尚未入本次结果事务时，Service **必须**报 `ANALYSIS_INPUT_CHANGED`，不能提交早先快照。这不是内层 throw，也不是保护槽 `fatal/R01`。collector 保留该码，但 `attemptFailure`、`activityFailure`、案级协议、投影及事务分支均接不住：真拒绝会在写根前被换成 `B09_EVAL_LEDGER_INVALID`。**最小修复：**区分已交回后实际二次源检查与窗内／领域首因；写端从该检查取有界事实，读端仅在可到 Service 复查的阶段判相容。保留原源变更拒写和人工覆盖，不由该错误码推断发生了编辑、回滚或已提交。对照 `compat/r47-04-typed-tail`、`compat/r51-05`、`green/02`，三者均不能代证这条路径。
2. **R53-02 · P2｜worker 没留终止标记，不代表还有可用的 `fetch-start` 序号。** `packages/contracts/src/model-security.mjs:531–547`、`packages/contracts/src/analysis-attempt-ledger.mjs:260–329`、`w2:165–181,629–667`。每个 origin 的合规序号必须严格递增，最大 64，且 64 **只能**是 `trace-truncated`，该标记必须 `requestIndex=0`。两窗共留满 128 槽、末窗已有 worker 序号 **63**、只留 grant 内索引 `{1}`、有容量损失但无拒序时，后续合规 worker 输入不可能再观察到正索引 2；即使没留下终止标记也一样。新 `acceptsWitnessSummary` 能拒 `1/2`，却仍允许两个数一起抬至 `2/2`，因为它只把已留终止标记算作 worker 前缀完整。**最小修复：**从同一 fold 的最后 worker 序号计算尚能承载正索引的序号个数，联动约束未见的 distinct 和最高位；被拒输入仍可在顺序检查前抬高 `h`，不得据此增 `n` 或改结算。`05-hidden` 留到 worker 32、真有后续索引，不能误拒；仅 Host 的序号／封口也不限制 worker。
3. **R53-03 · P2｜同一 claim 不能既没有引用，又因同块引文不支持单位报错。** `host/validation-report.ts:185–246,395–430,475–490,698–729`、`packages/contracts/src/analysis-contract.mjs:592–624`、`w2:567–627`。claim 上的 **V05** 只在 `evidence.length===0` 且无非空理由时产生。此时该 claim 的任何 number 都无同块 quote，`numberRules` 立即返回 **N01**；不可能再到 **N03** 的单位检查。现有快照检验只排斥同槽 V05+V02、同 number 的 N01 与其他规则等组合，却没有排斥同槽 V05+N03。即使条数、次序、目标位置与账内摘要都对得上，非 fatal 续报仍可能携带这两份互斥事实并被读成有效失败；首报的编码下界甚至会把 N03 当成「至少有一条 quote」。**最小修复：**在 W2 写／读共用的报告检查先合并同一 claim 上可证明的事实，再判截断、可修性和续授。只把 V05 的「无引用」用于该 claim，不能跨槽套用；保留 V05 后的真实 N01、带引文的 N03 以及另一槽 V05 的合法组合。无需还原拒绝正文。
4. **R53-04 · P2｜`fallback_previous` 的已绑首笔 Result 同样证明保护槽，读端却跳过第二次预留校验。** `host/result-v2.ts:92–103,151–197,391–422`、`host/repair-feedback.ts:117–161,201–227,252–264`、`w2:607–625,817–862`。`storage-detail/detail` 的末笔是未通知普通断流；已发布的 Result 选的就是**首笔**，没有猜测修复目标新值的问题。它与 `green/07` 有同一 D1 布局、同一 N03 位置、同形上下文 `[2,7,false]` 和相同的已接纳模型槽结构：`s0.c0` 有文本、一条引文和一个带 unit／condition 的数值；三个原 label 各有一条证据。两案实际均为 `[5612,5984]`。只用上述结构，给定 raw 5,612 B 同样要求 body ≥5,978 B／两请求 ≥16,052 tokens，而不是报告单独支持的 5,954 B／16,004。读端对所有两笔先验一次较弱下界，但绑定 Result 后**仅当** `selection==='repair_accepted'` 才收紧。因此在回退路径上仍可能承认 Host 不能授予的余额；没有第二笔可信消费不改变授予门槛。**最小修复：**按 Result 实际绑定的 attempt／报告决定哪些原槽可证；对选回首笔的两笔文件也核这些模型槽的必要编码界。排除 placeholder、继承／人工项及未选目标，保留真实无 Result 和未发布回滚的证据边界；不从消费反推 grant。

**单列 `needs_evidence`，不是第五项静态发现。** `compat/repair-prevent/accepted-but-evidence-missing` 的 `accepted` 首报、上下文未截断，仍因缺证成为 `initial` partial，真写 1/1 且独立历史一致。若这类事务回滚而无 Result，首报告和 `contextShape` 并不总能证明当时是 partial 而非 completed；parse 本身有缺失的情形亦不可臆补。`compat/r50-06` 是已有 partial 裁决的真实回滚；R51-05 是已交回而 writer 未进；R52-02 是编排未交回，三者不能顶替这份材料。

### R29 九项在 §85 的判定

| 项 | 同冻证据及判定 |
|---|---|
| 01 授予与派发 | **所测范围符合。** `dispatch`、`a-returns`、`a-files-{1,2}`、`compat/r51-01*`、`green/01*、03、04*` 能区分绑定空账、已授未调、真正调用、普通尾码和后置活动守卫；到期等号不准派发，已授的原 grant 不抹。本片不证明真实 SDK 请求。 |
| 02 见证与收据 | **仍冲突。** `b1f`、`b2-first`、`b2-last` 及 `green/05*` 覆盖稀疏、重复、通知前后、越界、拒序、满窗；`b1f/second-cross-window` 的续笔 `n=2,h=32` 不抹首笔已知小计。R53-02 的剩余 worker 序号仍能反驳所称见证。 |
| 03 末笔断流与发布 | **仍冲突。** `partials/ordinary-prefix-published` 真写 1 Run／7 AI、比较后独立读回；`ordinary-comparison-fails` 已提交 1/7，但无 `readbackRef`；`deadline-rolls-back` 才是回滚 0/0。首选能返回不代表 Service 源复查能通过（R53-01）；已发布回退也不能掩盖原续笔预留矛盾（R53-04）。 |
| 04 通知、财务、有限尾因 | **所测范围符合。** `finance-isolated`、`compat/r50-03*`、`compat/r51-03` 与 `green/01*` 区分安全通知缺 usage／不可信估价、不安全首次通知、已锁存协议／财务原因与内层标签；未通知的合法前缀不因此变成协议错。不证明提供方账单或进程退出。 |
| 05 保留全原 grant | **所测范围符合。** 未结续笔的 2 请求、15 工具、65,436 tokens、$0.0999 与首笔已知小计各自保留；不准分维归零。绑定有 cap、无 cap 的 null、缺价、显式零价和已结零不同；旧无 cap 路由无本片新增实测。 |
| 06 详情覆盖与身份 | **所测范围符合。** `storage-detail`、`storage-pairs/coverage-and-identity` 核原生 2/7 与事务／历史／文件反证；`owned-no-heading-match` 为派生 0/1。`compat/r46-r29-06-truncated` 是同一自有 PDF 的**派生分块** D1 2/25、truncated、partial，真写 1/1、独立历史一致，不是原生解析自然截断。 |
| 07 模型分类与人工修订 | **所测范围符合。** `storage-pairs/legacy-manual-labels` 留旧 Run、AI 父链、人工头／正文和旧标签快照；与 `green/07-reason` 分清模型本 Run 无证无理由／有理由、继承和人工。R53-03 是 claim 数值检查的矛盾，不是已测标签写回失效。 |
| 08 修复资格、选择与预留 | **仍冲突。** `compat/repair-fit`、`compat/repair-prevent`、`green/06*、07*` 有真实足额／不足、保护槽边界及失败文件对照。R53-03 的报告无法由同一 claim 产生，R53-04 的首笔回退绑定仍未用于续授下界。 |
| N1 未续理由 | **所测范围符合。** `one-request-remains`、`request-allowance-exhausted` 留 `repair_not_started_budget_insufficient`，单尝试及无可修项不强加原因。不用事后低用量或没有业务读回的逐笔账充理由证据。 |

同冻兼容：R51 **14/14**、R50 **13/13**，分别核其单独进程的 **14 正／8 反、13 正／8 反**与实际计划及根摘要；R49 **14/14**（含上述限定续接）、R47 **13/13**、R46 **11/11**。A **6/6、11/11、8/8**；B **17/17、5/5、3/3**；存储 **4/4**、修复 **8/8**、邻接五文件 **319/319**；类型、双构建、格式及 267 文件有限扫描有原件。控制 Node 为 `D/entry.json:node.executable` 指向的包内 `runtime/node.exe`，`v24.22.2`／`1c331340fa6cac5e4294725959070a143fa0507195a78ad77eed7943f719aac9`，匹配 npm CLI `11.6.2`。两次 W1 探针编译输入 3.676／3.541 s、整收据 3.227／3.257 s，均 ≤ 原基准 10.616／11.154 s 的 60%；随后一次未筛选 `m1-report-admission.test.ts`，**176/176、零跳过、131.611 s／原 250 s、exit 0**，断言名与顺序同 §83。这些都是限定离线运行记录。

### 交回原实现会话；不连带放行

请原实现会话登记 **R53 `changes_requested`，对象仅为上述 §85 指纹**。在同一阶段表中区分「投影已交回」与「Service 源复查已过」；分别列出 worker 剩余序号、报告中同槽事实、Result 实际选中笔能证明的必要条件。不能以追加码名单、消除输入变更守卫、持久化正文或猜测隐藏值替代。R30／R42 的同类分支补丁停线不解除；新制样、复现、执行、修订或扩界须另报隔离、额度、副作用和停止条件并获授权，不续用 §84 D1。

FIX-2 仍 `review`，B09 `blocked / needs_evidence`，F06 暂停。[当前必测状态](../../../artifacts/B09/B09-FIX-2/20261124T044959Z-r52-bounded/current-mandatory-status.json) 明列正式全源与严格 A 的 B01–B09 九叶 `not_run`、正式计数／退出 null、0 正式工件；G-B／G-F／G-R 均 `not_started`。只审显式 `contract_fixture / synthetic-direct-submit-final-2`、两份原自造 MIT PDF、合成模型、`memory` 与独占临时 SQLite 的证据契约。成功准入、完整 W2、S1–S7/M1、FIX-1 §50 两协议真实 SDK 终态、SDK-R、适用随包／外证、F09/F11、F10 新 D2 或发行均未放行。ACK 不等于 Host 接纳或完整结算；合成 `workerExited`、配置价格和局部比较不证明 OS 终态、提供方账单或科学正确性。

本片未改变旧 v1/C6/W1、Result2／cache、IPC 或 SQL 的契约。历史一卡的标题、发表时间、有序作者、第一署名机构及缺失呈现不能由行差、`paperPreserved` 或一条 note 认证；不以导入时间或推断补缺。PDF 哈希／文档版本／parse／block／page、坐标不可靠时降级页级、人工元数据／笔记／头和标签不被重跑覆盖，须靠各自绑定的证据。DOI 的逐跳公网地址校验、固定已验地址与 TLS 不适用于用户内网备份；一致 SQLite 快照、GC 保护、固定对象、manifest 最后提交、恢复新目录和排除密钥无新增整项验收。

ADR003/002 允许 B02／B13／G-B 使用真实 Windows 开发机包报告，仍须包内 runtime 路径／版本／哈希、适用系统凭据真实模式、跨进程读、仅清自建条目和单独授权。干净无预装 Node 的 Windows VM 与小范围分发留 V01/V02；macOS／Debian 延期的是原生功能验证，不是代码、契约和独审。适用签名与三端 Actions Release 产物只在发行阶段到期；构建不是功能验证或发布授权。

本审仅追加本报告；未改源码、测试、状态、Gate 或证据原件，未运行项目代码、测试、构建、verifier 或登记脚本；未开库、触及 PowerShell／秘密／私文、联网、执行 Git 写操作或启动后轮。

## R54 — §87 显式离线 W2：R53 四项与 R29 九项同冻独审

**结论：`changes_requested`，仅适用于 §87。** R53-01 的原例现能封存并实读真实 Service 拒绝；R53-02～04 的指定条件已接入失败文件的共用检查，按用户同意的防御性验证范围符合。后三项没有旧冻业务 RED，也没有三份完整矛盾文件在新冻被拒的实测。不能据此宣布完整 W2 通过。

本审列 **6 项 P2**：两项可从已保存原件直接核实（R54-01 的失败归因、R54-06 的证据计数）；其余四项是静态发现。它们不是六个新跑出的业务 RED。另有未保存 Result 的部分单笔回滚仍为 `needs_evidence`。

### 对象、身份与字节归属

按 [ADR003](../../adr/003-development-vs-release-validation.md) → [ADR002](../../adr/002-platform-validation-and-release-builds.md)、`AGENTS.md`、[机器状态](../status.json) 的 `rounds.B09.repairRound`、[轮次 §87](../rounds/B09-FIX-2.md#L970) 和[当前交接](../rounds/B09-FIX-2-current.md)定位。送审 phase 是 `section87_R53_bounded_W2_same_freeze_ready_for_independent_review`。[R53](#L3856) 审的是 §85，已由 [§86](../rounds/B09-FIX-2.md#L963) 登记；本次不重审旧冻或续用其结论。范围依据：[FIX-2 计划](../../plans/2026-11-15-b09-fix-2.md)、[执行修订](../../plans/2026-11-18-b09-fix-2-execution-amendment.md)、[R29 九项及停线条件](../../plans/2026-11-20-b09-r29-cross-layer-acceptance.md)、[ADR013 §3.3](../../adr/013-analysis-contract-and-attempt-lifecycle.md#L73)、[§86 定点方案](../../plans/2026-11-24-b09-r53-stage-evidence.md)（`f1944ff334ab0a3fbae318d87f65f054a9efa69b851bd898a2cd9235e2637a44`）和[登记收据](../../../artifacts/B09/B09-FIX-2/20261124T122349Z-r53-registration/post-registration.json)（`0ac50a40f5a030547668e9c24c69215151de9d0cafb8de4c468bd6b01f595ddc`）。

沿用 R44–R53 的审查会话，参与过前次发现和方案审查；未参与 §87 的实现、制样、运行、冻结或交接编写。宿主 shell 可见 `PI_PROVIDER=openai-codex`、`PI_MODEL=gpt-6.2-astra`、`PI_SESSION_ID=01a1fedc-845e-7745-a3da-524e7126effb`；这是可见标识，不是后台身份或独立性认证。未切模型、另开会话或委派 Agent。「授权」只给原实现会话；「同意」调整 02～04 的验证方法；「重试」只续接 01 的制样中断。三者均不授本审重跑权。

- 实见 `main`、HEAD `419323634caa5a0141882bf9567b378fd05209ee`，相对本地 `origin/main` 落后 0／领先 1，index 空，工作树非干净。29 项排敏 tracked `git diff HEAD --binary`（禁 ext-diff/textconv）为 **1,665,710 B／`4da96a5d30c006a79bae4292a134009daba1bb0c8b49f112646470f4d0871d05`**，`diff --check` 无输出；除登记文档的差异为 `2f13e540416258969f939179e8e4694d1313ffdf40c358fe8c1b68347cbdfe91`。358 个未跟踪路径中逐字节核 357 个非敏感文件，追加前映射 `831b3edc02ea610376ab2d14c6159b97acb03c62a5abaad5c9be57385382afbd`，排除本报告 `555b846ff304c096a4f69706c8f1edeb5c9c6dfe46120a513d9690117e30ef92`。R1–R53 历史前缀 **1,021,204 B、3,923 行／`d6939680082905030dc531d214b8fa3c9fed8c70f54f324aaf59fe966340c0a4`**。
- 以下 `D/` 指[本冻交接目录](../../../artifacts/B09/B09-FIX-2/20261124T125000Z-r53-bounded/R53-review-handoff.md)。[入场](../../../artifacts/B09/B09-FIX-2/20261124T125000Z-r53-bounded/entry.json) `55a48a504b3d491d23c96252a0aa0d5ca1c04a347280d60308753513931c4a2a`。以 `before/` 的七个许可路径与现场重建[阶段 diff](../../../artifacts/B09/B09-FIX-2/20261124T125000Z-r53-bounded/R53-W2-source.diff)：**9,158 B／`1490e5d18e4bafffcacadbab872280f070dfbe017dfaafaa616cc34fd60f662a`**。相对 §85，恰六个未跟踪产品源修改，无源增删：`packages/contracts/src/analysis-attempt-ledger.mjs`、`services/host/src/analysis/{result-v2,service,validation-report}.ts`、`tools/analysis/{collect-contract-evaluation,w2-failure-evidence}.mjs`。许可的 `.d.mts` 未变，`result-v2.ts` 本片差异仅为注释；实际扩大两笔预留检查的是工具读端。入场至冻结，除六源外未跟踪映射仅轮次及 current 变动。
- §87 源 **`f9ec11e2d214024f4e6b30afc46bbc024be844236592f09b4d444146092cc167`**；构建收据 **`3d59f87563622adafeb508da4af1c3e004d9b5bbbb5d88c52e88a47694269b4f`**。核 298 源／1,655 编译输入／160 输出的原字节；[冻结指纹](../../../artifacts/B09/B09-FIX-2/20261124T125000Z-r53-bounded/review-fingerprints.json) `c64751e2ee73ebd696dd2e773d1467d89eb67f6f2f6ca29cbb299c36d7209dd9`、[证据索引](../../../artifacts/B09/B09-FIX-2/20261124T125000Z-r53-bounded/validation-summary.json) `d8362f1f22aabfdd2af4ae5379d84270909eeaee9c56ca508ffab50186bee6dc`、交接正文 `c6baeeecc0ec042bf0ab15a0a1ab35fa2c5a5c02963e58d7bde5d305a6088260`。§72／74／77／79／81／83／85／87 的原件索引分别为 1,369／1,753／2,169／2,561／3,200／3,696／4,257／**885** 项。本冻 31 个列入索引的带附件报告、434 份附件绑定均可核；**绑定相符不证明报告来自生产写端**，分类见 R54-06。

### R53 四项：旧冻观察、新冻结果与证据限度

以下均为**原实现会话保存的运行结果**，本审只读源码、命令、断言、报告及其绑定。57 份 `command.json`：55 次 exit 0、2 次 exit 1。两次非零均在 §85：`red/source-changed` 用错人工分类维度（`topics` 而非现有入口的 `subject`），独立观察断言失败，`outcome=incomplete`、无案级观察摘要；不能当作源复查的业务结果。限定重试的 `red-retry/source-changed` 才有真实 Service 拒绝、写前 `B09_EVAL_LEDGER_INVALID`、无根，是**唯一的旧冻业务 RED**。初样、重试的脚本及退出均留存；无根不是文件实读拒绝。

| 原例 | §87 独审判定与对照（路径相对 `D/`） |
|---|---|
| R53-01 · 交回后的二次源比较 | **原例符合。** `green/source-changed` 两笔实际调用并已知结算，编排交回 `repair_accepted` Result3；同一自有库的一次人工覆盖确已保存，Service 复查报 `ANALYSIS_INPUT_CHANGED`。结果 writer 进入 0 次，两独立进程核同一文件身份，增量 0 Run／0 AI；已结 4 请求／2 工具／200 tokens／配置 $0.0002，零预留。根 `e56694bc6ba93117853d1498110af9c4c7eec5a04746fa2f141fbccd9714c0b9` 独立文件进程读为 `B09_EVAL_CASE_INCOMPLETE` 且有 `failureReadback`，两种成功准入均 false；无 Result、比较、业务读回，不称回滚。`green/source-stable` 同分路真正进 writer、写 1/1、比较和独立历史读回一致。内存标记限实际摘要不等的错误对象；文件只证阶段相容，不认证编辑。根中步骤归因另见 R54-01。 |
| R53-02 · worker 剩余正索引序号 | **指定条件符合（防御性验证）。** `analysis-attempt-ledger.mjs:260–341` 的同一 fold 按 worker 而非 Host 的最后序号计余量；64 留给零索引截断标记。新增合规 distinct 要占用序号；无拒序时另一个越 grant 的新高位不能复用该序号。拒序可抬 `h` 不增 `n`。`unit/predicates` 核耗尽、尚余一位、拒序与仅 Host 封口。`compat/r52-hidden-witness` 则是真生产且另进程实读：续窗真 `n/h=2/2`、0/0，仍拒成功。未在旧读端重放，也没有为此制作完整矛盾账。 |
| R53-03 · 同一 claim 的 V05 与 N03 | **指定的失败文件检查符合（防御性验证）。** `green/reported-claims` 实际首报为 `s0.c1` 的 N03、`s0.c2` 的 V05＋N01，非同槽矛盾；真写 `initial` partial 1/1，有比较和独立业务读回。隔离谓词检查了同槽互斥，`w2-failure-evidence.mjs:572–612` 在截断／续授前对已绑定报告调用它。该文件的独立读验只证明合法组合可读；不证明反例曾整份实读，也不证明 Result3 事务／历史入口已采用该条件（R54-03）。 |
| R53-04 · 选回首笔也要核续授 | **指定的选中分路符合（防御性验证）。** `green/ordinary-fallback` 续笔未通知的普通 `MODEL_NETWORK_ERROR`，选回首笔，实写 1/1，有比较与独立业务读回；首笔已结 2 请求／1 工具／100 tokens／配置 $0.0001，续笔仍预留 2 请求／15 工具／65,436 tokens／$0.0999。与 `green/source-stable` 的 `repair_accepted` 对照，两案真实 raw/body 都是 `[5612,5984]`。读端先绑定选中的 attempt、报告及 Result3，再对两笔使用首报受保护模型槽；原例给定 raw 5,612 B，body 至少 5,978 B，两请求至少 16,052 tokens，实际 16,064。隔离断言用两份真实投影检查结构下界，非完整不足额文件的实读。未借用人工、继承、目标新值或无 Result 的槽。 |

四个新场景各有生产与独立文件进程，另有 3/3 隔离断言；原 35 s/测试、170 s/案，四个新案最长 13.056 s。四次正读均只承认可读失败。`provider_live` scope 拒为 `B09_EVAL_SCOPE_INVALID`；`source-changed` 的同字节孤根缺附件拒为 `B09_EVAL_ARTIFACT_REQUIRED`，两者均无 `failureReadback`。**这不是 R53-02～04 的完整矛盾材料拒收。** 测试对真实 Service、编排器和事务作委托观察，模型、通知、费用和 worker 标记仍是离线合成输入，不是实际 SDK 调用或 OS 退出证明。

### R54 发现：五项产品／证据契约问题，一项交接归类问题

下称 `host/` 为 `services/host/src/analysis/`，`w2` 为 `tools/analysis/w2-failure-evidence.mjs`。`w2:1115–1135` 先预检再写根；`tools/verify-b09.mjs:249–263` 只在文件读验返回后才附 `failureReadback`。以下没有新制样、重放、故障注入或库修改。

1. **R54-01 · P2｜真实 Host 拒绝在根的步骤摘要里仍被归为模型失败。已有原件。** `w2:81–86,253–263,1095–1100`；[源复查失败根](../../../artifacts/B09/B09-FIX-2/20261124T125000Z-r53-bounded/green/source-changed/evidence/report.json) 第 93–100 行。`operation.cause` 正确，模型两笔都是 `completed/known`，Result3 已交回，失败的是 Service 的源复查。根却写死 `steps.result={state:'failed',reason:'model_failed'}`，读端还要求这个固定值。`compat/r52-projection-refused` 和 `compat/r49-repair-rollback` 也以同一句摘要指称不同的 Host 拒绝。**影响：**只读步骤的消费者会把不应归给模型的失败记在模型名下；这不否定真实 0/0 或失败账可读。**最小修复：**让写、读共用步骤原因的归类，区分有依据的模型失败、Host 拒绝和现有证据无法细分的未发布；不得只按同名错误码猜阶段。保留比较／读回未到达，不改变结算。若需变更冻结契约，先另行提请。
2. **R54-02 · P2｜二次取源若发现论文已移入回收站，拒绝发生在摘要比较之前，可能仍无失败根。静态。** `services/host/src/library/library-service.ts:247–261`、`host/source.ts:5–16`、`host/service.ts:167–197`、`host/attempt-ledger.ts:291–322`、`tools/analysis/collect-contract-evaluation.mjs:220–222,486–496`、`w2:745–810`。条件是已选合法修复、活动检查尚能通过，但在既有分析快照与 Service 复查之间，同一自有论文经正常 Host 操作成为逻辑删除状态。此时 `snapshotAnalysisSource` 自身抛 `PAPER_DELETED`，不会到达摘要不等时的标记；collector 将其归为 `ANALYSIS_MODEL_FAILED`。末笔已结且无逐笔失败，未进结果事务，当前预检没有相应可达的 Host 来源。**影响：**该拒绝可能既失去原归属又封不出失败根；它不是 R53-01 已测人工分类变更的回退。**最小修复：**在 Service 二次取源的所有者处区分「所指源已不可用」与「已取源、摘要不等」，只传本次调用的有界事实，按可达阶段核验；保留删除保护及原事务顺序，不为出根读取已删除内容，不泛收任意存储异常。
3. **R54-03 · P2｜同槽引文必要条件只进了 Eval3，未进显式 Result3 写入／历史共用入口。静态。** `host/validation-report.ts:145–246,403–417`、`host/result-v2.ts:288–308,465–515,673–739`；`services/host/src/storage/database.ts:88–107,833–889,960–1000,1238–1259` 对照 `w2:577–583`。选中 `initial` partial 或 `fallback_previous` 时，Result3 自带所选报告，可以直接核验同一 claim 的 V05 是否与须有引文的数字规则冲突。但其结构检查只用 `snapshotValidationReport`；带源复验检查保留的模型项，只核被拒槽的 Host 占位，不会补上这项报告内约束。**影响：**同一个已绑定的所选报告在失败文件与显式事务／历史入口的语义判定不同。未观察到实际写入矛盾数据。**最小修复：**在 W2 的 Result3 共用结构入口也调用同一报告谓词；无需向库保存被拒原文，不改旧 Result2、SQL 或历史重建规则。
4. **R54-04 · P2｜无引文 claim 的数字拒因还有顺序上的必要条件。静态。** `host/validation-report.ts:189–246,403–417,680–701,721–747`、`packages/contracts/src/analysis-contract.mjs:592–600`、`w2:572–612`。V05 证明该槽无引文；生产端按数组顺序遍历，每个已经走到的 number 都恰有一次 N01。因而只要报告已经留到该槽较后的 number，较早各项的 N01 必在保留前缀。64 条上限只停止后续追加，不会删去中间一项。共用快照核次序和重复，新谓词核「已列出的数字错误只能是 N01」，两者都没核这段必有的前缀。**影响：**内容缺少必有拒因的报告仍可能被当成可读失败并参与修复判定；`green/reported-claims` 只证明首个 number 的合法例。**最小修复：**从同槽 V05 与最后实际留存的 number 位置校验已遍历前缀；不推断最后留存位置之后的项数，不给未验后缀补判。
5. **R54-05 · P2｜被拒槽的 V02 本身也证明至少有一条引文，续授下界没有计入。静态。** `host/validation-report.ts:421–446,721–730`、`host/repair-feedback.ts:95–145,201–227,295–331`、`host/result-v2.ts:159–197`、`w2:608–627,862–874`。同冻 `compat/no-heading-match` 的真实首报在 `s0.c1` 有 V02，随后合法回退、写 1/1。V02 只能在遍历已经存在的 evidence 条目时产生；不需要知道 quote 或 blockId 的值，就能证明首笔序列化结构中至少有一个双字段引文对象。现在 `fixtureReportCandidateStructure` 跳过无 `numberIndex` 的 issue，`quoteSlots` 仅由 N03 填充；此槽又不在首报 `acceptedItems`，绑定回退 Result3 也只看得到占位。于是下界仍允许按空数组计，至少少计一个对象的结构及 **8 个必转义的双引号**。**影响：**在余额接近两请求预留下界时，读端的必要检查可能认可 Host 不可能授出的续笔；没有证据表明本例实际超额。**最小修复：**把生产规则已经证明的最少引文数纳入同一个 raw／外层转义下界；仍区分「至少有一条坏引文」与「无引文、有合法理由」，不读原引文、不由事后消费推算预留。
6. **R54-06 · P2（交接证据）｜31 是带附件的报告文件数，不是 31 个生产真根；历史负例分支在新冻运行过。已有原件。** [轮次 §87](../rounds/B09-FIX-2.md#L970) 第 974 行、`docs/harness/rounds/B09-FIX-2-current.md:5`、`D/R53-review-handoff.md:31` 对照 `D/freeze.py:114–125`：枚举 `report.json` 时只排除了孤根目录。`D/compat/r47-encoding/case.json` 实际选择旧 `R47 07-boundaries`；其源码 `artifacts/B09/B09-FIX-2/20261123T041619Z-r47-bounded/pairs.test.mjs:255–294` 的负例在同一生产测试进程内也调用了文件 verifier。[同冻观察](../../../artifacts/B09/B09-FIX-2/20261124T125000Z-r53-bounded/compat/r47-encoding/evidence/07-boundaries/R47-observation.json) 分别记生产原根的读回和负例 `B09_EVAL_USAGE_INVALID`、无 `failureReadback`。复核组成为 **30 个生产根／416 份附件绑定＋1 个 R47 负例副本／18 份绑定＝31／434**；另有一份未改字节的缺附件孤根不在 31 内。**影响：**「31 个真根」「未重放历史反证」不能按字面用于验收。该次是已知 R47 负例在**新**读端的拒收，不是拿旧字节跑旧读端，不是 R53-02～04 的 RED，也不占那 8 次另进程正读。**最小修复：**原实现会话在下一次登记中按生产根、反例副本、缺附件副本分别列数及验证位置，明确哪些旧断言在新冻执行；保留已封原件和全部原摘要，不回写或删除它们。

### R29 九项：只用本冻能支持的范围作判定

| 项 | 判定与证据边界 |
|---|---|
| 01 授予／派发 | **派发控制符合；本冻「已授未调」的 Eval3 文件读回缺证。** `compat/{dispatch,grant-equality,grant-before}` 保留等号不调、E−1 可调及原 grant，产物为时钟诊断而非失败根；`r46-equality` 的真根是授权前空账。30 个生产根中无含 `uninvoked` 窗的账，不能以空账或旧冻已授未调文件代证。 |
| 02 见证／收据 | **指定配对符合。** `sparse-accepted` 的 `n/h=1/2` 已知结算，`sparse-refused` 的 `1/3` 被拒；`whole-window` 的续笔 `2/32` 保前笔小计及本笔全预留。结合 `rejected-order`、`trace-marker`、`r52-hidden-witness` 和 R53-02 的隔离边界，未见具名原例回退。不以 `n` 或 `h` 充收据。 |
| 03 断流／封存／发布 | **仍冲突：R54-01、02。** `ordinary-fallback` 真写 1/1；`comparison-fails` 真写 1/7 但比较未过、`readbackRef=null`；`deadline-rolls-back` 才有 0/0 回滚。`r52-projection-refused` 是交回前拒，`source-changed` 是交回后源比较拒，`r51-case-refused` 是写前协议拒，`r49-repair-rollback`、`r50-initial-rollback` 有事务失败对照。根的步骤归因及源不可用仍不能统一说明。 |
| 04 通知／财务／尾因 | **所测范围符合。** `invalid-estimate` 保 `completed/unknown` 财务拒绝，`notification-protocol` 即使消费可知也保协议拒绝，`r52-inner-auth` 是实际内层码，`ordinary-fallback` 是未通知普通断流。本冻具名样本不是旧通知竞争／缺 usage 矩阵全跑。 |
| 05 全额预留 | **所测有 cap 路径符合。** `whole-window`、`ordinary-fallback` 把首笔已知 2 请求／1 工具／100 tokens 与未结续笔全额预留分列，未以零消费结账。无 cap 的 null、缺价、显式零价不据此认证。 |
| 06 详情覆盖 | **原生 2/7 与派生无匹配 0/1 符合；完整截断配对缺本冻证据。** `storage-detail`、`no-heading-match` 各写 1/1 且独立历史一致。2/25、truncated、partial 是 §85 的自有 PDF 派生分块，非原生自然截断，更非 §87 同冻实测。 |
| 07 模型分类／人工保护 | **已有正例符合；完整模型／继承／人工反证配对缺本冻证据。** `r52-reason` 的本 Run `l0` 无引用但有理由；`source-changed` 的人工分类编辑保留。`reported-claims` 的 V05 是 claim，不是无理由模型 label；旧 Run、AI 父链、人工头／正文及继承标签的完整旧对照不能换指纹。 |
| 08 修复资格／预留 | **仍冲突：R54-03～05。** 真足额修复、真回退、`remaining-too-few-tokens` 的不足未续、`r52-same-slot` 的真实截断及 R47 负例拒收各有依据；不能补上存储入口报告相容性、必有 issue 前缀及已证引文的预留下界。 |
| N1 未续原因 | **已测分支符合；精确余一请求的已发布对照缺本冻证据。** `request-allowance-exhausted`、`remaining-too-few-tokens` 留 `repair_not_started_budget_insufficient`；`one-attempt-policy` 与 `accepted-missing-evidence` 不强加理由。耗尽不等于尚余一个，未发布账不代替带理由的业务读回。 |

**表示缺口仍单列。** `accepted-missing-evidence` 的单笔首报为 `accepted`、上下文未截断，实际选 `initial` partial、提交 1/1 并独立读回。若相应事务回滚而无 Result，首报与 `contextShape` 不总能区分未保存的缺证／parse 状态和 completed。该提交与 `r50-initial-rollback` 的已证 partial 回滚不是这种场景的一对正反实测。本审维持 `needs_evidence`，不是第七项 P2，也不泛放所有 `accepted`。

### 回归、未验范围及交回

[具名清单](../../../artifacts/B09/B09-FIX-2/20261124T125000Z-r53-bounded/regressions.json) 对应 29 组、34 个实际用例及另 8 次独立进程文件读验；包括 R52／51／50／49／47／46 的**选定**控制，非各旧套件全跑。另核邻接五文件 319/319、类型检查、重复构建输入输出一致、格式检查、267 文件有限扫描。控制端为 `D/entry.json:node.executable` 的随包 `runtime/node.exe`：`v24.22.2`／`1c331340fa6cac5e4294725959070a143fa0507195a78ad77eed7943f719aac9`，配套 npm CLI `11.6.2`。W1 两次探针的编译输入 3.606／3.556 s、整收据 3.214／3.224 s 均满足相应 10.616／11.154 s 原基准的 ≤60%；随后一次未筛选 `m1-report-admission.test.ts` **176/176、零跳过、125.040 s／原 250 s、exit 0**，核过断言名和次序。均是实现方的离线记录，不是本审运行或正式全源结果。

本片未引入三端差异、SQL 迁移、IPC、旧 Result2／cache 或凭据／网络路径改动。历史一卡的标题、发表时间、有序作者、第一署名机构及缺失显示不能由 `1/1` 或 `paperPreserved` 认证，不能用导入时间或猜测补缺。PDF 哈希／版本／parse／block／page、坐标不可靠时降级页级，人工元数据、分类、笔记与修订头的保护仍须各自的绑定证据。DOI 的逐跳公网地址校验、固定已验地址与 TLS 和用户内网备份分域；一致 SQLite 快照、GC 保护、固定对象、manifest 最后提交、新目录恢复和排除密钥均无新增整项验收。有限扫描不是完整安全审计。

按 ADR003／002，B02／B13／G-B 可用真实 Windows 开发机包报告，但包内 runtime 路径、版本及哈希，适用系统凭据真实模式、跨进程读取、仅清自建条目及单独授权仍必需。干净无预装 Node 的 Windows VM 及小范围分发到 V01/V02；macOS／Debian 延期的是原生功能验证，不是代码、契约或独审。签名及三端 Actions Release 产物仅发行阶段到期，构建不等于功能验证或发布授权。

**交回原实现会话登记 R54 `changes_requested`，只归属上述 §87 源／构建指纹。** R30／R42 同类补丁停线不解除，F06 保持暂停；FIX-2 `review`，父 B09 `blocked / needs_evidence`。按[当前必测状态](../../../artifacts/B09/B09-FIX-2/20261124T125000Z-r53-bounded/current-mandatory-status.json)，正式全源及严格 A 的 B01–B09 九叶均 `not_run`，计数／退出 null、0 正式工件，G-B／G-F／G-R 均 `not_started`。成功准入、完整 W2、S1–S7/M1、FIX-1 §50 两协议真实 SDK 终态、SDK-R、适用包／外证、F09/F11、F10 新 D2 与发行均未放行。先更正证据归类、明确生产阶段与各读端能证明的事实；新制样、执行或修订须另报隔离、额度、副作用及停止条件并获授权，不续用 §86 D1。

本审仅追加本报告；未改源码、测试、status、Gate 或冻结原件，未运行产品、测试、构建、verifier 或登记脚本，未开库、读取 PowerShell／凭据／私文、联网、执行 Git 写操作或启动后轮。

## R55 — §89 显式离线 W2：R54 六项、R29 九项与 §87 勘误独审

**结论：`changes_requested`，只审 §89 `2ca41b64…`／`2ee1f6fd…`。** R54-01、02 的两条指定 Service 拒绝已经可以按真实原因封存并另进程读回；03～05 的指定报告条件在约定的静态、隔离和合法业务对照范围内符合；06 的来源勘误成立。它们不构成完整 W2 验收。本审在同一冻结版找到 **5 项 P2，均为静态发现**：另一个可交回 Service 的首投影发生源拒绝时仍可能封不出根；Result3 与 Eval3 对截断报告的条件不同；报告的槽内拒因次数、单块源的引用关系以及修复授予前的编码下界仍有可证而未核的约束。没有新制样、整份反例实读、损库、超支或成功准入实测。

### 审查对象与字节依据

按 [ADR003](../../adr/003-development-vs-release-validation.md) → [ADR002](../../adr/002-platform-validation-and-release-builds.md)、`AGENTS.md`、[status](../status.json) 的 `rounds.B09.repairRound`、[轮次 §89](../rounds/B09-FIX-2.md#L984)、[当前交接](../rounds/B09-FIX-2-current.md) 定位。送审 phase：`section89_R54_bounded_W2_same_freeze_ready_for_independent_review`。以下 `D/` 是 [`artifacts/B09/B09-FIX-2/20261124T170000Z-r54-bounded/`](../../../artifacts/B09/B09-FIX-2/20261124T170000Z-r54-bounded/R54-review-handoff.md)。[R54](#L3925) 只审 §87，已由 [§88](../rounds/B09-FIX-2.md#L977) 登记。范围依 [FIX-2 计划](../../plans/2026-11-15-b09-fix-2.md)、[执行修订](../../plans/2026-11-18-b09-fix-2-execution-amendment.md)、[R29 跨层验收表](../../plans/2026-11-20-b09-r29-cross-layer-acceptance.md)、[ADR013 §3.3](../../adr/013-analysis-contract-and-attempt-lifecycle.md#L73) 和 [§88 限定方案](../../plans/2026-11-24-b09-r54-failure-provenance.md)（`2e4ebbf46a0b8bd8ace438f788621ea6d9927692d98478ef9b50b1627a39e69c`）；[登记收据](../../../artifacts/B09/B09-FIX-2/20261124T164258Z-r54-registration/post-registration.json) `dae2401a58e269d12a868d8e1d74d6c3ec6f9a7dc6b3dd86997ca1ded199ba0e`。用户「确认授权」给原实现会话的 §88 D1 已消费，不授本审执行权。

沿用 R44–R54 审查会话，参与过此前发现和方案审查，未参与 §89 实现、制样、运行、冻结或交接编写。宿主可见 `PI_PROVIDER=openai-codex`、`PI_MODEL=gpt-6.2-astra`、`PI_SESSION_ID=01a1fedc-845e-7745-a3da-524e7126effb`；如实记录可见标识，非后台身份认证。未切模型、创建会话或委派 Agent。

- 实见 `main`，HEAD `419323634caa5a0141882bf9567b378fd05209ee`，对本地 `origin/main` 落后 0／领先 1；index 空，工作树非干净。29 项排敏 tracked `git diff HEAD --binary`（禁 ext-diff/textconv）：**1,673,073 B／`c915951118222feac37d5cbc168330ac1a8bb6d95d97fd49b0b09c19c3dbc424`**；`diff --check` 无输出。除登记文档 `2f13e540416258969f939179e8e4694d1313ffdf40c358fe8c1b68347cbdfe91`。359 个未跟踪路径中核 358 个非敏感文件，追加前映射 `50ebdfa6a4dc22d4852d0a4c78e88785398c8fa05040de6309e7c2c160af6055`，除本报告 `68697f134671025d8a272974e0ddcd1ef4ebfc2495bcdc956159cdcb5246980a`；R1–R54 原前缀 **1,044,790 B、3,991 行／`85d5e41bf7c7f0f162d700c829fc0320893b2673a86b0c6a3859280e3070811a`**。
- [入场](../../../artifacts/B09/B09-FIX-2/20261124T170000Z-r54-bounded/entry.json) `c4d31f04253ca221e24ea335f17d85e881e7c1bf4d6e584e29eea13beb718049`。以 `before/` 与现场六源重建[阶段 diff](../../../artifacts/B09/B09-FIX-2/20261124T170000Z-r54-bounded/R54-W2-source.diff)：**15,505 B／`089551d794cb497e7addf4a70efcd38cf464deddaa55ea8ef704d2cffdfe437a`**。相对 §87 改了 `services/host/src/analysis/{attempt-ledger,result-v2,service,validation-report}.ts` 和 `tools/analysis/{collect-contract-evaluation,w2-failure-evidence}.mjs`，均为未跟踪产品源，无增删。入场至冻结，未跟踪映射中除此六源只有 rounds 及 current 两文改变。`attempt-ledger` 提取自然抛错时 Host 首因优先级，Service 在原二次取源处标记拒绝，collector 保留该原因；只在 W2 新增步骤归类和报告检查，未改实际提示编码、授予额度、SQL、持久结构或旧 Result2。
- 逐字节核 **298 源／1,655 编译输入／160 输出**。source `2ca41b644b516e4f53c4bcb594950c8fb44e9413d4ec1d3be02c995822f13fca`，build receipt `2ee1f6fdc83c3fc584cb1e32fe728709a7b4cfc0f5a7102888116a8966e0900b`。[冻结指纹](../../../artifacts/B09/B09-FIX-2/20261124T170000Z-r54-bounded/review-fingerprints.json) `332f0561de02bc44261908f69cb173e27d09454af56d6718fe50776a84352704`、[验证索引](../../../artifacts/B09/B09-FIX-2/20261124T170000Z-r54-bounded/validation-summary.json) `56220eabf2ab082d6a467576f51918bd9ef11c53cc70d9e388136290b574798b`、交接正文 `3c000dda4d6911c1704091326464ffa2347038e1baabb230f9b2d1c1daf941b3`。核 §72/74/77/79/81/83/85/87/89 索引分别 1,369/1,753/2,169/2,561/3,200/3,696/4,257/885/**930** 项；前八冻是历史原件，不是 §89 回归。

### R54 六项的判定：先看运行发生了什么，再看文件能证明什么

以下运行均为**实现方已保存的命令和观察**。65 份 `command.json`：62 次 exit 0、3 次 exit 1。三次非零全部绑定 §87 源／构建：`red/source-changed` 真拒、写成根却写错步骤；`red/source-deleted` 真拒、操作码却为 `ANALYSIS_MODEL_FAILED`，预检 `B09_EVAL_LEDGER_INVALID`、无根。**只有这两案是旧冻业务 RED。** 第三条是 `red-unit/predicates`：一个静态接线、两个隔离条件，共 3 个失败断言，不是三份完整文件错收。不要和 §85 上 R53-01 的一个业务 RED 混计。

| 原项 | §89 判定与证据边界（路径相对 `D/`） |
|---|---|
| R54-01 · 步骤归因 | **指定原例符合。** `green/source-changed` 两笔 `completed/known`，编排交回 `repair_accepted`；实际人工分类变更后，Service 二次取源成功但摘要不同，真 `ANALYSIS_INPUT_CHANGED`。根 `b9172818bb5c7be97540c90d6d3f8c63503ee7c7324e4dd5aa56327fc7bf5d09` 写／读同为 `failed/host_rejected`。`green/inner-failure` 是一次实调、未通知普通 `MODEL_NETWORK_ERROR`，无 Result，根为 `model_failed`；`r52-inner-auth` 的批次同名码来自内层。`sparse-accepted` 等未发布账为 `not_published`；`r52-projection-refused`、`r49-repair-rollback` 则是不同的 Host 拒绝。`w2-failure-evidence.mjs:539–556,740–841,959–965` 用整窗胜者及后续阶段判定，不用一个打印码分配责任。 |
| R54-02 · 二次取源发现逻辑删除 | **指定原例符合。** `green/source-deleted` 也是两次实调、已选修复，现有 `LibraryService.deletePaper` 在自有库留下一次用户事务；Service 在摘要比较**之前**由二次取源抛 `PAPER_DELETED`。`service.ts:25–36,183–205` 用实际错误对象的有限标记，collector 取该值，普通逐笔原因目录不吸收任意删除码。根 `834318392d683623421cfbb6019a3cbc542901b7b9b8c21726ef57668049f38c` 可另进程读。变更、删除两案均已结 **4 请求／2 工具／200 tokens／配置 $0.0002**、零预留；结果 writer 0，两独立进程核同库身份，增量 **0 Run／0 AI**，相应人工修改或删除标志保留，无 Result、比较、业务读回。不是回滚，文件相容也不认证外界真的编辑／删除过。`source-stable` 同分路实写 1/1、比较通过且独立历史一致。 |
| R54-03 · 显式写入／历史与文件共用同槽检查 | **指定接线符合，属防御性验证。** `validateFixtureResultStructure` 在 `fixtureLedger` 分支调用与 Eval3 相同的 `fixtureReportHasConsistentClaimEvidence`；`putFixtureAnalysisResult`、`readOwnedFixtureAnalysisHistory` 均会经过它。`green/reported-prefix` 是合法 `initial` partial，`green/ordinary-fallback` 是合法 `fallback_previous`，各真写 1/1，有比较与独立历史。AST 断言＋隔离检查不等于向库或文件输入过完整矛盾材料。其余报告谓词并未因此都接入，见 R55-02。 |
| R54-04 · V05 下已留存的数值前缀 | **指定前缀符合。** `validation-report.ts:404–422` 从各自 claim 的 0 位起按序核 N01，不推断最后留存位置以后的数值。`reported-prefix` 首报 `s0.c2` 真留 V05、N01[0]、N01[1]；另一槽 `s0.c1` 可同时有 N03。隔离断言核空前缀、连续、跳项及跨槽。`r52-same-slot` 是 64 条后的真实可追加截断、0/0，不是矛盾截断的实读。§88 方案另列的 W2 `fatal` 对照缺同冻生产根，见下。 |
| R54-05 · 单条 V02 的必要引文结构 | **指定单条下界符合。** `compat/no-heading-match` 的完整首报在被拒 `s0.c1` 有一个 V02；是正常回退、写 1/1，与空引文有理由不同。`fixtureReportCandidateStructure` 给该槽至少一条引用，既有 raw／外层 JSON 下界均用到；隔离断言核外层至少多 8 个必转义引号。真实足额和不足未续分别有对照。不是临界不足额文件的实读，不等于所有规则已推出足够的下界（R55-05）。 |
| R54-06 · 证据来源 | **§87 行政勘误符合，原件未改。** [勘误](../../../artifacts/B09/B09-FIX-2/20261124T164258Z-r54-registration/section87-evidence-correction.md) `5ec740d64f13a4b68ad966f4bed8f173afb4d768983125edecea37068d961673`：31 份带附件报告／434 绑定＝**30 生产根／416＋1 个 R47 拒收副本／18**；另有同字节缺附件孤根不在 31 内。旧 R47 负例在 §87 的新读端、同一生产测试进程拒 `B09_EVAL_USAGE_INVALID`、无 `failureReadback`；不是另 8 次进程正读，也不是 R53-02～04 的旧版 RED。§89 [来源清单](../../../artifacts/B09/B09-FIX-2/20261124T170000Z-r54-bounded/report-provenance.json) `7073ea4ab30d3427c3b2c09898be16a2a1c09d4f5be4af0be660022e96a33430`：按命令指纹、案收据、生产观察的根 SHA 和实际附件核得 **6／91 新场景＋27／347 兼容案＝33／438 新冻生产根**，另 **1／16 旧冻业务 RED 生产根**；旧冻删除案无根。另 8 份时钟诊断，无 §89 带附件拒收副本或缺附件孤根。 |

**R53 原例没有被换指纹。** 01 的实际源比较与未变对照见上；02 的 worker 最后序号与合规 distinct 索引约束仍在同一 fold，`r52-hidden-witness` 合法续窗 `n/h=2/2` 有本冻实读，旧冻序号隔离套件未整套重跑。03 的同槽 V05 与须有同块引文的数值规则相斥，有同冻隔离和跨槽正例。04 两笔回退和修复分路都先绑定首报再核受保护模型槽结构；`ordinary-fallback` 与 `source-stable` 的实际 raw/body 均为 `[5612,5984]`。前者首笔已结 2 请求／1 工具／100 tokens／配置 $0.0001，未通知的续笔仍全额预留 2／15／65,436／$0.0999；不拿选中的首笔、事后消费或占位替代续授权。四项不外推为完整 W2。

### R55 发现（以下均为静态，不是在 §89 跑出的 RED）

下称 `host/` 为 `services/host/src/analysis/`，`w2` 为 `tools/analysis/w2-failure-evidence.mjs`。只说明条件、影响与最小处置，没有制作、重放或提供完整矛盾材料。

1. **R55-01 · P2｜单笔 `accepted` 仍能交回合法 `initial` partial，但随后真实源复查拒绝可能封不出根。** `host/orchestrator-v2.ts:586–609,707–725`、`host/service.ts:183–205`、`host/result-v2.ts:129–145`、`tools/analysis/collect-contract-evaluation.mjs:488–499`、`w2:699–713,729–731,778–783,806–818`。本冻 `compat/accepted-missing-evidence` 的首报确为 `accepted`、`contextShape=[2,7,false]`，因缺证而交回 `initial` partial，实际提交 1/1。**若这个合法分路在交回之后、事务之前发生 R54 已证明可发生的人工变更或逻辑删除**，Service 仍会标记真实拒绝。但无 Result 时预检只从首报 `partial` 或上下文截断推 `initialPartial`；此处为 `null`、投影为 `partial_unproven`，`sourceRecheckFailure` 却必须 `canProject`（`eligible`）。绑定标记也不能让这一分支封根。**影响：**给定这组条件，拒写本身正确，丢的是已结账的真实失败根。**最小处置：**分开写端能证的「Result3 已交回并在二次取源真拒」与读端能证的阶段相容性；若现有文件不能表达所需强度，明列缺口，另提最小非正文绑定，不放行任意 `accepted` 自称已投影／已提交。这不是事务回滚；两段生产来源分别有证，这个组合没有实测。
2. **R55-02 · P2｜同一份选中报告，在 Result3 写入／历史与 Eval3 上的截断检查仍不同。** `host/validation-report.ts:503–519,689–710`、`host/result-v2.ts:294–318,465–516,675–696`、`services/host/src/storage/database.ts:88–106,833–889,960–999` 对照 `w2:582–590`。实际截断是生产端尝试**再追加**一条 issue 时才发生。Eval3 用 `fixtureTruncationCanAppend` 检查留存到第 64 条时，首个未完成槽还能不能产生下一条；Result3 新接入的是 V05 同槽谓词，未接入这个已有条件。选中一个有合格项但截断的 `initial` partial 时，带源复验检查保留的模型项，未验槽的占位不会复原其拒因遍历。**影响：**Eval3 能从选中报告自身判为不可能的截断，在显式事务／历史缺同一道检查。**最小修复：**在 W2 验证已绑定报告的共用入口同时调用两个必要条件；保合法截断和旧 Result2，不存被拒内容。`r52-same-slot` 是真实可截断的**续报**，没有对应的错误首投影落库实测。
3. **R55-03 · P2｜同槽拒因的次数仍可超过生产遍历次数。** `host/validation-report.ts:61–84,189–245,404–422,724–748`，`packages/contracts/schema/analysis-candidate-v2.schema.json:134–141,823–830`。每个 claim 的 V05 只有一次检查；V02 是逐条 evidence 检查，一条最多追加一次，数组上限 8。读端允许相同槽和相同排序值，只给带 `numberIndex` 的规则查重复；两遍 V05 扫描也没有拒绝同槽第二个 V05。总数 ≤64 不等于每槽次数可达。**影响：**Eval3 的报告绑定和 Result3 的所选报告检查都可能把不可能的前缀当有效；重复原因还会改变反馈尺寸或截断位置。**最小修复：**按生产规则及 owning slot／字段核发出次数：单次检查至多一次，逐引文规则受 schema 数量限制。保留多条真实坏引文，不对截掉的后缀作判断。
4. **R55-04 · P2｜有且仅有一个所属块时，报告已证明的引用关系没有进入同槽判定。** `host/validation-report.ts:404–422,649–674,730–755`、`packages/contracts/src/analysis-contract.mjs:592–599`、`host/context-builder.ts:307–342`、`host/result-v2.ts:304–327,675–707`、`w2:398–428,582–590`。全局所有权检查先于局部拒因；N01 是该 number 在本 claim 找不到**同块**引用，不是引用文本校验失败。若绑定的 **`T=indexTotal=1`**，V02 已证明该 claim 至少有一条所属引用，任一已通过所有权检查的 number 只能指向同一个块，因此同槽不能再由这条路径产生 N01。当前谓词只用 V05 来约束数值规则，没有使用已经绑定的 `T`。**影响：**被拒槽或无 Result 的报告可能保留互不相容的失败事实，后续检查占位或引用文本不能补证。**最小修复：**只在唯一所属块和该槽非空引用均可证时共享此必要检查，用总块数而非选入提示的块数；不还原 ID、引文或正文。`no-heading-match` 恰是 `S/T=0/1` 且有一个 V02 的合法对照，**它没有 N01**，不是本问题实测。
5. **R55-05 · P2｜单条 V02 已计入；多条引文及数值拒因已证明的编码结构仍少计。** `host/validation-report.ts:428–455,735–753`、`packages/contracts/src/analysis-contract.mjs:592–621`、`host/repair-feedback.ts:95–145,201–227,293–331`、`w2:616–633,884–899`。完整可修首报的同槽两条 V02 来自两次逐项检查，即至少两个引用对象，不是对同一项重报；`quoteSlots` 只留布尔值，编码器至多放一个。即使不含 V02，N02／N04 都已越过「无同块引用」的提前返回，N04 还证明该位置 `condition` 非 null；N05 的原义是各有匹配支持但没有一条同时支持，至少需两条匹配引用且 unit、condition 均非 null。目前只有 N03 给出引用和 unit 结构。**影响：**首报被拒槽没有受保护 Result 正文可补，raw／外层转义的必要界可比生产编码已知的最低值还低；临界余额可能被读为足以续授。该冻没有超额消费或临界账错收实测。**最小修复：**按槽计算已证明的最小引文条数、按 number 位置计算必为字符串的字段，供两种编码下界共同使用；能共用一条引文的不同规则取必要最大值，不盲加、不恢复值或倒用实际消费。与 R55-03 不同：这里讨论数量**合法**的报告如何估计事前授予，不是判报告非法。

### R29 九项及明确缺证

| 项 | §89 独审判定 |
|---|---|
| 01 授予／派发 | **具名对照符合，§87 的已授未调实读缺口已补。** `uninvoked-equality` 真授一笔、等号零调用，保 4 请求／16 工具／65,536 tokens／$0.1；`uninvoked-cancelled` 真授两笔只调首笔，保首笔小计与续笔原预留。两案未调窗口无事件、phase、收据，0/0，均另进程读 Eval3；`r46-equality` 是授予前空账。续笔等号与 E−1 的时钟诊断仍不充同场景文件实读。 |
| 02 见证／收据 | **具名对照符合。** `sparse-accepted` 的 `n/h=1/2` 已结，`sparse-refused` 的 `1/3` 拒结；`whole-window` 的续窗 `2/32` 保前笔小计和本笔预留，结合 `rejected-order`、`trace-marker` 与合法隐藏见证。见证既不自证调用次数，也不是发票；没有把旧矩阵整套换指纹。 |
| 03 首因／失败根／发布 | **所列实际分路符合，整体仍冲突（R55-01）。** 普通断流真回退写 1/1；`comparison-fails` 真写 1/7 但比较未过、`readbackRef=null`；`deadline-rolls-back` 才是真回滚 0/0。交回前投影拒、交回后两种源拒、案级协议拒、`r49-repair-rollback` 双笔及 `r50-initial-rollback` 单笔事务失败各自有依据，不能互换。 |
| 04 通知／财务／尾因 | **所测范围符合。** `invalid-estimate` 财务拒、`notification-protocol` 已知消费仍协议拒、`r52-inner-auth` 自然内层码、`inner-failure` 及普通回退保各自原因；非所有通知竞争或缺 usage 分支的同冻实跑。 |
| 05 预留 | **有 cap 的已测分支符合。** `whole-window` 与 `ordinary-fallback` 将已结小计和未结整笔预留分开。无 cap 的 null、缺价和显式零价完整配对未获本冻新增实证。 |
| 06 详情覆盖 | **原生 D1 2/7、派生无匹配 0/1 符合；完整截断配对缺证。** `storage-detail`、`no-heading-match` 各实写 1/1，有比较和独立历史。旧冻 2/25 是同自有 PDF 的派生分块，非 §89 实测或原生自然截断。报告的 64 条拒因截断不是 parse／上下文截断。 |
| 07 模型分类／人工保护 | **已测正例符合；完整配对缺证。** `r52-reason` 是本 Run 无引文但有理由的模型分类；`source-changed` 的人工 subject 修改留存。`reported-prefix` 的 V05 属 claim 非 label。无理由模型、继承、人工及旧 Run、AI 父链和人工头／正文的全配对没有本冻证据。 |
| 08 修复资格／续授 | **仍冲突（R55-02～05）。** 真足额修复、合法回退、`remaining-too-few-tokens` 只调一次和真截断有证；报告在三个入口的可达性、它能证明的引用结构与事前预留下界仍不一致。失败文件可读不等于 Host 已经授予任何新额度。 |
| N1 未续原因 | **已测分支符合；精确余一请求且已发布缺证。** 请求耗尽及余 token 不足各留 `repair_not_started_budget_insufficient`；一笔政策和 `accepted-missing-evidence` 不强加原因。用剩零、无根或未发布账不能补这个已发布对照。 |

**另列两项，不加作新的产品 P2。** ① 无 Result 的部分单笔 `accepted`／`initial` partial **事务回滚**仍 `needs_evidence`；已提交的缺证 partial 和有已证 partial 首报的 `r50-initial-rollback` 不能互相代证。R55-01 讨论的是进入事务**前**的真实源拒绝。② §88 方案 R54-04 要求保留同冻可真截断与 `fatal` 对照。33 个新冻生产根共有 34 份逐笔验证报告（10 `accepted`、24 `partial`、0 `fatal`）。`r52-same-slot` 是前者，不是后者；旧冻 `fatal/R01`、邻接或 W1 的 fatal-global 防御断言都不能当作本冻有绑定的 W2 生产失败根。这一项 **`needs_evidence`**，不是发现了一份错误落库的 fatal 报告。

### 回归真实性、平台范围与交回

六个新的 Host／collector 场景均有生产命令和对未改生产根的另进程实读，另有一静态、两隔离断言通过；单测试原限 35 s，生产与读验合计原限 170 s，六案最长 17.727 s。六份 `file-observation` 均是 `B09_EVAL_CASE_INCOMPLETE`＋`failureReadback`，`contractAdmission=false`、`providerLiveAdmission=false`；另试 `provider_live` 范围均拒且无 `failureReadback`。此处「文件实读」与有 `readbackRef` 的独立业务历史读回是两件事。[具名回归](../../../artifacts/B09/B09-FIX-2/20261124T170000Z-r54-bounded/regressions.json) 30 组、实际 35 个用例，另 10 次独立进程文件正读；不含旧 R47 `07-boundaries` 或带矛盾文件的续笔等号分支。保存的独占 SQLite 观察只用于该案；本审未开库。合成模型、ACK、`workerExited` 和配置单价均不认证真实 SDK/OS 终态、提供方账单或科学正确性。

邻接五文件 319/319；类型、双构建输入输出相同、格式、267 文件有限扫描有原件。控制端为 `D/entry.json:node.executable` 指向的包内 `runtime/node.exe`，`v24.22.2`／`1c331340fa6cac5e4294725959070a143fa0507195a78ad77eed7943f719aac9`，匹配 npm CLI 11.6.2。W1 两次独立探针的编译输入 **4.493／3.787 s**、整收据 **3.913／3.335 s**，均 ≤ 对应原基准 10.616／11.154 s 的 60%；随后一次未筛选 `m1-report-admission.test.ts` **176/176、零跳过、129.870 s／原 250 s、exit 0**，断言名和顺序匹配。均非本审复测，不代正式全源或严格 A。

六源差异未改变三端适配、存储迁移、IPC、真实凭据或网络路径。历史一卡四字段（标题、发表时间、有序作者、第一署名机构）要实显或明示缺失；不以导入时间／猜测补缺。PDF 哈希／版本／parse／block／page 与不可靠坐标时的页级降级，人工元数据、分类、笔记和修订头保护，各需自己的绑定证据；行差与 `paperPreserved` 不能认证全部。DOI 的逐跳公网地址验证、固定已验地址与 TLS 不与用户内网备份混域；一致 SQLite 快照、GC 保护、固定对象、manifest 最后提交、恢复到新目录及不带密钥，未获本冻整项新验收。有限扫描不是完整安全审计。

按 ADR003／002，B02/B13/G-B 可用真实 Windows 开发机包报告；包内 runtime 路径／版本／哈希，适用系统凭据真实模式、跨进程读取、仅清自建条目与单独授权仍必需。干净无预装 Node 的 Windows VM 和小范围分发到 V01/V02；macOS／Debian 延期原生实测，不免代码、契约或独审。签名条件及三端 Actions Release 产物只在发行阶段到期；双构建不等于功能验证，更不授权分发。

**交回原实现会话登记 R55 `changes_requested`，只归属本节 §89 的源／构建指纹。** R30/R42 停线不解除，F06 `pending`／暂停，SDK-R 和 F10 `blocked`；FIX-2 `review`，父 B09 `blocked / needs_evidence`。按[同冻必测状态](../../../artifacts/B09/B09-FIX-2/20261124T170000Z-r54-bounded/current-mandatory-status.json)，正式全源及严格 A 的 B01–B09 九叶 `not_run`、计数／退出 null、0 正式工件，G-B/G-F/G-R 均 `not_started`。完整 W2、S1–S7/M1、FIX-1 §50 两协议锁定真实 SDK 终态、SDK-R、适用随包／外证、F09/F11、F10 新 D2 和发行均未放行。后续先明确各阶段所有者、可用事实和缺证；需要制样、修订、执行或扩界时，须另报范围、隔离、额度、副作用和停止条件并获授权。

本审仅追加本报告，保留历史原字节；未改源码、测试、status、Gate 或冻结原件，不运行项目、测试、构建、verifier 或登记脚本，不读／散列 PowerShell、凭据、私文或库原件，不联网、不执行 Git 写操作。

## R56 — §91 显式离线 W2：R55 五项、R54 对照与 R29 九项独审

**结论：`changes_requested`，只适用 §91 `33ae3efe…`／`f2f8441c…`。** R55-01 的两种单笔源拒绝现在都有生产根及另进程实读；R55-02～05 的指定接线、次数、显式单块冲突和编码结构在约定范围内符合。R54-04 缺的同冻 `fatal/R01` 生产与实读已补。本冻仍有 **7 项静态 P2**，其中一项能直接对照本冻隔离断言所用的标签组合。这不是七个业务 RED，也不表示七项均由本次四源改动引入。R29-03、08 仍冲突；成功准入不开放。

### 审查对象与字节依据

按 [ADR003](../../adr/003-development-vs-release-validation.md) → [ADR002](../../adr/002-platform-validation-and-release-builds.md)、`AGENTS.md`、[status](../status.json) 的 `rounds.B09.repairRound`、[§91](../rounds/B09-FIX-2.md#L999) 和 [current](../rounds/B09-FIX-2-current.md) 定位。送审 phase 为 `section91_R55_bounded_W2_same_freeze_ready_for_independent_review`。以下 `D/` 指[本冻交接目录](../../../artifacts/B09/B09-FIX-2/20261125T052332Z-r55-bounded/R55-review-handoff.md)。[R55](#L3993) 审的是 §89，已由 [§90](../rounds/B09-FIX-2.md#L992) 登记。适用 [FIX-2 计划](../../plans/2026-11-15-b09-fix-2.md)、[执行修订](../../plans/2026-11-18-b09-fix-2-execution-amendment.md)、[R29 验收表](../../plans/2026-11-20-b09-r29-cross-layer-acceptance.md)、[ADR013 §3.3](../../adr/013-analysis-contract-and-attempt-lifecycle.md#L73) 和 [§90 限定方案](../../plans/2026-11-25-b09-r55-report-reachability.md)（`3fb0339b020ca345a50e66ed8895be17f832cd415ce418e8a4933da7ec6e66f5`）。[登记收据](../../../artifacts/B09/B09-FIX-2/20261125T010911Z-r55-registration/post-registration.json) `72278a6a4f70fe2c65e02545b06af4e79150f1945e219669a953f1d01246c110`。用户「上一条是操作失误。我授权执行。」给原实现会话；「重试执行」只续该片，§91 封存后已消费。

沿用 R44–R55 审查会话，参与过此前发现及方案审查，未参与 §91 实现、制样、运行、冻结或交接编写。宿主 shell 可见 `PI_PROVIDER=openai-codex`、`PI_MODEL=gpt-6.2-astra`、`PI_SESSION_ID=01a1fedc-845e-7745-a3da-524e7126effb`；可见标识不是后台身份认证。未切模型、新建会话或委派。

- 实际 `main`、HEAD `419323634caa5a0141882bf9567b378fd05209ee`，对本地 `origin/main` 落后 0／领先 1；index 空，工作树非干净。29 项排敏 tracked `git diff HEAD --binary`（禁 ext-diff/textconv）**1,679,591 B／`2b7f9c6bce1b1d67945cb17acb761f55cc4015ae0ca4b46e140ad65b893557cb`**，`diff --check` 无输出；除登记文档 `2f13e540416258969f939179e8e4694d1313ffdf40c358fe8c1b68347cbdfe91`。360 个未跟踪路径中核 359 个非敏感文件；追加前映射 `d0b743790bed1de9dda368c9d83111913878df2d9b754a57af5e32cb4606eb3e`，除报告 `5a219fc5ec711a7188c778b23fcbf2a973839b3c5fd42171167cdc4e43c28168`。R1–R55 前缀 **1,069,592 B、4,060 行／`672e02c81999740ba4b20d18ac720072b4b7bb0898792050b79824748ab91b6e`**。
- 核[入场](../../../artifacts/B09/B09-FIX-2/20261125T052332Z-r55-bounded/entry.json) `e960384716918c1cdcd376bd3106553cbc318334396bd93a79a2d6f878ada86a` 及 `before/`。相对 §89 无源增删，恰改四个未跟踪产品源：`services/host/src/analysis/{validation-report,result-v2,repair-feedback}.ts`、`tools/analysis/w2-failure-evidence.mjs`。由物理前像重建[阶段补丁](../../../artifacts/B09/B09-FIX-2/20261125T052332Z-r55-bounded/R55-W2-source.diff) **11,876 B／`2be641f0fe31ca5642f2db655706f90b768acaaa852d4e273eab015d44cdce7e`**；入场至冻结的未跟踪映射除此四源仅变 rounds、current 两文。未改 Service 二次取源／提交次序、实际提示编码、grant、SQL、旧 Result2 或公开 IPC。
- 逐份核 **298 源／1,655 编译输入／160 输出**。source `33ae3efe29a3248bb4440beb5c05cbc46fe9fb1d9d10560df80dbf2ebc34d982`，`services/host/dist/build-manifest.json` `f2f8441cd82f4ca5ba54b211795c2ee95f7e887032f29ffe7429775d309cdafb`。[指纹](../../../artifacts/B09/B09-FIX-2/20261125T052332Z-r55-bounded/review-fingerprints.json) `0b82caaee3c1c6f5061bb5c87257d390f160a9cd2eab9f9a9192b88513a5f73c`，交接 `1518b9eb08dbfdfe6f25166d47679049da1b4be449c4e0475b6a48284c267cb3`，[执行索引](../../../artifacts/B09/B09-FIX-2/20261125T052332Z-r55-bounded/validation-summary.json) `125788e85c16d2813c050fbb49ff331d5025a744f7212fe0207b9aac73f7a66a`。分别核 §72/74/77/79/81/83/85/87/89 的 20,820 项历史索引原件与 §91 的 **1,138** 项；索引数不是测试数。

### R55 五项及 R54 对照

以下为**实现方已保存的运行，不是独审复测**。仅 `contract_fixture / synthetic-direct-submit-final-2`、原自造 MIT PDF、合成模型、`memory` 及独占临时 SQLite。`D/source.test.mjs` 的观察包装调用原 Orchestrator、AnalysisService 与数据库事务；用户变更／删除通过 LibraryService。分进程同库行数与有 `readbackRef` 的独立业务历史是两种证据。

| 原项 | §91 判定与证据边界（路径相对 `D/`） |
|---|---|
| R55-01 单笔交回后源拒 | **指定原例符合。** §89 `red/initial-source-{changed,deleted}` 各一笔 `completed/known`，首报 `accepted`、`contextShape=[2,7,false]`，合法 `initial` partial 已交回；Service 真拒 `ANALYSIS_INPUT_CHANGED`（取源后摘要不等）或 `PAPER_DELETED`（二次取源时、摘要比较前），旧预检均为 `B09_EVAL_LEDGER_INVALID`、无根。§91 `green/` 两同名案各 1 次实调、2 请求／1 工具／100 tokens／配置 $0.0001、零预留，各有一笔用户变动，结果 writer 0、独立增量 0 Run／0 AI，相应人工修改或删除标志保留。根分别 `97eba4e8cc4e5e07524ff94141e67da6fcc2d4648644dc6ee6869cedc2ebc3e3`、`d2f893df8bf7313db7c1a2a9f87a69d9c78d30aa872f7a173f24bd43637db41f`；写／读均 `failed/host_rejected`，无 Result、比较、业务读回。`initial-source-stable` 同路实写 1/1、比较通过、独立历史一致。写前仍须 Service 的实际拒绝标记；文件只认阶段相容，不认证用户动作或回滚。 |
| R55-02 截断三入口 | **指定接线与非 fatal 正例符合。** `result-v2.ts:374–382` 在选中 attempt 与报告绑定后，仅 `fixtureLedger` 调用 `fixtureReportIsReachable`；`w2-failure-evidence.mjs:582–609` 核每份绑定报告。`storage/database.ts:833–889,960–999` 的显式写入与历史均过 Result3 结构门，不收紧普通 `snapshotValidationReport` 或 Result2。`initial-report-truncated` 的四个 claim 合计 28 V02、36 N03；在 `l3` 真尝试追加第 65 条，首报保 64 条，`initial` partial 真写 1/1。`r52-same-slot` 则是**续报**真截断、未发布。静态接线不等于整份不可追加的报告被实际拒收。 |
| R55-03 同槽次数 | **次数原例符合。** 按槽／规则／字段计数，V02 用数组上限 8、不按 quote 值去重，逐 number 去重和 V05 连续前缀保留；有真实多引文、真实截断对照。C01 虽有两个检查位置，其同槽组合不能因此当作合法生产对照，见 R56-03。 |
| R55-04 唯一块 | **同槽已有显式引文证据的原例符合。** 用总块数 `T`，不以初选数 `S` 代替；T=1 时同槽已录 V02 或 N02～05 可排 N01。`no-heading-match` 为正常 0/1、V02 无 N01；`multiquote-repaired` 是 T=7 时同槽可有坏引文和指向另一块的 number。此前已遍历的 number 还可在没有显式引文拒因时证明有引用，见 R56-05。 |
| R55-05 两种编码下界 | **指定正向规则符合。** 多 V02 按条目；N02/03/04 至少一同块引用，N05 至少两条；N03 的 unit、N04 的 condition、N05 两字段按 number 位置合并。`multiquote-repaired` 的首报同槽两 V02、N03、N01，实量 raw/body **6,466/6,972 B**，两调、4 请求／2 工具／200 tokens／配置 $0.0002，`repair_accepted` 真写 1/1。`multiquote-insufficient` 首笔结 **62,536 tokens**、余 3,000，不发续笔，无续笔提示量，带 `repair_not_started_budget_insufficient` 的 `initial` 真写 1/1。两者有比较及独立历史；不足例不是卡在新增字节临界点的完整矛盾文件实读。 |

**R54 限定原例。** `D/r54/` 六案均在本冻生产并另进程文件实读。`source-changed`、`source-deleted` 是已选 `repair_accepted` 的**双笔**，4 请求／2 工具／200 tokens／配置 $0.0002，真源拒、writer 0、0/0；`source-stable` 写 1/1。`inner-failure` 为一次未通知的合成内层 `MODEL_NETWORK_ERROR`，`model_failed`；`ordinary-fallback` 则真回退写 1/1，首笔已结、续笔仍保 2 请求／15 工具／65,436 tokens／$0.0999。`reported-prefix` 同一 claim 的 V05 后留 N01[0,1]，另一 claim 可有 N03，合法首投影写 1/1。结合 `no-heading-match`、共享接线与隔离检查，R54-01～05 的指定结论保留；非 R53/R54 历史隔离套件全跑。

**R54-04 的同冻 fatal 补证符合，不再记为缺项。** [fatal-protected](../../../artifacts/B09/B09-FIX-2/20261125T052332Z-r55-bounded/green/fatal-protected/evidence/file-observation.json) 的次候选改变受保护项，产生真 `partial → fatal/R01`，次报 `truncated=false`。两笔正常返回且已结，共 4 请求／2 工具／200 tokens／配置 $0.0002；编排阶段抛 `ANALYSIS_INPUT_CHANGED`，没有交回 Result，不是 Service 取源拒。writer 0、独立 0/0，无 Result／比较／业务读回；根 `6bec035874f6e23f871efd43c50819694b9828171eba7431061a54dd64751217` 另进程读作 `B09_EVAL_CASE_INCOMPLETE`，两准入 false。只证这一条真实 fatal。

**R54-06 的 [§87 勘误](../../../artifacts/B09/B09-FIX-2/20261124T164258Z-r54-registration/section87-evidence-correction.md) 维持已确认。** 31 份带附件报告／434 绑定＝30 个生产根／416＋1 个 R47 拒收副本／18；另有同字节孤根，实际附件为零，不在 31 内。R47 `07-boundaries` 在 §87 新读端、同一生产测试进程拒 `B09_EVAL_USAGE_INVALID`，无 `failureReadback`；孤根另进程拒 `B09_EVAL_ARTIFACT_REQUIRED`。不计入另 8 次独立正读，不是旧读端业务 RED，§91 未重跑该负例，不回写原件。

### §91 仍需处置的发现（R56-01～07，均为静态 P2）

`host/` 指 `services/host/src/analysis/`，`w2` 指 `tools/analysis/w2-failure-evidence.mjs`。下列判断针对当前生产代码；[共享契约草案](../../design/b09-fix-2/r41-shared-contract.md)已有若干同类约束。本审未制样、未向库或 verifier 提交矛盾材料，不据静态路径声称已经错写、超支或成功准入。

1. **R56-01 · P2｜单笔合法 partial 在交回前真被投影门拒绝时仍可能无根。** `host/orchestrator-v2.ts:243–271,586–609,706–725` 用真实缺证／parse 事实判 partial；过此关后才作 Result3 结构与总字节检查。此处拒绝时写端已有 `projectionRefused=true`，Service 尚未取得结果。`w2:699–708,723–731,769–795,814–825,1151–1173` 对首报 `accepted`、上下文未截且无 Result 得 `partial_unproven`；即使有实际标记，`ANALYSIS_RESULT_INVALID` 仍以 `canProject` 即 `eligible` 为前提。若这种首投影展开后超限，写前 `B09_EVAL_LEDGER_INVALID` 会遮掉原拒绝而不能封根。`initial-source-stable` 实证这种 partial；`r52-projection-refused` 另证投影展开过限（原候选 22,539 B、定位材料至少 50,976 B），但后者首报是 **partial**。没有该组合的业务 RED。**最小修订：**另议投影阶段，由写端保实际作用点、读端仅核是否可到结构门，不认证私有 partial 原因或事务；表示不够先记缺证。不把 §90 的源标记借给投影拒、回滚或任意同名错误。
2. **R56-02 · P2｜转成 R01 时被清空的槽分区不能证明截断可达。** `host/orchestrator-v2.ts:426–445` 转换次报时清三个分区、以一条 global R01 取代局部 issues，但保留本笔 layout 及 `truncated`。`host/validation-report.ts:249–272,365–374,565–591` 对 `truncated=true` 比较最后 issue 所属局部槽和首个未验槽：此处是 `null` 和 `undefined`，直接返回「可追加」。`w2:582–609` 再核 R01 的角色、scope，仍没查本布局能否在转换前容下第 65 条。只有一个 claim、无 label 的详情布局，一个 claim 在真实互斥规则下最多 46 条，不能溢出。影响是失败文件可把不可能的 R01 截断当作相容，不是 fatal 被选中。**最小修订：**仅对已绑定的截断 R01 用**该次**布局核转换前容量；少于 65 拒。不要求等于首稿布局，不从清空的数组否定真正可能的截断，不改变本冻非截断 R01 的结论。见[原阶段约束](../../design/b09-fix-2/r41-shared-contract.md#L68)。
3. **R56-03 · P2｜同一标签的两个 C01 不是可同时发生的拒因。** `host/validation-report.ts:101–143,425–469,748–755,857–874` 对字段限次，但只查「dimension issue ⇒ 布局为 null」。`packages/contracts/src/analysis-contract.mjs:440–481,653–668` 对非法维度或未匹配的枚举映射返回非空 `unknown`，映射表值也非空；仅 `disciplines/topics` 的自由文本可能归一为空而报 `C01/rawValue`。已完成的 null 维槽必报 `C01/dimension`；若该槽已录更晚的 V05，此检查也必已越过。`D/predicates.test.mjs:11,46–56` 却把同一 null 维槽的两种 C01 作为隔离正断言。**有该隔离绿，无整份文件误收实测。** 共享验证未排不可达的标签拒因，可影响目标及反馈。**最小修订：**结合实际维度和已知检查位置核 C01；两个合法字段正对照用各自能产生它的槽，保留合法 C01 与 V05，不推未查后缀。
4. **R56-04 · P2｜Host 已先归一化数字，W2 报告仍容许不可达的 N06。** `host/validation-report.ts:44–67,189–245,425–469,822–829` 在 `numberRules` 前以 `normalizeRawNumber` 覆盖值。`packages/contracts/src/analysis-contract.mjs:591–607,638–652` 的结果为 null 时不进两个一致性检查；非 null 时语法已通过、值来自同一换号与 `Number` 转换，不能产生 `number_normalized_syntax/value`。共享读端仍承认 N06 为可用的局部 issue；选中占位或未选中报告均不能凭缺失原值补查，可将不可能的拒因当作相容。N06 为 `never`，不是凭它取得续授。**最小修订：**只在 W2 非 fatal 报告及容量判定排除该规则 ID；保公共目录、N02 共用的旧错误码及合法精度损失的 null，不按旧码倒推 N06。
5. **R56-05 · P2｜唯一块时，早先已遍历但没有 N01 的 number 也能证明本 claim 有引用。** `host/validation-report.ts:425–470,727–747,822–829`、`packages/contracts/src/analysis-contract.mjs:592–599`。`T=1` 且本槽任一 number 发 N01，结合全局所有权即知该 claim 没有引用；已遍历的每个 number 都应 N01 早返。现仅在显式 V05 后核从零连续的 N01，且只用显式 V02/N02～05 置 `hasQuote`。较晚位置已有 N01、较早位置已遍历却无其 N01 时，即使不知任何引文也有矛盾；适用于完整槽或首个未验槽的**已录前缀**。`result-v2.ts:374–382`、`w2:582–591` 因而仍可能认可源基数不可能的报告。**最小修订：**在已绑定唯一块下核前沿连续性；保空引文有理由无 V05 的真实连续 N01、多块及跨槽例。不用 S，不填未查 number。见[块基数约束](../../design/b09-fix-2/r41-shared-contract.md#L81)。
6. **R56-06 · P2｜完整可修首报中已通过的检查没有全部进入反馈下界。** `host/validation-report.ts:474–520,792–829,857–874`、`host/repair-feedback.ts:48–117,138–176,184–239`。`evidenceDeclaredSlots` 只取 `acceptedItems`；完整遍历的拒绝槽若无 V05，也必有引用或非空白理由。无其它显式引文规则时，现有外层转义下界仍可按空数组＋null 理由计。另如真实 `multiquote-repaired` 的 `s0.c1` 有数字、完整、无 V01；state/nature 是域枚举且 state 不能为 `unknown`，值分别至少 8、13 个 ASCII 字节。raw 下界却按 transport 的两个一字符字符串算。影响是临界预留核验可能低于报告已能证明的必要量，非真实足额案错账。**最小修订：**对完整绑定首报逐槽使用已发规则和已越过检查的缺席，收紧证据／理由析取与合法字段分支，两种编码各取仍可能的最小值。不给 V01 失败项猜原值，不取占位或修后目标充首稿，不用截断后缀作 absence。
7. **R56-07 · P2｜条目数已计入，所绑定块 ID 的固定字节宽度仍漏算。** `services/host/src/parsing/artifacts.ts:76–85,102–126`、`packages/contracts/schema/evidence-block.schema.json:27–32`、`host/context-builder.ts:170–180,210–229,307–325,343–354`：真实 index 和入选项编码 **36 B ASCII** 块 ID，`fixtureContextJsonFloor` 却用空串。非 fatal 首报已过全局归属；其必有 citation/number ID 也是 36 B，`host/validation-report.ts:487–512,727–747` 与 `host/repair-feedback.ts:60–90,138–155` 却按 transport `minLength=1` 算。对本冻多引文正例，仅 7 个 index、2 个入选项和拒绝槽至少 2 个 citation、2 个 number，当前结构 raw 下界就漏了至少 **`9×36 + 4×(36−1) = 464 B`**。重复值在不同编码位置仍各占字节；ASCII 不额外增加转义。这不是在实测 6,466 B 或 6,972 B 上再加 464。影响在 `w2:614–636,891–906` 的可能尺寸与续授预算核验，不是实际 grant 路径降价。**最小修订：**只给已证必出现且已绑归属的每个位置传契约宽度，用同一 raw/body 关系核预算，不恢复 ID、不猜不同块数。纵使 06 的域分支算对，本项固定宽度仍存在。

### R29 九项的同冻裁决

| 项 | §91 判定 |
|---|---|
| 01 授予／派发 | **具名对照符合。** 入场先核 §89 原账；§91 `uninvoked-equality` 真授首笔、等号零调用，保 4 请求／16 工具／65,536 tokens／$0.1；`uninvoked-cancelled` 真授两笔只调第一笔，保首笔小计与续笔预留。未调窗口无事件、phase、收据，两案均 0/0 并另进程实读 Eval3。`r46-equality` 是授予前空账；时钟诊断不充续笔等号文件实读。 |
| 02 见证／收据 | **具名对照符合。** `sparse-accepted` 的 `n/h=1/2` 已结，`sparse-refused` 的 `1/3` 拒结；`whole-window` 续窗 `2/32` 拒结，保首笔小计与原预留，另有 `rejected-order`、重试后完成的 `trace-marker` 与 `r52-hidden-witness` 合法 `2/2`。见证不是发票。 |
| 03 首因／封存／发布 | **指定源拒等分路符合，整体仍冲突（R56-01）。** 交回前投影拒、交回后单／双笔源拒、案级协议拒、事务失败分开。`ordinary-fallback` 发布 1/1，`comparison-fails` 发布 1/7 但比较未过、无业务读回，`deadline-rolls-back` 有事务回滚观察及 0/0。`r49-repair-rollback` 是双笔，`r50-initial-rollback` 是单笔但首报 partial。单笔首报 **accepted**、合法 `initial` partial、无 Result 的**事务回滚**仍单列 `needs_evidence`，不充投影拒或事务前源拒，不计为第八项 P2。 |
| 04 通知／财务／尾因 | **所测符合。** `invalid-estimate` 财务拒、`notification-protocol` 已知消费仍协议拒、`r52-inner-auth` 内层同名期限码、`r54/inner-failure` 和普通未通知回退各有其归属；非所有通知竞争／缺 usage 组合均有本冻原件。 |
| 05 预留 | **有 cap 的所测分支符合。** 已结小计与未结整笔预留分开；无 cap 的 null、缺价与显式零价的完整对照未新增本冻实证。 |
| 06 详情覆盖 | **两种对照符合，完整 parse／上下文截断配对缺证。** 原生 `storage-detail` 2/7、派生 `no-heading-match` 0/1 各真写 1/1、比较及独立历史一致。旧 2/25 非本冻原生实测；报告截断不是上下文截断。 |
| 07 模型分类／人工保护 | **所测正例符合，全配对缺证。** `r52-reason` 的本 Run `l0` 无引文有理由，两种 `source-changed` 人工 subject 修改留存；无理由模型、继承、人工、旧 Run、AI 父链、人工头与正文未成同冻全配对。隔离 C01 不充生产分类对照。 |
| 08 修复资格／续授 | **仍冲突（R56-02～07 的报告必要条件或编码量）。** 真首／续报截断、R01、足额修复、合法回退、余额不足未续均有证；不能补不可达局部拒因、单块已遍历前缀或已证的预留尺寸。不从事后消费补授予。 |
| N1 未续原因 | **所测符合，精确余一请求且已发布缺证。** `request-allowance-exhausted`、`remaining-too-few-tokens` 及多引文不足例留真实未续原因；`one-attempt-policy`、`accepted-missing-evidence` 不强加原因。剩零、余 token 不足或未发布均不能替代。 |

### 计数、平台和交回

- 按[报告来源](../../../artifacts/B09/B09-FIX-2/20261125T052332Z-r55-bounded/report-provenance.json)（`0f37556d5d562e0fef437c8e4dde6f6b3965aed4c4425db2d422f05ad51e5cc3`）、命令指纹、案收据、生产观察、根摘要和实际附件核：7 个新场景／99 绑定＋6 个 R54 原场景／91＋27 个兼容生产根／347＝**40 个完成用例的生产根／537 绑定**；其中逐笔验证报告 14 accepted、28 partial、1 fatal。另有 **1 个取消用例的真实生产根／17**，不计通过；8 份时钟诊断／32 绑定另算。两项旧冻业务 RED 无根。本片无带附件拒收副本或孤根。
- **81 份 `command.json`：76 次 exit 0、5 次 exit 1。** 非零分别为两次 §89 业务 RED、一次隔离制样漏规则元数据、一次修正后在 §89 的 1 静态接线＋3 隔离失败断言、一次 §91 `storage-detail` 原 35 s 取消（0 个失败断言）。另有 `trace-marker` 首次外层中断，仅准备与日志，退出及计数未知；两项各仅恢复对应项一次。取消有真根不表示测试通过，延迟原因未证。§91 的 7 个新案与 6 个 R54 原案均生产及另进程实读，35 s／测试、170 s／案，最长分别 13.412／13.667 s。13 次文件读验是 `B09_EVAL_CASE_INCOMPLETE`＋`failureReadback`，两准入 false；另试 `provider_live` 被拒且无 `failureReadback`。另有 4 个防御性断言、[30 个兼容组](../../../artifacts/B09/B09-FIX-2/20261125T052332Z-r55-bounded/regressions.json) 35 用例＋10 次另进程文件正读，不是旧套件全跑。
- 运行方记录的包内 `runtime/node.exe` 为 `v24.22.2`，路径见 `D/entry.json:node.executable`，SHA-256 `1c331340fa6cac5e4294725959070a143fa0507195a78ad77eed7943f719aac9`，配套 npm CLI 11.6.2。类型、双构建输入输出相同、邻接五文件 319/319、格式、267 文件有限扫描有原件。[两次 W1 探针](../../../artifacts/B09/B09-FIX-2/20261125T052332Z-r55-bounded/w1-condition.json)编译输入 4.539／4.503 s、整收据 5.748／5.819 s，均 ≤ 对应原 10.616／11.154 s 的 60%；随后一次[未筛选 W1](../../../artifacts/B09/B09-FIX-2/20261125T052332Z-r55-bounded/w1-whole/outcome.json) `m1-report-admission.test.ts` **176/176、零跳过、189.228 s／250 s、exit 0**，断言名及顺序与上一冻相同。正式 B09 的 300,000 ms 未调。合成模型、ACK、合成 `workerExited`、配置单价不认证 SDK／OS 终态、提供方账单或科学正确性。
- 四源差异未改三端平台、网络、备份或持久化协议。历史一卡的标题、发表时间、有序作者、第一署名机构须实显或标缺，不拿导入时间／猜测补缺。PDF 哈希／版本／parse／block／page、坐标不可靠时页级降级，人工元数据、分类、notes、修订头和正文，各需绑定证据；行差或 `paperPreserved` 不足。DOI 逐跳公网地址验证、固定已验地址与 TLS 不与用户内网备份混域；一致 SQLite 快照、GC 保护／固定对象、manifest 最后提交、恢复新目录及排除密钥未获本冻整项新验收。有限扫描不是完整安全审计。
- ADR003／002：B02/B13/G-B 可用真实 Windows 开发机包报告，包内 runtime 路径／版本／哈希及适用的系统凭据真实模式、跨进程读取、仅清自建条目和单独授权仍需满足；本片 `memory` 不能代证。干净无预装 Node 的 Windows VM 和小范围分发到 V01/V02；macOS/Debian 只延期原生实测，不免实现、契约或独审。签名条件及三端 Actions Release 产物到发行阶段核；双构建不是功能验证，更非分发授权。

**交回原实现会话登记 R56 `changes_requested`，只归属 §91；R55／§89 不重登。** 保留 R30/R42 停线、F06 `pending`／暂停、SDK-R 与 F10 `blocked`；FIX-2 `review`，父 B09 `blocked / needs_evidence`。[正式状态](../../../artifacts/B09/B09-FIX-2/20261125T052332Z-r55-bounded/current-mandatory-status.json)：全源及严格 A 的 B01–B09 九叶 `not_run`、计数／退出 null、0 正式工件，G-B/G-F/G-R `not_started`。完整 W2、M1/S1–S7、FIX-1 §50 两协议锁定真实 SDK 终态、SDK-R、适用随包／外证、F09/F11、F10 新 D2 和发行均未放行。新制样、复现、修订、复测或扩界须另报范围、隔离、额度、副作用与停线条件，另获授权。

本审只追加本报告；未改源码、测试、status、Gate 或冻结原件，未运行项目、测试、构建、verifier 或登记脚本，未开库、联网或执行 Git 写操作，不读／散列 PowerShell、凭据、私文或库原件。本次审查不授后轮执行权。

## R57 — §93 显式离线 W2：投影拒绝、报告可达性与续授证据独审

**结论：`changes_requested`，只适用 §93 `2f15f1b6…`／`4c777379…`。** R56 七项在 §92 指定的条件下符合；其中 01 有修前、修后同路的生产原件，02～07 的反向边界是隔离断言，不是六份整文件业务 RED。交回前的投影拒绝现能保留原错误和已结账，不必伪造 Result 或回滚。本冻另有 **7 项静态 P2**：一类真实全局拒绝仍可能封不成根；报告顺序和续授编码尚有可由现存材料排除的矛盾。未观察到本冻错写、超支或成功准入。不把上轮原例的限定确认扩大为完整 W2 接受。

### 审查对象、身份和实际差异

按 [ADR003](../../adr/003-development-vs-release-validation.md) → [ADR002](../../adr/002-platform-validation-and-release-builds.md)、`AGENTS.md`、[status](../status.json) 的 `rounds.B09.repairRound`、[§93](../rounds/B09-FIX-2.md#L1014) 和 [current](../rounds/B09-FIX-2-current.md) 定位；机器送审 phase 为 `section93_R56_bounded_W2_same_freeze_ready_for_independent_review`。下称 `D/` 为[本冻交接目录](../../../artifacts/B09/B09-FIX-2/20261125T155649Z-r56-bounded/R56-review-handoff.md)。[R56](#L4062) 审的是 §91，已由 [§92](../rounds/B09-FIX-2.md#L1007) 登记，不重登。采用 [FIX-2 计划](../../plans/2026-11-15-b09-fix-2.md)、[执行修订](../../plans/2026-11-18-b09-fix-2-execution-amendment.md)、[R29 验收表](../../plans/2026-11-20-b09-r29-cross-layer-acceptance.md)、[ADR013 §3.3](../../adr/013-analysis-contract-and-attempt-lifecycle.md#L73) 和 [§92 限定方案](../../plans/2026-11-25-b09-r56-projection-and-report-facts.md)（`66341f11dbd47db52acbb32cf8f0e3037328eb719d47f8ae6e4e6dceaa2c9b12`）。[登记收据](../../../artifacts/B09/B09-FIX-2/20261125T154234Z-r56-registration/post-registration.json) `578dd8a931a65d17ec12c120469f5ddee2ec932065547a8d61b19243589f9496`。用户「确认授权」只给原 Orca Pi 执行 §92 D1；封存后已消费。

沿用 R44–R56 审查会话，参与过此前发现和方案审查，未参与 §93 实现、制样、运行、冻结或编写交接。审查 shell 可见 `PI_PROVIDER=openai-codex`、`PI_MODEL=gpt-6.2-astra`、`PI_SESSION_ID=01a1fedc-845e-7745-a3da-524e7126effb`；不是后台身份认证。未切模型、另建会话或委派。

- `main`，HEAD `419323634caa5a0141882bf9567b378fd05209ee`；对本地 `origin/main` 落后 0／领先 1，index 空，工作树非干净。实核 29 项排敏 tracked `git diff HEAD --binary`（无 ext-diff/textconv）**1,685,675 B／`d684d34ffa0982eafef7926d910841af044b4b9e75e1cb7d9b237f5996393e9b`**，`diff --check` 无输出；除登记文档 `2f13e540416258969f939179e8e4694d1313ffdf40c358fe8c1b68347cbdfe91`。361 个未跟踪路径中核 360 个非敏感文件；追加前映射 `bf8c87da2bdf571fe8b5a49625c06274b81b5093e84f9fcb48743ac13963e572`，除本报告 `ed5f0645806ff581b94a3cd173b74fe9db25b62d3cacacc054cb63893ed5e198`。R1–R56 前缀 **1,095,314 B、4,130 行／`15ae42553268241aeac350f59a0a3f4088121fdb6fdaed9f7cb7b7a1802c1352`**。
- [入场](../../../artifacts/B09/B09-FIX-2/20261125T155649Z-r56-bounded/entry.json) `8089c51316c0e4e9060f60a0aab46ed3e406d2d60369a6f027a6fb2e3cc968f3`。相对 §91 无源增删，恰改四个未跟踪源 `services/host/src/analysis/{context-builder,repair-feedback,validation-report}.ts`、`tools/analysis/w2-failure-evidence.mjs`；核实际文件和 `D/before/` 物理前像，重建的[阶段差异](../../../artifacts/B09/B09-FIX-2/20261125T155649Z-r56-bounded/R56-W2-source.diff) 为 **15,744 B／`5850acef77de138daf8f8a6bd0f8069e3fa68358ffbd05ae6392f5c2d936c038`**。入场至送审的未跟踪映射除此四源仅变 rounds 和 current 两文；旧 Service、Orchestrator、数据库、实际提示编码和预算算法未由此片改写。
- 逐份核 **298 源／1,655 编译输入／160 输出**。source `2f15f1b63e7751830b5e5906e654903c7749bd8638b1595209aeb4dca7a23d0d`；`services/host/dist/build-manifest.json` `4c7773797362ac7c18535943ab617c2d3893b9f1ce64ea8d3a65fbcbf0660c92`。[指纹](../../../artifacts/B09/B09-FIX-2/20261125T155649Z-r56-bounded/review-fingerprints.json) `d2060578e3db06ec4d7bd163a0b355fee4fafb966183df762a4e2786423d9d10`，交接 `a04fc85be13b2471dfabf1619b68d66b5e930885bce4632fe57b4acd1a9d3685`，[执行索引](../../../artifacts/B09/B09-FIX-2/20261125T155649Z-r56-bounded/validation-summary.json) `af59431c7be8e81f58454463505027beffba3036db6c6b0e31017aab2ec35640`。§72/74/77/79/81/83/85/87/89/91 的 **21,958** 项历史索引与本冻 **1,212** 项分别核字节；不是测试次数。

### R56 七项：指定原例、对照与证据限度

以下实测均指**实现会话保存的运行**，不是独审复测。范围为 `contract_fixture / synthetic-direct-submit-final-2`、既有自造 MIT 样本、合成模型、`memory` 和独占临时 SQLite。`D/source.test.mjs` 观察原 Service、Orchestrator 和事务入口；行差由独立进程核同一库。文件读验、已产生的 Result、比较和独立业务历史各看自己的原件。下表路径相对 `D/`。

| 原项 | §93 判定 |
|---|---|
| R56-01 交回前投影拒绝 | **指定组合符合。** `red/initial-projection-refused` 在 §91：首报 `accepted`、零 issue、上下文 `7/7/false`，缺单独证据的已接纳标签带理由；一笔实调已结。候选 **22,541 B** 在 submit 界内，224 个引用位置仅三项 36 B ID 和两项 64 B 摘要的内容已 ≥52,864 B，超过 Result3 的 49,152 B 界。实际 `projectionRefused=true`、`ANALYSIS_RESULT_INVALID`、未交回，writer 0、独立 0 Run／0 AI；旧预检 `B09_EVAL_LEDGER_INVALID` 无根，是本片唯一旧冻业务 RED。§93 `green/initial-projection-refused` 同账同因，根 `41a5aebfc9033f2767376d20da0577efe67c30b39e40508f6150e5c40220fd83` 另进程读为 `failed/host_rejected`；2 请求／1 工具／100 tokens／配置 $0.0001，零预留，无 Result、比较或业务读回。`green/initial-projection-fit` 同路 **3,405 B／7 引用**，合法 `initial` partial 真交回、写 **1/7**、比较与独立历史一致。`w2-failure-evidence.mjs:723–731,772–798` 只扩可达结构门的条件，写前须实际投影拒标记；交回后源拒仍须 Service 自己的标记，事务仍另判。文件不认证投影必然执行或私有 partial 原因。 |
| R56-02 截断的 R01 | **本笔 layout 的容量原例符合。** `validation-report.ts:617–640` 在绑定的截断 R01 用本笔 claim 数和 label 维度核转换前能否超过 64；claim 宽松上界 46，映射维标签至多 1、自由文本／null 至多 2，容量够不证明真实触发。`green/fatal-after-truncation` 首报 partial、2 claims；次笔真实改布局为 5 claims，局部遍历试图追加第 65 条，再由保护检查转换；最终只留 `R01`、三分区空、`truncated=true`。两调均结共 4 请求／2 工具／200 tokens／$0.0002，编排器 `ANALYSIS_INPUT_CHANGED`，未交回、0/0，根 `c9b3e3bb38d4ebe360d3175deb0f228201fa4a6b607aa5f25fe3e6390b045962` 独立文件实读。`r55/fatal-protected` 是非截断 R01，根 `ec23fb1339a7f5d0190857c65893aba0344f063cd48a38899c2192b2319d7ae4`；不能据最终 R01 还原已替换的局部列表。 |
| R56-03 标签 C01 | **维度和已遍历前沿原例符合。** `validation-report.ts:487–512,932–949`：null 维完整或越过维度检查时必有 dimension 拒绝，只有 `disciplines/topics` 可能归一为空；不推未到后缀。`green/label-domains` 的 `l3`（null）有 C01/dimension 与 V05，`l4`（topics）另有 C01/rawValue，两者并非同槽的两个 C01。合法部分写 1/1、比较及独立历史通过。 |
| R56-04 N06 | **归一后规则 ID 的指定排除符合。** `validation-report.ts:434–458,898–904` 与 `packages/contracts/src/analysis-contract.mjs:591–620,638–652`：先覆盖宿主归一值，null 跳过两个一致性子检查，非 null 用的是同一语法和数值。绑定 W2 报告不计 N06；不删目录或误禁与 N02 共用的 legacy 码。`D/predicates.test.mjs` 保留 `precision_loss/null` 和 N02 的隔离对照，不是有 N06 的产品文件被实际拒收。 |
| R56-05 唯一块的连续 N01 | **指定原例符合。** 依 `T=indexTotal`，不依初选 S；同槽已走到的 number 不能跳过更早必有的 N01，不把别槽引用算来。`green/single-block-prefix` 从原自有 PDF 派生一块（非原生 parse），`S/T=0/1`，一 claim 有引用、另一 claim 无引用但有理由，后者真发 N01[0,1]，写 1/1、比较及独立历史通过。T>1 可有同 parse 另一块；其**编码**还应使用已遍历前缀，见 R57-03。 |
| R56-06 完整拒绝槽和有数域 | **指定两个约束符合。** 完整首报的已接纳／拒绝槽都考虑无 V05 所证的「引用或理由」；已知有数且无 V01 的 claim 使用排除 `unknown` 后的域。`r55/multiquote-repaired` 真用 raw/body **6,466/6,972 B** 续授、`repair_accepted` 写 1/1；`r55/multiquote-insufficient` 首笔已结 **62,536 tokens**、余 3,000，没有续笔或续笔提示量，记录 `repair_not_started_budget_insufficient`，`initial` 写 1/1。两案均有比较和独立历史；不是临界尺寸矛盾文件的实测。 |
| R56-07 块 ID 宽度 | **指定位置符合。** `context-builder.ts:209–235` 和 `repair-feedback.ts:103–193` 对必有 index、已选 evidence、首稿中已证的 claim 引用、number 和 label 引用位置按 36 个 ASCII 内容字节计；同一 ID 在两处也各占宽，不凭占位推出不同块数或额外转义。隔离度量及上述足额／不足对照支持此限度，未改 Host 实际编码或价格。 |

共享入口核到 `result-v2.ts:374–382` 只在已绑定选中报告且是 `fixtureLedger` 时验，`w2-failure-evidence.mjs:577–611` 验每笔已有的绑定报告，显式存储／历史经 `storage/database.ts:833–889,960–999`；普通 Result2、旧报告读端不因此收紧。R55 七个与 R54 六个具名场景均各自在 §93 生产且另进程读验。`r55/initial-source-{changed,deleted}` 是**单笔已交回** `initial` 的二次取源／比摘要拒绝，`r54/source-{changed,deleted}` 是**双笔已交回** `repair_accepted` 的相应拒绝，writer 0、0/0，人工变更／删除保留；同组 stable 各写 1/1。都不是 R56-01 或 R01。`r55/initial-report-truncated` 首报留 28 V02＋36 N03，`l3` 尝试第 65 条，`initial` 写 1/1；`compat/r52-same-slot` 则是次报截断、未发布。`r54/reported-prefix` 保同槽 V05 后连续 N01、跨槽 N03。`r54/inner-failure` 未通知的内层 `MODEL_NETWORK_ERROR` 是 `model_failed`；`r54/ordinary-fallback` 真写 1/1，前笔已结、续笔仍保 2 请求／15 工具／65,436 tokens／$0.0999。没有把两种结果统称已提交或全额已知。

[R54-06 的 §87 来源勘误](../../../artifacts/B09/B09-FIX-2/20261124T164258Z-r54-registration/section87-evidence-correction.md)维持：31 份带附件报告／434 绑定＝**30 个生产根／416＋1 个同测试进程由当时新读端拒收的 R47 副本／18**；另有同字节缺附件孤根，不在 31 内。分别为 `B09_EVAL_USAGE_INVALID` 和 `B09_EVAL_ARTIFACT_REQUIRED`，无 `failureReadback`。§93 未重跑该负例，不把它算入本冻独立正读或旧读端 RED。

### §93 仍需处置的发现（R57-01～07）

以下均为 **P2、静态判断**；路径 `host/` 指 `services/host/src/analysis/`，`w2` 指 `tools/analysis/w2-failure-evidence.mjs`。定位的是能区分两种判定的最小条件，不提供或重放可误收的整套材料。既不宣称七项都由四源差异引入，也不要求突破 §92 范围当场修复。

1. **R57-01｜已绑定的 G02/G03 仍会被失败报告入口当作错误报告。** `host/validation-report.ts:747–770,785–823` 在 transport 通过、算出候选摘要后，可正常因绑定／归属不符（G02）或 scope 不符（G03）产生 fatal；此时 layout 尚未赋值、`truncated=false`、首因分别是 `ANALYSIS_VERSION_MISMATCH`、`ANALYSIS_SCOPE_MISMATCH`。在已结、完整事件窗内，`host/orchestrator-v2.ts:427–455` 通知报告并交账，`host/attempt-ledger.ts:1441–1469` 可记录候选与报告两个摘要；这种拒绝本就不应该有 Result。`w2:577–611,1067–1072,1153–1174` 对所有 fatal 却要求 **次笔、已有可修首报、`isFixtureProtectedRepairRefusal`**。即使本笔真实且附件齐，预检也会在写根前报 `B09_EVAL_RESULT_INVALID`，不能按 Host 原因导出可读失败。本冻的两份 fatal 都是 R01，无 G02/G03 业务 RED。**最小修订：**另议按真实 fatal 发生阶段核绑定；对摘要已存在、布局前拒绝的这两类分别核原规则／path／首因和无发布，不借 R01 的续笔要求，也不泛收任意 fatal。摘要前 G01/G04 是另一表示问题。本项不撤销 R56-02 对 R01 的限定确认。见[共享契约 §2.3](../../design/b09-fix-2/r41-shared-contract.md#L59)。
2. **R57-02｜已完成分区的成员正确，不代表两个数组的顺序可由生产者生成。** `host/validation-report.ts:157–222,844–862,932–950` 的 producer 按 layout 逐 claim、再逐 label，向 `acceptedItems` 或 `rejectedItems` 尾部追加。读端验互斥、覆盖、issue 顺序和 unvalidated 后缀的**顺序**，对前两组却只验成员；`fixtureReportIsReachable`（`:657–666`）也未补验。`green/label-domains` 实际的 rejected 顺序是 `l3,l4`；多项接纳／拒绝时，不符合遍历顺序的分区仍可满足现有结构判定。摘要绑定所给报告的字节，不能证明顺序来自 producer；`repair-feedback.ts:26–38` 还直接用 `rejectedItems` 生成 `targetSlots`。后果是错误来源的报告可被视为相容，不是仅换顺序就改变费用。**最小修订：**在已绑定的 W2 非 fatal 报告上，分别核两数组是 layout 遍历的有序子序列；不按槽名字符串排序、不整理输入后放行，保合法交错分区、截断后缀和旧读端。
3. **R57-03｜已遍历的 number 证明有同块引用，但这项事实未传给续授下界。** `host/validation-report.ts:440–480,534–561,898–904` 和 `packages/contracts/src/analysis-contract.mjs:591–599`：完整可修首报若已到后面的 number，更早的位置必存在且已遍历；某个这样的位置没有 N01，就必有本 claim 的同块引用。以多块来源、后位 N01、前位通过且无其他显式引文拒因为条件，报告可达（不能套用 T=1 的拒绝）；**零引用**的首稿却不可达。`fixtureReportCandidateStructure` 只从 V02、N02～05 计 `minimumQuotes`，`host/repair-feedback.ts:121–137,163–178` 仍容许只留理由而不计任何引用项及其 ID。`D/predicates.test.mjs` 的多块前缀只测可达性，非可修首报真实续授。**最小修订：**从完整绑定首报已证明存在且走过的 number 汇入「至少一条引用」；多处可共用一条，不把每个 N01 都当作有引用，不从截断后缀猜数目。
4. **R57-04｜通过 V01 所证的枚举域不依赖「已知有数」。** `host/validation-report.ts:515–540,867–877`、`host/repair-feedback.ts:103–118,147–169`。`validClaimDomainSlots` 已包含所有通过 V01 的完整 claim，但 `claimDomain` 以 `numberCount > 0` 为总开关。零个已证 number（包括确实无数）不能推出原 `state/nature` 是任意 transport 字符串。`compat/no-heading-match` 的完整首报在 `s0.c1` 只报 V02，无 V01、没有数值索引；在真实 `fallback_previous` 中它是占位，不可拿占位反推原值。即使不用 Result，两个域最短内容也分别为 7、13 个 ASCII 字节（`analysis-candidate-v2.schema.json:164–181`），不是 1、1；仅此处 raw 结构下界就少至少 **18 B**。**最小修订：**完整且已过 V01 就用原枚举；只把「排除 `unknown`」等更强限制放在确知有数的分支，结合已有 text/null 等证据，不把 V01 失败的槽猜成域内值。
5. **R57-05｜已绑定结果保留了受保护原槽，第二次验预算却把已知字节降回布尔值。** `host/result-v2.ts:150–197` 的 `fixtureProtectedEncoding` 只传计数及 text／reason／unit／condition 是否存在；`host/repair-feedback.ts:147–161,182–193` 又以最短串计。`w2:890–907` 此时已验两笔绑定、结果结构与选中来源；`host/repair-feedback.ts:369–416` 的生产修复要求非目标原值不变。`r55/multiquote-repaired` 的 `s0.c0` 是两笔均接纳、未列 target 的原槽：在结果中，text 与一条 quote 各自的内层 JSON 串宽均为 **71 B（含引号）**，结构计算却各可用 3 B，单此两处 raw 必要量就少 **136 B**。不输出正文；这不是向实量 6,466 B 再加 136，也不是把修后的 `s0.c1` 当首稿。**最小修订：**只对已绑受保护原槽传真实原字段的编码宽度／转义贡献，替换而非叠加最小占位；合法回退用已选的首笔原槽。不取归一化增列、宿主占位、继承、人工或修后目标，缺 Result 仍用报告下界。
6. **R57-06｜已选 evidence 的 ID 有宽度，正文却仍按零字节计。** `packages/contracts/schema/evidence-block.schema.json:68–73` 要求块 text 非空；`services/host/src/parsing/artifacts.ts:102–128` 验发布块，`host/context-builder.ts:347–358` 把已选原块的 text 放进提示，不是可空的 preview。与之相对，`fixtureContextJsonFloor`（`:213–235`）为每个已证的 S 项写空串。只要 `S>0`，raw 下界至少漏 **S 个内容字节**；`r55/multiquote-repaired` 是 S=2，`compat/no-heading-match` 是 S=0 的合法对照。这里说的是已选的出现次数，不假定未选块、预览或后来工具取回的内容一定出现在提示，也不假定文字必然产生转义。**最小修订：**按绑定 EvidenceBlock 的非空要求计每个必有正文的保守最低宽，各编码指标分别处理；不读取私人文本、不猜页或不同块数。此缺口独立于 R56-07 已补的 36 B ID。
7. **R57-07｜分别最小的 raw 和转义增量，不能证明所报的同一对 raw/body 可编码。** `host/repair-feedback.ts:42–63,203–259` 只核 `raw ≥ minRaw`、`body ≥ raw + b0 + minEscape` 和 `body ≤ 6×raw + b0`（`b0=13`），`w2:614–633,895–905` 随后把该 body 用于预留。以未定的非空串／null 可选字段为例：最短普通串的内层宽／额外转义为 `(3,2)`，null 为 `(4,0)`；两者的外层内容宽至少 4，不可能是独立取小得到的 `3+0`。反方向也有可证界：本版两份实绑 v2 模板的 C0 只有 LF，两段固定引导及已经 `JSON.stringify` 的数据不会把原始控制字节直接塞进 prompt；引号、反斜线或 LF 外包时每处最多多 1 B，故此编码至少有 `body ≤ 2×raw + b0` 的上界，远非通用任意串的 6 倍。宽裕余额下，财务检查不能代替编码相容性；临界余额下也不能凭一个过小的 body 证明续授。**最小修订：**在同一原编码树上计可证的 body 下界和 raw/body 联合约束、绑定模板的上界，再用同一个 body 核双请求预留。只排反证，不认证真实提示、花费或授予；保 Unicode、引号和真实宽裕对照。[设计的同提示约束](../../design/b09-fix-2/r41-shared-contract.md#L180)已区分这两种极值。

### R29 九项的同冻裁决

| 项 | 结论与依据 |
|---|---|
| 01 授予／派发 | **具名对照符合。** 先核入场指定的 §91 三份原件，再核 §93 的 `compat/uninvoked-equality`（已授首笔、等号零调用，保 4 请求／16 工具／65,536 tokens／$0.1）和 `uninvoked-cancelled`（已授两笔，只调首笔、保首笔小计及续笔整额预留）。未调窗无事件、phase、通知／收据；0/0 且另进程实读。`r46-equality` 是授前空账；续笔等号、E−1 的时钟诊断不代对应文件实读。 |
| 02 见证／结算 | **具名对照符合。** `sparse-accepted` 的 n/h=1/2 已结，`sparse-refused` 的 1/3 拒结；`whole-window` 续笔 2/32 拒结，保前笔已知小计和当笔预留，与 `rejected-order`、`trace-marker`、`r52-hidden-witness` 合法 2/2 对照。见证数不是发票。 |
| 03 首因／失败封存 | **原投影拒、交回后单／双笔源拒、案级拒和所测回退分路符合；整体仍冲突（R57-01）。** `r51-case-refused` 是案级协议拒；`comparison-fails` 已写 1/7 但比较未过、无 `readbackRef`。`deadline-rolls-back` 有回滚观察及 0/0；`r49-repair-rollback` 是双笔、`r50-initial-rollback` 是首报 partial 的单笔。**首报 accepted 的合法 initial partial、无 Result 的真实事务回滚仍单列 `needs_evidence`**，不由投影拒、事务前源拒、0/0 或合法提交代证，不计作新 P2。 |
| 04 通知／财务／尾因 | **所测符合。** `invalid-estimate` 财务拒，`notification-protocol` 消费已知仍有协议拒，`r52-inner-auth` 为内层同名期限码，`r54/inner-failure` 与 `ordinary-fallback` 分路。非所有通知竞争／缺 usage 情形均有本冻配对。 |
| 05 未结预留 | **有 cap 的具名分支符合。** 小计与未结整笔预留分列；无 cap 的 null、缺价与合法零价完整配对未获本冻新增实证。 |
| 06 详情覆盖 | **原生 2/7 与派生 0/1 两个原例符合；完整 parse／上下文截断配对缺证。** `storage-detail` 与 `no-heading-match` 均真写 1/1、有比较及独立历史；新 `single-block-prefix` 同属派生，不充原生截断。64 条 issue 或 R01 的截断位均不是上下文／parse 截断。 |
| 07 分类与人工 | **指定例符合，完整模型／继承／人工配对缺证。** `green/label-domains` 有真模型标签的 V05 和合法分项投影，`r52-reason` 有模型标签无引用但有理由；源变案保人工 subject。这些不补旧 Run、继承来源与人工覆盖、修订头／正文的全配对。 |
| 08 修复资格／预算 | **仍冲突（R57-02～07）。** 实有首／续报截断、两种 R01、足额修复、普通回退与余量不足未续；它们不证明其他报告顺序或续授测量可由同一生产过程生成。不得拿事后两笔消费补当时的最低预留。 |
| N1 未续原因 | **所测符合，精确余 1 请求且已发布仍缺同冻。** `request-allowance-exhausted`、`remaining-too-few-tokens` 和多引文不足例记真实未续原因；`one-attempt-policy`、`accepted-missing-evidence` 不强加原因。余 0、token 不足或未发布不能替代。 |

### 保存的执行、范围外义务与交回

- 核[报告来源索引](../../../artifacts/B09/B09-FIX-2/20261125T155649Z-r56-bounded/report-provenance.json) `e4e375a662357558171f9ae8fd309064cf603e67ca75bf8041e244d067e8c67d`、实际根及逐条相对附件、生产命令前后指纹、案收据、观察和另进程命令。R56 **5 根／69 绑定**＋R55 **7／99**＋R54 **6／91**＋兼容 **27／347**＝**45 个完成用例生产根／606 绑定**；内有逐笔报告 16 accepted、31 partial、2 fatal（均 R01）。另 8 份时钟诊断／32 绑定，无本冻取消根、拒收副本或缺附件孤根；旧冻业务 RED 无根，不算文件拒收。18 个具名新／原场景分别生产和另进程读验；文件均 `B09_EVAL_CASE_INCOMPLETE` 有 `failureReadback`、`failureReadable=true`、两种准入 false，`provider_live` 范围另拒且无 `failureReadback`。10 次兼容另进程正读另计，不是 45 根全都独立正读。
- **88 份 `command.json`：86 exit 0／2 exit 1**。非零均钉 §91：1 个真实投影拒无根的失败断言（案时 18.933 s），另 1 个命令是 R56-02～07 六个隔离断言失败，不是六个业务 RED。新冻六个隔离断言通过，无本冻取消或外层中断。5 个新案、7 个 R55、6 个 R54 原案各生产＋实读最长分别 **26.574／16.235／18.900 s**（35 s／测试，170 s／案）；[30 个具名兼容组](../../../artifacts/B09/B09-FIX-2/20261125T155649Z-r56-bounded/regressions.json)为 35 用例＋10 次独立文件读验，未跑整个旧矩阵。入场先核旧 01/02 与新冻重跑时序有别：新 `green/initial-projection-refused` 的生产命令在新 `compat/uninvoked-equality` 之前，不把顺序简写当新增运行。
- 所用包内 `runtime/node.exe` 路径见 `D/entry.json:node.executable`，版本记录 `v24.22.2`，实核 SHA-256 `1c331340fa6cac5e4294725959070a143fa0507195a78ad77eed7943f719aac9`，匹配 npm CLI `11.6.2`。类型、输入输出相同的双构建、邻接五文件 **319/319**、格式、267 文件有限扫描有保存输出。两个新进程[探针](../../../artifacts/B09/B09-FIX-2/20261125T155649Z-r56-bounded/w1-condition.json)编译输入 5.065／5.141 s、整收据 6.021／6.441 s，均不高于各原基准 10.616／11.154 s 的 60%；随后只有一次[未筛选 W1](../../../artifacts/B09/B09-FIX-2/20261125T155649Z-r56-bounded/w1-whole/outcome.json)，`m1-report-admission.test.ts` **176/176、零跳过、213.206 s／原 250 s、exit 0**，断言名及顺序匹配。未据此诊断旧超时，也未改正式 B09 时限。ACK、合成 `workerExited` 和配置单价不认证 SDK／OS 终态、真实账单或科学正确性。
- 本片未改变三端协议、历史界面、源绑定、备份或网络信任边界。历史一卡标题、发表时间、有序作者、第一署名机构须实显或标缺，不用导入时间或猜测填充。PDF 哈希／版本／parse／block／page 与坐标不可靠时的页级降级、notes／人工元数据和分类、AI 父链及人工头与正文仍需各自证据。行差不是这几项的证明。DOI 逐跳公网验证／固定已验地址和 TLS 不与内网备份混域；一致 SQLite 快照、GC 保护／固定对象、manifest 最后提交、恢复新目录及排除密钥未获本冻整项验收。有限扫描不是安全审计。
- ADR003／002 允许 B02/B13/G-B 使用开发机真实 Windows 包报告，不免包内 runtime、适用且单独获准的真实系统凭据模式、跨进程读取和仅清自建条目。`memory` 不能代证；无预装 Node 的独立 Windows VM／小范围分发到 V01/V02。macOS/Debian 只延期原生实测，不免实现、契约和独审；签名条件与三端 Actions Release 产物在发行阶段核，双构建不是功能验证或分发授权。

**交回原实现会话登记 R57 `changes_requested`，仅归属 §93，不重登 R56／§91。** 保 R30/R42 停线、F06 `pending`／暂停；FIX-2 `review`，父 B09 `blocked / needs_evidence`。[本冻正式状态](../../../artifacts/B09/B09-FIX-2/20261125T155649Z-r56-bounded/current-mandatory-status.json)仍是全源和严格 A 的 B01–B09 九叶 `not_run`、计数／退出 null、0 正式工件，G-B/G-F/G-R `not_started`。完整 W2、S1–S7/M1、成功准入、FIX-1 §50 两协议锁定真实 SDK 终态、SDK-R、适用随包／外证、F09/F11、F10 新 D2、发行均未放行。若需处置，先在共享契约层区分写端观察／文件能证的事实，坚持最小修订；另报范围、隔离、额度、副作用和停线条件，另获授权，不自动延续 §92。

本审仅追加 R57。不运行项目、测试、构建、verifier 或登记脚本，不开库或联网，不读／散列 PowerShell、凭据、私文、库原件；未改源码、测试、status、Gate、既有冻结原件或 Git 状态记录，未代实施或放行。

## R58 — §99 交回的 §95 代码与 §95–99 限定离线证据（2026-11-27 UTC）

**`changes_requested`；B09 仍 `blocked / needs_evidence`。** R57-01 的指定缺陷已修到真实失败报告入口：首笔和合法续笔各自的 G02/G03 都能保留首因和已知结算，另进程能读失败，业务不落库。R57-02～07 的指定代码条件亦有修订；六个隔离断言不是六个整文件负例，其中一个“原序”对照超出了合法布局。**本冻另有四项静态 P2、两项 P3**，以下给出条件及最小修订。未观察到错写、误收费、真实服务调用或成功准入；不把全部差异都归因于这五个文件的修改。W1 本冻未运行，不能以旧冻 176/176 补齐。

### 审查身份与目标固定

本会话上一次止于 §94 的目标澄清；本次 [§99](../rounds/B09-FIX-2.md#L1056)、[current](../rounds/B09-FIX-2-current.md)、[status](../status.json#L7536) 和[实现交接](../../../artifacts/B09/B09-FIX-2/20261127T020248Z-r57-post-edit/R57-review-handoff.md) 已明确送审对象。**是独立审查会话**：未参与实现、制样、运行、冻结、交接或 R57 报告编写，未沿用实现会话上下文。审查 shell 可见 `openai-codex / gpt-6.2-astra`、`PI_SESSION_ID=01a2184a-ec2a-73b2-b0e1-0ea90540ca23`；[§95 指纹](../../../artifacts/B09/B09-FIX-2/20261126T150128Z-r57-bounded/review-fingerprints.json)记实现会话为 `gpt-6.2-sol / 01a1fec1-8e4e-777c-9d8c-0d8115130518`。仅为可见元数据，非后台身份认证。未切模型或委派。

依据：ADR003 → ADR002、`AGENTS.md`、[B09 计划](../../plans/v0.1-harness-plan.md#L285)、[FIX-2 设计](../../design/b09-fix-2-contract-redesign.md)、[任务及依赖修订](../../plans/2026-11-18-b09-fix-2-execution-amendment.md)、[ADR013 §3.3](../../adr/013-analysis-contract-and-attempt-lifecycle.md#L73)、[R29 验收表](../../plans/2026-11-20-b09-r29-cross-layer-acceptance.md)及[§94 有限 D1](../../plans/2026-11-25-b09-r57-global-refusal-and-prompt-bounds.md)。D1 方案 SHA-256 `be8a3bf16713b15cdd8976f561f800f7a82c8904180e15fa4db003dd213da2ef`；[R41 共享契约](../../design/b09-fix-2/r41-shared-contract.md)用来对照写端与读端，不代表 R42 已接受整份设计。下称 `D/` 为 §99 交接所在目录，`B/` 为 §95 指纹所在目录。

| 入场项目 | 独立只读核验（SHA-256） |
|---|---|
| Git | `main`；起始及送审 HEAD `419323634caa5a0141882bf9567b378fd05209ee`，相对**本地** `origin/main` 落后 0／领先 1，index 空。29 项 tracked 修改，排敏 `git diff HEAD --binary`（禁 ext-diff/textconv）1,699,470 B / `45ec46601f0819bc0011f561702a0ccc10049d3b7802f4b260fb83434ea7127d`，`diff --check` 无输出；扣除登记文档 `2f13e540416258969f939179e8e4694d1313ffdf40c358fe8c1b68347cbdfe91`。 |
| 未跟踪文件与归属 | 362 条路径，逐文件实核 361 份非敏感原字节；追加本报告前映射 `0573a4604f3875f20c8b105961e60eebed7596911a8ddeefff22f6c18a099040`，去本报告 `89007810bbef71399cf30236878339daf33dbe1763c7f683a3c824ce108a2861`。排除项不读不散列。相对 [§95 入场](../../../artifacts/B09/B09-FIX-2/20261126T150128Z-r57-bounded/entry.json)没有新增或删除的非敏感路径；变化恰为下列五个未跟踪源和 `rounds`、`current` 两文。未把整棵 dirty 工作树视作本轮改动。R1–R57 原前缀 1,122,907 B／4,200 行／`11a775dfe69fbc66ea9fd743ae20b42593f20128a047ea1f057e7df666e5130b`。 |
| 产品差异 | 实读 `services/host/src/analysis/{context-builder,repair-feedback,result-v2,validation-report}.ts` 和 `tools/analysis/w2-failure-evidence.mjs`；与 `B/before/` 五份物理前像逐一比较，重建的[实际补丁](../../../artifacts/B09/B09-FIX-2/20261126T150128Z-r57-bounded/R57-W2-source.diff) 24,421 B / `09abe502e0307fab8947f3b7111f55f9a2a7c2d2338417e47d6abc8b27cdac22`。五组完整前后 SHA-256 见上述指纹的 `preimages/sourceChanges`，与现场逐条相等。不同于只看 tracked diff。 |
| 源、构建与证据 | 独立枚举并核 298 源，另核 1,655 编译输入／160 输出。source `8232a7a68f969b146b25a796a34d9698621e36b49cbcbd2fbac92433d55c6535`，构建收据 `3d6c6b9dc814c1a9be7e1c433ceec66b4cfd95384ed8ef04b1b21ee7ee3acb2e`，`B/review-fingerprints.json` `a026710c2d5b01b954f7cfe02737dae43fea4ce20b85a34af91317ceb620b8b8`。[§99 登记](../../../artifacts/B09/B09-FIX-2/20261127T020248Z-r57-post-edit/post-registration.json) `358b6c1702b261512cefccf658e4d56d61fd37521f786488f7824f486abc28e1`，[运行索引](../../../artifacts/B09/B09-FIX-2/20261127T020248Z-r57-post-edit/validation-summary.json) `584d69025ccba7f7cb6dc5b2f81fdb6da065e64227e9f899e9f5b8aa7116b08c`，交接 `0865abd92b119bfbeb5d44c902b293a5a33126c972ec734106fffbae17723ea2`。逐份核 §93／95／96／97／98 的 1,212／109／10／30／228 个索引项及 §99 登记的 1,375 项（含运行索引内 1,373 项），不是用例数。 |

### R57 七项：确认到哪一层

| 原项 | §95 代码／§99 保存证据的裁决 |
|---|---|
| **01 绑定的全局拒绝** | **四个指定业务组合符合。** `validation-report.ts:384–418,849–883` 区别摘要后、布局前真实全局裁决；`w2-failure-evidence.mjs:577–640,750–768,1077–1081,1164–1186` 核同 attempt 双摘要、Host binding、scope/rules、单条原规则与全局 path、空分区、不截断、末笔、正常窗、`endedAtMs<E`、已结、首因、无发布；续笔仍须合法可修首报与事前预留。写入取原回调报告，读取不能据此认证错误候选的私有内容。`B/red/{first-binding,first-scope}` 在旧 §93 均为 `B09_EVAL_RESULT_INVALID` **无根**，非文件拒收。`D/green/{first-binding,first-scope,repair-ownership,repair-scope}` 的原文件分别以 `01239392… / c39b3a44… / 36b6c44c… / d96d3a44…` 绑定另进程读验。首次／续次分别 1／2 调、2／4 请求、1／2 工具、100／200 tokens、配置估算 $0.0001／$0.0002，零预留；四案均 writer 0、同库独立行差 0 Run／0 AI，无 Result、比较或业务读回。`host_rejected` 仍是原 `ANALYSIS_VERSION_MISMATCH` 或 `ANALYSIS_SCOPE_MISMATCH`；文件读为 `B09_EVAL_CASE_INCOMPLETE`，两种准入均 false。摘要前 G01/G04 不在本项。 |
| **02 分区顺序** | **代码符合指定顺序约束。** `validation-report.ts:152–168,705–733` 在显式 W2 各自按数值遍历 rank 核 accepted／rejected，不排序输入、不要求两个分区彼此连续；截断后缀原检查不变。`r56/label-domains` 的真实拒绝序是 `l3,l4`。隔离逆序能区分实现；其超域的正向对照见 R58-N1，不能当作生产正例。 |
| **03 已查数字前缀** | **最低引用数的原例符合。** `validation-report.ts:552–610` 按完整报告的同一槽取已知 number 前缀、扣除 N01，并与其他引用事实取 max；不对截断后缀作缺席推断。`green/repair-prefix` 首报只在 `s0.c1` 的 number 1 报 N01，number 0 有同块引用；`S/T=2/7`。修复实量 raw/body **5,789/6,187 B**，真写 1 Run／1 AI，选中 `repair_accepted` 的本地 Result 为 `completed`，比较与独立历史一致；整案 Eval3 仍为失败且不准入。 |
| **04 通过 V01 的枚举域** | **无数字索引的指定改动符合。** `repair-feedback.ts:182–226` 对完整无 V01 的 claim 也使用原枚举；只有已证有数才排 `unknown`，并分别处理 `unknown` 的 null 和 `reported` 的非空文本。`unit/predicates` 有域内／V01 拒绝片段；`compat/no-heading-match` 是原先真实回退，不从修后目标或占位恢复首稿。其它规则锁定域值的遗漏见 R58-02。 |
| **05 保护槽的精确宽度** | **指定原字段替代符合。** `result-v2.ts:147–231` 只取已验证选择中首报非 target、两侧接纳的原模型槽；label 须本 Run `sourceRef`／原槽定位。原 `state/nature/text/evidence/reason/numbers` 及标签原字段按实际 JSON 宽度和外层转义量度量，不计 normalized、页位或人工值；`repair-feedback.ts:83–95,184–186,229–237` 替换节点，不把差额叠到测量。`r55/multiquote-repaired` 实量 6,466/6,972 B、真写 1/1；其不足对照未续授、没有续笔测量。`r54/ordinary-fallback` 是首稿被选、续笔仍有预留。没有 Result 时不取原字段。 |
| **06 已选正文非空** | **非空下界原例符合。** `context-builder.ts:213–237` 对 S 个正文各计至少一内容字节，S=0 不抬；`repair-feedback.ts:251–268` 不把占位字母当作必然不转义的私文。指定隔离断言只核有选块与无选块的结构。详情的选择条件还能证明更多，见 R58-03。 |
| **07 同一提示的联合量** | **指定的联合判据符合。** `repair-feedback.ts:40–91,110–144,245–313` 在同一分支先度量 raw、外包内容、转义差、二者和及非扩张量，再逐指标取保守下界；信封开销 13 B 只加一次，`w2-failure-evidence.mjs:624–641,904–916` 对同一 body 查预留及保护槽。隔离拒绝不相容的独立极值与过大上界；真实 `repair-prefix` 含 Unicode／引号／反斜线／换行。必要条件不是可编码或已授权的充分证明。 |

### 仍需修订：位置、判别条件与最小改动

以下 P2 均为静态读码结论，所引合法用例只用于固定条件；没有制备或重放整份矛盾材料，没有新增业务 RED。下文 `host/` 指 `services/host/src/analysis/`。后三项涉及文件读端的尺寸判断，不是 Host 实际少计费或多派发的证据。

1. **R58-01 · P2｜发布与历史对同一分类候选序列给出不同的可达性判断。** `host/validation-report.ts:1004–1030` 按原标签号遍历；`host/classification.ts:33–43,68–110` 先把本 Run 模型候选按原序放入各维，再追加继承项；排序的是展示 `values`，不是 `candidates`。`host/result-v2.ts:588–670,786–801` 的 storage 结构检查核槽号唯一、维度、来源、集合与冲突，但不核**同一维**的本 Run 模型槽升序及其应在继承项之前；与发布构造器的完整比较只发生在 `mode==='publication'`。`storage/database.ts:833–889,960–999` 的历史及 `w2-failure-evidence.mjs:871–890` 的文件入口走的是较弱的检查。条件：同维保留两个本 Run 模型槽，或同维既有模型又有继承；只看集合时，序列不可能由发布者产生，仍未被此处排除。R57-02 修的是**报告分区**，并非这层展示候选；`fixtureProtectedEncoding` 按槽取宽度也不证明顺序。§99 已发布结果不含这两种同维配对，未实测错写或人工值丢失。**最小修订：**显式 W2 的共享结构检查只对可见前缀核这两个原顺序条件；不排列输入、不重建旧人工头、不约束未知继承后缀或改旧 Result2。保合法重复 raw、分维、人工 override 及既有截断。
2. **R58-02 · P2｜V03/V04 已经确定的原状态仍在续授计量中被当作任选。** `host/validation-report.ts:563–585,947–965`、`packages/contracts/src/analysis-contract.mjs:529–550`：V03 只能来自 `not_reported`；V04 只能来自 D1 的 `reported/reported_fact` 且 numbers 为空。`host/repair-feedback.ts:148–156,184–225` 收到的只有 V01 是否通过及数值位置，没有这两条事实。以完整、可修、只报 V03 的目标 claim 为例：`unknown` 的状态串加 `text:null` 可按 **13 B** 计；合法 `not_reported` 的状态串加最短 transport 文本至少 **17 B**（仅这两个值的内层宽，不含键）。只报 V04 且没有 V01 时 text 必为非空串，不能拿 `null` 避掉它的两处外层引号转义。§99 的 43 个完成根里没有 V03/V04 逐笔报告。不一致在于文件尺寸界保留了被本报告排除的分支，不是声称现有足额案超支。**最小修订：**把 V03/V04 作为同槽已证约束交给原 metric 树，在同一可行分支合成域、文本和数目；有 V01 不据它臆测具体失败字段。不改 Host 的真实规则或反馈。参见[共享契约 §4.1](../../design/b09-fix-2/r41-shared-contract.md#L166)。
3. **R58-03 · P2｜详情选块的必有标题同时出现在正文和已覆盖的索引预览，续授下界只算了一个任意字符。** `host/context-builder.ts:213–255,316–358`：D1 的初选只来自行首匹配 `D1`、`reported values`、`results` 或 `结果` 的块；不走 overview 的全块补选。每个匹配前缀至少 2 个 UTF-8 内容字节，没有内层引号或反斜线；详情 preview 的首段分隔不在这些前缀内，40 B 裁剪也不会抹去该前缀。在 `green/repair-prefix` 的 **D1、S=2、T=7≤24** 条件下，两块都必在完整索引，单是这两块的两个正文＋两个 preview 就至少有 **8 B** 内容；当前结构在这四处只计 **2 B**（正文各 1、preview 各 0）。`host/repair-feedback.ts:251–275` 又把正文占位的非扩张贡献全扣除。这是可从 scope/基数证明的差额，不是给实量 5,789 B 再加 6。**最小修订：**按受审详情匹配器和确证的索引覆盖计最低前缀，替换已计部分；无匹配、S=0、未证明的成员、overview 和工具后来取回的块不套此结论。不读正文或猜具体标题。
4. **R58-04 · P2｜完整数值检查所证的数字字节没有进入 raw/body 联合上界。** `packages/contracts/src/analysis-contract.mjs:555–574,591–607` 的 `numericText` 要求匹配至少一个完整数值跨度；完整走过且无 N01/N02 的 number，意味着本槽 `rawText` 及至少一条同块 `quote` 各含一个 ASCII 数字。这两个序列化位置都至少有一字节不因外包 JSON 而扩张。`host/validation-report.ts:581–610` 现传项数／最低引用数，`host/repair-feedback.ts:131–141,156–160,188–203,301–313` 对未知字符串的 `nonExpandingBytes` 仍一律取 0。实证锚点是 `green/repair-prefix` 首报：`s0.c1.n1` 报 N01，`n0` 已完整遍历且无 N01/N02，`s0.c1` 又是修复目标，不能借修后原值代证。因而 `body ≤ 2×raw + 13 − g` 在这两个位置合计少扣至少 **2 B**。**最小修订：**只传已证数值跨度的非扩张下界；每个已证 raw 位置、至少一个可共用的 quote 位置分别计，非空与确值取代而非叠加。未到检查前沿、有 N01/N02 或缺报告不推断。与第 2 项的枚举域、与 R57-03 已修的引用**数量**不同。

**R58-N1 · P3（反例质量）。** `D/predicates.test.mjs:24–30` 以一个 section 的 `claimCount:11` 和 `s0.c10` 作“数值序正确”对照；`analysis-candidate-v2.schema.json:373–382,692–696` 分别限每区 8 个 claim／layout 最大 8。它直接调用已绑定后使用的 helper，所以断言确实运行，却不能证明上游能产出这个“正例”。**最小修订：**以后另存一个合法布局的隔离对照，用允许的两位 label 索引（如 `l10`）区别数值序、字典序，另保成员相同的逆序与合法交错。不回写冻版，也不否定 `r56/label-domains` 真实正例。

**R58-N2 · P3（当前状态说明失配）。** `docs/harness/status.json:7840–7855` 已指向 §99 交接，但同级 `currentCodeReviewFlagScope` 仍写“not a review-ready target / no same-freeze validation”；与当前 `phase`（`:7536`）和 `r57PostEditValidation.reviewHandoffReady=true`（`:11907–11910`）相反。无须猜目标：三处有效引用和验收原件均指 §99；也不应据旧注释丢弃已完成的局部验证。**最小修订：**原会话下次登记时同步这条**当前**说明，分别写清“§95 当时停线、§99 有限定同冻证据、完整验收未过”；保留两节历史收据，不改 W1 或 Gate。本审未编辑 status。

### R29 九项与执行证据

| 项 | 同冻范围裁决 |
|---|---|
| 01 授予／派发 | **具名对照符合。** [§97 首笔等号](../../../artifacts/B09/B09-FIX-2/20261126T163845Z-r57-first-equality-once/retry-outcome.json)：1 授 0 调，整笔预留 4 请求／16 工具／65,536 tokens／配置 $0.1。 [§98 续笔取消](../../../artifacts/B09/B09-FIX-2/20261126T165745Z-r57-r29-01-02/control-summary.json)：2 授 1 调，保首笔已知小计及续笔 2／15／65,436／$0.0999 整额；两案均另进程实读、0/0。续笔等号、E−1 等为时钟诊断，非新增根读验。 |
| 02 见证／结算 | **具名对照符合。** §98 稀疏 `n/h=1/2` 可结、`1/3` 拒结，跨窗续笔 `2/32` 拒结并保前账和预留；拒序／marker 分开。9 组、14 个生产／诊断用例＋1 个另进程读验；6 个生产根／64 绑定，8 个时钟诊断／32 绑定。五个整窗根的原进程读不充五次独立读，见证不充发票。§99 未重跑 01/02。 |
| 03 首因／失败 | **R57 的 G02/G03 冲突在指定范围符合；整体仍缺证。** 截断／非截断 R01 各留真实根，单／双笔源拒、交回前投影拒、案级协议拒、已发布但比较失败分路保留。单笔首报 `accepted` 的合法 `initial` partial **实际进事务后回滚且无 Result** 仍缺同冻；`r50-initial-rollback` 首报是 `partial`，`r49-repair-rollback` 有两笔，均不可代证。不把缺口另算新 P2。 |
| 04 通知／财务／尾因 | **限所测符合。** `invalid-estimate`、`notification-protocol`、`r52-inner-auth`、`r54/inner-failure` 与 `ordinary-fallback` 分别核已知、协议或普通内层尾因；合成通知不是 SDK 终态。 |
| 05 未结预留 | **有 cap 的所测符合。** `ordinary-fallback` 及已授未调保前笔小计与续笔整额预留。无 cap 的 null／缺价／合法零价完整配对未在本冻核实。 |
| 06 详情覆盖 | **具名符合、完整配对缺证。** `storage-detail` 原生选 2/7，`no-heading-match` 派生 0/1，均有真事务与业务历史。真实 parse／上下文截断配对未补；局部 issue 达 64 或 R01 的 `truncated` 不是 parse 截断。 |
| 07 分类／人工 | **仍有跨层顺序冲突（R58-01）；完整模型／继承／人工配对缺证。** 模型有理由而无引文、局部标签拒绝、人工改动触发源复核各有具名对照，不证明任意旧 Run、修订头及正文、notes 或人工覆盖全都未变。 |
| 08 修复／预算 | **指定 R57 对照符合，整体仍冲突（R58-02～04）。** 足额／不足、真回退、两种 R01 和合法多块前缀不消除其它已证的尺寸约束；事后用量不能补事前授予。 |
| N1 未续原因 | **所测符合；精确余 1 请求且已发布缺同冻。** `request-allowance-exhausted`、`remaining-too-few-tokens`、`one-attempt-policy` 和 `accepted-missing-evidence` 不是该缺失分支。 |

**执行口径。** 这是对保存原件的只读复核，不是本审复测。`D/source.test.mjs` 委托原 Service／Orchestrator／事务实现，在独占临时库前后以不同进程数行；`D/read.test.mjs` 另进程调用原文件 verifier。模型事件、收据与 `workerExited` 是自造 MIT fixture／`memory`，不是供应商、SDK、OS 退出或真实账单。核原根、同身份命令、逐条附件摘要及读验结果：§99 的 R57 **5 根／73 绑定**、R56 **5／69**、R55 **7／99**、R54 **6／91**、其余具名兼容 **20／277**，合 **43 个完成生产根／609 绑定、31 次另进程文件读验**（并非 43 根全都另进程读过）。其中逐笔报告 15 `accepted`、32 `partial`、6 `fatal`（G02/G03/R01 各 2）。保 [R54-06 的 §87 勘误](../../../artifacts/B09/B09-FIX-2/20261124T164258Z-r54-registration/section87-evidence-correction.md)；不把失败副本、孤根或诊断算当前正读。

- §95 两个业务 RED 和 6 个隔离失败（一个命令）都绑定旧 §93；首次 35 秒取消不计 RED。新源的两次派发前 30 秒断言失败保留，不定根因。§96 单次准备诊断不是派发也不是 W1 探针。§97 在另授原限后首笔等号才有生产／独读；§98 接着完成其余对照，不把分段授权合成可继续运行的额度。
- §99 新 Node 命令 **80 exit 0／1 exit 1**。目录中另有一份与 §95 **字节相同**的 `local/build/command.json`，不是第 82 次新运行。`notification-protocol` 原 35 秒测试取消（命令 72.093 秒，0 pass／1 cancelled／exit 1），该根及 10 绑定另列、不计完成；唯一同限复试 32.100 秒、1/1、exit 0。入场筛选器的非零不充产品 RED。6 个隔离断言、邻接 319/319 有非零用例、无 skip/todo；格式与 267 文件有限扫描不是功能验证或完整安全审计。
- 使用的包内 Node 路径见 `B/entry.json:node.executable`，记录版本 `v24.22.2`／npm `11.6.2`，实核 Node SHA-256 `1c331340fa6cac5e4294725959070a143fa0507195a78ad77eed7943f719aac9`。类型／双构建在 §95，不是 §99 重建。**W1 整文件 `not_run`**：[两探针](../../../artifacts/B09/B09-FIX-2/20261127T020248Z-r57-post-edit/w1-condition.json)虽各 exit 0，编译输入 10.065／9.709 s、整收据 9.144／8.825 s 均高于原门槛 6.3696／6.6924 s，`allowOneBoundedW1Run=false`。没有启动 250 秒整文件，不滚采、不延时、不借旧通过。

### 边界与交回

五源改动不涉及三端 IPC、分类实际合并、SQLite 迁移、备份或网络授权。历史一卡的标题、发表时间、有序作者、第一署名机构须如实展示或标缺，不能用导入时间／猜测代替；0/0 或 1/1 行差不证明这四项。PDF 哈希／版本／parse／block／page 与不可靠坐标的页级降级、同一引文支持数字／单位／条件、AI 父链和人工笔记／分类保护仍各需适用证据。DOI 限逐跳公网核验、固定已验地址及 TLS，不和用户内网备份混域；一致 SQLite 快照、先 GC 保护并固定对象、最后提交 manifest、恢复新目录及排除密钥均无本片新增验收。无真实系统凭据或网络验证。

[ADR003](../../adr/003-development-vs-release-validation.md) → [ADR002](../../adr/002-platform-validation-and-release-builds.md)：B02/B13/G-B 可用开发机真实 Windows 包，包内运行时与适用系统凭据的单独授权、跨进程读、只清自建条目不免。干净无预装 Node 的 Windows 独立 VM／小范围分发到 V01/V02；macOS/Debian 只延期原生实测，代码／契约／独立审查不免；适用签名和三端 Actions Release 产物到发行阶段才要求。构建不等于功能验证，更非分发授权。

**交回原 Orca Pi 实现会话登记 R58，仅归属 §95 源／§99 限定证据。** 保留 R57 对旧 §93 的结论和本次对七个原项的限定处置；优先区分历史可证来源序与当前人工头、把已证条件传入同一续授字节与预算判定；获新授权、冻结修订后再复核，不自动续 §94–99 权限。R30/R42 停线、F06 暂停、FIX-2 `review`、B09 `blocked / needs_evidence`；[正式全源和严格 A 的 B01–B09 九叶](../../../artifacts/B09/B09-FIX-2/20261126T150128Z-r57-bounded/current-mandatory-status.json) `not_run`、计数／退出 null、0 正式工件，G-B/G-F/G-R `not_started`。完整 W2/S1–S7/M1、两协议真实 SDK 终态／SDK-R、适用随包／外证、F09/F11、F10 新 D2 和发行均未放行。本会话只追加本报告；未执行项目代码、测试、构建、登记器或 verifier，未开库、联网、访问凭据、修改 status/Gate 或 Git 写入。

## R59 — §102：R58 修订后的四个源文件与 R29 同冻限定证据（2026-11-27 UTC）

**结论：`changes_requested`。** §101 的计量标记异常在 §102 的原续笔取消路径上已消失；R58 的同维候选顺序、V03/V04 状态、完整 D1 索引及普通数字前缀，各有下列限定确认。仍有四项静态 P2：存储历史接受的继承维度比发布者能产生的多；续授文件校验漏计三项可从现有材料确定的字节约束。这不是四个新的业务 RED，没有观察到错写、实际超支或成功准入。保留 R58 对 §95 代码／§95–99 证据的原结论，不把 §101 的停点改为通过。

### 发现与最小修订

下称 `host/` 为 `services/host/src/analysis/`。计量三项只涉及同一提示的必要界：`raw` 是提示 UTF-8 长，`body` 是外包请求 JSON 的 UTF-8 长，空信封为 13 B。一个不会因外层 JSON 再转义的字节，对 `g = 2×raw − (body−13)` 至少贡献 1。`host/repair-feedback.ts:299–345` 用这些量校验文件所称的测量；真正的 Host 在 `host/orchestrator-v2.ts:485–514` 对实际提示验预留并量宽。指出读端过松不等于 Host 少计费。

1. **R59-01 · P2｜历史读取未区分哪些分类维度能有书目继承项。** [发布构造器](../../../services/host/src/analysis/classification.ts#L58)只把旧 `publicationVenue/articleForm/researchNature` 分别送到 `venueType/articleForm/researchTypes`；第四个旧维度 `subject` 只进 `unmappedLegacySubjects`。这是[入库书目 schema](../../../packages/contracts/schema/paper.schema.json#L137)允许的全部来源维度。人工 override 改展示 `values`，不会制造 `candidates`。但 [Result3 存储结构检查](../../../services/host/src/analysis/result-v2.ts#L609) 在 `:647–661` 对所有维度统一检查继承项的来源标志、空证据及规范值，**不检查该维能否继承**。条件：`disciplines` 或 `topics` 的可见序列中出现一个非本 Run 的 `legacy` 候选；即使模型槽升序且都在它之前，这也不是本版发布者可产生的历史。`result-v2.ts:785–808` 只在 `publication` 模式以源重算整份分类；[历史入口](../../../services/host/src/storage/database.ts#L833)没有这道比较。后果是这条来源矛盾不能由历史／文件共用的结构检查排除，不是说本冻实际库出现了这种标签。**最小修订：**复用发布者的继承目标维度集合，在显式 W2 存储检查中核可见继承项；保留合法旧 `subject`、本 Run 的自由文本标签及独立的人工展示值。不要查询今天的书目头或为了通过而重排／删除候选。

2. **R59-02 · P2｜D1 索引不完整，不代表索引与入选块可以完全不相交。** [`context-builder.ts:223–242`](../../../services/host/src/analysis/context-builder.ts#L223) 把 `T>24` 时的必有标题预览数一律置零。[§102 隔离正对照](../../../artifacts/B09/B09-FIX-2/20261127T123246Z-r58-digit-marker/additional.test.mjs#L44)明确期望 `S=2,T=25,truncated=true` 的正文／预览标题贡献为 `[4,0]`。原 builder 在 `:249–267,325–375` 从同一批唯一块取前 24 个做索引、取两个匹配标题的块做正文：索引外只有一个块，故**至少一个**入选块已有预览；其 D1 匹配前缀先于首段分隔，裁剪后至少留 2 个不转义字节。四个正文字节以外，预览至少还有 2 B，不能是 0。无需知道是哪一块。[旧 R47 记录](#L3535)有可达的 2/25 派生分块，但不是本冻运行。**最小修订：**按 `I=min(T,24)` 计至少 `max(0,I+S−T)` 个已覆盖标题，不指定成员；索引全覆盖时退化为 S。若 D1 索引完整而 `truncated=true`，则截断来自匹配块未全选，其预览也在索引内；用已证匹配数替换下界而非重复加选中数。保无匹配 `S=0,truncated=false`、交集可为空、overview 和后取工具证据的原语义。

3. **R59-03 · P2｜N05 证明有两条含数字的同块引文，计量只保留了一条的数字事实。** [`analysis-contract.mjs:591–622`](../../../packages/contracts/src/analysis-contract.mjs#L591) 仅在同块 `matching` 池内分别有支持单位、条件的引文，但没有**同一条**同时支持时才报 N05。因此至少两个不同的 quote 位置都匹配该 number 的完整数值跨度，各含 ASCII 数字。`host/validation-report.ts:438–464,616–640` 正确保留「至少两条引文」；[`repair-feedback.ts:169–176,212–224`](../../../services/host/src/analysis/repair-feedback.ts#L169) 却把 quote 含数字压成一个布尔量，只给一条计 `g`。条件：完整可修的首报在某个目标 number 上报 N05；仅这个 number 的 raw 和两条 quote 就有 **3** 个分别序列化的非扩张位置，而非 2。因此同一 `[raw,body]` 的上界至少宽 1 B。已有[源级规则例](../../../tests/analysis/validation-report.test.ts#L161)可定位该语义；§102 的 `multiquote-repaired` 实报 V02、N03、N01，**不是** N05 的整文件对照。**最小修订：**向计量传本槽「至少几条 quote 含数字」；普通匹配取 1，N05 取至少 2，同槽多 number 可共用同一组，取最大而不按 number 累加。确值仍替代估算，不增加证据正文。

4. **R59-04 · P2｜同槽 V01 加 V04 时，原文可以为 null，却不可能是任意非空串。** [生产遍历](../../../services/host/src/analysis/validation-report.ts#L968)配合 [`claimStateRules/requiresReportedNumbers`](../../../packages/contracts/src/analysis-contract.mjs#L528)：V04 已确定 D1 的 `reported/reported_fact`、numbers 为空，两个枚举均合法；此时能产生 V01 的唯一剩余条件是 `!text?.trim()`。按[传输域](../../../packages/contracts/schema/analysis-candidate-v2.schema.json#L122)，text 只能是 `null` 或**非空且全是空白**的串。前者 `g=4`；后者 `g≥1`：空白不含引号／反斜线，即使 TAB 或换行在内层编码为转义，转义字母也不因外包再扩张。`host/repair-feedback.ts:137–150,227–255` 在 `validDomain=false` 时退回任意 nullable string，给该处 `g=0`。[§102 的 V01/V04 隔离对照](../../../artifacts/B09/B09-FIX-2/20261127T123246Z-r58-digit-marker/additional.test.mjs#L34)核了 raw/body 下界差，没有核这一联合上界；实际 `v04-repair` 首报**无** V01。**最小修订：**只在绑定、完整且同槽二者共现时把 `null` 和「至少一个字符且 `trim()` 后为空」两个分支交给计量；不选一个当原值，不对单独 V01 猜坏字段，保留无 V01 的 `reported` 非空白约束。

### 已核实的目标与运行证据

**身份与归属。** 本会话是写 R58 的审查会话，不是第二位独立审查人；独立于 §100–102 实现、制样、验证、冻结和交接，未继承实现会话上下文。可见 shell 元数据为 `openai-codex/gpt-6.2-astra`、`01a2184a-ec2a-73b2-b0e1-0ea90540ca23`；实现入场记 `openai-codex/gpt-6.2-sol`、`01a21b1b-1cb3-7449-9240-921744a2e96b`。不是后台身份认证。未切模型或委派。按 ADR003 → 002、`AGENTS.md`、[轮次 §102](../rounds/B09-FIX-2.md#L1079)、[current](../rounds/B09-FIX-2-current.md)、[status](../status.json#L7536)、[B09 计划](../../plans/v0.1-harness-plan.md#L285)、[FIX-2 实施计划](../../plans/2026-11-15-b09-fix-2.md)及[调度修订](../../plans/2026-11-18-b09-fix-2-execution-amendment.md)定界。判据取 [§100 限定方案](../../plans/2026-11-27-b09-r58-classification-and-prompt-facts.md)、[R29](../../plans/2026-11-20-b09-r29-cross-layer-acceptance.md)、[ADR013 §3.3](../../adr/013-analysis-contract-and-attempt-lifecycle.md#L73)和[共享契约 §4](../../design/b09-fix-2/r41-shared-contract.md#L166)；不据此接受 R42 整体设计。

| 审查前指纹 | 独立只读核对（SHA-256） |
|---|---|
| Git／工作树 | `main`，起始及交接 HEAD `419323634caa5a0141882bf9567b378fd05209ee`，相对**本地** `origin/main` 领先 1，index 空。29 项 tracked 差异，排敏实际 `git diff HEAD --binary`（禁 ext-diff/textconv）1,706,497 B／`d475daa0c6372eddad12472ebb0ea673c34101d946e46c09f9b63b0526d55190`；去登记文档 `2f13e540416258969f939179e8e4694d1313ffdf40c358fe8c1b68347cbdfe91`，`diff --check` 无输出。 |
| 未跟踪及历史 | 363 个未跟踪路径，逐文件实读／重算 362 个非敏感文件，映射 `2849b58f00c270ace3d547ab7aebe63c334a4cc2d3c4388f71d5f6ca1f1e6a42`；排除本报告 `1001d8f7c796f37097ea39c7e7b8e7647cdcc0d7a1f431cb7000a7eb4be365f3`。未读或散列排除项。§100 的新计划已读，SHA-256 `e59231783f34b8e44457da6f3c0d4003754fd49c73ebfcf3aba2a4728924e732`。相对 §101 入场没有增删非敏感路径，变化为四个产品源与两份轮次文档；相对 §102 入场只剩 `repair-feedback.ts` 及同两文。R1–R58 前缀 4,270 行、1,146,382 B／`45b0c95588562125ada98e64da188bed204a959a20f6393b298090c069d93473`。 |
| 产品实差 | 四源均在 `services/host/src/analysis/`，在该树是未跟踪文件，不能从 tracked diff 得到。由两次 `before/` 物理原件按路径重建：[§101 四源补丁](../../../artifacts/B09/B09-FIX-2/20261127T040000Z-r58-bounded/R58-W2-source.diff) 13,958 B／`703aa94bc8a57796eed73b32c2dceb99095d930ba8f659ef1620514bf0ec508f`；[§102 单源补丁](../../../artifacts/B09/B09-FIX-2/20261127T123246Z-r58-digit-marker/marker-source.diff) 1,073 B／`eacb60ecdc775cede04277fa6e7bb08ab7bbdcece9e7dd7e07d905c577346ded`，均与保存件逐字节相同。§95→102 直接重建 14,290 B／`3bc4c4d0bcd53fdef899d84b0aee564a1e44eec9116eb160d6cd406f73c6f817`；[§101 前后哈希](../../../artifacts/B09/B09-FIX-2/20261127T040000Z-r58-bounded/source-freeze.json)及[四文件最终哈希](../../../artifacts/B09/B09-FIX-2/20261127T123246Z-r58-digit-marker/source-freeze.json)分别核对，未把既有工作算入新补丁。 |
| 源、构建、工件 | 独立枚举并核 298 源，再核收据列出的 1,655 编译输入／160 输出；source `f17683502ea6ede476b4b9d9843dd12558c2869e20446d750d9aeef862e4073a`，build receipt `c85bb1ddb0b51ccbf0320f4482668a254c80f0987f13a140c2999b5458663249`。本审未重新编译。§101 停点登记 70 项、[§102 登记](../../../artifacts/B09/B09-FIX-2/20261127T123246Z-r58-digit-marker/post-registration.json) 662 项实核原字节，后者含[验证索引](../../../artifacts/B09/B09-FIX-2/20261127T123246Z-r58-digit-marker/validation-summary.json)的 660 项；索引／登记分别 `12296fb339904853529c6fc5b723a15f953e71984f7a235a7b06d779aed25dc1`／`f3790514a95d4670712971fecc3bbd753d74f4475fca3574ac24704f17d74497`。[交接](../../../artifacts/B09/B09-FIX-2/20261127T123246Z-r58-digit-marker/R58-marker-review-handoff.md) `b58d16e60da7a6ebe19d3982648b71f854719a8df90485ddd6650d49bc97f55d`。 |

**不能把三个身份拼作一次通过。** 在原 §95 上的 [4 个隔离 RED](../../../artifacts/B09/B09-FIX-2/20261127T040000Z-r58-bounded/red/command.json) 为 4/0/4、exit 1，不是四次完整文件误收。§101 `331938ab…/1da4a157…` 首笔等号有根；[续笔取消](../../../artifacts/B09/B09-FIX-2/20261127T040000Z-r58-bounded/priority/uninvoked-cancelled/produce/stdout.log)实到报告预检，`JSON.stringify(Symbol)` 得 `undefined`，`Buffer.byteLength` 抛 `ERR_INVALID_ARG_TYPE`；1/0/1、无根，10 个未绑定文件不计完成。§102 `repair-feedback.ts:98–119` 在通用 JSON 分支**之前**消费标记，只对 string schema 返回计量、不把 Symbol 放进提示。原限同场景现确有根，另进程读出 `ANALYSIS_CANCELLED` 而非 TypeError；旧非零保留。

**运行口径。** 核对的是实现会话保存的原命令、日志、根、294 个根附件绑定及 16 个另进程读验的根摘要、原因和两种准入均为 false。控制 Node 来自入场所指的包内 `runtime/node.exe`，复核 SHA-256 `1c331340fa6cac5e4294725959070a143fa0507195a78ad77eed7943f719aac9`；`v24.22.2`／npm `11.6.2` 版本取保存收据，未重运行。§102 共 48 份 exit 0 命令：10 个优先生产／诊断组、2 个优先独读、14 对生产／独读、2 个隔离命令、6 个本地命令（含格式化、类型及双构建）；42 个具名／隔离命令的入口摘要与本地脚本相符。优先组合计 7 根／70 绑定，另有 8 个时钟诊断／32 绑定；后续 14 根／224 绑定，**总计 21 个完成生产根，非 21 次独读**。根内逐笔报告为 7 `accepted`、13 `partial`、6 `fatal`。基线隔离断言与 §101 RED 脚本同字节，在新冻 4/4；另 8/8，邻接五文件 319/319，无跳过、取消或零用例冒充。两次行政封存错误及一次派发前目录错误不算业务 RED。有限扫描 267 文件／0 发现非安全审计；保 [R54-06 的 §87 证据归类勘误](../../../artifacts/B09/B09-FIX-2/20261124T164258Z-r54-registration/section87-evidence-correction.md)，未重放旧错误材料。

### R58 处置及 R29 九项

- **R58-01：原顺序问题符合。** [分类生产对照](../../../artifacts/B09/B09-FIX-2/20261127T123246Z-r58-digit-marker/classification.test.mjs#L72)实际经 Host／临时 SQLite，保存同维 `l1,l3`、重复 raw、带缺证理由的模型项、随后一个 `owned-import`、人工 `review`；一笔首报 accepted，选中 `initial` partial。独立[业务历史](../../../artifacts/B09/B09-FIX-2/20261127T123246Z-r58-digit-marker/genuine/classification-publication/evidence/cases/conference-review/readback.json)为 1 Run／1 AI，父链、修订正文、note 和 paper 均有比对。两种逆序只是内存结构负例。R59-01 是继承**目标维度**，不是同维排序重犯。
- **R58-02～04：指定对照符合，完整续授判据仍冲突。** `v03-repair`／`v04-repair` 首报各只有目标 V03／V04，实量 raw/body 各为 **5,507/5,863 B**、**5,503/5,859 B**，均选 `repair_accepted`、1/1、比较与独立历史一致；二者不是 V01 共现对照。`repair-prefix` 的 D1 2/7、首报只在目标 n1 报 N01，实量 **5,789/6,187 B**，已过的 n0 原值与一条可共用引文的数字计量成立。`multiquote-repaired` 为 **6,466/6,972 B**；无证不拿修后目标或人工字段作首稿原值。文件能读上述失败评测，不是完整成功评测。R59-02～04 的额外条件分别见上。
- **R58-N1／N2：限定修正符合。** 新 N1 是合法布局（每区 2 个 claim、11 个 label、`l10`）的隔离断言，区分同成员反序与分区交错，不是整文件业务反例；旧超域正例不改。N2 的[当前说明](../status.json#L7853)已与 §102 指针相符，区分 §95/99、§101 停点及当时尚未独审的 §102，不据同步状态接受产品。

| R29 | 同一 §102 冻结的裁决 |
|---|---|
| 01 授予／派发 | **具名符合。** 首笔等号 1 授 0 调、`timed_out/unknown`，预留 4 请求／16 工具／65,536 tokens／$0.1；续笔取消 2 授 1 调，首笔小计 2／1／100／$0.0001，保续笔整额 2／15／65,436／$0.0999，整账 unknown。两根另进程实读，均 0/0。续笔等号、E−1 等计时诊断不作根。 |
| 02 见证／结算 | **具名符合。** 稀疏 `n/h=1/2` 可结，`1/3` 拒结；跨窗续笔 `2/32` 拒且保首笔小计；拒序、marker 各有原根。优先 10 组合计 15 个生产／诊断用例，不能把 8 个诊断或同进程读算作独立文件读，见证不是发票。 |
| 03 首因／封存 | **指定符合；另有缺证。** 首／续 G02、G03 各保原版本／scope 拒因，有 fatal 无 layout，已知结算、无 Result、0/0；两种 R01 保各自截断位且不发布。单笔首报 `accepted`、上下文未截断、实际为 `initial` partial **进事务后回滚且无 Result** 未取证。`w2-failure-evidence.mjs:710–720,782–808` 区分了“可能 partial”和“已证可投影”，事务拒分支仍只走后者；本冻 1/1 的成功提交不证明该分支能封存。保已有 `needs_evidence`，不另作第五项新 P2。 |
| 04 通知／财务／尾因 | **限所测符合；全配对缺证。** 稀疏／拒序、marker 和 `ordinary-fallback` 区分了可结、财务拒及普通内层尾因；本冻不能承接 §99 的整套通知故障对照。 |
| 05 未结预留 | **有 cap 的具名符合；无 cap/null、缺价与合法零价全配对缺证。** 未调用和 `ordinary-fallback` 均未吞既有小计或释放续笔整额。配置估价不是供应商账单。 |
| 06 详情覆盖 | **具名符合；完整截断配对缺证。** 有 D1 2/7 及派生背景无匹配 0/1 两种业务历史；R01 的 issue 截断不代表真实 parse／上下文截断。隔离 2/25 不是新冻生产根。 |
| 07 分类／人工 | **顺序正反与已发布组合符合；来源域仍冲突（R59-01），完整人工生命周期缺证。** 当前合法人工覆盖和缺证理由不代表改头前后所有旧 Run、手工修订和继承来源的配对。 |
| 08 修复／余额 | **指定状态、选块、数字前缀及足额／普通回退符合；必要尺寸判定仍冲突（R59-02～04）。** 同一 body 用于预留；既不以事后低用量补授，也不把本冻局部用例说成完整预算不足矩阵。 |
| N1 未续原因 | **缺证。** `label-domains` 是一次尝试政策；分类新案首报本就 `accepted`。都不是二次政策下精确余 1 请求且已发布可修 partial 的原因对照。 |

**平台、安全与交回。** 四源差异不改三端 IPC、存储迁移、备份或网络入口。历史一文一卡的标题／发表时间／有序作者／第一署名机构应实显或标缺，不拿导入时间替代；本冻分类读回不是这四项的 UI 验收。证据需绑定 PDF／版本／parse／block／页，不可靠坐标只定位到页；不能拼引文支持数值、单位与条件。人工修订不被 AI 覆盖；临时库行差不替代旧历史／人工生命周期。备份一致 SQLite 快照、先 GC 保护和固定对象、最后提交 manifest、恢复新目录并排除密钥；DOI 逐跳验证公网地址、固定已验地址及 TLS，与用户内网备份隔离。这些未变路径无本片新增运行证据。模型／通知／收据为 MIT 自造样本的合成模型、`memory`；Host、collector、临时事务与具名独读是实际入口，不是 SDK 退出、真实供应商或系统凭据验证。

按 [ADR003](../../adr/003-development-vs-release-validation.md) → [ADR002](../../adr/002-platform-validation-and-release-builds.md)，开发期 B02/B13/G-B 可用开发机的真实 Windows 包，仍需核包内 runtime 及适用系统凭据的单独授权、跨进程读、仅清自建条目。无预装 Node 的干净 Windows 在 V01/V02 独立 VM 与小范围分发验；macOS/Debian 原生验证延期，代码与独审不免。三端 Actions Release 产物与适用签名到发行阶段，构建不等于功能验证或发布授权。

**交回原 Orca Pi：登记 R59，只归属 §102，不覆盖 R58。** 保持 R30/R42 停线和 F06 暂停；先在共享契约中确认来源域、可证明的交集及同槽联合规则，再提交最小变更与可区分的合法／不相容对照方案，取得新授权后方可修订及取证。不自动再开同类补丁、重做旧冻或采 W1。FIX-2 `review`、B09 `blocked / needs_evidence`；[本冻正式状态](../../../artifacts/B09/B09-FIX-2/20261127T123246Z-r58-digit-marker/current-mandatory-status.json)：W1 **零探针、整文件 `not_run`**，正式全源／严格 A 九叶 `not_run`、计数及退出 null、0 正式工件；G-B/G-F/G-R `not_started`。完整 W2/M1/S1–S7、§50 双协议真实 SDK 终态／SDK-R、适用随包与外证、F09/F11、F10 新 D2、成功准入及发行均未放行。本审仅追加报告，未执行项目、测试、构建或 verifier，未开库、联网、读取凭据、改 status/Gate 或写 Git。

## R60 — §104：R59 四项修订及 R29 同冻限定复核（2026-11-27 UTC）

**结论：`changes_requested`，只归属 §104。** R59-01～04 的原问题在各自具名范围内符合。仍有六项可由现有材料判定的静态 P2：三项关系到历史分类能否来自真实发布者，三项关系到文件所称的修复提示尺寸是否可能。另有一项 P3 证据计数口径。没有观察到实际错写、超支、多派发或成功准入；不能把这六项写成六个新业务 RED。R59 仍是对 §102 的审查，不重开 §101 的续笔取消 TypeError，不覆盖原非零工件。

### 尚须修订：W2 存储历史与文件的共用判定

以下 `host/` 指 `services/host/src/analysis/`。存储发布在 [database.ts:970–999](../../../services/host/src/storage/database.ts#L970) 取当次源，并在 [result-v2.ts:787–813](../../../services/host/src/analysis/result-v2.ts#L787) 重算分类。历史拿到的是原绑定 parse、不是旧书目头（[database.ts:833–855,877–891](../../../services/host/src/storage/database.ts#L833)）；文件读端也调用[同一 Result3 结构检查](../../../tools/analysis/w2-failure-evidence.mjs#L880)。下面三种矛盾都不需要知道当年的书目内容，不是要求以今天的值重算旧 Run。

1. **R60-01 · P2｜继承项的 `sourceRef` 没有被限定为书目记录 ID。** [source.ts:27–37](../../../services/host/src/analysis/source.ts#L27) 从经过 `assertBibliography` 的记录取 `b.id`；[classification.ts:100–121](../../../services/host/src/analysis/classification.ts#L100) 对三个映射目标和另存的 `subject` 都原样写 `old.recordId`。其域是 [paper.schema.json 的 `id`](../../../packages/contracts/schema/paper.schema.json#L43)，而不是任意本地标识。`result-v2.ts:651–661,686–696` 只排除等于本 Run 的来源，继承项其余沿用 [Result 的宽 `sourceRef` 域](../../../packages/contracts/schema/analysis-result-v2.schema.json#L621)。例如其余字段与来源分组都相容的旧条目，若 `sourceRef` 是普通单词而非书目 UUID，就不可能由这条发布路径生成，结构分支却没有据此拒绝。**最小修订：**在显式 W2 存储分支，对可见旧候选及 `unmappedLegacySubjects` 共用书目 ID 的原格式判据；不查该 ID 今天是否存在，不把它限死为 v4，不改本 Run 模型来源或旧 Result2。

2. **R60-02 · P2｜一个旧 subject 也可以在历史结构中被标成“已截断”。** [发布者](../../../services/host/src/analysis/classification.ts#L117) 先保存前 1,000 个，遇到第 1,001 个才置 `legacySubjectsTruncated=true`。与各维的 `candidateCount/truncated` 检查不同，[存储结构检查](../../../services/host/src/analysis/result-v2.ts#L686) 仅遍历旧 subject 的字段；[schema](../../../packages/contracts/schema/analysis-result-v2.schema.json#L751) 的布尔值与数组长度独立。本冻 `inheritance` 实物是 **1 条、false**；同样的可见数量与 **true** 不相容，即使每条本身都合法。**最小修订：**复用发布上限，核 `true ⇒ 已保留上限条数`，不反推“刚好满就一定截断”，不删除旧 subject。在原分组函数区分恰满／溢出即可；不要为整文件正例突破 Result3 的 49,152 B 限额。

3. **R60-03 · P2｜手工展示值的数组被拿来与自身比较，漏掉了写端已有的非空白约束。** [人工入口](../../../services/host/src/library/library-service.ts#L196) 在提交前用 [assertLibrarySettings](../../../services/host/src/library/metadata.ts#L100) 排除任何 `!x.trim()` 的元素；空数组本身合法。[result-v2.ts:598–608](../../../services/host/src/analysis/result-v2.ts#L598) 在 `field.manual` 时把 `field.values` 作为 override 交给 [projectAnalysisClassificationDimension](../../../services/host/src/analysis/classification.ts#L32)，得到同一组展示值，Result schema 仅要求字符串非空。故在可人工覆盖的 `articleForm`，`manual=true, values=[' ']` 不是库中可保存的选择，但不会因该矛盾被结构检查拒绝。**最小修订：**共用人工展示值的元素谓词，验证而不修改保存值；保 `manual=true, values=[]`、合法值的原顺序／原字节及与模型候选不同的人工选择。不按模型标签的规范化或证据要求审人工值，也不从可继承目标维集合反推所有人工权限。

### 尚须修订：续授尺寸的必要条件

令 `L=raw`、`C=body−13`、`g=2L−C`。写端对**实际同一提示**做预算检查并量两种宽度（[orchestrator-v2.ts:485–514](../../../services/host/src/analysis/orchestrator-v2.ts#L485)）；文件在[有两笔时](../../../tools/analysis/w2-failure-evidence.mjs#L624)按首报核尺寸，有 Result 再用[已绑定的保护槽](../../../tools/analysis/w2-failure-evidence.mjs#L902)收紧。下列是 [repair-feedback.ts:330–359](../../../services/host/src/analysis/repair-feedback.ts#L330) 的判据过松，不是说保存的三组实测字节对有误。

4. **R60-04 · P2｜标题出现次数已经算对，非 D1 详情的标题宽度却仍按普通正文、空预览计。** [collector](../../../tools/analysis/collect-contract-evaluation.mjs#L154) 的 W2 存储路径也允许 `metadata` 等详情。[同一 builder](../../../services/host/src/analysis/context-builder.ts#L249) 的 `metadata` 只选以 `metadata/title/abstract` 开头的块；这几种匹配至少有 5 个不被 JSON 转义的字节，且位于预览的首个分隔符和 40 B 裁剪之前。条件：可修首报、该 scope、`S=T=I=1,truncated=false`。正文和预览各出现一次，二者内容至少 **10 B**；[尺寸投影](../../../services/host/src/analysis/context-builder.ts#L220) 却给两处 `1+0 B`，还在 `repair-feedback.ts:303–313` 抹去那个正文占位的非扩张量。光这两处的 raw 下界即少至少 **9 B**。本冻 `no-heading-match` 是 background 的 `S=0`，不能排除 `S>0` 的矛盾。**最小修订：**由实际详情匹配器共用每个 scope 可证的最短前缀宽度，分别用于已选正文和保证覆盖的预览，沿用交集下界；不猜成员，不给 overview 的任意入选块强加标题。保无匹配和索引外入选对照。

5. **R60-05 · P2｜N05 的两个见证不只在不同位置，它们的字符串内容也必须不同。** [numberRules](../../../packages/contracts/src/analysis-contract.mjs#L591) 要求两个匹配同一 `rawText` 的 quote 分别支持单位、条件，却没有一个同时支持。相同的字符串不可能有不同判定。如果两条内容在内层 JSON 中各只有 1 B，而两条都完整包含同一段带数字 raw，那就只能是**同一个 ASCII 数字**，与 N05 矛盾。故这两份 quote 内容合计至少 3 B，而非 2 B（不含各自字符串引号）。[validation-report.ts:459–465,625–638](../../../services/host/src/analysis/validation-report.ts#L459) 保住了两个数字位置；[repair-feedback.ts:116–125,181–188](../../../services/host/src/analysis/repair-feedback.ts#L116) 对两条各给 1 B，未计合计的额外宽度。新[隔离断言](../../../artifacts/B09/B09-FIX-2/20261127T141718Z-r59-bounded/predicates.test.mjs#L36)还要求去掉 issue 列表后的 N05 与普通两引文控制具有同样的 raw/body 下界。**最小修订：**对该槽两引文合计的 `L/C` 下界至少各补 1、`L+C` 至少补 2，或用等价的共享分支约束；不凭此断言额外字节必不转义。多个 number 可复用同一对，按最大必要量计一次；原槽确宽仍替代估算，不指定哪条较长，不拼引文。

6. **R60-06 · P2｜已证 V05 的缺证理由仍按任意 nullable string 衡量。** [claim 遍历](../../../services/host/src/analysis/validation-report.ts#L995)及[标签遍历](../../../services/host/src/analysis/validation-report.ts#L1054)只有在无 evidence/ID 且理由 `trim()` 后为空或为 null 时才报 V05。[传输 schema](../../../packages/contracts/schema/analysis-candidate-v2.schema.json#L149) 不允许空字符串。故对完整首报的该槽，理由与 R59-04 的 text 一样，只剩 null（`g=4`）或非空纯空白（`g≥1`，包括转义 TAB）。但 `validation-report.ts:596–606` 对 V05 仅从 `evidenceDeclaredSlots` 删除；[evidenceFloor](../../../services/host/src/analysis/repair-feedback.ts#L189) 随即走普通 `required`，理由的 `g` 仍可取 0。此处是**理由**，不需要同槽 V01 或 V04；[共享契约 §4](../../design/b09-fix-2/r41-shared-contract.md#L174)已明列此域。**最小修订：**对完整、已绑的显式 V05 给该槽理由复用 `blankOrNull` 两分支，区分 claim/label 和原报告是否完整；未证 V05 不据此猜理由。保合法 null／空白和无 V05、有理由的原语义。对文件的 `body ≤ 2×raw+13−gmin` 收紧，不改变 Host 的实际授予、首因或收据。

### 冻结、归属与证据真实性

**身份。** 本会话未参与 §103/104 的实现、制样、执行或冻结；沿用的是 R58/R59 **审查**上下文，不是实现上下文、R57 审查者或新增的第二位独立审查人。可见 shell 元数据 `openai-codex/gpt-6.2-astra`、`01a2184a-ec2a-73b2-b0e1-0ea90540ca23`；实现[入场记录](../../../artifacts/B09/B09-FIX-2/20261127T141718Z-r59-bounded/entry.json)为 `openai-codex/gpt-6.2-sol`、`01a21b1b-1cb3-7449-9240-921744a2e96b`。这些不是身份认证。本审没有切模型或委派。按 ADR003 → ADR002、`AGENTS.md`、[status](../status.json#L11877)、[轮次 §103–104](../rounds/B09-FIX-2.md#L1086)、[current](../rounds/B09-FIX-2-current.md)、[B09 计划](../../plans/v0.1-harness-plan.md#L285)、[FIX-2 计划](../../plans/2026-11-15-b09-fix-2.md)及[执行修订](../../plans/2026-11-18-b09-fix-2-execution-amendment.md)定位。验收按 [R59 专项计划](../../plans/2026-11-27-b09-r59-inheritance-and-bound-facts.md)、[R29 九项](../../plans/2026-11-20-b09-r29-cross-layer-acceptance.md)及 [ADR013](../../adr/013-analysis-contract-and-attempt-lifecycle.md#L73)。

| 审查前实物 | 只读重算（SHA-256；非实施者自报通过） |
|---|---|
| Git | `main`，HEAD `419323634caa5a0141882bf9567b378fd05209ee`，比**本地** `origin/main` 领先 1，index 空。29 项 tracked 变化；禁 ext-diff/textconv、排敏实际 `git diff HEAD --binary` 为 1,709,616 B／`dfe6c5c4eec1836944b46bdac25585306538afa573c5ac02f3c58c6e21bcb2ef`，排除三份登记文档仍为 `2f13e540416258969f939179e8e4694d1313ffdf40c358fe8c1b68347cbdfe91`；`diff --check` 干净。这不是 §104 的产品补丁。 |
| 未跟踪与历史 | 364 个路径，实核 363 个非敏感文件，映射 `aeacce78c969fa8119736d2f1c4cc07372433e5709c22efe945a6d44ec1aa8c5`，排除本报告 `1b1dae7bf8b827456c8399237590870d914bdbe4d00fee4881f7b26e8193815c`；不读/hash 排除项。相对 §103 入场仅新增专项计划（`2a506032a880dcb55eef772c831dd87a7a6f438ae2916686e4bcc8897e356032`），无删除；已有的五个未跟踪源、两份未跟踪轮次文档改变，tracked `status.json` 另属登记。`artifacts/` 被 Git 忽略，单独核实物。R1–R59 原报告 4,325 行、1,166,296 B／`9e417a1e7e07ad95a9d32c77a2394afb2dc3cf272f407a35793913c058a1b893`；其中 R1–R58 前缀仍为 `45b0c95588562125ada98e64da188bed204a959a20f6393b298090c069d93473`。 |
| 本次实差 | 从 `before/` 五份物理源前像与当前文件逐一重建 [R59-W2-source.diff](../../../artifacts/B09/B09-FIX-2/20261127T141718Z-r59-bounded/R59-W2-source.diff)，12,055 B／`a32a71c851af89150743495319844cd86197091389735e50ceb907477bb6ad57`，逐字节相同。五源限 `host/{classification,context-builder,repair-feedback,result-v2,validation-report}.ts`；另核三份行政前像。不把既有主机、平台、依赖或其它 dirty 源归给本轮。 |
| 源、构建与索引 | 独立枚举 298 个源并核 1,655 编译输入／160 输出；source `c30a7ae6e79316d43cf524fefd4671475fc8797fd3300c70ca6cb315353b52eb`、build receipt `5fbcfefc9943a216a3995f31059d440f28d7f0a9c61ce9c00c65c397cdd3818e`。[冻结清单](../../../artifacts/B09/B09-FIX-2/20261127T141718Z-r59-bounded/source-freeze.json) `f0f115ac353f07cce58854c376fbc9bcbffc80aec63e61f8ee28a01082575b60`；[验证摘要](../../../artifacts/B09/B09-FIX-2/20261127T141718Z-r59-bounded/validation-summary.json) 558 项／`95d3bc8a7d087624e02775d2764d3d05ec221cea7e1ed1c68077ef1c303bab65`；[最终登记](../../../artifacts/B09/B09-FIX-2/20261127T141718Z-r59-bounded/post-registration.json) 560 项／`3c06741727a44cc4e1e596afe8235d8ffc512ad84827072be4628c9cef9bcefc`；[实施交接](../../../artifacts/B09/B09-FIX-2/20261127T141718Z-r59-bounded/R59-review-handoff.md) `641f8271a069ed28dbcc31dd6ccff598d2994063a75bc7922be82009eb3140ab`。§101/102 原登记 70／662 项仍匹配，不继承其运行。 |

**R60-N1 · P3｜“39 条新冻命令”应区分建设收据与冻结后命令。** [§104](../rounds/B09-FIX-2.md#L1092)与 `status.r59Validation.newSourceNodeCommandsExitZero` 的 39 个 exit 0 是整改侧的真实总数，不是 39 条前后都在最终 source/build 的执行。按原 `pre.json → command.json`：[`format-write`](../../../artifacts/B09/B09-FIX-2/20261127T141718Z-r59-bounded/local/format-write/pre.json) 从 `6218e911…` 到最终源，仍是旧 build；`type` 是最终源＋旧 build；`build --reproducible` 才由旧收据转到新收据，保存输出为两次输入／输出哈希相同。**其余 36 条**前后同冻，优先组先结束（14:32:35 UTC），其后才有四隔离 GREEN、兼容及新案。另有旧 §102 的 [RED](../../../artifacts/B09/B09-FIX-2/20261127T141718Z-r59-bounded/red/command.json)，4 测／0 过／4 败、exit 1，分别是来源接受、预览 `[4,0]` 和两个宽度差 0 的断言失败，非环境错、非四次非法文件准入。**最小修订：**下次登记写为“旧 RED 1；整改侧 3 条准备／构建＋36 条前后同冻，合计 39 个零退出”，不改旧命令、计数或工件。

复核了 40 份命令收据、日志计数及其中 35 份具名脚本的实际指纹。控制 Node 为入场指向的 `runtime/node.exe`，字节哈希 `1c331340fa6cac5e4294725959070a143fa0507195a78ad77eed7943f719aac9`；`v24.22.2`／npm `11.6.2` 据保存收据，未重运行。新冻原断言 4/4、额外隔离 6/6；[邻接七文件](../../../artifacts/B09/B09-FIX-2/20261127T141718Z-r59-bounded/local/adjacent/vitest.json) 349 个实记 passed，无 pending/todo 或失败 suite。具名测试不是 W1 整文件；原限适用前置 30 s／每测 35 s／每案 170 s，无复试。

17 个完成的失败评测根，逐项核了 **243** 个附件绑定：优先 7 根／70、五个新案 5／85、五个原案 5／88。另有 8 个时钟诊断／32 绑定，不是根。逐笔报告 11 accepted、9 partial，本冻**没有 fatal 报告**。12 次另进程文件读＝优先 2＋新案 5＋原案 5，根字节摘要、原因一致，`failureReadable=true`、`contractAdmission=false`、`providerLiveAdmission=false`。另进程读原文件与从临时 SQLite 独立读业务历史是不同观察。生产用固定 MIT 样本，模型、通知、结算输入为 `memory` 合成 fixture；Host、collector、临时事务及所列独读是真入口。不是线上 SDK、系统凭据或供应商账单。

### R59 处置与 R29 九项裁决

- **R59-01 具名符合。** 两个自由文本维的非法继承在内存结构层被拒；未重封负例根。新 [inheritance 原件](../../../artifacts/B09/B09-FIX-2/20261127T141718Z-r59-bounded/genuine/inheritance/evidence/cases/conference-review/result.json)实存三个合法继承目标、另列一条旧 subject、本 Run 的 `l3/l4`、人工 `articleForm=['review']`；与[独立历史](../../../artifacts/B09/B09-FIX-2/20261127T141718Z-r59-bounded/genuine/inheritance/evidence/cases/conference-review/readback.json)一致，1 Run／1 AI、父链与修订正文一致、note/paper 保留。原顺序对照仍有同维 `l1,l3` 在继承项之前。
- **R59-02 具名符合。** `I=min(T,24)`，D1 部分索引按 `max(0,I+S−T)`，完整且截断的额外匹配只进预览，不重复计入正文。[2/25 实物](../../../artifacts/B09/B09-FIX-2/20261127T141718Z-r59-bounded/genuine/index-2-of-25/evidence/R59-observation.json)是派生分块的 25 总／24 索引／2 入选、相交恰 1，`initial` partial、1/1、**`repairPrompt=null`**；证明该交集可达，不是原生 parser，也不是该形状的双笔续授实量。可空交集、完整漏选、无匹配及 overview 的范围见[隔离对照](../../../artifacts/B09/B09-FIX-2/20261127T141718Z-r59-bounded/compat.test.mjs)。
- **R59-03/04 原数字位置与同槽 text 分支符合。** [五个合法用例的生产入口](../../../artifacts/B09/B09-FIX-2/20261127T141718Z-r59-bounded/genuine.test.mjs#L84)没有改规则：`n05-repair` 首报只在 `s0.c1.n0` 报 N05，实量 **5,628/6,008 B**；`blank-null`／`blank-whitespace` 同槽 V01/V04，分别 **5,627/6,015**、**5,631/6,023 B**。三案均次报 accepted、`repair_accepted`、比较与独立历史一致，各 1/1。普通 span 取一条、同槽多 number 可共用两条；仅 V04 的 `v04-repair` 仍为 **5,503/5,859 B**，不据异槽或单 V01 推断 blank。其余原案 `repair-prefix` **5,789/6,187 B**、`multiquote-repaired` **6,466/6,972 B**。均非成功评测准入。

| R29 项 | 本次裁决（只限 §104） |
|---|---|
| 01 授予后未调用 | **具名符合。** 首笔等号一授零调 `ANALYSIS_TIMEOUT`，整笔预留 4 请求／16 工具／65,536 tokens／$0.1；续笔取消两授一调 `ANALYSIS_CANCELLED`，小计 2／1／100／$0.0001，续笔整额 2／15／65,436／$0.0999 未释放；整账 unknown，两根独读、0/0。时钟组的 E−1、等号等诊断不充文件根。 |
| 02 见证与结算 | **具名符合。** 稀疏 `n/h=1/2` 可结，`1/3` 拒结；跨窗续笔 `2/32` 拒且保首笔小计；另有拒序与 marker 对照。同冻优先 10 组＝15 个生产／诊断用例＋2 次另进程文件读。见证不是发票。 |
| 03 首因／回滚 | **缺证，具名首因保留。** 有财务拒、未通知普通尾错的 `fallback_previous`；无本冻首／续 G02/G03 全组。`inheritance` 是未截上下文、单笔首报 accepted 的 `initial` partial，但它成功提交 1/1；未证这一路径**真进事务后回滚且无 Result**仍能封存。[事务拒分支](../../../tools/analysis/w2-failure-evidence.mjs#L782)仍区别 `canProject` 与仅可能 partial。既不以零行差代回滚，也不另列静态 P2。 |
| 04 通知／尾因 | **全配对缺证。** 有稀疏、拒序、marker 及 `no-heading-match` 的普通网络尾因，未在 §104 完成缺终态通知／usage=null／未通知全配对。不借 §99 或 §102 原件补齐。 |
| 05 未结预留 | **有 cap 的具名符合；全配对缺证。** 优先拒结／取消保留已知小计和未结整额；无 cap/null、缺价与合法已结零未同冻成组。 |
| 06 上下文覆盖 | **具名符合；原生完整配对缺证。** 有正常 D1 2/7、派生 2/25 截断与 background 0/1 无匹配，后者普通尾错回退。不能用集合宽度断言或 issue 截断证明原生 parse 与各上下文截断分路。 |
| 07 分类／人工 | **仍冲突（R60-01～03）；完整人工生命周期缺证。** 新合法继承、模型有理由缺证和人工展示组合成立；不证明来源／标志／人工值均可产生，更不是改头前后旧 Run、人工修订及重跑保护的全配对。 |
| 08 修复／预留 | **仍冲突（R60-04～06）；完整不足矩阵缺证。** 有两笔足额实量、单次及普通回退对照；三个新增必要界均只用文件已有事实。不能拿事后低用量补授，也不把量宽相容当充分授权。 |
| N1 未续原因 | **缺证。** 首报本已 accepted 的单笔及 maxAttempts=1 均不是二笔政策下“精确仅余 1 个请求且已发布可修 partial”的未续原因。 |

**其它边界。** 五源差异没有改变三端 IPC1、迁移、网络或备份协议。本冻非三端应用实测：历史一文一卡的标题／发表时间／有序作者／第一署名机构须显示或标缺，不以导入时间、猜测单位代替；读历史不应触发重分析。证据须绑 PDF 哈希、版本、parse、block、页，坐标不可靠降为页级；不拼接引文证明数字、单位、条件。保留 AI 与人工分支、notes／人工元数据和分类，不能以一组行差代完整人工保护。备份须一致 SQLite 快照、先保护 GC 并固定对象、最后提交 manifest、恢复新目录且排除密钥；DOI 逐跳核公网、固定已验地址与 TLS，不与内网备份混同。这些未变路径本片无新的功能或安全验收。

按 [ADR003](../../adr/003-development-vs-release-validation.md) → [ADR002](../../adr/002-platform-validation-and-release-builds.md)，B02/B13/G-B 开发期可用真实 Windows 开发机随包；包内 runtime、适用系统凭据的单独授权、跨进程读取、仅清自建条目仍必需。干净无预装 Node 的 Windows 在 V01/V02 独立 VM＋小范围分发验；macOS/Debian 原生延期不免实现与独审。适用签名与三端 Actions Release 产物在发行阶段；可复现构建不等于功能通过或发布授权。

**交回原 Orca Pi 实现会话登记 R60。** 保 R30/R42 停线、F06 暂停；先把上述可见字段与计量约束写清为共享判据，给出最小修订、可区分的合法／矛盾对照及执行范围、副作用、限额和停线条件。§103/104 授权已消费，另获授权才可修改或运行；不改旧冻、造反例整根、自动开新轮或推 Gate。FIX-2 `review`、父 B09 `blocked / needs_evidence`；[正式状态](../../../artifacts/B09/B09-FIX-2/20261127T141718Z-r59-bounded/current-mandatory-status.json)仍为 W1 **零探针、整文件 `not_run`**，正式全源／严格 A 的 B01–B09 九叶 `not_run`、计数与退出 null、0 正式工件；G-B/G-F/G-R `not_started`。完整 W2/M1/S1–S7、成功准入、§50 两协议锁定 SDK 终态（ACK 非 Host 接受／settled）、SDK-R、适用包及外证、F09/F11、F10 新 D2 与发行均未放行。本审只追加此报告；没有运行项目、测试、构建或 verifier，没有开库、联网、读取凭据、改 status 或写 Git。

## R61 — §106 接管 1/10：R60 六项、命令分账与 R29 同冻复审（2026-11-27 UTC）

**结论：`changes_requested`，只归属 [§106](../rounds/B09-FIX-2.md#L1105) 的 `8635d4a4… / b98e361b…`。** R60 六项的原反例与具名合法对照已得到区分，R60-N1（P3）的命令分账正确。不能由此确认所有历史来源或提示宽度均可由 Host 产生。以下 **7 项 P2 是静态发现**：R29-07 三项、R29-08 三项、相邻 R29-06 一项。最直接的兼容问题是：书目允许保存的普通标签字符串，可以使一笔本来能发布的分析在生成 Result3 时被拒。没有观察到实际旧库损坏、错误落库、超支、多派发或成功准入；没有制作矛盾整根。R60 仍审 §104，R59 仍审 §102，§101 的原非零停点不重开。

### 需要修订：来源、计量和带源历史

以下 `analysis/` 指 `services/host/src/analysis/`。当次发布[取真实源及 context](../../../services/host/src/storage/database.ts#L967)；[历史读](../../../services/host/src/storage/database.ts#L850)持原文档及 parse，不持当年的 `labels/overrides`；[文件读](../../../tools/analysis/w2-failure-evidence.mjs#L880)核所存 Result3 结构。三者不能互相冒充。

1. **R61-01 · P2 · R29-07｜合法旧标签可以被映射成非字符串，挡住新 Run 发布。** [书目 `rawLabels.value`](../../../packages/contracts/schema/paper.schema.json#L137)允许非空字符串；[取源](../../../services/host/src/analysis/source.ts#L27)不把标签值当对象键。例：可继承的 `articleForm` 旧值为普通文本 `constructor`。它不是分类别名，但 [normalizeAnalysisLabel](../../../packages/contracts/src/analysis-contract.mjs#L519) 在普通对象上用属性查找，得到继承的函数而非字符串 `unknown`。`__proto__` 同理可得对象。这里是**读取错误类型**，不是原型写入。[继承分组](../../../services/host/src/analysis/classification.ts#L102)把返回值直接写入 `normalizedValue`；[Result3 生成与自检](../../../services/host/src/analysis/orchestrator-v2.ts#L657)不能产出符合 [Result 字符串域](../../../packages/contracts/schema/analysis-result-v2.schema.json#L611)的结果。独立于书目 ID 是否为合法 v8，也不需要模型报 C01。**最小修订：**让显式 W2 继承发布与结构复核共用只认别名表自有项、始终返回字符串的映射；可复用 [normalizeRawLabel 的自有项查询](../../../packages/contracts/src/analysis-contract.mjs#L653)，保留原 raw、旧来源及 `normalizationReason='legacy'`。对照已知别名、普通未映射值和与对象属性同名的旧值；不要全局改写旧 V1 候选的拒绝规则或清洗库内原文。

2. **R61-02 · P2 · R29-07｜书目 UUID 各自合法，不等于来自同一次书目遍历。** [书目主键](../../../services/host/src/storage/migrations/001-initial.sql#L5)唯一，[按 rowid 的单次遍历](../../../services/host/src/storage/database.ts#L661)逐条检查行 ID 与正文 ID；`source.ts:27–37` 一次取完该记录的 rawLabels。[发布者](../../../services/host/src/analysis/classification.ts#L102)保持这个顺序，将标签分流至映射维或另列的旧 subject。因此在同一输出列表里，忽略本 Run 模型前缀后，旧 `sourceRef` 可有 `A,A,B`，不能有 `A,B,A`；若两份列表都可见 A、B，也不能一份证明 A 先于 B，另一份证明 B 先于 A。A、B 可都是合法书目 UUID，各项 raw 和计数都相容。[结构检查](../../../services/host/src/analysis/result-v2.ts#L593)核模型槽递增、继承在后、来源域和分组值，`:695–707` 逐条核 subject；没有检验可见顺序是否来自同一个记录序列。**最小修订：**只在显式 W2 存储来源上，用可见旧项的 `recordId` 建立共同先后约束，连续同 ID 合并，无循环才相容。保同记录不同 `source`、重复值、跨维复用同 ID 与截断前缀；不按 UUID 字面排序，不查今天的 rowid，不重建不可见后缀。

3. **R61-03 · P2 · R29-07｜人工数组的元素合法，人工标志本身仍可能没有写入来源。** [setClassification](../../../services/host/src/library/library-service.ts#L196)及[设置 schema](../../../packages/contracts/schema/classification.schema.json#L121)只接收 `publicationVenue/articleForm/researchNature/subject`；[快照](../../../services/host/src/analysis/source.ts#L63)把该设置交给 [override 取值](../../../services/host/src/analysis/classification.ts#L124)。前三者分别能影响 `venueType/articleForm/researchTypes`，旧 `subject` 不会转为 `topics` 或 `disciplines` 的 override。在**此数据库写入来源**下，`topics.manual=true, values=[]` 不可能；[结构端](../../../services/host/src/analysis/result-v2.ts#L593)却只检元素非空白，再把该数组作为 override 与自身比较。本冻 `history-empty-override` 证明的是 **articleForm** 可空，不是五维都有人工入口。**最小修订：**按真正的设置键和 override 取值规则共享人工来源判据，不以“可继承维”代替权限表。不禁自由文本维的本 Run 模型项，保合法人工空数组、边缘空格、原序及旧 subject；不以今日人工头审旧值。若另有能发布人工自由文本维的来源，应先按其版本和入口区分，不能把本限制套给它。

续授下面令 `L=raw`、`C=body−13`、`g=2L−C`。[Host](../../../services/host/src/analysis/orchestrator-v2.ts#L489)核实际完整提示才决定续授；[文件首报检查](../../../tools/analysis/w2-failure-evidence.mjs#L624)及[有 Result 的保护槽复核](../../../tools/analysis/w2-failure-evidence.mjs#L902)只应拒绝已经可证不可能的量，不从少量实测猜原文或费用。

4. **R61-04 · P2 · R29-08｜四个详情标题的词边界还保证一个字节。** [detailHeading](../../../services/host/src/analysis/context-builder.ts#L250)取最短**字面**前缀，但实际匹配器是 `^(…)\b`、标志 `i`。`背景/方法/结果/局限` 各 6 个 UTF-8 字节，最后一个汉字不是 JS 的 word 字符；要在这里满足 `\b`，紧随其后的必须是一个 ASCII word 字符。该字节不转义，也不可能是[预览的 `. : LF` 分隔符](../../../services/host/src/analysis/context-builder.ts#L341)，七字节前缀在 40 B 裁剪内。这四个 scope 的其它英文备选也都至少 7 B。因此 `I=S=T=1,false` 时正文与预览合计至少 **14 B**，不是 12 B；`L/C/g` 各少计至少 2。现有[隔离对照](../../../artifacts/B09/B09-FIX-2/20261127T153641Z-r60-bounded/compat.test.mjs#L59)用 `背景A` 等通过 matcher，却期望宽度 `[6,6]`。**最小修订：**从同一前缀及其终端边界取实际可达的最小宽度，再乘原来保证的出现次数；不改 matcher。保 `TITLE` 恰为 5 B、`D1` 恰为 2 B、不匹配的独立中文词和可能为零的交集；不对全部 scope 一律加一。

5. **R61-05 · P2 · R29-08｜overview 无标题保证，但同一块的正文与预览有联合宽度保证。** [builder](../../../services/host/src/analysis/context-builder.ts#L341)在 overview 用整块作正文、`clip(text,160)` 作预览。若两者都出现，预览非空则两处内容各至少 1 B；若预览为空，[clip](../../../services/host/src/analysis/context-builder.ts#L120)的超限循环不可能裁到空（末次裁剪后再去尾 high surrogate 仍至少 155 B），未裁时只能去掉唯一的尾 high surrogate，正文内层 JSON 内容已占 6 B。故一对的 `L/C` 都至少 2 B，不是“正文 1＋预览 0”；**不推出该预览必非空或 g 必增**。[fixtureContextJsonFloor](../../../services/host/src/analysis/context-builder.ts#L221)在 overview 把 `titleFloor` 设为空，[合计处](../../../services/host/src/analysis/repair-feedback.ts#L311)没有补此联合量。取 `I=S=T=1` 即见差别；本冻优先组还有真正的 overview `S=T=7` 续次，但真实尺寸够大不测试临界界。[共享设计 §4.1](../../design/b09-fix-2/r41-shared-contract.md#L164)已区分这两个分支。**最小修订：**对 `J≥max(0,I+S−T)` 个保证双属的块，以联合下界**替换**已计的单处量；无其它确值时 `L/C` 各至少再加 J，`L+C` 加 2J，不重复加引文或假定成员。保可空交集、单属块、detail 首段及可能的空预览。

6. **R61-06 · P2 · R29-08｜同槽 C01/rawValue 也证明一个非扩张字节，不能被 V05 理由的修复盖过。** [标签规则](../../../services/host/src/analysis/validation-report.ts#L1064)和 [normalizeRawLabel](../../../packages/contracts/src/analysis-contract.mjs#L653)说明：在 `topics/disciplines` 完整首报有 `C01/rawValue` 时，经 NFKC、trim、lower 的自由文本没有非空白内容。[原 rawValue](../../../packages/contracts/schema/analysis-candidate-v2.schema.json#L280)非空。如果其内层 JSON 字符串内容对 `g` 的贡献为零，那些编码字节只能全为被外层转义的引号／反斜杠；这样的非空原串在上述归一化后仍非空白，与 C01 矛盾。故该 **rawValue 自身** `g≥1`，不论它是否另报 V05。[现投影](../../../services/host/src/analysis/repair-feedback.ts#L289)只带 dimension，未知 rawValue 走 `:153–160` 的 `g=0`。本冻[原断言](../../../artifacts/B09/B09-FIX-2/20261127T153641Z-r60-bounded/predicates.test.mjs#L62)量的是同一 C01 控制上增删 V05 的差，不能验证 C01 基线。**最小修订：**仅在已绑完整首报的显式 C01/rawValue 槽使用已证非扩张量；若同槽另有 V05，分别计 rawValue 和理由两个位置。保持 C01/dimension、普通可含引号的标签、截断报告及确宽替代原义，不把原串反推成某个空白字面量。

7. **R61-07 · P2 · R29-06（相邻）｜有原 parse 的历史仍可把“必选入”的短块说成跳过。** [带源复核](../../../services/host/src/analysis/result-v2.ts#L757)只验 `S≤M` 与 `truncated=(T>24 || S<M)`。以 methods、页 0、唯一绑定块正文 `Methods` 为例，`T=M=1,S=0,truncated=true` 满足这两式。但[该运行入口](../../../services/host/src/analysis/orchestrator-v2.ts#L172)没有覆盖 16,384 B 上限。仅按[本版模板及字段上界](../../../services/host/src/analysis/context-builder.ts#L134)作字节运算：尝试加入此块，含模板和引导 2,021 B，四个作者槽、十位作者总数、较长布尔值及空元数据串的**整串**为 2,729 B；八个可裁字符串的字节帽合计 `512+4×128+32+16+512=1,584`。即按每字节最多 6 倍 JSON 编码、再给八处 nullable 各留 2 B，也至多 **12,249 < 16,384 B**。这笔不可能跳过；无需知道当年论文标题。发布事务还核了真实 context，不能拿这道保护代替历史入口。[设计 §4.2](../../design/b09-fix-2/r41-shared-contract.md#L203)已规定带源必选/必跳过界。**最小修订：**在带源 W2 历史用同版 builder 的可证明选择数界；这个单块只需核“最宽仍放得下”，一般情形保守判断。保持无匹配、确实放不下、旧元数据不足以决断时的合法分支；无源文件不据此猜块正文或复演 parse。本项不是把缺少原生截断测试本身报为 P2。

### 实物归属及执行证据

**身份与范围。** 此原 Orca 审查会话未参与 §105/106 实现、制样、运行或冻结；沿用 R58–R60 的审查上下文，并非第二位独立审查人。可见 shell 元数据 `openai-codex/gpt-6.2-astra`、`01a2184a-ec2a-73b2-b0e1-0ea90540ca23`；[实施入场](../../../artifacts/B09/B09-FIX-2/20261127T153641Z-r60-bounded/entry.json) 为 `openai-codex/gpt-6.2-sol`、`01a21b1b-1cb3-7449-9240-921744a2e96b`。均非身份认证。没有切模型、建 Agent/worktree 或运行项目、测试、构建、verifier。依据 ADR003 → ADR002、`AGENTS.md`、[status](../status.json#L11878)、[轮次](../rounds/B09-FIX-2.md#L1099)、[current](../rounds/B09-FIX-2-current.md)、[§105 判据](../../plans/2026-11-27-b09-r60-shared-history-and-prompt-floors.md)、[R29 九项](../../plans/2026-11-20-b09-r29-cross-layer-acceptance.md)、[执行修订](../../plans/2026-11-18-b09-fix-2-execution-amendment.md)与 [ADR013](../../adr/013-analysis-contract-and-attempt-lifecycle.md#L73)审；不是对整个 dirty 树或以后版本的判决。

| 审查对象 | 独立只读核对结果（SHA-256） |
|---|---|
| Git／现存旧改动 | `main`，HEAD `419323634caa5a0141882bf9567b378fd05209ee`，领先本地 `origin/main` 1、index 空。29 项 tracked 变化；禁 ext-diff/textconv 的排敏实际 diff 为 1,713,321 B／`4115cc40bcf871a56cec6f538a247288c987a8645942883fb3f735612b483c28`；排除三份登记文档为 `2f13e540416258969f939179e8e4694d1313ffdf40c358fe8c1b68347cbdfe91`，`diff --check` 干净。此 diff 不是本轮产品补丁。 |
| 未跟踪／忽略 | 审前 365 路径；364 个非敏感文件映射 `24f7c99b157a4e774f1350e940138c125aecb654d2856e7313a35620ed6c5c7a`，排除本报告为 `f3461729dc53b8eae515ea9b3bd85cd5a726762a6edc9c1ba2b1e06c0cd59c48`。相对入场仅新增 §105 专项计划 `e33cd7576c9bf58444bc61a89aa8b59b24ce1843fa1a6e8a124e8a6ff7ea91c0`，无删除；原有六个未跟踪源和两份轮次文档变化，tracked status 是登记。敏感排除项未读／未哈希，Git 忽略的 `artifacts/` 另核。 |
| 实际改动／前缀 | 从六份 `before/` 实物重建的 [R60-W2-source.diff](../../../artifacts/B09/B09-FIX-2/20261127T153641Z-r60-bounded/R60-W2-source.diff) 逐字节一致，14,101 B／`ea25540b6fee116629c3d7bfb4656e217d49da63fd2bf3c02e56e1e876490348`。限 `analysis/{classification,context-builder,repair-feedback,result-v2,validation-report}.ts` 和 `services/host/src/library/metadata.ts`；另核三份登记前像。R1–R60 前缀 4,390 行、1,188,748 B／`870da26a8b4248482caf49905a8400683bc36d5937d2111c69c6b6254be72783`，其中 R1–R59 仍为 `9e417a1e7e07ad95a9d32c77a2394afb2dc3cf272f407a35793913c058a1b893`。 |
| 冻版／索引 | 重核 298 源、1,655 编译输入、160 输出。source `8635d4a4c6bdd7c25947e91ea1f153c80eb84ec1f3abcd625fa562e4de4f491e`；build receipt `b98e361be032229e1f65c2e730d7a7d82bcc479668d5121864e85c7e283bd426`。[冻结清单](../../../artifacts/B09/B09-FIX-2/20261127T153641Z-r60-bounded/source-freeze.json) `638140c48e19efb0e61ad3afd8100d8f4f23ebba4c38079b446769a8cc5e4014`；[验证摘要](../../../artifacts/B09/B09-FIX-2/20261127T153641Z-r60-bounded/validation-summary.json) 494 项／`4fd1a276cee5c9a4a4107342d627feb36a527a2cbb5f1ce70f984d5898aa1757`，[登记](../../../artifacts/B09/B09-FIX-2/20261127T153641Z-r60-bounded/post-registration.json) 496 项／`697704ad6407fdcb793840b3771d6f24b248f0879a956b3e984790122ef9f304`，[交接](../../../artifacts/B09/B09-FIX-2/20261127T153641Z-r60-bounded/R61-review-handoff.md) `9e467768353237f02fb75392593a8ca95e0b3379cb1498468d7368ebceedef92`。§101/102/104 的 70/662/560 项保留，未借旧执行充新冻。 |

**R60-N1（P3）符合。** 核了本片 36 份执行收据的 `pre.json → command.json`、日志及其中 31 份具名脚本绑定。原 §104 是 1 个非零、3 个准备/构建＋36 个前后同冻＝39 个零退出，原件未改。本次[旧冻 RED](../../../artifacts/B09/B09-FIX-2/20261127T153641Z-r60-bounded/red/command.json)是 **1 命令 exit 1、6 测／0 过／6 项隔离断言失败**，不是六个业务失败根。`format-write` 从 `34fe5d12…` 转最终源、仍旧 build；`type` 是最终源＋旧 build；`build --reproducible` 才转最终收据并记录双构建同指纹；这三条 exit 0。[16:03:54.824 UTC 封冻](../../../artifacts/B09/B09-FIX-2/20261127T153641Z-r60-bounded/source-freeze.json)后另有 **32 条前后同最终 source/build 的 exit 0**，即 12 优先＋2 隔离＋6 新案产/读＋10 原案产/读＋2 邻接/格式。优先组最后结束 16:07:22.645，其余最早开始 16:10:21.142；无复试。不把入场版本查询算作这些测试。包内 Node 字节哈希 `1c331340fa6cac5e4294725959070a143fa0507195a78ad77eed7943f719aac9`，`v24.22.2`／npm `11.6.2` 据收据；未重跑版本命令。适用前置 30 s、每测 35 s、每案 170 s。新冻同名断言 6/6＋额外隔离 8/8；[邻接八文件](../../../artifacts/B09/B09-FIX-2/20261127T153641Z-r60-bounded/local/adjacent/vitest.json)逐项 409/409、无 skip/todo 或失败 suite；不是 W1 整文件或全源。

**失败根、历史、准入分别判。** 15 个完成的失败评测根／205 个附件绑定＝优先 7/70＋新案 3/52＋原具名 5/83；8 个时钟诊断／32 绑定另计。逐笔报告 9 accepted、7 partial，无 fatal。10 次另进程原文件读＝2＋3＋5，原根哈希、原因一致，拒成功码 `B09_EVAL_CASE_INCOMPLETE`，`failureReadable=true`、`contractAdmission=false`、`providerLiveAdmission=false`。文件读不是 SQLite 历史读；三个新案及五个原案各写 1 Run／1 AI，比较、独立历史、修订正文与父链一致，保 note/paper。固定自有 MIT PDF 的 Host、collector 及临时事务是真入口；模型、通知、收据是 `memory` 合成，真实 SDK 调用为零，不是系统凭据、厂商终态或计费证明。审查者只核保存原件，未开库。

### 六项原判据与 R29 的剩余边界

| R60 原判据 | §106 具名结论 |
|---|---|
| 01–03 书目／subject／人工元素 | 映射继承与另列 subject 对非书目 ID 的结构拒绝、未满却标截断的拒绝、空白人工元素的拒绝均符合。[history-empty-override](../../../artifacts/B09/B09-FIX-2/20261127T153641Z-r60-bounded/genuine/history-empty-override/evidence/R60-observation.json)实际写了 v8 旧记录、1 条 subject/false、模型来源与人工 `articleForm=[]`，首报 accepted、发布 `initial` partial、1/1，原文件和[独立历史](../../../artifacts/B09/B09-FIX-2/20261127T153641Z-r60-bounded/genuine/history-empty-override/evidence/cases/conference-review/readback.json)一致。原 `inheritance` 另保三种映射、人工 `['review']` 和模型自由文本。999／1000／1001 是原分组函数对照，未以超 49,152 B 的整份 Result3 作满额正例；合法人工值原序和边缘空格是隔离对照。|
| 04 详情前缀 | [metadata-repair](../../../artifacts/B09/B09-FIX-2/20261127T153641Z-r60-bounded/genuine/metadata-repair/evidence/R60-observation.json)为原生样本 1/7，首报 V02、后报 accepted，实量 **5,330/5,662 B**、`repair_accepted`。5 B 标题、详情交数与完整索引漏选只增预览的原判据符合；不确认其它 scope 已是最短可达宽度。原 `index-2-of-25` 为派生 D1、`I=24`、单笔 `initial` partial、`repairPrompt=null`，不是原生截断或该形状的续授实量。|
| 05 N05 两条异文 | [原 N05 案](../../../artifacts/B09/B09-FIX-2/20261127T153641Z-r60-bounded/compat/n05-repair/evidence/report.json)完整首报只在 `s0.c1.n0` 报 N05，后报 accepted，实量 **5,628/6,008 B**。两个同块、都含同一数字却分开支持单位/条件的 quote 内容必异；数组整体 `L/C` 各补一、`L+C` 补二，额外字节不抬 g。多 number 可共用一对，确宽取代、不拼引文。隔离差值中的 g 增一来自第二个数字位置，不是这个额外内容字节。|
| 06 V05 缺证理由 | [v05-repair](../../../artifacts/B09/B09-FIX-2/20261127T153641Z-r60-bounded/genuine/v05-repair/evidence/R60-observation.json)以 `s0.c1` 的 null、`l3` 的非空纯空白分别产生 V05，后报 accepted，实量 **5,649/6,046 B**、`repair_accepted`。已绑完整首报仅对显式槽取 `blankOrNull`：null 的 g=4、空白至少 1；未擅猜其它槽。保仅 V04 的原案 **5,503/5,859 B** 和有理由的合法 partial。这与 R61-06 的 rawValue 是不同字段。|

| R29 项 | 本次裁决（仅 §106） |
|---|---|
| 01 授后未调用 | **具名符合。** 原限首笔等号一授零调 `ANALYSIS_TIMEOUT`；续笔取消两授一调 `ANALYSIS_CANCELLED`。两根独读、0/0；首笔整额 4 请求／16 工具／65,536 tokens／$0.1，续笔保前笔小计 2／1／100／$0.0001，未结整额另为 2／15／65,436／$0.0999。时钟诊断不充评测根。 |
| 02 见证／结算 | **具名符合。** 稀疏 `n/h=1/2` 可结、`1/3` 拒结；跨窗续笔 `2/32` 拒且保首笔小计，有拒序／marker 对照。先过 10 组、15 生产／诊断、2 独读。见证不是发票。 |
| 03 首因／回滚 | **具名首因保留；缺证。** `no-heading-match` 是普通网络尾错的 `fallback_previous`；无本冻首／续 G02/G03 全组。首报 accepted 的单笔 `initial` partial 真**进事务后回滚且无 Result**仍缺；1/1 成功提交、事务前拒或 0/0 行差均不能代证。[文件分支](../../../tools/analysis/w2-failure-evidence.mjs#L782)仍区分可能 partial 与可证已到事务，不把缺此原件另列 P2。 |
| 04 通知／尾因 | **全配对缺证。** 有普通尾错、拒序及稀疏见证；缺终态通知／usage=null／未通知断流的完整同冻配对。 |
| 05 未结预留 | **有 cap 的具名符合；全配对缺证。** 有已知小计与未知整额分列；无 cap/null、缺价、合法已结零未同冻成组。 |
| 06 上下文覆盖 | **仍冲突（R61-07），另缺原生完整截断配对。** 2/7 D1、1/7 metadata、派生 2/25 及派生 background 0/1 无匹配均是合法控制。无源形状、绑定 parse 和真实 builder 三层不同。 |
| 07 分类／人工 | **仍冲突（R61-01～03）；全人工生命周期缺证。** 已有真实合法继承、人工空覆盖、有理由而无引用的模型槽；不能证明所有合法旧值能发布、所有可见顺序／人工来源可达，亦不代改头前后旧 Run 与重跑保护。 |
| 08 修复／预留 | **仍冲突（R61-04～06）；完整预算不足矩阵缺证。** 足额两笔实量、无匹配回退及单笔对照成立；尺寸相容只是必要条件，事后低用量不能补授权。 |
| N1 精确余一请求 | **缺证。** 二笔政策、可修 partial、恰余一个请求且已发布的未续原因未证。与已核正确的行政 R60-N1 分账无关。 |

**交回原 Orca Pi 实现会话。** 先登记 R61 对 §106 的 `changes_requested`，按上述事实区分写端、无源文件与带原 parse 的历史，提出共享判据、最小修订及可区分的合法／不相容对照，说明范围、副作用、限额和停线条件。1/10 的实施授权已消费；不得仅据本审启动 2/10、改旧冻、重封不合规根、扩 F06 或推进 Gate。FIX-2 `review`、父 B09 `blocked / needs_evidence`，R30/R42 停线、F06 暂停。[本冻正式状态](../../../artifacts/B09/B09-FIX-2/20261127T153641Z-r60-bounded/current-mandatory-status.json)：W1 零探针、整文件 `not_run`；全源及严格 A 的 B01–B09 九叶 `not_run`，计数／退出 null、0 正式工件；G-B/G-F/G-R 均 `not_started`。完整 W2/M1/S1–S7、成功准入、§50 两协议真实 SDK 终态及 SDK-R、适用随包与外证、F09/F11、F10 新 D2 和发行均未放行。ACK 不是 Host 接受或已结算。

六源未改三端 IPC1、迁移、网络或备份协议，不新增这些路径的验收。历史仍须展示标题、发表时间、有序作者、第一署名机构或明确标缺；读历史不触发重分析。证据绑 PDF 哈希／版本／parse／块／页，坐标不可靠降页级；AI 与人工分支、notes 及人工元数据保留。备份须一致 SQLite 快照、先保护 GC 并固定对象、最后提交 manifest、恢复新目录并排除密钥；DOI 逐跳核公网并固定已验地址/TLS，不与内网备份混同。按 [ADR003](../../adr/003-development-vs-release-validation.md) → [ADR002](../../adr/002-platform-validation-and-release-builds.md)，B02/B13/G-B 的真实 Windows 开发机随包可用；包内 runtime、系统凭据单独授权／跨进程读／仅清自建条目仍必需；干净无 Node 的 Windows 留 V01/V02 独立 VM 和小范围分发，macOS/Debian 原生延期不免实现及独审。签名及三端 Actions Release 产物属于发行阶段，构建不等于功能实测或发布授权。本审只追加报告，不改源码、工件、status、Gate 或 Git。

## R62 — §108 接管 2/10：R61 七项限定修订与 R29 同冻复审（2026-11-27 UTC）

**结论：`changes_requested`，仅归属 [§108](../rounds/B09-FIX-2.md#L1118) 的 source `b7b0015c94ad216877c2e2e944390216ba458a9c74cdc10de6ea5960c1ca9940`、build receipt `03c2094c54fe715892731d95a63f1caa011febc803a354769d86780fff1a49c0`。** R61-01～07 的原反例与具名合法对照得到区分；-07 的短块必选已修，不等于整个历史选择判据正确。另有 **5 项静态 P2**。最直接的用户影响是：Host 能接纳的自由文本标签，规范化后可能让整笔 Run 无法发布。带原 parse 的历史也仍可把不可能同时入选的两块判为相容。下面给出代码条件和可区分的边界，不将它们称为五个业务 RED。此冻未见实际旧库损坏、错写、超支、多派发或成功准入。

### 需要修订的五项判据

[发布事务](../../../services/host/src/storage/database.ts#L967)有真实源、冻结 context、分类及人工设置；[SQLite 历史](../../../services/host/src/storage/database.ts#L879)有原文档及绑定 parse，但传入 `metadata:{}`，没有当年书目头；[文件读](../../../tools/analysis/w2-failure-evidence.mjs#L865)有账、报告、形状和可能已保存的 Result，没有原 parse。以下按各入口实际能证明的事实判断。

1. **R62-01 · P2 · R29-07｜非空自由文本通过领域验证，NFKC 扩张却能使 Result3 拒绝整笔发布。** [Candidate2 的 `rawValue`](../../../packages/contracts/schema/analysis-candidate-v2.schema.json#L280)允许 1–160 码点；`topics/disciplines` 按 [normalizeRawLabel](../../../packages/contracts/src/analysis-contract.mjs#L653) 只做 NFKC、trim、lower。一个 U+FDFA 规范化后是 **18 个**码点，首尾不空；连续 55 个得 990，56 个得 **1,008**。后者的 raw 只有 56 码点、168 UTF-8 B。取一个本 Run 的合法自由文本槽，证据 ID 归属正确，或无 ID 但理由非空；其余项及总字节均可留足余量。[分项验证](../../../services/host/src/analysis/validation-report.ts#L1074)不产生 C01/V05，留下 accepted 模型项。[分组](../../../services/host/src/analysis/classification.ts#L127)既保存其规范值，无人工覆盖时也展示它。但 [Result3](../../../packages/contracts/schema/analysis-result-v3.schema.json#L57)沿用 Result2，候选的 [`normalizedValue`](../../../packages/contracts/schema/analysis-result-v2.schema.json#L611) 与[展示元素](../../../packages/contracts/schema/analysis-result-v2.schema.json#L690)均最多 1,000 码点。[投影自检](../../../services/host/src/analysis/orchestrator-v2.ts#L710)遂为 `ANALYSIS_RESULT_INVALID`，在事务之前；不是 49,152 B 总帽所迫，也不是 `constructor` 旧别名问题。**修订定位：**由分项验证和持久化契约共定可表示域，明确这类槽应如何无损保留，或在不能表示时于正确阶段明确拒该槽，不能先宣称已接纳再因该字段拒整 Run。保 55 个的合法对照、原 raw 和其它可用项。不得静默截断、假作空白或拿既有 `C01/rawValue`（现可证明归一化为空）兼表超长；若需改协议或限额先提方案，不改旧 Result。

2. **R62-02 · P2 · R29-06｜各块分别放得下，不证明声称的 S 个块合计放得下。** [带源谓词](../../../services/host/src/analysis/context-builder.ts#L406)逐块用 `low + bytes` 计 `possible`，结尾只检 `selected <= possible`；`S=M=2` 时根本不进 `allTried` 必选计数。取两个页 0、不同 ID、同属 methods 的合法块，正文各 **8,200 B**，都以 `Methods:` 开头，其余为普通 ASCII。`T=M=S=2,truncated=false` 通过[形状和截断等式](../../../services/host/src/analysis/result-v2.ts#L776)。按本版模板、两个 7 B 预览、36 B ID 及该函数自己的最宽松空 evidence 骨架，`low=2,720`，每个 entry 为 `8,260`：单项 `10,980 ≤ 16,384`，双项连一道逗号却是 **19,241 > 16,384**。仅两段正文已超帽，不需要猜旧 metadata。真实 [builder](../../../services/host/src/analysis/context-builder.ts#L510)不可能两块全选。**修订定位：**在持绑定 parse 的历史上，检验至少 S 个不同、未证必跳过的 ranked 条目能共同满足原帽；只用 S 个最小 entry 宽之和、真实逗号与同一基础下界，已足以排除此例。保 `S=0`、确能同选、只选一块、32 项上限及工具后取引用；不要把“有一个可容组合”当作历史真值，无源文件不臆造这些块宽。

3. **R62-03 · P2 · R29-06｜第一次试块不能使用跳过后才可能出现的短布尔值。** [历史 low](../../../services/host/src/analysis/context-builder.ts#L381)固定按 `contextTruncated:true` 估计，少于 `false` 一个 ASCII 字节。[真实初始化](../../../services/host/src/analysis/context-builder.ts#L195)为 `false`；[试加、失败后置位、最后汇总](../../../services/host/src/analysis/context-builder.ts#L510)有先后次序。以唯一匹配 `Methods:` 的块为例，冒号后的 ASCII 长度不改变预览。即使把未知旧 metadata 的域算对，仍可取一个临界长度：以该来源最短可达 metadata、`true` 和此 entry 恰为 16,384 B；首次实际必用 `false`，对**所有**允许的旧 metadata 均至少 **16,385 B**，只能跳过。现在 `possible=1`，所以 `S=1,T=1,truncated=false` 在此历史判定仍相容。与第 2 项不同，这里只有一个条目，无逗号或集合选择。**修订定位：**区分试加时和最终导出时的 flag；第一项（或已证无先前 skip 的前缀）按 `false`，已证跳过后才可用 `true`，状态未知则保留可能分支。保**真实试加宽度**恰 16,384 可选、超 1 B 拒、先跳过后短一字节可选及最后仅因 index 截断置位；不改变 builder 本身。

4. **R62-04 · P2 · R29-08／06｜真实书目不可能贡献两条空的发表日期字符串；隔离等号也用了这个不可达来源。** [原存储验证](../../../services/host/src/storage/contracts.ts#L130)把日期精度和合法 ISO 日期长度绑定；[metadataView](../../../services/host/src/library/metadata.ts#L184)取同一条记录的值和精度，无记录则二者均为 null。[snapshotAnalysisSource](../../../services/host/src/analysis/source.ts#L27)经 HistoryCard，`projectedMetadata` 的两处 cap 不裁这些短 ASCII 值。因此可用的分支是 `null/null` 或 4、7、10 B 日期分别配 `year/month/day`，不是 `''/''`。令 `L=raw`、`C=body−13`、`g=2L−C`；只算两叶 JSON 值，不含外壳。null 对的 `(L,C,C−L,L+C,g)=(8,8,0,16,8)`，合法 year 对为 `(12,16,4,28,8)`，月/日不更小。实际五个下界为 **`(8,8,0,16,8)`**；[当前上下文投影](../../../services/host/src/analysis/context-builder.ts#L254)与[修复合计](../../../services/host/src/analysis/repair-feedback.ts#L317)在两空串和两 null 间逐指标取小，只得 **`(4,8,0,12,0)`**。历史 `low` 也用了两空串。[等号隔离样本](../../../artifacts/B09/B09-FIX-2/20261127T170235Z-r61-bounded/unit.test.mjs#L118)用[手造 metadata](../../../artifacts/B09/B09-FIX-2/20261127T170235Z-r61-bounded/unit.test.mjs#L19)把日期与精度均置空；它证明通用 builder 对这个内存对象按等号比较，**不证明**该块能从 SQLite 来源选中。仅换成最短合法日期分支就在这次试加上至少再占 4 B。**修订定位：**只在已绑定存储来源的共用上下文宽度中按上述分支取界，保持无日期、合法年/月/日，不用当前书目填旧值。用能经真实取源的 metadata 校准等号、±1 B 对照；不得把这里的类型约束强加给无此来源的通用 builder。此项修正字段域，不代替第 3 项的时序。

5. **R62-05 · P2 · R29-08｜已绑定的 Result 引文还约束基础提示，不仅约束反馈里的保护槽。** [文件二次复核](../../../tools/analysis/w2-failure-evidence.mjs#L902)给 [fixtureProtectedEncoding](../../../services/host/src/analysis/result-v2.ts#L172)的首稿保护槽算确宽，这计的是 `previousCandidate`。[基础提示宽度](../../../services/host/src/analysis/repair-feedback.ts#L317)却仍只用 `contextShape` 和匿名块；不会用已存引用约束初选正文或 overview 预览。本冻有直接的数值锚点：[overview 的 Result](../../../artifacts/B09/B09-FIX-2/20261127T170235Z-r61-bounded/genuine/overview-c01-repair/evidence/cases/conference-review/result.json)中两个不同块各有本 Run 已接纳的可打印、非转义 ASCII 单引文，最长分别 **69、88 B**；[同案原件](../../../artifacts/B09/B09-FIX-2/20261127T170235Z-r61-bounded/genuine/overview-c01-repair/evidence/R61-observation.json)为 `I=S=T=7`。若 Result 与 shape 能同真，这两块各自必在正文亦在索引。正文至少 69/88 B；overview 预览未裁时长度能覆盖这一长度下界，若发生裁剪也至少 155 B，故这里的两个预览亦各至少 69/88 B，**不说预览含该引文**。[共享设计 §4.1](../../design/b09-fix-2/r41-shared-contract.md#L158)区分了这两种保证。仅这两块四处的内容 `L/C` 各至少 **314 B**；现有一般双属界只计 4 B，至少差 **310 B**。两段正文另证 `g≥157`；预览不推同样的 `g`。实际续授 **9,474/10,088 B** 不因此失效，也没有观察到预算不够时的真实派发。**修订定位：**有相容 Result 时，按绑定块去重，以可保证的成员交集把已证引文／预览宽度替换匿名贡献，先核基础 16,384 B，再核续授；无 Result、仅工具取块、或交集可空时不指定成员。确宽反馈槽是另一个出现位置，不能移作基础正文或重复加同一匹配；不拼引文、不保存私有提示、不把尺寸相容认作成功准入。

### R61 原判据在此冻能确认到哪里

| 输入项 | 判定与证据 |
|---|---|
| 01 自有别名 | **原反例符合。** 显式 W2 [发布与历史共用](../../../services/host/src/analysis/classification.ts#L43)只认自有别名、总返回字符串；旧 V1/常规 Result2 未改查找规则。[legacy-storage](../../../artifacts/B09/B09-FIX-2/20261127T170235Z-r61-bounded/genuine/legacy-storage/evidence/R61-observation.json)真实保留原 raw、source、`legacy`：`Systematic Review`（含原边缘空格）为 `review`，`constructor`、`__proto__` 及普通未知值为 `unknown`。不外推当前模型自由文本的规范值长度。 |
| 02 共同遍历序 | **原反例符合。** 模型槽数字顺序在继承前；各维可见旧项与旧 subject 的 recordId 合并连续相同者后共同做[无环检查](../../../services/host/src/analysis/result-v2.ts#L724)。真实两记录、同 ID 的两种来源、重复 raw 及跨维/subject 共用顺序；[片段对照](../../../artifacts/B09/B09-FIX-2/20261127T170235Z-r61-bounded/unit.test.mjs#L26)保可见截断前缀，拒 A,B,A、反序与三链环。不按 UUID 排序，也不证明未保存的后缀存在。 |
| 03 人工来源 | **原反例符合。** 显式 W2 用[独立设置键表](../../../services/host/src/analysis/classification.ts#L25)对齐写入与 `manual` 的可达性。上述案里 `articleForm=[]`、`publicationVenue=['  conference  ','journal']`、`researchNature=['review']` 分别映到三个展示维；模型 topics/disciplines 非人工，旧 subject 独列。`D1 [2,7,false]` 首报 accepted、`initial` partial，1 Run／1 AI；[独立历史](../../../artifacts/B09/B09-FIX-2/20261127T170235Z-r61-bounded/genuine/legacy-storage/evidence/cases/conference-review/readback.json)和[另进程原文件读](../../../artifacts/B09/B09-FIX-2/20261127T170235Z-r61-bounded/genuine/legacy-storage/evidence/r53-regression-file-observation.json)是不同证据。 |
| 04 详情标题宽度 | **原反例符合。** [同一 matcher](../../../services/host/src/analysis/context-builder.ts#L294)的四类中文短前缀须跟 ASCII word，最短各 7 B；保 `TITLE=5`、`D1=2`、孤立中文不匹配、交集零及索引完整但漏选时多一处预览。[方法续授](../../../artifacts/B09/B09-FIX-2/20261127T170235Z-r61-bounded/genuine/methods-heading-repair/evidence/R61-observation.json)是**派生** 27 B 页级块，`[1,1,false]`，首报 V02，修后 accepted、`repair_accepted`，4,563/4,835 B，1/1；不是原生方法解析回归。 |
| 05 overview 双属 | **原匿名联合界符合。** 只对 `J=max(0,min(T,24)+S−T)` 的保证交数使 `L/C` 各增 J、`L+C` 增 2J，不抬 `g`；[空预览与转义对照](../../../artifacts/B09/B09-FIX-2/20261127T170235Z-r61-bounded/unit.test.mjs#L70)保唯一尾 high surrogate 的合法分支。原生 overview 7/7、J=7 已实量；不是已有引文时的最强必要界（R62-05）。 |
| 06 C01/rawValue | **原反例符合。** [完整首报](../../../services/host/src/analysis/validation-report.ts#L610)限自由文本的显式 `C01/rawValue`，与同槽 V05 理由各证一个非扩张字节；不套 dimension 失败、截断或普通未知串，确宽槽替换而非再加。原生 overview 首报正是这两项，末报 accepted、`repair_accepted`、1 Run／7 AI；有足额续授不等于预算不足矩阵。 |
| 07 短块／必跳 | **原短块和长块对照符合；更广结论不成立。** 直接带源入口拒伪漏选的短 Background；单短 Methods 必选，overview 中必跳长块不充后续前缀。真实 [history-long-only](../../../artifacts/B09/B09-FIX-2/20261127T170235Z-r61-bounded/genuine/history-long-only/evidence/R61-observation.json)用**派生** 16,418 B Methods，`[0,1,true]`、仍有合法引用，首报 accepted、`initial` partial、1/1、独立历史一致。保原无匹配及 2/25。首次试加、合计量与旧 metadata 域见 R62-02～04；不以隔离等号或派生案代替原生完整截断。 |

### 冻结、实际差异及执行归属

- **独立性。** 本原 Orca 审查会话未参与 §107/108 的实现、制样、运行或冻结；是 R58–R61 的同一审查会话，不是第二名独审人。可见 shell `openai-codex/gpt-6.2-astra`、`01a2184a-ec2a-73b2-b0e1-0ea90540ca23`；[实施入场](../../../artifacts/B09/B09-FIX-2/20261127T170235Z-r61-bounded/entry.json)为 `openai-codex/gpt-6.2-sol`、`01a21b1b-1cb3-7449-9240-921744a2e96b`。仅可见元数据，非身份认证。本审只读代码、公开工件与收据，未运行产品、测试、构建或 verifier，未开库、读凭据、用真实模型、切模型、建 Agent/worktree。
- **范围与 Git。** 据 [§107 判据](../../plans/2026-11-27-b09-r61-storage-history-and-encoding.md)、[§108 交接](../../../artifacts/B09/B09-FIX-2/20261127T170235Z-r61-bounded/R62-review-handoff.md)、[current](../rounds/B09-FIX-2-current.md)、[status](../status.json#L11886)、[R29 九项](../../plans/2026-11-20-b09-r29-cross-layer-acceptance.md)及 [ADR013](../../adr/013-analysis-contract-and-attempt-lifecycle.md#L73)审。`main`，HEAD `419323634caa5a0141882bf9567b378fd05209ee`，领先本地 `origin/main` 1、index 空。29 项 tracked 变化；排敏、禁 ext-diff/textconv 的实际差异 1,715,896 B／`811e0a7a399a80e83bd25c590c2a60499e457eaf807a62472aa1e465c5364f47`，排三登记文档 `2f13e540416258969f939179e8e4694d1313ffdf40c358fe8c1b68347cbdfe91`，`diff --check` 干净。它不是本轮产品补丁。
- **未跟踪及前像。** 审前 366 个未跟踪路径、365 个非敏感文件映射 `8dc36f44b376ddaa73c3a59670eefc0ffdabba0c1bd0cbbb54ab9170b9e878fd`；除本报告为 `9d6739755b333bcb08120519959441e2809088cb125bf7cdedc794e2bfbe086e`。相对入场只新增 §107 计划（`1fde5213047533474104897da653c1a5a10d2e0e41a2c09c9e82c617b475280b`），无删除；原有六个未跟踪源与两份轮次文档改变，tracked status 为登记。六份 `before/` 物理前像重建的[实际差异](../../../artifacts/B09/B09-FIX-2/20261127T170235Z-r61-bounded/R61-W2-source.diff)逐字节一致，**22,582 B**／`28c03773ded4f4bf31fbc9e9e1b64f4129ba6996b0c92f15d63e0c4e81a9ebee`，仅 `services/host/src/analysis/{classification,context-builder,orchestrator-v2,repair-feedback,result-v2,validation-report}.ts`；另核三份行政前像。Git 忽略的 `artifacts/` 分开核，敏感排除项不读、不哈希。
- **冻结与索引。** [source-freeze](../../../artifacts/B09/B09-FIX-2/20261127T170235Z-r61-bounded/source-freeze.json) `882829adeed58740ada7139848f7dc86b8521f80db27396b7132505cd47d836a`；核实际 298 源、1,655 编译输入、160 输出及上述 build 收据。[validation-summary](../../../artifacts/B09/B09-FIX-2/20261127T170235Z-r61-bounded/validation-summary.json) `97b0c0ecc98d16d835393adad422ced7c6098fcd744900ff86ed35b975f4fdb0`，626 项；[post-registration](../../../artifacts/B09/B09-FIX-2/20261127T170235Z-r61-bounded/post-registration.json) `ebf56983f8125121bb75749b9d8c4a644e798df8a9af09d0255f3fc5789cadbc`，629 项。§101/102/104/106 旧索引分别 70/662/560/496 项。原 R1–R61 共 4,454 行、1,213,047 B／`11917211293508102d23b55d69858ab05efa2873051c33bffd4d3e35ea49f066`；R1–R60 前缀 `870da26a8b4248482caf49905a8400683bc36d5937d2111c69c6b6254be72783`。R61 的 `changes_requested` 只属 §106 `8635d4a4… / b98e361b…`；R60 属 §104、R59 属 §102、§101 首错保留，不跨冻记通过或授权。
- **命令须分三账。** 核 46 份 `pre.json → command.json`、日志与 41 份具名脚本绑定（含首轮保留前像）。① 旧 §106 冻的[首 RED](../../../artifacts/B09/B09-FIX-2/20261127T170235Z-r61-bounded/red/command.json)是一个 exit 1：7 测 0 过，**六个隔离断言失败、一个在读路径时报 ENOENT**。[只校样本路径](../../../artifacts/B09/B09-FIX-2/20261127T170235Z-r61-bounded/red-retry-entry.json)后单跑 -07，再一个 exit 1／1 项隔离断言失败。不是七个业务失败根。② 格式写、类型及[可复现双构建](../../../artifacts/B09/B09-FIX-2/20261127T170235Z-r61-bounded/local/build/command.json)共 3 个 exit 0：格式写从 `8ce552c8…` 转最终源，类型仍旧 build，双构建才换到最终收据；不是冻后验证。③ 17:18:54.070 UTC 冻结之后，**41 条前后同 source/build：40 个 exit 0，另保 1 个 exit 1**。先跑 01/02 十组（12 条命令；15 次生产/诊断＋2 次原文件独读），17:23:31.012 结束；其它具名验证最早 17:23:57.452 开始。[GREEN 首轮](../../../artifacts/B09/B09-FIX-2/20261127T170235Z-r61-bounded/green/stdout.log)实为 6/7，-07 产品已拒，断言错期望存储包装 `INVALID_ANALYSIS_RESULT`；[校为该直接入口原码](../../../artifacts/B09/B09-FIX-2/20261127T170235Z-r61-bounded/green-retry-entry.json) `ANALYSIS_RESULT_INVALID`，仅[同限复验 -07](../../../artifacts/B09/B09-FIX-2/20261127T170235Z-r61-bounded/green-retry/command.json) 1/1，不倒填首轮全绿。另有追加隔离 9/9、4 新＋8 原案各产/读、[邻接八文件 409/409](../../../artifacts/B09/B09-FIX-2/20261127T170235Z-r61-bounded/local/adjacent/command.json)及六源格式。无业务重试、无以 skip/todo/失败 suite 作绿。包内 Node `v24.22.2`／`1c331340fa6cac5e4294725959070a143fa0507195a78ad77eed7943f719aac9`，npm `11.6.2` 据收据；适用前置 30 s／每测 35 s／每案 170 s，不是新授权。
- **业务证据。** 19 个完成的失败评测根／271 份绑定附件＝优先 7/70＋新案 4/66＋原案 8/135；另 8 个时钟诊断／32 绑定，不计根。逐笔原报告 **13 accepted、9 partial、0 fatal**。14 次另进程读**原文件**＝2＋4＋8，根摘要、原因一致，`B09_EVAL_CASE_INCOMPLETE`、`failureReadable=true`、`contractAdmission=false`、`providerLiveAdmission=false`。四新案与八个原具名案各有本地真实 Host/collector、临时 SQLite 业务写入、比较及独立连接的历史读；overview 为 1 Run／7 AI，其余为 1／1，AI 父链/正文、note/paper 保留。MIT 样本上用的是 [memory 模型、合成事件与收据](../../../artifacts/B09/B09-FIX-2/20261127T170235Z-r61-bounded/genuine.test.mjs#L96)，无真实 SDK 事务或计费证明。测试命令 exit 0、已提交 Run、失败根可读和成功准入是四种结论。

### R29 九项裁决与停线

| R29 | 本冻裁决 |
|---|---|
| 01 授后未调用 | **具名符合。** [首笔等号](../../../artifacts/B09/B09-FIX-2/20261127T170235Z-r61-bounded/priority/uninvoked-equality/case.json)一授零调 `ANALYSIS_TIMEOUT`；[续笔取消](../../../artifacts/B09/B09-FIX-2/20261127T170235Z-r61-bounded/priority/uninvoked-cancelled/case.json)两授一调 `ANALYSIS_CANCELLED`，两根原文件独读、0 Run／0 AI。首笔整额 4 请求／16 工具／65,536 tokens／$0.1；续笔保前笔已知小计 2／1／100／$0.0001，未结整额另列 2／15／65,436／$0.0999。授权前、有效窗与时钟诊断不充评测根。 |
| 02 见证与结算 | **具名符合。** 稀疏 `n/h=1/2` 可结、`1/3` 拒结；[跨窗续笔 `2/32`](../../../artifacts/B09/B09-FIX-2/20261127T170235Z-r61-bounded/priority/whole-window/evidence/second-cross-window/paired-observation.json) 拒且保首笔小计。另有拒序/marker 对照；见证不是发票。 |
| 03 首因与回滚 | **具名首因符合，其余缺证。** 原 `no-heading-match` 是 `MODEL_NETWORK_ERROR` 的 `fallback_previous`；无本冻首/续 G02/G03 全组。单笔首报 accepted、`initial` partial **真进事务后回滚且无 Result** 仍缺证。`legacy-storage` 等成功提交、事务前投影/源拒或 0/0 行差都不代这笔；[文件分支](../../../tools/analysis/w2-failure-evidence.mjs#L782)不把可能 partial 认证为已到事务。不把缺原件另列 P2。 |
| 04 通知／尾因 | **全配对缺证。** 有普通尾错和已拒见证，但通知时缺终态、`usage=null` 后断流、完整通知与未通知合法前缀未在本冻配齐。 |
| 05 未结预留 | **带 cap 具名符合，全配对缺证。** 适用已知小计与未结整额分列；无 cap/null、缺价、合法已结零没有本冻完整组，unknown 不补零。 |
| 06 上下文覆盖 | **仍冲突：R62-02、03 及 04 的历史分支。** 短必选、长必跳、D1 2/7、metadata 1/7、派生 2/25 及无匹配可作合法对照；仍缺**原生完整 parse／上下文截断配对**。索引截断、报告截断、parser partial 不混算。 |
| 07 分类／人工 | **原三项具名符合；仍冲突 R62-01，完整人工生命周期缺证。** 有理由无证据的模型槽可形成 partial，旧项和合法空覆盖可共存；未证修改人工头前后旧 Run／再跑完整保护，不能借模型规则否定继承或人工。 |
| 08 修复与预留 | **原三项具名符合；仍冲突 R62-04、05，完整不足预算矩阵缺证。** methods/overview 及原 `metadata-repair`、`n05-repair`、`v04-repair`、`v05-repair` 的实量属于各自足额路径；Host 用[实际完整提示](../../../services/host/src/analysis/orchestrator-v2.ts#L489)及两请求预留，不用事后消费补资格。不能由失败文件原件可读推断已核所有不可能测量。 |
| N1 精确余一请求 | **缺证。** 二笔政策、确切仅余一请求、可修 partial 且已发布时的未续原因未见完整同冻实物；与行政 R60-N1 命令分账无关。 |

**交回原 Orca Pi 实现会话。** 先登记 R62 仅对 §108 的 `changes_requested`，保 R1–R61 及所有原工件；围绕以上五条写出三入口共用的判据、最小改动、可区分的正反例及仍欠实物，列范围、副作用、限额和停线条件。2/10 的实施权限已消费；**本审不启动或授权 3/10**，不重跑旧冻、不制作或重封矛盾整根。FIX-2 `review`，父 B09 `blocked / needs_evidence`，R30/R42 停线、F06 暂停。[本冻正式状态](../../../artifacts/B09/B09-FIX-2/20261127T170235Z-r61-bounded/current-mandatory-status.json)：W1 零探针、整文件 `not_run`；全源及严格 A 的 B01–B09 九叶 `not_run`，计数／退出 null，0 正式工件。六源均为每叶声明源。G-B/G-F/G-R `not_started`；完整 W2/M1/S1–S7、成功准入、FIX-1 §50 双协议真实 SDK 终态／SDK-R、适用包与外证、F09/F11、F10 新 D2 和发行均未放行。

六源未改三端 IPC1、迁移、备份或网络协议，不新增这些路径的验收。历史仍须显示标题、发表时间、有序作者和第一署名机构，或明确标缺；不能用导入时间代发布日期，读历史不触发重分析。证据绑定 PDF 哈希／版本／parse／块／页，不可靠坐标降页级；AI 与人工修订、notes、人工元数据分别保护。备份用一致 SQLite 快照，先保护 GC、固定对象，最后提交 manifest，恢复到新目录且排除密钥；DOI 逐跳校验公网地址、固定地址及 TLS，不与用户内网备份混同。按 [ADR003](../../adr/003-development-vs-release-validation.md) → [ADR002](../../adr/002-platform-validation-and-release-builds.md)，开发期 B02/B13/G-B 可用真实 Windows 开发机随包证据，但包内 runtime、系统凭据单独授权／跨进程读／只清自建条目不免；干净无 Node 的 Windows 留 V01/V02 独立 VM＋小范围分发，macOS/Debian 原生延期不免实现与独审。签名和三端 Actions Release 产物属发行阶段；构建不是功能实测或发布授权，ACK 也不是 Host 接纳或 settled。

## R63 — §110 接管 3/10：R62 五项修订与 R29 同冻复审（§110 冻结日 2026-11-27 UTC）

**结论：`changes_requested`，仅对 [§110](../rounds/B09-FIX-2.md#L1131) 的 source `9c785f4b969d4e7d161aa70e4008dbab410d86a95dd97dec9db54eafe1fca730`、build receipt `036cbab4c06a729a88db2ccede52e414f9db94d363a05479b4300bfeae26a3cd`。** R62-01～05 的原反例在具名对照内已区分。新冻仍有六项静态 P2：一项是旧报告读端没有隔离 W2 专属规则；三项是有原 parse 的历史仍把不可能的初选计数判为相容；两项是已有 Result 时文件读端低估了同一基础提示的必需字节。六项不是六个业务 RED。未观察到旧库损坏、实际错写、额外派发、超支或成功准入。

### 六项发现及原 fix 定位

[发布事务](../../../services/host/src/storage/database.ts#L967)持当次实际源、context 和人工设置；[历史读](../../../services/host/src/storage/database.ts#L879)持原绑定 parse、`metadata:{}`，没有旧书目头；[W2 文件读](../../../tools/analysis/w2-failure-evidence.mjs#L890)先绑账、报告、形状及可用的 Result，不持原 parse。下述字节都是对相应入口可知量的静态计算，不是新跑的输入或重封的根。`T` 是块总数，`I=min(T,24)` 是索引数，`M` 是实际 ranked 数，`S` 是所称入选数。

1. **R63-01 · P2 · R29-07／版本兼容｜W2 专属 `C02` 没有隔离到旧文件的每一份报告。** [Host](../../../services/host/src/analysis/orchestrator-v2.ts#L427)只在显式 W2 operation 上开启[过长规范值的 C02](../../../services/host/src/analysis/validation-report.ts#L1103)。但[公共报告 reader](../../../services/host/src/analysis/validation-report.ts#L180)的[局部规则表](../../../services/host/src/analysis/validation-report.ts#L74)已无条件允许 `C02/canonicalValue/never`。[普通 Result2 检查](../../../services/host/src/analysis/result-v2.ts#L438)只在 **Result 内选中**的报告禁 C02。[旧 `contract_fixture` 文件逐笔读](../../../tools/analysis/verify-contract-evaluation.mjs#L418)也用这个公共 reader，却不对每笔按旧 profile 禁 C02。两笔且 `fallback_previous` 时，Result 只含首报，次报仍是另外一份有绑定的原件；[次报检查](../../../tools/analysis/verify-contract-evaluation.mjs#L423)比较布局、已接纳槽和相同候选的裁决，不检查这个 profile 条件。不同候选的次笔在原修复目标上仍遭局部拒绝，与「次报由旧 producer 发出 C02」是两件事。C01/C02 的 [legacy code 相同](../../../packages/contracts/src/analysis-contract.mjs#L357)，`firstFailure` 不能代辨；摘要能绑定报告，不证明这是该版可产生的规则。**修订：**在已知运行 profile 的报告边界核对**每一笔**，而非仅核选中的 Result；可以保留共用结构快照，另分普通／显式 W2 的可达规则。保旧版正常局部拒绝／合法回退，保 W2 的单槽 C02、同槽 C02 后 V05 及不可续授；不改旧 schema、规则指纹或将 `ANALYSIS_CLASSIFICATION_INVALID` 一概拒收。此处确认的是旧逐笔检查变宽，未制作旧根、未运行旧成功准入。

2. **R63-02 · P2 · R29-06｜索引最后才置位的 `true` 仍被借给多条目合计。** [逐项 `trialLow`](../../../services/host/src/analysis/context-builder.ts#L429)在 `S=M` 已用 `false`；[最终聚合](../../../services/host/src/analysis/context-builder.ts#L466)却用 [finalLow](../../../services/host/src/analysis/context-builder.ts#L398)，`T>24` 就少 1 B。取页 0、不同的 36 B ID，methods 下 `T=25`：原序头两块以 `Methods:` 开始，ASCII 正文分别 6,000、5,911 B，其余 23 块是一字节非标题 `x`。24 个 index 中两段 `Methods`、22 段 `x`；`M=S=2` 时截断只能来自 index。按本冻模板及已证明的最短存储 metadata，空 evidence 的 `false` 骨架是 **4,353 B**，`true` 是 **4,352 B**；两条 entry 宽 6,060 与 5,971 B。各自都能单放。若两条真的全选，末次试加前必无 skip，其下界为 `4353+6060+1+5971 = 16385`，超过 16,384；文件最后显示的短 flag 算出 **16,384**，正好放行这个历史计数。[真实顺序](../../../services/host/src/analysis/context-builder.ts#L545)先试加、后于循环末汇总索引截断。**修订：**为最后一个被声称可选的条目同时核**当次 trial 合计**和最终表示；全选且无先前 skip 时合计须用 `lowFalse`。保第二条短 1 B 的真实 trial 等号、只选一块、只因 index 截断，以及确有先前 skip 后使用 `true` 的合法路径。[现有仅 index 截断隔离](../../../artifacts/B09/B09-FIX-2/20261127T180719Z-r62-bounded/unit.test.mjs#L44)只有一个匹配块，逐项检查就能拒，不覆盖双 entry 的逗号与合计。

3. **R63-03 · P2 · R29-06｜同一次贪心选择不能同时借用“首块已选”和“首块未选”两条前缀。** [必选上界和可能前缀](../../../services/host/src/analysis/context-builder.ts#L422)保留任意可能的大条目以免误判后续必选，但[最终只取 S 个最小宽](../../../services/host/src/analysis/context-builder.ts#L466)，没有核二者能否属于同一路径。overview 页 0 四块均无标题，按原序：首块 12,770 个普通 ASCII `a`（预览 160 B），后三块正文 `b`、`c`、`d` 各 1 B。空骨架在最短旧 metadata 和 `false` 下为 **3,554 B**，首 entry **12,830 B**，三个小 entry 各 **61 B**。若首块能选，只能是这次首试恰 16,384；后来即使旗已变短，也放不进 61 B 加一道逗号，最终 **1** 块。若首块跳过，即使沿用实现的宽上界 **12,800 B**，三个小块一起也至多 `12800+3×61+2=12985`，必须全选，最终 **3** 块。没有旧 metadata 能得到 **2** 块。当前 `largest` 让首块压住后续必选计数，`smallest` 又只取两小块，`S=2,T=4,true` 遂相容。这不是上一项的等号误差；给合计多算 1 B 仍排不掉它。**修订：**对已经足以区分的前缀，按“取／跳”保留同一个可能的基础宽度区间、先前已选宽及 skip 状态；在各分支分别求余下必选／至多可选数，两个分支都排除目标 S 才拒。允许有界保守剪枝，不用两个端点假定计数单调，不枚举私有 metadata 或指数多个子集。保两条可达路径、未知仍未知、32 项上限和工具后取引用。

4. **R63-04 · P2 · R29-06｜历史上界把库内作者数当成任意 JS 数组长度，允许漏掉必选块。** [书目 schema](../../../packages/contracts/schema/paper.schema.json#L78)限制 `authors.maxItems=10000`，经 [assertBibliography](../../../services/host/src/storage/contracts.ts#L130)、[metadataView](../../../services/host/src/library/metadata.ts#L184)、[HistoryCard 来源](../../../services/host/src/analysis/source.ts#L27) 后，[projectedMetadata](../../../services/host/src/analysis/context-builder.ts#L167)只显示前四作者，`authorsTotal` 是同一数组的**总数**。对任意合法旧书目，十进制最多 **5** 位，不是[历史 `high`](../../../services/host/src/analysis/context-builder.ts#L408)取 `0xffffffff` 的 **10** 位。页 0、唯一 `Methods:` 块，后随 ASCII，正文共 4,434 B，entry 为 4,494 B。在 `false` 空骨架、合法 day 日期、其余三种文本 cap 仍按实现的 `6×(512+4×128+512)` 宽算时，旧 `high=11891`，故 `11891+4494=16385` 不判必选；`S=0,T=1,true` 仍可过。**只**换成五位上界即 `11886+4494=16380≤16384`，所以实际历史必选，与当前作者是谁无关。**修订：**只对已绑定书目来源从同版 schema 取总数上界；不要误限为 4，也不要读今天的作者。保 9,999／10,000（未证明实际数量）和真实可跳的更长块。这里改的是上界，不推翻 R62-04 日期同对或真实数据的等号。

5. **R63-05 · P2 · R29-08｜同块引文取单条最大，漏了已证不可能重叠的正文位置。** [Result 证据提取](../../../services/host/src/analysis/result-v2.ts#L256)对同块只逐指标 `max`。[共用设计](../../design/b09-fix-2/r41-shared-contract.md#L156)还要求按互斥 ASCII 字符类别取计数下界，及[同首标记、等长互异串](../../design/b09-fix-2/r41-shared-contract.md#L158)的有界不重叠证明。仅取 `overview, I=S=T=1` 的字段条件：同一绑定块有七条本 Run 已接纳的 2,048 B 非转义 ASCII 引文。若各自只含一种不同字母，正文至少 **14,336 B**。即使同一字母表，只要每串均以仅出现一次的 `X` 开头，另一个 `b` 在七个不同位置，其余均 `a`，两个串既不能同起点，也不能在前一串内部起始，仍至少 **14,336 B**。每条满足[单引文帽与每 claim 引文数](../../../packages/contracts/schema/analysis-candidate-v2.schema.json#L51)；不要求把七条拼成新引用，不主张存在这样的已发布 Run。当前代码只得一段正文 2,048 B、一个预览 155 B 的下界；按本版 36 B ID 和最短骨架，基础 `L` 仅 **5,435 B**。真实若声称全选，仅[本版 overview 前缀](../../../services/host/src/analysis/context-builder.ts#L66) **2,554** 加已证正文 **14,336** 就是 **16,890 > 16,384**。[文件的基础帽检查](../../../tools/analysis/w2-failure-evidence.mjs#L915)因此不能用这组现有事实排除矛盾；与多笔预留或保护槽无关。**修订：**同块先去重，单条编码、各字符最大出现数之和、已证等长不重叠组的保证按指标取最大；不同证明不能直接相加。只把可证长度用于预览，保重复、前缀／可重叠串、跨 UTF-16 边界和仅工具取块；不恢复全文、不改数值证据“同一引文”规则。

6. **R63-06 · P2 · R29-08｜部分覆盖时，匿名双属字节与已有引文不能在不同的成员安排下同时抵扣。** [leastCovered](../../../services/host/src/analysis/repair-feedback.ts#L318)分别对正文和预览取最小，[previewExtra](../../../services/host/src/analysis/repair-feedback.ts#L377)再扣可能重计的 `J`。[本冻隔离断言](../../../artifacts/B09/B09-FIX-2/20261127T180719Z-r62-bounded/unit.test.mjs#L69)已给出可定位的误差：两已知块最长可打印引文 **69/88 B**，投影 `[S=1,T=7,true]`，`I=7,J=1`。两块都在索引，预览合计至少 **157**；不假定其中任何一个入选。若选的是匿名块，其正文／预览双属另至少 **2**，总 ≥**159**（预览为空时，唯一尾 high surrogate 的正文转义也已超过 2）。若选了任一已知块，除两预览外还必有该块正文 ≥69，总 ≥**226**。所以在**所有**安排中，相对已有匿名 2 B，`L/C` 各至少再增 **157**，`L+C` 至少增 **314**；代码与断言给的是 **156/156/312**。扣掉这 1 B 需要选中已知块，但此时又不能把它的正文按匿名 1 B 收费。此例每块一条引文即可，与 -05 的同块多引文缺项独立；这是尺寸投影，不是把实际 `7/7` 根改为 `1/7`。**修订：**同一指标内对同一组 index／正文成员一起取最小；用[已有有界成员投影](../../design/b09-fix-2/r41-shared-contract.md#L160)，或能区分该条件的同源保守判据。保交集可空、完整 7/7、未知预览不增 `g`、`previousCandidate` 的另一出现位置；不要指定具体选中块或把相容测量当授予。

### R62 原五项在 §110 可确认的范围

| 项 | 已核结果及边界 |
|---|---|
| 01 规范值可存 | **原例符合。** W2 从 Result 的候选／展示码点帽取小，先判归一化空白 `C01/rawValue`，再按原槽判超长 `C02/canonicalValue/never`。[原生 D1 `label-fit`](../../../artifacts/B09/B09-FIX-2/20261127T180719Z-r62-bounded/genuine/label-fit/evidence/R62-observation.json) 是 `[2,7,false]`、初始 3,408 B；55 个 U+FDFA 原 raw 和规范 990 在 `l3` 留存，56 个的规范 1,008 在 `l4` 被拒，保其它槽；首报 partial、已结原笔、`initial` partial、`repairPrompt=null`、1 Run／1 AI。隔离另辨 1,000／1,001、非 BMP 码点、同槽 V05 及非 W2 validator。旧文件每笔的 profile 隔离见 R63-01。 |
| 02 合计入选宽 | **原例符合。** [aggregate-history](../../../artifacts/B09/B09-FIX-2/20261127T180719Z-r62-bounded/genuine/aggregate-history/evidence/R62-observation.json) 用真实 SQLite 存两段**派生** 8,200 B Methods；各自可行、实际一块 `[1,2,true]`，初始 10,984 B；claim 可合法引用两块。持原 parse 拒 `S=2`，不是把所有引用宣称为初选。保可同选与 32 项隔离。一般次序仍见 -02、-03。 |
| 03 试加时序 | **三个原对照符合。** 真实取源后，[首次等号](../../../artifacts/B09/B09-FIX-2/20261127T180719Z-r62-bounded/genuine/trial-at-cap/evidence/R62-observation.json)正文 13,679 B，试加／最终 16,384，`[1,1,false]`；[多 1 B](../../../artifacts/B09/B09-FIX-2/20261127T180719Z-r62-bounded/genuine/trial-one-over/evidence/R62-observation.json)只剩 2,644 B，`[0,1,true]`；[先跳后等号](../../../artifacts/B09/B09-FIX-2/20261127T180719Z-r62-bounded/genuine/trial-after-skip/evidence/R62-observation.json)两正文 16,392／13,600 B，最终 16,384，`[1,2,true]`。均为派生 parse，不是原生完整截断证据。单项正确不代多项最后一次 trial。 |
| 04 日期同对 | **原例符合。** 已绑书目分支是 `null/null` 或 4/7/10 B 合法日期分别配 `year/month/day`。两叶 `(L,C,C−L,L+C,2L−C)` 共同下界 `(8,8,0,16,8)`，`C=body−13`；上界用合法 day。上述等号准备时经[真实写库取源](../../../artifacts/B09/B09-FIX-2/20261127T180719Z-r62-bounded/genuine.test.mjs#L30)核三种日期，再用真无日期、可裁为空的标题／单位及 `manualRevision=true` 校准。未用今日书目还原历史；不据此给通用 builder 加书目约束。 |
| 05 基础与反馈分计 | **原 7/7 对照符合。** 两块 69/88 B，正文＋overview 预览四处 `L/C` 均 ≥314 B，较匿名 +310，正文 `g=2L−C` 的保证 +157，不推预览同样的 `g`。Result 的已绑引用用于基础，修后目标不冒充首稿；[保护槽确宽](../../../services/host/src/analysis/result-v2.ts#L172)只计反馈。原生 [overview-c01-repair](../../../artifacts/B09/B09-FIX-2/20261127T180719Z-r62-bounded/compat/overview-c01-repair/evidence/R61-observation.json) 实量 9,474／10,088 B，`repair_accepted`、1 Run／7 AI，同冻独读仍可读。-05、-06 不否定这笔实量或主张发生错误续授。 |

### 源、构建和实际执行证据

- **独立性与权限。** 本原 Orca 独审会话未参与 §109/110 的修改、制样、执行或冻结，是 R58–R62 的同一审查会话，非第二名独审。shell 可见 `openai-codex/gpt-6.2-astra`，`01a2184a-ec2a-73b2-b0e1-0ea90540ca23`；[实施入场](../../../artifacts/B09/B09-FIX-2/20261127T180719Z-r62-bounded/entry.json)登记 `openai-codex/gpt-6.2-sol`，`01a21b1b-1cb3-7449-9240-921744a2e96b`。仅为可见元数据，非身份认证。依据 [§109 计划](../../plans/2026-11-27-b09-r62-stored-labels-and-context-proofs.md)、[交接](../../../artifacts/B09/B09-FIX-2/20261127T180719Z-r62-bounded/R63-review-handoff.md)、[current](../rounds/B09-FIX-2-current.md) 和 [status](../status.json#L11894) 审查。本审未运行产品、测试、构建或 verifier，未开库、读凭据、调用外部模型、切模型或建 Agent/worktree。
- **Git 与前像。** `main`，HEAD `419323634caa5a0141882bf9567b378fd05209ee`，较本地 `origin/main` 领先 1、index 空。29 项 tracked 变化；禁 ext-diff/textconv 的排敏 diff **1,718,592 B**／`1e6aef50bfd0e0e605811810ffaceaebc2f368afc61003c0b5bc21d78287a33f`，排三登记文档 `2f13e540416258969f939179e8e4694d1313ffdf40c358fe8c1b68347cbdfe91`，`diff --check` 干净。审前 367 个未跟踪路径、366 个非敏感映射 `c490794a71470797ea675079caedd8bab856adbcf09521446c38efe15473c0d0`，排本报告 `11f14b73a7ed122b593e454cf8cdb26deb6359ea0c9f76c6fffa0d3e339ddae4`。相对入场只新增 §109 计划（`d46f9b55e48a4c960b3653e8c9a2ec724ae30ab3eec352beb6efb50d1b35c3f0`），无删除；六个已有未跟踪源及两份轮次文档改动，tracked status 是登记，不将全树归本轮。另核 Git 忽略的工件；敏感排除项不读、不哈希。
- **实效补丁与冻结。** 六份 `before/` 物理前像重建的[实际补丁](../../../artifacts/B09/B09-FIX-2/20261127T180719Z-r62-bounded/R62-W2-source.diff)逐字节相同，**21,777 B**／`bd549ac54e8be7874c7e8ba20a4056f8633f2d82b55bfddc39b669cb49b3a056`，限 `services/host/src/analysis/{context-builder,orchestrator-v2,repair-feedback,result-v2,validation-report}.ts` 和 `tools/analysis/w2-failure-evidence.mjs`；三行政前像另核。[冻结](../../../artifacts/B09/B09-FIX-2/20261127T180719Z-r62-bounded/source-freeze.json) `f05d27212887b4dd555535380f25e2d05b4e380ca1a7e6f7f9d84a2097983bf0`：实核 298 源／1,655 编译输入／160 输出与本报告题头指纹。[命令摘要](../../../artifacts/B09/B09-FIX-2/20261127T180719Z-r62-bounded/validation-summary.json) `dbddd76f8062553de704a9312a5d2ddfb21d71c04ff848bf492398b69faf4c19`（635 项）；[登记](../../../artifacts/B09/B09-FIX-2/20261127T180719Z-r62-bounded/post-registration.json) `d3cc5a6c1926ee931c6614ecffdb3e8ee79e0c2b2b3018f829a125510dd7bc2f`（637 项）。§101/102/104/106/108 五旧索引分别 70/662/560/496/629 项。追加前 R1–R62 为 4,511 行、1,238,430 B／`bb78b3263b5597973b0aa8044e833af4bf4517e79c23f24508c5dde8992126b0`；R1–R61 前缀 `11917211293508102d23b55d69858ab05efa2873051c33bffd4d3e35ea49f066`。R62 `changes_requested` 仅属 §108，R61 七个具名对照不重开；§101 首错及各冻原非零不回写。
- **47 份命令分三账。** 核 `pre.json → command.json`、原日志和 42 份具名脚本绑定，含首轮留存脚本。① [旧 §108 冻](../../../artifacts/B09/B09-FIX-2/20261127T180719Z-r62-bounded/red/command.json) 1 条 exit 1：5 测 0 过、5 项隔离 RED，无业务失败根。② 格式写、类型、[可复现双构建](../../../artifacts/B09/B09-FIX-2/20261127T180719Z-r62-bounded/local/build/command.json)为 3 条准备 exit 0：格式写从 `bb2d8388…` 转最终源；类型仍用旧收据，双构建才转最终 build。③ 18:21:46.035 UTC 冻后 **43 条均前后同最终指纹，42 条 exit 0、1 条 exit 1**；优先 R29-01/02 十组（12 条命令、15 生产／诊断＋2 原文件独读）在 18:26:20.640 结束，其余最早 18:26:30.698 开始。[GREEN 首轮](../../../artifacts/B09/B09-FIX-2/20261127T180719Z-r62-bounded/green/stdout.log) 4/5；-03 的手造源漏接 [HistoryCard 的 manualRevision](../../../services/host/src/library/history-query.ts#L219)，使所用 `false` 比真实可达的 `true` 多 1 B。[修正样本投影](../../../artifacts/B09/B09-FIX-2/20261127T180719Z-r62-bounded/green-retry-entry.json)后[同限仅复验 -03](../../../artifacts/B09/B09-FIX-2/20261127T180719Z-r62-bounded/green-retry/command.json) 1/1；不改产品或断言，不倒填首轮 5/5。另有追加隔离 8/8、5 新＋8 原案各产/读、[邻接八文件 409/409](../../../artifacts/B09/B09-FIX-2/20261127T180719Z-r62-bounded/local/adjacent/command.json)及六源格式；无业务重试或以 skip/todo/失败 suite 作绿。包内 Node `v24.22.2`／`1c331340fa6cac5e4294725959070a143fa0507195a78ad77eed7943f719aac9`，npm `11.6.2` 据收据。前置 30 s／每测 35 s／每案 170 s 是本轮原限，不是新授权。
- **根、事务、历史、文件独读分开。** 20 个完成的失败评测根／275 个绑定附件＝优先 7/70＋新案 5/70＋原案 8/135；另有 8 个时钟诊断／32 绑定，不算根。逐笔原报告 **13 accepted、8 partial、0 fatal**。5 新案及 8 原案均有本地真实 Host/collector、临时 SQLite 业务提交、比较和独立连接历史；overview 原案 1 Run／7 AI，其余各 1／1，AI 正文及父链、note/paper 保留（例如 [label-fit 历史](../../../artifacts/B09/B09-FIX-2/20261127T180719Z-r62-bounded/genuine/label-fit/evidence/cases/conference-review/readback.json)）。另有 **15 次**另进程读**原评测文件**＝2＋5＋8，根摘要与原因一致（例如[等号原文件读](../../../artifacts/B09/B09-FIX-2/20261127T180719Z-r62-bounded/genuine/trial-at-cap/evidence/r53-regression-file-observation.json)），均为 `B09_EVAL_CASE_INCOMPLETE`、`failureReadable=true`、`contractAdmission=false`、`providerLiveAdmission=false`。模型、通知和收据为 `memory` 合成，不证明真实 SDK 终态或计费。命令零退出、业务已提交、失败文件可读、成功准入是四种不同的结论。

### R29 九项裁决与停线

| [R29 验收项](../../plans/2026-11-20-b09-r29-cross-layer-acceptance.md) | §110 裁决 |
|---|---|
| 01 授后未调 | **具名符合。** [首笔等号](../../../artifacts/B09/B09-FIX-2/20261127T180719Z-r62-bounded/priority/uninvoked-equality/case.json)一授零调 `ANALYSIS_TIMEOUT`；[续笔取消](../../../artifacts/B09/B09-FIX-2/20261127T180719Z-r62-bounded/priority/uninvoked-cancelled/case.json)两授一调 `ANALYSIS_CANCELLED`，两根各有文件独读、0 Run／0 AI。首笔整额预留 4 请求／16 工具／65,536 tokens／$0.1；续笔保首笔已知 2／1／100／$0.0001，未结整额另列 2／15／65,436／$0.0999。授权前空账、有效窗、时钟诊断不充业务根。 |
| 02 见证与结算 | **具名符合。** 稀疏 `n/h=1/2` 的真实失败账可结，`1/3` 拒；[跨窗续笔 2/32](../../../artifacts/B09/B09-FIX-2/20261127T180719Z-r62-bounded/priority/whole-window/evidence/second-cross-window/paired-observation.json)拒结仍保前笔。见证、拒序、marker 与财务收据分账，不当发票。 |
| 03 首因／回滚 | **具名首因符合，其余缺证。** [无标题原案](../../../artifacts/B09/B09-FIX-2/20261127T180719Z-r62-bounded/compat/no-heading-match/evidence/owned-no-heading-match/r53-regression-file-observation.json)保 `MODEL_NETWORK_ERROR`、`fallback_previous`。本冻无首／续 G02/G03 全组。四个派生新案首报 accepted、`initial` partial **提交**，不代首报 accepted 的单笔 partial **真进事务后回滚且无 Result**；事务前拒绝或 0/0 行差也不代。缺件不另算静态 P2。 |
| 04 通知与尾因 | **全配对缺证。** 仅有具名已结、拒结和普通尾错，不足以覆盖通知时缺终态、`usage=null` 后断流、完整通知与未通知的合法前缀；财务、协议和网络尾因仍分开。 |
| 05 未结预留 | **带 cap 的具名符合，全配对缺证。** 已知小计和未知笔整额另列；没有无 cap/null、缺价与合法已结零的完整同冻组，unknown 不补零。 |
| 06 上下文覆盖 | **仍冲突 R63-02～04；缺原生完整 parse／上下文截断配对。** 具名可读的 D1 2/7、短／长、派生 2/25、无匹配、两段 8,200 B 和三种临界取源只各证本案。初选、后取证据、索引截断、parser partial 和报告截断不混算。 |
| 07 分类／人工 | **W2 本 Run 原具名符合；跨版报告仍冲突 R63-01，人工生命周期缺证。** 规范 990 留存、1,008 仅拒一槽；原 `legacy-storage` 的继承、独立旧 subject 及三个真实人工设置语义保留。未证修改人工头前后旧 Run／再跑的完整保护；模型证据条件不施于继承和人工。 |
| 08 修复／预留 | **原 7/7 具名符合；仍冲突 R63-05、06，完整不足预算矩阵缺证。** 本冻 methods、N05、V05、overview 四个续授原案实量分别 4,563/4,835、5,628/6,008、5,649/6,046、9,474/10,088 B，是足额对照。[Host](../../../services/host/src/analysis/orchestrator-v2.ts#L497)按实际完整提示先核两请求预留；不能用事后消费、失败文件可读或别冻的测量补授权。 |
| N1 精确余一请求 | **缺证。** 两笔政策、恰余一请求、已发布可修 partial 的真实未续原因未见完整同冻实物。`label-fit` 是不可修的 C02；`maxAttempts=1` 对照也不能替代。 |

**交回原 Orca Pi 实现会话：**登记 R63 `changes_requested` **仅属 §110**，保 R1–R62、R63 原报告、§101 首错、所有旧冻和本轮两条非零。先据以上六条按发布／带原 parse 历史／无源文件分别提出最小判据与可区分的合法和不相容对照，注明仍缺的真实业务证据、兼容域、范围、副作用、限额及停线条件；不为反例制作或重封矛盾整根。若需实施、运行或增证，须另获明确授权。**3/10 权限已消费，本审不启动或放行 4/10。** FIX-2 `review`、父 B09 `blocked / needs_evidence`、R30/R42 停线、F06 暂停。[本冻正式状态](../../../artifacts/B09/B09-FIX-2/20261127T180719Z-r62-bounded/current-mandatory-status.json)：W1 零探针、整文件 `not_run`；全源与严格 A 的 B01–B09 九叶 `not_run`，计数／退出 null、0 正式工件，六源均为每叶声明源。G-B/G-F/G-R `not_started`。完整 W2/M1/S1–S7、成功准入、FIX-1 §50 双协议真实 SDK 终态／SDK-R、适用包与外证、F09/F11、F10 新 D2 及发行均未放行。

六源未改三端 IPC1、迁移、备份或网络协议；不以未改当验收。历史仍须展示标题、发表时间、有序作者与第一署名机构或明确标缺，不以导入时间替代、不触发重分析；证据绑 PDF 哈希／版本／parse／块／页，坐标不可靠降页级。保护 AI 与人工修订、notes、人工 metadata。备份须一致 SQLite 快照、先保护 GC 并固定对象、最后提交 manifest，恢复新目录且排除密钥；DOI 逐跳验公网地址、固定已验地址及 TLS，不与内网备份混同。按 [ADR003](../../adr/003-development-vs-release-validation.md) → [ADR002](../../adr/002-platform-validation-and-release-builds.md)，开发期 B02/B13/G-B 可用真实 Windows 开发机随包证据；包内 runtime、系统凭据单独授权／跨进程读／仅清自建项不免。干净无 Node 的 Windows 留 V01/V02 独立 VM＋小范围分发；macOS/Debian 原生延期不免实现与独审。签名、三端 Actions Release 产物属发行阶段；构建不是功能实测或发布授权，ACK 不是 Host 接纳或结算。

## R64 — §112 接管 4/10：R63 六项修订与 R29 同冻复审（§112 冻结日 2026-11-27 UTC）

**结论：`changes_requested`，仅归 [§112](../rounds/B09-FIX-2.md#L1144)。** HEAD `419323634caa5a0141882bf9567b378fd05209ee`，source `50e97b465e903007e9e900b6c94729d363c3a50c1bac70eec3ce214a9e5f73f7`，build receipt `12b960d9868aa675137faa55f0b6d022b06c82e9e07ce6eea05e1378ee09cfd3`。源码、构建回执、轮次登记和下述冻后证据指向同一版。**R63-01～06 的原反例在具名对照内均已区分。** 仍有六项可由本版已有字段判定的静态 P2；不把它们归成六个业务 RED，也不表示都由本轮补丁引入。未观察到错写、损库、超支、额外派发或成功准入。[R63](#L4513) 的结论只归 §110；不重判 §108 或 R62 原五项。

### 新发现与最小修订位置

三个入口不能互相借证：[事务](../../../services/host/src/storage/database.ts#L960)有当次源、实际 context 及人工设置；[历史](../../../services/host/src/storage/database.ts#L879)有原绑定 parse、块和 `metadata:{}`，没有旧书目头；[文件](../../../tools/analysis/w2-failure-evidence.mjs#L859)只持账、逐笔报告、形状及可能已有的 Result。以下算式只对这些入口能看到的字段成立，未运行反例，未改造或重封任何根。`T` 是 parse 总块数，`I=min(T,24)` 是索引数，`S` 是初选数；`L` 是原提示 UTF-8 字节，`C` 是它在请求字符串中的内容字节（不含 13 B 信封）。

1. **R64-01 · P2 · R29-07｜旧文件每笔已禁 C02，却仍容许该 producer 不会产生的枚举维度 `C01/rawValue`。** [普通 Result2](../../../services/host/src/analysis/result-v2.ts#L440)及[旧文件遍历](../../../tools/analysis/verify-contract-evaluation.mjs#L420)确已传 `ordinary`。但[公共快照和槽检查](../../../services/host/src/analysis/validation-report.ts#L149)对 `C01/dimension` 检查布局，对 `C01/rawValue` 不检维度；[限制 rawValue 拒绝只来自自由文本](../../../services/host/src/analysis/validation-report.ts#L565)的谓词只在 W2 可达性入口调用。普通 Candidate2 也用[同一归一器](../../../packages/contracts/src/analysis-contract.mjs#L653)：`articleForm` 等枚举即使 raw 是空白，未映射也是非空 `unknown`，只能因其它条件（例如缺证且无理由的 V05）遭拒，不能因规范值为空报 C01。两报告、不同候选、`fallback_previous` 时，选中首报正常，未选次报在原 target 标签声称 `articleForm/C01/rawValue`；槽、次序、legacy 首因和报告摘要都不能单独排掉这个矛盾。**最小修订：**在已知普通 producer 的逐笔及 Result2 报告边界复用共同的 C01 字段／维度规则；不要给纯结构快照套 W2 全部规则。保枚举 `unknown`、真实 `C01/dimension`、自由文本 `C01/rawValue`、旧合法 V05／回退，以及显式 W2 的 C02 后 V05。此项不是说 §112 仍漏禁 C02，亦未运行旧版成功准入。

2. **R64-02 · P2 · R29-06／上下文绑定｜固定 W2 发布入口手里有确值，却只在 `storage` 分支对实际 context。** [Service](../../../services/host/src/analysis/service.ts#L214)把 `outcome.context` 交给 [writer](../../../services/host/src/storage/database.ts#L1238)，`fixed` 和 `storage` 均收到它；[scope、sourceSha256、cacheKey 和三个覆盖字段的对照](../../../services/host/src/storage/database.ts#L988)却以 `fixture === 'storage'` 起头。单看 `cacheKey` 即可区分：同一次固定库合法 `fallback_previous` 发布的 key 只能等于[真实 builder 的 key](../../../services/host/src/analysis/context-builder.ts#L639)，并由 [Host 原样写入](../../../services/host/src/analysis/orchestrator-v2.ts#L637)。另一个不同的 64 位小写十六进制串仍合[字段形状](../../../packages/contracts/schema/analysis-result-v2.schema.json#L62)。它不参与这次 `analysisSourceHash(source)` 的计算；[带源 Result 检查](../../../services/host/src/analysis/result-v2.ts#L855)及事务内的历史读也不比较这个实际 key。复读一份相同的错值不能补上绑定。**最小修订：**两个显式 W2 发布分支都与已传入的可信 context 做精确比较；仅 `fixed` 的首次发布／空来源限制和仅 `storage` 的自然投影资格保持分开。带原 parse 的普通历史不得用今日 metadata 或任意 config 重建旧 key；见[摘要角色](../../design/b09-fix-2/r41-shared-contract.md#L269)。不声称模型可指定 key、实际原件有错或固定库已误写。

3. **R64-03 · P2 · R29-06/08｜无源文件知道全选且未跳过时，仍只核最终表示，不核较长的末次试加。** [历史合计](../../../services/host/src/analysis/context-builder.ts#L530)已修 R63-02；[文件基础帽](../../../tools/analysis/w2-failure-evidence.mjs#L917)却仅对[按最终形状编码的下界](../../../services/host/src/analysis/repair-feedback.ts#L401)比较 16,384。overview `S=T=25,I=24,truncated=true` 时，全部 25 块都进正文，必无 skip、未触 32 上限。[末次试加](../../../services/host/src/analysis/context-builder.ts#L622)的 `contextTruncated=false`，最终才因 index 变 `true`；`indexTruncated` 两次均是 `true`。按本冻模板、页 0 及存储最短字段，匿名**最终** raw 下界 **6,423 B**。一个已绑块的五条互斥 ASCII 类别引文，长度为 `4×2048 + 1770 = 9962`；块必入正文，但可能正是唯一未进索引的块。依本版同一成员表，只把一个已计的 1 B 正文替换成 9,962 B，最终下界 **16,384**，文件基础帽不拒；同一路径的末次 trial 却至少 **16,385**，不能全选。其余成员的双属字节已在 6,423 内，不再相加。**最小修订：**只在形状本身已证“有末次选择、此前不可能 skip、截断仅来自索引”时另核 trial raw 界；不要给真实传送／修复用的最终提示增 1 B。保短 1 B 的 trial 等号、确可先 skip 的路径和仅靠工具取得的引用。无需知道块名、次序或旧 metadata；本例是尺寸推导，不是派生 `two-at-cap` 的另一份根。

4. **R64-04 · P2 · R29-06/08｜overview 的零初选本身有时已证明索引预览经过裁剪，不能仍按空预览计修复输入。** [无已知引文时的成员下界](../../../services/host/src/analysis/repair-feedback.ts#L345)与[索引占位](../../../services/host/src/analysis/context-builder.ts#L279)在 `S=0,T=I=1,true` 给预览 0 B。这里没有详情 matcher 或 32 项 break：唯一块必试加且因尺寸跳过。反设正文 UTF-8 ≤160 B；在允许的最宽存储书目（作者总数五位、显示四人、合法 day、长旗，仍按 `6×(512+4×128+512)` 放宽文本）下，页 0、空 evidence、空 preview 的 `false` 骨架至多 **12,413 B**；单条空正文 entry 是 **60 B**。即使正文和预览每个输入字节都各按 6 B 内层 JSON 算，整次 trial 也至多 `12413+60+2×6×160 = 14393 < 16384`；即使用通用四位页码上界再加 3 B 也一样。故若真 `S=0`，正文必超 160 B，[overview clip 循环](../../../services/host/src/analysis/context-builder.ts#L132)必运行，其[既有裁剪后下界](../../../services/host/src/analysis/context-builder.ts#L27)为 **155 B**。本形状当前无引文的基础 `Lmin=3171`，至少应为 **3,326**；`C` 同样至少多 155，`L+C` 多 310，不从预览长度推 `g` 或字符组成。**最小修订：**给这一已证跳过的索引成员计 preview 长度界，与已有 quote 保证取大而非相加；先在已能区分的单块 overview 上做，不把所有截断都当长块。保真实可跳的长正文、无匹配的短 detail 可零选、未证 skip 的孤立尾 high surrogate 可致空预览。这里 `S=0` 可以合法，矛盾在所称提示尺寸，不在允许这个计数。

5. **R64-05 · P2 · R29-03／选中结果来源｜Result3 逐槽合法及整件不超 49,152 B，不能替代原 Candidate2 的 24,576 B 包装帽。** [Host 入参](../../../services/host/src/analysis/validation-report.ts#L958)量含 `{candidate:…}` 的原包装；[Result3 reader](../../../services/host/src/analysis/result-v2.ts#L477)量 Result 本身，[保留 claim](../../../services/host/src/analysis/result-v2.ts#L621)及[本 Run 标签](../../../services/host/src/analysis/result-v2.ts#L754)逐槽过原形状，却未把这些原字段的**必需包装宽度**与入口帽比。`analysisContractDigest(report)` 绑定账内声明，不等于核过该候选的编码尺寸。按本冻 [`ranked-skip` 已全接纳原槽](../../../artifacts/B09/B09-FIX-2/20261127T191003Z-r63-bounded/genuine/ranked-skip/evidence/cases/conference-review/result.json)只加字段长度及原 grammar：不带可选 `confidence` 的包装是 **2,946 B**，实际 Result 文件含 LF 为 **12,779 B**。其中三条 `reported` 的 `claim.text` 内容各 24 B。仅作字段宽度对照：三处内容若为 7,200／7,200／7,302 B（非 BMP 可使每处都不超 2,048 码点），则包装恰 **24,576**；最后多 1 个普通字节即 **24,577**，即使完全没有 `confidence` 也不可能从本版入口接纳。相应 Result 的相同增量只到 **34,410 B**，不会由 Result 帽代拒。既有引文、块、初选或归一值不提供这项总宽检查。**最小修订：**在 W2 各共有 Result 入口用原槽和确定的包装结构核必要下界；原槽齐且上限排除了可选字段时，可用唯一原形正向核候选规范摘要（[§4.3](../../design/b09-fix-2/r41-shared-contract.md#L236)）。不把宿主占位、派生 number、继承／人工或未知 confidence 当原候选；不再造完整替身使合法 partial 误拒。实际 2,946 B 对照没被改过，未观察到越界候选或无 Result 事务回滚。

6. **R64-06 · P2 · R29-08｜首稿只剩一个未知标签时已有可证上界，续授测量仍只核通用 raw 帽及下界。** [文件的第二次尺寸检查](../../../tools/analysis/w2-failure-evidence.mjs#L929)已有首报、已验 Result 和[保护槽确宽](../../../services/host/src/analysis/result-v2.ts#L174)；[`fixtureRepairPromptSizeIsPossible`](../../../services/host/src/analysis/repair-feedback.ts#L489)虽核五个下界所导出的不等式，却未用已知字段收紧 32,768 B 的 raw 上界。[原生 overview 对照](../../../artifacts/B09/B09-FIX-2/20261127T191003Z-r63-bounded/compat/overview-c01-repair/evidence/R61-observation.json)的首报只拒 `l3`（`topics`，`C01/rawValue`＋V05），原 7 个 claim、前三个标签均受保护。按[原反馈编码](../../../services/host/src/analysis/repair-feedback.ts#L33)计数：反馈中原候选对象以外 **889 B**；内对象按确知字段、目标空 IDs、目标 raw/reason 两串按空内容作为**宽度原点**、暂不计 confidence 为 **3,471 B**（并非声称空串合法）。未知 raw 至多 `6×160`，理由取 `max(6×128,2)`（null 与 `""` 的宽差 2）；即使保留可选 confidence 并宽给 **14＋32 B**（含逗号、键、冒号及有限 [0,1] JS 数字的规范串），整个 raw 也至多 **`16384+889+3471+960+768+46 = 22518 B`**。真实 `9474/10088` 不受影响；仅作不等式对照，把这对都加 14,000 得 `23474/24088`。旧下界仍满足（body−raw 不变、和更大、`2raw+13−gmin` 更宽），低于通用硬帽；相同配置每份 `24088+2048=26136≤32768`，两份 **52,272 tokens／$0.052272** 也没超过首笔后 65,436／$0.0999 的余额。但 **23,474 > 22,518**，绝不是这个首报和保护槽能产生的 raw。**最小修订：**按[同一编码树的上下界](../../design/b09-fix-2/r41-shared-contract.md#L181)复用已证槽宽，只有未知叶取各自 schema／规则上界，再与真实基础帽和通用硬帽取交；不将修后 target 当首稿、不反查私有文字、不把尺寸相容当授权。此项与 -05 的**选中**候选入口帽不同；没有改观测值、制作矛盾整根或发生该笔支出。

### R63 原六项在 §112 可确认什么

| 项 | 同冻原件及结论 |
|---|---|
| 01 报告 profile | **原例符合。** `ordinary` 覆盖旧文件每一笔及普通 Result2 的选中报告；显式 [W2 文件](../../../tools/analysis/w2-failure-evidence.mjs#L590)仍可读 C02。隔离保普通 V05、同一 legacy code 的真实 C01，及 W2 单槽 C02 后 V05、不可续授。[W2 `label-fit`](../../../artifacts/B09/B09-FIX-2/20261127T191003Z-r63-bounded/compat/label-fit/evidence/R62-observation.json)真读：规范 990 留存、1,008 拒对应槽，D1 `[2,7,false]`、3,408 B、`initial` partial、1 Run／1 AI。未跑旧成功准入；R64-01 不是这个 C02 回归。 |
| 02 末次试加 | **带原 parse 的原例符合。** 两个派生 Methods、`T=25`：[two-at-cap](../../../artifacts/B09/B09-FIX-2/20261127T191003Z-r63-bounded/genuine/two-at-cap/evidence/R63-observation.json)正文 6,000/5,910 B，两条末试 16,384、最终 16,383，`[2,25,true]`；[two-over](../../../artifacts/B09/B09-FIX-2/20261127T191003Z-r63-bounded/genuine/two-over/evidence/R63-observation.json)多 1 B，仅 `[1,25,true]`、10,412 B，引用仍可来自两块。保只因 index 截断和确有先前 skip 的路径。 |
| 03 同一历史分支 | **原例符合。** [区间按 trial 分割](../../../services/host/src/analysis/context-builder.ts#L392)，每支同一基础宽、先前选宽、逗号、skip；非计数单调假设。四块 12,770/1/1/1 B，[ranked-take](../../../artifacts/B09/B09-FIX-2/20261127T191003Z-r63-bounded/genuine/ranked-take/evidence/R63-observation.json) 与 [ranked-skip](../../../artifacts/B09/B09-FIX-2/20261127T191003Z-r63-bounded/genuine/ranked-skip/evidence/R63-observation.json)经不同合法书目取源分别 `[1,4,true]`、16,383 B 与 `[3,4,true]`、3,739 B；持原 parse 的隔离拒 2。32 项 break 保留。65,536 步耗尽仅表示已有必要界未排除，**不是找到了可达路径**，不据此报新错或重建旧 metadata。 |
| 04 作者总数 | **原例符合。** [书目域](../../../packages/contracts/schema/paper.schema.json#L78) `maxItems=10000` 供[历史上界](../../../services/host/src/analysis/context-builder.ts#L360)使用；不是 4 或 `0xffffffff`。[stored-authors](../../../artifacts/B09/B09-FIX-2/20261127T191003Z-r63-bounded/genuine/stored-authors/evidence/R63-observation.json)真实存取 9,999/10,000，均只显示前四名；4,434 B Methods 初选，`[1,1,false]`、7,182 B，隔离拒漏选，较长可跳对照仍在。不向通用 builder 添加存储先验。 |
| 05 同块多引文 | **原例符合。** [同块去重和内容宽度](../../../services/host/src/analysis/result-v2.ts#L255)不把同一字符在不同引文中反复相加；互斥类别的逐字符最大计数之和、等长互异且共享唯一首标记的组、单条编码逐指标取最大。两类七条 ×2,048 B 都证正文 ≥14,336 B；单块全选时仅模板前缀加正文已 16,890>16,384。保重复、前缀、可重叠、UTF-16 跨边界和工具后取。核的是[定点断言](../../../artifacts/B09/B09-FIX-2/20261127T191003Z-r63-bounded/predicates.test.mjs#L72)，不是七条引文的真实已发布错误 Run；不拼引文证明数值。 |
| 06 部分覆盖 | **原例符合。** [同一成员表](../../../services/host/src/analysis/repair-feedback.ts#L337)按每指标在同一无／index／正文／双属安排下取最小，再补匿名交集。69/88 B、`[1,7,true]` 较匿名 `L/C` 各 +157、`L+C` +314；不把 preview 内容或 `g=2L−C` 当已知。[追加隔离](../../../artifacts/B09/B09-FIX-2/20261127T191003Z-r63-bounded/unit.test.mjs#L76)覆盖 7/7、空交集及部分成员；两个真实派生 overview 均有四个已证引用块，独读可读；原生 7/7 真续授测量仍是 9,474/10,088 B。不是完整不足预算矩阵。 |

### 冻版、执行和证据归属

- **独立性。** 本会话未参与 §111/112 的实施、制样、执行或冻结；与 R58–R63 是同一原 Orca 独审，不是第二名独审。shell 可见 `openai-codex/gpt-6.2-astra`、`01a2184a-ec2a-73b2-b0e1-0ea90540ca23`；[实施入场](../../../artifacts/B09/B09-FIX-2/20261127T191003Z-r63-bounded/entry.json)为 `openai-codex/gpt-6.2-sol`、`01a21b1b-1cb3-7449-9240-921744a2e96b`。这是可见元数据，不是认证。已核 [§111 计划](../../plans/2026-11-27-b09-r63-report-and-context-branches.md)（`2dc4a134f5969caf31118811b577f37f4369dcfe60925e737cad8e4710d4e136`）、[current](../rounds/B09-FIX-2-current.md)、[status](../status.json#L11898) 和 [R64 交接](../../../artifacts/B09/B09-FIX-2/20261127T191003Z-r63-bounded/R64-review-handoff.md)。本审只查源码、原件、摘要及尺寸算式；未执行产品、测试、构建或 verifier，未开库、读凭据、调用外部模型、切模型或建 Agent/worktree。
- **实际树和前像。** `main` 较本地 `origin/main` 领先 1，空 index，dirty。29 项 tracked，禁 ext-diff/textconv 的排敏 diff **1,721,161 B／`af723137d5b5b0d90f78eae3f74ce7919647235167b5688b7a5368f25847aeb6`**，排三登记文档 `2f13e540416258969f939179e8e4694d1313ffdf40c358fe8c1b68347cbdfe91`，`diff --check` 干净。审前 368 个未跟踪路径／367 个非敏感映射，摘要 `1c6545d4d80044356f36e4e5be5a164c6b895e57ef3a0a659909300078f431e7`，排本报告 `acac069635ed6563d7a158a5919ece8bbb141cabebfe35e0a683657ee69767be`。相对入场只新增 §111 计划、无删除，六个既有未跟踪源及两份轮次文档变化；tracked status 是登记。Git 忽略的工件另核，不读／哈希敏感排除项。六个物理 `before/` 与当前实际文件重建的[补丁](../../../artifacts/B09/B09-FIX-2/20261127T191003Z-r63-bounded/R63-W2-source.diff)逐字节相同，**18,483 B／`ce080180adbfcc04011888499fe68b7de794a4e97f6e292eb4a7f5a117329578`**；只涉 `services/host/src/analysis/{context-builder,repair-feedback,result-v2,validation-report}.ts` 与 `tools/analysis/{verify-contract-evaluation,w2-failure-evidence}.mjs`。三份行政前像另账，不把全树差异归给 §112。
- **冻结链。** 入场 SHA `1fef3b8581b6ec5d2c4d44ae5238e89d25ff0a619d5cd920c151aa621f802ec0`；[冻结](../../../artifacts/B09/B09-FIX-2/20261127T191003Z-r63-bounded/source-freeze.json) `94cb6bd6373077e3dd4f603a532cb1d62b935027d825c14e7e97f7c5ceb24200`，实核 298 源／1,655 编译输入／160 输出。[逐命令摘要](../../../artifacts/B09/B09-FIX-2/20261127T191003Z-r63-bounded/validation-summary.json) `2fb90069e13cf9915802a097af3dea152e5c6963e5ccc5c2880db27b73329a75`，631 项；[登记](../../../artifacts/B09/B09-FIX-2/20261127T191003Z-r63-bounded/post-registration.json) `f08a9d2c0fcb7877b8bc3b1918cb7b907dd400718e842ee3613cc38cbe52aa0c`，633 项。旧 §101/102/104/106/108/110 的 70/662/560/496/629/637 项及原非零保留。追加前 R1–R63 共 **1,264,766 B／4,567 行／`7d197b4f961751d3ffbd98eabed7a63b8cb63d329db734527be318dbc96d0361`**；其中 R1–R62 前缀 `bb78b3263b5597973b0aa8044e833af4bf4517e79c23f24508c5dde8992126b0`。
- **47 份命令，三笔账。** 从 `pre.json` 到 `command.json`、日志及 42 份具名脚本绑定（含原 RED 脚本）。① 旧 §110 冻[首条 exit 1](../../../artifacts/B09/B09-FIX-2/20261127T191003Z-r63-bounded/red/command.json)：6 测 0 过，-02～06 五个定点 RED；-01 的 W2 正对照在 null-prototype 深比较先失败。[只校同 JSON 字段的比较适配](../../../artifacts/B09/B09-FIX-2/20261127T191003Z-r63-bounded/red-retry-entry.json)后，同限只复验 -01，[第二条 exit 1](../../../artifacts/B09/B09-FIX-2/20261127T191003Z-r63-bounded/red-retry/command.json)才是真正的普通 profile 隔离 RED；二者均非业务失败根。② 格式写、类型、[可复现双构建](../../../artifacts/B09/B09-FIX-2/20261127T191003Z-r63-bounded/local/build/command.json)三条准备 exit 0；格式写从 `ad88f60c…` 转最终源，类型仍旧 build，双构建才换最终收据。③ **19:20:41.968 UTC 冻后 42 条，前后均为题头指纹、全部 exit 0。** R29-01/02 十组先行（12 命令，15 生产／诊断测试＋2 原文件独读），19:24:30.849 结束；其它最早 19:24:41.313。随后 6/6 定点、8/8 追加、5 新＋8 原案分别生产／独读、[邻接八文件 409/409](../../../artifacts/B09/B09-FIX-2/20261127T191003Z-r63-bounded/local/adjacent/command.json)及六源格式。无冻后或业务重试，无 skip/todo/失败 suite 冒绿。包内 Node `v24.22.2`／`1c331340fa6cac5e4294725959070a143fa0507195a78ad77eed7943f719aac9`、npm `11.6.2` 据原收据；适用前置 30 s／每测 35 s／每案 170 s 是原限，不是新许可。
- **根、数据库历史、原文件独读分列。** 20 个完成的失败评测根／270 个绑定附件＝优先 7/70＋新案 5/70＋原案 8/130；另有 8 个时钟诊断／32 绑定。逐笔原报告 **13 accepted、7 partial、0 fatal**。5 新＋8 原均是真实本地 Host/collector、临时 SQLite 提交、比较和独立连接历史；两新 overview 及原 overview 各 1 Run／7 AI，其它十案各 1／1。原库行紧凑正文与文件含 LF 的摘要分别核，AI 正文／父链、note／paper 保留（例：[ranked-take 历史](../../../artifacts/B09/B09-FIX-2/20261127T191003Z-r63-bounded/genuine/ranked-take/evidence/cases/conference-review/readback.json)）。**15 次**另进程读原评测文件＝2＋5＋8，每次核原根摘要、`B09_EVAL_CASE_INCOMPLETE`、`failureReadable=true`、`contractAdmission=false`、`providerLiveAdmission=false`（例：[原文件读](../../../artifacts/B09/B09-FIX-2/20261127T191003Z-r63-bounded/genuine/ranked-take/evidence/r53-regression-file-observation.json)）。五个新案均为合法**派生** parse、首报 accepted／`initial` partial／`repairPrompt=null`；不代全原生截断或实际回滚。模型、通知和收据为 `memory` 合成；命令成功、业务已提交、失败文件可读、成功准入与真实 SDK／结算不是同一事实。

### R29 九项裁决和停线

| [验收项](../../plans/2026-11-20-b09-r29-cross-layer-acceptance.md) | §112 局部裁决 |
|---|---|
| 01 授后未调 | **具名符合。** [首笔等号](../../../artifacts/B09/B09-FIX-2/20261127T191003Z-r63-bounded/priority/uninvoked-equality/evidence/first-rollback-equality/r53-regression-file-observation.json)一授零调 `ANALYSIS_TIMEOUT`，整额预留 4 请求／16 工具／65,536 tokens／$0.1；[续笔取消](../../../artifacts/B09/B09-FIX-2/20261127T191003Z-r63-bounded/priority/uninvoked-cancelled/evidence/second-cancelled/r53-regression-file-observation.json)两授一调 `ANALYSIS_CANCELLED`，保首笔已知 2／1／100／$0.0001，另列未结 2／15／65,436／$0.0999。两案各 0 Run／0 AI、有原文件独读；授权前空账和时钟诊断不充业务根。 |
| 02 见证与结算 | **具名符合。** 稀疏 `n/h=1/2` 可结、`1/3` 拒；[续笔跨窗 `2/32`](../../../artifacts/B09/B09-FIX-2/20261127T191003Z-r63-bounded/priority/whole-window/evidence/second-cross-window/paired-observation.json)拒结且保前笔。重复／稀疏／拒序见证不当发票，不外推全财务矩阵。 |
| 03 首因／回滚 | **具名首因符合，选中来源仍有 R64-05；真回滚缺证。** [无匹配原案](../../../artifacts/B09/B09-FIX-2/20261127T191003Z-r63-bounded/compat/no-heading-match/evidence/owned-no-heading-match/r53-regression-file-observation.json)保 `MODEL_NETWORK_ERROR` 与 `fallback_previous`；无本冻首／续 G02/G03 全组。五个新案是首报 accepted、单笔 `initial` partial **已提交**，不是同类单笔真进事务、回滚且无 Result；事务前拒绝和 0/0 行差也不代证。 |
| 04 通知与尾因 | **全配对缺证。** 通知时缺终态、`usage=null` 后断流、完整通知及未通知合法前缀须分别保财务首因、协议码和尾因；本冻零退出不能补齐。 |
| 05 未结预留 | **带 cap 的具名符合；全配对缺证。** 已知小计和原未结整额分列；没有无 cap/null、缺价及合法已结零的完整同冻组，unknown 不补零、不退款。 |
| 06 上下文覆盖 | **R63 的末试、分支和作者原例符合；仍冲突 R64-02～04，缺原生完整 parse／上下文截断配对。** D1 2/7、无标题、单块及两块临界、派生 overview 1/4 与 3/4 只证各案；区分初选、工具补证、index 截断、parser partial 与报告截断。 |
| 07 分类／人工 | **W2 规范值和普通 C02 隔离具名符合；普通报告字段可达性仍冲突 R64-01，人工生命周期缺证。** 有理由／无理由、原 raw、继承来源和人工设置按各自入口处理；旧多源人工案不移作本冻修改人工头前后旧 Run／再跑的实证。 |
| 08 修复／预留 | **原多引文、+157 及足额续授具名符合；仍冲突 R64-03、04、06，完整不足预算矩阵缺证。** 本冻 methods、N05、overview 三个 `repair_accepted` 原案实量为 4,563/4,835、5,628/6,008、9,474/10,088 B；首笔余额、两请求预留、请求／context／金额守卫与事后用量分账。[Host](../../../services/host/src/analysis/orchestrator-v2.ts#L500)仍用实际提示检查，不把书面界当授权。 |
| N1 恰余一请求 | **缺证。** 无二笔政策下恰余一请求、可修 partial 已发布并留真实未续原因的完整同冻实物；`maxAttempts=1` 或不可修的 `label-fit` 不代证。 |

**交回原 Orca Pi 实现会话：**登记 R64 `changes_requested` **只对 §112**；保 R1–R63、R64 原报告、§101 首错、全部旧冻及 §112 两条非零。先按六项分别提出最小修订和合法／不相容对照，列清实际事务、有原 parse 的历史、无源文件各自的证据、兼容域、副作用、限额和仍缺业务实物。不要制作矛盾整根。不得以此自动实施、运行或启动 **5/10**；4/10 权限已消费，新增操作须另获明确授权。

FIX-2 `review`、父 B09 `blocked / needs_evidence`；[R30 的产品停线](#L2641)及 [R42 的设计停线](#L3246)均未解除，F06 不扩面。[本冻正式状态](../../../artifacts/B09/B09-FIX-2/20261127T191003Z-r63-bounded/current-mandatory-status.json)：W1 **零探针**、整文件 `not_run`；全源及严格 A 的 B01–B09 九叶 `not_run`，计数／退出 null、0 正式工件，六源均为每叶声明源。G-B/G-F/G-R `not_started`。完整 W2/M1/S1–S7、成功准入、FIX-1 §50 双协议真实 SDK 终态／SDK-R、适用包与外证、F09/F11、F10 新 D2 和发行均未放行。

六源未改三端 IPC1、迁移、备份或网络协议；未改不等于已验。历史仍须显示标题、发表时间、有序作者、第一署名机构或标缺，不以导入时间代替、不触发重分析；证据绑 PDF／版本／parse／块／页，坐标不可靠时降页级。保 AI 与人工修订、notes、人工 metadata。备份须有一致 SQLite 快照、先保护 GC／固定对象、最后提交 manifest，恢复新目录并排密钥；DOI 逐跳验公网、固定已验地址及 TLS，不与内网备份混同。按 [ADR003](../../adr/003-development-vs-release-validation.md) → [ADR002](../../adr/002-platform-validation-and-release-builds.md)，开发期 B02/B13/G-B 可取真实 Windows 开发机随包证据；包内 runtime、系统凭据单独授权／跨进程读／只清自建项不免。干净无 Node Windows 留 V01/V02 独立 VM＋小范围分发；macOS/Debian 原生延期不免实现及独审。签名、三端 Actions Release 产物属发行阶段，构建、ACK、失败文件可读均不是发布、业务准入或结算授权。

## R65 — §114：发布确值、上下文试加与候选包装的同冻独审（接管 5/10，2026-11-27 UTC）

**代码：`changes_requested`，仅对 §114 的 `2555dd8a… / 02da5134…`；验收：`needs_evidence / blocked`。** 实际六源补丁、构建及冻后 40 条命令的身份一致。R64-01～06 的六个具名反例在本冻都有可区分的处置。仍有七项静态 P2；首先是**合法单笔 partial 已进入事务、但回滚后没有 Result 时，现有公共预检仍可能丢掉真实失败根**。本冻能证明该类单笔确可提交，不能声称已观测其回滚。现存工件没有显示业务错写、额外派发、超支或成功准入。[R64](#L4569) 只归 §112，[R63](#L4513) 只归 §110；不重开 R63 原六例，不改判旧冻。

**独立性与权限。** 本会话按 `/pov-review B09-FIX-2` 接 `msg_a880647121c7`，是先前 R58–R64 的同一独审，未参与本轮实施、制样、执行或冻结，不是第二名独审。shell 可见 `openai-codex / gpt-6.2-astra / 01a2184a-ec2a-73b2-b0e1-0ea90540ca23`；[入场](../../../artifacts/B09/B09-FIX-2/20261127T200940Z-r64-bounded/entry.json)记实施为 `openai-codex / gpt-6.2-sol / 01a21b1b-1cb3-7449-9240-921744a2e96b`。均为可见元数据，不作认证。核了 [§113/114](../rounds/B09-FIX-2.md#L1151)、[current](../rounds/B09-FIX-2-current.md)、[机器状态](../status.json#L11905)、[六项计划](../../plans/2026-11-27-b09-r64-publication-and-wire-widths.md)和[交接](../../../artifacts/B09/B09-FIX-2/20261127T200940Z-r64-bounded/R65-review-handoff.md)。owner `msg_6263ae1b2f53` 的 5/10 实施权限已消费。本审只读原件、源码和做散列／尺寸算术；未执行产品、测试、构建或 verifier，未开库、读凭据、外发论文、构造不一致整根、委派或切模型。唯一项目写入是追加本节。

### 影响裁决的发现（均针对 §114 的实际代码）

下列“可排除”是**必要条件**：事务入口有当次 `AnalysisContext` 和源；历史有原绑定 parse、块及 `metadata:{}`，没有旧人工书目头；无源文件按其绑定的账、逐笔报告、形状及可能已有的 Result 判断。一次摘要匹配、尺寸相容、预检返回或独立文件读均不是实际授权、事务提交或结算。

1. **R65-01 · P2 · R29-03｜真实事务回滚与“没有 Result 时无法从报告证明 partial”混在了一起。** [原生 `candidate-at-cap`](../../../artifacts/B09/B09-FIX-2/20261127T200940Z-r64-bounded/genuine/candidate-at-cap/evidence/R64-observation.json)是一笔已结 `accepted`、`[7,7,false]`；本 Run 的标签无证据 ID **但有明确理由**，故 [Host 用实值](../../../services/host/src/analysis/orchestrator-v2.ts#L594)作合法 `initial` partial，经 [Service](../../../services/host/src/analysis/service.ts#L214) 进事务，实际 **提交** 1/7。若同类已经进事务的写入遇普通 SQLite 错误、回滚成功，[DB 会返回 `STORAGE_TRANSACTION_FAILED`](../../../services/host/src/storage/database.ts#L1365)，[collector](../../../tools/analysis/collect-contract-evaluation.mjs#L491)没有 `outcome`，不应有 Result／比较／业务读回。此时[共用预检](../../../tools/analysis/w2-failure-evidence.mjs#L721)只从报告 `partial` 或 context 截断推出 `initialPartial=true`；在此是 `null → partial_unproven`，不是 `eligible`。[源复查和投影拒绝](../../../tools/analysis/w2-failure-evidence.mjs#L792)考虑了此分支，**`transactionFailure` 却必须 `canProject`**。此时不是 `deferredResult`、模型尾错、活动性或协议失败，写前到 `B09_EVAL_LEDGER_INVALID`，不能封存原事务失败。问题是丢失原失败与已结账的证据，不是该回滚应写 Run。**最小处置：**先在共享契约分清“Host 已交回、Service 在本次操作实际进入事务并回滚”的写端事实和“无源读端不能否定此路径”；沿真实作用点传有界归属，不把同名异常、源复查标记或 `partial_unproven` 本身当进事务证据。保无可选结果、投影前拒、源变、过期、未启用此发布分路的反对照。需要另授权才取真回滚、0/0 与另进程原失败文件读；本冻无此业务 RED。

2. **R65-02 · P2 · R29-07｜普通报告现在查“出现的 C01 属于哪个维度”，仍不查已经遍历的标签必报什么、能报几次。** [普通逐笔](../../../tools/analysis/verify-contract-evaluation.mjs#L420)及 [Result2](../../../services/host/src/analysis/result-v2.ts#L474)走 `snapshotValidationReport(...,'ordinary')`。[槽检查](../../../services/host/src/analysis/validation-report.ts#L139)和[次序检查](../../../services/host/src/analysis/validation-report.ts#L254)排掉枚举的 `C01/rawValue`，却只把已见规则加到 Set；同一非数值路径可同序重复。按[真实遍历](../../../services/host/src/analysis/validation-report.ts#L1123)，完整遍历的 `layout.labelDimensions[i] === null` **必且只**产生一个 `C01/dimension`，可能随后再有 V05；普通报告仅给这个拒绝槽 V05，或重复同一 C01，均不是该 producer 的输出。[完成槽义务](../../../services/host/src/analysis/validation-report.ts#L582)及[单槽次数](../../../services/host/src/analysis/validation-report.ts#L529)目前只在 W2 可达性调用。尤其不同候选的 `fallback_previous` 中，未选次报的原 target 不能靠选中首报补查；摘要和去重后的 legacy 码不是遍历证明。**最小处置：**在已知 producer 的逐笔与选中报告入口共享标签的必报／唯一性和已到达的前沿；保真正的 `C01/dimension → V05`、自由文本 C01、枚举 V05、W2 的 `C02 → V05` 及未知后缀。不因这点给纯结构读者或 V1 套整套 W2 规则，不制作旧成功准入根。

3. **R65-03 · P2 · R29-06／当次发布关联｜两个 writer 对了 cache 与覆盖，却没对同一 `context.modelConfig` 给出的模型标识。** [投影](../../../services/host/src/analysis/orchestrator-v2.ts#L643)的 `modelRef.provider/model/api` 均来自当次配置，不来自返回收据；规范 `configSha256` 同源。[写前比较](../../../services/host/src/storage/database.ts#L988)未检查这几项，[Result 结构](../../../services/host/src/analysis/result-v2.ts#L534)只把声称的配置摘要与 Ledger 的摘要相比，[事务内历史](../../../services/host/src/storage/database.ts#L879)没有该配置。以 `api` 一项即可区分：[合法 fixed 对照](../../../artifacts/B09/B09-FIX-2/20261127T200940Z-r64-bounded/genuine/fixed-context/evidence/cases/conference-review/result.json)是 `openai-completions`；另一个[形状合法的 API 枚举](../../../packages/contracts/schema/analysis-result-v2.schema.json#L95)并非这次配置的值。各原有摘要相等不能证明这个外层展示字段相等。相反，[有原授权配置的文件读者](../../../tools/analysis/w2-failure-evidence.mjs#L904)逐项比较，会拒这种关联。**最小处置：**只在持有真实当次配置的显式 W2 发布边界正向绑定配置原三项及其规范摘要；不把收据的 `responseId/responseModel` 当配置字段，不混用收据的序列化摘要，不用今天的模型设置检查旧 Run。原件中的值一致；这不是说模型能指定 `modelRef`，也未观察到不符值入库。

4. **R65-04 · P2 · R29-06/08｜overview 零初选、完整两项索引也能证明两个预览都已裁剪。** [单块修订](../../../services/host/src/analysis/context-builder.ts#L396)在 `total !== 1` 即返回零；[隔离断言](../../../artifacts/B09/B09-FIX-2/20261127T200940Z-r64-bounded/predicates.test.mjs#L46)甚至以 `[0,2,true]` 作另一份空内容基线。但 `S=0,T=I=2` 时两块都已经试过、两次试加前都没有入选项。若**任一**块正文 ≤160 UTF-8 B，该次 trial 即使取较长 `false`、两项均用四位页码、最宽合法书目，并将两份 preview（各 ≤160 B）及这份短正文一概按每输入字节 6 B 放宽，总宽仍至多 **15,432 B < 16,384**（单块同口径 14,396；多一索引外壳、逗号和最宽预览共 1,036）。它不能跳过，矛盾。故两份正文都长于 160 B，[真实 clip](../../../services/host/src/analysis/context-builder.ts#L134)给每个 overview 预览至少 155 B，不需要知道引文或排行。按本冻模板与 UUID 绑定，无已知引文的最终 raw 基线为 **3,244 B**，至少应为 **3,554 B**；`C` 同增 310、`L+C` 增 620，不推出预览字符或非扩张量。**最小处置：**在[基础投影](../../../services/host/src/analysis/repair-feedback.ts#L543)按同一批真实 index 外壳、最宽元数据与可能前缀证明哪些试加必跳且确实经 clip；对已保证位置与原有长度取大，不重复加。保两个足够长的块确可零选、单块原例、无匹配 detail 和不能证明跳过的短块。不把所有 `truncated` 一律折算为长预览。

5. **R65-05 · P2 · R29-03／选中候选｜一旦所选报告截断，包装下界连已记录的拒因也不计。** 新 [Result3 包装检查](../../../services/host/src/analysis/result-v2.ts#L237)用齐备的接纳槽和[原 grammar](../../../services/host/src/analysis/repair-feedback.ts#L105)；对于没有原文的槽，[`fixtureReportCandidateStructure`](../../../services/host/src/analysis/validation-report.ts#L639)把整个推导放在 `!report.truncated` 之下。截断并不删除已经写下的 V02、numberIndex 和已经过的全局归属检查。用[原有截断拓扑](../../../artifacts/B09/B09-FIX-2/20261125T052332Z-r55-bounded/green/initial-report-truncated/evidence/cases/conference-review/result.json)作算例，**不是 §114 实测**：四个已遍历拒绝 claim 各有 7 个 V02、9 个不同 number 的 N03；在后面的 `l3` 才触发截断。即使不读被拒原文，仅 28 个 citation（最短 entry 62 B）及 36 个 number（最短 99 B），含各自四组的内部逗号，相比把数组算作 `[]` 至少多 **`28×62+24 + 36×99+32 = 5,356 B`**。明列的正事实不依赖之后的 absence 或具体文本。作字段宽度区分：原拓扑按本版宽松包装算法为 1,585 B；D1 的 5 个 claim 可至合法 8 个，另三项为接纳的 reported/model_inference、无引文但有理由、无数值，各用 6,000 B（1,500 个非 BMP 码点）的文本，原 grammar 与数组逗号每项另计 113 B。现算 **19,924 B**，仅加已证数组即 **25,280 > 24,576**；旧 20,589 B 的 Result 展开这三条仍远小于 49,152 B。未组装、散列或提交这个对照；旧原件本身未越界。**最小处置：**拆开“已经记录的正向事实／已确实越过的检查”与“未到达的后缀”；即使首报或所选报告截断，也按原槽、数组位置、36 B 已归属 ID 核必要包装下界。不由截断推可修，不计宿主占位或未知后缀，不把次报的值移给首报。见[实际截断前沿](../../design/b09-fix-2/r41-shared-contract.md#L70)。

6. **R65-06 · P2 · R29-03/08｜可选 `confidence` 不再只有“必缺”与“什么也不能判断”两个分支。** [选中候选检查](../../../services/host/src/analysis/result-v2.ts#L246)在无该字段的包装宽 `B` 加 15 仍能放下时直接返回 `true`。原槽全接纳的 `B=24,561` 仅余 15 B；扣 `,"confidence":` 的 14 B 后，规范原形只有缺项、`0`、`1` 三种（−0 同 0）。例如 `0.1` 的规范包装要 **24,578 B**；既有早返却不比任何一个允许的内对象摘要。与 R64-05 的“已无空间且唯一”不同。另一端，本冻[真实 overview 次报](../../../artifacts/B09/B09-FIX-2/20261127T200940Z-r64-bounded/compat/overview-c01-repair/evidence/cases/conference-review/attempts/2/validation-report.json)全接纳，按其 Result 的原槽、次序和绑定正向算出无此项的 `B=3,545`，内对象规范摘要 **`f94df5511fd8e959441bf209aec635a7e92ce40b647a68de59ec390511688921`** 恰中本笔 `candidateDigest`。对这次非 fatal 的 `repair_accepted`，[两稿保护](../../../services/host/src/analysis/repair-feedback.ts#L832)要求该字段相同。[保护槽投影](../../../services/host/src/analysis/result-v2.ts#L218)却只传 claim 和 label 宽，[首稿上界](../../../services/host/src/analysis/repair-feedback.ts#L355)始终为可选字段计 14＋32 B。因此这个有结果的分支按相同宽松估计也至多 **22,472**，而[补充断言](../../../artifacts/B09/B09-FIX-2/20261127T200940Z-r64-bounded/unit.test.mjs#L77)把 `22,518/23,132` 判为相容。**最小处置：**依[原槽与有限域](../../design/b09-fix-2/r41-shared-contract.md#L236)，全槽时在可封闭的小域正向比规范摘要；更宽未知域可核缺席分支，未命中仅推出“如相容则必在”，不枚举未知浮点。将已证有／无／确值传给同一非 fatal 修复的反馈上下界；不传播到其它 Run、fatal 或有缺槽的替身。保真可选值、24,576 B 原例与真实 `9,474/10,088`。这是同一个受保护字段在来源和预算两处的后果，不是两起错账。

7. **R65-07 · P2 · R29-08｜同一对 raw/body 的上界仍把未知串可占的长度与必需的转义分开了。** 即使按 -06 排除可选字段，仍有其不能区分的反例。[现判定](../../../services/host/src/analysis/repair-feedback.ts#L651)在 raw 上界内主要用五个独立下界筛两次编码，没有将“剩余 raw 必由哪些叶贡献”传到这对字节数的外层转义。沿[本冻 overview 原件](../../../artifacts/B09/B09-FIX-2/20261127T200940Z-r64-bounded/compat/overview-c01-repair/evidence/R61-observation.json)只作**尺寸**对照：`22,400/23,014` 是原实量两边同增 12,926，低于 22,472，满足本版原下界及通用关系；余额亦能按此声明保留两份，各 `23,014+2,048`，共 **50,124 tokens／$0.050124**。但令 `d=body−13−raw`，这对只给 **601**。按[真实编码器](../../../services/host/src/analysis/repair-feedback.ts#L37)分别计：基础 raw ≤16,384；反馈外壳 889；内对象已知位置及目标两串空内容宽度原点 3,471。即使仍白给 confidence 46 B，目标 raw/reason 的内容也至少需 **1,610 B**；`reason=null` 相对空串仅多 2 B、rawValue 至多 960 B，故此分支不可能。两串最多 `160+128=288` 码点。每码点内层至多 4 B，**除非**编码成六字节的 JSON 转义，此时必有反斜杠在外层再转义；所以至少 **`ceil((1610−4×288)/2)=229`** 个这样的字符。基础已有的固定引号／引导最少贡献 `d=193`，反馈外壳 90，内对象计两个空串的原点 314（保护槽确宽，均不含上述内容增量）。即 **`d≥193+90+314+229=826`**，需要 body 至少 **23,239 B**，并非 23,014。这里只计必需的转义，不猜哪一段是空白、字符值、旧书目或实际费用。**最小处置：**在[同一编码树的上界](../../design/b09-fix-2/r41-shared-contract.md#L181)给未知字符串同时传递码点容量、raw 与二层转义的必要关系；固定/保护节点取确宽，nullable 分支各自计后取可行并，与真实 raw/body、原 grant 条件相交。保真实 Unicode、转义、null 和宽裕正例；不把数学上相容当可派发。此项从宽保留 confidence 也成立，与 -06 的摘要分支独立。

### 冻版、差异与执行实物

- [入场](../../../artifacts/B09/B09-FIX-2/20261127T200940Z-r64-bounded/entry.json) SHA-256 `6861774b52820b503acc955e6823892c387cd85b71757475c495a5eeb2543803`；`main`、HEAD **`419323634caa5a0141882bf9567b378fd05209ee`**，较本地 `origin/main` 领先 1，index 空。`diff --check` 干净不等于树干净：送审时 29 个 tracked 变化；排敏、禁外部 diff/textconv 的完整 tracked diff **1,723,762 B／`1b6a53f55e13bfb2bee8e15b4725c64b2a7010e550e575f3aa8b2f6fa6beb5df`**，排三登记文档为 `2f13e540416258969f939179e8e4694d1313ffdf40c358fe8c1b68347cbdfe91`。审前 369 个未跟踪路径／368 个非敏感映射 `e189b6e2340fbe2077f98518e054f024de7a081eaa112e03d6775802fdaf4a01`，不含审查报告为 `7dd0d823ee41275da2c84c8519e0fdf76f41ff5eb9a3b287bcd61e7fefef0071`。相对入场只新增 §113 计划（`153008e6766c11cac2e3fb5c8ea33db618c666ff26642d3218510cfd3c9753ac`），无删除；六个既有未跟踪源和两份轮次文档变化，tracked status 为登记。敏感排除项不读、不哈希。忽略的工件、dist 与未跟踪产品源各自核，不把全树 diff 当成本轮补丁。
- [冻结](../../../artifacts/B09/B09-FIX-2/20261127T200940Z-r64-bounded/source-freeze.json) SHA `0bec5f71d96459bf7d7f9e94671ae80562185ad578cce0017be428a56dc68fe0`。六个物理 `before/` 与 §112 入场源逐个核；与现文件重建的 [R64-W2-source.diff](../../../artifacts/B09/B09-FIX-2/20261127T200940Z-r64-bounded/R64-W2-source.diff) 逐字节相同：**20,774 B／`9f265edad63b7748723952c67b90048968eefd918bd84886714b05a9797e8cc6`**。只含 `services/host/src/analysis/{validation-report,context-builder,repair-feedback,result-v2}.ts`、`services/host/src/storage/database.ts`、`tools/analysis/w2-failure-evidence.mjs`。三份行政前像另与 §112 最终登记核对。独立枚举、逐文件核实 **298 源／1,655 编译输入／160 输出**；source **`2555dd8acbd080e7796065016fb747afa95a03e784a586d3e851f698f4d6fc90`**，实际 `services/host/dist/build-manifest.json` **`02da513487b7d77349be8efbe85971b1e3a6ce1e4cde4e13246920ddba814e0d`**。旧报告 R1–R64 **1,292,398 B／4,626 行／`fcdaaf9e7da662f2d5a8b83bcfa66e531c78e42b887881fcf7fda53d21bad453`**，其中 R1–R63 前缀仍为 `7d197b4f…`。
- [执行摘要](../../../artifacts/B09/B09-FIX-2/20261127T200940Z-r64-bounded/validation-summary.json) **625 项／`2d9e36cf4fdfe2974e933b1d92fde1401d8beaadd68c20b083dfb340dd4efcfc`**；[登记](../../../artifacts/B09/B09-FIX-2/20261127T200940Z-r64-bounded/post-registration.json) **627 项／`258d31f28a4592d9ee8c5673a096915acdb6a5d5b0ff8aaf69184cf053571f22`**。核实际绑定内容，同时核 §101/102/104/106/108/110/112 原索引 **70/662/560/496/629/637/633** 项；不重跑或覆盖 §101 首错、旧冻非零与无根材料。包内 `node.exe` 原收据 `v24.22.2`／`1c331340fa6cac5e4294725959070a143fa0507195a78ad77eed7943f719aac9`，npm `11.6.2`；核了执行文件、CLI 散列和逐命令路径，不用系统 Node 冒充。
- **46 个 `pre.json → command.json` 分三账**；逐条核 argv、执行前后 source/build、开始／结束、退出、stdout/stderr 与计数。40 条有具名测试脚本绑定（14 个不同脚本路径），`harnessSha256=8784bafe…` 指[复用的窄启动器](../../../artifacts/B09/B09-FIX-2/20261127T040000Z-r58-bounded/run.py)，非本轮[调度脚本](../../../artifacts/B09/B09-FIX-2/20261127T200940Z-r64-bounded/run-r64.py)或产品模板。① 旧 §112 冻两条 exit 1：[五项谓词](../../../artifacts/B09/B09-FIX-2/20261127T200940Z-r64-bounded/red/command.json) 5/0/5，以及[真 fixed writer 的哨兵断言](../../../artifacts/B09/B09-FIX-2/20261127T200940Z-r64-bounded/red-fixed/evidence/R64-observation.json) 1/0/1。后者六份分字段错 context 均命中 `OWNED_PREWRITE_SENTINEL`，未流到 INSERT；另一次**未改动**的合法配对才提交 1/7 并产一失败根／17 绑定。该根属旧冻，不计入下列 19 根，两个非零也不是业务 RED。② 准备：格式写 `46a43398… → 2f92b97d…`，旧 build 未变；[首次类型](../../../artifacts/B09/B09-FIX-2/20261127T200940Z-r64-bounded/local/type/stdout.log) exit **2**（`TS2345`，`string | null` 传给 `Set<string>.has`）。[同限类型复验的前置记录](../../../artifacts/B09/B09-FIX-2/20261127T200940Z-r64-bounded/type-retry-entry.json)只收窄 null；去掉该收窄可在内存复得原类型检查指纹。相同 tsc argv、同限，复验 exit 0 仍旧 build；[可复现双构建](../../../artifacts/B09/B09-FIX-2/20261127T200940Z-r64-bounded/local/build/command.json)才换最终收据。此账为 **3 条 exit 0、1 条 exit 2**，不是四次冻后验证。
- ③ **20:20:59.709 UTC 冻后 40 条**，前后均为本冻、均 exit 0。先完成 R29-01/02 十组（12 命令、15 个生产／诊断测试＋2 次另进程原文件读），至 **20:24:31.267**；其余最早 **20:24:39.066**。随后五项定点 5/5、另 8/8 补充；第六项 writer 正／反断言在新案 `fixed-context` 的生产命令内，不重复加一次。4 新＋8 原各产／读，邻接[八文件 409/409](../../../artifacts/B09/B09-FIX-2/20261127T200940Z-r64-bounded/local/adjacent/vitest.json)与六源格式检查；未用 skip/todo、空跑或业务重试冒绿。前置适用 30 s／每测 35 s／每案 170 s 均是原限，非本审新许可。
- 最终冻 **19 个完成失败根／254 个附件绑定**＝优先 7/70＋新 4/59＋原 8/125；另 **8 个时钟诊断／32 绑定**，不作业务根。逐笔原报告与 attempt 核 **11 accepted、7 partial、0 fatal**。4 新＋8 原有真实本地 Host/collector、临时 SQLite 提交及比较；7 案各 1 Run／7 AI，另 5 案各 1/1。独立前／后连接核行增量、AI 正文及父链、note／paper、完整性与 FK；`resultSha256` 对紧凑行正文，文件另含 LF。**11 个 storage 案**还给同版 Host `historyMatches=true`；[fixed 的独立读回](../../../artifacts/B09/B09-FIX-2/20261127T200940Z-r64-bounded/genuine/fixed-context/evidence/cases/conference-review/readback.json)核指定行、正文、父链、增量，不把缺少的 `historyMatches` 自填 true。**14 次另进程读原评测文件**＝2＋4＋8，逐份对 `rootSha256` 及原 [reader](../../../artifacts/B09/B09-FIX-2/20261124T125000Z-r53-bounded/read-genuine.test.mjs)：均 `B09_EVAL_CASE_INCOMPLETE`、`failureReadable=true`、`contractAdmission=false`、`providerLiveAdmission=false`。三种动作（SQLite 提交、库的独立读回、评测文件独读）各有所证；离线 `memory` 模型与收据不是 SDK 退出、供应商计费或成功准入。

### R64 六项在本冻的限定结论

| 原项 | 合法对照、能排除的原反例与限度 |
|---|---|
| 01 普通 C01 | [`c01LabelFieldIsPossible`](../../../services/host/src/analysis/validation-report.ts#L70)区分 layout null 的 `dimension` 与自由文本的 `rawValue`。枚举空白归 `unknown`；补充片段用三个不同槽区分枚举仅 V05、自由文本 C01＋V05、非法维 C01＋V05；显式 W2 C02 保留、普通每笔拒 C02。**原例符合**；不代表普通报告已核必报／次数，见 R65-02。未执行旧版成功准入。 |
| 02 fixed 与 storage | 两个显式 writer 均精确比 scope/sourceSha/cacheKey/S/T/truncated，fixed 的首次／空继承限制和 storage 的自然投影条件未被互换。[fixed-context](../../../artifacts/B09/B09-FIX-2/20261127T200940Z-r64-bounded/genuine/fixed-context/evidence/R64-observation.json) 六个分字段探测均先得 `INVALID_ANALYSIS_RESULT`，哨兵 0 次；原不变配对真实写 1/7、`fallback_previous`，两授两调，首笔已知、次笔未知。其反馈实量 `9,589/10,195`。**原例符合**；写前拒绝不是事务回滚，亦非 R65-03 的模型配置对照。 |
| 03 末试与最终 | [共享末试增量](../../../services/host/src/analysis/context-builder.ts#L381)只对已证无 skip、索引最后置位的形状加给 **trial**；不加给最终反馈。隔离 `16,384/16,385`（最终／末试）拒；[派生 index-trial](../../../artifacts/B09/B09-FIX-2/20261127T200940Z-r64-bounded/genuine/index-trial/evidence/R64-observation.json) 为 24 个 1 B 正文＋9,961 B 一块，25/25，最终真实 **16,383 B**，由全选及 `false→true` 可得末试恰 **16,384 B**，非持有第二份私有提示。`two-at-cap`、`trial-after-skip` 保各自语义。**原例符合**，不是原生完整截断。 |
| 04 单块零选 | [派生 single-skip](../../../artifacts/B09/B09-FIX-2/20261127T200940Z-r64-bounded/genuine/single-skip/evidence/R64-observation.json) 单块正文 16,400 B、`[0,1,true]`、实预览 160 B、提示 3,331 B，对照基础下界 3,326 B；155 B 只与既有长度取大，不推 `g` 或成员内容。两个派生案均已提交 `initial` partial，首报 accepted、`repairPrompt=null`，仍能引用初选外的块。**单块原例符合**；两块的另一断言见 R65-04。 |
| 05 原包装 | 真实原生 `candidate-at-cap` 的三个较宽 claim 文本分别 7,200／7,200／6,887 B，原包装**恰 24,576 B**；全部原槽接纳，缺证标签有理由，Result 文件含 LF **34,617 B**，比较、提交、历史与原文件读均有原件。[额外隔离](../../../artifacts/B09/B09-FIX-2/20261127T200940Z-r64-bounded/unit.test.mjs#L59)区分 Host 入口 24,577 B 的 G04 与 Result 结构下界；同宽异文只在内存作必要摘要检查，无矛盾业务根。**原例符合**；原槽不全的截断前缀及仅容有限可选值见 R65-05/06。 |
| 06 反馈 raw 上界 | 已绑首报只拒 `topics/l3` 的 C01＋V05，7 个 claim 和前三个标签为首稿保护槽；[同冻原生续授](../../../artifacts/B09/B09-FIX-2/20261127T200940Z-r64-bounded/compat/overview-c01-repair/evidence/R61-observation.json) 为 `partial → accepted`，`repair_accepted` 1/7，真实 **9,474/10,088 B**。同一编码树计宽松 raw 上界 22,518 B，挡住原静态 `23,474/24,088`；缺保护槽时不拿修后 target 充首稿。**原例符合**；宽松界不是所有更小尺寸对的通行证，见 R65-06/07。 |

### R29 九项与停线

| [验收项](../../plans/2026-11-20-b09-r29-cross-layer-acceptance.md) | §114 裁决 |
|---|---|
| 01 授后未调 | **具名符合。** [首笔等号](../../../artifacts/B09/B09-FIX-2/20261127T200940Z-r64-bounded/priority/uninvoked-equality/evidence/first-rollback-equality/r53-regression-file-observation.json)一授零调 `ANALYSIS_TIMEOUT`，整额预留 4 请求／16 工具／65,536 tokens／$0.1；[续笔取消](../../../artifacts/B09/B09-FIX-2/20261127T200940Z-r64-bounded/priority/uninvoked-cancelled/evidence/second-cancelled/r53-regression-file-observation.json)两授一调 `ANALYSIS_CANCELLED`，保前笔已知 2／1／100／$0.0001 与未结 2／15／65,436／$0.0999 分列。各 0 Run／0 AI，不把授权前空账、诊断当成这两案。 |
| 02 见证与结算 | **具名符合。** 稀疏 `n/h=1/2` 可结、`1/3` 拒结；[续笔跨窗 `2/32`](../../../artifacts/B09/B09-FIX-2/20261127T200940Z-r64-bounded/priority/whole-window/evidence/second-cross-window/paired-observation.json)拒且保前笔，重复与拒序见证不当发票。 |
| 03 首因／回滚／选中来源 | **静态仍冲突 R65-01/05/06；真回滚缺证。** fixed 及 [no-heading-match](../../../artifacts/B09/B09-FIX-2/20261127T200940Z-r64-bounded/compat/no-heading-match/evidence/owned-no-heading-match/r53-regression-file-observation.json)均保普通 `MODEL_NETWORK_ERROR`／`fallback_previous`。本冻无首／续 G02/G03 全组。真实 accepted 单笔 `initial` partial 可以**提交**，不等于已真回滚；把原失败保根与成功准入分开。 |
| 04 通知与尾因 | **全配对缺证。** 尚缺通知时缺终态、`usage=null` 后断流、完整通知与未通知合法前缀的同冻全组；财务首因、协议码及尾因不能互代。 |
| 05 未结预留 | **带 cap 的具名符合，其他分支缺证。** 已知小计和未结整额照留；无 cap/null、缺价、合法已结零的完整组不由此证明，不倒算费用。 |
| 06 上下文与发布绑定 | **R64-02/03/04 原例符合；仍冲突 R65-03/04，原生完整截断配对缺证。** 真实 fixed 与 storage、派生 25/25 和 0/1、ranked-take/skip、详情与后取引用仅各证其案；带源历史不得拿今日书目重建旧 key、selection 或提示。 |
| 07 分类／人工 | **R64-01 原例符合；普通逐笔仍冲突 R65-02，人工生命周期缺证。** 本 Run 的无理由／有理由与继承／人工不同域；没有修改人工头前后旧 Run、再跑及保留来源的完整同冻组。 |
| 08 修复与预留 | **R64-03/04/06 原例符合；仍冲突 R65-04/06/07，不足矩阵缺证。** 本冻两个 `repair_accepted` 原案为 N05 **5,628/6,008**、overview **9,474/10,088 B**；固定回退不是第三个修复接纳。实际 Host 用同一提示预留两份、保首笔消费，不用事后小用量补 grant。 |
| N1 精确余一请求 | **缺证。** 未见二笔政策、可修单笔 partial、恰余一请求、已发布并保留真实未续原因的同冻实物；`maxAttempts=1`、不可修 `label-fit` 均不替代。 |

**交回原 Orca Pi 实现会话：**登记 `R65 changes_requested` **仅归 §114**，保 R1–R64、R65 原文、§101 首错及所有旧工件，特别是 §114 的两条旧冻隔离非零和类型 exit 2。先给最小修订方案：先分清事务失败的写端归属与无源读端可知性，再分开报告义务、发布配置、上下文覆盖、原槽／可选字段和修复尺寸的共享判据；逐项给合法、应拒、缺证三个分支及适用入口。不要制作或重封矛盾整根。**5/10 已消费；本审不授权实施、复现、扩证或 6/10。**

FIX-2 `review`、父 B09 `blocked / needs_evidence`；[R30 产品停线](#L2641)及 [R42 设计停线](#L3246)未解除，F06 不扩面。[正式状态](../../../artifacts/B09/B09-FIX-2/20261127T200940Z-r64-bounded/current-mandatory-status.json)：本冻 W1 **零探针**、整文件 `not_run`；全源及严格 A 的 B01–B09 九叶 `not_run`，计数／退出为 null，0 正式工件，六个变更源均属每叶声明源。G-B/G-F/G-R `not_started`。完整 W2/M1/S1–S7、成功准入、FIX-1 §50 双协议真实 SDK 终态／SDK-R、适用包及外证、F09/F11、F10 新 D2 与发行未放行。

六源不改三端 IPC1、迁移、网络或备份协议；并非这些路径已验。历史仍需标题、发表时间、有序作者、第一署名机构或标缺，不以导入时间代发表时间，不触发重分析；证据绑 PDF／版本／parse／块／页，坐标不可靠降页级，不拼引文证明数字。保护 AI 与人工修订、notes 和人工 metadata。备份须一致 SQLite 快照，先保护 GC／固定对象、最后提交 manifest，恢复到新目录且排密钥；DOI 逐跳验公网、固定已验地址并验 TLS，与内网备份分账。依 [ADR003](../../adr/003-development-vs-release-validation.md) → [ADR002](../../adr/002-platform-validation-and-release-builds.md)，B02/B13/G-B 开发期可用真实 Windows 开发机随包证据；包内 runtime、系统凭据单独授权／跨进程读／只清自建项不免。干净无 Node Windows 留 V01/V02 独立 VM＋小范围分发；macOS/Debian 原生延期不免实现与独审。签名及三端 Actions Release 工件属发行阶段；本回执不是 Gate 或发布授权。

两份派生对照的成员关系不同：`index-trial` 引用的末块不在 24 项索引内，但在 25 项初选正文内；`single-skip` 引用的唯一块在索引内，却不在初选正文内。块可被引用，不等于模型实际调用过检索工具。

## R66 — B09-FIX-2 §116：R65 七项限定修订与本地真回滚复审（接管 6/10，2026-11-27 UTC）

**代码 `changes_requested`，只归 [§116](../rounds/B09-FIX-2.md#L1166) 的 `f00cd658… / 6c6a7124…`；验收 `needs_evidence / blocked`。** [R65](#L4628) 的七个具名反例在本冻均得到区分。最重要的变化有业务证据：一次合法的单笔 `initial partial` 在 SQLite 插入 Run 后、AI 写入时失败并回滚，现在能封出带原错误的失败根，另进程能读；这不是提交、成功准入或真实计费。下列七项 P2 是相邻分支的**静态**契约冲突，另有一项 P3 交接口径错误。没有观察到本冻发生这些新反例的业务错写、超支、额外派发或错误成功准入，也不认定它们都由本轮引入。

**范围和身份。** [§115](../rounds/B09-FIX-2.md#L1162) 已把 R65 的 `changes_requested` 登记到 §114；owner `msg_c374116573b6` 限原实施会话七项和一项指定本地回滚，[判据](../../plans/2026-11-27-b09-r65-rollback-and-paired-widths.md) SHA-256 `8cf4d8e674f9655df56414366258569a0ba93e8eb8b1df79b6932be30ec4d08b`。本审依据 `msg_ca0374d4f62a`、[同冻交接](../../../artifacts/B09/B09-FIX-2/20261127T210702Z-r65-bounded/R66-review-handoff.md)、[current](../rounds/B09-FIX-2-current.md)、[机器登记](../status.json#L11913)、[R29 九项](../../plans/2026-11-20-b09-r29-cross-layer-acceptance.md)、[共享契约](../../design/b09-fix-2/r41-shared-contract.md)及 [ADR013](../../adr/013-analysis-contract-and-attempt-lifecycle.md)。shell 可见 `openai-codex / gpt-6.2-astra / 01a2184a-ec2a-73b2-b0e1-0ea90540ca23`；是 R58–R65 原独审，未参与本冻实施、制样、运行或冻结，不是第二名独审。实施入场自报 `openai-codex / gpt-6.2-sol / 01a21b1b-1cb3-7449-9240-921744a2e96b`；两者均非身份认证。未切模型、建 Agent 或 worktree。本审只读代码、原文件、散列及尺寸算术；未运行 Host、测试、构建、verifier 或故障注入，未开库、取凭据、外发论文、调 SDK 或重封整根。唯一项目写入为本段；未改旧报告、代码、测试、工件、status、Gate 或 Git。

### 先核冻版，而非把 dirty 树当补丁

- `main`，HEAD `419323634caa5a0141882bf9567b378fd05209ee`，较本地 `origin/main` 领先 1、落后 0，index 空。29 个 tracked 差异，禁 ext-diff/textconv 的排敏 `git diff HEAD --binary` **1,727,141 B / `54efd664446652e2d6fe81caf335bfb36ee94a5ceab30d15d9f1ea689dad04a0`**；排三份登记文档 `2f13e540416258969f939179e8e4694d1313ffdf40c358fe8c1b68347cbdfe91`，`diff --check` 干净。审前 370 个未跟踪路径，369 个非敏感原字节映射 `227de198a7cd63700952f743d0a95728b7d044537816e2f7f5092b4879ebb60b`，排本报告 `7a98808a8cdfbb70ba30493ed9d24507c07b98dac9c484b80827235561dc7b36`。与[入场](../../../artifacts/B09/B09-FIX-2/20261127T210702Z-r65-bounded/entry.json)比，只增 §115 计划、无删除；变化的是既有七个未跟踪源和两份轮次文档，tracked status 另属登记。敏感排除项不读、不哈希。
- 从 `before/` 七个物理源前像与当前实际源独立重建 unified diff，与 [R65-W2-source.diff](../../../artifacts/B09/B09-FIX-2/20261127T210702Z-r65-bounded/R65-W2-source.diff) 逐字节相同：**28,617 B / `2e0e029574596fa078a0393266049c725c773a490015e33583863ec7c980c8ca`**。只含 `services/host/src/analysis/{context-builder,repair-feedback,result-v2,validation-report}.ts`、`services/host/src/storage/database.ts`、`tools/analysis/{collect-contract-evaluation,w2-failure-evidence}.mjs`。三个行政前像逐件等于 §114 登记的对应原像，不是产品补丁。独立枚举／核 298 源、1,655 编译输入、160 输出；source **`f00cd6587ec6599870629d676ba45d28bdcaac38a430e94f41ae89cfdafcc94b`**，实际 `services/host/dist/build-manifest.json` **`6c6a7124789247b870bb8d6da3b82e21b7684ae7410824c3450a886135856b82`**。源变化恰为所列七项。
- 入场 SHA `e797fb6957efe2983784235755d02cbcb04f9964ea096ee3d684845f621fec0e`；[source-freeze](../../../artifacts/B09/B09-FIX-2/20261127T210702Z-r65-bounded/source-freeze.json) `4ab47684ae0ce25101a305ab888009ff6711ed15483c8004d0bc29182bbdbafe`；[验证摘要](../../../artifacts/B09/B09-FIX-2/20261127T210702Z-r65-bounded/validation-summary.json) `67109eef0048f0cad560cc5e53be5f4162e6f440cb08a69363c603d67f3f2d18`、740 项；[最终登记](../../../artifacts/B09/B09-FIX-2/20261127T210702Z-r65-bounded/post-registration.json) `6cfc84024dcfa9fcfef54040607124fa8c5717de12720bb2945c92bb04d24087`、742 项。实核本冻绑定文件和 §101/102/104/106/108/110/112/114 八旧索引的 **70/662/560/496/629/637/633/627** 项；没有拿旧冻通过项抵本冻。审前 R1–R65 全文 **1,323,570 B / 4,692 行 / `1a7de932b85fec8720a8bc8654efd99cc2853f21d95ea8cc8d5a8429b0b95b29`**，含未改 R1–R64 的 1,292,398 B 前缀。R64 对 §112、R65 对 §114 的结论均不改判。

### 需要原 fix 回共享契约的定位

**R66-01 · P2 · R29-03｜无法开始发布事务，不是「成功回滚」，但也是要保留的真实存储首错。** [Service 进入发布](../../../services/host/src/analysis/service.ts#L210)、[DB 的 BEGIN/catch](../../../services/host/src/storage/database.ts#L1385)、[错误映射](../../../services/host/src/analysis/attempt-ledger.ts#L325)、[collector](../../../tools/analysis/collect-contract-evaluation.mjs#L493)、[失败预检](../../../tools/analysis/w2-failure-evidence.mjs#L811)。对与 `initial-rollback` 同型、已结算且通过源复查的单笔，若本次 `BEGIN IMMEDIATE` 本身遇 SQLite 锁／I/O 拒绝，`action(writer)` 尚未调用，`fixtureWrite` 未置、`isTransaction=false`。DB 仍产生 `STORAGE_TRANSACTION_FAILED`；这里**正确地**没有 rollback 标记。collector 却只有 `writerRolledBack`；`writing:true` 时即使 `canProject`，或在 storage 中为 `partial_unproven`，也没有与真实 BEGIN 失败相符的分支。无 Result，亦非窗口、投影、源复查或协议失败，预检可改报 `B09_EVAL_LEDGER_INVALID`、不能完成原失败根。**最小方向：**由持当次 operation 的发布事务入口区分「确已尝试 BEGIN 但未取得事务」与「已进且回滚成功」，保同一错误对象的有界归属；前者不声称做过写入或回滚。文件只核阶段相容，不以打印码／0 行／无 Result／另一次 operation 或哨兵作证。保持源变、过期、未启路由及真实已提交路径。§116 实物是后者，不是 BEGIN 失败的 RED。

**R66-02 · P2 · R29-07｜普通已知 producer 的 claim 拒因仍可重复。** [逐笔快照](../../../services/host/src/analysis/validation-report.ts#L249)容许相同顺序，`rulesBySlot` 取集合；[本轮唯一性](../../../services/host/src/analysis/validation-report.ts#L583)跳过非 label。普通 Host 对同一 claim 空 evidence＋无理由只会 [追加一次 V05](../../../services/host/src/analysis/validation-report.ts#L1081)。完整报告同一 `sI.cJ / V05 / missingEvidenceReason` 两次，不是该遍历所产，却不触发数字路径去重或 label 检查。不同候选的普通 `fallback_previous` 尤其清楚：未选次报可在可修目标上含这个重复，其它保护槽不动；[普通文件入口](../../../tools/analysis/verify-contract-evaluation.mjs#L420)核摘要、首因和保护布局，不知道被略掉的原 claim；首份 Result 和去重后的 legacy 码均不会补查。类似地，[已完成分区顺序](../../../services/host/src/analysis/validation-report.ts#L835)目前只在显式 W2 进一步核，普通已知遍历也不能逆序产出同一分区。**最小方向：**在已知 producer 的逐笔及选中报告共用适用的局部次数和遍历顺序；V01/V05/V03/V04 每槽各至多一次，V02 可按原 evidence 容量重复；按遍历而非字符串排序。不把无 profile 的结构快照或 V1 当 W2，不因未知后缀推必有拒因；保普通与 W2 原标签差异。非观察到普通文件已成功准入。

**R66-03 · P2 · R29-06｜历史虽没有原配置，仍知道所请求 provider/model 的合法词法域。** [配置入口](../../../packages/contracts/src/model-security.mjs#L285)在 `buildAnalysisContext` 之前／之中核 requested provider 和 alias；[模型标识投影](../../../services/host/src/analysis/orchestrator-v2.ts#L643)不改这两串。Result3 引用 [Result2 的 modelRef 形状](../../../packages/contracts/schema/analysis-result-v2.schema.json#L95)，这里 provider 仅 1–128、model 仅 1–256 字符；[结构](../../../services/host/src/analysis/result-v2.ts#L590)只把配置摘要对到账，独立的[带 parse 历史](../../../services/host/src/storage/database.ts#L868)没有配置原件。例如含内部空格的 requested provider 或 model 已被所有合法配置排除，却不改变行键、选中报告、候选摘要或 AI 修订；仅按历史当前这些检查，并不能拒这个字段。真实发布和有授权配置的 Eval3 已逐项对，不能反过来称历史也做了同样的检查。**最小方向：**显式 W2 的共有 Result 结构复用 `isRequestedModelProvider/isRequestedModelAlias` 验这两个 requested 字段；发布和有配置的文件再对确值及规范摘要。**不要**拿今日设置、一个猜的配置或模型别名去验旧 key；`responseId/responseModel` 按收据自身语义，不套 requested 正则。不迁移旧 Run；本冻没有错值入库的实物。

**R66-04 · P2 · R29-06/08｜完整 0/3 overview 也能证明三个预览都经过裁剪。** [零选判据](../../../services/host/src/analysis/context-builder.ts#L396)在 `total>2` 直接返回零；[补充对照](../../../artifacts/B09/B09-FIX-2/20261127T210702Z-r65-bounded/unit-exact.test.mjs#L67)甚至把 `[0,3,true]→0` 固定下来。这不是任意 JS 字符串：库内 parse 的 [EvidenceBlock.text](../../../packages/contracts/schema/evidence-block.schema.json#L68) 与[候选块](../../../packages/contracts/schema/evidence-block.schema.json#L253)均排除会写成六字节的低 C0（保留 tab、LF、CR）。所以每个**原 UTF-8 字节**在内层 JSON 内容最多变两字节；孤立 surrogate 也只是 3→6。这个界只用在块正文／预览，不用在书目。`S=0,T=I=3` 时三块都试、无先选正文；照原最宽书目、四位页码及较长 `false`，若任一正文 ≤160 B，三预览加这一正文的 trial 上界是 **13,908 B**（按通用 `6×` 则为 16,468 B），小于 16,384，和零选矛盾。故三预览各 ≥155 B；无其它块事实时 [base floor](../../../services/host/src/analysis/repair-feedback.ts#L590) 的 raw **3,317→至少 3,782 B**，`C` 同增 465，`L+C` 增 930，不推字符或 `g`。**最小方向：**从已绑定 parse 字符域、index 外壳和实际可达的试选前缀算短块宽界；只在必会选中的反证成立处用裁剪长度，与同块已知值取大。保 0/2 真双长块、合法孤立 surrogate、detail 无匹配、未必试到及宽界不能证明的分支；不要换成新的固定项数门槛。

**R66-05 · P2 · R29-03｜首个未完成 claim 不等于其所有检查均未走过。** [截断发生点](../../../services/host/src/analysis/validation-report.ts#L1039)、[number 遍历](../../../services/host/src/analysis/validation-report.ts#L1099)、[N01 提前返回](../../../packages/contracts/src/analysis-contract.mjs#L597)、[原槽推导](../../../services/host/src/analysis/validation-report.ts#L716)和[包装下界](../../../services/host/src/analysis/repair-feedback.ts#L194)。若已存第 64 条是首个 unvalidated claim 的 `N01@n1`，`n0` 已完整越过且没有 N01/N02，至少有一条同块含数引用；`n1` 的 N01 早返，同一槽触发第 65 条又必有 `n2` 或更后的位置。现只计两项 number，`!completed.has(slot)` 跳过已过检查，没有显式 V02/N02–05 时此槽的 quote 下界仍可为零。不能拿其他 claim 的 quote 来补本槽。静态尺寸对照：合法 D1 七个位置，先三接纳、再三个完成的拒绝槽（各 7 V02、7 个 number 各 N03＋N04，共 63 条），末槽为上述前沿，T≥2。按当前 grammar，三个完成拒项最小各 1,250 B，活动槽计 291 B；三个已知接纳槽各取 `reported/model_inference`、空 evidence、有理由、无 number 的原编码，三处文本内容总 19,810 B（各自可在 2,048 码点内）。连空数组外壳、六逗号等，现包装下界 **24,480 B**。仅本槽必有引用 62 B、第三个 number 至少 99 B＋1 逗号，就已 **≥24,642 >24,576**，尚未加已过 V01 的域收紧。这是槽与字节算术，不是封过的报告或 Result。**最小方向：**按 `(slot,检查,numberIndex,顺序)` 使用严格越过的 absence；另以首个未完成槽必能多出一条、以及 N01 早返推所需基数。保恰有 64 但不截断、V02 可重、`n0` 本身 N01、同数尚未走完、未知后缀；不填占位、不推截断可修。

**R66-06 · P2 · R29-03/08｜有限 confidence 域还须与同一次修复的另一稿相交。** [选中稿 `available>3`](../../../services/host/src/analysis/result-v2.ts#L263)只返 `present`；[保护传递](../../../services/host/src/analysis/result-v2.ts#L222)把这一值交给[首稿编码](../../../services/host/src/analysis/repair-feedback.ts#L102)，按最小数 `0` 计。两稿分别经过 24,576 B `{candidate}` 包装界，且 [Host 强制该值不变](../../../services/host/src/analysis/repair-feedback.ts#L876)。即使选中次稿自身很宽裕，**首稿已证下界**也可让共同可选域只剩 0/1；可以对已知的次稿原槽正算这两份摘要，而非反查哈希。以本冻 `n05-repair` 的布局作尺寸对照（原实物次稿无项包装 1,544 B，两个原 claim 各 421 B）：首稿 N05 目标的当前最小原编码 336 B。D1 增三个两稿保护的接纳 claim，各空内容外壳连逗号 113 B，三份文本内容总 22,763 B，各未超 2,048 码点。首稿无项下界 `1544−421+336+3×113+22763=24561`；若次稿目标修成合法 113 B 的有理由 `unknown` claim，次稿无项 `24338`，可实际容纳 `0.1` 的 17 B。此时两稿缺项／0／1 的**次稿**规范摘要可正向区分；若绑定的是次稿 `0.1` 的摘要则无相容共同值，因为首稿至少 **24,578 B**，而当前 `present` 只收 15 B，算成 24,576。此对照没有重封文件，也没有改变原 N05 实物。**最小方向：**对各份非 fatal 已绑定原稿独核其包装下界，在修复保护成立时取两稿允许宽度／缺席／存在的交集，再在原槽已齐的一侧核有限摘要；已知存在但域仍宽只能保必要界。一个较大的总提示帽不是首稿的入场帽。不枚举浮点、不跨 Run、不从 fatal 或展示占位补未知槽。

**R66-07 · P2 · R29-08｜V05 的空白理由不能按任意四字节普通码点给 `raw/body` 容量。** [Host 的 trim 判据](../../../services/host/src/analysis/validation-report.ts#L910)、[未知串上界](../../../services/host/src/analysis/repair-feedback.ts#L415)、[目标字段传递](../../../services/host/src/analysis/repair-feedback.ts#L440)、[联合尺寸检查](../../../services/host/src/analysis/repair-feedback.ts#L722)。本冻真 `overview-c01-repair` 的 `l3/V05` 证 `reason=null` 或非空且 `.trim()` 为空；ECMAScript 空白都在 BMP。不用猜 rawValue，也不必收紧其 160 码点：其非六字节写法最多 4 B／码点，**reason** 的非六字节写法最多 3 B／码点（至多 128 个）；写成六字节的码点在外层必再转义。用原外壳＋闭括 889 B、两串空内容的内对象宽原点 3,471 B、基础 ≤16,384 B 和已证缺项：尺寸对 `21,896/22,510` 要从两串贡献 ≥1,152 B，null 分支至多 `960+2`，排除。非 null 即使按泛串放宽第一串，也只先有 `4×160+3×128=1,024`；至少 **43** 个码点得用六字节写法。原绑定结构的 `d=body−13−raw` 基础／外壳／内对象分别至少 193／90／314，故 `d≥640`、**body≥22,549**，不是所称的 `d=601`。即使无偿多留 46 B confidence，仍至少 28 次额外转义、body≥22,534。当前树按 `4×288` 取共同容量，`d=601` 是真实较小尺寸对也满足的差额；上述更大对仍在现有边际、联合界和两份预留算术内（**49,116 tokens / $0.049116**，不是消费）。**最小方向：**把已证空白的字符串域传到同一编码树的联合上界；null 与字符串分别处理；再和真实授予前检查相交。不禁合法 Unicode 空白、短转义、六字节转义或真正的 `9,474/10,088`，也不从相容推出实际派发。

**R66-N1 · P3 · 行政分账，非 R29-N1。** [交接第 25 行](../../../artifacts/B09/B09-FIX-2/20261127T210702Z-r65-bounded/R66-review-handoff.md#L25)称「11 个合法 partial 提交」。逐读十一案的 `result.status` 实为 **9 partial＋2 completed**：六个 `initial` 和三个 `fallback_previous` 都是 partial；[n05-repair](../../../artifacts/B09/B09-FIX-2/20261127T210702Z-r65-bounded/compat/n05-repair/evidence/cases/conference-review/result.json) 及 [overview-c01-repair](../../../artifacts/B09/B09-FIX-2/20261127T210702Z-r65-bounded/compat/overview-c01-repair/evidence/cases/conference-review/result.json) 为 `repair_accepted / completed`，分别提交 1/1、1/7。两者的 **Eval3 根仍 failed**，两次独读均不准成功。原 fix 请在下次**追加登记**分列 Run、逐笔报告、Eval3 状态；不改已冻交接或原文件、不把 completed 翻成成功准入。

### R65 原七项在此冻得到什么证据

| 原项 | 已核实现及同冻正反对照 | 不外推之处 |
|---|---|---|
| R65-01 | [实际注入脚本](../../../artifacts/B09/B09-FIX-2/20261127T210702Z-r65-bounded/rollback.test.mjs#L33)在新建本地库观察：一授一调，首报 `accepted`、未截、`[7,7,false]`，因 evidence 缺失而 `initial partial`；实际进 writer。AI 插入触发器只有见到同事务的 Run 才中止，DB 执行一次成功回滚；只给同一 `StorageError`＋operation 置 WeakMap 归属，同名自造错及其它 operation 均不符。[前／后观察](../../../artifacts/B09/B09-FIX-2/20261127T210702Z-r65-bounded/genuine/initial-rollback/evidence/R65-observation.json)：两个子进程 62844/65676 同一文件身份，前后 0 Run／0 AI，sections/cards 不增、note/paper 原摘要相同，integrity ok、FK 0。[根](../../../artifacts/B09/B09-FIX-2/20261127T210702Z-r65-bounded/genuine/initial-rollback/evidence/report.json) `038677a530849d0149f5c4b6d082a70927a277758a4d59e4bdbcf156b97bd9f7`，11 绑定、无 Result／比较／业务读回；[独读](../../../artifacts/B09/B09-FIX-2/20261127T210702Z-r65-bounded/genuine/initial-rollback/evidence/r53-regression-file-observation.json)保 `STORAGE_TRANSACTION_FAILED`、首笔已结 2 请求／1 工具／100 tokens／$0.0001、零预留。 | 文件不见事务；源变/删除、不可投影、未选与过期不借这个标记。另案 `candidate-at-cap` 真提交 1/7，不是第二次回滚。 |
| R65-02 | `snapshotValidationReport(...,'ordinary'/'w2')` 与选中入口对完成的 null 维度必且仅一次 `C01/dimension`，已见后置 V05 也不能跳过它。[隔离对照](../../../artifacts/B09/B09-FIX-2/20261127T210702Z-r65-bounded/unit-exact.test.mjs#L42)保合法 C01→V05、自由文本 C01、枚举空白 V05、W2 C02→V05；绑定 lane 拒缺项／重复，未知 profile 的结构读取与未知后缀另论。 | 不是普通 claim 约束或整条旧文件已验。 |
| R65-03 | [fixed](../../../artifacts/B09/B09-FIX-2/20261127T210702Z-r65-bounded/genuine/fixed-config/evidence/R65-observation.json) 和 [storage](../../../artifacts/B09/B09-FIX-2/20261127T210702Z-r65-bounded/genuine/two-skips/evidence/R65-observation.json) 各变实传 context 的 provider、model、api 或仅改 baseUrl 使规范摘要不符；Result 不动。各四次 `INVALID_ANALYSIS_RESULT`、写前哨兵零次，合法配对才各提交 1/7。授权配置的文件另核响应标识。 | 固定回退两授两调、`9,589/10,195`；未取得另一个旧 Run 的原配置，不能靠今天设置重算。 |
| R65-04 | 实核零选两块的旧宽 trial ≤15,432 B；两处 preview 的下界各 155，匿名 raw 3,244→3,554。[派生 parse](../../../artifacts/B09/B09-FIX-2/20261127T210702Z-r65-bounded/genuine.test.mjs#L76) 两长块 16,400／16,412 B，真 `[0,2,true]`、预览 160/160、提示 3,594 B、1/7，库读回相符。 | 派生 parse，不是原生完整截断配对。实际可引用不证明曾调检索工具；0/3 见 R66-04。 |
| R65-05 | [复用旧 producer 的新冻 selection](../../../artifacts/B09/B09-FIX-2/20261127T210702Z-r65-bounded/genuine/truncated-prefix/selection.json) 与[新观察](../../../artifacts/B09/B09-FIX-2/20261127T210702Z-r65-bounded/genuine/truncated-prefix/evidence/R55-observation.json)：D1 五 claim、三接纳标签；`s0.c1`～`c4` 各 7 V02、9 个不同 number 的 N03，合计 64，在后面的 `l3` 才截。首报 partial、真实提交 1/1。28 quote、36 number（各 unit 非 null），相对空数组至少 `28×62+24+36×99+32=5,356 B`；保留 `s0.c0/l0/l1/l2` 四个原槽宽 421/138/136/138 后，原八 claim 尺寸对照 ≥25,280。 | 64 条的真报告不是越帽假件；25,280 仅隔离下界。不能由截断猜第 65 条的正文、可修性或所有余项。 |
| R65-06 | [有限域定点](../../../artifacts/B09/B09-FIX-2/20261127T210702Z-r65-bounded/unit-exact.test.mjs#L88)：B=24,561 仅缺项、0／1（−0 同 0），`0.1` 要 24,578；B=24,559 还容 0.1…0.9。全槽选中稿按内对象规范摘要正算。实核 overview 次稿无项包装 3,545 B、缺项摘要命中；同次非 fatal 原稿随之缺项，raw 上界 22,518→22,472。 | [真 24,576 B 原候选](../../../artifacts/B09/B09-FIX-2/20261127T210702Z-r65-bounded/compat/candidate-at-cap/evidence/R64-observation.json)的 Result 文件含 LF 为 34,617 B；不是所有首稿的宽度都已与次稿相交。 |
| R65-07 | 同一反馈树已传 `L−2d` 上界。对原 `22,400/23,014` 即使放宽 confidence 46 B，未知串至少 1,610 B、288 码点中至少 229 个六字节写法，实际 body 必 ≥23,239；[隔离](../../../artifacts/B09/B09-FIX-2/20261127T210702Z-r65-bounded/predicates.test.mjs)能区分，保 Unicode／转义／null。[原生 overview 实量](../../../artifacts/B09/B09-FIX-2/20261127T210702Z-r65-bounded/compat/overview-c01-repair/evidence/R61-observation.json)仍 `9,474/10,088`、续报 accepted、真提交比较与库读回。 | 不是对任意更小的 raw/body 对或完整不足预算矩阵的确认。 |

### 命令、事务与文件三本账

1. **55 条实存 `pre.json → command.json`。** 核原 argv、源／build 前后身份、起止、退出、stdout/stderr 摘要及适用计数；50 条绑定具名测试脚本，18 个原调用脚本路径（含保留下来的首错版本，共 19 个实际核验脚本路径）。包内 Node `v24.22.2`，实核 exe `1c331340fa6cac5e4294725959070a143fa0507195a78ad77eed7943f719aac9`；npm `11.6.2`，实核 CLI。`pre.harnessSha256=8784bafeee915cfb219ea4d9402b186f1f80ffac9598ffd5748ef08f28a3824b` 绑定旧 `20261127T040000Z-r58-bounded/run.py`，不是本轮产品模板。适用前置 30 s／每测 35 s／每案 170 s 为原限；可复现双构建单列，不能用这些数消掉首错。
2. **§114 旧冻四条 exit 1。** [五谓词](../../../artifacts/B09/B09-FIX-2/20261127T210702Z-r65-bounded/red/command.json) 5/0/5（原 -02、-04～07）；[fixed](../../../artifacts/B09/B09-FIX-2/20261127T210702Z-r65-bounded/red-fixed/evidence/R65-observation.json) 1/0/1，四个错配置只到哨兵，未改合法配对才写 1/7 并封一旧根。均非业务错写或业务 RED。[回滚首次](../../../artifacts/B09/B09-FIX-2/20261127T210702Z-r65-bounded/red-rollback/stdout.log)因独读脚本 `no such table: notes`，未进模型／发布；逐字核[改表名](../../../artifacts/B09/B09-FIX-2/20261127T210702Z-r65-bounded/red-rollback-retry-entry.json)仅 `notes→user_notes`，原限复验。[旧冻回滚实物](../../../artifacts/B09/B09-FIX-2/20261127T210702Z-r65-bounded/red-rollback-retry/evidence/R65-observation.json)确有 AI 触发、Run 同事务、一次回滚、0/0 及原已结费用；但 [collector 首错](../../../artifacts/B09/B09-FIX-2/20261127T210702Z-r65-bounded/red-rollback-retry/stdout.log) `B09_EVAL_LEDGER_INVALID`、无根。这一条才是**真实本地失败证据丢失 RED**。它与旧库脚本错、隔离谓词及新冻 22 根分别计。§114 自身的 46 命令尤其两条旧隔离 exit 1 和准备类型 exit 2，以及 §101 首错，仍归各自[旧登记](../../../artifacts/B09/B09-FIX-2/20261127T200940Z-r64-bounded/post-registration.json)。
3. **三条准备 exit 0。** 七源 format-write `ac6ddb9c…→f00cd658…`、仍旧 build；type 前后最终源／旧 build；[build:repro](../../../artifacts/B09/B09-FIX-2/20261127T210702Z-r65-bounded/local/build/command.json) 两次输入／输出相同后才换最终收据。**21:25:59.582 UTC 冻后 48 条前后同身份：46 零，2 个隔离非零。** 原 R29-01/02 十组最先（12 条，15 个生产／诊断测试＋2 次另进程文件读），21:26:17.840 起，21:29:33.553 止；其余最早 21:29:40.702。其余 36 条＝5/5 定点一条＋4 重点各产／读八条＋3 条补充隔离＋11 兼容各产／读二十二条＋邻接／格式两条。writer 与指定回滚的断言在实际生产命令内，不另重复计。
4. **保留两个冻后隔离首错。** [unit](../../../artifacts/B09/B09-FIX-2/20261127T210702Z-r65-bounded/unit/stdout.log) 在 import `resolve(undefined)` 得 `ERR_INVALID_ARG_TYPE`，runner 文件级 1/0/1，非八个具名业务断言。相同脚本／argv 补自有 `POV_W2_EVIDENCE_DIR` 后 [7/8](../../../artifacts/B09/B09-FIX-2/20261127T210702Z-r65-bounded/unit-retry/stdout.log)，仅 -05 的隔离样本漏给已接纳四槽原宽度。[再纠正样本](../../../artifacts/B09/B09-FIX-2/20261127T210702Z-r65-bounded/unit-exact-entry.json)保 ≥25,280 的原阈值、同限 [8/8](../../../artifacts/B09/B09-FIX-2/20261127T210702Z-r65-bounded/unit-exact/command.json)，非生产拒绝合法原件。另有[旧路由键调度止点](../../../artifacts/B09/B09-FIX-2/20261127T210702Z-r65-bounded/archive-route-first.json)，当时没有启动 `truncated-prefix` 的 Node 命令、未复跑 `two-skips`；[登记首错 exit 1](../../../artifacts/B09/B09-FIX-2/20261127T210702Z-r65-bounded/post-registration-first-attempt.json)为父／子 `nextAction` 文本不全等，亦不在 55 个 Node 命令内。无冻后业务复试。[邻接](../../../artifacts/B09/B09-FIX-2/20261127T210702Z-r65-bounded/local/adjacent/vitest.json)八文件的 409 个断言均 passed；[格式](../../../artifacts/B09/B09-FIX-2/20261127T210702Z-r65-bounded/local/format/command.json)仅七源。没有以 skip、todo、取消或空跑抵过。
5. **完成失败根 22 / 292 附件绑定**＝优先 7/70＋重点 4/56＋兼容 11/166；逐根核绑定原字节、逐笔原报告与 ledger 的 attemptId、candidateDigest、规范报告摘要。报告 outcome 实为 **11 accepted、10 partial、1 fatal**；那份是 `fatal-protected` 的次报 R01、账内 `candidate=rejected`、已结，不能说是一次 G02/G03 或账内新 fatal 枚举。另有 8 时钟诊断／32 绑定，非业务根。**17 次另进程读原评测文件**＝2＋4＋11，核对应原根 hash、小计与预留，都是 `B09_EVAL_CASE_INCOMPLETE`、`failureReadable=true`、`contractAdmission=false`、`providerLiveAdmission=false`。
6. **11 个真实本地提交**：7 案各 1 Run／7 AI（fixed-config、two-skips、fixed-context、single-skip、index-trial、candidate-at-cap、overview-c01-repair），4 案各 1/1（truncated-prefix、label-fit、n05-repair、no-heading-match）。各有比较和独立 SQLite 前后读回：同库身份、净增、AI 行正文与父链、note／paper、integrity、外键相符；紧凑 Run 正文与含 LF 的 Result 文件分别核摘要。9 个 storage 有 `historyMatches=true`，两个 fixed 的[独立行读回](../../../artifacts/B09/B09-FIX-2/20261127T210702Z-r65-bounded/genuine/fixed-config/evidence/cases/conference-review/readback.json)不填 Host 历史标志。三种未提交不能混称回滚：`initial-source-changed/deleted` 是源复查拒，`fatal-protected` 是投影前 R01；指定 `initial-rollback` 才见到真实入事务与回滚。两个 `completed` 仍不可准入，见 R66-N1。本地 Host、collector 和 SQLite 是实际入口；`memory` 模型、合成收据、输入页或派生 parse 不证明 SDK 退出、供应商计费或真实授权。

### R29 九项分别裁决（全部只用 §116 冻）

| 项 | 裁决 | 本冻证据／剩余冲突或缺口 |
|---|---|---|
| R29-01 | **符合，仅原具名组。** | 首笔[等号根](../../../artifacts/B09/B09-FIX-2/20261127T210702Z-r65-bounded/priority/uninvoked-equality/case.json)一授零调、`ANALYSIS_TIMEOUT`，整授 4 请求／16 工具／65,536 tokens／$0.1 仍预留；[续笔取消](../../../artifacts/B09/B09-FIX-2/20261127T210702Z-r65-bounded/priority/uninvoked-cancelled/case.json)两授一调、保 `ANALYSIS_CANCELLED` 和前笔已结 2／1／100／$0.0001，未结 2／15／65,436／$0.0999。两案无 Run／AI、有另进程原文件读；授权前空账、授后未调、有效分支与时钟诊断分账。 |
| R29-02 | **符合，仅原具名组。** | 首笔稀疏 `n/h=1/2` 可结、`1/3` 拒结，错序正高位仍可反证；[续笔跨窗](../../../artifacts/B09/B09-FIX-2/20261127T210702Z-r65-bounded/priority/whole-window/evidence/second-cross-window/paired-observation.json) `2/32` 拒、无业务新增、前笔小计及未结整额不变。见证非发票，零/少观察不证明零请求。 |
| R29-03 | **指定真回滚符合；仍冲突、缺证。** | 原单笔 rollback 按本轮实证关闭；普通尾错回退与真提交另有对照。R66-01、05、06 分别落在 BEGIN 首因、截断原稿和两稿绑定。源变／删除仍保各自首因，R01 不回退；无本冻首／续 G02/G03 全组，亦不能说所有事务／通知配对已取。 |
| R29-04 | **缺证。** | 有完整通知、未通知普通尾错路径，不等于已通知时缺终态、`usage=null` 后断流、完整通知和未通知合法前缀在同条件下成组。协议／财务／内层尾因不可互换。 |
| R29-05 | **具名已结／整额未结符合；全组缺证。** | 核已知小计不丢及带 cap 的原预留；回滚不退款。无 cap/null、确实缺价、合法已结零及内在矛盾全组不齐，unknown 不补零。 |
| R29-06 | **R65-03/04 原例符合；仍冲突、缺证。** | 两个 writer 正向绑定实传配置，0/2 双长块、0/1、全选索引末试及 detail 无匹配各有具名边界。R66-03/04；未补齐原生完整 parse/context 截断配对，不拿今日书目／模型重建历史提示。 |
| R29-07 | **R65-02 原例符合；仍冲突、缺证。** | 完成 null 维度必有且仅一次 C01；`candidate-at-cap` 的无证据 ID 标签有理由、`label-fit` 的 W2 C02 不误作普通规则。R66-02；缺修改人工头前后旧 Run、再跑和来源保留的同冻生命周期。继承、manual 及 notes 不受模型证据规则覆盖。 |
| R29-08 | **R65-04/06/07 原例符合；仍冲突、缺证。** | 真续授接纳只有 N05 `5,628/6,008 B`、overview `9,474/10,088 B` 两案，fixed 等回退不是第三次接纳。R66-04/06/07；完整不足预算矩阵缺，不拿事后小用量证明事前授予。 |
| R29-N1 | **缺证。** | 未见二笔 policy、单笔可修且已发布、恰余一请求并保真实未续原因的原件。`maxAttempts=1`、C02 不可修、R01 次报或指定回滚均不代证；与行政 R66-N1 无关。 |

**停线和下一步。** 由原 Orca Pi 实现会话把 R66 `changes_requested` **仅登记至 §116**，先就上述入口分别列合法／应拒／缺证的最小修订方案，并追加更正 9 partial＋2 completed 的口径；保持全部旧报告和非零原件，不重做矛盾整根。6/10 已消费，R66 不授权 7/10，不授权复现或实施。[R30 对 §47 的产品停线](#L2641)、[R42 对 §59/D59 的设计停线](#L3246)及 F06 不扩面仍在，FIX-2 `review`、父 B09 `blocked / needs_evidence`。据[本冻正式欠账](../../../artifacts/B09/B09-FIX-2/20261127T210702Z-r65-bounded/current-mandatory-status.json)，W1 零探针、整文件 `not_run`；全源、严格 A 的 B01–B09 九叶 `not_run`、计数／退出 null、0 正式工件，七变更源全列各叶。G-B/G-F/G-R `not_started`。完整 W2/M1/S1–S7、成功准入、FIX-1 §50 双协议真实 SDK 终态／SDK-R、适用包与外证、F09/F11、F10 新 D2、发行均未放行。

七源未改 IPC1、旧 SQL、三端网络／备份协议，非替这些功能签验收。历史仍须标题、发表时间、有序作者、第一署名机构或标缺，不借导入时间、不触发重分析；证据仍绑 PDF／版本／parse／块／页，坐标不可靠降页，不拼引文；保护 notes、AI／人工修订及人工 metadata。备份要一致 SQLite 快照、先 GC 保护并固定对象、最后提交 manifest、恢复到新目录且排密钥；DOI 逐跳核公网、固定已验地址及 TLS，不与用户内网备份混同。按 [ADR003](../../adr/003-development-vs-release-validation.md) → [ADR002](../../adr/002-platform-validation-and-release-builds.md)，开发期 B02/B13/G-B 可用 Windows 开发机随包实证，包内 runtime、系统凭据另授权／跨进程读／只清自建条目保留；干净无 Node Windows 留 V01/V02 独立 VM＋小范围分发。macOS/Debian 原生延期不免实现和独审；签名和三端 Actions Release 工件属发行阶段。

## R67 · B09-FIX-2 §118 · 接管 7/10 · `changes_requested`；验收 `needs_evidence / blocked`

**裁决仅归 §118：source `72fe742e6e3b4139ef8e828443856dd6847de1838b989d9dc169b6e91dbab7bf`，build `6d8ab000ae314a8a713d9ca7d0fd2c9899dd2e016b8eb41e2039ef195d70b6e4`。** R66 的七个具名反例在此冻均得到区分，§117 的 P3 追加更正准确。实际持锁拒绝 BEGIN、已进事务后由 Host 回滚、合法提交是三件不同的事；活动槽案产出了真实报告，但分类比较确实失败，没有独立业务读回。另有以下五项静态 P2，故不能给共享契约通过。没有观察到这五项造成错写、超支、额外调用或成功文件准入；不能说都由这八个文件的本轮增量引入。

原独立 Orca review 会话按 `msg_57c21dec4fc1` 复核[§117/118](../rounds/B09-FIX-2.md#L1175)、[当轮计划](../../plans/2026-11-27-b09-r66-begin-frontier-and-joint-confidence.md)、[交接](../../../artifacts/B09/B09-FIX-2/20261127T222435Z-r66-bounded/R67-review-handoff.md)及[机器登记](../status.json#L11930)。`msg_3e9ee12a54bc` 授的是原实施会话的第七轮，不是独审的运行或代修授权。可见 `openai-codex / gpt-6.2-astra / 01a2184a-ec2a-73b2-b0e1-0ea90540ca23`；实施登记 `openai-codex / gpt-6.2-sol / 01a21b1b-1cb3-7449-9240-921744a2e96b`。这是会话元数据，不是认证。本人与 R58–R66 为同一未参与实施、制样、运行、冻结的审查者，不冒称另一名独审。以下执行与库观察来自实施留下的原件；本审只读代码和非敏感实物、复算摘要与尺寸，未开库、运行 Host／verifier／测试／构建、注入故障、重封评测、读取凭据或调用外部模型。项目内只追加本节。

### 五项仍冲突（给原 fix 的定位）

**R67-01 · P2 · R29-03｜写已开始，SQLite 在进入 catch 前已经结束事务，合法存储首错仍可能丢失。** [发布调用](../../../services/host/src/analysis/service.ts#L210)、[writer 入场](../../../services/host/src/storage/database.ts#L1296)、[BEGIN、COMMIT 与 catch](../../../services/host/src/storage/database.ts#L1407)、[collector 取归属](../../../tools/analysis/collect-contract-evaluation.mjs#L493)、[写端预检](../../../tools/analysis/w2-failure-evidence.mjs#L815)。取已结、可发布的单笔，`BEGIN IMMEDIATE` 成功，当次 writer 已进入；若写语句因 SQLite 的整事务回退语义失败（区别于本冻留待 Host 回滚的语句级 ABORT），**在 COMMIT 之前**数据库就可能已恢复 autocommit。此时 `began=true`、`fixtureWrite` 为本 operation、`hadTransaction=false`，确实没有 Host 的 `ROLLBACK`。原生语句错误被包装为 `STORAGE_TRANSACTION_FAILED`，却既非 `!began` 也非 `hadTransaction`，无归属；`writing:true` 又要求现有两类标记之一，故 collector 可改报 `B09_EVAL_LEDGER_INVALID`，不能封原失败。**最小方向：**由持 operation 的 DB 边界绑定真实阶段与同一新错误对象，保「已开始、写中出错、提交未尝试、引擎已结束事务」这一事实；不把它计作 BEGIN 拒、Host 成功执行回滚或成功提交。若清理／提交结果本来不可知则保未知，不凭错误码、最终 0/0 或无 Result 判定。文件只核其可达阶段，已结小计不退款。§118 的两份存储失败原件均不是这个第三分支。

**R67-02 · P2 · R29-07｜普通已知逐笔报告能识别 V05 的次数，却还接受与其不相容的 number 拒因。** [快照](../../../services/host/src/analysis/validation-report.ts#L249)对已知 ordinary/W2 都调用[次数与分区检查](../../../services/host/src/analysis/validation-report.ts#L849)；[进一步的 evidence/number 可达性](../../../services/host/src/analysis/validation-report.ts#L518)却仅在[显式 W2](../../../services/host/src/analysis/validation-report.ts#L883)使用。两种 producer 都在[同一 claim 遍历](../../../services/host/src/analysis/validation-report.ts#L1108)先因空 evidence 且理由空追加 V05，再跑[同一个 numberRules](../../../packages/contracts/src/analysis-contract.mjs#L592)：本槽没有任何引文，每个已遍历 number 只能 N01 早返。故完整普通报告同一 claim 依序 `V05/missingEvidenceReason`、`N03/unit@n0`，即使各只有一次、分区有序，也不可能。不同候选的普通 `fallback_previous` 上，[逐笔文件核验](../../../tools/analysis/verify-contract-evaluation.mjs#L413)确有未选次报，首份 Result、绑定摘要、首因和去重 legacy 码均不会补验这个分支。**最小方向：**把已知 producer 共同的「空证据 → 已遍历的 number 只可能依序 N01」与 normalize 后的共同规则从 W2 的附加检查拆出，供两个已知快照及其文件使用；有 T 才另做块基数反证。保合法 V05 后连续 N01、同槽多 V02、ordinary 无 C02、未知后缀／无 profile 和 V1 的边界。非观察到普通文件被成功准入。

**R67-03 · P2 · R29-06/08｜0/3 的短 trial 已有上界，却没把更小的最终基础提示上界用于修复。** [试选上界](../../../services/host/src/analysis/context-builder.ts#L396)、[实际 pop 和最终置位](../../../services/host/src/analysis/context-builder.ts#L676)、[反馈上界](../../../services/host/src/analysis/repair-feedback.ts#L504)、[尺寸判据](../../../services/host/src/analysis/repair-feedback.ts#L733)。`S=0,T=I=3` 时，无论书目确值为何，最终 evidence 都是空数组而且 `contextTruncated=true`。从已经按最宽书目、四位页码和库内块 `2×` 算出的 13,908 B 短 trial 上界，去掉一个空正文项的 60 B、为短正文预留的 320 B 和 `false→true` 的 1 B，即得 **最终基础 raw ≤13,527 B**。不需要知道当年的标题、正文或块顺序。当前 `fixtureRepairPromptCeiling` 仍一律给基础 16,384 B。用 [overview 两报](../../../artifacts/B09/B09-FIX-2/20261127T222435Z-r66-bounded/compat/overview-c01-repair/evidence/R61-observation.json)的槽宽作静态对照（模型字段只用到两个不同块 ID，可用于三块布局的宽度比较；**不是**把其实际 7/7 parse 改称三块）：缺 confidence、外壳 889 B、保留原槽及两个未知串空内容原点 3,471 B，两串各最多 `6×160`、`6×128` B。即使不再收紧 C01 的 rawValue，完整 raw 也 **≤19,615**，而不是 22,472。对照 `20,000/21,000` 的 `d=body−13−raw=987`；现有 raw、下界及 `L−2d / L−3d` 不能排掉它（两式左边 18,026／17,039；此布局现行上界至少 20,894／20,265）。两次预留的 `2×(21,000+2,048)=46,096` tokens 也不会排掉；不是发生了派发。**最小方向：**让同一个形状／字段编码计算器同时给短试的判据和最终基础可证上下界，反馈外壳另计；有 `S=0` 才去掉正文，不拿较短的最终 `true` 去验证要求较长 `false` 的末试，也不将书目按块字符域处理。保真实三跳过及 9,474/10,088 B。

**R67-04 · P2 · R29-03｜第 64 条若是活动 claim 的 V03，第 65 条必来自 number，而不只在最后已录规则带 numberIndex 时才证明有 number。** [V03→V04→number 顺序](../../../services/host/src/analysis/validation-report.ts#L1116)、[V04 的必要状态](../../../packages/contracts/src/analysis-contract.mjs#L544)、[frontier](../../../services/host/src/analysis/validation-report.ts#L708)、[同槽还能否追加](../../../services/host/src/analysis/validation-report.ts#L835)、[包装](../../../services/host/src/analysis/repair-feedback.ts#L238)。若末条 V03 位于首个 unvalidated claim，状态已确为 `not_reported`；V04 只在 D1 的 `reported/reported_fact`，不可能是它的下一条。前面其余 claim 检查也都已过，触发截断的第 65 次追加既不能借下一槽，也不可能来自空 numbers。因此本槽至少一个 number，但 `activeNumber=null` 时当前可计零。静态尺寸见证沿[活动槽案的七 claim 布局](../../../artifacts/B09/B09-FIX-2/20261127T222435Z-r66-bounded/predicates.test.mjs#L38)：先三接纳，再三完成拒绝各 `7 V02 + 7×(N03+N04)` 共 63 条，末槽第一条为 V03。三个原接纳槽用合法 `reported/model_inference`、空证据有理由、无数；三个文本 UTF-8 总 19,790 B，各可在 2,048 码点内。现行包装外壳及逗号 295、三接纳槽各 112 加文本、三完成拒项各 1,250、活动槽 103、三个未遍历标签共 276，合 **24,550 B**。仅补一个必有的原 number（36 B 块 ID，最短对象 99 B）即 **≥24,649 >24,576**，还没收紧已走过的 V01。小尺寸上 `not_reported`、无引文而有理由，下一 number 报 N01，是合理截断；恰 64 未截则不推出这个 number。**最小方向：**按属实状态／互斥和检查顺序计算首未完成槽可产生下一条的分支，再把所有分支共同需要的基数用于包装；不猜第 65 条具体规则，更不能补报告后缀。本冻真实末条是 N01@n1，不是这个 V03，未重做整根。

**R67-05 · P2 · R29-03/08｜两稿 ingress 相交后，已记录的反馈 raw 本身还可能把同一个 confidence 限成小域。** [共同余量及有限摘要](../../../services/host/src/analysis/result-v2.ts#L242)只取两个 24,576 B 包装；[文件](../../../tools/analysis/w2-failure-evidence.mjs#L937)之后才把 `repairPrompt` 交给[五种下界](../../../services/host/src/analysis/repair-feedback.ts#L691)，此时 `present` [按一字节数值计算](../../../services/host/src/analysis/repair-feedback.ts#L101)。两步各自相容不代表存在共同原值。按[本冻 joint-confidence](../../../artifacts/B09/B09-FIX-2/20261127T222435Z-r66-bounded/genuine/joint-confidence/evidence/R66-observation.json)的必有字段宽：首稿无项包装下界 **24,461**，即反馈里的内对象至少 24,447；次稿无项确宽 **24,238**。同布局 D1 `[2,7,false]` 的基础 raw 下界 3,200（一个已证引文块不强制属于两块初选），反馈外壳含闭括 675。若所称 raw 为 **28,337**，则留给同一可选成员至多 `28337−3200−675−24447=15 B`：值只可能缺席、0、1；次稿原槽齐，可正算这三个规范摘要。若次稿的摘要对应 `0.1`，它在两稿各自 ingress 中都未被宽度反证，现给 `present`；可 `0.1` 的成员至少 17 B，原反馈必 **≥28,339**。尺寸对 `28,337/28,783` 落在当前按 `present` 算的五界内（raw 底 28,337，此 raw 下 body 范围 28,783–28,788），两请求预留 61,662 tokens，小于该样本政策首笔后余 65,436。这只是必要条件反例，非对实际授权、费用或该真实 Run 的改判。**最小方向：**同一已绑非 fatal 修复中，把声明反馈 raw 扣已证基础、外壳和首稿无项下界所得的余量，和原两稿 ingress 余量取交集，在原槽齐的次稿正算有限摘要，再核 body/grant。可以用下界求余量**上界**，不能当确宽；无测量、未选次稿、跨 Run 或 fatal 不这样传值，不枚举浮点。真 `confidence=1`、实量 28,645/29,087 的原案不变。

### 冻版、实物及各类首错

- [入场](../../../artifacts/B09/B09-FIX-2/20261127T222435Z-r66-bounded/entry.json) `a0337c9c7f9b146e253050f2b26bf1275caa8028c0287050f10c4b443480ee3b`；`main`、HEAD `419323634caa5a0141882bf9567b378fd05209ee`，比本地 `origin/main` 领先 1／落后 0，空 index、原 dirty 工作树。29 个 tracked 路径；审前排敏 `git diff HEAD --binary`（禁 ext-diff/textconv）1,731,430 B／`5cd89292b9c926db3fb7446da6f38c667466a8da70290b14f330b9f2be78bc8a`；排三登记文档 `2f13e540416258969f939179e8e4694d1313ffdf40c358fe8c1b68347cbdfe91` 未变，`diff --check` 干净。371 项未跟踪／370 项非敏感原字节映射 `c355eab815df478cc75f4ed7b04966dbcce72c30d3a6c7bf13c5648f1673a4f1`；排本报告 `f7d2ed622590e349054f98e2cd3b651e1565e00e37556d7167e016280b4cbebe`。相对入场，非敏感未跟踪仅新增 §117 计划、无删除，改八个既有源及两份轮次文档；tracked 的 status 是登记。未读、未散列敏感排除项。没有把整树差异归成 §118。
- 从 `before/` 八个物理源前像独立重建[本轮补丁](../../../artifacts/B09/B09-FIX-2/20261127T222435Z-r66-bounded/R66-W2-source.diff)，逐字节 **28,363 B／`9887bef889ca9b02ddf56f5ce18b60008767dcb168adcb60153a9897bc3f7af1`**。只含 `services/host/src/analysis/{context-builder,repair-feedback,result-v2,service,validation-report}.ts`、`services/host/src/storage/database.ts`、`tools/analysis/{collect-contract-evaluation,w2-failure-evidence}.mjs`。三行政前像与 §116 的最终登记逐项相符；本轮 rounds 原文只追加 §117/118。计划 SHA-256 `30ef331d62efd76cfdb3e7d3756a6e463d985d9962a5e487fec4ecde03176146`；[冻版](../../../artifacts/B09/B09-FIX-2/20261127T222435Z-r66-bounded/source-freeze.json) `5e7086daf61b927c2c3d7bd1a6bae863a8b61460f40c6207f86018eac50cf2df`。重新列源、核实际 `services/host/dist/build-manifest.json` 与 298 源／1,655 编译输入／160 输出；补丁与收据均属 Git 忽略实物，不能用 Git 文件表代替。逐项验[摘要](../../../artifacts/B09/B09-FIX-2/20261127T222435Z-r66-bounded/validation-summary.json) **697** 项／`fbdad802ed095ff417d256e229bb7829d3375d74e8a1b09d74beafa8c41a2e2f`、[最终登记](../../../artifacts/B09/B09-FIX-2/20261127T222435Z-r66-bounded/post-registration.json) **698** 项／`cb307f34783a08d9f6666d3cd6d476cd4d8b418753003f14dead38d67c16c789`；后者多绑前者本身。核 §101/102/104/106/108/110/112/114/116 九旧索引及 **70/662/560/496/629/637/633/627/742** 项原件。R1–R66 前缀 1,357,556 B／4,761 行／`3dd8f71caf312283cece2841577517694979ad5e3b2f55de57de232a5cd9a02b`，内含未变 R1–R65 1,323,570 B／`1a7de932b85fec8720a8bc8654efd99cc2853f21d95ea8cc8d5a8429b0b95b29`。
- **52 条实存命令**：按各 `pre.json → command.json`、argv、脚本、前后 source/build、原 stdout/stderr、计数和退出核对。47 条绑定具名 Node 测试，17 个调用脚本路径，计保存的首错版本共核 18 路径。实核包内 `node.exe` `v24.22.2`／`1c331340fa6cac5e4294725959070a143fa0507195a78ad77eed7943f719aac9`、npm CLI `11.6.2` 与版本回执；`pre.harnessSha256` 指既有 `20261127T040000Z-r58-bounded/run.py`，非模型提示。适用前置 30 s／每测 35 s／每案 170 s 原限不变。
- **§116 身份执行三条 exit 1，不算 §118 冻后业务失败。** [首轮 6/0/6](../../../artifacts/B09/B09-FIX-2/20261127T222435Z-r66-bounded/red/stdout.log)：-02/03/04/05/07 是五个具名隔离反例，-06 在预期 113 B 的对照先得 117 B，尚未到联合断言。[保留首版、限复登记](../../../artifacts/B09/B09-FIX-2/20261127T222435Z-r66-bounded/red-width-once-entry.json)只改样本非空理由 `OWNED→x`，同阈值同限[只复 -06](../../../artifacts/B09/B09-FIX-2/20261127T222435Z-r66-bounded/red-width-once/stdout.log) 1/0/1 才得到该隔离 RED。[旧 BEGIN 案](../../../artifacts/B09/B09-FIX-2/20261127T222435Z-r66-bounded/red-begin/evidence/R66-observation.json) 1/0/1：`SQLITE_BUSY(5)`、无 Host 事务，独立前后 0/0，原 `STORAGE_TRANSACTION_FAILED` 被 `B09_EVAL_LEDGER_INVALID` 掩盖，无完成根；**这是本轮入场唯一实际本地失败证据丢失 RED**。不改 §116 自身 55 命令的四旧非零／三准备零／同冻 46 零＋2 隔离非零，也不更换 §114 错表名、原回滚失证、§116 隔离／调度／登记首错或 §101 首错的归属。
- **准备三条 exit 0**：[八源 format-write](../../../artifacts/B09/B09-FIX-2/20261127T222435Z-r66-bounded/local/format-write/pre.json)使源 `4d0193969e7d…→72fe742e6e3b…`，build 尚旧；类型检查前后最终源／旧收据；[可复现构建](../../../artifacts/B09/B09-FIX-2/20261127T222435Z-r66-bounded/local/build/stdout.log)两次输入输出摘要相同才换收据。三条均非冻后业务通过。
- **22:40:26.201 UTC 冻后同身份 46 条＝45 零＋1 比较观察非零**。R29-01/02 原十组先行：12 命令、15 个生产／诊断测试＋2 次另进程文件读，22:40:38.974 开始，22:43:56.249 结束；其余最早 22:44:03.559。余 34 条＝[六定点](../../../artifacts/B09/B09-FIX-2/20261127T222435Z-r66-bounded/green/command.json) 6/6、四重点各产／读八条、十一兼容各产／读二十二条、[补充](../../../artifacts/B09/B09-FIX-2/20261127T222435Z-r66-bounded/unit.test.mjs) 8/8、[邻接八文件](../../../artifacts/B09/B09-FIX-2/20261127T222435Z-r66-bounded/local/adjacent/vitest.json) 409/409、[只核八源格式](../../../artifacts/B09/B09-FIX-2/20261127T222435Z-r66-bounded/local/format/pre.json)。核具名计数和邻接的逐断言状态，非空跑或 skip/todo 冒绿。BEGIN、指定回滚的断言在相应生产命令内，不另加条数。
- **唯一冻后非零不能抹掉或改称公共 reader 拒合法结构。** [活动槽 producer 原 exit 1](../../../artifacts/B09/B09-FIX-2/20261127T222435Z-r66-bounded/genuine/activity-frontier/produce/stdout.log) 在[观察脚本](../../../artifacts/B09/B09-FIX-2/20261127T222435Z-r66-bounded/genuine.test.mjs#L102)要求 `resultRef && comparisonRef && readbackRef`。实际前两件非空；`s0.c6` 截断，`l0/l1/l2` 尚未遍历，[比较原件](../../../artifacts/B09/B09-FIX-2/20261127T222435Z-r66-bounded/genuine/activity-frontier/evidence/cases/conference-review/comparison.json)真实缺 `EXPECTED_CLASSIFICATION_VENUETYPE/ARTICLEFORM/RESEARCHTYPES` 三命中，按 [collector 原门槛](../../../tools/analysis/collect-contract-evaluation.mjs#L523)未到独立业务读回。原 `case.json` 仍 `passed:false`。不改比较、观察器或原根 `8295a3ce868f467e23afa1cba76cbadd6b3d7d9c24a448cb13d893087ab5172f`；[仅独读原文件](../../../artifacts/B09/B09-FIX-2/20261127T222435Z-r66-bounded/genuine/activity-frontier/read-original/command.json) exit 0，距原案开始至读完 **81.160 s <170 s**，[补记](../../../artifacts/B09/B09-FIX-2/20261127T222435Z-r66-bounded/genuine/activity-frontier/original-file-only.json)和随后隔离断言仅述原件，无 producer 复试或重封。这个案可证 `initial` partial Result、真实前沿和可读失败，不在有独立库净增／正文／父链证据的九案内。

### R66 七项与 P3 在此冻分别证到哪一层

| 原项 | 具名结果、入口与不可外推之处 |
|---|---|
| R66-01 | [BEGIN 试验代码](../../../artifacts/B09/B09-FIX-2/20261127T222435Z-r66-bounded/begin.test.mjs#L37)保留原 `exec`；另一连接确持写锁，Host 的 BEGIN 尝试 1、`action` 0、Host 回滚 0，引擎码 5、`isTransaction=false`。锁持有者最后释放**自己的**事务不是 Host 回滚。[观察](../../../artifacts/B09/B09-FIX-2/20261127T222435Z-r66-bounded/genuine/initial-begin-busy/evidence/R66-observation.json)：错误对象与本次 operation 对应 `begin_failed`，同码新对象、错 operation 无效；两个只读子进程 66492/44632，库身份、Run/AI 0/0、sections/cards、note/paper、integrity ok、FK 0 前后不变。首报 accepted、未截 `[7,7,false]`，无 Result／比较／业务读回；11 绑定，[失败文件独读](../../../artifacts/B09/B09-FIX-2/20261127T222435Z-r66-bounded/genuine/initial-begin-busy/evidence/r53-regression-file-observation.json)保 `STORAGE_TRANSACTION_FAILED`、已结 2 请求／1 工具／100 tokens／$0.0001、零预留。另案[已进回滚](../../../artifacts/B09/B09-FIX-2/20261127T222435Z-r66-bounded/compat/initial-rollback/evidence/R65-observation.json)见到同事务 Run 后的 AI 写失败、Host 回滚一次、48516/30460 两独读前后 0/0、无 Result，亦 11 绑定；[candidate-at-cap](../../../artifacts/B09/B09-FIX-2/20261127T222435Z-r66-bounded/compat/candidate-at-cap/evidence/cases/conference-review/readback.json)才是真提交 1 Run/7 AI。三案不互借归属。 |
| R66-02 | 两个已知 profile 的逐笔与 Result 路径共用每槽/规则/字段计数及已完成的 accepted/rejected 各自原遍历次序；同槽 V05 重复、分区逆序原例拒，真实同槽七次 V02 保留。原样 [predicates](../../../artifacts/B09/B09-FIX-2/20261127T222435Z-r66-bounded/predicates.test.mjs) 与补充均有正反，非普通成功 Eval 实测。不能由排序及局部次数排除 R67-02。 |
| R66-03 | [W2 共有结构](../../../services/host/src/analysis/result-v2.ts#L565)重用[配置词法](../../../packages/contracts/src/model-security.mjs#L285)，故不持旧配置的 parse 历史也能拒 requested provider/alias 中的内部空格等不可能串。持当次 context 的事务仍比原三项及配置摘要，持授权配置和收据的文件另比确值与响应。[三块案的真实 Result](../../../artifacts/B09/B09-FIX-2/20261127T222435Z-r66-bounded/genuine/three-skips/evidence/cases/conference-review/result.json)保存合法 `Owned-Model/v1:test`、响应 `Owned response display`／`owned response ref`，独立行和历史一致。响应依收据自己的 null/字符串域；历史不用今天的配置倒算 key。 |
| R66-04 | [三块派生 parse](../../../artifacts/B09/B09-FIX-2/20261127T222435Z-r66-bounded/genuine/three-skips/evidence/R66-observation.json)正文 16,400／16,412／16,424 B，含一个合法孤立 surrogate；初选 0/3、预览各 160 B，实际 raw 3,830 B、1/7、有历史。完整索引、零入选时无先选正文；若存在短正文，最宽试仅 13,908 <16,384，故各预览 ≥155，匿名 raw 3,317→3,782。只对库内块／预览用 `≤2×UTF-8`，不推字符、非扩张量或检索调用；0/2、detail 无匹配和证明不成立的形状不硬套。最终提示**上**界另见 R67-03。 |
| R66-05 | [真实首报](../../../artifacts/B09/B09-FIX-2/20261127T222435Z-r66-bounded/genuine/activity-frontier/evidence/cases/conference-review/attempts/1/validation-report.json)第 64 条 `s0.c6/N01@n1`；n0 已走过、无 N01/N02，证明同槽含数引用；n1 早返，又有第 65 次追加，故至少第三个 number。三完成拒槽的 63 条亦确有原件。原尺寸对照 24,480＋62＋99＋1 **≥24,642**，是包装必要界，不是此案实际越界。正好 64 未截、n0 本身 N01 的对照不过推；活动槽失败比较不伪作业务读回。V03 前沿是不同反例。 |
| R66-06 | 限本次绑定、已过非 fatal 保护且原槽可取回的选中次稿，首稿下界／次稿原宽的共同余量参与无 LF 规范摘要正算；无项包装 24,561／24,338 的原对照，缺项/0/1 可、0.1 不可（首稿至少 24,578），宽域不枚举。[实际两稿](../../../artifacts/B09/B09-FIX-2/20261127T222435Z-r66-bounded/genuine/joint-confidence/evidence/R66-observation.json)包装 24,576／24,253，实际 confidence=1；缺源时在这个实物上仅证 `present`。反馈实量 28,645/29,087，`repair_accepted` 而 Run **partial**（有缺证的合法接纳槽），1/1、有历史。不能把隔离有限域冒充从此实物恢复了确值，也不能把 `repair_accepted` 一律写 completed。 |
| R66-07 | [编码上界](../../../services/host/src/analysis/repair-feedback.ts#L371)在同一树上传 raw、`L−2d`、`L−3d`，V05 理由单列 null 或非空 BMP trim 空白。rawValue 普通分支仍按最多 4 B/点，空白理由非六字节分支最多 3 B/点；六字节写法需外层再转义。原 `21,896/22,510`（d=601）确已排除：已证缺 confidence 时两串还需 ≥1,152 B，超过 1,024 的常规容量，≥43 次额外转义使 body ≥22,549；宽给 46 B 仍 ≥22,534。隔离合法 Unicode 空白、短／六字节转义、null 保留；真实 [overview](../../../artifacts/B09/B09-FIX-2/20261127T222435Z-r66-bounded/compat/overview-c01-repair/evidence/R61-observation.json) 9,474/10,088 没有误拒。数值相容不是实际 grant 或计费证据。 |
| R66-N1（行政 P3） | [§117 追加更正](../rounds/B09-FIX-2.md#L1179)属实。[§116 原交接 L25](../../../artifacts/B09/B09-FIX-2/20261127T210702Z-r65-bounded/R66-review-handoff.md#L25)和旧根未回写。重数原十一提交＝6 `initial`＋3 `fallback_previous` 为 **9 partial**，另 N05、overview 两 `repair_accepted` 为 **2 completed**、分别 1/1、1/7；旧逐笔 11 accepted／10 partial／1 fatal，旧 22 根 failed，17 独读不准入。此更正既不是 §118 的 Run 数，也不是 R29-N1。 |

**本冻分母。** 核 `caseBindings`、各原根和根列出的原附件、每份报告的 attemptId／candidateDigest／规范摘要、Result 选中笔和原账：22 个完成失败根／287 个绑定＝优先 7/70＋重点 4/57＋兼容 11/160；另 8 个时钟诊断／32 绑定，不是评测根。四重点是 BEGIN、three-skips、activity-frontier、joint-confidence；十一兼容是 candidate-at-cap、fatal-protected、initial-rollback、initial-source-changed、initial-source-deleted、label-fit、n05-repair、no-heading-match、overview-c01-repair、truncated-prefix、two-skips。逐笔 **12 accepted、10 partial、1 fatal**；[fatal-protected](../../../artifacts/B09/B09-FIX-2/20261127T222435Z-r66-bounded/compat/fatal-protected/evidence/r53-regression-file-observation.json)是已结的次笔 R01（账内 candidate 为 rejected），并非 G02/G03。10 份 Result＝**8 partial＋2 completed**；其中 partial 为 6 initial、1 fallback_previous、1 repair_accepted，另 2 completed 均 repair_accepted。独立确认的九案：three-skips、two-skips、candidate-at-cap、overview-c01-repair 各 1/7；joint-confidence、label-fit、n05-repair、no-heading-match、truncated-prefix 各 1/1。九份比较通过，均有同库身份、独立子进程前后读、净增、紧凑行及 AI 正文、父链、note/paper、integrity/FK 和 `historyMatches=true`；行正文无 LF 的摘要与含 LF 的 Result 文件分核。活动槽另列。17 次另进程原文件读＝优先 2＋重点 4＋兼容 11，逐一绑定原根，均 `B09_EVAL_CASE_INCOMPLETE`、`failureReadable=true`、`contractAdmission=false`、`providerLiveAdmission=false`，保各自小计及预留。`contract_fixture/mock`、memory 回调／合成收据可以伴随真实本地 Host/SQLite，不是操作系统／SDK 退出或供应商账单。

### 按 R29 九项裁决（仅本冻）

依据[九项验收表](../../plans/2026-11-20-b09-r29-cross-layer-acceptance.md)、[共享设计](../../design/b09-fix-2/r41-shared-contract.md)、[ADR013](../../adr/013-analysis-contract-and-attempt-lifecycle.md)。写端有当次源、配置、人工设置与真实事务，历史有绑定 parse/块而无旧书目头／配置，文件只看实际所附。不能用另一入口多见到的材料补成通过。

| 项 | 判定 | 同冻依据及余缺 |
|---|---|---|
| R29-01 | **具名符合。** | [首笔等号](../../../artifacts/B09/B09-FIX-2/20261127T222435Z-r66-bounded/priority/uninvoked-equality/case.json)一授零调 `ANALYSIS_TIMEOUT`，整额 4 请求／16 工具／65,536 tokens／$0.1；[续笔取消](../../../artifacts/B09/B09-FIX-2/20261127T222435Z-r66-bounded/priority/uninvoked-cancelled/case.json)两授一调 `ANALYSIS_CANCELLED`，保已知 2／1／100／$0.0001，未结整额 2／15／65,436／$0.0999；无 Run/AI，两份原文件独读。授权前、调前活动对照和时钟诊断各按原种类，不扩大为全链路通过。 |
| R29-02 | **具名符合。** | 首笔稀疏 `n/h=1/2` 不因稀疏拒结、`1/3` 反证；乱序的正高位保留。[续笔跨窗 2/32](../../../artifacts/B09/B09-FIX-2/20261127T222435Z-r66-bounded/priority/whole-window/evidence/second-cross-window/paired-observation.json)拒本笔，保首笔已知、次笔全预留、0/0。见证是反证材料，不是请求发票。 |
| R29-03 | **指定 BEGIN／回滚符合；仍冲突、缺证。** | 两个存储阶段与 1/7 提交可区分；源变／删除、R01、普通尾错回退及活动槽比较另列，均不借称回滚。R67-01、04、05；缺本冻首／续 G02/G03 以及其它通知／事务首因全配对。 |
| R29-04 | **缺证。** | 有合法未通知的尾错等具名路径；没有同冻补齐通知当刻缺终态、`usage=null` 后断流、完整通知和未通知合法前缀。不能拿 BEGIN/回滚或文件读替通知当刻的截面。 |
| R29-05 | **已知小计和带 cap 的整额预留具名符合；全组缺证。** | 各根所附账与独读投影分列，BEGIN 未取得、已进回滚及比较失败均不退款；无 cap/null、缺价、合法已结零和各维矛盾未齐。不把 unknown 计零。 |
| R29-06 | **R66-03/04 原例符合；仍冲突、缺证。** | requested 词法和历史实读、0/3 三长块与 0/2、detail 无匹配各有边界。R67-03；派生 parse 不代原生完整 parse／context 截断配对，历史不拿今日 metadata/model 缔造旧提示。 |
| R29-07 | **R66-02 原例符合；仍冲突、缺证。** | 已知遍历的次数及分区次序拒矛盾；R67-02。带理由的无引用模型标签、W2 C02 与普通规则仍可区分；未补修改人工头前后旧 Run、重跑与来源保留的同冻生命周期，不把模型规则套人工／继承。 |
| R29-08 | **R66-04/06/07 原例符合；仍冲突、缺证。** | **三次**真实本地 `repair_accepted`：N05 5,628/6,008、overview 9,474/10,088、joint-confidence 28,645/29,087 B；后者不是第三个 completed。`no-heading-match` 是回退。R67-03、05；仍缺完整不足预算矩阵，不由事后低消费证明事前可授。 |
| R29-N1 | **缺证。** | 缺二笔政策、可修单笔 partial 已发布、恰余一请求且保真实未续原因的原件。`maxAttempts=1`、C02、已发次笔、R01、事务失败、P3 行政登记都不是这个对照。 |

**下一步**：原 Orca Pi 实施会话将 R67 `changes_requested` **仅登记到 §118**；先给五项最小共享判据和合法／应拒／缺证对照，保所有首次非零和旧根。R66 对 §116 的登记、七具名对照及 P3 更正不重开。7/10 已消费，本回执不授权 8/10、实施、复现或扩证。保 [R30 对 §47 的产品停线](#L2641)、[R42 对 §59/D59 的设计停线](#L3246)及 F06 不扩面，FIX-2 `review`、B09 `blocked / needs_evidence`。[本冻必测记录](../../../artifacts/B09/B09-FIX-2/20261127T222435Z-r66-bounded/current-mandatory-status.json)：W1 零探针、整文件 `not_run`；全源和严格 A 的 B01–B09 九叶 `not_run`、计数/退出 null、0 正式工件，八变更源属各叶声明源。G-B/G-F/G-R `not_started`；完整 W2/M1/S1–S7、成功准入、FIX-1 §50 两协议真实 SDK／SDK-R、适用包/外证、F09/F11、F10 新 D2 和发行均未放行。

未变三端 IPC1、旧 SQL／迁移、网络和备份协议不在此代签。历史仍显标题、发表时间、有序作者、第一署名机构或标缺，不用导入时间或打开旧 Run 收费重跑；事实绑 PDF／版本／parse／块／页，坐标不可靠降页级，数值不得拼引文；保人工 notes、分类、元数据与 AI／人工修订分离。备份须一致快照、先固定对象保护 GC、manifest 最后提交、恢复新目录并排密钥；DOI 公网地址、逐跳校验、固定地址和 TLS 与用户内网备份分信任域。按 [ADR003](../../adr/003-development-vs-release-validation.md) → [ADR002](../../adr/002-platform-validation-and-release-builds.md)，开发机随包实证不能免包内 runtime、系统凭据另授权及跨进程读／仅清自建项；干净无 Node Windows 留 V01/V02 独立 VM 和小范围分发。macOS/Debian 原生延期不免实现和独审，签名、三端 Actions Release 属发行阶段，构建不等于实测或发布授权。

## R68 · B09-FIX-2 §120 · 接管 8/10 · `changes_requested`；验收 `needs_evidence / blocked`

**裁决仅归 §120：source `d89e2b0458ff124f19cf2e73c8761a2887fee78c94d97315e8a73df06a36ec7e`，实际 Host build receipt `c8a1736cf2ff142ac8a49f18b80c6a555bb7540a0c9bb35e495c085ddad86aa4`。R67 的五个具名反例均已区分；不能据此通过共享契约。** 原件证实 SQLite 在写中结束事务的首因现在能封存；新 V03 案保留的是失败比较，不是第八份独立业务读回。以下六项是本冻静态控制流或可复算的必要条件，不是六次运行故障，也不表示都由本次六源增量引入。未观察到这些条件造成错写、超支、额外派发或成功准入。

原独立 Orca review 会话按 `msg_0d54b92eed56` 复核[§119/120](../rounds/B09-FIX-2.md#L1189)、[五项限定计划](../../plans/2026-11-27-b09-r67-write-closure-and-feedback-room.md)、[交接](../../../artifacts/B09/B09-FIX-2/20261127T233308Z-r67-bounded/R68-review-handoff.md)及[机器登记](../status.json#L11935)，按 [R29 九项](../../plans/2026-11-20-b09-r29-cross-layer-acceptance.md)分别判定。`msg_bf0ed0d22150` 授的是原实施会话的本轮工作。可见审查元数据 `openai-codex / gpt-6.2-astra / 01a2184a-ec2a-73b2-b0e1-0ea90540ca23`，实施登记 `openai-codex / gpt-6.2-sol / 01a21b1b-1cb3-7449-9240-921744a2e96b`；不是身份认证。与 R58–R67 同一未参与实施、制样、执行或冻结的审查者，不冒称第二名独审。本审只读非敏感代码、原件和字节，未开库、注入故障、运行 Host／测试／verifier／构建，没有构造或重封矛盾整根；下文实测均归原执行者。项目内仅追加此节。

### 仍冲突：给原 fix 的定位与最小判据

**R68-01 · P2 · R29-03｜自然选中后，事务内复读明确拒绝，与投影拒绝不是同一首因归属。** [同事务复读](../../../services/host/src/storage/database.ts#L1312)包括[已存 AI 修订、正文及父链核验](../../../services/host/src/storage/database.ts#L924)。以本冻单笔 `initial`、已结、首报 accepted 但结果确为 partial 的可写路径为例：若 `#persistAnalysis` 返回，但同事务复读未找到应有修订或 `matchesStoredAnalysisRevision` 失败，Host 抛 `INVALID_STORED_ANALYSIS`；事务仍开时，正常 Host 回滚后[原样抛出 StorageError](../../../services/host/src/storage/database.ts#L1431)。[collector](../../../tools/analysis/collect-contract-evaluation.mjs#L493)把此域拒绝映作 `ANALYSIS_RESULT_INVALID`，且 `storageResultRefused=true`。可[写前预检](../../../tools/analysis/w2-failure-evidence.mjs#L803)要么要求投影端 `projectionRefused===true`（此处已经过投影），要么在 storage 端要求 `canProject && canContinueAfterThrow`；单笔没有续笔普通抛错，后者为假。自然 `repair_accepted` 也不是这条抛错回退路径。于是明确的事务内拒绝仍可被 `B09_EVAL_LEDGER_INVALID` 替代，不能封原失败。**最小方向：**用本 operation、实际 writer/复读检查和同一异常绑定域拒绝；已到该入口的自然选中和合法回退都可报原码。只在亲见时记录 Host 回滚；文件仅核可达性，不认任意同码，也不把投影拒绝、源重检、引擎结束或无 Result 当复读拒绝。这不是 §120 真实引擎案：后者在 AI 写语句已经抛错，尚未进入这次复读。

**R68-02 · P2 · R29-03/07｜不可能继续的第 64 条，W2 会拒，普通已知报告却仍可接受。** 两种 producer 都在[同一 `append/processItem`](../../../services/host/src/analysis/validation-report.ts#L1085)因**第 65 次追加**把正在检查的槽列为首个 `unvalidated`。取 [D1 七 claim 原布局](../../../artifacts/B09/B09-FIX-2/20261127T233308Z-r67-bounded/genuine/frontier-v03/evidence/R67-observation.json)前 63 条的分区作对照；若第 64 条位于 `s0.c6` 且为 `V04/numbers`，此槽必是 D1 的 `reported/reported_fact` 且 **numbers 为空**。V04 是最后一个 claim 级检查，再无本槽的失败可追加。恰 64 条而该槽已归 `rejected` 可以；若 `truncated=true` 且首未完成槽仍是 `s0.c6`，则不可以借后面的标签充第 65 条。[W2 的同槽后继](../../../services/host/src/analysis/validation-report.ts#L815)已有这个判据；[已知 ordinary 的快照](../../../services/host/src/analysis/validation-report.ts#L283)只核次数／分区及 claim 互斥，[Result](../../../services/host/src/analysis/result-v2.ts#L648)又仅在 `fixtureLedger` 时调用含后继判定的函数。普通 Result2 的 `initial` partial 可有截断，带源重验保留的是接纳原槽，不能从占位恢复活动槽；[普通成功文件](../../../tools/analysis/verify-contract-evaluation.mjs#L420)另有显式禁截断，并非已观察到它准入。**最小方向：**将非 fatal、已知 producer 的同槽「还能追加」条件放到共用快照；不搬入 W2 的 R01／块总数特例，不改 V1、无 profile 结构快照或未知后缀。保真 V03 活动槽，以及第 64 条在已完成槽、第 65 次来自下一槽的合法情形。

**R68-03 · P2 · R29-06/08｜0/3 的基础 raw 上界已传递，但达到大宽度所必需的书目转义尚未传递到 body。** [0/3 最宽骨架](../../../services/host/src/analysis/context-builder.ts#L395)用六倍 UTF-8 容量覆盖书目，却在[反馈联合上界](../../../services/host/src/analysis/repair-feedback.ts#L505)只从这一 raw 上界减固定的基础 escape 下界。无需旧书目确值：`title + 4 authors + affiliation` 的裁剪容量合计 **1,536 UTF-8 B**。令 `x` 为其中编码成六字节 JSON 转义的**单字节输入**个数。除此之外，每输入字节至多给 2 个内层字节（孤立 surrogate 为 3→6，不是 1→6）；这 `x` 个转义各至少使外层再转义一次。null 分支更小，各自的上界仍足以涵盖它。以[本冻真 0/3 续授](../../../artifacts/B09/B09-FIX-2/20261127T233308Z-r67-bounded/genuine/three-skips-repair/evidence/R67-observation.json)原保护槽宽为对照：最宽固定骨架 `13,527−6×1,536−3×320=3,351`，三个预览合计 ≤960；书目增量 ≤`2×1,536+4x`。反馈其余部分 ≤`889+3,471+6×(160+128)=6,088`。所以全 raw **≤13,471+4x**。若称 `raw/body=18,700/19,500`，必有 `x≥1,308`，外逃逸量却只有 `d=19,500−13−18,700=787`，连书目必需的逃逸都不够。现行 raw ≤19,615；`L−2d/L−3d` 为 17,126／16,339，低于现有两上界至少 18,037／17,408；五种下界亦不能排除，且两请求预留 `2×(19,500+2,048)=43,096` tokens 不超过本案余量。此为**尺寸不相容**，非真实派发。**最小方向：**0/3 形状计算器按同一编码给出基础 raw 与带 escape 的联合上界，再加反馈各部分；保书目自身字符域，不拿块 `2×` 界硬套书目，也不把最终 `true` 旗代替 trial 的 `false`。真 8,194/8,710 B 不受影响。

**R68-04 · P2 · R29-03｜活动槽以 V05 截断时，已走过的 V01 不能再当未知。** [生产顺序](../../../services/host/src/analysis/validation-report.ts#L1115)为 V01 后才查空 evidence 与 reason。第 64 条是首未完成槽的 V05，且该槽此前没有 V01，就已证明原 state/nature 合域、状态文本条件通过；第 65 条的**内容**仍未知。[结构提取](../../../services/host/src/analysis/validation-report.ts#L710)只对 `activeNumber!==null` 或末条 V03 传播 `validClaimDomainSlots`。[包装下界](../../../services/host/src/analysis/repair-feedback.ts#L238)因而允许 V05 活动槽的 state、nature 都是一个字节。沿前三接纳、后三完成拒绝共 63 条、末槽活动的七 claim 布局，仅作原槽尺寸对照：三个接纳文本各 6,609 B（各可在 2,048 码点内），用合法 `reported/model_inference`、无引用但有理由；三完成拒项各 1,250 B。在 `[V05]` 这个本槽前缀，当前最短占 92 B；共 `295+3×112+19,827+3×1,250+92+276=24,576 B`。合法 state 至少 7 B（`unknown` 还须 text=null），nature 至少 13 B；按合法 state/text 分支取小，该槽也**至少 111 B**，整包装 **≥24,595 >24,576**，无需推下一条具体是什么。小尺寸、有 V05 再在同槽触发 V03 的路径可达；若 V01 本来已经出现，则不推合域。**最小方向：**按活动槽实际已经通过的检查推正事实，供所选原稿包装和反馈共用；不要求整个报告遍历完才用该槽的过去，也不把展示占位当作原值。§120 真实第 64 条是 V03，不是这个尺寸对照。

**R68-05 · P2 · R29-03/08｜共同 confidence 受到已绑定 body 的限制，不只受到 raw 的限制。** [求共同余量](../../../services/host/src/analysis/result-v2.ts#L256)只减 `rawBytes`；[文件](../../../tools/analysis/w2-failure-evidence.mjs#L940)随后在宽域仍将 `present` 按一字节数值检查[各尺寸下界](../../../services/host/src/analysis/repair-feedback.ts#L780)。用[本冻 D1 两稿原槽宽](../../../artifacts/B09/B09-FIX-2/20261127T233308Z-r67-bounded/compat/joint-confidence/evidence/R66-observation.json)，令 `g=L−d=2×raw+13−body`。按同一候选树，无可选项时基础、反馈外壳和首稿对 `g` 的下界分别为 **3,045、619、24,222**，合 **27,886**；` ,"confidence":`（不含前导空格）的内层宽 14、有两次外逃逸，故键连标点的 `g=12`，数值拼写的每个字节再加 1。对照 `28,340/28,794` 给 `d=441`、**`g=27,899`**，留给数值至多 **1 B**。raw 单看则从无项下界 28,322 留 18 B、去键还余 4 B；两稿 ingress 亦未排除 `0.1`，现会走 `available>3 → present`。按 present 算现有 g 界恰等号；其余 raw/body/联合界也未排它，预留 `2×(28,794+2,048)=61,684` tokens 低于首笔后 65,436。但 `0.1` 需 3 B、全 `g` 至少 27,901；只可能缺项、0 或 1 的小域不能匹配此值的次稿摘要。**最小方向：**在已证保护成立、次稿选中且原槽齐的同 Run 内，把从原 body 与 raw 求得的 `g` 余量也纳入同一数值拼写长度的上界，再正算已有小域。无测量／未选／fatal 不传值，不枚举宽域，不从 `present` 猜具体数。真 28,645/29,087 B、实值 1 与文件仅能证 `present` 仍相容。

**R68-06 · P2 · R29-03｜回滚本身若再抛错，会越过原首错，而不是仅使清理结果未知。** [writer 写后活动检查](../../../services/host/src/storage/database.ts#L1294)可在提交前以已定 `StorageError('ANALYSIS_TIMEOUT')` 退出；[外层 catch](../../../services/host/src/storage/database.ts#L1431)在保留或包装该异常**之前**同步 `exec('ROLLBACK')`，没有独立的清理错误处理。若此时事务尚活动而清理又报原生 I/O 错，逃到 collector 的是清理错；[操作码归一](../../../services/host/src/analysis/attempt-ledger.ts#L325)对不识别的原生码回落 `ANALYSIS_MODEL_FAILED`。正常已结、已选中、没有内层模型失败的账不支持这个首因，不能如实封原超时。[本冻 Host 回滚](../../../artifacts/B09/B09-FIX-2/20261127T233308Z-r67-bounded/compat/initial-rollback/evidence/R65-observation.json)是清理成功；`ended_during_write` 案根本不需 Host 清理，两者都不是这个双错。**最小方向：**在事务边界先留原操作异常，清理另捕获、只记录能证明的结果；有实际成功回滚才给 `rolled_back`。清理失败不虚称 0/0、不继续使用状态未明的事务、不改首因或财务账；无源读端不替数据库证明最终状态。此处没有实测清理失败或库损坏。

### 冻结身份、原执行账与分母

- `main`、HEAD `419323634caa5a0141882bf9567b378fd05209ee`，比本地 `origin/main` 领先 1／落后 0，index 空；既有 dirty 树保留。29 项 tracked，排敏、禁 ext-diff/textconv 的 `git diff HEAD --binary` **1,734,895 B／`115fc772edd19797827fb2bf2c8fcb9ba35fea8d0fa7d6596e58839366514e7e`**；排三登记文档 `2f13e540416258969f939179e8e4694d1313ffdf40c358fe8c1b68347cbdfe91`，`diff --check` 干净。审前 372 未跟踪／371 非敏感原字节有序映射 `609e6aaeaccf92cd9bb22369bdc74444225b9a6b4da685115023a1ea9cd83570`，排本报告 `9a06fd971546cc4032b137e8dc154aba3c10f5879e630289dc3e6bbfe6b7c8a0`；不读、不散列敏感排除项。相对入场只新增 §119 计划，六个既有未跟踪源和两轮次文档改变，另有 tracked status 登记；不是把全部未跟踪或整个 HEAD diff 算作本轮源码。
- [入场](../../../artifacts/B09/B09-FIX-2/20261127T233308Z-r67-bounded/entry.json) `48875603766c5ff465aec830444a54422b5fe71c288ec38b608ed034a50ce7a6`；[冻版](../../../artifacts/B09/B09-FIX-2/20261127T233308Z-r67-bounded/source-freeze.json) `cbaab70a8d585f08bafee6aebf707db6c70067f3486826aaad45b301003d840d`。六个物理源前像分别与 §118 源清单核对；从前像重建的 [R67-W2-source.diff](../../../artifacts/B09/B09-FIX-2/20261127T233308Z-r67-bounded/R67-W2-source.diff) 逐字节相同，**18,957 B／`075a64c2892fa09b278d872a0c0940bbabb84fda0a302b759721e8c84876e638`**。仅 `services/host/src/analysis/{context-builder,repair-feedback,result-v2,validation-report}.ts`、`services/host/src/storage/database.ts`、`tools/analysis/w2-failure-evidence.mjs`。另三行政前像对上 §118 登记，不混入补丁。计划 `f829a6b781dab3b0a891faa7a97a55473808bdd909fe3978da88e59acd223c91`。从实际源目录及 `services/host/dist/build-manifest.json` 核 **298 源／1,655 编译输入／160 输出**；不是用 handoff 代收据。包内 Node `v24.22.2`／`1c331340fa6cac5e4294725959070a143fa0507195a78ad77eed7943f719aac9`、npm `11.6.2`，exe/CLI 实字节相符。
- [逐命令索引](../../../artifacts/B09/B09-FIX-2/20261127T233308Z-r67-bounded/validation-summary.json) `c2a7745b52301b233760ada48be9c1178b08c5db31a8db78fbf59e0967f0af5c`，**662** 项；[最终登记](../../../artifacts/B09/B09-FIX-2/20261127T233308Z-r67-bounded/post-registration.json) `eae5c443e4e1439126570c8602d772b18dc7e196c03a65e43f01ee2e49a69332`，**663** 项（多绑摘要本身）。十个旧登记 §101/102/104/106/108/110/112/114/116/118 的 **70/662/560/496/629/637/633/627/742/698** 项逐文件相合。追加前 R1–R67 **1,389,247 B／4,824 行／`16fdbee056d92d180f216f27937f9288276d8c515d1b71894b9386790aff3486`**；内含 R1–R66 **1,357,556 B／`3dd8f71caf312283cece2841577517694979ad5e3b2f55de57de232a5cd9a02b`**。
- 实存 **49** 对 `pre.json → command.json`；核 argv、原脚本、原日志、前后 source/build、计数、时间、退出和 24 组选择到各自产读。44 条具名 Node 测试命令、17 个脚本路径；harness `8784bafeee915cfb219ea4d9402b186f1f80ffac9598ffd5748ef08f28a3824b` 是原 `run.py`。适用前置 30 s、每测 35 s、每案 170 s，未提限；不是要求整个可复现构建在 30 s 内。
  1. **§118 身份两条 exit 1。** [四定点](../../../artifacts/B09/B09-FIX-2/20261127T233308Z-r67-bounded/red/stdout.log) 4/0/4 分别命中 R67-02～05，是隔离报告／宽度断言。[写中结束首错](../../../artifacts/B09/B09-FIX-2/20261127T233308Z-r67-bounded/red-engine/evidence/R67-observation.json) 1/0/1：SQLite 主码 19、同事务已见 Run、writer 抛错时已退出，Host COMMIT/ROLLBACK 都是 0，两个独读进程 34276/64016 见 0/0；原 `STORAGE_TRANSACTION_FAILED` 被 `B09_EVAL_LEDGER_INVALID` 掩盖，`phase=null`、未写完成根。**仅后者是此次入场实际本地失败证据丢失**，不等于错写或消费。
  2. **准备三条 exit 0，不是冻后业务通过。** 六源 format-write `b48df716d1ab…→d89e2b0458ff…` 而收据仍旧；type 前后最终源／旧收据；[双构建日志](../../../artifacts/B09/B09-FIX-2/20261127T233308Z-r67-bounded/local/build/stdout.log) `Host build repeated with identical input/output hashes` 后才换最终收据。
  3. **23:43:49.639 UTC 冻结后 44 条前后同身份、全零，无业务或隔离复试。** R29-01/02 十组优先：12 命令、15 生产／时钟诊断测试＋2 原文件独读，23:44:00.155 至 23:47:19.564；其余最早 23:47:24.714。余 32 条＝[四定点 4/4](../../../artifacts/B09/B09-FIX-2/20261127T233308Z-r67-bounded/green/command.json)＋三重点各产/读六条＋[补充 8/8](../../../artifacts/B09/B09-FIX-2/20261127T233308Z-r67-bounded/unit/command.json)＋十一兼容各产/读二十二条＋[邻接八文件 409/409](../../../artifacts/B09/B09-FIX-2/20261127T233308Z-r67-bounded/local/adjacent/vitest.json)及[六源格式](../../../artifacts/B09/B09-FIX-2/20261127T233308Z-r67-bounded/local/format/pre.json)。真实引擎断言就在重点 producer 内，不另加一条。具名测试无零用例／skip／todo／取消冒绿。
- **21 个完成失败根／275 绑定**＝优先 7/70＋重点 3/43＋兼容 11/162；另 **8 时钟诊断／32 绑定**，不是根。按每个原根清单、账、逐笔原报告和规范摘要核 `attemptId`、`candidateDigest`、选择与结局：**13 accepted／9 partial／1 fatal**；fatal 是 [`fatal-protected`](../../../artifacts/B09/B09-FIX-2/20261127T233308Z-r67-bounded/compat/fatal-protected/evidence/R55-observation.json) 的已结次笔 R01，账的 candidate 为 `rejected`，非 G02/G03。8 份 Result＝**6 partial**（3 `initial`、2 `repair_accepted`、1 `fallback_previous`）＋**2 completed**（均 `repair_accepted`）。有独立业务读库及同冻历史的 **7** 份：`three-skips-repair`、`candidate-at-cap`、`overview-c01-repair`、`three-skips` 各 1 Run/7 AI；`joint-confidence`、`n05-repair`、`no-heading-match` 各 1/1。逐份核同库身份、独立子进程前后态、净增、AI 正文及父链、note/paper、integrity/FK、比较与 `historyMatches=true`；存库紧凑字节摘要和含末尾 LF 的 Result 文件摘要分核。另有 **16** 次另进程原文件读＝2＋3＋11，都是 `B09_EVAL_CASE_INCOMPLETE`、`failureReadable=true`、`contractAdmission=false`、`providerLiveAdmission=false`，小计与预留对上各自原账。七份业务读库、三个存储故障的独立零行观察、十六次文件读不能相加当成功数。
- **不回写 §118。** [旧 52 条](../../../artifacts/B09/B09-FIX-2/20261127T222435Z-r66-bounded/validation-summary.json)仍是三条旧非零、三条准备零、冻后 45 零＋1 比较观察非零；其 -06 理由宽度首错、旧 BEGIN 失证、[原 `activity-frontier`](../../../artifacts/B09/B09-FIX-2/20261127T222435Z-r66-bounded/genuine/activity-frontier/original-file-only.json) 的 producer exit 1、未改原根 `8295a3ce868f467e23afa1cba76cbadd6b3d7d9c24a448cb13d893087ab5172f` 及其独读仍归旧冻。本冻 V03 是另案、新执行，对**真实比较失败**的观察符合预期而 producer exit 0；既没重跑旧案，也没改三项分类比较。不以本冻绿断言洗旧首错或替 §101 至 §118 的任何旧证据重签。

### R67 五项具名修订的复核范围

| 项 | §120 中成立的区分 | 证据的边界 |
|---|---|---|
| 01 事务 | [原生写中结束观察](../../../artifacts/B09/B09-FIX-2/20261127T233308Z-r67-bounded/genuine/initial-engine-end/evidence/R67-observation.json)及[执行脚本](../../../artifacts/B09/B09-FIX-2/20261127T233308Z-r67-bounded/engine.test.mjs)：BEGIN 成功一次、同 operation 的 writer 一次；只有 AI INSERT 已见同事务 Run 才触发 SQLite 结束事务。`ERR_SQLITE_ERROR` primary 19，writer 原错时 `isTransaction=false`，Host COMMIT/ROLLBACK 均 0。DB 对已进入的 `#persistAnalysis` 记录原错，外层比同一对象、operation 和提交未尝试；同码新错、错 operation 和原生未映射对象均不给 `ended_during_write`。独读 29024/52576 对同一物理库，前后 Run/AI 0/0，sections/cards、note/paper 不变，integrity ok、FK 0。首报 accepted 未截 `[7,7,false]`，保已结 2 请求／1 工具／100 tokens／$0.0001，零预留；11 绑定根 `9c0c5db74e7f4a0597a075a28e430f0e958cf9d6abe0b098412e41969bbeae48`，无 Result/比较/业务读回。 | [文件独读](../../../artifacts/B09/B09-FIX-2/20261127T233308Z-r67-bounded/genuine/initial-engine-end/evidence/r53-regression-file-observation.json)只证原 `STORAGE_TRANSACTION_FAILED` 可读、不准入，不能从文件反推回滚机制。另案 [BEGIN 持锁](../../../artifacts/B09/B09-FIX-2/20261127T233308Z-r67-bounded/compat/initial-begin-busy/evidence/R66-observation.json)：主码 5，action 0、Host 回滚 0、`begin_failed`、51584/50320 独读 0/0；[Host 真回滚](../../../artifacts/B09/B09-FIX-2/20261127T233308Z-r67-bounded/compat/initial-rollback/evidence/R65-observation.json)：Run 后 AI 失败、Host 回滚 1、1956/43800 独读 0/0；[真提交](../../../artifacts/B09/B09-FIX-2/20261127T233308Z-r67-bounded/compat/candidate-at-cap/evidence/R64-observation.json)：包装恰 24,576，1/7、有历史。四种事情不能互证。 |
| 02 已知报告 | [同一 claim 的普通与 W2 快照](../../../services/host/src/analysis/validation-report.ts#L520)已共用 normalize 后的规则。空证且理由空导致 V05，所有已遍历 number 只能从 n0 连续 N01 早返；[具名对照](../../../artifacts/B09/B09-FIX-2/20261127T233308Z-r67-bounded/predicates.test.mjs#L52)保留 V05→N01@n0、N01@n1，拒 N03 和跳过 n0。 | T=1 的额外块基数反证另走有 T 入口；不要求无 profile 的形状快照知道 producer；ordinary 无 C02，不排真实重复 V02，不把尚未遍历的后缀补全。 |
| 03 0/3 上界 | 最宽短 trial ≤13,908 B；去掉试加项 60 B、短正文容量 320 B、旗标相差 1 B，最终基础 **≤13,527**。同冻已绑原槽使反馈 raw **≤19,615**，拒原 `20,000/21,000`。[派生续授](../../../artifacts/B09/B09-FIX-2/20261127T233308Z-r67-bounded/genuine/three-skips-repair/evidence/R67-observation.json)三正文 16,400/16,412/16,424 B，三预览各 160 B，基础 3,830，实际反馈 **8,194/8,710 B**，`repair_accepted` 为 partial、实写 1/7。 | [未续授的三跳过](../../../artifacts/B09/B09-FIX-2/20261127T233308Z-r67-bounded/compat/three-skips/evidence/R66-observation.json)与[真实 7/7 overview 修复](../../../artifacts/B09/B09-FIX-2/20261127T233308Z-r67-bounded/compat/overview-c01-repair/evidence/R61-observation.json)各按其源。前者及新 0/3 均非原生完整截断矩阵；无源没有旧书目原值。 |
| 04 活动 V03 | [真实首报与失败比较](../../../artifacts/B09/B09-FIX-2/20261127T233308Z-r67-bounded/genuine/frontier-v03/evidence/R67-observation.json)：第 64 条 `s0.c6/V03`，未遍历完 `s0.c6/l0/l1/l2`；V03 排除 V04，同槽必须还有 number，最少一项但不能猜值、引用或第 65 条具体码。以原宽度作界 `24,550+99≥24,649`，恰 64 未截对照不这样推。真案 `[2,7,false]`、3,408 B、`initial` partial、无反馈。 | `comparison.passed=false`：缺 `EXPECTED_CLASSIFICATION_VENUETYPE`、`EXPECTED_CLASSIFICATION_ARTICLEFORM`、`EXPECTED_CLASSIFICATION_RESEARCHTYPES`，`readbackRef=null`、步骤 `prior_stage_failed`。[原文件独读](../../../artifacts/B09/B09-FIX-2/20261127T233308Z-r67-bounded/genuine/frontier-v03/evidence/r53-regression-file-observation.json)成立，不作业务库净增、独立历史或比较通过。 |
| 05 共同 confidence | [联合判据](../../../services/host/src/analysis/result-v2.ts#L253)、[隔离正反对照](../../../artifacts/B09/B09-FIX-2/20261127T233308Z-r67-bounded/predicates.test.mjs#L72)：次稿无项原包装 24,238、首稿无项下界 24,461；raw 28,337 减基础 3,200、外壳 675、首稿内对象 24,447，只余 15 B。缺项/0/1 可，`0.1` 至少要 28,339；同一受保护值和有限摘要已约束，不跨 Run 或让 fatal／回退代选中次稿。 | [真实 joint-confidence](../../../artifacts/B09/B09-FIX-2/20261127T233308Z-r67-bounded/compat/joint-confidence/evidence/R66-observation.json)：两包装 24,576/24,253，首报 partial、次报 accepted、实值 1、实际反馈 **28,645/29,087 B**，`repair_accepted` partial、实写 1/1。无源宽域只证 `present`，不据此反推值或退款。 |

### R29 九项裁决（仅 §120）

| 项 | 判定 | 同冻依据／余缺 |
|---|---|---|
| R29-01 | **符合（具名）。** | [首笔等号](../../../artifacts/B09/B09-FIX-2/20261127T233308Z-r67-bounded/priority/uninvoked-equality/case.json)一授零调 `ANALYSIS_TIMEOUT`，整额 4 请求／16 工具／65,536 tokens／$0.1；[续笔取消](../../../artifacts/B09/B09-FIX-2/20261127T233308Z-r67-bounded/priority/uninvoked-cancelled/case.json)两授一调 `ANALYSIS_CANCELLED`，保首笔已知 2／1／100／$0.0001、未结整额 2／15／65,436／$0.0999。无 Run/AI，分别独读原文件；授权前与已授未调、时钟诊断与业务根不混。 |
| R29-02 | **符合（具名）。** | 首笔 `n/h=1/2` 不因稀疏单独拒结，`1/3` 拒结；被拒的乱序正高位仍是反证。[续笔跨窗 2/32](../../../artifacts/B09/B09-FIX-2/20261127T233308Z-r67-bounded/priority/whole-window/evidence/second-cross-window/paired-observation.json)拒该笔，前笔小计与次笔整额预留均保留、0/0。见证不是发票。 |
| R29-03 | **具名事务阶段符合；仍冲突，亦缺证。** | BEGIN 锁拒、Host 成功回滚、SQLite 写中结束、真提交各有独立归属。R68-01/02/04/05/06；[源变](../../../artifacts/B09/B09-FIX-2/20261127T233308Z-r67-bounded/compat/initial-source-changed/evidence/R55-observation.json)／[删除](../../../artifacts/B09/B09-FIX-2/20261127T233308Z-r67-bounded/compat/initial-source-deleted/evidence/R55-observation.json)都在 Service 重检、writer 为 0；R01、普通网络尾错回退、活动槽比较另列。本冻首／续 G02/G03 与其余通知、事务首因配对未齐。 |
| R29-04 | **缺证。** | 合法未通知尾错与若干完整收据，不是通知当刻缺终态／`usage=null` 后断流／完整通知／未通知合法前缀全配对；财务、协议、网络尾因各自保留。 |
| R29-05 | **具名符合；全组缺证。** | 绑定小计与带 cap 的整额预留分开；存储拒绝、引擎结束、比较失败不退款。无 cap/null、缺价、已结零及各维内部矛盾负例未齐，不将 unknown 补零。 |
| R29-06 | **具名 0/3 符合；仍冲突、缺证。** | 原 0/3 的最终 raw 与 trial 已分开；R68-03。仍缺原生完整 parse/context 截断配对。发布查当次实际 context／配置；历史查所绑定 parse/块及保存字段，不用今日 metadata/model 证明旧提示、选择或 cache key。 |
| R29-07 | **具名 V05/N01 符合；仍冲突、缺证。** | R68-02 是已知 ordinary 截断可达性，不是把 W2 C02 强加普通。`candidate-at-cap` 保有理由的无引用模型标签；改人工头前后旧 Run、重跑、继承与人工来源保留的完整生命周期未齐。 |
| R29-08 | **具名续授符合；仍冲突、缺证。** | 四个真实本地 `repair_accepted`：N05 **5,628/6,008** 与 overview **9,474/10,088** 为 completed；0/3 **8,194/8,710** 与 joint-confidence **28,645/29,087** 为 partial。`no-heading-match` 是 `fallback_previous`，不是第五个修复选中。R68-03/05；完整不足预算矩阵仍缺，事后低消费不能证明事前可授。 |
| R29-N1 | **缺证。** | 未见二笔政策、可修单笔 partial 实际发布、恰余一请求且保留真实未续原因的同冻原件。单笔上限、不可修、已发次笔、事务失败或报告只保前缀均不能替代。 |

**下一步仅登记，不是执行授权。** 原 Orca Pi 实施会话把 R68 `changes_requested` **仅登记到 §120**；先就上述六项分别写明合法／应拒／缺证、适用入口与最小修订，保原限、真实归属、错误优先级和可读失败，不重封矛盾件。R67 只归 §118、R66 七原例及 §117 P3 均不重开。8/10 已消费；本回执不授权 9/10、代修、复现或扩证。维持 FIX-2 `review`、B09 `blocked / needs_evidence`、[R30 产品停线](#L2641)、[R42 设计停线](#L3246)、F06 不扩面。[本冻强制验证记录](../../../artifacts/B09/B09-FIX-2/20261127T233308Z-r67-bounded/current-mandatory-status.json)：W1 零探针、整文件 `not_run`；正式全源和严格 A 的 B01–B09 九叶 `not_run`，计数／退出 null、0 正式工件，六源均属各叶声明源。三 Gate `not_started`；完整 W2/M1/S1–S7、成功准入、FIX-1 §50 双协议真实 SDK／SDK-R、适用包与外证、F09/F11、F10 新 D2 和发行未放行。

三端 IPC1、旧 SQL／迁移、网络与备份协议无本轮差异，不代签。历史保标题、发表时间、有序作者、第一署名机构或标缺，不用导入时间、不触发重分析；事实绑定 PDF/版本/parse/块/页，坐标不可靠降页级，不拼数字引文。AI 与人工修订分开，不覆盖 notes、人工分类和元数据。备份仍须一致快照、固定对象保护 GC、最后提交 manifest、恢复新目录排密钥；DOI 逐跳核公网、固定已验地址及 TLS，与用户内网备份分域。按 [ADR003](../../adr/003-development-vs-release-validation.md) → [ADR002](../../adr/002-platform-validation-and-release-builds.md)，开发期 Windows 随包实证不免包内 runtime、系统凭据另授权／跨进程读／仅清自建项；干净无 Node Windows 留 V01/V02 独立 VM＋小范围分发。macOS/Debian 原生延期不免实现和独审，签名与三端 Actions Release 属发行阶段，构建不是实测或发布授权。

## R69 · B09-FIX-2 §122 · 接管 9/10 · `changes_requested`；验收 `needs_evidence / blocked`

**本裁决只归 §122：source `8bbc75cb2206caf9713dccb72b0bb05c4d58dbbfff61f3aa179ff484e30c0250`，实际 Host build receipt `c8e923755b00d53aaccf7e511765c8d73883f3c0dcb96ca3b7932e8fd76c9ee8`。** R68 的六个具名反例均已区分。最重要的进展是：事务内复读的域拒绝可以原样出库并封存；写后超时也不再被第二个清理错误覆盖。**剩余阻断之一是：若第一错是原生写错误而非这个超时，未确认的清理仍可能使失败根写不出来。** 以下发现均为静态控制流或尺寸必要条件，不是五次新运行失败；未见它们导致错写、超支、额外派发或成功准入。

原独立 Orca review 会话按 `msg_728cef7eee60` 核对[§121 登记及 §122 冻版](../rounds/B09-FIX-2.md#L1201)、[本次六项限定计划](../../plans/2026-11-28-b09-r68-reread-cleanup-and-wire-bounds.md)、[交接](../../../artifacts/B09/B09-FIX-2/20261128T003444Z-r68-bounded/R69-review-handoff.md)、[机器登记](../status.json#L11943)及 [R29 验收表](../../plans/2026-11-20-b09-r29-cross-layer-acceptance.md)。`msg_baabecbfe411` 授权的是原实施会话；[R68](#L4826) `changes_requested` 已仅登记至 §120，R67 五原例不重开。可见审查元数据 `openai-codex / gpt-6.2-astra / 01a2184a-ec2a-73b2-b0e1-0ea90540ca23`，实施登记 `openai-codex / gpt-6.2-sol / 01a21b1b-1cb3-7449-9240-921744a2e96b`，不作身份认证。与 R58–R68 同一未参与实施、制样、运行和冻结的审查者，不冒称第二名独审。本审只读源码、原件、日志和非敏感字节，复算摘要与尺寸；未开库、注入故障、运行 Host／测试／verifier／构建或调用模型。下文执行结果均属原实施会话。项目内唯一写入为追加本节。

### 给原 fix 的定位、影响和最小修订

**R69-01 · P2 · R29-03｜原生写错误与未确认清理同时发生时，写端仍缺一条保留首因的路径。** 在[同 operation 的 writer](../../../services/host/src/storage/database.ts#L1328)已进入、提交尚未尝试时，原生语句错误可以让事务保持活动。[事务 catch](../../../services/host/src/storage/database.ts#L1476)正确地先定 `STORAGE_TRANSACTION_FAILED`；若显式清理未确认，它隔离句柄并记 `cleanup='unconfirmed'`。可是 `began=true`、出错时事务仍活动、`cleanup!=='rolled_back'`，故[三个阶段](../../../services/host/src/storage/database.ts#L1503)全不成立，`phase=null`。[collector](../../../tools/analysis/collect-contract-evaluation.mjs#L498)取 phase 和域拒绝，不取这一写错误的独立归属；[写前预检](../../../tools/analysis/w2-failure-evidence.mjs#L829)只认三个非空阶段。对已结、可自然选中、尚未发布的账，原存储首因于是可再被 `B09_EVAL_LEDGER_INVALID` 覆盖。**最小修订：**将“本 operation、实际 writer、提交前的同一原生错误”与“清理完成／未确认”分开绑定；能证前者时允许沿原存储码封失败，不必声称回滚成功。拒仅同码、错 operation 或提交结果未明被冒称写失败；文件端只核阶段相容，不由零行或无 Result 推机制。本冻的[原生语句错＋清理成功](../../../artifacts/B09/B09-FIX-2/20261128T003444Z-r68-bounded/compat/initial-rollback/evidence/R65-observation.json)和[原超时＋清理未确认](../../../artifacts/B09/B09-FIX-2/20261128T003444Z-r68-bounded/genuine/initial-cleanup-refused/evidence/R68-observation.json)是**两份不同原件**，不是这个组合的实测。

**R69-02 · P2 · R29-03｜句柄被隔离后，已悬停的书目游标仍会先取下一行，才检查句柄。** [库守卫](../../../services/host/src/storage/database.ts#L304)可以拒绝新业务入口，包括本冻实测的 `integrityCheck()`。但在[公开书目迭代器](../../../services/host/src/storage/database.ts#L712)中，`for (const row of rows)` 按语言语义先调用底层迭代器的 `next()`，然后才执行循环体内的 `#open()`。若该游标在隔离前已 `yield`，恢复时仍会尝试推进同一连接上的 SQLite 语句；遇到末尾甚至不进守卫。这里**没有证据表明隔离后向上层交付了行**，也不是第二次写入；问题是“不得再使用清理未明的连接做业务”尚未覆盖已发出的读游标。**最小修订：**把检查移到每一次底层 `next()` 之前（包括暂停后首次恢复），保留提前终止时的游标释放和 `close()`，不要再以业务读验证清理结果。合法的未隔离遍历顺序和历史字段不变。

**R69-03 · P2 · R29-03｜非 D1 活动 claim 的 V05 还排除了“无 number、非 not_reported”的短分支。** [producer](../../../services/host/src/analysis/validation-report.ts#L1137)已确认 V05 意味着空 evidence；[同槽截断](../../../services/host/src/analysis/validation-report.ts#L865)意味着本槽确实又试图追加，而非借后面的标签触帽。若第 64 条为活动槽的 V05、本槽无先前 V01，§122 正确传了合域事实；但[原槽包装下界](../../../services/host/src/analysis/repair-feedback.ts#L239)仍可按 `unknown`、空 numbers、`text=null` 取最小值。对 D0 等**非 D1** 槽，空 evidence 不会有 V02，亦不可能有 D1 专属的 V04；因此必须是 `not_reported` 或至少有一个 number。已通过 V01 的 `unknown` 不允许非空 numbers。无需猜下一条是什么，更不需恢复未遍历槽。照本冻七 claim 的原槽尺寸作静态对照，D0 与 D1 的 kind 等宽：当前可计 111 B，而上述两个可行分支中较短者也至少 **115 B**。按其余槽固定宽度，`295 + 3×112 + 19,808 + 3×1,250 + 111 + 276 = 24,576`；必要包装则 **≥24,580 B**。**最小修订：**在已知 section kind、活动同槽、V05 和 V01 通过时，将这项析取约束传给同一候选树的下界；不能一律要求 number，更不能将非 D1 条件套给 D1、恰 64 未截或下一槽才触帽者。[本冻真 V05](../../../artifacts/B09/B09-FIX-2/20261128T003444Z-r68-bounded/genuine/frontier-v05/evidence/R68-observation.json)是 D1，仍是合法的失败比较，不是上述尺寸反例，也不是续授。

**R69-04 · P2 · R29-06/08｜0/3 预览的 raw 容量仍被当作它对 `L−4d` 的容量。** `L` 为提示 UTF-8 宽，`d=body−13−L`。本冻已处理书目转义；[同一 `finalSkeleton`](../../../services/host/src/analysis/context-builder.ts#L415)却向两个指标都计 `3×320` 的预览内容。对经过 160 B 裁剪的[库内块文本](../../../packages/contracts/schema/evidence-block.schema.json#L68)，预览**内容**每个输入 UTF-8 字节对 `L−4d` 的贡献至多 1 B：普通字节不扩张，引号／反斜杠和允许的短控制转义都会再次转义，孤立 surrogate 的 3→6 B 拼写也至少有一个外转义，`6−4≤3`。这不是给书目另设块字符域，亦不把字符串的引号计算两次。故保留其它各项原上界不动，三个预览合计至多 **480** 而非 960；最终基础的联合上界由 7,383 至少可降到 **6,903**。沿[真 0/3 保护槽](../../../artifacts/B09/B09-FIX-2/20261128T003444Z-r68-bounded/compat/three-skips-repair/evidence/R67-observation.json)，反馈外壳及首稿的 `L−4d` 上界为 `529+3,239=3,768`，全提示应 **≤10,671**，而[现检查](../../../services/host/src/analysis/repair-feedback.ts#L822)给到 11,151。仅作标量对照，`L=18,700` 时前者已要求 `body≥20,721`；`body=20,613` 对应 `L−4d=11,100`，现有 raw、其它联合界、下界和 45,322 tokens 双请求预留未排除这一差异。**最小修订：**在零选且完整索引的同一编码中，预览内容分别用 raw 与带转义的上界，再与书目及固定外壳相加；保既有 short trial 的 `false`、最终 `true` 及真实 `8,194/8,710`。不存私有提示，不以今日书目倒推旧输入。

**R69-05 · P2 · R29-03/08｜共同 confidence 的成员长度还必须装得下同一请求体的最小宽度。** [成员余量](../../../services/host/src/analysis/repair-feedback.ts#L766)已用 raw 和 `g=2L+13−body`，但未用同一次 `fixtureRepairPromptFloors` 已经算出的 `bodyBytes` 和 `rawPlusBodyBytes` 下界。[有限摘要检查](../../../services/host/src/analysis/result-v2.ts#L256)若因余量较宽返回 `present`，[文件](../../../tools/analysis/w2-failure-evidence.mjs#L955)对这两个下界只按 1 B 数值复验。沿[同冻 D1 两稿及保护槽](../../../artifacts/B09/B09-FIX-2/20261128T003444Z-r68-bounded/compat/joint-confidence/evidence/R66-observation.json)，无该成员时基础、反馈外壳、首稿的内层 `Lmin=3,200+675+24,447=28,322`，请求串内容宽下界 `Cmin=3,355+731+24,666=28,752`，含信封即 **28,765 B**。可选键连标点的 raw 为 14、有两次外转义；`n` 字节 JSON 数值不转义，故 body 至少再增 **`16+n`**，raw＋body 至少再增 **`30+2n`**。在标量对照 `28,340/28,782`，raw 留给数值 4 B，`g=27,911` 亦未收窄到小域；但 body 只允许 `n≤28,782−28,765−16=1`。1 B 的 `present` 能过此宽度，不代表 `0.1` 的摘要可以，后者至少需 body 28,784 B。其双请求预留 61,660 tokens 低于首笔后 65,436，不会替代编码检查。**最小修订：**先单独保留可行的缺项分支，对存在分支用同次两稿 ingress 及已计算的 raw、body、raw＋body、g 余量相交，再正算原定有限域摘要。不要扩大枚举、跨 Run 传值或从 `present` 猜确值；真 `28,645/29,087` 和未选／缺证分支保留原语义。这与 R68-05 使用 body **上侧**约束 g 的具名反例不同。

### 冻版、原命令与绑定

- **实物身份。** `main`，HEAD `419323634caa5a0141882bf9567b378fd05209ee`，相对本地 `origin/main` 领先 1／落后 0，index 空，保留原 dirty 树。29 项 tracked，排敏且禁 ext-diff/textconv 的实际 `git diff HEAD --binary` 为 **1,739,409 B／`980676a207125e0f7d9722e59bb8719a78708829887c5f604a132808a121465d`**；排三登记文档 `2f13e540416258969f939179e8e4694d1313ffdf40c358fe8c1b68347cbdfe91`，`diff --check` 干净。审前 373 未跟踪／372 非敏感原字节映射 `15d33b46428d4f141a09b40f7091b1aaea087f4d2bec8e542fb078016e92f536`，排本报告 `0ca2a3d368b80cf1651ea0b500f7a85db17b8296a3c83cac7bbea6daec1b9083`；未读或散列敏感排除项。相对入场仅新增 §121 计划，改变七个既有未跟踪源、两轮次文档及 tracked status 登记，不把全 dirty 树算成本轮补丁。
- **由前像重建，不以交接代源码。** [入场](../../../artifacts/B09/B09-FIX-2/20261128T003444Z-r68-bounded/entry.json) `95a36fbe521b1f8ec0955cf85a5f2654af60d5aa9ebf2094c2ac2f743bd4f3c4`，[冻版](../../../artifacts/B09/B09-FIX-2/20261128T003444Z-r68-bounded/source-freeze.json) `04545a8ca5f18b5822ce2daabb90787ee0133c4022b9443bd8f59ecb68277f9c`。七个物理源前像重建的 [R68-W2-source.diff](../../../artifacts/B09/B09-FIX-2/20261128T003444Z-r68-bounded/R68-W2-source.diff) 逐字节相同：**26,024 B／`8482e3e77021774febf08d2a32945d743bdc8a39f6f35c6dae079a91b0a9cb7e`**。仅 `services/host/src/analysis/{context-builder,repair-feedback,result-v2,validation-report}.ts`、`services/host/src/storage/database.ts`、`tools/analysis/{collect-contract-evaluation,w2-failure-evidence}.mjs`；三行政前像另与 §120 登记核合。计划摘要 `91793b5f28b6c59f8a6475eac5d392ad15c742b172120165e11d515733fe66f8`。现场核 **298 源／1,655 编译输入／160 输出**及 `services/host/dist/build-manifest.json` 原字节。包内 Node `v24.22.2`／`1c331340fa6cac5e4294725959070a143fa0507195a78ad77eed7943f719aac9`、npm `11.6.2` 的 exe／CLI 与入场版本记录相合。
- **索引与前缀。** [逐命令摘要](../../../artifacts/B09/B09-FIX-2/20261128T003444Z-r68-bounded/validation-summary.json) `2b9482269788ca017a4ff342d61df6689561c02d2eae2acebff37352d46fcaf5` 的 **727** 项、[最终登记](../../../artifacts/B09/B09-FIX-2/20261128T003444Z-r68-bounded/post-registration.json) `0650cba36d97bfed0f891e9f51020051c27adac791dd42c774a1b6bf27cb263a` 的 **728** 项均对原字节，后者多绑摘要本身。§101/102/104/106/108/110/112/114/116/118/120 十一旧登记分别 **70/662/560/496/629/637/633/627/742/698/663** 项，仍相合。追加前 R1–R68 **1,418,834 B／4,884 行／`4afa1b630aecf191ddbc21bd2891e9ac7751ba523d5f5375132e0eaace4b3ad8`**，含未变 R1–R67 **1,389,247 B／`16fdbee056d92d180f216f27937f9288276d8c515d1b71894b9386790aff3486`**。
- **54 对 `pre.json → command.json`** 已按实存 argv、脚本、原日志、前后 source/build、退出、计数和时间核对，26 组选择各连自产、适用的独读和实物。全账 **49 条具名 Node 测试命令／19 个脚本路径**；不是“49 条冻后测试”。`pre.harnessSha256=8784bafeee915cfb219ea4d9402b186f1f80ffac9598ffd5748ef08f28a3824b` 指原 `run.py`。适用前置 30 s、每测 35 s、每案 170 s 均未放宽；不是要求整个双构建在 30 s 内。

| 身份 | 实际命令与首错 |
|---|---|
| §120 原冻，3 条 exit 1 | [02–05 四隔离定点](../../../artifacts/B09/B09-FIX-2/20261128T003444Z-r68-bounded/red/stdout.log)为 4/0/4，仅报告／尺寸片段。[复读首错](../../../artifacts/B09/B09-FIX-2/20261128T003444Z-r68-bounded/red-reread/evidence/R68-observation.json) 1/0/1：同事务 1 Run／7 AI，原 `INVALID_STORED_ANALYSIS`、Host 真回滚 1，独读 57060/38092 为 0/0，操作已映 `ANALYSIS_RESULT_INVALID`，预检却报 `B09_EVAL_LEDGER_INVALID`、无完成根。[清理首错](../../../artifacts/B09/B09-FIX-2/20261128T003444Z-r68-bounded/red-cleanup/evidence/R68-observation.json) 1/0/1：先 `ANALYSIS_TIMEOUT`，再 SQLite 主码 23；外层变 `ERR_SQLITE_ERROR`，操作变 `ANALYSIS_MODEL_FAILED`，同样预检失根；显式回滚成功 0、旧句柄的读哨兵当时仍可返回，关闭后 51540/14884 独读 0/0。这**两条**是实际本地失败证据丢失，不是四项静态反例都错写。|
| 准备，3 条 exit 0 | 七源 format-write 使 `0db087be6430… → 8bbc75cb2206…`；它与 typecheck 仍是旧构建收据。[双构建日志](../../../artifacts/B09/B09-FIX-2/20261128T003444Z-r68-bounded/local/build/stdout.log)有 `Host build repeated with identical input/output hashes`，之后才得最终收据。不计冻后业务验证。|
| §122 新冻，48 条 exit 0 | 00:47:43.241 UTC 冻结后前后同身份。先做 R29-01/02 原十组：00:47:53.422 至 00:50:40.251，12 命令＝15 生产／时钟诊断测试所在的十条 producer＋两条原文件读；其余最早 00:50:48.044。余 36 条＝[四定点 4/4](../../../artifacts/B09/B09-FIX-2/20261128T003444Z-r68-bounded/green/command.json)、三重点产／读六条、十三兼容产／读二十六条、[补充 8/8](../../../artifacts/B09/B09-FIX-2/20261128T003444Z-r68-bounded/unit/command.json)、[邻接八文件 409/409](../../../artifacts/B09/B09-FIX-2/20261128T003444Z-r68-bounded/local/adjacent/vitest.json)、仅七源格式。无复试、跳过、取消、todo 或零用例冒绿。V05 与 V03 两个 producer 的 exit 0 均不改变真实比较失败。|

### R68 六个具名修订在本冻各证明了什么

| 项 | 源码与执行原件 | 边界 |
|---|---|---|
| 01 事务内复读 | [复读原件](../../../artifacts/B09/B09-FIX-2/20261128T003444Z-r68-bounded/genuine/initial-reread-refused/evidence/R68-observation.json)：BEGIN 1、writer 1，同 operation 的事务内已见 1 Run／7 条不合正文的 AI，复读抛原 `INVALID_STORED_ANALYSIS` 对象。COMMIT 0、显式回滚 1 且成功 1，`reread_refused / rolled_back` 分别成立；45960/35476 独读同库前后 0/0，notes/papers、完整性/FK 相合。11 绑定根 `d4c8c33e4dfc9fb7c154c7eed9682c12083f29cb7d07ec9a92b8ef9b21771e4e` 保 `ANALYSIS_RESULT_INVALID`。 | [写端](../../../services/host/src/storage/database.ts#L1346)认实际复读、同 operation 和同异常，不认同码替身；自然 `initial` 原例已闭合，并非只允许普通尾错回退。无 Result／比较／业务读回；[原文件独读](../../../artifacts/B09/B09-FIX-2/20261128T003444Z-r68-bounded/genuine/initial-reread-refused/evidence/r53-regression-file-observation.json)只证相容。未另实测所有选中路径的同一故障。|
| 02 共同活动槽 | [非 fatal 共享快照](../../../services/host/src/analysis/validation-report.ts#L283)对已知 ordinary/W2 都查同槽是否还能追加。D1 的第 64 条为 V04、numbers 空时，本槽已没有后继；恰 64 完成本槽和真正下一槽触帽仍可。[隔离对照](../../../artifacts/B09/B09-FIX-2/20261128T003444Z-r68-bounded/predicates.test.mjs)与实存 4/4 对应。 | 无 profile 的结构快照不据此推 producer；不将 W2 专属 C02、R01 或 T 事实加给 ordinary，不宣称普通成功文件发生过准入。|
| 03 零选 overview | [基础上界](../../../services/host/src/analysis/context-builder.ts#L435)现区分短 trial ≤13,908、最终 raw ≤13,527 与 `L−4d≤7,383`。原对照 `18,700/19,500` 所给 d=787 不足以容所需书目转义，已拒；[真实派生续授](../../../artifacts/B09/B09-FIX-2/20261128T003444Z-r68-bounded/compat/three-skips-repair/evidence/R67-observation.json)三个正文 16,400/16,412/16,424 B，预览各 160，基础 3,830、反馈 **8,194/8,710 B**，`repair_accepted` partial，1/7、有历史。 | 原 raw 上界 19,615 与真输入兼容；R69-04 是不同的预览联合量。补充编码分支不是原生完整 parse/context 矩阵。|
| 04 活动 V05 的前序事实 | [结构提取](../../../services/host/src/analysis/validation-report.ts#L719)在 V01 已越过且未报时才传合域；已报 V01 的合法对照不推通过。原隔离包装 24,576→至少 24,595。[真 V05 前沿](../../../artifacts/B09/B09-FIX-2/20261128T003444Z-r68-bounded/genuine/frontier-v05/evidence/R68-observation.json)为 `[2,7,false]`、第 64 条 `s0.c6/V05`，未完成后缀 `s0.c6/l0/l1/l2`，`initial` partial、无反馈；[V03 对照](../../../artifacts/B09/B09-FIX-2/20261128T003444Z-r68-bounded/compat/frontier-v03/evidence/R67-observation.json)仍在。 | 两案各缺 `EXPECTED_CLASSIFICATION_VENUETYPE / ARTICLEFORM / RESEARCHTYPES` 对应的三项分类比较，`readbackRef=null`、`prior_stage_failed`。两份 Result 和另进程读失败文件不充业务读库。未重跑、更正或替换 [§118 活动槽原 producer 非零](../../../artifacts/B09/B09-FIX-2/20261127T222435Z-r66-bounded/genuine/activity-frontier/produce/stdout.log)。|
| 05 共同 confidence | [成员余量](../../../services/host/src/analysis/repair-feedback.ts#L766)已将两稿 ingress 与同次 raw、g 下界相交；原 `28,340/28,794` 的 g=27,899，键后至多 1 B，区分缺项/0/1 与 `0.1`。[真两稿](../../../artifacts/B09/B09-FIX-2/20261128T003444Z-r68-bounded/compat/joint-confidence/evidence/R66-observation.json)包装 24,576/24,253，实值 1，反馈 **28,645/29,087 B**，`repair_accepted` partial，1/1、有历史。 | 真案宽域文件只证 `present`，不反查数值；R69-05 是另一侧的已知下界，非原反例未修。|
| 06 写后超时、清理再抛 | [原件](../../../artifacts/B09/B09-FIX-2/20261128T003444Z-r68-bounded/genuine/initial-cleanup-refused/evidence/R68-observation.json)及[原观察方法](../../../artifacts/B09/B09-FIX-2/20261128T003444Z-r68-bounded/transaction.test.mjs)：同事务已见 1/7，合成钟到原相对截止等号，仍在 batch 截止内，先抛 `ANALYSIS_TIMEOUT`。SQLite authorizer 一次拒绝显式 ROLLBACK（主码 23），连接仍活动；Host 保原错误对象、清理 `unconfirmed`，`integrityCheck` 拒 `LIBRARY_CLOSED`，COMMIT 0、回滚尝试 1／成功 **0**。11 绑定根 `66b3b24afa526559f961ea89a8d7d79b29d491e9e3fea8090eeb7eb406e849b8`、[原文件独读](../../../artifacts/B09/B09-FIX-2/20261128T003444Z-r68-bounded/genuine/initial-cleanup-refused/evidence/r53-regression-file-observation.json)保原超时。 | 67308/53436 独立进程净增 0/0、notes/papers、完整性/FK 比对是在关闭前基线与**关闭后**读数之间；close 时尚有活动事务，不据最终零行认显式回滚成功。与 01 同为首报 accepted、`[7,7,false]`、已结 2 请求／1 工具／100 tokens／$0.0001、零预留；均无 Result／比较／业务读回。|

**其余事务对照各归其案。** [BEGIN 持锁拒绝](../../../artifacts/B09/B09-FIX-2/20261128T003444Z-r68-bounded/compat/initial-begin-busy/evidence/R66-observation.json)为主码 5、action 0、Host 回滚 0、`begin_failed`，60644/31356 前后 0/0；[Host 真回滚](../../../artifacts/B09/B09-FIX-2/20261128T003444Z-r68-bounded/compat/initial-rollback/evidence/R65-observation.json)是 AI 语句错后回滚 1，59652/62008 前后 0/0；[引擎写中结束](../../../artifacts/B09/B09-FIX-2/20261128T003444Z-r68-bounded/compat/initial-engine-end/evidence/R67-observation.json)为主码 19、writer 抛错时事务已结束、Host COMMIT/ROLLBACK 均 0、`ended_during_write`，41152/67052 前后 0/0；[恰帽候选](../../../artifacts/B09/B09-FIX-2/20261128T003444Z-r68-bounded/compat/candidate-at-cap/evidence/R64-observation.json)才是 24,576 B 合法真提交 1 Run／7 AI。源变更／删除对照止于 Service 重检，writer=0，不能证明任何事务回滚。

**分母。** 23 个完成失败根／296 个绑定＝优先 7/70＋重点 3/35＋兼容 13/191；另 8 个时钟诊断／32 绑定。逐笔核原文件、规范摘要、attemptId、candidateDigest、文档及选中归属：**14 accepted／10 partial／1 fatal**；fatal 为 `fatal-protected` 的次笔 R01，账中该笔 `candidate=rejected`，不是 G02/G03。**8 份 Result＝6 partial（3 initial、2 repair_accepted、1 fallback_previous）＋2 completed（均 repair_accepted）**。其中 **6** 份有独立业务库读回和历史：`candidate-at-cap / overview-c01-repair / three-skips-repair` 各 1/7，`joint-confidence / n05-repair / no-heading-match` 各 1/1。核过同库身份、独立子进程净增、AI 父链及正文、note/paper、integrity/FK、`historyMatches=true`，紧凑行摘要不与带 LF 的 Result 文件摘要混用。两活动槽只有失败比较，无第七、第八份业务读回。另有 **18 次**原文件独读＝2＋3＋13；各为 `B09_EVAL_CASE_INCOMPLETE`、`failureReadable=true`、`contractAdmission=false`、`providerLiveAdmission=false`，保各自小计和预留。不把零行观察、18 次文件读、23 个根、已结收据和 6 次业务读回相加当成功数。`contract_fixture/mock`、memory、合成收据与本地 SQLite 不证明真实 SDK 退出或供应商计费。

### R29 九项逐判（只判 §122）

| 项 | 判定与依据 |
|---|---|
| R29-01 | **符合（具名）。** [首笔等号](../../../artifacts/B09/B09-FIX-2/20261128T003444Z-r68-bounded/priority/uninvoked-equality/case.json)一授零调 `ANALYSIS_TIMEOUT`，整额 4 请求／16 工具／65,536 tokens／$0.1；[续笔取消](../../../artifacts/B09/B09-FIX-2/20261128T003444Z-r68-bounded/priority/uninvoked-cancelled/case.json)两授一调 `ANALYSIS_CANCELLED`，保前笔已结 2／1／100／$0.0001、次笔预留 2／15／65,436／$0.0999。无新增 Run/AI，均另读原文件；与授权前空账、有效可调的时钟对照分列。 |
| R29-02 | **符合（具名）。** 首笔稀疏 `n/h=1/2` 不单因稀疏拒结、`1/3` 拒结，乱序但已见的正高位仍是反证。[续笔跨窗 2/32](../../../artifacts/B09/B09-FIX-2/20261128T003444Z-r68-bounded/priority/whole-window/evidence/second-cross-window/paired-observation.json)拒该笔、留前一小计及本笔整额预留、独读净增 0/0。见证不当发票。 |
| R29-03 | **六个具名事务情形符合；仍冲突、缺证。** BEGIN 拒、Host 回滚、引擎先结束、复读拒后回滚、清理未确认、真提交已分账。R69-01/02 影响失败归属与隔离，R69-03/05 影响可证选中材料。仍缺本冻首／续 G02/G03、其余通知／事务首因配对；R01、普通网络尾错回退或失败比较均不能替代。 |
| R29-04 | **缺证。** 此冻未齐通知当刻缺终态、`usage=null` 后断流、完整通知和未通知合法前缀的同组原件。财务首因、协议码及网络尾因必须分列。 |
| R29-05 | **具名符合；全组缺证。** 01/02 原件保已知小计和带 cap 的整额预留；事务或比较失败不退款、不重结。无 cap/null、缺价、合法已结零及各维内部矛盾负例未齐。 |
| R29-06 | **具名 0/3 符合；仍冲突、缺证。** 两种基础宽度及原书目反例已区分，仍有 R69-04；缺原生完整 parse/context 截断配对。发布端查当次源、context 和配置；历史只查绑定 parse/块及保存字段，不能用当前书目／配置重建旧提示、选择或 cache key。 |
| R29-07 | **已知 ordinary/W2 的具名截断判据符合；全生命周期缺证。** 保留已声明理由的模型项，不把 V05 要求强加继承或人工项。真实 V05 活动槽是 claim 而非完成标签比较；R69-03 不据此改判标签。未见改人工头前后旧 Run、重跑、人工及继承来源保留的完整配对。 |
| R29-08 | **四个具名续授符合；仍冲突、缺证。** N05 **5,628/6,008** 与 overview **9,474/10,088 B** 为 completed；0/3 **8,194/8,710** 与 joint-confidence **28,645/29,087 B** 为 partial。`no-heading-match` 是回退，不是第五个修复选中。R69-04/05；完整不足预算矩阵未齐，不以事后低用量证明事前可授。 |
| R29-N1 | **缺证。** 未见二笔政策、可修单笔 partial 实际发布、恰余一请求并保真实未续原因的同冻原件。`maxAttempts=1`、未完成遍历、已发次笔、事务拒绝或行政更正都不代证。 |

**下一步仅登记并提出最小方案。** 原 Orca Pi 实施会话将 R69 `changes_requested` **仅登记至 §122**，依 R69-01～05 标明适用入口、合法／应拒／缺证与修订边界。保留 R1–R69、§120 原 49 命令、§118 的活动槽非零、本轮入场三非零及各自首因，不重封、改写或重放原件。9/10 已消费，本报告和回执**不授权 10/10、实施、复现或扩证**。FIX-2 `review`，B09 `blocked / needs_evidence`；[R30 产品停线](#L2641)、[R42 设计停线](#L3246)、F06 不扩面。按[本冻强制验证原件](../../../artifacts/B09/B09-FIX-2/20261128T003444Z-r68-bounded/current-mandatory-status.json)，W1 零探针／整文件 `not_run`，正式全源及严格 A 的 B01–B09 九叶 `not_run`，计数／退出 null、0 正式工件，七源均属各叶声明源。G-B/G-F/G-R 仍 `not_started`；完整 W2/M1/S1–S7、成功准入、FIX-1 §50 双协议真实 SDK／SDK-R、适用包与外证、F09/F11、F10 新 D2 与发行未放行。

七源不改三端 IPC1、旧 SQL／迁移、网络或备份协议，不据此签验。历史仍须保标题、发表时间、有序作者及第一署名机构或标缺，不触发重分析；事实绑定 PDF／版本／parse／块／页，不拼引文。AI 与人工修订、notes 和分类覆盖分开。备份仍需一致快照、固定对象保护 GC、最后提交 manifest、恢复新目录排密钥；DOI 逐跳核公网地址与 TLS，不混同用户内网备份。按 [ADR003](../../adr/003-development-vs-release-validation.md) → [ADR002](../../adr/002-platform-validation-and-release-builds.md)，开发机随包实证不免包内 runtime 及单独授权的系统凭据跨进程读／仅清自建项；干净无 Node Windows 留 V01/V02 独立 VM 与小范围分发，macOS/Debian 原生延期不免实现和独审。签名及三端 Actions Release 属发行阶段，构建不是实测或发布授权。

## R70 · B09-FIX-2 §124 · 接管 10/10 · `changes_requested`；验收 `needs_evidence / blocked`

**裁决只归 [§124](../rounds/B09-FIX-2.md#L1217)。** R69 的五个具名问题在本冻已分别得到处理；但实际源码仍有下列 **3 项 P2**：一种真实存储首因仍可能无法封成失败根，两项可由绑定材料排除的尺寸仍未排除。这是静态审查结论，不是三次新运行故障。未观察到因此错写、超支、额外调用或成功准入。[§123](../rounds/B09-FIX-2.md#L1213) 只把 [R69](#L4886) 登记给 §122 `8bbc75cb… / c8e92375…`；R68 仍归 §120，旧冻结论和首错均不改写。

审查者为原未参与实施、制样、运行或冻结的 Orca 会话；可见 `openai-codex / gpt-6.2-astra / 01a2184a-ec2a-73b2-b0e1-0ea90540ca23`，实施会话可见 `openai-codex / gpt-6.2-sol / 01a21b1b-1cb3-7449-9240-921744a2e96b`。元数据不是身份认证；R58–R70 是同一名独审，不计作两名审查者。`msg_842b6672ee50` 是原 Pi 实施[五项限定修订](../../plans/2026-11-28-b09-r69-write-attribution-and-encoding.md)的授权；`msg_470d8dd25fe7` 是本次复审交接。本审只读源码、差异、收据及原始文件并复算摘要和字节界；未开库、制样、注入故障、运行 Host／测试／verifier／构建、读凭据或调用供应商。下述执行观察归实施会话。

### 要求原 fix 处置的发现

**R70-01 · P2 · R29-03｜事务内复读的原生 SQLite 错遇到未确认清理，仍会丢失首因。** [写语句包装](../../../services/host/src/storage/database.ts#L1157)正确地只为实际 DML 记 `nativeWrite`。但是，同 operation 的写语句已经返回，尚未尝试 COMMIT 时，[复读](../../../services/host/src/storage/database.ts#L1396)还要运行 [SELECT](../../../services/host/src/storage/database.ts#L925)。若该读语句抛原生 SQLite 错且事务仍活动，它不是写错，也不是复读判定抛出的 `StorageError('INVALID_STORED_ANALYSIS')`。若随后的显式清理也未确认，[事务 catch](../../../services/host/src/storage/database.ts#L1525)保 `STORAGE_TRANSACTION_FAILED`、隔离句柄，但 `phase=null`、`nativeWrite=false`、无 `reread_refused`。对首笔已结、自然选中、未发布的账，[collector](../../../tools/analysis/collect-contract-evaluation.mjs#L503)传下的标记无法满足[写前预检](../../../tools/analysis/w2-failure-evidence.mjs#L831)，原本应可保存的失败转为 `B09_EVAL_LEDGER_INVALID`。**最小修订方向：**只在实际事务内复读处绑定同 operation、提交前的同一原生异常；允许按原存储码封失败，清理结论另列。不要把读错标作 `nativeWrite` 或域拒绝，也不要把同码替身、未知提交或关闭后零行据为回滚证据。本冻有「复读域拒＋真回滚」和「原生写错＋清理未确认」，**没有**上述「原生读错＋清理未确认」运行原件。

**R70-02 · P2 · R29-03｜已报 V01 不会消除非 D1 活动 V05 的后继约束。** [实际遍历](../../../services/host/src/analysis/validation-report.ts#L1147)中，V05 已证明 evidence 为空；非 D1 无 V04。第 64 条若是同一活动 claim 的 V05，且该槽也是首个 `unvalidated`，就确实还试图在本槽追加：若 numbers 为空，唯一剩下的理由是 `state='not_reported'` 的 V03；否则至少一个 number。该析取不要求先通过 V01。当前[提取后继事实](../../../services/host/src/analysis/validation-report.ts#L719)把它放在「未报 V01」内；[早报 V01 的对照](../../../artifacts/B09/B09-FIX-2/20261128T014440Z-r69-bounded/unit.test.mjs#L56)只证没有误认合域，不证两个短分支都可行。[原槽下界](../../../services/host/src/analysis/repair-feedback.ts#L275)此时仍能同时取一字节 state、一字节 nature、空 numbers。按 Candidate2 必需字段计，这一槽可被计成 **92 B**；无 number 时 `not_reported` 比一字节 state 多 11 B，至少 **103 B**；有 number 时至少 **191 B**（含本块 36 B 标识）。故在 24,576 B 包装中仅余 92–102 B 给该槽时，当前下界不足以拒绝，却没有可编码的原槽。**最小修订方向：**把“已越过且通过 V01”和“本槽必须 `not_reported` 或有 number”分开传递；早报 V01 的分支保留未证的 state/nature 域，显式保留无 number 的 `not_reported`。不能简单地给所有早报 V01 槽强加一个 number。恰 64 未截、下一槽才触帽、D1 与非活动槽不套此式。这里没有构造或准入一份矛盾整根。

**R70-03 · P2 · R29-06/08｜0/3 联合上界仍把公开固定前缀只按 raw 计。** 记 `L` 为提示字节，`d=body−13−L`。预览和书目已经分域；但[最终骨架](../../../services/host/src/analysis/context-builder.ts#L417)对[公开前缀](../../../services/host/src/analysis/context-builder.ts#L66)只加 `byteLength(prefix)`。[紧的 `L−4d` 分支](../../../services/host/src/analysis/context-builder.ts#L442)沿用该数，而[反馈上界](../../../services/host/src/analysis/repair-feedback.ts#L530)只把它与另一条较松的 `raw−4×escapeFloor` 取小，并未在紧分支扣前缀自己的转义。按[随包公开资源](../../../packages/harness/manifest-v2.json)及固定分隔符复算，overview 前缀为 2,554 B、外转义增量为 17 B，故其贡献是 **2,486** 而非 2,554。不改任何未知字段上界，最终基础就已 **≤6,835**（6,903−68）；沿[本冻 0/3 原槽](../../../artifacts/B09/B09-FIX-2/20261128T014440Z-r69-bounded/compat/three-skips-repair/evidence/R67-observation.json)加反馈外壳 529、候选上界 3,239，全提示 **≤10,603** 而非 10,671。标量对照 `18,700/20,721` 得 `d=2,008`、`L−4d=10,668`；已过旧预览反例的界，却仍超过上述必要界，body 至少须 **20,738 B**。两请求预留能装下、或事后使用量低，均不能弥补编码矛盾。**最小修订方向：**对已绑定公开前缀按同一指标计一次（raw 界不扣、联合界扣其真实转义），在[尺寸检查](../../../services/host/src/analysis/repair-feedback.ts#L865)合成；不改真实提示、trial、选择、预算或授权。无需读取私有提示、重演书目或穷举字符；真实 `8,194/8,710` 不受拒。这不是本冻发过 `20,721 B` 请求的主张。

### 冻版、差异与执行原件

- `main`，空 index，HEAD `419323634caa5a0141882bf9567b378fd05209ee`，相对本地 `origin/main` 领先 1／落后 0。实际 source **`77e8a6f754ed80645cd4b4292778bd82f9cf82eee24dd426e38df5a09e259179`**；实际 [Host build-manifest](../../../services/host/dist/build-manifest.json) **`d434e4f04f46dfa89ea2e1b2828ec7b74b9efa4b284dd68137742621cc8ac24c`**。核 298 源、1,655 编译输入和 160 输出的实字节；包内 Node `v24.22.2` 及 npm `11.6.2` 的 exe／CLI 摘要与入场一致。[入场](../../../artifacts/B09/B09-FIX-2/20261128T014440Z-r69-bounded/entry.json) `eb00908b5aa42ddb65662222e1d7260ba8ef1d43be4c88d3df1fb6c6997c5c76`；[冻版](../../../artifacts/B09/B09-FIX-2/20261128T014440Z-r69-bounded/source-freeze.json) `3de27054118467b1169a537c7530a638e25db88ee68679f126d46b3a2ceddfef`。
- 实际排敏 tracked diff（禁 ext-diff/textconv）29 路径，**1,743,742 B／`61b74a951c118857dd82fae3bbc1677e650a6ffdc70372d0fa02f7436a367b23`**；排三登记文档 `2f13e540416258969f939179e8e4694d1313ffdf40c358fe8c1b68347cbdfe91`，`diff --check` 干净。审前未跟踪 374，非敏感 373 的映射 `72479df39f42ae08c166840a7dd2a5d4f55ec4395cc8ebe014c6ceb9cd697332`，排本报告 `d8b81fb26e3b57d8f4b7eabb4740736f4278ce95f57b4631acc231a1556c1970`。没有读取或散列敏感排除项。以 `before/` 的六个物理源码前像重建[本轮差异](../../../artifacts/B09/B09-FIX-2/20261128T014440Z-r69-bounded/R69-W2-source.diff)，逐字节相同：**21,076 B／`eeee436433b16a9e612336e3b79fed00dbfef83fa3852ae7f5b55b71b8fc7332`**。六源是 `analysis/{context-builder,repair-feedback,validation-report}.ts`、`storage/database.ts` 及 `tools/analysis/{collect-contract-evaluation,w2-failure-evidence}.mjs`；都是原有未跟踪文件，不能用全树 diff 代替六源补丁。三行政前像另账。
- [验证摘要](../../../artifacts/B09/B09-FIX-2/20261128T014440Z-r69-bounded/validation-summary.json) `3b21f32b66b427f67560f1a23b8d74ee320e1cb437d1e740f76c415e16a1c7dc` 索引 759 项；[最终登记](../../../artifacts/B09/B09-FIX-2/20261128T014440Z-r69-bounded/post-registration.json) `36cd980035690687373f4ca42a9947ddeb88b58177db65867b9a1979fdfc0938` 索引 762 项（再绑摘要、交接和 owner-reply）。逐项核被忽略的实物和十二旧索引：70／662／560／496／629／637／633／627／742／698／663／728 项。R1–R69 审前原件 **1,446,703 B／4,948 行／`07c2b0c399b2089ee0838a8d9bfdbc2cba5dafc40dbe09901854345567641696`**，含 R1–R68 原前缀。旧 §122 的 54 条命令和 §118 的 `activity-frontier` producer 非零不移账。
- **59 对 `pre.json → command.json`，不是 59 条同冻绿。** 核 argv、脚本、源／收据前后身份、日志、计数、时间和 27 组选择与产读绑定；全账为 **54 条具名 Node 测试命令、23 个脚本路径**。适用前置 30 s、每测 35 s、每案 170 s 未放宽，不把整个双构建说成限 30 s。
  1. **§122 身份四条 exit 1。** [定点首试](../../../artifacts/B09/B09-FIX-2/20261128T014440Z-r69-bounded/red/stdout.log) 3/0/3：03、04 为预期隔离 RED；05 先错在观察前提 `57,087`，实际联合下界 `57,088`（各自最小值之和不一定是和的最小值）。只校此数、[同限仅复 05](../../../artifacts/B09/B09-FIX-2/20261128T014440Z-r69-bounded/red-exact-entry.json)，得到预期 RED。[原生写错旧案](../../../artifacts/B09/B09-FIX-2/20261128T014440Z-r69-bounded/red-native/evidence/R69-observation.json) 真实首因是写主码 19、清理另拒 23：外层 `STORAGE_TRANSACTION_FAILED`，旧预检 `B09_EVAL_LEDGER_INVALID`，无完成根；59492/49476 在关闭前基线／关闭后独读净增 0/0。[旧游标](../../../artifacts/B09/B09-FIX-2/20261128T014440Z-r69-bounded/red-cursor/evidence/R69-cursor-observation.json) 两次恢复底层各多推一次，中途守卫拒、末尾 done，未观察到隔离后向调用方交付新行。四条不是四个业务失败根。
  2. **准备三条 exit 0。** 六源 format-write `518070b883c2… → 77e8a6f754ed…`，它与 typecheck 仍据旧 build；[双构建日志](../../../artifacts/B09/B09-FIX-2/20261128T014440Z-r69-bounded/local/build/stdout.log) 报 `Host build repeated with identical input/output hashes`，才得最终收据。另两份行政首错为[入场缺会话元数据](../../../artifacts/B09/B09-FIX-2/20261128T014440Z-r69-bounded/intake-first-attempt.json)、[登记文本多重匹配](../../../artifacts/B09/B09-FIX-2/20261128T014440Z-r69-bounded/status-intake-edit-first-attempt.json)，不计作产品 RED。
  3. **02:07:53.925 UTC 冻后 52 条，51 零＋1 隔离非零。** R29-01/02 原十组最先，02:08:13.244–02:11:02.079：12 命令＝十条 producer 的 15 个生产／时钟诊断测试＋两条读文件。其余最早 02:11:08.878：三定点 3/3、游标 1/1、新重点一组和兼容十六组各产／读、补充、邻接及六源格式。[补充首试](../../../artifacts/B09/B09-FIX-2/20261128T014440Z-r69-bounded/unit/stdout.log) 7/8：纯高 surrogate 达帽后再去尾，实得 156 B，不是 159；[仅校该观察同限复验](../../../artifacts/B09/B09-FIX-2/20261128T014440Z-r69-bounded/unit-exact-entry.json) 1/1。非第二次八测全绿，没有业务复试。[邻接八文件](../../../artifacts/B09/B09-FIX-2/20261128T014440Z-r69-bounded/local/adjacent/vitest.json) 409/409；无零用例、跳过、取消或 todo 冒绿。

### R69 五项在 §124 实际证明了什么

| 项 | 结论与证据边界 |
|---|---|
| 01 · 原生写错与清理 | [当次 SQLite 观察](../../../artifacts/B09/B09-FIX-2/20261128T014440Z-r69-bounded/genuine/initial-native-cleanup-refused/evidence/R69-observation.json)：同 operation，BEGIN 1、writer 1；AI INSERT 时同事务已见 Run 1／AI 0，主码 19、事务活动、writer 重抛同一原异常。COMMIT 0；清理另被拒主码 23，回滚尝试 1／成功 **0**，`unconfirmed`、`phase=null`、`nativeWrite=true`，复用拒 `LIBRARY_CLOSED`，close 时仍活动。错 operation／同码替身不匹配；隔离 COMMIT 拒的对照不标 `nativeWrite`。60664/43288 同库基线与**关闭后**独读净增 0/0，notes/paper、integrity/FK 相合，不证明显式回滚。11 绑定根 **`bc018433adc593720f78c75ac1286e75104259eef83cbb6ba3727fd2191ac6f6`** 及[另进程读原文件](../../../artifacts/B09/B09-FIX-2/20261128T014440Z-r69-bounded/genuine/initial-native-cleanup-refused/evidence/r53-regression-file-observation.json)保 `STORAGE_TRANSACTION_FAILED`。首报 accepted、`[7,7,false]`、已结 2 请求／1 工具／100 tokens／$0.0001、零预留，无 Result／比较／业务读回。与 R70-01 的读错不同。 |
| 02 · 暂停的游标 | [实测中途与末尾两支](../../../artifacts/B09/B09-FIX-2/20261128T014440Z-r69-bounded/green-cursor/evidence/R69-cursor-observation.json)恢复时均先拒 `LIBRARY_CLOSED`，[底层 `next()`](../../../services/host/src/storage/database.ts#L735) 增量 `[0,0]`、各释放一次，close 成功。合法完整顺序不变，提前退出释放一次；释放异常不替换先前的业务异常。该自有库观察不是第二次业务写。 |
| 03 · 活动 V05 | [三个定点及原输入](../../../artifacts/B09/B09-FIX-2/20261128T014440Z-r69-bounded/predicates-exact.test.mjs)与补充对照证明：仅就非 D1、同槽第 64 条 V05 且已越过 V01 **未报**，同一包装树取 `not_reported` 或至少一 number，24,576 → **24,580 B**。两种合法分支仍可出现；这不意味着 D1 也强制 number，亦不排斥恰 64 未截或下一槽才触帽。早报 V01 的另一个必要条件见 R70-02。[D1 真 V05](../../../artifacts/B09/B09-FIX-2/20261128T014440Z-r69-bounded/compat/frontier-v05/evidence/R68-observation.json)是单笔 partial、比较失败，不是 D0 的成功端到端例。 |
| 04 · 0/3 preview | short trial 的 `false` 与最终空 evidence 的 `true` 分开；短试上界 13,908 B，最终 raw 13,527；三预览内容在 raw 界取 `3×320` 而 `L−4d` 界取 `3×160`。已能拒 `18,700/20,613`。真[三次跳过后修复](../../../artifacts/B09/B09-FIX-2/20261128T014440Z-r69-bounded/compat/three-skips-repair/evidence/R67-observation.json)是派生正文 16,400/16,412/16,424 B、各 preview 160、基础 3,830、反馈 **8,194/8,710 B**，`repair_accepted` partial、1/7、有历史。不是原生完整截断矩阵；仍有 R70-03 的固定前缀问题。 |
| 05 · 共同 confidence | [余量函数](../../../services/host/src/analysis/repair-feedback.ts#L780)在同一次修复中取两稿 ingress 与 raw、body、raw＋body、`g=2L+13−body` 的交集。缺项独立；n B 数值存在时 body 增 `16+n`，两者之和增 `30+2n`。`28,340/28,782` 只容 1 B 数值，正算保缺项／0／1、拒 `0.1`；`28,340/28,784` 在该判据保 `0.1`，`28,337/28,782` 的联合界只容缺项。这些是隔离相容性判断。[真实两稿](../../../artifacts/B09/B09-FIX-2/20261128T014440Z-r69-bounded/compat/joint-confidence/evidence/R66-observation.json)包装 24,576/24,253，实值 1、反馈 **28,645/29,087 B**，`repair_accepted` partial、1/1、有历史；无源宽域只证 `present`，不反解摘要、不跨 Run 猜值。 |

**事务机制分别归案。** 除新写错＋未确认清理外：[BEGIN 锁拒](../../../artifacts/B09/B09-FIX-2/20261128T014440Z-r69-bounded/compat/initial-begin-busy/evidence/R66-observation.json)为主码 5、action 0、无 Host 回滚，53068/57880 见 0/0；[原生写错后真回滚](../../../artifacts/B09/B09-FIX-2/20261128T014440Z-r69-bounded/compat/initial-rollback/evidence/R65-observation.json)是 Host 回滚成功 1，50400/21612 见 0/0；[引擎写中结束](../../../artifacts/B09/B09-FIX-2/20261128T014440Z-r69-bounded/compat/initial-engine-end/evidence/R67-observation.json)主码 19、写错当时事务已结束，Host COMMIT/ROLLBACK 均 0，66188/62580 见 0/0；[复读域拒](../../../artifacts/B09/B09-FIX-2/20261128T014440Z-r69-bounded/compat/initial-reread-refused/evidence/R68-observation.json)为原 `INVALID_STORED_ANALYSIS`、真回滚 1，67372/66976 见 0/0；[写后超时＋清理拒](../../../artifacts/B09/B09-FIX-2/20261128T014440Z-r69-bounded/compat/initial-cleanup-refused/evidence/R68-observation.json)为原 `ANALYSIS_TIMEOUT`、清理未确认、成功回滚 0，61516/64196 在关闭前基线／关闭后独读见 0/0；[恰帽候选](../../../artifacts/B09/B09-FIX-2/20261128T014440Z-r69-bounded/compat/candidate-at-cap/evidence/R64-observation.json)才是 24,576 B 合法真提交 1/7。源变／删除止于 Service 重检，writer=0。失败文件能验证相容性，不知道事务怎样结束。

**分母。** 24 个完成失败根／307 个文件绑定＝优先 7/70＋重点 1/11＋兼容 16/226，另有 8 个时钟诊断／32 绑定。逐笔复核规范报告摘要、attempt/candidate 身份、文档绑定和选中笔，**15 accepted／10 partial／1 fatal**；fatal 是已结次笔 R01，不是 G02/G03。**8 Result＝6 partial**（3 `initial`、2 `repair_accepted`、1 `fallback_previous`）**＋2 completed**（均 `repair_accepted`）。仅 **6** 份含独立 SQLite 业务读回及同冻历史：`candidate-at-cap / overview-c01-repair / three-skips-repair` 各 1/7，`joint-confidence / n05-repair / no-heading-match` 各 1/1。核同库身份、子进程、Run/AI 行差及 AI 父链、正文、notes/paper、完整性/FK 与 `historyMatches`；库行紧凑摘要不混用带 LF 的文件摘要。V03／V05 均是 `s0.c6/l0/l1/l2` 未完成后缀的真实比较失败，缺 venueType/articleForm/researchTypes，`readbackRef=null`；producer exit 0 不改变这个结果。另 **19** 次原文件独读＝2＋1＋16，各为 `B09_EVAL_CASE_INCOMPLETE`、`failureReadable=true`、`contractAdmission=false`、`providerLiveAdmission=false`，保各自小计和预留。`contract_fixture/mock`、memory、合成收据及临时 SQLite 不证明真实 SDK 退出或供应商计费。

### [R29 九项](../../plans/2026-11-20-b09-r29-cross-layer-acceptance.md)逐项裁决（仅 §124）

| 项 | 判定 | 本冻能证／不能证 |
|---|---|---|
| R29-01 | **具名符合** | 首笔等号一授零调 `ANALYSIS_TIMEOUT`，保整额 4 请求／16 工具／65,536 tokens／$0.1；续笔取消两授一调 `ANALYSIS_CANCELLED`，保前笔已知 2／1／100／$0.0001 与本笔 2／15／65,436／$0.0999 预留。0/0、原文件独读；与授权前空账及有效窗可调的时钟对照分开。 |
| R29-02 | **具名符合** | 首笔见证 `n/h=1/2` 不单因稀疏拒结、`1/3` 拒结；已见乱序正高位仍可反证。续笔跨窗 `2/32` 拒该笔、前笔小计不动、次笔保整额预留，0/0。见证不是发票。 |
| R29-03 | **七个具名事务情形符合；仍冲突、缺证** | 原错、活动位、Host 清理、实际提交与独读各有归属。R70-01 仍可能使未发布的真实失败丢根；R70-02 影响可证的选中材料。缺本冻首／续 G02/G03 及其余通知、尾错与事务首因配对。R01、源重检或普通尾错回退不能代证。 |
| R29-04 | **缺证** | 未齐通知当刻缺终态、`usage=null` 后断流、完整通知和未通知合法前缀的同冻配对；协议、财务首因与网络尾因须分列。 |
| R29-05 | **具名符合；全组缺证** | 已知小计、有 cap 的整额预留和已结零预留分账；存储／比较失败不退款。不覆盖无 cap/null、缺价、合法已结零消费及各维相互矛盾的完整负例。 |
| R29-06 | **具名 0/3 符合；仍冲突、缺证** | 三个 preview 与 raw／转义已分账；R70-03 是同一基础编码的固定项。缺原生完整 parse/context 截断配对。历史只用原绑定 parse、块和保存字段，不以今日书目／模型配置重建旧提示或 cache key。 |
| R29-07 | **具名规则符合；全生命周期缺证** | 模型无引用但确有理由的项按原规则保留；V05 不强加给人工／继承项。活动 V05 是 claim，不是分类命中；缺修改人工头前后同一旧 Run、重跑及人工／继承来源保留的完整链。 |
| R29-08 | **四个具名续授符合；仍冲突、缺证** | N05 **5,628/6,008**、overview **9,474/10,088 B** 为 completed；0/3 **8,194/8,710**、joint-confidence **28,645/29,087 B** 为 partial。`no-heading-match` 是回退而非第五个修复选中。R70-03 仍影响必要尺寸判断；完整不足预算矩阵未齐，事后低用量不证明事前可授。 |
| R29-N1 | **缺证** | 未见二笔 policy、单笔可修 partial 实际发布、恰余一请求并保存真实未续原因的同冻原件。`maxAttempts=1`、已发次笔、事务失败、未完成遍历或行政 N1 均不代证。 |

**停在第十轮。** 以上定位供原 fix／owner 决策，不是修复或开第 11 轮的授权；POV-Bot 另行汇总十轮，本审不代签总验收。FIX-2 保持 `review`，B09 `blocked / needs_evidence`，[R30 产品停线](#L2641)、[R42 设计停线](#L3246)与 F06 不扩面不变。按[强制验证原件](../../../artifacts/B09/B09-FIX-2/20261128T014440Z-r69-bounded/current-mandatory-status.json)，W1 零探针、整文件 `not_run`；正式全源和严格 A 的 B01–B09 九叶 `not_run`，计数／退出 null、0 正式工件，六源均属各叶声明源。G-B/G-F/G-R `not_started`。完整 W2/M1/S1–S7、成功准入、FIX-1 §50 双协议真实 SDK／SDK-R、适用包与外证、F09/F11、F10 新 D2 和发行均未放行。未改实现、旧工件、机器状态或 Git。

六源未改三端 IPC1、旧 SQL／迁移、备份或网络协议，不能据此验收它们。历史标题／发表时间／有序作者／第一署名机构或标缺、PDF／版本／parse／块／页归属、不可拼引文、人工记录保护仍适用；备份仍需一致快照、GC 保护对象、manifest 最后提交、恢复新目录排密钥，DOI 仍须逐跳核公网与 TLS。依 [ADR003](../../adr/003-development-vs-release-validation.md) → [ADR002](../../adr/002-platform-validation-and-release-builds.md)，开发机包实证不免包内 runtime 与单独授权的系统凭据跨进程读／仅清自建项；干净无 Node Windows 留 V01/V02 独立 VM 与小范围分发，macOS/Debian 原生延期不免代码和独审。构建不代功能实证，签名及三端 Actions Release 属发行阶段。
