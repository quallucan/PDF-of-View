# GF 前端门禁：登记用户对 FE3 fix4 的批准

**用户原话（2026-12-02，UTC+08:00，本会话）：**

> 我批准 PDF-of-View 前端门禁 GF，批准对象为 FE3 fix4，ZIP SHA-256：9403f7609d64e4cce4dcee19094fe3d75b7880f26aaaa9f3d55b7ca1644a34d2。本版以阅读功能完整、可用为目标。下一版将根据用户使用需求和体验改进前端布局和视觉体验。不回退 FE1–FE3。请登记批准，核对 GF done / V1 ready 后停止。本次不授权论文外发、真实模型调用或发布。

**决定：`GF approve`。** 决定人是用户；登记人为 Orca/Pi 会话 `8aea5f74-3fbc-4e21-a7f3-4692b2ea7994`。所批对象是 [00078 GF 申请](GF-20261202-8aea5f74-request.md)中的唯一候选 `fe3-20261202-01a22d9e-fix4`，不是其他构建或下一版本。申请记录 SHA-256 `1adbf56830fca228341027a5a36706c66ca08bc1a76aab7d595264d0078783a2`。

**候选复核：** `reading-lite/dist/fe3-20261202-01a22d9e-fix4/ReadingLite-win-x64.zip`，37,544,031 B。本次重算原始 ZIP SHA-256 为 **`9403f7609d64e4cce4dcee19094fe3d75b7880f26aaaa9f3d55b7ca1644a34d2`**，与用户原话、[00076 送审](FE3-20261202-01a22d9e-fix4-submit.md)、[00077 独审接受](FE3-20261202-8aea5f74-fix4-accept.md)及 00078 请求一致。三份记录的 SHA 与事件一致；展开目录 258/258 个文件路径与 SHA 匹配，程序清单 257 项匹配。HEAD `419323634caa5a0141882bf9567b378fd05209ee`，壳、构建脚本及 12 个直拷应用模块的指纹相符。

- 仓库根运行 `python reading-lite/harness/flow.py status`，退出 0：`current=GF`、`GF=awaiting_user`，FE1–FE3 均 `done`，V1/GR 均 `locked`，事件末项为 `00078 request`。
- `python reading-lite/harness/corpus.py list` 退出 0，8 篇样本的 SHA/大小摘要与 00078 相同。本次只核对身份，未重跑功能。真实样本的本地选取、定位、恢复，以及固定回答的适用范围和未测项均沿用 00078，不作真实模型或新平台验收。
- `python reading-lite/harness/flow.py check GF approve` 退出 0，预检投影 `GF done`。随后只登记本决定并回读 `status`；`V1 ready` 不表示 V1 已开始或通过。

本版按阅读功能完整、可用的目标接受前端；布局与视觉改进留待下一版依据用户需求和体验安排，不回退 FE1–FE3。未授权论文外发、真实模型调用或发布，也不开始 V1、不提交或推送。
