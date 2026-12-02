# PDF of View：项目知识与决策路由

当前状态唯一读取[status.json](status.json)，不在本索引重复测试数字或堆叠“当前”快照。2026-11-15用户要求FIX-1行政终止、FIX-2设计整改，且明确只由Orca Pi实施；Proma只准备审核/设计/任务。

## 当前工作包

- [FIX-2当前续接摘要](rounds/B09-FIX-2-current.md)：从此进入，任务机器源为status.rounds.B09.repairRound，不用外层历史source推当前结果。
- [2026-11-18执行修订](../plans/2026-11-18-b09-fix-2-execution-amendment.md)：用户批准拆开基础与集成、分轨SDK可靠性、按完整业务路径审查；不豁免任何最终门槛。
- [任务](rounds/B09-FIX-2.md)、[实施计划](../plans/2026-11-15-b09-fix-2.md)、[设计](../design/b09-fix-2-contract-redesign.md)、[ADR013](../adr/013-analysis-contract-and-attempt-lifecycle.md)、[ADR014](../adr/014-component-evidence-applicability.md)：当前技术契约和原义务。
- [R1–R17独审原件](reviews/B09-FIX-2.md)：R17 needs_evidence，无新增代码finding但未接受C6；旧限定接受不扩大。后续新结论以报告及活动摘要为准。
- [C6证据原件](../../artifacts/B09/B09-FIX-2/20261117T145033Z-f03-domain-receipt-collector/C6-review-handoff.md)：保存执行/未执行范围，不重写交付时“待独审”历史。
- [FIX-1关闭审核](reviews/B09-FIX-1-closeout.md)：行政终止非passed；旧问题与未知账不清零。[父B09](rounds/B09.md)仍由实际验收决定，Proma不代执行产品整改。

## 全局规则与范围

- [AGENTS](../../AGENTS.md)：项目护栏、命令、权限；根入口不放历史长摘要。
- [批准设计](../design/technical-design-v0.1.md)：2026-11-01用户批准快照，原字节保留。
- [22轮计划](../plans/v0.1-harness-plan.md)：产品顺序/Gate；修复包不增正式叶。
- [ADR003](../adr/003-development-vs-release-validation.md)→[ADR002](../adr/002-platform-validation-and-release-builds.md)：当前开发与后置发行/平台原生验证边界。
- [ADR009](../adr/009-model-runtime-and-domain-tools.md)、[ADR010](../adr/010-analysis-harness-and-validation.md)、[ADR011](../adr/011-bounded-sse-response-policy.md)、[ADR012](../adr/012-configurable-analysis-budgets.md)：模型、候选、接收与预算；拟改变的部分先走FIX-2设计与授权检查点。
- [模型绑定](model-bindings.md)、[Orca入口](orca-prompts.md)、[开工输入](inputs.md)：由用户操作Orca；开发订阅非成品API授权。
- [来源清单](document-baselines.json)：文档来源/hash，不是产品测试结果。

## 历史与维护

- [仓库专题索引](../../memory/MEMORY.md)：旧AGENTS及旧项目上下文已原字节下沉；其中相对链接按各原文件位置解释。
- [关闭前机器状态](history/B09-before-fix2-2026-11-15.json)：原字节快照；有效活动工作包仍从当前status读取，不使用历史approved/余额续权。
- 新知识一事实一归属：架构/契约进docs/ADR，阶段证据进rounds/artifacts，复用经验进memory专题，画像不复制进仓库。新建/改名主题同步索引，记录来源/范围，保持当前路由简短。
