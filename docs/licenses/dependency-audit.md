# 依赖审计与准入记录（B02历史/B04增量，非完整SBOM）

**最新记录：**B04精确pdf-lib预检准入及许可增量见文末；B02继续实现、分发图处理和R3限定开发范围审查通过/收束亦保留；以下初审为历史，不是当前“未安装/待独审”的结论，也不是新漏洞审计或完整法律保证。

日期：2026-11-02。只读取公开版本元数据并保存原始响应；**没有安装新依赖、启用原生hook、验证三端二进制或完成许可/漏洞审核**。本次B02.a仅使用Node标准库与B01既有锁定开发依赖，package/lock未改。

原始快照：`artifacts/B02/windows-x64/20261102T070647Z-start/dependency-candidates.json`。包括请求URL、捕获UTC与完整响应；latest仅用于发现候选，不是构建时的版本范围或可信分发锁。

| 候选 | 实际公开元数据/当前事实 | 未完成审核与决定 |
|---|---|---|
| Node | 官方索引24系LTS候选v24.22.2（2026-10-27），26系v26.13.0（2026-10-28）；当前控制端v24.13.0 | 随包版本未定；需安全公告、三端OS/CPU/Flutter支持交集、官方文件哈希/许可与完整捆绑组件notice。不把旧控制端或新latest自动宣布安全/批准 |
| `@earendil-works/pi-coding-agent` | 1.4.0，registry license=MIT，Node>=22.19.0，22项直接依赖，顶层无install/preinstall/postinstall | 须全锁树、实际许可正文/版权、传递hook/native资源/平台包与漏洞审查；无请求SDK会话与显式资源隔离未执行。未复制宿主全局SDK/认证为产品依赖 |
| SQLite路线 | 控制端process.versions.sqlite=3.50.4，仅版本观察 | 未创建DB或验证重启/备份。倾向先评估Node内建node:sqlite，仍须实际随包Node支持、SQLite核心/Node捆绑许可及三端持久化PoC；不是已选定绑定 |
| `@napi-rs/keyring` | 2.1.2，registry license=MIT，Node>=10，12项optional平台依赖，顶层无安装hook | 系统存储候选，未安装/加载/访问钥匙串。各native包/架构/系统库、许可与凭据生命周期均未验证；不能把顶层无hook当成全树无hook |
| `pdfjs-dist` | 6.5.438，registry license=Apache-2.0，Node>=22.13.0或>=24，1项optional依赖 | 仅解析候选；实际LICENSE/NOTICE、可选原生依赖、worker/字体/cmap资源及合法样本坐标/旋转测试未完成，不能宣称解析准确或包可分发 |
| `pdfrx`/PDFium阅读路线 | pub.dev当前2.11.0，已保存pubspec/仓库/依赖信息 | 没有建立Flutter工程。许可正文、PDFium及底层字体/codec/平台包、Flutter版本交集未审，坐标API与不同引擎转换未实测；未准入 |

## 坐标接口审查清单（未验收）

PDF.js需在锁定版本核对文本item的变换与页面viewport映射、页面尺寸/旋转；阅读器需核对页尺寸、旋转及矩形/文本定位接口。两侧统一CropBox/MediaBox、页原点、轴向、单位、缩放和旋转，可靠性不足则页级降级；不能将PDF坐标直接当屏幕像素。此处是待验证接口要求，不杜撰未检查版本的方法名或声称已有准确率。

## 来源及停止点

- Node官方版本索引：<https://nodejs.org/dist/index.json>。
- npm公开registry的三个对应`/latest`响应；metadata保留tarball/integrity及repository以便后续逐版本核对，尚未下载/批准这些tarball。
- pdfrx：<https://pub.dev/api/packages/pdfrx>。
- 已读取本机Pi SDK公开文档`docs/sdk.md`；没有执行其默认会话示例（会发现资源/凭据），后续须按锁定版本显式隔离。

**许可无未决阻断尚未满足。** 本文不能代替第三方notice、正式SBOM或法律审核；根MIT不自动覆盖这些组件。未发布/再分发测试Node副本，测试结束已删除自建fixture目录。依赖选择/锁定、白名单native构建、SDK/凭据PoC与三个真实分发包留B02后续子步；整轮仍blocked，见[交接](../harness/rounds/B02.md)及[临时ADR](../adr/001-runtime-and-dependencies.md)。

## 继续实现后的分发图审查（2026-11-02）

- Node固定24.22.2，三平台官方SHASUMS文件与archive哈希写入runtime manifest；Windows真实zip经HTTPS/固定SHA-256核对、解包/版本核对并在真实后台包运行。未做PGP签名验证，不声称macOS/Debian二进制已运行。
- Pi固定1.4.0。原图minimatch10.2.6/undici8.10.2有3项（含high）审计发现，不准入；精确覆盖11.0.1/8.12.2后隔离audit0。旧主workspace锁两次未应用覆盖，已停止根目录重试，以相同manifest的新隔离workspace lock-only最小复现出正确版本/audit0，再用该锁禁hook ci；新主图实际安装版本正确、audit0。原锁/日志不覆写。覆盖为本项目适配，非SDK官方新发布；需独立审查，实际无请求会话已验证。
- 所有install/preinstall/postinstall仍禁用；依赖中的Google genai preinstall/protobufjs postinstall没有执行，也不开放白名单以外原生构建。预编译平台包从npm完整性锁图获取，无运行时安装。
- Windows/macOS凭据使用keyring2.1.2真实AsyncEntry接口，许可MIT，已核对v2.1.2源commit `52184fbebffeef8a061234f60f313c479b954f9f`与Cargo声明。Linux源码显示vendored libdbus，故不分发该Linux原生绑定，平台闭包明确排除keyring，改系统`libsecret-tools`（`/usr/bin/secret-tool`）调用：系统组件不由本包重许可/捆绑；未提供服务则显式内存模式。两端代码待独审，原生验证延期；没有把wrapper MIT当作vendored所有组件MIT。
- npm生产闭包按实际安装包核对声明及随包LICENSE/NOTICE。缺文本的Pi包补入v1.4.0源commit `4a080252f06caf63a525d7873c5d94d3c23887e0`的实际MIT全文；AWS缺失文本补同上游`@aws-sdk/types@3.975.0`提供的标准Apache2全文，不冒称原包带该文件；proxy库补同上游实际MIT条款，共用文本来源与非版本匹配限制在vendor/manifest披露。项目私有workspace使用根MIT原文，未改版权人。
- [vendor清单](vendor/manifest.json)保留实际文本/来源/版本/哈希映射；打包复制原包许可及补充全文，组件清单/SHA-256和THIRD_PARTY_NOTICES随实际后台包。缺许可或非白名单SPDX会拒绝打包，不将声明字段本身当法律意见。当前Windows产物130组件，独立审查仍必需；不是覆盖系统原生库与未来所有新增依赖的永久许可保证。
- PDF.js6.5.438/pdfrx2.11.0仍是后续解析/阅读候选，不随B02分发，也不引入native Canvas/字体/codec或Flutter页面；其坐标接口/底层引擎许可与B05/前端对应PoC继续登记，不能宣称候选解析准确或本轮已验收阅读器。Node内建SQLite已随Node24.22.2包做真实跨进程文件读写，版本3.53.4；这不代表B03业务库完成。

### 已核对的后续坐标接口（不是原生阅读验收）

PDF.js6.5.438实际types声明：`PDFPageProxy.view`是可见区域`[x1,y1,x2,y2]`，`userUnit`说明1/72英寸单位倍率，`rotate`为顺时针角度；`getViewport({scale,rotation,offsetX,offsetY,dontFlip})`返回带变换/宽高的viewport，`getTextContent()`的TextItem包含`str/dir/transform`。这些是适配输入，不是可靠文本矩形已验证；脚本动作接口不属于解析工具白名单。

pdfrx2.11.0公开API已核对：[PdfPage](https://pub.dev/documentation/pdfrx/2.11.0/pdfrx/PdfPage-class.html)的width/height为旋转后points尺寸、rotation为PdfPageRotation、pageNumber从1开始；[PdfRect](https://pub.dev/documentation/pdfrx/2.11.0/pdfrx/PdfRect-class.html)原点在左下、Y轴向上、一般单位1/72英寸，bottom通常小于top。其[wrapper许可页](https://pub.dev/packages/pdfrx/versions/2.11.0/license)标MIT，不覆盖PDFium/字体/codec所有义务。与内部0基页索引、Flutter左上/向下屏幕坐标、CropBox/MediaBox/旋转/缩放的转换和样本验证留对应轮次，失败则页级降级；没有提前写Flutter或宣称准确率。

原始审计、拒绝/新锁、LICENSE补充来源、native Cargo、真实组件清单、包hash和实际测试见`artifacts/B02/windows-x64/20261102T102807Z-continue/`。根MIT不覆盖API服务、论文、模型权重或系统库；尚无真实模型/存储调用、公开发布/签名或Gate批准。

## R1 Windows外部VC依赖整改（2026-11-02）

R1只读PE确认原Windows keyring含VCRUNTIME140.dll且包未处理。采纳该缺口，但不未经许可下载/安装redist或复制开发机DLL。Windows替换为自有固定C#/PowerShell（根MIT），调用系统Cred API；Windows11 inbox PowerShell5.1/.NET Framework与System32 DLL由OS提供、不随本包再分发、不被根MIT重许可。模块仅PSHOME Utility显式加载，无Profile/自动模块发现/ExecutionPolicyBypass；系统缺失/受限策略保持错误，不引导关闭安全。

Windows生产闭包不再复制keyring或msvc平台包；macOS仍用已锁keyring2.1.2和其原文许可，Linux仍不分发vendored libdbus。锁文件/版本与旧audit0图未变，本次未安装新组件或运行hook；不能把Windows移除当macOS许可免审。新Windows产物128个npm组件（原130为历史），包含原文许可/补充文本；增加PE普通/延迟导入白名单守卫，实际3个PE导入表无外部VC，未执行二进制于所谓干净目标。

自有C#编译/Windows系统符号可用性检查已通过且credentialOperations=0；这不证明OS凭据跨进程读写，也不授予其测试权限。新构建清单绑定实际compiler/type/源码与输出，避免旧带依赖产物复用新身份。当前完整测试147/147、Windows包控制组件通过，R1-E01/新指纹复审仍未齐，不作法律意见/正式发布通过。来源与证据：[R1](../harness/reviews/B02.md)、[B02§8](../harness/rounds/B02.md)、[Microsoft Windows PowerShell](https://learn.microsoft.com/en-us/powershell/scripting/windows-powershell/install/installing-windows-powershell)、[CredWriteW](https://learn.microsoft.com/en-us/windows/win32/api/wincred/nf-wincred-credwritew)。

## 获授权Native PoC与profile缓存修复增量（2026-11-03）

依赖锁/既有许可文本与128 npm组件图未变，无新安装、hook、redist或DLL分发。本次用户直接授权后已在Windows控制机以真实系统模式执行仅新建合成条目的写/独立进程读/删除，未枚举其他条目；这与此前0操作capability不同，也不代表干净OS/发行签名验收。

首f91包被实际PowerShell StartupProfileData缓存污染并被完整性检查拒绝，未掩盖。自有代码新增环境构造/回归，显式profile/cache路径全部限helper临时.pov-state，重建4d88cf...包完整原生PoC与6871字节级payload检查/ADR003开发准入通过，源测试172/172。无新第三方或版权变更，既有audit0仍是历史快照，不宣称新审计/永久无漏洞。当前B02review，独立审查仍必须，见[B02§10](../harness/rounds/B02.md)。

## R2/R3现图确认及限定开发收束（2026-11-03）

现锁图及实际128 npm组件/许可文本未变，Windows不分发keyring/外部VC，macOS锁keyring、Linux系统secret-tool边界均保留。R2已完成该三端代码与依赖/网络/秘密边界审查，R3补证复核通过并关闭模板来源问题，当前开发范围无剩余许可阻断；不是批准候选PDF解析/阅读器、所有未来依赖或三个未构建平台产物。

本次仅8份声明/交接文档，声明输入变化后53+119条/0跳过与开发准入0，依据R3收束B02 passed（仅ADR003/ADR002当前开发范围）；不改锁、文本、包/报告或历史audit0，不联网重审，不执行安装hook/Native PoC/发布。完整R1/R2/R3及旧封存保留，源4d88cf.../系统报告bc596b.../smoke manifest61f70a...未变。三端发行构建与适用签名/原生许可核验仍到期执行，根MIT版权人未改；见[B02§12](../harness/rounds/B02.md)。

## 2026-11-03 B04受限PDF预检准入

用途仅为本地/下载数字PDF的实际页数、标题/subject/keywords和有效性预检，不是B05文本/布局或阅读器准入。先在隔离目录锁图、核对实际LICENSE/脚本并生成一页自有PDF探针，再用`--save-exact --ignore-scripts`更新host依赖与根锁，未运行生命周期hook；没有安装系统库、Native SDK或PDFium。

| 实际新锁包 | 版本 | 许可/处理 |
|---|---|---|
| pdf-lib | 1.17.1（host直接精确依赖） | MIT，保留实际正文；仅受限子进程预检 |
| @pdf-lib/standard-fonts | 1.0.0 | MIT，包随图纳入；测试不嵌入字体/第三方论文 |
| @pdf-lib/upng | 1.0.1 | MIT，传递依赖；不是新增图片/OCR产品能力 |
| pako | 1.0.11 | `(MIT AND Zlib)`，保留正文并补上游Zlib来源notice |
| tslib | 1.14.1（pdf-lib私有node_modules） | 0BSD，不改称项目MIT |

隔离图与工作区`npm audit`结果均0漏洞；这是准入时点的registry结果，不是永久安全/完整法律保证。前置锁中的已有node_modules版本与integrity无漂移；新增5个实际安装位置、1642个文件的哈希及脚本字段见`artifacts/B04/windows-x64/20261103T065246Z-start/installed-dependency-fingerprints.json`。初始隔离/工作区命令与原始输出留在同目录，不把普通开发script当已执行hook。

新增`vendor/pako-1.0.11-zlib-NOTICE.txt`，SHA-256 `f9807bc6a307704bb11ece7cabd21d002d077b34e8c2e774be2497a83d90ff73`，实际来源/许可表达式登记在`vendor/manifest.json`。当前全源360/360、官方旧随包Node24.22.2执行新B04源码126/126；这不是重新分发新整包、三端原生验证或新独立批准。pdfjs-dist/pdfrx仍是后轮候选，未由本条准入。

预检进程不是OS沙箱、总内存/断电保证或PDF引擎无漏洞证明；真实DOI早期尝试曾因保留地址DNS被拒；后续用户选择原系统dns.lookup、保留所有保护，限定验证实际4次HTTP200/21236字节、两DOI元数据/保存重启通过（B04§11）。独立首错停止/原始body审计报告未伪造旧工具来源，原Harness正向接入H01和独审尚未完成，整轮仍blocked；本条不扩大依赖或发布准入。此次未修改依赖/锁、运行新审计/安装或发布，旧audit0仍只是历史时点结果。详见[B04](../harness/rounds/B04.md)与[ADR005](../adr/005-import-network-and-confirmation.md)。

## 2026-11-04 B05固定文本解析子集准入（待当前独审）

前述候选/历史状态保留；B04后续已由R4代码/R5当前源实测限定通过。本条是B05新准入，不重标旧源或默认批准发行。

- `pdfjs-dist@6.5.438`：隔离`--ignore-scripts --omit=optional`、dated audit0及实际官方Node24.22.2 headless PoC后准入。无native canvas/DOMMatrix假桩也提取了真实自造文本、CropBox/90度/UserUnit2；随后实际生产拷贝函数生成184文件子集，逐字节hash吻合且再次真实解析通过。
- 完整开发包570文件不是统一Apache/MIT许可。分发只留`package.json`、Apache LICENSE、两个未修改legacy JS、Adobe CMap资源/BSD正文、Foxit PFB/BSD正文；排除Liberation GPL-2.0字体例外TTF、native canvas及平台图、渲染WASM/ICC/UI/源码映射/未审资产。未做图片渲染/OCR或完整PDF.js分发准入。
- legacy JS内嵌core-js3.51.0，保留额外MIT正文（SHA `b87653fff2d44426ab5cd4723cee3b1364dc8d35a0acdf098c54689543123bf8`）；Apache/Adobe/Foxit正文和各源hash在`vendor/pdfjs-6.5.438-runtime.json`，四份notice存在/字节/组件mapping均有失败测试与打包守卫，不用顶层license代替。
- 根锁由npm生成，旧238位置元数据完整保持、15新增位置含私有parser workspace和未安装的可选canvas图；根ci禁hook/omit optional，旧esbuild0.28.2与Rollup4.67.4的三个已安装平台构建工具从自有快照原字节恢复并核验，不是引入新版本或执行原生安装钩子。实际pdfjs184资源hash匹配，canvas未安装；root dated audit（omit optional的当前workspace范围）0，不是永久漏洞/法律保证。
- 已有其他平台系统密钥路线不被全局裁剪；productionClosure只在PDF.js分支跳过不需要的canvas，打包只复制明确子集/许可。Node worker默认不授addons/child/线程/写文件权限，文本工厂只读审计CMap/Foxit，不等于OS沙箱/恶意原生解析器无漏洞或严格总RSS上限。

实际隔离/根锁/原许可/脚本异常、32资源用例与10 notice用例的RED/GREEN、真实filtered PoC均保存在`artifacts/B05/windows-x64/20261104T091429Z-start/`；许可证标题检查与错误FoxitSans正例修正作为辅助/fixture错误记录，不充业务缺陷。完整新包/三端原生/发行许可及独立审查以[B05](../harness/rounds/B05.md)、[ADR006](../adr/006-parsing-evidence-and-coordinates.md)和后续阶段为准。
