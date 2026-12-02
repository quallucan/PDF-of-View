# V1 RC1 · 实包冻结（先于新包运行）

2026-12-02（UTC+08:00），V1 执行会话 `8aea5f74-3fbc-4e21-a7f3-4692b2ea7994`。依据 [00080 begin](../../records/V1-20261202-8aea5f74-begin.md)；本文件是本地验收输入，不是流程事件、提交或批准。

- 先在 **GF 基线 ZIP**（`9403f7609d64e4cce4dcee19094fe3d75b7880f26aaaa9f3d55b7ca1644a34d2`）分别运行 `python -B reading-lite/harness/corpus.py import <SHA> --zip <GF ZIP>`。L 退出 **1**，确为 `import: PDF_PAGE_LIMIT`，无目标版次；N 退出 **0**，读回本篇 SHA、版次 `452da584-eb38-40e9-9440-2bfd5aa822cb`、9 页 / 925 块 / 0 轮。两个独立临时库已回收。此处是业务正反例，不是 V1 新包实测。
- 从仓库根用 GF 已核 `ReadingLite/runtime/node.exe` 运行 `reading-lite/build.mjs v1-20261202-8aea5f74-rc1`：**退出 0，18.04 s**，新建目录，未重用或改写 GF 包，未改任何产品源。版本标识 `v1-20261202-8aea5f74-rc1`，HEAD 和输入见 begin。
- **本轮唯一受测 ZIP**：`reading-lite/dist/v1-20261202-8aea5f74-rc1/ReadingLite-win-x64.zip`，**SHA-256 `964ba079896b9adbb10a342a7041d9b94cb3c2eed5c3b498c4f688447c3679fa`**。37,544,028 B；展开后 100,389,069 B；258/258 路径和 SHA 与构建目录一致，清单对自身以外的 257 项逐一匹配。GF 与 RC1 路径集合相同，内容仅 `ReadingLite.exe`（RC1 `7288d628c1eb5fcc5a2a529db894265059344d288f4c18c911550d53669d9a65`）和 `program-files.json`（`bbf9f6cf367e83079a96f465982eb67e60bb41bdb7d53c3dc43edabdffd18274`）不同。不能借用 GF 指纹充作新包。
- 冻结 `00080` 的 8 篇和正反例，不新增/替换：样本表 `sha size\n` 排序摘要 `0d66f4a36f090077181105d28a9eba2fda54a2275d1fbd080de1002b51ac721a`。现在开始用**上述 RC1**实测：本地导入预期 7 成功 / L 超限；实窗预期普通 N、55 页 A 可定位，L 不误切；重开不新增、页卡/同篇追问/归档往返及失败引导按 begin。不把演示内容当论文质量。另读临时 Host 的 `capabilities`，预期固定路由、0 工具、无外部交换。真实内容测试仍未获授权，禁止执行。
