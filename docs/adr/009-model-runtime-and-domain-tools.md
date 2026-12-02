# ADR009：Pi运行时、凭据与领域工具边界

> 2026-11-11当前D3：用户明确“实施D3”，批准分层预算/完整usage结算、分析8/4096/262144/32工具/45秒默认及32/8192/2097152/64工具/5分钟最高、请求体256KiB；详[ADR012](012-configurable-analysis-budgets.md)。只作离线实现/验证，旧真实权限全关闭；新源待当前完整验证与独审，B09仍review/blocked。下文旧上限及“当前/待确认”按原时点保留。


- 状态：ec4代码/原单次双协议实测由独立R3确认，R3后失败、恢复证据与风险处置已获独立R4在当前B08开发范围限定通过，关闭待审条件；N01非阻断风险保留、根因未证明/未做产品修复。最终轮次/声明收束见B08§16/status，不是全产品/Gate/发行批准。
- 来源：批准设计§2.6/3.2/4.2/4.6/10.5/10.6、计划B08与本次用户明确授权；平台沿ADR003→ADR002。
- 入口：[B08](../harness/rounds/B08.md)、[ADR008](008-job-ipc-and-recovery.md)、[状态](../harness/status.json)。

## 1. 工作进程与受审计资源

实际锁定Pi SDK1.4.0及已准入pi-ai1.4.0仅在host管理的worker内创建ModelRuntime/AgentSession。自有临时cwd、workerEnvironment隔离继承、空只读credential store、modelsPath=null、InMemoryModelsStore、SettingsManager/SessionManager.inMemory。resource-loader只有固定应用提示/hash与空扩展/skill/prompt/theme/context；拒绝extendResources，不走DefaultResourceLoader/项目资源、MCP或安装。禁默认coding工具、skill命令、重试、compaction、cache warming与遥测。原B02 bootstrap/15000ms隔离用例不改；本轮有独立的worker管理/模型请求截止，不借此放宽旧截止。

不是OS沙箱或内存取证防护。字符串引用只能尽力释放，进程隔离不剥夺同用户权限；不能外推任意原生漏洞/OS挂起/进程树清理保证。

## 2. 模型、端点和预算

models.list分页返回SDK捆绑静态目录，networkRequests=0；能力/价格是来源目录声明，credentialState=not_checked/toolSupport=not_tested，不伪称每个供应商已验证。当前适配明确支持openai-completions和anthropic-messages，其他目录API标不支持，不硬编码开发Sol/Astra/Kimi，OAuth/动态扩展/非文本协议不新增。

连接必须显式provider/model/api/baseUrl、credentialMode，配置严格拒绝未知键、headers/apiKey/env/命令或资源路径。HTTPS或明确loopback HTTP；不从论文给模型端点。配置模型/存储是单独授权信任域，不照搬DOI公网地址限制。Pi供应商fetch只允许该origin/base路径，redirect manual且拒绝所有3xx，不跨域传认证。输入/响应体、请求数、总时长、输出与总token/费用预留有限；UTF8请求字节+输出额度作为保守token预留，同时核对已报告usage，不能称供应商实际账单的密码学/结算保证。提供者/用户价格可能变动，未知usage/价格为null，不冒零费用；有货币上限但无声明价格则拒绝。

provider-reported responseModel/responseId单独记录，未报告为null，绝不把请求alias补成实际模型版本。模型身份只是端点报告，不认证物理后端。流式数据经过共享脱敏，原错误/cause/headers/stack不暴露，只公开有限码及可用的限流提示，不自动重试。

## 3. 凭据与只读领域工具

既有三端CredentialStore是唯一系统/显式内存入口；B08 broker不探测/枚举用户既有账户，status不读密钥，操作须明确mode/provider。provider映射本应用固定账户，密钥当opaque字面值，不执行!command或环境展开。变更串行，替换/移除取消活跃借用；关闭只释放内存，不擅自删除系统条目。秘密只经内部IPC短暂入worker，不进argv/env、Job、论文库、事件、提示或Pi会话文件；真实凭据读写/清理仍独立授权，初始阶段仅内存/受控适配测试，后续本次指定自建条目只读实测见§8。不能把旧B02合成PoC授权扩为本次模型Key读取。

只实现get_paper_metadata、list_sections、read_evidence_blocks、search_paper_text。worker与host重复严格参数验证；宿主按固定Paper/Document/Parse/PDF hash及软删状态/Block归属授权，取消后迟到结果拒绝；当前file的parser页/坐标原样带来源，不由模型自造。只读不改lastOpenedAt，有限结果超限明确失败，不删除/篡改持久元数据；已有B07完整历史/引用路径不改。索引/搜索仍可能构造全部当前解析块，不承诺任意规模恒定CPU/RSS。get_figure_region/submit_analysis未广告，不给B09分析成功stub。

## 4. IPC、完成与CLI

协议仍1，新增models.list、credentials.set/remove/status、connection.test。连接是已有JobRunner管理的任务：accepted不等完成，只有SDK agent_settled/idle、最后stop、无工具失败、管理worker真退出且租约/deadline最终事务校验后，宿主才存安全primitive连接收据并发终态。不是科学分析通过；B09校验/AnalysisRun不在本轮。崩溃后interrupted不自动重放收费任务。

credentials.set只经受控stdin/进程协议；CLI拒绝JSON argv里的值，支持--input-stdin与--batch-stdin。批量最多16条且整体JSON小于64KiB，按序共享同一host内存凭据，仍逐任务读持久job.get。普通B07单命令兼容，未开HTTP监听。库内只保存模型/使用量/哈希等安全摘要，不保存会话全文/密钥/本机路径。

## 5. 证据与未授权操作

本地两协议SSE是自建夹具，虽调用真实SDK/进程/SQLite，也不是实际供应商验收。tests/live/providers.test.ts为单独显式live配置；默认全源排除它是分组，不是skip到期验收：B08只读postCheck缺当前真实报告仍退出2。初始阶段无live授权/请求/凭据操作，后续本次实测见§8，不能据此自行passed。

每次真实工具操作必须取得当次当前源绑定的两协议端点/精确model/报价、安全凭据入口、允许发送自造PDF文本及预算/时间窗，不能复用已关闭窗口。实现硬上限不等授权：合计最多8请求、每请求最多512输出token、总最多65536token、最多0.1USD/60秒；用户可取更小范围。只能使用两个协议case已有显式system配置的本应用provider账户（可为同一明确测试条目，不要求两个不同商家/Key），以及既有适配器在同一本命名空间新随机account的只读可用性探针（不枚举/读取其他现有账户），不读Orca令牌；先校验授权/源/运行时/构建，首错停，不自动复用余额。生成报告及源/构建/授权/样本/两case/事件hash，postCheck只读不执行报告或联网。hash/本机授权记录不认证作者/权限，独审与人工Gate仍必需。真实系统凭据、正式库、远端存储、干净Windows/另两端原生/三端Release与签名仍各自到期；不借构建放行。


## 6. R1绝对授权截止整改历史（R2保留项及R3关闭见§7/9）

R1已核验初始bf3c1fe4…及6081封存，B08-R1-01采纳：原入口检查expiresAt不足以约束异步借Key/启动/工具回环的后续发出请求，startedAt-only准入亦不足。当前d64c3833…将更早的授权expiresAt/全程预算UTC截止由collector经内部ModelService options和受管IPC送到worker；同一个纯deadline守卫由broker/host/worker/collector使用（有限安全码MODEL_DEADLINE_EXCEEDED/INVALID）。不是成品模型或用户config/prompt可覆写的权限，也不把内部数字截止当授权来源。

定时器主动取消，关键异步前后和实际dispatch前用当前时间重检；检查触发到期会锁存取消，即使之后时钟回拨也不恢复该guard。全程原相对预算timer、SDK原15秒/ModelLimits及原caller取消仍独立保留，不能只靠wall clock re-arm延长预算。借用在串行变更等待后、实际get前、get后和回调完成均复核；既有OS store接口不能撤销已开始的系统get，迟到值不进入模型/worker，且继续受原适配器有限命令期限约束，不声称操作系统沙箱或任意OS挂起能强制终止。

host在access/mkdtemp/boot/工具结果/event/worker清理后复核，失败会取消并沿原500ms强杀/清理链等待worker退出。worker在SDK初始化/会话创建后、工具回调前后、request body await后完整Request构造完即fetch前、stream read后和settled完成前重检；没有放宽SSRF信任域、TLS/redirect或库内ID授权。过期结果不记completed。

live case开始/结束进入同一case原件和report引用哈希；operationsEndedAt在controller取消、模型管理关闭/库关闭后记录，此后只有本地sourceFingerprint/文件hash/写收据，不能新增Key/模型操作。report.endedAt是最后封存时间。准入分别验证start≤各case顺序≤operationsEndedAt≤endedAt、操作停止严格早于expiresAt并满足全程相对预算；无operationsEndedAt保守按endedAt，但新生成器必写。报告/哈希仍不认证作者、系统时钟或真实后端/费用。

37新增控制先取得30业务失败及7控制通过（另3旧SDK15秒失败单列），当前完整目标167/167。整组240秒截断计数未知，分段证据与完整256548ms新源目标均保留；整组watchdog600秒不是改SDK/单测/live期限或根因修复。全部当前必测及R2/真实服务仍各自到期，不自动关闭P2/标passed。

## 7. R2真实系统store读取边界整改（已由独立R3在当前目标确认）

R2指出§6“已开始的get晚返回可丢弃”没有覆盖store内部ensure→factory→目标原生读取的多阶段操作；原d64代码在探针/entry等待后仍会新getPassword。采纳此保留问题，不重定义为新重复ID，也不冒称已发生真实泄露/收费。当前ec4a1e7564cd3ca22e59d9d0d48faa7963889f4e2131d164541cceb3f5dc6612仅为get增加内部CredentialReadContext（signal、assertActive回调），由broker传入同一绝对window与credential-change组合取消。此不是模型/IPC JSON可配置权限，不引入模型SDK到平台层。

store在get入口、可用性等待后、native entry factory等待后、probe/目标getPassword发起前及返回后同步检查；实际发起前同时合并外层取消和原AbortSignal.timeout(3000)。Windows同步helper不能靠timer抢占，但在原生调用前有同步截止检查；已发起的受限操作可晚完成，不能再新读下一项。原系统写入/删除契约、明确内存模式、Linux显式fallback条件和命名空间均保留；不把取消分类为Secret Service不可用。

可用性Promise只缓存成功/真实原生结果；scope取消会归还unverified，不使系统永久不可用。另一个仍活动的显式操作若正在等被取消的共享探针，可至多一次有界接管初始化；本调用自身过期/取消先行抛出，原生失败不重试，模型请求更不重放。覆盖新并发Key替换/独立借用不被误伤，避免因新增截止破坏原变更租约语义。

真实RED首批89/63/26（29新增，旧用例全过）；最小实现后89/89，再加6共享控制得到95/89/6，修正后当前95/95，35新增均走实际createCredentialStore(system)，只注入完全内存native entry factory，不替换整个store/get，不操作OS凭据。三端路径在Windows控制端辅助审查，非macOS/Linux原生实测。当前build/type0；完整/声明/真实服务结果另在本轮报告记录，R2关闭须后续独审，不能拿此实现记录自评通过。


## 8. 当前源单次DeepSeek授权实测与只读准入（已由独立R3接受）

用户选DeepSeek并明确授权前述其余全部请求。服务商选择不代表继承开发Pi/Orca凭据：key.ps1随机生成provider并与.local/b08/<provider>一一对应，本次只读取这些自有测试目录的名称/创建时间，与已有两个无Key预检窗口排除后仅一个用户设置目录；据此精确绑定该条目，未枚举系统账户、未读开发认证、未通过逐个试Key定位。若该唯一条目无Key会直接失败，不换账户。

同一原始30分钟授权内，本次只发自造single-column内容，允许指定本应用system条目及同namespace随机只读availability探针；4请求/每请求256输出/总32768token/0.05USD/60秒，首个真实失败停，无自动重试。最初人为进一步缩短到10分钟的授权元数据在纯validate时已过期；校验拒绝，collector未启动，Key/模型操作0，原件保留。修正为仍在原30分钟中的更短窗口（原确认首次观察05:53:33.213Z，操作元数据截止06:13:33.213Z）；不是新用户授权/加预算或复用已执行余量，更不能延长原30分钟。唯一实际collector操作2026-11-06T06:09:28.157Z～06:09:39.053Z，10896ms，最后本地报告06:09:39.253Z，全部早于截止。

同一明确Key分别对https://api.deepseek.com（openai-completions）与https://api.deepseek.com/anthropic（anthropic-messages）请求deepseek-flash，各2模型请求/1宿主get_paper_metadata闭环，注册live2/2零skip；总4/2/5717tokens，峰值配置估算0.001369488USD。OpenAI用量input1716/cacheRead1024/output131、Anthropic1668/1024/154，cacheWrite均0。官方英文定价Flash峰值USD/百万input0.3/output1.2/cacheRead0.006；cacheWrite用input0.3作为保守配置上界（上游文档声明creation tokens0），并非声称独立write收费。receipt.priceSource=user-provided表示来自外部配置而非目录，不表示用户亲手填写，更非账单保证。responseModel均上游报告deepseek-flash，仅为报告alias，不推断物理后端版本。

两case settled/stop、worker已退出，sessionStored=false/contextFileCount0/extensionCount0，工具仍只有原四个白名单；secretSafety的session/arguments/normalizedOutputs检查通过，属有限检查非全面安全或OS沙箱证明。实际用核验Node24.22.2当前编译模块/真实系统读取/独立worker，不是新完整包/干净Windows/三端原生或发行。指定条目只读且保留，不删除/轮换真实Key；本次操作已结束，所有剩余时间/token/费用不复用，之后只有本地只读准入/哈希/声明回归。

当前ec4a1e75…功能/测试/依赖/实际构建不变，原1258/平台145/target95/SDK1658.4179ms/13样本/CLI受控双协议证据精确继承，不冒称再次独立执行。tools/verify-b08只读真实报告已0，正式当前声明与最终封存见B08§13。该交接时I01证据已补但待独审；当前R3已核验ec4代码/实测并关闭R1-01/I01，本次按有效结论做元数据/当前声明收束，仍不以实施会话自评代替独审，也无新Agent/model/Git/B09/Flutter/Gate/Release权限。


## 9. 独立R3当前开发目标接受与元数据收束

R3（2026-11-06T09:14:41.128Z，完整50817字节/261dbd63…）是原实现独立R1/R2审查上下文续审；原35099字节29265a6b…及R1前19214字节完整保留，不自称模型/订阅身份已认证。当前HEAD41932363…、入场diff8b36aba1…、ec4a1e75…与10文件目标、184/1637/112+receipt113及SDK1481逐项吻合；旧9019封存仅R3报告追加这一个预期变化。

采纳R3全部限定结论：实际store/每次native get发起前截止、取消后的共享初始化至多一次接管和原模式/期限保持，由R3关闭R1-01；同一明确测试条目两API协议族文本/领域工具真实4请求/5717tokens、授权窗口处置和只读准入获接受，I01关闭；当前R01独审条件已满足，无新增重要/到期证据阻断。此不认证物理模型、系统时钟或费用账单，也不要求第二商家Key/重跑已关闭预算。

本次没有代码/用例/依赖/实际构建/权限或产品范围变更，故无新业务RED；全部旧失败和当前full1258/target95/platform145/SDK原15000ms、解析13/CLI8/live2按同源原字节核对继承，不假称本会话或R3重新执行。仅元数据需同步，AGENTS/README变化后实际重跑受影响六声明叶；全部当前证据与有效审查仍齐才能由status登记B08开发范围passed，最终见B08§14。后续功能再变须新指纹/回归/独审，当前结论不自动继承。

实施会话只登记有效独审结论，不覆盖R1～R3，不自动Agent/model/Git/B09/Flutter/Gate或发行。原真实授权/余额已关闭，本次Key/网络操作0；原Key保留不称清理通过。ADR003→002、系统凭据/安全/质量和V01/V02到期要求保持；非Windows原生延期仍不是passed，构建不当功能/发行批准。


### 9.1 历史必测失败覆盖当时收束资格（R4恢复证据接受见§11）

本次元数据收束原325项叶连续两次322过/3失败/0skip，首次3个既有SDK15秒超时；复核目录/OpenAI文本2项相同超时，第三项在parsed助手第67行因ImportService.importFile的paperId=null失败，ParserService尚未调用，根因未知。两次tests step1、前五构建/类型/格式/秘密/重复构建0，未执行正式live postCheck，其余5叶未执行。当前代码/测试/实际构建与R3精确相同，不以原1258或旧950/38成功替代本次缺失/失败，也不把环境/时序错误当业务RED。

一次复核依据首次同次运行后续实际SDK通过的测量时序，未加hook/预热或调15000ms；重复超时后停第三次。原件及helper曾误将null称解析产物的注释/更正均保留，以实际paperId断言为准。只有本地只读真实报告重新核验，不能把它说成B08正式叶已过；API/Key操作0。R3关闭R1-01/I01与代码适用性仍成立，但本轮当前必测门槛未满足，状态review/blocked。后续有实质修复须新RED/当前回归/指纹与独审，原权限/已关闭实测预算不扩展。


## 10. 用户继续诊断与原R4待审材料（历史交接）

原R3代码接受与随后两次声明失败都不回写。本次新授权仅同轮离线诊断/收束/准备复审，旧真实API/Key窗口仍关闭。原worker最小IPC轨迹boot88ms/result1415/close1441，真实SQLite+本地PDF导入335ms/completed/HTTP0；据此排除当下持续损坏，但未证明历史根因。私有Vitest观察器只记录role/kind/时间/退出，不记录IPC正文或秘密，不加入正式config。初期mergeConfig的数组union导致1258注册4执行1254过滤，保留并纠正，不能算目标验收；准确五文件观察325/325，随后无观察器原五文件原配置325/325（SDK1354/1604/1593ms）通过，均不改15秒/5秒。

当前没有可证实需要的产品实现修改，不以重复GREEN说成根因已解决，不造假业务RED或做无依据重构。下一步实际原Harness/无私有setup的六叶补当前证据、绑定当前字节，再由用户独立复审判断新证据及历史不稳定风险，整轮保持review不自批。完整旧1258/13/CLI8/live2是否精确继承、当前声明数与指纹由B08§15记录；源/依赖/实际构建若变必须另回归/新独审/新授权实测，不重标旧真实报告。


## 11. 独立R4恢复证据接受、非阻断风险与最终收束

R4 2026-11-06T12:19:05.187Z（全66122字节/e1b5bcc5…，R1～R3前50817字节261dbd63…完整）为原实现独立上下文续审，不认证具体模型/订阅，不是实现自评。入场c655d655…实际HEAD diff、ec4a1e75…及10712封存匹配，只有R4追加报告的预期变化；184源/1637编译/112输出+receipt113及依赖原字节相同。

采纳全部限定结论：R3代码及原授权P2/I01关闭保持；R4重新核对真实两次失败、私有诊断/过滤、原配置无观察器对照以及原Harness六叶950/1172/38后，关闭B08-RESUMPTION-REVIEW，无新增重要或到期证据阻断。不是观察版代正式，也不是旧Green或某个passed布尔放行。

B08-R4-N01保留为**非阻断可靠性风险**，不以目录含fix、当前成功或本机hash声称旧15秒超时/导入缺Paper ID根因已定位/已修复，不归责OS/缓存/Vitest/SDK/用户。后续适用必测若再次失败，恢复blocked并采最小失败轨迹，遵守两次同类失败停盲重试；不以R4/旧Green/观察hook或加时强行收束。当前接受不认证冷缓存/持续稳定、三端原生或任意论文/规模。

本次无新产品/测试/依赖/实际构建或权限修改，故无新业务RED和“修复”声明；只同步入口的历史/最终位置，三份声明入口冻结后实际重跑受影响叶。全部当前必测与有效独审仍齐后才按本轮§16/status记开发范围passed；未来功能变化须新指纹/回归/独审，旧source实测不得重标。原full1258/原bootstrap/13/CLI/live只精确继承，不冒本次或reviewer再执行，B01叶不含原bootstrap。

不回写R1～R4、旧失败或实际命令。原真实权限/额度关闭、本次模型/系统Key操作0，Key保留不伪清理。其他round/Gates与ADR003→002不变，无自动Agent/model/Git/下一轮/发行；构建不等功能/发布批准，尚未实测的两端继续延期而非passed。
