# Reading Lite：新版开发入口

> **PDF-of-View 活动流程：** [前后端两阶段与人工门禁](FLOW.md)，从 `/pov-start` 开始。旧计划/早期 L1–L3 仅供复用与样本背景；活动轮次、权限、命令顺序以 FLOW 为准。

决策：2026-11-28 用户批准同仓独立线。活动目标是 `reading-lite/`，不是 B09 FIX-3。旧开发轨暂停（非通过、非删除）。首个问题不是再做一套通用测试平台，而是让用户选择的一篇普通论文真的出现在阅读窗口。

## 保留清单：按调用点取用，不直接移植整个 Host

| 复用对象 | 具体入口 | 新线用法／限制 |
|---|---|---|
| 已可操作的 Windows 样机 | `reading-lite/ui/ReadingLite.cs`、`app/host.mjs`、`start.cmd`、`build.mjs` | 原生选文件、分栏阅读、私有 stdio、打包继续用。已有固定答案演示不是任意文章生成。 |
| PDF 与定位 | `app/pdf.mjs`；`services/parser-worker/src/{pdfjs-text,coordinates,layout}.ts`；Host 的 PDF 预检及 `parsing/worker-client.ts` | 已能解析数字 PDF 并定位引文；不能原样继承“一个控制字符拒整篇”或把整篇发送预算当导入预算。尽量在轻量 profile 内扩展；勿改变旧 profile 的含义。 |
| 文件、书目、历史 | `storage/blob-store.ts`、`storage/safety.ts`、`library/metadata.ts`（均在 `services/host/src`）；`reading-lite/app/{store,presentation}.mjs` | 保留不可变附件、稳定 ID、第一署名机构和 SQLite 小表。只由固定程序存取，不搬旧 `LibraryDatabase` 的分析事务链。 |
| 模型及卡片 | `reading-lite/app/{reader,pi-once,pi-worker,card}.mjs`、`docs/design/reading-lite/first-card.prompt.md` | 保留 Pi 供应商接口和选中文章/历史的限定上下文，首轮纯 JSON、无工具。固定 provider 只作离线对照，不据此声称真实模型可用。 |
| 样本及可复跑测试 | `reading-lite/test/{card,library,pi}.test.mjs`、`windows-smoke.mjs`、`test/NativeSmoke.cs` | 已有 25 项离线测试与原生演示烟测；后者只点演示按钮，不能代替真实文件选择器。 |
| 只作参考，不依赖 | 旧 B09 自动二次修复、W2、AttemptLedger、正式九叶、22 轮计划及所有 grant | 不作为轻量开发前置，不迁移旧失败为新成功。旧 R70/旧 Gate 结论不改。 |

## 启动顺序与退出条件

**L1 · 首个迭代，当前 RED：真实论文导入与选中。** 自有临时库先导入演示，再以用户本地提供的 `2210.14109v3.pdf` 导入。已观测 SHA-256 `aeff0ccc3e091dbbbb074ada8ff3618db7047facd8a6e189071eb19a280b898a`，55 页；当前包报 `INVALID_PDF_TEXT`。文件位置由使用者给出，不提交原论文、不联网再取。实现者先复现，再改轻量解析/导入：原始 PDF 不动；受影响片段降级、可定位，不伪称可靠逐字引文；支持按页/按需处理长文，保留合理资源上限和明确错误，不用简单取消所有限制。模型输入限制仅在用户发送时检查。验收：包内实际 Host 得到新文章 ID、列表出现、打开后 SHA 匹配；真实 WinForms 用“选择 PDF”后看到该文、55 页、非演示的可读文本及零轮历史；重开仍在。失败时持续显示文件名、失败阶段和当前仍显示哪篇。保留演示和一个明确失败对照，测试不写原库。**本次只建立门槛，未修复此缺陷。**

**L2 · 阅读基本闭环。** L1 通过后再用一篇明确获准的论文：首卡→点击原文→本篇追问→关闭重开。离线样本必须标替身。真实 Pi/供应商生成须单独确认模型、允许发送的范围、时窗/费用；每次用户动作只生成一次。模型不得写库或运行工具。首卡校验见 [v0.2](../../docs/design/reading-lite/design-v0.2.md)。

**L3 · 再扩展。** 用户实际用过 L2 再决定摘要逐句翻译、章节/选区、声明式 Skill、本地导出/恢复。保留稳定 ID 和归档格式，S3 接口后置；不把下载、三端发行、云端配置作为此次前置。报告 ZIP、解包及专用前置的实测体积，30 MB 是期望而非硬限。

## 可执行检查（仓库根，Windows 开发机）

```powershell
# Python 3.11+；使用受信的本地构建包；默认演示正对照。
python reading-lite/harness/import-check.py
# 须提供真实本地路径；出错退出 1，不把旧文章当成功。可传 --zip 指向新构建。
python reading-lite/harness/import-check.py --zip '本次构建的ZIP路径' --pdf '用户给出的PDF完整路径'
```

构建新测试包、跑三组局部测试及原生 EXE 的命令见 [样机 README](../README.md#离线复现)。本脚本只验证实际 Host 的 import/list/open，不检验窗口选区、页面原生渲染或模型。每个迭代只记录简短的版本、命令、实际结果、缺口；诊断失败不是产品失败，没跑的不记通过。不自动 commit/push、清理用户文件、扩权或重启旧轮。

**活动开工方式：** 在 Orca Pi 项目会话输入 `/pov-start`。按 FLOW 逐步执行 P0、BE、FE 及门禁；不直接跳到早期 L1。

## 封存定位

工作树外本地归档：`C:\Users\yjp13\.proma\agent-workspaces\default\workspace-files\PDF-of-View-archives\PDF-of-View-pre-reading-lite-20261128.7z`。SHA-256 `efe5ecbbbf7345c434d2d73c22bf202d7740ed1874400cd636960e01a31690c5`。7z 完整性测试通过，122895 个文件条目，包括历史 Git bundle、工作树源码及未跟踪工作、筛选后的旧验证文本和离线样机 ZIP。不是全盘镜像；凭据、PowerShell、本地库、依赖缓存和重复历史二进制包不随归档。原目录未删除。

本地验收样本统一投入 [sample-papers](../../sample-papers/README.md)，按活动 FLOW 的样本矩阵使用。
