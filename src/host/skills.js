import { createHash, randomBytes } from 'node:crypto'
import { promises as fs } from 'node:fs'
import path from 'node:path'
import YAML from 'yaml'
import { extractZip, stripSingleRoot } from './zip.js'

const MANIFEST = '.modelscope.json'

function hash(data) {
  return createHash('sha256').update(data).digest('hex')
}

export function skillNameFor(sourceId) {
  const slug = String(sourceId).replace(/^@/, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 26) || 'skill'
  return `ms-${slug}-${hash(sourceId).slice(0, 6)}`
}

function parseFrontmatter(text) {
  const match = /^---\r?\n([\s\S]*?)\r?\n---\r?\n?/.exec(text)
  if (!match) return { data: {}, body: text }
  let data
  try {
    data = YAML.parse(match[1]) ?? {}
  } catch {
    throw new Error('SKILL.md 的 frontmatter 不是有效 YAML。')
  }
  if (!data || typeof data !== 'object' || Array.isArray(data)) throw new Error('SKILL.md 的 frontmatter 格式无效。')
  return { data, body: text.slice(match[0].length) }
}

function canonicalSkill(original, name, fallbackDescription) {
  const { data, body } = parseFrontmatter(original)
  const description = typeof data.description === 'string' && data.description.trim() ? data.description.trim() : fallbackDescription
  if (!description) throw new Error('技能缺少 description，无法被 DSH 发现。')
  const clean = {
    name,
    description,
  }
  if (typeof data.whenToUse === 'string') clean.whenToUse = data.whenToUse
  if (data.metadata && typeof data.metadata === 'object' && !Array.isArray(data.metadata)) clean.metadata = data.metadata
  for (const key of ['disable-model-invocation', 'user-invocable']) {
    if (typeof data[key] === 'boolean') clean[key] = data[key]
  }
  if (!body.trim()) throw new Error('SKILL.md 的正文为空。')
  return `---\n${YAML.stringify(clean).trimEnd()}\n---\n\n${body.replace(/^\s*\n/, '')}`
}

async function writeTree(root, files) {
  for (const [relative, data] of files) {
    const target = path.join(root, ...relative.split('/'))
    if (!target.startsWith(root + path.sep)) throw new Error('技能包包含非法路径。')
    await fs.mkdir(path.dirname(target), { recursive: true })
    await fs.writeFile(target, data)
  }
}

async function listFiles(root, relative = '') {
  const result = []
  const entries = await fs.readdir(path.join(root, relative), { withFileTypes: true })
  for (const entry of entries) {
    const rel = relative ? `${relative}/${entry.name}` : entry.name
    if (rel === MANIFEST) continue
    if (entry.isSymbolicLink()) throw new Error('已安装技能中出现符号链接，拒绝继续。')
    if (entry.isDirectory()) result.push(...await listFiles(root, rel))
    else if (entry.isFile()) result.push(rel)
  }
  return result.sort()
}

async function hashTree(root) {
  const hashes = {}
  for (const rel of await listFiles(root)) {
    const target = path.join(root, ...rel.split('/'))
    hashes[rel] = hash(await fs.readFile(target))
  }
  return hashes
}

async function readManifest(root) {
  try {
    const data = JSON.parse(await fs.readFile(path.join(root, MANIFEST), 'utf8'))
    return data && data.schemaVersion === 1 && data.files ? data : undefined
  } catch {
    return undefined
  }
}

export async function inspectSkillArchive({ client, id, detail, signal }) {
  const archive = await client.downloadSkillArchive(id, signal)
  const extracted = stripSingleRoot(await extractZip(archive))
  const main = extracted.get('SKILL.md')
  if (!main) throw new Error('技能包根目录缺少 SKILL.md。')
  const skillName = skillNameFor(id)
  const canonical = canonicalSkill(main.toString('utf8'), skillName, detail?.description || '')
  return { archive, files: extracted, skillName, canonical, archiveSha256: hash(archive) }
}

export async function installSkill({ client, id, detail, root, home, signal }) {
  const prepared = await inspectSkillArchive({ client, id, detail, signal })
  const files = new Map(prepared.files)
  files.set('SKILL.md', Buffer.from(prepared.canonical, 'utf8'))
  const manifest = {
    schemaVersion: 1,
    sourceId: id,
    skillName: prepared.skillName,
    displayName: detail?.name || id,
    archiveSha256: prepared.archiveSha256,
    installedAt: new Date().toISOString(),
    files: {},
  }
  const stageBase = path.join(home, '.modelscope-staging')
  await fs.mkdir(stageBase, { recursive: true })
  const stage = path.join(stageBase, `${prepared.skillName}-${process.pid}-${randomBytes(4).toString('hex')}`)
  await fs.mkdir(stage, { recursive: true })
  await fs.mkdir(root, { recursive: true })
  const target = path.join(root, prepared.skillName)
  const backup = path.join(stageBase, `${prepared.skillName}-backup-${process.pid}-${randomBytes(4).toString('hex')}`)
  let movedOld = false
  let movedNew = false
  try {
    await writeTree(stage, files)
    manifest.files = await hashTree(stage)
    await fs.writeFile(path.join(stage, MANIFEST), JSON.stringify(manifest, null, 2))
    let oldManifest
    try {
      oldManifest = await readManifest(target)
    } catch {
      oldManifest = undefined
    }
    let targetExists = true
    try { await fs.access(target) } catch { targetExists = false }
    if (targetExists) {
      if (!oldManifest) throw new Error(`技能目录 ${prepared.skillName} 已存在且不是由本插件安装，已停止。`)
      const current = await hashTree(target)
      if (JSON.stringify(current) !== JSON.stringify(oldManifest.files)) throw new Error('本地技能文件已被修改。为避免覆盖你的修改，请先处理该技能后再更新。')
      await fs.rename(target, backup)
      movedOld = true
    }
    await fs.rename(stage, target)
    movedNew = true
    if (movedOld) await fs.rm(backup, { recursive: true, force: true })
    return {
      kind: 'skill',
      sourceId: id,
      name: detail?.name || id,
      target: { path: target, skillName: prepared.skillName },
      manifest: { archiveSha256: prepared.archiveSha256, files: manifest.files },
    }
  } catch (error) {
    if (movedNew) await fs.rm(target, { recursive: true, force: true }).catch(() => {})
    if (movedOld) await fs.rename(backup, target).catch(() => {})
    throw error
  } finally {
    await fs.rm(stage, { recursive: true, force: true }).catch(() => {})
  }
}

export async function removeSkill(installation, { root }) {
  const target = installation?.target?.path
  if (!target || path.dirname(path.resolve(target)) !== path.resolve(root)) throw new Error('技能目标路径不属于 DSH 技能目录，已停止删除。')
  const manifest = await readManifest(target)
  if (!manifest) {
    try { await fs.access(target) } catch { return }
    throw new Error('技能目录缺少本插件的安装清单，已停止删除以免误删用户文件。')
  }
  const current = await hashTree(target)
  if (JSON.stringify(current) !== JSON.stringify(manifest.files)) throw new Error('本地技能文件已被修改，已停止删除。请先备份或手动处理该目录。')
  await fs.rm(target, { recursive: true, force: true })
}

export async function skillStillPresent(installation) {
  try {
    const manifest = await readManifest(installation.target.path)
    if (!manifest) return { state: 'missing' }
    const current = await hashTree(installation.target.path)
    return { state: JSON.stringify(current) === JSON.stringify(manifest.files) ? 'installed' : 'modified' }
  } catch {
    return { state: 'missing' }
  }
}
