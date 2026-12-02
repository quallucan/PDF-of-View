# FE2 fix1 独审：reject｜不能把零个可引用块判成没有文本层

2026-12-01（UTC+08:00）。独审会话 `8aea5f74-3fbc-4e21-a7f3-4692b2ea7994`；曾审查上一版，未参与本候选实现或整改。实现会话 `01a22d9e-0cd4-7631-90d2-de32dbaadf85`。**本次仅有一个产品阻塞项：全文范围中确有抽取文本、但所有块都只能展示时，即时与重开历史仍给出整篇无文本层的提示。** 不是取消、范围重试再次失效，也不是产生了不可靠答案。

## 阻塞发现与可复现验收

**中｜上次 R3 的空页原例已修，全篇判断仍不完整。** 在空临时库，用真实文件对话框选入一页本地合成数字 PDF（1,150 B，SHA-256 `f6550e9e3393ee3f509d9db6d6bc7697732101e2170d6585a26a3c33ea0e9277`）。唯一文本块含正常字符及一个私用区字形；窗口能读到正常字符，并在块旁标明「不供精确引用」。保持默认全部范围，点击生成一次，关闭并重开同一库：

|观察点|fix1 实际结果|
|---|---|
|选入后|范围框索引 0，0 轮，原文前缀可见，异常标记可见。|
|即时失败|状态为「未提取：本篇没有可用文本层」，建议换数字 PDF。|
|重开后|原文仍可见；失败历史仍写「没有可用文本层；请换数字 PDF」。|
|同包 Host 回读|`status=partial`，1 页、1 个非空块、1 个 `degraded`、0 个 `quoteEligible`。仅 1 个 `page=null / failed / NO_EXTRACTABLE_TEXT`，0 条引文。拒绝生成是正确的，错误是给用户的原因。|

**根因及整改边界：** `app/store.mjs:38–45` 保留文本并禁止精确引用；`app/reader.mjs:25,100` 检查的是**筛过引用资格之后**的块集合。`ui/ReadingLite.cs:415–423` 和 `app/presentation.mjs:16,107` 的说明只区分选页/全部，因而把全部范围的零个合格块一律解释为没有文本层。fix1 已补足选页维度，尚未区分「未抽取」和「已抽取、无可靠证据」。

**重送验收：** 对照 (a) 冻结的全无文本栅格件，(b) 冻结混合件的空白第 2 页，(c) 上述全篇仅有降级块的合成件。即时状态及**关窗重开后的原轮历史**均须说对原因和范围。对 (c)，应说明已有文本可展示，但本轮没有可可靠引用的块；无法证实没有文本层时不要下该结论。三种情况都不得把失败当作答案、启动 OCR、自动重试或放宽引用资格。不要求改变历史库结构或恢复降级块为证据。R1、R2 和点读对照继续保留。

## 上次四项的复核结果

|上次发现|本次判定与依据|
|---|---|
|R1 高：重试恢复旧范围|同驱动在退回包复现 `RETRY_RESTORED_OLD_SCOPE`；fix1 同题改页重试成功。独审另在六条种子历史后**同时改页和问题**再点重试：同包 Host 只多两轮 `ALL/failed/SCOPE_TOO_LARGE → 1/ok`，ID 不同，第 8 轮保存新问题而非旧问题，成功后重试按钮消失。此项关闭。|
|R2 高：一次双击多建轮|独审定向激活实际 EXE 的同一按钮，第二次在按钮重新启用且仍在系统 500 ms 时窗内。退回包间隔 274 ms：初次→单击→连击后→稍后单击的累计轮数为 `1→2→4→5`；fix1 间隔 286 ms：`1→2→3→4`。Host 均为不同 ID 的本地无文本失败轮。主驱动另验证取消后的首次立即重试。按钮处理层修复已核实；系统鼠标输入层的 4/3 对照来自提交方，非本次亲测。|
|R3 中：把单页失败当成整篇无文本|混合件 `partial`，第 1 页 7 个可引用块、第 2 页 0 块；fix1 实窗和重开历史已明确只说第 2 页，没拿第 1 页当答案。全无文本件仍正常拒绝。**仅上述全文全降级分支未关闭。**|
|R4 中：仅改下拉框不能证明点读|已核实“选第 1 页→主动生成→按页中文卡→精确定位 `b4/p1`”，同包 `locate` 回查一致；混合件第 2 页主动生成实际失败、无成功引文，不能显示演示卡。此项按**用户主动发起的按页阅读**关闭，不宣称逐章精读或真实供应商质量；A 只改范围没有生成。|

## 候选、样本与命令

- 根 `E:/Working/PDF-of-View`；HEAD `419323634caa5a0141882bf9567b378fd05209ee`，`reading-lite/` 是已有未跟踪工作。新版事件 `00056` [退回](FE2-20261201-8aea5f74-reject.md)、`00057` [整改 begin](FE2-20261201-01a22d9e-fix1-begin.md)、`00058` [送审](FE2-20261201-01a22d9e-fix1-submit.md) 的记录哈希均匹配；本次提交记录 SHA `0523c032dca51d67b9509c09e87becbee57c1aeb5bbbef0f84f94118cbc5d6f0`。
- 唯一候选 **fix1**：`reading-lite/dist/fe2-20261201-01a22d9e-fix1/ReadingLite-win-x64.zip`，37,525,677 B，`bc9fa1f5f690e0705ba952b84557bb39da690e1846440f5a4206c014fbde9076`。**BASE** 仅作 FE2 对照：`reading-lite/dist/fe2-20261201-01a22d9e/ReadingLite-win-x64.zip`，37,525,537 B，`ef6ef4d2dd7cbb30c6f1b0d3de404979f14b03e9c438fc1614792afa180a8ecd`。
- 复算 `ui/ReadingLite.cs` `7ad1f2a136e3ea662507bc694fc28bbf008079bfe5354294f4c3099744fcc770`，`app/presentation.mjs` `73c13123cb83afe91e89842514a8a6856f13caca642ce09db1325b7eae1259bd`；送审的两套驱动/包装器、种子、README 指纹均相符。主驱动 `38b8c5d801a0e0c1ab0b7f4389186cec61725659a4308b3c2a4f1d059b85743b`，包装器 `58c34f858ddf3e94ca6c78198e27189b04f3d71019260f48886adaca17834a4a`，种子 `5138a76ab878ef22f2c7c3e4d857ebe6b99a980d5ee5982b3e401b95bc48a77f`。Python ZIP/目录逐项核验退出 0：257/257，解包 100,335,271 B，与 BASE 只有原生 EXE 和 `app/presentation.mjs` 字节不同；唯一 PDF 为 1,947 B 自造演示。无用户样本副本、混合件、库或测试驱动。试验后再次核对候选、相关源及事件末端不变。
- 仓库根 `python reading-lite/harness/corpus.py list` 前后均退出 0，8 个登记 SHA 和大小不变。普通 **N** `72431d26489450db993513a92320d0f73180b66c9e155ea7efc8e140bb834ba3`（4,420,121 B）：真实选入 9 页，选第 1 页，本地固定边界拒答，Host 恰 1 失败轮。边界 **A** `aeff0ccc3e091dbbbb074ada8ff3618db7047facd8a6e189071eb19a280b898a`（8,710,823 B）：真实选入 55 页、选第 4 页，`b770` 异常可见、0 轮。**L** `69baf9bc753f5f57de496d45a74faee9f3afaee13df50e7b8228db1a9aa769fb`（5,722,151 B）仅用于当前包的 FE1 回归；另五篇未作窗口测试。合成件不替代上述实际样本。
- 合成对照：演示 `8b3c49197a7de1240b2cbde26bf74ee524b34587bfb90f97d34df2bb5db736b9`、栅格 `9fba194c7e3e715d909fe107310ba283f264713a124d120a01ecd3230637e57b`、临时混合件 `a14c287fdec85c6f716c2e8580031ce907db0f8b7a628a91aaa56c406d36ca84`。本次额外的全降级件单列，未加入 corpus、包或持久测试库。

Windows x64 `10.0.26200`、Python `3.13.12`、已核验随包 Node `v24.22.2`；路径和样本值始终按独立 argv 从仓库根串行传入。

|命令 / 本机观察|实际退出与结果|
|---|---|
|`python -B reading-lite/harness/fe2-check.py --zip <BASE> --normal <N> --target <A>`|**1**，36.7 s；包/驱动/包装器/种子绑定吻合。输出 `POINT_READ` 后得到 `FE2_RED RETRY_RESTORED_OLD_SCOPE,PAGE_NO_TEXT_GUIDANCE_MISSING,PAGE_NO_TEXT_HISTORY_MISSING`。|
|同命令仅换 `<fix1>`|**0**，34.8 s；同一组源指纹、混合件和样本身份；`POINT_READ` 及完整 FE2 PASS，包括真实选页、中文卡、精确选区、追问、取消、显式新轮次和重开无新增。|
|`python -B reading-lite/harness/fe1-check.py --zip <fix1> --normal <N> --target <A> --over-limit <L>`|**0**；N `b1/p1`、A `b809/p4` 的 Host↔窗口正文匹配，错块/空串拒绝，L 超页后保持当前文章，重开选回。|
|独审临时范围探针（提交种子、定向实窗点击、同包 Host 读回）|种子/编译/运行 **0/0/0**，源 SHA `18b9fbdaaba7416dd50dfc3d71cde63205f61d11faf8ec3e794e8553fce174c7`，结果见 R1。|
|独审临时按钮探针（同一编译程序、两包分别新库）|原先定向 `WM_LBUTTON*` 路径两包均退出 **2 / SINGLE**，未建立单击正对照，已停止该路径；不计业务 RED/GREEN。改用主驱动已证实能激活的 `BM_CLICK` 到本进程按钮，含单击正对照和时窗后再点：编译 0，BASE **1**、fix1 **0**，源 SHA `6d2b322bafac73dc686a3c68ce2bf1da215c41006903d403e10e139055c19854`。没有向系统全局注入鼠标，未冒称亲跑提交方的 `fe2-double-check.py`。|
|独审全降级探针（新合成件→实窗导入/生成/重开→同包 Host 读回）|编译/观察退出 **0/0**，源 SHA `fde97d2fba1ecaf7dcba4d9fff28f0086608d06361aed63a27585f399a52d405`。0 表示成功取得上表的反例，不是产品通过。|

### 全降级反例的精确复造

以下 Python 仅构造自造文本的普通 PDF；将**新临时目录中的未占用输出路径**作为唯一参数，不读用户论文。SHA 断言使复跑者能确认输入相同。

```python
from hashlib import sha256
from pathlib import Path
import sys

chars = sorted(set('Display only X'))
pairs = '\n'.join('<%02X> <%04X>' % (ord(c), 0xe123 if c == 'X' else ord(c)) for c in chars)
cmap = ('/CIDInit /ProcSet findresource begin\n12 dict begin\nbegincmap\n'
        '/CIDSystemInfo << /Registry (Adobe) /Ordering (UCS) /Supplement 0 >> def\n'
        '/CMapName /LocalDisplay def\n/CMapType 2 def\n1 begincodespacerange\n<00> <FF>\n'
        'endcodespacerange\n%d beginbfchar\n%s\nendbfchar\nendcmap\n'
        'CMapName currentdict /CMap defineresource pop\nend\nend\n' % (len(chars), pairs)).encode()
def stream(b): return b'<< /Length ' + str(len(b)).encode() + b' >>\nstream\n' + b + b'endstream'
objects = [b'<< /Type /Catalog /Pages 2 0 R >>', b'<< /Type /Pages /Count 1 /Kids [3 0 R] >>',
           b'<< /Type /Page /Parent 2 0 R /MediaBox [0 0 300 200] /Resources << /Font << /F1 4 0 R >> >> /Contents 6 0 R >>',
           b'<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding /ToUnicode 5 0 R >>',
           stream(cmap), stream(b'BT /F1 12 Tf 40 160 Td (Display only X) Tj ET\n')]
data, offsets = b'%PDF-1.4\n', []
for i, obj in enumerate(objects, 1):
    offsets.append(len(data)); data += f'{i} 0 obj\n'.encode() + obj + b'\nendobj\n'
xref = len(data)
data += b'xref\n0 7\n0000000000 65535 f \n' + b''.join(f'{x:010d} 00000 n \n'.encode() for x in offsets)
data += f'trailer\n<< /Size 7 /Root 1 0 R >>\nstartxref\n{xref}\n%%EOF\n'.encode()
assert sha256(data).hexdigest() == 'f6550e9e3393ee3f509d9db6d6bc7697732101e2170d6585a26a3c33ea0e9277'
with Path(sys.argv[1]).open('xb') as out: out.write(data)
```

**限制与停止点。** 提交方另报 NativeSmoke 与离线 64/64、0 skip，本次未重跑，不能用来抵消实窗反例。未测人工视觉、干净 Windows、其他平台、真实供应商或费用；未改产品或仓内测试、未访问正式库/凭据、未外发、安装、提交或推送，专属临时目录已回收。根目录新版 `flow.py status` 两次均返回 `current=FE2 / review`；`python reading-lite/harness/flow.py check FE2 reject` 退出 0、预检投影 `FE2 fix`。按本记录登记后回读即停，不开始整改或 FE3。
