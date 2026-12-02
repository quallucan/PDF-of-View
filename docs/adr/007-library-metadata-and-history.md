# ADR 007：书目修订、历史查询与论文库状态

- 状态：B06实现决策；R1/R2原范围/修复增量与R3新增SDK正向/完整回归结合，已在当前B06开发范围独立通过、关闭E01；最终轮次/声明收束见B06§12/status，历史超时根因仍未定。不是新增产品需求、批准设计/Gate或发行批准。
- 依据：[批准设计](../design/technical-design-v0.1.md) §2.1.1/2.3/5、[计划 B06](../plans/v0.1-harness-plan.md#b06元数据历史回看查询与基础论文库)、[ADR004](004-migration-text-and-transaction-boundaries.md)、[ADR005](005-import-network-and-confirmation.md)、[ADR006](006-parsing-evidence-and-coordinates.md)；平台按 ADR003 → ADR002。
- 入口：[B06 实录](../harness/rounds/B06.md)、[状态](../harness/status.json)、[项目知识](../harness/project-memory.md)。

## 问题与备选

已有 Paper v1 和书目记录保留作者顺序、日期精度、机构映射和来源，但没有历史查询接口、收藏/软删除/多维人工分类状态，也没有元数据修订追踪。不能把它们伪装成笔记、覆盖原候选或让客户端直接读 SQLite。全量内存列表分页不能证明 10,000 条的稳定顺序；offset 在写入后还可能静默漏项。

选择：保持 Paper/DocumentVersion/产品 IPC v1 字节契约不变，新增受限 host library 服务、独立 history-card/classification DTO 和 SQLite 增量迁移。不是提前实现 B07 IPC、B08 模型或 B10 分析卡片修订。

## 决策与影响

1. 历史以稳定 Paper ID 聚合；相同 DOI 不擅自合并。默认最近打开倒序，未打开置后；可切发表、导入倒序，未知发表时间置后。所有排序再以 Paper ID 二进制升序打破平局，不从导入时间补发表日期。日期优先 online → issue → preprint → other，同类型保留来源先后，只显示原精度。
2. 四字段有明确 known/unknown/needs_confirmation 和原来源/verified 状态。完整作者有序返回。第一单位只认明确 firstAffiliationId（既有约束为机构表首项）；作者 affiliation 链接不能推断论文第一署名机构。纸面坐标/页索引仍由 B05 提供，B06 不编造定位。
3. 元数据修订只接受标题、DOI、有序作者/日期/机构/映射/第一单位白名单；新增 manualRevision 书目记录，改变字段来源标 manual，未改字段与 rawLabels 原样保留，旧记录不改。Paper 指向新记录，DOI 规范化但不自动合并 Paper。不可变修订事件保存 before/after 书目ID、原/新 DOI、字段名和时间，保留旧库非规范 DOI 原文。
4. 四维分类各自保存 source candidates（值/来源/recordId）、有效值、冲突标记及人工覆盖，不从一个类型猜出其他维度。人工空数组是明确空值；补丁 null 撤销该维人工覆盖并重新显示来源值；原始候选不删除。
5. tags/readingState 继续使用 Paper v1；favorite/deletedAt/classificationOverrides 使用独立 library_settings。软删除仅改变可见性，可显式查询回收站/恢复，不物理删除文献、证据或修订。导入/解析后仍保留人工选择和组织状态。
6. history.list 仅提供受限参数，页大小1～200，搜索最长256，游标最长2048；标题/全部作者/DOI/标签为 NFKC+Unicode 小写的字面子串，标签过滤为规范化后的精确匹配。固定 SQL 结构/绑定参数，不解释 LIKE 通配符、正则或用户 SQL。此轮不承诺向量/语义/复杂分词搜索。
7. keyset 游标绑定规范查询、排序、库身份和持久化 revision，并保存上页 sort key + Paper ID。纸张/书目/设置/版本/Job 增删改触发 revision；库或查询不匹配/游标损坏拒绝 INVALID_HISTORY_CURSOR，同库数据变化拒绝 HISTORY_CHANGED，调用者需明确重新分页，不静默返回首屏。校验和仅防偶然损坏，不是认证/权限令牌或任意并发快照证明。恢复同一一致库保留身份，未来恢复流程仍须独立验收。
8. paper.open 不导入、联网、调用模型、创建分析/任务。仅更新 lastOpenedAt，读取已有版本/书目/修订/Job；metadata_only、available、unavailable 与 failureCode 分开。列表的 attached_unchecked 不是文件可用承诺。实际打开校验选中不可变附件；缺失/损坏仍可读已存元数据。校验让出事件循环后重读 Paper/删除状态，不覆盖期间组织修改；选中文件变化明确 OPEN_DOCUMENT_CHANGED，已删除则拒绝迟到写入。受控交错测试不宣称覆盖任意并发。

## 迁移、回退与验证

新增 002-library.sql：设置、不可变元数据修订事件、库身份/revision、只与历史有关的索引/触发器。001-initial.sql 与已批准快照不改。沿用 B03 在线一致 SQLite backup、完整性/FK检查、utf8-lf-v1 身份和事务升级；旧 v1 reader 对 schema v2 必须明确拒绝。恢复/回退只能在自有副本或新目录使用一致的旧快照，不自动降级或覆盖活动库。

构建从同一 MIGRATION_FILES 列表复制 canonical SQL；来源收据要求 library 模块、新迁移和两份 schema。Harness 实际声明三份测试及所有依赖输入，不靠布尔标记或零测试通过。旧迁移测试按当前 base + 1 测试未来升级，不删除 B03 原有 LF/CRLF、快照与失败回滚断言。

验收为本地真实临时 SQLite/合法自造 PDF 的打开、重启及独立 Node 读回；模拟 10,000 条是领域测试，不是10,000真实论文或质量集。模型/网络/凭据/远端存储/正式库不参与。Windows 开发环境与核验24.22.2运行时如实记录；本轮没有干净目标/新完整包/原生 Flutter、macOS/Debian、Release 或公开分发结论。具体命令/计数/失败原件只以 B06 实录及 artifacts 为准。



## B06 R1实现修订（待独立复审，不代替R1关闭）

原R1确认旧目标并提出三项P2；原条款/证据保留，以下修订覆盖原第3/4条的对应实现细节，不改批准设计、Paper/DocumentVersion/产品IPC v1、001/002或旧rawLabels持久化契约。

- **旧DOI兼容：** 元数据事件仅在changedFields包含doi时校验afterDoi的规范新身份；否则要求afterDoi与beforeDoi原字节相等。旧大小写、DOI URL/前缀乃至旧库未解析原串不会阻断标题/日期等无关修订，也不被静默规范化；显式非法新DOI和隐藏的DOI变化仍拒绝并回滚。
- **集合分歧：** 每维的一个(recordId, rawLabel.source)为一组来源候选断言，组内标签构成集合，重复项/顺序不制造冲突。只有贡献该维的候选集合不一致时conflict=true（以有序唯一值的canonical SHA-256比较）；缺失该维不假定为空集合断言。该标记表示来源集合分歧，不裁定哪个来源为真，不按多值词面猜互斥本体。人工有效值不改变原候选集合及其分歧状态，撤销覆盖恢复来源视图。
- **合法大输入：** 历史卡片分类由逐记录迭代器聚合，不再先加载全部书目数组或构造无界flatMap。每维最多预览1000个先出现的来源值/200个标签引用；summary.candidateCount精确计数原始标签引用（包括人工书目复制的引用），candidatesTruncated/sourceValuesTruncated明确溢出。sourceValueCount在来源值未溢出时为精确去重数，溢出后为null（未计算完整去重总数，不伪填0）；人工values仍最多1000个，source溢出标记与人工有效值独立。SQLite中的原始标签/来源/修订不截断、不改写、不因摘要上限使整页四字段、打开或回收站失败。
- **完整候选：** host内部classification.listCandidates(paperId, {dimension?, pageSize?, cursor?})返回recordId/labelIndex/dimension/value/source，默认50、最多200项，以书目rowid和原标签索引稳定前进。游标最长2048，绑定库身份/revision/Paper/维度/页大小，损坏/错作用域拒绝INVALID_CLASSIFICATION_CURSOR，同库变化拒绝HISTORY_CHANGED；只读分页可跨重开继续，不更新recency/创建Job或收费分析。固定SQL/绑定参数，没有调用者SQL或路径。checksum不是认证或权限令牌。
- **兼容与限度：** summary是现有分类DTO的可选扩展，新schema仍接受缺summary的旧形状；候选页为新增只读定义。未降低旧书目每记录10000标签、原分类人工覆盖1000或既有输入上限。G-B尚未冻结，这是B06内部读侧修正，不声称旧版严格消费者能接受任意新字段。分类聚合仅保留固定预览与单个已校验旧记录的分组；不宣称对SQLite扫描成本、paper.open既有完整书目/事件数组或任意总库规模提供全局CPU/载荷/OS内存沙箱上限。完整已存书目与事件仍保留，未借此实现B07 IPC、UI、模型、备份或GC。

R1对应RED/GREEN、同页正常文章、10000单记录、1200跨来源、110000累计引用、旧DOI独立Node及候选游标/重开的实测以B06 §8和新的复审指纹为准；原824/88及旧13解析记录不重标成新源证据。


## 独立R2限定确认与未解决证据（2026-11-05）

独立于实现的原R1审查会话延续复审，在abffe967…精确修复目标上关闭B06-R1-01～03；其余R1范围结论不扩大成任意输入/规模/并发保证。完整R1/R2及19273字节R1前缀保留，参见[审查报告](../harness/reviews/B06.md)。这不是第二名审查者/已认证Astra或实现方自批。

本次仅将既有有效结论同步到状态/入口，功能155/编译1626/输出90、SQL/契约/测试/依赖和实际构建字节不变，不造业务RED或重复修代码。SDK原15秒用例与同条件诊断均超时的B06-E01仍未解决，全源853/854不得写passed。后续由用户决定SDK排障/续验范围，先有新诊断依据再重试；功能不变可继承本节关闭结论，但新增正向证据仍需核验，代码/测试/依赖变化需相应回归与复审。不改门槛、平台延期、模型/凭据/网络权限或Gate。

## 8. SDK原模式正向续验（仅补证据，待独立核验）

用户在分段诊断后明确授权一次不带hook的原SDK用例及按结果必要离线回归。未编辑任何SDK/产品源码、测试、依赖、原15000ms截止或隔离；核验Node24.22.2下原用例1/1（1432.26ms），完整源码854/854零跳过，其中SDK原用例2863.2214ms再次通过。SDK1.4.0/no-tools/no-discovery/no-requests/创建与dispose均由原断言核验，既有失败/诊断原件保留；这不是新完整包/干净Windows或历史超时根因修复证明。

R2三项代码关闭在同abffe967…上继承，不为无变化代码制造重复修复；新增正向/完整相关回归/声明输入证据仍需独立核验，E01不由实现会话关闭，B06保持blocked。源码/编译/输出155/1626/90及实际91文件不变，具体结果与封存见[B06§11](../harness/rounds/B06.md)和artifacts/B06/windows-x64/20261105T050929Z-sdk-original/。不改ADR003→ADR002延期、Gate/模型/凭据/网络权限，不自动后续轮次。

## 9. R3限定确认与本轮收束边界

独立于实现的原R1/R2审查会话延续R3，在abffe967…/155/1626/90精确未变目标上核验新增无hookSDK及完整回归/声明输入，限定通过并关闭B06-E01；报告50182字节/SHA349d9c69…，原35158/ae6d22ac…及R1前缀保留。该关闭只是当前到期成功执行/回归补齐，不是历史超时根因已查明/修复，不把未曾批准的根因解释另造Gate。若后续目标再现失败必须重新登记，不用本次GREEN覆盖。

本次仅同步7份状态/入口元数据并实际回归受影响声明叶；不改业务/SDK/测试/依赖/SQL/契约，不造业务RED或重复修代码/独审。原SDK1/1与全854、旧同源13解析原件按未变功能与R3复核精确继承，不新执行/相加。最终轮次、声明输入与指纹见[B06§12](../harness/rounds/B06.md)，证据根artifacts/B06/windows-x64/20261105T062809Z-r3-closeout/。不是完整产品/新Windows包/冷启动稳定、干净目标、另两端原生或Gate/发行批准，不自动B07/Flutter/模型/Agent/Git。
