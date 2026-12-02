# ADR 000：开发 Harness 的超时与计数证据

- 日期：2026-11-02。
- 状态：已随B01经R3在工程骨架/开发Harness及本次Windows/Debian控制证据范围复核；轮次收束见status，不代表产品或Gate批准。
- 范围：B01开发验证器的单轮stdout/result.json。**不改变产品IPC协议1、论文/数据库或备份格式**，不进入B02进程宿主能力。
- 来源：`docs/harness/reviews/B01.md`的B01-R1-01、B01-R1-02。

## 问题

同步spawnSync的默认超时信号是SIGTERM，POSIX子进程可忽略该信号并使调用继续等待。失败/跳过或非零退出发生在计数赋值之前时，旧证据会把实际执行结果记成全零；缺失报告的未知计数也不应伪装成执行0条。

## 决定

1. 开发检查已经超过截止时间后，明确使用SIGKILL终止受管直接子进程，而不是可忽略的优雅信号；读取其真实退出/信号并记录失败。回归在独立外层监督器中执行，监督器有硬截止和自建fixture进程的清理路径，避免RED卡住测试进程。不由此承诺任意恶意后代进程树隔离或原生App沙箱。
2. 分离完整报告的结构/数字核对与成功准入。即使子进程非零退出、报告失败或跳过，仍保留完整且内部一致的已报告计数；这些计数不能覆盖失败退出、超时、失败断言、跳过或零测试的拒绝结论。
3. 单轮验证结果升级为`schemaVersion: 2`：
   - `countsAvailable: true`：`counts`为四个已核对的整数，`countsUnavailableReason: null`；完整报告实际执行0条可记录已知零，但必须拒绝通过。
   - `countsAvailable: false`：`counts: null`，并说明`TESTS_NOT_RUN`、`REPORT_MISSING`、`INVALID_TEST_REPORT`等原因；不得用零值或stdout猜测替代缺失/无效报告。
   - 结构核对采用逐文件断言与头部总数，pending/todo允许报告器将todo包含在pending中或分开记录；归一化skipped来自断言，不重复计数。
4. 输入轮次映射仍为schemaVersion1，产品envelope仍为protocolVersion1；聚合/Gate入口的既有拒绝行为不扩为阶段批准。未来Gate策略须识别所支持的证据版本和计数可用性，不能将未知当零或成功。

## 兼容、证据与回退

旧schemaVersion1日志及指纹只读保留，不迁移或回填其错误路径计数，也不否定已有44/44成功记录。v2是新增的开发证据版本，不追溯认证旧数据；调用方应先检查版本/可用性。当前Gate策略尚未实现并一律拒绝，不假称已经消费v2完成阶段验收。

修复仍需新的失败测试、GREEN、相关回归与新指纹。Windows控制端通过不等于macOS/Debian已验证忽略SIGTERM语义；POSIX回归必须在对应控制端实际执行，未取得证据时明确列出。未经用户授权，不为补证创建远端CI运行或提交代码。

如必须回退，按新指纹前的源码快照小范围恢复，保留新旧证据，不reset工作树；回退会重新引入R1问题，不能沿用本次GREEN或标passed。补证/复审前B01保持review，下一轮与Gate不推进。

2026-11-02增量：R3已复算Windows与Debian12/WSL2 Linux的实际commit干净checkout、POSIX旧core受控RED/当前GREEN及进程回收证据，在该范围关闭原问题；macOS、原生桌面、随包运行时和远端CI仍未执行，不因本ADR复核而豁免。实现决定/IPC/输入映射未变，仅同步审查状态；入口文档的声明输入变化须另做回归并留新指纹，不能冒用原25项哈希。
