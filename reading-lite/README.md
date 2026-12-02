# Reading Lite：一篇 PDF 的离线阅读样机

> **PDF-of-View 活动流程：** [前后端两阶段与人工门禁](harness/FLOW.md)，从 `/pov-start` 开始。旧计划/早期 L1–L3 仅供复用与样本背景；活动轮次、权限、命令顺序以 FLOW 为准。

**在这台 Windows 开发机上，双击 [`start.cmd`](start.cmd)。** 打开的是原生 WinForms 应用，不是网页或旧 Host。当前[测试库](dist/demo-win-x64/reading-lite-test-library/)已留有一篇文章、一张卡、一次追问。想从空库开始：将[实测 ZIP](dist/demo-win-x64/ReadingLite-win-x64.zip)解压到一个**新的可写本地目录**，运行其中 `ReadingLite/ReadingLite.exe`；不用删除现有库。构建产物与测试库位于 Git 忽略的 `dist/`，不是已发布的软件。

## 按这条路径操作

1. **导入演示 PDF**：程序读取自造的 *Synthetic Conference Review*。自行「选择 PDF…」也可以验证本地解析。相同字节再次导入仍指向原版本；不同字节保留为独立版本/历史项，不猜它是否属于同一论文。
2. 选「全部可提取文本」或单个 PDF 页，点 **生成阅读卡**。本版提供商固定为 `reading-lite-offline`，模型标识 `fixture-v1`，没有外发开关。只有随包样本有固定答案；不会把示例结果安到其它论文上。
3. 选 `[e1]`，点 **定位选中引文**，或双击引文。中栏选中 PDF 第 1 页第 `b4` 块中的连续原句：*The reported benchmark duration was 2.0 s under Condition R.* 对照条件和单位，不是只显示一个页码。这里核对的是可定位文本，不是渲染页面截图；坐标质量和印刷页码不由 Pi 推测。
4. 输入「文中报告的时长和条件是什么？」并点 **发送本篇追问**。也可以不生成卡而直接提问。这里的答复是**固定示例**，不衡量自由问答质量。
5. 关闭窗口，重新打开：左侧历史、阅读卡、引文和问答可直接读回。再次生成必须另点按钮。书目可人工修改；缺失的发表日期、作者、第一署名机构显示待确认，不用导入日期或模型答案填充。

## 哪些是真的，哪些是替身

| 步骤 | 实测 | 模拟 / 限制 |
|---|---|---|
| 导入 | 读取 1,947 B PDF，经独立预检及受限 PDF.js worker 得到 1 页、7 个文本块；原 PDF SHA-256 不变。PDF、解析对象用不可变相对引用保存。 | 论文内容是仓库自造样本，不是真实研究。Win32 控件测试点击「导入演示 PDF」，没有自动操作文件选择对话框。 |
| 首卡 | 原样带入设计提示文件。真实 `@earendil-works/pi-ai` **1.4.0** `openai-completions` API 执行消息转换、请求构造、流式解码。请求中无 `tools`、`tool_choice: none`，每个用户动作至多一次请求，`maxRetries: 0`。程序校验 `reading-card/1` 后写 SQLite。 | `fetch` 是固定的内存传输，只返回样本 SSE，不访问地址；无真实推理、计费、鉴权或供应商连接。失败不发修复提示。 |
| 引文 | 从已保存轮次查本版 PDF 哈希、parse、块、PDF 页、偏移及解析器定位质量；外部 UI 驱动读**原生文本控件的选区**核对整句。 | 校验是字段、原文、数字/单位与同一引文的对照，不证明科学推断正确。 |
| 追问 | 用户显式触发；只组装当前版本和当前范围的块、同版本同范围已成功历史及问题。Pi 无工具处理；固定程序保存问题、答案、范围、模型、格式、状态。 | 仍用固定回答。跨文章隔离、延迟回复、并发点击另用可观察的本地适配器测试。 |
| 关闭重开 | 关闭第一个 EXE；第二个进程打开同一测试库，未发送即显示两轮记录；可再次定位并切换到已保存对话。 | 离线指无需供应商和网络服务；未修改系统网络配置，不等于裸机断网认证。 |

## 复用和数据边界

- `app/pdf.mjs` 只组合既有 `inspectPdf`、`runParserWorker`、`parseConfigHash/createParsePublication`。保留 worker 权限检查、PDF.js 资源哈希、块 ID、页级降级和对象哈希；未重写 PDF 解析或坐标算法。
- `app/store.mjs` 复用 `BlobStore`、安全相对路径、书目校验和 `metadataView`。原 `LibraryDatabase`/作业发布会带入旧 schema 和分析流程，故仅另做 **source/turn 存取接口**。一条不可变来源版本对应 PDF、解析对象和定位块；每个轮次有唯一 ID、版本及实际投递范围。最终状态和结果为一次 SQLite 原子更新；失败没有成功答案，取消后丢弃迟到数据。历史打开不启动 Pi。
- `ui/ReadingLite.cs` 通过私有 stdio 调固定 Host，不开服务端口。库固定为包目录旁的 `reading-lite-test-library/reading-lite.sqlite`；拒绝不属于样机的非空目录，检查数据库标识和版本，不打开旧库进行迁移。数据库和附件是本地明文，请使用测试材料。
- `app/reader.mjs` 只在用户发送时创建受限的 `pi-worker.cjs` 子进程；只许读该 bundle，不继承凭据环境。用 Pi API 模块而非默认会发现资源、可能自动重试的 coding-agent 会话。没有工具注册、工具执行器、shell、模型侧 SQL、DOI、W2 或云适配器；没有替换旧模块。单 PDF ≤12 MiB、≤160 页；输入过大明确拒绝而不是截断；输出预算起点 1,200 tokens，另有字节上限。这不是对真实模型窗口/价格的测量。
- 专注第一条闭环，未做粘贴材料、按章节精读、档案导出/恢复、OCR、外部文献检索、云同步或其它平台。真实模型测试另行确认论文范围、提供商/模型、时间窗及费用上限；现有授权不复用。

## BE1：本机 Host 按页读取

BE1 候选用新标签构建，`demo-win-x64` 保留为基线；`start.cmd` 不自动切包。私有 stdio 后端用 `import` 返回的 `version` 发下列请求（页码从 1 开始）：

- `{op:"open", version, includeBlocks:false}`：返回 `version`、`paper`、PDF `sha`、`parse`、页数和状态，不返回正文块。不传选项时保留薄壳的现有全部块读法。
- `{op:"page", version, page:1}`：返回同一版次和 SHA/parse、页号、页状态／几何及仅此页的块。`NO_SUCH_VERSION` 或 `INVALID_PAGE` 不回退到别的文章。只取页不重新解析 PDF；导入仍在有界 worker 中逐页抽取，库中保持原有块布局。
- `textQuality:"degraded"` 表示该片段含替换字符 `�`，或含缺乏可靠文本映射的 Unicode 私用区字形（包括与正常字符混排的块）。该块保留显示、位置降为页级、`quoteEligible:false`，不纳入单页或全篇证据，也不通过已存引用的定位校验。读取旧的 Lite 快照时同样检查，不改原 PDF 或已存版次。`clean` 只表示未触发此检查，不保证字符、版面或坐标完全正确。

Lite 新 profile 按页计 4,000 块 / 200,000 字符，单块 16,384 字符；仍受整份 PDF 的 12 MiB / 160 页和 worker 的 20 秒 / 4 MiB 响应等硬限额。文本显示与生成预算分开；超限报错，不把不完整的摘录称为完整导入。BE1 不改变原生窗口或提供商。

## BE2：本机书目和阅读历史

- `list` 随条目返回 `version`、`paper` 和完整 PDF `sha`。同名或同题名不是合并依据：不同字节是独立来源和历史，相同字节重导复用原版次。
- `edit(version, header)` 只更新该版书目（题名、发表时间、按原顺序输入的作者、第一署名机构）。空值是真实缺失；`open` 的 `bibliography` 显示缺失、日期精度和字段来源，原薄壳的 `header` 保留。生成、失败和重复导入不会写书目。
- `open` 的 `turns` 给出历史轮次的状态、范围和绑定。新轮次保存 PDF SHA/解析 ID；成功引文另保存实测页号和稳定块 ID。`refs`/`locate` 回查原版次，错误版本、范围之外、失配或降级块不能变成候补引文。失败或取消没有回答；重开把弃置的 pending 记为 interrupted，不调用生成。
- 保留 Lite SQLite v1 布局。追问只复用同版次、同范围、所记块仍可用的正常历史；卡片引文还需实际定位。新轮次将本次选用的历史 Turn ID 按顺序写入 `scope.binding.historyIds`，与实际交给生成适配器的历史取自同一次选择。缺失、失配或不在前序的依赖会阻断后续回放；本地待办轮次的选取记录不证明供应商收到请求。
- 旧问答没有依赖 ID 时，不补造来源。只在同版本、同页范围内所有可能采用的先前成功轮次均可复核，且现有计数与这个前序一致时复用；无计数的早期问答只兼容没有同范围成功前序的独立记录。计数不能单独证明用了哪条记录。无法确认来源的回答仍可查阅，不作为续问上下文；失配引文仍不列入 `refs`。

BE2 的离线同库复跑：`python reading-lite/harness/be2-check.py --zip <本地可信候选> --a <55页样本完整SHA> --b <9页样本完整SHA>`。加 `--replay-base <可信旧包>` 复跑两项直接反例；再指定 `--replay-via <可信 R2 包>` 则验证包含已存间接回答的连续升级链。包和输入见活动 BE2 记录。固定响应只作协议测试，不是论文解读。

## BE3：生成内核（离线验证）

- 包内默认仍是离线固定演示。私有 Host `capabilities` 返回 provider/model、`kind:"fixture"`、`tools:0`、`maxRequests:1` 和 `externalExchange:false`；只对演示 SHA 生成，不把示例答案用于其它 PDF。首卡与追问的历史保留实际路由标识。
- `app/pi-bridge.mjs` 提供供可信宿主组合的 `configuredPi({kind:"provider", provider:"openai", model:"gpt-…"}, exchange)`。固定为 Pi 的 OpenAI Chat Completions 路径，验证精准端点和零工具请求；缺可信交换时关闭，不回退成演示。`exchange` 是受信宿主的一次请求能力，必须拒绝重定向、不重试、遵循取消；本包没有绑定真实交换、凭据、系统存储或外发入口。等待后续单独授权与集成，不承诺当前可用真实供应商。离线测试使用注入的内存 SSE，不读取环境凭据，也不把所谓占位 key 交给可信交换。
- 可在私有 `send` 中传 `profile:{name,action,range,prompt,format}`。`range:"selected"` 不改选择，`range:"page"` 要求调用者已选单页；格式只能与动作匹配（`card` → `card_json`，`ask` → `markdown`）。提示附在用户数据，不改固定指令或来源；未知字段（包括 URL、工具或模型）拒绝。历史只记录 profile 的名称、范围和格式，不保存提示正文。现有窗口不提供新设置入口。
- 请求正文仍最多 28,000 UTF-8 字节，答案 16,384 字节／最多 1,200 输出 token 参数。隔离 worker 的成功返回帧最多 32 KiB；每次 SSE 响应从头至 EOF 合计最多 48 KiB，只有完整 `stop` / `[DONE]` 且尾部无异常才接受，HTTP 错误、截断、越界、取消都不重发。
- 首卡先从原块识别完整数量及位置。支持原样的符号、前导小数、指数、既有 SI 符号/复合单位和少量时间单位词形（`second(s)`、`millisecond(s)`、`microsecond(s)`、`nanosecond(s)`、`minute(s)`、`hour(s)`）。不换算；无法分类的后缀不是裸数，也不能切掉后再引用或断言。只含一个完整数量的原块可引用其字面值，用中性标签 `recorded value`，不声称指标或条件。
- 先核对原块的整句语气与从句关系，再验局部观测；备选、假设、疑问和无法在有限语法内确定的报告不能生成结果。数据行须从同一明确观测核对指标、主结果、已给条件与所用误差／对照；即使等值也须有各自的原文位置。数值条件保留关系、完整值和单位：`under 20 K` 不能简写成 `20 K`，而明确的 `at 20 K` 或 `under Condition R` 可用原样点值或条件名。英文 `weighed` 的 `recorded value` 只支持主语可直接核对的 `sample`／`specimen` 称重报告；不识别的抬头不能靠截短引文绕过。`fact`／`author_claim` 必须正向匹配单条已核报告或固定中性引述，裸数只证明原值。没识别到数词或单位不算证据。指标一般用原文标签，不作通用翻译。这不是通用的论文、表格或科学语义核查。
- 自由概括可作阅读说明；其中可检测而无法核实的量化陈述仍会拒绝。任何未核阅读说明都不能进入续问：允许定位有效原文，但不回放整卡，也不以同一 ID 把其子集当成旧答的依据。旧记录不改写；未核实的旧事实／数据仍可查看原记录标注，不激活引文，依赖它们的旧答不回放。

BE3 本机复跑：`python reading-lite/harness/be3-check.py --zip <本地可信候选> --a <55页样本完整SHA> --b <9页样本完整SHA>`。数值边界原例换成 `be3-quantity-check.py` 并加 `--control <四页控制件 C 的 SHA>`；观测角色和旧库过渡用 `python reading-lite/harness/be3-role-check.py --zip <本地可信候选> --older <BE3 初版 R2 ZIP> --control <六页控制件 D 的 SHA>`。`be3-evidence-check.py --zip <候选> --a <A> --b <B>` 加 `--d <D> --e <E> --older <BE3 fix2 ZIP>` 复验第三次退回，加 `--f <F> --older <BE3 fix3-r3 ZIP>` 复验第四次退回，加 `--g <G> --older <BE3 fix3-r3 ZIP>` 复验第五次退回的称重反例；加 `--h <H> --older <BE3 fix3-r3 ZIP>` 复验第六次退回的条件关系及实际旧库。材料参数均为完整 SHA，包及输入见 BE3 记录。固定响应只验证协议、证据校验和隔离，不代表已调用供应商或论文内容正确。

## BE4：本地导出与恢复到新库

私有 Host 支持 `archiveExport` 和 `archiveRestore`。导出是本机新目录中的版本化 `manifest.json` 加相对内容寻址对象，不复制活动 SQLite。恢复只创建新库，验证失败不改当前库；不会自动切换书库。详见 [归档 v1 契约](../docs/design/reading-lite/archive-v1.md)。归档为明文，不要把论文或历史交给不可信位置。仍无归档按键、云同步或外发功能。

实包复跑：`python reading-lite/harness/be4-check.py --zip <可信本机候选> --a <A 完整 SHA> --b <B 完整 SHA>`。两篇原文只使用本地临时库及即用即清的测试归档；对照包括同名书目、依赖及失败/中断历史、对象内容、引文完整性和拒绝损坏归档。`test/ArchivePipeSmoke.cs` 使用原 `HostPipe` 做无窗口 .NET 契约联调，仅处理包内自造演示。

## FE1：原生图书馆与原文

- 原生窗口对外名称为 **PDF-of-View**；`reading-lite` 和 `ReadingLite.exe` 仍是内部实现/文件名。真实「选择 PDF…」系统对话框可导入本地样本，历史列表按版本及 SHA 前缀区分文章；从演示或普通论文切到 55 页目标时，目标保持自己的零轮历史。关闭重开后可直接从列表选回，不要求再次选择 PDF。
- `textQuality:"degraded"` 或 `quoteEligible:false` 的块在原位置标为「局部文本异常：仅显示，不供精确引用」，状态区给出块数；正常文本及既有精确定位不变。标记不是 OCR 修复，也不恢复降级块的引用资格。
- 导入失败持续显示所选文件名、本机解析/导入阶段、原始原因及失败前当前文章；不清空或切换当前原文，不自动重试。状态区可换行，避免长错误被单行省略。
- FE1 外部 Win32 驱动操作实际 EXE、系统 `OpenFileDialog` 和列表，不在产品中加入测试模式。冻结 N=普通 9 页样本 `72431d…`、A=55 页目标 `aeff0c…`、L=超页负例 `69baf9…`，完整 SHA 见 FE1 begin/submit 记录。复现命令：
  `python reading-lite/harness/fe1-check.py --zip <本地可信候选ZIP> --normal <N完整SHA> --target <A完整SHA> --over-limit <L完整SHA>`。
  同一驱动按各包随附说明识别 BASE 的旧内部名称和 R2 的 PDF-of-View 名称，主窗存在与名称不符分开报错，R2 仍强制核对外部名称。驱动按 SHA 定位样本，使用独立临时库并自动清理；窗口关闭后再由同包 Host 只读打开同一临时库，把 N/A 正常块的页、块 ID 和完整正文与真实窗口直接比较，并以错块/空串作负对照。只输出块 ID、页号、身份、状态码和计数，不输出文件名或正文。仅演示使用固定离线卡，真实样本不生成、不调用模型、不外发。

## FE2：阅读工作流、取消与显式重试

- 「本轮发送范围」可选全部可提取文本或单个 PDF 页。单页生成在历史中标为「节选：PDF 第 n 页」；中文阅读卡不是裸 JSON，引文按钮/双击仍高亮原块原句，同篇追问只使用该篇该范围的可核历史。
- 取消后状态明确「已取消本轮」，失败/取消会显示「再试一次（新轮次）」。按钮保留原文章和动作，但采用点击时**当前可见范围和问题**，不会无提示恢复旧的更宽范围。只有用户点击才创建新 turn ID；取消后的首次主动重试立即有效，明确取消当前 Turn 时重置重试去重状态，使随后第一次主动重试不被误判为旧双击；无取消时，重试自身仍按 Windows 消息时间及当前意图在系统双击窗口内直接拒绝重复激活，稍后的单独点击仍可新建。成功或切换文章清除旧重试，不自动重发。
- 状态区分「未提取」（整篇无文本层、不启用 OCR）、「所选页无文本」（请换页/选其他可读范围，不否定其他页，重开历史保持同一页级说明）、「已有文本但无可靠证据」（当前范围有非空抽取块可展示，但全部不可精确引用，不恢复降级资格）、「节选不足」（范围/历史过大，请改选单页，未静默截断）及「演示边界」（固定回答不用于其它 PDF、未发送）。原始原因和失败/取消状态仍保留在历史中，不显示成答案。
- FE2 实窗复现：`python -B reading-lite/harness/fe2-check.py --zip <本地可信候选ZIP> --normal <N完整SHA> --target <A完整SHA>`。外部驱动操作实际 EXE、真实文件对话框、范围框、取消和重试按钮；产品没有测试模式。种子仅用生产 Store 在临时库为自造演示构造 6 条长历史，以触发真实范围上限；另用 pdf-lib 把自造 raster 页追加到演示临时副本，形成页 1 有文本、页 2 无文本的混合件，并按固定字节构造一页全降级但可展示的合成件。点读须选页后主动生成并核对对应卡/引文，混合件错页不得复用成功卡；全降级件不得误称没有文本层。
- 独立新库的双击反例：`python -B reading-lite/harness/fe2-double-check.py --zip <本地可信候选ZIP>`。驱动向本进程实际重试按钮发送两次 `BM_CLICK`，分别记录两次真实投递时刻，只有首轮已重新启用且投递间隔小于系统 500 ms 阈值才继续；随后受控延迟第二击处理，以区分投递时窗与异步完成时间。退回包初次+单击+双击为 4 个不同失败 Turn，修复后为 3 个。该按钮层路径不要求全局鼠标处于特定位置。
- N 只验证本地固定演示拒答，A 只读原文/范围；没有真实供应商调用或非演示答案。重开前后核轮次、对话和 Host 状态，无后台新增。输出仅含 SHA、状态码和计数，不含样本文件名或正文。

## FE3：设置、用户数据与声明式 Skill

- 主窗口持续显示「发送前核对」：当前范围、Skill、fixture-v1 本机固定演示/零外发、图像/曲线/公式排版/印刷页码不可见，以及短文章 SHA 前缀；不把长题名放在关键字段前。提示随范围/Skill 改变并可换行；发送仍由用户显式点击，不自动请求。
- 「设置 / 数据…」明示固定供应商和明文测试库，不含凭据入口。固定 Skill 只有无附加、单页重点卡（card/page/card_json）和同篇简要追问（ask/selected/markdown）；只允许有界声明文本，动作不符或全范围使用单页卡时在创建 Turn 前阻止，不开放 JS、URL、工具或 provider/model。仅显式保存才应用选择，且仅本窗口生效；导出/恢复不兼任保存，也不清除当前失败轮的重试。
- 人工书目弹窗可修改题名、发表时间、有序作者和第一署名机构；生成、导出与恢复不覆盖人工字段。
- 显式导出要求本机未存在目录，界面提示归档含明文 PDF、解析文本、书目、问题和答案。恢复要求已有归档及已存在父目录，只由 Host 创建新库；随后壳按随包 `program-files.json` 的相对路径和 SHA-256 逐项验证并只复制清单内程序文件及清单本身，启动其中的新 EXE。运行目录中另存的其它归档或用户内容绝不随程序复制。原窗/原库不切换、不覆盖，活动 SQLite 不被复制。恢复成功但程序复制或启动失败会分阶段提示。
- FE3 实窗复现：`python -B reading-lite/harness/fe3-check.py --zip <本地可信候选ZIP> --normal <N完整SHA> --target <A完整SHA>`。驱动操作原 EXE、设置/书目弹窗和恢复产生的新 EXE，核对 Skill profile、人工字段、4 来源/快照甲 4 轮/8 对象（其中演示为 2 轮）、重复导出拒绝、原库与恢复库身份及历史。N/A 只读，不调用真实模型；归档和恢复目录均在自有临时根并自动清理。

## 实际包体（Windows x64 开发机）

| 口径 | 字节 |
|---|---:|
| 可解压运行的 ZIP | **37,495,959** |
| 解包后应用、专用依赖、notice 及随包样本（逻辑文件字节合计） | **100,250,402** |
| 其中 `runtime/node.exe`（不含其许可证） | 93,922,624 |
| PDF.js / pdf-lib（对应两个包目录） | 4,915,903 / 532,317 |
| Pi 单供应商 worker bundle / 原生 UI EXE | 321,646 / 37,888 |
| 运行后测试库，另计、不在 ZIP 内 | **40,668**：SQLite 32,768 + 标记 28 + PDF 1,947 + 解析对象 5,925 |

十进制约 **37.50 MB 下载 / 100.25 MB 解包**。30 MB 不是门槛；首选随包 Node，免用户另装 Pi/Node/npm，无首次运行下载。系统前置是 Windows x64 及系统 .NET Framework 4.x / WinForms，本机已具备，没有本次新增前置字节；不把运行时列作缓存。未验证复用用户全局 Pi 的方案，也未把它计为“零体积替代品”。[完整分项](dist/demo-win-x64/sizes.json)。实测 ZIP SHA-256：`6a536f848002c6e387294064e09cd89a370a76e6e48f00ae9694432d8399d018`。

## 离线复现

环境：Windows `10.0.26200` x64，已有锁定依赖、已核验的 Node `24.22.2`、系统 .NET Framework 编译器（仅构建用）。无安装、无生命周期脚本，不调用根项目构建。PowerShell 从仓库根执行；`demo-win-x64` 已有交付包，复建用**新标签**，脚本不覆写：

```powershell
$n = (Resolve-Path 'artifacts/B02/windows-x64/20261102T102807Z-continue/runtime-cache/node-v24.22.2-win-x64/node.exe').Path
& $n reading-lite/build.mjs my-sample
$env:LITE_BUILD = 'my-sample'
& $n --test --test-reporter=tap reading-lite/test/card.test.mjs reading-lite/test/pi.test.mjs reading-lite/test/library.test.mjs
& $n reading-lite/test/windows-smoke.mjs my-sample
# 可选：也在新构建目录留下可读回的测试库（已有库会拒绝，不清空）
& $n reading-lite/test/windows-smoke.mjs my-sample --stage
```

- 本次 `build.mjs demo-win-x64` 退出 0，新增 JavaScript 文件的 Prettier 检查通过。构建输入为显式列出的复用 TS、精确 PDF 资源、书目/解析 schema、现有 npm 依赖和 `reading-lite` 源。没有启动全 Host 或重建旧 `dist`。
- 业务 RED：仅 `JSON.parse` 的候选边界在 14 项中错误接受 12 种坏返回（退出 1）。最终样机测试 **25/25，0 skip，退出 0**：16 项首卡协议、4 项真实 Pi API + 内存传输、5 项含真实本地存储/解析的集成测试。覆盖跨篇和选页隔离、人工书目读回、去重、错误/取消/重复 ID/显式再试、无文本/超限以及供应商 503、截断和工具回复不重发。
- `windows-smoke.mjs demo-win-x64` 退出 0。从最终 ZIP 解压到仓库外的中文空格临时目录，`PATH` 无 Node，外部 Win32 驱动操作实际 EXE（进程 `49432 → 71544`）。在仓库样机目录又跑同一组控件操作（`73328 → 72608`），故可直接打开预留的两轮历史。不是人工鼠标评测，也不声称测试了干净 Windows、macOS、Debian、真实模型效果、分发许可或发布。
- 验证只针对新样机，没有运行 `/pov-fix`、旧轮次或 Gate，没有改其状态/验收/历史工件；不是 B09 的新结论。

自有代码 MIT，Copyright (c) 2026 quallucan。依赖的许可证单列于实包 `notices/`、包内各自 license 及 `runtime/LICENSE`。
