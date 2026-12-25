import { createHash, randomUUID } from 'node:crypto'
import { promises as fs } from 'node:fs'
import path from 'node:path'
import { outsideAsyncContext } from './async-context.js'
import { bridgePath, validateRemoteUrl } from './mcp.js'

function hash8(value) {
  return createHash('sha256').update(value).digest('hex').slice(0, 8)
}

function slug(value, max = 30) {
  return String(value).replace(/^@/, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, max) || 'skill'
}

function stripFrontmatter(text) {
  const match = /^---\r?\n[\s\S]*?\r?\n---\r?\n?/.exec(text)
  return match ? text.slice(match[0].length) : text
}

function yamlFrontmatter(fields) {
  const quote = (value) => JSON.stringify(String(value))
  const lines = ['---']
  for (const [key, value] of Object.entries(fields)) {
    if (value === undefined || value === '') continue
    lines.push(`${key}: ${quote(value)}`)
  }
  lines.push('---', '')
  return lines.join('\n')
}

function supportedMcp(mcp, allowLocal) {
  if (!mcp?.enabled) return { ok: false, reason: '已停用' }
  const transport = mcp.transport || (mcp.command ? 'stdio' : mcp.url ? 'streamable_http' : 'unknown')
  if (transport === 'stdio') {
    if (!mcp.command) return { ok: false, reason: '缺少启动命令' }
    if (mcp.env && Object.keys(mcp.env).length) return { ok: false, reason: '包含需要配置的环境变量' }
    return { ok: true }
  }
  if (transport === 'streamable_http' || transport === 'sse') {
    if (!mcp.url) return { ok: false, reason: '缺少远程地址' }
    try { validateRemoteUrl(mcp.url, { allowLocal }) } catch (error) { return { ok: false, reason: error.message } }
    if (mcp.headers && Object.keys(mcp.headers).length) return { ok: false, reason: '包含需要配置的请求头' }
    return { ok: true }
  }
  return { ok: false, reason: `不支持的传输方式 ${transport}` }
}

export function agentCompatibility(detail, { allowLocal = false } = {}) {
  const issues = []
  if (detail.framework) issues.push({ level: 'info', text: `原框架 ${detail.framework} 不会在 DSH 中运行；将转换为官方 DSH 模式。` })
  if (detail.models?.length) issues.push({ level: 'info', text: '模型配置仅作建议，不会自动改动 DSH 的模型选择或密钥。' })
  const unsupportedFiles = (detail.systemFiles || []).filter((file) => !/\.md$/i.test(file.name))
  if (unsupportedFiles.length) issues.push({ level: 'warn', text: `以下系统文件不会注入角色提示：${unsupportedFiles.map((file) => file.name).join('、')}` })
  const unsupportedMcp = []
  for (const mcp of detail.mcps || []) {
    const support = supportedMcp(mcp, allowLocal)
    if (!support.ok) unsupportedMcp.push(`${mcp.name || mcp.command || mcp.url}（${support.reason}）`)
  }
  if (unsupportedMcp.length) issues.push({ level: 'warn', text: `以下 MCP 需要手工配置或暂不支持：${unsupportedMcp.join('、')}` })
  const supportedMcps = (detail.mcps || []).filter((mcp) => supportedMcp(mcp, allowLocal).ok)
  return {
    installable: true,
    partial: unsupportedMcp.length > 0 || unsupportedFiles.length > 0,
    issues,
    counts: {
      personaFiles: (detail.systemFiles || []).filter((file) => /\.md$/i.test(file.name)).length,
      skills: (detail.skills || []).length,
      mcps: supportedMcps.length,
      skippedMcps: unsupportedMcp.length,
    },
    commands: supportedMcps.filter((mcp) => mcp.command).map((mcp) => ({ name: mcp.name, command: mcp.command, args: mcp.args })),
  }
}

function personaFor(detail) {
  const files = (detail.systemFiles || []).filter((file) => /\.md$/i.test(file.name))
  const preferred = ['AGENTS.md', 'SOUL.md']
  files.sort((a, b) => {
    const ai = preferred.indexOf(a.name)
    const bi = preferred.indexOf(b.name)
    return (ai < 0 ? 99 : ai) - (bi < 0 ? 99 : bi) || a.name.localeCompare(b.name)
  })
  const sections = files.filter((file) => file.content.trim()).map((file) => `## ${file.name}\n\n${file.content.trim()}`)
  if (!sections.length && detail.description) sections.push(detail.description.trim())
  return sections.join('\n\n').slice(0, 60000)
}

function mcpRow(mcp, index, bridge, allowLocal) {
  const serverName = `ms-${hash8(`${mcp.name}:${mcp.command || mcp.url}`).slice(0, 8)}-${index + 1}`
  if (mcp.transport === 'stdio') {
    return {
      id: `ms-mcp-${index + 1}`,
      name: '@deepseek-ai/dsh-mcp-client',
      config: {
        serverName,
        transport: 'stdio',
        command: mcp.command,
        args: mcp.args || [],
        failOnStartupError: false,
      },
    }
  }
  if (mcp.transport === 'streamable_http') {
    return {
      id: `ms-mcp-${index + 1}`,
      name: '@deepseek-ai/dsh-mcp-client',
      config: {
        serverName,
        transport: 'streamable-http',
        url: validateRemoteUrl(mcp.url, { allowLocal }),
        failOnStartupError: false,
      },
    }
  }
  return {
    id: `ms-mcp-${index + 1}`,
    name: '@deepseek-ai/dsh-mcp-client',
    config: {
      serverName,
      transport: 'stdio',
      command: process.execPath,
      args: [bridge],
      env: {
        MODELSCOPE_MCP_URL: validateRemoteUrl(mcp.url, { allowLocal }),
        ...(process.versions.electron ? { ELECTRON_RUN_AS_NODE: '1' } : {}),
      },
      failOnStartupError: false,
    },
  }
}

export async function buildAgentPackage({ detail, sourceId, dataRoot, allowLocal = false }) {
  const digest = hash8(sourceId)
  const packageName = `dsh-modelscope-agent-${digest}`
  const presetId = `ms-${digest}`
  const revisionsRoot = path.join(dataRoot, 'agents', digest, 'revisions')
  const revisionId = `${Date.now().toString(36)}-${randomUUID().slice(0, 8)}`
  const revisionDir = path.join(revisionsRoot, revisionId)
  const packageDir = path.join(revisionDir, 'package')
  const buildDir = path.join(revisionsRoot, `.build-${randomUUID()}`)
  const buildPackageDir = path.join(buildDir, 'package')
  await fs.mkdir(buildPackageDir, { recursive: true })
  const plugins = []
  const persona = personaFor(detail)
  if (persona) plugins.push({ id: 'ms-persona', name: '@deepseek-ai/dsh-persona', config: { prefix: persona } })
  plugins.push(
    { id: 'ms-agent-instructions', name: '@deepseek-ai/dsh-agent-instructions', config: { maxBytes: 65536 } },
    { id: 'ms-time-context', name: '@deepseek-ai/dsh-time-context' },
    { id: 'ms-tool-fs', name: '@deepseek-ai/dsh-tool-fs' },
    { id: 'ms-tool-fs-search', name: '@deepseek-ai/dsh-tool-fs-search', config: { sampleOverCapGlobResults: false } },
    { id: 'ms-tool-skill', name: '@deepseek-ai/dsh-tool-skill' },
    { id: 'ms-tool-web', name: '@deepseek-ai/dsh-tool-web', config: { fetch: true, searchTimeoutMs: 60000 } },
    { id: 'ms-shell', name: process.platform === 'win32' ? '@deepseek-ai/dsh-tool-pwsh' : '@deepseek-ai/dsh-tool-bash' },
  )
  if (detail.skills?.length) {
    const skillsDir = path.join(packageDir, 'skills')
    const buildSkillsDir = path.join(buildPackageDir, 'skills')
    await fs.mkdir(buildSkillsDir, { recursive: true })
    let index = 0
    for (const skill of detail.skills) {
      index += 1
      const name = `ms-${slug(skill.name, 30)}-${hash8(`${sourceId}:${skill.name}`).slice(0, 4)}`
      const body = stripFrontmatter(skill.content)
      const content = `${yamlFrontmatter({ name, description: skill.description || `Imported from ModelScope agent ${detail.name || sourceId}.` })}${body.trim()}\n`
      const skillDir = path.join(buildSkillsDir, name)
      await fs.mkdir(skillDir, { recursive: true })
      await fs.writeFile(path.join(skillDir, 'SKILL.md'), content)
    }
    plugins.push({
      id: 'ms-skill-filesystem',
      name: '@deepseek-ai/dsh-skill-filesystem',
      config: {
        providerName: `modelscope-${digest}`,
        includeDefaultRoots: false,
        customSkillDirs: [skillsDir],
      },
    })
  }
  const bridge = await bridgePath(dataRoot)
  let mcpIndex = 0
  for (const mcp of detail.mcps || []) {
    if (!supportedMcp(mcp, allowLocal).ok) continue
    plugins.push(mcpRow(mcp, mcpIndex, bridge, allowLocal))
    mcpIndex += 1
  }
  const description = detail.description || `Imported from ModelScope: ${sourceId}`
  const patch = [{
    insert: [{
      id: `preset-${presetId}`,
      name: '@deepseek-ai/dsh-agent-preset',
      config: {
        id: presetId,
        name: detail.name || sourceId,
        description: description.slice(0, 500),
        order: 500,
        plugins,
      },
    }],
  }]
  const manifest = {
    name: packageName,
    version: '0.1.0',
    private: true,
    type: 'module',
    description: `DSH preset generated from ModelScope agent ${sourceId}`,
    dsh: { bundle: { patch: './cordis.patch.yml' } },
  }
  await fs.writeFile(path.join(buildPackageDir, 'package.json'), JSON.stringify(manifest, null, 2))
  await fs.writeFile(path.join(buildPackageDir, 'cordis.patch.yml'), JSON.stringify(patch, null, 2))
  const referenceDir = path.join(buildPackageDir, 'reference')
  const unsupported = (detail.systemFiles || []).filter((file) => !/\.md$/i.test(file.name))
  if (unsupported.length) {
    await fs.mkdir(referenceDir, { recursive: true })
    for (const file of unsupported) {
      const safe = path.basename(file.name).replace(/[^A-Za-z0-9._-]/g, '_')
      await fs.writeFile(path.join(referenceDir, safe), file.content)
    }
  }
  try {
    await fs.rename(buildDir, revisionDir)
  } catch (error) {
    await fs.rm(buildDir, { recursive: true, force: true }).catch(() => {})
    throw error
  }
  return { packageName, presetId, packageDir, revisionDir, digest, plugins: plugins.length }
}

export async function installAgentPackage({ prepared, pluginManager }) {
  const result = await outsideAsyncContext(() => pluginManager.installBundle(prepared.packageDir, { enabled: true, saveExact: true }))
  if (!['applied', 'restart-required'].includes(result.application)) {
    const detail = result.error?.diagnostic || result.packageResult?.output || 'DSH 插件管理器拒绝安装该 Agent 预设。'
    throw new Error(detail)
  }
  return {
    kind: 'agent',
    target: {
      bundleName: prepared.packageName,
      presetId: prepared.presetId,
      path: prepared.packageDir,
      ...(prepared.revisionDir ? { revisionDir: prepared.revisionDir } : {}),
    },
    needsRestart: result.application === 'restart-required',
    application: result.application,
  }
}

export async function removeAgentPackage(installation, { pluginManager }) {
  const name = installation?.target?.bundleName
  if (!name) throw new Error('安装记录缺少 Agent bundle 名称。')
  const result = await outsideAsyncContext(() => pluginManager.removeBundle(name))
  if (result.application === 'failed') throw new Error(result.error?.diagnostic || '无法移除 Agent 预设。')
  return {
    application: result.application,
    needsRestart: result.application === 'restart-required',
  }
}

function targetRevisionDir(target) {
  if (!target) return undefined
  if (target.revisionDir) return target.revisionDir
  if (target.path) return target.path
  return undefined
}

export async function removeAgentRevision(target, dataRoot) {
  const dir = targetRevisionDir(target)
  if (!dir) return false
  const agentsRoot = path.resolve(dataRoot, 'agents')
  const resolved = path.resolve(dir)
  if (resolved === agentsRoot || !resolved.startsWith(`${agentsRoot}${path.sep}`)) return false
  await fs.rm(resolved, { recursive: true, force: true })
  return true
}

export async function inspectAgentInstallation(entry, { pluginManager, agentPresets }) {
  const target = entry?.target
  if (!target?.bundleName || !target?.presetId) {
    return { state: 'unknown', ready: false, error: '安装记录缺少 Agent 预设信息。', pendingAction: entry?.pending?.action }
  }
  const pendingAction = entry.pending?.action
  if (!pluginManager) return { state: 'unknown', ready: false, presetId: target.presetId, pendingAction, error: '当前 DSH profile 没有插件管理器。' }
  let bundles = []
  try {
    bundles = await pluginManager.listBundles({ names: [target.bundleName] })
  } catch (error) {
    return { state: 'unknown', ready: false, presetId: target.presetId, pendingAction, error: error.message || String(error) }
  }
  const bundle = bundles.find((item) => item.name === target.bundleName)
  if (pendingAction === 'remove') {
    return bundle
      ? { state: 'restart-required', ready: false, presetId: target.presetId, pendingAction, error: bundle.error?.diagnostic }
      : { state: 'missing', ready: false, presetId: target.presetId, pendingAction }
  }
  if (!bundle) {
    return { state: entry.state === 'restart-required' ? 'restart-required' : 'missing', ready: false, presetId: target.presetId, pendingAction }
  }
  if (bundle.enabled === false) return { state: 'off', ready: false, presetId: target.presetId, pendingAction }
  if (!agentPresets) return { state: 'unknown', ready: false, presetId: target.presetId, pendingAction, error: '当前 DSH profile 没有 Agent 模式注册表。' }
  try {
    const roster = await agentPresets.list()
    const preset = roster.find((item) => item.id === target.presetId)
    if (!preset) {
      return {
        state: pendingAction ? 'restart-required' : 'failed',
        ready: false,
        presetId: target.presetId,
        pendingAction,
        error: pendingAction ? undefined : (bundle.error?.diagnostic || 'DSH 尚未在 Agent 模式列表中加载该预设。'),
      }
    }
    await agentPresets.resolve(target.presetId)
    if (pendingAction) return { state: 'installed', ready: true, presetId: target.presetId, presetName: preset.name, pendingAction }
    return { state: 'installed', ready: true, presetId: target.presetId, presetName: preset.name }
  } catch (error) {
    return {
      state: 'failed',
      ready: false,
      presetId: target.presetId,
      pendingAction,
      error: error?.message || String(error) || bundle.error?.diagnostic,
    }
  }
}
