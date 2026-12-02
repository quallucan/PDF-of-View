# ADR 008：IPC任务租约、完成语义与恢复

- 状态：B07实现边界已获独立R3在当前f9f72b1b…开发范围确认；原三项沿R2限定关闭，R2-01由R3关闭。轮次/声明收束见B07§14/status，不是新产品/阶段/Gate批准。
- 来源：已批准设计§4.3/4.5、计划B07与用户明确授权；ADR003→ADR002平台/发行边界不变。
- 关联：[B07轮次](../harness/rounds/B07.md)、[ADR007历史与书目](007-library-metadata-and-history.md)、[ADR006解析原子发布](006-parsing-evidence-and-coordinates.md)。

## 1. 版本1兼容与注册范围

保留字符串protocolVersion="1"及旧hello命令/结果、错误分帧。新增commands/events、自包含envelope和IPC类型导出；所有命令有明确payload校验，方法只在真实host接线后广告。无库兼容模式保持旧hello能力声明；控制ping/shutdown仍可调用，不隐式打开正式库。实际库只由受信宿主显式--library-root选择。没有HTTP监听、Flutter页面、analysis/models/credentials/backup成功占位。

JSONL入/出单条64KiB；完整UTF-8解码后解析，半包/多包/超长丢弃至下一LF、严格版本/属性、requestId关联。并发请求最多32、输出队列默认1MiB且一次只提交一个帧到Writable；不排空/输出断连立即停止和取消，而不是无限缓存。超大合法结果返回RESULT_TOO_LARGE，客户端须缩小已有分页，不静默截去领域数据。日志只stderr安全码，不回显候选/路径/异常堆栈/凭据；这些是应用层界限而非OS沙箱。

## 2. 接受、持久幂等与阶段

变更任务先持久queued并返回accepted，与result/终态分开。客户端opaque键在库内以SHA命名，另保存方法+输入版本/配置/语义的规范hash；相同键/语义返回同Job、不同语义冲突。本机输入路径仅在当次受信调用内使用，不进可迁移Job；文件输入必须携带并实际验证SHA，解析绑定DocumentVersion/PDF哈希/解析器配置。数组顺序保留，客户端须新键才创建明确重试，不按DOI单独幂等。

现有Job八字段/SQL状态和001/002不改：细阶段保存在formatVersion2/kind=ipc的checkpoint，SQL queued/running与既有终态兼容；phase含validating/importing/parsing/verifying/waiting_user/cancelling等。任务保存尝试token、绝对时刻deadline、序号和受控结果摘要，事件sequence递增且只在已提交状态后发送，不承诺无缺口/离线重放内存事件。初始绑定PaperId须持有效租约且原owner为空；通用旧putJob仍拒绝改owner/幂等键。

同一领域Job贯穿import/parser/library提交，不创建伪外层完成任务。现有来源/人工字段/确认规则保留：DOI候选先waiting_user，明确身份/版本确认才提交，变化后须显式refresh/reconfirm；metadata-only/no-text等按partial如实呈现。确认续行保留原Job并记录有界动作键，未自动重试网络/收费操作。

## 3. 取消、迟到结果和事务

每次执行独立AbortController与持久token/deadline。取消先持久cancelling/cancelRequested，再传递到现有PDF预检、解析子进程及HTTP取消；等待直接child close后清理自有临时资源。原SIGKILL、SSRF全地址/pin/TLS/逐跳/字节/时间预算不放宽。

不可变对象可先完成stage/commit，但最终SQL事务内重新读取Job并校验token、状态、cancelRequested和deadline，结果/任务终态在同事务提交，随后才通知。取消赢则旧token不能写库，即使worker忽略signal；提交先赢则取消不能覆盖已完成结果。可能留下未引用的不可变对象，但不擅自GC或删正式数据。租约和deadline校验不只依赖事件循环timer是否已送达，亦不保证任意进程树OS沙箱。

## 4. 断连与恢复

IPC输入EOF/错误或输出不再可写即停止新请求并取消仍在运行的工作；CLI在等待任务时保持stdin，绝不把写完请求/accepted/child exit0当成功。显式shutdown等待所管理资源收束；waiting_user无活跃执行时保留检查点，后续启动不会自动续行。

真实host启动在独占库写入口下把遗留queued/running标interrupted并保留既有checkpoint/错误/人工数据，不按method自动重放（包括未知/后续付费任务）。终态不重写；同幂等重试只回读interrupted，用户需明确新键/确认操作才新执行。CLI握手版本、关联请求/事件、读取已持久job.get终态后退出；completed/partial/waiting_user如实输出，failed/cancelled/interrupted非成功；超时/信号先取消和shutdown，再仅对自建直接host有界硬截止。

## 5. 验证与不外推

只用自造PDF/自有临时SQLite；真实host/CLI导入→解析→历史与取消/恢复分开记录，DOI HTTP仅受信构造器注入mock，不假称新真实DOI/付费模型/凭据/远端存储验收。Worker不是OS沙箱，哈希不认证，有限秘密扫描不等安全审计。macOS/Debian仅同源代码/独审要求，原生延期；新完整包/干净Windows/签名/Actions与Gate批准仍分别到期。初次B07实现结束为review；后续R3当前开发范围已审，最终轮次收束见§8/B07§14，不自动B08/Flutter/Agent/模型切换/Git/发布。


## 6. B07 R1 实现整改记录（历史，R2已限定关闭）

来源为[独立R1三项P2](../harness/reviews/B07.md)及本次用户同轮修复授权；不改批准设计、旧SQL/Job字段/协议1或Gate。先66测试46过/20业务失败（新增21含慢消费者正向1），之后中间四文件95/95；再补限额断连的fatal/真实非0两条RED（36/34/2），最终当前四文件97/97。旧934/中间955与失败保留。

1. R1-01：每次输出write有独立outputTimeoutMs（默认5000、合法1～120000）；未超队列的小停滞亦触发断连取消、destroy自有输出并一次onClosed，迟到callback失效；所有connection disconnect（含限额/输出错误）一次fatal通知，不以丢弃输出的exit0冒充正常完成。真实Windows进程的同步stdout与fs异步写的退出tear-down分别留有失败/里程碑证据，最终main用fs异步fd1保持JS截止可送达；仅在受管关闭/库close后fatal对自身SIGKILL，不以exit0或排空后退出冒充及时停止。serve库不杀调用进程；正常排空不硬停，SDK15000ms/request/队列/帧边界不放宽，不承诺任意OS挂起/进程树沙箱。
2. R1-02：paper.open原完整对象<=48KiB时dataMode=inline，原字段/全部数组仍在；较大返回dataMode=referenced、paperId/选择版本/fileState及六section引用，card<=32KiB才内联否则明确null。每引用含paperId、固定section、原JSON UTF8字节长和SHA（数组另含count），全数据不删。paper.read仅这六section、hash/offset与maxBytes<=24576，返回有界base64 JSON字节片/nextOffset/eof。单条合法作者/书目/版本等即使大于帧也可读，无任意路径、文件、PDF或SQL工具。仅传输片受界限，不称任意累计库规模恒定内存；服务仍以既有领域查询重算section，SHA只绑定字节不认证。数据改变PAPER_CONTENT_CHANGED，不混拼；读取不更新lastOpenedAt，不依赖短期缓存，未变引用重开后可续读。再次paper.open会更新访问时间，paper/card引用可能需刷新。旧B06直接paper.open仍完整，不缩紧持久契约/删历史。
3. R1-03：mapJob/domainJob保持当前runner的retryCount，防止旧独立导入Job构造0覆盖确认/refresh/reconfirm计数；原无execution路径不变、action key/租约/取消/事务最终校验保留。

当前还须新源完整/声明/原生CLI证据与独立复审；问题由独审关闭，不是实现自评关闭。

## 7. B07 R2 历史传输整改（R3已在当前范围确认）

[R2](../harness/reviews/B07.md)在03046077…限定关闭R1三项，另提出history.list单合法大卡片无法访问P2；采纳，不重开原关闭结论。原实现上51条38过/13业务失败（旧32+6过滤正向全过），新增19；最小4功能/契约文件整改后目标116/116，当前完整/CLI/声明回归见[B07§13](../harness/rounds/B07.md)，尚未独立关闭新问题。

- 只在IPC层将有效页限确定为min(请求pageSize或原默认50,10)，请求1～200仍合法，transport明示实际页限；原B06查询及游标以该实际值运行，不截掉已查询结果来伪造游标，不改持久schema/过滤/排序。游标绑定实际页限和原查询/库revision，旧IPC游标若有效页限不同需重新列举；不变造或绕过校验。
- 页JSON<=48KiB时完整返回；超限页的>2KiB卡片给dataMode=referenced、四字段明确预览/状态/来源与truncated/sourceTruncated、作者总数和精确cardReference。文本预览按编码JSON字节限界/完整Unicode码点，来源<=256字节才整份保留，否则仅预览source/verified并明示截断，原来源/作者全部保存在原引用。单投影<=4KiB、最多10项，为原游标和64KiB信封保留空间，不以提高限制或丢失文章来通过。
- 固定只读history.read返回原列表HistoryCard（包含trash已可见数据），不接收section/路径/SQL/PDF，也不调用paper.open/改lastOpenedAt；支持不依赖缓存的跨进程hash/offset分块，最大24576原JSON字节，变更/越界/坏参数拒绝。旧paper.open/read对软删拒绝保持，不混淆附件权限或重开R1关闭范围。
- 原数据层仍可返回完整HistoryPage，B06契约及paper.read代码不改；当前仅传输字节有界，仍需生成原卡片以摘要/重算hash，不承诺任意规模固定CPU/RSS。无新模型/凭据/存储/备份能力、依赖或Gate批准。

## 8. R3当前开发范围确认与元数据收束

[独立R3](../harness/reviews/B07.md)在f9f72b1b…/168源/1631编译/100输出+receipt101目标与列明Windows控制端证据范围审查通过，关闭R2-01，保留原R2限定关闭；前文各轮待审/失败状态作为历史保留。实现边界、协议/数据/字节预算、停止与hash限制不改；不以当前通过外推任意库规模/OS挂起/未知严格消费者或另两端原生。

R3-N01仅私有统计笔误：原seed23篇为12大/11普通（页引用5+5+2），原helper/report硬编码largeRecords=13保留。以本文/报告澄清、不篡改原封存，不造业务RED或新执行；未来若复用helper再由seed推导。13份PDF解析样本是另一计数。本次只7份元数据与当前声明叶，未变功能的976/SDK/13及独立CLI证据精确继承并标明未另跑；116目标及其他叶内既有业务用例仍实际重跑。详见[B07§14](../harness/rounds/B07.md)，独审+全部当前必测后才收束轮次，不批准Gate/新源整包/下一轮/模型凭据/发行。
