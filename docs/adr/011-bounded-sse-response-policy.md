# ADR 011：有界 SSE 响应政策 v2（B09-FIX-1 / D1）

> 2026-11-11当前D3：用户明确“实施D3”，批准分层预算/完整usage结算、分析8/4096/262144/32工具/45秒默认及32/8192/2097152/64工具/5分钟最高、请求体256KiB；详[ADR012](012-configurable-analysis-budgets.md)。只作离线实现/验证，旧真实权限全关闭；新源待当前完整验证与独审，B09仍review/blocked。下文旧上限及“当前/待确认”按原时点保留。


> 2026-11-11时间政策更新：用户已确认条件性45秒联动及一次新复测，整次60秒/其他限额不变；旧15秒陈述按历史范围保留。是否实际执行、是否保留45秒及当前独审/验收状态以[修复轮§23](../harness/rounds/B09-FIX-1.md)/status为准，不由本文预判。

- 决策状态：用户2026-11-09在整组D1提案后明确“批准”；仅批准本地边界实施，不代表代码实现、测试、独审、B09或Gate通过，不包含D2真实模型/系统凭据授权。
- 来源：[修复工作包](../harness/rounds/B09-FIX-1.md)、其T03 response-path-decision；旧机制/真实失败和R1–R6原件保留。
- 范围：保持Pi SDK1.4.0、SSE及IPC1、现有配置/模型、SQL、权限、请求/token/费用/总时长/重试限制；不新增依赖。

## 已批准边界

| 内部session累计/分层政策 | 旧 | 新 |
|---|---|---|
| Fetch暴露的响应体（含SSE封装，通常已解压）累计字节 | 524288 | 2097152 |
| 单帧及未完成帧暂存字节 | 无独立上限 | 65536 |
| 帧总数（含空、注释、无效） | 无独立上限 | 8192 |
| 工具参数增量UTF-8字节 | 完成时JSON.stringify检查 | 累计65536，完成时原24576字节/schema/scope守卫仍保留 |
| text/thinking UTF-8累计字节 | 无独立层 | 各32768 |

所有累计贯穿同一runModelSession的多个HTTP响应，不每响应归零；逐响应解析状态独立。保持每回复2048输出tokens、SDK15000ms/PDF5000ms、现有任务/授权截止。计量不是TCP压缩字节、token或账单；正向fetch见证不是服务端收件。

## 实施与验证约束

新增纯`services/agent-worker/src/response-budget.ts`隔离有界分帧/计数/完整性校验；原adapter仍掌握派发/取消/首错及受管清理。政策固定在受审计contracts常量并进入分析cache身份；不使用新预算冒充旧cache结果，不改Harness2提示词。

不截断/压缩/删除模型内容来通过，不以有效payload字节替代含封装接收量；两协议分别识别合法完成，缺结束/坏JSON/截断参数不能成功提交。UTF-8跨块/代理对不得错误计量；诊断只扩有限enum和整数，对本政策精确值正规化，不含正文/Key/URL/rawerror。旧诊断原JSON可读，但不能当新政策生产诊断通过。

64KiB帧暂存与总量/增量护栏不是进程RSS硬上限或OS沙箱；SDK/Fetch仍可能复制/预分配，有限帧/有限参数限制CPU/内存暴露，原时间截止不豁免。新限制可能拒绝旧实现接受的极端单注释帧，属于批准的兼容性取舍，不保证真实Letter或任意文献必过。

先公共业务RED→最小实现→GREEN及完整当前回归/新包；更新实际源和构建绑定。T07/T09独审须未参与实现会话；新两case真实验收另获D2，所有旧grant关闭。平台先ADR003→ADR002，延期原生/发行资源不提前要求；Gate仍另需明确批准。

## 计量和协议细节（实现候选）

帧包括原字节的终止符与初始BOM，LF/CRLF/CR及跨块UTF-8均处理；BOM-only空行亦计帧。单帧上限在固定64KiB暂存写入前检查；所有已接收帧含未知字段/空/注释，非法JSON在计帧后拒绝。非2xx错误体仅受原始接收总量/原截止保护，不伪当SSE，从而保留HTTP错误分类。接收量是Fetch已交付chunk的字节，终止后未读取且已取消的数据不伪称已接收。

参数与text/thinking按解码后的增量UTF-8计量，跨增量的代理对合并、不同流/响应不拼接；原始JSON逃逸/空白仍计各自原始接收量及参数增量。OpenAI reasoning别名全量计入thinking，结构化reasoning_details按JSON字节计入；Anthropic thinking/signature增量亦计入thinking。因此该保守护栏不仅限屏幕可见思考字符，不等于token或费用。完成后原工具提交24576/schema/引用/scope仍独立校验。

SDK消费的是原字节，不改写/拼凑缺失内容。已接收的终止后data、缺协议完成标志、未完成帧、坏JSON/工具参数均拒绝；有效per-response length优先保留原SDK限额原因。失败诊断扩固定enum/精确整数上限，接收层失败usage仍null；不是成功或财务receipt。帧/语义增量/SDK安全和R5派发边界分别回归，不把阶段观察器当沙箱。

## R1执行缺口整改候选（不改变D1政策值）

独立[R1](../harness/reviews/B09-FIX-1.md)发现：SDK可在DONE短路并吞掉body/cleanup错误；初始thinking签名和redacted数据会被SDK保存，却漏计。原402f和1767测试只保留其历史覆盖，不用GREEN否认未测分支；当前实际验证见[修复轮§8](../harness/rounds/B09-FIX-1.md)，两项仍待独立复审。

- 接收失败独立于SDK流保持首因；活动检查保留授权/取消/原相对期限/工具首错的既有优先级，再拒绝接收失败。SDK done在向Agent放行前、两个gateway与最终收据路径复核终态，后续stream/payload/fetch沿活动检查拒绝sticky错误。不能只依赖SDK传播cancel中的throw。
- 正常SDK早退或取消body时，停止上游reader，不等待上游cancel promise或远端EOF、不drain新网络数据；先等待当前已发起read的本地续行完成（WHATWG cancel会关闭待读），再验证所有已交付字节的暂存尾部。即使取消前read已resolve、其续行尚在队列，也必须计量/校验；不能当“未接收”丢弃。实际完整分帧在送SDK前检查，结束完整性另在这些成功边界检查，而非保证SDK从未看过部分流文本。
- 初始thinking.signature与该块signature_delta共用同一签名增量键；redacted_thinking.data严格要求字符串并计同run thinking预算。思考文本、签名、redacted是不同流，跨块/响应也不拼代理对。缺省初始signature仍允许，显式非法类型拒绝；无正文/签名/Key进入诊断。
- 不改2MiB/64KiB/8192/32KiB、24576提交、2048/15s/5s、API/SSE/SDK1.4.0、缓存政策值/提示词/依赖或新外部权限。实际SDK+fake fetch/WHATWG reader和包内loopback是受控开发验证，不是供应商、历史线上形态、科学或财务证明；原启动风险/closed grants不回填。

## B09-FIX-1 R2：当前执行代码/本地证据限定接受（2026-11-09）

独立[R2](../harness/reviews/B09-FIX-1.md)在`b312f9f92df3f57e890146f194391b7497ef28e1572b5e8d8e28b47ca4ae58a8`/236源/1646编译/135输出+receipt136确认R1两项整改，关闭R1-01及R1-02，T07代码/离线就绪限定通过；上文R1候选表述保留当时历史。SDK提前终止时已交付read仍完成计量/终态检查，初始signature/redacted数据严格进入同run thinking预算；不增加drain、远端EOF/cancel等待或新权限。现行D1值、提交/schema、2048/15s/5s、SDK/IPC/Harness2/cache政策与依赖均不改。

本次仅登记有效独立结论和当前声明输入回归，不新增代码或业务RED；已审1845全源/新包/13解析等原件不冒称重新执行，实际本次验证见[修复轮§9](../harness/rounds/B09-FIX-1.md)。R2不是D2授权或真实两case/T09验收，也不提前关闭R5完整验收/E01/历史风险；SDK当前正向不证明旧根因或冷启动稳定。旧grant全部关闭、unknown用量不重建，B09仍review/blocked，ADR003→002和独立Gate授权边界保持。


## B09-FIX-1：Fetch测试夹具端口限制整改（2026-11-09实施时点；独审增量见下节R3）

用户在[§10确定性诊断](../harness/rounds/B09-FIX-1.md)后授权修复；原请求hash对应4190，Node24.22.2/Undici7.30.1在连接前拒绝该端口。仅测试基础设施统一三个Fetch模型夹具的本地监听：完整82禁用表、有效整数1～65535及IPv4回环校验，至多8次bind(0)，拒绝项先关闭自有监听/连接并等待关闭再分配。绑定/清理错误直接失败，不对模型/HTTP自动重试、不固定4191、不探测其他本地服务；非Fetch的nodeHttpTransport测试保持原实现。新回归同时只读核对锁定Node内建禁用表，内部源码布局/政策漂移明确失败待复核，分配器及产品本身不依赖该内部接口；公共AST守卫防新增直连监听漏接。

先公共业务RED9/1/8，再9/9，扩展137/137及type0；当前完整/正式叶/新包及必要同源证据见[§11](../harness/rounds/B09-FIX-1.md)，不把诊断对照或旧1845冒称新回归。仅测试/映射/必要元数据变化，产品接收实现仍沿R2未变，两P2历史关闭保留；新增基础设施和新目标待独立复核。本ADR的D1政策、提交/schema、2048输出/15秒SDK/5秒PDF、SDK/IPC/Harness2/cache身份、依赖与费用/权限均不改。此问题不恢复旧SDK/真实SSE失败根因、unknown用量或关闭grant，不授D2；完整真实两case/T09仍缺，B09仍review/blocked，ADR003→002和Gates边界不变。

## B09-FIX-1：独立R3限定接受与N01元数据整改（2026-11-09）

[独立R3](../harness/reviews/B09-FIX-1.md)已在e844/238源/1646编译/135输出+receipt136核对端口分配器、三处接线、137控制、当前本地回归及新包证据，允许解除端口整改独审阻断；原R2未变产品代码两P2关闭保留。这是原未参与实现审查上下文续审，不是实现会话自批，也不等于D2/T09或整轮通过。

本次仅采纳非阻断N01：定点恢复修复轮§9.1三列表中的T07历史行，准确保留R2对b312当时代码/本地证据限定接受，不混入后续e844 pending，不全局替换历史任务行。无产品/测试/映射/依赖/策略/构建字节变更，无新增业务RED。原完整1982、独立711、新7692/134包及SDK双模式/CLI/12完整性控制/13解析/T05按原字节继承，不冒新执行；先冻结四声明入口，再用原Harness执行受影响叶，叶内SDK/解析必测照常实际运行，最终数见[修复轮§12](../harness/rounds/B09-FIX-1.md)/status。

本ADR的D1、24576提交/schema、2048输出、SDK15s/PDF5s、SDK1.4.0/IPC1/Harness2及费用/授权/安全边界均不改；端口资源分配不是HTTP或模型重试。D2仍未授权，只能在当前必测与绑定齐备后准备新摘要；完整两case真实成功及T09/父R5完整验收/E01仍缺，B09继续review/blocked/needs_evidence。原失败/unknown/关闭预算及保留Key不回填、不续权；新适用必测再失败仍blocked，不用本R3/旧Green或加时/预热掩盖。ADR003→002、B13、Gates与后轮规则保持，无新真实provider/system凭据、Agent或Git写操作。

## B09-FIX-1：D2单次真实验收首错停止（2026-11-09 UTC，执行记录非新政策）

用户明确确认D2提案后，当前e844/238源/1646编译/135输出+receipt136与R3、数据/完整配置/原声明核验一致；新窗18:55:16.541Z～19:25:16.541Z内只运行一次注册live。首例conference-review为partial，宿主候选失败码ANALYSIS_SCHEMA_INVALID/ANALYSIS_CLASSIFICATION_INVALID，D0及三维分类比较失败，outer B09_EVAL_ANNOTATION_MISMATCH；Letter未执行。已有完整收据3请求/20315tokens/配置估算USD0.005264136（非账单），worker-close0及独立读回partial/7AI revisions/integrityok/FK0。最终持久化schema通过不表示候选通过；缺少原始结构化submit参数时，不凭最终unknown字段回填模型具体误字段或产品根因。

操作17168ms，权限/名义余量于18:55:41.543Z关闭，Key保留，不再probe/read/delete或请求；本次完整usage已知，与旧unknown/保守预留分开。2297 output是3响应合计，不证明每响应2048耗尽；未观察到本次MODEL_OUTPUT_LIMIT或MODEL_TIMEOUT，也不证明未执行Letter的旧问题已解决。R3/R2未变代码限定结论保持，但T08成功/T09/父R5完整验收/E01仍缺，整轮review/blocked。

只做元数据、已存证据核验及受影响声明回归，无新业务RED或产品/测试/映射/SDK/依赖/SQL/提示资源/策略修改；原完整1982/单独711/包/13/T05同字节继承，叶内原SDK及解析必测照常执行。D1与24576提交/schema、2048输出、SDK15s/PDF5s、原预算/权限均不变，不以调限或重试掩盖失败。正式只读准入拒绝本次failed报告，最终声明结果见[修复轮§13](../harness/rounds/B09-FIX-1.md)/status。ADR003→002、B13及Gates边界保持，不自动Agent/模型/Git/后轮/发行；后续离线修复需按证据决定，新真实尝试必须另取直接授权。

## B09-FIX-1：候选规则对齐与非正文诊断（2026-11-10，离线整改候选）

用户“执行修复，注意修复不要引发新的问题”授权本次离线实现/测试/当前包验证，不授权新真实调用。§14已定位宿主状态/内容及分类归一化规则拒绝和提交说明缺口，但原始候选未恢复；不把合成例或模型末尾摘要当现场参数。

- 持久化analysis-result/classification schema原字节、现有宿主接受/拒绝规则及整候选分类接纳策略不改。共享原状态判断；只对候选工具schema私有副本增加description，披露unknown的null/空数组、reported的非空文本及“文献报告不等于科学核实”，D0是声明而非链接实测。rawValue原文保留；别名从既有表派生，topics/disciplines仅NFKC/trim/lowercase、不擅自下划线化，既有保留查找名不新增合法含义。说明不能保证模型服从，也不代替证据/数值/人工质量检查。
- 审计资源内部身份改为b09-analysis-3，两个提示文件仍保留紧凑JSON、原文内空白及不删字段/证据要求，prompt字节不增加；host与包copier仍精确版本/hash拒绝混用。harnessSha256仍是manifest原字节hash；将实际带说明candidateSchema的canonical摘要加入cache key，避免只改代码内字段说明仍命中旧缓存。原结果/Run/Card/schema版本不改，旧Harness2历史可读，不删除旧run或用盐伪造隔离。
- diagnoseAnalysisCandidateRules为纯同步、非正文、opt-in的表示规则观察；固定kind/规则ID/section或dimension、零基候选数组索引（不是PDF页/坐标）和计数，最多64项、超出显式truncated，未知计数为null。数据描述符/原型/proxy/循环/深度/节点及24576序列化字节边界在克隆前检查，字符串转义/UTF-8、标点和键也计入；这是诊断处理界限，不是新产品授权或放宽提交限制，更不宣称RSS/OS沙箱。
- 只有显式collector在既有candidate返回后及finally保存candidate-diagnostics.json；早错/原活动性拒绝时为null，不制造候选/零错误/成功receipt。先保存原attempt/phase，再写新旁证；原r及首错不由观察替换，无新增外部sink插入派发边界、无自动反馈/重试或库内正文日志。观察不检查文档绑定/证据/数值/范围或科学正确性，零issue不是宿主通过/账务凭证。
- 新模块是必需构建产物；必测映射与相关fixture/cache断言同步，不跳过原SDK、取消、期限、安全及历史读取用例。业务RED、随后GREEN、实际完整/目标/新包/解析/声明验证与最终指纹见[修复轮§15](../harness/rounds/B09-FIX-1.md)/status；未执行不填passed，旧e844/R3不覆盖新源。

D1全部限额、24576提交、每响应2048、SDK15000ms/PDF5000ms、SDK1.4.0/IPC1、SQL/依赖/金标准及原预算均不改；Harness3是受信资源/缓存身份更新，不是产品IPC或已批准设计重写。本次真实API/系统Key操作0，旧grant/余量继续关闭、Key保留。新源须独立复审和另取直接授权后才可完整两case真实验收，不能拼旧case、自闭父R5/E01/T09或批准Gate。ADR003→002/B13及后轮/发行到期边界保持，首次SDK假响应控制13.953秒虽在原15秒内，不证明历史启动风险修复或冷启动稳定。

## B09-FIX-1：数字契约及单条完整引用整改候选（2026-11-10）

用户“处理吧”批准本次离线最小修复与当前回归，不是新的真实模型/系统凭据授权。原真实两次数字/条件失败及关闭账不改；未保存的拒绝候选无法恢复，不把合成控制当现场重放或证明引用顺序导致真实失败。

- 原宿主先取首个raw数字匹配quote再检查unit/condition，会因合法引用换序而误拒。现在只在已提交、同evidenceBlockId引用内寻找一条同时支持原数字跨度、完整单位、精确条件的quote；原词面谓词/规范值语法与严格数值相等不放宽。绝不合并两条引用、借别block、搜索未引用的全文补支持；宿主原block/文档/PDF/parse/quote真实性检查及整候选分类接纳保留。
- 局部数字规则共享给宿主与独立观察。原raw跨度、normalized语法/值、单位、条件、缺同block引用分别有固定诊断ID；个别quote分别支持单位/条件但没有完整支持quote时为number_same_excerpt，宿主保守返回原UNIT/CONDITION两个失败码，不新增IPC失败码或暗示两个字段分别必然错误。失败类别也不依赖引用顺序。只是词面一致性，不提升为科学支持证明。
- 候选schema私有description披露rawText完整跨度、normalizedValue为null或原严格数字语法下的相等值、缺单位/条件为null，以及单条同block完整引用；精简重复说明而不删状态/分类/原文要求。全部新增wire说明仍≤1536字节，持久化两schema与Harness3 prompts/manifest不变。实际带说明candidateSchemaSha256变更进入既有cache身份，不能命中ac1旧说明缓存；没有仅加盐或删除旧Run。
- 新diagnoseAnalysisCandidateNumbers/单独candidate-numeric-diagnostics.json沿原输入守卫及64issue界，只有固定规则/section/零基sectionIndex、claimIndex、numberIndex及计数/截断。scope为candidate-numeric-consistency-only，不含任何数值、unit/condition原值、引用、IDs、正文、路径、Key或原错误。它没有受信source，伪造quote也可能本地零issue；不做文档绑定/引用真实性/其他宿主规则/科学判断，不是成功或财务receipt。旧representation-only JSON及含义保持。
- collector在原模型返回后的active/receipt/traces之后观察，finally仍先保存原attempt/phase/candidate旁证再附数值旁证，早错为null；不增加SDK/网络/凭据调用、反馈修复或外部同步sink。新公开测试与原三项SDK wire控制证明规则实际送达，并不证明模型服从；所有旧安全/时限用例保留。

本次业务RED、夹具构造错误单列及最小GREEN、当前源/包/兼容/声明回归见[修复轮§18](../harness/rounds/B09-FIX-1.md)/status。D1、24576提交、32768配置上下文、每响应2048、SDK15s/PDF5s、SDK1.4.0、IPC1、SQL/依赖、黄金标注及预算/授权不变。当前新源仍待独立复审及另获新授权的完整两case实测，旧R2/R3和本地通过不覆盖它，也不自闭父R5/E01/T09、历史SDK风险或批准Gate。ADR003→002/B13/后轮边界保持。


## B09-FIX-1 §20：SDK入口批准不改变D1政策

用户明确批准bootstrap对齐产品已用的锁定SDK1.4.0发布bundle，并补受管首断言前安全旁证；详[ADR010增量决定](010-analysis-harness-and-validation.md)。只有此前冻结的SDK公共根入口覆盖被明确调整，旧失败/OS原因未知保留，新路径GREEN不解释为旧路径修复。SDK15秒、原受管10秒及原断言、D1固定字节/帧/增量/文本/提交上限和2048输出保持；不预热/改依赖/增加自动重试或模型权限。测试侧旁证有界无正文，不能替代完整当前回归、原生包、独审或真实同次两case验收，不改变本ADR的账/关闭授权/平台与Gate边界。


## B09-FIX-1 §23：单独获批的条件性时间政策，D1不变

用户2026-11-11明确要求“把超时时间提高到45秒，重试一次。若此次未超时，则将后续超时时限设为45秒”，并对会话/参数允许上限/分析case的最小联动回复“执行”。这是新的**条件性45秒试验与一次复测**，不是旧关窗grant或名义余量续用。模型会话默认及参数最高从15/30秒改为45秒；分析默认从40秒改为45秒，单模型grant从15秒改为至多45秒且仍取case剩余时间；collector单case从至多40秒改为至多45秒且仍受整次剩余时间约束。整次D2操作60秒、最多8请求/每响应2048输出/65536总token/配置估算USD0.10和最长30分钟新窗口不变，第二case可能先被整次期限截断。首错关闭全部权限与余量，不自动再试。

45秒仍从原runtime/session准备前计时，不移动计时起点、不重置修复attempt的case截止。取消、较早的绝对截止及等号拒绝、派发前复查、first-error、有限清理与原父watchdog公式（15000 + 该次模型限额）保持。较短显式请求期限仍有效。**无请求SDK native原15000ms/20秒wrapper、目录查询15000ms、受管10秒负例、PDF5000ms、系统凭据3000ms、live90秒wrapper均不随之抬高。** SDK1.4.0/bundle/VERSION/隔离、不发现资源/工具白名单、D1全部字节帧界、32768上下文、schema/SQL/候选真实性与数字规则、Harness3及依赖不改。只改运行截止，不改变已成功结果的内容契约，不为此盐化cache或删除旧Run。

先失败测试再最小实现/当前回归与新包，单次真实运行只用原注册collector、指定既有system条目只读/同namespace随机只读探针、原两MIT合成样本；不读Key脚本、不枚举/写/删Key。**只有实际模型会话已执行且此次没有相关超时，才满足保留后续45秒默认的条件；未执行或超时不能视作条件满足。** 非超时的候选/收据/比较失败仍是验收失败，不能由“未超时”改称passed。若需恢复，仅恢复本次候选增量并保留全部45秒原件，不做Git回滚或覆盖用户工作。

本次是用户定向的条件验证，不代表新源已获T07/T09独审，也不扩大原R4对a02f的代码接受；新期限代码与新证据仍交未参与实现的会话复审。历史13.798秒准备、旧SDK/OS原因未知和旧失败原件保留，不以加时或一次未超时证明根因修复/冷启动稳定。整轮/Gate保持按完整证据和独审另判，不自动Agent/切模型/Git/后轮/Flutter/发行；ADR003→002及B13不变。

实际RED/GREEN、当前指纹/包/声明、一次实测及条件保留结论统一见[修复轮§23](../harness/rounds/B09-FIX-1.md)/status；本文不预填执行成功。
