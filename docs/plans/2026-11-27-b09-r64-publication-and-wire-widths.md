# B09-FIX-2 §113：R64 发布确值、试加与 wire 宽度（接管 5/10）

[R64](../harness/reviews/B09-FIX-2.md#L4569) 的 `changes_requested` **只归 §112** `50e97b46… / 12b960d9…`。R63 六个原具名反例符合，不重开。按 owner `msg_6263ae1b2f53` 在原 Orca 会话仅修六项静态 P2。实际发布持当次源/context；历史持原不可变 parse，不持旧书目；文件按同版本绑定账/报告/形状/可用 Result 判断必要条件，三者不得互借证据。

| R64 | 最小共用修订 | 区分对照与边界 |
|---|---|---|
| 01 / R29-07 | 共享局部规则把 `C01/dimension` 限非法维、`C01/rawValue` 限自由文本；用于普通及 W2 逐笔和选中报告，仍按 profile 隔离 C02。保 schema/legacy code、普通回退路径与 W2 C02→V05。 | 枚举空白归 `unknown`，有缺证才报 V05；真非法维和自由文本空白可报 C01。只比较报告片段，不组旧矛盾根。 |
| 02 / R29-06 | 两个显式 W2 writer 在持真实 context 时逐项核 scope/sourceSha/cacheKey/S/T/truncated，不以文件或历史猜。fixed 空库、谱系和 storage 自然投影分流不动。 | 真 fixed fallback 的原 context 可提交；在临时库只给 writer 错 context 确值，设置写前哨兵确保即使旧 guard 漏检也不进入写入，不造篡改结果或重封根。保真实 storage 与历史。 |
| 03 / R29-06/08 | 共用基础帽额外核已证无先前 skip 的末试 `false`（索引最终才置 `true`）。trial 增量不混入给模型的最终提示/反馈。 | overview 25/25 的最终 16384 不代表末试可选，短 1 B 有临界对照；
  detail 已满两个匹配时适用。有可能跳过、交集未知及正常最终提示不多加。 |
| 04 / R29-06/08 | 仅 overview 0/1 且已证唯一块必因大小跳过，共用存储元数据宽上界和真实 clip 帽先证 ≤160 B 块必能选；故预览至少 155 B。与已有长度取 max，L/C 同增而不猜字符/g。 | 实际长块跳过与原独读；无匹配 detail、可能为空预览的短高代理和未证跳过不套。 |
| 05 / R29-03 | W2 Result 结构共用选中原槽与 Candidate2 原 grammar/包装帽；已接纳槽确宽，缺槽仅按可信报告取最小，confidence 未知不加。原槽完整且帽排除 confidence 时前向核唯一规范摘要，不猜省略项或浮点。 | 真实入口/已提交 24,576 B 与只检查 24,577 B 的合法字段宽度反例。49,152 的 Result 域、原传输与报告占位分开；保合法 partial 和既有可选 confidence。 |
| 06 / R29-08 | 从真实编码树按首报布局与已绑原保护槽收紧反馈 raw 上界；仅未知叶按 schema 最大编码，V05 取原空引用数组。未知可选 confidence 保守计，原首稿包装及 16,384 基础帽继续交集。不拿修后 target 替代首稿。 | 原例 broad ceiling 22,518 B，真 9,474/10,088 仍相容，尺寸单独 +14,000 的静态对照拒；无保护槽／较多未知按原保守上界。不是实际授权或费用。 |

许可六源：`services/host/src/analysis/{validation-report,context-builder,repair-feedback,result-v2}.ts`、`services/host/src/storage/database.ts`、`tools/analysis/w2-failure-evidence.mjs`。沿现有共享入口，不改发给模型的内容、真实选择、授予/预算、限制、凭据、schema、IPC 或旧 Run 数据。先用自有片段、包内 runtime 和临时 SQLite 取隔离 RED（不得制矛盾整根），修订后冻结，先跑 R29-01/02，再定点、真实合法产/读、原对照与邻接。适用前置 30 s／每测 35 s／每案 170 s。保首错，可恢复原因已证才有限同限重试；真可发布产物被读端拒或仍准入明确不可产生的材料，停同类补丁与 F06、回共享契约。

保 R1–R64、旧冻、旧索引和全部首错。FIX-2 `review`、B09 `blocked / needs_evidence`、R30/R42 和 F06 停线。W1（含探针）、全源、九叶、SDK、Gate、提交、推送或 6/10 均不开。R65 只交原未参与独审。本轮不代填 R29-03 真回滚、04/05 通知/财务、06 原生覆盖、07 人工生命周期、08 预算不足矩阵或 N1 恰余一请求已发布。
