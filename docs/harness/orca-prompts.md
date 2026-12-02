# 在 Orca 中使用 Pi Coding Agent 开发 PDF of View

> 修订：2026-11-02，Pi 使用方式版。替代原先通用 Orca 长提示词。
> [项目规则](../../AGENTS.md) · [实施计划](../plans/v0.1-harness-plan.md) · [批准设计](../design/technical-design-v0.1.md)

## 1. 这次调整解决什么问题

用户已决定在 Orca 中使用 **Pi Coding Agent 作为开发执行引擎**。本指南采用 Pi 的实际机制：项目上下文文件、Markdown 提示词模板、会话与模型选择，而不是假定内置计划模式、任务看板、自动子 Agent 或自动模型路由。

角色必须分清：

| 角色 | 职责/权限 |
|---|---|
| Orca 中的开发 Pi | 用当前宿主提供的文件、编辑、命令工具写代码和运行授权测试；遵守项目规则。 |
| PDF of View 成品内置 Pi | 只允许领域工具，不能任意执行 shell/读写用户磁盘。 |
| 开发订阅模型 | 后端 ChatGPT订阅 Sol/Astra，前端 Kimi订阅 Kimi 3.1 Pro；由用户在宿主选择。 |
| 成品运行时模型 | 由产品用户经 Pi 配置；测试凭据另行授权，不能复制 Orca 的订阅令牌。 |

**产品内置 Pi 的工具白名单，不能误用于禁止开发 Pi 编辑代码。** 反过来，开发 Pi 有编码工具也不意味着应把这些工具暴露给论文分析任务。

这次只新增纯文本 `.pi/prompts/` 模板，没有创建 `.pi/settings.json`、`models.json`、`auth.json`、SYSTEM.md、扩展或 Skills，没有安装依赖或修改认证，也没有执行00轮。

## 2. Pi 原生行为与 Orca 宿主边界

截至本次核查，Pi 官方文档说明：

- 项目上下文可从当前目录及父目录发现 `AGENTS.md` 等文件；资源加载器/宿主也可改变默认行为。因此从实际仓库或授权 worktree 根开始，必要时显式读 AGENTS，不凭“附加了文件夹”推断 cwd 已改变。
- `.pi/prompts/` 下直接的 `.md` 文件可成为同名 `/命令`。这是文本展开，不是运行脚本，也不会自动切换模型或创建会话。
- 模板支持 `$1` 等位置参数。这里仅用 `$1`，由模板再次校验轮次，缺参就停止；`argument-hint` 只是提示，不是校验器。
- 原生 Pi 终端项目资源须在用户授予项目信任后加载；活跃会话修改模板后可用 `/reload`。上下文文件发现和项目资源信任是不同机制；不要为让模板可见而写入自动信任配置。
- 原生终端提供 `/model`、`/new`、`/resume`、`/name`、`/compact` 等交互命令。它们是用户输入给 Pi 终端的命令，**不是让模型经 Bash 执行的 shell 命令**。

**Orca 中是否暴露这些斜杠命令、模板补全和默认资源加载，尚未实测。** Orca 可能使用 SDK/RPC 和自定义 UI，不能直接等同原生 TUI。优先使用 Orca 界面的模型、新会话、停止、恢复入口；只有其确实支持时才使用对应 Pi 命令。不要为此启动嵌套 `pi` CLI，更不要再安装另一份 Pi 覆盖 Orca 的运行时。

也不能把本指南当成已经验证 Orca 订阅适配的报告。模型可用性及展示名仍按00轮核对，不能硬编码猜测的模型 API ID。

## 3. 已安装的项目提示词

以下文件已位于仓库 `.pi/prompts/`，不是待手动创建的示例：

| 模板入口（支持模板加载时） | 文件 | 用途/停止点 |
|---|---|---|
| `/pov-start` | [pov-start.md](../../.pi/prompts/pov-start.md) | 只做00开工核对，不写业务代码。 |
| `/pov-implement B01` | [pov-implement.md](../../.pi/prompts/pov-implement.md) | 实现指定轮，完成停在review。F轮使用相同入口但必须先通过G-B。 |
| `/pov-review B01` | [pov-review.md](../../.pi/prompts/pov-review.md) | 新会话独立审查，代码只读，只允许保存审查报告。 |
| `/pov-fix B01` | [pov-fix.md](../../.pi/prompts/pov-fix.md) | 回实现会话修复/收束；代码有实质修改必须复审。 |
| `/pov-gate G-B` | [pov-gate.md](../../.pi/prompts/pov-gate.md) | 检查阶段证据，仅申请批准，不自动approved。 |
| `/pov-handoff` | [pov-handoff.md](../../.pi/prompts/pov-handoff.md) | 保存文件交接并停，不自动压缩或切会话。 |
| `/pov-resume` | [pov-resume.md](../../.pi/prompts/pov-resume.md) | 从真实状态恢复，先验证指纹和授权。 |

不要把模板当成后台 Automation；每次发送就是当前会话的一项请求。无需安装 Skills、MCP、子 Agent 插件或任务工具才能使用这套流程。

## 4. 第一次在 Orca 中操作

1. 打开 `E:\Working\PDF-of-View`，选择 Pi Coding Agent。确认该 checkout 是 Agent 工作目录；不要仅把它当附件然后在其他目录写代码。
2. 后端实现会话选择 **ChatGPT订阅 GPT-6.1 Sol**。用户在界面操作，提示词内写模型名不会改变当前模型。
3. 查看 Orca 是否识别项目规则和 `.pi/prompts/`。如果出现项目资源信任提示，先审阅文件再自行决定；本次只添加纯文本模板，没有可执行扩展，不自动替用户批准。
4. 若宿主支持 Pi 模板，必要时通过它支持的重载方式加载，选择 `/pov-start`。只有原生 Pi 终端或确认兼容的界面才直接用 `/reload`。
5. 如果模板没有出现，不要反复尝试不存在的命令，使用下一节普通文本方式。
6. 00结束后先检查未决输入和审查结果；文档已在仓库，**不要再次复制、初始化或覆盖它们**。

若连项目规则是否已加载都不确定，先发送：

```text
请先只读检查：报告你实际使用的工作目录，读取本仓库AGENTS.md和docs/harness/status.json，说明当前轮次以及是否存在.pi/prompts/pov-start.md。
这次不执行任何模板，不安装依赖，不修改配置，不读取认证文件。当前模型身份只按宿主可见元数据报告；不可见就说明不可确认，不猜测。
```

文件被读取可以证明可访问，不证明 Orca 已自动加载斜杠模板。自动加载只能以宿主真实菜单/加载记录/展开行为确认；本次没有做该实际验证。

## 5. 不支持斜杠模板时，直接用这段话

该方式仅依赖 Pi 能读取仓库文件，不依赖宿主命令菜单。例：执行 B01。

```text
请读取本仓库AGENTS.md，以及.pi/prompts/pov-implement.md。
将该模板正文中的位置参数 $1 视为 B01，并按正文执行本轮任务；frontmatter只作为模板元数据，不是shell代码。
先检查真实工作目录、当前状态和B01前置条件。参数未明确或前置未通过就停，不自行选择下一轮。
你是开发Pi，可用当前可用的文件/编辑/命令工具实现授权工作；不要把成品内置Pi的受限领域工具配置误套到开发工具。
此次不授权切换模型、读取订阅令牌、创建后台Agent、安装额外Pi、commit/push或批准阶段Gate。
```

其他操作替换模板文件和参数即可：

- 开工：读取 `pov-start.md`，无需参数。
- 审查：读取 `pov-review.md`，参数为 `B01`，在用户新建的 Astra 会话执行。
- 修复：读取 `pov-fix.md`，参数为 `B01`，回 Sol 实现会话执行。
- 前端：读取 `pov-implement.md`，参数为 `F01`，仅在 G-B 用户批准后，选择 Kimi 3.1 Pro。
- Gate：读取 `pov-gate.md`，参数为 `G-B`。
- 交接/恢复：读取 `pov-handoff.md` 或 `pov-resume.md`，无需参数。

也可以打开相应模板，复制 `---` frontmatter 后的正文到 Orca 输入框，并手动替换 `$1`。未替换的 `$1` 不应被执行成某个默认轮次。不要将 Markdown 模板交给 shell 解释。

## 6. 正确的后端实现—审查—修复循环

### A. Sol 实现会话

确认用户已选 GPT-6.1 Sol、00和前置条件完成后：

```text
/pov-implement B01
```

Pi 应完成本轮并停在 `review`，保存轮次报告、起始状态、diff/文件指纹和测试证据。项目当前已有未提交文档，审查必须区分初始化内容、用户修改和本轮代码，不能把整个工作区都算成本轮新成果。

### B. 新建 Astra 审查会话

在 Orca **新建会话**并选择 GPT-6 Astra，使用同一已稳定的工作树，暂停实现会话继续编辑：

```text
/pov-review B01
```

原生 Pi 终端可通过用户输入 `/new`、`/model` 实现对应操作；Orca GUI 使用其真实入口。只在原会话切换模型不等于独立审查，因为旧上下文仍在。`/fork`、`/tree` 或克隆历史也不能自动保证独立；优先全新会话仅从文件恢复必要证据。

审查要读取本轮新增的未跟踪文件，不能只看 `git diff`。默认不跑测试，以免审查触发写库、联网和费用；如需复现须单独确认副作用。仅允许将报告写入 `docs/harness/reviews/<ID>.md`，不改代码或status。

### C. 回原 Sol 会话修复/收束

```text
/pov-fix B01
```

有实质代码修改就重新独立审查；没有当前指纹对应的有效审查不能 `passed`。轮次通过后停点，由用户决定启动下一轮。保存检查点不等于自动 Git 提交，现有AGENTS要求明确授权才提交。

## 7. 前端切换、Gate 和续跑

**最新覆盖（用户2026-11-03 01:49批准）：**[ADR003](../adr/003-development-vs-release-validation.md)将Windows干净/无预装Node验证移至V01/V02的独立VM和小范围分发；B02/B13/G-B可在有Node的开发机跑真实包，系统凭据实测及授权保留。签名/三端Release产物不提前要求；缺外部输入只阻断依赖操作和对应结项，同轮已授权无依赖子步可继续，不自动越过轮次或Gate。

**此前范围（用户2026-11-02 17:12批准，Windows环境时机现由ADR003覆盖）：**先读[ADR002](../adr/002-platform-validation-and-release-builds.md)。Windows保留原实测；macOS/Debian本阶段代码与独立审查，真实后台/密钥/UI/安装/性能/跨端恢复延期，不再为其机器/目录/凭据会话阻塞B02/G-B/G-F。延期不是passed；B02仍缺完整实现和其余实测，不直接跳B03。V01由GitHub Actions构建三端Release，当前仅有源码CI，构建与真实功能/公开发布分开。

- B13测试与审查完成后调用 `/pov-gate G-B`；检查通过仅为 `ready_for_approval`，不是 `approved`。
- 用户真正回复“批准 G-B，允许进入前端”后，才根据该批准记录阶段状态；模板调用本身不含批准授权。
- 用户新建/选择 Kimi 3.1 Pro 会话后运行 `/pov-implement F01`。Kimi 前端审查也使用新会话和相同只读模板，不需要伪造内置 reviewer 工具。
- 发现后端缺陷走计划中的 Bxx-FIX，回 Sol/Astra；不能在 Flutter 界面绕过契约。
- 上下文变长时先 `/pov-handoff`，确认仓库交接落盘；再由用户使用 Orca 的恢复/新会话操作。在原生终端需要压缩时可用 `/compact`，但压缩摘要不取代仓库证据。
- 新会话运行 `/pov-resume`，review状态只安排审查，blocked状态先核对到期阻塞及同轮无依赖子步，不自动连跑后续轮次。

Pi 会话切换或压缩不会自动回滚工作区文件。误操作、取消或断连后先回读Git/数据库/远端状态，再决定重试；不能重复有费用或外部副作用的动作。

## 8. 工具和授权边界

这里不要求默认 Pi 提供 TaskCreate、TodoWrite、EnterPlanMode、ExitPlanMode、delegate_agent 或浏览器/桌面工具。宿主确实提供时可按其权限使用，否则用本仓库状态、报告、普通文件和命令完成流程；Windows缺少原生UI工具就请求人工验证；macOS/Debian按ADR002延期，不因此索取当前实机，不报告未执行的验收通过。

Pi 默认并不逐工具询问批准。提示词中的“等待批准”“代码只读”是工作约定，不是OS沙箱；要获得强制只读或隔离，需要宿主真正提供并启用权限限制。不得为项目模板安装未知扩展来模拟安全控制。

不在仓库硬编码 provider/model ID、认证回调或令牌；不生成自动信任配置，不创建替换 Pi 默认系统提示词的 SYSTEM.md，不把开发会话分享/导出当成默认交接。交接只保存必要、脱敏的项目事实。

## 9. 核查来源与适用范围

2026-11-02读取以下 Pi 官方文档正文：

- [Prompt Templates：Markdown模板、位置参数、项目信任、reload](https://github.com/earendil-works/pi/blob/main/packages/coding-agent/docs/prompt-templates.md)
- [Terminal Usage：模型选择、会话、压缩和交互命令](https://github.com/earendil-works/pi/blob/main/packages/coding-agent/docs/usage.md)
- [Configuration：AGENTS发现及.pi目录职责](https://github.com/earendil-works/pi/blob/main/packages/coding-agent/docs/configuration.md)
- [SDK：宿主可覆盖资源加载和会话边界](https://github.com/earendil-works/pi/blob/main/packages/coding-agent/docs/sdk.md)（沿用此前已核查资料）

以上是上游当前文档行为，**不是 Orca 所捆绑 Pi 版本的兼容性认证**。模板已创建并做静态检查，未在 Orca 中实际加载或执行；以00轮真实环境核对结果为准。设计快照和22轮顺序保留，平台门槛按用户批准的ADR002调整。
