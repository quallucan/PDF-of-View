# B09-FIX-2 §92｜R56：投影拒绝、报告可达性与编码下界的限定 D1 提请

**本阶段仅登记，不授权制样、执行、产品改动或复测。** [R56](../harness/reviews/B09-FIX-2.md#L4062) 的 `changes_requested` 只适用于未变的 [§91](../harness/rounds/B09-FIX-2.md#L999) `33ae3efe…`／`f2f8441c…`。R55-01 指定单笔源拒、02～05 指定防御性及合法对照获限定确认；其中 R55-03 的旧隔离正断言不能作为同标签两个 C01 的生产证据。R54-04 指定同冻 `fatal/R01` 补证获确认；R54-06 [§87 来源勘误](../../artifacts/B09/B09-FIX-2/20261124T164258Z-r54-registration/section87-evidence-correction.md) 维持原确认。新七项是静态 P2，03 另有已保存隔离断言可对照；没有新增业务 RED、错写、超支或成功准入实测。既有证据及审查原字节不回写。

## 一、逐项处置与拟议验收

按 [R29 同冻验收与停线](2026-11-20-b09-r29-cross-layer-acceptance.md)、[ADR013 §3.3](../adr/013-analysis-contract-and-attempt-lifecycle.md#L73) 和 [R41 共享契约的裁决前沿与容量](../design/b09-fix-2/r41-shared-contract.md#L68)。写前以真实生产观察为必要条件，读端只核同一冻结版本和绑定材料可证明的阶段与结构；不把可达性变成生产或事务证明。七项均采纳作待修，未扩大成完整 W2 接受。

| 项目 | 采纳依据、最小改动与拟议验证 |
|---|---|
| **R56-01 · 交回前的真实投影拒绝** | `initial-source-stable` 真证明首报 `accepted`、上下文未截仍可得到合法 `initial` partial；`r52-projection-refused` 真证明原结构／尺寸门能拒，但后者首报 `partial`。在组合情况下，无 Result 的文件只有 `partial_unproven`，旧预检却要求 `eligible`，即使有编排器的真投影拒绝标记也可能丢根。只在显式 W2 已绑定、活动性相容、有 `initial` 自然选中资格的单笔已结 `accepted` 路径，将**可到投影门**与**已证明 partial**分开。写端必须核到现有编排器在实际结构门锁存的 `projectionRefused=true`；文件只判断相容，不由 `op.cause`、账已结或无结果自证门已执行。不更改先后守卫、原错误、首因及账，仍 `failed/host_rejected`，Service 不曾接收 Result，writer／比较／业务读回均未到。与 R55-01 交回后的源拒、事务失败和内层同名错误隔离，不扩大 `eligible`，不新增持久标记。仅在原合法自有样本实际产出后达成判别力，才计 1 项真实业务 RED；对照原限内合法同路和既有 `partial` 首报投影拒。如果现有事实不足，保 `needs_evidence` 与拒绝，不加旁路。 |
| **R56-02 · R01 保留的截断位** | R01 转换保留**次笔自身** layout／truncated，却清三分区并替换 issue；不能拿清空的输入证明「可追加第 65 条」。同一共享判定独立检查已绑定 R01 的转换前必要容量：用实际 producer 的 slot 数、锁定证据／数字数组上限和互斥规则（单 claim 的宽松上界 46，标签最多 2），只在可证上界不足时拒绝。容量够不证明实际遍历、触发槽或隐值；不要求等于首稿布局，不用 fatal 之后的分区反推。正常非截断 R01 及真正可截断的首／续报保持；另以隔离容量对照守可行的 R01 截断边界，不造绑定的异常报告。 |
| **R56-03 · 同 label 的 C01 可达性** | `normalizeRawLabel` 的非法维度与三个枚举映射维度归一值非空；只有 `disciplines/topics` 的自由文本可走 rawValue 空判定。维度错误只能在 layout 为 `null` 的槽；该检查已知完成或已越过到同槽更晚的 V05 时，必须有 C01/dimension。不能把未遍历后缀当缺项，也不删合法同槽 C01 与 V05。已保存隔离组合的两个 C01 改用各自可达的不同槽作正对照；保合法 mapped `unknown`、自由文本及真正截断前沿。旧断言字节不回写，新的断言不是旧文件误收复现。 |
| **R56-04 · 归一后 N06 不可达** | Host 在 `numberRules` 前以同源归一覆盖值：null 跳过该分支，非 null 已通过同一语法和数值转换。只在已绑定 W2 非 fatal 报告判定及 R01 转换前容量排除 N06，不动公共规则目录、旧路径、N02 共享 legacy 码、规则顺序或合法 `precision_loss`／非法语法／非有限归一为 null 的可保留结果。隔离断言用规则 ID 判，不用打印码替代。 |
| **R56-05 · 唯一所属块的已遍历前缀** | 保 R55 显式已证引用的同槽检查；额外纳入已越过检查的缺席。已绑定 `T=1` 且本 claim 有 N01，结合全局归属，已遍历且可证数值位置都须有连续 N01；若前位已过而无 N01，前位必已有同块引文，与唯一块约束矛盾。只核已完成槽和第一个未验槽的可证前缀，不用初选 S、不猜未留后项。保空引用有理由的连续 N01、跨槽及真正多块对照。 |
| **R56-06 · 已越过检查的缺席进入下界** | 完整、已绑定、可修的首报内，已完成拒绝槽没有 V05 同样证实「至少一引用或非空白理由」；不是只查 accepted。已知有 number 且通过 V01 的 claim，state/nature 必在已证合法域，排该路径不可能的 `unknown`，不再以单字节 transport 占位估 raw。对报告可证约束在原结构上合并、每个指标按仍可能的分支保守取小，不把两个析取分支重复计，也不从 V01 拒绝、未遍历后缀、修后 target、人工／继承或 Host 占位猜原值。隔离核拒绝槽、可选字段的原编码分支与反方向合法对照；实际足额和不足只以真实 Host 调度为准。 |
| **R56-07 · 已绑块 ID 的固定宽度** | 解析器稳定 ID 和 EvidenceBlock 契约保证每个已出现的归属位置为 36 个不增加转义的 ASCII 内容字节。对已绑定 index 与所选数组的必有条目、候选中已证必有的 claim 引文、number、label 引用位置，按字段出现次数核宽度，不按 ID 去重做字节账，也不因此推更多不同块。用同一 raw/body 约束核原预留，区分 raw 正下界与外层转义增量；不把这个增量加到实测提示量、不恢复 ID、quote、preview 或正文，不改实际 context／feedback 编码、币率、预算和 grant。隔离只度量结构下界；用原有已绑定真运行作足额／不足对照，不构造临界超支全文件。 |

**继续保缺证。** 无 Result 的单笔 `accepted`／合法 `initial` partial **事务回滚**不等于投影拒或已交回的源拒，仍 `needs_evidence`，非第八项 P2，本提案不扩写其阶段或持久见证。R54-04 的非截断真 R01 已具本冻限定证据；R56-02 是转换前容量，不重开已确认原例。R29 01/02 具名对照符合，03/08 仍冲突，04/05 仅所测（05 有 cap）；06 原生 2/7 与派生 0/1 具证但完整 parse／上下文截断缺同冻，07 模型／继承／人工全配对缺同冻，N1 精确余一请求且已发布缺同冻。64 条报告截断不是上下文截断。

## 二、待授权的路径、量与停点

- 仅原 Orca Pi。先核 [§91 指纹](../../artifacts/B09/B09-FIX-2/20261125T052332Z-r55-bounded/review-fingerprints.json)、[§92 入场](../../artifacts/B09/B09-FIX-2/20261125T154234Z-r56-registration/entry.json)、实际 HEAD／空 index、排敏差异、未跟踪字节、物理前像与构建；先 R29-01/02 边界，不重做 §91。仅显式 `contract_fixture / synthetic-direct-submit-final-2`、原自造 MIT PDF、合成模型、`memory`、独占临时 SQLite、正常自有库操作与独立文件／历史读验。不得持久化 DB/WAL、被拒候选、引文／原提示或私文；不重造或重放完整旧版可误收的材料，不篡改整份报告、附件或库来复现。
- 产品改动只拟及 `services/host/src/analysis/{validation-report,repair-feedback,context-builder}.ts`、`tools/analysis/w2-failure-evidence.mjs`。复用 `fixtureReportIsReachable` 及原相容校验入口，不动 `result-v2.ts`、数据库、Service、Orchestrator、collector 的现有阶段与观察；`context-builder.ts` 仅现有 `fixtureContextJsonFloor` 的必要宽度，不碰真实构建与选择。`repair-feedback.ts` 只核必要编码下界，不改实际反馈编码与授权算法。如不能在现有同案事实、四路径和失败读验范围内解决，停在对应项另提 D1；不给新持久字段或范围／路径旁路。保持普通 v1/C6/W1/Result2、cache、SQL/迁移、IPC/schema、最早截止、限额、预算、SDK/provider、golden、原数据集和成功准入关闭。
- 先取失败证据，上限 **1 个真实业务 RED**（01）及 **6 个静态／隔离失败断言**（02～07，使用无完整绑定的结构片段或只读接线）；不能取得就记缺证，不先修后补。修后**最多 14 个新增定点**（至多 8 个真实场景和 6 个防御性断言，已筛既有兼容用例另计）；合法对照与独立读验分开记录。每测试 35 s、每案生产＋文件 170 s，使用核验包内 Node `v24.22.2`、匹配 npm `11.6.2`；保原非零、清理及来源证明。装载、制样、取消、控制器或外层中断不当 RED 或通过；同类两次无新增信息即停。新 P1/P2、边界或权限变化即时停相关范围，不以延期替代处置。
- 修后一次同冻集中互证 R56 七项、R55/R54 限定对照（含指定 fatal 和勘误）、R29 九项适用路径、实际邻接、类型、双构建、格式、有限扫描。先核执行清单，排除完整旧反证的生成／重放；隔离检查不替代业务。仅在两个独立新进程按 `sourceFingerprint` → `captureBuildInputs` → `verifyBuildReceiptEvidence` 顺序测得后二项都 ≤ §65 的 10.616／11.154 s 各自 60% 后，运行一次原 250 s 未筛选 W1，否则 `not_run`，不加时、不滚动试跑。封真实差异、物理前像、源码／构建、生产出处、取消及可读证据；不移用旧 Green。由用户在 Orca 选择未参与者对同一新冻版默认只读、集中判 R56 与 R29 逐项「符合／仍冲突／缺证」。

§90 D1 已消费。本次无真实服务、DOI、联网、Key/probe、系统凭据、外发、真实库操作、Git 写或后轮。R30/R42 停线及 F06 暂停不变；FIX-2 `review`、B09 `blocked / needs_evidence`，正式全源及严格 A 九叶 `not_run`、三 Gate `not_started`。原 [执行修订](2026-11-18-b09-fix-2-execution-amendment.md)、S1–S7/M1、[FIX-1 §50](../harness/rounds/B09-FIX-1.md#L1915) 两协议锁定 SDK 终态、SDK-R、F09/F11、随包／适用外证、F10 新 D2 和发行义务不减。ACK 不证明 settled、Host 接纳或完整账。正式使用 B09 与适用叶，不运行 `verify:round -- B09-FIX-2`；F10 须另绑最终源／构建／数据／配置、绝对窗、预算、Key、外发，旧 grant 全闭。ADR003→002 平台条件不以本片构建代证。
