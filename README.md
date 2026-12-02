# PDF of View

**V1 RC1 已拒绝验收，本轮开发不通过，现已封存。** 用户论文能导入，但成品没有为非演示论文生成阅读卡和追问的真实调用路径。

交接入口：[用户原始说明](封存交付/RC1-拒绝验收与封存说明.md) · [仅供留存的原始构建](封存交付/ReadingLite-win-x64.zip)。下文是拒收前的工程历史，不是活动计划、启动指令或授权。

> 2026-11-12 R6整改：独立R6在7a08入场目标限定关闭R5公开schema问题，接受当前清理/IPC恢复证据，但新增P2 **B09-FIX-1-R6-01**：公开connection.test未把持久Job绝对截止传入模型链。本轮采纳，仅在原handler向connectionTest options透传`deadlineAtMs: e.deadlineAtMs`；连接Job仍45秒或更短host cap，相对模型grant最高300000不变，既有broker/worker同步派发前及结果/事务检查继续取最早截止、等号拒绝。不是提高限额或增加回调/工具/重试。
>
> 新公开72项用实际JSONL/registry/Job/ModelService、自有SQLite及memory假Key覆盖45秒/12秒、截止前1ms/等号/后1ms、借Key/boot/携Key run、两协议真实锁定SDK的首次和工具后续fake-fetch、取消/首错；只控制Date.now，不推进或放宽原生计时器/15秒测试期限。两类续轮夹具准备错误原件及更正保留，不充业务RED；合法夹具在入场生产字节72/18/54真实RED，同一一行修复后72/72。当前完整/新包/兼容/解析/正式叶与新源指纹按[修复轮§28](docs/harness/rounds/B09-FIX-1.md)/status实际记录，旧7a08的2362/1126不能覆盖新源，修复须新独审。历史EPERM/SDK/OS/锁持有者原因仍未知；真实权限全部关闭，四外证/完整两case与T09仍缺，保持review/blocked，不自动Agent/Git/Gate/后轮/发行，ADR003→002不变。


> 2026-11-11清理整改：在R5公开IPC修复305a之后，当前原runtime-smoke清理EPERM已做有界定位和仅测试夹具最小候选：返回单次可等待的fs.promises.rm，显式maxRetries0，错误与原hook15秒保留；不改产品监督器/SDK/预算或加sleep。6项清理契约RED1过5失败→新6+原36共42/42；原36业务/回收断言不删。原同步受管序列可复现EPERM，异步控制成功且无chmod/unlink错误回退；但ProcessWrap1也能同步成功，未证明全部历史OS/锁持有者原因。完整/新包/声明及新源独审以修复轮§27/status为准，旧305a/8938不冒当前通过，真实权限仍关闭。

> 2026-11-11 R5整改：独立R5在8938目标指出唯一P2 B09-FIX-1-R5-01（公开IPC旧预算门禁），本轮采纳；仅将commands/envelope两份schema同步至已批准D3字段/上限，保留严格校验、IPC1与连接Job原期限。42/19/23真实入口RED后，当前公共契约及实际JSONL/自有库/受控worker46/46；完整新源/包/声明与最终指纹以修复轮§26/status为准，旧2310/1038不覆盖新源。修复待独立复审、真实权限仍全部关闭，整轮review/blocked。 详[本轮](docs/harness/rounds/B09-FIX-1.md)。

> 2026-11-11当前D3：用户明确“实施D3”，批准分层预算/完整usage结算、分析8/4096/262144/32工具/45秒默认及32/8192/2097152/64工具/5分钟最高、请求体256KiB；详[ADR012](docs/adr/012-configurable-analysis-budgets.md)。只作离线实现/验证，旧真实权限全关闭；新源待当前完整验证与独审，B09仍review/blocked。下文旧上限及“当前/待确认”按原时点保留。


> 2026-11-11时间政策更新：用户已确认条件性45秒联动及一次新复测，整次60秒/其他限额不变；旧15秒陈述按历史范围保留。是否实际执行、是否保留45秒及当前独审/验收状态以[修复轮§23](docs/harness/rounds/B09-FIX-1.md)/status为准，不由本文预判。

基于 Flutter 与内置 Pi Coding Agent 的本地优先科研论文分析桌面软件，目标支持 Windows、macOS、Debian。

## 当前状态

**B09-FIX-1§18时点历史：用户“处理吧”授权离线处理数字契约与引用顺序问题，未授权新真实调用。** 原§17的两次实测均失败、全部parent/subgrant及余量关闭、Key保留；具体原拒绝数值/条件/引用未恢复，离线顺序复现不证明现场因果。新候选改为在已经提交的同block引用中寻找一条完整支持rawText、单位和条件的引用，绝不拼接不同引用、搜索未引用全文或放宽原数字跨度/归一值/完整单位/精确条件规则；多个不完整引用仍拒绝。只向候选schema私有description补原数字语法/null/同引文契约，保持全部既有状态/分类说明；新增说明总量仍受公开≤1536字节wire守卫，不扩大上下文。持久化schema/SQL/IPC1及Harness3的提示/manifest原字节不变，实际候选schema摘要已有cache绑定，新说明必须与ac1旧cache隔离，历史结果继续可读。

另增独立`candidate-numeric-diagnostics.json`，只记录固定规则、分区、零基claim/number索引和有界计数/截断，不留原值/引用/IDs/正文/Key/路径。其scope为`candidate-numeric-consistency-only`，与原`representation-only`旁证分开，均不是完整宿主验证/账务/科学结论；新观察仅对候选内数字与引用的一致性，不认证引用真实性、文档绑定或scope，零issue不等于接纳。沿原proxy/getter/深度/节点/24576序列化前界限及最多64issue；原collector活动检查/receipt/首错与finally顺序保留，无模型反馈或重试。D1/2048输出/SDK15秒/PDF5秒/SDK1.4.0/依赖/预算不改。公开RED与最小修复后的当前完整、新Windows包、兼容、解析和九叶结果以[修复轮§18](docs/harness/rounds/B09-FIX-1.md)/[父轮§44](docs/harness/rounds/B09.md)/status为准，旧2061/789和已审旧源不冒充新源通过。代码及当前证据仍须未参与实现会话独审、完整两case另需新直接授权，B09继续review/blocked，不自闭父R5/E01或批准Gate；无system Key/probe/delete、真实provider、Agent/模型切换/Git写/后轮/发行权限。ADR003→002及B13边界不变。

**B09-FIX-1§15时点历史：用户已授权修复D2候选规则说明/诊断缺口，旧真实失败与全部关闭授权保留。** §14已确认状态/内容与精确归一化规则，原始提交未恢复；本次不据合成例猜现场错误值，也不放宽宿主校验或金标准。仅在候选工具schema的副本添加说明（持久化两份schema原字节不变），直接从既有归一化表生成规则，说明reported不是科学核实、D0声明不要求已验证URL、unknown须null文本/空numbers，以及保留rawValue原文。受审计提示/清单升级为内部资源身份Harness3，host/包仍精确版本及hash门禁；缓存加入实际带说明候选schema摘要，不以namespace盐化或删除旧run，旧Harness2结果仍可读取。新增诊断只报固定规则/分区或维度/有界零基索引、计数与截断，不含正文、字段值、IDs、路径、URL或原错误；拒绝getter/proxy等并在整体序列化前守原24576候选字节界。显式collector在返回后/原finally保存candidate-diagnostics.json，null表示未到可观察返回而非零错误；它不是完整宿主校验/账务收据，不加运行时外部sink或重试。原IPC1/结果schema/SQL/SDK1.4.0/依赖、D1、2048输出、SDK15秒/PDF5秒、预算及取消/首错优先级保持。新规则模块列入必需构建输出，新公共用例入B09及九叶来源；当前验证、指纹、包和新独审范围以修复轮§15/父轮§41/status实录为准，不沿e844旧1982/711/包/13或R3冒充新源通过。无新真实provider/系统凭据/Key脚本读取、Agent/模型切换/Git写/Gate/后轮/发行权限；修复仍是待独审与新两case真实证据的候选，B09继续review/blocked。 最新入口：[修复轮§15](docs/harness/rounds/B09-FIX-1.md)/[父轮§41](docs/harness/rounds/B09.md)。

以下总览保留各轮历史通过范围及§13真实失败当时的说明，当前修复增量以上述§15为准。

开发前设计已审核通过。00仅完成开工核对登记（含用户人工放行项）；B01已实现npm workspace、最小JSONL hello后台和可执行开发Harness，**已获R3在工程骨架/Harness及本次Windows/Debian开发控制证据范围审查通过**；轮次收束以status为准，不是完整产品或正式发布。B02已完成本轮真实系统凭据写/跨进程读/删除及Windows包组件验证；首次实测发现PowerShell启动缓存写入payload，已先RED后修复为专用临时profile并重新构建，当前源码172/172、完整性及ADR003开发准入通过（见B02§10）。R2已确认未变功能/三端代码与实际Windows证据，R3独立复核通过并关闭R2-E01，当前开发范围无剩余阻断；轮次与声明输入回归收束见status及B02§12，不把审查当发行兼容性或Gate批准。干净Windows兼容性已后置；B03已实现真实SQLite表/事务/单写协调、不可变对象/版本与迁移恢复点，原220/220为历史；R1迁移换行身份与异步导入逃逸两项P2已按RED整改，B03 R1阶段完整源码234/234、存储58/58通过，R2已在当前数据层/迁移开发范围独立通过并关闭两项P2；最终轮次与声明输入回归收束见status和B03§9，不等于新整包/发行或Gate批准，B04已获独立R5在当前导入开发范围审查通过、关闭I02，R4未变代码与当前真实元数据/持久化/正式准入证据均有有效复核；轮次及新声明输入收束见status/B04§17，不是Gate或完整产品通过。B04收束目标9df5c27b…/93/1610/55不变，既有475/官方Node同241精确继承，本次仅元数据/叶回归，无新代码/实测/权限。原4HTTP200/21236字节、保存及独立进程读回2/2等原件保留，网络窗口已关闭、不自动重用预算/提交/推进。B05已获独立R1在当前数字PDF解析开发范围审查通过，轮次与最终声明输入收束见status/B05§12；B04旧源证据不自动适用B05。B06已按用户明确指令实现元数据/历史/基础论文库，R2已独立关闭R1三项代码问题，R3已在当前元数据/历史/基础论文库开发范围独立通过并关闭E01；原SDK与全源854/854正向已核验，声明输入收束以B06§12/status为准，历史超时根因未定，具体证据以B06实录/status为准；B07已获独立R3在当前任务/IPC/恢复与CLI开发范围通过，R2-01关闭、原三项R2限定关闭保留，最终轮次/声明收束见B07§14/status；B08代码/单次实测获R3确认、恢复证据及风险处置获独立R4限定通过，最终声明收束见B08§16/status；B09分区分析保持review/blocked；历史Letter超512KiB原件保留，当前新实测为会议样本partial/标注比较失败。[B09-FIX-1](docs/harness/rounds/B09-FIX-1.md)的e844代码/测试基础设施及本地证据已获独立[R3](docs/harness/reviews/B09-FIX-1.md)限定接受，R2两P2关闭保留。本次新D2只运行一次真实live，首例会议综述partial且D0/三维分类比较失败，宿主记录ANALYSIS_SCHEMA_INVALID/ANALYSIS_CLASSIFICATION_INVALID，Letter未执行；最新见§13/status。完整收据3请求/20315tokens/配置估算USD0.005264136，已知用量不是账单；旧unknown不改。模型worker正常close0、partial/7AI revisions独立读回，不等于两case成功，也不证明旧Letter/SSE或历史SDK风险解决。授权及余量在首错后已关闭，Key保留、不重读或重试；下一步先离线分析已存失败，任何新实质修改和真实运行仍按TDD/回归/独审及新授权办理。本次只元数据及必要声明回归，源e844/238/1646/135+receipt136不变，原完整1982/单独711/新包/13按字节继承；不改[ADR011](docs/adr/011-bounded-sse-response-policy.md)政策、2048输出、SDK15s/PDF5s或依赖。当前整轮仍review/blocked/needs_evidence，T08未通过、T09及父R5/E01仍缺，failed报告只读准入INVALID2；无自动Git/Agent/Gate或发行权限。B10以后未实现、Gate未批准，没有Flutter界面或远端存储业务，不是全产品验收。

## 当前平台验收政策

用户2026-11-03批准[ADR003](docs/adr/003-development-vs-release-validation.md)：B02/B13/G-B可在预装Node的开发机验证真实随包后台；系统凭据实测和授权不变。干净Windows/未预装Node兼容性移至V01/V02，通过独立虚拟机及小范围分发取证，当前不要求Sandbox或Agent可用VM。

此前2026-11-02批准[ADR002](docs/adr/002-platform-validation-and-release-builds.md)：Windows原实测要求按ADR003分阶段执行；macOS/Debian本阶段完成代码与独立审查，真实功能验证延期，不再要求现在提供两端机器/凭据会话。三端功能代码范围不缩减；B02已完成当前到期实现/独审与Windows必测，其他轮次仍须逐轮取证，不因延期取消到期要求。

后续V01通过GitHub Actions构建三端Release产物，记录commit、架构及哈希；现有CI仅源码检查，Release workflow尚未实现。经授权push默认分支或手动触发后运行，本地commit不触发远端构建。构建成功不是功能已验证，另两端标未实测预览；GitHub Release上传、签名及付费另按授权处理。

## AI 开发入口

1. [AGENTS.md](AGENTS.md)：项目规则、当前结构、模型分工与安全边界。
2. [技术设计](docs/design/technical-design-v0.1.md)：已批准的产品与架构基线。
3. [Harness 实现计划](docs/plans/v0.1-harness-plan.md)：22轮任务及验收门槛。
4. [Orca + Pi 使用指南](docs/harness/orca-prompts.md)：在 Orca 选择 Pi Coding Agent，从00轮开始；支持模板加载时使用 `/pov-start`，否则按指南显式读取模板。
   - [.pi/prompts/](.pi/prompts/)：7个原生Markdown模板，含逐轮实现、独立审查、修复、Gate检查及交接续跑。
5. [当前状态](docs/harness/status.json)、[开工输入](docs/harness/inputs.md)、[项目知识](docs/harness/project-memory.md)。

开发执行引擎为Orca中的Pi Coding Agent。先后端（ChatGPT订阅 GPT-6.1 Sol / GPT-6 Astra），后前端（Kimi订阅 Kimi 3.1 Pro）；G-B批准前不开发Flutter产品界面。开发模型与成品运行时模型凭据分开管理。

## 开发命令（控制端）

从仓库根运行；历史控制端Node `v24.13.0`、npm `11.6.2`。B05复杂SQLite/Vitest路径在旧Node有已保留原生退出，当前产品验证显式使用已核验随包Node24.22.2，不把旧开发路径说成已修复。依赖固定在锁文件，默认不执行依赖生命周期脚本，不修改认证配置。

```text
npm ci --ignore-scripts --no-fund --no-audit
npm run verify:round -- B01
npm run verify:round -- B03
npm run verify:round -- B04
npm run verify:round -- B05
npm run verify:round -- B06
npm run build:repro
```

`verify:round B01`先构建、类型检查、格式及有限秘密扫描、重复构建，再执行两份确切测试；零测试、缺文件、跳过必测、失败命令或源码漂移都会失败。`npm test`是同一验证入口。原始日志与结构化证据写入被忽略的`artifacts/`，不会自动改变轮次或Gate状态。

单轮Harness证据采用schemaVersion2：失败/跳过仍保留完整且核对一致的计数；无有效报告时`counts=null`、`countsAvailable=false`并说明原因，不把未知写成0。有效报告的真实0条也不能通过。超时使用SIGKILL回收直接子进程；回归有独立硬监督器；Debian12/Linux（WSL2控制容器）相关负例已实测并经R3复核，不外推macOS、原生桌面或任意进程树沙箱。详见[证据ADR](docs/adr/000-harness-verification-evidence.md)，产品IPC仍为协议1。

最小后台只处理协议1的`hello`，构建后可运行：

```text
node services/host/dist/main.js
```

向stdin发送一行UTF-8 JSON，stdout只输出JSONL响应；此为控制端骨架，不是无需Node的随包App：

```json
{"protocolVersion":"1","requestId":"req-example","type":"command","method":"hello","payload":{}}
```

消息上限64KiB，非法版本/JSON/字段明确拒绝；任务、取消恢复和完整IPC生命周期留后续轮次。B02已提供完整平台层/打包代码及无请求SDK会话：可信包路径/哈希、shell=false、显式空PATH、进程边界、系统凭据与显式内存模式、三平台启动器；R1整改将Windows改为inbox PowerShell/.NET Cred API并排除外部VC依赖，GNU gzip由Node解压、Linux仅凭据worker传会话，v2构建清单绑定源码/编译输入与输出、打包/验收拒绝陈旧dist。SDK只加载空白受控资源/工具配置，不发现用户项目或复用开发凭据；不是OS或任意恶意进程树沙箱。`npm run verify:round -- B02`在本地测试后仍须Windows验收报告，缺报告保留计数并返回blocked；`verify:backend`、`verify:frontend`、`verify:all`及`verify:gate`入口当前对未实现范围返回非零/blocked，不是假成功。

`.github/workflows/backend.yml`提供Windows/macOS源码控制端及固定摘要Debian12 x64容器的CI定义；本轮没有推送或运行远端CI。它们不是Release构建或原生验收证据；Windows随包/原生验收仍必需，macOS/Debian真实验收按ADR002延期。干净目标机不能为验收安装Node/npm；B02的真实打包/smoke入口已实现，Windows包内Node24.22.2/host/SDK/SQLite在中文空格路径且PATH无Node的控制环境运行通过，这段PATH无Node的结果属于此前R1版本，仅说明控制机可进行组件测试；旧包不能用于ADR003的新指纹准入。当前已重新构建，在宿主PATH可找到Node的control环境运行新包，实际仍使用包内Node；系统合成凭据已获授权并完成真实写/跨进程读/删除，后验完整性通过；只访问本次随机fixture，干净环境兼容性留V01/V02。实际包/凭据命令见[B02报告](docs/harness/rounds/B02.md)§10，R3限定开发范围审查通过及声明性收束见§12和[独立报告](docs/harness/reviews/B02.md)；三端代码审查不等于另外两端已运行。许可历史与当前锁图见[依赖登记](docs/licenses/dependency-audit.md)。有限秘密扫描也不等于完整安全审计。

## B03本地存储基础

`services/host/src/storage/`提供host拥有的领域事务与SQLite外键，流式staging校验、内容寻址/不覆盖发布和仅在对象成功后提交数据库引用；相同文件复用稳定ID，不同稿件保留版本，不覆盖笔记/人工元数据。数据库与对象引用只存规范化相对标识。SQLite协调锁在进程退出后由OS释放，不是恶意同用户程序的OS沙箱；未启用GC或备份服务。

迁移使用SQLite在线backup生成并核验旧版本恢复点，失败DDL回滚、不兼容schema拒绝。R1整改统一SQL执行/校验/随包字节为`utf8-lf-v1`，不修改既有历史checksum，真实DDL变化仍拒绝；同步领域事务内的异步导入在计数/源消费/staging前拒绝，不允许回滚后迟到提交。规则见[ADR004](docs/adr/004-migration-text-and-transaction-boundaries.md)（已获R2在B03当前开发范围确认，非新增用户产品/Gate批准）。Windows目录fsync不由Node支持，已fsync文件并采用原子不覆盖链接；不能宣称所有断电/文件系统均已验证。控制端与既有随包Node的真实数据库/中断测试分别留证，不把运行新代码的旧Node二进制说成已封装/验收新的整包。当前B02包只适用历史源指纹，B03不重复访问系统凭据。

运行`npm run verify:round -- B03`做确切文件集/构建/类型/格式/有限秘密检查与真实存储回归；它不自动批准轮次/Gate。新数据层契约、RED/GREEN和当前独审交接见[B03报告](docs/harness/rounds/B03.md)。

## B04导入基础（R5限定审查通过，轮次收束见status）

`services/host/src/import/`的DOI身份/提供方元数据、受保护下载/候选确认及受限PDF预检已经实现；独立R4代码整改与R5当前实测补证共同通过本次精确开发目标，I02关闭。不是全产品、任意输入/全部并发、完整PDF布局或桌面验收；规则见[ADR005](docs/adr/005-import-network-and-confirmation.md)。

已审实测为当前源两DOI、4HTTP200/21236字节、验证5.020秒/原生命令6.143秒；保存重开与另一个真实Node进程读回各2/2、H01准入0。官方Node来自核验旧包、加载当前模块，不是新完整后台包；仅元数据，未PDF/Unpaywall/模型。网络窗口关闭、余量不再自动使用，本次收束不重新联网/读库/回放或运行私有stub6。

B04收束时功能93/1610/55及代码/工具/测试/依赖保持；后续B05新源单独取证，不能重标旧报告。475源码、官方Node同241、旧回放/私有6及当前真实证据按未变字节继承，不说成新执行；新声明输入叶重跑与既有集合重叠。轮次范围、最终输入和封存见[B04§17](docs/harness/rounds/B04.md)及status，不相加为更多测试/文献。

`npm run verify:round -- B04`只读报告，不发公开请求；提供当前`POV_B04_LIVE_REPORT`可postCheck0，缺报告仍退出2，round状态不绕过它。脚本passed不是独审/Gate；本轮收束依据已经存在的R4/R5具体独立结论和齐备实测。原报告/失败/DTO/授权/mocks保留，不自动Agent、B05/UI、Gate申请批准或Git。

## B05解析基础（独立R1通过当前开发范围，收束见报告）

`services/parser-worker/`真实提取PDF.js文本项，`services/host/src/parsing/`校验请求绑定/结果并在host持久化。证据绑定PDF hash、文档版本、解析/配置版本、0-based页和原文；可见CropBox、UserUnit及固有旋转转换为左上归一化矩形。字体估计仅approximate，未知/歧义降page_only；不OCR、不解密、不做复杂表格重建或Flutter视觉验收。同结果复用稳定证据ID，不覆盖人工书目四字段、笔记、标签或选中版本；离线保存读取不重新解析/调用模型。见[ADR006](docs/adr/006-parsing-evidence-and-coordinates.md)、[B05记录](docs/harness/rounds/B05.md)。

固定PDF.js6.5.438只分发184个原字节JS/CMap/Foxit资源，保留Apache/Adobe BSD/Foxit BSD/内嵌core-js MIT四份notice；开发完整包的GPL Liberation字体、native canvas与渲染WASM/ICC/UI不进入后台载荷。Node权限/256MiB old-space不是OS沙箱或严格总RSS保证，13份自造PDF也不是50～60篇/300事实质量验收。

B05封存目标功能源df50a6d3…，完整源码736/736（475既有+261本轮、零跳过）；13份合法自造PDF实际比较得到11产物/31证据，另进程精确读回、超时/取消/外杀及7私有证据克隆守卫通过。新7635文件/134组件后台在中文/空格/&路径用包内Node实际hello、无请求SDK、4份PDF/另进程读回、取消/1ms超时与前后完整性核验通过；不是cmd/干净目标/App或其他原生平台验收。这些与源码用例重叠，不合计为更多测试或质量样本。独立R1已确认该精确开发目标；非阻断R1-N01入口旧句按建议仅修正文档，最终声明输入回归及封存见[B05§12](docs/harness/rounds/B05.md)/status，不新增源码用例或重跑上述实测。不是Gate、全产品或发行批准。

当前build和已核验Node24.22.2下，`node tools/b05-parse-check.mjs --output <新的自有证据目录>`生成结构化比较及实际独立Node读回/取消退出记录。设置进程级非秘密`POV_B05_PARSING_REPORT`指向其`report.json`后运行`npm run verify:round -- B05`；缺报告仍退出2，旧源/篡改/不完整拒绝，不自动联网/批准轮次。当前实际命令结果以B05报告为准，不能把新命令存在推断成所有验证已完成。macOS/Debian native延期、干净Windows/V01/V02及Gate规则不变。

## 首版目标

- PDF拖入、DOI元数据与合法公开全文获取尝试。
- 带证据的分区卡片、详情解析、D0/D1数据提取和人工修订。
- 历史回看卡片：标题、发表时间、作者、第一单位。
- 本地持久化，S3/WebDAV版本化备份恢复；不是双向同步。
- 三端同核心能力代码；Windows实测，macOS/Debian实现/审查并由Actions构建，未实测两端标预览。公开发布另行授权。

## 许可证

项目自有代码采用 [MIT](LICENSE)，第三方组件遵循各自许可证。现有版权声明保留为 `Copyright (c) 2026 quallucan`。


## B06论文库基础（独立R3当前开发范围通过，非Gate/完整产品）
服务位于 `services/host/src/library/`：history.list 按稳定Paper ID分页，paper.open仅更新最近打开并读取保存内容，不联网/调用模型/创建分析Job。完整四字段/日期精度/来源及作者—机构顺序保留；人工元数据追加记录与不可变修订事件，分类四维/原标签/来源冲突和人工覆盖分开。标签、收藏、阅读、软删除/恢复持久化，缺失文件仍可读元数据。

新增002增量迁移沿用在线一致恢复点与不兼容拒绝，不改001或Paper/产品IPC v1；实际IPC接线仍留B07。keyset游标绑定库/修订/查询，写入后明确HISTORY_CHANGED并要求重新分页；不是任意并发快照。搜索为标题/作者/DOI/标签字面子串，不解释SQL或通配符。

运行 `npm run verify:round -- B06`（开发控制端需按已知限制选择核验Node24.22.2）；真实SQLite、独立进程读回、10,000条领域fixture分页与相关回归的命令/计数/未跑项见[B06报告](docs/harness/rounds/B06.md)和[ADR007](docs/adr/007-library-metadata-and-history.md)。不借B05旧df50源/包或B04旧DOI实测覆盖新源，不重用网络预算；当前无新完整包、干净Windows、Flutter、macOS/Debian native、Gate或Release结论。


B06 R1整改：旧DOI仅在明确提交修改时规范校验；合法多标签按来源候选集合判断分歧。分类摘要最多1000来源值/200标签引用，显式计数与溢出，不删除原记录；完整引用由host内部classification.listCandidates有界分页读取。可选summary兼容读取旧卡片形状，不代表产品IPC已接线。R1修复/失败原件、R2限定代码结论保留于B06 §8/§9及ADR007；用户授权后新原SDK1/1与完整源码854/854零跳过见B06 §11，仍保留15秒且未改源码/依赖。新成功证据已获独立R3核验并关闭E01，结合R1/R2通过当前B06开发范围；历史超时根因未定，不声称缺陷已修复或任意冷启动稳定。三项R2代码关闭不重开，最终元数据/声明回归收束见B06§12/status，不是实现会话自批或Gate批准。

## B07任务、IPC与控制端CLI（独审前不算轮次通过）

协议1保留旧hello，已接线的导入/DOI人工确认/解析/历史/人工修订/组织状态与任务get/cancel通过JSONL命令使用。accepted只表示queued；CLI握手后保持连接，依据已持久job.get终态退出，partial/等待人工/失败/取消/中断均如实显示，不把host退出0当业务成功。恢复只标interrupted、不自动重放付费/未知任务。架构与安全界限见[ADR008](docs/adr/008-job-ipc-and-recovery.md)，本轮命令/原始证据/审查目标见[B07](docs/harness/rounds/B07.md)。

以下是控制端入口；数据库/工作进程路径须由既有核验Node24.22.2启动（其路径/哈希见B07），不是升级系统Node24.13、发行目标安装Node或新完整包。示例中的目录/JSON由调用者替换，按实际shell引号规则传递：

~~~text
npm run verify:round -- B07
node tools/backend-cli.mjs --library-root <自有测试库目录> hello {}
node tools/backend-cli.mjs --library-root <自有测试库目录> history.list {}
~~~

library.import需要显式源文件路径、实际sha256和客户端idempotencyKey；document.parse需要保存的DocumentVersion ID和新键，CLI实际贯通验证以本轮报告为准。只导入自有/获授权PDF，不在命令参数传任何凭据；未实现analysis/models/credentials/backup方法会拒绝而非stub成功。stdout仅JSONL，安全码/日志stderr；输出过大须缩小分页，不能把错误当空列表。不要求Flutter、干净VM或另两端实机，后两端原生延期不改代码/独审义务。不自动下一轮/Gate/Git或真实网络/模型/存储操作。

## B07 R1 修复与只读大记录传输（待独立复审）

独立R1三项P2全部采纳，当前目标97/97，完整当前回归/新证据以[B07§12](docs/harness/rounds/B07.md)/status为准，仍review而非passed。输出停滞增加独立5000ms截止，实际host异步fd1且fatal在受管清理/库关闭后结束自身；正常慢消费者/SDK15000ms/64KiB帧和1MiB队列不放宽。确认续行retryCount保留、重复动作不加计数。

paper.open的小响应dataMode=inline保留完整原形；大响应dataMode=referenced给基础选择/可内联卡片与paper/card/bibliographicRecords/metadataRevisions/documentVersions/latestJob六个精确引用。卡片本身过大时card=null但references.card可完整读取。沿用已实现控制端CLI：node tools/backend-cli.mjs --library-root <自有目录> paper.read <JSON>，JSON只含paperId、section、sha256、offset及可选maxBytes（1～24576）。返回data为有界JSON字节片base64，拼接后校验byteLength/SHA再UTF8/JSON解码；不是整PDF/base64文件接口，不允许任意路径/SQL。内容改变返回PAPER_CONTENT_CHANGED，须重新打开取引用，不混拼；读取不改变lastOpenedAt，无进程内缓存依赖，不隐删历史/作者/来源。新真实CLI执行和新源绑定见轮次记录，旧GREEN不重标。

## B07 R2 历史大卡片传输（历史，已获R3限定复核）

独立R2限定关闭原三项，R3已关闭history.list新增问题并在当前f9f72b1b…开发目标审查通过；原116/116、976/976及CLI/13证据在同源范围有效，最终声明收束见[B07§14](docs/harness/rounds/B07.md)/status。原97/957为旧源历史，不是Gate或发行批准。

history.list请求pageSize仍接受1～200，IPC实际传输页最多10项，通过transport.pageSizeLimit/effectivePageSize明确；沿nextCursor继续，原B06查询/过滤/排序/存储及游标格式不改。旧未完成IPC游标在实际页限改变时可失效，需重新列举，不改写/伪造旧游标。小页保留完整卡片；超限页的大卡片dataMode=referenced，summary明确四字段预览/作者总数/来源截断标志，cardReference给PaperId与完整JSON hash/长度。node tools/backend-cli.mjs --library-root <自有目录> history.read <JSON>仅接受paperId/sha256/offset/可选maxBytes（1～24576），返回原列表HistoryCard的base64 JSON片，拼接校验SHA再解码。此只读视图包括已列出的软删卡片，不开放附件/任意文件/SQL，paper.open/read仍要求先恢复；读取不更新lastOpenedAt，内容变化明确拒绝混拼。来源/长作者等均经引用完整可读，不静默删卡/字段，不称任意库规模恒定内存。

## B07 R3 当前范围收束

R3结论来自独立审查会话，非实现者自评。当前任务/IPC/恢复及大卡片发现/完整读取范围已审；本次仅元数据与受影响声明叶回归，不改变功能/测试/依赖，不另跑SDK原用例/full源码/独立CLI10+41检查器或13样本比较，叶内原有CLI/解析用例照常实际重跑。R3-N01事实为23篇合成文章中12大、11普通，页引用5+5+2；原私有报告largeRecords=13为保留的历史统计笔误，不改旧报告/封存，也不与13份PDF解析比较混算。有效独审+当前必测齐后才能由status记本轮passed；轮次不等Gate批准。新整包/干净目标及延期平台原生等未执行范围和后续授权边界见轮次报告，不自动B08/Flutter/Agent/Git/CI/Release。


## B08 模型连接与受限工具（R4开发范围限定通过，最终收束见§16）

B08当前实现/证据以[本轮报告](docs/harness/rounds/B08.md)、[ADR009](docs/adr/009-model-runtime-and-domain-tools.md)和status为准，不自行passed。真实SDK+本地受控OpenAI/Anthropic协议fixture不是供应商实测；未授权不读取用户Key/发请求。原SDK15秒隔离不放宽，另两端原生与干净发行目标按现行ADR延期，不取消代码/独审/到期安全要求。

- `npm run verify:round -- B08`执行确切离线用例/完整检查和只读当前真实报告准入；缺`POV_B08_PROVIDER_REPORT`返回2并保留已核计数，不自动联网。
- `node tools/backend-cli.mjs --library-root <自有库> --input-stdin credentials.set`从受控stdin读JSON，schema要求provider/mode/value，mode仅system或明确memory；**密钥不要写命令、仓库/论文/会话/日志或认证JSON文件**。argv JSON会被拒绝。
- `node tools/backend-cli.mjs --library-root <自有库> --batch-stdin`从stdin读最多16条method/payload数组，可在同一host显式内存配置→connection.test→remove；普通B07单命令仍支持。connection.test返回accepted后还要看持久job.get终态，不把流结束视作完成。
- 模型目录仅SDK内置声明，分页/不自动探测密钥和网络；当前适配两API族。provider/model/api/baseUrl必须用户明确，报价未知null，responseModel/responseId未报告null，不把alias当实际版本。工具只读当前授权数据，不暴露任意路径/SQL/网络。
- `node tools/b08-provider-check.mjs --authorization <私有安全元数据配置> --output <artifacts/B08内新目录> --confirm-live`只在另行授权后执行真实测试，配置限`.local/b08/`或`artifacts/B08/authorization/`，无默认端点/模型/Key。初始阶段未获真实权限，仅测试拒绝及准入；本次按单次用户授权已完成DeepSeek双协议真实文本/工具，详见最新节和inputs；硬上限仍不是后续自动授权。

没有新整包/原生App/质量集、真实服务/系统凭据/远端存储或发行批准；B09以后与各Gate仍等待用户另行安排。

### B08 R1有效窗整改历史交接（当时未通过整轮）

初始[R1](docs/harness/reviews/B08.md)与bf3c1fe4…/6081项封存一致，唯一P2全部采纳并按37新增用例RED整改。R1整改时d64c3833…/184源/1637编译/112输出+receipt113、目标167/167零跳过；完整与声明回归见[B08](docs/harness/rounds/B08.md)最新节。旧SDK3项15秒失败、整组240秒截断和分段原件保留，后续目标原三项已在原15秒通过，不冒称启动根因已修复。仅多用例整组命令watchdog按测量设600秒，不动原SDK15000ms/单测15000ms或live60秒/配额。

工具把授权UTC截止和全程预算较早值作为内部deadline，凭据借用前后/队列、启动/boot、工具与逐次fetch之前、完成/worker退出均重检并到期取消；API/模型不能用新增JSON字段扩大期限。live收据新case开始/结束及operationsEndedAt绑定实际模型/库管理已停止，而晚于它的endedAt只包括本地来源/哈希封存。准入拒绝越窗成功或乱序/预算超限；缺停止点时保守按endedAt，不拿hash当身份或权限认证。本文命令与之前相同，不授权运行真实供应商/Key探测。

实现review、整轮blocked：当前整改仍待独立R2，真实两API族端点/模型/安全Key/报价/内容/预算有效窗仍另授权；不在聊天或argv提供密钥，不复用Orca凭据/B04网络窗口。不自动下一轮、Git写入、Gate、VM/延期原生或Release。

### B08 R2凭据实际读取边界修正（历史交接，现已由R3关闭）

R2确认旧d64目标的broker外层检查不足：system store可能先等随机账户探针，再等目标entry factory，过期后才新读Key。新目标ec4a1e7564cd3ca22e59d9d0d48faa7963889f4e2131d164541cceb3f5dc6612已把内部读取signal/同步授权检查传到真实store，在各等待后和每次原生getPassword前复核；保留3000ms原生期限、原SDK15秒/相对预算、显式system/memory和命名空间，不放宽TLS/权限。取消不等于OS不可用/内存回退，其他仍活动的显式调用可有界接管取消的探针，不能重试过期请求或模型HTTP。35新增实际store+仅native factory注入用例已有真实RED及95/95目标GREEN，非真实系统Key或服务验收。

R2交接时用户报告Key已配置并授权后续测试，当时仍待准确provider和完整范围；本次已以非敏感设置目录记录唯一绑定并取得单次授权，不通过枚举/试读凭据或开发认证猜测。现有CLI/live命令不变；该历史交接时实现review/整轮blocked，后续R3已在当前ec4开发目标通过，轮次仍按本次声明收束记录；未来真实测试按各自授权与窗口执行，源码/声明/最终实录见[B08](docs/harness/rounds/B08.md)。不自动下一轮、Gate、Git、Agent或延期实机/Release。

### B08单次DeepSeek真实双协议结果

当前ec4a1e75…，DeepSeek的OpenAI与Anthropic兼容API共用用户指定的同一自建系统条目，不继承开发Pi/Orca认证，也不要求另一把Anthropic Key。2026-11-06T06:09:28.157Z～06:09:39.053Z完成注册live2/2（0skip），**4模型请求/2只读领域工具/5717tokens，按官方峰值外部配置估算0.001369488USD**，非账单保证；两case均settled/stop、workerExited、无持久会话/项目context/extensions。只读准入0，精确授权、首次10分钟纯校验过期与同一原30分钟内更短执行窗及正式声明回归见[B08§13](docs/harness/rounds/B08.md)。

Key只读并按用户要求保留，不删除/不重用此次预算。功能/依赖/测试/实际构建未改，原完整1258等精确继承，本次实际执行是live与只读准入及受影响声明叶，不把旧全源或mock说成新执行。**独立R3已关闭当前ec4的R1-01并接受实测I01，轮次最终收束见B08§14/status，不是本会话自批独审**；没有自动下一轮/Agent/模型切换/Git/Gate/Release。

### B08独立R3与最终收束边界

[R3](docs/harness/reviews/B08.md)已对精确ec4a1e75…/184源/1637编译/112输出+receipt113及当前证据审查通过，R1-01/I01关闭、R01条件满足，无新增重要阻断。原R1/R2历史完整保留，R3是原实现独立上下文续审，非新认证reviewer；不是重新跑了1258/full、SDK、13解析或真实供应商。

本次仅元数据/受影响声明回归，功能/测试/依赖/实际构建不改，原full1258/target95/platform145/原SDK15秒内1658.4179ms、13/CLI8及live2/4请求5717token按相同源和字节继承，叶内原用例实际重跑。当前全部必测和输入核验齐后才登记本轮开发范围passed，最终以[B08§14](docs/harness/rounds/B08.md)/status为准。已结束授权不重开，Key不读不删；不是新整包/干净Windows或macOS/Debian原生通过，不自动B09、Flutter、Agent/model/Git/Gate/Release。

### B08 R3后回归阻断历史（当时未passed）

本次R3元数据收束两次B08叶均325总/322通过/3失败/0skip。首次为3项原SDK15秒启动超时；唯一一次复核为2项相同超时＋导入夹具result.paperId=null（provider-contract.test.ts:67，尚未启动解析服务）。原代码/测试/依赖/构建/时限不改，停止第三次重跑，其余5叶未执行，不把旧完整1258或旧38步GREEN当当前声明通过。R3对未变代码及原实测仍有效，原P2/I01独立关闭保留，但当前必测失败使B08继续**implementation=review、round=blocked**。

下一步是有界定位SDK启动与导入前置缺产物，再按实际修复做RED/回归；实质代码变化须新指纹及独审。只读旧live证据仍有效，本次无真实Key/模型请求。详见[B08§14](docs/harness/rounds/B08.md)；不自动下一轮/Git/Gate或放宽原SDK15000ms。

### B08继续复核历史（原R4待审交接）

按用户新指令先定位而非盲重跑：未改目录worker约1.44秒完成退出、真实本地导入335ms完成；私有观察的准确五文件325/325及之后原始配置/无观察器325/325通过，SDK/单测15秒、导入5秒、所有资源/预算限制不变。观察版/过滤诊断不算验收，code/SDK/环境未修改，不能据此宣称历史启动超时根因已修复或冷启动可靠。

当前将重新执行原Harness六声明叶并保留全部失败及正向原件，准备独立会话复审，最终结果见[B08§15](docs/harness/rounds/B08.md)/status；不把本次诊断或上次R3直接换成整轮passed。没有重用已结束DeepSeek权限、读取/删除Key或修改正式库，无自动Git/Agent/model/下一轮/Gate/Release。

### B08 R4接受与最终轮次边界

[R4](docs/harness/reviews/B08.md)已在精确ec4a1e75…开发目标接受两次失败之后的恢复执行证据，关闭B08-RESUMPTION-REVIEW，R3对R1-01/I01的限定结论保持；无新增需先整改的重要或到期阻断。这是原实现独立上下文续审，非实现自评，也不是新认证reviewer、全产品/新整包/发行或Gate批准。

本次仅同步7份元数据并按新声明输入实际回归，不改源码/测试/SDK/依赖/实际构建/15秒限制，不新增业务RED，不重跑或伪称新执行原full1258/standaloneSDK/13比较/CLI8/live2。最后必测与绑定齐备后才记录本轮开发范围passed，当前准确数/状态见[B08§16](docs/harness/rounds/B08.md)/status。**B08-R4-N01历史可靠性风险非阻断保留，根因未证明、未做产品修复，不保证冷启动或任意环境稳定**；未来必测再失败即恢复blocked，不依赖旧Green或加时放行。

真实DeepSeek预算已关闭、Key保留，本次不新增API/凭据/正式库/远端操作；不自动B09/Flutter/Agent/model/Git/Gates/Release，ADR003→ADR002到期安排保持。

## B09 分区分析与证据校验（R1三项已本地整改，待复审与真实证据）

实现metadata/background/methods/results/limitations/D0/D1，固定受审harness、按需详情/精确缓存、有限修复与累计预算、五维分类来源冲突，以及受控submit_analysis候选→宿主schema/证据/原文数值单位条件校验→SQLite/Job原子发布。未知/原文明示未报告/缺证和推断分开；不覆盖人工四字段、笔记、分类或human卡片，不用自报confidence冒正确率。当前精确结果及指纹见[B09](docs/harness/rounds/B09.md)/status与[ADR010](docs/adr/010-analysis-harness-and-validation.md)，不自批passed。

```text
npm run verify:round -- B09
node tools/generate-analysis-fixtures.mjs --check
```

叶子只读真实准入缺POV_B09_ANALYSIS_REPORT仍退出2，不主动启动SDK/Key/网络。两份MIT自造PDF/结构标注、真实SDK回环、Windows包内CLI与SQLite读回不是实际模型科学质量；真正证据支持到B13人工核验。包内附既有stdin安全tools/backend-cli.mjs与三份harness资源，Node来自包，不要求当前干净机安装工具。

B09已获本次单独授权并执行一次显式live；第一份PDF在本地导入检查超时（PDF_INSPECTION_TIMEOUT），未进入Key/模型调用，1条失败/0skip，0请求token费用。按首错停止，当前L01阻断；本次授权/余量已关闭，旧B08 DeepSeek预算也仍关闭，不从approved=true推新授权。仅获明确同源配置/系统条目只读/探针/内容外发和预算窗口后，才能运行`node tools/b09-analysis-check.mjs --authorization <安全元数据JSON> --output <新自有目录>`；不得把Key写在聊天、参数、环境或JSON。显式live只在独立配置登记，默认仍全排除，不零测试或mock充通过。

当前仅review/blocked，独立审查由用户新会话选择Astra；不自动B10/Flutter/Agent/model/Git/Gate/发行。Windows干净目标/签名/三端Actions资源及未原生运行的两端按ADR003→002，不把构建或hash当功能/身份/科学正确性/发布批准；历史N01根因未知仍保留。

本次失败已有测试库以只读独立Node确认import job failed/PDF_INSPECTION_TIMEOUT、Paper0/integrity ok；不是DeepSeek输出/Key失败，详细解析未开始，慢的底层原因未证明。源码/测试/依赖/构建仍2b2d…，仅7元数据；旧1421/775/Native/13不冒新跑，也不能掩盖本次必测失败，改变的三入口声明尚未重新回归。最新[B09§8](docs/harness/rounds/B09.md)/status与artifacts/B09/current-live-work.json；不自动重试、放宽限时或推进。

### 当前本地修复验证

已按失败先行补PDF预检阶段证据，保持5秒/128MiB/输出上限，改用同版本已随包pdf-lib单文件镜像降低模块I/O扇出；完整回归暴露的SDK启动问题，改为同锁定1.4已发布SDK预构建API分发，仍固定包路径/VERSION检查/无fallback，未运行RPC或改变领域权限/资源设置。无新依赖/第三方字节/原bootstrap或验收用例变更。

当前源2030623b…/223/1645/133+receipt134，相关94/94、完整1444/1444/58文件0skip，新7690文件/134组件Windows包内实际两PDF/双协议loopback4请求/CLI16方法、持久化/人工保护/缓存/独立读回和13比较通过；原失败1442/1437/5、旧真实导入超时、所有RED与受控模块延迟诊断保留，不用观察器/预热/加时制造GREEN，不把注入延迟当历史OS根因证明。

这是本地修复与待审候选，不是B09passed。新源真实DeepSeek评测仍需重新授权，旧Key/窗口/余额未重用，本次真实模型/system Key操作0；独审、当前声明收束见[B09§10](docs/harness/rounds/B09.md)/status，证据artifacts/B09/current-import-fix-work.json。不自动下一轮/Agent/model/Git/Gates/CI/Release。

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


### B09-FIX-1：获批SDK入口对齐（§20）

用户批准无请求bootstrap对齐产品现有的锁定SDK1.4.0官方发布bundle，并补受管首assert前的有界安全诊断。固定包相对路径/VERSION校验，无fallback/预热/依赖变更；不是新公共package export。明确调整原公共SDK根入口覆盖，旧路径15秒失败/未知OS原因保持，新的通过不得冒称旧路径已修复。

原native命令、SDK15秒/SIGKILL/空stdin/隔离与无工具/发现/请求/退出断言不变，原受管request10秒和所有边界断言保留。新增测试侧诊断仅固定phase/计数与净化失败，写自有artifacts前不暴露Key/正文/rawerror，写失败不放行。31新控制真实RED后相关96/96，完整/新包/当前声明与未完成独审/真实两case见[修复轮§20](docs/harness/rounds/B09-FIX-1.md)/status；旧2e043证据不自动覆盖新源。

这不是模型调用/系统Key授权，旧grant/余量关闭；不自动Agent、Git、Gate、下一轮或发行。ADR003→002/B13边界保持。


### B09-FIX-1 §23：45秒最小联动与唯一一次条件复测

用户2026-11-11明确要求“把超时时间提高到45秒，重试一次。若此次未超时，则将后续超时时限设为45秒”，并对会话/参数允许上限/分析case的最小联动回复“执行”。这是新的**条件性45秒试验与一次复测**，不是旧关窗grant或名义余量续用。模型会话默认及参数最高从15/30秒改为45秒；分析默认从40秒改为45秒，单模型grant从15秒改为至多45秒且仍取case剩余时间；collector单case从至多40秒改为至多45秒且仍受整次剩余时间约束。整次D2操作60秒、最多8请求/每响应2048输出/65536总token/配置估算USD0.10和最长30分钟新窗口不变，第二case可能先被整次期限截断。首错关闭全部权限与余量，不自动再试。

45秒仍从原runtime/session准备前计时，不移动计时起点、不重置修复attempt的case截止。取消、较早的绝对截止及等号拒绝、派发前复查、first-error、有限清理与原父watchdog公式（15000 + 该次模型限额）保持。较短显式请求期限仍有效。**无请求SDK native原15000ms/20秒wrapper、目录查询15000ms、受管10秒负例、PDF5000ms、系统凭据3000ms、live90秒wrapper均不随之抬高。** SDK1.4.0/bundle/VERSION/隔离、不发现资源/工具白名单、D1全部字节帧界、32768上下文、schema/SQL/候选真实性与数字规则、Harness3及依赖不改。只改运行截止，不改变已成功结果的内容契约，不为此盐化cache或删除旧Run。

先失败测试再最小实现/当前回归与新包，单次真实运行只用原注册collector、指定既有system条目只读/同namespace随机只读探针、原两MIT合成样本；不读Key脚本、不枚举/写/删Key。**只有实际模型会话已执行且此次没有相关超时，才满足保留后续45秒默认的条件；未执行或超时不能视作条件满足。** 非超时的候选/收据/比较失败仍是验收失败，不能由“未超时”改称passed。若需恢复，仅恢复本次候选增量并保留全部45秒原件，不做Git回滚或覆盖用户工作。

本次是用户定向的条件验证，不代表新源已获T07/T09独审，也不扩大原R4对a02f的代码接受；新期限代码与新证据仍交未参与实现的会话复审。历史13.798秒准备、旧SDK/OS原因未知和旧失败原件保留，不以加时或一次未超时证明根因修复/冷启动稳定。整轮/Gate保持按完整证据和独审另判，不自动Agent/切模型/Git/后轮/Flutter/发行；ADR003→002及B13不变。

实际RED/GREEN、当前指纹/包/声明、一次实测及条件保留结论统一见[修复轮§23](docs/harness/rounds/B09-FIX-1.md)/status；本文不预填执行成功。


### D3：后端按任务配置预算

已有`analysis.start.budget`可显式配置上述字段；默认45秒保留，长文可显式设置最高5分钟。费用上限由用户选，未填不自动设成USD1。配置在任务提交时冻结，不在运行中提额。示例仅是payload片段，不是执行/外发授权：

```json
{"budget":{"maxRequests":8,"maxOutputTokens":4096,"maxTotalTokens":262144,"maxToolCalls":32,"timeoutMs":45000,"maxAttempts":2},"force":true}
```

`force:true`仅在明确要重做旧缓存（可能partial）时选择；打开历史不收费。增加额度不等于全文覆盖，原截断/证据约束保持。全部参数、低层资源界和验证状态见[ADR012](docs/adr/012-configurable-analysis-budgets.md)及[B09-FIX-1§25](docs/harness/rounds/B09-FIX-1.md)。

### B09-FIX-1：分类细因旁证最小补强（2026-11-12，验证/独审边界见本轮）

用户明确开始实施§32方案。本次只在显式B09评测collector新增`candidate-classification-reasons.json`：固定enum/安全整数的raw字典命中类别、宿主期望/提交canonical、提交规范形类别和UTF-16 code units/UTF-8 bytes；不保存原raw/normalized字符串、完整candidate/正文/Key/路径。重用未改的宿主bounded inspector/normalizer/rule disclosure，输出词表只是诊断白名单、不是第二套规范化政策；每次至多4项、真实总数/截断、JSON至多4096bytes。无可检查候选是null/不可检查是unavailable+null计数，不伪0或成功收据。

调用在模型返回后的原active检查之后；新单独旁证写入异常被隔离、无重试/不await，不替换原结果或第一错误；不反馈模型。业务validator/分类表/提示词/Harness3/schema/IPC/存储/模型选择/预算/截止/工具白名单/财务收据不改，输入不修正。真实原标签对仍缺，这不是分类失败已修复；只为后续获授权取证增加细因。

新增公共失败先行/安全与collector控制纳入B09必测及所有已实施后台叶来源，原两份wrapper测试只补新依赖/额外文件预期，不删旧断言；具体真实RED/GREEN/当前验证与新来源见[B09-FIX-1](docs/harness/rounds/B09-FIX-1.md)/status。源声明变化后6fe三份实证保留原目标，不能改hash重标新源；任何新的适用实证/独审按新目标核验，未取得不passed。当前仅离线授权，无Key/probe/供应商调用、Git/Agent/Gate/后轮；所有旧收费窗口/余额仍关闭。

### B09-FIX-1：经明确批准的精确分类别名（2026-11-12，当前离线实现，待新源独审/实证）

用户对§37的唯一政策增量回复“实施吧”：只把`venueType`经原NFKC/trim/lowercase/ASCII空格短横线处理后的精确`conference_paper`键映为`conference`。不是恢复实测原标签或证明历史根因；不做子串、模糊、复数/前后缀或任意语义推断。原rawValue、其余30项映射、未知回退、其他维度、来源冲突/人工修订和证据绑定保持。旧针对该短语的负例按批准政策明确迁移，并以未批准的复数/其他未知控制继续保护拒绝。

共用字典同步Host、内联工具说明与非内容细因。天真加键的实际wire说明1567>1536已由公开测试（含两API的实际锁定SDK序列化）证明；仅无损精简三处说明至1536，不抬上限。保留reported非科学验证、元数据缺失不否定事实、D0非URL检测、not_reported须缺失声明引文、unknown/null、全部数字/原跨度/严格规范值语法和相等值、同block单条完整quote的单位/条件、raw原样、free-text及不得猜别名。实际candidateSchema摘要自然隔离旧缓存，不加盐、不删旧Run；持久化schema、IPC1、SQL、Harness3/prompts、预算、attempts和截止不改。

本次仅离线授权。真实模型/systemKey/probe/DOI/旧grant与余额均不续权；最新cc720真实失败和三份单项实证保原source/hash，不改旧report或九叶post2。新源须独立复核及按严格准入重新评估适用实证，当前仍review/blocked/needs_evidence。实际RED/GREEN、完整/包/声明验证及未满足项见[B09-FIX-1§38](docs/harness/rounds/B09-FIX-1.md)和status；不是真实同次双case/科学质量/平台发行或Gate通过，不自动Agent/Git/下一轮。

### B09-FIX-1：获批的一次有界语义修复（2026-11-13，仅离线实施）

用户2026-11-13对§40方案回复“进行实施”，只批准离线TDD/实现/回归：显式评测每case从1改为最多2次attempt，即至多一次宿主语义拒绝后的修复。沿用产品已存在的AnalysisOrchestrator/AnalysisBudget，不增加网络/工具错误的自动重试。只有完整settled且用量已知、费用cap存在时费用也已知、宿主拒绝并仍有共享余额时才可能再次调用；unknown用量、unsettled、工具/网络错误、取消、超时和耗尽仍停止。合法unknown可以被接受并保持partial，不新增completed-only门槛，不自动把非法not_reported改unknown，也不改原Host缺失声明/引文谓词、golden或提示词。

两attempt共享每case最多4、整次最多8请求，每响应2048输出、整次65536token/配置估算USD0.10、case16工具、case45秒/整次60秒和最早绝对截止；不续时或重置余额。SDK、父watchdog、PDF/凭据/测试期限与各次模型会话原D1字节/帧/工具参数界保持。允许两次会话不声称两会话合计仍只有一次会话的字节额度；次数由2硬封顶，原请求/token/tool/cost/time共享预算仍适用。maxAttempts沿原真实generation/cache身份处理，不盐化、不删除旧Run。

collector以受信递增1/2命名`cases/<case>/attempts/<n>/`，每次五份旁证仍用原exclusive wx保存，重置局部事件、三类候选观察、失败记录和phase序号起点；首批文件/全部原成功收据不覆盖、不合并两个worker的单调时间，不扩正文/candidate/Key捕获。case总phase捕获仍最多128，单origin仍64，截断在phase和失败旁证显式标记；关闭attempt后的迟到回调不再进入下一次。必需旁证写失败阻止该次成功继续，不能覆盖此前模型/活动性错误；原独立分类旁证写异常隔离保持。第三次在模型调用/文件写入前拒绝，原活动性检查优先。

本次不是新的真实API/system Key/probe/DOI授权。§39的57663源B02/B04/B08准入和B09失败原件保留；修改collector源后，严格路径A须对新源重新核对四项外证，不能贴旧hash或重开已关grant/余量。原候选/被拒引文未保存，仍不恢复唯一根因，不承诺真实模型修复必成功。新增公共测试和共享可信wrapper夹具纳入B09必测及九叶声明；三旧wrapper适配器迁到逐attempt路径并保旧行为断言。实际RED/GREEN、当前完整/包/声明结果见[B09-FIX-1§41](docs/harness/rounds/B09-FIX-1.md)和status，不以本文预填通过。独审须未参与实施/实测的会话；review/blocked/needs_evidence、ADR003→002/B13及Gate边界保持，不自动Agent/Git/后轮/Flutter/发行。


### B09-FIX-1：获批的显式条件参考表述（2026-11-14，离线实施）

用户在§46方案后明确“开始实施”，仅批准离线公共TDD/实现/验证。本次只扩展自造conference-review的人工参考：保留主condition `Condition R`，显式`conditionForms:["Condition R","under Condition R"]`；条件仍精确等于某个完整字串，rawText与unit继续逐字全等。缺省列表仍旧比较，Letter仍仅`after 2 h`；不删介词/标点、不trim/NFKC/大小写、substring或模型裁判，不把Host机械引文包含当科学等价。

这是golden接受契约的明确增量，不以“主值没改”冒称golden未变。数值参考及conditionForms侧仅plain/data descriptor快照、拒proxy/getter/稀疏/额外字段/非法原型，列表至多2、主值第一、不同非空白字符串、原schema Unicode字符界；比较先快照，后读结果，不改候选或保存条件。数据集升级`b09-synthetic-annotations-v2`，collector/正式准入保精确id、manifest/hash与两PDF门禁；两PDF按原生成器实际重写/检查且字节不变，原段落/主参考不变。旧v1报告、失败/unknown账/关闭grant保留，不能改hash重标。

原Host校验、提示/Harness3/工具schema/缓存/SQL/IPC1、SDK/依赖、预算/截止及只在Host语义拒绝后有界修复的机制均不改；annotation失配不触发第二请求。先公共失败再实现，首次测试默认forms数组共享的夹具错误单列保留；隔离夹具后生产入场字节133/71/62/0真实RED→最小实现133/133，都是离线/假模型，不是真实供应商或科学支持率。

新测试加入B09必测及九叶来源，另加两项版本拒绝控制和既有unitReport的dataset id政策迁移。两既有测试夹具将整份参考number直接spread入候选，新增参考字段被原Host正确拒绝；相关22个前置失败保留，只将夹具限定投影到原rawText/unit/condition，另显式断言conditionForms进入候选仍被拒绝，原业务断言/时限/门禁不删不放宽。当前完整/新包/正式叶/新来源与独审边界以[B09-FIX-1§47](docs/harness/rounds/B09-FIX-1.md)/status为准；旧97d00b的2640、三个实证和已审旧源不冒充新源通过。严格路径A须核对新source/dataset的四外证，新系统Key/probe/DOI/provider操作另需直接授权。本次0真实调用、旧权限/余额仍关，Key保留；不开Agent/切模型/Git/Gate/后轮/Flutter/发行，ADR003→002/B13保持。


### B09-FIX-1：失败修复的收据覆盖判定（2026-11-14，仅离线修复）

用户按本修复轮流程授权T01起离线处理。§48已证实Letter首Host条件拒绝后，唯一修复submit_analysis失败且没有完整receipt；旧collector只要已有收据非空就可清除uncertainAttempt，误把成功子集标成全量已知。本增量只要求同case每次实际wrapped调用均有返回收据，且全部settled、workerExited、usage和配置费用完整；否则沿原B09_EVAL_RECEIPT_REQUIRED/unknown路径，整账null，不补0、退款或恢复余额。次数仍最多2，不增加任何模型/网络重试。

在原active检查之后捕获返回的原收据，按原exclusive wx保存到`cases/<case>/attempts/<n>/model-receipt.json`，每attempt至多一份。它是返回收据快照，不单凭文件存在认证settled/完整财务或科学结论；无返回、截止前检查未通过时不造收据。原五旁证、首错、finally及可选分类保存异常隔离保持；新增收据写失败阻止该次成功继续，不覆盖此前错误。失败续次缺receipt时，先前已知收据仍可独立追溯，不合并worker时钟或捕获candidate/参数/正文/Key。

23项完整collector函数的可信AST控制（仅动态import和I/O/运行时/来源边界使用显式unit doubles）先有效23/3/20，再23/23；初次fixture export语法错单列，不充RED或真实SDK/凭据/账单。原wrapper夹具只增加新文件及完整首attempt保留预期；同源旧failfast首次15秒超时原件保留，唯一原配置无观察器复核28/28不证明历史根因修复。当前完整/新包/声明验证及新指纹以修复轮本次记录/status为准，不沿a8feaa旧2742或三份实证冒称新源通过。

Letter的原条件/工具参数未保存，不能据旁证恢复唯一原因；不改Host数字/引文条件、schema/golden、提示/Harness3、cache/SQL/IPC、SDK、D1/D3界或期限。本次无新真实Key/probe/供应商/DOI权限，旧窗口全部关闭。新源须按严格路径A核对四项适用外证并由未参与会话独审，仍review/blocked/needs_evidence；不自动Agent/Git/后轮/Gate/发行，ADR003→002/B13保持。
