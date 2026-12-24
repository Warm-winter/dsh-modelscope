import { Client } from '@modelcontextprotocol/sdk/client/index.js'
import { SSEClientTransport } from '@modelcontextprotocol/sdk/client/sse.js'
import { StreamableHTTPClientTransport } from '@modelcontextprotocol/sdk/client/streamableHttp.js'
import { Server } from '@modelcontextprotocol/sdk/server/index.js'
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js'
import { promises as fs } from 'node:fs'
import YAML from 'yaml'
import {
  CallToolRequestSchema,
  GetPromptRequestSchema,
  ListPromptsRequestSchema,
  ListResourceTemplatesRequestSchema,
  ListResourcesRequestSchema,
  ListToolsRequestSchema,
  PingRequestSchema,
  ReadResourceRequestSchema,
} from '@modelcontextprotocol/sdk/types.js'

const VERSION = '0.1.0'

function log(message) {
  process.stderr.write(`[dsh-modelscope-sse] ${message}\n`)
}

function fail(message) {
  log(message)
  process.exit(1)
}

const rawUrl = process.env.MODELSCOPE_MCP_URL
if (!rawUrl) fail('MODELSCOPE_MCP_URL is required')

let url
try {
  url = new URL(rawUrl)
} catch {
  fail('MODELSCOPE_MCP_URL is not a valid URL')
}

const allowLocal = process.env.MODELSCOPE_ALLOW_LOCAL === '1'
if (url.protocol !== 'https:' && !(allowLocal && url.protocol === 'http:')) fail('upstream URL must use HTTPS')
if (!allowLocal) {
  const host = url.hostname.toLowerCase()
  if (host === 'localhost' || host.endsWith('.localhost') || /^127\./.test(host) || /^10\./.test(host) || /^192\.168\./.test(host) || /^169\.254\./.test(host)) {
    fail('private upstream addresses are not allowed')
  }
}

const headers = {}
let token = process.env.MODELSCOPE_MCP_TOKEN
if (!token && process.env.MODELSCOPE_CREDENTIALS_FILE) {
  try {
    const credentials = YAML.parse(await fs.readFile(process.env.MODELSCOPE_CREDENTIALS_FILE, 'utf8'))
    token = credentials?.refs?.DSH_MODELSCOPE_API_TOKEN
  } catch {
    // No credentials file means an anonymous upstream is still possible.
  }
}
if (token) headers.Authorization = `Bearer ${token}`
if (process.env.MODELSCOPE_MCP_HEADERS) {
  try {
    const parsed = JSON.parse(process.env.MODELSCOPE_MCP_HEADERS)
    if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
      for (const [key, value] of Object.entries(parsed)) if (typeof value === 'string') headers[key] = value
    }
  } catch {
    fail('MODELSCOPE_MCP_HEADERS is not valid JSON')
  }
}

const client = new Client({ name: 'dsh-modelscope-mcp-bridge', version: VERSION }, { capabilities: {} })
const upstreamTransport = process.env.MODELSCOPE_MCP_TRANSPORT === 'http'
  ? new StreamableHTTPClientTransport(url, { requestInit: { headers } })
  : new SSEClientTransport(url, { requestInit: { headers } })

await client.connect(upstreamTransport).catch((error) => {
  fail(`failed to connect upstream: ${error?.message || error}`)
})

const capabilities = client.getServerCapabilities() || {}
const server = new Server({ name: 'dsh-modelscope-mcp-bridge', version: VERSION }, { capabilities })

server.setRequestHandler(PingRequestSchema, async () => ({}))
server.setRequestHandler(ListToolsRequestSchema, async (request) => client.listTools(request.params))
server.setRequestHandler(CallToolRequestSchema, async (request) => client.callTool(request.params))
if (capabilities.resources) {
  server.setRequestHandler(ListResourcesRequestSchema, async (request) => client.listResources(request.params))
  server.setRequestHandler(ListResourceTemplatesRequestSchema, async (request) => client.listResourceTemplates(request.params))
  server.setRequestHandler(ReadResourceRequestSchema, async (request) => client.readResource(request.params))
}
if (capabilities.prompts) {
  server.setRequestHandler(ListPromptsRequestSchema, async (request) => client.listPrompts(request.params))
  server.setRequestHandler(GetPromptRequestSchema, async (request) => client.getPrompt(request.params))
}

const stdio = new StdioServerTransport()
await server.connect(stdio)
log('connected')

const close = async () => {
  try { await client.close() } catch {}
  try { await server.close() } catch {}
  process.exit(0)
}
process.stdin.on('end', close)
process.on('SIGTERM', close)
process.on('SIGINT', close)
