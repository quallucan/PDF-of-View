# B09-FIX-2 §121：事务复读、首错保留与编码联合界（接管 9/10）

[R68](../harness/reviews/B09-FIX-2.md#L4826) `changes_requested` 仅归 §120 `d89e2b04… / c8a1736c…`；R67 五个具名原例不重开。`msg_baabecbfe411` 限六项与原限局部复现/验证。三入口：发布端有当次 operation、真实源与动作；历史仅用原绑定 parse 和保存字段；无源文件只有绑定账、逐笔报告、形状、测量与已有 Result。未知旧书目、配置、事务机制或候选槽不以现在的数据补造。

| R68 | 最小规则及入口 | 合法／应拒／缺证 |
|---|---|---|
| 01 | 真实 writer 中 `#readAnalysisRun` 已入事务，失败为明确存储域拒绝；同一 operation 与原异常进程内绑定。写端区分投影、源复查、实际域拒；文件只核可达，沿原评测域失败码，不由它推回滚。 | 最小自有库让 AI 写入留下事务内可见的无效正文，真实复读拒后 Host 回滚；Host 原 `INVALID_STORED_ANALYSIS`、文件 `ANALYSIS_RESULT_INVALID`。自然 `initial`/`repair_accepted` 和合法回退按原路径；同码假错、别的 operation、缺实际观察不能充 writer 拒绝。 |
| 02 | 确认 producer 的非 fatal 普通/W2 在共享快照使用同槽还能追加的必要条件；R01 fatal 和 T 证据仍属 W2。 | D1 活动槽 V04 不能再追加；真正恰 64 条、下一槽触发、V03 同槽继续合法。没有 profile 或缺完整遍历证据不推后缀；不造普通成功整根。 |
| 03 | 完整零选 overview 一起传最终基础 raw 和 `L−4d` 上界。书目普通编码 ≤2×输入 UTF-8 B，超过者的单字节输入每项多至 4 B 但外层必再转义；块／书目分域。反馈与已证保护槽联合核验，不替 trial。 | 0/3 静态 18,700/19,500 的书目最低 1,308 转义、实称 d=787，拒；派生合法 8,194/8,710 与真旧配置缺证分别保留，含孤立 surrogate、书目空值和普通论文。 |
| 04 | 活动 claim 的已录检查严格在 V01 之后、且未录 V01，原 state/nature/text 满足已走过的域检查。相同原槽推给候选包装与反馈，不恢复未遍历内容。 | 第 64 条 V05 的隔离包装 24,576→≥24,595；保真 V05 后同槽触发、已有 V01、下一槽第一次拒因未知和未截断。 |
| 05 | 同次选中次稿且原槽齐时，按两稿 ingress、反馈 raw 与 `g=2×raw+13−body` 三重上界约束同一个可选 member；有限集合算正向规范摘要。 | 28,340/28,794 的 g 只余数值 1 B，缺/0/1 可而 0.1 不可；真 28,645/29,087 和宽域仅 `present`、缺测量及回退不猜确值。 |
| 06 | 事务先留原操作异常，再独立捕获清理错误；确认成功回滚才标其阶段，无法确认则隔离句柄、等待 close 释放，不再以该句柄执行任何业务。 | 自有库写后 Host 原超时，与有界注入的 ROLLBACK 再抛；原错误对象、清理未知和禁复用独立断言。真实 SQLite BEGIN/写中结束/正常 Host 回滚/提交另计，最后 0/0 或 close 不能证明这次 ROLLBACK 成功。 |

限七源 `services/host/src/analysis/{context-builder,repair-feedback,result-v2,validation-report}.ts`、`services/host/src/storage/database.ts`、`tools/analysis/{collect-contract-evaluation,w2-failure-evidence}.mjs`。不改 wire/schema/SQL 迁移、真实 prompt/选择/预算/授权/限额/时限。先旧冻定点 RED 与两个最小 SQLite 分支，后双构建重冻；先 R29-01/02 十原组，保适用前置 30 s／每测 35 s／每案 170 s。R1–R68、§120 原 49 命令（旧二非零、准备三零、冻后 44 全零）、旧工件与所有首错不回写。只有已证可恢复设置原因才同限有限复验；合法产物被相应 reader 拒或不可能仍接受，保原件回共享契约，不扩 F06。

FIX-2 `review`、B09 `blocked / needs_evidence`，R30/R42/F06 停线。真实本地故障、派生 parse、`memory`、失败根/绑定/独读各按实，不称 R29-03 全组、准入或真实 SDK。W1/探针、全源/严格 A 九叶、真实 SDK、三 Gate、10/10 不启动；不委派、提交或推送。R69 默认只读，原未参与者另行独审。
