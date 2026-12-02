# FE1 fix1 独审：accept（R2 原生图书馆与原文）

2026-12-01（UTC+08:00）。独审会话 `8aea5f74-3fbc-4e21-a7f3-4692b2ea7994`，曾记录 FE1 退回，未参与产品实现或本次驱动整改；实现会话 `01a22d9e-0cd4-7631-90d2-de32dbaadf85`。**接受 FE1 的 R2；两项退回条件已实测关闭，无遗留阻塞。不代表前端门禁或发行通过。**

## 复审对象与指纹

- 仓库根 `E:/Working/PDF-of-View`，HEAD `419323634caa5a0141882bf9567b378fd05209ee`。`reading-lite/` 为未跟踪工作，另按文件实算 SHA-256。新版事件 `00050/00051/00052` 与[退回](FE1-20261201-8aea5f74-reject.md)、[整改 begin](FE1-20261201-01a22d9e-fix1-begin.md)、[整改 submit](FE1-20261201-01a22d9e-fix1-submit.md) 逐一匹配；本次审的是 `00052`，记录 SHA `6a1714de1ae5e589eda01d15cbc5aa354df2fed0abcab300dd15084a2a8a1852`。整改提交以追加说明纠正原 RED 声明，没有更改原记录。
- **R2**：`reading-lite/dist/fe1-20261201-01a22d9e-r2/ReadingLite-win-x64.zip`，37,524,451 B，`2ded926820e1308976ea0460a7e2d3db2e2a39e47eb99e79f4c6d4a6703325fc`。**BASE** 仅作同一 FE1 矩阵的负对照：`reading-lite/dist/be4-20261201-01a2235d-fix1/ReadingLite-win-x64.zip`，37,523,853 B，`60473d54054e2db307fe42dc8608428d58ab8bc3d0e0b25b86cecf197f7281ac`。
- `reading-lite/` 下的 `test/NativeFe1Smoke.cs` = `29b814ea8a384d61e6318a20d9598be85b0761a728ade6a17e17479127637c08`；`harness/fe1-check.py` = `6e7a4a5f8c95ca8ccf8f9a5301c12b09cef9f0a3dba54b0ded6122b872eb8243`；`README.md` = `24a73e300b1db0f04f9f5c6eef99271c726f995896a9358882dabe4906161ef5`。产品壳 `ui/ReadingLite.cs` 仍为 `3b25876610fa1f986a0646fd51b380ff153084781c6c4273df8d1e9824b122f9`。`build.mjs`、`QUICKSTART.txt`、原生演示驱动及其包装器仍与原送审/冻结指纹一致。
- 本机 `zipfile` + SHA-256 检查退出 0：R2 的 257 个文件与候选目录逐项匹配，共 100,332,449 B。与 BASE 文件集合相同，内容差异仅 `ReadingLite.exe` 和 `开始使用.txt`；R2 EXE 为 `32cb884e90253fdbb27bcddb9c5cca4ca1e923bce64f16cea5ea0e9c6a2ab10a`。唯一 PDF 是 1,947 B 自造演示，无样本目录、八个登记样本的同字节副本、测试库或原生测试驱动。实测后重核两包、壳及整改源指纹未变。

## 发现、严重度与可复现验收

|上次发现|本次亲验及判定|
|---|---|
|高：BASE 的启动超时被当作三项业务 RED|**已关闭**。同一驱动源码、包装器、编译参数和样本，依次跑两个已核包；均认出本进程主窗并校验各自标题。BASE 在真实选择器、失败、重开和正文核对全部走到之后，才以三个预期业务码退出 1；R2 在相同断言上退出 0。没有把 `MAIN_WINDOW_NOT_FOUND` 或任意非零值算作业务 RED。|
|中：N/A 只查页、块标签，不能证明原文可读|**已关闭**。实际 RichEdit 文本与包内 Host 的非空 clean、可精确引用块匹配：N 为第 1 页 `b1`，A 为第 4 页 `b809`；错块 ID 和空串均被拒绝。独审另按**窗口显示的 version** 回查同库同包 `page`，按行首的页/块边界比较整块文本（仅统一换行），两篇均完全相等。A 的 `b770` 局部异常标记仍在，未被当作正常块。|

**冻结样本和实际覆盖。** 从仓库根在实测前后运行 `python reading-lite/harness/corpus.py list`，退出均为 0；8 个 SHA 和字节数完全相同。只将以下三篇选入真实文件对话框；另五篇未作 FE1 实窗验收。

|输入（SHA-256）|R2 实窗结果|
|---|---|
|N `72431d26489450db993513a92320d0f73180b66c9e155ea7efc8e140bb834ba3`，4,420,121 B|9 页、10 个范围项；当前 SHA 正确、0 轮，没有演示卡。正常块正文核对通过。|
|A `aeff0ccc3e091dbbbb074ada8ff3618db7047facd8a6e189071eb19a280b898a`，8,710,823 B|55 页、56 个范围项；当前 SHA 正确、0 轮。正常块可读，局部异常就地标为不供精确引用，重开仍见。|
|L `69baf9bc753f5f57de496d45a74faee9f3afaee13df50e7b8228db1a9aa769fb`，5,722,151 B|触发 `PDF_PAGE_LIMIT`，状态含实际所选文件名、解析/导入原因及当前 A 版本，1.2 秒后仍在。A 的 SHA/55 页未被切换；重开仅演示、N、A 三项，不再提供 PDF 即可从列表 A→N→A，样本均为 0 轮。|

**复现路径与退出码。** Windows x64 `10.0.26200`，Python `3.13.12`。命令在仓库根串行运行；ZIP、N、A、L 各为上列完整值，作为独立 argv，不拼接 shell。每次用新建 `%TEMP%` 目录和空测试库。

1. `python -B reading-lite/harness/fe1-check.py --zip <BASE> --normal <N> --target <A> --over-limit <L>`：**1**，44.1 s。编译后打印的包、驱动源、包装器 SHA 均匹配，标题期待 `Reading Lite`。先得到 `CONTENT_MATCH N b1 page 1; A b809 page 4; wrong-block/empty controls rejected`，再得到 `FE1_RED DEGRADED_MARKER_MISSING,IMPORT_FAILURE_DETAIL_MISSING,REOPEN_DEGRADED_MARKER_MISSING`。
2. 同命令只换 `<R2>`：**0**，47.1 s，标题期待 `PDF-of-View`；同两项源 SHA、同 `CONTENT_MATCH`，继而 `PASS FE1 real WinForms/OpenFileDialog`。最终回报的三样本 SHA 与输入一致。上述两次使用相同的**驱动源码和编译参数**，不宣称分别编译的驱动 EXE 字节相同。
3. R2 独审补充抽查（不替代步骤 1–2）：临时外部探针编译 / 运行 **0 / 0**，源 SHA `36c515b9abf2261b3a2a47475d4677e8e31e57282441a45ca01c200d82bc6cc3`。复核方法：从空库依次选 N/A，读各自主窗版本、RichEdit 及范围框；确认版本不同、默认范围索引 0 为可提取文本，且存在对应页项。关窗后以所读版本调用同包 Host `page(version,1/4)`，核回传 SHA/版本、页数、clean 和引用资格，再与同页 `b1/b809` 边界内正文比较。全程无生成，未输出正文或文件名。
4. 核验过的 R2 随包 Node `v24.22.2` 运行 `reading-lite/test/windows-smoke.mjs fe1-20261201-01a22d9e-r2`（不加 `--stage`）：**0**，真实进程 `47480 → 109948`，自造演示的第 1 页 `b4` 精确选区在重开前后均正确，重开两轮，临时库 40,708 B。该项是额外正对照，不计入真实论文覆盖。四组离线回归 64/64、0 skip 是整改提交方的结果，本次独审未重跑。

**边界与停点。** 各次专属临时目录已回收；未改产品或仓内测试、未操作正式库、未访问凭据、未外发、未调用真实模型、未提交或推送。结论限本机 Windows 的实际原生控件与上述冻结矩阵，不是逐字审阅整篇、人工视觉评测、干净系统、其他平台或发布验证。新版 `flow.py status` 两次均为 `current=FE1 / review`（退出 0）；`python reading-lite/harness/flow.py check FE1 accept` 退出 0，只预检 `FE1 done`。本记录仅供 `record FE1 accept`，回读状态后停止，不开始下一单元。
