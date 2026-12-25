import { createHash } from 'node:crypto'
import { readFileSync } from 'node:fs'
import http from 'node:http'
import process from 'node:process'

function option(name) {
  const prefix = `--${name}=`
  const value = process.argv.find((item) => item.startsWith(prefix))
  return value?.slice(prefix.length)
}

const tarballPath = option('tarball')
const port = Number(option('port') || 4873)
const indexPath = option('index')
if (!tarballPath) throw new Error('usage: npm-registry.mjs --tarball=<tgz> [--port=4873]')

const tarball = readFileSync(tarballPath)
const manifest = JSON.parse(readFileSync(new URL('../../package.json', import.meta.url), 'utf8'))
const name = manifest.name
const version = manifest.version
const shortName = name.slice(name.lastIndexOf('/') + 1)
const tarballPathname = `/${name}/-/${shortName}-${version}.tgz`
const metadata = {
  _id: name,
  name,
  'dist-tags': { latest: version },
  versions: {
    [version]: {
      ...manifest,
      _id: `${name}@${version}`,
      dist: {
        tarball: `http://127.0.0.1:${port}${tarballPathname}`,
        shasum: createHash('sha1').update(tarball).digest('hex'),
        integrity: `sha512-${createHash('sha512').update(tarball).digest('base64')}`,
      },
    },
  },
  time: { [version]: new Date().toISOString() },
}

const server = http.createServer((request, response) => {
  const pathname = decodeURIComponent(new URL(request.url, `http://127.0.0.1:${port}`).pathname)
  if (pathname === '/health') {
    response.writeHead(200, { 'content-type': 'application/json' })
    return response.end('{"ok":true}')
  }
  if (indexPath && pathname === '/index.json') {
    const body = readFileSync(indexPath)
    response.writeHead(200, { 'content-type': 'application/json', 'content-length': body.length })
    return response.end(body)
  }
  if (pathname === `/${name}` || pathname === `/${encodeURIComponent(name)}`) {
    const body = JSON.stringify(metadata)
    response.writeHead(200, { 'content-type': 'application/json', 'content-length': Buffer.byteLength(body) })
    return response.end(body)
  }
  if (pathname === tarballPathname) {
    response.writeHead(200, { 'content-type': 'application/octet-stream', 'content-length': tarball.length })
    return response.end(tarball)
  }
  response.writeHead(404, { 'content-type': 'application/json' })
  response.end(JSON.stringify({ error: 'not found' }))
})

server.listen(port, '127.0.0.1', () => console.log(`test npm registry http://127.0.0.1:${port} for ${name}@${version}`))
