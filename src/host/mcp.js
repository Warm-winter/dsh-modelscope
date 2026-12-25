import { createHash } from 'node:crypto'
import { promises as fs } from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const moduleDir = path.dirname(fileURLToPath(import.meta.url))
const distDir = path.basename(moduleDir) === 'dist' ? moduleDir : path.resolve(moduleDir, '..', '..', 'dist')

function shortHash(value) {
  return createHash('sha256').update(value).digest('hex').slice(0, 10)
}

export function connectorName(sourceKey) {
  return `ms-${shortHash(sourceKey)}`
}

function privateHost(hostname) {
  const host = hostname.toLowerCase()
  if (host === 'localhost' || host.endsWith('.localhost') || host === '0.0.0.0' || host === '::1' || host === '[::1]') return true
  if (/^127\./.test(host) || /^10\./.test(host) || /^192\.168\./.test(host)) return true
  const match = /^172\.(\d+)\./.exec(host)
  if (match && Number(match[1]) >= 16 && Number(match[1]) <= 31) return true
  if (/^169\.254\./.test(host) || host.endsWith('.local')) return true
  return false
}

export function validateRemoteUrl(value, { allowLocal = false } = {}) {
  let url
  try {
    url = new URL(value)
  } catch {
    throw new Error('MCP 服务地址不是有效 URL。')
  }
  if (url.username || url.password) throw new Error('MCP 服务地址不能包含用户名或密码。')
  if (url.protocol !== 'https:' && !(allowLocal && url.protocol === 'http:')) {
    throw new Error('MCP 服务地址必须使用 HTTPS。')
  }
  if (!allowLocal && privateHost(url.hostname)) throw new Error('MCP 服务地址不能指向本机或私网。')
  return url.toString()
}

export async function bridgePath(dataRoot) {
  const dir = path.join(dataRoot, 'bin')
  await fs.mkdir(dir, { recursive: true })
  const source = path.join(distDir, 'sse-bridge.mjs')
  const bytes = await fs.readFile(source)
  const digest = createHash('sha256').update(bytes).digest('hex').slice(0, 10)
  const target = path.join(dir, `sse-bridge-${digest}.mjs`)
  let current
  try { current = await fs.readFile(target) } catch { current = undefined }
  if (!current || !current.equals(bytes)) {
    const temp = `${target}.${process.pid}.tmp`
    await fs.writeFile(temp, bytes, { mode: 0o755 })
    await fs.rename(temp, target)
  }
  return target
}

async function firstServers(connectors, signal) {
  const iterator = connectors.watchServers(signal)[Symbol.asyncIterator]()
  const first = await iterator.next()
  await iterator.return?.()
  if (first.done) throw new Error('DSH MCP 连接器当前不可用。')
  return first.value
}

export async function currentServers(connectors, signal) {
  return firstServers(connectors, signal)
}

function draftRow(key, value, secret = false) {
  return { key, value, secret }
}

function normalizeHeaders(headers, parameters, inputs) {
  const rows = []
  let bearer
  for (const [key, value] of Object.entries(headers || {})) {
    if (key.toLowerCase() === 'authorization') {
      bearer = String(value).replace(/^Bearer\s+/i, '')
    } else {
      rows.push(draftRow(key, String(value), /token|key|secret|authorization/i.test(key)))
    }
  }
  for (const parameter of parameters || []) {
    const value = inputs?.[parameter.key]
    if (parameter.in !== 'header') continue
    if (value === undefined || value === '') {
      if (parameter.required) throw new Error(`请填写 ${parameter.name || parameter.key}。`)
      continue
    }
    if (parameter.name.toLowerCase() === 'authorization') bearer = String(value).replace(/^Bearer\s+/i, '')
    else rows.push(draftRow(parameter.name, String(value), parameter.secret))
  }
  return { rows, bearer }
}

function normalizeEnv(configEnv, parameters, inputs) {
  const rows = []
  for (const [key, value] of Object.entries(configEnv || {})) rows.push(draftRow(key, String(value), /token|key|secret|password/i.test(key)))
  for (const parameter of parameters || []) {
    if (parameter.in !== 'env') continue
    const value = inputs?.[parameter.key]
    if (value === undefined || value === '') {
      if (parameter.required) throw new Error(`请填写 ${parameter.name || parameter.key}。`)
      continue
    }
    rows.push(draftRow(parameter.name || parameter.key, String(value), parameter.secret))
  }
  return rows
}

export async function buildMcpDraft({
  sourceKey,
  name,
  transport,
  url,
  command,
  args,
  env,
  headers,
  parameters,
  inputs,
  token,
  dataRoot,
  allowLocal = false,
  forceBridge = false,
  credentialsFile = '',
}) {
  const serverName = connectorName(sourceKey)
  if ((transport === 'streamable_http' || transport === 'http') && !forceBridge) {
    const safeUrl = validateRemoteUrl(url, { allowLocal })
    const normalized = normalizeHeaders(headers, parameters, inputs)
    const bearer = normalized.bearer || (token || '')
    return {
      serverName,
      connectorId: `mcp-server-${serverName}`,
      transport: 'streamable-http',
      sourceTransport: transport,
      draft: {
        name: serverName,
        transport: 'streamable-http',
        url: safeUrl,
        headers: normalized.rows,
        command: '',
        args: [],
        env: [],
        cwd: '',
        auth: bearer ? 'token' : 'none',
        token: bearer,
        clientId: '',
        scope: '',
      },
      managerConfig: {
        serverName,
        transport: 'streamable-http',
        url: safeUrl,
        headers: Object.fromEntries(normalized.rows.map((row) => [row.key, row.value])),
        failOnStartupError: false,
      },
      display: name,
    }
  }
  if (transport === 'stdio') {
    if (!command) throw new Error('该 MCP 配置缺少启动命令。')
    const envRows = normalizeEnv(env, parameters, inputs)
    return {
      serverName,
      connectorId: `mcp-server-${serverName}`,
      transport: 'stdio',
      sourceTransport: transport,
      draft: {
        name: serverName,
        transport: 'stdio',
        url: '',
        headers: [],
        command,
        args: Array.isArray(args) ? args : [],
        env: envRows,
        cwd: '',
        auth: 'none',
        token: '',
        clientId: '',
        scope: '',
      },
      managerConfig: {
        serverName,
        transport: 'stdio',
        command,
        args: Array.isArray(args) ? args : [],
        env: Object.fromEntries(envRows.map((row) => [row.key, row.value])),
        cwd: '',
        failOnStartupError: false,
      },
      display: name,
    }
  }
  if (transport === 'sse' || ((transport === 'streamable_http' || transport === 'http') && forceBridge)) {
    const safeUrl = validateRemoteUrl(url, { allowLocal })
    const envRows = normalizeEnv(env, parameters, inputs).filter((row) => row.key !== 'MODELSCOPE_MCP_TOKEN')
    envRows.push(draftRow('MODELSCOPE_MCP_URL', safeUrl, false))
    envRows.push(draftRow('MODELSCOPE_MCP_TRANSPORT', transport === 'sse' ? 'sse' : 'http', false))
    if (credentialsFile) envRows.push(draftRow('MODELSCOPE_CREDENTIALS_FILE', credentialsFile, false))
    if (allowLocal) envRows.push(draftRow('MODELSCOPE_ALLOW_LOCAL', '1', false))
    if (process.versions.electron) envRows.push(draftRow('ELECTRON_RUN_AS_NODE', '1', false))
    const launcher = await bridgePath(dataRoot)
    const extraHeaders = {}
    for (const [key, value] of Object.entries(headers || {})) {
      if (key.toLowerCase() !== 'authorization') extraHeaders[key] = String(value)
    }
    if (Object.keys(extraHeaders).length) envRows.push(draftRow('MODELSCOPE_MCP_HEADERS', JSON.stringify(extraHeaders), true))
    return {
      serverName,
      connectorId: `mcp-server-${serverName}`,
      transport: 'stdio',
      sourceTransport: transport,
      draft: {
        name: serverName,
        transport: 'stdio',
        url: '',
        headers: [],
        command: process.execPath,
        args: [launcher],
        env: envRows,
        cwd: dataRoot,
        auth: 'none',
        token: '',
        clientId: '',
        scope: '',
      },
      managerConfig: {
        serverName,
        transport: 'stdio',
        command: process.execPath,
        args: [launcher],
        env: Object.fromEntries(envRows.map((row) => [row.key, row.value])),
        cwd: dataRoot,
        failOnStartupError: false,
      },
      display: name,
      note: transport === 'sse' ? 'SSE 通过本机 stdio 桥接接入 DSH。' : '远程 HTTP 通过本机 stdio 桥接接入 DSH。',
    }
  }
  throw new Error(`暂不支持传输方式 ${transport || 'unknown'}。`)
}

export async function saveMcpServer(host, prepared, existingId, signal) {
  const { connectors, configEditor, tools } = host
  let connectorId = existingId || prepared.connectorId
  if (connectors) {
    const servers = await currentServers(connectors, signal)
    if (!servers.available) throw new Error('当前 DSH profile 不能保存自定义 MCP 服务。')
    let existing = existingId
    if (!existing) {
      const byName = servers.servers.find((server) => server.name === prepared.serverName)
      if (byName) existing = byName.id
    }
    await connectors.saveServer(prepared.draft, servers.revision, existing)
    const after = await currentServers(connectors, signal)
    const row = after.available ? after.servers.find((server) => server.id === (existing || prepared.connectorId) || server.name === prepared.serverName) : undefined
    if (row?.state === 'failed') throw new Error(`MCP 服务启动失败：${row.error || '未知错误'}`)
    connectorId = row?.id || existing || prepared.connectorId
  } else {
    if (!configEditor) throw new Error('当前 DSH profile 没有可用的 MCP 配置编辑器。')
    const entries = configEditor.entries()
    const existing = entries.find((entry) => entry.options?.id === connectorId)
    if (existing) await configEditor.editRow(existing, () => prepared.managerConfig)
    else await configEditor.insert({ id: connectorId, name: '@deepseek-ai/dsh-mcp-client', config: prepared.managerConfig })
  }
  const deadline = Date.now() + 25000
  while (Date.now() < deadline) {
    if (signal?.aborted) throw new Error('操作已取消。')
    const names = tools ? tools.getAll().map((tool) => tool.name) : []
    if (names.some((name) => name.includes(prepared.serverName))) break
    await new Promise((resolve) => setTimeout(resolve, 250))
  }
  const names = tools ? tools.getAll().map((tool) => tool.name) : []
  if (!names.some((name) => name.includes(prepared.serverName))) {
    throw new Error('MCP 服务在等待时间内没有注册工具，请检查启动命令、网络或凭据。')
  }
  return { connectorId }
}

export async function removeMcpServer(host, connectorId, signal) {
  const { connectors, configEditor } = host
  if (connectors) {
    const servers = await currentServers(connectors, signal)
    if (!servers.available) throw new Error('当前 DSH profile 不能管理 MCP 服务。')
    if (!servers.servers.some((server) => server.id === connectorId)) return
    await connectors.removeServer(connectorId, servers.revision)
    return
  }
  if (!configEditor) return
  const entry = configEditor.entries().find((item) => item.options?.id === connectorId)
  if (entry) await configEditor.remove(entry)
}

export async function mcpPresent(host, connectorId, serverName, signal) {
  try {
    const { connectors, configEditor, mcpManager, tools } = host
    if (connectors) {
      const servers = await currentServers(connectors, signal)
      if (servers.available) {
        const server = servers.servers.find((row) => row.id === connectorId)
        if (server) {
          if (server.state === 'failed') return { state: 'failed', error: server.error }
          return { state: server.state === 'on' ? 'installed' : 'off' }
        }
      }
    }
    if (mcpManager) {
      const view = mcpManager.list().find((server) => server.name === serverName)
      if (view) {
        if (view.status?.state === 'failed') return { state: 'failed', error: view.status.lastError || view.status.reason }
        if (view.status?.state === 'connected') return { state: 'installed' }
        return { state: view.status?.state || 'pending' }
      }
    }
    const configured = configEditor?.entries().some((entry) => entry.options?.id === connectorId)
    const toolNames = tools ? tools.getAll().map((tool) => tool.name) : []
    const hasTool = toolNames.some((name) => name.includes(serverName))
    if (!configured && !hasTool) return { state: 'missing' }
    if (hasTool) return { state: 'installed' }
    return { state: 'installed' }
  } catch (error) {
    return { state: 'unknown', error: error.message }
  }
}
