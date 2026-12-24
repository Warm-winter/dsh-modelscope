# ModelScope Hub for DeepSeek Harness

[![dsh-plugin](https://img.shields.io/badge/topic-dsh--plugin-3b82f6)](https://github.com/topics/dsh-plugin)

把 [ModelScope 魔搭社区](https://modelscope.cn/) 的 MCP、Skills 和 Agents 带进 [DeepSeek Harness](https://github.com/deepseek-ai/deepseek-harness)。

> Plugin topic: **https://github.com/topics/dsh-plugin**

## 功能

- **MCP**：浏览 ModelScope 社区 MCP，查看传输方式与参数，一键导入 DSH。
- **云 MCP 同步**：读取当前账号已经在 ModelScope 部署的云 MCP，单个或一次性同步到 DSH。Streamable HTTP 直连；旧式 SSE 由随插件提供的本机 stdio 桥接进程转换，DSH 不需要额外开放端口。
- **Skills**：搜索社区技能，下载并安全解压 ModelScope 官方归档，然后安装到 DSH 用户技能目录。
- **Agents**：读取 ModelScope Agent 的角色文件、内嵌技能与 MCP 配置，转换成 DSH 原生 Agent 预设。原框架不会在 DSH 中运行，无法转换的内容会在安装前列出。
- **密钥引导**：首次使用提示配置 ModelScope 访问令牌。令牌只进入 DSH 凭据库，不写入插件配置、日志或生成的技能文件。
- **完整状态**：MCP 是否真正启动、技能是否仍完整、Agent 预设是否存在，都由 DSH 实际状态读取；下载完成不会被当成安装成功。

## 界面位置

安装后打开侧边栏的 **插件**。在官方的“插件”页面中会出现三个二级页签：

- **MCP**
- **Skills**
- **Agents**

插件不复制、不覆盖 DSH 的官方侧边栏。三个页签都使用 DSH 主题和语言，支持明暗主题、窄窗口、键盘操作与错误提示。

![MCP page](docs/screenshots/01-mcp.png)

## 安装

### 从本地目录安装

```bash
dsh plugin add /absolute/path/to/dsh-modelscope
```

然后在新的 DSH 会话中打开 **插件**。本地目录安装会链接源码目录，因此发布或分享前请先构建：

```bash
pnpm install --ignore-scripts
pnpm run build
pnpm test
pnpm run check
```

### 从 Release tarball 安装

仓库的 GitHub Release 可附带预构建 `.tgz`。社区目录条目也应优先使用这个 tarball，避免安装期构建脚本。

### 兼容性

当前验证版本：**DSH 0.3.0-rc.4**。`package.json` 通过 `engines.dsh` 声明这一范围。DSH 插件 API 仍可能快速演进，升级 DSH 后请重新运行本仓库测试。

## 配置 ModelScope 密钥

1. 在 ModelScope 账号设置中创建一个访问令牌。
2. 打开 **插件 → MCP / Skills / Agents**，点击顶部的 **配置密钥**。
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
- MCP 的外部启动命令会在安装详情中展示。Agent 转换只生成声明式 DSH 预设，不执行 ModelScope 框架代码。
- MCP 远程地址要求 HTTPS；默认拒绝本机、私网和链路本地地址。测试环境可通过配置显式开启本地地址。

## Agent 转换说明

ModelScope Agent 可能使用 `ms-agent`、`qwenpaw` 等框架。DSH 不运行这些框架，因此本插件做的是**转换**而不是克隆：

| ModelScope 内容 | DSH 处理 |
|---|---|
| `AGENTS.md` / `SOUL.md` 等 Markdown 系统文件 | 按固定顺序组成预设的角色提示 |
| 内嵌 Skill 内容 | 生成预设范围可见的 `SKILL.md` |
| 支持的 stdio / HTTP / SSE MCP | 作为预设范围内的 MCP 行 |
| 模型建议 | 只显示，不自动修改 DSH 模型或写入模型密钥 |
| 框架私有配置、缺失资源、带未知环境变量的 MCP | 在兼容性报告中列为未转换 |

含未转换项时，默认不会安装；用户确认“只安装可转换的部分”后才继续。安装后请在 **新会话** 中选择该预设。现有会话保留原预设版本。

## 卸载行为

卸载 `dsh-modelscope` 管理插件**不会**自动删除已经导入的 MCP、技能或 Agent 预设，它们仍是 DSH 的独立资源。请先在三个页签中移除不再需要的资源，再卸载插件。重装管理插件后会按安装清单重新接管这些资源。

## 开发与测试

```bash
pnpm install --ignore-scripts
pnpm run build
node --test tests/core.test.mjs
node tests/bridge-smoke.mjs        # needs the mock server on :3090
pnpm run check
```

端到端测试使用 WSL2 Ubuntu 24.04 中的隔离 `DSH_HOME` 和独立 profile，通过真实 DSH Web 页面验证安装、同步、技能发现、预设注册和重启恢复。测试脚本与截图见 `tests/` 和 `docs/screenshots/`。

本次实际执行的检查、结果和未覆盖项记录在 [docs/TESTING.md](docs/TESTING.md)。

## 参与社区

本仓库按 [dsh-plugin topic](https://github.com/topics/dsh-plugin) 的社区约定准备。发布仓库后请：

1. 为 GitHub 仓库添加 `dsh-plugin` topic。
2. 确认仓库已创建至少 1 天，且 `package.json` 声明 `dsh.bundle`。
3. 参照 [docs/community-submission.md](docs/community-submission.md) 向上游数据目录提交一个 `<owner>__<repo>.yml`。

`description` 只陈述代码实际做到的功能，不写营销词。贡献分类建议为 `market`。

## License

MIT。第三方组件许可见 [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md)。

---

## English summary

ModelScope Hub brings ModelScope MCP servers, skills and agents into DeepSeek Harness. It adds **MCP**, **Skills** and **Agents** tabs under the built-in Plugins page, stores the ModelScope token in the DSH credential service, syncs deployed cloud MCPs (native Streamable HTTP plus a local SSE-to-stdio bridge), installs skills into the DSH user skill root with archive safety checks, and converts ModelScope agents into native DSH presets with an explicit compatibility report.

Verified against DSH `0.3.0-rc.4`. ModelScope agents are converted, not executed as their original framework. The plugin only reads ModelScope resources; it never deploys or undeploys them. See `docs/DETAIL.md` for the complete behavior and limits.
