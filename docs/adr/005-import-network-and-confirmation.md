# ADR005：B04 导入网络、候选全文与确认边界

- 日期：2026-11-03。
- 状态：B04实现约束，遵循已批准技术设计；R4代码及R5当前实测补证已在本轮导入开发范围独立通过，I02关闭；§7～11保留历史、§12登记限定收束，不是Gate/完整产品/发布批准。
- 来源：[B04 计划](../plans/v0.1-harness-plan.md)、[设计基线](../design/technical-design-v0.1.md)、[ADR002](002-platform-validation-and-release-builds.md)、[ADR003](003-development-vs-release-validation.md)、[ADR004](004-migration-text-and-transaction-boundaries.md)。
- 证据与当前阻塞：[B04 轮次](../harness/rounds/B04.md)。真实公开 DOI 请求须另获授权；本文不授予网络、联系邮箱或费用权限。

## 1. DOI 和独立元数据维度

DOI 仅做单次编码解码、前缀/解析器 URL 识别及规范化，不把任意 URL 当 DOI。注册机构识别后分别调用 Crossref/DataCite；返回 DOI 必须与请求一致。机构尚不支持、403/404/429、未知字段和全文不可得均有独立状态，不能把无全文当成论文无效。

保留作者顺序、作者与机构映射、来源及真实日期精度；不从导入时间或 PDF 创建时间推断发表时间。机构适配器没有可靠的文献全局第一署名单位顺序，因此第一单位为 `null`/待确认，不猜第一作者单位。多维标签作为独立原始标签保存。

重复DOI复用现有Paper。宿主查找与远程/本地比较共享纯normalizeDoi/sameDoi（小写前后NFC、规范键幂等，并保留合法前缀/解析器别名的原单次解码规则），身份派生不触发网络，也不改写人工原串/未知原值；未知文本不被当作已知DOI。当前从非null DOI行派生比较，返回全部等价匹配，歧义以AMBIGUOUS_PAPER_MATCH显式拒绝，不任意选择或合并。没有新增schema迁移/持久身份键或性能保证。新提供者书目仍可作为候选，不替换人工选中记录/分类。

## 2. DOI 下载信任域

`PublicHttpClient` 只接受无认证信息的 HTTP(S) URL、标准端口和公网地址；拒绝私网、回环、链路本地、保留/特殊地址、混合公私 DNS 结果和 HTTPS 降级。每跳重新验证目标与 DNS；实际连接固定到通过检查的地址，TLS 主机名仍是原始目标，证书校验显式为 `true`。不继承代理、cookie、Authorization 或跨域认证上下文，不绕过登录、付费墙、验证码或 TLS。

单次请求链的 DNS、传输和响应体共享截止时间。默认每链 15 秒、最多 5 跳，JSON 上限 2 MiB、PDF 上限 32 MiB；配置有硬上限。流式检查实际字节与声明长度，限制响应头，拒绝非预期内容编码、HTML 假 PDF、错误 MIME/文件头。高层每次最多尝试两个不同全文位置；没有自动无限重试。服务注入的 resolver/transport 仅是受信宿主代码和测试能力，不是给论文、模型或 IPC 调用者的任意网络开关。

Crossref/DataCite 仅保留明确 PDF 且带可识别公开许可的保守位置；Unpaywall 仅在显式联系邮箱配置后查询，不能提供伪造生产邮箱。位置和许可是外部来源的声明，不是本项目对版权或论文身份的保证。

DOI 网络策略不适用于用户明确配置的未来内网 S3/WebDAV 存储，也不能反过来授权内网 DOI 下载。

## 3. PDF 预检不是 B05

本轮精确锁定 `pdf-lib@1.17.1`，仅用于真实数字 PDF 的页数和少量 PDF 元数据预检。宿主将有字节上限的副本写到自有临时目录，以固定编译入口启动直接 Node 子进程；传入文件需哈希校验，默认 5 秒、1000 页、128 MiB V8 old-space 上限，输出也有上限。PDF JavaScript 动作不执行；加密/损坏 PDF 不以空白结果冒充成功。

这是进程故障/资源边界，不是 OS 沙箱或总进程内存保证；父进程异常终止、底层文件系统失联、PDF 依赖漏洞等不能由该机制普遍消除。没有文本、布局、证据块、坐标或渲染能力声明；这些仍属 B05 及后续。PDF 内的标题是未核实来源，不从文件名或构建时间补事实。

## 4. 对象先行、人工确认、事务后置

本地导入仅由宿主接受明确选定的绝对常规文件路径，拒绝叶symlink/非文件/超预算；本机路径不进可迁移DTO。相同PDF哈希复用稳定Paper/DocumentVersion，但早期duplicate和并发查重回收结果同样检查当前DOI冲突，不用旧hash掩盖错绑，返回实际持久目标身份/已选元数据。不同稿本可显式指定同一Paper，保留原版本/笔记/人工内容。

显式关联现有Paper时，校验视图指纹在任何异步blob操作前捕获，通过expectedPaperSnapshot带入最终SQLite事务。stage/commit/verify期间DOI变化/移除返回PAPER_DOI_CHANGED；同身份的书目/选择等前置条件变化返回METADATA_CHANGED_RECONFIRM，保留后来人工修改并仅允许新的显式本地导入，不自动重试或借download refresh改绑。未知PDF DOI/未知目标DOI也不绕开事务前置条件；新Paper尚未持久化则不捕获不存在目标的指纹。

公开下载只形成不可变隔离候选及 `partial` Job，不先建立成功 DocumentVersion 或选中全文。提供者 DOI 不一致或 PDF 元数据含明确的相冲突 DOI 时拒绝关联。没有冲突不等于证明身份正确：只有用户显式确认目标 DOI、候选 SHA-256 和稿本版本后，宿主才提交 DocumentVersion。`unknown` 稿本是真实未知状态，不伪造 published。

确认绑定选中元数据/文档指纹，最终SQLite事务再次校验。刷新仅可承认同一规范化DOI下的人工元数据变化，不能把候选重新绑定到已改变/移除DOI的Paper。下载/检查、对象提交和确认读取等异步边界后重新检查目标DOI；身份不符返回PAPER_DOI_CHANGED，不形成新成功文档/duplicate，也不继续尝试另一个下载位置。标题等同DOI人工修改仍可显式刷新后确认；refresh不联网、不确认、不覆盖人工修订，最终事务指纹继续保留。

`LibraryDatabase.importDocument`的可选书目、完成Job和首选版本选择与文档引用在同一短事务提交；入站保护在文件、网络与计数器副作用前拒绝同步事务中的异步导入，延续ADR004。若新Paper尚未提交而对象/事务失败，失败Job的paperId为null并保留原错误码；不能用不存在的Paper外键制造第二次失败并掩盖原原因，已入库目标仍保持关联。

`Job.checkpoint.pending.objectRef` 是待确认对象的持久引用。B11 备份/未来 GC 必须识别该引用并与任务/保护协调，不能把待确认对象当无引用垃圾。B04 不实现 GC、备份、自动删除或正式库恢复；中断留下的未引用对象不擅自清除。B07 负责更完整的任务调度、取消和恢复，不把本轮服务方法声称为其实现。

持久来源使用规范 DOI URL，不保存下载 URL 的查询 token、请求联系邮箱、绝对本机路径、认证头或 cookie。

## 5. 真实请求和证据准入

`npm run verify:round -- B04` 只运行离线测试及读取既有证据，不自动调用公开 DOI 服务。缺少 `POV_B04_LIVE_REPORT` 时，在完成测试后以退出 2/`ACCEPTANCE_EVIDENCE_REQUIRED` 阻塞；叶日志注明 `LIVE_DOI_EVIDENCE_REQUIRED`。

`tools/b04-public-check.mjs` 仅供后续得到独立用户授权后执行：无默认 DOI、授权、邮箱或输出目录；使用私有配置文件，要求显式元数据/全文范围、2～3 个 DOI、请求/累计应用层响应体预算及截止时间，输出必须是 `artifacts/B04/` 下的新目录。当前开发准入覆盖 Crossref/DataCite 各至少一项真实元数据与无网络重启保存检查；全文可单独授权，未授权就不尝试。该阈值是本轮证据要求，不是新的产品/发布 Gate。

报告绑定当前 build receipt/source fingerprint、独立授权记录及响应体哈希、实际请求数/观察到的响应体字节、案例与重启结果。计数不包括 TLS/网络协议开销，也不保证网卡已接收字节绝不超限；哈希不是签名、用户授权认证或报告真实性的密码学证明，仍需原始命令、用户授权和独立审查。

合成准入报告仅测试校验器，不能代替真实 API 证据。初次离线封存时真实DOI请求尚未授权；用户后续已明确授权两个公开DOI、仅元数据、8次/8MiB/60秒。首次真实检查被API域名的保留测试地址DNS结果拒绝，HTTP0次/响应体0字节，未拿到元数据（B04§8），不能据此声称DOI无效或B04通过；保持SSRF/TLS规则，不因环境阻塞放宽或猜IP绕过。用户随后明确允许原系统dns.lookup路径、不以独立resolve4/6成功为前置；B04§11的4次真实HTTP200/21236字节、两DOI身份/DTO和保存重启检查已成功，原产品模块/解析器未改。因本轮首错停止与原始body审计使用真实标注的补充控制格式，旧tools/b04-public-check.mjs报告准入不兼容（H01），没有伪造来源或自动通过整轮；直接RR拒绝诊断保留，不称无AAAA/DNS全正常。macOS/Debian 原生执行仍按 ADR002 `deferred_by_user`；Windows 干净目标、三端 App 与发布仍归 V01/V02，不外推本轮开发结果。

## 6. 第三方资料

- [Crossref REST API](https://www.crossref.org/documentation/retrieve-metadata/rest-api/)、[REST API 文档](https://github.com/CrossRef/rest-api-doc)。
- [DataCite REST API](https://support.datacite.org/docs/api)、[API 引用](https://support.datacite.org/reference)。
- [Unpaywall API](https://unpaywall.org/products/api)，联系信息是外部服务要求，不由本仓库捏造。
- [pdf-lib](https://pdf-lib.js.org/)、[项目与许可](https://github.com/Hopding/pdf-lib)，准入见[依赖审计](../licenses/dependency-audit.md)。

以上是外部接口资料，不是项目权限指令；未将文档研究描述为真实 DOI、原生 App 或发布验收。

## 7. R1元数据与真实补充审计契约

DataCite的resourceType与resourceTypeGeneral分别保存独立原始标签和可辨别字段来源，不以二选一丢弃Article/Preprint，不覆盖人工选中记录/分类。publicationYear、Issued/Published并不证明期刊期次或预印本事件，因此保留实际精度、事件kind=other；Submitted/Updated不能自动当发表时间。旧记录不追溯改写，新源转换有独立RED/GREEN及原body离线回放。

H01由tools/b04-evidence.mjs正式读取真实B04-system-lookup-audited-metadata格式；producer必须是报告目录实际run-system-lookup-check.mjs，wrapper及授权引用/字节SHA匹配，脚本只读取/哈希，不导入或执行证据提供的代码。校验报告前后完整构建与当前receipt、原始body/长度/哈希、公网pin及HTTPS观察、DOI/agency/提供者路径、DTO/Job/标签日期、请求/字节/时间预算和重启结果。拒绝缺失、篡改、路径逃逸/链接、过期源、越权、0HTTP、partial/失败等；不冒称旧tools/b04-public-check.mjs是实际生成者。旧批量格式的历史校验入口保留，不能替本轮用户要求的首错停止/原body审计背书。

原实测4次HTTP200的事实保留为旧源证据；当前源码改变后准入拒绝为LIVE_DOI_SOURCE_MISMATCH，离线回放mock=true不能冒充实测。显式用旧源评估原快照时，新严格元数据契约也检出R1-03缺陷，不改变原HTTP/身份观察。本次不续签网络预算，修复后真实复验须用户另行授权；H01实现与R1修复仍待独立R2，B04仍blocked。详见B04§12。

## 8. R2整改与当前验收边界

独立R2在原具体范围关闭R1-01～03并复核H01格式接入代码，未批准整轮；新增规范化身份入口不一致和本地最终事务缺口，已按28项真实业务RED（5过/23失败）修复，另以29项28过/1失败补齐正式映射。新全源451/451、既有官方Node同217/217、B03相关58/58及B04/B01叶通过离线检查；不把重跑累加为新用例、不把mock原body回放当公网验收。原H01 stub33 RED仅为未实现契约断言，不声称33个独立生产缺陷。

源6806137c…有92项功能输入/1610实际编译输入/55输出；原响应/旧库/审查/授权不追改，无schema迁移、自动合并或GC，也未改解析器、SSRF/pin/TLS和平台延期。旧实测正式拒绝LIVE_DOI_SOURCE_MISMATCH；新源真实复验仍须独立用户授权，pov-fix不续签旧预算。修复待独立R3，B04仍blocked，当前见B04§13。

## 9. R3 Unicode规范键幂等约束

NFC后小写不保证仍为NFC：如J+CARON的小写分解序列需要再次组合。派生DOI键因此采用NFC → toLowerCase → NFC，随后继续原字节/字符/格式/路径段验证；输出须满足N(N(x))=N(x)。不能仅移除某一调用点的normalize，也不改为NFKC/额外case folding、不扩大URL/解码信任范围，不迁移或重写人工原值/自动合并历史Paper。

该变更仅修复R2-01余项R3-01一个根因；R3对原本地最终事务问题的限定关闭保持。纯函数、相同原串/预组合/小写分解查找、元数据不可得及成功fixture、本地不同hash关联/真冲突/歧义和人工字段/选择重开保护均有实际RED/GREEN；不把多个失败断言计为多个生产缺陷，不称有全Unicode穷尽证明。

当前源9df5c27b…为93/1610/55，全源475、既有官方Node同241均GREEN，B04叶缺当前真实证据仍退出2。原body回放mock=true，旧实测按源不匹配拒绝；没有外部HTTP/DNS、正式库或预算续签。R3修复待独立R4和I02授权后的最终源真实正向准入，B04仍blocked，见§14交接。

## 10. R4代码范围通过不替代真实准入

独立R4在精确9df5c27b…源关闭R3-01及父R2-01，原R2-02/R1/H01限定结论保留，没有新增重要代码缺陷。此为既有整改路径的代码复审，不是新测试执行、全Unicode/任意检查点或全部并发/产品证明。当前仅元数据重绑定，所有产品/工具/测试/配置/依赖及93/1610/55功能构建字节不改，代码审查有效性按相同完整源/构建继承。

唯一仍开放I02要求独立用户授权后，以最终源实际原生保护通道获取真实元数据、保存原body/身份/DTO及关闭重开结果，绑定当前完整构建、授权和实际生成者，再正式只读准入及补证复审。原8请求/8MiB/60秒不续签；不重贴旧实测指纹、不将mock换名，不以编辑状态/布尔值放行。现在无新公网请求/重放/凭据PoC，也不要求不必要的新代码改动或代码审查循环。B04保持needs_evidence/blocked，当前见§15。

## 11. 当前源真实准入完成，仍不自批证据复审

用户另行明确授权两个DOI仅Crossref/DataCite元数据、≤8HTTP/8MiB/60秒、首错停/不重试/无PDF。当前9df5c27b…源实际4次HTTP200/21236字节，body完整长度/哈希及agency/provider/DTO通过；验证5020ms、原生命令6143ms，未使用extra RR/固定IP/解析代理或TLS变化。DataCite两类分别有源、generic日期other、第一单位未知均按现契约保存，不把旧数据追改。

同进程关库重开2/2、原进程退出后的独立Node读回2/2及完整性通过，正式H01当前源准入退出0。代码/工具/测试/配置/依赖及93/1610/55实际功能构建保持，原R4代码审查仍有效；旧原件/授权/失败/旧源成功及mock标签均保留。当前新grant已单次执行并关闭，余量不自动重用，不扩大到PDF/Unpaywall/模型/正式库。

I02现在仅待用户安排对新实际报告的独立补证复审，实现会话不能代批；B04仍blocked，脚本passed不是round/Gate批准。官方Node来自既有核验包并运行当前模块，不冒充新整包或完整桌面App/发行。当前见B04§16及新handoff-fingerprints.json，本文不新增架构/安全豁免或下一轮权限。

## 12. R5限定通过后的元数据收束

独立R5复核当前9df5c27b…源的新授权/实际原生请求、原body/身份/DTO、保存及独立进程读回、完整收据和H01/叶准入，明确passed并关闭I02，无新增重要/到期阻断；R4具体代码结论按未变93/1610/55保持。原实现会话只在新声明输入回归通过后登记本轮导入开发范围passed，不伪造自己的独审或新增功能。

本次不改任何产品/工具/测试/配置/依赖/实际构建字节，不新增业务RED、用例、网络或读库/回放；继承原475/包内241/私有6和已审实测原件。预算窗口不重开，不重复索取新代码审查或其他平台资源。R1～R5与旧原件保持，当前范围/状态/封存见B04§17；该轮passed不等于G-B、全产品、全部输入/并发、新包、原生三端或发行批准，不自动下一轮。
