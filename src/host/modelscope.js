const DEFAULT_BASE_URL = 'https://modelscope.cn/openapi/v1'
const DEFAULT_ARTIFACT_BASE = 'https://www.modelscope.cn'
const PAGE_SIZE = 20

export class ModelScopeError extends Error {
  constructor(message, { status = 0, code = 'modelscope/error', retryable = false } = {}) {
    super(message)
    this.name = 'ModelScopeError'
    this.status = status
    this.code = code
    this.retryable = retryable
  }
}

function asString(value, fallback = '') {
  return typeof value === 'string' ? value : fallback
}

function asArray(value) {
  return Array.isArray(value) ? value : []
}

function localizeDescription(item) {
  const zh = item?.locales?.zh?.description
  const en = item?.locales?.en?.description
  return asString(item?.description) || asString(zh) || asString(en)
}

function itemName(item) {
  return asString(item?.display_name) || asString(item?.chinese_name) || asString(item?.name) || asString(item?.id)
}

export function normalizeTransport(value) {
  const raw = asString(value).toLowerCase().replaceAll('-', '_')
  if (raw === 'sse') return 'sse'
  if (raw === 'streamable_http' || raw === 'streamablehttp' || raw === 'http' || raw === 'mcp') return 'streamable_http'
  if (raw === 'stdio') return 'stdio'
  return raw || 'unknown'
}

export function normalizeMcpSummary(item) {
  return {
    id: asString(item?.id),
    name: itemName(item),
    description: localizeDescription(item),
    categories: asArray(item?.categories).filter((x) => typeof x === 'string'),
    tags: asArray(item?.tags).filter((x) => typeof x === 'string'),
    views: Number(item?.view_count ?? item?.views ?? 0) || 0,
    hosted: item?.is_hosted === true,
  }
}

export function normalizeSkillSummary(item) {
  return {
    id: asString(item?.id),
    name: itemName(item),
    description: localizeDescription(item),
    owner: asString(item?.owner),
    developer: asString(item?.developer),
    license: asString(item?.license),
    category: asString(item?.category),
    downloads: Number(item?.downloads ?? 0) || 0,
    views: Number(item?.view_count ?? 0) || 0,
    updatedAt: asString(item?.last_modified),
  }
}

export function normalizeAgentSummary(item) {
  return {
    id: asString(item?.id),
    name: itemName(item),
    description: localizeDescription(item),
    owner: asString(item?.owner),
    framework: asString(item?.framework),
    license: asString(item?.license),
    categories: asArray(item?.categories).filter((x) => typeof x === 'string'),
    downloads: Number(item?.downloads ?? 0) || 0,
    views: Number(item?.views ?? item?.view_count ?? 0) || 0,
    updatedAt: asString(item?.last_modified),
  }
}

function normalizeMcpConfigs(serverConfig) {
  const result = []
  for (const block of asArray(serverConfig)) {
    if (!block || typeof block !== 'object') continue
    const transport = normalizeTransport(block.transport)
    const parameters = []
    for (const [key, value] of Object.entries(block.parameters && typeof block.parameters === 'object' ? block.parameters : {})) {
      if (!value || typeof value !== 'object') continue
      parameters.push({
        key,
        name: asString(value.name, key),
        in: asString(value.in, 'env'),
        description: asString(value.description),
        required: value.required !== false,
        secret: /authorization|token|key|secret|password/i.test(`${key} ${value.name} ${value.description}`),
      })
    }
    const servers = block.mcpServers && typeof block.mcpServers === 'object' ? block.mcpServers : {}
    for (const [serverName, config] of Object.entries(servers)) {
      if (!config || typeof config !== 'object') continue
      const ownTransport = normalizeTransport(config.transport || config.type || block.transport)
      const args = asArray(config.args).filter((x) => typeof x === 'string')
      const env = {}
      if (config.env && typeof config.env === 'object') {
        for (const [k, v] of Object.entries(config.env)) if (typeof v === 'string') env[k] = v
      }
      const headers = {}
      if (config.headers && typeof config.headers === 'object') {
        for (const [k, v] of Object.entries(config.headers)) if (typeof v === 'string') headers[k] = v
      }
      result.push({
        serverName: asString(serverName, 'server'),
        transport: ownTransport,
        command: asString(config.command),
        args,
        env,
        url: asString(config.url),
        headers,
        parameters,
      })
    }
  }
  return result
}

function normalizeCloudUrl(url) {
  const transport = normalizeTransport(url?.transport_type)
  let hint = ''
  try {
    const parsed = new URL(asString(url?.url))
    hint = parsed.hostname
  } catch {
    hint = ''
  }
  return {
    endpointId: asString(url?.id) || `${transport}-${hint || 'endpoint'}`,
    transport,
    authRequired: url?.auth_required === true,
    expiration: asString(url?.expiration),
    accessible: url?.accessible !== false,
    hint,
  }
}

export class ModelScopeClient {
  constructor({ baseUrl = DEFAULT_BASE_URL, artifactBase = DEFAULT_ARTIFACT_BASE, getToken, fetchImpl = fetch } = {}) {
    this.baseUrl = baseUrl.replace(/\/+$/, '')
    this.artifactBase = artifactBase.replace(/\/+$/, '')
    this.getToken = getToken
    this.fetch = fetchImpl
  }

  async request(path, { method = 'GET', body, signal, auth = true, timeoutMs = 30000 } = {}) {
    const token = auth && this.getToken ? await this.getToken() : undefined
    const timeout = AbortSignal.timeout(timeoutMs)
    const combined = signal ? AbortSignal.any([signal, timeout]) : timeout
    const headers = { accept: 'application/json', 'user-agent': 'dsh-modelscope/0.1.0' }
    if (token) headers.authorization = `Bearer ${token}`
    if (body !== undefined) headers['content-type'] = 'application/json'
    let response
    try {
      response = await this.fetch(`${this.baseUrl}${path}`, {
        method,
        headers,
        body: body === undefined ? undefined : JSON.stringify(body),
        signal: combined,
      })
    } catch (error) {
      const timedOut = timeout.aborted || error?.name === 'TimeoutError'
      throw new ModelScopeError(timedOut ? 'ModelScope 请求超时，请稍后重试。' : '无法连接 ModelScope，请检查网络后重试。', {
        code: timedOut ? 'modelscope/timeout' : 'modelscope/network',
        retryable: true,
      })
    }
    const text = await response.text()
    let payload
    try {
      payload = text ? JSON.parse(text) : {}
    } catch {
      throw new ModelScopeError('ModelScope 返回了无法解析的响应。', { status: response.status, code: 'modelscope/invalid-response' })
    }
    if (!response.ok || payload?.success === false) {
      const status = response.status
      const apiMessage = asString(payload?.message)
      const code = status === 401 ? 'modelscope/unauthorized'
        : status === 403 ? 'modelscope/forbidden'
          : status === 404 ? 'modelscope/not-found'
            : status === 429 ? 'modelscope/rate-limited'
              : 'modelscope/error'
      const message = status === 401 ? 'ModelScope 密钥无效或已过期，请重新配置。'
        : status === 403 ? '当前 ModelScope 账号无权访问该资源。'
          : status === 404 ? 'ModelScope 中找不到该资源，它可能已被删除。'
            : status === 429 ? 'ModelScope 请求过于频繁，请稍后再试。'
              : apiMessage || `ModelScope 请求失败（HTTP ${status}）。`
      throw new ModelScopeError(message, { status, code, retryable: status === 429 || status >= 500 })
    }
    return payload
  }

  async me(signal) {
    const payload = await this.request('/users/me', { signal })
    const data = payload?.data ?? {}
    return {
      username: asString(data.username) || asString(data.name) || asString(data.nickname) || asString(data.id),
      displayName: asString(data.nickname) || asString(data.name) || asString(data.username),
    }
  }

  async search(kind, { query = '', page = 1, category = '', hosted = null } = {}, signal) {
    const safePage = Math.max(1, Number.isFinite(Number(page)) ? Math.trunc(Number(page)) : 1)
    if (kind === 'mcp') {
      const filter = {}
      if (category) filter.category = category
      if (typeof hosted === 'boolean') filter.is_hosted = hosted
      const payload = await this.request('/mcp/servers', {
        method: 'PUT',
        body: { search: query || undefined, filter, page_number: safePage, page_size: PAGE_SIZE },
        signal,
      })
      const data = payload?.data ?? {}
      return {
        items: asArray(data.mcp_server_list).map(normalizeMcpSummary).filter((x) => x.id),
        total: Number(data.total_count ?? 0) || 0,
        page: safePage,
        pageSize: PAGE_SIZE,
        capped: safePage * PAGE_SIZE >= 100,
      }
    }
    if (kind === 'skill') {
      const params = new URLSearchParams({ page_number: String(safePage), page_size: String(PAGE_SIZE) })
      if (query) params.set('search', query)
      if (category) params.set('filter.category', category)
      const payload = await this.request(`/skills?${params}`, { signal })
      const data = payload?.data ?? {}
      return {
        items: asArray(data.skills).map(normalizeSkillSummary).filter((x) => x.id),
        total: Number(data.total ?? 0) || 0,
        page: safePage,
        pageSize: PAGE_SIZE,
      }
    }
    if (kind === 'agent') {
      const params = new URLSearchParams({ page_number: String(safePage), page_size: String(PAGE_SIZE) })
      if (query) params.set('search', query)
      if (category) params.set('filter.category', category)
      const payload = await this.request(`/agents?${params}`, { signal })
      const data = payload?.data ?? {}
      return {
        items: asArray(data.agents).map(normalizeAgentSummary).filter((x) => x.id),
        total: Number(data.total ?? 0) || 0,
        page: safePage,
        pageSize: PAGE_SIZE,
      }
    }
    throw new ModelScopeError('不支持的资源类型。', { code: 'modelscope/invalid-kind' })
  }

  async detail(kind, id, signal) {
    if (typeof id !== 'string' || !id.trim()) throw new ModelScopeError('资源 id 不能为空。', { code: 'modelscope/invalid-id' })
    const path = id.split('/').map(encodeURIComponent).join('/')
    if (kind === 'mcp') {
      const payload = await this.request(`/mcp/servers/${path}`, { signal })
      const data = payload?.data ?? {}
      return {
        ...normalizeMcpSummary(data),
        author: asString(data.author),
        sourceUrl: asString(data.source_url),
        readme: asString(data.readme),
        isHosted: data.is_hosted === true,
        configs: normalizeMcpConfigs(data.server_config),
        envSchema: data.env_schema && typeof data.env_schema === 'object' ? data.env_schema : {},
      }
    }
    if (kind === 'skill') {
      const payload = await this.request(`/skills/${path}`, { signal })
      const data = payload?.data ?? {}
      return { ...normalizeSkillSummary(data), sourceUrl: asString(data.source_url), installCommands: asArray(data.install_command) }
    }
    if (kind === 'agent') {
      const payload = await this.request(`/agents/${path}`, { signal })
      const data = payload?.data ?? {}
      return {
        ...normalizeAgentSummary(data),
        readme: asString(data.readme),
        mcps: asArray(data.mcps).map((m) => ({
          name: asString(m?.name) || asString(m?.key),
          description: asString(m?.description),
          enabled: m?.enabled !== false,
          command: asString(m?.command),
          args: asArray(m?.args).filter((x) => typeof x === 'string'),
          url: asString(m?.url),
          transport: normalizeTransport(m?.transport || m?.type || (m?.url ? 'streamable_http' : 'stdio')),
          env: m?.env && typeof m.env === 'object' ? m.env : {},
          headers: m?.headers && typeof m.headers === 'object' ? m.headers : {},
        })).filter((m) => m.name || m.command || m.url),
        skills: asArray(data.skills).map((s) => ({
          name: asString(s?.name) || asString(s?.dir_name),
          description: asString(s?.description),
          content: asString(s?.content),
        })).filter((s) => s.name && s.content),
        systemFiles: asArray(data.system_files).map((f) => ({ name: asString(f?.name), content: asString(f?.content) })).filter((f) => f.name),
        models: asArray(data.models).map((m) => ({
          modelName: asString(m?.model_name),
          provider: asString(m?.provider),
          providerId: asString(m?.provider_id),
          protocol: asString(m?.protocol),
        })),
      }
    }
    throw new ModelScopeError('不支持的资源类型。', { code: 'modelscope/invalid-kind' })
  }

  async cloud(signal) {
    const payload = await this.request('/mcp/servers/operational', { signal })
    const data = payload?.data ?? {}
    const raw = asArray(data.mcp_server_list)
    return raw.map((item) => ({
      ...normalizeMcpSummary(item),
      endpoints: asArray(item?.operational_urls).map(normalizeCloudUrl),
      _raw: item,
    }))
  }

  async cloudPublic(signal) {
    const entries = await this.cloud(signal)
    return entries.map(({ _raw, ...entry }) => entry)
  }

  skillArchiveUrl(id) {
    const safe = String(id).split('/').map(encodeURIComponent).join('/').replaceAll('%40', '@')
    return `${this.artifactBase}/skills/${safe}/archive/zip/master`
  }

  async downloadSkillArchive(id, signal) {
    const url = this.skillArchiveUrl(id)
    const timeout = AbortSignal.timeout(60000)
    const combined = signal ? AbortSignal.any([signal, timeout]) : timeout
    let response
    try {
      response = await this.fetch(url, { headers: { 'user-agent': 'dsh-modelscope/0.1.0' }, signal: combined })
    } catch {
      throw new ModelScopeError('下载技能包失败，请检查网络后重试。', { code: 'modelscope/download-failed', retryable: true })
    }
    if (!response.ok) {
      throw new ModelScopeError(`下载技能包失败（HTTP ${response.status}）。`, { status: response.status, code: 'modelscope/download-failed' })
    }
    const length = Number(response.headers.get('content-length') ?? 0)
    if (length > 20 * 1024 * 1024) throw new ModelScopeError('技能包超过 20 MB 限制，已拒绝安装。', { code: 'modelscope/archive-too-large' })
    const buffer = Buffer.from(await response.arrayBuffer())
    if (buffer.length > 20 * 1024 * 1024) throw new ModelScopeError('技能包超过 20 MB 限制，已拒绝安装。', { code: 'modelscope/archive-too-large' })
    return buffer
  }
}
