# ModelScope Hub for DeepSeek Harness

[![dsh-plugin](https://img.shields.io/badge/topic-dsh--plugin-3b82f6)](https://github.com/topics/dsh-plugin)

把 [ModelScope 魔搭社区](https://modelscope.cn/) 的 MCP、Skills 和 Agents 带进 [DeepSeek Harness](https://github.com/deepseek-ai/deepseek-harness)。

npm 包名是 **`dsh-modelscope-hub`**。npm 上已有的 `dsh-modelscope` 是其他维护者的包，不是本项目。

## 功能

- **MCP**：浏览 ModelScope 社区 MCP，查看传输方式与参数，一键导入 DSH。
- **云 MCP 同步**：读取当前账号已经在 ModelScope 部署的云 MCP，单个或一次性同步到 DSH。Streamable HTTP 直连；旧式 SSE 由随插件提供的本机 stdio 桥接进程转换，DSH 不需要额外开放端口。
- **Skills**：搜索社区技能，下载并安全解压 ModelScope 官方归档，然后安装到 DSH 用户技能目录。
- **Agents → 官方 DSH 模式**：读取 ModelScope Agent 的角色文件、内嵌技能与 MCP 配置，转换成官方 `@deepseek-ai/dsh-agent-preset` 声明。导入成功后，在 **新建会话 → 模式** 中选择它。原框架不会在 DSH 中运行，无法转换的内容会在安装前列出。
- **密钥引导**：首次使用提示配置 ModelScope 访问令牌。令牌只进入 DSH 凭据库，不写入插件配置、日志或生成的技能文件。
- **完整状态**：MCP 是否真正启动、技能是否仍完整、Agent 模式是否已在官方注册表中可用，都由 DSH 实际状态读取；下载完成或 bundle 启用不会被当成安装成功。

## 界面位置

安装后打开侧边栏的 **插件**。本插件只增加一个顶层页签 **魔搭社区**，进入后提供三个页内分区：

- **MCP**
- **Skills**
- **Agents**

三个分区支持键盘切换，并跟随 DSH 的主题与语言。导入 Agent 后请到新建会话的模式菜单使用它；如果模式列表尚未刷新，请刷新页面或重启 DSH。已有会话不会自动切换模式。

![魔搭社区 MCP 页面](docs/screenshots/01-mcp.png)

## 安装

### 从 npm 安装

```bash
dsh plugin add dsh-modelscope-hub@0.2.0
```

也可以在 DSH 的 **插件 → 添加插件** 中输入包名 `dsh-modelscope-hub`。符合 Discover 索引格式的插件市场收录后，安装的仍是同一个 npm 包。

`0.2.0` 已发布到公共 npm，`latest` 指向该版本：[npm 包页面](https://www.npmjs.com/package/dsh-modelscope-hub)。后续发布与市场元数据见 [docs/RELEASE.md](docs/RELEASE.md)。

### 从本地目录安装

```bash
dsh plugin add /absolute/path/to/dsh-modelscope
```

然后在新的 DSH 会话中打开 **插件 → 魔搭社区**。本地目录安装会链接源码目录，因此修改源码后请先构建：

```bash
pnpm install --ignore-scripts
pnpm run build
npm test
pnpm run check
```

### 从 Release tarball 安装

```bash
dsh plugin add https://github.com/Warm-winter/dsh-modelscope-hub/releases/download/v0.2.0/dsh-modelscope-hub-0.2.0.tgz
```

Release 附件包含预构建的 Host、浏览器端和桥接文件，不需要在安装时运行构建脚本。

### 从旧版升级

旧版本使用 npm 包名 `dsh-modelscope`。升级前先确认 **插件 → 已安装** 中的来源并卸载本仓库的旧包，再安装 `dsh-modelscope-hub`；不要自动删除来源不明的同名包。管理插件卸载不会删除已经导入的 MCP、技能和 Agent 模式，新包会继续读取原安装记录。

### 兼容性

插件适配 DSH `0.3.0-rc.4` 与 `0.3.0-rc.5`，`package.json` 通过 `engines.dsh` 声明范围。实际验证记录见 [docs/TESTING.md](docs/TESTING.md)。

## 配置 ModelScope 密钥

1. 在 ModelScope 账号设置中创建一个访问令牌。
2. 打开 **插件 → 魔搭社区**，点击顶部的 **配置密钥**。
3. 粘贴令牌，点击 **保存并验证**。

公开 MCP、Skills 和 Agents 可以匿名浏览；同步自己的云部署、查看私有资源需要令牌。密钥保存在 DSH 的凭据服务中，界面只显示验证后的用户名或状态。随时可以更换或移除。

## SSE 与 HTTP 怎么接入

- ModelScope 的 `streamable_http` 云服务在 DSH MCP 连接器可用时作为原生 `streamable-http` 行保存。
- ModelScope 的旧式 `sse` 服务由插件复制到独立数据目录的 `sse-bridge-*.mjs` 子进程承载。DSH 看到的是 `stdio`，桥接进程负责连接 SSEServerTransport，再把 MCP 工具、资源和提示词透明转发给 DSH。
- 当 profile 没有官方的 MCP 连接器页面时，插件使用 DSH 配置编辑器写入同样的 `@deepseek-ai/dsh-mcp-client` 行，并让远程 HTTP 也通过桥接进程承载，因此不需要把令牌写进 profile。
- 桥接进程不监听 TCP 端口；它只通过 stdio 与 DSH 通信。令牌从 DSH 凭据文件按请求读取，不写进命令行。

## 安全边界

- 本插件对 ModelScope 只做读取：不部署、不解除部署、不修改 ModelScope 资源。
- 不执行 ModelScope 的 `curl | bash`、`npx skills add` 或 `pip install` 安装命令。技能包使用官方安装脚本同源的归档地址，下载后由插件校验和解压。
- 技能归档限制文件数量、单文件与总解压大小，拒绝绝对路径、目录穿越、符号链接和加密条目。
- 更新和卸载会检查安装时记录的文件摘要；用户改过的技能不会被静默覆盖或删除。
- MCP 的外部启动命令会在安装详情中展示。Agent 转换只生成声明式 DSH 模式，不执行 ModelScope 框架代码。
- MCP 远程地址要求 HTTPS；默认拒绝本机、私网和链路本地地址。测试环境可通过配置显式开启本地地址。

## Agent 如何进入 DSH 模式

ModelScope Agent 可能使用 `ms-agent`、`qwenpaw` 等框架。DSH 不运行这些框架，因此本插件做的是**转换**而不是克隆：

| ModelScope 内容 | DSH 处理 |
|---|---|
| `AGENTS.md` / `SOUL.md` 等 Markdown 系统文件 | 按固定顺序组成模式的角色提示 |
| 内嵌 Skill 内容 | 生成该模式范围内可见的 `SKILL.md` |
| 支持的 stdio / HTTP / SSE MCP | 作为该模式范围内的 MCP 行 |
| 模型建议 | 只显示，不自动修改 DSH 模型或写入模型密钥 |
| 框架私有配置、缺失资源、带未知环境变量的 MCP | 在兼容性报告中列为未转换 |

含未转换项时，默认不会安装；用户确认“只安装可转换的部分”后才继续。安装使用 DSH 官方插件管理器，把生成的 bundle 加入 profile；模式本身通过 `@deepseek-ai/dsh-agent-preset` 声明，因此和 DSH 内置模式出现在同一个选择器中。安装、更新或移除要求重启时，插件保留 DSH 仍需使用的文件，重启并核对实际状态后才报告可用或完成清理。

## 卸载行为

卸载 `dsh-modelscope-hub` 管理插件**不会**自动删除已经导入的 MCP、技能或 Agent 模式，它们仍是 DSH 的独立资源。请先在 **魔搭社区** 的三个分区中移除不再需要的资源，再卸载插件。重装管理插件后会按安装清单重新接管这些资源。

## 开发与测试

```bash
pnpm install --ignore-scripts
pnpm run build
npm test
pnpm run check
node tests/bridge-smoke.mjs        # needs the mock server on :3090
```

端到端测试使用 WSL2 Ubuntu 中的隔离 `DSH_HOME`、独立 profile、模拟 ModelScope 服务、测试 npm registry 与本地 Discover 索引，通过真实 DSH Web 页面验证。测试说明与证据见 [docs/TESTING.md](docs/TESTING.md)。

## 许可证

MIT。第三方组件许可见 [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md)。

---

## English summary

ModelScope Hub brings ModelScope MCP servers, skills and agents into DeepSeek Harness. It adds one **ModelScope** tab under the built-in Plugins page with MCP, Skills and Agents sections inside it. Agents are converted into official DSH mode declarations and appear in the new-session mode picker. The plugin stores the ModelScope token in the DSH credential service, syncs deployed cloud MCPs (native Streamable HTTP plus a local SSE-to-stdio bridge), and installs skills into the DSH user skill root with archive safety checks.

The npm package is **`dsh-modelscope-hub`**; the existing npm package `dsh-modelscope` belongs to another maintainer. See [docs/DETAIL.md](docs/DETAIL.md) for behavior and limits.
