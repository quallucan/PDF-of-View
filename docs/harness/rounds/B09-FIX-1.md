# B09-FIX-1 修复轮：任务与启动入口

> **2026-11-15行政关闭：B09-FIX-1已由用户决定终止，未通过验收；旧任务不再继续。未闭项移交B09-FIX-2，父B09仍blocked，旧权限不恢复。** 见[关闭审核](../reviews/B09-FIX-1-closeout.md)及[新轮任务](B09-FIX-2.md)。下文原“当前”均按历史源/时点阅读。


> 2026-11-14“处理B09”离线定位：原句即2.0 s under Condition R；Host两种完整字串均可满足引文一致性，原参考却只接受Condition R。私有47/47机制对照通过，未改代码/golden/提示、无SDK/DB/Key/公网。拟只为该参考显式登记Condition R与under Condition R，仍严格完整字串/数值/单位匹配；这是待明确批准的golden接受契约扩展，不是已批准或已实现。97d00b及B02/B04/B08准入保持，B09完整两case/独审仍缺，真实权限关闭。 以下旧“当前”按各自时点保留。

> 2026-11-14用户新授权单批复测：97d00b未改，B02同源证据保留且只读再准入0；B04四HTTP200/21330bytes、独立读回/准入0，B08双协议2/2/准入0。B09首case completed/attempt1 accepted，但条件字串under Condition R与golden Condition R不等，EXPECTED_REPORTED_NUMBER；数值2.0与单位s均匹配，Letter未到，未触发只针对Host拒绝的第二attempt。05:14:18.040277Z关闭全部权限/余量，总6模型请求/16076token/估算USD0.004536960，Key只读使用并保留。当前三外证齐、B09完整两case及新源独审仍缺，review/blocked。 以下旧“当前”按各自时点保留。

> 2026-11-14新直接授权批在97d00b当前源执行：B02真实system/跨进程读/仅自建清理及正式准入0；B04首DOI的Crossref agency请求HTTP429/HTTP_RATE_LIMITED，1请求1响应后停止，第二DOI与B08/B09未到。04:10:56.164720Z关闭全部权限/余量，模型请求/token/估算费0，指定模型Key未读且保留。当前源已准入B02，尚缺B04/B08/B09和独审，B09仍review/blocked；未改源码/公开测试/预算，旧失败与本地2640/九叶保原时点。 以下旧“当前”按各自时点保留。

> 用户确认内存问题已处理后已恢复原环境离线验证：R1模块63/63；首全源2640/2639/1暴露遗漏的旧maxAttempts=1断言，仅迁移至已批准的2次策略并保全部其余守卫。当前97d00b…/257源/1647编译/137输出+receipt138，目标97/97、完整2640/2640零跳过/套件失败；新Windows后台、本地CLI/独立读回、13解析及九叶本地2766/2421比较/273唯一输入通过。四外证post2与新源独审仍缺，B09继续review/blocked；不是历史根因、冷启动或Gate通过。 以下旧“当前”摘要按各自时点保留。

> 按“尝试继续执行”继续后，原环境R1模块与仅诊断进程TEMP/TMP对照仍各在600秒外层截断、无JSON/计数。私有探针观察到小文件I/O慢，但目录变化未证明恢复，底层原因未定；后续进程元数据查询也30秒超时。502f源码/测试/编译输出及273声明不改，继续blocked，暂停新测试/包/叶/真实调用，等待控制端验证条件稳定。 以下旧摘要按各自时点保留。

> 用户已批准并离线实施每case最多2 attempts及逐attempt旁证隔离；当前502f1bf7…/257源/1647编译/137输出+receipt138，46新增控制连同旧邻接351/351及build/types/format/有限扫描/repro通过。但原全源与仅加私有进度reporter的诊断各触600秒外层超时，均无JSON/完整计数；停止第三次与新包/parser13/九叶。真实失败未获新源复验，严格路径A四项外证及独审仍缺，B09继续review/blocked/needs_evidence。 以下旧摘要按各自时点保留。

> 2026-11-13 §40：用户要求处理B09失败；离线39项机制、3项已存解析证据及4项反事实collector检查通过，未改源或发真实请求。已存7块含四项metadata事实、无未报告措辞；Host拒绝方向正确，原候选/引文仍不可恢复。现有提示已区分unknown/not_reported，真实评测maxAttempts1未启用既有有限语义修复。拟1→2仅一次修复，须用户决定；不能只改数字，原wrapper第二次会wx碰撞并混淆阶段序号，必须按attempt隔离有界旁证。当前57663与三准入仍原绑定，B09两case/新源独审仍缺，review/blocked；旧权限关闭，不自动改策略或收费。 以下旧摘要按各自时点保留。

> 2026-11-13 §39：用户确认新四阶段真实验收，当前57663f28…不改源。B02新配套包system生命周期及准入0；B04两DOI4HTTP200/21330字节/独立读回与准入0；B08真实2/2及准入0。B09唯一live1/0/1/0，conference partial，Host ANALYSIS_NOT_REPORTED_UNSUPPORTED，metadata降unknown，Letter未到；分类细因/数字/词面诊断各0，不能把golden三缺项当三次归一化错误。本批6模型请求/16454token/估算USD0.00481146，02:53:54.684325Z首错关闭全批，Key保留。三份当前源实证补齐但完整B09两case与新源独审仍缺，仍review/blocked/needs_evidence。 以下旧摘要按各自时点保留。

> 2026-11-12 §38：用户“实施吧”批准精确venueType别名conference_paper→conference及原1536字节内无损说明压缩，已离线TDD实现。新57663f28…/255源/1647编译/137输出+receipt138；有效RED250/227/23、wire RED251/245/6，相关330/330、全源2594/2594零跳过；新Windows包内SDK/双PDF双协议4loopback/会议别名raw持久化/独立读回、13解析、九叶本地2720/2720通过。四项新源实证后置仍2；旧cc720三实证及R7不重标覆盖新源，未知真实原标签不据此自称已修复。本次0真实API/systemKey/probe、旧权限全部关闭；仍review/blocked，待新源实证及独立复核。以下旧摘要按各自时点保留。

> 2026-11-12 §37：继续离线处理完成30/30私有机制对照（非源码回归/真实模型）：公开合成PDF有conference paper，既有测试明确要求该raw→conference失败、raw→unknown通过；这是已审接受策略，不直接改断言放行。unknown会过宿主结构但仍不满足原golden；16字节安全投影仍被3种合成原值共享，不能认定实测原标签。拟仅增加venueType精确键conference_paper→conference，需用户明确批准；原文/未知严格回退/旧30映射/金标准/预算保持，天真加词条使说明1531→1567超过1536，须无损压缩并TDD。当前没有产品改动/外发/Key操作，cc720/R7和既有三实证仍适用，B09仍blocked。

> 2026-11-12 §36：用户新授权仅剩B04→B08→B09，B02同cc720已通过不重复。B04真实4HTTP200/21330字节、两DOI元数据/重开/独立读回与准入0；B08真实双协议2/2、准入0。B09唯一live1/0/1/0，首conference仍partial/分类校验失败，Letter未启动；新安全旁证为venueType[0]原标签映射unknown而提交conference（原值未保存，不按16码元/16字节猜别名）。本批6模型请求/16180token/估算USD0.00462756，完整收据settled/workerExited，14:27:58.874504Z首错关窗、Key保留。三份当前源实证已准入，但B09完整两case及最终独审仍缺，review/blocked/needs_evidence。

> 2026-11-12 §35：用户明确执行四阶段补证，当前cc720/R7及现行严格准入不改。B02当前配套包自身Node24.22.2/SQLite3.53.4、system自建跨进程读与清理、受管退出通过（14094ms），正式只读准入0（7013ms）。其后本会话汇总脚本误把带前后缀的CLI输出当纯JSON，发生JSONDecodeError；不是产品/验收器失败。已于13:45:48.134632Z首错关闭整个新窗，B04/B08/B09均未启动，模型Key未读、模型请求/token/费用0；B02系统凭据操作确已发生。仅重解析原输出并以8个私有控制核对，不重跑native/verifier，不续权。剩余三项须新授权，B02同源有效不重复；仍review/blocked/needs_evidence。

> 2026-11-12 §34：独立R7已在当前cc720a75…接受累计代码/本地证据并关闭B09-FIX-1-R6-01（仅缺deadline透传的代码范围），无新增P1/P2。采纳非阻断N01，五个当前字段及对应入口/任务说明已对齐cc720和最新6fe分类实测，旧值保存在before快照；不是自审关闭N01。当前仅六非声明元数据，254/1647/137+receipt138、270声明及原2522/1286/新包/九叶不改、不冒新执行。旧三实证获限定引用但不替代当前四post2，完整B09两case/T09仍缺，全部旧权限关闭，review/blocked/needs_evidence。

> 2026-11-12 §33：用户批准的非内容分类细因旁证已实现并完成本地验证。当前cc720a75…/254源/1647编译/137输出+receipt138；有效RED88→GREEN，完整2522/2522、B09本地1286/1286与九叶本地通过，新包SDK/双PDF双协议loopback及parser13通过。只新增collector固定enum/数字旁证，不改分类规则/提示词/金标准/预算/业务运行时；原标签与真实根因未恢复。6fe三份实证保留原目标，当前严格后置仍四项2，独审/完整B09真实两case仍缺；本次0真实provider/system Key，不重用关闭预算，不自批Gate。

> 2026-11-12 §32离线排查：15项纯机制+2项实际SDK/内存假传输控制通过，0联网/Key/真实模型/DB；确认venue标签raw/normalized不符合既有映射会拒掉整组模型分类，七种不同合成错配都能产生相同实测旁证，原标签对仍不能唯一恢复。两协议完整规则均入SDK请求schema（1531bytes），不是缺少规则，也不证明模型服从。未改产品/规则/预算/金标准；建议先补非内容的细因签名，原标签取证另需安全边界。6fe和B02/B04/B08实证保持，B09完整两case及独审仍缺，旧权限全关闭。

> 2026-11-12 §31：本次仅B08/B09新授权已结束。B08真实双协议2/2及当前准入0；B09首conference partial，ANALYSIS_CLASSIFICATION_INVALID→B09_EVAL_ANNOTATION_MISMATCH，Letter未启动。旁证只定位venueType第0个label的label_normalization，未保存原提交标签对，不能猜别名；journal来自预置publisher夹具，不是已接受模型分类。合计6请求/16023token/配置估算USD0.00455976已知，05:47:03.314438Z首错关窗、Key保留。当前B02/B04/B08证据已准入，仍缺B09完整成功两case及6fe独审；review/blocked。

> 2026-11-12 §30：新授权重试已补B02当前配套包/真实system合成凭据与B04两DOI元数据/独立读回，正式只读准入均0；当前外证仅余B08/B09。B08在JS前native134/CSPRNG退出，模型Key/调用0、B09未启动，04:13:16.125383Z首错闭窗。已离线A/B确认并更正本会话私有Python启动器漏SYSTEMROOT，不改产品或全局环境，也不解释历史SDK根因；未重试live。6fe/原2434与1198仅同字节继承，仍review/blocked，源与实证待合并独审。

> 2026-11-12 §29：用户改为先补验收再合并独审，并确认四项新额度；03:34:42.894210Z开窗，03:47:53.756019Z因本会话错误选择不含smoke入口的backend包而首错闭窗。Node在入口模块加载前报MODULE_NOT_FOUND，实际验收collector/系统凭据/公网/模型均0；不是产品业务RED。已离线生成并核验7699文件/134组件的正确backend-with-smoke配套包，尚未实测。当前6fe/既有2434与1198仅同字节继承，不新执行；四外证/新源独审仍缺，review/blocked。旧及本次窗口不自动重开。详修复轮§29。

> 2026-11-12 R6整改最终本地交接：独立R6在7a08限定关闭R5公开schema缺口并接受清理/IPC恢复证据，新增R6-01已最小透传连接Job绝对截止；新6fe98717…/252源/1647编译/137输出+receipt138，合法72/18/54 RED→72/72、相邻387/387、完整2434/2434（81文件0skip）、当前B09 1198/1198、新7694文件/134组件Windows包及九叶本地通过。另12原生worker公开JSONL截止控制4正8负/4本地请求/12关闭及独立读回。四真实外证post2、新源独审及完整同次两case/T09仍缺，全部真实权限关闭，保持review/blocked；历史OS/锁/SDK原因未知，不能用本地Green自闭R6-01。 详[修复轮§28](B09-FIX-1.md)。旧段落“当前”按各自时点保留。


> 2026-11-11 R5整改：独立R5在8938目标指出唯一P2 B09-FIX-1-R5-01（公开IPC旧预算门禁），本轮采纳；仅将commands/envelope两份schema同步至已批准D3字段/上限，保留严格校验、IPC1与连接Job原期限。42/19/23真实入口RED后，当前公共契约及实际JSONL/自有库/受控worker46/46；完整新源/包/声明与最终指纹以修复轮§26/status为准，旧2310/1038不覆盖新源。修复待独立复审、真实权限仍全部关闭，整轮review/blocked。

> 2026-11-11 §25最终本地交接：用户“实施D3”批准的离线实现及当前本地验证已完成，8938d2c4…/249源/1647编译/137输出+receipt138，完整2310/2310（78文件0skip）、当前B09 1038/1038、新7694文件/134组件Windows包及最终九叶本地检查通过。原SDK wrapper超时与B02清理EPERM及恢复证据保留，原因未证明；四外证post2、45秒与D3当前源码独审/真实同次两case及T09仍缺，全部真实权限关闭，整轮review/blocked。

> 2026-11-11 §25进行中：用户已明确“实施D3”；精确预算及本地实施批准，仍无真实Key/provider权限。核心/Host/Job截止联动与邻接1293/1293已执行，当前完整构建/新包/声明验证进行中；旧67f3证据不覆盖新源，整轮review/blocked且待独审。

> 2026-11-11 §24：按用户要求完成离线预算定位，双协议22组私有机制控制及配置/缓存/长文对照成立；确认累计保守预留不按完整usage结算、单grant4请求等可用性限制。真实旧失败具体分支/消费仍未知。D3宽松可调方案待精确政策确认，尚未改产品/预算；45秒保留、所有真实权限关闭，当前源仍67f3aedd…且待独审，整轮review/blocked。下文旧“当前/待指示”按原时点保留。

> 2026-11-11 §23最终：唯一45秒复测未超时，按用户条件保留模型会话/参数上限/分析case45秒，整次60秒不变；但conference触发MODEL_BUDGET_LIMIT、Letter未执行，完整用量未知。06:22:56.422Z已关窗，不追加调用或升预算。新源67f3aedd…本地2220/948及新包/九叶本地通过，新期限代码与失败证据仍待独审，整轮review/blocked。下文旧“当前”按各时点保留。

> 2026-11-11最新增量：用户已确认45秒最小联动与一次新条件复测，正在当前离线验证；尚未打开新窗口，Key/API0。原R4只覆盖a02f，新期限增量待独审，最新以§23/status为准。

> 2026-11-11 最新：用户新授权的唯一一次D2已失败并关窗；当前a02f在SDK运行时/会话准备阶段耗时13798ms，随后触发原15秒截止。R4代码/本地范围接受保留，T08仍blocked；不重试、不再操作Key/供应商。下文旧“当前/待授权”按各自时点保留，以本次§22/status为准。

- 创建日期：2026-11-09（GMT+8）。来源：用户要求依据问题报告创建修复计划/任务，并指定**GPT-6 Astra负责修复**。
- 当前：§34 **独立R7已接受cc720累计代码/本地证据并限定关闭R6-01；N01元数据已更正。** 完整真实两case/当前严格外证收束与最终T09仍缺，T07整体仍受T08约束；review/blocked。旧入口文字已保存在本次before快照，历史章节保留。
- 父轮B09：`implementation=review / status=blocked / independentReview=needs_evidence`，不因创建修复轮改变为passed。
- 执行模型：Orca/Pi中的ChatGPT订阅GPT-6 Astra；其他轮次模型分工不变。独立复审用未参与实现的独立Astra会话，禁止修复会话自审。
- [问题报告](B09-FIX-1-issues.md) · [实施计划](../../plans/2026-11-09-b09-fix-1.md) · [父轮当前§60](B09.md) · [父轮R5/R6](../reviews/B09.md) · [修复轮R7](../reviews/B09-FIX-1.md) · [状态](../status.json) · [模型绑定](../model-bindings.md)

## 1. 任务清单

机器可读位置为`status.json → rounds.B09.repairRound.tasks`。以下编号只属于修复工作包，不替代既有Harness正式B09叶。执行时每个任务更新状态、证据路径和阻塞原因；不以勾选代替测试或独立结论。

| ID | 任务 | 依赖 | 负责人 | 当前状态/验收 |
|---|---|---|---|---|
| T00 | 计划、任务、入口与状态校正 | 无 | 本次规划会话 | completed；只限文档准备，静态核验见工作台记录 |
| T01 | 入场基线/指纹/当前问题映射 | T00、用户启动 | GPT-6 Astra | completed；§34重新核对R7的HEAD/diff/13附录/254源/1647编译/137输出/270声明及旧10273非DB；无产品执行。 |
| T02 | PDF/SDK/timeout历史风险处置 | T01 | GPT-6 Astra | completed仅有界处置；R7保留R6/R5恢复证据限定接受，历史SDK/IPC/EPERM/OS根因未知，新适用必测失败仍阻断。 |
| T03 | SSE计量与离线复现、D1方案决策 | T01 | GPT-6 Astra | completed（决策交付）；原22机制控制支持D1提案；其后D1已批准，见§7 |
| T04 | 最小响应路径修复和安全负例 | T03；必要D1批准 | GPT-6 Astra | completed；当前cc720累计代码由独立R7限定接受，R6-01只在缺deadline透传的代码范围关闭，未扩大到完整实证。 |
| T05 | 失败attempt/收据/预算可追溯 | T01、T03；与T04协调 | GPT-6 Astra | completed本地；公共在当前2522内，原私有11及原生控制保留其6fe运行时范围、未重跑；旧unknown账不回填。 |
| T06 | 最终源完整回归、新Windows包及声明叶 | T02、T04、T05 | GPT-6 Astra | completed仅本地；C阶段2522/1286、新7694包/13及九叶原本地证据由R7接受；本次仅纯字节复核不重跑，四外证post2仍列。 |
| T07 | 独立代码复审/真实运行就绪检查 | T06、T08（用户§29改序） | 独立GPT-6 Astra会话 | pending整体任务；R7已接受当前cc720代码/本地证据并关闭R6-01，但按用户§29改序及R7.6不自动完成T08依赖/完整T07。 |
| T08 | 新授权一次两样本真实验收 | T06、新直接授权（用户§29改序） | GPT-6 Astra执行/用户授权 | blocked；最后实际仍L/6fe首conference分类失败、Letter未跑。R7允许三历史实证在未变运行时范围引用，不使当前四post2变0；任何新真实操作另授权。 |
| T09 | 独立证据复审与风险接受 | T02、T07、T08 | 独立GPT-6 Astra会话 | pending；R7本次不是最终证据验收；完整同次B09两case、当前正式外证收束及父B09-R5-01/E01仍缺。 |
| T10 | 最终收束与交接 | T09、当前必测适用 | GPT-6 Astra登记 | pending；达到完整关闭标准才passed，B10/Gate不自动启动 |

默认串行执行，同一工作树只一个写入者。T07/T09期间冻结被审目标；审查发现实质修改时返回对应任务并重绑指纹，不能同时改动供审源码。

## 2. 本次准备的实际处置

1. 已读取问题报告8个问题族/19项历史去向、父轮§31、R6、当前status，以及响应接收/诊断/收集器/准入相关源码。
2. 仅读最新`attempt-diagnostics.json`、`phase-diagnostics.json`、`budget-ledger.json`、`live-result-disposition.json`核对：Letter单响应524783>524288、usage未知、worker已退出；旧授权已关闭。没有重新执行这些操作，也未读取授权中的Key。
3. 两处当前字段被校正为false：`currentTarget376All26PassButOneMandatorySDKFailure`、`remainingMandatorySDKTargetFailureAndFullPackageDeclarationEvidenceMissing`。原true及来源保存在B09的`repairRoundPlanningMetadataCorrection`，原问题报告和历史审查未改；`independentClosed`仍false。
4. 只登记修复工作包，`currentRound`保持B09；`activeRepairRound=B09-FIX-1`。不把B09-FIX-1加入`tools/harness/rounds.json`，不创建伪通过的Harness或审查报告。
5. 根AGENTS声明输入有计划入口/模型例外改动：旧376/1646及声明GREEN保持其捕获时点意义；本次未重跑，新增声明回归债务在T06处理。功能源码未改，不冒称功能验证失效或新验证通过。
6. 本次准备快照与静态验证保存在Proma会话工作台`checkpoints/b09-fix-1-plan-2026-11-09/`，不是运行时依赖；执行者无需读取Proma私有工作台，仓库计划/任务/status已包含必要交接。

## 3. 启动修复轮

先在Orca界面选择 **GPT-6 Astra**。原生模板可用时输入：

```text
/pov-fix B09-FIX-1
```

模板不可用时，在新的修复会话粘贴：

```text
开始 PDF of View 的 B09-FIX-1 修复轮，负责修复的模型为 GPT-6 Astra。

先读取 AGENTS.md、.pi/prompts/pov-fix.md、docs/harness/model-bindings.md、
docs/harness/status.json、docs/harness/rounds/B09-FIX-1-issues.md、
docs/plans/2026-11-09-b09-fix-1.md、docs/harness/rounds/B09-FIX-1.md，
以及 B09.md §31 和 reviews/B09.md 的 R5/R6。

按计划从 T01 开始，逐任务登记证据、失败原因和状态，保留所有既有未提交修改。
本次先执行本地入场、历史风险处置、SSE离线复现/方案决策及已获范围内的最小修复与回归。
若需要改变512KiB/2048、协议、依赖或其他既有边界，停在D1提交明确方案，未批准不实施。
不得以两次无新证据的同类失败继续盲重跑；一次真实失败必须首错停止。
未获新的D2直接授权，不读取/探测系统Key、不调用真实模型、不复用旧授权或名义余量。
需要独立代码/证据复审时提交冻结目标后停止，由用户安排未参与实现的独立Astra会话。
不自动启动Agent、切换模型/provider、操作正式库、commit/push、B10、Flutter或Gate。
完成本次可执行范围后报告实际结果和阻塞，不能将计划预期当作已验证结果。
```

此段供用户明确发出执行指令；文档本身不会启动会话、切换模型或授予真实调用权限。00已人工放行的身份/工作树元数据不重新索证。

## 4. 审查与停止交接

首次实际审查时才创建`docs/harness/reviews/B09-FIX-1.md`；引用旧R1–R6并按新源评估适用性，保留历史。独立会话默认仅阅读和写报告，不因本文默认运行有副作用的测试。

交接至少包含：当前task/假设、实际变更清单、RED/GREEN与环境错误分离、源/构建/数据集/配置指纹、实际/继承/未执行证据矩阵、第一失败与清理状态、unknown用量/关闭窗口、D1/D2或独审阻塞、下一步最小动作。

修复轮结束不是B10开工或Gate批准。B09关闭要求、文件范围、具体测试矩阵与停止规则均以完整实施计划为准。

## 5. 2026-11-09 本地执行：T01–T03/T05交付，停于D1

本轮用户明确启动修复；遵循Astra修复例外，不自动切提供商/启动Agent，不冒称工具认证模型身份。read/PowerShell文件工具仍报sandbox未启动，使用宿主本地文件/执行接口读写授权文件，没有安装/改宿主配置。新证据根：`artifacts/B09/B09-FIX-1/20261109T013444Z-local-response-investigation/`。

### 入场与审查适用性

- HEAD仍`419323634caa5a0141882bf9567b378fd05209ee`；入场HEAD binary diff **1185602 bytes / 6b8beb8c283e5fb6547af2ce21de6120f72bced26ec5752e283e686aede2c792**，不同于R6的1077670/1e24f431…，不以旧总diff接受当前文档。
- 功能源仍 **3803201cd2bc5a20dc9649a470f7168a00f468d680533d5e0fc5ff6ddd7267d4**；233来源/1645编译输入/133输出逐hash无漂移，receipt仍cd08f11a…；保存364份允许来源/构建/文档基线，不读/hash/copy key.ps1或副本。核验包内Node24.22.2/hash1c331340…后使用，没有系统Node替代、构建或重打包。
- dataset仍c4e5873b…；完整规范化配置的receipt哈希12132359…与result canonical哈希56b870db…分别匹配§31已完成case，未互换算法，不产生新授权。
- R1–R6完整review **106286 bytes / be4e6685…**及前90350字节R1–R5 ede62319…原样。R6的380源代码范围仍适用，但R5-01完整验收仍未关闭；未创建本修复轮伪审查报告。

### 问题逐项处置

| issues章节 | 采纳/依据与本次去向 |
|---|---|
| 1 PDF历史超时 | 采纳风险分层，当前不是导入仍失败；T02原5秒路径责任/再现停止规则，T09独立接受未完成 |
| 2 SDK历史超时 | 采纳；§31恢复原件已核对，公开bootstrap与产品bundle分列，不重跑历史/换入口/称根因已修 |
| 3 SSE超限 | 采纳为当前可用性问题；原512KiB拒绝本身正确，T03机制对照后提交D1，不直接加限 |
| 4 失败收据/usage | 采纳证据缺口；T05证明成功子集/未知全量/预留/关闭权限分开，不预判账本代码有错或补造历史 |
| 5 两case完整真实证据 | 采纳，E01仍缺；旧授权全关，T07代码独审和新D2后才T08 |
| 6 历史MODEL_TIMEOUT | 采纳unknown，不用新phase回填；保留原投影与风险处置 |
| 7 R5-01完整独立验收 | 采纳；两处代码已由R6确认，不重复无意义修改，不自批independentClosed |
| 8 当前元数据矛盾 | 采纳并核验T00两个current字段仍false；同步本次执行/声明欠账，不再将planning-only当当前范围 |

不采纳无证据的唯一OS/缓存/网关/空白/token根因推断，不把局部成功替代完整当前验收。

### 本次实际验证与未执行

- 原配置8份完整测试文件 **198/198，0失败/skip/todo，exit0，30810ms**；SDK15秒等限额未改。测试文件/命令/输入前后hash见`offline-target-*.json`。不是完整B09叶，不叫新全源1646。
- 私有SSE机制22控制（attempt-3已落10项＋attempt-4剩余12项）；同一3226-byte候选在OpenAI粗流4984 bytes完成、逐字722920 bytes触限，长封装1454572 bytes触限；Anthropic同候选形态不同，不外推相同倍率。覆盖UTF-8跨块及跨响应524287/524288/524289；是现行保护验证，不是修复业务RED/真实provider或新native worker验收。
- T05私有11控制通过；原正式只读`tools/verify-b09.mjs`对§31失败报告重验 **exit2/B09_EVAL_REPORT_INVALID**，没有发起collector/Key/provider。整轮unknown和所有旧窗口关闭保持。
- 只读/私有helper共5类错误（数组形状、fixture模块替换、两种token字段、汇总spread栈上限、舍入费用比对）及纠正原件保留；不计业务RED，不覆写失败记录，不称22机制是一次全绿执行。
- **没有产品/公共测试/映射/依赖/实际build变更**，无修复RED→GREEN声明。旧376/1646/7690包/13与六叶是同功能字节的历史执行，本次不冒新跑；AGENTS/README声明改变，T06六叶回归仍欠。本次未跑原公开bootstrap、全源、新包、13或正式六叶。

证据：[入场](../../../artifacts/B09/B09-FIX-1/20261109T013444Z-local-response-investigation/intake.json)、[历史风险](../../../artifacts/B09/B09-FIX-1/20261109T013444Z-local-response-investigation/historical-risk-disposition.md)、[响应决策](../../../artifacts/B09/B09-FIX-1/20261109T013444Z-local-response-investigation/response-path-decision.md)、[失败追溯](../../../artifacts/B09/B09-FIX-1/20261109T013444Z-local-response-investigation/failure-accounting.md)、[最终绑定](../../../artifacts/B09/B09-FIX-1/20261109T013444Z-local-response-investigation/handoff-validation.json)。私有合成/重复执行数与正式源码覆盖分开。

## 6. T03交接历史：D1当时待决定与下一步（后续批准见§7）

建议**仅在用户明确批准后**采用分层SSE预算：每session跨响应累计 **512KiB→2MiB**，单帧/未完成帧 **64KiB**，全部帧（含空/注释/无效）累计 **8192**，工具参数增量累计 **64KiB**且完成后原 **24576-byte**提交/schema仍保留，text/thinking各 **32KiB**；输出2048、SDK15秒、PDF5秒、请求/token/费用/整体截止与SDK1.4.0/SSE/IPC1不变。不是仅放大总量，也不是承诺任意论文或线上Letter必过。

详细旧/新边界、内存/DoS、两协议差异、兼容性取舍及TDD矩阵见上述response-path-decision.md。当前 **D1未授权，T04 blocked**；若批准，先补真正选定有效路径的业务RED及所有分层保护负例，再最小实现/当前T06全套/独立T07。D2仍独立未授权，不能将D1批准视为Key/真实收费许可。**B09保持review/blocked/needs_evidence，allCurrentRequiredPassed=false**；T07/T09由未参与实现的独立会话负责，R5-01/E01不自闭，不自动B10/Flutter/Gate/Git/Release。

补充映射核查：AGENTS/README实际命中B01–B09九个已实现叶，不仅计划已知六叶。T06应将另外B02/B04/B08的适用离线/声明回归及只读post结果也列入矩阵；缺同源外部证据如实blocked/exit2，不沿旧源报告重标，也不因此重开旧DOI/provider/系统凭据授权或将历史轮次改为未通过。此为回归影响分类，不新增本轮付费/凭据测试权限。

## 7. 2026-11-09：D1批准后的T04实施与当前回归

用户在完整D1提案后明确“批准”；准确授权见新私有证据根`artifacts/B09/B09-FIX-1/20261109T020828Z-d1-implementation/d1-approval.json`。仅本地整组边界变更，不包含D2；旧授权/Key/余量不续用。

- 新`response-budget.ts`隔离有界分帧/计数/完整性；adapter保留原派发/凭据/截止/取消/R5重入边界。精确政策及兼容性取舍见[ADR011](../../adr/011-bounded-sse-response-policy.md)。固定policy全量纳入cache，必需编译输出和正式B09/受影响九叶来源已登记。
- 公共初始69/35/34业务RED→原测试69/69；扩展113/110/3暴露HTTP400分类及合法header-only工具delta的实现回归→修正；BOM-only空帧补强115/113/2真实RED→最小计数修正。新增用例均为合成受控SDK/fake fetch/纯解析器，不是真实供应商或历史SSE还原。现有16/2048限额、原24576提交以及取消/过期/first-error守卫不改。
- 首次B09原配置25文件489/482/7：6项为政策/cache更新后的旧夹具；另原SDK隔离15000ms的ETIMEDOUT/SIGKILL，15032.019ms，阶段只到sdk-import-start，无ready/stopped。随后24文件明确子集488/488不覆盖这个必测。第一次完整源码1764/1757/7无skip，原SDK同用例2025.2297ms通过，但7项新增必需输出未纳入旧合成构建夹具（6 provenance＋1迁移构建）失败；正向不证明启动根因修复，整份全源仍非Green。
- 旧测试的2MiB负例增加合成SSE元数据，保持单帧/帧数/语义内容在新分层范围内，继续真实触发原始接收上限；旧512KiB原件不改。cache用例加入固定政策且保留旧Harness身份隔离；合成构建夹具补新模块，不删除/放宽required outputs。类型narrowing及未执行的私有替换锚点错误单列，非业务RED。

最终当前源/构建、精确后续GREEN/失败、T05重验、T06新包/13/正式叶及未执行项以本节后续实录、status和`artifacts/B09/current-fix-1-work.json`为准。没有相应新源证据不写已通过；T07/T09须未参与实现会话，R6不覆盖新代码。没有新D2两case完整真实成功仍review/blocked/needs_evidence/allCurrentRequiredPassed=false；无新provider/system Key/远端存储/Git/Agent/Gate/后轮操作。

### 7.1 最终当前执行结果（不含独审/真实供应商）

- 当前源`402f6b7319381f95505765657de6bdc6a6548c75129907abfee28fce7fccfd6a`，**235 source / 1646 compiler inputs / 135 outputs＋receipt136**。build/reproducible、typecheck均0。源码**67文件1767/1767，0失败/skip/todo**；原1646具名出现除一项因批准D1将测试标题“unchanged512KiB”改“approved2MiB”外保留，+121项：新response-budget文件115、managed诊断5、required-output参数化1。重命名及122新增/1移除的完整多重集见`named-test-occurrence-delta.json`，不是删测试换计数。
- T05同八文件当前203项全部在完整源通过，覆盖R1绑定/停止时间/等号、R5派发、fail-fast、诊断与预算。11私有控制新执行，仍只是实际collector catch代码块/实际AnalysisBudget与recorder/历史原件的受控验证，不是整collector实测；未重建unknown账单或恢复8次预留。复制原helper时再次遇已知精度断言，原失败保留，另文件只改历史精确值`0.0034273679999999996`而非舍入`0.003427368`，产品/历史报告未改；更正后11/11。
- 新Windows包**7692文件/134组件**位于证据根`windows-x64/后台 包 & D1`。包内Node24.22.2/SQLite3.53.4实际运行；原SDK默认/diagnostics两模式2107.7869/2103.8922ms，原15秒/空env/空stdin/隔离断言不变。两PDF、双协议loopback4请求、4CLI/16方法、缓存/人工四字段与分类/notes、独立Node读回2papers/2runs/14cards/14revisions、integrity=ok/FK0通过；不是cmd启动器/clean Windows/真实system Key/其他平台原生/科学质量验收。
- 另用该新包原样执行细粒度SSE两协议正向：各首响应合成body **800000 bytes**（工具参数拆分＋必要注释padding，均明确合成），次响应分别1119/696 bytes；各2请求，七分区完整提交与独立SQLite读回、缓存及人工保护通过。不是线上流还原或费用凭据，不与source tests相加。
- 包内两协议×首length/工具schema错误4控制均仅1 loopback请求、0发布Run/Card、服务和库关闭；length有实际workerExited=true，工具错误没有该字段不伪造。所有7692 payload文件前后hash一致。
- 当前13份自造解析比较/独立读回/取消超时退出已实际执行，B05只读post接受当前402f…报告。旧解析/包/1646/376不能代替这些新执行。

| 正式原npm/Harness叶 | 当前测试（零失败/skip） | 出口 / post |
|---|---:|---|
| B01 | 53/53 | 0；本地检查及适用post通过 |
| B02 | 151/151 | 2；WINDOWS_RUNTIME_EVIDENCE_REQUIRED，只读拒绝缺当前外部报告 |
| B03 | 58/58 | 0；本地检查及适用post通过 |
| B04 | 241/241 | 2；LIVE_DOI_EVIDENCE_REQUIRED，只读拒绝缺当前外部报告 |
| B05 | 261/261 | 0；本地检查及适用post通过 |
| B06 | 118/118 | 0；本地检查及适用post通过 |
| B07 | 135/135 | 0；本地检查及适用post通过 |
| B08 | 325/325 | 2；ACCEPTANCE_EVIDENCE_REQUIRED，只读拒绝缺当前外部报告 |
| B09 | 496/496 | 2；B09_EVAL_REPORT_REQUIRED，只读拒绝缺当前外部报告 |

九叶共同normalized manifest `f38c3ffa…`，构建/类型/格式/有限秘密扫描/重复构建/tests全0；**四个post blocked不计叶/轮次通过，不授予其系统凭据/网络权限**。旧B02/B04/B08历史批准范围不改，当前相关源码回归与新源外部报告缺口分列。完整报告和当前每个输入hash复核见`t06-validation-summary.json`；随后仅本修复轮、父轮、status、memory、inputs五份不在任何实际九叶输入中的元数据收束，AGENTS/README/ADR010/011和代码/映射不再修改，未制造新声明债务。

原target1 SDK15032.019ms超时与full1的7构建夹具失败、类型失败、helper错误均保留；full1原SDK2025.2297ms/full2原SDK1850.9798ms和正式B09/B02的原必测恢复是当前正向，不是历史根因证明或环境/冷启动承诺。后续适用必测再失败仍先blocked、取最小轨迹、禁止盲重试/加时/预热，风险须T09独立接受。

### 7.2 独立T07交接与停止边界

- [新ADR011](../../adr/011-bounded-sse-response-policy.md)、本节、`status.json → rounds.B09.repairRound`为阅读入口；精确源/声明/编译输出、当前与原审查身份、文件范围及封存见证据根`review-fingerprints.json`、`sealed-files.json`、`handoff-validation.json`，当前指针`artifacts/B09/current-fix-1-work.json`。
- T07由**未参与实现的独立会话**只读复核新parser/计量/政策cache/诊断/派发与取消/兼容性及证据，默认只准保存对应审查报告；复现会写文件/联网前另核对授权。原R6只确认旧380源R5代码整改，不能盖402新源或关闭完整验收；实现会话不自批passed。
- T07本地前置满足后另行申请绑定最终source/config/dataset/system只读及probe/内容/新窗口和预算的D2，才可T08完整两case。D1批准、保留Key、旧approvedJSON、任何名义余额均不授API/Key权限。
- **B09仍review/blocked/needs_evidence，allCurrentRequiredPassed=false**；T07/T08/T09/T10尚未完成，E01/L03/I03/L04/L07/R5-01完整验收不自闭。没有Agent/模型切换、Git写操作、Flutter/后轮/Gate/CI/发行操作；ADR003→002及B13边界保持。

## 8. 2026-11-09：独立R1两项P2整改（历史；后续R2见§9）

本次用户明确要求处理B09-FIX-1审查整改。先ADR003→002及规则/计划/issues、父§31/33/R5/R6，再完整读取新R1。新证据根`artifacts/B09/B09-FIX-1/20261109T055239Z-r1-remediation/`；不读/hash/copy用户Key脚本，不访问系统凭据/provider。

### 8.1 有效审查与逐项采纳

R1为22721字节/`24e6a9ae…`，对402f6b73…/235源/1646编译/135输出+receipt136明确changes_requested。入场HEAD41932363…及1227729字节/2cf7789d…diff、23公共文件、36附录hash和source/compiler/output全匹配；旧10708封存核对10682非DB项零漂移，26库/旁文件未访问。R1原件和父R1–R6保持，不将报告的静态反例冒称审查者已运行。

| 发现 | 决定与依据 | 当前处置 |
|---|---|---|
| B09-FIX-1-R1-01 / P2 | 采纳：实际锁定SDK在DONE结束后可吞掉已接收尾帧/预取body错误，原纯finish测试不能证明接线安全 | adapter保持接收首错并收口已交付read；done/工具/收据前终态复核，派发仍走原active；取消不等远端EOF/cancel、不drain |
| B09-FIX-1-R1-02 / P2 | 采纳：SDK实际保存初始signature/redacted data，而旧thinking累计漏计；32KiB护栏不能按start/delta位置绕过 | response-budget严格计入既有thinking累计，signature与同块delta续接；字段/块/响应间不拼代理对 |

没有不采纳项；也不采纳“因此所有旧风险已修复”或“需要提高限额/收费验证”的推论。两项仅本地implemented候选，独立关闭仍待新源复审；R5完整验收/E01/D2/T08/T09未关闭。

### 8.2 已执行的TDD与不变边界

新`tests/analysis/response-integrity.test.ts`初始 **76总/28过/48失败/0skip**：47为业务断言（含原SDK返回completed、漏计/非法类型未拒等）；另1个故意永不完成的reader.cancel导致原15000ms测试wrapper超时，单列受控cleanup缺口，不能当历史SDK启动环境RED或根因。两项actual SDK overlimit工具控制原先抵达后续MODEL_CONTEXT_LIMIT，并非被正确的接收thinking护栏拒绝。相同76原测试最小实现后 **76/76**；另加2文本无工具的实际SDK收据负例，六完整文件 **310/310零skip**，types0。未删旧断言或抬原SDK/test时限。

生产只改adapter/response-budget；新测试纳入B09确切必测及B01–B09来源。维持R5派发顺序、取消/绝对/相对期限/工具首因，初始签名UTF-8/-1/等号/+1、多块/多响应/非法类型及真实SDK负例齐备。原所有阈值/SDK/协议/SQL/提示词/依赖/凭据和网络权限不改，详ADR011；这些是fake fetch/合成数据/真实WHATWG reader，不是provider、线上流、账单或已发布数据库结果。

### 8.3 当前完整验证与交接

当前功能指纹 **`b312f9f92df3f57e890146f194391b7497ef28e1572b5e8d8e28b47ca4ae58a8`**，**236源/1646编译输入/135输出+receipt136**。原配置目标 **574/574（26文件）**、完整 **1845/1845（68文件）**，均零失败/skip/todo；build/types/format/有限secrets/重复构建通过。原1767具名出现多重集全部保留，仅新文件78项增加，无改名/删除，不能把310/574/私有或包内重复加到1845。原SDK必测目标1952.7867ms、全源1789.5594ms及正式B09/B02通过；原15秒/20秒wrapper、隔离、loader/缓存/断言未改。这不证明历史启动根因修复或冷启动稳定，T09接受仍待；新适用必测再失败须恢复blocked并取最小轨迹。

T05按原确切八文件队列核对当前全源203/203；实际collector catch代码块、实际Budget/recorder及旧报告的11项私有控制另行新执行。三份历史报告/ledger/attempt hash仍匹配；旧失败报告以当前只读准入执行仍exit2 / B09_EVAL_REPORT_INVALID。未运行真实collector，不恢复旧整轮usage、绝对失败时刻或预算余额，也不把已完成子集/保守预留当账单。

新Windows包 **7692文件/134组件**，中文/空格/&路径中实际包内Node24.22.2、SQLite3.53.4；SDK default/diagnostics 2106.344/1911.5023ms。当前两PDF、4CLI/16方法、两协议4次loopback、缓存/人工四字段分类notes保护及独立读回2papers/2runs/14cards/14revisions通过。两协议首响应800000 bytes的合成细SSE正向、4项既有fail-fast控制、新13解析比较均新执行，payload前后hash相同；不称真实provider、任意网络分块还原、cmd启动器/干净目标或科学质量验证。

新增包内R1受管控制 **12项（8负/4正，13次本地HTTP）**：OpenAI文本/工具尾帧在EOF/保持连接及终止后data拒绝；合法终止保持连接仍成功，正常工具完成轮允许。Anthropic初始signature、redacted data及signature_delta的32769字节拒绝、32768字节正向通过。每负例仅1请求、无tool-start/settled成功；12项均有实际host child.close，独立Node只读12个自有库均Run/Card为0、integrity=ok/FK0，hash前后不变。这里直接调用ModelService，正向candidate只暂存返回，**不是发布路径或线上成功receipt**；完整发布正向另由上述CLI验证。单次本地write不保证任意TCP/Fetch分块；精确同块/预取块调度由公共fake-fetch/实际SDK用例覆盖。

正式原npm/Harness九叶都已实际执行：

| 叶 | 本地测试 | 最终退出/边界 |
|---|---:|---|
| B01 | 53/53 | 0 |
| B02 | 151/151 | 2；当前Windows外部准入证据缺失 |
| B03 | 58/58 | 0 |
| B04 | 241/241 | 2；当前真实DOI报告缺失 |
| B05 | 261/261 | 0；当前13解析报告只读post通过 |
| B06 | 118/118 | 0 |
| B07 | 135/135 | 0 |
| B08 | 325/325 | 2；当前真实provider报告缺失 |
| B09 | 574/574 | 2；当前完整真实分析报告缺失 |

九叶构建/类型/格式/有限秘密扫描/重复构建/测试均0，无测试失败或skip；规范化manifest为`81bace0b…`，实际声明输入并集251项。四个post阻断不算叶通过、不豁免凭据/真实要求、不自动重开已关授权。当前T06只完成适用本地验证，不改变历史各轮已审范围。

### 8.4 新源复审交接与剩余门槛

证据根内`t06-validation-summary.json`、`t05-current-validation.json`、`sdk-risk-current.json`记录实际命令/退出/计数，`changed-files.json`、`review-fingerprints.json`、`current-public/`、`T07-review-handoff.md`和`sealed-files.json`/`seal-validation.json`固定新目标。AGENTS/README/ADR010/011及源/映射先冻结，最终只补本修复轮、issues、父轮、project-memory、inputs、status六份非声明元数据；与九叶**实际**inputSha256逐项核对，不新增声明欠账。两次只读元数据helper误用receipt字段的KeyError另存`helper-errors.json`，经实际schema核对纠正，不算业务RED或产品故障。R1和父审查原件不改，所有失败/旧Green继续保留。

本地T04/T05/T06完成，**两项P2仅implemented_pending_independent_review**，T07仍changes_requested等待新源独立复审；R1只审过402f，R6只覆盖旧380，不能覆盖b312。D2仍not_granted，T08 blocked，T09/T10 pending；E01/L03/I03/L04/L07/R5完整验收不自闭。由用户新建/恢复未参与实现的会话复审，默认只读代码/证据并只保存对应审查报告；需写入式复现或联网先核对授权。复审前置满足后，若继续真实两case，须再给最终source/config/dataset、system只读/probe、内容外发和新窗口预算的D2。

B09保持review/blocked/needs_evidence，allCurrentApplicableOfflineTestsPassed=true但allCurrentRequiredPassed=false。保持ADR003→002和原到期要求，不另索当前延期VM/其他平台实机；无真实系统凭据/provider、Key脚本访问、Agent/模型切换、Git写操作、后轮/Flutter/Gate/Release授权。封存hash不是认证或独立通过。

## 9. 2026-11-09：独立R2限定接受与元数据/声明输入同步（实际失败保留；后续诊断见§10）

### 9.1 审查有效性、逐条处理与范围

已完整读取R2，报告44496字节/`07fec79cfeb43653c2ce9e6823c75bc8d310868f2810fd9bf5a50d5a217e841a`，R1前22721字节/24e6a9ae…不变。R2为原R1未参与实现上下文续审，不是本实现自审或新认证reviewer。入场HEAD41932363…、1273023字节/d14fb3cf…diff、31项附录、b312/236/1646/135+receipt136/45c0af52…构建收据匹配，源码目录重枚举指纹一致。旧10946封存中10872非DB项分段核对，10871不变、唯一预期差异为本R2追加，74数据库/旁文件不读/hash/query。首个整组只读核验被240秒工具外层截断，已保存Git进度，封存完成计数未知；依据进度改成1000项可续验分段后完成，不重跑产品来掩盖，不归因历史SDK，也不改其15秒。新根`artifacts/B09/B09-FIX-1/20261109T111957Z-r2-review-sync/`保存入场和工具事件。

| 项目 | 采纳依据与本次处理 | 不扩大为 |
|---|---|---|
| B09-FIX-1-R1-01 | 采纳R2.3代码链路/实际SDK与包内负例复核；登记当前代码/本地证据范围独立关闭 | 全部未来网络尾字节均已读取/审计、任意供应商成功 |
| B09-FIX-1-R1-02 | 采纳R2.4初始signature/redacted、同run计量/UTF-8/隔离边界及实际SDK证据；登记同范围独立关闭 | 真实Anthropic验收或合成usage为账单 |
| T07 | R2对b312当时代码/本地证据限定接受；本节仅登记当时结论 | pending整体任务；R7已接受当前cc720代码/本地证据并关闭R6-01，但按用户§29改序及R7.6不自动完成T08依赖/完整T07。 |
| T08/T09与R5/E01 | 采纳继续needs_evidence；保留未知根因/原失败/关闭预算 | 实现会话关闭父R5完整验收或历史风险 |

没有不采纳项，也没有新代码缺陷需制造修复。本次仅10份元数据及受影响声明检查，代码/测试/SDK/锁/策略/价格/SQL/实际构建输入输出不改，无新业务RED或私有控制。AGENTS/README/ADR010/011先冻结，再运行原九叶；全源1845、定向574、新7692/134包、SDK双模式/CLI/细SSE/4 failfast/12R1控制/13解析/T05 203+私有11均按原字节继承，不冒称本次再执行。叶内原SDK/解析等必测仍照常运行，不能过滤或以旧Green替代。原`formalB02B09Passed`只表示两叶内原SDK用例通过，绝不是两整叶passed。

### 9.2 当前声明回归：新必测失败，已停止后续批次

使用核验包内Node24.22.2运行真正`npm run verify:round -- B09`、B02、B08，原配置/原测试/原deadline不改；三个叶的build、types、format、有限secrets、build-repro均0，源b312/236/1646/135+receipt136及receipt字节与R2目标一致。未建立B09-FIX-1叶，不注入旧真实报告。实际顺序及结果：

| 本次叶 | 实际测试 total/pass/fail/skip | 退出及post |
|---|---:|---|
| B09 | 574/574/0/0 | exit2，`B09_EVAL_REPORT_REQUIRED` |
| B02 | 151/151/0/0 | exit2，`WINDOWS_RUNTIME_EVIDENCE_REQUIRED` |
| B08 | **325/324/1/0** | **exit1，tests失败，未到provider post** |
| B01/B03/B04/B05/B06/B07 | 未执行，不伪0/skip | 未执行；B05旧同源报告本次尚未post核验 |

新失败是`tests/ipc/methods.test.ts:1896`的“accepts separately from completion, persists safe SDK receipt and honors semantic idempotency”，整case2043.0632ms，期望completed及安全SDK收据不成立。原JSON只保留匹配断言/栈，不保存actual IPC reply或该模型操作phase，不能补造原帧。批次wrapper因真实exit1≠预期缺外部证据exit2停止，**不是wrapper自身假失败或post缺授权**。没有第二轮正式复跑、过滤/预热/调时限；原完整1845和R2不能盖过当前失败。

最小只读取证：按`tests/ipc/fixtures.ts`的Windows Node TEMP、精确`pov-B07 中文 & `前缀及本命令创建窗口，找到唯一自有失败库，复制到本证据根。用原生产`ipc:sha256(b08-one)`与`connection.test`确认身份；在副本以readOnly/allowExtensionfalse读取，**failed / MODEL_NETWORK_ERROR / result=null / cancelRequested=false / retryCount=0**，created11:43:14.525Z→updated11:43:15.840Z，原deadline11:43:59.530Z。原库/副本hash均c28e1b8f…不变，integrityok/FK0；这是该case清理后持久状态，不冒充原即时IPC内容。模型实际loopback请求数/接收阶段未保存，净化码可来自fetch或其他接收异常，**根因未知，不归咎真实provider、D1或历史SDK**；没有读取正式库/系统Key或启动新的host/SDK/collector。

原隔离SDK必测在本次B09/B02分别实际通过：native **14076.1474ms / 1901.9467ms**，status0/signalnull、ready/stopped/main-complete齐备；前者worker同origin的sdk-import-start1ms→ready13951ms，后者2→1699ms。仍是原15000ms，不把接近阈值当新失败，但也不据此宣称启动稳定或旧根因已修复。这与当前B08网络错误不是已证明同因。

四声明入口保持冻结：sourceFiles并集248、实际输入并集251，执行后三叶已覆盖此251输入且当前无漂移；另六叶**未执行**，输入重叠不等于用例已跑。最后六份交接元数据不在实际inputSha256中，封存时另证，不新增声明债；已有未完成债务不会因此消失。全源1845、旧单独574、新包/13/私有控制精确继承，不另跑或相加；本次B09叶574是确实新执行，须与旧独立目标区分。

准备helper把sourceFiles248误当实际输入251的断言、Python ctx TMPDIR找不到Windows Node TEMP夹具、首次只读helper误以raw idempotencyKey替代生产hash均已解释并留原件，均非业务RED/产品复试；后者失败发生在已复制自有库上，未改原库或产品。错误字段投影errorCode=null不是无failureCode，后续明确读取实际failureCode，原投影亦保留。最小证据见`current-validation-blocked.json`、三叶result/tests原件、`b08-persisted-failure-code.json`、`sdk-native-current-index.json`及`helper-and-tool-events.json`。

### 9.3 剩余门槛

T07对R2当时代码/本地证据的限定接受有效，但当前新增B08必测失败阻止就绪，D2仍not_granted、T08 blocked、T09/T10 pending；完整当前两case成功及正式准入0、独立证据/风险接受仍缺，R5-01/E01/L03/I03/L04/L07不自闭。下一步先有界诊断B08当前失败，若需改代码须重新RED→最小实现→当前回归/新独审；不先重跑到GREEN。待该失败解决及全部适用声明检查齐备后，才可准备最终source/build/dataset/完整config、指定system只读/probe且保留Key、合成内容外发、一次collector/首错停、新窗口及累计预算的无秘密D2摘要；仅提案，不生成approved=true或读取Key。历史8请求/65536token/$0.10/60秒/每响应2048只作参考，必须新确认。

保持review/blocked/needs_evidence与ADR003→002，适用必测新失败优先恢复阻断/最小取证；无Agent/模型切换/Git写/后轮/Flutter/Gate/Actions/Release。未改功能不制造重复代码审查循环，后续实质变更才重回T04–T07。

## 10. 2026-11-09：本地连接错误原因确认——夹具分配到Fetch禁止端口4190（仅诊断，未修复）

用户要求“定位本地错误，梳理机制，确认错误原因，然后报告”。先ADR003→002及当前源/HEAD/diff绑定，未改产品、公共测试、SDK/依赖/构建或限额。诊断根`artifacts/B09/B09-FIX-1/20261109T141206Z-b08-network-diagnosis/`，详细`diagnosis-report.md`/`diagnosis-summary.json`。本次不是新真实授权、自动修复或原正式回归。

### 10.1 原现场与确定性原因

共享`tests/agent/fixtures.ts:219`用`server.listen(0, '127.0.0.1')`拿到空闲TCP端口，:227直接拼入baseUrl，没有筛掉Fetch禁止端口。原同次自有库checkpoint中的requestHash为`78bdd661…`；已知公开测试固定语义，按真实生产canonical/validateModelConfig对1–65535**纯计算哈希比对**，唯一匹配`http://127.0.0.1:4190/v1`。不是端口扫描、Key或未知用量重建，原c28e1b8f…库副本未变。

核验Node24.22.2/内置Undici7.30.1的原始政策确含4190，`requestBadPort === blocked`在网络前返回`bad port`。随后受控生产host负例的持久requestHash与原失败**完全相同**，不是只造相近场景；改端口4191后完成并返回原安全收据。确认是**测试夹具将“TCP可绑定”误当“Fetch可访问”的端口兼容性缺陷**，选择的随机端口不同使它偶发；一旦4190则被确定性拒绝。没有证据要求归咎D1/SSE、15秒启动超时、真实provider或本次元数据修改。

### 10.2 传播链与受控证据

`listen(0)→4190 → IPC接受/Job排队 → ModelService/受管SDK → 原生Fetch拒绝(bad port，尚未TCP) → pi-adapter.ts:404–417净化MODEL_NETWORK_ERROR → worker failure/退出 → host清理后传播 → job-runner.ts:549–556持久failed/resultnull → methods.test.ts:1896完成断言失败`。因此accepted不是completed，净化码本身不保留底层cause。

| 本次诊断观察 | 结果 | 本地服务收到请求 |
|---|---|---:|
| 原生Fetch→自建4190 | TypeError/fetch failed/cause bad port，约3.27ms | 0，TCP也0 |
| 原生产host IPC→4190 | accepted后failed/MODEL_NETWORK_ERROR，约1936ms；与原requestHash一致 | 0 |
| 同host IPC→4191 | completed、原12项安全SDK收据、幂等同Job，约1667ms | 1 |
| direct ModelService+已有phase→4190 | session-ready/payload-ready/fetch-start；无headers/first-byte/settled，实际worker-close1 | 0 |
| 同direct路径→4191 | headers/first-byte/settled，实际worker-close0 | 1 |

合计4个受管本地session+1次原生Fetch控制，4190总0TCP/0HTTP，4191总2TCP/2HTTP；内存假凭据/合成SSE，无真实供应商/系统Key/collector。两份新自有SQLite独立Node只读读回integrityok/FK0/hash不变。fixture仅私有副本加端口参数/被动计数、HostClient仅私有副本定位checkout；未改产品/原全局Fetch/loader/重试/时限。

私有runner原exit1保留：前四观察断言过，最后正向产品已completed，但helper误把NormalizedModelEvent `model-settled`当phase（真实phase为`settled`，adapter:895/896）。只对已保存结果依真实schema离线补验5项机制断言通过，**没有再次模型运行或把原命令重标0**。首个静态badPorts正则漏识外括号/JSDoc的helper失败也保留，不算业务RED。

原现场没有raw cause/phase，当前没有“恢复原阶段日志”；结论来自唯一原配置hash、确定性运行时规则及同语义对照。新4190零连接观察不能回填旧report的观测字段；这也不解释历史SDK/PDF/真实Letter/unknown usage。

### 10.3 最小修复建议与停点

建议仅修共享测试夹具的端口分配：返回endpoint前排除Fetch禁止端口，释放自建监听后有界重选**资源**，加4190定向用例和普通端口正向；这不是重试模型/HTTP。共享providerFixture被3份公共测试直接引用（agent/provider-contract、analysis/worker、ipc/methods），不声称它们均失败或已穷尽其他独立夹具。

不关闭badPorts、不改全局Fetch/用HTTP绕过、不提SDK/请求/字节预算、不删断言或盲重跑碰好端口。本次按用户要求仅诊断报告，**公开修复未实施、正式回归未补**；source仍b312/236/1646/135+receipt136，R2两P2限定关闭保留但T06/当前B08失败仍blocked，其他六叶未跑，D2未授/未就绪。下一步由用户确认修复方案后执行失败先行/最小改动/当前回归及适用独审，不把诊断当Green/整轮passed或Gate授权；ADR003→002、R5/E01/历史风险、closed grants和禁止Agent/Git写/后轮边界不变。

## 11. 共享Fetch测试夹具端口整改与当前本地回归（2026-11-09，待独立复核）

### 授权、原因与最小修改

用户明确要求“注意端口限定相关的修复，避免此类错误。按你的方式进行修复”。先核对ADR003→002、§10诊断、HEAD/diff、b312/236源/1646编译/135输出与核验Node均无漂移。§9的325/324失败与§10原配置hash对应4190的证据原样保留，不把新观察倒填成原现场phase/cause。

仅新增`tests/agent/fetch-server.ts`并接入三个Fetch模型夹具：`tests/agent/fixtures.ts`、`tests/analysis/output-diagnostics.test.ts`、`tests/analysis/phase-diagnostics.test.ts`。完整82项锁定Node Fetch禁用表，严格整数1～65535、IPv4/127.0.0.1；固定最多8次`bind(0)`，拒绝项先停止接入、关闭自有连接并等关闭完成，再分配。绑定/关闭错误立即上报，不对HTTP/模型重试、不固定4191、不探测其他端口，不关闭Fetch保护或扩大安全/时间/费用预算。已监听的服务器拒绝接管；无效地址清理，首次地址错误与后续清理错误均保留。成功监听仍由原调用者清理。

新增`tests/analysis/fetch-fixture-ports.test.ts`：确定性4190/6000/6667/10080、8次耗尽、全部82禁用项与有效/非法端口、原生Fetch正向、生命周期/所有权/错误不重试、只读Node内建表对账及公共AST接线守卫。内建表检查是锁定运行时测试审计，不是产品/分配器依赖；内部布局或政策漂移必须显式复核。现有第四处`tests/import/download-policy.test.ts`用`nodeHttpTransport`而非Fetch，保留不改，不擅改该传输语义。新用例接入B09必测及全部九个implemented来源；B09-FIX-1仍不是Harness叶。

### 实际TDD、当前源与源码验证

- 初始9项：**1过/8真实业务失败/0skip**，不是环境RED；同9项修复后全部通过。扩展137项全过，之后仅对易重复的用例标题加索引，当前最终137项均包含于下述完整执行。
- 当前源`e8447c30037948a4d52353334797117d2fbbf65db75fb05780878cb2e85f02c8`，**238源/1646编译输入/135输出+receipt136**；receipt `a8c6466f151a1c9c2521156025d104a26c084e421f867261ea87c096f9d75149`。仅四项既有来源输入改变（上述三夹具/测试与rounds映射），新增两文件；**产品1646编译输入及135输出字节与R2完全相同**，收据/新包来源绑定仍重新生成，不以旧包冒新包。
- 构建、types、格式、有限秘密模式、重复构建均0；相关六文件 **341/341**，B09确切27文件 **711/711**，完整69文件 **1982/1982**，零失败/skip/todo。旧1845具名出现多重集全部保留，净增137，不相加重复执行。
- 原SDK必测未变15秒/原隔离/全部断言：目标2384.0703ms、全源1552.7044ms、正式B09 2975.5201ms、B02 1438.5513ms，均实际status0/signalnull、ready/stopped/main-complete。不是冷启动稳定或旧SDK/PDF/真实timeout原因修复。
- T05确切八文件203项在新全源中通过；生产账本/collector代码未改，原11私有控制与历史失败拒绝仅按原字节继承，**本次未重跑它们或live collector**，不重建unknown用量/起止/余额。

### 新Windows包与正式九叶

新`windows-x64/后台 包 & Port/`共7692文件/134组件，包内Node24.22.2/SQLite3.53.4；测试分配器不分发。包内SDK default/diagnostics分别5639.9644/5026.3603ms；两自造PDF、双协议4 loopback请求、4CLI/16方法、缓存与人工四字段/分类/notes保护、独立Node读回、payload前后hash通过。800000-byte细SSE两协议、4 fail-fast、12完整性控制（8负/4正、13本地请求、12实际worker-close及独立读回）和13解析比较均新执行通过，不与1982叠加，不是真实provider/系统Key/科学质量、clean Windows、cmd启动器或两端原生验收。

本次新复制的私有native helpers也使用同一分配器；原旧helper/报告不修改。普通provider夹具只转译当前自有测试TS并换私有导入后缀，不改产品/SDK加载器。初次SDK私有runner因调用者漏建输出目录，写默认模式证据时ENOENT、exit1；该次native默认调用发生但结果未落盘，**不冒称通过**。错误/原命令保留；创建新自有目录后，以同一helper/原15秒/原断言单次复核两模式通过。另两次只读摘要语法、错误stdout文件名及component-inventory字段误读均留`helper-events.json`，非业务RED，无产品或正式测试重跑掩盖。

| 正式叶 | total/pass/fail/skip | 实际结果 |
|---|---:|---|
| B01 | 53/53/0/0 | exit0 |
| B02 | 151/151/0/0 | exit2，仅缺Windows外部准入报告 |
| B03 | 58/58/0/0 | exit0 |
| B04 | 241/241/0/0 | exit2，仅缺当前源真实DOI报告 |
| B05 | 261/261/0/0 | exit0，当前13解析post通过 |
| B06 | 118/118/0/0 | exit0 |
| B07 | 135/135/0/0 | exit0 |
| B08 | 325/325/0/0 | exit2，仅缺真实provider证据；原失败case2594.3401ms通过 |
| B09 | 711/711/0/0 | exit2，仅缺真实两case评测报告 |

全部原npm/Harness、六项本地检查0，无过滤/预热/加时/依赖或环境改造，未注入旧外部报告。九叶实际输入并集**253**与先冻四入口/映射完全一致；最后六份交接元数据不在实际输入中，不新增声明债。原六叶未执行债已补齐，但脚本的外部post2仍如实保留，不能称九整叶全部passed。

### 状态、复审与权限

证据根`artifacts/B09/B09-FIX-1/20261109T145643Z-fetch-fixture-port-fix/`，入口`regression-matrix.json`、`sdk-native-current-index.json`、`T07-port-fix-review-handoff.md`、`review-fingerprints.json`与封存；当前指针`artifacts/B09/current-fix-1-work.json`。T06仅本地完成；端口finding为**implemented_pending_independent_review**。R2对未变产品代码的两P2关闭保留，新增测试基础设施/新目标需未参与实现会话复核，T07当前目标pending；不让实现会话自批关闭。D2未授且在新目标复核前不具申请就绪，T08 blocked、T09/T10 pending；父B09仍review/blocked/needs_evidence、allCurrentRequiredPassed=false。历史SDK/真实Letter/SSE/unknown消费、R5完整验收/E01等不自闭。所有旧grant/余额关闭，未读/probe/delete系统Key或读/hash/copy用户Key脚本；无真实供应商、Git写、Agent/切模型、后轮/Flutter/Gate/Release。ADR003→002、B13与发行到期范围不变。


## 12. 2026-11-09：独立R3限定接受、N01文档整改与声明输入同步

### 12.1 入场、独审有效性及逐条采纳

已完整读取独立R3：66874字节/`cf62bec81c344e8490654dbb0c2fddfc157546e7139570c1132ad2c14608d4ef`，原R1/R2前44496字节/07fec79c…及原R1前22721字节/24e6a9ae…原样。该结论是原未参与实现的独立审查上下文续审，不是本实现会话自评或新认证reviewer。入场HEAD41932363…、1328004字节/cb367227…diff、34项附录hash、e844/238/1646/135+receipt136、收据a8c6466f…、253实际声明输入均吻合；源码重新枚举一致。旧10741封存中10667非DB项分11段核对：10666不变、唯一预期变化为R3追加；74数据库/旁文件不读/hash/query。入场和372份基线文件保存在`artifacts/B09/B09-FIX-1/20261109T172515Z-r3-review-sync/`。

| 审查项 | 采纳及本次处置 | 不扩大为 |
|---|---|---|
| R3端口整改/当前本地证据 | 引用独立R3限定接受，登记端口finding独立关闭并解除对应独审阻断；R2接收代码两P2关闭保留 | 实现自批、完整真实两case成功、T09或Gate批准 |
| B09-FIX-1-R3-N01（P3非阻断） | 仅定点将§9.1的T07历史采纳行由5列恢复3列，第二列保留R2对b312当时代码/本地证据限定接受，第三列写清后续/真实边界；静态核对通过 | 全局替换所有T07历史行、制造业务RED或新产品修改 |
| R3的D2/T09边界 | 可以准备新无秘密D2申请；当前仍未授权，真实成功/准入0、父R5完整验收/E01及T09仍缺 | 从审查、保留Key或旧grant推导真实调用权利 |

没有不采纳项或新增代码修复；仅10份元数据变更，产品/公共测试/映射/SDK/依赖/SQL/策略/构建输入输出字节不改。四入口AGENTS/README/ADR010/011先定稿冻结，再执行原声明叶。N01修改前文本和3列校验见`N01-document-check.json`。专用edit工具仍提示deltabox未启动且未写入，使用可用工作区文本工具做相同限定修改；不安装/升级工具或扩权，见`tool-events.json`，不是业务RED。

### 12.2 本次实际声明回归

核验Node24.22.2/sha1c331340…，从§11复制的`formal-current.mjs`字节完全相同；执行真正npm/Harness，不新增filter、不变SDK15000ms/PDF5000ms或原test wrapper，不预热/清缓存。清除旧B02/B04/B08/B09外部报告注入，B05仍只读已审e844的原13报告。未运行不存在的B09-FIX-1叶。三批B09/B02/B08、B07/B06/B01、B03/B04/B05各wrapper0，372893/263226/246428ms，均非外层超时；wrapper0不是九整叶通过。

| 叶 | total/pass/fail/skip | 整叶退出 |
|---|---:|---|
| B01 | 53/53/0/0 | 0，本地及适用post通过 |
| B02 | 151/151/0/0 | 2，仅外部证据post |
| B03 | 58/58/0/0 | 0，本地及适用post通过 |
| B04 | 241/241/0/0 | 2，仅外部证据post |
| B05 | 261/261/0/0 | 0，本地及适用post通过 |
| B06 | 118/118/0/0 | 0，本地及适用post通过 |
| B07 | 135/135/0/0 | 0，本地及适用post通过 |
| B08 | 325/325/0/0 | 2，仅外部证据post |
| B09 | 711/711/0/0 | 2，仅外部证据post |

九叶build/types/format/有限secrets/build-repro/tests均0，共2053次重叠测试执行、2241次输入比较、253个唯一实际输入；59步骤中55个0、4个外部post2。不是2053独立新增覆盖，也不把post2当passed。实际union与冻结及当前树逐项一致，normalized manifest仍69053150…；最后六份交接文档不在该253输入中，不新增声明欠账。

原SDK必测在本次正式B09/B02的native记录分别**2118.6561ms/1626.2698ms**，status0/signal null/ready/stopped/main-complete齐备；原15000ms、空stdin、隔离和原断言不改。原B08失败case“accepts separately from completion, persists safe SDK receipt and honors semantic idempotency”本次passed/**1657.620600000002ms**，原methods测试文件未改。当前正向不证明冷启动稳定或历史SDK/PDF/真实timeout根因修复；适用必测新失败仍blocked并最小取证，不能用R3或旧Green掩盖。

### 12.3 精确继承、未验证及权限

功能仍`e8447c30037948a4d52353334797117d2fbbf65db75fb05780878cb2e85f02c8`，238源/1646编译/135输出+receipt136，receipt仍`a8c6466f151a1c9c2521156025d104a26c084e421f867261ea87c096f9d75149`。原完整1982/69文件、单独目标711/27文件、新7692文件/134组件包及包内SDK双模式/CLI/细SSE/4 failfast/12完整性控制/13生成/T05原件按相同字节继承，**本次未另跑这些独立命令或新打整包**；B09叶711与各叶内SDK/解析用例则真实重跑，B05对原同源13报告本次post0。原11私有T05/历史失败准入不冒新执行，unknown用量不重建；详`inherited-evidence.json`及`regression-matrix.json`。

B02/B04/B08/B09当前外部post2保留：本地无请求SDK/内存假凭据/loopback不是系统凭据、真实DOI/provider或完整模型评测，也不自动恢复其他轮次的旧外部证据。无system Key probe/read/delete、真实provider、正式库或远端操作；用户key.ps1及副本不读/hash/copy。D1政策、24576提交/schema、2048输出、SDK1.4.0/IPC1/Harness2/费用/截止/重试均不改；所有旧grant/余额关闭、保留Key不续权。

### 12.4 状态与下一步

T06本地完成、T07据独立R3限定完成；端口finding为独立限定关闭，R2两P2关闭有效。当前`pendingCodeReview=false`，`allCurrentApplicableOfflineTestsPassed=true`，但`allCurrentRequiredPassed=false`；B09仍review/blocked/needs_evidence，T08 blocked、T09/T10 pending。D2的`readyForRequest=true`仅表示当前本地/代码前置齐备，`status=not_granted`且无执行权限，不能理解为已开窗或已申请获批。下一步准备绑定最终source/build/dataset/完整config、指定system条目只读/探针/保留Key、两合成内容外发、一次collector/首错停、新绝对窗口与累计预算的明确新申请；获得直接授权后才T08，再T09独立证据接受，不自动实测或推进后轮。

父R5完整验收/E01及真实Letter/SSE、未知账/历史风险不由本地结果自闭；ADR003→002、B13与Gates不变，不索延期VM/两端原生/签名发行资源。其他轮次/Gates和原latestGrant/latestRealEvaluation/closedPermissionInput/currentRealIncident保持入场值；不自动Agent/切模型/Git写/B10/Flutter/Actions/Release。当前指针`artifacts/B09/current-fix-1-work.json`与`current-r3-review-sync-work.json`，交接`R3-metadata-handoff.md`；最终变更、绑定和封存见本目录对应文件，哈希不是认证或授权。

## 13. 2026-11-09 UTC：新D2单次真实验收首错停止，会议partial、Letter未执行

### 13.1 新授权、纯本地预检与权限关闭

用户在已说明精确范围/预算/操作/停止规则后明确“授权，开始执行”。不是R3、旧approved JSON、保留Key或旧余额授权。先核对R3原件cf62bec8…/66874字节与R1/R2前缀、HEAD/Git基线、此前2979项封存零漂移；原源码e844/238、实际编译1646/输出135+receipt136、数据集c4e5873b…及完整规范化配置均匹配。SDK收据用的规范化配置JSON哈希为1213235977d89b061cce3150c61a02b41930741357c56c243e3fe86dd35af547，不与analysisCanonical的modelRef哈希互换。

本次维持DeepSeek Flash/OpenAI-completions/HTTPS官方根、contextWindow32768、既有四项pricing和精确system条目；仅两MIT自造PDF选定解析/证据/提示外发、指定Key读取和可用性探针、保留Key。一次collector、两case合计最多8请求/每响应2048输出/总65536tokens/配置估算USD0.10/操作60000ms，预检后新窗 **18:55:16.541Z～19:25:16.541Z**。没有独立试探模型请求、第二collector、重跑Letter或换端点/提限；Key不进聊天/argv/env/日志/库，不读/hash/copy Key脚本。

唯一注册入口为核验Node24.22.2运行`node_modules/vitest/vitest.mjs run --config vitest.live.config.ts tests/live/analysis.test.ts --reporter=json --outputFile <新的自有目录>/live-tests.json`，通过受控环境只提供新授权/输出路径。原90秒测试wrapper、SDK15秒/PDF5秒和全部原断言不变；外层180秒仅进程守卫，未触发，不扩大60000ms操作预算。实际live **1总/0过/1失败/0skip**，Node命令exit1/24987ms；collector操作 **18:55:24.300Z～18:55:41.468Z＝17168ms**，停止点在受管关闭之后。权限和全部名义剩余额度 **18:55:41.543Z** 已关闭，之后只做本地记录/只读准入/声明检查；无Key/probe/delete/provider追加操作。

### 13.2 本次失败事实，不推断不存在的原始候选或旧根因

- 首例`conference-review`有1份 **partial** 结果，0 completed case；宿主候选记录`ANALYSIS_SCHEMA_INVALID`、`ANALYSIS_CLASSIFICATION_INVALID`。outer为`B09_EVAL_ANNOTATION_MISMATCH`；第二例`letter-experiment`未创建case/library目录，未执行，不拼接旧会议成功充两case。
- 比较码为`EXPECTED_D0_STATE`、`EXPECTED_CLASSIFICATION_VENUETYPE`、`EXPECTED_CLASSIFICATION_ARTICLEFORM`、`EXPECTED_CLASSIFICATION_RESEARCHTYPES`。D0期望reported、当前unknown；预期conference/review/review未达标。最终venueType的journal仅来自既有synthetic-publisher-fixture，不能说模型直接选择了journal。
- 最终7个claims中metadata/background/methods/results/D0为unknown、missingEvidenceReason=analysis_not_established；limitations/D1为reported，有2个citedClaims。最终持久化结果的`validation.schema=passed`是降级后结构合法，不等于候选通过或科学正确。
- 原事件只保存tool名称/序号/isError，未明确存原始结构化submit参数；result/receipt亦无原始候选。当前能确认宿主校验类别及比较失败，不能由处理后的unknown回填具体误字段、断言模型/提示/schema哪一层是已证实根因，更不能为取证盲目追加收费调用。
- PDF预检实际close **163.4681ms/code0**；worker侧session-ready1033ms、settled13135ms，host侧实际worker-close13292ms/code0/signalnull。不同origin不能相减当统一单调时间；一个successful SDK receipt中workerExited=true、无持久session/context/extension。3次工具为get_paper_metadata/read_evidence_blocks/submit_analysis，tool-end均isError=false；宿主候选拒绝不是工具调用异常。没有本次MODEL_OUTPUT_LIMIT或MODEL_TIMEOUT，不证明未执行Letter的旧SSE问题或历史SDK/PDF触发已解决。
- 独立Node读回保存的partial、7 AI revisions、allAI=true、integrityok/FK0；不是completed或科学质量通过。原collector的20份artifact绑定及授权副本哈希只读核对一致，原failed报告/库不回写。直接只读`tools/verify-b09.mjs`实际exit2/`B09_EVAL_REPORT_INVALID`。

### 13.3 完整已知用量与旧unknown分账

本次完整收据与phase一致为 **3请求/3工具/20315tokens/配置估算USD0.005264136**，totalsKnown=true。usage为input8162、output2297、cacheRead9856、cacheWrite0；2297是3响应合计，不证明单响应2048耗尽。配置估算不是供应商账单，未做账单访问；本次因完整usage已知，不套用旧整8/65536/USD0.10未知用量预留。未用名义额度全部关闭，不能继续发5次；旧unknown、其保守预留和所有closed grants原样保留，不回填/退款/续权。

### 13.4 仅10份元数据及真实当前声明回归

产品、公共测试、映射、依赖、SQL、提示词/Harness2、D1、24576提交/schema、2048输出、SDK1.4.0/15秒、PDF5秒、IPC1均不改，无新业务RED。四个实际入口AGENTS/README/ADR010/ADR011先定稿冻结，最后六份交接不在253实际输入内。原正式runner仅增加**本次failed报告到B09只读post**及相应命令记录；旧B02/B04/B08注入清除，B05仍用已审e844原13报告，没有live授权变量。

| 叶 | total/pass/fail/skip | 整叶exit | 外部准入 |
|---|---:|---:|---|
| B01 | 53/53/0/0 | 0 | 无外部post |
| B02 | 151/151/0/0 | 2 | Windows外部报告缺失 |
| B03 | 58/58/0/0 | 0 | 无外部post |
| B04 | 241/241/0/0 | 2 | 真实DOI报告缺失 |
| B05 | 261/261/0/0 | 0 | 沿用同源原13报告，本次只读post0 |
| B06 | 118/118/0/0 | 0 | 无外部post |
| B07 | 135/135/0/0 | 0 | 无外部post |
| B08 | 325/325/0/0 | 2 | 对应双协议provider报告缺失 |
| B09 | 711/711/0/0 | 2 | 本次failed真实报告INVALID；不是缺报告 |

九叶build/types/format/有限secrets/build-repro/tests全0，零skip/todo；59步骤＝55个0＋4个外部post2。三个批次wrapper0，分别335714/261889/250504ms且无outer timeout；wrapper0不是九整叶passed。2053是重叠测试执行次数，不是新增独立覆盖，更不与失败live1或旧1982相加。2241次输入比较、253唯一实际输入均与冻结/当前树一致。

原SDK必测本次正式B09约1798.6769ms、B02约1540.9466ms，status0/signalnull、ready/stopped/main-complete齐备；原B08失败case本次约1622.4825ms通过，`tests/ipc/methods.test.ts`未改。原15000ms/20秒wrapper、隔离/断言/入口/loader不变，未预热、清cache或换环境；正向不证明历史冷启动稳定。

原e844完整1982/69文件、单独711/27文件、7692文件/134组件包及其原生SDK/CLI/细SSE/4fail-fast/12完整性控制、13生成、私有T05 11及历史失败准入均按相同字节证据继承，本次不另跑或新打包；叶内SDK/解析等必测确实新执行。重新枚举238源及校验1646实际编译输入/135输出，receipt仍a8c6466f…，normalized manifest仍69053150…。

私有辅助错误全部保留在tool-events及相应原件：预检前错误换行断言未执行文件修改/产品操作；第一次纯预检错误期待可选allowInsecureLocal显式false，实际规范化器仅true才保留该字段，新helper按精确缺省且HTTPS检查后预检0，不改产品配置；另一次只读摘要SyntaxError及错误期待成功测试日志含native路径，分别按语法与实际叶时间窗唯一产物核对纠正，没有重跑已成功SDK/测试。最早read工具不可用也保留，不安装/升级工具。这些都不是业务RED、SDK故障或真实重试。另两次交接helper误将所选基线当完整Git清单、又忽略构建/源码重叠，失败后停止该检查并保存最小集合诊断：372绑定实际含252个Git可见项及120个仅构建项；136构建/receipt项有16个同时是Git源码/资源。当前295个非Key Git路径另有43个不在所选基线，不能伪称其均有逐文件入场哈希；功能238重枚举、实际253输入、所选372绑定及Git快照分别核对。该纠正不重跑产品/SDK或真实调用。

### 13.5 当前状态与交接

R3未变e844代码/本地证据接受、端口finding关闭和R2两P2关闭有效，不制造未变代码循环独审。T06本地completed、T07限定completed；**T08blocked、T09/T10pending，B09仍review/blocked/needs_evidence，allCurrentRequiredPassed=false**。新阻断`B09-FIX-1_D2_CONFERENCE_PARTIAL_ANNOTATION_MISMATCH`待离线证据分析，未据单次失败自评新增P2；D2是“已授予、执行一次、失败关闭”，不是“从未授权”，也不是可继续执行。旧L03/I03/L04/L07编号分列历史/未来新授权边界，不把旧SSE/unknown说成本次失败。

先交用户决定最小离线定位/整改范围，不自动改变提示/校验/金标准/限额或再收费；实质变更仍需RED/最小实现/当前回归及独审，新真实尝试另需直接授权。T09须未参与实现/执行的独立上下文，不能由本会话关闭父R5完整验收/E01或批准Gate。ADR003→002/B13、其他轮次/Gates/平台和延期资源不变，不自动Agent/切模型/Git写/后轮/Flutter/Actions/Release。

原件与交接：`artifacts/B09/B09-FIX-1/20261109T184801Z-d2-real-evaluation/`下的intake/user-authorization-record/preflight/authorization、live-command/live-tests/live/report/phase/receipt/result/comparison/readback、permission-closure与budget-ledger-closed、real-evaluation-evidence-summary、九叶原件/regression-matrix/inherited-evidence/current-code-identity及最终handoff/seal。哈希不是身份认证或授权；有限模式扫描不是完整秘密审计。

## 14. 2026-11-10 UTC：D2候选语义契约离线诊断（未实施修复）

### 14.1 入场与范围

用户要求“检查错误原因”。本次仅只读原失败产物/代码、在自有目录复制原自造库后只读检查，以及不含SDK、网络或系统凭据的纯本地机制对照；未授权或实施产品/公共测试/提示词/schema/映射/依赖/限额修改。入场复验原D2的3027项封存零漂移、HEAD/diff/空index与交接相符。功能仍e8447c30…/238源/1646编译/135输出＋receipt136，R3限定接受范围不扩大。

### 14.2 已能确定的实际拒绝机制

原单次attempt同时返回`ANALYSIS_SCHEMA_INVALID`与`ANALYSIS_CLASSIFICATION_INVALID`。对照[validator.ts](../../../services/host/src/analysis/validator.ts)89～221行：安全JSON、24576字节、AJV结构及文档版本绑定的失败均立即返回**单个**错误码；两码并存证明已越过这些检查，进入后续业务语义检查。因此这里不是“JSON无法解析/缺必填字段”的结构性失败。

- 至少一条claim触发135～141行：`unknown`却携带非null文本或非空numbers，**或者**`reported`却没有非空白文本。不能据现有产物选定其中哪一分支/哪条claim。
- 至少一个分类标签触发201～206行：`normalizedValue`与`normalizeAnalysisLabel(dimension, rawValue)`不一致。不能恢复具体维度或原始/规范化字符串。
- [orchestrator.ts](../../../services/host/src/analysis/orchestrator.ts)147～155、184～195、252～256行仅在整个候选通过时接纳AI分类；失败时只保留可用分区，其余补unknown。故**一处claim或分类错误即可让全部AI分类缺失**；最终journal来自既有`synthetic-publisher-fixture`，不是模型直接把会议判成期刊的证据。
- 原解析七块均存在，result明确selectedBlockCount=7/indexTotal=7/truncated=false；D0原文确有数据声明链接。保存的模型末尾摘要也提到D0和conference/review/review，但自然语言摘要不等于结构化提交，不能据此宣称候选字段正确。
- `partial`本身不是本次标注比较的失败条件。[比较器](../../../tools/b09-analysis-check.mjs)147～210行失败在D0声明状态及三个**模型来源**分类；[只读准入](../../../tools/verify-b09.mjs)130行允许completed或partial。无需伪造未知内容来追求completed。本次无MODEL_TIMEOUT或MODEL_OUTPUT_LIMIT，不由此关闭未执行Letter或历史启动/SSE风险。

### 14.3 已证实的规则表达缺口与13项机制对照

[候选schema](../../../packages/contracts/schema/analysis-result.schema.json)允许state与nullable text/numbers独立组合，未表达上述状态交叉条件；label的rawValue/normalizedValue只是字符串，没有各维度的规范化值/别名规则。[受信概览提示](../../../packages/harness/prompts/overview.md)仅要求unknown/not_reported及保留raw/normalized值，没有[归一化器](../../../services/host/src/analysis/classification.ts)13～56行的精确映射；detail提示和审计system prompt也没有补齐这些规则。当前工具接收仅表示`hostValidationPending=true/persisted=false`，不是宿主业务验收成功。

私有对照使用**当前绑定编译模块**、原自造解析文本但明确替换的诊断ID/元数据，以及**内存假Model/假receipt**；没有运行真实SDK、ModelService、provider或持久化产品成功结果。执行实际生产工具schema、validator、orchestrator与可信比较器纯函数，13/13断言通过：

- 四类状态/内容冲突能通过工具/候选结构schema，却被宿主语义校验拒绝；已知正确的空unknown和大小写别名仍通过。
- 合成例`topics: synthetic benchmarking → synthetic_benchmarking`、`venueType: conference paper → conference`符合当前工具字符串schema，但不符合宿主精确归一化。**这两个值仅是机制对照，不是本次真实模型的已恢复输入。**
- 结构缺字段会早退为单一schema码，不能产生原二码组合。
- 三份不同合成候选分别有5、5、1个无效分区（可用分区2、2、6），却产生同一语义结果投影，并匹配原失败的状态/分类值/四个比较码。这证明**不能从五个unknown卡片反推出五个分区都填错，更不能还原具体原值**。
- 合法缺证/unknown的正向对照仍可为partial且标注比较通过。上述13项是私有机制检查，不是新增公共业务RED、完整SDK/真实模型验收或原1982/711用例的重跑。

### 14.4 原件、命令与证据边界

在原库副本以`DatabaseSync(readOnly:true, allowExtension:false)`检查36个存储JSON容器及一个解析JSON附件，未发现显式结构化提交键；原result/receipt/tool-events及保存代码路径也没有提供原submit参数。原库/旁文件前后hash相同、integrityok/FK0；不声称做过空闲页、进程内存或远端账户恢复。原始正文/Key不会为补证而新增默认日志。

| 本次私有命令记录 | 实际结果 | 范围 |
|---|---|---|
| inspect-owned-library | exit0 / 458ms | 只读自有副本；可选块投影误用逻辑表名，原输出保留 |
| extract-known-evidence-blocks | exit0 / 142ms | 按已发现的物理表名定点提取7块，原库仍不变 |
| candidate-mechanism-controls | exit1 / 1750ms | helper错把全collector 60秒传入单分析上限45秒；在假Model调用前拒绝，不是产品RED |
| candidate-mechanism-controls2 | exit0 / 636ms | 仅helper改为既有45秒上限，13项纯本地对照通过 |

原helper、日志及纠正保留；未改产品45秒/SDK15秒/PDF5秒/collector60秒或20秒SDK测试wrapper。较早只读shell `$defs`插值误投影已改用直接JSON读取纠正，技能文件不可读未绕过沙箱/安装工具。证据根：`artifacts/B09/B09-FIX-1/20261110T001805Z-d2-candidate-diagnosis`，核心为`diagnosis-summary.json`、`mechanism-controls.json`、`owned-library-inspection.json`和`tool-events.json`。假receipt的计量/workerExited不是实际消费或退出证据，不与原真实3请求/20315tokens/USD0.005264136相加。

### 14.5 当前处置

本次确认了**宿主拒绝的规则类别及未完整告知模型的契约说明缺口**，不是已经恢复真实候选或证明模型为何选择具体字段，也不是产品修复。建议下一步经用户确认后，最小对齐受信提交规则/字段说明与现有状态及归一化要求，并补充有界、非正文的校验原因/位置诊断；不放宽宿主校验、修改金标准、丢弃证据或提高预算来换GREEN。实质修改仍先业务RED/最小实现/当前回归和必要独审。

仅更新六份非声明交接元数据；四冻结入口、253实际声明输入、产品/公共测试/映射/构建均不变，因此不重跑九叶、全源1982、单独711或包/13比较，也不把继承证据冒称新执行。原D2 failed报告/权限关闭/完整usage、R1～R3及父R1～R6均保留；B09仍review/blocked/needs_evidence，T08blocked、T09/T10pending。所有真实授权和余量仍关闭，Key保留，本次零模型/SDK/凭据/网络，不自动修复、Agent/Git/Gate/后轮。更新后的输入/历史封存对账及交接校验见同根`handoff-validation.json`，不是轮次批准。


## 15. D2候选规则说明与非正文诊断整改（本地验证完成，待新源独审）

### 15.1 入场与初次相关GREEN历史

以下为当时实施阶段记录，后续实际回归/包/声明及当前边界以15.2–15.6为准。

用户要求“执行修复，注意修复不要引发新的问题”。本次只按§14确认的规则说明缺口和有界诊断范围实施，不恢复/猜测原候选，不放宽宿主接受条件、金标准、权限或预算。新工作根：`artifacts/B09/B09-FIX-1/20261110T020736Z-candidate-contract-fix`；入场核旧封存、HEAD/diff/index及核验Node，原件保留。

新增候选副本description、既有归一化规则只读披露、共享原状态谓词与纯非正文观察；内部审计资源Harness3与实际candidateSchema摘要进cache，旧结果schema/历史保持。collector只在原返回/finally保存旁证，无新运行时派发sink/原始候选/重试。详ADR010/ADR011最新增量及工作根repair-design.json。

TDD1为84总/14过/70断言失败/0skip/0setup errors，实际SDK假响应两个新增规则断言失败，首SDK耗时13953.1423ms仍在原15秒内。最小实现后84/84；补强诊断整体序列化前的字节预算及缺构建产物拒绝，TDD2为139/135/4/0，之后四相关文件268/268。新Anthropic固定假响应亦仅证明SDK发送说明，不是模型遵循、提交成功或真实供应商。typecheck0；脚本错误prompt锚点断言在提示/manifest写入前停止，原件及分步纠正记录保留，不充业务RED。

当前完整源码、独立B09目标、新Windows包/原生SDK/CLI/失败守卫/完整性/旧历史读取/13解析、原Harness九叶仍须执行和绑定；本段不沿旧1982/711/包/13声明通过。结果将在本节按实际追加。T06进行中，T07需新源复审；T08旧D2failed/closed，T09/T10pending。原R2/R3结论限旧目标不撤销也不扩到新源。

所有真实grant/余量继续关闭，本次外部provider及system Key操作0，不读/hash/copy用户Key脚本，不新增Agent/Git写/后轮/Gate/发行权限。ADR003→002及B13边界不变（ADR003在前）；最终允许直接申请新真实窗口与否仍以本轮验证及独审为准。

### 15.2 新说明容量回归与失败处置（不隐去中间失败）

- 初次目标28文件788总/786过/2失败：原thinking边界用例提前得到MODEL_CONTEXT_LIMIT，另原无请求SDK用例在15秒止于sdk-import-start，ETIMEDOUT/SIGKILL。后者原件见sdk-current-native-failure.json，根因仍未知，不能归到说明开销。
- 对前者按原未改fixture作私有尺寸观察：说明增加2756 bytes，第二body31866+2048超过原32768，而去description后29110+2048未超。先新增公共≤1536-byte保护形成77/76/1真实RED，再无损分区原30映射为24个identity值+6个alias并精简说明，实际增量1534；原安全测试/上下文和token限额不变，三文件169/169。私有观察仅尺寸/计数、无请求正文，不是现场重放或科学验收。
- 首全源2061/2060/1唯一失败为migration-text.test.ts的隔离构建fixture漏列新必需candidate-rules模块。只同步该合成fixture，不改SQL、LF/CRLF身份、构建门禁、原30秒构建/90秒case限时或预期。
- 首format失败（提示Markdown及改名测试）已保留并按LF/Prettier规范化、重算manifest资源hash；猜错prompt锚点、package1把旧包runtime目录误当带runtime-receipt.json的官方cache等helper失败亦保留，不充业务RED。package2改用原成功打包命令的既有B02缓存，Node字节仍1c3313…；未换控制端执行器、下载/安装、修改旧包或放宽检查。

### 15.3 当前精确目标与源码验证

当前来源`ac1e74f776c7bf9bdc41d3f5387860ae71cf7fff2fd3fa5ae5b111b9dd6b1a7d`：240源/1647编译输入/137输出+receipt138；receipt `4d8558c2c2a616f47419018e21d0e8517b94a7b15c68eed788a0e7f708789dc5`，normalized manifest `5bed5a8f807c9acf9b272a21706b7739c47a8d269ace8a0d56701c8fd046fad6`。完整实际70文件 **2061/2061**、独立B09目标28文件 **789/789**，零失败/跳过/todo；build/types/format/有限secrets/repro均0。之后九叶及final-source-check重新枚举当前输入/输出与新包，绑定一致，不用中间1707a9…冒最终。

相对e844的1982净增79：candidate-contract77、Anthropic wire1、缺必需构建输出拒绝1。具名出现多重集1979原名保留、3个版本/候选说明标题作对应替换、82新增出现/3旧标题移除，见named-test-occurrence-delta.json；不声称旧1982标题逐字全留，也不把重复执行相加。原response-integrity、sdk-session、bootstrap/pi-adapter未为回归改断言/限额/加载路径。

原15秒SDK在本次最终完整/目标分别1696.9554/1595.6355ms、正式B09/B02分别1917.9882/1583.1001ms通过；实际status0/signalnull/ready/stopped/main-complete。旧目标超时、full1及各RED原件保留；恢复不是历史启动根因修复、冷启动稳定或独立风险接受，若新必测失败仍blocked。

### 15.4 新包、兼容与旁证（均非真实provider）

- 新Windows后台 **7694文件/134组件**，中文空格/`&`目录，实际包内Node24.22.2/SQLite3.53.4。SDK默认/diagnostics模式1903.8854/1903.1244ms；两MIT PDF、两协议4loopback请求、4CLI/16方法、缓存、人工四字段/分类/notes保护、独立SQLite读回2papers/2runs/14cards/14AI revisions、integrityok/FK0及payload前后hash通过。
- 双协议800000-byte细SSE控制、4项失效即停、12项接收完整性（8负/4正、13HTTP、12实际host close及独立读回）新执行通过。正向是ModelService候选暂存，不冒自动发布；CLI另验证发布。单次write不保证TCP分块，合成usage不代表账单/真实耗尽。
- 包内新validator与入场旧validator对186组合成输入的完整返回投影一致，覆盖原30映射/状态/错误/分区等；不是原候选重放或穷尽证明。实际新包读取旧Harness2结果结构及旧D2自有库副本paper.open：1run/7cards/7revisions保持、独立Node integrityok/FK0；仅副本可更新lastOpenedAt，原库/结果与包hash不变，不重分析、不调用模型/凭据。模型归一化规则、持久化两schema原字节及宿主接受语义保持。
- 同源控制端13解析报告新执行通过并供B05只读post；不是包内13篇或真实论文质量。T05八公共文件204项包含在2061内，11项私有生产catch/budget/recorder控制重新执行；既有unknown账/已知D2账不改，不把私有186/11/13或包内控制加进源码计数。

### 15.5 原Harness声明回归

四入口先冻结；九个原叶按npm/核验Node/原配置实际执行。实际255唯一路径与2259输入比较匹配，2132为重叠叶执行数，59步骤＝55零+4外部post2；不是2132项独立新增覆盖。三批wrapper exit0/356132、283969、240443ms，无outer timeout；wrapper0不等于四blocked叶通过。

| 叶 | 本地测试 | 叶退出/外部post |
| --- | --- | --- |
| B01 | 53/53 | 0 |
| B02 | 152/152 | 2：当前Windows外部准入报告缺失；本次包验证不替代另授权系统凭据项 |
| B03 | 58/58 | 0 |
| B04 | 241/241 | 2：LIVE_DOI_EVIDENCE_REQUIRED，不重开旧网络预算 |
| B05 | 261/261 | 0：新同源13报告只读准入 |
| B06 | 118/118 | 0 |
| B07 | 135/135 | 0 |
| B08 | 325/325 | 2：当前真实provider报告缺失 |
| B09 | 789/789 | 2：明确指向未改的旧D2 failed报告，仅作拒绝控制，B09_EVAL_REPORT_INVALID；不冒当前成功证据 |

当前六份收尾元数据不在255实际输入内；不为它们重复测试，收尾后复核冻结/源构建和差异。回归矩阵、实际输入、原始命令/退出码/日志、指纹及封存见本工作根；有限秘密扫描/hash不是完整安全审计、身份认证或授权。

### 15.6 待独审交接与停止边界

本地实现及T06适用回归已补齐，**T07对ac1新源仍pending，T08仍blocked，T09/T10 pending，B09仍review/blocked/needs_evidence**。R2两P2、R3端口限定接受均保留其旧目标，不能覆盖新候选说明/诊断。当前SDK失败与恢复证据也须新独审处置，不自称关闭历史根因或父R5完整验收/E01。

新复审重点：候选schema仅description、30映射派生及状态谓词等价；1534-byte说明开销与原边界；有界/无正文/不触getter的诊断及collector首错/收据/权限不变；Harness3/cache/旧历史；所有中间失败、当前源/包/声明绑定。交接入口为本工作根`T07-candidate-contract-review-handoff.md`，不得自动拉Agent或把实现自检当独审。

旧D2仍3请求/20315tokens/配置估算USD0.005264136的failed/closed事实，Letter未运行；旧unknown账与全额保守预留另列，非消费/新额度。所有grant及名义余量已关，Key保留，本次真实provider/system Key操作0；独审及本地前置齐后仍需新直接授权，不能凭旧JSON/Key/预算重试。ADR003→002/B13、无Flutter/后轮/Git写/Actions/Release/Gate批准边界不变。

### 15.7 后续实测路由

用户随后要求“先进行两例复测”，将实测放在独审前，不豁免独审。已在同一ac1源码按新单次授权执行；首例又partial，宿主码改为ANALYSIS_CONDITION_MISMATCH，按首错停止Letter，权限及余量已关闭。当前实际结果以§16为准；§15本地修复/2061/789/新包等仍是其原执行证据，不由此次failed实测改写为通过或新执行。

## 16. 用户优先两例复测：首例数值条件校验失败并关闭授权

### 16.1 新指令、入场与单次范围

用户直接指令“先进行两例复测”，承接已明确的新授权要求，选择先实测后独审。本次只按原两个MIT自造case、指定既有DeepSeek Flash/OpenAI通道/system条目只读及可用性探针/保留Key，另开单次预算：8请求、每响应2048输出token、总65536token、配置估算USD0.10、collector60000ms；原每case40秒、SDK15秒/PDF5秒、原注册test90秒及外层180秒不变。不是旧grant或任何名义余额续用，不自动Agent、换模型/端点或批准Gate。

新根`artifacts/B09/B09-FIX-1/20261110T054339Z-candidate-retest`。入场9288封存零漂移，HEAD41932363…/非Key diff1383884字节341df70c…/index空匹配；纯预检exit0/6828ms，核ac1/240/1647/137+receipt138、255输入、数据集c4e5873b…与规范化配置12132359…、Node1c3313…，未初始化SDK/PDF或读取Key/probe/发模型请求。R3原件未改，但只接受旧e844；本次明确登记当前ac1独审pending、用户先测试的次序决定，不伪称T07已过。

### 16.2 唯一一次原注册运行与关闭

新窗 **2026-11-10T05:46:08.572Z～06:16:08.572Z**，只执行一个`tests/live/analysis.test.ts`注册collector。原命令exit1/21466ms/outerTimedOut=false；live **1总/0过/1失败/0skip**。操作 **05:46:15.560Z～05:46:29.948Z（14388ms）**，受管关闭后再本地封存；外层finally **05:46:30.036Z** 关闭全部权限和未用额度。没有第二collector/之后Key或provider操作，Key不删除。

仅`conference-review`为partial/comparisonPassed=false/independentReadback=true；`letter-experiment`的case及库目录均未创建。首错策略保持，不能称两例均完成或拼接旧成功。

### 16.3 当前失败证据与诊断边界

- outer仍B09_EVAL_ANNOTATION_MISMATCH，但本次宿主唯一候选码是 **ANALYSIS_CONDITION_MISMATCH**，不是旧状态/内容与分类归一化二码。
- 新非正文candidate诊断为inspected、issueCount0、issues空、无截断；它只检查状态表达/精确归一化，不检查数值条件、证据/绑定或科学正确性，所以0不等于宿主通过。
- 该宿主码精确表示：至少一个非null的number.condition不是其选定numeric evidence quote的精确子串。原候选/原condition与quote未在该旁证中保留，当前不能指认具体错误值、断言模型三种分类分别错误，或认定新的产品根因已定位。
- 本次D0为reported、原D0比较项未失败；剩余比较码仅EXPECTED_CLASSIFICATION_VENUETYPE/ARTICLEFORM/RESEARCHTYPES。宿主保留“整候选通过才接纳AI分类”的原语义，故候选整体失败可使三项都缺失；最终publisher journal不是模型选journal证据。
- 最终metadata unknown，其余六分区reported/citedClaims6/claimCount7；schema passed只是降级结果结构合法，evidence missing/numbers unknown/semantic not_manually_verified，非原候选或科学质量通过。
- 实际submit_analysis工具1次/tool-end isError=false只是候选工具ACK，非宿主接受。完整receipt **2请求/11098tokens/配置估算USD0.003842772**，其中input5603/output1783/cacheRead3712/cacheWrite0，totalsKnown=true；这是合计/配置估算，非账单，旧unknown账与保守预留不回填或退款。
- worker自身session-ready1067ms/settled10090ms；host自身worker-close10265ms/code0/signalnull，不跨origin相减。receipt workerExited=true、sessionStored=false/context0/extensions0；无phase拒绝/截断。本次未观察SDK timeout或SSE output-limit，不证明历史启动或旧Letter风险已修复。
- 原独立读回partial/7 AI revisions/allAI/integrityok/FK0；21个collector文件hash吻合、原report/授权/库不改。只读`verify-b09`对本次failed报告实际exit2/B09_EVAL_REPORT_INVALID。

### 16.4 状态、继承与后续

本次只上述真实运行及六份非声明收尾文档/指针，**没有产品、测试、依赖、schema、提示词/Harness3、映射或构建变更**。实际source/build重枚举和原包payload复核通过；255冻结输入保持。§15完整2061/目标789、7694文件包/各原生控制/13解析/九叶本地及T05/186控制按同字节继承，不新跑或叠加本次live1，旧formal B09的历史failed-report post不改成本次执行；本次只读准入单列。

B09仍review/blocked/needs_evidence，T08仍blocked，当前ac1的T07及T09独审仍待完成，父R5/E01/旧风险不自闭。新首例条件问题须基于现有证据离线处置或交独审，不能因还有预算/未到expiresAt就重试，亦未自动授权新的实现修改。后续真实操作须新直接授权。本次及全部旧grant/余量均关闭，保留Key；ADR003→002/B13、延期平台、无Git写/后轮/Flutter/Actions/Release/Gate批准不变。

### 16.5 后续用户一次重试决定

用户又明确要求新测试首错后可重试一次，重试完整通过可记用户允许通过；新一次组的累计预算/实际两次失败及原因检查见§17。§16原一次failed/closed不重标、不复用余额。

## 17. 用户允许一次重试：两次均数字校验失败，停止并检查原因

### 17.1 新决定与执行边界

用户原话：“重试测试，放宽要求：首错发生后，重试一次，若重试通过，仍记为用户允许通过；若仍不通过，检查错误原因并报告”。本次按两个完整case为原注册测试单位，最多首次加一次重试；不拼接不同attempt的成功case。重试成功才可标“用户允许重试后通过”，不抹首次失败或替代独审/Gate，也不放宽源码/SDK必测或其他轮次标准。

新两次**累计**仍为8请求/65536token/配置估算USD0.10/操作60000ms，每响应2048不变。原collector/测试/schema/黄金比较/SDK15秒/PDF5秒不修改；每次原collector仍首错即停，私有外层只依据新用户决定，在已知完整用量、剩余额度及共同截止内至多发一个新的扣减子授权。未知用量保守预留，取消/到期/漂移/预算不足不重试；不复开旧grant或增加预算。

新根`artifacts/B09/B09-FIX-1/20261110T074554Z-bounded-retry`。入场2446封存/HEAD及diff/index无漂移；纯预检0/7310ms、24项纯重试策略控制通过（不是业务RED/供应商验证）。新窗口2026-11-10T07:55:41.812Z～08:25:41.812Z；两次原注册collector各live1/0/1/0skip，均exit1/outerTimedOut=false。controller exit0/39676ms只是控制流程结束，不是测试通过。

### 17.2 真实两次结果与关闭

| 本次attempt | 操作UTC | 宿主候选失败码 | 完整用量 | 结果 |
|---|---|---|---|---|
| 1 | 07:55:49.064～07:56:01.912，12848ms | ANALYSIS_NUMBER_MISMATCH | 2请求/10840token/估算0.0036240719999999995USD | conference partial/比较失败；Letter未执行 |
| 2（仅一次重试） | 07:56:09.028～07:56:20.994，11966ms | ANALYSIS_CONDITION_MISMATCH、ANALYSIS_NUMBER_MISMATCH | 2请求/10571token/估算0.003443472USD | conference partial/比较失败；Letter未执行 |

第二次原授权上限扣减为6请求/54696token/估算0.096375928USD、timeout39934ms，并由共同绝对截止约束，不是第二份8/65536/USD0.10。两操作跨度31930ms，累计实际 **4请求/21411token/配置估算约USD0.007067544**；精确十进制求和为0.0070675439999999995，普通JSON浮点投影另存，不改原两收据，也非账单。

**07:56:21.093Z全部本组权限和未用额度关闭**，Key不删除；没有第三次调用/之后Key或provider操作。两个failed报告只读准入均exit2/B09_EVAL_REPORT_INVALID。用户允许通过条件未触发，不能标通过。两个attempt都有21文件hash吻合、工具submit_analysis各1次/ACK非错误、正常worker settle/host close0、7AI revisions独立读回/integrityok/FK0；这些不等于候选或科学通过。

两次新旁证均representation-only/inspected/0问题/无截断，只覆盖状态表达及归一化。数字与证据/条件规则不在其scope，因此0不是分析成功。两次比较均EXPECTED_REPORTED_NUMBER以及venue/article/researchTypes三项；D0 reported且未失败。整候选失败仍不接纳AI分类，不能据比较码断言三种分类分别被模型判断错。

### 17.3 错误原因：已确认与不能确定

已确认失败发生在**模型正常返回后的宿主数值/条件验证**，本次没有观察到MODEL_TIMEOUT、SSE/output-limit或预算耗尽。实际自有SQLite仅复制后readOnly/allowExtension=false核对，两次7/7证据文本均与自造annotation逐字相同，results和D1均包含`2.0 s under Condition R`；selectedBlockCount/indexTotal7、truncated=false，原库/旁文件前后hash不变，不是目标原文缺失或本次上下文截断。

原校验规则要求rawText在所选quote中覆盖完整数字跨度；normalizedValue非null时，rawText还须符合纯数字语法且数值相等；condition非null时须为所选quote的精确子串。数字字段schema目前只有类型/长度，claim.numbers只有“retain numbers/units/conditions and same-excerpt evidence”等总述，未逐项解释这些交叉条件。**这证明有表达/定位缺口，不证明已恢复本次具体错值。**

执行当前编译模块的10项纯离线合成机制控制（544ms/exit0、fetch/真实SDK/Key/provider0），三种不同假设——raw含单位但normalized非null、将原`2.0`缩成`2`、normalized数值错误——均产生与首轮相同的粗失败投影；另一个混合假设产生重试相同投影。原拒绝candidate、具体raw/normalized/condition和选定quote未保存，不能选择其中一个当已证真实根因或把模型末尾总结当原参数。私有fake receipt/模型stub不是实测账务或进程证据，不计2061用例。

还观察到**已有引用选择顺序敏感点**：同一block、同一组合法引用（短`2.0 s`和含Condition R的完整quote），仅交换引用顺序，宿主从拒绝变成接受。原因是先选择第一个匹配raw数字的quote，再检单位/条件，而不检查后面的完整支持引用。该numericText/数字验证代码区域与candidate修复前源码LF规范后完全一致，不是这次提示描述修复新引入；需独立评估/处置。**不能证明该顺序点造成真实两次失败**，原始候选未留。私有报告中的false仅意为“不作因果主张”，以clarification中null/unknown为准，不解释为已经排除该原因。

### 17.4 当前状态与交接

本次不修改产品/测试/提示词/Harness3/构建/依赖/契约/黄金值。源码仍ac1/240/1647/137+receipt138，实际重枚举/原包payload验证通过；255冻结输入不变。仅六份非声明元数据及指针收尾，旧2061/789/7694包/13/九叶/T05精确继承，不新跑或把24策略、10机制、2次live叠加为完整覆盖。

B09保持review/blocked/needs_evidence；新数字规则/引用顺序观察待处置与独审，T07/T09及完整两case成功仍缺，T08blocked。当前新授权/全部旧授权/名义余额均已关闭。后续应先明确数字字段说明、有限数字规则诊断及引用选择策略，不继续收费碰运气；本次仅检查原因并报告，没有自动实施代码修复或给予新provider/Key权限。ADR003→002/B13/历史SDK风险、父R5/E01及无Agent/Git/Gate/后轮/发行边界保持。



## 18. 数字契约与单条完整引用离线整改（2026-11-10，本地候选已实现，当前正式回归受阻）

用户“处理吧”仅授权本次离线修复及必要当前回归，不授权真实provider/system Key/probe/delete或任何旧grant/额度复用。前§17两次失败/账/关闭与原具体候选未知保留。入口封存2526项、HEAD/非Key diff/index和ac1绑定匹配；本次新工作根为`artifacts/B09/B09-FIX-1/20261110T101830Z-numeric-contract-fix`，设计见repair-design.json。原SDK风险与独审、两case/E01缺口仍开放。

公开numeric-contract及原三SDK fake-fetch wire控制初次93/42/51含两个Vitest表参数和十个stale clone夹具错误，已保留并单列不充业务RED；只修夹具后93/52/41真实断言RED，零skip/初始化错误。最小改共享数字谓词、单条完整引用选择、字段说明与独立有限旁证后，三文件170/170及typecheck通过。源码/映射已变化，旧2061/789/包/九叶只保留历史，此入场/初始GREEN时完整/目标/新包/声明验证尚待逐项记录，不能据170宣布本轮通过；后续实际结果见下文，正式B09必测失败优先。

当前引用修复不会跨quote拼接数字/单位/条件，不减少证据/原数字跨度/严格归一值/完整单位/精确条件要求。原quote真实性/文档/PDF/parse绑定仍宿主校验。原有规则与numericText/unitText原逻辑移入共享模块；新数字观察仅候选内一致性、无受信source，零issue不是宿主/财务/科学通过。持久化schema/SQL/IPC1/Harness3资源不改，真实候选说明digest使旧cache隔离，≤1536 wire增量及全部原安全/预算保持。具体边界见ADR010/011最新增量；最终代码/证据必须未参与实现上下文独审。


### 18.1 实现、源/缓存与业务RED

- 最小修改`candidate-rules.ts`、`validator.ts`、`b09-analysis-check.mjs`及对应测试/映射：原numericText/unitText原逻辑共用；数字原文跨度、纯数字规范值语法和严格等值、单位完整词面、条件精确子串保持。在已提交同block引用中要求**存在一条完整支持引用**，不按首个raw匹配项决定，也不跨quote拼接/借未引用全文。个别引用分别含unit/condition但没有完整quote仍拒，固定number_same_excerpt旁证映射到原UNIT/CONDITION失败码；其他宿主绑定、quote真实性、整候选分类接纳及partial规则保留。
- 私有候选schema说明现在明确rawText/normalizedValue/unit/condition/null与同quote要求；保留全部原状态/分类规则，实际SDK两族三控制证明说明到达请求，不证明服从。实际wire说明增量**1531≤1536 bytes**，不抬32768/2048。Harness3 prompts/manifest、持久化两schema、SQL/IPC/SDK1.4.0/依赖/预算原字节或限额不变；仅实际candidateSchema摘要改变cache，旧H2/H3结果可读，不删历史。
- 新独立candidate-numeric-consistency-only观察共用数字谓词，但没有受信source；伪quote也可零issue。它不检查文档/quote真实性、scope、其他宿主规则或科学含义；固定规则和零基索引/最多64项与计数，不含原数字/单位/条件/quote/ID/路径/Key，不替代旧representation-only、不制造receipt或模型重试。原collector活动性/首错/finally顺序保持，早错null。
- 修正夹具后的真实RED **93/52/41/0skip**，最小实现后三文件 **170/170**；第一次93/42/51含2个表参数TypeError和10个stale source clone正向误判，失败原件保留、不充业务RED。公共新增79项，旧2061个具名测试出现全部保留，无删名/跳过。

### 18.2 当前已执行正向与包/兼容边界

当前功能指纹 **`2e04311d0c699754c1d7b274c45a66b65c98c5cb25e1c450e4a90f03576a0363`**，**241源/1647编译/137输出+receipt138**；receipt SHA `a92f81287f75087389bdf495528fd48883252c93092081fed9e2e07a8af9a6b2`，normalized manifest `0054220f95ead8d023ef5743ea81d9aff379fa6f387113616a3e56c31d23cc0e`。入场ac1相比只有两个编译输入和四个.js/.d.ts输出改变；SDK/原验收/response_bytes原用例、bootstrap/pi-adapter及所有外部编译输入未改。此不证明超时根因与变更无因果关系。

构建/类型/格式/有限秘密/重复构建0；完整**71文件2140/2140**，B09单独目标**29文件868/868**，零fail/skip。原15秒SDK在上述两次实际native为2379.3524/1783.3909ms、status0/main-complete；不是后续正式叶通过或历史根因修复。

新**7694文件/134组件**Windows后台在中文空格/&路径，以实际包内Node24.22.2/SQLite3.53.4执行SDK默认/diagnostics、两MIT PDF/双协议4loopback/4CLI16方法/缓存人工保护/独立读回、两族800000-byte细SSE、4fail-fast、12完整性控制（8负4正/13HTTP/12close）并核payload。新同源13解析、T05八公开文件204项（包含在2140中）与11私有catch/budget/recorder控制已执行；不叠加覆盖、不充真实供应商/Key/干净OS/三端原生或科学验收。

当前包186项原验收投影对照相同，另8项明确测试允许的引用选择变化/拒绝，不能把它们说成旧新穷尽等价：完整quote六排列均接受（旧四种误拒），两种拆分quote仍拒。当前候选schema/cache与ac1隔离；H2/H3原失败库仅操作新自有副本，paper.open及包内Node独立只读均integrityok/FK0/1run/7cards/7revisions，正文/原库/原result与包hash不变，fetch/SDK/凭据0。

### 18.3 私有兼容检查超时与限定恢复（非产品RED）

首次numeric-compatibility在180秒outer被停止，原件/命令/无最终report保留；两个独立SQLite读回文件约6.4秒已写出，后续范围缩至原件/包hash/报告，不能指认具体原文件或OS原因。只读分离末段核对原库及7694包文件，65.844秒通过。依据此新证据只用全新副本/输出、原186+8/cache/wire/SQLite/完整hash断言和**原180秒**，增加本地阶段/每100文件进度，唯一完整复核3834ms/exit0；阶段显示业务读回约2.12秒、包hash约1.30秒。

这是带阶段日志的私有兼容验证恢复，不是修复了产品或证明冷启动稳定；原超时保留，读取可能自然影响文件缓存，不声称控制OS缓存。未改loader/SDK/环境/期限/正式测试/凭据或调用真实provider，也没有为去除观察器再跑一次。

### 18.4 正式B09必测再次失败，立即停止

四入口在正式回归前冻结，原npm/Harness/Node24.22.2及原每叶600000ms执行。首批B09/B02/B08在**B09**即停止：**868总/866过/2失败/0skip**，tests exit1，构建/类型/格式/有限扫描/repro均0，**未到只读postCheck**。批次exit1/155771ms，outer未超时；B02/B08及另六叶**均未执行**，不能记九叶完成或套旧ac1声明GREEN。

1. 原`tests/platform/sdk-session.test.ts`：ETIMEDOUT/SIGKILL、native **15020.0904ms**，stdout0，无ready/stopped；只有run-start和1ms的sdk-import-start，未到SDK导入完成。原SDK15000ms、空stdin、隔离环境、原assert和20秒test wrapper不变。原件`artifacts/B09/sdk-isolation-native/sdk-native-1794309477045-50a92236-35c3-486a-a2a6-2f00f90864fd.json`已复制并哈希绑定。
2. 原`tests/analysis/output-diagnostics.test.ts:338`的受管response_bytes负例：test **11016.9502ms**，实际MODEL_TIMEOUT而非预期MODEL_OUTPUT_LIMIT；原请求timeoutMs10000/maxRequests1/maxOutput16不变。首次expect即失败，后续workerExited/实际请求数/byte边界断言未到；未保存该次具体phase/HTTP计数/退出信息，真实子阶段和是否同SDK导入/私有hash超时根因均**未知**。同文件另七受管用例在原限时通过，不改写该失败。

未再跑SDK/正式叶碰运气，未加时/换loader/清缓存/重新安装、过滤用例或降安全断言。最小现场及前后代码/运行时绑定已保存；只读最终重新枚举source/compiler/output并验证包payload/receipt，不能把此验证当测试通过。实际B09 **248项输入**与冻结一致，全部**256唯一冻结输入**当前未漂移；256不是八个未跑叶的执行证据。未启动新的真实只读准入/collector/Key操作。

### 18.5 当前交接与未完成项

- `regression-matrix.json`与`Numeric-repair-blocked-handoff.md`为本阶段入口；失败原件/恢复、源与包、六非映射收尾文档、差异/封存以本工作根为准。收尾六文档不在256输入内，不以元数据检查“消除”当前必测失败。
- 数字修复仅implemented_pending_required_regression_and_independent_review。**T06 blocked，T07 pending，T08 blocked，T09/T10 pending；B09 review/blocked/needs_evidence、allCurrentRequiredPassed=false**。新增当前SDK/受管timeout及声明未完成阻断，独审须未参与实现上下文，父R5/E01不自闭。
- 原§17实测错误具体候选未恢复，引用顺序现场因果仍未知；所有旧parent/subgrant/余量已关闭，本次真实provider/system Key/probe/delete为0。新源任何真实两case仍另需新直接授权，不能沿旧“一次重试”续权。历史SDK/PDF/MODEL_TIMEOUT/Letter/SSE与unknown账保持分列，ADR003→002/B13/Gates/后轮边界不变。


## 19. SDK/受管超时有界诊断与修复边界（2026-11-10，待入口调整决定）

用户“诊断并进行修复”授权本地诊断与有证据的修复，不自动解除原公开SDK入口/限额冻结或真实权限。新证据根：`artifacts/B09/B09-FIX-1/20261110T145459Z-sdk-managed-timeout-diagnosis`。入场核对§18的9123封存零漂移、HEAD不变/index空；384份来源/构建/元数据快照保留。当前没有产品、公开测试、依赖、映射或实际构建修改；源2e04311d…/241/1647/137+receipt138、原2140/868/7694包/13只按字节继承，不冒新跑。四冻结入口和256声明输入未变，本次收尾仍仅六非声明文档。

### 19.1 新诊断而非盲重跑

- **SDK原bootstrap/args/隔离env的私有观察**：独立Python控制器在同15秒界获取仅自有child的Windows CPU/IO/内存有限计数，不改Node/模块入口、不加自定义loader、不读其他进程/凭据。15029.165ms控制器终止，只有run-start/sdk-import-start，无ready/stopped；至退出前1260读操作/5711159字节、2203.125ms CPU，持续读取而非完全停住。首计数样本1981.105ms不是纯spawn测量，退出后末位RSS不能冒运行峰值；不是原spawnSync/Vitest正式重跑或业务RED。
- 依据新增持续IO证据，仅再一次启用Node内置node.fs.sync/async/module_timer追踪，保持相同入口/空stdin/隔离/15秒，未改OS/安全软件/缓存/SDK。7579.561ms退出0，SDK导入7387ms，原摘要/关闭/工具与资源隔离断言通过。完整trace3120512字节、19940事件；**1485次同步open累计5021.871ms，p95 23.748ms、max92.449ms**，read累计123.984ms。文件打开是这次追踪的主耗时；这不是失败时的逐调用现场，也不证明Windows Defender、磁盘或具体OS根因。CPU/FS耗时不可相加，追踪和自然文件缓存影响未控制，不称冷启动稳定。没有再补无观察器重跑来选GREEN。
- **受管原文件私有观察副本**：只添加已存在的onDiagnostic有界收集和首expect前安全failure/phase/fixture计数，原全部31用例/断言、request10000ms/SDK15秒/单测及单worker设置保持；不更改公开文件。实际31/31零skip，response_bytes2556.3316ms、1回环请求、2161624>2097152，正确MODEL_OUTPUT_LIMIT，host记录实际worker-close/exit1。其余七受管负例与原23纯控制均过。此非正式叶、非新增31独有覆盖，也不能倒填上次MODEL_TIMEOUT的阶段/请求数/退出状态；两类原超时同因仍未知。

### 19.2 最小修复提案，尚未实施

`proposed-sdk-entry-alignment.md`建议：让`bootstrap.ts`对齐`pi-adapter.ts`已采用的锁定SDK1.4.0官方发布`dist/bundle/index.js`，固定包相对解析/VERSION核验，无fallback/发现/预热/依赖变动，保持原15秒与全部native安全/退出断言；另补受管负例首断言前的有界安全旁证，未来失败不再只有粗错误码。产品模型路径、D1/2048/所有相对绝对截止和取消/first-error不放宽。

这会改变此前明确冻结的**公开SDK加载入口及验收覆盖**，不是自动获权的普通重跑，必须由用户明确决定后才做业务RED/最小实现。该bundle是版本绑定已发布内部布局，不是新公共package export；升级须重新核验/独审。旧公开入口失败/兼容性限制保持，不可把新路径GREEN称旧路径或OS根因已修复。也可保留原入口与blocked，不无证据重复。

### 19.3 当前状态与权限

诊断报告`diagnosis-summary.json`、提案与`SDK-timeout-decision-handoff.md`为入口。**未实施加载路径改变，没有产品修复或新的正式验收通过声明；T06 blocked、T07pending/T08blocked/T09T10pending，allCurrentRequiredPassed=false**。源与四声明入口不变，原正式868/866/2/0、其他八叶未跑、原失败/unknown账与独审未完成均保持。新的两个private native命令和31私有用例不加进2140。

本阶段真实provider/system Key/probe/delete为0，原所有grant/parent/subgrant/名义余额继续关闭；不新建Agent/切模型/Git/新轮/发行或Gate。SDK入口决定不自动授予真实两case调用；ADR003→002/B13与各到期边界不变。

## 20. 2026-11-10：获批SDK入口对齐与首断言前安全旁证（本地通过，待独审）

用户对§19 `SDK_BOOTSTRAP_ENTRY_ALIGNMENT`明确“批准”。工作根：`artifacts/B09/B09-FIX-1/20261110T154634Z-sdk-entry-alignment-fix/`；891入场封存零漂移、384基线保留。没有新provider/system Key/probe/delete、Agent、Git、Gate或后轮权限。

### 实现及覆盖变化

唯一生产编译输入变化是`services/agent-worker/src/bootstrap.ts`：固定包相对解析锁定SDK1.4.0已发布`dist/bundle/index.js`，与现有产品adapter一致；严格VERSION，无公共根fallback/CLI/RPC/发现/预热。内部发布布局不是新公共package export，升级须重验。此次明确改变旧公共根执行覆盖，旧入口失败和未知OS原因保留；新路径通过不是旧路径修复或冷启动保证。

测试侧`managed-failure-evidence.ts`与原`output-diagnostics.test.ts`在首assert前保存128条以内既有phase、净化失败及fixture计数；写自有`artifacts/B09/managed-limits-native/`和日志，IO失败不替换原结果，真实host close与缺失error.workerExited分列。phase只取现有ModelService规范化DTO、复用原plain/data/字段校验；error proxy不探测/getter及rawerror/正文/Key不序列化。ADR010中proxy拒绝指error边界，不宣称本测试辅助函数是任意进程内Proxy phase的通用净化器。无新产品IPC/模型调用/反馈/重试。

原`tests/platform/sdk-session.test.ts`**整文件字节不改**：SDK15000ms、20秒test wrapper、SIGKILL、空stdin、隔离env、无工具/发现/网络、dispose/退出断言保持。原SDK纯单元fake仅重绑bundle并提供VERSION。AST仅忽略新增expect诊断消息后，原受管44断言表达式/原请求参数、SDK诊断56表达式相同；不是独审。受管10000ms、SDK/依赖/Node、adapter/Harness3/schema/SQL、D1/2048及其他时限/安全不变。

### 失败先行与当前真实执行

新增SDK入口13项、旁证18项，先 **31/3/28/0真实业务RED**，后相关四文件**96/96**。SDK控制加入B02/B09，旁证加入B09，三新源进入九叶声明，不删旧覆盖。当前 **a02f0e7e984c3099df0866b6b8549c4e4ce6eda2b9c623ce0e5405d802b61034**／244源／1647编译／137输出+receipt138；receipt `adaea683193d5a5a50970ff599c0380aa534e277a0c89998a0f72c9808e2973a`，normalized `a7b59952676c6ddce0c49d548e192562503c5ecf71cc25e1c575e5219e92b812`。相对2e043只有bootstrap.ts编译输入/bootstrap.js输出变化，其他1646编译输入/136输出字节不变。

- 目标31文件 **899/899、58490ms**；完整73文件 **2171/2171、295503ms**，零失败/skip，旧2140具名出现全部保留＋31。build/type/format/有限secrets/repro均0。
- 新Windows后台 **7694文件/134组件**，中文空格/&路径，实际包内Node24.22.2/SQLite3.53.4；SDK default/diagnostics、两PDF/双协议4loopback/4CLI16方法/cache/人工保护/独立读回、800000-byte细流、4fail-fast、12完整性/13HTTP/12close及payload核验通过。不是cleanOS/其他平台native/真实模型。
- 新包兼容原186投影＋8数字顺序控制；wire1531≤1536，H2/H3自有副本paper.open及独立读回均1Run/7Card/7Revision、integrityok/FK0，原件/payload不变。cache分离比较仍相对ac1数字前基线，本次bootstrap未新增cache变化。
- T05八文件204包含在2171；11私有控制、13合成解析新执行，各自计账不相加。
- 原native SDK测试在目标/full/正式B09/B02为 **439.2156/433.1441/375.5054/376.8429ms**，status0、ready/stopped/main-complete。不是旧根入口或受控冷缓存实验。
- 正式B09 `response_bytes` **1172.1621ms**，正确`MODEL_OUTPUT_LIMIT`、**2111608>2097152**，1fixture/HTTP/stream、workerExited true且host实际close exit1，14phase无拒绝/截断。旧11016.9502ms MODEL_TIMEOUT的阶段/HTTP/close仍unknown，不倒填或断定同因。四次各8负例是重复执行，不是新增32覆盖。

### 九叶及保留边界

四声明入口先冻结，原npm/Harness/限额执行：**B01 53、B02 165、B03 58、B04 241、B05 261、B06 118、B07 135、B08 325、B09 899**，全部本地check/test0、零skip；**2255重叠执行/2295输入比较/259唯一输入**。B01/B03/B05/B06/B07退出0；B02/B04/B08缺当前外证、B09最新关闭failed报告无效，各仅post2，不能叫整叶或外证通过。旧868/866/2原件保留，但当前九叶已实际执行。

私有兼容首次exit1/1914ms遗漏准备库副本/hash清单（未到库打开），保留原件。补齐两新副本各6文件与原件hash，独立新输出名，原186+8/读回5秒/outer180秒不改，唯一修正后3795ms exit0；不是业务RED或SDK故障。聚合selector同时命中pure/managed、当前任务表selector误含历史表，以及尝试恢复已自动清理的自有临时脚本失败均只属工具/元数据错误；校正范围，不改测试/结果、不重跑产品，详tool-events。

T06仅本地适用范围完成；T07待未参与实现的独立会话审查当前a02f（含ac1/2e增量及本次入口/旁证），T08须其后新直接授权，T09/T10 pending。父R5-01/E01不自闭，原真实失败/unknown账、首次＋一次重试已消费、closed grants/保留Key不变。新适用必测失败仍恢复blocked。ADR003→002/B13/Gates/后轮边界保持。

证据：[当前矩阵](../../../artifacts/B09/B09-FIX-1/20261110T154634Z-sdk-entry-alignment-fix/regression-matrix.json)、[源包身份](../../../artifacts/B09/B09-FIX-1/20261110T154634Z-sdk-entry-alignment-fix/current-code-identity.json)、[独审交接](../../../artifacts/B09/B09-FIX-1/20261110T154634Z-sdk-entry-alignment-fix/T07-sdk-entry-review-handoff.md)、[最终绑定](../../../artifacts/B09/B09-FIX-1/20261110T154634Z-sdk-entry-alignment-fix/handoff-validation.json)。整轮仍`review/blocked/needs_evidence`，不是独审/真实两case/Gate批准。

## 21. 2026-11-10：独立R4限定接受与无代码元数据收束（T07已满足，D2未授权）

### 审查有效性与继承目标

[独立R4](../reviews/B09-FIX-1.md)在2026-11-10T18:19:48Z限定接受当前累计代码及本地开发证据，没有新增重要代码问题。报告92552字节／`56671059e70722c78fe3687a8236eaa05a757e7aec4f747b5a0e10a37ccd110c`，原R1～R3前66874字节／cf62bec8…完整保留。它是未参与实现的R1→R2→R3独立上下文续审，不是本实现会话自审，也不冒称新认证reviewer或精确模型身份。范围同时覆盖ac1候选说明/容量/cache、2e数字完整单quote以及a02f获批SDK入口/受管旁证，不只覆盖最后七个代码/测试/映射文件。

本次先ADR003→002，核AGENTS/model-bindings/计划/issues/父§31与R5/R6；入场HEAD41932363…、1453598字节非Key HEAD diff／15c7a1ad…与R4精确相同，index空。57项附录和259实际声明输入吻合。旧11381封存中11291个非数据库项重核：11290项不变，唯一预期变化是本轮审查R4追加；90个数据库/WAL等旁文件不读/hash/query，Key脚本及副本不读/hash/copy。此限定对账不冒称11381项全零漂移。

功能仍为 **a02f0e7e984c3099df0866b6b8549c4e4ce6eda2b9c623ce0e5405d802b61034**，244源/1647编译/137输出+receipt138；receipt adaea683…、normalized a7b59952…保持。核验Node24.22.2运行纯只读来源/构建/已有包校验，11423ms、exit0，重新枚举源/编译/输出及核7694包payload成功；没有运行SDK/产品/模型/数据库或重新打包。

### 逐项采纳与不扩大范围

| R4事项 | 本次处理 | 保留边界 |
|---|---|---|
| 无新增重要代码问题 | 采纳；不改产品/测试/依赖/映射，不制造业务RED或为审查重复跑测试 | 不是无缺陷/所有输入保证 |
| R1-01/R1-02 | 采纳；保留R2代码/本地证据限定关闭 | 不是当前完整真实验收 |
| R3-N01历史表错位 | 采纳；R4确认已处理，历史T07仍只指R2/b312 | 不改写旧表为当前a02f通过 |
| 当前累计代码及本地证据 | 采纳；T07完成，代码/数字/SDK与恢复声明缺口从当前阻断移出并留历史 | 不是D2执行权限、T08/T09或round passed |
| 原SDK/受管/兼容失败与unknown | 接受R4对当前正向的限定接受，旧原因/原件/账保留 | 旧公共根未被证明修复，不保证冷启动；新适用必测失败仍blocked |
| 父R5-01完整验收/E01/真实两case | 采纳needs_evidence，independentClosed=false | 不用本地GREEN或旧失败receipt自闭 |
| 新D2准备 | 只准备无秘密申请，无授权/起止窗 | 旧grant/首次＋一次重试/余量不恢复 |

本次没有不采纳项。任务中的“完成”仅相应本地/代码独审范围；T08 blocked、T09/T10 pending、B09 implementationreview/statusblocked/needs_evidence/allCurrentRequiredPassedfalse保持。

### 无代码收束与未重跑说明

本次仅修改本文件、父B09、issues、status、inputs、project-memory六份元数据；它们均不在当前259唯一声明输入中。AGENTS/README/ADR010/011继续保留§20获批实现范围，源码/实际构建/映射/四入口不改，没有因本次写入产生新的声明叶欠账。§20完整2171/目标899、Windows包与兼容/13/T05私有11、九叶2255重叠执行/2295输入比较都按同一字节精确继承，**本次没有重跑**；不修改旧报告hash或伪造新测试结果。

B02/B04/B08缺相应当前外证、B09旧closed failed报告无效，四post仍2；不是整叶或Gate通过。六元数据引起的当前HEAD diff变化单列，R4所审功能/259输入未变；独审有效性据精确功能目标与这一本次差异，而非声称最终全树diff仍等于R4入场。

### 下一步：未授权的新D2申请

[无秘密申请](../../../artifacts/B09/B09-FIX-1/20261110T184916Z-r4-review-sync/D2-permission-request.md)及JSON绑定a02f/receipt/原MIT两case/完整DeepSeek Flash OpenAI配置、指定system条目只读与同namespace随机可用性只读probe、保留Key。仅提议一次原registered collector、8累计请求/每响应2048/总65536token/配置估算USD0.10/操作60s/最长30分钟新窗口，首错立即停并关闭全部余量，无重试/旧case拼接；费用估算不是账单硬保证。请求approved=false、notBefore/expiresAt=null，**没有当前D2权限**。

用户新直接批准后仍先只读核验绑定，再开新绝对窗；成功需原宿主/比较/完整receipt/退出/独立读回/正式准入0，再由未参与实现或实测的独立会话做T09。未恢复原数字candidate/quote顺序，离线修复和R4不能证明历史真实因果。当前0真实provider/system Key/数据库/Agent/Git写；ADR003→002/B13/延期原生/发行与各Gate边界不变，不启动后轮。

本次工作根 `artifacts/B09/B09-FIX-1/20261110T184916Z-r4-review-sync/`；[逐项处置](../../../artifacts/B09/B09-FIX-1/20261110T184916Z-r4-review-sync/review-disposition.json)、[目标核验](../../../artifacts/B09/B09-FIX-1/20261110T184916Z-r4-review-sync/review-target-verification.json)、[继承证据](../../../artifacts/B09/B09-FIX-1/20261110T184916Z-r4-review-sync/evidence-inheritance.json)、[交接](../../../artifacts/B09/B09-FIX-1/20261110T184916Z-r4-review-sync/R4-code-accepted-D2-pending-handoff.md)、[收束校验](../../../artifacts/B09/B09-FIX-1/20261110T184916Z-r4-review-sync/handoff-validation.json)。旧§20及所有失败/审查原件不改。

## 22. 新授权D2首错停止与运行时准备超时

2026-11-11用户直接“授权进行D2”，批准§21的单次申请；不是复活旧parent/subgrant或“首次＋一次重试”。本次仅一条原注册`tests/live/analysis.test.ts`/一次collector，原MIT `conference-review`、`letter-experiment`顺序及完整DeepSeek Flash/OpenAI配置不改。实际工作根：`artifacts/B09/B09-FIX-1/20261111T020952Z-r4-authorized-d2`。无Agent/模型切换、Git写、后轮、Flutter或Gate批准。

### 22.1 入场、授权和首错关闭

- 先ADR003→ADR002及当前入口/R4；HEAD不变、index空。旧11367非旧库封存项完整匹配，R4报告、a02f源/244源/1647编译/137输出+receipt138、7694文件现有包、259声明输入、原数据集/config均匹配；另82个实际安装SDK bundle/PDF单文件镜像与已审包原字节一致。不读取/复制/hash `key.ps1`，旧90库/旁文件不读/hash/query。
- 首个纯文件入场脚本在240秒工具外层超时，未记录逐文件进度，不能称检查0项；当时新目录为空、未开窗、无collector/SDK/Key/API。基于可读封存元数据改用一次带游标的有界分段核验：8批11367项、累计处理52668ms、零漂移。原超时原因未知；不是产品RED/付费重试、SDK预热或限额提高。未执行scanner草稿的转义纠正另留原件。
- 新绝对窗`2026-11-11T02:30:15.807Z`～`2026-11-11T03:00:15.807Z`。仅指定system条目与同namespace随机只读availability探针，保留Key、不枚举/写/删。累计8请求、每响应2048输出token、65536总token、配置估算USD0.10、操作60000ms，SDK15000/PDF5000、case40000/live90000/outer180000及D1均不改。
- 原live **1总/0过/1失败/0skip**，进程exit1、37855ms；一次collector，report `failed`/cases0，`B09_EVAL_RECEIPT_REQUIRED`。操作`02:30:30.765Z`～`02:30:54.138Z`（23373ms），本地封存结束`02:30:54.153Z`。**`02:30:54.220Z`关闭所有本次权限及名义余量**；无第二collector/重读Key/新探针/API，未来名义expiresAt不续权。

### 22.2 当前可证明的阶段边界，不推定唯一根因

PDF预检实际close0/387.6898ms，已生成1Paper/1Document/1Parse/7Evidence。首个分析的17条安全phase无拒绝/截断；以下worker时间均为同一origin相对ms，不能与host时钟直接相减：

| worker阶段 | 相对ms |
| --- | ---: |
| runtime-start | 0 |
| session-ready | 13798 |
| payload-ready / fetch-start | 13835 / 13851 |
| response-headers / response-first-byte | 14055 / 14060 |
| relative-deadline | 15004 |
| abort-complete（末次） | 15012 |

`runtime-start→session-ready`覆盖SDK/runtime、provider/model/settings/tools/session准备及策略检查，当前没有内部更细阶段；**不能把13798ms全指认为SDK import、OS/磁盘/安全软件或远端等待**。已观察1次实际fetch启动及响应首字节，fetch到相对截止1153ms、首字节到截止944ms；不是等待供应商15秒的证据，也未保存HTTP状态/完整payload或usage。

原失败`MODEL_TIMEOUT`/`error.workerExited=false`保持；独立host phase实际`worker-close`在15238ms、exit1/signal null，说明进程已关闭，但不回填原错误字段、不当成功receipt。表示/数字候选观察均null（不是0问题），无当前数字契约或科学质量实测通过；Letter目录/库未创建。没有本次2048耗尽或SSE字节越界证据。当前阶段不能证明旧公共根、旧managed/compat超时同因、历史OS根因修复或冷启动稳定。

### 22.3 账、失败持久化及准入

完整requests/tokens/cost仍**全null/`totalsKnown=false`**。对本次整份8/65536/USD0.10做保守预留并关闭，预留不是实际消费。仅观察到的1次fetch包含在8内；新库`usageKnown=false/requests=4`来自`AnalysisBudget.fail()`对单分析grant的保守计数，不是4次HTTP，1/4/8不能相加或当账单。

失败后仅对本次新自有库以独立核验Node执行`readOnly:true/allowExtension:false`读回：188ms/exit0、1partial Run（`MODEL_TIMEOUT`）/7Section/7Card/7AI revision、2completed Job、integrity ok/FK0。主库与原4文件字节不变；只读SQLite打开WAL模式产生空`library.sqlite-wal`及32768字节`library.sqlite-shm`，已保留。私有审计最初错误要求整目录map不变而断言失败；由已保存输出/前后hash澄清，**没有重跑读回**，不冒业务RED，也不称目录完全未变。原collector在缺receipt处停止，未进入其成功读回；本次后置检查不能替代两case验收。

只读`tools/verify-b09.mjs`对本次report仍exit2/`B09_EVAL_REPORT_INVALID`；原13个collector文件及18项原始绑定保持。汇总hash键由混合相对根规范为work相对根，旧草稿保留，不改report/原件。旧未知账和全部旧授权不回填、不重开。

### 22.4 状态与交接

本次不改源码/测试/依赖/实际构建/四冻结入口/预算；六份公共元数据均不在259声明输入中。原**全源2171/2171（73文件）、目标899/899（31文件）、九叶本地2255重叠执行/2295比较、包/兼容/11账本/13解析**仅按相同字节继承，未新跑；九叶的四外部post2历史不冒通过。本次新增的真实live失败优先，不能用继承GREEN覆盖。

R4对a02f累计代码/本地证据的限定接受和既有关闭保留；新增当前到期阻断`B09-FIX-1_R4_D2_RUNTIME_PREPARATION_TIMEOUT`，T08 blocked、T09/T10 pending，B09仍`review/blocked/needs_evidence`、`allCurrentRequiredPassed=false`。需另行决定当前准备阶段的离线定位/整改；本次不自动加时、换loader/环境、清缓存、预热、重测或启动Agent。任何后续真实运行须新直接授权；完整同次两case及独立T09未齐，不关闭父R5-01/E01、不批准Gate。ADR003→002及发行到期政策不变。

核心证据：[`current-live-failure-summary.json`](../../../artifacts/B09/B09-FIX-1/20261111T020952Z-r4-authorized-d2/current-live-failure-summary.json)、[`budget-ledger-closed.json`](../../../artifacts/B09/B09-FIX-1/20261111T020952Z-r4-authorized-d2/budget-ledger-closed.json)、[`permission-closure.json`](../../../artifacts/B09/B09-FIX-1/20261111T020952Z-r4-authorized-d2/permission-closure.json)、[`live/report.json`](../../../artifacts/B09/B09-FIX-1/20261111T020952Z-r4-authorized-d2/live/report.json)、[`failed-owned-library-readback.json`](../../../artifacts/B09/B09-FIX-1/20261111T020952Z-r4-authorized-d2/failed-owned-library-readback.json)、[`readback-sidecar-disposition.json`](../../../artifacts/B09/B09-FIX-1/20261111T020952Z-r4-authorized-d2/readback-sidecar-disposition.json)、[`admission-command.json`](../../../artifacts/B09/B09-FIX-1/20261111T020952Z-r4-authorized-d2/admission-command.json)。最终元数据/输入/封存以本目录交接及`handoff-validation.json`、`seal-validation.json`为准，不把hash当认证或执行授权。


## 23. 用户确认45秒最小联动与一次条件复测

用户2026-11-11明确要求“把超时时间提高到45秒，重试一次。若此次未超时，则将后续超时时限设为45秒”，并对会话/参数允许上限/分析case的最小联动回复“执行”。这是新的**条件性45秒试验与一次复测**，不是旧关窗grant或名义余量续用。模型会话默认及参数最高从15/30秒改为45秒；分析默认从40秒改为45秒，单模型grant从15秒改为至多45秒且仍取case剩余时间；collector单case从至多40秒改为至多45秒且仍受整次剩余时间约束。整次D2操作60秒、最多8请求/每响应2048输出/65536总token/配置估算USD0.10和最长30分钟新窗口不变，第二case可能先被整次期限截断。首错关闭全部权限与余量，不自动再试。

45秒仍从原runtime/session准备前计时，不移动计时起点、不重置修复attempt的case截止。取消、较早的绝对截止及等号拒绝、派发前复查、first-error、有限清理与原父watchdog公式（15000 + 该次模型限额）保持。较短显式请求期限仍有效。**无请求SDK native原15000ms/20秒wrapper、目录查询15000ms、受管10秒负例、PDF5000ms、系统凭据3000ms、live90秒wrapper均不随之抬高。** SDK1.4.0/bundle/VERSION/隔离、不发现资源/工具白名单、D1全部字节帧界、32768上下文、schema/SQL/候选真实性与数字规则、Harness3及依赖不改。只改运行截止，不改变已成功结果的内容契约，不为此盐化cache或删除旧Run。

先失败测试再最小实现/当前回归与新包，单次真实运行只用原注册collector、指定既有system条目只读/同namespace随机只读探针、原两MIT合成样本；不读Key脚本、不枚举/写/删Key。**只有实际模型会话已执行且此次没有相关超时，才满足保留后续45秒默认的条件；未执行或超时不能视作条件满足。** 非超时的候选/收据/比较失败仍是验收失败，不能由“未超时”改称passed。若需恢复，仅恢复本次候选增量并保留全部45秒原件，不做Git回滚或覆盖用户工作。

本次是用户定向的条件验证，不代表新源已获T07/T09独审，也不扩大原R4对a02f的代码接受；新期限代码与新证据仍交未参与实现的会话复审。历史13.798秒准备、旧SDK/OS原因未知和旧失败原件保留，不以加时或一次未超时证明根因修复/冷启动稳定。整轮/Gate保持按完整证据和独审另判，不自动Agent/切模型/Git/后轮/Flutter/发行；ADR003→002及B13不变。

### 23.1 入场与失败先行（进行中）

- 新工作目录：`artifacts/B09/B09-FIX-1/20261111T044237Z-timeout45-trial`。旧11875封存中11871非DB项逐项相同，4项上阶段库/旁文件排除；更早90库文件仍不读/hash。HEAD/index/非Key diff与a02f/receipt/R4/Node已核，378文件基线保留。
- `tests/analysis/session-timeout.test.ts`：确切49项形成**49/34/15业务RED**，最小3文件5处数值改动后，含既有预算/派发/授权控制**4文件110/110**。锁定SDK＋fake fetch＋虚拟时钟不是实际供应商或native45秒等待。
- 更早45/30/15中的1项90秒wrapper源码位置错误、49/32/17中的2项既有绝对截止错误码猜测错误，分别保留并仅纠正测试，不冒业务RED。修改collector时精确文本守卫拒绝了错误的多行假设，未运行测试/实测；读回实际单行后最小修正。
- 原provider-contract的30000/30001上界断言按批准改为45000/45001，旧短限与新范围正负例均保留；新49项纳入B09及九叶来源，其他测试选择/准入不删。新源完整/包/声明与真实结果尚待本次实际执行，不继承2171/899冒新GREEN。

### 23.2 当前源码、本地回归与实际新包

当前源`67f3aedd9d2659db3dee8ac6e34b2477c301d1b168473ac8ca5cc8bbbcf4a4c7`，245源/1647编译输入/137输出+receipt138；receipt`d0839bb1260baabc4f8d8a946586eb089f30b4b96b8340fee616b3217c0f1461`、规范manifest`f0d148d97aa3644dd1f3ab62298d9ccab98ee305c3f1a5f7d5eb295599209dab`。三生产文件反向替换批准的五数字后完全等于入场字节，未改其他生产逻辑；实际编译输入只变budget.ts，产物只变model-security.mjs和budget.js。

- 有效业务RED **49/34/15**，相关4文件**110/110**；目标32文件**948/948**、完整74文件**2220/2220**、零skip。旧2171中2170原名保留，旧30001非法边界按批准替换为45001，30001的新正例保留；另49新增，不把重跑叠加为unique覆盖。
- 类型/构建/格式/有限秘密扫描/重复构建均0。首format后新测试spy链折行不稳定，按同一原源码/同一Prettier纯函数复现第一遍、第二遍与CLI一致、第三遍稳定，只采用稳定排版；原失败留档，不充业务RED。两轮RED准备错误、精确编辑文本守卫、后续元数据表选择/静态语法错误分别保存，不混产品失败。
- 新Windows包7694文件/134组件，在`后台 包 & 45秒`路径用包内Node24.22.2实际运行SDK双模式、两PDF/双协议4loopback/4CLI16方法/缓存人工保护/独立读回、800000-byte细流、4 fail-fast、12完整性控制，5组控制器1842/13916/15739/10171/24954ms均0。包内45秒8政策断言＋1runtime绑定另列，不并入公共测试；不是clean OS/其他端native/真实供应商或发行验收。
- T05公共204包含在2220，私有11当前通过；同源13解析通过。旧H2/H3库及旁文件本次不读/hash/query，既有186＋8/旧库读回只按18份未变语义源及五数字精确差异限定继承，非本次重做旧库native；新自有库验证由当前新包完成。
- 四政策入口冻结后原npm/Harness九叶本地全0fail/skip：B01=53、B02=165、B03=58、B04=241、B05=261、B06=118、B07=135、B08=325、B09=948。五叶整叶0，B02/B04/B08/B09外证post2另列。2304次重叠执行、2304次输入比较、260唯一输入无漂移。
- 原SDK无请求native15秒及原断言不变；目标/full/B09/B02/后置B09的case耗时435.2796/454.4889/616.162/432.7592/382.7346ms，native采样单列。日志路径筛选首次0不代表未执行，按单case实际执行窗唯一绑定5份原artifact；managed32份为4次重复，不冒新增覆盖、不为筛选问题重跑。

### 23.3 唯一真实试验与45秒条件处置

新窗 **2026-11-11T06:22:33.932Z～2026-11-11T06:52:33.932Z**，原完整DeepSeek Flash/OpenAI配置、指定system条目及随机只读probe、两MIT样本、8请求/2048输出/65536token/估算USD0.10/60秒不变。只执行原注册analysis live一次、0retry；旧grant不重用。新期限源码未独审，本次是用户定向条件试验，不是T07/T09/轮次准入；preflight明确R4只覆盖a02f，不能重标为新源独审通过。

实际live **1总/0过/1失败/0skip**、exit1/21979ms，outer未超时、controller无异常。操作 **06:22:43.482Z～06:22:56.310Z，12828ms**，本地report结束06:22:56.329Z。conference外层`B09_EVAL_RECEIPT_REQUIRED`、底层 **MODEL_BUDGET_LIMIT**，0成功case；Letter未创建/执行。

PDF预检189.7583ms/close0。31安全phase、0拒绝/0截断：worker同origin runtime-start0→session-ready930ms；fetch-start索引1/2/3分别981/2238/3528ms；第4payload-ready9162ms后abort-complete9167ms，未记录第4fetch-start。4工具metadata/list/read/submit均ACK非错误，ACK不是最终接纳、成功落库或完整SDK/财务收据；两候选旁证null，不证明数字或质量通过。

**无相关超时，按用户条件保留45秒默认/最高及case政策**。本次模型在旧15秒以内即停止，不能声称加时导致恢复、13.798秒历史根因已修复或冷启动稳定。原错误workerExited=false不改；独立host实际close在9357ms、exit1/signal null，不跨origin相减。

完整requests/tokens/cost全null、totalsKnown=false。只观察3fetch，第4payload不是第4请求/费用；既有MODEL_BUDGET_LIMIT覆盖请求体字节、累计保守预留、费用等边界，当前投影没有具体计量/分支，**不认定实际65536token/8请求/0.10USD已耗尽**。**2026-11-11T06:22:56.422Z关闭全部权限及名义余量**；整grant8/65536/估算USD0.10保守预留非消费，单分析持久化requests4是失败预留，与观察3/grant8不相加。Key只读保留、不写删、不再probe/read；无第二collector、预算提高或自动后续修复。

### 23.4 失败后的本地核验与交接

仅复制本次新自有失败库，以包内Node独立进程、readOnly:true/allowExtension:false、原5秒界，147ms读回：1Paper/1Document/1Parse/7Evidence、1partial Run(MODEL_BUDGET_LIMIT)/7Section/Card/AI revision、2个import/parse completed Job、integrityok/FK0。原库4文件全不变，SQLite只读生成的空WAL/32768-byte SHM仅在新副本；原库不被SQLite重开。这不是原collector成功读回或财务receipt。

14份原collector文件不改。正式只读准入exit2 **B09_EVAL_REPORT_INVALID**；关窗后再跑原B09叶，948/948、零skip、六本地步骤0、failed-report post2，另252输入比较无漂移，是重复本地验证而非第二次实测。

本阶段16份公共增量（6生产/测试/映射＋4冻结政策入口＋6状态文档，新测试1）；真实后只收束6非声明元数据/私有证据，源码/测试/构建/260声明不再改。R1～R4/父R5/R6、旧失败/unknown账不改；R4仅保留a02f范围，父R5/E01不自闭。新预算阻断、完整同次两case/成功receipt和T07/T09仍缺，当前review/blocked/needs_evidence/allCurrentRequiredPassed=false。

下一步等待用户对预算阻断的指示和未参与实现的独立复审，不自动Agent/模型/Key/真实重试/限额增加/Git/Gate/后轮/Flutter/发行；ADR003→002/B13保持。证据`artifacts/B09/B09-FIX-1/20261111T044237Z-timeout45-trial`，见regression-matrix、current-live-failure-summary、timeout45-retention-decision、budget-ledger-closed/permission-closure、failed-owned-library-readback、harness-after-live-B09-summary、Timeout45-retained-budget-blocked-handoff、handoff-validation、sealed-files/seal-validation。哈希不等于授权或认证。

## 24. 离线预算定位与可调策略提案（未改产品限额）

### 24.1 授权和入场

用户要求离线定位预算保护、让模型预算适当宽松以支持长论文，并尽量允许用户调整。本次授权覆盖离线调查/方案，不代表具体新限额、协议字段或真实API额度已确认。没有system Key/probe、真实供应商、旧grant续用、Agent、Git写、环境升级、Flutter或后轮操作。ADR003→002/B13及当前独审要求不变。

核上阶段11058项seal的10978非DB项零漂移，排除80项数据库/旁文件；更早94项旧库排除继续沿用，旧库读取/hash/query0。260声明输入、原Node24.22.2/SHA1c3313…及当前67f3aedd…/245源/1647编译/137输出+receipt138不变。上阶段原真实失败、14原件、闭账、45秒保留及R4/父R5/R6原文不改。

### 24.2 已证实机制与仍未知部分

`pi-adapter.ts`每次请求先检查JSON字节（64KiB）、字节＋输出的上下文保守估计，然后将“本次完整请求UTF-8字节＋每响应最大输出token”累加进reservedTokens；SDK每轮已收usage另累加totals，**没有用完整已知usage替换该轮未用预留**。这是ADR009原定保守策略的可用性局限，不谎称当时承诺的是精确token计费。重复发送历史确实可重复收费，改进不能把重复输入去重免算。

核验运行时上执行锁定SDK1.4.0，纯内存fake-fetch/合成输入/假Key，Node网络传输另拒绝，系统凭据0。修正后的**双协议22组私有机制控制全部匹配预期**（1302ms）；每协议包含四轮成功、第四轮累计预留拒绝、未修改生产模块对照、未知usage保守拒绝、请求字节/context/预留费用/终态用量/请求次数边界、ASCII/中文UTF-8对照。它们不是新增公共测试、真实模型、真实分词或财务证据。

两协议均复现3fetch/4工具ACK后第四请求拒绝：OpenAI请求字节13876/15356/16161/16415，前三预留51537、加第四变70000>65536；Anthropic为13862/15352/16163/16429，51521→69998。夹具前三轮上报360token；若完整用量结算后再预留第四轮，示例18823/18837仍低于65536。**该结算改进尚未实现，360及其他usage是合成值，不回填旧真实报告。** 两协议原生产模块与观察副本在相同自有cwd下请求字节/完整body SHA及结果一致。观察副本只增加有界数值数组、绝对定位原三个依赖，不改变原守卫；不冒原无观察器正式验收。

首次私有对照误把不同cwd的请求体预期为同SHA，保留12153ms/exit1及三个case原件；差异只在SDK系统消息。有界路径比较、一次完整cwd文本替换未能解释全部差异的原件保留；统一同一自有cwd后双协议全body相等，**没有删hash断言或改产品/限额**。这只是私有夹具准备纠正，不是业务RED或历史SDK根因证明；三次辅助对照与正式22不相加计覆盖。

真实§23缺分支和请求字节，仍不能唯一恢复“请求体过界”还是“累计预留”等具体首错；不把相似阶段轨迹当唯一因果。按原第一case配置，预留≤65536时峰值费上界0.0786432美元<0.10，所以该前置费用比较不能早于token预留门禁成为首错；这也不是账单或实际token恢复。MODEL_BUDGET_LIMIT不等于已证实2048输出截断/实际账户额度耗尽。

另6组当前政策检查及配置/缓存/200块合成上下文对照通过（396ms）：任务maxRequests可填8但begin仍最多给单SDK4；高于65536总token/2048输出/45秒被拒。已有`analysis.start.budget`，不是缺配置入口，而是硬上限和多层不一致。提高请求/总token/费用/时间不改变cache key，SQL可能读到partial，需显式force重做，不能让打开历史自动收费。200块样本仍truncated、prompt16177字节；加预算不等于整篇覆盖，不改上下文截断标志或证据约束。

### 24.3 D3推荐值和待决策边界

以下为**待确认提案，未实施/未批准精确值**，只针对分析默认值；连接测试默认额度不随之扩大：

| 项目 | 推荐默认 | 推荐可调最高 |
| --- | --- | --- |
| 累计模型请求 | 8 | 32 |
| 每响应输出token | 4096 | 8192 |
| 累计token | 262144 | 2097152 |
| 累计工具调用（拟新增maxToolCalls，含提交） | 32 | 64 |
| 总分析时限 | 保留45000ms | 用户显式选择长文设置可至300000ms |
| 尝试次数 | 原2 | 原3，不是网络自动重试 |

费用继续由用户选maxCostUsd；可建议有价格时每篇1美元，不自动设置或授予，现有技术最高100保留，未知价格/费用不能冒0。固定请求体资源上限另建议64→256KiB，须同一D3明确确认及负例/资源验证；D1响应/帧/参数/候选资源界、schema/证据/模型真实上下文不改。默认45秒不变；目录/native SDK15秒、PDF5秒、凭据3秒及当前live整次60/case45秒不联动扩大，全部旧授权仍关闭。

拟分开“已完成且一致的usage”与“在途保守预留”，完整性/终止校验通过才结算自己的预留；未知/不一致/失败不退款、不重放。预算错误仅补有限分支/计量/阈值，不记录Key/正文/原错误，保持取消/截止等号/first-error和R5派发边界。复用已有budget入口，需同步contract/worker/诊断计数/工具共享账，避免隐藏4请求天花板；先后端/CLI，不开发Flutter。每任务配置冻结，长文优先分区/分页/后续受控分段，不能把全文硬塞或承诺任意论文总成功。

### 24.4 当前交接

本阶段仅六份非声明元数据和私有调查/提案，源码/公共测试/映射/构建不改，无新业务RED。2220/948、新7694包/13/九叶2304执行与2304输入比较按原同字节继承，不冒新执行；后置旧B09的948仍不是本次新跑。当前T07pending/T08blocked/T09T10pending、父R5/E01及旧真实预算失败不关闭，allCurrentRequiredPassed=false。需要确认D3后再公共TDD/最小实现/当前回归/新包/独审；新的真实验收必须另直接授权，不能拼历史case。

证据根`artifacts/B09/B09-FIX-1/20261111T100354Z-budget-offline-diagnosis`；关键原件`diagnostic-plan.json`、`mechanism-v2-report.json`、`comparison-preparation-disposition.json`及三份identity/cwd对照、`surface-context-report.json`、`diagnosis-summary.json`、`D3-budget-policy-proposal.md`、`D3-decision-request.json`和最终handoff/seal。封存仅完整性，不是接受/授权/Gate。


## 25. D3分层可调预算实施与当前交接（2026-11-11）

### 25.1 决定、范围与实现

用户“实施D3”批准的离线实现及当前本地验证已完成，8938d2c4…/249源/1647编译/137输出+receipt138，完整2310/2310（78文件0skip）、当前B09 1038/1038、新7694文件/134组件Windows包及最终九叶本地检查通过。原SDK wrapper超时与B02清理EPERM及恢复证据保留，原因未证明；四外证post2、45秒与D3当前源码独审/真实同次两case及T09仍缺，全部真实权限关闭，整轮review/blocked。

用户在§24精确方案后明确“实施D3”；批准记录为本根user-d3-approval.json，政策见[ADR012](../../adr/012-configurable-analysis-budgets.md)。分析默认/最高分别为请求8/32、输出4096/8192、累计token262144/2097152、工具32/64（含提交）、45秒/显式5分钟，attempts仍2/3；maxCostUsd用户选择且最高100，不自动设置USD1。请求体固定256KiB。连接默认3/256/65536/16工具与45秒保持，不是新的真实预算。

共享ModelBudgetLedger逐响应保守预留；仅完整一致usage通过流完整性/终止/输出检查后结算该响应，未知/失败/取消不退、不补0、不重放，重复历史正常累计。任务修复共用剩余账；worker在gateway前合并领域与提交工具计数，host另独立检查并核receipt请求/工具数。budgetDiagnostic仅固定分支/安全数值，规范化后再脱敏，host实际close后才经broker传递；不是成功/金融收据。R5最后活动性检查与派发之间无新回调。

复用analysis.start.budget：IPC冻结plan.policy；显式分析Job可至5分钟，其他Job不扩展、更短显式host cap优先；更早持久租约截止透传到模型/提交，等号拒绝/取消/第二attempt不重置。原D1、数字同block完整引用、schema/SQL/IPC1/Harness3提示、SDK1.4.0及依赖不变。无请求SDK15秒/20秒wrapper、目录15秒、受管负例10秒、PDF5秒、凭据3秒、一般测试15秒保持。live collector仍case45/whole60秒、原8/2048/65536/USD0.10、单grant至多4并显式16工具，旧窗06:22:56.422Z关闭不续权。

当前仅后端/CLI按任务参数，无Flutter设置页/全局默认持久化/自动长文分段；增加额度不等于全文覆盖，truncated保持。仅提高请求/累计token/费用/时间不变cache身份，旧partial需显式force；打开历史不调用模型。

### 25.2 TDD与当前源码验证

- 有效RED：两新文件60/11/49；独立host守卫11/0/11；Job/旁证64/54/10；更早租约透传12/11/1，均0skip。首次SDK新测试缺括号导致0注册、fake store缺close遮住断言是准备错误，原件分别保留，不充业务RED。
- 四新文件88条＋原session-timeout新增45001/60000两个显式正例，净增90。完整**2310/2310、78文件、0skip**；旧2220中2177具名出现完全保留，43个旧政策/标题出现改为D3相应边界，新增名称133≠新增覆盖133，详named-test-occurrence-delta.json。
- 邻接首次1291/1274/17为13个旧限额/默认断言与4个简化controlled receipt缺计数；保留并按明确D3更新最大+1和receipt1请求/0工具，不删安全/取消/派发断言。当前1293/1293。构建/类型/格式/有限秘密扫描/重复构建均0。
- 新功能指纹`8938d2c488173e740ea36675b18d647d180869cb04b9c276d69e44a55231d98a`；receipt `8bb7f1341b15314fabbc6152a94c64512201060d0f54498806abfb13c1ac2e6b`；normalized manifest `a731f72a1a6fbf70dfe34f9e207c520b1fa151b3d49aef696a17e832a0ee7e0f`。实际核249/1647/137+138，HEAD仍41932363…且dirty，不是新commit。

### 25.3 当前包、解析与声明

新Windows后台在中文/空格/&路径，7694文件/134组件、包内Node24.22.2/SQLite3.53.4。原双模式SDK、两PDF/双协议4回环请求/4CLI16方法/缓存及人工来源保护/独立读回、800000-byte细流、4fail-fast和12完整性控制均执行通过。另D3真实受管包内4控制合计24回环HTTP：两协议known各8请求/21工具/960合成token；unknown各4请求后第5次派发前保守拒绝，budgetDiagnostic实际close后可见，独立SQLite读回各Run/Card0、integrityok/FK0。不是实际供应商/分词/账单/科学、clean VM或其他平台原生验证。

T05旧公共204已包含本次完整源码、私有11重新执行；parser13当前重新执行。30份相关只读/数据/校验编译输出与4个paper.open/read、history.list/read处理器保持同字节/规范AST；旧H2/H3库和186＋8投影未重跑，不冒当前重查旧库。新库/缓存/独立读回由当前native覆盖；预算/default generation有意改变，不声称所有旧执行语义等价。

| 叶 | 本地测试 | 当前输入 | 整叶退出 |
| --- | --- | --- | --- |
| B01 | 53/53 | 262 | 0 |
| B02（原整叶复核） | 165/165 | 263 | 2，缺当前真实Windows准入报告 |
| B03 | 58/58 | 261 | 0 |
| B04 | 241/241 | 261 | 2，缺当前DOI报告 |
| B05 | 261/261 | 263 | 0，使用当前parser13 |
| B06 | 118/118 | 263 | 0 |
| B07 | 135/135 | 263 | 0 |
| B08 | 325/325 | 256 | 2，缺当前provider报告 |
| B09 | 1038/1038 | 257 | 2，缺当前成功分析报告 |

最终九份选取2394次重叠用例执行、2349项输入比对、265唯一输入均一致；不与2310或private/native相加。首B02失败的165断言单列，不当通过或新增覆盖。六政策入口先冻结，源码/测试/映射/构建/265声明此后不再改；本节及其他五份收束元数据不在声明输入。

### 25.4 保留失败、恢复与待审风险

1. 新88首次87过/1条OpenAI四轮用例触原15000ms测试wrapper（报告duration17255.2ms），不是已证明MODEL_TIMEOUT，原阶段未保存。一次有界私有12/12观测首runtime→session969ms、settled1062ms；再以未改源码/原配置无观察器88/88、后续邻接/完整/声明通过。无加时/SDK入口/依赖/环境改动，不证明历史原因或冷启动稳定。
2. 首正式B02全部165断言通过，但runtime-smoke.test.ts afterAll rmSync对自有临时目录EPERM，tests1/整叶failed，未到postCheck，批次立即停。只读失败树元数据、不删除/改权限/枚举进程。私有观察最初有相对manifest定位准备错（35/36，cleanup已返回）留档，纠正该自有路径后原36断言/原rmSync通过。一次原整叶无观察器复核165/165、tests0/post2后才继续其余叶；根因/锁持有者未知，不放宽cleanup/期限或宣称稳定。
3. 包内SDK helper首次因调用方没建快照输出目录ENOENT；原默认子进程已调用但快照与断言未到，不能称通过。新自有准备目录、原helper/限时唯一纠正后双模式通过。新D3私有helper首次误猜包内contracts路径而在顶层import失败，未建库/worker/HTTP；按manifest修路径，顺便按既有helper校定尚未执行的cards表查询，原件保留，纠正后4控制通过。均非业务RED或产品修复。

### 25.5 交接与权限

工作根`artifacts/B09/B09-FIX-1/20261111T110803Z-d3-budget-implementation`：regression-matrix、current-code-identity、actual-declaration-inputs、全部RED/失败/恢复原件、native-d3/report、parser13、compatibility-applicability及最终handoff/seal。旧11127封存入场零漂移，后置仅预期本轮改动；旧数据库/旁文件80＋更早94继续不读/hash/query，失败自有Temp只元数据观察。seal是完整性绑定，不是接受/授权。

T04/T05/T06仅当前本地范围完成；T07新45秒＋D3源码/证据待未参与实现的独立会话复审，T08仍缺新直接授权及同次完整两case，T09/T10pending。旧R4仅a02f有效、父R5/E01及旧真实预算/候选失败不自闭，不从相似合成轨迹唯一归因旧MODEL_BUDGET_LIMIT。D3阶段真实collector/供应商/system凭据操作均0；旧Key保留，旧预算和approved JSON不续权，无新Agent/model/Git/Gate/后轮/Flutter/发行权限。ADR003→002/B13不变，整轮review/blocked/allCurrentRequiredPassed=false。


## 26. R5公开IPC预算门禁整改与当前完整回归清理阻断（2026-11-11）

2026-11-11 R5整改：独立R5在8938目标指出唯一P2 B09-FIX-1-R5-01（公开IPC旧预算门禁），本轮采纳；仅将commands/envelope两份schema同步至已批准D3字段/上限，保留严格校验、IPC1与连接Job原期限。42/19/23真实入口RED后，当前公共契约及实际JSONL/自有库/受控worker46/46；完整新源/包/声明与最终指纹以修复轮§26/status为准，旧2310/1038不覆盖新源。修复待独立复审、真实权限仍全部关闭，整轮review/blocked。

入场R5共113290字节/d22c9c46…，HEAD41932363…、1469695字节diff72b5674c…及21附录与8938一致；10611封存中10521非DB核对，仅R5追加一项预期差异。90数据库/旁文件与更早80/94排除，不打开旧库/旧Temp或Key脚本。当前工作根`artifacts/B09/B09-FIX-1/20261111T153527Z-r5-public-budget-contract-fix`。

公开RED为42总/19过/23失败/0skip；两份schema最小同步后42/41/1，剩余为新测试把相对grant误当较早绝对deadline，原件保留。依既有分层代码纠正断言并新增4个更早期限/连接Job等号拒绝对照后46/46，未为该断言改变产品期限或运行时。旧审查/失败/unknown账保留，当前新源其余必测与新包未完成，不自批P2/整轮。

### 26.1 当前执行与停止点

R5-01公开IPC预算门禁已做本地最小整改，当前305a8f3b…/250源/1647编译/137输出+receipt138；42/19/23业务RED→最终46/46，原配置邻接289/289（初次2个回复超时及私有2/2观察保留，原因未知）。完整源码2356条断言全部过/0skip，但runtime-smoke afterAll清理EPERM，success=false/exit1，不能称完整通过。未新打包/跑13比较/九叶正式回归，不以旧8938证据替代；当前review/blocked/needs_evidence，P2待独立复审、真实权限全关。

| 验证 | 实际结果 |
|---|---|
| 公开入口RED | 42总/19过/23失败/0skip；Host commandError、commands/envelope三层及实际JSONL路径 |
| 最小两schema后 | 首42/41/1为新测试相对/绝对期限误断言，原件保留；纠正并补4等号拒绝对照后46/46 |
| format/type/build/secrets/repro | 均exit0，未改SDK/时限/环境 |
| 邻接第一次 | 289/287/2；既有catalog请求与connection终态等待报TEST_HOST_REPLY_TIMEOUT |
| 有界观察与唯一原集复核 | 私有精确2case观察2/2；原HostClient不改，10秒请求/12秒终态/2秒stop/15秒test保留。私有config导出路径准备失败发生在收集前，另存纠正；观察不是验收。原配置/原选择无观察器289/289 |
| 完整源码 | 79文件/2356断言全部passed、0skip，但runtime-smoke36断言后afterAll rmSync EPERM，suite failed、success=false、exit1；不称2356/2356完整GREEN |
| 新Windows包、私有T05、13比较、九叶正式 | 本次未执行；旧D3包/报告不能绑定305a；265旧声明不当当前266计划已执行 |

完整旧2310具名出现保留，唯一新增46，不叠加重复/private次数。邻接原现场未留Host阶段/完整stderr，不能恢复SDK或OS具体根因；私有models.list约1871ms回复/1901ms close，connection约1935ms终态/1970ms close仅证明该次正常。原2356完整命令中的SDK/其他断言通过也不关闭历史稳定性。当前EPERM与D3旧清理同类，未知锁持有者/原因；不再无证据重跑，不加rmSync重试/延迟、不删失败目录/改ACL/枚举进程。只对自有pov-b02-fixture-27MYp2做depth4/128项界的12条元数据观察，未读/hash/copy文件内容或跟随链接。

### 26.2 新身份、交接与剩余工作

源码`305a8f3beb703f79de8144e2af3bb70c691bd6469bcaac87048b475087dc32ae`；receipt`fbb58ae13dd82e2080363dfce6cc3daa6c9ed7e5ab2ff3c5136db1a66119ea63`；规范化Harness`46f2c8f90c74aca935e6178f1897e2d769b0153593dce05ae2afddf66209cd67`。250源/1647编译/137输出+receipt138，编译输入全字节不变，仅commands/envelope两项输出变更；新增46测试及mapping进入source。266唯一声明、2358比较只是当前计划/冻结，正式执行为0，不制造post2。元数据六文件不入声明；原R5全文及R1～R4前缀、父审查、旧闭账和其他轮次/Gates保持。

交接`artifacts/B09/B09-FIX-1/20261111T153527Z-r5-public-budget-contract-fix/R5-public-budget-contract-blocked-handoff.md`；当前指纹、原命令/失败、封存范围与核验数见同根identity/regression-matrix/review-fingerprints/seal-validation。T04仅本地修复完成，T06当前blocked，T07/T09待独立，T08授权关闭；本阻塞记录不是T10/FIX-1/父B09或Gate完成。下一步先有界定位当前清理失败，再按适用范围完成当前包/13/九叶并复审305a或后续新目标；四类真实外证、同次完整两case及新直接授权仍缺，旧失败usage和保守预留不回填。

## 27. runtime-smoke异步清理候选与当前本地恢复（2026-11-11，待独立复审）

2026-11-11清理整改：在R5公开IPC修复305a之后，当前原runtime-smoke清理EPERM已做有界定位和仅测试夹具最小候选：返回单次可等待的fs.promises.rm，显式maxRetries0，错误与原hook15秒保留；不改产品监督器/SDK/预算或加sleep。6项清理契约RED1过5失败→新6+原36共42/42；原36业务/回收断言不删。原同步受管序列可复现EPERM，异步控制成功且无chmod/unlink错误回退；但ProcessWrap1也能同步成功，未证明全部历史OS/锁持有者原因。完整/新包/声明及新源独审以修复轮§27/status为准，旧305a/8938不冒当前通过，真实权限仍关闭。

本次仅依据用户“继续修复”离线执行。新根`artifacts/B09/B09-FIX-1/20261111T165738Z-cleanup-causality`，入场2544封存零漂移、HEAD/diff与305a目标匹配，旧失败Temp/数据库/Key脚本不动。原Node24.22.2/SQLite3.53.4/uv1.52.1保持。复制但不启动的控制清理成功，原4受管worker序列的即时删除与一check-phase对照均EPERM、8个PID全ESRCH；随后私有native close回调控制证明高层close可早于native回调，但ProcessWrap1仍可清理成功，故不以它认定根因，也不引入私有handle等待或延迟修复。独立存活镜像leaf控制rmSync/unlinkSync都拒绝；异步候选与新同步对照这次均成功，候选17次正常文件系统回调、chmod0/unlink错误0。不能据这些控制恢复旧现场锁持有者或保证冷启动稳定。

6项新测试只执行本仓库可信afterAll回调表达式，验证可等待完成、失败原样上抛、单次调用/显式maxRetries0和原hook期限；是清理契约RED，不是模型业务RED或OS错误证明。原测试36条/超时/PID回收/路径/哈希断言不改，B02加入新6，B09显式加入新6及原36。Node异步rm自身Windows内置错误处理仍是固定运行时行为，maxRetries0不意味着改写Node全部内部策略；当前成功控制未使用chmod或unlink错误回退，没有新增应用层retry/backoff/权限绕过。

原同步失败目录与本次四个失败对照目录均保留，不删除、不改ACL；原35/36搬迁失败、EPERM、IPC超时、错误假设和本次编辑守卫误读均原样保留。类型/完整/新包/13/声明未完成前不自批GREEN；R5-01及清理候选均须未参与实现的独立会话复核。

### 27.1 当前完整结果与未关闭边界

当前7a0843aa…/251源/1647编译/137输出+receipt138：仅清理夹具增量不改产品；完整2362/2362（80文件0skip）、新7694文件/134组件Windows包与实际包内Node24.22.2验证、13解析/T05私有11及九叶本地均通过。B02/B04/B08/B09仍各缺正式外证post2；R5-01公开预算修复和清理候选/IPC恢复风险待独立复核，不能称B09/FIX-1/Gate通过。历史EPERM/SDK/IPC根因与锁持有者未知保留，全部旧真实授权关闭。

完整2362包括原2356全部具名出现加本轮唯一6项，80文件零失败/跳过，afterAll正常完成；不是只数断言掩盖hook失败。类型/构建/格式/有限秘密扫描/重复构建均0，原runtime-smoke beforeAll及12个注册测试表达式共13项规范AST相同，原36断言保留。R5原42/19/23及46GREEN为原件继承，新当前全源/B09实际覆盖这些入口，不重标旧2356失败。

新Windows包7694文件/134组件在中文空格/&路径，用包内24.22.2实际SDK双模式（原15秒不改）、两自造PDF/两协议回环4请求/4CLI16方法、缓存/人工数据/独立SQLite3.53.4读回、细流、4fail-fast、12完整性及4D3账本控制通过。D3原生4控制24回环请求为合成usage；报告不和2362相加。额外公开最高预算原生CLI补证为两分析case+两connection case、6CLI22方法/6回环请求，SDK两协议均实际收到8192输出参数；独立只读原生读回4analysis Job的deadline-created分别300010/300001/300005/300001ms，2connection分别45007/45011ms（包含排队至授租的毫秒差），证明显式分析5分钟未扩大连接Job45秒；不是实等5分钟、供应商/系统Key或实际财务证据。新包payload前后不变，T05私有11与当前13解析均已实际执行。

细流首次只缺私有provider-fixture-fine.mjs，发生在bundle核验后的顶层import、库/worker/provider尚未创建；原错误保留，仅复制以前同字节私有fixture后新label执行通过，未改产品/原断言/时限。早前试图修正本已正确regex的编辑守卫在任何写入/命令前停止，已单列，不冒测试失败或RED。

| 叶 | 本地测试 | 实际输入 | 整叶退出 |
|---|---:|---:|---:|
| B01 | 53/53 | 264 | 0 |
| B02 | 171/171 | 265 | 2 |
| B03 | 58/58 | 263 | 0 |
| B04 | 241/241 | 263 | 2 |
| B05 | 261/261 | 265 | 0 |
| B06 | 118/118 | 265 | 0 |
| B07 | 135/135 | 265 | 0 |
| B08 | 325/325 | 258 | 2 |
| B09 | 1126/1126 | 259 | 2 |

全部本地build/types/format/secrets/repro/tests为0；2488次重叠执行、2367项实际输入比较、267唯一输入，不与2362/私有/原生混加。四post2实际分别WINDOWS_RUNTIME_EVIDENCE_REQUIRED、LIVE_DOI_EVIDENCE_REQUIRED、ACCEPTANCE_EVIDENCE_REQUIRED、B09_EVAL_REPORT_REQUIRED；当前B05绑定新13报告，不注入旧真实报告。

### 27.2 当前指纹与独立交接

源码`7a0843aa0d3f6a7b6628f19ad1803bf48698e73b40bb59f3a6a4333d18616e04`，receipt`a3ffe1febe36a986ece7f8b10220f9d6d7db74cf99dfc6615f1023b1a502848f`，规范化Harness`ffb79f55e9288f7f67c0736d819c27de31f1e33bf8e106c19b6bfbf474d56752`。251源/1647编译/137输出+receipt138；相对305a全部编译/输出字节不变，源码变更仅夹具/新测试/映射；相对独立R5的8938仍含两份公开schema修复。存储/库/只读handler编译字节未改，旧H2/H3及186+8没有重跑，只作限定继承；当前新自有库/人工保护/读回另有实跑，不能称全部语义等价。

当前无未解决的适用本地必测失败，T04/T05/T06仅本地范围完成；清理候选、R5-01、IPC恢复及历史未知原因须新独立复审，不自批关闭。四类外证、完整同次真实两case和T09仍缺；最新真实权限2026-11-11T06:22:56.422Z关闭，当前provider/collector/SystemKey操作0，不重开旧余额或grant。当前新自有SQLite可封存，所有历史库/旁文件及旧失败Temp继续不读内容/不改，四个本次失败对照目录不清理。

交接`artifacts/B09/B09-FIX-1/20261111T165738Z-cleanup-causality/Cleanup-and-R5-independent-review-handoff.md`；精确文件、原命令、当前输入、原失败/反例/准备错误和封存hash/count见同根review-fingerprints/regression-matrix/handoff-validation/seal-validation。状态仍review/blocked/needs_evidence/allCurrentRequiredfalse；不代表T10/FIX-1/B09/Gate或发行完成，不自动Agent、真实授权、Git、后轮或Flutter。

## 28. R6公开连接绝对截止最小整改与当前本地验证（2026-11-12，待新源独审）

### 28.1 入场与逐项处置

先按ADR003→ADR002和修复/父轮规则核验。独立R6报告133211字节、SHA256 `24571a9cebb10b31e5351913d46fcb7fa29e6ad3f59850fac1d0cc7aa1de0e79`，原113290字节前缀保留；目标7a0843aa…、HEAD `419323634caa5a0141882bf9567b378fd05209ee`、排Key完整HEAD diff `9bd93e0ee97e0e1c9c875f34ecdc7ad1e79c98d0cd1280d8a67b3dadab418e7b`及17项附录相符。原10519封存核10425非DB项，94历史数据库/旁文件排除，唯一预期变更是R6追加。首次纯hash外层180秒中断原件保留，分段落盘续核完成；非业务RED，不归因SDK/OS。未读取/hash/copy Key脚本、旧失败Temp内容或旧数据库。

- R5公开schema问题：依R6限定关闭，未改两schema；不是实现自批。
- 清理/IPC恢复：依R6限定接受7a08当前恢复证据，不证明EPERM、SDK/OS/锁持有者或冷启动根因；新适用必测再失败仍重新阻断。
- 新P2 **B09-FIX-1-R6-01**：全部采纳。公开connection.test未将持久Job绝对截止传给模型链，定时取消与最终拒收不保证最后派发边界。当前仅本地implemented，未独立关闭。
- 父B09-R5-01完整验收、E01、四外证及同次两case/T08/T09不因上述接受而关闭。R6是独立未实现会话，不冒称原R1～R5审查者续审或精确模型身份已认证。本会话按用户Astra修复例外工作，未切模型或启动Agent。

### 28.2 最小修复、有效RED及准备错误分账

生产仅 `services/host/src/ipc/methods.ts` 的原connection.test handler添加 `deadlineAtMs: e.deadlineAtMs`，沿原ModelService→broker→worker现有窗口复查；不重写截止机制。连接Job仍45秒或更短host cap；显式相对grant300000不替代更早绝对截止。取消/首错、准备前计时、等号拒绝、借Key/boot后携Keyrun/每次fetch/工具/结果检查及有限清理保持。D3全部预算、D1字节帧界、SDK1.4.0/已发布bundle、无请求SDK native15秒/20秒wrapper、PDF5秒/凭据3秒/普通15秒测试、SQL/schema/IPC1/Harness3/依赖均不改，真实授权不续用。

新增 `tests/analysis/connection-deadline.test.ts` 72项：实际serve/registry/Job/ModelService、真实自有SQLite及memory store，仅child传输受控；32项SDK控制实际执行锁定adapter/SDK与fake fetch。覆盖45秒/12秒、前1ms/等号/后1ms、借Key/boot/携Keyrun、两协议首次与合法工具后续派发，以及正常/取消/首错/观察器对照。只控制Date.now，不推进或替换native timers，parent signal未被Job timer取消时也必须阻止新派发。相对模型额度保持最高值，不把相对grant与Job截止混淆。

首组72/18/54中12项因新假SSE误用非白名单readCurrentPaper，初次一行候选60/72；这12项不是期限缺陷RED。改合法get_paper_metadata+同scope paperId后，第二组又显示私有bridge的owned-tool-1不符原Host /^tool-\d+$/，12项同样不计业务RED。两组及错误分类、更正原件保留，未改生产白名单/协议守卫或放松断言。把仅本次一行暂还原到精确入场生产字节，再用修正的合法夹具取得最终 **72/18/54/0有效RED**（Host边界24、SDK边界24、优先级6，零阶段/准备/超时错误），恢复同一一行后 **72/72**。随后只格式化，types0，未改旧测试。

私有native helper在执行前读API发现openLibrary为async，先补await并留草稿/解析记录，无先行库/worker/HTTP。只读身份检查器曾对零参数AST call访问arguments[0]而TypeError；原脚本/log保留，单独prepared版仅加长度守卫后退出0，全部断言保持，非业务RED或产品修复。两次只读导航结构/路径误读亦留分类，不当测试失败。工具升级提示未执行。

### 28.3 当前源、实际验证与计数

当前源 **`6fe98717276d2cd34305ab75d576f7a5c799eb33b61d74ed1f7e6af99b739ddf`**；252源/1647编译输入/137输出+receipt138，receipt SHA `17552e3b5ed899fb1a3e5f80a77c2d548920cfcb184dc778f4d9e700009fc7e2`，normalized manifest SHA `00d97051641e34a6c6375d56c5ce1e1dea8daa729e67dcb7f221d4b0e234f04b`。重枚举及实际输入/输出核验成立：相对7a08只有methods.ts一项编译输入、methods.js一项输出改变；运行时代码逐字归一化比较只有该一项option。来源新增72项测试文件、修改methods及Harness mapping；旧选择/checks/postChecks/顺序均保留，只给九叶增加来源、B09增加新测试。

- 目标72/72、相邻387/387、**完整2434/2434，81文件0fail/skip、success=true/exit0**；旧2362具名出现全部保留，仅新增72。types/build/format/有限secret scan/repro均0。
- 新包 `artifacts/B09/B09-FIX-1/20261112T001704Z-r6-connection-deadline/windows-x64/后台 包 & R6`：7694文件/134组件，实际包内Node24.22.2/SQLite3.53.4；使用已核缓存，无下载/升级。旧Node包只供前段控制运行时，不冒新包准入。
- 原native SDK双模式/原15秒、两PDF两协议4回环请求/4CLI16方法/缓存与人工保护/独立SQLite读回，800000-byte细流2case，failfast4，完整性12（8负4正/13请求），D3账本4/24请求均实际通过；payload未变。
- 公开最高预算补证：两分析+两连接、6CLI/22方法/6本地请求，两协议收到8192输出参数；独立新库6 Job完成，分析deadline-created为300005/300001/300004/300000ms，连接45006/45009ms（排队至授租差≤1000ms仅证据比较，不放宽产品期限）。
- 新原生R6专项12：当前包真实JSONL/Job/broker/memory/实际worker，不mock spawn、不改worker时钟/loader/timers。仅Host原worker-boot观察点控制Date.now；4个截止前正例各1请求，8个等号/越界负例零携Keyrun/零HTTP，全部parent signal未被Job timer取消、cancel调用0、12实际worker-close/独立新库读回（integrityok/FK0/Run0/Card0）。这不是worker跨进程时钟等号测试或真等45秒/5分钟，也不证明冷启动/历史根因；worker后续派发精确边界由公开72中的实际SDK fake-fetch控制单列覆盖。
- T05私有11、当前parser13实际通过，不与源用例相加。30个相关存储/库/解析校验编译输出与入场及D3基线同字节，paper.open/read/history.list/read四handler AST未变；旧H2/H3及186+8未重跑，仅该限定继承，无旧DB读/hash/query。当前新库/cache/readback另有实跑，不称全语义等价。

三声明入口先冻结后执行原npm/Harness；四外证post2均为当前实际结果，不是沿旧表：

| 叶 | 本地测试 | 实际输入 | 整叶退出 |
| --- | ---: | ---: | ---: |
| B01 | 53/53 | 265 | 0 |
| B02 | 171/171 | 266 | 2 |
| B03 | 58/58 | 264 | 0 |
| B04 | 241/241 | 264 | 2 |
| B05 | 261/261 | 266 | 0 |
| B06 | 118/118 | 266 | 0 |
| B07 | 135/135 | 266 | 0 |
| B08 | 325/325 | 259 | 2 |
| B09 | 1198/1198 | 260 | 2 |

九叶本地build/types/format/secrets/repro/tests均0，合计 **2560重叠测试执行、2376输入比较、268唯一输入**；不是2434之外新增覆盖。controller0仅确认预期四post2：B02 WINDOWS_RUNTIME_EVIDENCE_REQUIRED、B04 LIVE_DOI_EVIDENCE_REQUIRED、B08 ACCEPTANCE_EVIDENCE_REQUIRED、B09 B09_EVAL_REPORT_REQUIRED。B05使用当前13报告，B09未注入旧失败live报告。执行前freeze保留actualNotExecutedYet=true，实际完成另见actual-declaration-inputs.json，不回改原快照。

### 28.4 交接与权限

工作根 `artifacts/B09/B09-FIX-1/20261112T001704Z-r6-connection-deadline`；矩阵/指纹/原始命令/失败分类/新包/当前声明与最终seal见该根，入口 `R6-connection-deadline-independent-review-handoff.md`。本轮公共增量12路径（11改+1新）与完整dirty HEAD diff分列；旧用户改动、原审查、失败、grant关闭、未知usage和保守预留均保留。六最终元数据不在268声明内，末态再核不漂移；Git只有只读检查，HEAD/index不变。

当前allCurrentApplicableOfflineTestsPassed=true、affected declarations complete，但 **allCurrentRequiredPassed=false / review / blocked / needs_evidence**。R6只审7a08，不覆盖6fe新源；R6-01须未参与实现/实测的独立会话复审，不自动Agent。下一步T07复审当前源和本轮证据，再由用户另给四项真实外证的新直接授权；T08/T09/T10未完成。B02真实system凭据write/独立进程read/自建cleanup、B04公开DOI、B08双协议provider、B09同次完整两case均未在本阶段执行，不从政策/保留Key/旧JSON/余额续权。

ADR003→002保留当前开发包/适用原生凭据要求，干净Windows/无预装Node及发行验证V01/V02到期，macOS/Debian原生延期不passed；不索提前资源、不将构建当三端功能验证。不自动Git写/Gate/B10/Flutter/Actions/Release，B13质量边界不变。

## 29. 先验收后合并独审的新授权与入口准备失败（2026-11-12）

### 29.1 用户决定和新权限

用户先要求“我先授权你补全验收证据，然后一并复审”，随后确认本次具体参数并回复“执行”。据此只调整本次执行顺序为T06→T08→T07/T09；独审仍须未参与实现/实测的会话，不自批或自动启动Agent。T07/T08的依赖调整来自本次用户决定，不改任务编号/标题/负责人，旧顺序和旧结论保留为历史。

当前源仍`6fe98717276d2cd34305ab75d576f7a5c799eb33b61d74ed1f7e6af99b739ddf`/252源/1647编译/137输出+receipt138。新窗口`2026-11-12T03:34:42.894210Z～04:04:42.894210Z`：B02仅自建合成系统凭据写/跨进程读/清理；B04两DOI `10.1038/nphys1170`、`10.48550/arxiv.1706.03762`，仅Crossref/DataCite元数据、8HTTP/8MiB/60秒、不PDF；B08既有Flash双协议4请求/256输出/32768总token/估算USD0.05/60秒；B09原两MIT自造PDF与既有Flash OpenAI配置，8请求/2048输出/65536总token/估算USD0.10/整次60秒、case45秒。收到确认起30分钟；既有Key只读保留、允许自建可用性探针清理，首错或用量未知即停、无自动重试/续窗。

### 29.2 实际停止点：实现会话的准备错误，不是产品实测失败

工作根`artifacts/B09/B09-FIX-1/20261112T033442Z-authorized-acceptance`。首次纯预检脚本把Windows绝对路径直接用于ESM import，报`ERR_UNSUPPORTED_ESM_URL_SCHEME`；保留原件，仅用`pathToFileURL`纠正两处可信工具导入后，当前构建、268声明、7694后台payload、Node与完整Git diff核验0。该准备纠正没有启动实际collector或读取凭据，不算业务RED。

随后本会话错误地把`kind=backend`的R6后台包视为`backend-with-smoke`配套包，指定了实际不存在的`smoke/main.mjs`。唯一Node启动99ms/exit1/无外层超时，`MODULE_NOT_FOUND`发生在任何smoke/host/SDK/凭据代码执行之前，未生成B02报告。**这是本会话入口准备失误，不归因产品、系统环境、OS锁、SDK或供应商。** 按首错约定于`2026-11-12T03:47:53.756019+00:00`关闭本批全部权限/余额；不撤销闭窗，也不因名义有效时间尚余或实际消费0而重试。

真实collector0、system凭据操作0、外部DNS/HTTP0、模型请求/token/费用0；这里0由入口未加载证明，不是将已外发请求的未知usage补0。B04/B08/B09均未启动，B02正式实测未进入。没有第二次真实collector、Key读删或模型请求；原B09最近真实分析仍是§23的失败，未用本次准备错误覆盖。

### 29.3 闭窗后只做离线准备

使用既有`tools/package-smoke.mjs`与已核R6后台包，创建新的中文空格/&路径配套包：**7699文件/134组件、kind=backend-with-smoke、source6fe、包内Node24.22.2**。纯哈希/来源/入口绑定已实际通过，manifest SHA `b94615596cbc89f341e31ade1a68062ec469f78391c7d82fa7a4c4ff75b75acd`；必须使用该配套包自身Node执行其smoke入口，不能借原backend路径的Node冒充insideBundle。没有执行新smoke、SDK或凭据程序；生成和核验包不等于B02验收通过。

B04复用已审计的首错停止/system lookup/全地址pin/TLS/逐跳/原body旁证控制，四helper同字节，runner仅改一处自有输出base路径；当前缺start/新授权文件是有意fail-closed，12个相对导入已静态核对，原六项纯fake transport审计控制实际6/6、零skip/外部网络，不计入2434源码测试。结果摘要最初错按TAP读取Node24默认spec计数而AttributeError；只重解析原输出，不重跑测试，原记录保留。B08未来明确选择`tests/live/providers.test.ts`两项，B09另选`tests/live/analysis.test.ts`一项/两case，仍用原live配置和原断言；当前B08一键CLI未传确切文件，会将同时登记的B09也选入，因此不以该CLI发起本次分开的阶段。此为执行选择核对，不是删除、跳过失败或新实测。

### 29.4 声明、状态及后续

本次无产品/公开测试/契约/依赖/原构建改变，无新增业务RED；完整2434/2434、B09本地1198/1198、新R6后台及原九叶只按同源字节继承，不冒新执行。仅六份非声明元数据增量；它们不在268声明中，末次只读绑定及封存见本工作根`handoff-validation.json`与`seal-validation.json`。旧10621封存/原失败保持，历史DB/旁文件、失败Temp、Key脚本不读/hash/copy；本次封存不是独审或Gate。

T08继续blocked，需要新的直接授权才可用已准备好的入口再执行；不自动重开本批或旧grant。四项真实外证仍缺，R6-01仍待6fe新源独审，T07/T09按用户决定留到证据后一起审，T10及任何Gate/后轮不通过。ADR003→002延期/发行边界不变，不索取当前干净VM或另两端原生资源。

## 30. 新重试补齐B02/B04，B08私有启动器环境缺口停止（2026-11-12）

### 30.1 新授权与已完成的当前证据

用户“进行重试”接受上一条同范围额度的一次新批次；窗口`2026-11-12T04:08:03.858373+00:00～2026-11-12T04:38:03.858373+00:00`，不是旧余量续用。工作根`artifacts/B09/B09-FIX-1/20261112T040803Z-acceptance-retry`，当前源仍`6fe98717276d2cd34305ab75d576f7a5c799eb33b61d74ed1f7e6af99b739ddf`/252源/1647编译/137输出+receipt138。入口先核验配套包kind/7699文件、其自身Node1c3313…/24.22.2、当前完整构建及268声明，未放宽任何参数。

- **B02真实一次8960ms/exit0**：使用配套包自身Node，host/无请求SDK/SQLite3.53.4、真实system合成凭据写入/独立进程读回/仅自建条目删除、受管进程退出均通过。`tools/verify-b02.mjs`当前开发范围准入0；report SHA `f5a57c5dc2eb123ecce8dd3b373e287001919383442295f75aeab1bf7738341e`。不是干净Windows/发行或Gate批准，不涉及既有模型Key。
- **B04真实一次**：原生wrapper5601ms、报告5186ms，4HTTP响应/21330应用body字节，Crossref/DataCite两限定DOI元数据正确落库，同进程重开2/2、随后独立包内Node进程读回2/2、integrity成立且无额外HTTP/DNS。当前只读准入0，report SHA `b6f05733701af6f7c87ea38193c9c03ce00809d37eb837213342c48943d6b71f`。只元数据、不PDF、不模型，原body/DTO/系统lookup/全地址pin/TLS/逐跳及首错停止保持。

B04初次只读准入的私有调用误用了不存在的`--report`输入；原工具只读`POV_B04_LIVE_REPORT`，因此按预期缺证据退出2。保留原件后，仅向同一成功报告传正确环境路径进行只读准入0；**没有第二次collector/网络请求或改写成功报告**。这是调用准备错误，不是实际DOI请求失败或放宽准入。

### 30.2 B08停止点与闭窗

按原live配置明确选择B08两协议文件，但其Node在98ms、进入JavaScript/Vitest/collector之前，native `ncrypto::CSPRNG(nullptr, 0)`断言退出134。没有live report或测试JSON，测试计数不可用/null，不能记作2项业务失败、跳过或通过；系统模型Key未读、无供应商请求，B09未启动。本批于`2026-11-12T04:13:16.125383+00:00`首错关闭全部剩余权限/名义余额，未自动再发起live或延长窗口。

这里B08/B09模型请求、token、费用0，由JS入口未执行/后续阶段未启动证明，不回填历史未知消费；本批确有B02系统合成凭据操作与B04四次公网HTTP，不能概括成整批“system/网络0”。既有模型Key保留，没有模型Key值进文件/argv/env/日志。

### 30.3 私有启动器离线定位与最小更正

本会话的Python隔离env白名单按字符串`SystemRoot`筛选，但Windows的`os.environ`迭代键是`SYSTEMROOT`，导致遗漏；原JS入口通过`process.env.SystemRoot`读取并无此大小写问题。仅本次私有启动器的可复现因果：同一核验Node、同一其它env和crypto-only脚本，缺SystemRoot时native134/CSPRNG，**只补SystemRoot**即0且`cryptoReady:true`；再用实际一行修正后的runner（按`k.upper()`保留SYSTEMROOT/WINDIR）执行相同纯crypto控制，也0。只修私有执行器，保留白名单和隔离，不复制整个环境、不改系统设置、依赖、SDK、产品限额/逻辑或TLS/随机数检查。

初次错误地用`--version`代替完整初始化对照，两份stdout均版本字符串，控制断言失败且未保存exit码；该错误对照原输出保留，不作因果证明或重跑。其后明确的crypto初始化A/B与实际修正runner三条控制另列；都不是SDK/provider实测或历史OS/SDK/冷启动根因修复证明。修正后B08真实collector未执行，闭窗不撤销。

### 30.4 当前剩余项与声明交接

当前B02/B04新实证已与同源旧本地检查结合获得只读准入，仍待独立复核；旧九叶里当时四个post2原件不改，不冒本次重新跑了完整Harness。只要源码/构建继续一致，后续无需为本次缺口再次操作B02凭据或B04网络；**剩余B08双协议与B09同次完整两case仍须新的直接权限**，不能沿用本批未用额度。R6-01代码及全部新实证按用户决定合并交未参与实现/实测的会话复审；不自动Agent/自批/Git/Gate/后轮。

本次仅六非声明元数据增量，源/公开测试/依赖/实际构建及268声明不改，原2434/1198/新R6后台与原本地九叶仅同字节继承，未执行新业务RED/全源/整叶。新证据/零模型账/环境控制/范围验证/封存见本根`current-external-evidence.json`、`model-budget-ledger-closed.json`、`B08-native-environment-controls.json`、`handoff-validation.json`及`seal-validation.json`。旧grant/失败/报告、历史库/失败Temp/Key脚本保留不触；只对本次新自有已关闭B04库封存。ADR003→002及B13边界不变，整轮仍review/blocked/allCurrentRequiredPassed=false。

## 31. B08真实双协议通过，B09会议综述分类规范化失败（2026-11-12）

### 31.1 本次新授权和实际执行

用户明确“授权”，接受仅B08/B09、原额度合计配置估算≤USD0.15及新30分钟窗口。实际登记`2026-11-12T05:42:37.213871+00:00～2026-11-12T06:12:37.213871+00:00`；B08四请求/每响应256输出/32768总token/估算USD0.05/60秒，B09八请求/2048输出/65536总token/估算USD0.10/整次60秒、case45秒不变，既有Key只读保留及自建可用性探针清理，首错或用量未知即停。B02/B04没有重复真实操作，旧所有窗口/名义余额不复用。工作根`artifacts/B09/B09-FIX-1/20261112T054237Z-model-acceptance`。

沿已核验大小写修正的私有runner，先对当前配套包/自身Node/完整构建/268声明做纯校验，再以实际隔离env运行crypto-only检查0；没有SDK预热或限时改变，不据此声称冷启动。产品、公开测试、依赖、source6fe/252/1647/137+receipt138保持。

**B08实际2/2、零失败/跳过、退出0，随后原只读准入0。** 两API协议族各完成真实文本/领域工具闭环，合计4请求、2工具、5681token、配置估算USD0.001355988，收据settled且用量已知。报告自身没有top-level totals字段，累计量由两case收据相加并与准入结果核对，缺该字段不是未知用量。本次API操作已在窗口内关闭、Key保留，不认证账单、模型内部版本或Gate。

**B09实际1注册/0过/1失败/0skip，唯一collector退出1。** 报告全程`2026-11-12T05:46:52.374Z～2026-11-12T05:47:03.255Z`，首conference-review为partial，比较失败后立即停止，Letter未执行。报告用量已知：2请求、10342token、配置估算USD0.003203772；本批模型合计**6请求/16023token/配置估算USD0.00455976**，不是实际账单保证，也不回填旧未知账。

### 31.2 已知失败边界与不能推断的内容

宿主记录`ANALYSIS_CLASSIFICATION_INVALID`，外层`B09_EVAL_ANNOTATION_MISMATCH`；比较缺`EXPECTED_CLASSIFICATION_VENUETYPE/ARTICLEFORM/RESEARCHTYPES`。有限候选旁证唯一问题是`label_normalization / venueType / labelIndex=0`，数值旁证issueCount0。比较记录citedClaims7/claimCount7；这些只说明已有结构/引用计数与有限规则检查，**不等于科学支持或人工正确率**，结果validation.evidence仍missing，不能隐藏partial。

当前结果中venueType的journal来自**synthetic-publisher-fixture预置来源**，articleForm/researchTypes为空；不能把保留旧来源当作模型成功提交或选择了journal。83条规范化事件只有model/text/tool起止，没有原工具candidate参数；395字符text-delta也没有原rawValue/normalizedValue字段。当前旁证不足以唯一恢复实际失败标签对，不能据此猜具体词值、随意加别名、宣称特定模型标签原因已证明或降低金标准。

仅只读现有报告/诊断/事件作上述定位，没有继续模型调用、重跑真实case、改代码/提示词/标签矩阵/测试/限额或数据库内容。对原失败报告的正式只读准入仍exit2 `B09_EVAL_REPORT_INVALID`，未改报告或hash伪装通过。

原collector另已实际独立进程读回：status partial、7条AI revision、integrity ok、FK违规0；B09模型收据settled/workerExited均true，B08两收据亦然。此处只读已有JSON旁证，不重新打开数据库；持久化一致性和worker关闭不是分类成功或科学质量接受。

### 31.3 关闭权限及当前交接

本批于`2026-11-12T05:47:03.314438+00:00`首错关闭全部剩余权限和名义预算。保留Key、不再probe/read/delete或发模型请求；不因为费用低、余量仍大或原名义窗口未到期而重试。既有已知账与失败report/候选旁证/退出记录全保留；原§23未知用量等历史账不改。

当前**B02/B04/B08**已有同6fe源实证及只读准入（前两项仅精确继承，不重新访问凭据/DOI），只剩B09完整同次两case成功证据及当前代码/实证独审；新证据是否接受仍由独立会话判，不自动Agent/自批/Gate/Git/后轮。建议先离线核对分类规范化契约和输出说明/最小证据补强，而不是盲重试；需要产品修复或新真实诊断时另明确范围和权限。

本次六非声明元数据，268声明、实际构建及源6fe不变，原2434/1198及九叶本地检查只同字节继承，不冒新执行，也不把live2+1并入源码测试总数。旧九叶当时post2原件不回写；当前外证分层见`current-external-evidence.json`与`known-model-ledger-closed.json`。末次只读绑定/封存见`handoff-validation.json`/`seal-validation.json`；只封本次新自有已关闭B08/B09库，历史DB/旁文件、失败Temp和Key脚本不读/hash/copy。平台及B13/发行仍ADR003→002，整轮review/blocked/allCurrentRequiredPassed=false。

## 32. 分类规范化离线排查：机制已确认，精确原标签仍缺（2026-11-12）

### 32.1 用户范围与精确输入

用户要求“进行离线排查”。仅当前代码/受信输出说明、已有非DB报告/旁证与自造控制；无system Key/probe、外网、真实模型、数据库操作或自动修复/Git/Agent/Gate。按ADR003→002，模型角色沿00人工边界，不冒称身份认证或独审。工作根`artifacts/B09/B09-FIX-1/20261112T070639Z-classification-offline-diagnosis`。

入场核旧§31封存9784项，排6历史DB/旁文件，仅核9778非DB，零漂移。HEAD41932363…、index空、完整排Key diff `5875fee0…`、源码6fe/252/1647/137+receipt138/268声明一致。旧库、失败Temp与Key脚本不读/hash/copy，未重跑原2434/1198、九叶或真实准入。

### 32.2 实现与旁证能确定的链路

- `classification.ts:91`对固定轴作NFKC/trim/lowercase及ASCII空格/短横线转下划线，再查既有24 canonical+6 alias；venueType唯一非同名alias是proceedings→conference，其余不认识的标签归unknown，已披露非法lookup另拒。`validator.ts:165`严格要求该结果与提交normalizedValue相同。
- 本次真实旁证inspected，仅venueType/labelIndex0的label_normalization，候选形状已过；当前实际阻断不是API、SSE、输出token或超时。收尾文本自称conference/review/review，不是原工具参数，不能据此恢复实际raw/normalized对。
- `validator.ts:182`有错误即不给完整candidate；`orchestrator.ts:147～155`仍可留七个usableSections，但仅在checked.ok时接纳整组classification。**一个venue错误即可使三个金标准维度都缺模型候选**，不是已证明模型分别错了三项。保留下来的journal来自publisher夹具，不是模型成功值。
- collector当前显式maxAttempts1，因此本次没有进入有限repair；不能因D3产品默认可修复而擅改本次真实授权或自动续轮。receipt/usage完整与领域partial并不矛盾。

### 32.3 15项纯机制与2项SDK假传输控制

私有15项＝12组自造标签对＋映射表一致性、工具说明等价、畸形形状分离各1；全部通过。使用原compiled validator/orchestrator/comparator及仅转译到私有目录的既有合法fixture，fake model全内存；没有修改产品或构建输出。七种不同错配（未知复合短语、已知raw配错canonical、normalized未小写、另一未知短语、中文未知标签、内部tab、非法lookup）得到与真实**非内容诊断和比较**相同的投影；并不恢复真实候选。

如合成`conference proceedings→conference`会拒绝，`conference proceedings→unknown`按现规则可过宿主但仍不满足conference金标准；另一合法journal对也不能满足conference。因此自动改字段/补别名/改unknown或放宽金标准均不是已证实解决。数值旁证0issue与引用计数不是科学正确率。

实际锁定SDK1.4.0两协议各一次内存fake-fetch检查，完整规则与rawValue说明进入真实构造的tool schema，说明各1531bytes/原1536上限内，原SDK15000ms不改；固定SSE不读指令、toolCalls0/no submit，不能冒成真实供应商/原生worker或模型服从证明，也不能证明历史对端的确切接收。无新model credential、网络/DNS或子进程外发。

私有SDK首版记录器误将Request当URL字符串与init.body，原code1/MODEL_NETWORK_ERROR及phase保留；生产明确originalFetch(outbound Request)，只改记录器用request.url/clone().text()后2/2。原fakeFetchCalls在解码后递增，0不是未调用：fetch-start证明原1次假调用，修正后2次，合计3次**假函数**调用、0服务端请求。文档读取括号错误、旧runner在离线目录缺live授权记录而拒启动也原样登记，均不充业务RED/产品故障。未预热SDK、调期限、改加载器/依赖或盲重试。

### 32.4 最小后续建议与仍缺的证据

原raw/normalized对未保存，七对不同输入的投影相同已证明现有记录不能唯一定位实际词值；rawValue说明仅verbatim可能有可用性歧义，但不是已证实根因。下一步建议先确认**collector私有、非内容、固定enum/数字的分类细因签名**：raw字典命中类别、宿主期望canonical、提交值是否canonical/经规范形式才匹配等，固定条数/字节上限并保留总数/截断；不含原字符串/全文/candidate/Key/路径，不改公开诊断、校验/预算/模型行为或第一错误。只有确需原标签时才另限定两个hash绑定自造样本与秘密安全边界，不直接把任意模型字符串写日志。

这只是方案，**本次未实施**；实施先TDD/适用回归，若声明或功能输入变动，旧6fe三份实证不能重标新源。私有插桩也须披露，不能冒无观察器正式验收。原真实窗口和余额全部关闭，未来任何模型取证/复验需新直接授权，不为本次排查自动收费。完整方案见`Classification-diagnosis-and-options.md`、`diagnosis-summary.json`与`source-evidence-map.json`。

本次仅六非声明元数据，源/构建/268声明不变；私有15+2不加到2434/1198。B02/B04/B08既有同源实证继续保留，当前B09真实失败与6请求/16023token/估算USD0.00455976账不改，历史未知账不补0，Key保留。当前仍review/blocked/allCurrentRequiredPassed=false，R6-01和累计代码/实证须独立会话复核；最后只读绑定与新封存见`handoff-validation.json`/`seal-validation.json`，不是独审/产品修复/Gate/发行批准。

## 33. 分类失败非内容细因旁证：最小实施与当前验证（2026-11-12）

### 33.1 明确授权及变更范围

用户“开始实施”，承接§32最小方案；仅本地TDD/实现/适用验证，无新真实模型、system Key/probe、外网、Git、Agent/Gate/后轮授权。工作根`artifacts/B09/B09-FIX-1/20261112T083823Z-classification-reason-diagnostic`。入场§32封存2044双遍目标只读核对无漂移、HEAD41932363…/index空；既有6fe源码/构建/原268声明及历史grant/实证/独审原件保留。ADR003→ADR002与模型身份人工边界不改。

实际功能变更仅控制端`tools/b09-classification-diagnostics.mjs`与`tools/b09-analysis-check.mjs`：

- 新`candidate-classification-reasons.json`只含固定enum、有限整数/布尔/null：维度/索引、raw字典命中类型、宿主期望及提交canonical、提交规范形类别、UTF-16 code units与UTF-8 bytes。free-text期望/提交原值永不输出；输出词表只是私有诊断白名单，映射仍调用原host函数，不是新接受政策。
- 重用原bounded inspector/normalizer/rule disclosure，先在既有depth16/nodes8192/1000项/24576bytes及原schema下检查；拒getter/proxy/非法原型/额外字段。最多4条，真实总数及截断；固定JSON上限4096bytes，不宣称OS/RSS沙箱。没有候选为null，无法检查为unavailable+null计数，不伪0或成功receipt。
- 位于模型返回后的原active检查之后，状态每次调用重新置null；不影响输入、结果、收据、业务错误、取消/截止、工具/调用次数或财务结算。新文件写入sync throw/async reject隔离，不await、不重试、不日志化错误；旧finally/其他文件保存逻辑不改。
- 不记录原raw/normalized字符串、全文、完整candidate、Key/路径，不反馈模型；不改validator/别名表/提示词/Harness3/schema/IPC/SQL/模型配置或额度。整个collector AST扣除六处上述接线后与入场完全一致，见`collector-ast-preservation.json`。

新增`tests/analysis/classification-diagnostics.test.ts`88项；两份旧candidate/numeric测试只接入真实新依赖并补额外文件预期，旧断言及具名出现保持。`rounds.json`仅所有已实施后台来源新增两文件、B09必测新增一文件，旧顺序/checks/post不放宽。AGENTS/README先定稿再冻结声明；最后六元数据不入声明。累计14公共路径＝12修改+2新增。

### 33.2 真实RED、准备纠正与GREEN

首88/0/88中**87为缺功能业务RED，1是本会话截断夹具前置错误**：每节造10条超过原maxItems8。第一次候选87/88，未用它放行；修8后第二候选/邻接243/244，前置仍错：空numbers的unknown claim只有unknown_text一条，56+1未超64。原“88全有效”说法两次撤回记录，不把这些准备失败冒业务RED或产品故障。

只在明确读取原规则后构造56条各具unknown_text和unknown_numbers的合法形状，强断言旧observer inspected/总113/只见64且未见label条目；以入场collector精确字节重取**有效RED3 88/0/88/0skip**，该项确实到达缺功能断言。恢复候选后**新88+旧156＝244/244**。不改旧maxItems、64界限、预期/期限或生产规则来迁就夹具；全部失败源码/日志与分类纠正保留。

88覆盖七类旧投影错配、30个既有canonical/alias合法对、Unicode码元/字节、全32项真实计数/4展示、旧generic截断独立性、不可检查、额外字段/getter/proxy/循环/超限、依赖异常、输入冻结/不变、旧结果/receipt/参数/调用次数及第一错误、无候选null、post-active拒绝、写入失败及异步reject。

### 33.3 当前完整、包内与独立私有控制

当前功能**`cc720a75625e5b0aa54ddf0662b46de635d6fb0bc8e98286db75769bc521d379`**；254源/1647编译/137输出+receipt138，receipt `06e2de89…`。相对6fe：源新增2/改4/无删除，**全部1647编译输入和137运行时输出字节相同**；receipt及来源绑定更新，控制端collector未伪称随包产品方法。类型/格式/有限秘密扫描/build/repro均0。完整原配置 **2522/2522、82文件、0skip、success=true/exit0、无suite/hook失败**；原2434具名出现多重集全保留，仅增88。

新Windows后台`windows-x64/后台 包 & 分类旁证`7694文件/134组件，用核验缓存而非下载/安装；包内Node24.22.2/SQLite3.53.4实际SDK双模式原15秒通过，双自造PDF/双协议loopback4请求、4CLI16方法、缓存/人工保护、独立SQLite读回和payload不变通过。新parser13实际通过。未重复旧R6期限12/细流/failfast/最大预算/兼容等私有控制，只因对应运行时同字节限定继承原证据，不冒新执行或全面语义/真实服务证明。

另直接执行**可信生产wrapper+save及当前compiled host函数**的8个自造内存case，实际落盘新旁证；最大带缩进JSON1597bytes，错误/结果/输入保持。1个实际wx冲突写入控制不覆盖旧文件也不替换结果；0网络/0child/未构造ModelService、SDK、凭据或DB。8+1独立于源测试和Native/13，非真实评测/账单/历史原值恢复。

### 33.4 原Harness九叶与来源适用性

| 叶 | 本地测试 | 实际声明输入 | 整叶exit |
|---|---:|---:|---:|
| B01 | 53/53 | 267 | 0 |
| B02 | 171/171 | 268 | 2 |
| B03 | 58/58 | 266 | 0 |
| B04 | 241/241 | 266 | 2 |
| B05 | 261/261 | 268 | 0 |
| B06 | 118/118 | 268 | 0 |
| B07 | 135/135 | 268 | 0 |
| B08 | 325/325 | 261 | 2 |
| B09 | 1286/1286 | 262 | 2 |

九叶本地2648次重叠执行、2394次声明比较/270唯一输入；三controller均0，不是整轮批准。B02/B04/B08/B09仅各自当前源外证后置2，本地checks/tests全部0；B05使用本次13报告。原6fe的B02/B04/B08实证保留为其原目标，运行时同字节限定说明不等于正式新源准入；**没有重标旧报告/hash或放宽四个postCheck**。适用性需独立确认和/或另行授权最小补证，不自动再跑三项或收费。

当前只实现“更细的非内容观察”，并未证明真实分类根因或使历史partial通过；最近实际仍§31的6fe conference失败、Letter未跑，原6请求/16023token/配置估算USD0.00455976和所有历史unknown账不变。新cc720未实际调用provider/system Key，无新grant，全部旧窗口/余量关闭。

### 33.5 交接与未完成项

B09 review/blocked/needs_evidence/allCurrentRequiredPassed=false；R6只覆盖7a08，R6-01/累计修复/本次collector和新增证据仍需未参与实现/实测的独立会话。用户“证据后合并复审”的顺序不擅改；不自动启动Agent/切模型、收束finding/Gate或推进后轮。原始标签对与科学支持正确率仍未证明。

本次交接`Classification-reason-implementation-handoff.md`；当前验证矩阵、声明、源码/AST最小变更、外证适用性及最终封存分别见`regression-matrix.json`、`actual-declaration-inputs.json`、`build-delta.json`/`collector-ast-preservation.json`、`external-evidence-applicability.json`及`handoff-validation.json`/`seal-validation.json`。hash仅完整性不是认证或批准。

## 34. 独立R7限定接受与N01元数据校正（2026-11-12）

### 34.1 精确入场与有效审查

按用户修复流程先ADR003→ADR002，读取AGENTS/model-bindings/计划/本轮/issues以及父B09§31/R5/R6。新增R7全文153057 bytes/SHA `dfd9be058c95466e90fd37b156ecb788fc54c23d3e87a2ba2115928e5733c828`；原R1～R6前133211字节/24571a9c…完整。R7是未参与此次实现/实测的R6独立审查上下文续审，不声称本实现会话做了独审或核实精确模型身份，不创建Agent/切模型。

入场HEAD41932363…/index空，排Key完整diff1510948bytes/2069045a…与R7目标一致；13附录全部匹配。重枚举254源得cc720a75…，1647编译/137输出+receipt138及270声明不变。原C封存10279中核10273非DB，6库/旁文件排除不读/hash/copy；唯一差异为预期R7报告追加，不是源码漂移。工作根`artifacts/B09/B09-FIX-1/20261112T115211Z-r7-review-sync`。

一次私有附录parser误扫R7.2“当前功能源”行作为文件路径，FileNotFoundError发生在Git/源码/封存检查和公共修改之前；改为只读取R7.9文件附录后同一原件核验通过。该准备错误保留、不是产品RED或审查报告缺文件。专用read工具不可用仍不安装/升级/绕过私密路径。

### 34.2 逐项采纳与范围

| 项目 | 本次处置 | 不扩大范围 |
|---|---|---|
| FIX-1-R6-01 | **依据独立R7.3关闭代码缺陷**；handler只透传既有Job deadline，72公开/12原生控制已由R7核阅 | 不关闭父B09-R5-01/E01、T07整体/T09或真实验收 |
| 分类细因旁证 | 依据R7.4接受当前控制端实现和已保存本地证据 | 不是分类策略修复、历史原标签恢复或下一次成功保证 |
| R7-N01（P3，非阻断） | 全部采纳；五当前字段及对应入口/任务说明校正，before快照/精确before-after保留 | 不虚构业务RED，不自称N01又经独立关闭 |
| 原验证/历史风险 | 当前字节核验后精确继承2522/1286、九叶2648重叠/2394比较270唯一、新包/13与8+1控制 | 本次未重跑项目测试/SDK/包/CLI/parser/实测；旧SDK/IPC/EPERM原因仍未知 |
| 真实外证/最终验收 | 保留R7.6限定历史引用和严格四post2，T08 blocked、T07/T09/T10未完成 | 不重标旧hash，不绕后置，不自动重做三项/新收费 |

N01五字段：`acceptanceScope`对齐cc720/R7；`lastRequiredLiveWorkRef`和`repairRound.currentRealFailureRef`对齐`artifacts/B09/B09-FIX-1/20261112T054237Z-model-acceptance`的分类失败；`repairRound.reviewScope`明确R7当前代码接受；`independentReviewRecordScope`明确旧父R6记录只是历史、当前见currentRepairIndependentReview R7。旧值完整见`before-status.json`及`N01-current-field-corrections.json`；父R6原记录、各历史报告及授权账本未改。

同步currentRepairIndependentReview/validation中的当前代码结论和R6-01 finding为受限独立关闭，pendingCodeReview=false仅当前无实质改动代码；pendingEvidenceReview/pendingIndependentReview仍true。移除blockers中该R6-01代码项；其他历史事件ID保留追溯，不能解释为当前又有timeout/SSE/budget失败或当前代码仍无R7结论。当前字段/任务表的旧阶段文字用before文件保存，不删历史§28～33。

### 34.3 当前验证适用性与最小补证方案

只修改六个不在270声明中的元数据：本轮、父轮、issues、status、inputs、project-memory；AGENTS/README/设计/ADR/源码/测试/映射/构建/依赖均不改。无业务修改，因此不编造RED或为元数据重复SDK/full/包；最终再核全部现有声明和代码/报告字节，结果见`handoff-validation.json`。R7对当前功能代码仍有效，但新元数据校正不冒称R7已审过。

R7已独立确认6fe B02/B04/B08真实事实及未变运行时的限定引用；**不是允许现行源绑定准入自动继承**。四verifier源码仍检查当前source，B08/B09另检查receipt；B02/B04/B08旧报告不得改source/hash。当前最小决策分支见`External-evidence-next-decision.md`：

1. **保持现行准入不改**：要四叶最终0需当前源报告。B09新两case成功是不可免的实际验收；B02/B04/B08若为满足严格绑定而重做，须先明确同源准备/各项新权限，不能借“需报告”自行操作。新B02需当前cc720的配套smoke自身Node；C只有backend包，旧6fe配套包不冒当前。
2. **避免重复三项真实操作**：必须先另行决定受限、可审计的历史证据适用性/绑定契约，明确原source/receipt与当前target/未变执行依赖/禁止继承边界；此路径当前工具不支持，不在本次实施或宣称通过。涉及准入规则代码则另按批准范围TDD/新源/复审；不能仅改布尔/复写旧report。即使获准，也不能替代B09失败的两case成功。

本次只提方案，不选择/实现新规则，不执行任何上述实证。最新真实仍L：6fe首conference partial、Letter未到；6请求/16023token/估算USD0.00455976与旧unknown账均保留。窗口05:47:03.314438Z已关闭，Key保留；新源cc720未真实运行，无自动续窗/重试/probe/Key读取。

### 34.4 交回边界

B09/FIX-1继续review/blocked/needs_evidence/allCurrentRequiredPassed=false；T07代码子范围有R7结论，但用户先证据后合并复审的完整任务依赖不擅改，T09/父R5/E01待完整当前验收。后续实际补证完成再交未参与实现/实测的审查上下文续核；不因纯元数据反复制造产品代码复审循环。

ADR003→002保持：Windows开发机真实包可用、包内runtime和适用system跨进程读取/自建清理单独授权；clean/no-Node独立VM/小范围分发及签名/三端Actions产物在发行阶段，两端代码独审必需/native延期非passed。无Git写/Agent/后轮/Flutter/Gate/发行授权。

当前交接`R7-review-sync-handoff.md`、问题采纳`review-disposition.json`、来源适用`review-applicability.json`、最终核验/封存`handoff-validation.json`/`seal-validation.json`，均不替代独立结论或Gate批准。

## 35. 当前来源B02补证通过，控制端汇总错误后全批停止（2026-11-12）

### 35.1 明确授权及实际准备

用户先“进行补证”、再对列明范围回复“执行”，沿§34路径A，**不改现行准入或旧报告绑定**。准备目录为`artifacts/B09/B09-FIX-1/20261112T122849Z-current-acceptance-preparation`，原工具生成/核验当前7699文件、134组件backend-with-smoke及正确入口，9711双遍封存零漂移。此次实际工作根`artifacts/B09/B09-FIX-1/20261112T130758Z-authorized-current-evidence`。

最终纯文件核验首次触外层180秒工具超时，尚无preflight完成文件、授权窗口或真实dispatch；计数未知，不充业务RED。保留失败后，改为十个带进度的有界批次，完整9711零漂移且后置stat不变；原build-provenance重新枚举254/1647/137与cc720、receipt06e2de89…、R7和Git一致。单独crypto-only正常（未预热SDK）；B04原五helper只改自有输出base，fake transport6/6，未联网/开库。没有增加产品15秒/45秒/60秒等时限，不能据此解释旧OS/SDK超时原因。

新独立窗口`2026-11-12T13:41:49.417291Z～14:11:49.417291Z`，B02→B04→B08→B09各一次、全批首错/未知/到期停止。B02仅自建system生命周期；B04原两DOI元数据8HTTP/8MiB/60秒、不下载全文；B08原Flash双协议4请求/256输出/32768总token/估算USD0.05/60秒；B09同两MIT合成PDF、原Flash OpenAI配置8请求/2048输出/65536总token/估算USD0.10/60秒、case45秒/maxAttempts1。仅指定模型Key只读/自建probe清理、Key保留；合计12请求/98304token/估算USD0.15不是账单保证，旧grant/余额不复用。

### 35.2 B02实际通过与首错停止

- 恰好一次配套**自身Node**运行自身`smoke/main.mjs --scenario runtime ... --machine-role control --allow-synthetic-credentials yes`：exit0/14094ms，无outer timeout；真实Node24.22.2/SQLite3.53.4、host/无请求SDK/SQLite、system跨进程读/自建fixtureDeleted和allOwnedChildrenClosed均true。control且systemNodeOnPath=true，不冒干净Windows、cmd启动器或三端原生。
- 原`tools/verify-b02.mjs --report ... --bundle ...`只读准入exit0/7013ms，`WINDOWS_B02_DEVELOPMENT_EVIDENCE_VALID`，报告SHA dd633920…、manifest4adef4b1…、当前sourcecc720。报告原件与CLI成功均不改。
- **随后本实现会话自有汇总脚本**执行`json.loads(stdout)`，错误假定CLI为纯JSON；实际是固定成功前缀＋JSON＋说明后缀，因此JSONDecodeError。不是backend、smoke或准入器失败，不作业务RED，不归咎SDK/模型或系统环境。原stdout/command/错误处置保留；临时完整脚本未另保存，不假称已取回。
- 按首错即停于`2026-11-12T13:45:48.134632Z`关闭**全批所有权限和名义余量**。只有B02 dispatch；B04没有live-invocation，B08/B09均未进入测试/collector。模型Key读取/模型请求/token/费用0；不能把它说成全部system凭据0，因为B02真实操作已完成。

### 35.3 仅纠正现有记录，不继续真实操作

离线更正解析器按固定前缀、raw_decode和固定后缀校验，逐字段绑定原report/manifest/source/hash；实际原stdout成功和7个拒绝控制共8/8。只重解析同一输出，**未重跑B02 native、准入器或后续任何真实入口**；无产品代码/测试/声明/构建/依赖/限额变更。初纯hash超时、汇总错误、修正和B02真实通过分账，14个私有控制不计入原2522源码断言。 封存helper首次误认为准备清单包含六份元数据，集合断言失败；实际该清单只含status与主指针两项。已按真实清单交集校验，并另用R7原hash核对全部六份before快照和实际六增量，失败原脚本/log保留；不是产品测试或源码漂移，不重跑真实操作。

最新B09实际仍§31/6fe conference partial分类失败、Letter未到；本次无新B09候选或细因旁证，不解释成新分类成功/失败。旧6fe B04/B08正向及所有unknown账保原目标，当前仍缺B04/B08/B09成功报告。旧九叶post2原件不回写：当前只新增独立B02后置准入0，不冒重新运行整叶或全部必测。

本次六非声明元数据；254/1647/137+receipt138、270声明及原2522/1286/解析13按原字节继承，不新跑full/SDK隔离测试/九叶；B02内的真实无请求SDK另列。R7仍适用于未改功能代码；新B02及本次元数据待最终独立证据复核，不自行关闭T07整体/T09/父R5/E01或N01。

### 35.4 当前交接

源码不变时不重复已通过B02。仅剩B04/B08/B09需用户明确新窗口/原范围；本窗零模型消费不授续权，旧approved JSON不可再执行。不自行重试、开Agent、写Git、跨轮/Flutter/Gate/发行。ADR003→002不变。

证据为工作根`B02/report.json`、`B02-admission-command.json`/原stdout、`B02-admission-receipt.json`、`permission-closure.json`、`known-operation-ledger-closed.json`、`supplementary-acceptance-summary.json`、`B02-postprocessing-preparation-disposition.json`、`postprocessor-offline-controls.json`及最终`handoff-validation.json`/`seal-validation.json`。整体保持review/blocked/needs_evidence/allCurrentRequiredPassed=false。

## 36. 当前B04/B08补证通过，B09分类细因实证与首错闭窗（2026-11-12）

### 36.1 新直接授权与同源准备

用户对“仅剩三项、原预算、新30分钟窗口、B02不重复”回复“授权”。工作根`artifacts/B09/B09-FIX-1/20261112T142041Z-remaining-evidence`。旧§35的9869封存十批逐项hash及后置stat零漂移，当前cc720/254源/1647编译/137输出+receipt138、270声明、R7、HEAD/index/diff和B02原报告均匹配；实际build-provenance重新枚举通过。B02不再执行native/准入/凭据，来源不变精确继承；新B04五helper只替换自有output base，fake transport6/6；crypto-only纯检查通过，不预热SDK。

新窗`2026-11-12T14:25:47.908656Z～14:55:47.908656Z`。B04原两DOI仅元数据8HTTP/8MiB/60秒、不下载PDF；B08原Flash双协议4请求/256输出/32768总token/估算USD0.05/60秒；B09同两MIT自造PDF/原Flash OpenAI配置8请求/2048输出/65536总token/估算USD0.10/60秒、case45秒/maxAttempts1。仅指定system模型Key只读及自建probe清理、Key保留，合计12请求/98304token/估算USD0.15不是账单保证。新控制器只允许B04/B08/B09实际标签，准确分选原live文件；CLI stdout原样保存，不再假定为纯JSON，准入只由原verifier退出码决定，首错/unknown/到期停全批。

### 36.2 实际结果与边界

| 项 | 本次实际结果 | 范围 |
|---|---|---|
| B02 | 同源§35真实与官方准入0继承；不重跑 | currentcc720，不是旧6fe报告重标 |
| B04 | 原live exit0/22316ms；4HTTP200/21330body bytes；两项metadata_validated、两重开及独立进程2项精确读回；只读准入0/6006ms | 公共元数据；无全文/模型；原lookup/all-address/pin/TLS/逐跳不改 |
| B08 | 原providers文件2/2、0skip、exit0/37472ms；两协议文本/工具完成，准入0/6014ms | 4模型请求/2工具/5584token/估算USD0.001243188 |
| B09 | 原analysis文件1注册/0过/1失败/0skip，唯一collector exit1/16452ms；conference partial/comparisonPassed=false，Letter未开始 | 2模型请求/1工具/10596token/估算USD0.003384372；不是成功分析 |

B09 host为`ANALYSIS_CLASSIFICATION_INVALID`，outer为`B09_EVAL_ANNOTATION_MISMATCH`；比较仍缺VENUETYPE/ARTICLEFORM/RESEARCHTYPES三组期望（原件代码大写保留）。宿主一个venue错误会拒整组classification，不把三缺项当作三个独立模型错误。collector已实际独立读回partial/7 AI revisions/integrity ok/FK0，之后仅读保存JSON，不再打开数据库。cited7/7和numeric issueCount0不是科学支持正确率或本轮passed。

本批完整模型账为**6请求/3工具/16180token/配置估算USD0.00462756**，每份收据usage安全完整、settled及workerExited=true；原浮点值、分项账和收据保存，不是账户账单保证，不回填旧unknown或§31的16023token。B04 HTTP4不混算成模型请求，工具ACK不加进请求数。

### 36.3 新安全旁证确认的当前拒绝边界

`candidate-classification-reasons.json`实际inspected、issueCount1、truncated=false：venueType/labelIndex0、rawLookupKind=`unknown`、expectedCanonical=`unknown`、providedCanonical=`conference`、providedKind=`other_canonical`；rawCodeUnits/rawBytes均16，normalizedCodeUnits/normalizedBytes均10。这是原受审host normalizer/rule disclosure的非内容投影，确认本次原标签经既有规范化仍未命中字典，而提交了另一合法canonical。**具体原标签未保存，不能按长度猜“某个短语”或据此直接补别名**。

此旁证没有原值/全文/完整candidate/Key/路径/free-text，不是接受策略、财务收据或历史原值恢复。它缩小了本次错误类别，不回填旧6fe标签、证明所有历史失败同根因，或授权修改raw/normalized/validator/aliases/prompt/golden/限额/attempts。下一步宜先明确离线处置边界，不自动收费重试。

### 36.4 首错闭窗与交回

父控制器在B09首错后即于`2026-11-12T14:27:58.874504Z`关闭全批所有权限/余量；无第二collector，无Key删除或后续供应商请求。B09操作14:27:49.363Z～14:27:58.809Z（9446ms），纯封存endedAt58.825Z；失败后只运行原准入器读同一失败报告，exit2/`B09_EVAL_REPORT_INVALID`，不重标source/hash。

当前B02/B04/B08三份正式同源实证均已准入0，**但旧C阶段四post2整叶报告不回写、也不冒新跑九叶**；B09成功同次两case与最终T07/T09/父R5/E01仍缺。仅六非声明元数据，source/tests/map/compiler/依赖/预算/规则/协议不改，原2522/1286/九叶/13按字节继承，R7代码结论仍有效，新实证待独立证据复核。新的live2+1、fake6、HTTP/模型/工具与源码断言分账。

证据：工作根`current-external-evidence.json`、`classification-failure-observation.json`、`known-model-ledger-closed.json`、`permission-closure.json`、各原command/stdout/stderr/报告/读回、`handoff-validation.json`/`seal-validation.json`。新授权不可因尚有名义时间/低费用/Key保留续用；未参与实现/实测的后续审查上下文复核完整证据，不自动Agent、代码修改、Git、后轮、Flutter、Gate或发行。ADR003→002保持。

## 37. 离线分类契约对照与精确别名增量待决策（2026-11-12）

用户“继续处理”后仅做离线处置，未开启新的真实授权。工作根`artifacts/B09/B09-FIX-1/20261112T152337Z-classification-contract-offline`；入场HEAD/index/完整diff与§36封存匹配，原10063项排除8个历史数据库/旁文件后核10055非DB项零漂移；R7、cc720/254源/1647编译/137输出+receipt138及270声明不改。全部原grant关闭，Key保留。

### 37.1 已确认的机制和不能声称的结论

- 公开自造annotation的背景原文包含`This conference paper reviews ...`。现有字典识别`conference`/`proceedings`，不识别`conference_paper`；`tests/analysis/candidate-contract.test.ts:346-347`明确把该raw+conference设为拒绝、raw+unknown设为接纳。当前宿主符合既有规则，不把这个明确策略包装成已证实的实现笔误。
- 以实际compiled normalizer/validator/orchestrator、原annotation comparator及纯内存fake model执行30/30私有控制：原不一致在单attempt中partial/三分类缺项；只把normalized改unknown可使宿主completed，但原golden仍报VENUETYPE缺项；字典已支持的原文单词conference可完成合成比较。绝不将机械unknown或宿主completed当真实验收成功，也不改golden。
- 新细因仍不是原标签取证：公开短语和两个不同16字符合成哨兵产生完全相同的unknown→conference安全投影。实际原值没有恢复，不能把公开短语长度相同当“实测确实用了它”，也不回填旧6fe。
- 既有两attempt机制可在脚本预设第二份合法candidate时成功，并共享截止/扣减请求预算；它只反馈失败码，不能证明模型真实遵从，更不授予把现行live maxAttempts1改2或开新API窗口。
- 此私有控制只处理自造的7块普通数据对象和假收据，无ModelService/credential store/SDK会话/数据库，fetch/net/child入口由私有控制显式拒绝，network/child attempts均0。不是OS沙箱、真实token/费用或业务RED，也不加进源码2522。

### 37.2 唯一建议增量，尚未批准或实现

建议用户明确批准**仅venueType经既有预处理后的精确键`conference_paper`→`conference`**。保留rawValue和来源、旧30项canonical/alias、其他维度、未知回退、已知错配拒绝；无子串/模糊/语义猜测，无任意去后缀。相邻未知短语、否定/前后缀/复数/tab和哨兵仍拒绝猜测。这是接受集合的窄增量，不声称已解决实测原值未知的当前失败。

天真只加这一词条会使**实际内联tool.parameters说明增量1531→1567 bytes，超过原1536**。实施须在不提高上限的情况下无损精简已有说明，保留状态、数值、原文和free-text规则，实际验证SDK发送/共享字典/诊断一致及candidateSchema摘要cache隔离；不加盐或删旧记录。原schema/IPC1/SQL/Harness3/预算/截止/尝试数/golden不变。

批准后才做新政策的公开TDD→最小实现→适用完整/包内/声明回归和独立审查。旧负例的政策迁移须明确留痕、用其他确实未知词继续保护拒绝，不删断言制造GREEN。若源改变，三份cc720实证须按严格准入重新评估，不能重标；任何真实再测另需新直接授权。

### 37.3 准备错误与交回

首私有脚本误将未转义description正文1321字节当1531 wire增量，原`1321 !== 1531`断言/脚本/log保留。prepared脚本改为实际`createAnalysisSubmissionTool`及现有公开断言的JSON parameters减去stripDescriptions后差额，原1531/1536断言保留，最终30/30/exit0；不是产品RED或放宽上限。两个猜测文件名的只读导航失败亦已按真实目录更正，未执行产品测试。工具会话/外部技能文件访问限制未通过安装、升级或权限配置绕过。

本阶段仅六非声明元数据，source/tests/map/compiler/规则/别名/提示词/预算不动，不跑原2522/1286/九叶/新包/13解析或API。当前B02/B04/B08实证准入0保持，B09最新实际报告、收据/账、14:27:58.874504Z闭窗、Key保留、父R5/E01/T07整体/T09及N01待证据复核均不变。R7当前代码接受保持，不自动新代码审查债、不自批任何Gate或后轮。结论和决策见`Classification-alias-decision.md`、`alias-decision-NOT-APPROVED.json`、`mechanism-report.json`及最终`handoff-validation.json`/`seal-validation.json`。


## 38. 精确分类别名的获批离线实现（2026-11-12）

### 38.1 决策与最小变更

用户对§37回复“实施吧”，仅批准既有NFKC/trim/lowercase/ASCII空格短横线预处理后的`venueType.conference_paper → conference`及1536字节内无损说明精简。不是恢复真实16字节原标签或保证下一次实测成功。原rawValue、旧30映射、其他维度、未知回退、来源/冲突/人工保护和证据绑定保留；前后缀、否定、复数、内部tab及其他未知词仍拒绝猜测，非法prototype lookup和已知错配不放宽。

生产仅`classification.ts`一项表项和`candidate-rules.ts`三处description。共享normalizedNumber.source不改；保留reported非科学验证、元数据缺失不否定事实、D0非URL检测、not_reported须原文明示未报告的引文、unknown/null、全部数字/原跨度/严格语法与相等值、同block单条完整quote的单位/条件、raw原样/free-text/不得猜别名。实际工具参数JSON说明增量**1536/1536 bytes**，没有抬上限。

持久化schema/SQL/IPC1/Harness3/prompts、golden、预算/attempts/截止、SDK1.4.0及依赖不改。实际描述schema摘要8ba2a10a…→119002ce…，固定公开fixture cache6ae4b5fc…→838c6054…，自然隔离旧缓存，不加盐或删旧Run；剥离description后结构相同。当前公共测试验证旧unknown结果结构可读；不是打开历史数据库。

### 38.2 失败先行与计数

- 新公共`tests/analysis/classification-alias.test.ts`69项。既有该短语的两条预期按用户批准政策明确迁移，新增两个未批准复数控制；原诊断“another phrase”改复数继续覆盖unknown，动态共用表新增一项。其余30映射保持，当前31。
- 生产仍cc720时，四文件有效**250总/227过/23业务失败/0skip/0setup errors**，包括别名、原文/冲突/人工保护、诊断、cache、单attempt合成比较及三项实际SDK wire。
- 只加别名后，**251/245/6/0skip**，六失败全部为真实内联wire1567>原1536，包括原容量断言及两API三SDK case。随后才做无损压缩；加数字邻接后五文件**330/330**。
- 当前完整**2594/2594、83文件、零skip/suite/hook失败**。旧2522中2520具名出现保留，两个名称随批准预期迁移，新增/迁移名称74，净增72（69新+2未知控制+1共享alias）；不将名称变化或重叠执行相加。

固定fake回复不读提示词，SDK只证明真实发送/字节，不证明供应商遵从或科学支持；合成一次attempt通过不授权真实attempt增加。

准备差错分列保留：第一私有说明草稿遗漏not_reported，生产未改即发现，1508方案作废；补齐后量测1537触原cap，改一个分隔符后1536。二者不是业务RED。最终绑定脚本import模块草稿在执行前按实际build-provenance导出纠正。元数据writer生成器的嵌套引号SyntaxError发生于任何公共写入前，拆分数据文件后纠正；原错误保留、临时脚本未取回，不冒称保存。工具升级提示未执行。 首封存脚本把274项入场公共目标误当完整Git清单，遇到39个范围外旧文档/tsbuildinfo即停，尚未复制或生成新封存；后改为明确核原274+新增测试，17个范围外已跟踪路径比对原diff块，22个未跟踪路径只记录早于入场的元数据、不虚称旧字节零漂移（父审查既有hash另核）。原来源/271声明/构建和审查守卫不放宽，原失败保留。

 随后整批封存控制端240秒超时，已完成的当前绑定/声明/任务/Git检查及旧10120核验保存，新清单尚未完成；改固定清单、每批500文件的两遍哈希及末次stat核对，不重跑业务、不抬产品限时、不声称OS根因，原未知起止/退出信息不补造。

### 38.3 当前来源、本地包和解析

当前`57663f28208ee63b2b1e7de3d084a56e1ccbaa8767fb2bd55bb724135192ee2e`，255源/1647编译/137输出+receipt138，receipt SHA`1a7c6c1336c34b0d4728e9a543951fce5fdc76914dbb290f682e11122c7e960a`。相对cc720新增一公共测试、六来源修改；只有两生产TS及对应JS变化。build/type/format/有限secret/repro均0，旧全源/整包不重标。

新Windows后台7694文件/134组件，在中文空格/&路径用包内Node24.22.2/SQLite3.53.4实际执行：原15秒SDK default/diagnostics、双PDF/双协议4loopback请求、4CLI16方法、缓存及人工四字段/分类保护、独立SQLite读回；会议case存`rawValue=conference paper`与`normalizedValue=conference`，2Run/14Card/14AIRevision/2notes，integrity ok/FK0/payload不变。另新源自造parser13通过。使用自有临时库/公开合成PDF/内存假Key，不是实际供应商/system凭据、干净Windows/cmd启动器/另两端原生或发行验证。

原R6 native12、私有T05/预算/细流/完整性及旧兼容附加矩阵不重跑，保原目标、最多限定参考未变组件，不冒新的整源/整包验收。相关公共用例在当前full/叶实际重跑。旧SDK/IPC/EPERM/OS原因仍未知。

### 38.4 原npm/Harness九叶

| 叶 | 本地总=通过（失败/skip均0） | 整叶exit |
|---|---:|---:|
|B01|53|0|
|B02|171|2：缺新源Windows凭据报告|
|B03|58|0|
|B04|241|2：缺新源公开DOI报告|
|B05|261|0（新parser13准入）|
|B06|118|0|
|B07|135|0|
|B08|325|2：缺新源供应商报告|
|B09|1358|2：缺新源完整评测报告|

本地2720为重叠执行，不加到2594；2403声明比较/271唯一。三声明文档先冻结，最后六元数据不在映射，只做终态哈希复核，不伪造再次叶执行。原checks/post/顺序/限时/Gate不改；B09-FIX-1仍不是Harness叶。控制器0只证明预期结果，四个post2和整轮不passed。

### 38.5 权限、外证和独审

本阶段真实provider/DOI/systemKey/probe均0，实际SDK/本地loopback/自有SQLite另列。最近真实仍cc720的§36：conference分类partial、Letter未到，6请求/16180token/估算USD0.00462756；14:27:58.874504Z关闭的grant/余额继续关闭，Key保留，旧unknown账不回填。

cc720的B02/B04/B08三份准入0与R7接受保原目标。本次实质改源后，现行严格准入不允许重标旧report/source/hash，未批准继承契约放宽，当前四后置仍2。R7不自动覆盖新别名，R6-01历史代码关闭保留、N01不自闭；新源代码/证据和父R5/E01/T07整体/T09仍需未参与者复核。按用户既定先补证再合并独审，任何新真实操作须重新直接授权；不自动Agent/模型/Git/Gate/下一轮。

交接：`artifacts/B09/B09-FIX-1/20261112T163811Z-classification-alias-implementation/Alias-implementation-handoff.md`。原命令/失败、业务RED、full/native/parser/九叶、最小反向差异、具名用例迁移、外证适用性、current-public/current-build、Git/diff和最终seal分别保存。16公共增量（15改+1新），其余用户改动保留；不读/hash历史DB或Key副本。ADR003→ADR002/V01/V02/B13保持。


## 39. 新别名源单次真实验收：三项准入通过，metadata缺失声明失败后关闭（2026-11-13）

### 39.1 新授权及准备边界

用户先要求“执行真实验收”，在逐项预算/凭据/内容/窗口提案后明确“确认执行”。目标仍为`57663f28208ee63b2b1e7de3d084a56e1ccbaa8767fb2bd55bb724135192ee2e`（255源/1647编译/137输出+receipt138），没有修改产品代码、测试、依赖、Harness3、schema、SQL、金标准、原1536说明上限或产品截止。未启动Agent、切模型、执行Git写入或批准Gate。

本次新窗`2026-11-13T02:52:07.872482Z～03:22:07.872482Z`，仅一个B02→B04→B08→B09批次。B02只自建系统凭据写/独立进程读/自建清理；B04仅原两DOI元数据，8HTTP/8388608bytes/60秒、无全文；B08原Flash双协议4请求/每响应256输出/32768总token/估算USD0.05/60秒；B09原两MIT自造PDF8请求/每响应2048输出/65536总token/估算USD0.10/整次60秒、case45秒、attempts1。模型合计12请求/98304token/估算USD0.15不是账单保证，分项预算不挪用。指定既有模型条目仅只读/必要可用性probe且保留Key；旧grant、余量及unknown账全部不重用。

入场旧9104封存排6历史库后9098项及78控制记录核验零漂移，271声明/HEAD/diff/index一致，不读/hash/copy旧DB或key.ps1。原当前backend离线生成新的backend-with-smoke，7699文件/134组件，包内Node24.22.2哈希1c331340…，正确smoke/main.mjs及三个smoke源文件、当前构建重枚举通过；crypto-only与假传输6/6只作准备，不是SDK预热或真实验收。准备整批文件校验180秒截断，超时记录及16个已完成500项检查点保留（临时工具脚本及准确起止/退出信息未取得，不冒称已保存），仅补未完成范围再做全体stat核对；私有entry receipt JSON重序列化引入CRLF而严格原字节断言失败，确认实际源hash和JSON值不变后保留原件、改原字节拷贝，不放松守卫。以上发生在开窗前，未读Key/外发，非业务RED或产品超时根因证明。

### 39.2 实际执行与准入

| 项目 | 当前源真实结果 | 原只读准入 |
|---|---|---|
| B02 | 包内Node24.22.2/SQLite3.53.4、无请求SDK、host/SQLite/受管退出、system自建跨进程读与清理全部通过；native exit0/8897ms | exit0/1803ms |
| B04 | 4次HTTP200/21330字节；两DOI元数据、同进程重开和独立进程读回各2；操作5182ms、外层live19888ms | exit0/6391ms |
| B08 | 原providers注册2/2通过/0skip；真实双协议、4模型请求/2工具/5671token/估算USD0.001334088；原live exit0/31162ms | exit0/6124ms |
| B09 | 原analysis注册1/0过/1失败/0skip；唯一collector exit1/17407ms，conference-review partial，Letter未启动 | 闭窗后仅读失败报告，exit2/10048ms，B09_EVAL_REPORT_INVALID |

控制器按退出码推进，不再把B02带前后缀stdout误作纯JSON；所有原stdout/stderr/命令均保存。控制器exit10/92202ms，无外层超时。B02为control且systemNodeOnPath=true，不是cmd启动器、干净Windows或无Node目标；其真实无请求SDK是本次验收的一部分，不承诺后续冷启动。三份新源准入0不是独立接受、整轮通过或发行/Gate批准；不改旧cc720报告及§38九叶原post2。

### 39.3 本次真实阻断及证据解释

B09 Host唯一failureCode为`ANALYSIS_NOT_REPORTED_UNSUPPORTED`，outer为`B09_EVAL_ANNOTATION_MISMATCH`。保存结果中metadata分区为unknown/analysis_not_established，其余background/methods/results/limitations/D0/D1为reported；不是D0缺失声明失败。当前validator要求not_reported有明确缺失声明引文（not [explicitly] reported/未报告/没有报告）。没有保存完整原候选及被拒原引文，因此不能唯一判断是无引文还是引文不满足该要求，不把它直接定性为Host缺陷或自行放宽规则。

本次分类细因、数字及词面诊断均inspected/issueCount0；这些旁证不是全部Host校验或科学正确性证明。orchestrator仅在checked.ok时接纳候选classification，故结果比较仍出现三项EXPECTED_CLASSIFICATION缺项，不能当作三次分类归一化错误。结果venueType的journal仍来自synthetic-publisher-fixture，不是模型成功分类。新别名真实字典错误未在本次观测到，但不能据此恢复旧16字节raw或声称此前真实根因已经修复。

比较cited6/claim7不算通过或科学支持率。collector已实际独立读回partial/7个AI revision/integrity ok/FK0；后续失败定位只读保存JSON，封存仅可哈希本次自有关闭库；没有另开SQLite、读取历史库、恢复候选原文、发模型请求或重读Key。读后摘要脚本误把sections数组当对象的AttributeError仅为控制端汇总错误，保留说明后按数组读取原件，没有重跑实测或修改原结果。

### 39.4 费用与首错关闭

B09本次2模型请求/1工具/10783token/估算USD0.003477372，收据completed/settled/workerExited=true表示传输/SDK结束，不表示分析成功。B08两收据同样完整，五项usage为安全整数且求和一致；本批合计**6模型请求/3工具/16454token/估算USD0.00481146**。B04的4HTTP另计，B02原生凭据操作次数未计量，不能混作模型请求。配置价格不是实际账单，旧unknown账不回填。

B09操作`02:53:44.666Z～02:53:54.602Z`（9936ms），纯本地endedAt为02:53:54.627Z；控制器于**02:53:54.684325Z**首错关闭全部剩余权限和名义余额。未启动第二collector/Letter/任何重试，不读取或删除既有Key；未用余额关闭不是消费，也不因原expiresAt尚未到而可继续。

### 39.5 当前适用性与交接

当前源码/工具/测试/依赖及实际构建未变，§38完整2594/2594、B09本地1358/1358、九叶2720重叠执行/2403声明比较/271唯一输入及parser13仅按原字节继承，不冒新执行、不与本次live3注册重复累加。只新增本次私有证据与六份非声明元数据；271冻结声明末次复核，无需重跑整个离线集。

当前三份B02/B04/B08新源实证已通过正式只读准入，完整同次B09两case仍缺；R7仍只接受历史cc720，当前57663别名代码及新实证必须由未参与实现/实测的独立会话复核。保持review/blocked/needs_evidence、allCurrentRequiredPassed=false，T07依T06/T08、T08依T06及适用授权，任务身份/负责人/依赖及其他轮次/Gates不改。父R5/E01、N01和历史风险不自闭。下一步仅待用户决定metadata失败的离线处置；任何再实测须新直接授权，不自动改策略、增attempts、升限或启动独审Agent。

证据根：`artifacts/B09/B09-FIX-1/20261113T023231Z-alias-current-real-acceptance`。关键文件为`user-authorization-record.json`、`permission-closure.json`、`actual-controller-command.json`、`known-model-ledger-closed.json`、`current-real-incident.json`、`current-external-evidence.json`、`Current-alias-source-real-failure-handoff.md`、`handoff-validation.json`和`seal-validation.json`。封存完成与否只以最后两项实际结果为准，hash不是认证或独立接受。ADR003→ADR002、V01/V02与B13科学质量边界保持。

## 40. metadata缺失声明的离线处置与有限修复策略提案（2026-11-13）

### 40.1 权限、绑定与实际范围

用户本次明确“处理B09失败”，只执行离线核验和有界机制调查，不从该口令推导新provider/system Key/probe/DOI权限或将原maxAttempts1自动增加。按ADR003→002核对当前状态/模型绑定/计划及失败记录，当前HEAD/index/diff匹配上轮；旧8317封存排8个历史SQLite/WAL/SHM后，8309非数据库文件及68控制文件全部匹配、末次stat稳定。当前源仍57663f28208ee63b2b1e7de3d084a56e1ccbaa8767fb2bd55bb724135192ee2e／255源／1647编译／137输出+receipt138，271声明不变。

本次用核验包内Node24.22.2执行当前编译Host函数、纯内存model stub和受限新目录wx写入；产品网络/子进程入口在机制进程内拒绝，不是OS沙箱。未构造SDK会话、ModelService或credential store，未打开SQLite、读取Key或历史数据库。唯一历史论文内容读取为本次问题所涉自造PDF的报告绑定不可变解析对象；不恢复原模型候选/引文。Python启动控制端Node不冒称“没有运行任何进程”。

### 40.2 已证实与仍未知

- 已存解析对象与原report/Document/PDF/Parse绑定一致，7块文本逐字等于原MIT自造annotation；metadata实际包含标题、2025发表年份、Author A和First Signed Institute。7块均无现行`not (?:explicitly )?reported|未报告|没有报告`措辞。保存结果context为7/7且truncated=false；它不是保存的完整原模型请求。
- 当前Host不允许用“没找到/不够精确”推定`not_reported`，也不从正文补造缺失引文。现有overview已明确unknown为未建立、not_reported须原文明示及引文；未证实本次是Host误拒或提示词遗漏。不能凭原候选没保存就盲改prompt/正则、改golden、或自动把非法声明转unknown。
- “无引文但有缺证原因”“引用真实metadata但没有否定措辞”“一个正确事实加一个错误缺失声明”三个不同合成候选均产生原NOT_REPORTED_UNSUPPORTED、metadata整个分区不可用、其余6分区可用；既有词面/数字/分类三种观察均0且完全相同。零观察不证明完整候选正确，不能唯一恢复原引用数量、文本或错误claim数量。
- 一个未被接受的候选不提交其分类，机制复现原三项golden分类缺项；原候选分类是否齐全仍未知，不承诺只改metadata就必定满足所有golden。持久化unknown/analysis_not_established是Host回退，不是原模型提交状态的逐字记录。
- 真正未建立的信息可显式unknown/null/空数字及缺证原因；保留已知事实、将另一个不确定字段单列unknown可被Host接受但仍为partial。现行annotation比较和只读准入允许合规partial，不新增completed-only门槛；也不能把已知事实强改unknown来换通过。借无关段落的否定措辞可满足词面匹配，并不证明语义支持，原B13人工质量边界仍在。

### 40.3 实际离线检查及适用性

`mechanism-report.json`39/39：当前规则、五种既有明确缺失措辞、四种不扩展词面、伪造引文、跨PDF双层拒绝、无修改输入、单attempt失败、正确事实单次成功、合法unknown的partial、既有两attempt有界语义修复与第二次仍错的停止；unknown usage/capped cost、requests/token/tool/cost耗尽、transport错误、unsettled、取消、相对及更早绝对截止等号均不新增模型stub调用。修复对照共享同一绝对截止，第二次剩余2请求/65436token/15工具且费用余额下降，2048输出不变。以上假收据不是费用证据，也不证明真实模型会服从修复。

保存解析证据另3/3，不与39或2594源码测试重复累加。首次私有脚本在17项完成后，把跨PDF source错误期待留到内层validator，实际先被context-builder以ANALYSIS_SOURCE_INVALID拒绝；原脚本/失败/log保留，准备版分别验证两道防线后39通过。这是测试夹具边界假定错误，不是业务RED或环境故障。一次读取脚本超出文件实际行数IndexError，以及write工具deltabox未启动也分别留痕；未改工具权限/安装升级/环境或产品限时。

### 40.4 推荐但尚未批准的最小路线

产品已有有限语义修复，当前真实评测硬编码maxAttempts1。建议经用户明确决定后，令评测每case最多2 attempts，即只在完整settled且用量已知、Host校验拒绝且仍有原共享余额时允许一次语义修复。保留每case最多4/整次8请求、每响应2048输出、整次65536token/估算USD0.10、case45秒/整次60秒、case16工具及最早绝对窗；不为attempt续时或重置预算。网络/工具错误、unknown用量/费用、取消、超时、额度或未结算不自动重试。case最终失败仍全批停。

这**不是只改1→2**：抽取当前生产wrapper、原wx saver及原phase投影，以fake model反事实调用两次的4项控制证明：第一次5份旁证正常，第二次在已收到假收据后碰到EEXIST，首批文件原样保留；混合两个各自sequence1的host阶段时第二条被拒。当前maxAttempts1不可达该分支，不把它误报为本次真实失败或新的当前P2。若批准启用2，必须同步按受信attempt索引分离wx文件、每次清空局部观察/阶段起点、保留两次收据和失败，所有原单次界限保持、总次数固定2且case级phase采集仍有原有界预算/显式截断；先公开RED，再最小实现与适用回归，不能覆盖第一份旁证、静默混接阶段或宣称已可直接实跑。

策略提案为`semantic-repair-decision-NOT-APPROVED.json`，approved/implemented/realExecutionAuthorized均false。也可保留单次策略并承认目前失败；没有证据支持盲目重复live或再猜提示词。任何未来改源都须重算严格路径A外证适用性，当前三份准入不贴新源。批准离线策略实施仍不是新Key/API授权，后续真实窗口另行确认。

### 40.5 当前交接

本次未改产品/工具/公共测试/映射/提示资源/依赖/预算/actual build，未新增业务RED；只记录本段、父轮§66及六份非声明元数据。§38全源2594、B09本地1358、新Windows包/13解析/九叶2720只按相同字节继承，不冒重新执行。§39三份当前源准入与最新失败/known账、02:53:54.684325Z关闭grant及Key保留原件不变；仍review/blocked/needs_evidence，全部当前必需false。R7只适用于历史cc720，新57663代码及真实证据独审仍缺，父R5/E01/N01及Gate不自闭。任务核心身份/负责人/依赖/状态、其他轮次/Gates不改。

证据根：`artifacts/B09/B09-FIX-1/20261113T035103Z-not-reported-offline-diagnosis`。核心为`diagnosis-summary.json`、`saved-evidence-observation.json`、`mechanism-report.json`、`collector-two-attempt-readiness.json`、`semantic-repair-decision-NOT-APPROVED.json`、`Not-reported-offline-disposition.md`及最终`handoff-validation.json`/`seal-validation.json`；封存以实际最后结果为准，不是独立审查或Gate。

## 41. 一次有界语义修复已实施，完整回归外层超时阻断（2026-11-13）

用户已批准并离线实施每case最多2 attempts及逐attempt旁证隔离；当前502f1bf7…/257源/1647编译/137输出+receipt138，46新增控制连同旧邻接351/351及build/types/format/有限扫描/repro通过。但原全源与仅加私有进度reporter的诊断各触600秒外层超时，均无JSON/完整计数；停止第三次与新包/parser13/九叶。真实失败未获新源复验，严格路径A四项外证及独审仍缺，B09继续review/blocked/needs_evidence。

### 41.1 授权、入场与最小实现

用户“进行实施”批准§40提案的离线TDD/修复/回归，批准记录绑定旧NOT-APPROVED提案hash而不回写它。入场HEAD/index/排Key diff与旧交接相符；10051旧seal+84控制共10135文件零漂移，未读历史DB。原模型候选/被拒引文仍未保存，不恢复唯一模型因果，不将Host的NOT_REPORTED_UNSUPPORTED改为误拒。

唯一生产工具增量在`tools/b09-analysis-check.mjs`：case `maxAttempts`1→2，继续使用原AnalysisOrchestrator/AnalysisBudget；只有已settled且已知账、Host拒绝且有共享余额才能修复一次。每case4/整次8请求、每响应2048输出、整次65536token/估算USD0.10、case16工具、45秒case/60秒整体与最早绝对截止保持，取消/unknown用量/有cap费用未知/工具网络错误/超时/耗尽不自动重试。Host、golden、prompt、SDK、依赖、schema、SQL和接纳策略不变；合法partial不强迫completed，不自动降unknown，不删已知事实。

受信内部索引1/2将五份旁证置于`cases/<case>/attempts/<n>/`，原wx不可覆盖；局部事件/三类观察/错误/phase起点均独立，保留前次文件和已存在的成功收据，晚到回调不进入后次。原case128 phase捕获仍共享，origin64与原单次观察界不变，丢弃后的截断在phase/失败文件显式表示。所述字节上限是原每模型会话D1界，不冒称两会话合计只占一次会话额度。第三次在调用/写文件前拒绝，原active优先。必需写失败阻止成功继续、但不覆盖已发生的模型/活动性错误；独立分类观察写失败隔离保持。移除本次wrapper替换并恢复一个budget属性后，工具其余LF规范化字节与入场相同。

### 41.2 RED、局部GREEN和准备错误

新增`tests/analysis/semantic-repair.test.ts`与共享可信源提取夹具`collector-wrapper.ts`；三旧wrapper测试适配逐attempt路径、实际phase normalizer和wx语义，旧用例/行为断言保留。44项实际RED为44/17/27/0skip，最小实现后44/44。另补合法partial保留已知事实、不强迫修复，以及修复调用失败保留首收据两项控制；最终六文件351/351、其中新增46，零skip。新测试与helper纳入九implemented叶source声明，仅B09增加必测testFile，旧顺序/checks/postChecks/Gates不改。

补充unknown夹具首次混用结果字段而非CandidateClaim，351/350/1时Host实际对非法结构进行了修复并得到completed；修正为nature/missingEvidenceReason且保持原partial/单次/已知事实断言，非产品RED。新预检属性accepted误用于Validation，typecheck报TS2339后仅改为实际ok；原件保留。另入场tsbuildinfo保护误拦包内合法文件、误判转义的编辑守卫、控制器打印语法、sourceFiles-only漏三隐式执行入口及缺失声明类型路径均为准备错误，不算业务RED；没有放宽守卫、测试限时或安装环境。

最终typecheck12341ms、build36917ms、format9368ms、有限秘密扫描301ms、repro84247ms均exit0。当前完整来源`502f1bf780fcefeb1ce5d428d186d3437f34884bb4548852e61a467e6934cac5`，257源/1647实际编译/137输出+receipt138；相对57663仅新增两测试/夹具源、改三旧测试/collector/mapping。1647编译输入和137输出逐项字节一致，source/receipt变化不是新整包准入。

### 41.3 全源阻断和最小轨迹，不冒GREEN

原全源命令为核验包内Node24.22.2运行原`vitest.config.ts`、全部offline测试、JSON reporter；2026-11-13T05:10:20.828565Z开始，600254ms触原600秒控制端外限终止，stdout/stderr均0、无JSON报告，计数未知。后处理读取缺失JSON的FileNotFoundError为次生错误，不是新产品缺陷。立即停止后续包/正式叶，不抬SDK/单测/产品时限。

为取最小进展，另一次只加私有固定enum/相对ms/项目测试文件/测试名SHA进度reporter，8192条硬界，无loader/SDK hook、预热、筛测试、缓存或环境改变；仍原全部84文件及原600秒。2026-11-13T05:29:45.730250Z开始，600974ms再次外层终止，无最终JSON。465条旁证观察到223个passed case-result、4文件开始/3文件结束，最后在library/search；这些不是完整测试计数或hook/suite成功证明，reporter没有捕获模块整体state，不以null冒passed。

三份字节未改的provider-contract、r1-regressions、ipc/methods诊断模块跨度分别156294/319562/108561ms；旧2594成功次文件跨度约39929/34391/30523ms，边界与运行不同，仅提示当前执行明显变慢，不证明IO/OS/SDK或唯一根因。第一次没有轨迹，不能用第二次回填；旧N01也不由此解释。两次后仅查自有runtime进程元数据、273声明和绑定，没有第三次全源、调时、清缓存/失败Temp、换模型/依赖。查询时该可执行路径匹配0不是完整进程树清理证明。整个问题仍是必需回归未完成，不是假0测试、测试全过或诊断版正式验收。

### 41.4 当前验收及交接边界

本阶段只离线：局部和诊断回归确实使用既有合成SQLite/受控loopback SDK路径，不误称零SDK/零数据库；没有真实provider、system Key/probe、DOI或collector，没有续用任何已关权限。2026-11-13T02:53:54.684325Z的旧closure、6请求/16454token/估算USD0.00481146及更早unknown账原样保留，Key不读/删。新Windows包、包内CLI、独立parser13和九正式叶尚未启动；当前全源计数null，旧2594/1358/2720/2403/271不能覆盖新源。

严格路径A下，57663的B02/B04/B08三准入继续作为原源成功记录，本502f新源四外证尚缺，未自动运行任何verifier/live。R7仍仅历史cc720；当前alias增量与本次collector/证据均需未参与实现/实测的独立会话复核，不自闭父R5/E01/N01。先处理控制端全源回归阻断，再补必要包/叶/新源真实验收，之后合并独审；不以改分组/加时/筛失败自动替代尚未完成的正式口径。Gate、其他轮次、任务核心、ADR003→002及B13原样。

证据位于`artifacts/B09/B09-FIX-1/20261113T042607Z-bounded-semantic-repair-implementation`：`implementation-summary.json`、三RED/GREEN/局部报告、两full命令/原空日志、`diagnostic-progress.jsonl`/stage-analysis、`build-delta.json`/当前receipt、`new-source-external-evidence-gap.json`及最终handoff/seal。封存排除全部数据库、Key、根tsbuildinfo、失败Temp及reparse；文件hash不是独审、身份或Gate。当前#38因#40未完成保持阻塞，不宣称修复/验证全部完成。

## 42. 继续执行后的控制端I/O瓶颈证据，仍未恢复验证（2026-11-13）

按“尝试继续执行”继续后，原环境R1模块与仅诊断进程TEMP/TMP对照仍各在600秒外层截断、无JSON/计数。私有探针观察到小文件I/O慢，但目录变化未证明恢复，底层原因未定；后续进程元数据查询也30秒超时。502f源码/测试/编译输出及273声明不改，继续blocked，暂停新测试/包/叶/真实调用，等待控制端验证条件稳定。

用户仅要求尝试继续离线执行，不授真实provider、Key/probe、DOI、提限或系统环境修改。先按原配置/原600秒单独运行诊断中最慢的完整`tests/platform/r1-regressions.test.ts`，原目标63项不是本次已知注册/执行数；605154ms外层终止，无最终JSON，计数null，因此没有第三次盲重跑全源。

有界私有探针从未修改的公共源码提取原beforeAll/beforeEach函数，仅运行自造文件夹具，不跑SDK/ModelService/SQLite或凭据；原临时目录一次初始化加两次准备总25280ms，两个beforeEach各111次mkdir/111次写入，写入+建目录+清理占主要耗时，36次转译各仅约63/59ms。相同hook字节、仅私有tmpdir参数改为新建项目自有目录后总6155ms；两次不是同时/同缓存条件，不能当OS根因或稳定速度保证。

另六组共72个自有小文件均逐字核对：每组12文件，系统Temp/项目自有目录同步写分别866/11ms、异步串行9118/316ms、异步4并发170/11ms。记录时物理内存总约63.7GiB、可用约1.1GiB；这只是瞬时观察，不证明OOM、磁盘/Defender或唯一历史原因。没有清缓存、失败Temp、卸载/安装依赖、关闭其他应用或改系统设置。

随后仅一个诊断进程把TEMP/TMP指到新建`.local/b09-verify-…`，原runner/父进程及系统环境不改，原配置/断言/15秒test和hook/600秒控制界不变；601215ms仍外层终止，无JSON/计数。该环境对照没有证明恢复，更不是原默认环境正式通过，不能拿私有I/O成功换完整回归。最后同一自有runtime的只读进程元数据查询也在30秒超时，当前状态未知，不把此前0匹配沿用为现在的进程树清理证明；没有据此杀其他进程或切换绕过工具。

本次未改源码、公共测试、依赖、actual build或273声明。§41的44 RED→GREEN、351局部与build检查保原时点；两个全源截断和本次两个模块截断均保留且不相加为测试数。新包/包内CLI/parser13/九叶仍未执行，新源四外证和独审仍缺；无新真实请求/凭据/DOI，旧grant与账不变。当前等待控制端验证条件稳定，未全封存，不虚构seal-validation或独审/Gate通过。证据`artifacts/B09/B09-FIX-1/20261113T042607Z-bounded-semantic-repair-implementation/continuation-summary.json`、两模块命令/日志、fixture-cost/project-cost、owned-small-io和query-timeout原件保留。#38依#40、#40依#41；公共轮次任务核心/其他轮次/Gates不变。

## 43. 内存处理后的原环境续跑、旧政策断言迁移与当前离线收束（2026-11-13）

用户确认内存问题已处理后已恢复原环境离线验证：R1模块63/63；首全源2640/2639/1暴露遗漏的旧maxAttempts=1断言，仅迁移至已批准的2次策略并保全部其余守卫。当前97d00b…/257源/1647编译/137输出+receipt138，目标97/97、完整2640/2640零跳过/套件失败；新Windows后台、本地CLI/独立读回、13解析及九叶本地2766/2421比较/273唯一输入通过。四外证post2与新源独审仍缺，B09继续review/blocked；不是历史根因、冷启动或Gate通过。

### 43.1 恢复与真实失败保留

用户明确“内存问题已处理，现在开始续跑”。入场可用物理内存35.83/63.73GiB；273声明、257源、137输出/receipt及HEAD/index/排除Key的diff与§42交接相同。采用原allowlist环境策略，无TEMP覆盖、观察器、SDK预热、缓存清理或提限；不声称全部外部环境字节一致。原R1模块63/63、49211ms，随后的原全源在406770ms结束：2640总/2639过/1失败/0skip，唯一失败是`session-timeout.test.ts:190`仍要求collector `maxAttempts:1`。

该断言漏迁移了§41已经获批的两attempt政策，不是新的产品业务RED。保留首全源失败和旧文件，只将原1断言改为“受信常量恰为2”及“case budget实际引用该常量”两条守卫；原whole60s/live90s/每case4请求及所有其余文件字节不改。生产collector/Host/提示词/golden/SDK/依赖/产品或测试期限均不改，不新增用例。目标两文件97/97；当前完整2640/2640、84文件、零skip/套件失败，389698ms<原600秒。前后2640条file+name多重集完全相同，旧失败、§41/42的四次截断、准备错误和所有历史根因未知均不回写。内存恢复与本次通过不是旧OS/SDK根因或冷启动稳定证明。

### 43.2 当前绑定及实际本地证据

当前源`97d00b236fce170f768f52a7de31e87781d7d73d91db252f152abb08ec73bf2e`，257源/1647编译输入/137输出+receipt138。相对502f只有上述已有测试文件变化；编译输入和运行时输出逐项同字节，源码/receipt身份仍变化，严格整源路径A不得继承旧真实准入。build/types/format/有限secrets/repro均0。

新7694文件/134组件Windows后台在中文空格/&路径实际用自身Node24.22.2运行；bootstrap默认/诊断两模式保持原15秒与隔离断言，约453/446ms。第一次bootstrap控制器漏建输出目录，已调用default child后写快照ENOENT，native结果/后续断言没有留存、不推passed；原件保留，只补建自有目录后按原helper/限额执行两模式，不是产品修复或冷启动验收。包内两自造PDF、双协议4loopback请求、4CLI/16方法、缓存/人工来源保护、独立SQLite3.53.4读回和payload前后hash通过；该既有CLI对照显式maxAttempts1，不冒充collector两attempt真实验证。新独立parser13比较通过。

九正式叶均按原npm/Harness和当前声明运行；B01 53、B02 171、B03 58、B04 241、B05 261、B06 118、B07 135、B08 325、B09 1404，全部本地测试/构建等步骤0；合计2766是重叠执行，不与全源2640或target97/旧351相加。2421声明比较、273唯一输入；B05新同源parser13准入0。B02/B04/B08/B09因未提供当前源外证，原postCheck仍2，其余五叶0；没有借旧report、修改门禁或调用真实供应商。

### 43.3 未满足项与交接

本次外部模型/系统凭据/probe/DOI操作0，没有Agent/模型切换、Git写或Gate/后轮/发行。最新实际57663源三准入、B09失败、账与关闭grant全部保原字节；当前97d00b四项真实外证仍缺，R7仅cc720，新的修复/断言/恢复证据须未参与者复审。按既定次序，在新直接授权后补适用真实验收，再合并独审；不因旧Key保留/名义余额/本地GREEN续权。

本轮保留准备错误：gates类型误读、bootstrap输出目录漏建及元数据脚本构造的引号嵌套SyntaxError；均不充业务RED/产品修复，失败原件与纠正处置分列。当前任务只完成离线实现、恢复及相应回归，不自闭父R5/E01/N01或T07/T08/T09/T10；公共任务核心、其他轮次、Gates和两份审查原件不改。ADR003→002及B13边界保持。当前交接`artifacts/B09/B09-FIX-1/20261113T142524Z-resource-restored-offline-resumption/Offline-resumption-handoff.md`，原始命令/失败/报告与各源绑定在同目录；封存只覆盖明示清单，排除全部数据库、Key、根tsbuildinfo、失败Temp、reparse及无关目录，最终是否完成以`artifacts/B09/B09-FIX-1/20261113T142524Z-resource-restored-offline-resumption/seal-validation.json`实际原件为准，不预填成功。

## 44. 新授权批首错停止：B02当前源准入通过，B04首请求HTTP429（2026-11-14）

2026-11-14新直接授权批在97d00b当前源执行：B02真实system/跨进程读/仅自建清理及正式准入0；B04首DOI的Crossref agency请求HTTP429/HTTP_RATE_LIMITED，1请求1响应后停止，第二DOI与B08/B09未到。04:10:56.164720Z关闭全部权限/余量，模型请求/token/估算费0，指定模型Key未读且保留。当前源已准入B02，尚缺B04/B08/B09和独审，B09仍review/blocked；未改源码/公开测试/预算，旧失败与本地2640/九叶保原时点。

### 44.1 本批新权限与已消费的执行范围

用户“开始执行真实验收”后，对完整预算/内容/系统条目范围回复“确认执行”。新直接确认绑定proposal SHA `4d343726a81089bc2257f13dba3d94b6c4756f3d422560ffe0858080259a7759` 与当前`97d00b236fce170f768f52a7de31e87781d7d73d91db252f152abb08ec73bf2e`，不是旧grant/余额续用。按B02→B04→B08→B09只执行一批。新窗04:10:21.900616Z～04:40:21.900616Z，实际04:10:56.164720Z因B04首错关闭全部权限和未用名义余额；窗未到期也不得再用。

B02只自建合成system条目的写/独立进程读/清理；B04原两DOI仅metadata、8HTTP/8MiB/60秒；B08既有DeepSeek Flash双协议4请求/256每响应输出/32768总token/估算USD0.05/60秒；B09两MIT合成PDF8请求/2048每响应输出/65536总token/估算USD0.10/整次60秒，每case4请求/16工具/45秒、最多2attempt且只允许一次已批准的有条件语义修复。两attempt共享余额与截止，网络/工具错误、unknown用量、取消/超时不重试；合计模型12请求/98304token/配置估算USD0.15，不是供应商账单保证。指定模型条目只读/同namespace随机只读探针及保留Key范围已直接确认，但本批未到模型条目读取。

### 44.2 实际结果，失败原件不重标

| 步骤 | 本次实际结果 |
|---|---|
| B02 native | exit0／10630ms；自身Node24.22.2、host/无请求SDK/SQLite与owned子进程关闭通过；system真实跨进程读取、仅自建条目清理通过 |
| B02正式准入 | exit0／1460ms；当前源配套smoke7699文件/134组件，限Windows control开发范围，不是clean/no-Node或独审/Gate |
| B04 live | exit1／控制端22016ms；实际report操作849ms。首DOI `10.1038/nphys1170` 的 `https://api.crossref.org/works/10.1038%2Fnphys1170/agency` 返回HTTP429，代码`HTTP_RATE_LIMITED` |
| B04后续 | 1次transport、1个真实响应；第二DOI、同进程重开与独立读回未到。body未被产品消费，记录0字节/empty hash不推导远端完整body；原响应头声明content-length0另列。没有quota细因或Retry-After证据，不猜恢复时间 |
| B08/B09 | dispatcher未派发、未启动Vitest注册/collector，无测试/报告；不记skipped或passed，不把旧57663模型结果拼接为当前成功 |

B04内部audit首错停止后仅受管关闭和本地构建来源封存；父控制器收到exit1后于04:10:56.164720Z关闭整批。只读原失败报告准入实际exit1/`INVALID_LIVE_DOI_EVIDENCE`；随后控制器误期待2的AssertionError已保留并解释，不能把missing-report的2套到failed-report，未重跑/改退出码或业务守卫。本批模型请求/工具调用/token/配置估算费用均0，依据是B02明确无请求SDK、B04明确no-model及B08/B09未派发，不是把unknown usage补0；B02系统凭据确实执行，不能把整批说成零凭据。指定模型Key未读且保留，旧unknown账/实测与全部旧关闭权限不回填。

### 44.3 准备、当前指纹与范围限定

入场整表核验一次触180秒工具外限，计数未知；随后19批固定索引覆盖9446文件、0漂移，HEAD/index/排Key diff匹配。37.92/63.73GiB只是内存瞬时观察，非首外限根因。新配套包及实际自身Node仅读来源通过；B04五helper仅替换一处自有base，6fake/6；新一次性dispatcher的22纯控制覆盖首错/顺序/窗口拒绝，无SDK/凭据/网络。新增JS预检脚本构造的单引号内换行在执行前纠正并保原件，随后syntax/build预检0；这些准备/断言错误不充业务RED或产品修复。

当前257源/1647编译/137输出+receipt138、receipt SHA `5478e9792e415c470d04f22f11b5b664ea4b343506400ed0496e4ff4f1798287`、273声明全部未改。§43完整2640/2640、84文件、新backend7694/134/本地CLI与parser13、九叶2766重叠/2421比较/273唯一只按同字节继承，不冒本批新执行；原九叶B02/B04/B08/B09 post2保原时点，本次B02单独实际准入0和B04失败报告拒绝1另列。仅六非声明metadata及私有证据/指针变化，不改产品、公开测试/选择、提示词/golden/SQL/schema/IPC1/Harness3/SDK/依赖/预算/时限，不新增业务RED。

### 44.4 仍未满足与下一步

当前严格整源路径A已取得B02；仍缺B04、B08、B09成功实证和未参与者独审。源码保持97d00b时可保留本次B02，不因其他步骤失败重做已通过的凭据写删；若源码再变，仍按严格绑定核验。未证明具体限流原因，不自动sleep/重试、改并发/代理/DNS/TLS/端点或绕过429。后续真实操作须用户新的范围/预算/窗口，旧本批unused额度也不续权。

本批B09根本未执行，不验证一次语义修复效果，不恢复旧候选/quote或证明历史NOT_REPORTED、分类、SDK/OS风险解决。latest B09实际仍是57663，R7仅cc720；T07/T08/T09/T10、父R5/E01/N01不自闭，B09继续review/blocked/needs_evidence、allCurrentRequiredPassed=false。其他轮次/公共任务核心/Gates/两份审查原件不改，ADR003→002及B13保持，无Agent/Git/后轮/Flutter/发行操作。

新证据入口`artifacts/B09/B09-FIX-1/20261113T185956Z-semantic-repair-real-acceptance-preparation/Actual-real-acceptance-handoff.md`及`current-external-evidence.json`、`known-model-ledger-closed.json`、`permission-closure.json`；最终清单只覆盖明确非秘密/非数据库文件，排全部DB/WAL/SHM、Key、根tsbuildinfo、失败Temp和reparse。最终封存完成与否以同目录`seal-validation.json`实际原件为准，不预填通过。

## 45. 新授权单次复测：B04/B08通过，B09条件字串比较阻断（2026-11-14）

2026-11-14用户新授权单批复测：97d00b未改，B02同源证据保留且只读再准入0；B04四HTTP200/21330bytes、独立读回/准入0，B08双协议2/2/准入0。B09首case completed/attempt1 accepted，但条件字串under Condition R与golden Condition R不等，EXPECTED_REPORTED_NUMBER；数值2.0与单位s均匹配，Letter未到，未触发只针对Host拒绝的第二attempt。05:14:18.040277Z关闭全部权限/余量，总6模型请求/16076token/估算USD0.004536960，Key只读使用并保留。当前三外证齐、B09完整两case及新源独审仍缺，review/blocked。

### 45.1 处置与新权限

用户“授权修复并重试”直接批准原上限下剩余B04→B08→B09的一批复测。先按ADR003→002核对：1979个当前源/编译/输出/声明唯一文件及13项关键旧证据无漂移，HEAD/index/排Key diff匹配§44；不是全历史10109再封。原54项网络策略、6项当前编译代码429机制、6项audit与31项纯dispatcher控制均通过，彼此分账，不新增公开用例或业务RED。最初私有入场脚本多一个闭括号的SyntaxError发生在任何语句执行前，已留档，不充产品RED。

原URL、User-Agent、系统lookup/全地址/pin/TLS与429处理符合现约束；audit原已记录retry-after，旧429记录未有该头。未证明具体服务端quota原因或产品缺陷，故没有假造修复、换代理/DNS/端点/UA、伪造联系邮箱、sleep或自动重试。源码/公开测试/golden/Harness3/提示/SDK/依赖/预算均不改，97d00b保持；B02仅原报告只读准入再核0，不重复其真实凭据写删。B04五helper只变一处新自有base，新的dispatcher排除B02实际操作。

新窗口05:11:18.291936Z～05:41:18.291936Z，maxBatchAttempts1；原B04两DOI仅metadata，8HTTP/8MiB/60秒，B08双协议4请求/256每响应/32768总token/估算USD0.05/60秒，B09两MIT样本8请求/2048每响应/65536总token/估算USD0.10/整次60秒保持。B09每case4请求/16工具/45秒/最多2attempt，只在已批准的已结算Host语义拒绝时修复一次，共享余额/最早截止。合计模型12请求/98304token/估算USD0.15；新直接授权不是旧grant/余额续用。

### 45.2 实际结果

| 项目 | 结果 |
|---|---|
| B02 | 保留§44同源native/system跨进程/仅自建清理证据；本次只读再准入0 |
| B04 | 原两DOI/Crossref与DataCite均metadata_validated，4 HTTP200/21330bytes；report操作6706ms，控制端51416ms；同进程重开2/2、独立读回及正式准入均0 |
| B08 | 原live配置2/2、0skip、两协议文本/工具及准入0；4请求/2工具/5575tokens/估算USD0.001235988，完整settled且两workerExited true |
| B09 | 原live1/0/1/0、exit1；report操作12336ms，首conference-review在11027ms内completed，attempt1 accepted、无Host failureCodes；comparison仅EXPECTED_REPORTED_NUMBER，outer B09_EVAL_ANNOTATION_MISMATCH。Letter未启动 |

B09已保存结果的D1数字rawText `2.0`与unit `s`均精确符合annotation；唯一不等是condition：结果为`under Condition R`，annotation为`Condition R`。比较器原始`x.rawText===n.rawText && x.unit===n.unit && x.condition===n.condition`拒绝这个字串差异；不是漏提该数值/单位，也不能据此声称数值错误或已证明两种条件语义等价。该观察来自本次已保存的accepted result，不是恢复历史被拒候选；没有扩大collector原候选/正文/Key捕获。

7/7 claims有引用、三种候选观察issueCount0、独立读回completed/7 AI revisions/integrity ok/FK0均真实，但不替代精确annotation或科学人审。首候选已被Host接纳，故原“语义拒绝后一次修复”的前提不成立，只有attempts/1；不能把外部golden比较失败悄悄改成第二次模型调用条件，也不宣称两attempt的真实修复已验证。未见本次Host schema/数字一致性拒绝或相关超时，不据此抹掉旧SDK/OS、NOT_REPORTED/分类/数字顺序失败。

### 45.3 首错关闭与账务

整批05:14:18.040277Z首错停止，全部剩余权限/名义额度关闭，无第二collector或续权。B09自身2请求/1工具/10501tokens/估算USD0.003300972，完整settled、workerExited true；整批模型合计6请求/3工具/16076tokens/估算USD0.004536960，totalsKnown true，各收据五项usage安全且和一致。这是配置估价，不是供应商账单保证；旧unknown账不补0。指定模型Key按新授权只读使用及可用性路径、保留不删，系统API精确调用数未仪表化，不伪0。B09失败报告随后只读准入exit2/B09_EVAL_REPORT_INVALID，原件不改。

本次B04成功仅说明原429未在该运行复现，不证明quota根因被修复。当前严格路径A已具备同源B02/B04/B08，剩B09完整同次两case成功和新源独审；不能沿旧57663实测填缺，也不把三个单项拼作B09通过。

### 45.4 交接与下一步

当前仍97d00b/257源/1647编译/137输出+receipt138/273声明；§43完整2640、包/backend7694/134、parser13及九叶2766重叠/2421比较仅同字节继承，原叶post2保时点，本次三个单项准入另列。只更新六非声明metadata与私有证据/指针，未重跑全源/九叶，源码/提示/golden/精确条件规则不变。

下一步须先明确条件字段表示与精确评测契约的处置，不擅删`under`、改golden、接受任意substring/模糊条件或新增质量比较驱动重试。若修改源码/策略，仍需失败先行、当前回归、新源严格外证及未参与者独审；新的收费操作另需直接授权，现窗口及所有余额均已关闭。B09继续review/blocked/needs_evidence、allCurrentRequiredPassed=false；T07/T08/T09/T10和父R5/E01/N01不自闭。ADR003→002/B13、其他轮次、公共任务核心、两份审查与Gates保持，不自动Agent/Git/后轮/Flutter/发行。

本次入口`artifacts/B09/B09-FIX-1/20261114T050050Z-authorized-rate-limit-retry/Retry-real-acceptance-handoff.md`、`current-external-evidence.json`、`current-real-incident.json`、`numeric-comparison-observation.json`及`known-model-ledger-closed.json`。最终封存以`seal-validation.json`实际原件为准；范围排所有DB/WAL/SHM/Key/根buildinfo/失败Temp与reparse，不冒全历史重封或独审。

## 46. 条件原文/精确参考对照与待批准方案（2026-11-14）

2026-11-14“处理B09”离线定位：原句即2.0 s under Condition R；Host两种完整字串均可满足引文一致性，原参考却只接受Condition R。私有47/47机制对照通过，未改代码/golden/提示、无SDK/DB/Key/公网。拟只为该参考显式登记Condition R与under Condition R，仍严格完整字串/数值/单位匹配；这是待明确批准的golden接受契约扩展，不是已批准或已实现。97d00b及B02/B04/B08准入保持，B09完整两case/独审仍缺，真实权限关闭。

### 46.1 当前证据

入场核1979个当前源/编译/输出/273声明唯一文件、10项指定旧证据、HEAD/index/排Key diff与§45匹配；不是历史2346全范围重封，没有读取任何DB/Key。按ADR003→002、模型绑定/设计/ADR010核对，原自造句子早于本次模型结果：`D1: The benchmark duration was 2.0 s under Condition R.`

当前保存结果与参考的`2.0`/`s`一致，仅`under Condition R`与`Condition R`不等。原Host两种字符串均能在同block的单条完整quote中满足数值/单位/条件引用谓词；它未要求丢掉引入词。当前compareAnalysisAnnotation对三个字段逐字全等，导致只有较短参考形式通过。这是不同层次的表示范围差异，不能简单称Host错误或数字漏提；设计不要求LLM措辞逐字相同，也不是自动授权任意条件近似。

### 46.2 私有47项机制对照

使用核验Node24.22.2、原编译Host validator/numberRules、实际比较器和当前可信公开fixture，纯函数对照及未批准的精确集合原型47/47。network/child/禁用SDK/credential/SQLite导入守卫尝试均0，没有ModelService/模型SDK/数据库/凭据/公网操作；应用层守卫不是OS沙箱认证。

完整两形式均可通过原Host，当前实际结果原比较仍失败，仅未批准的集合原型匹配。`Condition`/`R`/null或Letter的裸`2 h`可能满足机械引文包含，却不能冒充参考条件完整正确；因此不采用substring/删介词。数值/单位差异、否定/后缀/其他条件/大小写/空白/重复引入词及D0/人工语义标志控制仍拒绝；比较器不代替Host规范值/证据绑定。原型不是公共TDD、完整Unicode/恶意形状覆盖、产品实现或新实测通过。

原accepted result、annotations、manifest/PDF和failed报告原字节不改。内存拟v2数据产生新dataset hash，纯授权校验用历史窗内时间仍因新dataset拒绝旧grant；不是重开权限。私有元数据模板内外同类三引号冲突触SyntaxError，在所有语句执行前停止；六metadata仍等于入场，分离正文后修正，错误记录保留，非业务RED。

### 46.3 唯一待批准契约

完整[条件参考计划](../../plans/2026-11-14-b09-condition-reference-contract.md)。拟只为conference-review人工参考增加`conditionForms:["Condition R","under Condition R"]`，主condition保留，raw/unit不变，条件仍等于某一完整字串。缺省仍旧严格比较，Letter仍只after 2 h。最多两项、原schema字符计数上限、主值第一/非null/不同非空白、非法结构拒绝；不做trim/NFKC/大小写/去介词或标点/包含/LLM裁判。

**这是改变golden接受集合，必须明确批准，不得以“主值未改”称完全没改golden。** 原Host/保存值/提示/Harness3/schema/cache/SQL/IPC/SDK/预算/截止及语义修复触发条件不动。批准后才公共失败先行/最小实现；拟数据集id v2并保精确版本/manifest/PDF hash门禁，实际生成检查原两PDF正文及字节不变。新source/dataset须按严格路径A重核适用外证，不把现三个实证或旧failed报告改hash重标。

当前未实施，97d00b/257源/1647编译/137输出+receipt138/273声明不变；§43全源2640/包/parser13/九叶与§45三个同源实证精确保留，不冒本阶段重跑。最新B09真实事故和账仍§45的6请求/16076tokens/估算USD0.004536960（非账单）、05:14:18.040277Z闭窗；本阶段0模型不回填旧账0。

B09继续review/blocked/needs_evidence，T07/T08/T09/T10、父R5/E01/N01、独审与Gate不自闭。新收费或凭据/DOI操作另需直接授权；不开Agent/model/Git写/后轮/Flutter/发行，ADR003→002/B13保持。证据`artifacts/B09/B09-FIX-1/20261114T061252Z-condition-reference-offline-decision/mechanism-report.json`、`reference-policy-NOT-APPROVED.json`、`Condition-reference-handoff.md`；封存以实际seal-validation为准，不是全历史/整包重封或认证。


## 47. 2026-11-14：获批的显式条件参考契约已完成离线实现，v2新源仍待实证与合并独审

### 47.1 授权、唯一政策增量与保持项

用户在§46/`docs/plans/2026-11-14-b09-condition-reference-contract.md`后明确“开始实施”。本次仅离线TDD/实现/验证，不是新API、system Key/probe、DOI、Agent、Git写、后轮、Gate或发行授权。全部旧grant/余量保持关闭；最近实际§45的97d00b失败报告、已知6请求/3工具/16076token/配置估算USD0.004536960、关闭时点2026-11-14T05:14:18.040277Z和Key保留均不改。实施者不自批独审。

仅conference-review的人工参考登记：

```json
{"rawText":"2.0","unit":"s","condition":"Condition R","conditionForms":["Condition R","under Condition R"]}
```

这是明确改变golden接受集合，不是“golden未改”。缺省仍精确比较主condition（包括null），Letter仍只有`after 2 h`。rawText、unit及完整condition逐字全等；无去介词、子串、大小写/NFKC/标点归一化或模型裁判。参考非空白检查的trim只返回合法性布尔值，不修改实际参与比较的字符串。每个number仅原三字段和可选conditionForms；列表1～2项、主值第一、非空白/不同字符串、主值非null，条件沿原schema/Ajv的512 Unicode字符界（不是UTF-16码元）。新数值参考检查拒proxy/getter/稀疏/额外字段/不良原型，先快照/冻结，再读result；不以此声称所有旧expected分类字段均新增深度检查。

`tools/b09-analysis-check.mjs`仅增加参考检查快照，并修改dataset读取/比较；`tools/verify-b09.mjs`仅把精确dataset id门禁v1→v2。实际AST余项比较确认其他collector授权、两attempt、收据/首错/phase/finally等控制未变。Host、数字/引文校验、保存值、提示/Harness3/候选schema、cache、SQL/IPC1、SDK、依赖、预算/截止均不变；外部annotation失配仍不能触发第二次模型调用。新的reference-only字段进入候选仍由原Host schema拒绝。

### 47.2 公开失败先行、夹具迁移与当前离线结果

新增`tests/analysis/condition-reference.test.ts`100项；原`live-admission.test.ts`的合成unitReport按批准数据身份迁移v2，保留原断言并新增v1/v3拒绝2项。生产/参考保持入场字节时，隔离夹具后的有效RED为 **133/71/62/0skip、2文件、无setup/hook错误**；最小实现后133/133。最初默认forms数组共享导致测试自身修改后续输入的问题原件保留，修正仅默认数组复制；第一RED不替代准备正确后的RED。

首typecheck两个测试侧TS2353/TS7006保留：只用等值target变量传既有JS选项，并补回调参数类型，运行值/断言不改。邻接首305/283/22来自旧`review-artifact-fixture.ts`把整份参考number spread入候选，新增参考字段被原Host正确拒绝。只把该夹具及同模式`failfast.test.ts`限定投影到原rawText/unit/condition，不改宿主或旧业务断言，另增明确的候选字段泄漏拒绝断言。随后九文件 **333/333**。这些前置/类型问题不是产品业务RED、旧真实失败的唯一因果或环境根因。

- 当前全源 **2742/2742、85文件、零跳过/零文件错误**，实际345360ms、原600秒外限及原单测/hook/native/SDK期限不变。旧2640具名出现多重集全部保留，新增102；重复执行不相加为unique覆盖。
- 当前build、typecheck、format、有限秘密扫描、重复构建均0。完整源码/工具/公开测试均未因之后的交接再次修改。
- 新Windows后台 **7694文件/134组件**，中文空格/&路径，包内Node24.22.2、SQLite3.53.4；默认/diagnostics无请求bootstrap分别约329.17/326.49ms、原15000ms不变。实际两PDF、双协议4次loopback、4个CLI进程/16方法、缓存/人工来源保护/独立读回/payload前后hash通过，2Paper/2Run/14Card/14AI revisions、integrityok/FK0。是内存假Key/受控供应商，不是system凭据、真实模型、干净OS、Flutter或科学质量验收，也不冒两attempt真实修复证明。
- 当前控制端自造parser13比较通过，源a8feaa；包内两PDF与控制端13分账。
- 九叶确切测试数 **B01 53、B02 171、B03 58、B04 241、B05 261、B06 118、B07 135、B08 325、B09 1506**，本地检查均0；合计 **2868重叠执行/2430声明比较/274唯一输入**。B05同源parser准入0；B02/B04/B08/B09缺新源外证仍各post2，其他五叶0。没有新Harness叶、没有传入旧live报告或放宽postCheck。

私有只读绑定审计初次JS生成转义导致SyntaxError，解析前停止、原件保留；纠正后审计通过。首成功审计的datasetId取错返回层级而被JSON省略，原件保留并以单独完整报告补正确annotation.id。这些仅控制端准备/元数据形状问题，未改生产/用例/预算，不充业务RED或重跑全源。

### 47.3 当前源、数据及继承边界

当前source **`a8feaa002b85cf0e896355c980fc0e5080bd6938ab3e096c81ebcf91bc34a063`**／258源／1647编译输入／137输出＋receipt138；receipt SHA **`9341264c5d3ade0db5767cf29cb85a8cb9ef6712479ae46fc2e97e6fc96e5e91`**。编译输入和137输出与入场97d00b逐字一致，但开发控制工具、参考、测试及来源身份已经改变，不能据此继承旧整源准入。

当前dataset **`b09-synthetic-annotations-v2`**，SHA **`395722d36a44a1258c58c376e71cccfd8c7086a8ee5784253fa096f33560a53c`**。实际执行原生成器`--write`及`--check`；两PDF和原段落/主参考逐字不变，annotation语义只改id及指定两项forms，manifest绑定新annotation hash。旧v1报告、失败结果、授权与账保留原source/dataset，不重标新源或重开权限；旧实际首accepted/completed候选在新规则的反事实可匹配，不等于新实际两case验收通过。

源码新测试只加入B09 testFiles、九叶sourceFiles，其余测试选择/门禁/限时不变。三声明入口在正式回归前冻结；本次最后六metadata及计划状态更新不在274声明输入内，最终再核声明/源码/构建与文件集合，具体封存范围/双遍结果以本工作根`seal-validation.json`为准，不把hash当认证或声称全历史/整dirty tree重新封存。历史DB/WAL/SHM/journal、Key脚本及副本、根buildinfo、失败Temp及reparse均不读/hash/copy；包内合法第三方buildinfo不与根文件混淆。

### 47.4 当前缺口与后续

严格路径A下，97d00b原B02/B04/B08三个准入仅保留原目标，不是新a8feaa的准入。当前新source/dataset需重新核对 **B02/B04/B08/B09四项外证**；本次未发真实provider/DOI请求，未读/probe/写/删系统Key，未建立新真实窗口。§45仍是最近实际B09，不用本地GREEN或新的两表述接受集合覆盖其原failed报告及未执行Letter。

代码/政策/测试迁移/新证据仍须未参与的独立会话合并复核；按既定先实证后合并独审顺序，T07/T08/T09/T10、父R5/E01/N01不自闭。新外部操作须用户另行直接明确范围、预算、内容/凭据和窗口；不开Agent/换模型/Git/Gate/后轮/Flutter/发行。ADR003→002/B13不变，其他轮次、两review、历史findings与公共任务核心字段保持。

交接入口：`artifacts/B09/B09-FIX-1/20261114T064925Z-condition-reference-implementation/Condition-reference-implementation-handoff.md`、`implementation-summary.json`、`current-binding-audit-complete.json`、`current-external-evidence.json`、`formal-regression-summary.json`、`changed-files.json`、`seal-validation.json`。本轮仍 **review/blocked/needs_evidence/allCurrentRequiredPassed=false**；仅本次离线实现与验证交接完成。


### 47.5 封存控制器告警分账

首次封存脚本在`git diff --check`退出0、stdout空但stderr非空时被过严assert中止，原命令/已生成快照保留；该次stderr未单独保存，不冒称恢复原件。随后一次同参数只读观察仍exit0/stdout空，stderr全部为Git既有LF→CRLF提示；仅补保存stderr，并在exit0前提下逐行严格接受已观察的有界提示，其他stderr继续拒绝。不改Git配置、不转换源码/旧文档换行、不重跑业务或九叶，原失败不充业务RED。最终是否完成以本次`seal-validation.json`及`finalize-prepared-command.json`实际结果为准，非独审或Gate。


### 47.6 整体封存外限与分批核验

修正告警处理后的封存运行仍在原300秒外限停止：来源/20份当前公共快照/138构建快照/状态与Git核验已生成，10732文件计划已写出，但首遍hash完成记录尚不存在；不把该次当双遍通过或猜OS/锁/内存根因。原件保留，仅将控制端只读完整性核验分为每批至多500文件、90秒硬外限、每批最多4个只读哈希线程，逐文件原有拒Key/DB/根buildinfo/reparse规则不减；每批单写独立证据，完整两遍比较后才汇总。不是Agent、SDK/模型重试或产品/测试期限扩大，不再重跑业务/九叶。最终原件是`seal-validation.json`、各批记录及`seal-batch-finalize-command.json`，失败与最终证据分账。


## 48. a8feaa/v2单次四项真实验证：三项准入，Letter修复失败与未知续次用量（2026-11-14）

用户先要求“执行四项真实验证”，后对已列明的具体范围回复“确认，按次执行”。这是一份新的单批授权，不是旧grant/余额续用。绑定当前a8feaa…/258源/1647编译/137输出+receipt138、dataset `b09-synthetic-annotations-v2`/395722d3…；新窗13:39:21.110253Z～14:09:21.110253Z，B09-live失败后13:42:01.766626Z立即关闭全部余权/名义余额，Key保留。实际仅一批，无第二collector批、付费重试、Key脚本读取/复制/哈希、额外probe或后续DOI；B02只清理本次自建合成条目，模型系统API精确调用数仍not_instrumented。

### 48.1 准备与真实执行分账

入场1981当前必需文件/8指定证据引用及旧封存控制摘要核对；不冒称全10744再次复核。新7699文件/134组件配套smoke包来自已验证a8feaa后台，自身Node24.22.2/锁定SHA、入口和构建只读预检通过；不是提前跑真实smoke或SDK预热。37派发/活动窗纯控制与6网络审计fake控制通过。首次准备解析器误期待TAP `#`，实际Node默认spec `ℹ`输出6/6；原四命令均exit0，只按原输出核对，未重跑测试或充业务RED。之后一次只读metadata脚本多右括号在执行前SyntaxError，原件另留，无产品操作。

按原B02→B04→B08→B09入口执行，预算仍B04两DOI公开metadata/无PDF、8HTTP/8MiB/60s；B08 4请求/256输出/32768tokens/估算$0.05/60s；B09 8请求/2048输出/65536tokens/估算$0.10/60s、case4请求/16工具/45s/最多2attempt共享，不因本次提高。模型合计12请求/98304tokens/配置估算$0.15不是供应商账单保证。

| 实证 | 本次实际结果 |
|---|---|
| B02 | native exit0/11071ms、准入exit0/1417ms；system合成写入、独立进程读、自建清理、包内Node/SDK/SQLite/受管关闭通过。control机有系统Node，不是clean Windows/发行。 |
| B04 | live exit0/36190ms；两DOI均metadata_validated，4HTTP200/21330bytes，同进程重开2项、独立读回exit0/256ms、准入exit0/8090ms。仅本次未再现429，不证明历史quota原因或产品修复。 |
| B08 | 原live两协议2/2/0/0，控制命令56099ms、准入exit0/8060ms；4请求/2工具/5661tokens/配置估算USD0.001305888，完整settled/两workerExited=true。 |
| B09 | 原live1/0/1/0、exit1/39239ms；操作13:41:32.601Z～13:42:01.630Z，两case均实际到达。首case通过，Letter失败；整份报告failed，不能算完整两case验收通过。 |

### 48.2 两case与唯一修复的实际边界

conference-review：attempt1 accepted、completed、Host failureCodes=[]，比较passed，7/7 claims有引用；独立读回7 AI revisions、integrity=ok/FK0。它是本次合成参考通过，不是B13科学支持率或历史失败原因已修复。

letter-experiment：attempt1已返回完整settled收据，但Host拒绝`ANALYSIS_CONDITION_MISMATCH`；非内容numeric旁证为methods/sectionIndex2/claimIndex0的numberIndex0、1两个`number_condition`，不是conference参考的旧golden失配，也不能据此恢复原condition/quote。符合原触发条件后仅进行了已批准的attempt2：事件表明read_evidence_blocks及get_paper_metadata成功，submit_analysis返回isError，随后`MODEL_TOOL_FAILED`；无第三次。第二attempt未形成完整receipt，三类候选观察均null，不是零错误；没有保存原提交参数，具体工具校验分支/原值仍未知。

最终Letter为partial、failureCodes为上述两码；比较拒绝articleForm、researchTypes及两项disciplines，9/10 claims有引用，独立读回7 AI revisions、integrity=ok/FK0。不能把这些最终unknown分类直接当最初模型原标签错误。Host拒绝才触发修复，annotation失配仍不重试，不新增completed-only，也不改Letter的`after 2 h`参考、Host引文/条件谓词、提示或候选。

三attempt阶段均未截断/拒绝；fetch-start各2，共6次B09发起正向见证。前两host close0；失败续次host实际worker-close在8909ms/exit1。错误旁证`workerExited=false`原字段仍保留，不能用host close回填；二者是不同证据。无从此证明历史SDK/OS/IPC/EPERM根因或冷启动稳定。

### 48.3 新发现的全程账务标记缺口：原件不改、未知不补零

原B09 report/failure仍声明totalsKnown=true，totals=4请求/22066tokens/配置估算USD0.007382844；这是两份成功收据的小计。Letter attempt2在result.attempts明示tokens/cost=null，另有2次fetch正向见证和失败工具事件，却无完整receipt。因此该小计和true标记**不能代表本次B09全程账务已知**，需离线复核collector如何处理“修复失败被Orchestrator转为partial”的结算路径；本次没有修改实现或旧report。

B08加上述B09收据的已知子集为8请求/4工具/27727tokens/配置估算USD0.008688732；加上失败续次，发起观察证据合计10次，不等于全部收到/计费或完整usage。B09整账及模型合计完整tokens/cost仍unknown，单独旁证将完整财务totals置null，保留原报告声明与已知子集。按既定未知规则保守预留本次整份B09 8/65536/$0.10并关闭，预留不是消费，也不是追加授权/重放；旧unknown账不回填。

关闭后只运行原只读B09准入一次：exit2/`B09_EVAL_REPORT_INVALID`（10987ms），没有重开权限。当前失败报告未获准入；不能把账务标记缺口说成已成功绕过准入或沿报告true宣称完整费用已知。

### 48.4 当前状态与交接

当前同a8feaa/v2正式已准入B02/B04/B08，剩B09完整同次两case/可信整账及未参与者合并独审。此三证只覆盖当前整源，若后续改collector/测试等源码，仍按严格路径A重新核对，不预填能继承。原R7仅覆盖cc720；alias、语义修复和条件参考增量仍待合并独审；父R5/E01/N01、T07/T09/T10及Gates不自闭。

本次只真实验证与六metadata/私有交接，无生产/公共测试/参考/提示/依赖/SQL/SDK或预算改动，无新业务RED；原完整2742、新包/13解析/九叶本地证据仅按同源字节继承，不冒新执行。274声明集合不受这六metadata影响。新的未知用量与Letter失败先交用户决定离线定位/修复，不自动工具/模型/网络重试、Agent/Git/Gate/后轮/Flutter/发行。ADR003→002/B13保持。

本次原件与最终核验统一位于 `artifacts/B09/B09-FIX-1/20261114T114921Z-condition-reference-four-evidence-preparation`：`actual-four-evidence-summary.json`、`case-outcome-and-phase-observations.json`、`usage-known-subtotals-and-unknown-repair.json`、`current-external-evidence.json`、`permission-closure.json`、`Four-real-validation-handoff.md`及限定范围`seal-validation.json`。封存只证明明示范围完整性，不是独审/认证/整dirty tree或全部历史重封。



## 49. 失败修复的全程收据覆盖整改（2026-11-14，仅离线）

### 49.1 入场、处置与边界

用户重新明确按T01依赖流程进行离线TDD/最小修复，未新增D1量级或D2真实权限。已先ADR003→002核入口：HEAD `419323634caa5a0141882bf9567b378fd05209ee`、index空，入场a8feaa/258/1647/137+receipt138与diff `f5d1c59b…`匹配§48；核1981必需文件、274声明及相关原件/旧seal控制，不冒重哈希全部9925。最新R7仅覆盖cc720/2069045a…diff，父R6及FIX-1旧关闭均保原限定范围，不能覆盖新源。

**V2-ACCOUNT-01采纳、本地修复待独审**：旧collector只检查receipts非空及已有项，未核每次wrapped调用都有receipt；失败修复被Orchestrator转partial后，成功子集可清除uncertainAttempt。它是报告完整性缺口，不证明供应商账单或该failed报告曾绕过准入。

**V2-REAL-01保留失败/缺证**：Letter两个number_condition及续次submit工具失败不改；原条件/引文/参数未保存，不能恢复唯一原因。4项私有控制用当前Host validator/Orchestrator、明确fake模型/usage，证明合成不受引文支持的条件被拒、合法续次可完成、工具失败partial且无第三次、两次已知但语义非法不能混同未知账。它们不是现场原值、真实SDK/模型或账单证据，不据此放宽Host/Letter参考。

### 49.2 有效RED与最小实现

新增`tests/analysis/collector-accounting.test.ts`执行完整可信生产collector函数，仅动态模块及I/O/运行时/来源用显式unit doubles。最初23项SyntaxError是fixture export去除遇打印注释的准备错，不充RED；正确函数表达式后，未改生产的有效 **23/3/20/0 → 23/23**。另2项既有只读准入守卫确认failed+已知小计或unknown/null仍拒绝，不改准入实现。

唯一生产变化在`tools/b09-analysis-check.mjs`的`runAnalysisEvaluation`：保留非空/workerExited/usage/cost门禁，再要求`receipts.length === attemptIndex`及各项`settled === true`。缺任一调用收据沿原`B09_EVAL_RECEIPT_REQUIRED`与整账unknown/null路径，不补0、退款或续权。原active之后捕获返回receipt，finally用原exclusive wx另存`attempts/<n>/model-receipt.json`，每attempt至多一份；存在快照不单独认证settled/完整财务。无返回或活动检查拒绝不造收据，不捕获candidate/参数/正文/Key。原五旁证、首错、可选分类保存隔离、最多2次及共享预算保持，新增必需写入错误不覆盖更早错误。

三旧wrapper夹具只补第六文件、两次返回12文件、完整首attempt前缀及实际wx收据字节保留断言，原行为保护不删。首邻接504/494/10中的9项是旧文件预期，另1项是未改failfast首SDK正向原15000ms超时（15170.9945ms）；同文件后27项成功提供有界核对依据。唯一原配置无过滤/观察器复核28/28，迁移后九文件 **506/506**、类型0。原超时保留，未预热/改环境、缓存、SDK或期限，不证明历史OS/SDK根因或冷启动稳定。

### 49.3 最终新源与当前验证

最终 **`bbb2859a02a8f295d0738b98446a7393ef974c3e98e326dce5232d110138c941` /259源/1647编译/137输出+receipt138**，receipt SHA `4409e33da9eaab131af5a8e3b1f7eb7a04ed6fa8a878ec75eeaaa3cdb8877242`。当前完整 **2767/2767、86文件、0skip、351874ms**；保留旧2742具名多重集，新23账务+2准入=25，不累计重复执行充覆盖。

准备时不必要排序映射数组，后恢复原顺序仅追加新测试；恢复使用JSON serializer后漏再次Prettier，首正式B09止于format，tests未执行/counts=null，随后两叶未启动。只恢复原格式并证明JSON对象/顺序不变。84b、303a中间两次2767及303a包/解析、原正式失败全保留，不重标最终。bbb定稿后重新实际完整、新包/native/parser13及九叶。私有ANSI日志判据、JSON列表摘要/语法及nested-quote元数据写入准备错均单列，不充业务RED；后者发生于执行前，完整失败请求仅在工具记录中，磁盘保留错误摘要/最小片段，不冒完整原脚本。文件命令工具未启动，受控替代仅限获准项目内非敏感文件，未访问受限技能/Key/历史DB或升级环境。

最终新Windows后台manifest登记7694文件/134组件，中文空格/&路径实际包内Node24.22.2（SHA `1c331340…`）/SQLite3.53.4；bootstrap默认/诊断305.2892/308.3243ms、原15000ms。两自造PDF、两协议4loopback请求、4CLI/16方法、缓存/人工保护/独立读回/payload hash通过；2Paper/2Run/14Card/14AI revisions、2notes/2metadataRevisions、integrityok/FK0。新parser13通过。它们不是system凭据/真实provider、clean Windows/其他端原生、科学质量或两attempt真实修复验收。

九正式叶B01～B09 **53/171/58/241/261/118/135/325/1531**；**2893重叠测试/2439声明比较/275唯一输入**。构建、类型、格式、有限秘密扫描、重复构建、tests全部0，B05同源parser post0；B02/B04/B08/B09各外证post2，不传旧真实报告、不启动真实路径。三声明入口先定稿、最终映射冻结后跑正式叶；末六metadata不在275集合，末写不冒新业务回归。

AST/来源核对：仅上述collector函数变化，其他7函数不变；源6改+1新，252个入场source、全部1647编译输入和137输出原字节不变；映射只追加1测试且原顺序/检查/阈值/Gates保持。Host数字/引文规则、schema、v2参考/两PDF、提示/Harness3、cache、SQL/IPC、SDK/依赖、D1/D3预算/截止不变。输出相同不代表whole-source相同；严格路径A保持，a8feaa三份准入不覆盖bbb。

### 49.4 交接与仍缺项

T01～T04当前复核、T05实现与T06离线增量完成，不自批独审。仍 **review/blocked/needs_evidence、allCurrentRequiredPassed=false**；bbb四项适用外证待核，完整同次两case成功/可信整账仍缺；T07/T08/T09/T10及父R5/E01/N01不自动关闭。按已登记先补当前证据后合并独审的顺序交用户决定；审查须未参与实现上下文，不启动Agent/切模型或声称认证身份。

§48原report/failure错误totalsKnown=true、成功小计、无续次receipt及Host close1/错误workerExited=false分层证据保留，旧整账仍unknown，不由本次修复回填。最后实际闭权仍2026-11-14T13:42:01.766626Z、Key保留；本增量0真实provider/DOI/system Key/probe/delete，旧grant/余额全关闭，新调用另需直接授权。不自动Git写/后轮/Flutter/Gate/Actions/发行；ADR003→002/B13保持。

证据入口`artifacts/B09/B09-FIX-1/20261114T165219Z-failed-repair-accounting-fix/Accounting-fix-handoff.md`、`current-binding-audit.json`、`formal-regression-summary.json`。最终Git/公开差异/交接及有界双遍完整性结果见同目录`final-git-binding.json`、`changed-files.json`、`handoff-validation.json`、`seal-validation.json`。封存只证明具名范围，不是整dirty tree/全历史、财务账单、独审或认证。


## 50. bbb新源单批实证：修复会话请求额度拒绝，账务unknown守卫生效（2026-11-15）

### 50.1 新直接授权与准备边界

用户先要求“开始进行真实验证”，在明确B02/B04/B08/B09范围、系统凭据边界、模型合计12请求/98304token/配置估算USD0.15及30分钟新窗后直接回复**“确认，按此执行”**。仅一批、验收首错即停；原指定DeepSeek system条目只读/同namespace随机只读可用性probe、保留Key；B02另限新自有合成条目写/独立读/仅自建清理。B04仍两固定DOI公开metadata、8HTTP/8MiB/60秒，无PDF；B08双协议4请求/每响应256输出/32768token/USD0.05/60秒；B09两MIT样本8请求/每响应2048输出/65536token/USD0.10/60秒，每case45秒、4请求、16工具、最多2attempt共享余额及最早截止。配置估价不是供应商账单保证，旧grant/余额不续用。

当前仍 **bbb2859a02a8f295d0738b98446a7393ef974c3e98e326dce5232d110138c941 / 259源 / 1647编译 / 137输出+receipt138 / 275声明**，v2数据集sha395722d3…不变。入场1982文件/275声明、HEAD41932363…及diff64931a1d…一致；新配套7699文件/134组件、包内Node24.22.2、37派发控制/6假传输控制通过。准备阶段旧seal的map/row和值类型误判及诊断空格语法错误已保留、按实际结构核对9份helper，不充业务RED。确认字面仅在私有激活器从“按次”改为用户原话“按此”，5守卫控制通过；不改用户原话或业务代码。开窗前重核完整来源/包清单，并对9737项分20批（≤500、每批90秒、4只读线程）核验零漂移。无SDK预热、系统设置/依赖/源码或限额改动。

### 50.2 唯一批次与首错关闭

实际新窗 **2026-11-15T00:37:35.853674Z～01:07:35.853674Z**；唯一激活exit10/123160ms，B09-live首错后 **00:39:37.468625Z**关闭全部parent/subgrant和名义余量，Key保留。原expiresAt尚未到也不续权，没有第二collector、付费诊断或额外probe。

| 项目 | 本批实际结果 |
|---|---|
| B02 | native0/12028ms、正式准入0/1406ms；开发机随包Node/SDK/SQLite与自建system凭据独立读/清理被准入接受，非clean Windows/发行 |
| B04 | live0/34074ms；报告3977ms、两DOI metadata_validated、4HTTP200/21330bytes、同进程重开2项；独立读回0/269ms、准入0/12126ms |
| B08 | 原注册2/2/0/0，controller22516ms；双协议完整settled/workerExited，4请求/2工具/5670token/配置USD0.001378788；准入0/9470ms |
| B09 | 原注册1/0/1/0，exit1/29494ms；操作00:39:19.715Z～00:39:37.342Z，endedAt00:39:37.367Z；report failed/cases0，outer B09_EVAL_RECEIPT_REQUIRED |

B09报告cases0不等于未执行模型：**conference实际进行了两次wrapped调用，Letter未开始**。闭权后仅一次正式只读准入exit2/9721ms、B09_EVAL_REPORT_INVALID，报告前后hash相同；没有通过准入或真实两case成功。

### 50.3 当前失败机制与不能推断的部分

首次完整返回receipt（settled/workerExited=true、2请求/1工具/10460token、配置USD0.0032661719999999995）之后，Host拒绝条件/数值。数字旁证共3项：metadata的number_condition，以及results、D1各一个number_normalized_syntax。generic/classification旁证各0只是各自观察范围，不是完整Host验证通过；原rawText/condition/quote未保存，不能据规则名猜具体数值或文本。

唯一修复继承每case4请求扣去首次2请求的**剩余2请求**。实际两次fetch调用后，read_evidence_blocks两项和submit_analysis的tool-end均isError=false；随后尝试第3请求时被 **MODEL_REQUEST_LIMIT / requests / requestIndex3 / observed3 / limit2**同步拒绝，第三次没有fetch-start，未派发。它是修复会话剩余额度不足，**不是整批8请求已用尽，也不是本次已观察到的超时或输出token触限**。工具ACK不是完整Host接受、SDK最终settled或财务收据；修复未返回完整receipt，三类候选观察均null，不认证修复candidate已合格。

两attempt各2个fetch-start，phase无截断/观测拒绝，Host实际close分别exit0/exit1；第二错误诊断workerExited=true与close证据一致，但不等于会话成功。只对本次新自有conference库用包内Node只读/禁扩展核验，1Paper/1Document/1Parse/7Evidence/1partialRun/7Section/7Card/7card_revisions、两completed Job，两个attempt accepted均false，Run failureCodes为ANALYSIS_CONDITION_MISMATCH/ANALYSIS_NUMBER_MISMATCH/MODEL_REQUEST_LIMIT，integrityok/FK0且DB hash前后相同；不是历史DB读取或成功科学验收。

### 50.4 完整账与权限处置

本次 **report和failure均正确totalsKnown=false，requests/tokens/cost全null**。首attempt的model-receipt.json已独立保留，第二没有被伪造。§49的新“全调用覆盖+settled”门禁在真实失败路径的表现符合预期，不再把已有成功子集当整账；这不是独审关闭，也不恢复旧a8未知账。

B08完整账加B09首receipt的**已知子集**为6请求/3工具/16130token、配置估算约USD0.00464496。B09四个fetch见证加B08收据4请求合计8个发起/已计请求观察，不是完整供应商计费账。修复预算诊断reportedTokens/reservedTokens=10740只作内部旁证，不能替代缺失收据或补入全账；修复完整tokens/cost仍unknown。按约定保守预留B09整份8请求/65536token/USD0.10并闭权，预留不是实际消费、退款或新额度。真实系统API精确次数仍not_instrumented；模型Key不删除。

### 50.5 当前适用性、继承与交接

严格整源路径A下，**本批bbb源B02/B04/B08正式准入已0，当前剩B09成功实证及未参与者独审**；a8及更旧报告保持原source/hash，不拼接旧conference成功。R7仍仅cc720及原限定R6-01，不扩张到alias/语义修复/参考/账务增量。父R5/E01/N01及T07/T08/T09/T10不自闭，B09继续review/blocked/needs_evidence、allCurrentRequiredPassed=false。

本阶段无业务代码、公共测试、mapping、schema/golden、提示/Harness3、SDK/依赖、D1/D3预算或期限改动。§49同字节2767/2767、86文件、包/13解析/九叶2893重叠/2439比较/275唯一精确继承，未重跑；原九叶当时四post2保原报告，当前三项新准入另列，不把新实证叠加公共unique。此次仅六个不在275声明集的元数据及私有证据/路由，三声明入口不改。历史SDK/OS/IPC/EPERM/资源/429原因仍不重写；ADR003→002和B13/发行边界不变。

证据根：`artifacts/B09/B09-FIX-1/20261114T234754Z-accounting-current-real-preparation`；原始19项绑定、actual-four-evidence-summary、case-outcome-and-phase-observations、usage-known-subtotals-and-unknown-repair、current-external-evidence、当前自有库只读旁证与Four-real-validation-handoff分别留存。最终有界封存结果见该根seal-validation，不把准备控制82项或开窗前单遍9737说成最终双遍封存。

**下一步须用户决定如何离线处置当前条件/数字拒绝和case共享请求分配；不自动升4请求/8请求/2048输出或放宽Host/golden、不追加收费重试、切模型、Agent、Git写、Gate或后轮。** 当前缺陷与旧Letter失败不同：本批尚未到Letter，不能称已解决或重新复现其原唯一原因。


## 51. 用户行政关闭与FIX-2移交（2026-11-15）

已核验§50最新结果及R8开放项，处置为closed / terminated_without_acceptance；不是T10验收完成、passed或独立关闭。T07–T10停止并转交，T00–T06历史完成范围不扩大。完整范围、证据、X01–X08与权限见[关闭审核](../reviews/B09-FIX-1-closeout.md)。后续只在[FIX-2](B09-FIX-2.md)推进，当前本轮不再启动实现或真实测试。
