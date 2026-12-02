# V1 RC1：已测结果与阻塞（working，未送审）

2026-12-02（UTC+08:00），V1 执行会话 `8aea5f74-3fbc-4e21-a7f3-4692b2ea7994`。**结论：**新包在本机 Windows 上完成导入、阅读、持久化和恢复的离线主矩阵；两项定向时序未建立有效观察条件。真实供应商、真实论文答案和原 Skill 纠错成本均未测。不满足 V1 的送审条件，不是独审或发行报告。

## 候选与包装

[00080 begin：样本与预期](../../records/V1-20261202-8aea5f74-begin.md) → [RC1 冻结单：基线正反例、命令、构建和实包指纹](candidate.md)（该单 SHA-256 `ab8fe505998e12927b93b256325c2275f76da4e9bc7367321fed1033b5db86d7`）。下列结果均为本轮实测，除非明确标为历史对照。

- 本轮唯一 ZIP：`reading-lite/dist/v1-20261202-8aea5f74-rc1/ReadingLite-win-x64.zip`，SHA-256 **`964ba079896b9adbb10a342a7041d9b94cb3c2eed5c3b498c4f688447c3679fa`**。GF 原包为 `9403f7609d64e4cce4dcee19094fe3d75b7880f26aaaa9f3d55b7ca1644a34d2`，未替换。两者不是同一 ZIP。
- **下载包大小 37,544,028 B，解包后逻辑字节 100,389,069 B**（约 37.54 MB / 100.39 MB，十进制；未实际联网下载，不是磁盘分配大小）。构建 `sizes.json`、ZIP 成员和展开目录三方核对；258 项，清单覆盖除自身以外的 257 项。全路径与 SHA 排序摘要 `a2e77719881dc938343307e6a73762ac606ab0e6d491f08c30b758cbc8cd93b1`，验前验后一致。

|展开后口径（互不重复）|逻辑字节|
|---|---:|
|随包 Node：`runtime/node.exe` 93,922,624 B + `runtime/LICENSE` 160,555 B|94,083,179|
|专用 `node_modules/`：PDF.js 4,915,903；pdf-lib 532,317；Ajv 124,294；本项目私有契约 42,408|5,614,922|
|`app/pi-worker.cjs`（打包的 Pi 路由等，不额外安装 Pi）|326,818|
|上述随包运行时、模块和 worker 小计|**100,024,919**|
|其余应用/服务、界面、清单、说明、第三方 notices 等及唯一自造演示 PDF|364,150|

上表最后两行相加等于解包总量；小计不再重复计入。未使用系统 Node 充作零体积依赖。Windows x64 `10.0.26200` 开发机，已有系统 .NET Framework 4.x / WinForms（64 位 Release 值 `533509`）；本次无新增系统前置字节。Python、系统 csc 与已有仓库依赖用于构建/外部测试，不是安装到目标机的应用依赖。用户库不计入 ZIP：演示导入、1 卡 1 问后关库另有 **40,708 B**（4 个文件，其中 SQLite 32,768 B）。本机实窗运行不代表已在干净 Windows、物理断网、macOS 或 Debian 验收。

**许可与数据边界。** 自有 `LICENSE` 同仓库，保留 `Copyright (c) 2026 quallucan`，不以此覆盖第三方。包有运行时许可、pdf-lib 许可与 17 个 `notices/` 成员（含 JS 清单）。清单的 7 项名称/版本/许可与实际依赖元数据相符；6 项包根有许可证，副本逐字节相同；Pi 1.4.0 的包根没有该文件，用已登记的 `pi-1.4.0-LICENSE.txt` 核对。PDF.js、CMaps、Foxit、core-js、pako 等单列通知对仓内许可输入一致。此核对不是完整法律清关、签名或发布许可。包内唯一 PDF 为 1,947 B 自造演示；任何 ZIP 成员的 SHA 均不等于 8 篇用户样本。无测试库、用户归档或驱动入包。

## 同一批论文：失败、改善、剩余限制

从仓库根以独立 argv 运行（`Z` 为上列 RC1，`N/A/L` 为 begin 中冻结的完整 SHA）。`python -B reading-lite/harness/corpus.py import all --zip Z`：**退出 1，84.69 s，7 成功 / 1 失败**。每篇各用自己的临时库；成功是 `import/list/open` 读回本篇 SHA、新库中的目标版次、非空正文块和零历史，并非读回之前导入的演示。

|样本 SHA 前缀|P0 历史基线（00003）|本轮 RC1：页 / 块或实际错误|本轮 version|
|---|---|---|---|
|`aeff0ccc3e09`（A）|`INVALID_PDF_TEXT`|55 / 14,994|`56ecd01b-1446-4d27-9649-344975b057db`|
|`69baf9bc753f`（L）|`PDF_PAGE_LIMIT`|仍拒绝：`import: PDF_PAGE_LIMIT`|无|
|`1d52069c6922`|`PDF_BLOCK_LIMIT`|7 / 4,431|`a2f597df-3e8f-47c4-915b-8782195dc953`|
|`72431d264894`（N）|成功|9 / 925|`fc44a32c-19f1-4814-a9bc-9d7f147a3a4c`|
|`b0fb2be79a2a`|`INVALID_PDF_TEXT`|9 / 2,688|`0e5b60d9-e190-4f09-9db0-3e0270d44601`|
|`c6be61a372d8`|`INVALID_PDF_TEXT`|20 / 3,283|`64eccee1-6fca-41ae-98c6-261a8a62411e`|
|`d849f4709ed2`|`INVALID_PDF_TEXT`|19 / 3,376|`035e2d2c-c0e6-439b-8795-bd8eb53da36d`|
|`7bdaa82e1b70`|`INVALID_PDF_TEXT`|18 / 2,231|`fc4d8c29-e9e2-473a-98b5-42a6a8795ab2`|

即 P0 的 1/8 成功改善为 7/8，符合此前已获接受的解析改进，不冒称是 V1 修复。八篇只作本地验证，不输出原文，不据块数推断抽取质量或论文回答正确性。

## Windows 功能与离线历史

|RC1 命令（仓库根）|结果|观察|
|---|---|---|
|`python -B reading-lite/harness/fe1-check.py --zip Z --normal N --target A --over-limit L`|**0**，66.39 s|真实系统选择器依次导入 N/A，窗口 `b1/p1`、`b809/p4` 的正文匹配 Host；拒绝错块和空控件。A 局部异常可见，L 超页失败后不误切，重开选回，N/A 均 0 轮。|
|`python -B reading-lite/harness/fe2-check.py --zip Z --normal N --target A`|**0**，99.25 s|演示上主动选页生成中文卡、点引文选中第 1 页 `b4`、同篇追问、取消与显式新 ID 重试，重开不新增。合成件能区分整篇无文本、选页无文本及已有文本但无可靠引文；真实 N 只有本地 `FIXTURE_SAMPLE_ONLY`，A 只读，不借用演示答案。|
|`python -B reading-lite/harness/fe3-check.py --zip Z --normal N --target A`|**0**，120.07 s|设置及发送范围、四项人工书目、新窗口恢复通过；所选快照 4 来源 / 4 轮 / 8 对象，恢复后演示 2 轮可定位，N/A 各 0 轮，原库不被覆盖。独占清单外便笺不阻塞；重复导出和临时移走必需文件均给出原因。|
|`<RC1 随包 node> reading-lite/test/windows-smoke.mjs v1-20261202-8aea5f74-rc1`（不加 `--stage`）|**0**，19.48 s|仓外中文空格目录解压；产品子进程 `PATH` 为空，真实 WinForms 进程 **119880 → 59708**。关闭重开仍 2 轮，原句可再次精确选中，问题和答案仍可读。未修改机器网络配置。|
|`<RC1 随包 node> --test --test-concurrency=1 --test-reporter=tap <card.test.mjs> <pi.test.mjs> <library.test.mjs> <be1.test.mjs>`|**0**，64/64，0 fail、cancelled、skipped、todo；33.65 s|前两组运行仓内源码；后两组同字节测试文件在临时镜像加载 RC1 实际解包，`LITE_BUILD=v1-20261202-8aea5f74-rc1`，不用候选构建目录作库。固定 SSE/协议不是线上质量样本。|

## 两项补测未能裁决，不以主矩阵覆盖

- **有中间取消，再主动点一次**：`python -B reading-lite/harness/frozen-cancel.py Z <RC1完整SHA> out` **0**。双击时窗 500 ms，R2 在 1288.51–1289.08 ms 投递；三条不同记录顺序为 `40c7fabb… / cancelled → 6c01c44e… / cancelled → ec723101… / ok`，关窗后 Host ID 与导出一致。**窗内结果未证**：同脚本 `in` 退出 **2**，取消且可用已在 644.36 ms，R2 723.25–723.92 ms；已有短等待 `frozen-cancel-priority.py … in` 也退出 **2**，可用 751.13 ms，R2 771.28–771.37 ms。均为 `TIMING_NOT_ESTABLISHED`，没有建立合法窗内单击，不能记为漏重试或通过；到此停止同类重试。
- **无中间取消的延迟双击**是另一条路径。`python -B reading-lite/harness/fe2-double-check.py --zip Z` 单次退出 **1**（22.44 s）：`DOUBLE_ACTIONS disabled=True reenabled=False current=False`，继而 `DOUBLE_ACTIONS_TRANSITION`。未取得恢复可用、第二击有效投递和最终 ID 计数的整套证据；不是已证 `RETRY_DOUBLECLICK_DUPLICATE`。未再试。两项均不得用 GF 旧包记录代替本次实测。应待有新的本机调度/负载证据，保持同一 RC1 和原 500 ms 判据，重新取得真实投递和持久化 ID，不延长系统阈值或暗换产品。

## 强制阻塞与停止点

1. 仅对从 RC1 解包的空临时库运行同包 Host `list → capabilities → list`，退出 **0**，两次列表为空：`kind=fixture`、`provider=reading-lite-offline`、`model=fixture-v1`、`tools=0`、`maxRequests=1`、`externalExchange=false`。它没有可从当前产品启用的真实受信交换/凭据通路。**真实首卡、同篇追问、逐条回查实际答案的引文/单位/条件、与原 Skill 同范围的人工纠错成本，全部未测。** 真实数据导入、演示的固定引文、协议测试均不能满足此项。
2. 解除这一阻塞须先由用户明确单篇 SHA 与允许页段/内容及历史范围、供应商/模型、绝对时窗、调用数和费用上限，以及原 Skill 对照的允许方式；还须有受信的可测路径和人工回查基准。仅获调用授权不等于可以改包接网，更不等于已通过；若涉及新产品接入或新包，必须先明确变更范围、重新绑定候选和受影响证据。不要发送凭据给开发会话，不自动使用任何旧授权。
3. `corpus.py list` 前后均退出 0、同 8 篇、集合摘要不变；验后复算 GF/RC1 ZIP、RC1 展开目录、壳和应用模块。各探针对应的临时库、归档和临时解包已回收；RC1 目录仅含程序、ZIP、`sizes.json`。未改产品或论文，未读凭据、外发、安装、调用真实模型、提交/推送或发布。

最新事件仍为 `00080 V1 begin`；`flow.py status` 读回 `current=V1 / working`、`GF=done`、`GR=locked`。本文件只记部分验收，无 `check submit` / `record submit`，无自审。续接先核[交接](../../HANDOFF.md)、原角色、指纹和新增授权，不重复 `begin`。
