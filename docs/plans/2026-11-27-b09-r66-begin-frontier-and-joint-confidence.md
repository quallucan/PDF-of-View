# B09-FIX-2 §117：发布 BEGIN、遍历前沿与联合原稿界（接管 7/10）

[R66](../harness/reviews/B09-FIX-2.md#L4694) `changes_requested` 只归 §116 `f00cd658… / 6c6a7124…`。R65 七个具名对照不重开。`msg_3e9ee12a54bc` 授权本原实现会话仅做 R66 七项、P3 附记及本地定点/相邻验证。三个入口：发布有当次配置、原 source 及实际事务动作；历史有存储和原 parse、无旧配置或书目头；无源文件只核所附报告、账、形状和 Result 的必要相容性。尤其不得由错误码推事务发生。

| 项 | 最小共享改动及适用入口 | 合法 / 应拒 / 缺证对照 |
|---|---|---|
| R66-01 | 只由真实 W2 发布调用带本操作进 DB；将 `BEGIN` 未取得事务与实际写入事务后成功回滚以进程内错误对象分别归属。collector 保实际阶段；文件只核相容，维持原错误、既有拒绝优先级及无 Result。 | 自有 SQLite 第二连接持锁使原 `BEGIN IMMEDIATE` 失败；库和原根分别独读。已提交、已进而回滚、同名无 owner、源变、窗口/未启路线分别，不把 0 行或无 Result 当归属。 |
| R66-02 | 已知 ordinary/W2 报告快照及 W2 已绑检查共用遍历内局部次数、已完成分区顺序；V02 上限用原 evidence 容量，数字、label、版本专属语义保留。 | 真实两 V02、真实 V05，拒同槽 V05 重复/逆序；未知 profile/截断未走部分不擅套这组规则；不造旧成功文件。 |
| R66-03 | W2 共用 Result 结构复用配置入口的 requested provider/model 词法；发布和有配置的文件另核原值，历史不用今配置。 | 合法 provider/alias 和含空格响应名；仅改一个 requested 字段的必要条件对照；无原配置不猜精确旧值或 cache。 |
| R66-04 | 完整零选 overview 按实际索引外壳、最宽书目、库内块字符域 `≤2×UTF-8` 算短 trial 上界；只有成立时每个已有预览至少 155，与已知预览取大，不推 `g`。 | 0/3 的短 trial ≤13,908、匿名基界 3,782；三长块派生实物和合法孤立 surrogate；0/2、detail 无匹配、索引不全或界限不能证明时各保持原判。 |
| R66-05 | 活动 claim 仅按严格先于最后已录规则的检查位置用 absence；若第 64 条同槽数值早返/末检查且后有第 65 条，证明该槽至少多一个 number。沿原数组、引用和 ID 进包装下界。 | 合法活动槽 `N01@n1` 后第 65 次，前一数同块引文及第三数必有；24,480→≥24,642 是尺寸对照。保正好 64 无截、同一数仍可继续、N01@n0 和未知后缀；不拼引文、不填原稿。 |
| R66-06 | 每份非 fatal 已绑报告有原生 ingress 必要下界；仅在同次已绑定、已证保持布局/保护判决且选中次稿原槽齐的 `repair_accepted`，用首稿无 confidence 下界和次稿原包装上限的交集正算次稿有限摘要。宽域保未知，不把下界当确宽。 | 24,561 首稿与 24,338 次稿的缺项、0、1 合；0.1 虽次稿可装、首稿必超界。不用 fatal/别的 Run/修后目标回补首稿；保来源不全与真正可选值。 |
| R66-07 | V05 的原理由空串域是非空 BMP 空白或 null；在原编码树上并列传 `L−2d` 与更紧的 `L−3d` 必要上界，未知普通串容量 4/码点，空白串 3/码点。分支并集，各界精确计保护槽，仍用真实授权值。 | 21,896/22,510 不相容：已证缺项至少 22,549，宽给 confidence 至少 22,534。保 Unicode 空白、C0 转义、null 和真 9,474/10,088。界通过不是授予或账单。 |

P3（非 R29-N1）：旧交接 L25 的「11 个 partial」只追加更正；原 11 提交为 9 partial（6 initial、3 fallback_previous）＋2 completed（N05、overview repair_accepted，各 1/1、1/7），22 根仍 failed；逐笔原报告另为 11 accepted／10 partial／1 fatal。不回写旧工件。

允许八源 `services/host/src/analysis/{context-builder,repair-feedback,result-v2,service,validation-report}.ts`、`services/host/src/storage/database.ts`、`tools/analysis/{collect-contract-evaluation,w2-failure-evidence}.mjs`。先核原冻并隔离 RED、后限源双构建重冻；先复跑 R29-01/02 十组，再限定定点、真实 BEGIN 与兼容。适用前置 30 s／每测 35 s／每案 170 s 不变。保原错误、原脚本和全部首错；只有证明可恢复原因才原限有限复验。合法产物被拒或已知不可能仍相应通过，保首错、回共享契约，不继续同类打补丁或扩 F06。

原 R1–R66、§116 的 55 命令/首错、旧索引、政策和契约上限保留。`memory` 不是 SDK、`failed` 根不是准入、BEGIN 不称回滚、指定回滚不称 R29-03 全组。FIX-2 `review`、B09 `blocked / needs_evidence`；R30/R42/F06 停线，W1/探针、全源及严格 A 九叶、真实 SDK、三 Gate、8/10 不启动，不委派、提交或推送。
