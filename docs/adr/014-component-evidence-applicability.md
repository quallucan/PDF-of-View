# ADR014（草案）：组件证据适用性、验证调度与当前状态

> 2026-11-18用户批准[执行调度修订](../plans/2026-11-18-b09-fix-2-execution-amendment.md)：F03基础检查点与最终集成分开，F04/F05可按新依赖开发，SDK可靠性单列。仅覆盖下文旧任务顺序/小切片审查节奏，技术schema/预算/独审与最终验收不变；R17仍needs_evidence。下文历史状态按原时点读取。

- 状态：**F02设计由独立R2限定接受**，不等于F07/F08已实现或政策已激活。没有启用证据复用，没有新生产执行器/状态迁移；正式严格整源A继续有效，F09独审后才可按约激活新政策。
- 依据：[FIX-2 S6/S7](../design/b09-fix-2-contract-redesign.md)、[实施 F07/F08/F09](../plans/2026-11-15-b09-fix-2.md)、[ADR013 草案](013-analysis-contract-and-attempt-lifecycle.md)。权限始终先 [ADR003](003-development-vs-release-validation.md) 再 [ADR002](002-platform-validation-and-release-builds.md)。
- 切换前正式证据仍走严格整源路径 A；旧 hash/报告/关闭 grant 原样保留。输出未变不代表证据可复用。

## 1. 入场图和证据等级

F01 的 component-import-inventory.json 对 92 个自有非测试源文件提取 509 条字面 import/require/资源 URL；另列非字面动态装载、compiler program、SDK bundle、平台原生 helper、parser 资源和 copier。提取没有执行 SDK/DB/网络，也没有解决全部边；applicability=indeterminate，不能把字面扫描叫传递闭包。

F07 必须用真实 import/export、TypeScript compilerInputs、动态模块路径及许可资源、子进程入口、包文件表和锁文件证明闭包；新增未知 dynamic import / require / resource / executable 一律 indeterminate，而不是根据“目录没改”猜 valid。文件 hash 只是本机字节身份，不认证作者、模型或授权。

## 2. 组件边界及失效传播草案

路径以仓库根为基准；下列为必须展开的根，不是按目录删减依赖的白名单。

| 组件 | 实际根与非源码依赖 | 证据/主要传播 |
|---|---|---|
| P 平台/凭据 | host/platform、runtime manifest、包内 Node、Windows helper / macOS keyring / Linux secret-tool、broker 活动检查 | B02；共享 broker/model-security 改动还影响 B08/B09；原生结果绑定 OS/角色/架构/安全存储模式 |
| N DOI 网络 | host/import、网络策略/解析/确认、Node fetch/TLS、固定解析地址/重定向边界 | B04，相关包/导入全链；不能把用户内网备份域当 DOI 放行 |
| M 模型协议/安全 | model-security、model-service/broker、worker/bootstrap/tools/pi-adapter/response-budget/resource-loader、锁定 SDK bundle/VERSION、schema/资源、受控环境 | B08/B09、SDK/取消/截止/SSE 及最终包；origin/TLS/redirect/Key 传播均不能漏 |
| A 分析运行时 | analysis/*、contracts 新规则/schema、harness prompts/manifest、storage/database/source、人工分类/历史读取 | B09 与 library/storage/IPC 回归、独立读回及包；有状态写入必须追到 Host 唯一事务 |
| C collector/准入 | b09-analysis-check、verify-b09、新 Ledger 投影与实际导出生产入口、独立读回代码、case/artifact 版本 | B09 证据可信性失效，即使 dist 相同也不能沿用旧“成功”结论 |
| D 数据/参考 | annotations v2/source-manifest、两自造 PDF/生成器、conditionForms 精确集合、比较器 | B09；改比较器属于 C，改参考属于 D；不复用旧 v1/hash，不扩 golden |
| T 测试/声明基础设施 | run-round/rounds、build/repro/types/format/secret scan、测试夹具/运行器、AGENTS 等已声明输入 | 所有实际依赖叶的验证证据与缓存；不把测试变化当不影响可信性的零变更 |
| X 共享根 | package-lock/package exports、tsconfig/build/copy 配置、TypeScript 与实际 compilerInputs、runtime/原生架构/资源许可清单 | 所有可达组件；无法精确归属时扩大失效或 indeterminate |

例：collector-only 在新图影子结果应使 C/B09 invalid，不自动要求无依赖的 DOI 原生重跑；但此时正式 A 仍严格失效。model-security/SDK 变化传播到 M/B08/B09 与相关包；平台/锁文件变化不能漏掉其传递模型/SQLite/解析依赖。改 verifier 本身影响证据解释，不只执行产物。

## 3. 每份证据的新绑定（草案，不改旧报告）

新增独立 applicability record，引用原报告路径、原字节 SHA、原源/包/receipt、证据 scope、生产依赖摘要、验证器依赖摘要、runtime/配置/数据/环境摘要、政策版本与本次比较目标。原件不覆盖、不改 sourceFingerprint、不自动重新签发 approved。

建议固定字段：schemaVersion=1、policyVersion、evidenceRef/evidenceSha256、originalIdentity、candidateIdentity、dependencyManifestRef/hash、environmentDigest、scope、decision、reasonIds、checkedAt。路径只接受对象相对路径，reasonIds 固定枚举：dependency_changed / verifier_changed / runtime_mismatch / config_mismatch / data_changed / environment_mismatch / graph_incomplete / evidence_missing / digest_mismatch / scope_incompatible / policy_unreviewed。

- valid：所有适用生产/验证依赖、运行时、配置、数据、环境/信任域、证据 scope 和政策均相符，原报告全部必需内容/原件可读；不是新测试执行或新的 live 权限。
- invalid：已知差异使该证据不适用；给最短依赖因果链，不“修 hash”。
- indeterminate：依赖/动态边未知、范围缺失或无法证明环境适配；正式处理等同需重测/阻断，不能乐观 valid。
- source 与整包身份始终保存；组件 valid 不能取消最终同一候选包完整性/集成冒烟、每份 receipt/授权时间/真实系统模式检查、独立审查或 Gate。

### 3.1 影子与激活顺序

F07 先对同一原证/候选同时输出严格 A 和新图 B，不改任何正式叶的判定。负例必须覆盖遗漏动态边/资源/传递 lock、篡改清单或原件、漏验证器/fixture 依赖、环境错配、未知字段/摘要、report-only 变化错误复用、旧 v1 伪装 v2。

只有设计检查点、F07 实现/真实控制流负例和 F09 独立代码复核均接受后，才能让正式入口选用已审政策版本；不能靠新增 ADR 文本、布尔开关或本实现会话自评切换。未完成时允许在严格 A 下继续安全工作，但 S6 仍未完成，整个 FIX-2 不能因“保留 A”宣称完成。

## 4. 公共验证缓存，不减少叶必测

key 精确包含完整 argv/cwd、byte-verified Node24.22.2 与匹配 npm、允许的环境值摘要、生产和验证器/夹具/声明输入摘要、锁/工具配置、政策版本；输出绑定日志 hash、退出码、实际 tests/files/suite/hooks/pass/fail/skip 及产物摘要。环境仅使用显式 allowlist，不读取/记录秘密环境或订阅认证。

- 输入/环境/工具或输出任何漂移即失效；未知/失败/超时/截断/0用例/skip/非零 hook 不能缓存为 passed。
- build:repro 必须实际双构建并比较，不把一次构建复制成两份；types/format/finite secrets scan 也须各自精确命令身份。
- 每叶具名语义测试、独立计数、必要 SDK/解析/事务与 postCheck 仍执行。缓存公共检查不把九叶重叠计数加成新的 unique 覆盖，不把未实现聚合/Gate放绿。
- 环境/控制器准备失败与产品业务 RED 分开；两次同类失败无新证据停止，不为“需要绿”调限、预热、换 Node 或重装。

## 5. 统一执行器的 prepare / execute / verify

F08 在真实现有 run-round 与 collector 入口基础上实现，不另留私有收费启动器。固定机器 JSON 通道，stdout 混杂前缀/进度即显式失败；日志走隔离通道，有界收集并绑定原件，不能靠字符串截取碰巧解析成功。

### prepare：无副作用本地预检

检查包 kind 与实际 smoke/CLI 入口、相对路径/符号链接/包清单、source/build/data/config/运行时/完整预算与授权类型。Windows 子进程必须有其必要 SystemRoot/临时目录等精确 allowlist；缺失在启动 SDK/借 Key/网络前失败。先创建自有输出目录再启动阶段，不允许覆盖旧证据。

不得以预检探测 system Key、创建 AgentSession、预热 SDK、联网 DOI/provider、启动活动库或读取用户 key.ps1。正式包的资源文件读取/hash 与执行 SDK、真实凭据/API 是不同权限；预检只做前者。

### execute：每个有副作用阶段重新授权与活动复查

新的直接用户授权绑定最终 identity、具体 Key/外发/provider/绝对窗/预算，不能从持久 approved JSON、旧 expiresAt 未到或名义余量自动续权。prepare 的结果不是授权来源；时间等号拒绝。

每阶段首错关闭整个约定批次及余量，取消并有限等待自有进程清理。保留首因、已知小计/未知全量/预留/见证；后续只做已允许清理与本地封存，不再 probe、借 Key、DOI 或模型请求。模型 Key 按约保留，仅清理本次自建合成凭据；OS 操作不冒称可任意强制撤销。

### verify：读取同次实际结果

执行生产正式 verifier 与必要独立进程读回；缺 receipt/输出/计数/实际退出都不能通过。JSON 错包、缺入口、SystemRoot 缺失、输出目录失败必须在 Key/网络前由离线负例证明；不能把修启动器后的新尝试自动继承已关窗口。

所有命令记录 cwd、argv、运行时 hash/版本、输入/输出摘要、exit/signal/counts 及 scope；不记录 Key、提示/私人原文或原异常。离线 fixture、loopback、锁定 SDK、包内测试、provider-live、真实 App 分开。

## 6. 当前状态的兼容迁移

本次仅在既有 status.rounds.B09.repairRound 登记 F01/F02，旧字段/历史不删除；不声称新 current-state 模块已经实现。F08 才执行下列迁移：

1. 先 archive 原 status 的不可变完整快照及哈希，建立 append-only 事件（有限 kind、时间、任务/发现 ID、target identity、evidenceRef、previous hash；无正文/凭据）。hash 链不是身份认证。
2. 单个 current snapshot 包含 active round/package、当前 task/status、source/build/data/config/契约/政策 identity、必测债务、未闭发现、独审目标/范围与 liveAuthority=false/当次有效范围。所有当前摘要由同一快照投影，不允许手改另一个 currentGrantRef。
3. 暂保旧工具字段读取适配；旧 current* 字段显式标 original source/time + historical，不能删除失败/unknown、把 cancelled_transferred 改 completed，或让旧 approved 进入当前授权。
4. 检查冲突：多个 active 任务/修复包、F03 绕过 F02、R8 两 ID 漏注册、E01/N01 无去向、源/报告不匹配、closed grant 被活动引用；检测即 fail-closed。
5. 新状态模块、声明/必测映射、兼容负例通过且独审后才迁移权威入口。AGENTS ≤4000 非空白字符，继续只放护栏/路由，不复制长失败记录。

## 7. S1–S7 实现/验证/证据追踪

| 范围 | 实施任务与主要代码 | 必须具备的后续证据 |
|---|---|---|
| S1 共同契约/规范化 | F04 contracts/analysis-contract、normalizer、context-builder、harness | raw/canonical、精度/单 quote/别名、旧 v1/cache；同源生成一致性 |
| S2 分项接纳/partial | F04 validator/orchestrator/service/storage | 数字拒绝不连坐分类；固定slot/宿主占位/label原来源；单选快照→report→Ledger摘要；修复失败回退、truncated、全区拒绝；事务/人工保护/旧Run独立读回 |
| S3 定点修复/SDK终态 | F05 repair-feedback、budget、model-service/worker 必要处 | 两协议 profile、§50 原边界、ACK/尾帧/usage/settled/exit、无余额不启动 |
| S4 单一 Ledger/正式准入 | F03 attempt-ledger、collector 同一导出/CLI、verify-b09 | 非空1/2次成功报告；首无receipt/首known后unknown、未比较/读回失败可封存但不准入；全attempt覆盖/缺重错序/第三/unknown；R1-01/02及R8-01/02待独立结论 |
| S5 真实生产入口矩阵 | F06 pipeline-e2e、真实临时 SQLite、锁定 SDK/loopback/包 CLI | ADR013 §7 每项一路到报告/实际 verifier；原安全断言及具名用例不丢 |
| S6 组件证据/调度 | F07 applicability/cache、provenance/runner/mapping | 完整依赖/失效、A/B影子、篡改/漏边负例、独审有效后才能复用 |
| S7 执行器/唯一状态 | F08 validation-runner/current-state、声明路由 | 无副作用 prepare、机器 JSON/首错闭权/自有清理、当前冲突/旧字段兼容 |
| 全体最终验收 | F09/F10/F11/F12 | 最终身份的完整源码/包/必测声明、当前独审、新 D2 同次两case成功、累计发现复核 |

静态设计样例不抵上述任何一格已实现/已验证；13 个任务依赖、全体 scope 和原 Gate 保持。

## 8. 平台与剩余风险

B02/B13/G-B 可用开发机真实包证据；Node 必须来自核验包，适用系统凭据跨进程读/仅自建清理与单独授权保留。干净 Windows/no-Node 的独立 VM 和小范围分发到 V01/V02，不提前索资源；macOS/Debian 原生仍延期但同等代码/独审必需。签名/三端 Actions Release 产物只在发行阶段到期，build≠功能验证≠发布授权。

已知风险：图闭包未知、状态兼容读取者可能遗漏、公共缓存误把验证器当无关、report/ledger 总界可用性、SDK 合法路径在原 case4 下可能不可行、Windows 启动器环境、历史 SDK/PDF/EPERM/429 原因仍未知。以明确负例/审查/后续 D1 决定处理，不用反复正常重跑证明唯一根因。

F02已获独立R2限定设计接受，F03-A其后仅获R3限定代码接受；当前F03-B财务兼容切片待新独审，整个F03领域Ledger/report-v2/正式准入仍in_progress。F09/F11未通过，F10无新D2，父B09仍review/blocked/needs_evidence。Gate 不变，不继续 B10/Flutter/Actions/Release，不 commit/push/reset。

### F03-B证据债务（2026-11-15，c6b020ac为R4前冻结时点）

本切片没有实施F07/F08组件适用性/缓存复用或迁移政策，**严格整源A仍有效**。新Ledger/测试/测试代码适配器均列入B01–B09严格输入，新具名测试进入B09必测，既有清单/时限/postCheck未减少。原fixture/golden/hash不改。

当前c6b020ac…源/8be6d5f3…build精确绑定的全源2802/2802和全部九叶本地声明命令均已实际运行，最终命令记录前后相同source/build，未通过跳命令/输出相同推定来复用。B01/B03/B06/B07本地正式passed；B02/B04/B05/B08/B09依然各自post2 blocked。具体计数/路径/hash见status及rounds§8的新formal-current-summary；重叠计数不相加，旧bbb外证不移植。

已补当前声明的本地执行不等于F08迁移/整轮完成：当前包、适用Windows随包组件/授权系统凭据跨进程与自建清理、外证/声明最终收束和F09/F11独审仍欠。macOS/Debian原生延期，代码/独审不免；干净Windows/no-Node/VM/小范围分发仍只在V01/V02到期。无新D2或真实Key/probe/DOI/model执行，不以离线验证恢复旧grant。

R4-01修复后的当前303ae85c…/0fae1402…已重新执行全部九叶及全源2808/2808；B09本地1572/1572但post2 blocked，其余叶范围/缺失外证同上，详rounds§9及当前formal-current-summary。没有用旧c6/3db/bbb报告或输出不变继承新身份；声明输入逐份对照、不减必测，严格A/F07/F08/F09/新包及适用实测/独审债务仍未豁免。R4为旧目标changes_requested，其后R5仅限定接受未变303ae85c的R4-01修复，不接受完整F03/F09/F11。当前行政同步只核原证据/source/build/声明输入，未重跑，不以输出不变推断新身份适用或激活组件复用；strict A及其余债务不变。

F03-C1其后修改生产report存储结构入口及添加实际schema/module/test/control：新719身份已重新执行全源2854/2854及严格A九叶，不沿用旧303结果；五外证post2仍blocked。该模块仅控制端结构验证，未改Host模型harness/SDK/候选schema或构建新功能包；新包/适用实证/声明和最终独审仍欠。该次新代码未获R5接受，其后R6 changes_requested，详rounds§11–12/status。

R6-01新54dd修改原存储结构模块及既有测试，不改声明清单但实际声明输入已变。当前analysis有1个重现deadline超时后停止执行，完整源码/九叶等尚欠；旧719全源/九叶及旧包/实证不能因其他输出相同而继承。新冻结只保留target GREEN和失败/未执行债务，不是假正式Green，严格A未切换。
