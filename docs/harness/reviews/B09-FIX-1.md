# B09-FIX-1 审查报告

## R1 — T07 代码与本地证据审查：changes_requested；真实验收仍需证据

- 审查记录时间（UTC）：2026-11-09T05:32:27.016015+00:00。
- 审查者可见信息：Pi 宿主中的 AI 编程助手；会话没有可独立核验的精确 provider/model-ID 或 Orca 订阅选择信息，**不冒称已认证为 GPT-6 Astra**，不自行切模型。沿用00人工身份边界，不另索认证材料。
- 独立性：本会话从本次审查指令开始，未参与 B09-FIX-1 的实现、测试编写或实测；没有沿用实现会话的操作上下文。仓库提供的实现摘要/交接是审查输入，不是本人实现经历。未创建其他 Agent。
- 操作范围：文件阅读、文本/JSON/哈希比较、只读 Git。**未执行项目测试、build、SDK/host/worker/collector、数据库连接或查询、网络、系统凭据探测/读取/删除、真实模型或收费操作。** 下述测试数均为核对已有原件，不是本审查新执行；两项新反例均为静态控制流结论，未运行复现。
- 仓库唯一写入为本报告。入场不存在此文件，故创建 R1；父轮 `reviews/B09.md` 的 R1～R6及所有旧失败原件保持不变。不修改源码、测试、status、Gate或历史证据。标准 read 工具不可用，使用宿主工作区内文件处理工具；没有安装/升级工具或改权限配置。

### R1.1 结论分层

| 范围 | 结论 |
|---|---|
| 当前 D1 响应路径代码 | **changes_requested：新增2项P2，见R1.3/R1.4** |
| 保存的本地执行证据与指纹 | 当前源/构建/声明绑定吻合；1767全源及九叶实际计数可核对，不能覆盖本次发现的未测分支 |
| T07真实运行就绪 | **尚未满足**；先修正两项代码问题并补当前回归/复审，不建议直接以付费实测探测这些缺口 |
| D2 / T08 / T09 | D2未授权；当前新源完整两case真实成功及证据复审仍缺 |
| 父B09 / 修复轮 / Gate | 仍 **review / blocked / needs_evidence**；不是测试全通过、轮次passed、Gate或发行批准 |

D1批准的2MiB及分层阈值本身不构成本次问题；本次发现是已批准护栏的执行缺口，不要求退回512KiB、提高2048或新增无关Gate。

### R1.2 精确目标与变更归属

先读ADR003、再读ADR002；核对AGENTS、status、B09-FIX-1全轮次/计划/issues、B09§33、父轮R5/R6、Harness计划B09及技术设计§4.4～6.2、ADR010/011和项目知识入口。

| 项目 | 入场核对值 |
|---|---|
| HEAD | `419323634caa5a0141882bf9567b378fd05209ee` |
| Git | `main...origin/main [ahead 1]`；29项tracked改动、249项untracked；index diff 0 bytes；`git diff --check` exit0 |
| HEAD binary diff | 1227729 bytes；`2cf7789dbcb524ac8dfa3922f0a49aebdac9076bd8b77704988785cdf76b40b3`，与交接完全相同 |
| 功能源 | `402f6b7319381f95505765657de6bdc6a6548c75129907abfee28fce7fccfd6a` |
| source / compiler inputs / outputs | **235 / 1646 / 135**；receipt为第136个实际build文件 |
| build receipt | `services/host/dist/build-manifest.json`；`cfe262bffb856c8af414df06758138d5f24b9e7434149077456e0a6b4766cc9b` |
| 当前证据根 | `artifacts/B09/B09-FIX-1/20261109T020828Z-d1-implementation/` |
| 父轮审查原件 | 106286 bytes；`be4e6685df8a3be37fd78c3e30483437ed73c0e394e8960b7102a597197d955d` |

1. 实际读取与入场baseline的逐文件diff，不只看累计HEAD diff。相对D1入场精确为 **20修改＋3新增**：12个既有功能输入改变、2个新功能输入、9份文档/状态。新增文件是 `response-budget.ts`、`response-budget.test.ts` 和 ADR011；前两份分别377/939行，已全文审阅。既有大量untracked不误算为本轮新文件；新模块/新测试不能由`git diff`自动覆盖，已另行读取。
2. 235源码逐hash无漂移，并按排序hash映射重新计算得到上述功能指纹；1646编译输入、135输出逐hash吻合receipt。23份公共变更的after hash全部吻合；250个实际声明输入hash仍一致。
3. `sealed-files.json`的10708项中，核对**10682项非数据库文件，零漂移**；26项SQLite/旁文件本审查不读/hash/query。Key脚本不在该清单，未读取/hash/copy用户`key.ps1`或副本。hash仅证明字节绑定，不是来源认证或操作授权。
4. 原Host/credential broker/store、SDK bootstrap及原隔离用例、collector/准入工具、SQL、Harness2资源、依赖锁未在本轮修改；status的非B09轮次及Gates与入场baseline一致。当前source不是旧380源，R6不能自动覆盖新parser。
5. 实际检查当前安装依赖和新Windows包中的三份相关SDK bundle chunk，字节完全一致；下述SDK短路/签名消费判断依据实际锁定分发代码，不是假定任意SDK版本行为。

### R1.3 B09-FIX-1-R1-01 · P2 · OpenAI终止短路可绕过已接收尾帧的最终校验

**位置：** `services/agent-worker/src/pi-adapter.ts:402–431`（仅EOF调用finish、cancel只转发）、`:683–721`和`:774–828`（成功done/receipt路径）；`services/agent-worker/src/response-budget.ts:131–137,151–187`（未完成帧仅在finish检查）。

**静态因果：**

- `responseGuard.write()`在当前网络chunk中解析完整帧，但可以留下`used > 0`的尾部；随后adapter仍将**整个原chunk**交给SDK。`finish()`只在下一次`reader.read()`得到`done`时调用。
- 锁定SDK的OpenAI stream见到精确`[DONE]`立即`break`，并把completion sentinel之后的cleanup异常视为非致命；不是必然再读一次HTTP EOF。实际bundle `chunk-CF5GWZHW.js:4`内有该分支，与可读依赖 `node_modules/openai/core/streaming.js:100–103,139–144`一致。
- adapter的`cancel: () => reader.cancel()`不校验已接收的尾部。即使预取已使`finish()`抛出错误，catch也只是把错误交给body controller并设置`lastBoundaryCode`；`active()`没有检查这个接收失败，后续SDK `done`和最终receipt没有独立核对响应校验状态。SDK已消费到终止标志时可能不再观察该body错误。

**复现条件（供实现会话授权后编写RED；本会话未运行）：** 在正常OpenAI文本或有效submit工具响应的**同一个已交付chunk**中，放置合法finish/usage和`data: [DONE]\n\n`，紧接未结束的`data: {`；上游随后EOF，或等待SDK取消。这个尾部已进入`responseGuard.write()`并计入接收量，不属于ADR011允许不再读取的后续网络数据。完整帧校验暂不处理它，SDK在DONE处结束，因此存在错误未传到业务层而继续工具/下一请求或返回completed的路径。工具场景再给正常第二回复即可暴露提交/continuation未被阻断的问题。

**影响：** ADR011声称的“已接收未完成帧/结束完整性在SDK消费前拒绝”并未在SDK提前关闭路径成立；纯解析器`parse(...).finish()`能拒绝，不能证明实际SDK接线也拒绝。不是凭此断言已发生线上坏数据发布或无限内存。

**最小修复：** 将接收校验终态/首失败显式贯穿SDK `done`、工具gateway/下一派发及最终receipt；SDK正常终止/取消上游时，也必须处理所有**已接收**的暂存尾部。不能只在cancel回调里throw后寄望SDK传播cleanup异常，也不能仅设置一个最终成功路径不检查的错误码。保持取消/绝对截止/相对期限/首因优先级及有限读取，不为等待EOF新增无限drain或延长原15秒。

**回归要求：** 实际锁定SDK+fake fetch/本地回环覆盖“DONE同chunk＋未结束尾帧”、DONE后已经预取到的非法帧、EOF/早cancel两分支及正常短路对照；断言无成功receipt、工具/continuation未放行、真实reader取消/worker受管退出。原测试`response-budget.test.ts:506–539`只覆盖缺结束/坏参数等，`:838–871`的相关尾部检查是直接调用`finish()`的纯解析测试，未覆盖此消费短路组合。

### R1.4 B09-FIX-1-R1-02 · P2 · Anthropic初始签名/隐藏思考未进入thinking累计护栏

**位置：** `services/agent-worker/src/response-budget.ts:281–311`，对照`:319–322`。

**静态因果：** `content_block_start`的`thinking`分支只计`block.thinking`，忽略`block.signature`；`redacted_thinking`仅作为任意kind登记，不计其`data`。后续`signature_delta`却会计入thinking。锁定SDK实际接受两种初始内容：`anthropic-messages-5FHV3XZG.js:6`把前者signature、后者data保存为`thinkingSignature`，并构造thinking block；可读对应为`pi-ai/dist/api/anthropic-messages.js:520–539`。所以这不是SDK不消费的纯元数据。

**复现条件（静态，未运行）：** 合法message_start之后，发送一个`content_block_start`，内容为`{type:"thinking",thinking:"",signature:"x"重复32769次}`，再正常block_stop、短文本块、end_turn/message_stop；或以`{type:"redacted_thinking",data:"x"重复32769次}`替代。单帧仍小于65536、总量小于2MiB、帧数及合成usage均可在其他限额内，但本模块thinking累计仍为0，完整性检查可通过，SDK保留该内容。拆成多个小签名块或跨响应也可绕过累计32KiB。

**影响：** 与ADR011将Anthropic思考/签名纳入保守32KiB护栏的语义不一致，同一内容只因位于start而非delta即可绕过该层。2MiB原始总量与时间护栏仍在，不能夸称无界内存或密钥泄露；但不能把它当完整D1分层保护通过。

**最小修复：** 对SDK支持的初始thinking签名及redacted thinking数据使用同一run级thinking计量（严格验证类型），或对未支持的该形态在SDK前明确拒绝。保持不同block/响应的代理对边界，不把opaque思考当普通未知字段而免计，也不提高阈值。

**回归要求：** 两类初始值与signature_delta的-1/恰好/+1字节边界，多个block/响应累计、UTF-8及非法类型，至少一组实际锁定SDK负例；要求超过上限无成功receipt/新派发，诊断仍仅固定枚举/计数、不含签名或思考正文。当前新增测试没有initial signature/redacted_thinking用例；正常thinking文本/纯delta GREEN不能代替该分支。

### R1.5 保存验证原件复核（不是本会话运行）

| 原件/执行层 | 核对结果与限制 |
|---|---|
| 公共首轮业务RED → GREEN | `response-budget-red-tests.json` 69/35/34 → `response-budget-green1-tests.json` 69/69；不是环境错误冒充RED |
| 扩展与BOM负例 | 113/110/3（HTTP400两协议＋header-only delta）；115/113/2（BOM-only空帧）；失败原件保留 |
| 首次B09目标 | 489/482/7，零skip；6个旧政策/缓存夹具＋1个原SDK隔离超时。随后488/488明确子集不覆盖该SDK必测 |
| 首次全源 | 1764/1757/7，零skip；6个provenance及1个迁移构建夹具缺新增输出。SDK当次通过不使整份full1变Green |
| 最终全源 | `full2-tests.json` **67文件1767/1767，0失败/skip/todo**，实际assertion数一致；原配置命令未带test-name过滤/bail/loader，NODE_OPTIONS/NODE_PATH unset |
| T05 | 当前8相关文件203项均在full2通过；11私有控制与浮点断言纠正另列，不加进1767，不冒称整个真实collector运行 |
| 新Windows包 | 7692 payload文件/134组件；Node24.22.2/hash `1c331340fa6cac5e4294725959070a143fa0507195a78ad77eed7943f719aac9`。本审查只hash核验，不执行node探针 |
| 包内SDK/CLI/SQLite | 保存报告覆盖default/diagnostics两入口、两PDF、两协议loopback、缓存及人工四字段/分类、独立Node读回2papers/2runs/14cards/14revisions，integrity ok/FK0；明确memory假Key、非真实provider |
| 包内细SSE与fail-fast | 两协议首响应各合成800000 bytes，次响应1119/696 bytes；另两协议×首length/工具schema错4控制均1请求，无直接发布Run/Card；不是线上SSE还原/账单 |
| 新解析报告 | 当前402源的13份自造解析、独立读回及取消超时守卫；B05正式post接受 |

正式九叶的`result.json`、`tests.json`和命令原件逐项匹配；全部实际测试零fail/skip，但post缺证据的叶仍blocked：

| 叶 | 测试 | 出口/结果 |
|---|---:|---|
| B01 | 53/53 | 0 |
| B02 | 151/151 | 2，Windows当前正式外部证据缺失 |
| B03 | 58/58 | 0 |
| B04 | 241/241 | 2，当前真实DOI证据缺失 |
| B05 | 261/261 | 0，含当前解析post |
| B06 | 118/118 | 0 |
| B07 | 135/135 | 0 |
| B08 | 325/325 | 2，当前真实provider证据缺失 |
| B09 | 496/496 | 2，`B09_EVAL_REPORT_REQUIRED` |

- 九叶共同normalized manifest为`f38c3ffae63aee317a392a662fa276a2b2b2c1fac132b5959800166e3f9d20bb`。映射只增加新模块/测试来源，B09增加新测试与ADR011；旧testFiles无删除、Gate/超时/post政策未放宽。9叶数与1767是重叠执行，不相加为unique覆盖。
- 测试diff显示旧512KiB负例按批准D1改为2MiB并增加合成封装padding；缓存测试增加固定policy，构建夹具补新required output，未删除旧输出守卫。新增主文件115、managed诊断5、required-output参数化1；旧测试一项标题改名保留其断言。
- 原SDK target1的15032.019ms父超时与后来原配置恢复分开。full1/full2 case耗时约2025.230/1850.980ms；full2独立native诊断1836.8804ms/status0、ready/stopped及main-complete可核对。**这些只证明对应执行恢复，不证明历史PDF/SDK/真实MODEL_TIMEOUT根因已修复或冷启动稳定。** 适用必测再失败仍恢复blocked、最小取证、按两次同类无新证据停止规则处理。
- 四个外部post缺口不靠当前memory/loopback补齐，不重开旧B02/B04/B08授权或推翻其历史限定通过；本次也不凭这些缺口要求无关的新收费/凭据操作。

### R1.6 其他边界及保留项

1. **可限定接受的实现部分：** 固定Object.freeze政策完整进入cacheKey；原Harness2资源/schema身份不变，旧cache不被当新政策。单帧写入前限64KiB、raw跨HTTP累计、全部帧计数、UTF-8/代理对及参数JSON检查有实际代码和负例。上述接受不覆盖R1-01/02。
2. **R5与旧发现：** Host在worker-boot观察后仍复查`failure || !allowed()`；Worker最后active后立即调用originalFetch，再观察fetch-start。当前26条dispatch用例保留且在full2通过，未发现本轮破坏原两处整改。保留R6代码限定确认；**本次不关闭R5-01完整验收或E01**，T09仍到期。R1三P2与R4对L05的历史限定关闭不无依据重开。
3. **凭据/网络/诊断：** 没有扩大领域工具、资源发现、端点/重定向/TLS、system凭据权限、原deadline或自动重试。接收限制失败diagnostic维持固定枚举/精确阈值、usage null，旧512KiB诊断不能正规化为新政策。两项新缺口不被描述成已证实凭据泄露或未经授权provider访问。
4. **持久化/产品契约：** 本轮仅context-builder加入cache政策，没有改公共IPC1/SQL、历史标题/发表时间/作者/第一单位及人工修订、EvidenceBlock/PDF版本/页索引、AI与human可见头保护/宿主原子发布。既有针对性回归与包内报告有效于其场景；新SSE失败仍须守住“无成功receipt/不得发布completed”。不称整产品或B13科学支持正确率通过。
5. **备份GC：** 本轮未改备份/GC实现；一致快照前保护、对象固定、manifest最后提交及恢复新目录仍按B11/B12等后续范围验收，不以缺尚未到期业务制造本轮P2，也不写已验证备份恢复。
6. **平台：** ADR003→002保持。Windows开发机可提供真实包报告，但包内runtime与适用系统凭据跨进程读/仅自建条目清理仍需真实证据和单独授权；当前memory假Key不是这项验收。macOS/Debian共享代码/契约审查仍必需，本次通用TS未添加平台分叉，native仍deferred_by_user而非passed。clean/no-Node独立VM与小范围分发、签名、三端Actions Release产物只在V01/V02到期；构建不等于功能验证或发布授权。
7. **真实证据与历史用量：** D2未给、所有旧grant及名义余量关闭；旧failed report仍failed、unknown总量仍null，conference成功子集不拼成两case，8请求/65536tokens/$0.10保守预留不是消费或可复用余额。历史报告/ledger/attempt哈希保持，不为补历史账单续发请求。

### R1.7 交回原实现会话

1. 登记新增 **B09-FIX-1-R1-01/02（P2）**，回到T04→T06：先在已授权本地范围建立实际SDK/受管路径RED，再最小修复。保持政策值、SDK/输出/PDF期限、工具/schema、凭据/网络边界，不修改vendor、不放宽负例。
2. 对新目标重新绑定源/构建/当前定向与全源、新包/适用声明回归，再交独立复审。本报告不授权本审查运行复现，也不替实现会话更新任务/status。
3. 两项修复和T07代码就绪确认后，仍须用户另行D2，才能执行一次collector的完整两case真实验收；失败首错停止、未知账目及关闭权限如实保留。T09再核验E01/R5完整验收及历史风险，不由实现会话自批。
4. 当前结论 **changes_requested + needs_evidence**，B09维持blocked。停止于此交接，等待用户返回原实现会话；不自动Agent/模型/Key/API/Git/B10/Flutter/Gate/CI/Release。

### R1.8 目标文件哈希附录

以下after值均为本审查实际重算，before及精确改动归属见证据根`baseline-files.json`、`changed-files.json`、`review-fingerprints.json`。不把新报告纳入其旧封存，也不回写旧清单。

| 本轮公共文件 | 相对D1入场 | 当前SHA-256 |
|---|---|---|
| `AGENTS.md` | modified | `783db7a26e133726c06a43c1e7b2bc95e68d82f8f743a5e489969885a0ba94fa` |
| `README.md` | modified | `0a03b57299064ed8fbdbb8a9e216d98c5fa84ae40d68ce0e3a54b522ce79679f` |
| `docs/adr/010-analysis-harness-and-validation.md` | modified | `50a6420d6cc8a306be04c883f9fc1987aa3b14aec39d4522b01bdfca059af0e8` |
| `docs/adr/011-bounded-sse-response-policy.md` | new | `a6b08a80f03cbb16b2f809fdf606e0476332c10ad3cd6017e00809481066fa29` |
| `docs/harness/inputs.md` | modified | `b5834cd899dc0188c6e8ffd713980a20c081772e2cc6482802a741b1336c5f9a` |
| `docs/harness/project-memory.md` | modified | `6f09cd786ce675ee9fc496666c9f3198ba0eb938fe5dbc43c4b67a6bb63eee33` |
| `docs/harness/rounds/B09-FIX-1.md` | modified | `015933e35e535f583de3075b789a95c8bd5abb3a1751a375bc7b4b1df6600d3e` |
| `docs/harness/rounds/B09.md` | modified | `8aa3af844fdeeea2304b55fb912952fd324e2751198a493173018ba02763e3fd` |
| `docs/harness/status.json` | modified | `9573068b4fbb0aa8bbb7b646ba18162eef0146b511ec584aa40b3455a0c643e3` |
| `packages/contracts/src/model-security.d.mts` | modified | `72d2e1b3fa4f5ad11a4b172e26bbd018940ed6b1bd5cd7f082997833d224a296` |
| `packages/contracts/src/model-security.mjs` | modified | `737d77f37742ace925e9375580665e6b67602c23fec32d758e8061926bd9198f` |
| `services/agent-worker/src/pi-adapter.ts` | modified | `35bd6dbd672cfa7f5b2d1eb92d1cdf4eb627b3c1b4144d06ff1e7018fa7a829a` |
| `services/agent-worker/src/response-budget.ts` | new | `587c18f6f4d910f83650dfd34b3116007e03fbe2262fe73c8e650f8c107bf506` |
| `services/host/src/analysis/context-builder.ts` | modified | `9fc1e9156de9a2bb13df24a1afca7a3d37222a04ae1296531ce1b1f8e520e07a` |
| `tests/analysis/compact-harness.test.ts` | modified | `3ca4f4b7ef159764a060cc40f8d1c9fdf62bb261f5293794029e48489bad5705` |
| `tests/analysis/failfast.test.ts` | modified | `889ab1c3ce365e4d7d238227c29fab2f319ccb6a1b0f44f7ab39ec584e543374` |
| `tests/analysis/non-thinking-policy.test.ts` | modified | `e3493b95775668c9f84410bac3ecc5c71e9739e20d28251f8119d49bc955ea06` |
| `tests/analysis/output-diagnostics.test.ts` | modified | `0172ad7bf1844126a470e789094da77fd78cd13cb13a93977cc6c63856aac693` |
| `tests/analysis/response-budget.test.ts` | new | `4dfccfd0246b27e15fd1d21d4df1288a02ab1d1fe1f0a9ae137fc7ef641c7726` |
| `tests/platform/r1-regressions.test.ts` | modified | `aa9b8834648dd00264d62a64c9f0b1cc560493aa8b75d5368c29764063c9f915` |
| `tests/storage/migration-text.test.ts` | modified | `bc84afd6c096bd3370e38f341a2438c2de0d0f40346055258239eaa82f69b7ad` |
| `tools/build-provenance.mjs` | modified | `8011f66bb1b7ce7e49a6921623606dd4a5697e5bacf5be8f5a9a7f496ee36bff` |
| `tools/harness/rounds.json` | modified | `f72f6c542695d6b2319528240b8cec629eed6454aee3f1ad65d123fe5d7601f0` |

关键证据与实际SDK分发（只读核对）：

| 文件 | SHA-256 |
|---|---|
| `artifacts/B09/B09-FIX-1/20261109T020828Z-d1-implementation/review-fingerprints.json` | `a8d1a8d8dca4dca553714154a8130780be76300fb09c087a3fe473551ead7e26` |
| `artifacts/B09/B09-FIX-1/20261109T020828Z-d1-implementation/sealed-files.json` | `16e423784f8b4c04cdaa8488d9528320327ff6acb39b1282cd1d3765160993e8` |
| `artifacts/B09/B09-FIX-1/20261109T020828Z-d1-implementation/t06-validation-summary.json` | `8628f429ffb50e4d806ab926a18a2d8ad4d86a9e90a409a8d0f6f81d58a8c6fa` |
| `artifacts/B09/B09-FIX-1/20261109T020828Z-d1-implementation/full2-tests.json` | `21f1359db07753d791315ffae03537b97ac452c9d9415feac7f0923d5021d626` |
| `artifacts/B09/B09-FIX-1/20261109T020828Z-d1-implementation/full2-command.json` | `bbe2e518b14420ad0ce6fea346efa5574df49a6f697532fc2f07b7f5ac4b9f1e` |
| `artifacts/B09/B09-FIX-1/20261109T020828Z-d1-implementation/native-cli/native-cli-report.json` | `070c9164f38a9706a0a6c7d721e5baec13e992b10e8bd2435d8425c1aa56b4b7` |
| `artifacts/B09/B09-FIX-1/20261109T020828Z-d1-implementation/native-fine/native-cli-report.json` | `a46afe1a7ef056ae793cdd85518fdb80b379f1a5f71cd6df78286bcaa80755fa` |
| `artifacts/B09/B09-FIX-1/20261109T020828Z-d1-implementation/native-failfast/report.json` | `903095e84fcb4510fb904b1f7f923ee7d97e64aad6966b6a7acfe9a174597c11` |
| `artifacts/B09/B09-FIX-1/20261109T020828Z-d1-implementation/parser13/report.json` | `a327f1e7cbdf85a91fc9d956bb9c116fef132f01fb5ead82c4ca8c4a1d9afabb` |
| `artifacts/B09/B09-FIX-1/20261109T020828Z-d1-implementation/sdk-risk-recovery.json` | `d5cae7c4f86c9b2d18169cda89505785fb53ddcc7b779c600c9be0d942378766` |
| `node_modules/@earendil-works/pi-coding-agent/dist/bundle/chunks/chunk-CF5GWZHW.js` | `7f9318ab1ffb8790307f100b13710731d409147788ceca33f4a1eed223f17454` |
| `node_modules/@earendil-works/pi-coding-agent/dist/bundle/chunks/openai-completions-27RKPL37.js` | `243dd1a344d81e1758b155e58e53a0109bedb2178ae87c5b25481a425ffe965e` |
| `node_modules/@earendil-works/pi-coding-agent/dist/bundle/chunks/anthropic-messages-5FHV3XZG.js` | `6bc2c44ea94245b62a7eb249933bbae30d4237ac4af7b77011c1f7bdc0540d9a` |

原源码、测试、状态、Gate、父审查、证据均未由本审查修改。新反例未执行的边界已明确，不把静态路径推导写成实测RED，也不把保存的GREEN写成本会话测试通过。


---

## R2 · R1两项整改续审：当前代码/本地证据限定通过，整轮仍 needs_evidence

### R2.0 身份、独立性与结论

- 审查记录时间（UTC）：`2026-11-09T11:11:46.165969+00:00`。
- 身份：Pi宿主提供的AI助手；**这是原R1独立审查上下文的续审，不是新建的第二位审查者**。本上下文未参与B09-FIX-1实现、此次整改、测试编写或实测；实现交接仅作为审查输入，没有转入实现上下文自审。无法从可见工具独立核验精确provider/model-ID或订阅选择，不冒称已认证为GPT-6 Astra；未切模型、未创建Agent。
- 本次操作限于只读Git、文件阅读、差异/JSON/哈希计算及追加本报告。**未执行测试、build、SDK/worker/host/collector、数据库连接或查询、外部网络、模型、系统凭据探测/读写/删除。** 以下执行数来自保存原件的核对，不是本人重跑结果。未读取/hash/copy用户`key.ps1`及其副本，未修改源码、测试、status、Gate、父审查或历史证据。
- 原R1前**22721字节**及SHA-256 `24e6a9aea06a509f666252f25c4b65fb889a426d08beba4333ead45973bd34fc`完整保留。本节针对新目标的整改结论，不撤回/重写R1在旧402f目标上的发现。

| 审查项 | R2结论 |
|---|---|
| `B09-FIX-1-R1-01` 已接收尾帧/SDK提前终止 | **closed（当前代码及本地证据范围）**，见R2.3 |
| `B09-FIX-1-R1-02` 初始签名/隐藏思考漏计 | **closed（当前代码及本地证据范围）**，见R2.4 |
| T07代码与离线就绪 | **限定通过**；本次审阅范围未发现仍阻止申请D2的新重要代码问题。不是保证真实供应商响应必能通过 |
| T08真实运行 | **blocked / needs_evidence**：D2未授权，当前源完整两case真实成功及正式只读准入0仍缺 |
| T09完整独立验收 | 未执行；R5-01完整验收、E01和历史风险处置不能在本节提前关闭 |
| 父B09/修复轮/Gate | **仍review/blocked/needs_evidence**；本报告不修改状态，不批准任何Gate/发行 |

### R2.1 当前目标、真实工作树与绑定

证据根简写`E`指`artifacts/B09/B09-FIX-1/20261109T055239Z-r1-remediation/`，入口为`artifacts/B09/current-fix-1-work.json`，交接阶段为`awaiting_T07_R1_remediation_rereview_D2_not_authorized`。

| 项目 | 本次核对值 |
|---|---|
| HEAD | `419323634caa5a0141882bf9567b378fd05209ee` |
| 工作树 | `main...origin/main [ahead 1]`；29个tracked改动、251个untracked文件；index diff为空。不是干净checkout |
| HEAD binary diff，排除受保护`key.ps1` | 1273023字节；`d14fb3cf14c763048636ff11c42e10d2a61b3fd9264674bf2bdf52b10d87cadd` |
| 功能源指纹 | `b312f9f92df3f57e890146f194391b7497ef28e1572b5e8d8e28b47ca4ae58a8` |
| 来源/编译/输出 | **236源文件、1646编译输入、135输出；加receipt共136构建文件** |
| 当前build receipt SHA-256 | `45c0af524485a50f0f9cee8dc5abd8f01c9accad70161300ccb5f95a68c43aa9` |
| 九叶normalized manifest | `81bace0b7d8e233c15653007cbc16615ab2378b6788f94ec928ab6f699d2d28f` |
| 新Windows包 | `E/windows-x64/后台 包 & R1/`；7692 payload文件、134组件 |
| 包内运行时 | Node `v24.22.2` / SQLite `3.53.4`；node.exe SHA-256 `1c331340fa6cac5e4294725959070a143fa0507195a78ad77eed7943f719aac9` |

核验方法与限制：

1. 已按ADR003→ADR002读取平台边界，结合AGENTS、status、B09-FIX-1轮次/计划/issues、ADR010/011及父B09/R1～R6核对本次范围。实质变更后不能借原402f的R1或父R6声称自动通过；本节依据重新绑定的b312目标。
2. 不只看Git tracked diff：检查当前untracked源码/测试；相对本次入场baseline的**14项公共增量**与交接一致，其中生产改动仅`pi-adapter.ts`、`response-budget.ts`，新增完整读取的`response-integrity.test.ts`，其余为映射及10份元数据。该14项不是把相对HEAD的全部历史dirty改动归给此次整改。
3. 对源码目录独立枚举，按既有排序/hash规则重新计算236项源指纹，与receipt完全一致；逐项校验1646编译输入、135输出，没有漂移。未导入或运行项目provenance模块。实际依赖的三份SDK bundle chunk及新包副本与R1记录的原字节相同，没有vendor整改或换SDK。
4. 封存中核对**10872项非数据库文件**无漂移；按保护边界跳过74项数据库/sidecar匹配项，不读取/hash/query它们。这不是声称10872+74全部核验，也不是认证签名。250项公共交接输入及236项受保护公共文件核对无漂移；再从九份正式`result.json`合并得到**251项声明输入**，与当前文件hash一致。不同集合含义不混算。
5. 新包7692项payload重新逐项hash无漂移，随包receipt与当前构建receipt相同。包内运行/独立读回只读保存报告；审查者未启动包或查询SQLite。只读`git diff --check`为0；未执行Git写操作。

### R2.2 最小范围与不变量

- `tools/harness/rounds.json`相对整改baseline仅给implemented轮次`sourceFiles`及B09 `testFiles`增加`tests/analysis/response-integrity.test.ts`，没有删除原测试、放宽post/Gate策略或修改groups/gates。保存B09定向命令的26个测试路径与当前映射精确相符。
- 批准D1政策仍为session累计响应2097152 bytes、单帧/未完成帧65536 bytes、8192帧、参数累计65536 bytes、text/thinking各32768 bytes；未回退旧512KiB，也未再次提高阈值。原提交/schema 24576、每响应2048输出、SDK15000ms/PDF5000ms、费用/全程/授权截止/取消和权限不变。
- 既有政策已进入cache身份，本次只是让既定政策在遗漏路径生效；没有重标旧报告、旧缓存或重开closed grant。Harness2资源、host提交/持久化、collector/正式准入、SQL、凭据存储、产品IPC1、原SDK bootstrap/原隔离用例及依赖锁均未在此次整改修改。
- 原R5派发保护仍在：Host于worker-boot观察返回后复核允许状态；worker最后active后立即调用originalFetch，随后才发fetch-start。新增finalization没有把同步诊断sink重新插入最后检查与实际fetch之间。现有26条dispatch用例在当前全源/定向/叶报告中保留；这支持代码防回归，不替代T09的完整关闭。
- 其余rounds及Gates与此次baseline相同。历史四字段/分类来源、人工修订、证据页/坐标及库原子提交没有被响应层绕过；当前保存的本地业务回归仍在，但不能据此宣称全部产品或科学质量验收。备份GC/恢复未改，后续到期范围不提前冒充完成。

### R2.3 B09-FIX-1-R1-01 · P2 · 当前关闭依据

**整改位置：** `services/agent-worker/src/pi-adapter.ts:250–332,427–501,536–559,751–790,843–846,895–942`；纯parser最终检查仍在`response-budget.ts:131–139`。对应新测试`tests/analysis/response-integrity.test.ts:302–398`。

静态检查确认以下链路，而非只凭GREEN：

1. 新增run级`receiveFailureCode`，`receiveError()`先遵守既有window/cancel、relative timeout、sticky工具失败及已有接收首错，再保存固定接收错误；`active()`同步检查它。输出上限仍仅生成既有枚举/数值诊断，原文/签名/Key不进入该诊断。
2. 每个body保存唯一finalization promise、当前`inFlight`读取和非阻塞停止函数。SDK cancel或done时，先停止新的读取，再等已经交付的read continuation完成计量/校验，然后调用parser `finish()`。**已经交付、尚未进入continuation的chunk也会校验**；不能因stopping而当成未读网络字节丢掉。
3. `reader.cancel()`的底层promise不被等待；pending read按WHATWG关闭语义解除，不做无限drain、不等远端EOF。cancel抛拒绝/永不settle不再阻塞接收终态检查。仍保留原授权/取消/deadline检查，没有加时或外部重试。
4. `done`在向SDK上层推送成功终态、触发工具前显式await finalizers；两个工具gateway、session idle之后及最终receipt前再复核。底层body/cleanup异常即使被SDK吞掉，接收首错仍会阻断成功、下一stream/fetch或gateway。finally也停止已有reader。不是仅在cancel里throw或设置一个成功路径不读取的lastBoundaryCode。
5. 已完整且合法的DONE允许停止读取之后尚未交付的网络数据；不会主动为验证不存在的尾巴继续读。已交付的完整注释帧仍计数且允许；已交付的不完整尾帧或post-DONE data必须拒绝。这一边界与ADR011一致，不能扩大成“网络上任何以后发送的字节都已审计”。

保存的实际锁定SDK+fake fetch用例覆盖：文本/有效submit两种响应、同chunk DONE后`data: {`、预取的非法data帧、EOF与stall、正常DONE的stall/cancel-reject/cancel-pending、正常工具后续、完整尾注释、取消/过期优先级及有效framing下length先阻断工具。负例断言无成功receipt、仅1次fetch、0 gateway、无tool-start/model-settled，并检查实际reader交付/取消；不是只直接调用纯parser `finish()`。

新包内另有5个OpenAI负例和2个正常对照，使用实际ModelService/受管worker及本地HTTP，见R2.5。明确不把一次server write当成任意TCP/Fetch分块的证明；精确同chunk/预取由公共fake-fetch控制。原R1静态反例现在有失败先行、同测试GREEN和包内负例支持，**R1-01在当前代码/本地证据范围关闭**。

### R2.4 B09-FIX-1-R1-02 · P2 · 当前关闭依据

**整改位置：** `services/agent-worker/src/response-budget.ts:37–47,50–69,207–208,293–303,325–328`；新测试`tests/analysis/response-integrity.test.ts:400–612`。

- `thinking`初始`signature`若存在进入同一owner.thinking；`redacted_thinking.data`必须进入同一计量，不再作为SDK不消费的未知元数据豁免。共享Utf8Counter严格要求字符串，null/number/boolean/array/object拒绝；redacted缺data拒绝，初始signature缺省仍允许后续正常signature_delta。
- key含response序号和block index；初始signature和其signature_delta使用同一`signature:index`，而thinking正文、signature、redacted三类字段分开，不跨block/response误合并代理对。总value仍跨同run的全部HTTP响应累计；没有每个block/response重置预算。
- 保存用例对initial-signature、redacted、signature-delta均覆盖32767/32768/32769 bytes、多个block及多个HTTP响应累计、逐字节UTF-8传输与非法类型；另覆盖同签名初始/增量代理对、正文与签名隔离、跨block/response隔离、四种thinking来源混合累计。
- 实际锁定SDK负例证明32769在gateway/continuation/成功receipt之前被拒绝，诊断为thinking_bytes/32769/32768/usage null且不含opaque marker；精确32768有正常对照。后补2个text-only实际SDK负例补足无工具时的receipt路径；前一个合法gateway不被倒写成未发生，但后一个响应越界不返回成功receipt。

原R1漏计路径已在SDK消费前计入既有32768预算，**R1-02在当前代码/本地证据范围关闭**。这不代表真实Anthropic供应商已验收，也不把合成usage当账单。

### R2.5 已有执行证据核对（本会话不重跑）

已核对对应command、原始Vitest JSON/具名断言、原件hash和实际helper，而非只采信汇总中的passed：

| 保存执行 | 核对结果与等级 |
|---|---|
| 公开业务RED | `r1-red-tests.json`：76总/28过/48失败/0skip/todo，1文件，exit1 |
| 同76条GREEN | `r1-green1-tests.json`：76/76，exit0；当前新测试相对RED副本仅追加后述2条，不放宽原76条断言 |
| 邻接回归 | 310/310，6文件，0skip，exit0 |
| B09定向 | 574/574，26文件，0skip，exit0；含当前新增78条 |
| 当前完整源码 | **1845/1845，68文件，0失败/skip/todo，exit0**；原1767具名出现多重集无删除，新增78，不把重复运行相加成覆盖 |
| 构建/类型/格式/有限扫描/重复构建 | 当前保存记录及九叶相应步骤为0；不是安全审计或发行验证 |
| parser报告 | 新源13个自造样本比较passed；不是13篇真实论文的质量验收 |
| 新包SDK | default/diagnostics两模式status0；原15000ms及隔离断言保留；约2106.344/1911.5023ms |
| 新包普通/细SSE CLI | 两PDF、双协议loopback、缓存和人工来源保护；各自独立Node读回2papers/2runs/14cards/14revisions、integrity ok/FK0、payload不变。均memory假Key/非真实provider |
| 新包原failfast控制 | 4个本地控制通过；不重解释历史线上错误 |
| 新包R1专用控制 | **12个：8负/4正，13次本地HTTP、12次实际host worker-close、12份独立Node只读结果**；payload不变，详下文 |
| T05失败记账 | 203个适用公共用例在当前full内、11个私有控制另列；旧失败报告只读准入exit2/`B09_EVAL_REPORT_INVALID`。无live collector、未把unknown totals补0或复原账单 |

RED的48失败中，47为业务断言；另1条是**显式永不resolve的fake reader.cancel**使“有效DONE不应等待cleanup”的用例达到原15000ms测试上限，名字为`...valid DONE short-circuit ... cancel-pending cleanup`。这是受控清理阻塞的失败，不是原SDK bootstrap环境超时，不拿它解释历史启动风险。实现helper的两次字段名读取错误（compilerInputs/files形状）另存`helper-errors.json`，不充业务RED。

全源保存命令为核验Node24.22.2运行`node_modules/vitest/vitest.mjs run --config vitest.config.ts --reporter=json --outputFile=.../r1-full-tests.json`；约290384ms、outerTimedOut=false、NODE_OPTIONS/NODE_PATH unset。原SDK必测在当前target/full分别约1952.787/1789.559ms通过。没有从旧Green推定此新源通过，但也**不能从当前正向推定历史PDF/SDK/真实MODEL_TIMEOUT触发因素已修复或冷启动稳定**；适用必测再失败仍blocked/最小取证，不加时、不盲目重跑。

包内R1 helper `E/native-r1-integrity.mjs`实际装载包内ModelService、ImportService、ParserService，使用自造PDF和memory假Key/loopback；命令exit0、23754ms。8负例仅1请求、无tool-start/成功receipt/staged candidate；worker-close实际code1；4正常对照code0，其中正常工具对照2请求并只返回暂存candidate。所有12库的独立Node报告integrity ok/FK0、analysis_runs/cards均0，且helper记录前后hash不变。**这组控制没有执行最终分析发布，0 runs/cards不能扩写成完整业务提交或真实两case成功。** 审查只读该报告与helper，未打开这些数据库；实际worker-close证据不回填旧workerExited未知字段。

九叶正式报告逐项区分tests与post：

| 叶 | 实际tests全过/总数，均0skip | 保存整叶结果 |
|---|---:|---|
| B01 | 53/53 | passed / exit0 |
| B02 | 151/151 | **blocked / exit2**，windows-acceptance缺当前正式证据 |
| B03 | 58/58 | passed / exit0 |
| B04 | 241/241 | **blocked / exit2**，public-doi-acceptance缺当前真实DOI证据 |
| B05 | 261/261 | passed / exit0，当前parser post0 |
| B06 | 118/118 | passed / exit0 |
| B07 | 135/135 | passed / exit0 |
| B08 | 325/325 | **blocked / exit2**，live-provider-evidence缺当前真实provider证据 |
| B09 | 574/574 | **blocked / exit2**，analysis-evaluation-evidence / `B09_EVAL_REPORT_REQUIRED` |

不把四个post2计为整叶passed，也不把这些脚本状态冒充历史轮次被推翻或新Gate。SDK风险汇总中`formalB02B09Passed`按上下文仅是两叶内原SDK用例通过，不是两份整叶通过。旧DOI/provider/凭据授权不因此重开；当前T07代码就绪允许保留这些真实证据缺口，具体到期义务仍按各轮/Gate与用户授权处理。

### R2.6 未关闭事项、平台与交回原实现会话

1. **D2仍未授权。** 本报告不是Key/probe/付费模型权限。所有旧grant/名义余量继续关闭；保留Key不是读取许可。下一步可由原实现会话准备最终source/build/dataset/完整config及一次collector/两份合成外发、指定system条目只读和探针/保留Key、新窗口与累计预算的无秘密摘要，向用户申请D2；不得直接执行或复用approved JSON。
2. T08必须是当前目标完整两case成功、完整receipt/usage表达、比较、独立进程读回、真实worker退出及正式只读准入0；首错停止并关闭授权/余量，unknown保持unknown。不得拿本地包内2case或12控制替代，也不以调整2048/期限或盲目重试换Green。
3. T09仍需未参与实现/实测的独立上下文核验最终证据，决定R5-01完整验收、E01及历史可靠性风险的限定处置。原R1～R6、失败/部分成功、unknown用量和保守预留非消费的边界全部保留。本R2只关闭修复轮新报的两项代码P2；不提前宣布父轮passed。
4. ADR003→ADR002保持：有Node的Windows开发机真实包可作为B02/B13/G-B适用证据的一部分，但**包内运行时、适用真实系统凭据跨进程读/仅自建清理及单独授权**不豁免。本次memory控制不满足该凭据验收。干净Windows/无预装Node独立VM与小范围分发在V01/V02到期；macOS/Debian原生延期不等于通过，同源代码与独立审查不能省略。本次共享TS边界没有新增平台分叉，不声称两端native运行。
5. 签名/三端Actions Release产物只在发行阶段要求；构建不等于功能验证、发布许可或Gate批准。B13科学支持正确率未由本地词面/合成数据证明。不自动B10/Flutter/Agent/切模型/Git/CI/Release。
6. **交回原实现会话登记本R2。** 若仅同步状态/入口元数据，应按实际受影响输入补声明回归，不把本报告写入当重新跑测试；若实质代码再改，回T04/T05→T06→独立复审，不能沿b312的结论自动覆盖新源。本审查不代改status或执行下一步。

### R2.7 本次精确文件与证据索引

以下SHA-256在追加本节时从实际文件计算；hash用于绑定，不是身份认证。14项公共增量相对本次整改baseline；R1历史报告不列为实现改动。原R1及父审查保留，旧封存不重写。

| 当前公共文件 | SHA-256 |
|---|---|
| `AGENTS.md` | `18aab5ab48dbcf2ec3d36b90df6c4b93aa5f05580e7f7ba321658915d5675244` |
| `README.md` | `f64cd0f2eba5c76b3848d82987916b7a0cab3d97dc759b01ab73b5731391d606` |
| `docs/adr/010-analysis-harness-and-validation.md` | `bdf2b821b6971335598f0e02a9dca0d74eb1f42d9317e123bf6958bc02fb1801` |
| `docs/adr/011-bounded-sse-response-policy.md` | `b3a2fbaaf44e7f9b8e93918b7d40d8646c98737eb3ceb7658c5b8eaddd9bc24c` |
| `docs/harness/inputs.md` | `a33d3632ecaf749b6027b0a6415d0bcf642225789d1006aa326935c10611a496` |
| `docs/harness/project-memory.md` | `92c29c14e167be6ce8bd2af3968239d44e697b2b67ee2bc6a4cd6d698d9b7bc6` |
| `docs/harness/rounds/B09-FIX-1-issues.md` | `3c232199d323a30fabb839e9cb34a944e7cd45cc6809841269cb4c42715a0fd5` |
| `docs/harness/rounds/B09-FIX-1.md` | `e507784def5b17a63d89bffa321aa32496d240c46354e15f306f8cbdcaffd040` |
| `docs/harness/rounds/B09.md` | `7241f753371015e2777fc2bf9e06e369f8cddefb9b1568d41fba75dabf40abd6` |
| `docs/harness/status.json` | `ae17a732efd2e98f8a0975f13c44650a7855426f1f073a47b5ce8bda2b85ae8c` |
| `services/agent-worker/src/pi-adapter.ts` | `b12d5c9f0b64e2ece9c33b5d549ad5070a393f49c185bc2dd68c4ba6362fc2a8` |
| `services/agent-worker/src/response-budget.ts` | `07cb04de0494625907f428a9b8d3a6dd57d8bee1519338a3e8a0cea170e55b95` |
| `tests/analysis/response-integrity.test.ts` | `028c00ec3dc938f596f189a4bd7b3fbd4bd8a1fca61b4313f82532da0871b841` |
| `tools/harness/rounds.json` | `2defa1990bc03f72f63a7a14d1ecd112ea7f8429dd75d63df2005d1ff4a3d901` |

关键证据（以下路径相对`E`，除显式父审查）：

| 文件 | SHA-256 |
|---|---|
| `review-fingerprints.json` | `499a34b0ce30c63adb6623c94f179a246c5a1ff61fed12f573bc245d933c383e` |
| `sealed-files.json` | `85d3bb9dc62655a455d5f08870a8c0ddfe148aa042e73fc21cd3bf22106134b6` |
| `t06-validation-summary.json` | `ba7955176b2547207510d7f14177920253e94519619b230860b3f3f82be1c827` |
| `r1-red-tests.json` | `909f078c7af25eedc339bb8f1a9e62ac22dfa8bb6dd562de825f1f6bf02e27fa` |
| `r1-green1-tests.json` | `308a2ee9a00ca4868291496c676a00dfcaec250f20011b39e645819a9fdedcc8` |
| `r1-target-tests.json` | `1d0f335961e97271edcb378d25abcb3402ff4517eda403d4c55a490ced6aaa37` |
| `r1-full-tests.json` | `5ff0431fd14d6385a9f7fa0fa46223e4a7ecef7e783513c779976050e9c18a01` |
| `r1-full-command.json` | `5e22d901cb99d17c0442e59dea61c3b1249710345ef6b11af3138a8d18509823` |
| `native-r1/report.json` | `638f5cf34307e3780306987a44a68a280620c50d5a9fb591363c7bc12387032a` |
| `native-bootstrap/packaged-bootstrap-modes-report.json` | `e40e945c146bd9f72d3cc6f7fbeb2124c61d1905bbc2cf403b24fec8bd904d5e` |
| `native-cli/native-cli-report.json` | `6ec4f0801ebd835cf3613db96b30d83810ed752c23c21b9855f7ffe0ef6bfc28` |
| `native-fine/native-cli-report.json` | `48125b488951003172e936a9aca521420d26743e55da259108b9f2d7faa3ad31` |
| `native-failfast/report.json` | `f3f1fe0fe65a29750772e8ecb778beba8b4bf43645ba5ed507fa3f0a7e0c7024` |
| `parser13/report.json` | `36156ba26eb0de9f40efc5aaa8a6c26b25328c28fd3f0e94c05cfc1be8b8fee7` |
| `sdk-risk-current.json` | `0c4715ca51e9c6f387cced2129b1f5fb75fb2b3aaa1e3eb023403b3c9f2a2b2d` |
| `failure-accounting-controls.json` | `ba065d752d042e642b5f41344a0484ce478838553310b0c1b35e86f00ac975d9` |
| `docs/harness/reviews/B09.md`（父R1～R6，未修改） | `be4e6685df8a3be37fd78c3e30483437ed73c0e394e8960b7102a597197d955d` |

本次唯一仓库写入为追加本R2；专用文件/PowerShell工具因deltabox会话未启动而没有写入，改用可用本地执行入口向同一获准路径追加并核验原文。报告属于独立审查结论，不授予后续操作权限。


---

## R3 · Fetch夹具端口整改与当前本地证据限定接受；真实验收仍 needs_evidence

### R3.0 身份、操作范围与结论

- 记录时间（UTC）：`2026-11-09T17:13:10.249406+00:00`。本次是**原R1/R2未参与实现的独立审查上下文续审**，不是新建的第二/第三位reviewer。本上下文未参与端口诊断执行、修复、测试编写或实测；仅把实现交接作为审查材料，没有沿用实现会话进行自审。
- 可见身份仍为Pi宿主AI助手；无法独立核验精确provider/model-ID或界面订阅选择，不冒称已认证为GPT-6 Astra。未切模型、未创建Agent。
- 先读ADR003→ADR002，再核对当前AGENTS/status/修复轮§9–11/父轮、修复计划T07–T10、主计划B09及设计中的状态/证据/人工保护/网络/测试分层边界。本次仅文件阅读、文本/JSON/哈希计算、只读Git和追加本报告；**未运行测试、build、SDK/host/worker/collector、数据库读取查询、联网、模型或系统凭据操作**。保存证据的执行数不是审查者重跑结果。
- 用户`key.ps1`及其副本不读/hash/copy；Git内容diff排除相应路径。原R1+R2前**44496字节**/`07fec79cfeb43653c2ce9e6823c75bc8d310868f2810fd9bf5a50d5a217e841a`保持，原R1前22721字节也保持。源码、测试、status、Gate、父审查及旧证据未由本次审查改动。

| 范围 | R3结论 |
|---|---|
| 新Fetch端口分配器、三处接线、测试/映射 | **限定通过**；未发现新增P1/P2或重要代码阻断，依据见R3.2 |
| `B09-FIX-1_PORT_FIX_INDEPENDENT_REVIEW_REQUIRED` | 在本次e844测试基础设施及本地证据范围**已满足独立复核，可解除该端口整改独审阻断**；由原实现会话引用登记，不是实现自批 |
| §9原B08必测失败/六叶未完成 | 接受§10有因果支持的夹具原因及当前修复/完整本地回归证据；原失败和缺失的现场raw cause/phase不重写 |
| T07当前代码/本地就绪 | **限定接受**，没有本次发现的代码问题继续阻止准备D2申请；不是已经取得D2或已获真实运行权限 |
| 文档建议 | 1项P3非阻断`B09-FIX-1-R3-N01`，见R3.5；不要求为表格问题新增业务RED或付费测试 |
| T08/T09/整轮 | **needs_evidence / blocked**：D2未授权、最终源完整两case真实成功/准入0及T09仍缺；不关闭E01或R5-01完整验收，不批准Gate |

本结论不把九叶内tests通过写成九整叶通过，也不宣称历史SDK/PDF/真实MODEL_TIMEOUT根因已修复或冷启动稳定。

### R3.1 精确目标、变更归属及绑定

证据根简写`E`为`artifacts/B09/B09-FIX-1/20261109T145643Z-fetch-fixture-port-fix/`；入口为`artifacts/B09/current-fix-1-work.json`和`E/T07-port-fix-review-handoff.md`。当前阶段是`T06_port_fixture_fix_local_complete_T07_pending_D2_not_authorized`，不是旧R2的b312目标。

| 项目 | 实际核对值 |
|---|---|
| HEAD | `419323634caa5a0141882bf9567b378fd05209ee` |
| 工作树 | `main...origin/main [ahead 1]`；29个tracked改动、253个untracked文件，index diff为空；不是干净checkout |
| 排除Key脚本的HEAD binary diff | 1328004字节；`cb3672275e5e150421073b24e6c896399da8b091d584b24b2b8c7b6231eb9f51` |
| 当前功能来源指纹 | `e8447c30037948a4d52353334797117d2fbbf65db75fb05780878cb2e85f02c8` |
| 来源/构建 | **238源/1646编译输入/135输出；加receipt136文件** |
| build receipt | `a8c6466f151a1c9c2521156025d104a26c084e421f867261ea87c096f9d75149` |
| 九叶normalized manifest | `6905315099d8b01b52e71370d48e56c05d54e31ae7aabcbebfa264cc69e9547d` |
| 新Windows包 | `E/windows-x64/后台 包 & Port/`，7692 payload文件/134组件 |
| 运行时 | Node24.22.2 / SQLite3.53.4；包内node.exe SHA-256 `1c331340fa6cac5e4294725959070a143fa0507195a78ad77eed7943f719aac9` |

- 核对了完整真实diff及两个新增未跟踪文件的全文，不仅看tracked diff。相对本次入场baseline为**16项公共增量**：新增分配器/测试、3处测试接线、rounds映射共6项，另10项元数据；135产品输出不变，忽略的receipt另行变化。不能把相对HEAD的全部历史dirty改动归给本次。
- 370项baseline逐项比对：355项原字节保持，14项既有公共文件加receipt变化；另新增2项。变化集与`changed-files.json`相符。其他rounds及Gates与baseline一致，R1/R2报告未变。
- 对源码目录重新枚举并按原排序/hash规则复算e844/238，与当前receipt一致；1646编译输入和135输出逐项无漂移，且**与R2已审的b312构建逐字节相同**。源码指纹变化来自测试/映射，不能因此把旧包重标；本次确有新receipt、新包及同源执行记录。
- `sealed-files.json`列10741项，本审查核对**10667项非数据库文件**无漂移；74项数据库/sidecar匹配项按保护边界跳过，没有读取/hash/query。未声称整10741项都经审查核验。封存/hash用于绑定，不是认证、授权或独审结论。
- 九份正式result合并**253项实际声明输入**，全部与当前文件hash相同；16项公共变更hash相同。新包7692项manifest payload重新逐项hash无漂移，随包receipt等于当前receipt，测试分配器/新测试没有分发进产品包。只读`git diff --check`为0。

### R3.2 端口原因、最小实现与负例复核

#### 原因接受的范围

已读§9失败记录及`20261109T141206Z-b08-network-diagnosis/`中的诊断报告、summary、recovered-fixture-endpoint和native-fetch-policy：原持久requestHash绑定公开测试语义下的4190；锁定Node24.22.2/Undici7.30.1禁止4190；保存的相同语义4190/4191控制分别失败/成功。此证据足以支持**“TCP可绑定不等于Fetch可访问，测试夹具漏做端口兼容筛选”**这一局部原因，而非单靠MODEL_NETWORK_ERROR猜测。

原现场没有raw cause或phase，不能声称恢复了它们。原私有诊断runner因把`model-settled`误当phase而exit1；后续是对已保存结果按`settled`离线补验，不是重标原exit或再跑模型。原325/324失败不改成通过，新控制的0 TCP/HTTP不倒填旧现场。本次没有连接或查询这些SQLite，只读已有报告。这个原因不解释历史SDK/PDF/真实Letter/SSE或unknown用量。

#### 新实现

位置：`tests/agent/fetch-server.ts:8–26,28–56,63–100`；接线为`tests/agent/fixtures.ts:2,219`、`tests/analysis/output-diagnostics.test.ts`的fixture启动处、`tests/analysis/phase-diagnostics.test.ts`的本地ModelService控制启动处。

1. 完整82项Fetch禁用端口表冻结；严格number、safe integer、1～65535，包含4190/6000/6667/10080，拒绝字符串/NaN/Infinity等，不执行类型转换钩子。返回地址还要求实际IPv4/127.0.0.1，成功地址复制并冻结。
2. 只对自有尚未监听server执行`listen(0, '127.0.0.1')`。至多8次**本地资源分配**；拒绝端口先`server.close()`停止接入，再`closeAllConnections()`，await实际close callback后才下一次bind。第8次拒绝后仍关闭并抛明确失败，不发布最后一个端点、不硬编码4191、不扫描或探测其他服务。
3. 绑定同步抛错或error事件立即失败，移除自己的监听器，不重试；已监听server拒绝接管。地址读取/校验失败时清理已取得监听；若清理也失败，AggregateError保留两者及初始cause；禁用端口关闭失败也立即传播，不假报成功。成功监听仍由原caller清理。
4. 三处接线仅替换原listen/once/address获取方式；响应内容、原断言、模型config/限额/截止和caller清理仍保留。不是修改全局Fetch、移除badPorts、换HTTP传输绕过保护或模型/HTTP重试。
5. 这是共享测试基础设施，不是产品网络策略/OS沙箱。真实产品编译输入/输出未变；没有放宽DOI SSRF、TLS、model endpoint或credential规则。已存在的`tests/import/download-policy.test.ts:281–293`直接用`nodeHttpTransport`而非Fetch，保留例外合理，不为本修复擅改其传输语义。

#### 新测试及维护边界

完整读取`tests/analysis/fetch-fixture-ports.test.ts`445行，检查了初始RED源和扩展控制源，不仅阅读Git摘要：

- `:54–115`：4个禁止端口注入、8次耗尽/无遗留监听、实际普通loopback Fetch正向和三处接线检查。禁止端口用受控address结果，不真的向这些端口的其他本地服务发探测请求。
- `:182–243`：82项完整拒绝表、无类型强转、允许端口正向、冻结及只读锁定Node内置政策对账。`process.binding('natives')`的私有Undici布局**只用于测试审计**，分配器/产品不依赖它；缺布局/表漂移会显式失败，未来升级必须复核，不把内部布局当稳定公共API。
- `:246–402`：受控生命周期覆盖关闭完成前不重bind、8次精确耗尽、bind throw/error、close失败、非法/抛错地址、双错误保留、已有listener所有权与自身event listener清理。ControlledListener是假对象，类型桥接仅用于控制，不冒充这些全是原生OS事件。
- `:403–443`：AST直接监听接线守卫，当前只允许共享helper和明确的非Fetch例外；不扩写为能证明任意别名/动态调用或恶意代码安全。
- `tools/harness/rounds.json`只追加新helper/test到九个implemented `sourceFiles`及新test到B09 `testFiles`；旧测试/负例、groups、gates、post策略不删不放宽。新增137包含于当前全源，不作为额外137重复累加。

未发现新的重要正确性/安全问题。允许8次资源重分配不是保证任意OS负载下一定分配成功；耗尽或真实错误应继续fail-closed，不能改成重跑模型碰好运气。

### R3.3 保存的当前验证与恢复证据（非本审查执行）

核对原command、Vitest JSON/具名断言、源码快照、private helper差异和报告hash；没有用汇总passed代替原件：

| 执行 | 复核结果 |
|---|---|
| 初始RED | **9/1/8/0skip/todo，exit1**；4个禁止端口被发布、耗尽不拒绝、3处接线缺失，均明确断言失败；普通Fetch正向已过，不是环境/模块加载RED |
| 同9项GREEN | 9/9，exit0；当前原9项断言不放宽，扩展时仅增加imports/控制和格式化 |
| 扩展端口控制 | 137/137，exit0；扩展快照至最终仅给易重名的非法地址用例标题加`case%#`，断言未改；最终137均在full/target/正式B09实际通过 |
| 邻接回归 | 341/341，6文件，exit0 |
| 当前B09目标 | 711/711，确切27文件，exit0 |
| 当前完整源码 | **1982/1982，69文件，零失败/skip/todo，exit0**；逐名出现多重集比较保留旧1845，净增137 |
| 原SDK必测 | 当前target/full/正式B09/B02的native快照分别2384.0703/1552.7044/2975.5201/1438.5513ms；status0、signal null、ready/stopped/main-complete齐备，原15000ms/隔离及原断言保留 |
| T05 | 八份适用公共测试203项在新full通过；11个私有控制及旧失败准入是原字节继承，**未新执行**，没有live collector或unknown用量重建 |

当前full保存命令以核验R2包内Node24.22.2运行`node_modules/vitest/vitest.mjs run --reporter=json --outputFile=.../ports-full-tests.json`（默认原配置），318180ms、outerTimedOut=false，NODE_OPTIONS/NODE_PATH unset；控制端复用旧包内已核验node.exe不等于拿旧产品包冒当前验证。当前定向27路径与B09映射吻合，没有testName过滤或跳过原SDK项。新包场景实际运行的是新包内Node/host/worker。

九份正式叶的build/types/format/有限secrets/build-repro/tests均0；原未完成的六叶本地债已补齐。正式结果仍分开：

| 叶 | 实际tests通过/总数，均0skip | 整叶结果 |
|---|---:|---|
| B01 | 53/53 | passed / exit0 |
| B02 | 151/151 | **blocked / exit2**，Windows外部准入证据缺失 |
| B03 | 58/58 | passed / exit0 |
| B04 | 241/241 | **blocked / exit2**，当前真实DOI证据缺失 |
| B05 | 261/261 | passed / exit0；当前13解析post0 |
| B06 | 118/118 | passed / exit0 |
| B07 | 135/135 | passed / exit0 |
| B08 | 325/325 | **blocked / exit2**，当前真实provider证据缺失 |
| B09 | 711/711 | **blocked / exit2**，完整真实评测报告缺失 |

`tests/ipc/methods.test.ts`本身未改；原“accepts separately from completion, persists safe SDK receipt and honors semantic idempotency”在当前正式B08为passed/2594.3401ms，不是删除断言或绕开该case。这个恢复与受控端口RED/代码路径共同支持当前局部关闭，但不把§9旧325/324或诊断原exit1重标。

四个post2仍是证据阻断，wrapper接受预期exit2不是整叶成功。有限secret扫描不是安全审计；当前Green不证明其他平台原生或无限可靠性。历史SDK接近15秒/超时及PDF/真实MODEL_TIMEOUT原因仍未知，适用必测再失败照常blocked、取最小证据、按停止规则处理，不用本R3/旧Green加时或盲重跑。

### R3.4 新包及本地/真实证据分层

- 新包7692文件/134组件、Node24.22.2/SQLite3.53.4、同源receipt/payload核验一致。SDK default/diagnostics两模式新保存结果分别约5639.9644/5026.3603ms、status0，仍原native15000ms。
- **首次私有SDK命令exit1未抹去**：调用者未创建输出目录，写`native-bootstrap/packaged-bootstrap-default.json`时ENOENT；默认native调用已发生但结果未持久化，不能从后续成功倒推第一次通过。后续在新自有目录以同一helper/原断言单次复核两模式。helper其余只读摘要/字段错误独立记在`helper-events.json`，不算业务RED或历史SDK根因。
- 普通和800000-byte细SSE两组CLI均为两个自造PDF/双协议loopback，保存4CLI/16方法、缓存重复0新请求、离线读0新请求、人工四字段/分类/notes保护；各自独立Node报告2papers/2runs/14cards/14revisions、integrity ok/FK0及payload前后相同。**是mock provider/memory假Key，不是真实provider/系统凭据或科学质量。**
- 原4 failfast控制以及12个R1完整性控制均新执行；后者8负/4正、合计13次本地HTTP、12次实际host worker-close及独立只读结果。负例1请求、无成功receipt、close1；正向close0。该12控制仅候选/受管路径，不执行最终分析发布，其runs/cards=0不冒充完整产品两case验收。
- 新13个解析比较passed，另计不加到1982。审查没有打开这些SQLite。私有新helper与旧副本的真实差异限于共享端口分配/当前测试夹具转译导入；响应、断言、期限和模型config不改，旧helper/报告原样保留。公共测试TS转译只用于本地helper，不是换产品SDK loader或修改第三方包。
- 既有D1 2MiB/64KiB帧/8192帧/64KiB参数/text-thinking各32KiB、24576提交/schema、2048输出、SDK15s/PDF5s、SDK1.4.0/Harness2/IPC1/依赖/费用及授权边界均未改。R1-01/02对产品接收路径的R2关闭保留；R5派发保护仍为原字节/当前回归覆盖，**R5-01完整验收与E01仍留T09**。

历史四字段/来源、证据页/坐标、人工修订及原子写入未被测试分配器绕过；当前本地业务报告只支持其实际场景。备份GC/恢复代码未改，不提前宣称后续备份验收通过，也不为未到期范围制造本轮阻断。

### R3.5 B09-FIX-1-R3-N01 · P3非阻断 · 历史采纳表的T07行列数错位

- **位置：** `docs/harness/rounds/B09-FIX-1.md:224–229`，具体`:228`。
- **复现条件：** 直接查看/渲染§9.1表格即可：表头为“项目/采纳依据与本次处理/不扩大为”3列，T07行却复制了任务表的5列，第三格成为`T06`，负责人/pending等位于多余列，渲染器可能不显示；同时把当前e844 pending混入R2历史采纳表。
- **影响：** 影响审计说明可读性，不改变实际代码、明确的§11当前状态或已核对证据，不阻断本次T07限定接受。
- **最小建议：** 原实现会话将该行恢复3列，第二列准确保留“R2对b312当时代码/本地证据限定接受”，第三列说明不扩到后续目标/真实验收；当前端口目标的R3结论在最新§11/新节及状态中另记。保留旧审查和失败原件，不全局替换所有`| T07 |`历史行。无需新增业务RED，不借此改动产品或补写不存在的实测。

### R3.6 交接与尚未到期/尚未满足的边界

1. 交回原实现会话引用本R3登记端口整改的独立接受及当前本地恢复，处理N01；本审查不代写status。若后续只改元数据，按实际受影响声明输入补回归；若新增实质代码变化，重新绑定/验证/独审，不自动扩大本e844结论。
2. 可以准备D2无秘密申请摘要，**不得直接执行**。D2仍未授权，旧grant/余量全部关闭；指定system条目probe/只读/保留Key、最终source/build/dataset/完整config、两份合成内容外发、一次collector、首错停、新窗口和累计预算须新直接确认。批准计划/保留Key/本地Green/本审查均不授予读取或付费权限。
3. T08当前完整两case真实成功、完整收据/usage表达、比较、独立读回、worker退出与只读准入0仍缺；T09独立证据复审、R5-01完整验收/E01和历史风险处置仍待完成。B09及修复轮继续review/blocked/needs_evidence，allCurrentRequiredPassed不得改true。unknown用量不补0、保守预留不是消费，不收费重建历史。
4. ADR003→ADR002保持：开发机真实包可用于适用B02/B13/G-B证据，但包内runtime、适用系统凭据跨进程读取/仅自建清理及单独授权不豁免。本次memory测试不满足系统凭据验收。干净Windows/无预装Node独立VM与小范围分发在V01/V02到期；macOS/Debian原生延期非passed，同等代码/独审仍必需。新测试helper是共享Node代码，没有平台分叉或两端实现空壳，但不声称两端实机已运行。
5. 签名和三端Actions Release产物仅发行阶段要求，构建不等于功能验证或发布授权；B13科学质量不由合成词面通过代替。不自动Agent/切模型/Git写/B10/Flutter/CI/Actions/Release或Gate批准。当前审查操作至本报告交接结束。

### R3.7 当前增量及证据哈希

哈希仅绑定，不认证执行者/授权；以下相对本次入场的16项公共变更均从当前文件计算。报告本身不加入自己的hash表；R1/R2前缀保留，旧封存不回写。

| 文件 | SHA-256 |
|---|---|
| `AGENTS.md` | `04bfb5c6bdcaf8132cb271ab70a8decaa59aee4627d0fc85e1a1f82626524007` |
| `README.md` | `9563028a3ab9638e6f817bcbc534eaa0080f00f6338c69e931ec0782f8ce91ce` |
| `docs/adr/010-analysis-harness-and-validation.md` | `875b5648f6284a2c6580be21d649d74ce7a4fcc4fbc95af3e55899c71149f7a8` |
| `docs/adr/011-bounded-sse-response-policy.md` | `b1ee2138b91785229c9c90d1a97f20ccc46e3ca3faa1d8dd9e54df2c9ca3ad28` |
| `docs/harness/inputs.md` | `9462e4a82328dd9cdcb5a3bf5229d18ae29fd523a668cbc60d58bc02d833717f` |
| `docs/harness/project-memory.md` | `37e57da1bbb0ab2e4f56cfc009541b6af9964dc5ecef5a47e04aedb2f136214d` |
| `docs/harness/rounds/B09-FIX-1-issues.md` | `d5f295a84dee6cf40ad6d7909bc3cabb50be695e808c97cc1d0203b203403bec` |
| `docs/harness/rounds/B09-FIX-1.md` | `1d142b2ce00901be5ac6741053f925a2a5485773043ebe96d0383915702b5286` |
| `docs/harness/rounds/B09.md` | `cdfcddb757a61033152d79c1bf5305e022c068a09225870a38cbba4d3ddd6f6d` |
| `docs/harness/status.json` | `1687b26173dcbbbc276a8a50b5d2ce257b0dddb8f89c19ec10fe55aade261692` |
| `tests/agent/fetch-server.ts` | `60ffd13b8f109ee752d34fd2f74c5a5709180fd83a929e3a06a8315100befe48` |
| `tests/agent/fixtures.ts` | `673b0203b7ab1b492fedee083e64ccacf7c9bce287234ac060ad1db63a6d3a4d` |
| `tests/analysis/fetch-fixture-ports.test.ts` | `270746bd9440c44fb117f82c3beca5f491afdd9a56db12f6d3fbb7933e5f092b` |
| `tests/analysis/output-diagnostics.test.ts` | `c50a4c0f75b03f7d78121609cbcea2a3b4c3cc8e10ea586a8e4d3bb1c3a3401c` |
| `tests/analysis/phase-diagnostics.test.ts` | `ef82a345af69ad21c1a45b88fa8f380237be73164b95d290352447d46822ed31` |
| `tools/harness/rounds.json` | `83ff966d81f8721eb76f3d8603839b31b1ef4b7f84be06aec0d203b78a1cc307` |

关键当前证据（路径相对`E`，显式父审查除外）：

| 文件 | SHA-256 |
|---|---|
| `review-fingerprints.json` | `8ff311db79741f2b4df8f1edaf233bac7c3d79c68e163e60ad5f3552a3fdf75f` |
| `sealed-files.json` | `248f3ec41928e5650bfe3ee4d357ccbf165559357cb61c1d0e26f6438d2acc07` |
| `regression-matrix.json` | `818cf5878bc6a33486f3ca725177525138e6b528b9db06067499f11914f43d67` |
| `ports-red1-tests.json` | `e93a94bca2acdf52216eaa5fb76f6adf6e79652368fcb67176fa36f58df9fce3` |
| `ports-green1-tests.json` | `bf6906fa0e68352434b6115c4c9bc1ed2857d3e12112c751674cc4609df8269c` |
| `ports-controls2-tests.json` | `26a6a1e400c27fb861034a13e894da7e5ea943bb8ff730831d073f415b2dd1a9` |
| `ports-target-tests.json` | `a518ce5b6d0d590eb1664444da33ad5fdf2ff40b8d9c9b003588b8a9c7064592` |
| `ports-full-tests.json` | `02a59a305241666915d7391520c1f4efe0d5ab426f7882765909a99b42c338a0` |
| `ports-full-command.json` | `0c2ee29d1f349ccee77d69f812e6a91ff09696139d3c728ef6a4abd746b3fdac` |
| `sdk-native-current-index.json` | `e587979f9f8156a8fe8bf53f0ec3f70e9c4405cacc89ab3276b6d88d0768c533` |
| `helper-events.json` | `a67a2ae6df9e0c721841fe6ce40f5bb3d690ccd729d3dc7cb4f169132984bd0c` |
| `native-helper-port-updates.json` | `22220b3205abb774c0712a15010fd580b71f7caa7c0ad58eb51132deab422f10` |
| `native-bootstrap2/packaged-bootstrap-modes-report.json` | `ddd50c83d6264c741f5e3aca563a49a367b9f10a08f85ed0c65987441a7b3a3c` |
| `native-cli/native-cli-report.json` | `498cdc0a9fc415c4020b60807d70b14a0e4f20cfd36020b2b94dafb060cebd01` |
| `native-fine/native-cli-report.json` | `df6230ac710122783df88e5090163cc1eb1dbe1ee386a94884493056e77ca2c9` |
| `native-r1/report.json` | `3def3712502605b93d8e1a6bf9954271879765a808b20de6154b48fb21452bfa` |
| `parser13/report.json` | `c84f624a8c67a325e8c43d39b2e40b5013937ca47e14be3e5fb0efaca1a521f0` |
| `docs/harness/reviews/B09.md`（父R1～R6未修改） | `be4e6685df8a3be37fd78c3e30483437ed73c0e394e8960b7102a597197d955d` |

本次唯一仓库写入为追加本R3。专用PowerShell工具仍报告deltabox会话未启动，未产生写入；使用可用的本地文本操作向同一获准报告追加，并核对历史前缀。没有因此安装/升级工具或扩大权限。

---

## R4 — 候选规则、数值引用及获批 SDK 入口调整的累计续审

审查时间：2026-11-10T18:19:48+00:00。

### R4.1 结论、身份与权限

**当前 `a02f0e7e…` 的代码和本地开发证据限定接受；未发现新增重要代码问题。T07 的本次代码/本地证据独审条件满足，整轮仍 `needs_evidence`，不是 B09-FIX-1/B09 passed、T08/T09 完成或 Gate 批准。** 本结论同时覆盖 R3 后 `ac1e74f7…` 候选规则、`2e04311d…` 数值引用和本次 SDK 入口/受管旁证的累计增量，不能只用最后一批七个代码/测试/映射文件替代累计审查。

- 本会话是原 R1→R2→R3 的独立审查上下文续审，未参与这些实现、测试编写或实测；不是新增另一位 reviewer。本次没有运行产品、测试、collector、SDK、CLI 或数据库命令，只做源码/文档阅读、Git 只读检查及已有文件的 JSON、哈希和计数对账。
- 可见身份仍为 Pi 宿主 AI 助手，不能独立核验精确 provider/model ID 或订阅界面；不冒称已认证为 GPT-6 Astra。没有切换模型、创建 Agent 或将实现自检当独审。
- 按 ADR003→ADR002 核对平台边界。只向本文件追加 R4；源码、测试、status、父审查、Gate、历史证据不修改。用户 Key 脚本及副本不读/hash/copy；数据库、WAL/SHM 等旁文件不读/hash/query。
- 旧 D2/parent/subgrant 和余量已关闭。曾经获准的首次及一次重试不延续到本次审查或未来调用；没有 system Key probe/read/delete、真实 provider、收费、Git 写或后轮权限。

### R4.2 精确目标与来源完整性

| 项目 | 本次核对值 |
| --- | --- |
| HEAD / 分支 | `419323634caa5a0141882bf9567b378fd05209ee`；`main...origin/main [ahead 1]` |
| 入场工作树 | 29 个 tracked 改动、259 个 untracked 文件；index 空，`git diff --check` 为 0；保留全部原有工作 |
| 排除 Key 脚本的 HEAD binary diff | 1453598 bytes；`15c7a1ade17ae2eb6a5c5692fc8eec77008cd60bd5ab3e5cdec9ce6b7e57e043` |
| 当前证据根 | `artifacts/B09/B09-FIX-1/20261110T154634Z-sdk-entry-alignment-fix/` |
| 功能源指纹 | `a02f0e7e984c3099df0866b6b8549c4e4ce6eda2b9c623ce0e5405d802b61034` |
| 来源 / 编译 / 输出 | 244 / 1647 / 137；含 receipt 为 138 构建文件 |
| receipt SHA-256 | `adaea683193d5a5a50970ff599c0380aa534e277a0c89998a0f72c9808e2973a` |
| normalized manifest | `a7b59952676c6ddce0c49d548e192562503c5ecf71cc25e1c575e5219e92b812` |
| Windows 包 | 当前根下 `windows-x64/后台 包 & SDK/`；7694 个 payload 文件、134 组件 |
| 包内 Node | 24.22.2；`1c331340fa6cac5e4294725959070a143fa0507195a78ad77eed7943f719aac9` |
| 写入前 R1～R3 报告 | 66874 bytes；`cf62bec81c344e8490654dbb0c2fddfc157546e7139570c1132ad2c14608d4ef` |
| 父 B09 审查 | 106286 bytes；`be4e6685df8a3be37fd78c3e30483437ed73c0e394e8960b7102a597197d955d`，未改 |

重新枚举当前来源目录得到同一 244 文件指纹，并逐项核对实际 244 source、1647 compiler inputs、137 outputs、当前 receipt/快照及新包 7694 payload，未发现漂移。新测试和 `managed-failure-evidence`、Fetch 端口 helper 不进入产品包。对当前 `sealed-files.json` 的 11381 项，核对 **11291 个非数据库项零漂移**，跳过 **90 个数据库/旁文件项**；Key 脚本本就在排除范围。哈希与封存不是签名、身份认证或运行真实性的独立证明。

相对 R3/e844 的实际累计源差异为 **6 新增、17 修改、0 删除**；编译输入为新增 `candidate-rules.ts` 加 bootstrap/classification/context-builder/validator 四项修改。输出新增两项、修改十三项，其中 library-service/credential-broker/model-service 三个 `.d.ts` 仅联合类型成员次序变化，对应运行时代码未改。最新单步 `changed-files.json` 的 17 公共文件仅描述相对 2e043 的 7 个代码/测试/映射和 10 个元数据变更，不将它冒称全部累计差异。

新未跟踪文件已纳入审阅：`services/host/src/analysis/candidate-rules.ts`、`tests/analysis/{candidate-contract.test.ts,numeric-contract.test.ts,managed-failure-evidence.ts,managed-failure-evidence.test.ts}`、`tests/platform/sdk-entry-alignment.test.ts`。同时核对现有生产接线、测试修改、构建必需项与实际映射；不是仅查看 tracked diff。

### R4.3 发现与历史问题处置

| 项目 | 判定 / 依据 | 不扩大为 |
| --- | --- | --- |
| 新增重要代码问题 | 本次未发现；无需新增产品整改或为审查重复跑测试 | 无缺陷保证、任意输入/供应商/平台认证 |
| B09-FIX-1-R1-01 / R1-02 | 保留 R2 在代码/本地证据范围的独立关闭；本轮相关 pi-adapter、response-budget 和安全政策源码未变，当前回归及包内完整性负例仍有证据 | 真实两协议供应商验收、所有未来流分段均已验证 |
| B09-FIX-1-R3-N01（原 P3） | 已处理；`rounds/B09-FIX-1.md:225–230` 恢复三列表，T07 行明确只登记 R2 对 b312 的历史限定结论 | 将历史表改写成当前 a02f 或真实验收已通过 |
| T07 当前累计代码/本地证据 | 限定接受；原实现会话可据本 R4 登记当前独审，不由审查会话代改 status | 新 D2 权限、T08/T09、轮次 passed |
| 父 R5-01 完整验收 / E01及当前真实两 case | 继续 needs_evidence；当前源尚无完整两 case 成功与正式准入 0 | 用本地 GREEN、旧失败 receipt、缓存或先前 grant 自行关闭 |
| 历史 SDK/受管/真实超时与 unknown 用量 | 原件与风险保留；接受当前获批新入口的正向证据，不宣称历史原因已修复 | 冷启动稳定保证、倒填旧阶段/调用数/用量、另造新 Gate |

无新 P1/P2 需要给出修复补丁或复现命令。以下为对累计实现及已有证据的独立判断，不是审查者的新测试结果。

### R4.4 候选规则、缓存与诊断

主要位置：`candidate-rules.ts:6–16,104–122`，`classification.ts:48–88`，`context-builder.ts:44–96,250–262`，`validator.ts:120,238–453`，`tools/b09-analysis-check.mjs:429–433,480–525`。

1. 候选工具 schema 先复制，再仅增加五处私有 description；持久化 `analysis-result`/`classification` schema 字节及 IPC1/SQL 不改。状态谓词与原 host 判定等价：unknown 必须 null text/空 numbers，reported 非空文本；reported 不等于科学核实，D0 不是 URL 可用性测试。未通过说明去豁免事实、证据或分类验收。
2. 归一化说明从原表派生，canonical/alias 是原映射的无损分组；保留 NFKC/trim/lowercase、空格/连字符处理以及 disciplines/topics 自由文本规则，不改 rawValue、不偷偷新增同义词。返回视图与数组冻结，不让说明调用修改原表。
3. 两份受信资源及精确门禁更新为 Harness3；实际带说明的 candidate schema 经 canonical SHA 纳入 cache identity，而非只改命名盐。旧结果结构与历史读取保留。新包兼容报告中的 `cacheSeparated` 是相对 ac1 数字说明前基线，本次 bootstrap 变化没有再改变 cache；不误报为每次源改动都生成新业务缓存策略。
4. 当前 wire 说明增量 1531≤1536，之前 2756-byte 说明导致原 thinking 控制提前触发 context limit 的失败保留；已用真实 RED 限制开销后修复，没有提高原上下文/输出预算或删除边界断言。实际锁定 SDK 的两族 fake 响应只证明字段说明进入请求，不证明供应商服从指令或成功 submit。
5. 两种纯观察分别标记 `representation-only` 与 `candidate-numeric-consistency-only`。输入在聚合 JSON 序列化前检查 proxy/getter、plain/data 字段、深度 16、节点 8192、数组/对象界限和 24576 字节；拒绝时输出 unavailable/null count，而非零问题。输出最多 64 项固定规则/维度/分区/零基索引及截断计数，不含原值、引文、IDs、路径、Key 或 raw error。
6. collector 在原返回后的活动性检查和 receipt capture 之后获取这些观察，在原 finally 保存旁证；未到可观察返回时保存 null。未增产品 IPC、领域工具、外部同步 sink、模型反馈或重试；纯本地观察不生成财务 receipt。测试覆盖 hostile getter/proxy/toJSON、字节边界、分离作用域和取消/过期先行。零 issue 明确不能证明文档绑定、quote 真实性、host 完整通过或科学正确。

### R4.5 数值引用选择的有意变化

主要位置：`candidate-rules.ts:21–101`，`validator.ts:61–73,148–160`，`tests/analysis/numeric-contract.test.ts:72–231,394–453`。

- 原 numericText/unitText 谓词原逻辑移至共享模块，完整数字跨度、原规范值语法/严格数值等值、完整单位词面和条件精确子串仍受校验。不能因前置说明或新观察放过既有数字错误。
- 每个 number 只考虑**已经提交、相同 blockId 的引用**；要求至少一条引用同时支持 rawText、unit 和 condition。多个分别支持单位/条件但无完整一条的引用仍拒绝，不能借其他 block 或未引用全文拼接。`number_same_excerpt` 对应原 UNIT/CONDITION 失败码，不新增公共协议错误。
- 原 host 对每条 quote 的真实性和 PDF/document/parse、scope 绑定检查继续执行；存在一条完整引用不会抹掉其他伪造/错绑定引用的错误。多个数值逐项检查，不以一个好 number 代替整 claim 通过。
- 六种引用排列的完整支持正例、两种拆分支持拒绝、外文档/parse/PDF/scope/假 quote、数字跨度/归一值/单位/精确条件负例及无额外 repair call 的 orchestrator 对照，与代码一致。当前包保存的 **186 项旧投影 + 8 项有意顺序变化控制**支持本范围，不构成穷尽等价证明。
- 未恢复旧真实候选的原值/引文/顺序。离线顺序缺陷和数值语法控制不能倒推 §16/17 的每一次现场失败原因；数值观察也不证明单位与具体实验的科学语义关联，B13 人工支持性核验仍需要。

### R4.6 SDK 入口和受管旁证

主要位置：`services/agent-worker/src/bootstrap.ts:33–53`，`tests/platform/sdk-entry-alignment.test.ts`，`tests/analysis/managed-failure-evidence.ts:10–58`，`tests/analysis/output-diagnostics.test.ts:321–370`。

1. 按 §19 提案、§20 用户决定记录和 AGENTS 当前范围审阅此次明确的覆盖变化：bootstrap 用包相对 `import.meta.resolve` 定位同一锁定 SDK1.4.0 的已发布 `dist/bundle/index.js`，与既有产品 adapter 一致。VERSION 在 runtime/session 前严格检查；无公共根执行 fallback、路径发现、CLI/RPC、预热或依赖替换。内部发布布局不是新增 public package export，升级仍需重新核验。
2. 原 `sdk-session.test.ts` 整文件字节保持；15000ms、SIGKILL、空 stdin、隔离 env、20 秒 wrapper、空工具/资源/凭据、dispose/退出等断言不删。旧纯单元 fake 仅重绑已批准 bundle 并加 VERSION，原断言保留。新增 unit fakes 不冒称 native 结果。
3. 测试侧 helper 最多保留 128 条既有规范化 phase，记录净化失败和 fixture 计数；真实 host close 与缺失 error.workerExited 元数据分列，不把 close 见证回填为原错误字段。先保存/日志再运行原第一断言，IO 失败不替换/绕过原断言，原受管 10000ms 不变。
4. phase 输入范围是现有 ModelService 提供的规范化 DTO；拒绝 error proxy/getter、复用 phase 白名单，不宣称该测试 helper 是任意进程内 Proxy phase 的通用安全净化器。该边界在当前 ADR/轮次中有准确限定，不需为本地测试扩大产品协议。
5. SDK 相对 15 秒、PDF 5 秒、每响应 2048 输出、D1 的 2MiB/64KiB 帧/8192 帧/64KiB 参数/text 与 thinking 各 32KiB、提交/schema 24576，以及取消、绝对截止、first-error、网络/凭据/工具权限均未提高。产品 pi-adapter 不因 bootstrap 改入口而更换版本、模型或供应商。

### R4.7 已有执行证据复核（本审查未重跑）

| 层次 | 从保存原件核对的实际结果 |
| --- | --- |
| 候选说明 TDD | 84 总/14 过/70 失败 →84/84；序列化前边界/构建控制 139/135/4 →相关 268/268；开销守卫 77/76/1 →相关169/169 |
| 数值契约 TDD | 修正夹具后的 93/52/41 →相关170/170；早期93/42/51中的 TypeError/stale source 正例误判不充业务 RED |
| SDK/旁证 TDD | 31/3/28 →四相关文件96/96；新增13 SDK +18旁证 |
| 当前 B09 独立目标 | 31文件899/899，零 skip，58490ms |
| 当前完整源码 | 73文件2171/2171，零 skip/todo，295503ms，outerTimedOut=false |
| 当前原 native SDK case | 目标/full/正式B09/B02分别439.2156/433.1441/375.5054/376.8429ms；status0、ready/stopped/main-complete |
| 当前正式 B09 response_bytes | 1172.1621ms；MODEL_OUTPUT_LIMIT，2111608>2097152，1 fixture/HTTP/stream，workerExited=true，host实际close exit1；14 phase |
| 新包 / 解析 | 保存的新包 SDK 两模式、两 PDF/双协议 CLI、细 SSE、fail-fast、完整性/兼容控制及同源13解析报告均通过各自本地检查 |

直接从 assertionResults 复算当前全源与目标；全源命令是原配置 `vitest run`，无测试名过滤，记录 NODE_OPTIONS/NODE_PATH unset，以核验 Node24.22.2 运行。旧2140具名出现原样保留再加31；累计相对R3净增189，另三处 compact-harness 名称因版本/“候选”改“持久化”说明而改名，已核对对应断言及补强，**不把这三处算作删除覆盖或三个新增用例**。

映射相对 R3 只向九个 implemented 叶的来源增加六文件；B02 增 sdk-entry-alignment，B09 增四个新测试文件。无原 testFiles 删除、postCheck/Gate 放宽或未来轮次置 implemented。当前九叶原报告中的计数、2295 次实际输入比较及 **259 唯一输入**重新核对无漂移：

| 叶 | 测试（全部通过、0 skip） | 整叶及外证 |
| --- | --- | --- |
| B01 | 53 | exit0 |
| B02 | 165 | exit2；WINDOWS_RUNTIME_EVIDENCE_REQUIRED |
| B03 | 58 | exit0 |
| B04 | 241 | exit2；LIVE_DOI_EVIDENCE_REQUIRED |
| B05 | 261 | exit0；当前同源解析报告准入 |
| B06 | 118 | exit0 |
| B07 | 135 | exit0 |
| B08 | 325 | exit2；ACCEPTANCE_EVIDENCE_REQUIRED |
| B09 | 899 | exit2；B09_EVAL_REPORT_INVALID，指向已关闭旧 failed 报告，绝非当前真实成功 |

九叶2255为重叠执行，不加到2171当 unique。T05八文件204在当前全源内，11私有控制和13解析另列。SDK四次与受管负例重复执行也不叠加成新增覆盖。

包内证据为 Windows 开发控制机上的实际包内 Node24.22.2/SQLite3.53.4、真实 SDK/SQLite/自造 PDF、**fake provider + ephemeral memory Key**；两份 PDF/两族4 loopback 请求、4 CLI/16方法、缓存/人工来源保护/独立读回、800000-byte细SSE、4 fail-fast、12完整性控制（13HTTP/12close）及payload核对不等于外部 provider、系统凭据、科学质量或干净目标验收。H2/H3 历史兼容使用新自有副本并留独立读回报告，原件/正文/payload不变；本审查只读报告及工具代码，未打开或另 hash 任何数据库来“再证明”。

### R4.8 失败保留、平台边界与后续交接

- 保留候选阶段的 context limit、原 SDK 15秒失败、2061/2060/1 的合成构建夹具 MISSING_BUILD_ENTRY、数值阶段正式868/866/2（SDK及受管超时）等原件。修正的夹具/构建必需项、真正业务 RED 和当前正向分开，不把环境或准备错误充为 RED。
- §19 持续 IO/内置 trace 和受管私有观察是有界诊断，不是正式验收，也不能确定 Windows/OS 原因或把两类超时归为同因。当前 new-entry 原测试与新包正向可以支持本次限定接受；**旧公共根路径执行覆盖已经被用户明确调整，不是它在相同条件下已修复**。新适用必测再失败仍应 blocked，不能用本 R4、旧 GREEN、观察器或加时压过失败。
- 新包兼容首次准备遗漏的 exit1、数值阶段早先兼容 outer 超时及后续新副本恢复分别保留；没有拿未落盘/未结束结果冒 passed。原真实多次失败、旧 unknown 账与保守预留不回填，保守预留不当消费，已知收据也不冒供应商账单。
- ADR003→002 保持：Windows 允许有系统 Node 的开发机，但实际包内运行时/适用真实系统凭据跨进程读和仅自建条目清理仍按授权及到期范围核验；不能据本报告删除用户保留的模型 Key。干净/无预装 Node、独立 VM/小范围分发、签名/Actions 三端 Release 仍到 V01/V02。macOS/Debian 本轮同源改动不增 OS 专属分支，代码独审不省略；原生未运行仍 deferred_by_user，不是 passed。
- 四字段历史、人工 metadata/classification/notes 与 human 头保护、PDF/parse 证据定位及旧历史读取未被本轮改写；既有对应本地回归和包内读回仍是其限定证据。备份/GC/远端恢复不在本次新增实现中，不能据这些测试宣称其完成或改动批准设计。B13 人工科学支持质量与任何 Gate 另行到期。

交回原实现会话：

1. 按当前 a02f 指纹采纳本 R4，登记 T07 的代码/本地证据限定接受及 N01 已处理，保留 R1/R2/R3 与本次所有失败。审查不代改 status；新的元数据变更按实际受影响声明输入收束，不能把旧声明报告换 hash 重标。
2. 可以准备**新的** D2 无秘密申请，但不能直接执行。绑定最终 source/build/dataset/完整 config、指定 system 条目的 probe/只读/保留 Key、两份合成内容外发、一次 collector、新绝对窗口及累计请求/token/估算费用、操作时限与首错处置。旧 parent/subgrant、余量和已获准的一次重试均不能复用。
3. T08仍需当前最终源完整两 case 成功、完整 receipt/usage、worker退出、独立持久化读回与正式只读准入0；首错按新授权停下，未知仍未知。之后由未参与实现/实测的独立上下文做 T09，再决定父R5-01完整验收/E01和风险处置。
4. 若实质代码再变，回到 T04/T05→T06→独立复审；不得用本 a02f 结论自动覆盖未来源码。不得自动进入 B10、Flutter、Git写、CI/Actions、Release或Gate批准。

### R4.9 审查工具边界及目标附录

审查中的只读对账脚本曾把 seal 的 `{bytes, sha256}` 记录误当 hash 字符串，产生全项“不同”的工具误判；纠正字段后逐项重算为上述11291项零漂移。一次旧快照路径定位失败及长输出截断通过实际文件/有界派生核对纠正；这些不是产品/证据失败，没有据此运行产品或修改原件。常规 DeltaBox 文件/PowerShell 工具在本审查上下文不可用，沿用可用本地文本工具，只对本获准报告做带目标/哈希/历史前缀断言的追加，不安装或升级工具、不扩大权限。

以下列出累计变更源与当前入口绑定；本报告自身只记录**追加前**指纹，避免自引用哈希。所有路径相对仓库根。

| 文件 | 审查目标 SHA-256 |
| --- | --- |
| `packages/harness/manifest.json` | `8f990b8106f11cdc98b514174bb29fe8aca9f332d83449bb504c127f537f2d79` |
| `packages/harness/prompts/overview.md` | `823ebaf6b5064629984abe5a9a3d5c20104c8bc8bf2d167eae6f805d829ff262` |
| `packages/harness/prompts/section-detail.md` | `a6fa5368a15817f53c13ee406fbd467460aa5618f7c6aa0cd9e64793c174be54` |
| `services/agent-worker/src/bootstrap.ts` | `2c5cb71abbcf16915c93ac248809c9f73e7c0225f1b751d974cfba873e5821e3` |
| `services/host/src/analysis/candidate-rules.ts` | `3acbfe5647fafdbf7051437ac86585875a0e32af04c39f7ffecb1e9fe17d5846` |
| `services/host/src/analysis/classification.ts` | `8685228d5cc4809f23f01b566effe7b826d28a17458c513e1be24e4d484c2b54` |
| `services/host/src/analysis/context-builder.ts` | `fb59748da6ae199692da1f2bcf188af4fc16167e0b59e2467010b3ef16c40a61` |
| `services/host/src/analysis/validator.ts` | `5348aee8257f51948cd0382fddf81cf6d4bf16a11f7122c3e63661dbd34c170f` |
| `tests/analysis/candidate-contract.test.ts` | `74c38457c68fe1e2f8c40baba73c91b4d7e6cee8a9313906ad300fe2ea74a494` |
| `tests/analysis/compact-harness.test.ts` | `d8f973af60332115d92c4e1af651ebc00f88e9bcb5191358be6f7160e16e4eaa` |
| `tests/analysis/managed-failure-evidence.test.ts` | `af09008e98430bc6b318efea4f9a68f16f94c734ff6f7c923f03386dc1c7cdb4` |
| `tests/analysis/managed-failure-evidence.ts` | `2255993b8071a45d5df0b79cdbfdfa3d88ce8789a6f9b56e036b1d008492bbeb` |
| `tests/analysis/numeric-contract.test.ts` | `cc5baf476209270c4e0c8a611de84a06af51bffd45b1302a95dfd0b9f5a78771` |
| `tests/analysis/output-diagnostics.test.ts` | `b2f722b013743b9639194da9c817ef3aeee79ce0cb9e53bf96a9da77c4729971` |
| `tests/analysis/response-budget.test.ts` | `b7dece6a7a20588a3f5f023fb3bf8c27ba970519dd599d749c9509af5732b764` |
| `tests/platform/r1-regressions.test.ts` | `e2fead88dbda426c915bd89d0d317747ee4f0ffb53c63dd00177c335a0106b59` |
| `tests/platform/sdk-entry-alignment.test.ts` | `77c9c292ae136d92ed3b56dd33f588ce9fb8baaea61507ede0c7c61d607124fd` |
| `tests/platform/sdk-isolation-diagnostics.test.ts` | `6ae758c77c6aa86b324e4d35faf030a0cab6afb21fbbf8733f8c534af1460ee0` |
| `tests/storage/migration-text.test.ts` | `68a1afeda9a262ee4da6912ba049614fde0974a9637ebed17a22d6211d3b91ae` |
| `tools/analysis-runtime.mjs` | `baaab221d6e4a6666fa24dcc71557a693265446fcbf63745cb2d1ded7f266963` |
| `tools/b09-analysis-check.mjs` | `85da29402b01fa72eb4275034880195d7ecabac6e23fb6905fe708fc9b1601b4` |
| `tools/build-provenance.mjs` | `2d28413ef9e104b6e348e281de21e70d307c7c1b1f958641a6b70c88d83acb8f` |
| `tools/harness/rounds.json` | `401eed5f737bd067036622359da641c1cf18e7fc22c279d8a8fccb0319c9da04` |
| `AGENTS.md` | `250be1a1b618d845d0ced4db9bdfb41d9136c95d535722a189a24fcf3d14f2d1` |
| `README.md` | `0c6cf7bd8d36b6614c3cb3d7de2873c8ddfa5f076aead8201a560ae040b9ec4b` |
| `docs/adr/003-development-vs-release-validation.md` | `d4817d0cffebf180d8b20e7a3f9bf6b77f388dc8442a03681134a82cd96a1f1e` |
| `docs/adr/002-platform-validation-and-release-builds.md` | `38bf98007f8ad603f744b4da1f8c58350d4018a6be64c527d2287de6a0753545` |
| `docs/adr/010-analysis-harness-and-validation.md` | `9d00fca4d687299d42153734ee62f0c8cbf129305f09d6dc48fccc197dca35bf` |
| `docs/adr/011-bounded-sse-response-policy.md` | `7b56eb47130f6c93f13a4914189f64970d6728c44d62fcf598511729810084aa` |
| `docs/plans/2026-11-09-b09-fix-1.md` | `46707732e9f85a87216b070511a992dc5e8708dde03e015d8819763d8c227477` |
| `docs/plans/v0.1-harness-plan.md` | `62f3e199d2f6d7effcf90b05433171f9c3d70997ff5272ba1eec0a61982a4f88` |
| `docs/design/technical-design-v0.1.md` | `fae4b4a1de619185df8bba98bede8c154fd8fb607c801fdf4f1ae20a0df633cf` |
| `docs/harness/inputs.md` | `f181c5986bd9bd71abfe94d92889bbe3b0aceae1e73e55cdbc2ede43d0e6c8a9` |
| `docs/harness/project-memory.md` | `fe714ba2f300e856421cea946379c5ea519bab7327ebf759b0f6222d1bc66ae7` |
| `docs/harness/rounds/B09-FIX-1.md` | `cfe8baa921f5aab252bfff61bc54fa4c3f8059aa73da2ea6b1010267306c2beb` |
| `docs/harness/rounds/B09-FIX-1-issues.md` | `778c030f1ef72a0862835e5816e24c879086b413c25b703eb37e030d82dae81f` |
| `docs/harness/rounds/B09.md` | `13e26f50bd829d565cde5f5d8244e65a4eb4b51370e7d8dac4d35cf46bbb2f94` |
| `docs/harness/status.json` | `0f9f7744bacaba8e0b788dd357eb3ba0fb0468881813486115eb6c16d7f3b071` |
| `docs/harness/reviews/B09.md` | `be4e6685df8a3be37fd78c3e30483437ed73c0e394e8960b7102a597197d955d` |

当前证据根内的关键原件（不含数据库）：

| 相对证据根路径 | SHA-256 |
| --- | --- |
| `T07-sdk-entry-review-handoff.md` | `237167a6ae6ff4f9275d28f7e13b7b3ad4d835d68b62a0ddae064b156201a7d8` |
| `current-code-identity.json` | `9d845c3828ef63e4e3a5ab0f4198ee9a6d56ba3171c552f5f1bee068b73dc76e` |
| `review-fingerprints.json` | `db6d9cea23e9115498c40df82a678121ef372dedc667a1553fb83bfbc81059c3` |
| `changed-files.json` | `2fbd21c11b86cbc371e6227357f08433f07a93fecf2f6899c72b77bb44ff832e` |
| `regression-matrix.json` | `aa078f66aa89f97c63014064c003af433c0c3fe68f5824ce90987d9e897526f4` |
| `entry-evidence-red-tests.json` | `536b571477fa54ad1c58badb3c08fde06ffefa43dcd5811a45917245890a6c92` |
| `entry-evidence-green1-tests.json` | `66975dc7969f37e52c9962dfda0196dc80074b727cb89dfbd5ff3e792458a289` |
| `entry-full-command.json` | `c6f8460d5b4534fad555f172fbdcd374784b7fff759d0c647bd67593604f8144` |
| `entry-full-tests.json` | `ba934fb3c26875a8f4381114fb57ed744646b538c8d948ac0c63ecd057978446` |
| `entry-target-tests.json` | `ca10cfbec3d0f0c1ced00c7aef2c9b96703022f7d8a07fdf82a85431f0201bcb` |
| `sdk-native-entry-full.json` | `2999041bd79f1f023dd1c4e29c814a29289fe4b80a3931dc23978e052443a45c` |
| `native-bootstrap/packaged-bootstrap-modes-report.json` | `d00c21ca5fb034febef1a40ada6c499ff378b94d6d6c8f365a9db82ad155c809` |
| `native-cli/native-cli-report.json` | `74d8de1f01f037820e2c3c8a85d0edcab98748376ccff0e7bd3ab9ada1866ea7` |
| `native-r1/report.json` | `7134ae304f852cefeb89f0bc3dff0f58646b6c03651da2f4842a27693ec57405` |
| `numeric-compatibility-prepared-report.json` | `90160dbd59720e5bfe8895a32554b40aa266b2d753dc1a7ca5f4b4978f3df1ae` |
| `parser13/report.json` | `67bae129d8dbd9a16dce4f38420bbe90c50c7ec14516a8cd98ca5429e8d3fe40` |
| `handoff-validation.json` | `e84e9f699668468a9a24e2d8f5818d09496bff6206b702fed8fce2d741e229b1` |
| `sealed-files.json` | `3642bb3d8c9fd2825414a2601fefc4bc115b03b6689d4c296e55cc561f873ba0` |

本次唯一仓库内容写入为本R4追加。原R1前22721字节、R1+R2前44496字节及R1～R3前66874字节保持；不更改其他文件来使本报告“通过”。


---

## R5 — 45秒与D3分层预算累计只读审查：公开IPC预算契约未同步，需整改并补真实证据

审查记录时间：2026-11-11T15:18:30.348061+00:00。本节只追加，R1～R4及其各自目标、限定关闭和历史失败均保留；不把R4对`a02f…`的接受延伸到当前`8938…`。

### 1. 结论与独立性

**结论：`changes_requested + needs_evidence`。新增一项当前代码阻断 `B09-FIX-1-R5-01`（P2）：D3内部预算与公开IPC JSON Schema不一致，已批准的显式预算在到达业务处理器前被旧门禁拒绝。当前T07代码独审条件未满足。**

本结论不否认已保存的本地GREEN，但这些执行没有覆盖下述公共入口缺口。当前仍应保持`implementation=review / status=blocked / independentReview=needs_evidence / allCurrentRequiredPassed=false`，不能据本节把代码、整轮、T08/T09、父B09-R5-01/E01或任何Gate标为通过。本审查没有代改status。

- 可见身份为Pi宿主AI助手；没有可独立核验的订阅界面或精确provider/model ID，不冒称已认证为GPT-6 Astra，不自行切模型。
- 本次是原R1→R2→R3→R4独立审查上下文的续审，未参与产品实现、测试编写或实测，不冒称新增另一位reviewer/全新审查上下文；唯一内容写入是本报告追加。
- 已按ADR003→ADR002核对当前规则、AGENTS/status、B09-FIX-1实际轮次与交接、批准修复计划/必要设计章节、ADR009～012及45秒/D3批准记录。用户“实施D3”授权的是政策与离线实施，不是新的真实provider、系统Key或费用权限。
- **没有运行测试、构建、产品模块、SDK、CLI、collector或数据库查询，没有网络/系统凭据操作。** 本节测试数均为对已有原件的只读核验，不是审查者重跑。Key脚本及副本不读/hash/copy；数据库及WAL/SHM/journal不读/hash/query。源码SQL是受审代码，不等同于打开数据库。

### 2. 精确目标与来源核对

证据根：`artifacts/B09/B09-FIX-1/20261111T110803Z-d3-budget-implementation/`。入口为`D3-budget-implementation-handoff.md`、`current-code-identity.json`、`review-fingerprints.json`、`changed-files.json`、`regression-matrix.json`、`sealed-files.json`及`artifacts/B09/current-fix-1-work.json`。

| 项目 | 本次核验结果 |
| --- | --- |
| 起始及写入前HEAD | `419323634caa5a0141882bf9567b378fd05209ee`；`main...origin/main [ahead 1]` |
| 工作树 | 29项tracked改动、266个untracked文件；index为空；没有Git写操作 |
| 全HEAD binary diff，排除Key脚本 | 1469695字节；`72b5674c66d0609501c4eea3258ec208ad3da9a87bbfb77d88b8e3c68ea1f631`；包含既有用户改动，不冒称仅D3差异 |
| 当前源码指纹 | `8938d2c488173e740ea36675b18d647d180869cb04b9c276d69e44a55231d98a` |
| 实际source/build | 249源、1647编译输入、137输出，含receipt共138；逐项哈希及source重枚举均一致 |
| 当前build receipt | `8bb7f1341b15314fabbc6152a94c64512201060d0f54498806abfb13c1ac2e6b` |
| Harness规范化映射hash | `a731f72a1a6fbf70dfe34f9e207c520b1fa151b3d49aef696a17e832a0ee7e0f`；按实际`tools/harness/rounds.json`的JSON序列化独立核对，不与build receipt混用 |
| 当前Windows包 | `windows-x64/后台 包 & D3/`；7694 payload/134组件；实际payload重枚举及逐项hash一致 |
| 当前封存 | 10611项中10521非数据库项核对无漂移，90数据库/旁文件项跳过；更早80/94排除记录原样保留，不声称重新核验旧数据库 |
| 九叶声明输入 | 2349次实际比较、265唯一输入，无漂移；不是2394次测试执行或249功能源的同一口径 |
| 写入前原R1～R4报告 | 92552字节，`56671059e70722c78fe3687a8236eaa05a757e7aec4f747b5a0e10a37ccd110c` |
| 父B09审查报告 | 106286字节，`be4e6685df8a3be37fd78c3e30483437ed73c0e394e8960b7102a597197d955d`；未修改 |

累计比较以R4封存`20261110T154634Z-sdk-entry-alignment-fix/build-receipt.json`为基准：**19个既有功能源修改、5个新增、0删除；11个编译输入和14个输出修改，编译/输出文件数不增加。** 不只审最后一次D3差异。D3交接的36份公共增量（31既有+5新增，新增为四测试及ADR012）是相对D3实施前基线的另一口径。

五个累计新增源均已审阅：`tests/analysis/session-timeout.test.ts`、`configurable-budget.test.ts`、`budget-sdk.test.ts`、`budget-host.test.ts`、`budget-job.test.ts`。既有增量覆盖共享model-security契约/声明、IPC类型、pi-adapter、analysis budget/service/types、IPC methods、JobRunner/state-machine、ModelService/broker、五份邻接测试、collector及round映射。

另核对未跟踪的`tsconfig.tsbuildinfo`：6958字节，`3c12e63033922581931eb5f1eb1b8743a4a9bdbd6f720b51c803ad708f36abdf`，内容仅179个root路径与TypeScript5.9.3版本元数据；不在当前source/build/payload或seal内，也不是本审查产生的文件。原typecheck是无incremental选项的`tsc --noEmit -p tsconfig.json`，未把该文件当作验收证据，未删除或修改；Key脚本继续排除。未把工作树声称为干净。

### 3. 新增P2：B09-FIX-1-R5-01 — D3预算没有穿透公开IPC schema

**状态：open / changes_requested。依据为明确的静态入口链路，未运行复现。** 本ID不是父审查中的`B09-R5-01`。

定位：

- `packages/contracts/schema/commands.schema.json:1174–1205,1339–1375`：`connection.test.limits`与`analysis.start.budget`的实际入站白名单及上限。
- `packages/contracts/schema/envelope.schema.json:1489–1520,1654–1690`：对应公开envelope仍是相同旧约束。
- `services/host/src/ipc/methods.ts:42–64,89–117`：加载真实`schema/commands`，编译payloadChecks；不符合即返回`INVALID_PAYLOAD`。
- `services/host/src/ipc/server.ts:199–203`：先调用`commandError()`，有错误直接send并return，尚未进入`analysis.start`/`connection.test`处理器。
- `services/host/src/ipc/methods.ts:470–497`及`tests/analysis/budget-job.test.ts`中的冻结/期限接线检查位于该门禁之后，不能修复或证明门禁之前的行为。

**批准政策和当前公共schema的冲突：**

| 显式输入 | ADR012/内部验证允许 | 当前公开schema |
| --- | --- | --- |
| `analysis.start.budget.maxToolCalls` | 1～64，默认32，含提交 | 根本无该属性，`additionalProperties:false` |
| 分析`maxRequests` | 1～32，默认8 | 最高8 |
| 分析`maxOutputTokens` | 1～8192，默认4096 | 最高2048，连显式填写新默认4096也拒绝 |
| 分析`maxTotalTokens` | 1～2097152，默认262144 | 最高65536，显式新默认同样拒绝 |
| 分析`timeoutMs` | 1～300000，默认45000 | 最高45000，长文显式延长进不去 |
| `connection.test.limits` | ADR012规定合法上界统一、默认不随分析扩大 | 仍为30000ms/4请求/2048输出/65536总token；同样没有maxToolCalls，显式45000ms也被拒绝 |

在其他字段都符合当前命令schema的前提下，仅给分析budget添加`{"maxToolCalls":1}`，就会由于额外字段拒绝；或者给`{"maxOutputTokens":4096}`、`{"maxTotalTokens":262144}`、`{"timeoutMs":60000}`任一值，也会越过当前旧maximum。以上是逐项读取schema和入口分支得出的**静态推导，不是假称已执行的失败测试**。完全省略budget时仍可进入内部新默认，或只传旧范围的字段可通过旧门禁；不能因此声称“每个显式任务可配置”已完成。

影响：后端/CLI是本阶段唯一获准产品入口，用户无法按已批准D3设置新工具额度或较大请求/token/期限；之后的Flutter若沿同一协议也会遇到这一拒绝。实际新Windows包携带这两份同字节schema，因此问题不局限于源码或测试配置。没有证据表明这是授权上限被绕过或秘密泄露；它是当前已批准功能和三端共同契约的实质缺口。

现有新测试分别调用内部`validateModelLimits`/AnalysisBudget、实际SDK+fake fetch、受控child的ModelService，或直接JobRunner及AST接线检查。它们未让这些新合法值经过真实`commandError`/serve入口。当前通用CLI成功及2310 GREEN不能覆盖这个缺口，也不能把发现降为只有未来UI才需要的事项。

**原实现会话所需最小整改与证据：**

1. 先补公共业务RED：实际公开command校验与envelope契约对新字段、显式新默认、各最高值接受；每字段上界+1、0/非整数/错误类型/未知字段仍拒绝。至少覆盖上表各项，不只新增AST或内部validator断言。
2. 同步两份公开schema与批准的共享policy，保留严格白名单、整数下界、费用上界与IPC版本1；不得为“通过”删除schema校验/`additionalProperties:false`或在CLI绕过入口。契约的加法修正不授权扩大任何真实预算。
3. 补自有隔离库/合成数据/假模型的实际IPC接线控制，证明规范预算进入同一Job、worker和提交截止；仍只有分析Job可扩到五分钟，其他Job上限及更短host cap优先，不因同步ModelLimits而扩大连接Job期限。非法值应在任何模型/系统凭据操作之前拒绝。
4. 修复后生成新source/build/payload，执行对应公共负例/合法对照及受影响回归，再独立复审。不能将当前2310、1038、7694包或原R4/R5报告换hash重标为新源通过。

本审查没有实施以上修改，没有另写测试或执行任何验证器复现，也不为复现请求system Key、真实provider或干净VM。

### 4. 其他累计代码审阅及仍需保留的边界

除上述P2外，本次覆盖范围未另发现需要登记的重要代码问题；以下是局部代码/既有证据核对，不是对当前整体实现的接受：

- **政策与账本：** ModelBudgetLedger把固定262144 UTF-8请求字节、context估计、已报告usage、未结算预留、请求/工具及配置估算费用分开；完整SSE与终止/输出检查后，才以内部一致的五项非负安全整数usage替换本响应预留。重复历史按每请求计入，不做“去重免算”。缺失/不一致/unknown、取消、失败、截断不退额或补零；顺序外/重复结算及并行预留拒绝并保留首错。字节上界不是tokenizer或OS/RSS硬限制，供应商报告及配置价格不是账单认证。
- **跨attempt与工具：** 分析attempt使用共同剩余请求/token/工具/费用和绝对截止，不重新给满额；submit_analysis纳入统一工具数。worker在gateway前检查，host独立计数，完成receipt不能声称超过grant或与host收到的工具工作不一致。费用上限需价格，USD1不是默认额度/授权。
- **期限：** 用户已批准模型/分析默认45秒；D3增加显式分析最高300000ms。内部分析policy冻结、JobRunner分析专用扩展、更短host cap、持久租约deadline透传及等号拒绝代码可见；但公共入口可达性被本P2阻断。SDK准备前计时、取消/first-error和R5最后派发边界保留；虚拟timer+锁定SDK控制不当45秒真实provider计时证据。
- **诊断与安全：** budgetDiagnostic限制kind/schemaVersion、固定boundary、有限计数和安全数值，先规范化再脱敏，拒绝额外字段/getter/proxy/非法原型数值；host实际close后经broker传递。它不是成功receipt、财务凭证或可迁移领域记录。requestIndex的33是32次之后的拒绝槽，不是第33次派发权限；phase每origin64等原界不变。未见新增权限、Key/body/rawerror泄露、网络目标放宽、模型/HTTP自动重试、discovery或运行时安装路径。
- **未放宽项：** SDK1.4.0 bundle/VERSION；无请求native SDK15秒/20秒wrapper、目录15秒、受管负例10秒、PDF5秒、凭据3秒、一般测试15秒保持。D1累计2MiB/帧64KiB/8192帧/参数64KiB/text与thinking各32KiB/最终候选24576以及候选、引文、数值和文档绑定不放宽；父watchdog仍15000+该次模型期限。
- **live仍是独立权限域：** collector保留case45秒/whole60秒、累计8请求、每响应2048、65536token、估算USD0.10、单grant至多4及显式16工具。D3产品默认/最高不是修改这些旧live边界的授权；所有旧grant/subgrant/余量关闭，不能因Key仍保留就再读Key或重跑。
- **兼容与范围：** SQL、持久化分析schema、Harness3/证据及提示词未改。30个相关编译文件逐字节不变，paper.open/read与history.list/read处理器保持原实现；四字段历史、human头、人工元数据/分类/notes保护及证据定位未因预算修改而重写。提高请求/总token/工具/费用/时间本身不改变cache身份；输出与attempt仍沿既有generation身份。旧partial可能命中，需显式force；读历史/改预算不自动收费。旧H2/H3库及186+8比较没有本次新执行，不把限定继承当整个程序语义等价。备份一致快照/GC/远端恢复未新增完成，不能借本次预算审查提前放行未来轮次。

### 5. 已保存执行证据的核验，不是本审查重跑

原有效RED分别为`60/11/49/0skip`、`11/0/11/0skip`、`64/54/10/0skip`、`12/11/1/0skip`；准备错误另留。四新D3文件共88项，加旧期限两个转正对照净增90。对前一45秒源的2220具名出现核对，2177保留、43按政策改名；133个新名称不等于133项净新增覆盖。当前51项session-timeout控制包含此前49及本次两项正向变化。R4的2171与45秒2220也不冒称本次重新执行的相同源。

- `d3-full-tests.json`：78文件、2310/2310，0失败/skip；原`vitest run`，无名称过滤；命令295795ms、exit0、`outerTimedOut=false`，NODE_OPTIONS/NODE_PATH unset。邻接`d3-adjacent2-tests.json`为1293/1293。
- 当前B09确切目标1038/1038，但只读外证post仍2。原T05公共204在全源内；11私有历史控制和parser13是各自证据，不与全源相加。

| 叶 | 当前保存的本地测试通过数（0skip） | 整叶/外证结果 |
| --- | ---: | --- |
| B01 | 53 | exit0 |
| B02 | 165 | 正式recheck测试exit0，外证exit2 `WINDOWS_RUNTIME_EVIDENCE_REQUIRED` |
| B03 | 58 | exit0 |
| B04 | 241 | exit2 `LIVE_DOI_EVIDENCE_REQUIRED` |
| B05 | 261 | exit0，当前同源13自造解析准入 |
| B06 | 118 | exit0 |
| B07 | 135 | exit0 |
| B08 | 325 | exit2 `ACCEPTANCE_EVIDENCE_REQUIRED` |
| B09 | 1038 | exit2 `B09_EVAL_REPORT_REQUIRED` |

2394是九叶重叠执行次数，不加到2310当unique。当前B09用的是缺当前report的`REQUIRED`，不把R4时指向旧failed报告的`INVALID`混写为当前post。

Windows新包为开发机内真实Node24.22.2/SQLite3.53.4、SDK双模式、两PDF/双协议CLI、细SSE、fail-fast与完整性控制，以及新D3四个受管控制/24回环HTTP。D3 known两API各8请求、21工具、960**合成**token；unknown各4请求后拒绝第5次且usage仍null，诊断有实际close见证。原件说明独立Node读回Run/Card为0、integrity ok/FK0，审查仅核对报告/代码，没有打开或另hash数据库。这些不是外部provider、系统凭据、真实账单、完整科学分析或公共新预算入口成功的证明。

**历史失败不能删去或倒填：**

1. `d3-expanded-core-tests.json`的88/87/1为新OpenAI用例原15秒wrapper超时；原阶段未保存。私有12观察及原配置无观察器88恢复、后续1293/2310/声明正向分开留证。观察不是正式验收；原环境/冷启动根因未知，不称已有产品修复或可靠性保证。
2. 首`harness-B02-summary.json`的165个断言通过，但afterAll rmSync EPERM导致tests exit1，是失败而非GREEN；批次停止、私有观察/相对路径准备纠正、唯一原整叶recheck的165/tests0/post2都保留。没有证据恢复文件锁持有者或保证清理稳定；本次不操作该旧Temp树。
3. SDK测试括号、fake store缺close、快照目录遗漏及私有module路径误猜等准备失败不充业务RED；SDK默认子进程已启动而未落盘/断言未到的调用不伪称成功。未用加时、预热、改loader/环境、删断言换GREEN。
4. 历史真实MODEL_TIMEOUT/MODEL_BUDGET_LIMIT的原始分支、未知用量/数值引用或环境触发仍未恢复。合成的结算机制和当前GREEN不回填旧receipt、调用数或账单；保守预留不是已消费。

以上恢复记录可作为当前保存正向证据审阅，但不关闭历史可靠性风险，更不覆盖本P2。若新适用必测再失败，仍按blocked处置和两次同类失败停止规则，不借旧GREEN放行。

### 6. 交回原实现会话与权限边界

1. 先按B09-FIX-1-R5-01补真实公共入口RED、最小schema/接线整改及当前同源回归，更新交接后再交独立复审。审查会话不修改产品、测试、status、Gate或旧证据。
2. R2对本FIX两项原P2的限定关闭、R3端口整改、R4候选/数值/SDK入口限定接受及R3-N01已处理继续作为各自目标历史；它们不覆盖当前新的公共契约缺口，父B09-R5-01/E01也不在此自闭。
3. 当前最终源完整同次两case成功、完整receipt/usage、worker退出、独立持久化读回及正式真实准入仍缺；T08/T09不能靠累计历史case拼接。最后真实权限关闭记录为2026-11-11T06:22:56.422Z，本阶段0真实collector/provider/system Key，不复用旧approved JSON、额度或未消费余量。之后若需真实验证，仍须新源/配置/数据/内容/精确system只读探针范围/预算/绝对窗口的直接授权。
4. ADR003→ADR002保持：当前可用Windows开发机真实包，但包内runtime及适用的真实凭据跨进程读取/仅自建清理与单独授权不免除；干净/无预装Node、小范围分发在V01/V02。macOS/Debian原生deferred_by_user不等于passed，同等代码和独审仍需；签名、三端Actions Release到发行阶段。无Flutter、自动Agent/模型切换、Git写、后轮、CI/Release或Gate批准。

### 7. 本次关键指纹附录

以下是读取到的当前字节绑定，不是认证、测试执行或权限凭证。

| 仓库文件 | SHA-256 |
| --- | --- |
| `packages/contracts/schema/commands.schema.json` | `9412235e3c097ba91fa68cdc9574f0d15cbaeb1392c9b0f13f84d274ced104a6` |
| `packages/contracts/schema/envelope.schema.json` | `132f501138f3ed8acaead95e18ee7db2a38eeb59196cfaf17f6f38d38cb31e74` |
| `packages/contracts/src/model-security.mjs` | `d49250c3ff789eb01af152ef9655db8ebae8ac4d02fd134ab8dd994f77485231` |
| `services/host/src/ipc/methods.ts` | `f274549e04fc2a714a2e78a81ac8f8064eb19e0dcbcd1d961e9bf4237c7cdd2a` |
| `services/host/src/ipc/server.ts` | `2cbdc86565561e4caa129db0462ae4fcdeb1e00d2b59375d1f649656387e7934` |
| `tests/analysis/budget-job.test.ts` | `dacd65635d8a9f76960e792bc1d450010f1e395047def0f76ed2e5a14c90cdd5` |
| `docs/adr/012-configurable-analysis-budgets.md` | `94c6570e8be0e5da996fdd8309551393315c8c00d77f9128b6af5f7c8558daa2` |

当前证据根内原件：

| 相对路径 | SHA-256 |
| --- | --- |
| `D3-budget-implementation-handoff.md` | `b204c3333fdeb4aa49ebb18621b51eca6f6e7b2dc55ade6a80263b014c0fba36` |
| `user-d3-approval.json` | `a18f87b3b3e56ed08958f5a5699a563cf408760c2132cdcc0a4f5aaf88ed2859` |
| `current-code-identity.json` | `8077f150f33b5d08c356b5a08b5f3a87a9ea22e810552c0d56f880ce9853a661` |
| `review-fingerprints.json` | `b17b38d2515e715b90af8afd33405491589bb8effa751a00b72566e9522f2fc6` |
| `changed-files.json` | `5e198b5e39d5c504fa986d67434b4a9867f0f5b61a3b557e44d81524bc718fd5` |
| `regression-matrix.json` | `0ab67b0b01cdc434f484b34a641028ab17552f0c43718b4cf496144b99e52307` |
| `d3-full-command.json` | `ad391e9b0d86743d98df33e0ab8629217fc0632f5185935dff36a698a01b6451` |
| `d3-full-tests.json` | `f72f13b8b8ba89ee6b5f0e37ad9a65f0ec69d4b5152b3d1ee9f1f90648fef95f` |
| `sdk-wrapper-disposition.json` | `c2943cb9ef33c4a0ab0e5b5990657ff9a38e10b3870e57c255a68c07aea8b022` |
| `b02-cleanup-recovery-disposition.json` | `c30c938c63e9288260fd730fad119fb634ed24e0a87b1df296d0952c79e603fe` |
| `native-d3/report.json` | `75f07180571d8e5a0a63420b14aba4f90fcc7f622e8426d174265f9948d463b0` |
| `compatibility-applicability.json` | `1e97c5ca3cabb09e34628851abae6a5acf1ae68232e8f38aea2a60b4851bf97a` |
| `handoff-validation.json` | `b5ae21f8ea33c255dfe47e8ded286a9ce7b33b874fea14d2c4b54ee6368440c8` |
| `sealed-files.json` | `2bc08c9f3bdad0eaffb6fa7bf33f747458de9d4d9abd9c11595b4fdb21e6288a` |

本次只追加本R5。原R1前22721字节、R1+R2前44496字节、R1～R3前66874字节及R1～R4前92552字节保持；不改父报告或封存来制造通过。专用read返回`deltabox session has not started`后，使用可用的只读ctx/Python核对及带固定目标、长度/前缀/hash断言的单文件追加，没有执行产品模块作为替代。

## R6 — 公开预算整改及清理恢复复审：连接 Job 截止未下传，仍需整改和真实证据

审查记录时间：2026-11-12T00:05:11.193Z。仅追加本节，R1～R5及父B09审查、原失败和历史限定关闭不改。

### R6.1 结论、身份和审查权限

**结论：`changes_requested + needs_evidence`。新增一项P2：`B09-FIX-1-R6-01`，公开 `connection.test` 未将连接Job的绝对截止传入模型执行链，不能只靠定时取消及最终拒收保证到期后不派发。**

- R5-01原先的“两份公开schema拒绝D3合法字段/上界”缺口已在当前源修正，其直接schema缺陷可关闭；这不等于连接执行边界、T07或整轮通过。下述R6-01单独登记，不混同父轮`B09-R5-01`。
- 仅测试夹具的异步清理、原断言保留和当前本地恢复证据可以在本节所述范围接受；不宣称历史EPERM/SDK/IPC根因已修复，也不覆盖R6-01。
- 当前仍应保持B09/FIX-1 `review / blocked / needs_evidence / allCurrentRequiredPassed=false`。没有当前同次完整真实两case，不关闭T08/T09/E01、父R5-01完整验收或任何Gate。本审查未改status。
- 可见身份为Pi宿主AI助手；宿主未给出可独立核实的精确provider/model ID，不冒称认证GPT-6 Astra，不切模型或创建Agent。本次可见对话从审查请求开始，未参与待审实现、测试编写或实测；不冒称自己就是原R1～R5的同一会话/同一reviewer。共享检索库返回的旧日期片段不作本次执行或会话隔离证明，结论来自本次对当前文件的独立只读核对。
- 已先读ADR003→ADR002，再核对AGENTS、status、实际轮次§25～27、修复计划、B09对应计划/必要设计、ADR012及既有审查。**没有运行测试、构建、产品模块、SDK、CLI、collector、数据库查询或网络/系统凭据操作。** 所有测试数都是对保存原件的核验，不是本会话重跑。
- Key脚本及副本不读/hash/copy；数据库及旁文件不读/hash/query，旧失败Temp不访问。TypeScript仅用于静态解析测试AST，没有执行提取出的回调。唯一项目内容写入是本审查报告追加。

### R6.2 精确目标、真实diff与新增文件

当前证据根（下称`E`）：`artifacts/B09/B09-FIX-1/20261111T165738Z-cleanup-causality/`。前一公开schema整改根（下称`P`）：`artifacts/B09/B09-FIX-1/20261111T153527Z-r5-public-budget-contract-fix/`。

| 项目 | 本次只读核对 |
| --- | --- |
| 起始/追加前HEAD | `419323634caa5a0141882bf9567b378fd05209ee`，main领先origin/main 1提交 |
| 当前Git状态 | 29项tracked改动、268个untracked文件；index为空，保留既有用户工作 |
| 全HEAD binary diff，排除Key脚本 | 1496759字节，`9bd93e0ee97e0e1c9c875f34ecdc7ad1e79c98d0cd1280d8a67b3dadab418e7b`；不是本轮补丁大小 |
| 当前功能源 | `7a0843aa0d3f6a7b6628f19ad1803bf48698e73b40bb59f3a6a4333d18616e04`；重新枚举251源并逐项核hash一致 |
| 构建 | 1647编译输入/137输出逐项一致；含receipt为138；receipt `a3ffe1febe36a986ece7f8b10220f9d6d7db74cf99dfc6615f1023b1a502848f` |
| 规范化Harness映射 | `ffb79f55e9288f7f67c0736d819c27de31f1e33bf8e106c19b6bfbf474d56752` |
| 当前封存 | 10519项中10425非数据库项核hash无漂移；94数据库/旁文件排除，不声称核验这些内容 |
| 声明输入 | 从九份实际`result.json`独立比较2367次/267唯一输入，无漂移 |
| 当前Windows包 | `E/windows-x64/后台 包 & cleanup/`；重新枚举7694 payload并逐项hash一致，134组件 |
| 包manifest | `923a52273f2364ed5b86baeb344dd2b5242634a4ab1befe85ef6fd66b5fa97ff` |
| 实际测试运行时绑定 | 保存完整测试命令所用旧45秒包内Node与当前包内Node同hash `1c331340fa6cac5e4294725959070a143fa0507195a78ad77eed7943f719aac9`；不是用旧包冒充新整包 |
| 追加前本报告 | 113290字节，`d22c9c460f9b6ee6239fd81f3e89646d9a340e13a76235743b87d55452c4b18f` |
| 父B09报告 | 106286字节，`be4e6685df8a3be37fd78c3e30483437ed73c0e394e8960b7102a597197d955d`，未改 |

相对独立R5的8938源，实际功能源差异为**4修改、2新增、0删除**：两份schema、runtime-smoke、rounds映射修改，新增`ipc-budget-contract.test.ts`和`runtime-cleanup.test.ts`。1647编译输入均同字节，137输出仅两份schema改变。相对305a，功能源只改runtime-smoke/映射并新增runtime-cleanup，所有编译输入和输出均同字节。

本次阅读两份新增文件全文，并查看从P/baseline、E/baseline到当前文件的真实文本diff及映射增量；没有用`git diff HEAD`遗漏未跟踪的新文件。15份累计公共文件及两审查报告hash均与当前交接一致，清理阶段11文件增量与累计15文件口径分开。其余早期未提交工作按已有审查/字节绑定保留，不称本次重新审完全部产品。`git diff --check`退出0，仅既有LF→CRLF警告。

### R6.3 P2 · B09-FIX-1-R6-01 · 连接Job的绝对截止没有进入凭据/worker派发链

**状态：open / changes_requested。静态控制流发现，未运行复现，不伪报业务RED或已观察到真实越期收费。**

定位及链路：

1. `services/host/src/ipc/methods.ts:442–467`，尤其459–461：`models.connectionTest(input, { signal: e.signal })`，遗漏已经可用的`e.deadlineAtMs`。调用前后各一次`e.assertActive()`只能约束起点和结果，不能检查中间每次派发。
2. `services/host/src/jobs/job-runner.ts:506–512,546–560,611–634`：JobExecution实际包含持久截止；连接仍默认45000ms或显式更短host cap，timer到期后才调用cancel/abort。这些值没有被改成五分钟，问题不是数据库期限写错。
3. `services/host/src/models/model-service.ts:649–656,732–765,790–793`：现有API接受`deadlineAtMs`，将其交给`createModelDeadline`、broker及worker消息；因为公开连接入口没有提供，该链上收到的都是undefined。Host在`452–458`的boot后最后检查仍执行，但它没有连接Job的绝对期限可查。
4. `packages/contracts/src/model-security.mjs:407–445`：绝对截止为undefined时，不设绝对timer，也不做`Date.now() >= deadlineAtMs`检查，只能等待parentSignal。`services/agent-worker/src/pi-adapter.ts:211–225,282–289,434–437,1022`同样依赖传入deadline和自身相对时限。
5. 本轮`packages/contracts/schema/commands.schema.json:1174–1210`及`envelope.schema.json:1489–1525`把公开连接模型限额放到300000ms。因此此缺口已能通过当前公开JSONL入口使用；不是只存在于内部调用或未来UI。

**影响及条件：** 连接Job默认仍45秒，但合法显式模型时限可达300秒。如果父事件循环/定时取消或跨进程abort交付迟到，或墙钟已跨过持久截止而相对timer尚未触发，host/worker的当前活动性检查会继续认为调用有效；到期后仍可能发送带Key的run或继续外发模型请求。最终`e.assertActive()`会拒收迟到结果，却不能撤销已经发出的请求/费用。显式更短host cap也有同样窗口。常规及时取消通常能够停止任务，不等于每个派发点守住既定截止。

这不是把旧45秒/300秒政策重新判错，也不是要求缩小已经批准的公共schema；是公开连接路径没有使用已存在的绝对期限能力。遗漏行本身早于本轮schema修正，但本轮扩大公开模型限额后仍在当前累计目标中适用；旧R5未单列此项不构成豁免。ADR012要求保留非分析Job期限、截止等号拒绝及派发前检查，不能仅验证最终Job状态。

**最小离线复现条件（交原实现会话，尚未执行）：**

- 沿新`ipc-budget-contract.test.ts`的真实serve/registry/JobRunner/ModelService链，用自有库、memory假Key、受控child，发送合法`connection.test`且`limits.timeoutMs=300000`。
- Job获得原45000ms（另测12000ms host cap）租约后，在受控child发boot之前将受控`Date.now`推进到该Job的截止等号或+1ms，但不推进定时取消回调。按当前代码，window没有该deadline，boot分支可继续`send(run)`，run中也没有该绝对截止；应要求此时0run/无run-sent/无成功receipt。-1ms保留合法对照。
- 若worker已经启动，还应验证同一Job截止在broker/worker实际派发前生效，至少用现有实际锁定SDK+fake fetch负例证明无新增fetch；不需要真实Key、供应商或等待45秒/5分钟。

**现有GREEN为什么没覆盖：** `tests/analysis/ipc-budget-contract.test.ts:460–489`只检查connection的持久deadline及到期完成被拒绝，没有像分析分支那样断言`observed.deadlineAtMs`等于Job截止，也没有在boot/新派发前越界。`E/native-public-max/native-cli-report.json`两连接约2033/1952ms完成，独立读回45007/45011ms包含排队差，证明的是保存期限和快速正常路径，不证明到期派发被阻止。2362/1126 GREEN不能替代这一负例。

**最小修复建议：** 在connection处理器现有options中透传`deadlineAtMs: e.deadlineAtMs`，复用ModelService→broker→worker的既有最早截止机制；保留signal、前后`e.assertActive()`、Job timer/取消首错和现有公共上界。不要把连接Job放宽到300000、重置期限或用最终拒收代替派发保护。先补上述公开链RED，修复后覆盖正常/等号/超过、默认及更短host cap、凭据/boot/派发边界、取消与首错优先级，再完成受影响同源回归/新包及独立复核。本审查不实施这些修改。

### R6.4 原R5公开schema缺口的限定关闭

两份schema真实diff只同步批准的整数上界及新增可选`maxToolCalls`：请求32、输出8192、总token2097152、工具64、timeout300000；分析attempt仍1～3、cost仍0～100。整数下界1、严格白名单、optional语义和IPC1保持。没有在CLI绕过校验或放松候选/持久化schema。

新增公开46项已直接使用实际commands、`commandError`及envelope，覆盖省略/空预算、显式默认/最高/最低、上界+1、0/负数/小数/错类型/未知字段、协议2拒绝；非法JSONL在dispatch/凭据/worker之前拒绝。有效分析经真实JSONL/Job/AnalysisService/ModelService及受控child、真实自有SQLite，检查冻结预算、同Job、deadline、发布及更短host cap/截止等号拒绝。这是公开接线证据，受控child不冒充真实SDK或系统凭据。

P中原42/19/23 RED、第一次42/41/1新断言错误及纠正后46/46均保留；当前7a08全源及B09保存结果实际包含这46项。原R5-01所指的门禁拒绝据此在当前范围关闭；R6-01是进一步的连接截止遗漏，不能由该关闭推导T07通过。

### R6.5 异步清理、失败保留与风险处置

`tests/platform/runtime-smoke.test.ts:14,48–50`返回单次`fs.promises.rm(temporary,{recursive:true,force:true,maxRetries:0})`。无catch吞错、sleep、自定义retry/backoff或产品监督器修改；使用原自有Temp，未将清理范围扩大至旧失败目录。原beforeAll与12个注册测试表达式（共13项）静态解析后文本逐字一致，原36项路径/hash/进程回收断言保留；`vitest.config.ts:9–10`的test/hook均15000ms，没有单hook加时。

新`runtime-cleanup.test.ts:28–112`只执行本仓库可信afterAll表达式并注入假rm，核等待、单次调用/零配置重试、EPERM/EACCES原样reject、同步异常及原hook期限。不是生产eval路径、模型业务RED或Windows错误根因证明。保存6/1/5→42/42、当前完整及正式叶success均可接受为本地夹具恢复；本审查未运行这些回调。

原生控制与反例均保留：原受管4worker序列及一次check-phase对照能同步EPERM，而PID已回收；高层close可早于native close，但ProcessWrap1时也出现同步成功，故它不是充分原因。存活映像下rmSync/unlinkSync都拒绝。异步对照与同组新同步对照均成功；异步观察17个正常递归流程回调（包含目录非空的遍历分支），chmod0、unlink错误0。`maxRetries:0`只约束API配置，不宣称改变固定Node内部Windows处理，也不把一次成功推广为所有调用都没有内部错误分支。

原P/full2356断言全过但afterAll失败仍是`success=false/exit1`；旧IPC邻接289/287/2、私有2/2观察、原配置无观察器289/289均保存。现有新的全源/正式B07/B09和原生正常路径可作为当前恢复证据接受，不要求穷尽历史OS原因或重复收费追账。历史锁持有者、SDK/IPC触发因素仍未知；新适用必测再失败，必须恢复blocked、取最小安全轨迹并按两次同类失败规则停止，不能拿本节或旧GREEN豁免。清理候选的限定接受不消除R6-01。

### R6.6 保存的执行证据核对（不是本审查执行）

- `E/cleanup-full-command.json`为原`vitest run --reporter=json --outputFile ...`，无case筛选/额外loader，elapsed292718ms、exit0、outerTimedOut=false、NODE_OPTIONS/NODE_PATH unset。
- `cleanup-full-tests.json`：**2362/2362、80文件、0skip、success=true**，没有仅数断言掩盖hook失败；与P/full2356逐文件/全名多重集比较，旧2356全部保留，唯一新增6。
- 九份实际`result.json/tests.json`各本地build/types/format/secrets/repro/tests均0，无失败或skip；countsAvailable均true，映射及输入hash与当前一致。四post2不标整叶passed。

| 叶 | 保存的本地测试 | 整叶/外证 |
| --- | ---: | --- |
| B01 | 53/53 | 0 |
| B02 | 171/171 | 2，WINDOWS_RUNTIME_EVIDENCE_REQUIRED |
| B03 | 58/58 | 0 |
| B04 | 241/241 | 2，LIVE_DOI_EVIDENCE_REQUIRED |
| B05 | 261/261 | 0，同源parser13 |
| B06 | 118/118 | 0 |
| B07 | 135/135 | 0 |
| B08 | 325/325 | 2，ACCEPTANCE_EVIDENCE_REQUIRED |
| B09 | 1126/1126 | 2，B09_EVAL_REPORT_REQUIRED |

2488是九叶重叠执行数，不加到2362当unique覆盖。B02当前171含新增6；B09增加原runtime-smoke36及新6，映射其他必测/检查没有删减。

新包保存证据分层为：包内Node24.22.2/SQLite3.53.4、SDK双模式原15秒、两自造PDF/双协议4回环请求/4CLI16方法、缓存与人工四字段/分类保护、独立读回；细流、4fail-fast、12完整性及4D3账本控制/24回环请求另列。额外最大公开预算6CLI22方法/6回环请求，两API实际收到8192输出；4分析Job与2连接Job期限独立读回如§R6.3所述，**不是实等5分钟或截止竞态验收**。T05私有11和parser13不是额外2362 unique，usage是合成、不是供应商账单。审查读取这些报告/相关代码及hash，未打开测试数据库重查。

细流缺私有fixture等准备失败、原生反例及错误假设留存，不充业务RED；当前正向没有覆盖新发现的连接派发边界。

### R6.7 兼容、阶段和真实权限边界

除公开预算契约外，R5到当前的所有编译输入同字节；SQL、分析持久化schema、Harness3/提示词、SDK1.4.0 bundle/VERSION、候选/数字/完整单引文与证据绑定不改。存储/library/解析代码与历史四字段、人工元数据/分类/notes/human头保护未因本轮清理改写。当前原生报告的人工保护/cache/无请求历史读取是局部正向证据；旧H2/H3及186+8未重跑，不将字节继承当作整个程序语义等价。

三端共享JSON Schema保持同一契约，没有平台专用成功stub。macOS/Debian原生仍deferred_by_user，代码/独审不豁免；本节不是两端原生验证。未新增完成备份快照/GC/远端恢复、B10以后或Flutter，不能借清理`rm`把产品GC视为已实现。网络目标、TLS、Key存储/不记录正文等既有安全边界不扩展；新发现属于期限执行缺口，不是已证实Key泄漏或真实越期账单。

ADR003→ADR002不变：开发阶段可使用Windows真实开发机包；包内运行时、适用系统凭据跨进程读/仅自建清理及单独授权仍需满足。干净/无预装Node、独立VM与小范围分发到V01/V02；签名及三端Actions Release产物到发行阶段，构建不是功能验证或发布授权，不在此索取延期资源。

最后真实权限2026-11-11T06:22:56.422Z已关闭，当前无新的collector/provider/SystemKey权限。历史unknown用量、保守预留非消费、失败报告/关闭grant及保留Key不重写；当前仍缺适用外证和同次完整真实两case成功，不拼接旧case。须先修复R6-01、完成当前验证与独立复审，再由用户决定是否另开最终源/内容/配置/凭据范围/预算/窗口的新真实授权。

### R6.8 关键文件和证据hash附录

SHA-256仅绑定读取到的字节，不是认证或权限凭证；更多逐项绑定见E/review-fingerprints、sealed-files及本节核对范围。

| 文件 | SHA-256 |
| --- | --- |
| packages/contracts/schema/commands.schema.json | bf4de59bc078fb18ed9b6b0ce93f4479d11917cc3bedac75424c8026009f713a |
| packages/contracts/schema/envelope.schema.json | 07082f008ef1ace4f97eb86a7e6c27209bf7d44d25141c28529d882e11697f39 |
| tests/analysis/ipc-budget-contract.test.ts | dec5074e05a86e3487d1199e911f18be7a149f812f9c2f18a37ad419e40213d2 |
| tests/platform/runtime-smoke.test.ts | dbfb611e5db1c186959cea407514427e25c2a26aa494fd86b9df3d1044de18b9 |
| tests/platform/runtime-cleanup.test.ts | e3ba5712b9d8c7e250d412cd787d54cc78ad13d4452ecfb0598ebc8b25f7523e |
| tools/harness/rounds.json | 9743b418ea2f9288603b68622afafacbce5f772f119ba6ccc1b8cfbb1bfa368c |
| services/host/src/ipc/methods.ts | f274549e04fc2a714a2e78a81ac8f8064eb19e0dcbcd1d961e9bf4237c7cdd2a |
| services/host/src/models/model-service.ts | d2a0f37c58f9c3305e7f0cb489b5f9cc80dc9404e2038c1a5835363fffda4dc1 |
| services/host/src/jobs/job-runner.ts | 6cedbf15f3a7b47f72c877834acea4d9d2250dbd9965365c5ec427bbf8e0520e |
| packages/contracts/src/model-security.mjs | d49250c3ff789eb01af152ef9655db8ebae8ac4d02fd134ab8dd994f77485231 |
| E/Cleanup-and-R5-independent-review-handoff.md | a927542323a367a5cd00f888a379f240ecb5f1ee30f7b54311b129a36af13070 |
| E/cleanup-full-tests.json | 4fe55bd3c0d45a301f0eb9e7968a3ff1d30fdc328a5a2255c24c21aea44477a7 |
| E/regression-matrix.json | e6e385c660090b1fa02c4a9820eef47478d5be7e4a014ff46e041fd03207157f |
| E/actual-declaration-inputs.json | 044378a7faecc90529cb8965922742d7da5d984732c3c751ebbdc17193373341 |
| E/native-public-max/native-cli-report.json | 1016da361557ca5277673b626d278ecb5cace2a58be9d8f203e2dac12a6523eb |
| E/native-async-cleanup-probe.json | 0b296ca730d8e1a1ad67e559bd726f216ddd6ef3756195e53d9dbf89ba2e6d62 |
| E/sealed-files.json | 5f5db3757390de8f0d13710372330a8232e0ca31827061bd3b0fd4138d6063a5 |

### R6.9 交回原实现会话

1. 按R6-01先写离线公开链失败测试，最小透传连接Job绝对deadline；不要改已批准上界、加sleep或扩大Job期限。修复后的源码/包/受影响声明及独审须重新绑定，当前7a08证据不能改hash冒新源通过。
2. 原R5公开schema缺口及清理候选只按本节限定处置；保留历史失败/未知原因和新失败恢复blocked的条件。没有真实成功证据不关闭E01/父R5完整验收/T09或批准Gate。
3. 本会话到审查报告为止，等待用户回原实现会话执行修复/收束；不自动Agent、测试、真实调用、Git写、后轮或发行。

专用read/PowerShell工具返回deltabox未启动，本次用可用ctx文件/数据接口只读核对，并以固定单文件、原长度/hash和HEAD/diff守卫追加。只读导航中的文件名/对象形状查找错误已按实际文件纠正，不计测试或产品失败，未补造证据文件。追加前295份非秘密dirty文件（排除本报告与Key脚本）的排序路径→SHA-256映射JSON摘要为`8eb45f8ba7b3fd8a44bab78ce8f3522d1655fb0b16f87eefe298686b98e76807`，用于追加后核对唯一写入。原R1～R5前113290字节及其hash保持，不改status、Gate、源码、测试或原证据。


---

## R7 — R6连接截止与分类细因旁证续审：代码范围限定接受，整轮仍 needs_evidence

审查日期：2026-11-12。**总体结论：needs_evidence；当前代码/本地验证证据范围限定接受，不是整轮passed。** 本次未发现新增P1/P2代码问题；关闭下述R6-01代码缺陷，保留一项非阻断元数据意见及当前真实验收缺口。只追加本报告，不修改status、任务、Gate、源码、测试或旧证据。

### R7.1 身份、独立性与只读范围

- 可见身份为Pi宿主中的AI编码助手，精确provider/model ID不能从当前工具和上下文独立核实；不把计划中的“GPT-6 Astra”角色标签当作已核实的实际模型身份。本次未切模型、创建Agent或启动另一审查者。
- 这是本审查会话的R6后续复核，不冒称新建/重新认证的独立reviewer。可见本会话没有参与本次R6整改、分类诊断实现或实测；沿用审查上下文不等于沿用实现上下文。压缩摘要、共享检索片段和代码hash不是会话隔离或身份认证凭证。
- 按ADR003→ADR002复核项目规则、当前status/修复轮§28～§33与父轮入口、修复计划和ADR012；以实际代码、未跟踪文件、报告原件和来源映射核对交接，不以实现者的“已通过”摘要代替证据。
- 本次只执行文件读取、静态差异/JSON计数/哈希及只读Git检查。没有运行项目测试、构建、SDK、CLI、collector、数据库查询、包内程序、HTTP或凭据操作。以下测试/实测数全部来自已保存执行记录，**不是本审查会话重跑**。没有读取/hash/copy Key脚本或数据库/旁文件。

证据根简称：

- **C**：artifacts/B09/B09-FIX-1/20261112T083823Z-classification-reason-diagnostic/（当前分类旁证）。
- **D**：artifacts/B09/B09-FIX-1/20261112T001704Z-r6-connection-deadline/（R6整改及6fe本地证据）。
- **L**：artifacts/B09/B09-FIX-1/20261112T054237Z-model-acceptance/（6fe的B08实证与B09失败）。
- **A**：artifacts/B09/B09-FIX-1/20261112T040803Z-acceptance-retry/（6fe的B02/B04实证及后续准备失败）。

### R7.2 审查目标与改动归属

| 项目 | 实际核对值 |
| --- | --- |
| HEAD | 419323634caa5a0141882bf9567b378fd05209ee |
| Git | main领先origin/main 1；29项tracked改动、271项untracked；index空；git diff --check为0 |
| 当前功能源 | cc720a75625e5b0aa54ddf0662b46de635d6fb0bc8e98286db75769bc521d379 |
| 当前来源/编译/输出 | 254 / 1647 / 137；加build receipt为138 |
| 当前build receipt | 265146 bytes；06e2de89649bc3de96986b85cc19e79783bf28318453b89d471ecbc5b4efbeda |
| 完整HEAD binary diff，排除Key内容 | 1510948 bytes；2069045abd36945b758549ffb3179db3c7f4b32552af271e6a0ab03403e3873f |
| 追加前R1～R6报告 | 133211 bytes；24571a9cebb10b31e5351913d46fcb7fa29e6ad3f59850fac1d0cc7aa1de0e79 |

以上完整dirty diff含用户既有工作，不是本次实现增量，也不是本次审查补丁；Git tracked diff不含的新文件另逐份审阅/绑定。相对R6的7a08目标：生产运行时只增加connection.test透传deadline的一行，新增72项测试及映射/说明；随后相对6fe的分类旁证有4份功能源修改、2份新增，无删除。当前两个新增文件为tools/b09-classification-diagnostics.mjs、tests/analysis/classification-diagnostics.test.ts；此前新增tests/analysis/connection-deadline.test.ts也已全文审阅。

C/changed-files.json的14条公共增量中其余为既有测试接线、mapping及元数据；这些是实现者改动，本会话不归为自己的修改。实看baseline/current diff确认两份旧candidate/numeric测试只补新依赖与新增文件预期，原断言未删。mapping仅九叶sourceFiles新增两文件、B09 testFiles新增一文件，原检查/postCheck不变。

重新枚举254源并复算排序映射摘要，准确等于cc720；逐项核对1647编译输入/137输出，均匹配当前receipt。与6fe入场receipt比较，**全部编译输入和运行时输出相同**；collector控制端功能和来源receipt已改变，因此不把6fe完整指纹或旧准入重标为cc720。C封存10279项中核对10273非DB项均无漂移，6项新自有库/旁文件未读；封存不是认证，也不声称本次重新核验数据库内容。

### R7.3 B09-FIX-1-R6-01（P2）：在当前代码范围关闭

**结论：closed，限原缺陷“公开connection.test未下传持久Job绝对截止”。** 不是关闭父轮B09-R5-01完整验收、E01或整个T07/T09。

最小实现为services/host/src/ipc/methods.ts:457–464，在原signal旁增加deadlineAtMs: e.deadlineAtMs，并保留调用前后e.assertActive()。这不是新客户可配置期限，连接Job仍默认45000ms或更短host cap；显式模型timeoutMs最高300000不覆盖更早Job期限。

静态链核对：JobRunner产生/持久化deadline并交给JobExecution → ModelService.connectionTest/#execute原窗口 → broker.withSecret与真实store活动检查 → 携Key worker run消息 → runModelSession的绝对窗口。ModelService:452–458仍在boot观察返回后同步allowed再send；pi-adapter仍active后直接originalFetch，观察器不重新插入最后检查与派发之间。createModelDeadline:436–445在Date.now达到或越过截止即拒绝，未退化为只等timer/只拒绝最终结果。取消、首错、受管关闭、SDK准备前相对计时和watchdog公式均未修改。

保存证据支持的边界：

- 新公开72项实际经过JSONL/registry/Job/ModelService、自有SQLite及真实memory store，child传输受控；32项使用锁定SDK和fake fetch，覆盖两协议首次/工具后续派发。45秒默认及12000ms cap，-1/等号/+1ms；只推进Date.now，不推进/替换native timers。断言parent signal未取消时仍无越期run/run-sent、无新fetch、无成功receipt，并保留-1ms、取消、close、首child错误、观察器开关/throw/reject对照。
- D/r6-connection-red3-tests.json为有效72/18/54/0skip；同一最小修改后r6-connection-green2为72/72。早期假SSE工具名、bridge工具id不合法导致的12项未到目标失败，已更正分类并保留，不能算有效期限RED。相邻387/387、6fe完整2434/2434及当前cc720完整中的72项均有原件。
- D/native-r6-deadline/report.json另保存12项真实包/worker的公开链控制：4正8负、4本地HTTP、8到期例零run/零HTTP、全部实际关闭；只在Host boot观察点控制Host时钟，不是假spawn，但也**不是worker跨进程时钟边界或真实等待45秒/5分钟**。独立读回记录12新库完整性和零Run/Card；本次仅审阅记录，未打开库。

因此原R6仅靠最后Job拒收而不能阻止越期派发的缺口已由当前实现及直接覆盖的证据关闭。无证据证明曾真实越期收费，也不由此承诺所有OS/冷启动/调度情形稳定。

### R7.4 分类细因旁证：限定接受，不是分类策略修复

审阅tools/b09-classification-diagnostics.mjs:87–207及collector:499–558：

1. 私有helper使用原host bounded inspector、normalizeAnalysisLabel与analysisClassificationRules，不改接受规则/别名表/提示词/金标准。固定诊断vocabulary只限制输出，不成为第二套业务分类政策；constructor/__proto__的invalid_lookup是对原拒绝的解释，不新增接受路径。
2. 先经原深度16/8192节点/1000项/24576序列化字节和candidate schema，再以own data descriptor读取。getter、proxy、非法原型/额外字段及异常输入不能经字符串强制转换泄漏；固定维度/枚举、零基labelIndex、有界码元/字节计数，free-text原值/期望值不输出。
3. 分类问题总数独立计算，不把原generic前64条截断当完整分类清单。最多展示4项、真实总数和truncated，最终JSON限4096字节；不可检查为unavailable/null计数，无候选为null，均不伪0。零issue不是完整宿主/证据/科学验证。
4. 新观察在模型返回及原active检查之后，receipt捕获顺序保持；每次调用新置null，不将上一调用签名留给下一次失败。原结果/输入/第一错误不变，不反馈模型，不新增派发、重试或权限。仅新artifact写入隔离同步throw/异步reject；旧finally与既有保存失败语义未变。
5. 实看collector差异只有import/export、host函数import、调用内null、post-active观察、finally保存六处新增；两份旧测试接线与244项邻接结果相符。未改产品ModelService/worker、SQL、IPC1、D1/D3、Harness3或缓存身份；这个控制端旁证不应伪称新的产品分析功能。

有效RED3为88/0/88/0skip，GREEN为新88+原156＝244/244；早期maxItems10和unknown空numbers导致截断前置未成立的两次错误夹具及撤回说明保留，不把环境/夹具错误当业务RED。新88覆盖既有30个合法canonical/alias、规范形/未知复合/Unicode/free-text错配、32计数/4显示、原generic截断、getter/proxy/循环/超限/依赖失败、原结果和first-error、活动性及写入失败等。

C/local-reason-artifact-report.json的8内存case+1 wx冲突是独立私有落盘控制，最大pretty JSON1597 bytes，不是新9条源断言、真实模型或财务收据。观察只能缩小未来失败类别，**不能恢复§31实际rawValue/normalizedValue，也不能证明真实分类根因已定位或已修复**。

### R7.5 当前本地验证与正式后置：分开判定

本次读取原配置reason-full-command/tests，保存执行exit0/success=true，**2522/2522、82文件、0skip，无失败suite/hook**；逐项计数一致。具名出现多重集保留6fe的2434，仅新增88；不把重复执行累加为unique覆盖。九叶原result/tests/步骤日志和2394次输入hash比较（270唯一输入）全部与当前文件相符：

| 叶 | 本地测试 | 整叶exit与实际后置 |
| --- | --- | --- |
| B01 | 53/53 | 0 |
| B02 | 171/171 | 2，WINDOWS_RUNTIME_EVIDENCE_REQUIRED |
| B03 | 58/58 | 0 |
| B04 | 241/241 | 2，LIVE_DOI_EVIDENCE_REQUIRED |
| B05 | 261/261 | 0，当前parser13 |
| B06 | 118/118 | 0 |
| B07 | 135/135 | 0 |
| B08 | 325/325 | 2，ACCEPTANCE_EVIDENCE_REQUIRED |
| B09 | 1286/1286 | 2，B09_EVAL_REPORT_REQUIRED |

2648为九叶重叠执行数，不加到2522；四叶本地build/type/format/有限secret检查/repro/tests虽0，正式整叶仍blocked。没有过滤post、零测试、skip必测或用controller0冒通过。

C新7694文件/134组件Windows后台包的已保存证据包括实际包内Node24.22.2/SQLite3.53.4、原15秒SDK双模式、双自造PDF/双协议4loopback请求、4CLI16方法、缓存/人工四字段及分类保护/独立读回、payload前后相同及新parser13。是开发机本地包证据，不是当前系统凭据/真实provider或干净目标。当前没有把新后台包等同新配套凭据smoke。

D的原生deadline12、细流/failfast/完整性/最高预算/T05及旧兼容控制未在C阶段重复执行；1647输入/137输出同字节支持保留其明确运行时范围的原记录，不改日期/目标、不说当前新跑。R5 schema及清理候选历史限定接受维持；原清理EPERM、SDK/IPC/OS触发因素仍未知，新适用必测再失败仍恢复blocked并最小取证，不用本次GREEN免除。

### R7.6 真实证据、来源适用性及尚缺验收

重新审阅A/L实际报告、准入收据、授权/关闭记录及关联摘要，不能再用R6时“最后实测仍2026-11-11”的旧句概括当前事实：

- **B02／6fe**：report与准入reportSha匹配；真实control开发机、配套包内24.22.2，system自造条目跨进程读取/fixtureDeleted/子进程关闭均真，8960ms、准入0。不是清理既有模型Key或clean/no-Node验收。
- **B04／6fe**：报告及准入hash匹配，4HTTP200/21330响应字节、两DOI metadata验证/重开/独立读回各2项。只有公开元数据，不是PDF全文/模型科学质量。最初准入误传参数的exit2保留，随后是同报告只读准入0，不是再次真实下载。
- **B08／6fe**：实际两协议2/2，4请求/2工具/5681token/配置估算USD0.001355988，收据settled、workerExited均真；5个报告引用文件hash吻合。原准备阶段98ms/native134没有进入JS、计数未知，不能当2项业务失败/通过；私有SystemRoot大小写修正和后来本次成功不证明历史SDK原因已修复。
- **B09／6fe**：注册live为1/0/1/0skip；conference-review partial，ANALYSIS_CLASSIFICATION_INVALID及比较3项分类不符，outer B09_EVAL_ANNOTATION_MISMATCH，Letter未开始。只有1个完整模型收据：2请求/1工具/10342token/估算USD0.003203772，settled/workerExited真；独立读回记录partial/7 AI revisions/integrity ok/FK0。原表示旁证仅label_normalization、venueType、index0，数值旁证0不等于完整接纳。18个非DB报告引用文件hash吻合，4个DB/旁文件未读。failed报告正式准入仍2，不拼接旧case。

L两实际操作均在该次05:42:37.213871Z～06:12:37.213871Z记录窗口内；B08受管停止05:44:54.553Z，B09受管停止05:47:03.255Z。L/permission-closure.json于**2026-11-12T05:47:03.314438Z**首错关闭全部剩余权限，Key保留。合计6请求/16023token/估算USD0.00455976是已知报告量，不是账单保证，也不回填历史unknown/预留。当前C阶段无新grant，本审查不授权任何新操作。

**适用性结论：** A/L支持6fe相应功能事实，当前运行时同字节允许限定引用这些历史实证；但cc720的source/receipt及collector已改变，现行严格准入没有当前来源报告，不能将这些旧准入0改称当前四叶0。C/external-evidence-applicability.json准确保留了这一区别。没有发现需要盲目再跑三项的代码理由，但本报告也不创设绕过postCheck的权限或豁免；补绑定/补证方案须明确满足现行准入，若需改变规则或执行真实操作另行确认。

因此当前仍缺：完整同次B09两case成功、当前适用正式外证的收束，以及T09最终证据验收。父B09-R5-01完整验收/E01不关闭；T07本次代码结论不自动完成因用户“证据后合并审查”顺序仍受T08约束的任务。B09/FIX-1保持review/blocked/needs_evidence/allCurrentRequiredPassed=false，任何Gate未批准。

### R7.7 非阻断意见 B09-FIX-1-R7-N01（P3）：若干“当前”字段仍指向旧阶段

定位docs/harness/status.json：

- :3527 rounds.B09.acceptanceScope仍写“Current7a08…independent R5 followup”，与:3890当前cc720、当前R6整改不一致。
- :4073 lastRequiredLiveWorkRef仍指20261111T020952Z；:8421 repairRound.currentRealFailureRef仍指该旧失败，而最新实际为L的6fe分类失败。
- :7439 repairRound.reviewScope仍称new6fe candidate unreviewed；:10679 independentReviewRecordScope仍称current305a not independently accepted。它们没有被明确命名为历史快照，与当前pendingIndependentReviewScope及:10892的准确解释并存。

影响：后续会话若读取这些标为current/last的字段，可能把旧指纹/旧失败/旧审查范围当当前事实。最新note、workRef、sourceFingerprint、currentBlockerInterpretation和blocked状态正确，未见这些陈旧字符串用于放行准入，所以这是**非阻断元数据一致性意见，不是新的产品P2或Gate**。

最小建议：原实现会话同步本R7时，将这些当前指针/说明对齐cc720及最近6fe真实记录；旧值保留在已有before快照/历史字段，不删除原报告，不把R6-01关闭扩大成整轮通过。只更正元数据不需虚构业务RED；若触及声明输入按真实影响回归。本会话不修改status。

### R7.8 兼容、平台及交回边界

当前增量未触及历史四字段投影、人工元数据/分类/notes/human头、证据PDF hash/parse/block绑定、页/坐标及旧Run读取；新包局部正向与未变代码支持限定兼容，不宣称全面语义等价。未实施备份GC/快照/远端恢复或B10以后、Flutter，不能用测试目录清理或collector落盘冒充这些功能。原TLS/网络目标、系统凭据隔离、工具白名单、依赖/许可及秘密边界不放宽。

ADR003→ADR002仍适用：开发阶段允许Windows实际开发机包，包内运行时、适用系统凭据跨进程读取/仅自建清理及单独授权不免除；干净/无Node独立VM与小范围分发到V01/V02。macOS/Debian共享代码与独审要求保留，原生deferred_by_user而非passed；签名及三端Actions Release产物到发行阶段，构建不等于功能验证。本报告不索取延期资源或批准G-B/G-F/G-R，B13人工科学支持质量仍另验。

交回原实现会话：

1. 引用本节登记R6-01限定关闭及分类旁证的代码范围结论，处理N01但保留历史；不要改本报告或自批整个T07/T09/T10、B09/Gate。
2. 依据当前精确目标提出正式外证适用性/最小补证方案，不改旧report hash、不跳过后置，也不自动重复B02/B04/B08。任何产品/准入实质改动仍需相应授权、RED/GREEN与新来源复审。
3. 完整B09两case依旧需针对最终源/配置/合成内容/system只读范围/预算/窗口的新直接授权；本次没有授权发请求、读取/probe/delete Key或复用余额。分类旁证是取证准备，不保证下一次成功，也不能凭它自动改规则/金标准/提示词。
4. 后续补齐证据再交未参与实现/实测的审查上下文复核；本会话到本报告为止，不自动测试、Agent/模型、Git写、后轮或发行。

### R7.9 关键字节绑定与唯一写入

SHA-256只作读取字节绑定，不是作者认证、实际账单或授权。C/D目录中的相对路径见R7.1。

| 文件 | SHA-256 |
| --- | --- |
| services/host/src/ipc/methods.ts | 1966a32b7b8a963c481bba0945d24a7d924aaa282ff29e9e2f95afa4e14086b9 |
| tests/analysis/connection-deadline.test.ts | 89cc9978e0011980e3b44dcfc0ace70c5b539035bb46c5f5013d7c364c632014 |
| tools/b09-analysis-check.mjs | 29d74916996bc2c61d2f6b2e5baedee7e20ffffae5b74dd84b8943b1e9b610f1 |
| tools/b09-classification-diagnostics.mjs | e4528e581431b84abd1b618969ac39f53873b6b56ec99d6499e334ffd7363aee |
| tests/analysis/classification-diagnostics.test.ts | f6357e7b56d8521f52a37764f81e7fac71c26db954939e73fa0a34908deadb8e |
| C/review-target.json | 326c8a4f5c711511f9fc4212b8d2904c95a1fc3f1a734996e1d74af311fa21d9 |
| C/reason-valid-red3-tests.json | 2e21adf2bd8b390a96084e92fc42e050085552e11dd2c70ee2456a3ea8c4f497 |
| C/reason-full-tests.json | 2d96fdc270987618d871705b18a92b908f73a88082a11ab238537c479018ef98 |
| C/regression-matrix.json | 9e608bdf57b16fa1d0f18b73988722b74af2919b0281a657e3829059c5e39f66 |
| C/external-evidence-applicability.json | cfe989ce20cf1ac2e04b1fdf2834c82bd3db25fdb243010c34c2b11a1c42a4f3 |
| C/native-cli/native-cli-report.json | 41c4901bb824dbdd85b0dcba40a5c9d8987dfec5a43f8f96145621b958004660 |
| D/native-r6-deadline/report.json | 7b66fb3bceff2379e964d469660e31a044cf0fed8a84e7b1aac6ab908ec9fc32 |
| C/sealed-files.json | cc21af213ea5560d5b19fc1db355689dbf0ba482a309c813571b8bfb5df1f12d |

专用read工具仍返回deltabox session未启动，本次仅通过可用文件接口、固定报告路径及原长度/hash/HEAD/其他文件守卫追加。只读路径核对中一次Windows分隔符比较误报OUTSIDE，规范化路径后B08的5项/B09的18项非DB引用全匹配；这是审查脚本导航错误，不是产品越界/测试失败，未修改产品或证据。

追加前298份其他非秘密dirty文件的排序路径→SHA-256映射摘要为e3642a9773f5daa495a940bad9017a3417bf557cc8acfaeeaad9dbd5ccf06ac0；追加后复核相同。原R1～R6前133211字节及其hash完整保持，HEAD/index/排Key tracked diff保持；唯一仓库写入为本报告追加，不回写旧封存清单。


---

## R8 — 别名、两attempt与条件参考合并续审：两项P2，三项实证限定接受，仍需整改及完整验收

审查日期：2026-11-14；记录时间：2026-11-14T16:18:58.556Z。

**结论：changes_requested + needs_evidence。** 当前a8feaa/v2的局部政策实现及已保存本地验证可按下述范围接受；但两attempt升级没有完整贯穿评测账务与正式准入，新增两项P2。B09真实conference通过、Letter失败，不能判整轮passed；父轮B09-R5-01完整验收、E01、T07/T08/T09/T10及任何Gate不由本报告关闭。

### R8.1 身份、权限与精确目标

- 本报告延续本只读审查会话的R6/R7上下文，不冒称另建独立Agent、重新认证reviewer或已切换模型。可见身份为Pi宿主AI助手，无法从可见信息核实精确provider/model；可见本会话未参与本次被审实现或真实运行。共享文件、hash和已有报告本身不是独立性认证。
- 按ADR003→ADR002顺序复核，并读当前AGENTS、status、修复轮§38–48、父轮交接、修复计划、条件参考专项计划、批准设计及ADR012。Windows当前可接受开发机真实包，但包内runtime、适用system凭据跨进程读与仅自建清理仍须实际授权/证据。干净/no-Node、VM/小范围分发、签名及三端Actions发行产物在V01/V02到期；macOS/Debian原生延期不是passed，代码与独审要求不延期。
- 未运行测试、build、SDK、产品CLI、准入器、SQLite查询或真实服务；未读/hash/copy用户Key脚本，未执行凭据/probe/网络、模型切换、Agent或Git写。下面测试/实测数字来自保存原件的只读核对，绝非本审查者重跑。唯一仓库写入为本报告追加。
- 入场及追加前HEAD均为419323634caa5a0141882bf9567b378fd05209ee；main领先origin/main 1，index空。完整枚举为29项tracked改动、276项untracked；其中包含历史工作，不把整棵dirty树当本次补丁，也不以tracked diff代表新增文件。
- 排Key的完整HEAD binary diff为1616915字节，SHA-256 f5d1c59bdd5365536fce94880d434a5f445d22f426e4e0e6584b0f56cfb326aa。HEAD/index/diff/status均与最新交接final-git-binding.json相符；git diff --check退出0，stderr为已记录的LF/CRLF警告，未改Git配置或换行。
- 当前source：a8feaa002b85cf0e896355c980fc0e5080bd6938ab3e096c81ebcf91bc34a063；重新枚举258源，与receipt逐项一致；1647编译输入、137输出也逐项无漂移。build-manifest为265616字节，SHA-256 9341264c5d3ade0db5767cf29cb85a8cb9ef6712479ae46fc2e97e6fc96e5e91。
- 数据集为b09-synthetic-annotations-v2，SHA-256 395722d36a44a1258c58c376e71cccfd8c7086a8ee5784253fa096f33560a53c；不是旧v1身份。相对R7的cc720：功能来源16修改+4新增、无删除；编译输入/运行时输出仅classification与candidate-rules两模块改变。collector、测试、参考及来源映射虽然不都进入运行时输出，仍改变整源和证据适用性。

本节证据根简称（均为仓库相对路径）：

- A：artifacts/B09/B09-FIX-1/20261112T163811Z-classification-alias-implementation/。
- S：artifacts/B09/B09-FIX-1/20261113T042607Z-bounded-semantic-repair-implementation/；后续恢复为20261113T142524Z-resource-restored-offline-resumption/，不抹去此前失败。
- I：artifacts/B09/B09-FIX-1/20261114T064925Z-condition-reference-implementation/。
- E：artifacts/B09/B09-FIX-1/20261114T114921Z-condition-reference-four-evidence-preparation/。

追加前E/sealed-files.json的9925项全部匹配，清单本身SHA-256 4a17ee712b7ccb9a7af65ad42ed28410de0ac8da68ae1d1a8d12a04398d46c01。I的10744项重新核验有7项后续变化：E记录的六份公共元数据及artifacts/B09/current-fix-1-work.json私有指针，均已由E最新清单绑定；其余10737项无漂移。两个清单均明示排除DB/Key，不是全部历史或身份认证。未把这些已声明后续元数据变化当源码漂移，也不回写旧seal。

### R8.2 P2 — B09-FIX-1-R8-01：失败续次被成功收据小计错误解除unknown

**位置：** tools/b09-analysis-check.mjs:603–639、717–765、829–833；相关原有语义为services/host/src/analysis/orchestrator.ts:156–178、272–273。

**触发条件：** attempt1返回完整settled收据，但被Host语义拒绝；唯一允许的attempt2已启动后在工具/网络等边界失败，没有完整收据；Orchestrator按既有规则保留可用内容并返回partial，而不是向collector抛出整个case错误。

**当前控制流：** wrapper只在成功返回且active后把receipt加入数组；Orchestrator对无收据失败执行budget.fail，result.usage明确usageKnown=false、tokens/costUsd=null，并记失败attempt。collector随后只检查已有receipts非空且每份已知，reduce成功子集后在765行无条件置uncertainAttempt=false。之后即使comparison失败，外层catch也不再将总量置unknown。它没有证明所有已启动attempt都有可结算收据，却把子集提升为全量。

**实际证据，不是仅假设：** E/B09-live中conference的1份收据与Letter attempt1的1份收据合计4请求/22066tokens/估算USD0.007382844；report.json和failure.json声明totalsKnown=true。Letter result.json却记录attempt2 MODEL_TOOL_FAILED、tokens/costUsd=null及整case usageKnown=false；attempt2 phase有2个fetch-start正向见证，submit_analysis为isError，三份候选观察均null。完整B09用量因此未知。原始报告hash为5c984601bd76807625316b4bf29cc84f94ca4f9ee2ade7e29191b11aa9baec2b。实现交接§48.3已经披露此缺口，本审查根据代码和原件独立确认其P2性质，不冒称首先发现。

**影响与边界：** 违反T05的“已完成子集/未知全量分开”，机器报告会低报发起范围并错误声称整账已知；也不能再用该小计证明整个操作的费用上限。没有证据表明实际超费；result中的失败requests是预算记账，fetch-start也不是服务端收到或账单。当前report.status=failed，正式准入已exit2/B09_EVAL_REPORT_INVALID，本问题不是已成功绕过准入。E另行将完整财务置null、保守预留并闭窗的处置正确，但不能代替collector修复。

**最小修复与必要负例：** 在collector按受信attempt生命周期及完整收据覆盖情况判定结算，不得用“至少有一份有效receipt”解除unknown；未完整结算的已启动attempt须保持全量unknown，并保留已知成功收据/小计及既有首错、停止点和关闭权限。沿原partial语义，不新增completed-only、不扩大预算或自动重试。补覆盖真实collector结果/最终report路径的离线公开失败测试：已知Host拒绝→无收据工具/网络失败、第一case已知后第二case失败、全部两attempt已知的正例、取消/截止/原收据保留。tests/analysis/semantic-repair.test.ts:475–490虽保留首收据并检查partial，但collector-wrapper.ts截取到const left之前，不执行这里的最终结算；现有GREEN没有覆盖此缺口。本次未执行复现或修改实现。

### R8.3 P2 — B09-FIX-1-R8-02：正式准入仍固定单收据，拒绝合法修复成功

**位置：** tools/verify-b09.mjs:306–312；对照tools/b09-analysis-check.mjs:603、639–640、725–726、769–770，以及tests/analysis/review-artifact-fixture.ts:142。

**触发条件：** 在获批共享预算/截止内，attempt1模型完整settled但Host拒绝，attempt2完整settled并获Host接受；最终结果/人工参考比较/独立读回及配置、来源、账务均满足原要求。collector会保存2份receipts和2组events。

**静态确定的错误：** verifyAnalysisEvidence仍以receipts.length !== 1或events.length !== 1无条件抛B09_EVAL_PROTOCOL_EVIDENCE_REQUIRED。因此即使这条获批路径真实成功，也无法经正式入口验收；本轮对verify-b09的实际修改只有v1→v2精确数据集ID，没有同步两attempt协议证据基数。其后逐份配置/SDK/worker/工具/usage校验与累计结算循环已存在，不能据此忽略前面的单份硬拒绝。

**证据等级与影响：** 这是源代码控制流可以确定的兼容缺陷，本次未运行构造报告/准入复现，也没有宣称真实供应商出现过合法两attempt成功。当前Letter实际失败先被report.status/比较拒绝，并非由此单份门禁导致；两问题必须分开。语义修复46项在wrapper/Orchestrator层证明两次调用，正式artifact正向夹具仍只有receipts:[r]，没有贯通这一成功路径。未来收费修复即便成功仍可能被确定性拒收，故不是可忽略的测试缺口。

**最小修复与必要负例：** 正式准入只接受获批的1或2次完整、顺序明确且与result.attempts和events一致的证据，保留每份原有严格校验和共享总预算/截止/配置/来源/独立读回约束；不是简单放开任意数组长度。增加实际verifyAnalysisEvidence自有fixture的单次及两次成功正例，0/3次、缺失/重复/顺序或对应关系错误、unknown/unsettled、总账不符及预算超额拒绝。不得改旧报告hash、跳过postCheck或要求模型永远首答正确来绕过此问题。本次仅提出修复边界，未实施。

### R8.4 可以限定接受的增量及不能扩大之处

1. **精确别名：** classification.ts仅加venueType的conference_paper→conference；原NFKC/trim/lowercase/ASCII空格短横线处理不改。其余30项映射、其他维度、unknown、rawValue、来源冲突/人工选择、文档块绑定仍保留；复数/前后缀/模糊匹配未加入。candidate-rules三段无损精简保留reported非科学核实、D0、unknown/null、数字语法/相等值、同block单条完整quote、单位/条件、raw原样及不得猜别名；原1536字节wire界不提高。实际schema摘要自然改变缓存身份，没有加盐或删旧Run。
2. **两attempt控制的局部实现：** 复用原Orchestrator/AnalysisBudget，只有已知且settled的Host语义拒绝、有共享余额时再试一次；工具/网络失败、unknown、有cap费用未知、取消、超时或耗尽不进入自动修复。每case4/整次8请求、2048每响应、65536总token、估算USD0.10、case16工具、case45秒/整体60秒与最早绝对截止保持。两会话各有原D1字节界，不冒称两会话合计只有一次会话的流额度。1/2内部索引、wx独立文件、case128 phase、origin64、迟到回调隔离、第三次调用/写文件前拒绝及首错保持有对应控制。但R8-01/02未解决，不能把这些局部性质升级为collector账务/端到端验收已完整。
3. **显式条件参考：** 仅conference的Condition R及under Condition R两完整表述；Letter仍after 2 h，rawText/unit仍全等。referenceNumber先data-descriptor快照，拒绝proxy/getter、非法原型、稀疏/额外字段、重复/空白/超长列表；最多2项、主值第一、Unicode字符界保持。比较没有trim/NFKC/大小写/去介词/substring，也不改模型保存值。golden接受契约确实改变，v2/manifest/两PDF精确绑定已同步，PDF字节未变；不把主值未变冒称golden未变。Host、SQL、IPC1、Harness3/prompt、候选schema及annotation失配不重试的边界保持。
4. **跨模块保护：** 相对R7，库/存储/IPC/worker/broker/安全网络/凭据/原deadline链的源字节未因本增量改动。R7对R6-01的限定关闭、旧R5公开schema和清理范围结论保持，不重新制造旧P2。历史四字段、人工分类/notes/human头、PDF/parse/block/page绑定与旧Run读取没有被这些差异改写；本次不是对整仓所有历史功能的重新认证。备份/GC/六向恢复和Flutter/后轮未由本次实现或验证，不据局部GREEN提前标完成。

### R8.5 已保存离线验证：核验而非本审查重跑

- A公开RED250/227/23；天真加alias后的wire RED251/245/6，最小说明精简后相关330/330、全源2594/2594。S公开RED44/17/27→44/44，新增两项后46项及相邻351/351。保留S两次600秒外层超时/控制端I/O阻断、恢复后旧政策断言迁移及其原件，不称这些是产品业务RED或根因已修复。
- I采用隔离夹具后的condition-prepared-red-tests.json：133/71/62/0skip→133/133；初始共享forms数组、参考字段spread泄漏导致的22项前置失败和类型/控制器错误均单列，不混充业务RED。修正只在夹具投影原rawText/unit/condition，原Host继续拒绝conditionForms进入候选；相关333/333。
- 当前current-full-tests.json实际2742/2742、85文件、零skip、无失败suite/hook。相对R7总数净增220；具名出现核对仅2个conference paper旧负例按明确批准政策迁移，其余旧2520出现保留，不虚称旧全部断言文字不变。当前classification-alias69、semantic-repair46、condition-reference100；另有既有文件补充控制，重复运行不叠加为unique覆盖。
- rounds.json仅给九implemented叶增加4个新sourceFiles，给B09增加3个testFiles；未删除旧来源/检查/postCheck/Gate。重新对九叶原result.json/tests.json及当前文件核对2430次声明输入、274唯一文件，全部匹配；各本地build/types/format/有限secret scan/repro/tests exit0。九叶2868是重叠执行，不是2742之外新增覆盖。

| 叶 | 已保存本地断言 | 原整叶exit | 后续同源实证的单独处置 |
|---|---:|---:|---|
| B01 | 53/53 | 0 | 无新增外证 |
| B02 | 171/171 | 2 | E新配套包/system自建凭据准入0；不重写旧叶 |
| B03 | 58/58 | 0 | 无新增外证 |
| B04 | 241/241 | 2 | E当前DOI元数据实证准入0；不重写旧叶 |
| B05 | 261/261 | 0 | I当前parser13准入0 |
| B06 | 118/118 | 0 | 无新增外证 |
| B07 | 135/135 | 0 | 无新增外证 |
| B08 | 325/325 | 2 | E当前双协议实证准入0；不重写旧叶 |
| B09 | 1506/1506 | 2 | E实际live失败，闭窗只读准入仍2 |

I后台7694文件/134组件，中文空格/&路径包内Node24.22.2/SQLite3.53.4；保存的默认/diagnostics bootstrap原15秒、双PDF/双协议4loopback、4CLI16方法、cache/人工保护/独立读回/payload前后不变及parser13证据可限定接受。该包内控制是memory假Key/本地受控供应商，不是真实模型或system凭据。E另制7699文件配套smoke包，manifest与B02真实报告hash一致。没有把旧97d00b、cc720或更早完整/包/叶替代当前目标，也不据当前恢复声称历史SDK/OS/IPC/EPERM/429根因或冷启动稳定已证明。

### R8.6 当前四项真实证据与全程用量处置

新授权记录窗口为2026-11-14T13:39:21.110253Z～14:09:21.110253Z；失败后13:42:01.766626Z关闭全部剩余权限/余额，既有模型Key保留。本审查只核对记录，不把approved JSON、剩余时间或本报告当新权限。B08实际27388ms、B09实际29029ms均在各自60秒及绝对窗内；操作停止点与本地封存endedAt分开。

- **B02：** 当前control开发机包，nodeInsideBundle/system自建条目写、独立进程读、仅自建条目删除及owned children关闭报告通过，原准入exit0。机器明确有系统Node，不是clean/no-Node；不代表既有模型Key被删除。report SHA-256 e281051fc632ff3be28ebe18c43a74f96f5b50a37e7aa5b739846945b635c617。
- **B04：** 当前源4 HTTP200/21330字节、两DOI元数据、同进程重开及独立读回各2，原只读准入0；不是PDF下载或历史429原因修复证明。原报告位于artifacts/B04/windows-x64/20261114T114921Z-condition-reference-four-evidence-preparation/report.json，SHA-256 84f06f5ee7095e6e10f5c914b9cff53d8f705aa132aafeb3acbb4fb306b33a95。
- **B08：** 当前两协议live2/2，4请求/2工具/5661tokens/配置估算USD0.001305888，完整settled及workerExited；原准入0。其5项引用全部匹配。report SHA-256 d4befa395bf31a56af41e314fa23bfb488d63ffa2c0fe56683c17a892888057d。不是供应商账单保证。
- **B09：** 原live注册1/0/1/0skip。conference attempt1 accepted/completed、比较通过、7/7 claims有引用；Letter attempt1 Host拒绝ANALYSIS_CONDITION_MISMATCH，numeric观察为methods/claim0的number0、1两项number_condition，不是conference的旧参考失配。仅进行一次获批修复，attempt2读证据/元数据工具成功、submit_analysis isError，MODEL_TOOL_FAILED，最终partial/比较未过；无第三次。两case独立读回各7 AI revisions、integrityok/FK0为保存报告，不是本审查查询DB。
- B09三个attempt的phase均无截断/拒绝，fetch-start各2；失败续次host实际worker-close在8909ms/exit1，而error旁证的workerExited=false仍原样保留，两者不能互相回填。三类candidate观察均null表示未得到可观察返回，不是零错误。原提交参数/原condition与quote未保存，仍不能恢复唯一工具分支或模型原值；最终unknown分类也不证明第一attempt原标签错误。
- B09引用中39项非DB文件逐项匹配，8个DB/旁文件未读取或hash；B08/B09授权副本hash、当前build receipt、已知收据完整config哈希及操作时间对应一致。完整B09失败报告及只读准入2原件不改；不把本地hash称认证。
- B08加B09两份已知收据子集为8请求/4工具/27727tokens/配置估算USD0.008688732；加失败续次仅能说有10次发起正向见证，不能说全部已到服务端或完整计费。B09及整批完整tokens/cost为unknown。E/usage-known-subtotals-and-unknown-repair.json另行保留已知子集、将全量置null并保守预留整份B09 8/65536/USD0.10，权限关闭。这不是额外消费或新授权，旧unknown账不补零。

三项当前源实证可按各自开发范围限定接受，不能拼作B09同次两case成功；R8-01和R8-02也不能由这些外证替代修复。缺失的是当前完整B09成功及整改后的适用验证/独审，不是当前去索取延期VM、另一平台原生或发行资源。

### R8.7 非阻断元数据意见及交回实现会话

R7-N01的同类陈旧current字段仍需收束：status.json:5023仍称Current97d00b，:10916仍称current57663，:11400仍称Current502f；:11038的最新currentBlockerInterpretation已正确描述a8feaa/v2、三项准入及未知整账。私有current-fix-1-work.json也混有旧currentGrantRef等指针。未见这些字符串用于当前准入放行，故仍为P3定位/交接风险，不另造产品P2。由实现会话保留历史后统一当前字段，本审查不改status或旧grant。

交接顺序：

1. 原实现会话登记两项P2仍开放；按另行实现授权以公开失败先行做最小collector账务与准入同步修复，不借本审查运行收费复现，不改Host/golden/prompt来掩盖Letter失败。
2. 新源形成后完成相应离线全链负例、相关回归/当前构建/包及来源声明；旧a8feaa三份准入仍只绑定其原源。沿严格路径A重新核对适用性，不能直接贴旧hash，也不要无理由自动重复真实操作。
3. 如需新的B09完整同次两case实测，最终源/数据/完整配置、内容外发、指定system只读/probe、预算/绝对窗口与保留Key须新的直接授权。旧全部grant/余额已关闭，不得复用；不要求收费重建历史未知账单。
4. 将修复及新证据交未参与实现/实测的审查上下文复核。当前报告不完成T07就绪、T08成功、T09全量证据或T10收束，不关闭父R5完整验收/E01，不批准任何Gate、下一轮、Flutter、Git、CI或发行。

### R8.8 当前增量文件指纹与写入边界

下表M/A仅相对R7功能来源快照，不是Git HEAD新增/修改分类；这些文件多数本就在未跟踪工作区，已按实际内容审阅而非只看git diff --stat。

| 相对R7 | 文件 | 当前SHA-256 |
|---|---|---|
| M | `services/host/src/analysis/candidate-rules.ts` | `a9b8b08ceb930a8cbdcc562ad4393ac4485410ad960e0966e3a20f03a4c10d4b` |
| M | `services/host/src/analysis/classification.ts` | `8da073a0329b06e7f5f22f874dd266223cd1e084038a1d8c79d161064fc5eb3e` |
| M | `tests/analysis/candidate-contract.test.ts` | `e50e82913fef7bd499fd554d90075f1f63fcd31bdb356fb5b9bb85b910c074c7` |
| A | `tests/analysis/classification-alias.test.ts` | `e842b709918046a643be8fdce53c9a63d402a9e89fdbdb26497be1cf736a5b17` |
| M | `tests/analysis/classification-diagnostics.test.ts` | `be2de671f2c31a8d0cd13be97269502d8e77646b99b82267b5251ba96b40e3d5` |
| A | `tests/analysis/collector-wrapper.ts` | `3cf89580081b61f496983098c211c50b6381317daad7f906d9bf1c9b3f971ec2` |
| M | `tests/analysis/compact-harness.test.ts` | `1dd33839c4ca1c3d223bd0d649a89819748ac379d4ab2ddc05823dd8b706b174` |
| A | `tests/analysis/condition-reference.test.ts` | `0fb0bc18b53e8eabd42b19b089a8e04d089cb323e1d735b8fbc6e7766e32c99d` |
| M | `tests/analysis/failfast.test.ts` | `97b4439ede6766b5895c7a5fd7f82fe293409af3377f4660f9a94895448117b7` |
| M | `tests/analysis/live-admission.test.ts` | `6a48f2388fc7b2a49359089650e111c4842b086b28c501efdee6e19f25e0d295` |
| M | `tests/analysis/numeric-contract.test.ts` | `b19daa96d8076339aebd49e535857000b1702b1a724a5f7401b8936791a05b62` |
| M | `tests/analysis/review-artifact-fixture.ts` | `de6e2795fd540656ede38e8835090f7c7e52ddc0707892697bbf8d467d33713e` |
| A | `tests/analysis/semantic-repair.test.ts` | `c771fe1e4208f5261d1aef741356ba6d790383f7471fd793453708b7e1716eb4` |
| M | `tests/analysis/session-timeout.test.ts` | `4a48089983a179a6a1517206f7567078e5d0ad6ce3db1a626e0b50a2c1fe0fda` |
| M | `tests/fixtures/analysis/README.md` | `849d2303048129ea74664b5bedc305a1854be995c67077cac5273f6673f67cad` |
| M | `tests/fixtures/analysis/annotations.json` | `5d363c30e8cd548d556794b59cbc5395d7691f25f464bf4609f2058d843b4e03` |
| M | `tests/fixtures/analysis/source-manifest.json` | `b1222670587b2b98259d4b90377699c2b1f3c3eaecb9159119efc5c41ea253b4` |
| M | `tools/b09-analysis-check.mjs` | `b71a470ed94bd867b8e68ebcac11f09ba8f3d24b0d9ee1b8ba2022e4e6c84cbe` |
| M | `tools/harness/rounds.json` | `06b42e701d96e342c2c2e9d6541c21a8769cfcb1fa4eb774831e54d3bd32d6d1` |
| M | `tools/verify-b09.mjs` | `b3a6ca760200b9c63d628bdcf54c9954eff244d77f21ac0b209710c45b09699c` |

相关原有orchestrator.ts SHA-256为47732d8d87d690f9cfa41da1c9ab4fa219fb1e830645099c6cb1d2d82b89251d，budget.ts为0ca7e06ce743ff7cdfe05b56e9ac374561c694b2541e9ed9079cb0185c2d56b5；当前专项计划docs/plans/2026-11-14-b09-condition-reference-contract.md为7784字节/76df74bd3f1bd8b312b40e86771bbb759a9f5dcb2455caa548fc9706eada3984。它是政策/实施记录，不是额外测试或新真实授权。

原R1–R7前153057字节SHA-256 dfd9be058c95466e90fd37b156ecb788fc54c23d3e87a2ba2115928e5733c828完整保留。其余303份非秘密dirty文件按路径localeCompare(en)排序、JSON路径→SHA-256映射摘要88201c43ba2f1881d7095274c3b01daa0c073258f73107610ed2147a8b20cecc在写前守卫并在写后复核；HEAD/index/排Key tracked diff、258源与receipt不应变化。报告不属于功能来源或九叶声明输入；不回写任何旧封存清单。

审查工具边界：专用PowerShell接口返回deltabox session未启动，未产生写入；使用可用文件接口且以原长度/hash、HEAD/index/diff、其他文件及source/receipt守卫追加。只读核对曾误猜r1-regressions.test.ts及叶report.json文件名，另把B08授权的approvedAt/budget/cases误当B09的notBefore/limits/config；均在读取/汇总脚本停止后按实际结构纠正。前者不是缺测试证据，后者先前产生的insideWindow=false不能作为授权过期结论；正确核对两窗口均有效。这些是审查脚本错误，不是产品失败、业务RED或额外复现。
