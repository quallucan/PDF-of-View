# ADR 001：B02运行时与关键依赖分步准入

> **当前收束/后续覆盖：**[ADR003](003-development-vs-release-validation.md)优先将干净Windows兼容性移至V01/V02，[ADR002](002-platform-validation-and-release-builds.md)延期另两端原生验证但保留代码/独审。B02当前依赖/平台实现及Windows开发证据已获R2确认、R3限定范围审查通过，声明输入回归与passed收束见[B02§12](../harness/rounds/B02.md)。以下早期提议/blocked和“尚未实现”保留为历史，不代表当前缺项；不是发行依赖或PDF阅读路线全准入。

- 日期：2026-11-02。
- 状态：**提议/局部基元已实现，整轮blocked；未锁定获准三端发行依赖**。非Gate批准，局部代码仍待独立审查。
- 来源：批准设计§3.2～3.3、§11，计划B02及§4.2；用户`/pov-implement B02`。
- 交接：[B02报告](../harness/rounds/B02.md)、[候选依赖初审](../licenses/dependency-audit.md)。批准设计原文字节不改。

## 分步与当前决定

1. B02.a先实现不依赖新第三方包的路径/哈希和受管直接worker基元，建立实际Windows控制测试；这是后续打包的工程基础，不是三端包或安全存储验收。没有创建空的SDK/credential/packaging占位实现。
2. 包描述符只允许可迁移相对路径、已知SHA-256，拒绝绝对路径/驱动器/UNC/父级/ADS/Windows非法名、目录和符号链接/junction；读取采用流式哈希。描述符必须由可信应用打包数据提供，不由论文或模型决定可执行入口。
3. 执行仅使用哈希核对后的Node和入口绝对路径，shell=false，不提供通用参数/命令插值。显式空PATH，HOME/TMP等指向自建包fixture根；不继承模型凭据、NODE_OPTIONS/预加载或开发Pi配置。Windows libuv会在省略PATH时从宿主补入，首轮真实失败已据此修正；平台补入的必要OS环境不是凭据白名单证明。
4. 对受管直接worker设置1～30000ms的执行截止、输入/输出字节上限；超限使用SIGKILL，等待close并检查回收。错误只传稳定代码/PID/退出信息，不回显原始stderr或失败stdout。stdin EOF为此基元的正常收尾；完整IPC/取消恢复仍属B07。
5. **限制：**哈希是调用时的完整性核对，不是发行签名、目录不可变保证或抵御同用户并发改写的OS沙箱。截止不包含此前磁盘哈希验证；不承诺恶意后代树控制。实际SDK资源/工具白名单仍须专门适配，不能靠环境过滤代替。

## 运行时及依赖尚未决

- 控制端Node24.13.0仅是已有开发工具，不自动等同随包选型。候选24系LTS已更新到24.22.2，另有26.13.0，须查安全状态/三端支持交集、官方文件校验/许可及真实包执行后选择。
- Pi1.4.0、Node内建SQLite路线、keyring2.1.2、PDF.js6.5.438和pdfrx/PDFium路线仅作初筛；未安装、未做全锁树/原生二进制审计，不能宣称可分发。顶层MIT/Apache字段不覆盖传递依赖或底层引擎。
- SDK会话必须显式隔离凭据/设置/会话和资源发现，禁用默认编码工具，创建后不prompt/不请求。具体锁定接口需再次按实际版本文档/声明验证；本次未实现或执行SDK。
- OS凭据适配使用授权随机fixture命名空间，不枚举真实条目；秘密只通过内存/受控stdin，不进argv、报告或包。Linux Secret Service缺失须显式内存模式且不得声称重启持久化，不能静默明文回退。

## 不变边界与后续

B01状态和历史R1～R3不重写；为发出新的平台模块，构建清单补其4份JS/d.ts并重跑相关回归。产品IPC仍1、开发结果仍2，B02整轮implemented保持false并fail-closed；不以局部36条/全源84条通过代替真实分发包验收。

继续B02后续子步前补齐依赖准入与三端资源/操作范围。macOS和无系统Node原生目标、跨重启系统存储/缺失Secret Service、三包与配套smoke报告均未有；B01的WSL2/Linux控制证据不替代。没有Flutter、真实API/存储、远端CI、自动commit/push或下一轮许可。

## 后续已批准覆盖（2026-11-02 17:12 GMT+8）

用户以[ADR002](002-platform-validation-and-release-builds.md)修订平台验收。原“补齐三端资源/操作范围后继续”仅是历史停止点：当前macOS/Debian完成代码/独立审查，真实目标/系统存储验证延期，不阻塞本阶段；Windows资源/合成凭据授权和实测、依赖许可准入仍保留。两端目标构建后续由Actions完成，不冒充实测。B02仍缺实现/审查，不因此变passed，原代码与测试结果不变。

## B02继续实现增量（2026-11-02，按ADR002）

上述“尚未实现”保留为历史。当前锁定Node24.22.2（官方三平台archive SHA-256）、Pi1.4.0与keyring2.1.2。原SDK固定的minimatch10.2.6/undici8.10.2图有3项漏洞，不准入；使用精确11.0.1/8.12.2覆盖，保留拒绝图、最小复现和新workspace锁，经禁hook ci/审计0及实际SDK创建/释放验证。覆盖超出SDK旧pins，须独立审查兼容与供应链，未用audit fix --force。

三端安全存储代码已实现：Windows Credential Manager/macOS Keychain经AsyncEntry；Linux改用固定`/usr/bin/secret-tool`的系统libsecret服务，秘密只在stdin，拒绝将keyring预编译Linux包中vendored libdbus直接分发。Linux打包闭包不含keyring/native Linux绑定；服务缺失按显式授权内存模式，拒绝/锁定/删除失败不冒充不存在。Windows/macOS错误不静默降级。

SDK工作进程传只读空内存凭据、modelsPath=null/受控cache路径、禁止网络刷新、空ResourceLoader/工具、内存session/settings、关闭telemetry/retry/cache warming；只做真实会话启停，EOF关闭，任何输入不作为prompt。无默认资源发现、coding工具或运行时依赖安装；这不是OS沙箱。

完整三平台打包代码、相对启动器/配套smoke、全载荷哈希与组件/许可清单已提供。Windows实包控制运行通过；macOS/Debian首次目标构建交V01 Actions且原生验证deferred_by_user。Windows干净目标和仅自建合成凭据跨进程证明尚缺，整轮独立审查也未做，B02不passed。

开发Harness新增可选postChecks（输入映射仍1、报告仍2）：先保留完整本地测试计数再做Windows报告准入；缺报告blocked退出2，失败/递归/源码漂移仍拒绝，通用GREEN不代替原生验收。新的5条行为RED/34条runner GREEN与整套120/120已留证，B01历史不回填。最新文件/命令/未验证项见[B02§7](../harness/rounds/B02.md)。

## R1整改决策增量（2026-11-02，待新指纹独立复审）

R1发现Windows预编译keyring依赖外部VCRUNTIME140.dll、GNU tar空PATH gzip、Linux worker丢会话及旧dist可获新源码身份，四项均采纳。拒绝从开发机随拷DLL/无授权安装redist，Windows改为Windows11 inbox PowerShell5.1/.NET Framework编译自有固定C#、调用System32的CredReadW/CredWriteW/CredDeleteW/CredFree；无VC外部分发/新下载，无Profile、任意模块发现或ExecutionPolicy绕过，缺系统能力/策略限制如实失败。固定静态程序EncodedCommand仅解决转义，请求/响应JSON均在强类型C#内解析/序列化、PS仅零参数Run，不经可能模块参数日志捕获的数据cmdlet；值单独UTF-8 stdin，编译临时文件只含固定程序并在自建目录清理；模块只从PSHOME的系统Utility显式加载。命名空间和调用接口仍仅本应用profile/account；无已发布用户数据迁移问题。macOS保留keyring2.1.2，Linux保留系统secret-tool/显式内存。此为既有Credential Manager需求的实现修正，不新增可选VC安装前置或Windows实测豁免。

打包剔除Windows keyring闭包；PE正规/延迟导入静态检查只准Windows11 inbox DLL/API-set，外部VC/未知DLL失败。真实新包3个PE导入行均为系统DLL；静态表不是动态加载安全/干净机或凭据PoC证明。自有C#编译及系统符号检查credentialOperations=0已在控制/包内Node成功，未调用凭据读写。

解压经Node zlib生成自有临时plain tar，绝对tar不再找外部gzip；保持空PATH、原归档hash、失败/清理。仅可信host的credential角色保留Linux DBUS_SESSION_BUS_ADDRESS/XDG_RUNTIME_DIR/DISPLAY三项，范围/长度有界；SDK/默认角色不继承会话、真实HOME、provider或开发配置，不开放任意env参数。系统secret-tool继续二次白名单。

构建产物清单升级自有schema2，记录52功能输入、TypeScript实际program SourceFiles/编译器共1467哈希及18输出；编译前后输入不一致拒绝，源码或编译器变更/输出变化/缺入口拒绝。后台/配套打包和Windows准入核对receipt，不给旧dist重贴当前身份。开发报告2、产品IPC1、round map1不变。

当前147/147、0跳过、严格类型/重复构建通过，重建Windows包组件通过但仍control/partial；R1-E01及独审未齐，B02blocked。无新依赖安装/钩子/真实模型/存储/凭据fixture，另两端native按ADR002延期。详见[B02§8](../harness/rounds/B02.md)。

## ADR003及授权Native实测增量（2026-11-03）

[ADR003](003-development-vs-release-validation.md)已取代当前干净Windows前置，实际control包仍须通过系统凭据/组件/完整性。用户后续直接授权B02范围操作，f91版本首次真实system写/跨进程读/删除均成功，但因Windows/libuv可能补入省略的USERPROFILE，PowerShell在包层新增StartupProfileData，准入正确拒绝；记录原包差异，不回填为通过。

新增纯环境构造回归后最小修复：Windowshelper显式把USERPROFILE/HOME/APPDATA/LOCALAPPDATA与TEMP/TMP映射至每次自建.pov-state临时目录，APPDATA目录先建、finally清理，拒绝非法根路径。不继承模型/订阅/预加载变量；不改当前Windows身份/系统profile/安全策略，不关闭启动缓存/放宽payload忽略。持久凭据仍由真实当前用户Credential Manager维护，不存于临时profile或明文。

3条业务RED后30/30相关回归、全源172/172、类型/格式/重复构建通过；新4d88cf...包重复真实原生PoC成功，关闭后6871不可变文件完整无extra，开发准入0，证明临时profile没有破坏系统持久凭据跨进程读取。无新依赖/许可/IPC/结果schema变更、无远端模型/存储/发行行为。B02停review，R1与ADR003及此新源待独审，不自称passed，详[B02§10](../harness/rounds/B02.md)。

## R3限定开发范围通过与收束（2026-11-03）

上述待审记录保留；R2已确认当前4d88cf...的52功能输入、三端代码、R1四项修复及Windows系统凭据/完整性证据，R3在明确用户授权模板来源并重绑cf3b814e...目标后通过，关闭R2-E01。此为现有实现的独立确认，不变更架构、依赖锁、批准设计或ADR002/003。

声明性收束仅8份文档，AGENTS/README改变后B01 53/53与B02 119/119当前输入回归及开发准入均0，依有效审查收束passed；完整报告/原生证据不改，无新Native/依赖安装或hook。Windows包控制实测不等于干净机，macOS/Debian代码已审但原生仍deferred_by_user；三端Release构建、适用签名、发行许可仍后续到期。PDF.js/pdfrx仍候选，本轮SQLite仅PoC；B03/Gate/发布未授权。详[B02§12](../harness/rounds/B02.md)及[独立R3](../harness/reviews/B02.md)。
