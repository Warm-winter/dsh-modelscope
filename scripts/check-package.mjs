import { promises as fs } from 'node:fs'
import path from 'node:path'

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
if (failed) process.exit(1)
console.log('package structure is complete')
