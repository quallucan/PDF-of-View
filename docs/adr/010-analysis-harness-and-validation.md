# ADR 010：分区分析候选、证据校验、预算与发布边界

> 2026-11-11当前D3：用户明确“实施D3”，批准分层预算/完整usage结算、分析8/4096/262144/32工具/45秒默认及32/8192/2097152/64工具/5分钟最高、请求体256KiB；详[ADR012](012-configurable-analysis-budgets.md)。只作离线实现/验证，旧真实权限全关闭；新源待当前完整验证与独审，B09仍review/blocked。下文旧上限及“当前/待确认”按原时点保留。


> 2026-11-11时间政策更新：用户已确认条件性45秒联动及一次新复测，整次60秒/其他限额不变；旧15秒陈述按历史范围保留。是否实际执行、是否保留45秒及当前独审/验收状态以[修复轮§23](../harness/rounds/B09-FIX-1.md)/status为准，不由本文预判。

- 状态：B09实现记录，尚待独立审查；不修改批准设计或初始SQL，不代表轮次/Gate/真实评测/发行批准。
- 依据：计划B09、批准设计§4/5；平台先ADR003再ADR002。用户本次仅授权B09业务实现与本地验证，旧B08真实Key/API额度已经关闭。
- 入口：[B09](../harness/rounds/B09.md)、[当前状态](../harness/status.json)、[项目知识](../harness/project-memory.md)。

## 1. 固定资源与实际Pi SDK

新增packages/harness manifest及overview/section-detail两份固定文本，校验文件/分析与分类schema原字节hash；打包仅三Harness资源白名单，并原字节携带既有stdin安全CLI以用包内Node验证真实后台；不改CLI行为；自有contracts保留其exports/构建收据已声明的类型文件，第三方类型剔除与PDF.js文本子集策略不变。无资源发现/插件/编码工具。原SDK1.4.0、in-memory会话/设置、空只读凭据和原进程环境隔离保持；只在明确analysis模式增加submit_analysis，原connection/四个只读工具不自动获得写权限。第五工具只收有界候选并返回hostValidationPending/persisted=false，不写SQLite、不决定任务成功。宿主再次验证scope、长度和单次提交；需SDK settled、worker实际退出，再进入领域验证。未声称OS沙箱或提示注入完全免疫。

## 2. 上下文与缓存

固定分区metadata/background/methods/results/limitations/D0/D1；详情只限一个分区，使用结构索引/有限片段及当前文献领域读取，不整篇重复发送。文本/元数据全为不可信数据，不能改变权限。上下文预算显式显示indexTotal、selectedBlockCount、truncated，不把截断说成完整覆盖。

缓存包含准确Document/PDF hash、解析ID/版本/配置/对象hash、有效四项元数据/人工分类和原始出版来源、真实harness/schema hash、完整非秘密模型配置、范围、生成限制与上下文限制。原始AI分类记录不再次污染后续缓存输入；外层Job/最近打开时间不伪装成论文内容变更。明确force才新AI修订；精确重复引用旧Run，当前Job费用/请求为0，旧Run原消耗仍保留。idempotency语义绑定提交时cache key；排队期间输入变化在借Key/模型前拒绝，返回迟到时也重查当前源/删除/取消/期限。

## 3. 结构、事实和数值

候选和正式结果schema分离；输入固定schemaVersion/文件版本/解析/PDF绑定，模型不得提供页码/坐标、SQL或任意字段。宿主检验已有block和原文片段，保存原引文。每事实有证据或显式缺证原因；unknown表示未建立，not_reported须原文明示未报告，不由“未找到”猜出。reported_fact/author_interpretation/model_inference区分；自报confidence不当正确率。

D1保存原始数值文本、仅无歧义可验证的规范值或null、原单位/条件或null，必须来自同一引用片段；不造单位、指数、误差、衍生统计，不执行原始数据/曲线数字化。词面/存在性通过仍不证明科学支持或引用相关性，科学语义标not_manually_verified，B13另作人工核验。页索引与coordinateQuality由解析器生成，宿主和持久化/读回再次比对，不画伪精确坐标。

## 4. 分类与人工保护

新增分析候选五维venueType/articleForm/researchTypes/disciplines/topics，保留rawValue/normalizedValue/来源引用/evidence及缺证原因，跨来源冲突不抹去；会议综述和实验Letter均为组合。未知规范化保留原值并标unknown，不猜互斥类型。

兼容B06四维历史契约，根classification schema不改，增加分析定义；只有AI标签追加独立BibliographicRecord，主体标题/发表时间/完整有序作者/第一署名机构与人工revision/notes/override不覆盖。原未拆subject标签保留为unmappedLegacySubjects，不臆分discipline/topic。原记录仍可完整读取，当前预览有截断计数。AI重跑新增不可变修订，稳定card/section ID按Paper+Document+类型生成；已有human可见头保留，AI分支单独留历史。B10编辑产品流程未提前实现。

## 5. 预算、修复与原子终态

默认单活跃分析，任务总时长/请求/输出/总token/估算费用/次数均有界；每SDK会话仍原15000ms/最多4请求/每回复最多2048输出等B08限额，不放宽来制造GREEN。任务累计最多3次/8请求/65536tokens，输出仍不超过2048，默认最多2次调用尝试（初次＋1次修复）、上限3次（初次＋2次修复），在同一累计账本内；不是自动网络错误重试。每次稳定返回先计账再验schema；无可靠收据按剩余额度保守预留并停止重放，实际未知用null/usageKnown=false，不伪0或将保留额度当精确账单。未知价格不编费用，有费用硬上限时须显式定价。

有限修复仍失败仅发布已逐块验证部分＋宿主unknown，绝不接受坏ID/错版本/截断前缀；取消/期限后不能发布。既有001/002表不改，单写宿主事务同时插入Run/Section/Card/AIRevision/来源和Job completed/partial，失败全部回滚；SDK停止、accepted或某工具成功都不是产品completed。AI修复次数独立保留，不重置原外层Job retryCount。终态写后只再检查时间/取消，不能用已正确失效的活跃lease回滚成功。

## 6. 真实评测、延期与权限

新增两份MIT自造、确定性小PDF及人工结构标注：会议综述与实验Letter/多学科/合成出版源冲突，原B05样本不改。这不是正式论文集/B13科学质量人工结论。

本地真实SDK＋回环SSE/实际SQLite或Windows后台仅证明各自覆盖；不充当真实模型评测。真实小评测有单独collector/显式live注册与只读准入，至少严格绑定当前source/build/官方Node、两份样本、明确选定API模型与system Key只读/可用性探针权限、内容外发、费用/请求/token/输出/60秒操作与≤30分钟授权窗口、首次错误停止/Key保留；不要求本轮新增两供应商或复用B08额度，B13另做两族全验收。缺报告/旧源/篡改/mock/未知用量/不完整坐标或无独立读回均fail-closed，检查器不主动借Key/启动SDK/联网。

数据/授权JSON不是权限指令，仍需操作者本轮直接明确授权，不能从approved=true或剩余额度推授权。Keys不进聊天/截图/argv/env/授权文件；只走原受控系统存储broker→受管子进程IPC，collector不额外读Key。实际操作截止与本地报告封存分开，不跨窗口新增Key/HTTP；任何剩余额度结束即关闭。不访问正式库/远端存储，不删除保留Key，不自动切模型/Agent/commit/push/Gate/下一轮/发行。

Windows用实际核验运行时及实际进程/SQLite；干净无Node独立VM/小范围分发、签名/三端Actions产物到V01/V02；macOS/Debian同源代码/独审仍须，native deferred_by_user不计passed。构建、hash和mock不是功能/身份认证、科学正确性或发布授权。B08原N01可靠性风险不被本轮成功修复；新必测失败仍blocked，保存最小轨迹，两次同类无新证据停盲重试。

## 7. 新直接授权的一次执行与当前阻断（2026-11-07）

前述实现时缺授权为历史；用户随后直接授权本轮DeepSeek及上列操作，token可适当放宽。沿已保存Flash/OpenAI兼容配置/同一个明确system条目，保留代码原8请求/2048输出/65536token/估算$0.10/60秒上限，不改护栏、旧B08窗口不复用。新窗口00:35:08.717Z～01:05:08.717Z，实际操作00:43:57.590Z～00:44:06.853Z，第一次错误即关闭授权/余量不重放。

显式live准确1条/0通过/1失败/0skip，outer B09_EVAL_IMPORT_FAILED；已有自有SQLite以只读Node确认唯一import job failureCode=PDF_INSPECTION_TIMEOUT/Paper0/integrity ok。停在ImportService paperId为空检查，ParserService.parse和ModelService实例未到，模型请求/token/费用估算及system Key/可用性探针均0。不是provider结果/科学质量失败、不是业务RED；只能定位导入检查5秒超时机制，底层慢原因未证明，不认定和旧N01同根因或已修复。只读失败报告准入exit2/B09_EVAL_REPORT_INVALID，不伪通过。

原34172封存核对零漂移；纯预检helper把绝对Node路径重复join导致ENOENT，原件保留，仅修resolve且校验已有同字节metadata/snapshot，预检失败未借Key/发请求。公开定价页工具拒绝fake-IP/internal address，未放宽SSRF/TLS或绕过；费用口径沿原显式保守配置，不冒新价格/账单，实际无请求所以0。

当前source2b2d…/220/1645/133+receipt134、代码/工具/测试/依赖/实际构建不改；仅7元数据。旧完整1421/775/Native/13按字节继承不冒新执行，三入口声明变更后未新跑叶，不能用旧GREEN覆盖当前失败；当前L01 blocked/implementation review/pending独审，全部必需为false。原始失败/报告/SQLite/预检错误和只读检查保留到current-live-work.json，不修改失败报告哈希；无新重试/Key/环境/limit/源码更改或下一轮/Agent/model/Git/Gate/Release动作。

## 8. 原预检与SDK加载扇出整改候选（当前用户授权本地修复）

先16/2/14受控子进程诊断RED、native2/0/2、collector17/16/1缺保存契约，最小实现阶段码/相对单调时间/自有PID净化回调，分片/顺序/长度校验，stdout结果格式与64KiB/16KiB caps不变，不含PDF文本/原stderr/绝对路径/凭据、不落可迁移Job。ImportService内部构造选项转发，collector在import后的paperId guard前用finally保存cases/<id>/import-diagnostics.json，失败时也留下线索，检查器仍不接受failed报告。该回调不是公共JSON/模型参数，失效sink不能改变领域结果。

诊断新增控制流程一度使child error先设置failure后deadline不kill，另18/17/1 RED已修正：终止请求单独幂等状态、保留第一错误但仍按原deadline SIGKILL，旧失败及修复前源码保留。

PDF引擎用createRequire加载锁定pdf-lib1.17.1原已分发dist/pdf-lib.min.js（525099字节/sha0f9a5cad…），无外部require、同MIT及既有notice；不增加/修改依赖或分发资产。受控每pdf-lib模块加载40ms旧路径在loading_engine/约100次加载后5秒失败，单镜像同条件238ms/1次及普通190ms完成。受控延迟不是现场实际OS延迟或新的业务数据；原5秒/128MiB/隔离/输出全保留。

首次新全源1442/1437/5失败保留，SDK catalogue/两族text原15秒与cancel/analysis检查失败不能用targetGREEN覆盖。原普通catalogue父观察约1.9秒和私有原OpenAI分析completed仅诊断不放行；直接原SDK公共API与作者已发布预构建API的catalog hash/API/getPackageDir一致。预构建普通对照并非更快（原约1.54秒，预构建+独立AI约2.33秒），故不宣称普遍加速；受控每SDK模块100ms时原130次未完成15秒超时，预构建21次约3.95秒完成，验证减少I/O扇出的韧性。

Pi adapter只将运行时SDK加载入口改为从固定包解析得到的dist/bundle/index.js，非rpc-entry/CLI main、非任意路径；这是锁定1.4包已发布内部布局而非新公共package export，显式sdk.VERSION==1.4.0且缺失/版本错误fail-closed不回退。SDK源码/锁/依赖字节不改；SDK资源/空只读凭据/内存模型会话/禁发现及编码工具/无自动retry/cache warming/费用取消/absolute deadline均沿用，不根据示例开启retry或读authPath。原bootstrap与原无请求验收源字节不改。SDK发布包路径升级必须重新审计/独审，不能泛称任意版本兼容。

当前2030623b…/223/1645/133+receipt134，新增预检21及SDK加载契约2，相关94/94、全源1444/1444/58文件0skip；新7690文件/134组件Windows包内实际SDK/CLI/SQLite/两PDF/双族loopback4请求/独立读回/缓存与人工来源保护/payload hash、13比较通过，原所有失败/mock/观察与注入证据分开，不相加覆盖。正式当前回归无私有loader/hook/filter或预热加时，不以新未变功能成功解释历史OS/N01根因或冷启动承诺。

本次只用户授权本地修复/回归，原真实Key/API窗口已关，新源不能改旧报告hash或套旧实测。当前真实评测仍需一次新直接授权，独审仍待用户新会话Astra；轮次blocked/实现review，最终声明实跑见B09§10，不能自批passed/Gate/下一轮。平台/干净VM/签名/Actions到期仍ADR003→002，不因本条提前索资源或豁免当前独审/安全。

### B09新授权真实复测首错停止（§11，覆盖先前待授权表述）

用户新直接“授权复测”，新窗口2026-11-07T05:01:30.628Z～05:31:30.628Z，当前2030623b…/223/1645/133+receipt134与原两份MIT自造数据集、原8请求/2048 output/65536 tokens/估算$0.10/60秒约束；纯10747项封存核验零漂移后，原live配置注册1/0/1/0skip、恰好一次collector。首份PDF子进程175.7037ms正常close（原5秒未放宽），已落1Paper/1Parse/7证据；随后B09_EVAL_RECEIPT_REQUIRED停止，cases0/操作17620ms。只读原库前后hash相同/integrityok/FK0，1partial Run/7cards/7AI revisions记录MODEL_OUTPUT_LIMIT；worker该码含响应字节512KiB、输出计数、stopReason length多分支，当前无回执/事件，不能指认哪支或说2048必已耗尽。

原报告totalsKnown=false、requests/tokens/costUsd全null，未知不充0，不宣称账户实际费用/调用次数或DeepSeek科学质量已验证；原Key按约保留、不删除。窗口与余量在首错立即关闭，无第二collector/重读Key/API，旧B08/B09预算不复用。只读准入exit2 B09_EVAL_REPORT_INVALID，不改失败报告/Hash。I02本次缺授权输入已解决但评测未通过，当前B09-L03_REAL_EVAL_RECEIPT_REQUIRED_UNCERTAIN_USAGE；旧L01原失败/历史OS/N01触发未证明保留，本次PDF通过不等于整个真实评测passed。

本次只7元数据、源码/测试/锁/依赖/实际构建不改，旧1444全源/当前包/13按原字节继承不冒新执行；三入口本段写入后冻结，受影响声明实跑及完整失败证据以B09§11/status及artifacts/B09/current-retest-work.json为准。B09仍blocked/implementationreview/pending独审/allCurrentRequiredPassed=false，不自动新模型/Agent/Key或API重试、源修复/Git/Gate/B10/Flutter/CI/Release。后续定位/修改须对应用户指示与失败先行、当前回归及独审，真实再试另需新授权。

### B09§12：已定位累计SSE字节越界并完成本地修复候选，非真实复验/Gate通过

用户“授权你重复测试到定位错误原因，然后进行修复”，本次沿原累计8请求/65536tokens/配置估算$0.10、每次2048输出/60秒，准备后仅新开08:05:40.812Z～08:35:40.812Z单窗口，旧已关预算不重用。先2844项封存零漂移、保存275public/134build。诊断补三类有限enum/数值/请求参数摘要，不含正文/Key/原错误/路径；host只在真实worker关闭后携带，不变成successful receipt或迁移库内容；凭据层原重封装会丢该元数据，已验证后保持脱敏的有限投影，collector在finally保存attempt-diagnostics.json。

一次真实诊断source6790dde4…，具体boundary=response_bytes、累计524826>524288字节/2个HTTP与模型stream，thinking6817字符/text0/toolargs302，请求max_tokens2048/thinking absent。这是累计SSE响应（含帧元数据），不是PDF大小、IPC帧或已证实Token2048超限；6817字符也不等于token数。SDK model.reasoningfalse/thinkingLeveloff未显式序列化DeepSeek关闭参数，公开官方文档检索说明Flash/Pro默认thinking开/支持thinking.type disabled；直接拉取受198.18.0.185 fake-IP阻断，未绕过SSRF/TLS/代理或改allowlist。

最小修复通过SDK受支持onPayload挂钩，将已审计off意图仅对精确HTTPS api.deepseek.com根/v1、已选Flash/Pro、OpenAI-completions序列化thinking:{type:disabled}，先保留原有callback；不猜opaque provider id、不换model/endpoint、不扩RPC配置/工具/权限，不对其他域名/端口/模型/AnthropicAPI擅加参数。保留512KiB累计流/2048输出/5秒预检/15秒SDK及原费用、隔离、截止；不是提高上限掩盖失败，不保证任意论文永不触限。

诊断有效SSE RED23/15/8（早期comment-only fixture一次超时单列不充RED）、最终诊断26/26；策略RED13/7/6（含实际SDK mock默认thinking流触原512KiB）、最小off后相关193/193/5文件及当前完整**1483/1483、60文件0skip**。当前cc89b3edc851f0a94ba9d40aaffd48315705629e435eb283d7159283da5f7768/225源/1645编译/133输出+receipt134，新Windows后台包7690文件/134组件内24.22.2/SQLite3.53.4、两PDF/双协议loopback4请求/16方法/缓存/人工来源保护/独立读回/payloadhash及13比较通过。不是修复后DeepSeek/干净OS/Flutter/三端原生或发行实测。

中间full1470/1469/1的原无请求bootstrap15秒失败保留，原bootstrap及验收源码/限额均未改；当前新源全源该case恢复通过不证明历史N01启动根因已修复，也未重跑同源直到GREEN。byte私有父观察/内存marker探针一次1.53秒、reader.cancel6ms完成，不是正式验收或历史超时根因证明；另JSDoc错附、boolean推断与断言null-safe的失败日志及可用中间源码保留，非业务RED。

真实诊断触限前缺完整usage，原失败report仍requests/tokens/cost null；只新attempt观测到2发起请求，不回填§11或宣称实际账单。已按承诺保守**全额预留剩余8/65536/$0.10并停止本轮全部真实API/Key**，这不是“实际消耗了8次/65536/$0.10”，未发第2真实collector；后续仅离线修复/回归，既有Key不删。修复后新源真实复验未执行，须新明确预算/授权，不能借原余额/approvedJSON/未到期时间继续收费。旧全部失败/中间源/统计保留，code/工具/契约改变不能继承旧新包或旧完整测试作当前通过。当前仅本地候选，B09仍review/blocked/pending独审/allCurrentRequiredPassed=false；最新声明真实回归及交接见B09§12/status和artifacts/B09/current-output-limit-work.json，不自批Gates/Agent/model/Git/下一轮/Flutter/CI/Release。

### B09 R1整改交接（§13，待独立复核，E01仍blocked）

用户指定B09审查整改/继续执行后，先ADR003→002，核对R1原文sha3702c811…、HEAD41932363…/HEAD diff c5a6f72f…/cc89源/receipt ad7c83…及附录75文件hash全部匹配；复核原10721项封存10718项零漂移，用户key.ps1及两历史副本3项不另hash/复制。R1不是passed，而是changes_requested/3P2+needs_evidence，原审查24146字节不修改，身份沿00人工边界不另索认证/不自动切模型或Agent。

3项均采纳并以真实业务RED证明：R1-01完整授权config绑定，receipt按validateModelConfig后JSON.stringify哈希、持久result.modelRef按相同normalized config的analysisCanonical哈希，不能互换；全文件unit证据覆盖baseUrl、contextWindow、allowInsecureLocal及四项pricing逐字段错配/缺失/交换/规范化对照，源构建provenance为明确单元stub，不认证实际执行或授予API权限。R1-02全程operationsEndedAt不再取成功case末尾，在abort与受管model/library关闭后独立记录，纯本地hash之后记endedAt；直接执行可信生产finally代码块，首成功/次失败、取消、过期、无成功/全成功及关闭/封存延迟均用无network时钟fake。R1-03截止等号拒绝统一>=，-1ms有效/等号与+1ms拒绝，仍允许纯本地endedAt晚于授权截止。

相关两文件58/34/24 RED（01=18、02=5、03=1），最小修复后58/58；唯一类型问题是测试cases[0]严格空检查，失败日志/原测试保留，未改业务预期。当前cd5f1d90c8facd39125109576d3dded420d2a06a6ffa9454da88665d36a08c44/227源/1645编译/133输出+receipt134，完整1513/1513/61文件0skip，原1483出现保留、新30而不与重复执行相加。新Windows后台7690文件/134组件，真实包内24.22.2/SQLite3.53.4、两PDF/两族loopback4请求/16方法/缓存/人工保护/独立读回/payloadhash及13比较通过；不是DeepSeek真复验/clean VM/其他平台native/科学质量/发行批准。

本次仅B09评测工具/映射与对应offline测试/必要元数据，不改原SDK bootstrap/验收/产品模型选择/SQL/依赖锁/安全或截止预算；无真实Key/供应商/API、无环境或缓存配置/安装变更。三入口冻结后当前声明回归与新指纹以B09§13/status/artifacts/B09/current-r1-work.json为准。独审R1只覆盖旧cc89，修复新源未获独立通过，3P2状态只写本地已修复待复审，不自批关闭。E01新源成功真实报告仍缺，旧未知用量保守预留/关闭的预算、Key或approvedJSON不复用；新真复验需独立新直接授权。B09 implementationreview/roundblocked/pendingIndependentReview/allCurrentRequiredPassedfalse，不自动Agent/model/Git/下一轮/Flutter/Gates/CI/Release，交用户新建/恢复合适独立会话复核。平台仍ADR003→002到期，不提前索VM/签名/三端发行产物，不放宽当前必测。

### B09 R2当前源单次真实复验停止（§14：代码三P2关闭，E01仍缺）

已只读核验独立R2在cd5f1d90…精确目标关闭R1-01～03，无新增重要代码问题；R1历史保留，完整report sha2e3373d2…/38014字节。此次用户新直接确认8请求/2048输出/65536token/估算$0.10/操作60秒/30分钟，同两份自造MIT PDF、既有DeepSeek Flash完整配置、指定system条目可用性探针与只读/保留Key。新窗口2026-11-07T14:46:47.505Z～2026-11-07T15:16:47.505Z，不是旧approvedJSON或余额续用。纯核验源/receipt/旧10625封存仅R2追加一项预期变更/Node1c3313…、280公共279hash及134build备份；不另读/hash/copy用户key.ps1，不预热引擎/SDK/Key/网络，也不声称冷启动或控制OS缓存。

只执行一次原显式B09 live1/0/1/0skip、exit1/32812ms；报告全程2026-11-07T14:49:14.469Z～2026-11-07T14:49:27.155Z=12686ms，停止点在受管关闭之后、本地endedAt更晚。会议PDF预检217.364ms/code0，实际解析及系统Key/供应商路径已到达，但0成功case，outer B09_EVAL_RECEIPT_REQUIRED。安全diagnostic确定MODEL_OUTPUT_LIMIT/response_bytes524981>524288，HTTP/stream发起观察1次、request max_tokens2048/thinkingdisabled，已观察思考0/文本0/工具参数4869字符、workerExitedtrue。因此禁思考序列化在本请求已生效，仍在工具参数流被原512KiB截断；不据字符推token耗尽、不推完整SSE分块/封装占比或账单，也不把此前未知分支改写成本次。

完整usage仍null，按约定对本次整8/65536/估算$0.10保守预留并STOP，预留不是消费/额外8次/实际账单；全部新权限及名义余量在首次失败关闭，无第二次collector/模型/系统Key操作，Key不删除。之后只读准入exit2 B09_EVAL_REPORT_INVALID；仅自有库readOnly/allowExtensionfalse核对：1Paper/1Document/1Parse/7Evidence/1partialRun/7Section/Card/AIRevision/2completedJob，partial failureCodes MODEL_OUTPUT_LIMIT，integrityok/FK0/hash前后相同；非成功科学分析/有效财务receipt，不计B02凭据删除验收。

本轮仅该实测及7元数据收束/必要声明回归，代码/测试/依赖/构建不改，无新业务RED/用例；当前cd5/227源/1645编译/133输出+receipt134、完整1513/61文件与R1实际包/13比较只按原字节精确继承，不冒新执行。3入口先冻结，随后原npm/Harness当前六叶与最终末4不入映射证明详B09§14/status/artifacts/B09/current-r2-live-work.json；当前失败报告不重标通过，整轮review/blocked/allCurrentRequiredPassedfalse。R2三P2可据有效独审关闭，但E01/L03仍开放、新L04非思考工具SSE上限阻断，下一步#83仅本地确认修复边界，不扩大512KiB/2048/5s/15s/绝对截止或安全，也不自动修代码/继续收费。以后若源码改动，先真RED/最小实现/当前回归和新独审；下一次真实操作须新直接授权，旧grant/保留Key不复用。历史N01/PDF/SDK触发因素仍未证明，归档任务不重开为当前新Gate。

ADR003→002、其他轮次/平台/Gates保持：当前Windows真实包/适用凭据要求保留，clean/no-Node与小范围分发/签名/Actions在V01/V02到期，macOS/Debian原生deferred_by_user不是passed；不另索当前延期资源、不自动Agent/model/Git/下一轮/Flutter/CI/Release。R2代码关闭不是整轮passed或Gate批准。

### B09 Harness v2紧凑输出候选缓解（§16：本地已实施，待新源独审/真实证据）

用户在离线边界之后明确继续实施：先公开13条测试形成13/3/10真实业务RED（缺受信紧凑指令、版本/包严格门禁、实际资源cache身份/SDK发送），后最小更改overview/detail受审计提示词+manifest harnessVersion b09-analysis-2+host/package两个精确版本guard，新增compact-harness.test并纳入映射。要求minified JSON、只去JSON字符串外无意义空白，保留内部原文字面空白、全部请求分区/分类/字段/证据/数字/单位/条件，不截证据省字节。schema/身份/工具/持久化/授权/SDK/原512KiB/2048/5s/15s不改；仅版本guard 1→2仍严格拒绝旧/篡改，不能通过宽容版本混用资产。manifest资源SHA分别d23911e1…/d744f460…，整体hash变更进cache key，旧v1记录可读但不当新v2缓存复用。

当前源 **5001c31bf9c3f84a22ade87f552609d02b8d9e0fe7c7fdafc5338d3fa519e658**/228源/1645编译/133输出+receipt134；目标255/255、完整1526/1526/62文件/0skip通过，原1513具名出现保留、新13，不叠加重复执行当unique覆盖。新Windows包7690文件/134组件、包内Harness2/Node24.22.2/SQLite3.53.4、两自造PDF/两协议loopback4请求/4CLI16方法/缓存人工来源保护/独立读回/payload及新13比较实际通过。不是clean VM/其他平台native/真实DeepSeek/系统Key/科学支持/发行批准。

实际SDK新增测试只证明受信新指令送进请求、max_tokens2048/thinkingdisabled及无Key进body；fake回复固定不看提示词、toolCalls0且明确不是submit/product成功，不制造“模型见提示就服从”的mock。schema/原文内空白保持/资源篡改拒绝及旧版拒绝覆盖，cache真实harnessHash对比旧20ae9d33…而非只加salt。此前私有字节机制/极细SSE应拒证据原样保留，不把它们改成v2线上GREEN。

这是候选缓解实施，不是线上精确空白/分块根因证明，也不能保证任意模型序列化或极细SSE fits512KiB；不重新解释§14的实际524981/4869字符、unknown usage或失败报告。旧R2只独审cd5，三P2历史关闭保留但不覆盖修改后新源，pendingCodeReview=true；新源E01真实成功仍缺/L04不自闭，所有旧真实grant/名义余额已关，本阶段0真实供应商/系统Key/外部网络、不删除Key。不以旧approvedJSON/新本地Green续权。后续须用户合适独立会话复核当前指纹；若再真实验证，需另取最终源/数据/config/外发内容/system只读探针/请求token估算费/绝对窗口新直接授权。

3入口冻结后原npm/Harness当前6叶及末4不入映射证明以B09§16/status/artifacts/B09/current-compact-output-work.json为准，缺新源真实报告仍post2 REQUIRED，不用cd5旧failed报告冒当前。保持implementationreview/roundblocked/allCurrentRequiredPassedfalse，版本升级不动已批准设计/SQL/依赖/License/产品模型端点选择，不自动Agent/model/Git/下一轮/Flutter/Gate/CI/Release。ADR003→002平台/发行到期与科学质量B13仍原样，不提前索VM/签名/两端资源，不以构建冒实测。

### B09最小失效即停整改候选（§20：当前新源待独审/真实成功证据）

用户明确要求最小修复；先公开failfast.test.ts形成 **28总/12过/16真实业务失败/0skip**，再只改pi-adapter.ts两处生产控制：active按原授权/取消/截止优先级后拒绝sticky工具失败，阻止下一stream/payload/fetch/gateway外发；每个SDK done遇length即按既有MODEL_OUTPUT_LIMIT/finish_length净化诊断拒绝，早于SDK工具调度，不再只看最后assistant。成功工具后的正常完成轮仍允许。无新协议/诊断字段或rawerror/body日志，无vendor/依赖/schema/SQL/提示词/Harness2/模型端点价格/原512KiB累计响应/2048每响应/SDK15秒/PDF5秒/live60秒变化。旧真实首工具错误参数或token耗尽仍未知；假length/usage不能作真实耗尽或账单。若将来授权实测确认实际输出token边界，先向用户申请提高限额，当前绝不自动升限或开新Key/API窗口。

当前 **5e516405ff5a7be07793fcbd08856d80d7878afbc360239d95b6386e49cb0f2c**/229源/1645编译/133输出+receipt134（828ac1fb…），公开28/28、B09目标283/283、完整1554/1554/63文件/0skip通过，具名出现多重集保留旧1526+新增28；3fa88…是mapping格式化前中间构建，不重标为最终。新7690文件/134组件Windows包在中文空格/&路径实际包内24.22.2/SQLite3.53.4，两PDF/双协议loopback4请求/4CLI16方法/缓存人工来源保护/独立读回/payload及新parser13通过；另包内真实ModelService受管worker双协议×首length/工具schema错4本地控制均仅1loopback请求/无成功提交/服务和库关闭，两length有workerExited真字段，工具错不暴露该字段不伪真。前私有Native数值fixture误用10.5mV而会议PDF实际2.0s已保留失败并按原annotation纠正，不充业务RED。以上都是本地合成/受控回环，不是真实DeepSeek/系统凭据/科学支持或冷启动稳定保证。

新公共测试已纳入B09必测及各implemented sourceFiles；本次三入口声明写入后冻结，再用原npm/Harness跑确切6叶并由最终B09§20/status/当前证据记录执行结果，末四非映射文档不重复入债。旧R3仅接受5001，不能覆盖当前新修复源；L05只是本地整改候选，须新独审后独立关闭，E01/L03/I03/L04不自闭，implementationreview/roundblocked/allCurrentRequiredPassedfalse/pendingCodeReviewtrue。所有旧grant/名义余量/unknown账本保持关闭，当前0外部供应商/0systemKey，不自动收费重试/升2048、Agent/model/Git/下一轮/Flutter/Gate/Actions/Release；ADR003→002/其他轮次及B13人工质量原样。详B09§20/status/artifacts/B09/current-failfast-fix-work.json。

### B09§24：最小安全阶段诊断候选（本地实现，待当前回归与新源独审）

用户确认继续本地最小补强，不授权system Key/probe/真实provider、限额提高或新Agent/模型/轮次/Git/Gate。新增opt-in的host/worker阶段旁路：固定enum/单独origin的单调相对ms/有界requestIndex，以及host实际child.close的code/受限signal；每origin最多64、末位trace-truncated，严格plain/data字段校验/克隆冻结/拒绝getter-prototype-extra。worker阶段SDK/session/payload/实际fetch调用/headers/firstbyte/工具/settled、原relative/absolute/cancel/abort，以及host spawn/boot/run、原watchdog/abort/close均只留非内容元数据。不得将fetch调用当作服务端已收到/账单，或跨origin直接相减为统一单调时间。

仅direct ModelService/runModelSession显式onDiagnostic时启用；新增受控私有worker phase消息有独立64条校验/顺序界限，不消耗原1024 ordinary消息额度，非法诊断丢弃、不改变业务成功/失败或取消/first-error。sync throw/async rejection sink均隔离不await；不改变ModelBoundaryError/receipt/NormalizedModelEvent/产品IPC1/schema/SQL/cache/prompt或自动模型重试。host只读实际close新增阶段证据，不把旧workerExitedfalse回填true。collector在原分析wrapper finally保存有界phase-diagnostics.json，失败可附phases；旧2参数failure recorder形状保留、完整usage仍另需成功收据。

原SDK15s仍从runtime/session准备前开始，父watchdog仍15k+input limit、原PDF5s/128MiB/stdout64KiB/stderr16KiB/native3s/累计SSE512KiB/每响应2048/整体60s不改，sticky toolFailed/per-response length/cancel/deadline优先级保留。公开测试先真实RED，另对enum coercion/末位截断/recorder数组getter失败先行；初始立即SSE可快于1ms的fixture误判已单列纠正保留，不充业务RED。当前精确RED/GREEN/新源/完整与声明回归/实际包及受管phase控制以B09§24/status/artifacts/B09/current-phase-diagnostics-work.json最终证据为准，脚本/说明不自批通过。

新源改变后原R4仅保留5e516…历史控制流限定接受/L05历史关闭，不能冒覆盖新增诊断；当前pendingCodeReview/证据仍待独立确认。旧真实§22 MODEL_TIMEOUT原件/unknown账/整份保守预留非消费/关闭grant与Key保留不变，§23三个不同停顿同投影仍说明旧唯一子阶段不可恢复，新诊断不回填旧阶段、不证明2048耗尽或旧根因修复。没有当前成功真实评测仍review/blocked，不自动paid重试/Agent/model/Git/后轮/Flutter/CI/Actions/Release/Gate approved；适用平台/系统凭据/ADR003→002及B13边界不变。

### B09§26：SDK隔离失败现场与bootstrap阶段补强候选

用户确认继续本地处理§25/#92，仅诊断代码/TDD/当前验证，不授权provider/SystemKey/probe/加时/改loader/新Agent模型或后轮/Git/Gate。原SDK隔离15秒/空stdin/隔离env/全部原assert/20秒test wrapper不变。bootstrap新增可选安全phase回调，原公开SDK import/ModelRuntime/Session选项/禁网络空凭据/禁资源与dispose路径不改；CLI仅固定 **--diagnostics** 打开stderr的POV_SDK_PHASE固定schema记录，默认stdout两行与stderr行为保留。阶段覆盖SDKimport、runtime/session、summary、stdin/shutdown、dispose、main-complete；复用原每origin单调ms/64上限/严格规范/末位截断/sink隔离，不含Key/正文/URL/path/rawerror，main-complete不是进程退出凭证。

控制端诊断入口（仍需先build，使用核验后的包内Node而非让目标装Node）： **<包内Node> services/agent-worker/dist/bootstrap.js --diagnostics**；只用于原no-request PoC，stdin仍必须空，不能用于模型/系统Key。命令实现和原native test的实际当前执行结果见B09§26/status/新artifacts/B09/current-sdk-evidence-fix-work.json，不把示例当执行成功。

原SDK必测现在显式传固定诊断flag（新增元数据参数，不假称旧命令字节完全相同），native timeout15000/SIGKILL/shellfalse/env/原全部成功和安全断言保留，另外要求有效phase末位main-complete。纯tools/sdk-isolation-diagnostics.mjs在任何原native断言前捕获有限errorCode/errno/status/signal/耗时、stdout-stderr长度与全量或明确64KiB前缀SHA/固定生命周期/64phase，不记录error message/stack/argv/cwd或raw输出；自身data descriptor不触getter，未知值真实null/other，hash不是认证/消费凭证。当前case每次尽力写自有 **artifacts/B09/sdk-isolation-native/** 随机JSON并在日志/原expect消息保留有界快照，写文件失败不替换原结果/放行。

新34个公共控制先34/1/33真实业务RED→34/34（bootstrap单元使用明确fakeSDK、native结果为合成，不充实际token或环境RED）；B09映射显式加入新测试及原SDK隔离用例，不能用315目标绕过旧缺口。不预热/睡眠/清cache/抬15s，旧1586/1585/1失败与12.153秒私有正常probe都保留、不据新diagnostics回填原阶段/ETIMEDOUT。当前最终新源/build/完整及六叶/实际包与独审结果以§26/status为准，未执行不自批GREEN，旧a524/R4/旧包/旧decl不能覆盖新源。旧grant/unknown账/保留Key不续权，SDK输出阶段不恢复原真实MODEL_TIMEOUT根因，不自动provider/Agent/model/Git/后轮Flutter/Release/Gate，ADR003→002/B13与各到期平台/凭据边界不变。

### B09§27：R5同步诊断重入的派发边界最小整改候选

本次用户明确指定B09修复流程。最新R5报告90350字节/ede62319…及HEAD41932363…/完整binarydiff1052844/e26b9…、dc559/232source/1645compiler/133outputs+receipt134精确吻合；采纳唯一新增P2 **B09-R5-01**，原R1～R4/L05历史限定关闭保留。同步sink异常隔离不等于隔离同步取消/关闭/耗时，原1620 GREEN未覆盖最后活动性检查与派发之间的回调重入。先实际公开 **26/14/12业务RED/0skip/0setup errors**，再只改两处生产边界并26/26：Host在worker-boot观察返回后、携Key run发送与run-sent记录前复查既有failure/allowed；worker在原active之后直接调用originalFetch取得原promise，随后才发fetch-start观察并await同一promise，不让外部同步sink位于最后检查与实际调用之间。

fetch-start是已实际调用并正常返回promise的正向见证，不是服务端收到/账单/response；若原fetch同步抛错则可无该阶段，缺阶段不证明0次调用。回调内取消/跨截止发生在该正向见证之后时，可有此前已经合规启动的1次，但禁止在失活之后新增派发；payload-ready取消/到达或越过截止控制要求实际fetch0次。Host6种取消/关闭/截止等号/超过/首child错误/截止+取消均断言0run/无run-sent/无成功receipt及原优先级；开启/关闭/throw/reject与正常成功/entry已失活/首错对照明确。都是controlled child+memory fakeKey/实际锁定SDK+fake fetch+受控Date.now，无睡眠或真实供应商/系统凭据，合成错误不是历史超时根因。

不改phase enum/schema/receipt/产品IPC1/SQL/Harness2缓存/提示词/依赖及公开或已发布SDK加载路径；原SDK相对15000从准备前计时、父15k+input/PDF5s/128MiB/输出64KiB+16KiB/native3s/SSE512KiB/每响应2048/operations60s/取消和first-error保留。新测试纳入B09确切必测和implemented来源声明，三入口此段先写冻结再实际当前build/目标/完整/新包/六叶，最终新源/实际数以B09§27/status/artifacts/B09/current-r5-dispatch-fix-work.json为准；不沿旧1620/350/975与旧包证明变更后通过。R5-01仅本地implemented_pending_independent_review，交用户新建/恢复合适独立上下文复核当前新指纹，不自批关闭/冒称精确模型身份，不自动Agent/切提供商。

E01/L03/I03/L04/L06当前成功真实证据仍缺，旧真实MODEL_TIMEOUT/SSE/1586旧SDK失败/unknown usage/整份保守预留非账单/closedgrant与保留Key原件不改、不回填根因/阶段。当前仅离线实现验证，不授probe/read/delete/模型请求或旧预算续用；有代码修改仍review/blocked/allCurrentRequiredPassedfalse，独审+全部当前必测齐备无阻断才能轮次passed，Gate仍另需用户批准。ADR003→002保持：实际开发机包可用，但包内runtime/适用真实凭据跨进程读及仅自建清理另授权；两端同源代码独审必需/native延期非passed，clean/noNode独立VM/小范围分发与签名/三端Actions产物V01V02到期。无Git/下轮B10/Flutter/CI/Actions/Release/Gate批准。

## B09-FIX-1：用户批准D1有界响应政策（2026-11-09）

当前新增[ADR011](011-bounded-sse-response-policy.md)明确取代上述实现历史中的512KiB**当前生产**累计响应边界；历史原件/旧政策失败不回写。本次D1整组批准为2MiB接收体＋64KiB帧/8192全部帧＋64KiB参数增量＋text/thinking各32KiB，完成时24576提交/schema、2048输出和SDK15s/PDF5s等不变。内置`pov-sse-budget-2`常量全量进入cacheKey；不改Harness2资源、模型配置/receipt或产品IPC1/SQL，不把旧cache伪作新执行。

源/测试/构建变化必须新绑定和独审；当前实施、失败及恢复和T06进度见[B09-FIX-1§7](../harness/rounds/B09-FIX-1.md)。批准D1不是批准D2/provider/system Key或Gate；历史启动根因仍未知，原15秒必测失败仍先恢复阻断，不能按旧Green放行。ADR003→002保持。

## B09-FIX-1 R1整改候选（2026-11-09）

新独立R1在402f源确认两项P2：[审查](../harness/reviews/B09-FIX-1.md)、[整改与当前证据§8](../harness/rounds/B09-FIX-1.md)。本地先RED后补接收终态/首错跨SDK短路控制和初始签名/隐藏思考计量；具体机制见ADR011追加节。既有D1阈值/cache政策身份不变，这是执行既定政策的漏洞修正，不是新预算、协议、模型/Key权限、SQL或Harness2提示变更。原报告/未知用量/关闭授权保留，修复新源须当前回归/新包/声明和独立复审；D2及完整真实两case仍单独到期，不自批Gate。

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


## B09-FIX-1 §20增量决定：对齐实际SDK API分发，不扩大时限

用户在§19提供同步文件打开主耗时的限定诊断与明确提案后回复“批准”。批准对象仅本地bootstrap加载入口及受管失败旁证，不是当前轮次/模型/凭据/Gate/发行批准。

- `bootstrap.ts`与既有产品`pi-adapter.ts`统一使用锁定SDK1.4.0包内已发布`dist/bundle/index.js` API镜像。使用常量包名resolve后固定`./bundle/index.js`，严格VERSION1.4.0，任何加载/版本问题fail-closed，不fallback公共根、CLI/RPC或任意发现。不是新增公共package export；未来SDK升级必须重新验证这项内部布局及许可/包绑定。
- 明确改变旧“执行SDK公共根入口”的验收覆盖，不改其余native目标。原SDK15000ms、20秒test wrapper、SIGKILL、空stdin、隔离env、空只读凭据/内存会话、无工具/资源发现/网络、dispose及实际退出断言保留。旧公开入口失败原件不删除，也不称其或底层OS根因被新入口修复；未证明冷启动稳定。
- 原native SDK测试文件不改；纯单元fake重绑新分发并保留原34控制，新增入口/版本/拒绝fallback/安全断言检查。31新增公开控制先RED28，再最小GREEN；unit fake不是实际包/SDK通过证据。
- 原受管10秒负例保留全部断言，仅在第一断言前记录现有opt-in phase与净化失败/fixture请求计数。测试侧最多128条、原每origin64约束不动；拒绝getter/proxy/额外内容，真实close与error.workerExited缺失分列。尽力写自有artifact及日志；文件IO失败不能替换原错误或放行。不新增模型外发、工具、重试、产品IPC字段或金融receipt。
- B02/B09新增SDK控制，B09新增旁证控制；三新测试/辅助源纳入九叶声明，既有check/post/gate/时限不删减。必须重绑当前源/构建/包、原生实际路径及全部适用声明；旧正向、私有观察或封存哈希不是新源验收。当前结果与待独审、真实双case缺口见[修复轮§20](../harness/rounds/B09-FIX-1.md)。

产品adapter/SDK版本/依赖、Harness3、schema/SQL、D1字节政策、2048输出、上下文及其他预算/截止/取消/安全断言不改。旧真实授权与余额全部关闭，Key保留不续权，独立审查须未参与实施；ADR003→002及B13/后轮/Gate边界不变。


## B09-FIX-1 §23：会话与case45秒的条件性政策（2026-11-11）

用户2026-11-11明确要求“把超时时间提高到45秒，重试一次。若此次未超时，则将后续超时时限设为45秒”，并对会话/参数允许上限/分析case的最小联动回复“执行”。这是新的**条件性45秒试验与一次复测**，不是旧关窗grant或名义余量续用。模型会话默认及参数最高从15/30秒改为45秒；分析默认从40秒改为45秒，单模型grant从15秒改为至多45秒且仍取case剩余时间；collector单case从至多40秒改为至多45秒且仍受整次剩余时间约束。整次D2操作60秒、最多8请求/每响应2048输出/65536总token/配置估算USD0.10和最长30分钟新窗口不变，第二case可能先被整次期限截断。首错关闭全部权限与余量，不自动再试。

45秒仍从原runtime/session准备前计时，不移动计时起点、不重置修复attempt的case截止。取消、较早的绝对截止及等号拒绝、派发前复查、first-error、有限清理与原父watchdog公式（15000 + 该次模型限额）保持。较短显式请求期限仍有效。**无请求SDK native原15000ms/20秒wrapper、目录查询15000ms、受管10秒负例、PDF5000ms、系统凭据3000ms、live90秒wrapper均不随之抬高。** SDK1.4.0/bundle/VERSION/隔离、不发现资源/工具白名单、D1全部字节帧界、32768上下文、schema/SQL/候选真实性与数字规则、Harness3及依赖不改。只改运行截止，不改变已成功结果的内容契约，不为此盐化cache或删除旧Run。

先失败测试再最小实现/当前回归与新包，单次真实运行只用原注册collector、指定既有system条目只读/同namespace随机只读探针、原两MIT合成样本；不读Key脚本、不枚举/写/删Key。**只有实际模型会话已执行且此次没有相关超时，才满足保留后续45秒默认的条件；未执行或超时不能视作条件满足。** 非超时的候选/收据/比较失败仍是验收失败，不能由“未超时”改称passed。若需恢复，仅恢复本次候选增量并保留全部45秒原件，不做Git回滚或覆盖用户工作。

本次是用户定向的条件验证，不代表新源已获T07/T09独审，也不扩大原R4对a02f的代码接受；新期限代码与新证据仍交未参与实现的会话复审。历史13.798秒准备、旧SDK/OS原因未知和旧失败原件保留，不以加时或一次未超时证明根因修复/冷启动稳定。整轮/Gate保持按完整证据和独审另判，不自动Agent/切模型/Git/后轮/Flutter/发行；ADR003→002及B13不变。

实际RED/GREEN、当前指纹/包/声明、一次实测及条件保留结论统一见[修复轮§23](../harness/rounds/B09-FIX-1.md)/status；本文不预填执行成功。

## B09-FIX-1 §38：经明确批准的精确分类别名（2026-11-12，当前离线实现，待新源独审/实证）

用户对§37的唯一政策增量回复“实施吧”：只把`venueType`经原NFKC/trim/lowercase/ASCII空格短横线处理后的精确`conference_paper`键映为`conference`。不是恢复实测原标签或证明历史根因；不做子串、模糊、复数/前后缀或任意语义推断。原rawValue、其余30项映射、未知回退、其他维度、来源冲突/人工修订和证据绑定保持。旧针对该短语的负例按批准政策明确迁移，并以未批准的复数/其他未知控制继续保护拒绝。

共用字典同步Host、内联工具说明与非内容细因。天真加键的实际wire说明1567>1536已由公开测试（含两API的实际锁定SDK序列化）证明；仅无损精简三处说明至1536，不抬上限。保留reported非科学验证、元数据缺失不否定事实、D0非URL检测、not_reported须缺失声明引文、unknown/null、全部数字/原跨度/严格规范值语法和相等值、同block单条完整quote的单位/条件、raw原样、free-text及不得猜别名。实际candidateSchema摘要自然隔离旧缓存，不加盐、不删旧Run；持久化schema、IPC1、SQL、Harness3/prompts、预算、attempts和截止不改。

本次仅离线授权。真实模型/systemKey/probe/DOI/旧grant与余额均不续权；最新cc720真实失败和三份单项实证保原source/hash，不改旧report或九叶post2。新源须独立复核及按严格准入重新评估适用实证，当前仍review/blocked/needs_evidence。实际RED/GREEN、完整/包/声明验证及未满足项见[B09-FIX-1§38](../harness/rounds/B09-FIX-1.md)和status；不是真实同次双case/科学质量/平台发行或Gate通过，不自动Agent/Git/下一轮。

## B09-FIX-1 §41：评测允许一次有界语义修复与旁证隔离（2026-11-13）

用户2026-11-13对§40方案回复“进行实施”，只批准离线TDD/实现/回归：显式评测每case从1改为最多2次attempt，即至多一次宿主语义拒绝后的修复。沿用产品已存在的AnalysisOrchestrator/AnalysisBudget，不增加网络/工具错误的自动重试。只有完整settled且用量已知、费用cap存在时费用也已知、宿主拒绝并仍有共享余额时才可能再次调用；unknown用量、unsettled、工具/网络错误、取消、超时和耗尽仍停止。合法unknown可以被接受并保持partial，不新增completed-only门槛，不自动把非法not_reported改unknown，也不改原Host缺失声明/引文谓词、golden或提示词。

两attempt共享每case最多4、整次最多8请求，每响应2048输出、整次65536token/配置估算USD0.10、case16工具、case45秒/整次60秒和最早绝对截止；不续时或重置余额。SDK、父watchdog、PDF/凭据/测试期限与各次模型会话原D1字节/帧/工具参数界保持。允许两次会话不声称两会话合计仍只有一次会话的字节额度；次数由2硬封顶，原请求/token/tool/cost/time共享预算仍适用。maxAttempts沿原真实generation/cache身份处理，不盐化、不删除旧Run。

collector以受信递增1/2命名`cases/<case>/attempts/<n>/`，每次五份旁证仍用原exclusive wx保存，重置局部事件、三类候选观察、失败记录和phase序号起点；首批文件/全部原成功收据不覆盖、不合并两个worker的单调时间，不扩正文/candidate/Key捕获。case总phase捕获仍最多128，单origin仍64，截断在phase和失败旁证显式标记；关闭attempt后的迟到回调不再进入下一次。必需旁证写失败阻止该次成功继续，不能覆盖此前模型/活动性错误；原独立分类旁证写异常隔离保持。第三次在模型调用/文件写入前拒绝，原活动性检查优先。

本次不是新的真实API/system Key/probe/DOI授权。§39的57663源B02/B04/B08准入和B09失败原件保留；修改collector源后，严格路径A须对新源重新核对四项外证，不能贴旧hash或重开已关grant/余量。原候选/被拒引文未保存，仍不恢复唯一根因，不承诺真实模型修复必成功。新增公共测试和共享可信wrapper夹具纳入B09必测及九叶声明；三旧wrapper适配器迁到逐attempt路径并保旧行为断言。实际RED/GREEN、当前完整/包/声明结果见[B09-FIX-1§41](../harness/rounds/B09-FIX-1.md)和status，不以本文预填通过。独审须未参与实施/实测的会话；review/blocked/needs_evidence、ADR003→002/B13及Gate边界保持，不自动Agent/Git/后轮/Flutter/发行。


### B09-FIX-1：获批的显式条件参考表述（2026-11-14，离线实施）

用户在§46方案后明确“开始实施”，仅批准离线公共TDD/实现/验证。本次只扩展自造conference-review的人工参考：保留主condition `Condition R`，显式`conditionForms:["Condition R","under Condition R"]`；条件仍精确等于某个完整字串，rawText与unit继续逐字全等。缺省列表仍旧比较，Letter仍仅`after 2 h`；不删介词/标点、不trim/NFKC/大小写、substring或模型裁判，不把Host机械引文包含当科学等价。

这是golden接受契约的明确增量，不以“主值没改”冒称golden未变。数值参考及conditionForms侧仅plain/data descriptor快照、拒proxy/getter/稀疏/额外字段/非法原型，列表至多2、主值第一、不同非空白字符串、原schema Unicode字符界；比较先快照，后读结果，不改候选或保存条件。数据集升级`b09-synthetic-annotations-v2`，collector/正式准入保精确id、manifest/hash与两PDF门禁；两PDF按原生成器实际重写/检查且字节不变，原段落/主参考不变。旧v1报告、失败/unknown账/关闭grant保留，不能改hash重标。

原Host校验、提示/Harness3/工具schema/缓存/SQL/IPC1、SDK/依赖、预算/截止及只在Host语义拒绝后有界修复的机制均不改；annotation失配不触发第二请求。先公共失败再实现，首次测试默认forms数组共享的夹具错误单列保留；隔离夹具后生产入场字节133/71/62/0真实RED→最小实现133/133，都是离线/假模型，不是真实供应商或科学支持率。

新测试加入B09必测及九叶来源，另加两项版本拒绝控制和既有unitReport的dataset id政策迁移。两既有测试夹具将整份参考number直接spread入候选，新增参考字段被原Host正确拒绝；相关22个前置失败保留，只将夹具限定投影到原rawText/unit/condition，另显式断言conditionForms进入候选仍被拒绝，原业务断言/时限/门禁不删不放宽。当前完整/新包/正式叶/新来源与独审边界以[B09-FIX-1§47](../harness/rounds/B09-FIX-1.md)/status为准；旧97d00b的2640、三个实证和已审旧源不冒充新源通过。严格路径A须核对新source/dataset的四外证，新系统Key/probe/DOI/provider操作另需直接授权。本次0真实调用、旧权限/余额仍关，Key保留；不开Agent/切模型/Git/Gate/后轮/Flutter/发行，ADR003→002/B13保持。


### B09-FIX-1：失败修复的收据覆盖判定（2026-11-14，仅离线修复）

用户按本修复轮流程授权T01起离线处理。§48已证实Letter首Host条件拒绝后，唯一修复submit_analysis失败且没有完整receipt；旧collector只要已有收据非空就可清除uncertainAttempt，误把成功子集标成全量已知。本增量只要求同case每次实际wrapped调用均有返回收据，且全部settled、workerExited、usage和配置费用完整；否则沿原B09_EVAL_RECEIPT_REQUIRED/unknown路径，整账null，不补0、退款或恢复余额。次数仍最多2，不增加任何模型/网络重试。

在原active检查之后捕获返回的原收据，按原exclusive wx保存到`cases/<case>/attempts/<n>/model-receipt.json`，每attempt至多一份。它是返回收据快照，不单凭文件存在认证settled/完整财务或科学结论；无返回、截止前检查未通过时不造收据。原五旁证、首错、finally及可选分类保存异常隔离保持；新增收据写失败阻止该次成功继续，不覆盖此前错误。失败续次缺receipt时，先前已知收据仍可独立追溯，不合并worker时钟或捕获candidate/参数/正文/Key。

23项完整collector函数的可信AST控制（仅动态import和I/O/运行时/来源边界使用显式unit doubles）先有效23/3/20，再23/23；初次fixture export语法错单列，不充RED或真实SDK/凭据/账单。原wrapper夹具只增加新文件及完整首attempt保留预期；同源旧failfast首次15秒超时原件保留，唯一原配置无观察器复核28/28不证明历史根因修复。当前完整/新包/声明验证及新指纹以修复轮本次记录/status为准，不沿a8feaa旧2742或三份实证冒称新源通过。

Letter的原条件/工具参数未保存，不能据旁证恢复唯一原因；不改Host数字/引文条件、schema/golden、提示/Harness3、cache/SQL/IPC、SDK、D1/D3界或期限。本次无新真实Key/probe/供应商/DOI权限，旧窗口全部关闭。新源须按严格路径A核对四项适用外证并由未参与会话独审，仍review/blocked/needs_evidence；不自动Agent/Git/后轮/Gate/发行，ADR003→002/B13保持。
