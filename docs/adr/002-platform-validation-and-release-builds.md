# ADR 002：平台验证后置与 GitHub Actions Release 构建

- 决策状态：**用户已批准需求调整；不代表轮次、Gate、CI 或发布通过。**
- 来源：用户于 2026-11-02 17:12 GMT+8 明确要求：“把对另外两端的要求调整一下，设为只完成代码实现和审查，但暂时不验证真实功能。后续提交使用Github的actions来编译release版本。”
- 范围：macOS 14 arm64、Debian 12 x64 真实功能验证后置；Windows 11 x64 既有验收要求保留。三端核心功能代码目标不缩减。
- 优先级：本 ADR 及同步修订的计划覆盖原设计/历史报告中的三端实机硬门槛。批准设计快照及已有测试、审查记录原样保留，不回填为通过。
- 入口：[执行计划](../plans/v0.1-harness-plan.md)、[状态](../harness/status.json)、[B02](../harness/rounds/B02.md)。

## 1. 问题与决定

原计划把三端机器、干净目标和凭据服务作为 B02/B13 前置。备选为等待所有资源、缩为 Windows 产品，或保留三端实现但分离验证阶段。用户选择第三种：macOS/Debian 本阶段完成代码与独立审查，真实验证延期，后续由 GitHub Actions 构建 Release。

不再要求用户现在提供两端机器、隔离目录、Keychain/Secret Service 会话或真实 PoC 授权。延期不是删功能，不允许缺失适配器、成功 stub、明文凭据回退、忽略错误或删除负例。

## 2. 当前验收矩阵

| 范围 | Windows | macOS / Debian |
|---|---|---|
| 后台、平台适配、凭据、Flutter、打包代码 | 实现与独立审查 | 同等功能实现与独立审查，不能留空壳 |
| 通用测试与静态检查 | 运行相关检查 | 可在当前控制端执行的契约/模拟测试辅助审查，注明非原生实测 |
| B02/B13 干净目标、SDK、原生凭据跨进程读写 | 保留原实测与授权要求 | deferred_by_user，不要求当前实机/凭据会话 |
| F01～F06 / V01～V02 原生功能、安装、性能 | 保留真实验收 | deferred_by_user，保留场景和后续验证清单 |
| S3/WebDAV 各六向跨端真实恢复 | Windows本机恢复仍必测 | 六条涉及另两端的真实跨端路径均延期；共享格式/安全代码与契约测试不免除 |
| Release模式编译和安装包组装 | V01 GitHub Actions | V01 GitHub Actions；构建不等于真实功能验证 |

macOS Keychain 生命周期、Linux 无 Secret Service 时显式内存模式、权限拒绝、路径/架构、进程回收、原生依赖和备份兼容都必须实现并审查。通用测试、Windows 实测、依赖许可准入、真实模型/存储授权、质量阈值及安全要求不放宽。

## 3. 轮次与 Gate 新判定

- **B02**：三端实现/依赖准入与独立审查；Windows后台包、配套smoke、SDK/凭据等必需实测。macOS/Debian打包代码、smoke入口必须实现/审查，首次目标构建后续由Actions完成，原生执行延期。当前仍缺完整实现和审查，不能直接标passed。
- **B13 / G-B**：Windows真实后台全链路、两协议族、授权端点、质量/安全和回归；另外两端按代码/契约/独立审查验收，真实运行与跨端恢复单列延期。缺两端实机不阻塞转前端；G-B仍需用户批准。
- **F01～F06 / G-F**：Windows真实Flutter闭环，另外两端代码/独立审查覆盖平台差异；延期项单列，G-F仍需用户批准。
- **V01 / V02 / G-R**：取得同一候选commit的三端Actions Release构建产物与证据；Windows保留原实测，macOS/Debian真实功能、安装、性能及签名公证实机验证延期。构建失败/产物缺失仍阻塞发行候选，“计划使用Actions”不能代替成功证据。
- **候选标签**：G-R可申请“Windows按要求实测，macOS/Debian已实现/审查/构建、真实功能未验证”的候选。未验证平台标预览/实验性，不宣称三端稳定或全部实测。未签名/未公证如实披露，不能指导关闭安全机制；公开发布另行授权。

implementation、review、build、runtimeValidation分开记录。延期字段仅表示用户决定，不是实现/审查/构建完成。rounds passed只适用于更新后的范围；不得把延期写passed、静默skip必测，或只编辑implemented布尔值放行。

后续实现轮次映射和Gate策略时，应将当前必测集与延期集分开，覆盖负例：另两端原生报告缺失不单独阻塞，但代码/独立审查缺失、Windows必测失败、V01三端构建缺失均拒绝。本次不修改现有fail-closed Harness。

## 4. GitHub Actions Release构建契约（后续实现）

当前只有`.github/workflows/backend.yml`源码检查，未实现完整Flutter发行workflow。本次不创建空workflow冒充可构建，不启动远端任务。B02/B13完成后台打包；V01实现并独立审查`.github/workflows/release-build.yml`及桌面打包脚本。

1. **触发**：后续经授权push到默认分支后构建，另提供workflow_dispatch。本地commit不触发Actions；PR只运行无发行凭据的检查，不用pull_request_target执行不可信PR代码。tag和GitHub Release上传另行授权。
2. **平台**：Windows x64原生runner、macOS arm64原生runner、Linux x64 runner内固定Debian 12构建环境。实施时核验runner标签/架构及依赖支持；记录实际OS/CPU/SDK/最低基线，不把macos标签当arm64证明，不把Ubuntu构建称Debian桌面实测。
3. **构建**：固定经审计Flutter、Node/Pi、解析器及原生依赖与锁文件；仅执行白名单原生安装步骤。三个任务分别执行`flutter build windows --release`、`flutter build macos --release`、`flutter build linux --release`，并组装随包后台/运行时。具体支持版本实施时核验；不只上传Flutter空壳或源码dist。
4. **产物**：Windows安装/便携包、macOS App归档（若选DMG另有打包脚本）、Debian .deb；附版本、完整commit SHA、OS/架构、工具链/组件清单、SHA-256、SBOM/许可、构建日志和平台验证矩阵。产物名区分版本/平台/架构，缺文件上传失败；任何矩阵job失败不得声称三端构建成功。
5. **证据**：记录workflow/run ID、commit与产物hash；source-check、release-build、runtime-validation分开。B01源码CI不能抵作Release构建或真实功能；CI测试只证明实际覆盖内容，不自动消除延期清单。
6. **权限**：默认contents: read，Actions固定到经核验commit，设置超时/并发/缓存边界；不需要订阅凭据、正式论文或生产存储。签名凭据仅用另行授权的GitHub Secrets/Environment。本次不读取秘密或启用付费/自托管资源；首次执行前确认仓库可见性、额度与artifact访问/保留策略，上传artifact也可能被仓库访问者读取。
7. **语义**：Release是编译模式，不等于公开GitHub Release或稳定支持。未签名/未公证/未实测状态明确披露，编译不替代可信分发条件。

## 5. 延期清单与恢复条件

以后用户明确安排真实验证并提供资源/授权，再分别验证两端：后台/SDK/进程退出取消恢复、系统凭据（Linux含无Secret Service）、拖放/选择器/PDF定位/历史、重启离线/安装升级卸载、性能、签名公证，以及两类存储各六向恢复。绑定当时commit、包hash和设备环境，不用Windows证据填充。

这是范围调整，不创建定时任务/提醒或假测试报告。撤回延期时新增ADR、恢复相应门槛；保留本次决定与历史证据。

## 6. 本次迁移边界

同步规则、计划、输入、B02交接/ADR001、状态与实现/审查/修复/Gate模板；追加来源修订，不改批准设计字节。仅移除当前macOS/Debian实机资源阻塞；未完成代码、Windows资源/授权、依赖准入仍保留。业务代码、B01审查原文和旧证据不改；声明文件哈希已变，后续检查须绑定新指纹，不冒用旧收束哈希。
