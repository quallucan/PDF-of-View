# FIX-2 §63｜R45 后的 A→B 限定离线实施提请

**待用户明确同意，尚未实施或授权执行。** [R45](../harness/reviews/B09-FIX-2.md#L3410)只接受[§62](2026-11-21-b09-r44-ab-revision-scope.md)的 A→B 修订范围。此处把新目标、入口和验证边界列在一起，不重审 §62，不改写 §59 或封存原件，不解除 R30 的同类分支补丁及 F06 停线。

## 提请的目标和边界

- 起点为 §47 冻结源 `58a0a82b…`／构建 `2549c1d5…`。目标是同一新树上的**显式本地 `contract_fixture` / `synthetic-direct-submit-final-2`（W2）**，沿[§59 版本分流](../design/b09-fix-2/r41-shared-contract.md#L259)绑定同版 Ledger3 / Result3 / Eval3。仅本地两份自造 MIT 样本、合成模型、memory 模式、自有临时库；由受信本地入口显式选路，不从 IPC、模型输出、报告自称或缺字段激活。写／读版本或必要谓词缺一项就保持新路由拒准入，不拿 A 中间态当 W2 成功。
- 只改 W2 必需的时钟、尝试终态、共享契约和对应回归。旧 v1/C6/W1、已存结果和缓存读法、SQL、IPC、SDK/provider、原预算与上界、golden 及凭据/外发权限不变；不把 W1 工件改标 W2。若发现必须更动安全、外部协议或兼容边界，先给具体差异及 D1 决定，不用本提请扩权。此提请不涉及真实调用或 SDK-R。

| 顺序 | 实施边界 | 限定验证与交付 |
|---|---|---|
| **A · R29-01** | `services/host/src/analysis/{service,budget,attempt-ledger,orchestrator-v2}.ts` 持有同一操作时基及原 grant/最早截止；`tools/analysis/{collect-contract-evaluation,collect-analysis-evidence}.mjs` 调用前用同一守卫。区分绑定空账、已授未调用、已调用；按实际边界保存终态，不动旧路由的模型/凭据时钟。 | 使用 [D61](../../artifacts/B09/B09-FIX-2/20261121T154008Z-r43-bounded-validation/validation-summary.json) 已审 RED 与有效邻例作基线。新目标实测合成模型的实际入口次数、截止等号与取消、已授原预留、无伪造回调的可读失败；调用允许不当作可发布。A 的成对断言及旧路径相关回归满足后才接 B；未满足则记录阻断。 |
| **B · R29-02 / R30-01/02** | 同一 Host `AttemptLedger` 及尝试边界持有本笔全窗，首通知不结算；关窗后依原 grant、可信序号、通知和实际终态判一次。`tools/analysis/{collect-analysis-evidence,collect-contract-evaluation}.mjs` 封存已绑定事实，`packages/contracts/src/analysis-attempt-ledger.mjs` 及对应 schema/Result 读写、`tools/analysis/{evaluation-report-contract,verify-contract-evaluation}.mjs` 用同源谓词验其能证明的条件。 | 分别验证**写端**导出真实可读失败且不发布，和**读端**对已绑定矛盾明确拒绝（不因根为失败而跳过）。沿 R45 三个 B 反例及合法稀疏/重复、未通知普通断流的 partial、独立可信财务的非财务失败等邻例，不把无根报成 verifier 拒绝。真实失败与成功业务的读回取证继续分开。 |

A/B 共同必要条件按 R45 与 §62：有 cap 时区分确无价、缺配置与显式零价；金额核绑定分桶/费率和已有可证整数条件；通知切点与分槽分开；失败副作用用同库、同案、同操作、有界前后态，未到达成功业务读回仍为 `null`。R42-05/06/07/N1 不借证关闭或当作当前两片已验证；声称对应结果正确时须补事务、历史、解析或版本的适用证据。没有必须依赖的材料就如实缺证，不以其它草案的版本替代。

## 用户需确认的实施与验证授权

**请确认：是否授权用户启动的原 Orca Pi 会话，按上述范围仅对显式离线 W2 做 A→B 防御性修订及有界本地验证？** 授权范围仅为这两片的定点测试、同版相关离线回归和核验构建，不含完整 F06、正式叶、系统凭据、真实网络/SDK/服务、提限、Git 或发布。

- 保留 §61 已审业务 RED 原件，不重跑旧控制器或借用 R43 额度。先落定配对业务断言，再做最小修订；需要新 RED 时仅取有增量信息的定点断言，不把缺 W2 模块、装载或版本报错当业务失败。各阶段记录精确测试名、命令、源/构建和退出，保留所有非零原件；相同失败无新信息两次即停。
- 使用已核 Node 24.22.2 / 匹配 npm，定点核真实 Host→collector→共享读端→文件入口及适用的独立临时库读回；相关回归限 `tests/analysis/` 的 `attempt-ledger`、`domain-ledger-producer`、`attempt-evidence`、`ledger-report-binding`、`m1-report-admission`、`pipeline-e2e` 中适用的本地用例。现有 mock 不能代替实际链路；回归用例若需要 SDK/网络或更多权限，停该项并说明，不能删例或记为通过。新冻结版记录 `build:repro`、`typecheck`、`format:check` 与有限秘密扫描的真实结果；源码/测试/声明变动时重新绑定指纹。
- A→B 的局部通过也不解除 R30；原九项最终在**同一**冻结源和构建上集中独审。遇新 P1/P2 或安全权限变化立即处置，不为中间 helper 重复送审。S1–S7、§50 的两锁定协议 SDK 真正终态（ACK 非 settled 或 Host 接受）、SDK-R、正式全源及严格 A 九叶、适用包和外证、F09/F11 与 F10 新 D2 均保留。正式 Harness 只用 B09 和受影响叶，不新增 FIX-2 叶。当前未执行、未通过、未批准 Gate。
