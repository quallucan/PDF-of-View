# ADR012：分层可调分析预算与完成usage结算（B09-FIX-1 / D3）

> 2026-11-11 R5整改：独立R5在8938目标指出唯一P2 B09-FIX-1-R5-01（公开IPC旧预算门禁），本轮采纳；仅将commands/envelope两份schema同步至已批准D3字段/上限，保留严格校验、IPC1与连接Job原期限。42/19/23真实入口RED后，当前公共契约及实际JSONL/自有库/受控worker46/46；完整新源/包/声明与最终指纹以修复轮§26/status为准，旧2310/1038不覆盖新源。修复待独立复审、真实权限仍全部关闭，整轮review/blocked。 详[本轮](../harness/rounds/B09-FIX-1.md)。

- 决策：用户2026-11-11在§24精确提案后明确“实施D3”，批准本地实现与验证；不是新的系统凭据、真实provider或费用授权。
- 当前：实现及本地证据见[B09-FIX-1§25](../harness/rounds/B09-FIX-1.md)/status，仍待独立复审和完整真实两case；不替代Gate、B13或ADR003→ADR002。
- 覆盖：仅替代ADR009/010历史预算上界、累计预留政策和跨层配置；[ADR011](011-bounded-sse-response-policy.md)响应资源界不变。旧记录、已关闭grant和unknown账不回写。

## 1. 批准的产品预算

复用后端/CLI `analysis.start.budget`，严格拒绝未知字段、非法类型、非安全整数、越界。当前无Flutter设置页或用户全局默认持久化功能，不宣称已实现；每个显式任务可配置并冻结规范值。

| 字段 | 分析默认 | 可调最高 |
| --- | --- | --- |
| maxRequests | 8 | 32 |
| maxOutputTokens | 4096 | 8192 |
| maxTotalTokens | 262144 | 2097152 |
| maxToolCalls（含submit_analysis） | 32 | 64 |
| timeoutMs | 45000 | 300000 |
| maxAttempts（有限候选修复，不是网络重试） | 2 | 3 |

各整数最小1。`maxCostUsd`仍由用户可选0～100，有上限必须配置价格；建议每篇USD1不是默认设置或消费授权，配置估算不是账单。连接测试默认仍45秒/3请求/256输出/65536总token/16工具；显式合法上界统一，但不会因分析默认改变而自动增加连接调用。

## 2. 分账与结算

`ModelBudgetLedger`独立处理已完成报告量、未结算保守预留、请求数及工具数。请求派发前用UTF-8请求体字节＋该响应输出上限预留，另核真实配置的contextWindow；字节不是tokenizer，不做“字节÷4”或虚填contextWindow。已完成响应只在SSE完整性、终止条件及输出界通过，且原输入/输出usage有报告、五项计数为非负安全整数、总数等于input＋output＋cacheRead＋cacheWrite时，以该响应报告usage替换自己的预留。费用按对应配置价格计算，并与未结算/下一请求预留合并检查。

未知、缺失、不一致usage保留整份预留；失败、取消、length截断或不完整响应不信用退款，不补0或自动重放。顺序外、重复结算和并行预留拒绝；首错保持。重复发送历史仍按每次请求报告的全部usage累计，不“去重免算”。供应商报告的内部一致性不是实际分词或账单认证。最终有任何未知usage，完整receipt仍标unknown；分析修复轮次不能凭未知数释放额度。

同一任务的修复attempt共享剩余请求、token、工具、费用和绝对截止。默认/最高只授予上限，不保证可全部使用。模型及论文不能提额，运行中不静默修改预算。工具在gateway前统一计数，worker和host各自检查，submit占同一额度；host核完成receipt请求数、工具数与实际接收的工具工作一致。

## 3. 请求资源、时间及诊断

请求体独立固定界从65536改为262144 UTF-8字节；不能关闭或由用户任意提高。完整请求仍可能在SDK/Fetch中被复制，非OS/RSS硬上限。D1累计响应2097152、单帧/未完成帧65536、8192帧、工具参数65536、text/thinking各32768、最终候选24576字节等保持；schema、同block完整数字引用、许可与证据绑定不放宽。

45秒仍为默认；只有显式分析预算可延长至300000ms。IPC冻结规范预算，向JobRunner传同一分析期限；JobRunner只有analysis.start可用这项扩展，其他Job默认/上限不变，显式更短host cap仍优先。持久租约截止透传至分析与worker，取各截止最早值，等号拒绝，不以计时器代替派发前/事务前复查；第二attempt不重置截止。SDK准备前起算、取消/first-error/R5最后派发边界保持。

无请求SDK native15秒/20秒wrapper、目录15秒、受管负例10秒、PDF5秒、凭据3秒、一般测试15秒均不扩大。父watchdog仍为15000＋该次模型期限。旧live collector仍保留单case45/整次60秒、8请求/每响应2048/65536token/USD0.10与单grant至多4，并显式16工具；这些已关闭权限不能因产品D3续用。后续真实验证必须重新确定当前源/数据/配置/内容/system只读范围/窗口和预算。

新增独立`budgetDiagnostic`，仅固定kind/schemaVersion、分支、请求序号、observed/limit及已报告/预留安全数值；拒绝额外字段、getter/proxy、原型和非法数字。分支为request_body_bytes/context_estimate/cumulative_reservation/reserved_cost/reported_usage/reported_cost/requests/tool_calls，不含正文/URL/Key/rawerror。规范化后再脱敏，worker实际关闭后才经host/broker携带，不成为成功receipt或写入可迁移领域数据。请求序号最多33，仅为32上限后的被拒尝试留槽，不授予第33次派发；phase仍每origin最多64。旧output诊断字段形状不改，只同步其有界计数范围。

## 4. 兼容、长文与验收

仍使用SDK1.4.0发布bundle/VERSION、关闭重试/自动压缩/发现/扩展，依赖/SQL/产品IPC1/持久化分析schema/Harness3提示词不变。新增maxToolCalls仅是已有budget/limits的可选字段；内部执行租约增加截止旁路，不是新产品IPC命令。

提高请求、总token、费用或时间本身不盐化cache；历史partial也可能命中，需用户显式`force:true`重做。打开历史、改预算或读已有Run均不自动调用模型，旧Run与人工修订保留。输出上限和maxAttempts沿已有generation身份参与cache。预算增加不等于全文覆盖，原selectedBlocks/indexTotal/truncated仍真实展示；长文可按分区/分页处理，宿主进一步自动分段尚未实现。

公共失败先行覆盖结算、未知usage、费用、字节/context、工具、截止和受管传输；双协议实际锁定SDK使用内存假fetch，非供应商或科学质量证据。当前全源、包内Node/CLI/负例/解析、声明及历史失败均按本轮报告精确记录，不沿旧2220/948或R4接受冒充新源通过。新代码与风险由未参与实现的独立会话复审；所有旧真实窗口保持关闭，不自动Agent/Git/后轮/Release。

## 5. R5公开IPC契约补齐（2026-11-11）

独立R5指出内部策略正确但commandError之前的commands/envelope schema仍拒绝新默认、maxToolCalls和最高值。本次是已批准D3功能的必要加法修复，不新增预算决策：同步两份公开schema的connection.test.limits及analysis.start.budget，整数最小1、费用0～100、可选字段、additionalProperties:false和协议1保留。不得在CLI绕过验证，不改变候选/持久化分析schema、SQL或SDK/旧live额度。

公开测试实际执行三层校验（完整command schema、commandError、envelope），并经原serve/registry/JobRunner/AnalysisService/ModelService进入受控child与真实自有SQLite。预算冻结并进入同一Job，worker的相对grant仍为显式额度，更早绝对deadline独立取最早值；短host cap不要求把相对grant改写成较短数值。提交/结果到达最早截止等号均不得发布，连接Job仍45秒默认及更短host cap；非法预算须在dispatch/凭据/worker之前拒绝。此受控验证不是供应商或真实长时间等待，当前新包端到端与独立复核见本轮，历史失败与原错误断言均保留。

## 6. R6连接Job绝对截止贯穿（2026-11-12）

R6在7a08限定关闭公开schema缺口并接受清理/IPC当前恢复证据，但确认公开connection.test只有Job定时取消和最终拒收，未把更早持久租约传给ModelService，可能在事件循环未处理计时器时发生到期后派发。采纳P2 B09-FIX-1-R6-01：仅原IPC handler向既有connectionTest options添加deadlineAtMs: e.deadlineAtMs；不新增参数/schema/权限或放宽任一限额。原ModelService→broker→worker的绝对窗口与同步active检查已有实现，不重写机制。

连接Job仍默认45秒，较短host cap优先；显式模型timeout可到300000，但相对grant不替代更早Job截止。借Key/worker boot后携Key run发送、每次实际模型派发、工具及成功结果均必须符合最早截止，等号拒绝；保留取消/首错、准备前计时、有限清理和原watchdog公式。该修复不是新真实授权或长文分段功能。

新增72项实际公开JSONL/自有SQLite/memory store与受控child边界，SDK部分执行锁定SDK及fake fetch，覆盖两协议首次/工具后续请求，45秒/12秒及前1ms/等号/后1ms；只控制Date.now，不推进native timers。新假SSE的错误工具名、bridge工具id两项准备错误及初次错误分类保留，最终合法夹具以原生产字节72/18/54 RED→同一一行72/72。不是native worker/真实provider/账单或真等5分钟。当前完整/新包/正式声明与独审按B09-FIX-1§28/status登记；R6接受7a08不覆盖此次新源，不自闭R6-01或父R5完整验收/E01，历史OS/锁原因未知保留。
