import { randomUUID } from 'node:crypto'
import { promises as fs } from 'node:fs'
import path from 'node:path'
import { Ledger, defaultDataRoot, dshHome, skillRoot } from './state.js'
import { ModelScopeClient, ModelScopeError } from './modelscope.js'
import { installSkill, removeSkill, skillNameFor, skillStillPresent } from './skills.js'
import { bridgePath, buildMcpDraft, mcpPresent, removeMcpServer, saveMcpServer } from './mcp.js'
import {
  agentCompatibility,
  buildAgentPackage,
  installAgentPackage,
  inspectAgentInstallation,
  removeAgentPackage,
  removeAgentRevision,
} from './agents.js'
import { outsideAsyncContext } from './async-context.js'

const TOKEN_REF = 'DSH_MODELSCOPE_API_TOKEN'
const PLUGIN_VERSION = typeof __DSH_MODELSCOPE_VERSION__ === 'string' ? __DSH_MODELSCOPE_VERSION__ : '0.2.0'

export class AppError extends Error {
  constructor(message, code = 'modelscope/error', details = {}) {
    super(message)
    this.name = 'AppError'
    this.code = code
    this.details = details
  }
}

function requireObject(value) {
  if (!value || typeof value !== 'object' || Array.isArray(value)) throw new AppError('请求参数格式无效。', 'modelscope/bad-request')
  return value
}

function cleanText(value, max = 200) {
  return typeof value === 'string' ? value.trim().slice(0, max) : ''
}

export class ModelScopeService {
  constructor(ctx, config = {}) {
    this.ctx = ctx
    this.config = {
      baseUrl: cleanText(config.baseUrl, 500) || 'https://modelscope.cn/openapi/v1',
      artifactBase: cleanText(config.artifactBase, 500) || 'https://www.modelscope.cn',
      dataDir: cleanText(config.dataDir, 1000) || defaultDataRoot(),
      allowLocalMcp: config.allowLocalMcp === true,
    }
    this.dataRoot = path.resolve(this.config.dataDir)
    this.home = dshHome()
    this.skillRoot = skillRoot()
    this.ledger = new Ledger(this.dataRoot)
    this.jobs = new Map()
    this.controllers = new Map()
    this.client = new ModelScopeClient({
      baseUrl: this.config.baseUrl,
      artifactBase: this.config.artifactBase,
      getToken: () => this.token(),
    })
  }

  async init() {
    await this.ledger.init()
    await fs.mkdir(this.dataRoot, { recursive: true })
    await bridgePath(this.dataRoot).catch(() => {})
    await this.reconcileAgentInstallations().catch(() => {})
  }

  get connectors() {
    return this.ctx.get('connectors')
  }

  get pluginManager() {
    return this.ctx.get('pluginManager')
  }

  get configEditor() {
    return this.ctx.get('configEditor')
  }

  get credentials() {
    return this.ctx.get('credentials')
  }

  get mcpManager() {
    return this.ctx.get('mcpManager')
  }

  get mcpHost() {
    return {
      connectors: this.connectors,
      configEditor: this.configEditor,
      mcpManager: this.mcpManager,
      tools: this.ctx.get('tools'),
    }
  }

  async token() {
    const credentials = this.credentials
    if (!credentials) return undefined
    const resolved = await credentials.resolve(TOKEN_REF)
    return resolved?.value || undefined
  }

  async status() {
    let tokenConfigured = false
    let account
    let tokenState = 'missing'
    try {
      const token = await this.token()
      tokenConfigured = Boolean(token)
      if (token) {
        tokenState = 'configured'
        try {
          account = await this.client.me()
          tokenState = 'valid'
        } catch (error) {
          tokenState = error?.status === 401 ? 'invalid' : 'unverified'
        }
      }
    } catch {
      tokenState = 'unavailable'
    }
    await this.ledger.refresh()
    const installations = this.ledger.list()
    return {
      version: PLUGIN_VERSION,
      tokenConfigured,
      tokenState,
      account,
      dataRoot: this.dataRoot,
      allowLocalMcp: this.config.allowLocalMcp,
      counts: {
        mcp: installations.filter((entry) => entry.kind === 'mcp' && entry.state === 'installed').length,
        skill: installations.filter((entry) => entry.kind === 'skill' && entry.state === 'installed').length,
        agent: installations.filter((entry) => entry.kind === 'agent' && entry.state === 'installed').length,
      },
    }
  }

  async setToken(payload) {
    const { token } = requireObject(payload)
    const value = cleanText(token, 10000)
    if (!value) throw new AppError('请输入 ModelScope 访问令牌。', 'modelscope/token-empty')
    if (!this.credentials) throw new AppError('DSH 凭据服务不可用，无法保存密钥。', 'modelscope/credentials-unavailable')
    const verifier = new ModelScopeClient({
      baseUrl: this.config.baseUrl,
      artifactBase: this.config.artifactBase,
      getToken: () => value,
    })
    let account
    try {
      account = await verifier.me()
    } catch (error) {
      if (error instanceof ModelScopeError && error.status === 401) throw new AppError('ModelScope 密钥无效或已过期。', 'modelscope/token-invalid')
      throw error
    }
    await this.credentials.set(TOKEN_REF, value)
    return { configured: true, account }
  }

  async clearToken() {
    if (this.credentials) await this.credentials.unset(TOKEN_REF)
    return { configured: false }
  }

  async search(payload) {
    const input = requireObject(payload)
    const kind = input.kind
    if (!['mcp', 'skill', 'agent'].includes(kind)) throw new AppError('未知的资源类型。', 'modelscope/bad-request')
    return this.client.search(kind, {
      query: cleanText(input.query, 200),
      page: Number(input.page) || 1,
      category: cleanText(input.category, 100),
      hosted: typeof input.hosted === 'boolean' ? input.hosted : null,
    })
  }

  async detail(payload) {
    const input = requireObject(payload)
    const kind = input.kind
    const id = cleanText(input.id, 500)
    if (!['mcp', 'skill', 'agent'].includes(kind) || !id) throw new AppError('资源参数无效。', 'modelscope/bad-request')
    const detail = await this.client.detail(kind, id)
    if (kind === 'skill') detail.preflight = { installable: true, skillName: skillNameFor(id), archiveUrl: this.client.skillArchiveUrl(id) }
    if (kind === 'agent') detail.preflight = agentCompatibility(detail, { allowLocal: this.config.allowLocalMcp })
    if (kind === 'mcp') {
      const configs = (detail.configs || []).map((config, index) => {
        const supported = ['stdio', 'streamable_http', 'sse'].includes(config.transport)
          && (config.command || config.url)
        return {
          index,
          serverName: config.serverName,
          transport: config.transport,
          command: config.command,
          urlHint: (() => { try { return new URL(config.url).hostname } catch { return '' } })(),
          parameters: config.parameters || [],
          supported,
        }
      })
      detail.preflight = {
        installable: configs.some((config) => config.supported),
        configs,
      }
    }
    return detail
  }

  async cloud() {
    await this.ledger.refresh()
    const entries = await this.client.cloud()
    const installations = new Map(this.ledger.list().filter((entry) => entry.kind === 'mcp').map((entry) => [entry.sourceId, entry]))
    return entries.map((entry) => {
      const installed = installations.get(entry.id)
      return {
        id: entry.id,
        name: entry.name,
        description: entry.description,
        endpoints: entry.endpoints,
        installed: installed ? { state: installed.state, updatedAt: installed.updatedAt } : null,
      }
    })
  }

  installationId(kind, sourceId, suffix = '') {
    return `${kind}:${sourceId}${suffix ? `:${suffix}` : ''}`
  }

  async installations() {
    await this.ledger.refresh()
    if (this.ledger.list().some((entry) => entry.kind === 'agent' && entry.pending)) {
      await this.reconcileAgentInstallations().catch(() => {})
    }
    const entries = this.ledger.list()
    return Promise.all(entries.map(async (entry) => {
      let live = { state: entry.state }
      if (entry.kind === 'mcp' && entry.target?.connectorId) {
        live = await mcpPresent(this.mcpHost, entry.target.connectorId, entry.target.serverName)
      }
      if (entry.kind === 'skill') live = await skillStillPresent(entry)
      if (entry.kind === 'agent') {
        live = await inspectAgentInstallation(entry, {
          pluginManager: this.pluginManager,
          agentPresets: this.ctx.get('agentPresets'),
        })
      }
      return { ...entry, live }
    }))
  }

  async diagnostics(payload = {}) {
    let skills = []
    try {
      const registry = this.ctx.get('skills')
      if (registry) skills = (await registry.list({})).map((skill) => skill.name)
    } catch {}
    let mcp = []
    try {
      if (this.mcpManager) {
        mcp = this.mcpManager.list().map((server) => ({ name: server.name, state: server.status?.state, tools: server.status?.toolCount }))
      }
    } catch {}
    let plugins = []
    try {
      if (this.pluginManager) {
        plugins = (await this.pluginManager.listPlugins()).map((plugin) => ({
          id: plugin.entryId,
          name: plugin.moduleName,
          phase: plugin.fiberPhase,
          enabled: plugin.enabled,
          diagnostic: plugin.diagnostic,
        }))
      }
    } catch {}
    let presets = []
    let presetSkills = []
    const presetId = typeof payload.presetId === 'string' && payload.presetId ? payload.presetId : 'standard'
    try {
      const registry = this.ctx.get('agentPresets')
      if (registry) presets = (await registry.list()).map((preset) => ({ id: preset.id, name: preset.name }))
      if (registry && this.ctx.get('skills')) {
        const scope = await registry.acquireScope(presetId)
        try {
          presetSkills = (await this.ctx.get('skills').list({ scope: scope.key })).map((skill) => skill.name)
        } finally {
          if (typeof scope[Symbol.asyncDispose] === 'function') await scope[Symbol.asyncDispose]()
          else if (typeof scope.dispose === 'function') await scope.dispose()
        }
      }
    } catch (error) {
      presets = [{ error: error.message }]
    }
    let mcpTools = []
    try {
      const tools = this.ctx.get('tools')
      if (tools) mcpTools = tools.getAll().map((tool) => tool.name).filter((name) => name.startsWith('mcp__'))
    } catch {}
    return { skills, presetSkills, presetId, mcp, mcpTools, plugins, presets }
  }

  ensureMcpHost() {
    if (!this.connectors && !this.configEditor) {
      throw new AppError('当前 DSH profile 既没有 MCP 连接器，也没有可用的配置编辑器。', 'modelscope/mcp-unavailable')
    }
    return this.mcpHost
  }

  async prepareMcpInstall(kindId, options = {}) {
    const sourceId = cleanText(kindId, 500)
    if (!sourceId) throw new AppError('MCP id 不能为空。', 'modelscope/bad-request')
    let detail
    let transport
    let url
    let command
    let args = []
    let env = {}
    let headers = {}
    let parameters = []
    let suffix
    let token
    let displayName
    if (options.cloud === true) {
      const entries = await this.client.cloud()
      const entry = entries.find((item) => item.id === sourceId)
      if (!entry) throw new AppError('该云 MCP 不存在或当前账号无权访问。', 'modelscope/not-found')
      const endpoint = entry.endpoints.find((item) => item.endpointId === options.endpointId)
        || entry.endpoints.find((item) => item.accessible)
      if (!endpoint) throw new AppError('该云 MCP 没有可用的连接地址，请先在 ModelScope 部署。', 'modelscope/endpoint-missing')
      detail = entry._raw || entry
      transport = endpoint.transport
      const rawUrl = entry._raw?.operational_urls?.find((item) => (item.id || `${endpoint.transport}-${endpoint.hint}`) === endpoint.endpointId)?.url
        || entry._raw?.operational_urls?.find((item) => item.accessible !== false)?.url
      url = rawUrl
      suffix = `${endpoint.endpointId}:${endpoint.transport}`
      token = endpoint.authRequired ? await this.token() : undefined
      if (endpoint.authRequired && !token) throw new AppError('该云 MCP 需要 ModelScope 密钥，请先完成密钥配置。', 'modelscope/token-missing')
      displayName = entry.name || sourceId
    } else {
      detail = await this.client.detail('mcp', sourceId)
      const configIndex = Number.isInteger(options.configIndex) ? options.configIndex : 0
      const config = detail.configs?.[configIndex]
      if (!config) throw new AppError('该 MCP 没有可导入的连接配置。', 'modelscope/config-missing')
      transport = config.transport
      url = config.url
      command = config.command
      args = config.args
      env = config.env
      headers = config.headers
      parameters = config.parameters
      suffix = String(configIndex)
      displayName = detail.name || sourceId
    }
    const prepared = await buildMcpDraft({
      sourceKey: `${options.cloud ? 'cloud' : 'mcp'}:${sourceId}:${suffix}`,
      name: displayName,
      transport,
      url,
      command,
      args,
      env,
      headers,
      parameters,
      inputs: options.inputs || {},
      token,
      dataRoot: this.dataRoot,
      allowLocal: this.config.allowLocalMcp,
      forceBridge: !this.connectors,
      credentialsFile: path.join(this.home, '.credentials.yaml'),
    })
    const fingerprint = JSON.stringify({
      transport: prepared.transport,
      url: url || '',
      command: command || '',
      args: args || [],
      inputs: options.inputs || {},
    })
    return { prepared, detail, sourceId, suffix, fingerprint, displayName }
  }

  async installMcp(payload, signal, job) {
    const id = cleanText(payload.id, 500)
    const options = payload.options || {}
    job.step('resolve', '读取 MCP 配置')
    const { prepared, sourceId, suffix, fingerprint, displayName } = await this.prepareMcpInstall(id, options)
    await this.ledger.refresh()
    const installationId = this.installationId('mcp', sourceId, suffix)
    const existing = this.ledger.get(installationId)
    job.step('write', existing ? '更新 DSH MCP 配置' : '写入 DSH MCP 配置')
    const saved = await saveMcpServer(this.ensureMcpHost(), prepared, existing?.target?.connectorId, signal)
    await this.ledger.update(installationId, {
      kind: 'mcp',
      sourceId,
      name: displayName,
      state: 'installed',
      target: {
        connectorId: saved.connectorId,
        serverName: prepared.serverName,
        transport: prepared.transport,
        sourceTransport: prepared.sourceTransport || transport,
        cloud: options.cloud === true,
        endpointId: options.endpointId,
        configIndex: options.configIndex,
      },
      fingerprint,
      error: undefined,
    })
    job.step('verify', 'MCP 已写入并启动', 'done')
    return { installationId, name: displayName, transport: prepared.transport, note: prepared.note }
  }

  async cleanupAgentTargets(...targets) {
    for (const target of targets) {
      if (!target) continue
      await removeAgentRevision(target, this.dataRoot).catch(() => {})
    }
  }

  async reconcileAgentInstallations() {
    const pluginManager = this.pluginManager
    if (!pluginManager) return
    await this.ledger.refresh()
    const entries = this.ledger.list().filter((entry) => entry.kind === 'agent' && entry.pending)
    for (const entry of entries) {
      let bundles = []
      try {
        bundles = await pluginManager.listBundles({ names: [entry.target?.bundleName] })
      } catch {
        continue
      }
      const bundle = bundles.find((item) => item.name === entry.target?.bundleName)
      if (entry.pending.action === 'remove') {
        if (!bundle) {
          await this.cleanupAgentTargets(entry.target, entry.pending.previous)
          await this.ledger.remove(entry.id)
        }
        continue
      }
      if (!bundle || bundle.enabled === false) continue
      const registry = this.ctx.get('agentPresets')
      if (!registry || !entry.target?.presetId) continue
      try {
        const roster = await registry.list()
        if (!roster.some((preset) => preset.id === entry.target.presetId)) continue
        await registry.resolve(entry.target.presetId)
      } catch {
        continue
      }
      const previous = entry.pending.action === 'update' ? entry.pending.previous : undefined
      await this.ledger.update(entry.id, { state: 'installed', pending: undefined, error: undefined })
      await this.cleanupAgentTargets(previous)
    }
  }

  async restoreAgentTarget(target, pluginManager) {
    if (!target?.path) throw new Error('没有可回滚的旧 Agent 包路径。')
    const result = await outsideAsyncContext(() => pluginManager.installBundle(target.path, { enabled: true, saveExact: true }))
    if (!['applied', 'restart-required'].includes(result.application)) {
      throw new Error(result.error?.diagnostic || result.packageResult?.output || 'DSH 插件管理器拒绝恢复旧模式。')
    }
    return result
  }

  async installAgentResource(payload, _signal, job) {
    const id = cleanText(payload.id, 500)
    const pluginManager = this.pluginManager
    const registry = this.ctx.get('agentPresets')
    if (!pluginManager) throw new AppError('当前 DSH profile 没有插件管理器，无法导入官方 DSH 模式。', 'modelscope/plugin-manager-unavailable')
    if (!registry) throw new AppError('当前 DSH profile 没有 Agent 模式注册表，无法导入官方 DSH 模式。', 'modelscope/agent-presets-unavailable')
    await this.ledger.refresh()
    const existing = this.ledger.get(this.installationId('agent', id))
    if (existing?.pending) {
      throw new AppError('该 Agent 有一个等待 DSH 重启完成的变更，请重启后再继续。', 'modelscope/agent-restart-pending')
    }
    job.step('detail', '读取 Agent 详情并生成兼容性报告')
    const detail = await this.client.detail('agent', id)
    const compatibility = agentCompatibility(detail, { allowLocal: this.config.allowLocalMcp })
    if (payload.options?.allowPartial !== true && compatibility.partial) {
      throw new AppError('该 Agent 含未转换内容。请确认“只安装可用部分”后重试。', 'modelscope/partial-agent', { issues: compatibility.issues })
    }
    job.step('prepare', '生成 DSH 原生模式包')
    const prepared = await buildAgentPackage({ detail, sourceId: id, dataRoot: this.dataRoot, allowLocal: this.config.allowLocalMcp })
    let installed
    if (!existing) {
      try {
        job.step('install', '安装 DSH 官方模式')
        installed = await installAgentPackage({ prepared, pluginManager })
        if (!installed.needsRestart) {
          job.step('verify', '核对官方 Agent 模式注册表')
          await registry.resolve(prepared.presetId)
        }
      } catch (error) {
        if (installed && !installed.needsRestart) {
          await removeAgentPackage(installed, { pluginManager }).catch(() => {})
        }
        await this.cleanupAgentTargets({ revisionDir: prepared.revisionDir })
        throw new AppError(`导入 DSH 模式失败：${error?.message || String(error)}`, error?.code || 'modelscope/agent-install-failed')
      }
      const pending = installed.needsRestart ? { action: 'install', revisionDir: prepared.revisionDir } : undefined
      const installationId = this.installationId('agent', id)
      await this.ledger.update(installationId, {
        kind: 'agent',
        sourceId: id,
        name: detail.name || id,
        state: installed.needsRestart ? 'restart-required' : 'installed',
        target: installed.target,
        ...(pending ? { pending } : {}),
        compatibility,
        error: undefined,
      })
      job.step('verify', installed.needsRestart ? '模式已安装，重启 DSH 后可在新建会话中选择' : '官方 Agent 模式已可用', 'done')
      return {
        installationId,
        name: detail.name || id,
        presetId: prepared.presetId,
        needsRestart: installed.needsRestart,
        compatibility,
      }
    }

    let oldPresent = true
    try {
      const bundles = await pluginManager.listBundles({ names: [existing.target?.bundleName] })
      oldPresent = bundles.some((item) => item.name === existing.target?.bundleName)
    } catch {}
    if (oldPresent) {
      job.step('replace', '保留旧模式并准备替换')
      let removed
      try {
        removed = await removeAgentPackage(existing, { pluginManager })
      } catch (error) {
        await this.cleanupAgentTargets({ revisionDir: prepared.revisionDir })
        throw new AppError(`无法替换旧模式：${error?.message || String(error)}`, 'modelscope/agent-replace-failed')
      }
      if (removed.needsRestart) {
        await this.cleanupAgentTargets({ revisionDir: prepared.revisionDir })
        throw new AppError('DSH 需要重启后才能替换正在使用的模式。现有模式保持不变；重启后请再试。', 'modelscope/agent-replace-restart-required')
      }
    }

    try {
      job.step('install', '安装新的 DSH 官方模式')
      installed = await installAgentPackage({ prepared, pluginManager })
      if (!installed.needsRestart) {
        job.step('verify', '核对官方 Agent 模式注册表')
        await registry.resolve(prepared.presetId)
      }
    } catch (error) {
      let rollbackNote = ''
      if (installed && !installed.needsRestart) {
        await removeAgentPackage(installed, { pluginManager }).catch(() => {})
      }
      await this.cleanupAgentTargets({ revisionDir: prepared.revisionDir })
      try {
        const restored = await this.restoreAgentTarget(existing.target, pluginManager)
        await this.ledger.update(existing.id, {
          state: restored.application === 'restart-required' ? 'restart-required' : 'installed',
          error: undefined,
        })
        rollbackNote = restored.application === 'restart-required' ? '旧模式已保留，重启后恢复。' : '旧模式已恢复。'
      } catch (rollbackError) {
        const both = `新模式启用失败：${error?.message || String(error)}；旧模式回滚失败：${rollbackError?.message || String(rollbackError)}`
        await this.ledger.update(existing.id, { state: 'failed', error: both }).catch(() => {})
        throw new AppError(both, 'modelscope/agent-rollback-failed')
      }
      throw new AppError(`更新 DSH 模式失败：${error?.message || String(error)}。${rollbackNote}`, 'modelscope/agent-update-failed')
    }

    const installationId = existing.id
    if (installed.needsRestart) {
      await this.ledger.update(installationId, {
        kind: 'agent',
        sourceId: id,
        name: detail.name || id,
        state: 'restart-required',
        target: installed.target,
        pending: { action: 'update', revisionDir: prepared.revisionDir, previous: existing.target },
        compatibility,
        error: undefined,
      })
      job.step('verify', '新模式已安装，重启 DSH 后生效', 'done')
      return { installationId, name: detail.name || id, presetId: prepared.presetId, needsRestart: true, compatibility }
    }

    await this.ledger.update(installationId, {
      kind: 'agent',
      sourceId: id,
      name: detail.name || id,
      state: 'installed',
      target: installed.target,
      pending: undefined,
      compatibility,
      error: undefined,
    })
    await this.cleanupAgentTargets(existing.target)
    job.step('verify', '更新的官方 Agent 模式已可用', 'done')
    return { installationId, name: detail.name || id, presetId: prepared.presetId, needsRestart: false, compatibility }
  }

  async installResource(payload, signal, job) {
    const kind = payload.kind
    const id = cleanText(payload.id, 500)
    if (!['mcp', 'skill', 'agent'].includes(kind) || !id) throw new AppError('安装参数无效。', 'modelscope/bad-request')
    if (kind === 'mcp') return this.installMcp(payload, signal, job)
    if (kind === 'skill') {
      if (!this.client) throw new AppError('ModelScope 客户端不可用。', 'modelscope/unavailable')
      job.step('detail', '读取技能详情')
      const detail = await this.client.detail('skill', id, signal)
      job.step('download', '下载并校验技能包')
      const installed = await installSkill({
        client: this.client,
        id,
        detail,
        root: this.skillRoot,
        home: this.home,
        signal,
      })
      const installationId = this.installationId('skill', id)
      await this.ledger.update(installationId, {
        kind: 'skill',
        sourceId: id,
        name: detail.name || id,
        state: 'installed',
        target: installed.target,
        manifest: installed.manifest,
        error: undefined,
      })
      job.step('verify', '技能已安装到 DSH 技能目录', 'done')
      return { installationId, name: detail.name || id, skillName: installed.target.skillName }
    }
    return this.installAgentResource(payload, signal, job)
  }

  async syncCloud(_payload, signal, job) {
    job.step('list', '读取 ModelScope 云部署 MCP')
    await this.ledger.refresh()
    const entries = await this.client.cloud()
    let changed = 0
    let skipped = 0
    const failures = []
    for (const entry of entries) {
      for (const endpoint of entry.endpoints) {
        if (!endpoint.accessible) {
          skipped += 1
          continue
        }
        const installationId = this.installationId('mcp', entry.id, `${endpoint.endpointId}:${endpoint.transport}`)
        const existing = this.ledger.get(installationId)
        if (existing?.state === 'installed') {
          try {
            const current = await this.prepareMcpInstall(entry.id, { cloud: true, endpointId: endpoint.endpointId })
            if (existing.fingerprint === current.fingerprint) {
              skipped += 1
              continue
            }
          } catch {
            // A changed endpoint is handled by the write below.
          }
        }
        try {
          job.step('sync', `同步 ${entry.name} · ${endpoint.transport}`)
          await this.installMcp({ id: entry.id, options: { cloud: true, endpointId: endpoint.endpointId } }, signal, job)
          changed += 1
        } catch (error) {
          failures.push({ id: entry.id, name: entry.name, message: error.message })
        }
      }
    }
    job.step('verify', `同步完成：更新 ${changed}，跳过 ${skipped}，失败 ${failures.length}`, 'done')
    return { changed, skipped, failures, total: entries.length }
  }

  async removeInstallation(payload) {
    const id = cleanText(payload.installationId, 1000)
    await this.ledger.refresh()
    const entry = this.ledger.get(id)
    if (!entry) throw new AppError('找不到该安装记录。', 'modelscope/not-found')
    if (entry.kind === 'mcp') try {
      await removeMcpServer(this.ensureMcpHost(), entry.target?.connectorId)
    } catch (error) {
      if (!/not found|不存在/i.test(error?.message || '')) throw error
    }
    if (entry.kind === 'skill') await removeSkill(entry, { root: this.skillRoot })
    if (entry.kind === 'agent') {
      if (entry.pending) throw new AppError('该 Agent 有一个等待 DSH 重启完成的变更，请重启后再继续。', 'modelscope/agent-restart-pending')
      const result = await removeAgentPackage(entry, { pluginManager: this.pluginManager })
      if (result.needsRestart) {
        await this.ledger.update(id, { state: 'restart-required', pending: { action: 'remove' }, error: undefined })
        return { removed: id, needsRestart: true }
      }
      await this.cleanupAgentTargets(entry.target)
    }
    await this.ledger.remove(id)
    return { removed: id, needsRestart: false }
  }

  async start(payload) {
    const input = requireObject(payload)
    const type = cleanText(input.type, 30)
    if (!['install', 'sync-cloud', 'remove', 'update'].includes(type)) throw new AppError('未知操作。', 'modelscope/bad-request')
    const id = randomUUID()
    const job = {
      id,
      type,
      state: 'running',
      startedAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      steps: [],
      result: undefined,
      error: undefined,
      step(title, detail, state = 'running') {
        for (const previous of this.steps) if (previous.state === 'running') previous.state = 'done'
        this.steps.push({ title, detail, state, at: new Date().toISOString() })
        this.updatedAt = new Date().toISOString()
      },
    }
    this.jobs.set(id, job)
    const controller = new AbortController()
    this.controllers.set(id, controller)
    this.#trimJobs()
    queueMicrotask(async () => {
      try {
        let result
        if (type === 'install') result = await this.installResource(input, controller.signal, job)
        else if (type === 'sync-cloud') result = await this.syncCloud(input, controller.signal, job)
        else if (type === 'remove') result = await this.removeInstallation(input)
        else if (type === 'update') {
          await this.ledger.refresh()
          const entry = this.ledger.get(cleanText(input.installationId, 1000))
          if (!entry) throw new AppError('找不到该安装记录。', 'modelscope/not-found')
          if (entry.kind === 'mcp') {
            const options = entry.target?.cloud
              ? { cloud: true, endpointId: entry.target.endpointId }
              : { configIndex: Number(entry.target?.configIndex) || 0 }
            result = await this.installMcp({ id: entry.sourceId, options }, controller.signal, job)
          }
          else if (entry.kind === 'skill') result = await this.installResource({ kind: 'skill', id: entry.sourceId }, controller.signal, job)
          else if (entry.kind === 'agent') result = await this.installResource({ kind: 'agent', id: entry.sourceId, options: { allowPartial: true } }, controller.signal, job)
        }
        job.state = 'done'
        job.result = result
        job.updatedAt = new Date().toISOString()
      } catch (error) {
        job.state = controller.signal.aborted ? 'cancelled' : 'failed'
        job.error = { code: error?.code || 'modelscope/error', message: error?.message || String(error), details: error?.details || {} }
        job.updatedAt = new Date().toISOString()
      } finally {
        this.controllers.delete(id)
      }
    })
    return { operationId: id }
  }

  getOperation(payload) {
    const id = cleanText(requireObject(payload).operationId, 100)
    const job = this.jobs.get(id)
    if (!job) throw new AppError('找不到该操作，可能已因 DSH 重启而结束。', 'modelscope/operation-missing')
    return {
      id: job.id,
      type: job.type,
      state: job.state,
      steps: job.steps,
      result: job.result,
      error: job.error,
      startedAt: job.startedAt,
      updatedAt: job.updatedAt,
    }
  }

  cancel(payload) {
    const id = cleanText(requireObject(payload).operationId, 100)
    const controller = this.controllers.get(id)
    if (!controller) return { cancelled: false }
    controller.abort()
    return { cancelled: true }
  }

  #trimJobs() {
    if (this.jobs.size <= 50) return
    const finished = [...this.jobs.values()].filter((job) => job.state !== 'running').sort((a, b) => a.updatedAt.localeCompare(b.updatedAt))
    for (const job of finished.slice(0, this.jobs.size - 50)) this.jobs.delete(job.id)
  }

  async call(method, payload, signal) {
    switch (method) {
      case 'status': return this.status()
      case 'setToken': return this.setToken(payload)
      case 'clearToken': return this.clearToken()
      case 'search': return this.search(payload)
      case 'detail': return this.detail(payload)
      case 'cloud': return this.cloud()
      case 'installations': return this.installations()
      case 'diagnostics': return this.diagnostics(payload || {})
      case 'start': return this.start(payload)
      case 'operation': return this.getOperation(payload)
      case 'cancel': return this.cancel(payload)
      default: throw new AppError(`未知接口 ${method}`, 'modelscope/method-not-found')
    }
  }
}
