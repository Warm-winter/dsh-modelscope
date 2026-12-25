import { build } from 'esbuild'
import { promises as fs } from 'node:fs'
import path from 'node:path'

const root = path.resolve(path.dirname(new URL(import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1')), '..')
const dist = path.join(root, 'dist')
const manifest = JSON.parse(await fs.readFile(path.join(root, 'package.json'), 'utf8'))

await fs.rm(dist, { recursive: true, force: true })
await fs.mkdir(dist, { recursive: true })

await build({
  entryPoints: [path.join(root, 'src/host/index.js')],
  outfile: path.join(dist, 'host.js'),
  bundle: true,
  platform: 'node',
  format: 'esm',
  target: 'node22',
  sourcemap: false,
  legalComments: 'none',
  define: { __DSH_MODELSCOPE_VERSION__: JSON.stringify(manifest.version) },
  banner: { js: "import { createRequire } from 'node:module'; const require = createRequire(import.meta.url);" },
})

await build({
  entryPoints: [path.join(root, 'src/bridge/sse-proxy.js')],
  outfile: path.join(dist, 'sse-bridge.mjs'),
  bundle: true,
  platform: 'node',
  format: 'esm',
  target: 'node22',
  sourcemap: false,
  legalComments: 'none',
  banner: { js: "#!/usr/bin/env node\nimport { createRequire } from 'node:module'; const require = createRequire(import.meta.url);" },
})

const clientResult = await build({
  entryPoints: [path.join(root, 'src/client/index.jsx')],
  bundle: true,
  write: false,
  platform: 'browser',
  format: 'cjs',
  target: ['es2020'],
  jsx: 'transform',
  external: ['react'],
  sourcemap: false,
  legalComments: 'none',
})

const code = clientResult.outputFiles[0].text.replace(/\n\/\/# sourceMappingURL=.*$/, '')
const wrapped = `window.__ModuleLoader__.load({\n  id: ${JSON.stringify(manifest.name)},\n  factory(require) {\n    var module = { exports: {} };\n    var exports = module.exports;\n${code}\n    return module.exports;\n  }\n});\n`
await fs.writeFile(path.join(dist, 'client.js'), wrapped)

console.log('built dist/host.js, dist/client.js, dist/sse-bridge.mjs')
