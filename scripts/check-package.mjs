import { promises as fs } from 'node:fs'
import path from 'node:path'
import { parse } from 'yaml'

const root = path.resolve(path.dirname(new URL(import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1')), '..')
const required = [
  'package.json', 'cordis.patch.yml', 'dist/host.js', 'dist/client.js', 'dist/sse-bridge.mjs',
  'locale/en.json', 'locale/zh.json', 'docs/DETAIL.md', 'docs/DETAIL.zh.md', 'assets/icon.svg',
  'README.md', 'LICENSE', 'THIRD_PARTY_NOTICES.md', 'screenshots.json',
]
let failed = false
for (const relative of required) {
  try {
    const stat = await fs.stat(path.join(root, relative))
    if (!stat.size) throw new Error('empty')
  } catch {
    failed = true
    console.error(`missing or empty: ${relative}`)
  }
}
const manifest = JSON.parse(await fs.readFile(path.join(root, 'package.json'), 'utf8'))
if (!manifest.dsh?.bundle?.patch) { failed = true; console.error('package.json lacks dsh.bundle') }
if (!manifest.files?.includes('dist')) { failed = true; console.error('package.json files lacks dist') }
if (!manifest.engines?.dsh) { failed = true; console.error('package.json lacks engines.dsh') }
if (!manifest.name || !manifest.version) { failed = true; console.error('package.json lacks name or version') }
try {
  const patch = parse(await fs.readFile(path.join(root, manifest.dsh.bundle.patch), 'utf8'))
  const rows = (Array.isArray(patch) ? patch : []).flatMap((layer) => Array.isArray(layer?.insert) ? layer.insert : [])
  if (!rows.some((row) => row?.name === manifest.name)) {
    failed = true
    console.error(`bundle patch does not select package name ${manifest.name}`)
  }
} catch (error) {
  failed = true
  console.error(`cannot read bundle patch: ${error.message}`)
}
const clientText = await fs.readFile(path.join(root, 'dist/client.js'), 'utf8').catch(() => '')
if (!clientText.includes(`id: ${JSON.stringify(manifest.name)}`)) {
  failed = true
  console.error('dist/client.js module id does not match the package name')
}
for (const hook of ['preinstall', 'install', 'postinstall', 'prepare']) {
  if (manifest.scripts?.[hook]) {
    failed = true
    console.error(`consumer install hook is not allowed: ${hook}`)
  }
}
try {
  const screenshots = JSON.parse(await fs.readFile(path.join(root, 'screenshots.json'), 'utf8'))
  for (const screenshot of Array.isArray(screenshots) ? screenshots : []) {
    const stat = await fs.stat(path.join(root, screenshot))
    if (!stat.size) throw new Error(`empty screenshot ${screenshot}`)
  }
} catch (error) {
  failed = true
  console.error(`screenshots.json check failed: ${error.message}`)
}
if (failed) process.exit(1)
console.log('package structure is complete')
