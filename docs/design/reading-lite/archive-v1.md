# Reading Lite 本地归档 v1

BE4 私有 Host 契约。归档是**目录**，不是 ZIP、SQLite 数据库副本或可执行包。只为当前 Lite 测试库模型提供一次逻辑往返，不合并，不迁移正式库或旧开发轨，不接 S3/WebDAV。

## 私有 stdio

- `{"op":"archiveExport","path":"<未存在的本机绝对目录>"}`：父目录须存在，不覆盖文件、目录或库。归档内容来自当前固定 Host 打开的库。
- `{"op":"archiveRestore","path":"<归档目录>","into":"<现有本机绝对父目录>"}`：把新库写到 `<into>/<value.directory>/reading-lite-test-library`，其中 `directory` 是 Host 新建的 `reading-lite-restored-*` 名称。不接受调用方指定的 DB 路径，不改动当前书库或其他已有库。现有薄壳在该目录有自己的 `ReadingLite/` 程序目录时，可照原契约打开新库；恢复调用不切换活库。
- 两者的 `value` 有 `format:"reading-lite-archive"`、`schemaVersion:1`、64 位十六进制 `archiveId`、`sources/turns/objects` 计数；仅恢复另带 `directory`。没有原文、答案、源文件路径或凭据进响应。错误继续用同一个 `{error}` 信封，不自动重试。
- 目录参数是明示的本地文件系统路径，不接 URL、UNC/设备路径或路径别名，不写进任何 Reading Lite 库目录内部。写入前核对落点整条祖先路径；同时含 `manifest.json`、`blobs` 的目录保守视为已占用的归档布局，不能在它或其后代创建另一归档或新库（`ARCHIVE_OVERLAP`），不必读取其中的 manifest。归档外的普通同级目录仍可用。归档内路径不可另选。使用者应选实际本机盘；不把路径字符串校验声称为识别映射盘或文件系统重定向。FE3 的原生「设置 / 数据…」只把用户明示的目录交给这两个固定 Host 操作；导出前显示明文提示。恢复仍不切换活库，Host 创建新目录后，壳按随包 `program-files.json` 逐项核对相对路径和 SHA-256，仅复制清单内程序文件及清单本身，再启动新窗口；运行目录内另存的归档或用户内容不属于启动组件。原窗和原库保持；模型/Skill 不能发起归档命令。`HostPipe` 无窗口联调用于确认 UTF-8 与响应契约。

## 字节与身份

目录只有 `manifest.json` 和 `blobs/<sha256前两位>/<完整sha256>`。`manifest.json` 是 UTF-8、按键排序的规范 JSON 加一个 LF；数组顺序有意义，先前书库和轮次的相对插入序不改。顶层只有 `format/schemaVersion/archiveId/sources/turns/objects`。ID 是**去掉 `archiveId` 后**规范 JSON 的 SHA-256（不含 LF）；它是内容标识，未来可作为对象 key，不是签名或真实性证明。

- `sources` 按库原顺序含 `version/paper/sha/attachment/bytes/artifact/bib`。原件、解析对象各有受限的相对引用、字节数、SHA；`objects` 列出由来源唯一推导的 `path/sha256/bytes`，按 `path` 字面序。手工书目、来源状态、日期精度和缺失保留。解析块从已验证的不可变解析对象重建，复算 publication、ID、内容和投影，不重解析 PDF 或重编号引文。
- `turns` 按原顺序含 `id/version/action/question/scope/model/format/state/answer/reason/created`。保留有序依赖 ID、可读旧记录以及失败/中断状态和原因。导出只保留 `ok` 状态下的可读答复；其余状态投影为 `answer:null`，即使旧版曾写入非空失败体也不读取或导出，不改写源库。恢复仍拒绝入站的非成功轮携带非空答案。拒绝导出待完成的 Turn，且不会把旧证据或非可信说明变成有效引文/回放。历史读取继续用当前 Store 的既有核验。
- v1 限额：16 MiB manifest、最多 128 个来源、4,096 个轮次、总对象至多 512 MiB；原 PDF 保持 12 MiB、160 页，解析对象至多 32 MiB。检查形状、版本、身份、大小、规范清单、相对路径、普通文件与实际 SHA；对缺失、未列项目、链接、损坏内容、未支持版本和超限失败，不截断。只恢复可信的本地归档：摘要不能认证来源或推理质量。

## 写入与故障边界

Host 串行处理：从读事务取同一快照，逐个校验并复制其不可变对象。未复制活动 SQLite、journal、WAL 或其他缓存。Lite 当前没有 GC 删除入口；写入目标的对象完整之后才发布完整的 manifest。恢复只读源归档，在自有新目录中验证所有引用、复制对象并一次事务落库；暂存库关闭后发布为最终库名。正常报错清理本次新目录，不改变输入或任何原库。进程被强杀可能留下未发布目录；它不是恢复成功，不自动接管或续写。无多方同权进程同时篡改目录的防护承诺。Windows 不宣称支持目录 fsync 或任意断电场景的持久性保证。

**明文隐私边界：** 内含 PDF、解析文字、书目、问题和答案，不是隔离/加密容器。项目论文用于 BE4 验收时只在自建临时双库和即用即清的本地夹具中出现；不得携入候选 ZIP、对外归档或传给供应商。
