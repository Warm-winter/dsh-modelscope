import { randomUUID } from 'node:crypto'
import { promises as fs } from 'node:fs'
import path from 'node:path'
import { Ledger, defaultDataRoot, dshHome, skillRoot } from './state.js'
import { ModelScopeClient, ModelScopeError } from './modelscope.js'
import { installSkill, removeSkill, skillNameFor, skillStillPresent } from './skills.js'
import { bridgePath, buildMcpDraft, mcpPresent, removeMcpServer, saveMcpServer } from './mcp.js'
import { agentCompatibility, buildAgentPackage, installAgentPackage, removeAgentPackage } from './agents.js'

const TOKEN_REF = 'DSH_MODELSCOPE_API_TOKEN'
const PLUGIN_VERSION = '0.1.0'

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
    const entries = this.ledger.list()
    return Promise.all(entries.map(async (entry) => {
      let live = { state: entry.state }
      if (entry.kind === 'mcp' && entry.target?.connectorId) {
        live = await mcpPresent(this.mcpHost, entry.target.connectorId, entry.target.serverName)
      }
      if (entry.kind === 'skill') live = await skillStillPresent(entry)
      if (entry.kind === 'agent' && this.pluginManager) {
        try {
          const bundles = await this.pluginManager.listBundles({ names: [entry.target?.bundleName] })
          const bundle = bundles.find((item) => item.name === entry.target?.bundleName)
          live = bundle ? { state: bundle.enabled ? 'installed' : 'off' } : { state: 'missing' }
        } catch {
          live = { state: 'unknown' }
        }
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
    job.step('detail', '读取 Agent 详情并生成兼容性报告')
    const detail = await this.client.detail('agent', id, signal)
    const compatibility = agentCompatibility(detail, { allowLocal: this.config.allowLocalMcp })
    if (payload.options?.allowPartial !== true && compatibility.partial) {
      throw new AppError('该 Agent 含未转换内容。请确认“只安装可用部分”后重试。', 'modelscope/partial-agent', { issues: compatibility.issues })
    }
    if (!this.pluginManager) throw new AppError('当前 DSH profile 没有插件管理器，无法安装 Agent 预设。', 'modelscope/plugin-manager-unavailable')
    const existing = this.ledger.get(this.installationId('agent', id))
    if (existing?.target?.bundleName && this.pluginManager) {
      job.step('replace', '移除旧的 Agent 预设')
      await removeAgentPackage(existing, { pluginManager: this.pluginManager }).catch(() => {})
    }
    const prepared = await buildAgentPackage({ detail, sourceId: id, dataRoot: this.dataRoot, allowLocal: this.config.allowLocalMcp })
    job.step('install', '安装 DSH Agent 预设')
    const installed = await installAgentPackage({ prepared, pluginManager: this.pluginManager })
    try {
      const registry = this.ctx.get('agentPresets')
      if (registry) await registry.resolve(prepared.presetId)
    } catch (error) {
      await removeAgentPackage(installed, { pluginManager: this.pluginManager }).catch(() => {})
      throw new AppError(`Agent 预设激活失败：${error.message}`, 'modelscope/agent-activation-failed')
    }
    const installationId = this.installationId('agent', id)
    await this.ledger.update(installationId, {
      kind: 'agent',
      sourceId: id,
      name: detail.name || id,
      state: installed.needsRestart ? 'restart-required' : 'installed',
      target: installed.target,
      compatibility,
      error: undefined,
    })
    job.step('verify', installed.needsRestart ? '预设已安装，重启 DSH 后生效' : '预设已安装', 'done')
    return { installationId, name: detail.name || id, presetId: prepared.presetId, needsRestart: installed.needsRestart, compatibility }
  }

  async syncCloud(_payload, signal, job) {
    job.step('list', '读取 ModelScope 云部署 MCP')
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
    const entry = this.ledger.get(id)
    if (!entry) throw new AppError('找不到该安装记录。', 'modelscope/not-found')
    if (entry.kind === 'mcp') try {
      await removeMcpServer(this.ensureMcpHost(), entry.target?.connectorId)
    } catch (error) {
      if (!/not found|不存在/i.test(error?.message || '')) throw error
    }
    if (entry.kind === 'skill') await removeSkill(entry, { root: this.skillRoot })
    if (entry.kind === 'agent') await removeAgentPackage(entry, { pluginManager: this.pluginManager })
    await this.ledger.remove(id)
    return { removed: id }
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
