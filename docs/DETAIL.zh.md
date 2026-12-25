# ModelScope Hub — 详细说明

ModelScope Hub 在 DSH 官方 **插件** 页面下只增加一个 **魔搭社区** 页签；进入后，MCP、Skills、Agents 是三个可用键盘切换的页内分区。页面通过 DSH 已认证的连接访问 Host 服务；浏览器不会直接写 profile，也不会接触 ModelScope 密钥。

## MCP

### 社区 MCP

搜索使用 `PUT /openapi/v1/mcp/servers`。ModelScope 对该列表最多只返回前 100 条匹配，界面会提示用关键词缩小范围，而不是假装拿到了全部结果。详情显示每个 `server_config` 的传输方式、命令或主机，以及必填参数。只有受支持的传输方式可以安装，必填密钥通过表单存入 DSH 凭据库。

### 云 MCP

云页签使用当前账号的 Bearer 令牌请求 `GET /openapi/v1/mcp/servers/operational`，只显示当前账号已经部署的资源。每条托管链接都按外部、敏感数据处理：界面只显示主机和传输方式，不显示完整 URL。导入后的 DSH server 名称由 ModelScope 资源 id 与 endpoint id 稳定派生。

若 profile 提供官方 Connectors 服务，`streamable_http` 使用 DSH 原生 MCP 行；如果没有，插件通过 DSH 配置编辑器写入标准的 `@deepseek-ai/dsh-mcp-client` 行，并让远程 HTTP 也通过本机桥接承载。`sse` 始终使用桥接。

桥接文件按版本保存在插件数据目录。已有行指向安装时的版本，所以升级管理插件不会让旧连接失效。桥接不监听端口，只通过 stdio 与 DSH 通信；上游地址与可选请求头来自进程环境，ModelScope 令牌从 DSH 凭据文件读取。它按上游声明的能力转发工具、资源和提示词。

同步是幂等的：没有变化的 endpoint 跳过；URL 或传输方式变化的 endpoint 更新原有行；与其他 server 行冲突时停止当前 endpoint，不覆盖其他配置。

## Skills

ModelScope 技能详情没有普通下载字段。插件根据技能 id 拼接与官方安装脚本同源的归档地址：

`https://www.modelscope.cn/skills/<id>/archive/zip/master`

解压前会校验：下载大小、最多 500 个条目、单文件 8 MiB、解压总量 40 MiB，拒绝加密条目、符号链接、绝对路径和 `..` 目录穿越；单层根目录会被去掉。`SKILL.md` 必须有合法的 frontmatter 和非空正文。

安装名采用确定性的命名空间形式，例如 `ms-owner-skill-1a2b3c`，避免与用户已有技能重名。插件在 `.modelscope.json` 记录归档摘要和每个文件的哈希。更新时如果用户修改过文件则拒绝覆盖；卸载时同样拒绝删除被修改的目录。DSH 会从 `$DSH_HOME/skills` 自动发现新技能，无需重启。

## Agents

ModelScope Agent 详情混合了框架配置、Markdown 指令文件、内嵌技能和 MCP 条目。转换器会：

1. 从 Markdown 系统文件生成角色提示，优先 `AGENTS.md` 与 `SOUL.md`。
2. 把内嵌技能写入生成的预设包，并挂载限定在该预设范围内的 `@deepseek-ai/dsh-skill-filesystem`。
3. 将受支持的 MCP 作为该预设范围内的 `@deepseek-ai/dsh-mcp-client` 行。
4. 加入一组保守的 DSH 标准工具：文件、网页、技能和一个平台 shell。
5. 为模型建议、未知文件、不支持的传输和缺失的必填配置生成兼容性报告。

结果是经 DSH 插件管理器安装、包含官方 `@deepseek-ai/dsh-agent-preset` 声明的普通 DSH bundle，因此会出现在新建会话的官方模式选择器中，不是 ModelScope 的可执行代码。模型建议不会自动应用。未转换内容绝不会静默丢弃：安装前会列出，部分安装需要用户显式勾选。

每次导入先在独立修订目录中构建，再替换当前 bundle。只有 bundle 已启用且 DSH 官方 `agentPresets` 注册表能解析该模式时才报告已安装。需要重启的安装、更新或移除会记为待处理；当前进程仍引用的文件不会被删除，下次启动核对 DSH 状态后才清理或确认更新。替换失败会尝试恢复旧版本；如果回滚也失败，会同时报告两个错误。

## 失败与恢复

- 每个操作都是带步骤日志的后台任务；关闭客户端不会让失败的操作看起来成功。
- DSH 重启会丢失内存中的操作日志。安装清单还在，状态从 DSH 重新读取，而不是从丢失的任务推断。
- MCP 安装会等待真实进入 connected 状态；超时或启动失败会明确报错，而不是只报告“配置已写入”。
- 技能替换失败会恢复原目录。
- 导入或更新 Agent 可能让 DSH 重新加载自身。操作日志在内存中，因此页面重连后重新读取 DSH 的真实安装与模式状态，不会把找不到操作日志当成成功。已有会话保留旧模式版本。

## 隐私

ModelScope 令牌只保存在 DSH 凭据服务的 `DSH_MODELSCOPE_API_TOKEN` 下。保存后不会返回浏览器，不写入插件清单，不写入技能或 Agent 生成包，也不放在命令行参数中。浏览器只收到账号名称和配置状态。
