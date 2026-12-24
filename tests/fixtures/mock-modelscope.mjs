import { randomUUID } from 'node:crypto'
import http from 'node:http'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { zipSync, strToU8 } from 'fflate'
import { Server } from '@modelcontextprotocol/sdk/server/index.js'
import { SSEServerTransport } from '@modelcontextprotocol/sdk/server/sse.js'
import { StreamableHTTPServerTransport } from '@modelcontextprotocol/sdk/server/streamableHttp.js'
import { CallToolRequestSchema, ListToolsRequestSchema } from '@modelcontextprotocol/sdk/types.js'

const here = path.dirname(fileURLToPath(import.meta.url))
const port = Number(process.env.MOCK_PORT || 3090)
const stdioFixture = path.join(here, 'simple-mcp-stdio.mjs')
const nodeBin = process.env.NODE_BIN || process.execPath
const sseSessions = new Map()

function mcpServer() {
  const server = new Server(
    { name: 'dsh-modelscope-test-remote', version: '1.0.0' },
    { capabilities: { tools: {} } },
  )
  server.setRequestHandler(ListToolsRequestSchema, async () => ({
    tools: [{
      name: 'remote_echo',
      description: 'Echo from a remote test MCP.',
      inputSchema: { type: 'object', properties: { message: { type: 'string' } }, required: ['message'] },
    }],
  }))
  server.setRequestHandler(CallToolRequestSchema, async (request) => ({
    content: [{ type: 'text', text: `remote:${request.params.arguments?.message ?? ''}` }],
  }))
  return server
}

const skillZip = zipSync({
  'demo-skill/SKILL.md': strToU8(`---
name: demo-skill
description: A deterministic test skill for DSH ModelScope integration tests.
---

# Demo skill

Use this skill to verify installation and resource loading.
`),
  'demo-skill/references/note.txt': strToU8('resource-ok\n'),
})

const stdioServer = {
  id: 'test/stdio',
  name: 'Local stdio fixture',
  description: 'A local stdio MCP used by the integration test.',
  is_hosted: true,
  server_config: [{
    mcpServers: {
      localtest: { command: nodeBin, args: [stdioFixture] },
    },
    parameters: {},
    transport: 'stdio',
  }],
  env_schema: { type: 'object', properties: {}, required: [] },
  source_url: 'https://example.invalid/stdio',
  readme: '# Local stdio fixture',
}

const sseServer = {
  id: 'test/sse',
  name: 'Local SSE fixture',
  description: 'A local legacy SSE MCP used by the cloud sync test.',
  is_hosted: true,
  operational_urls: [{
    id: 'sse-test',
    url: `http://127.0.0.1:${port}/mcp/sse`,
    transport_type: 'sse',
    auth_required: true,
    accessible: true,
    expiration: '2099-01-01 00:00:00',
  }],
  server_config: [],
  env_schema: { type: 'object', properties: {}, required: [] },
  source_url: 'https://example.invalid/sse',
}

const httpServer = {
  id: 'test/http',
  name: 'Local HTTP fixture',
  description: 'A local Streamable HTTP MCP used by the cloud sync test.',
  is_hosted: true,
  operational_urls: [{
    id: 'http-test',
    url: `http://127.0.0.1:${port}/mcp/http`,
    transport_type: 'streamable_http',
    auth_required: true,
    accessible: true,
    expiration: '2099-01-01 00:00:00',
  }],
  server_config: [],
  env_schema: { type: 'object', properties: {}, required: [] },
  source_url: 'https://example.invalid/http',
}

const agent = {
  id: 'test/agent',
  name: 'agent-test',
  display_name: 'Test research agent',
  description: 'A deterministic ModelScope agent fixture for conversion tests.',
  framework: 'ms-agent',
  license: 'MIT',
  mcps: [{ key: 'local', name: 'local', command: nodeBin, args: [stdioFixture], enabled: true }],
  skills: [{
    name: 'research-notes',
    description: 'Use this skill to take research notes.',
    content: '# Research notes\n\nWrite concise notes with sources.\n',
  }],
  system_files: [{ name: 'AGENTS.md', content: 'You are a careful research assistant. Cite sources and clearly state uncertainty.' }],
  models: [],
  readme: '# Agent test fixture',
}

function json(res, status, body) {
  const text = JSON.stringify(body)
  res.writeHead(status, { 'content-type': 'application/json; charset=utf-8', 'content-length': Buffer.byteLength(text) })
  res.end(text)
}

function authorized(req) {
  return req.headers.authorization === 'Bearer test-token'
}

const server = http.createServer(async (req, res) => {
  const url = new URL(req.url, `http://127.0.0.1:${port}`)
  try {
    if (url.pathname === '/health') return json(res, 200, { ok: true })
    if (url.pathname === '/openapi/v1/users/me') {
      if (!authorized(req)) return json(res, 401, { success: false, message: 'authentication required' })
      return json(res, 200, { success: true, data: { username: 'test-user', name: 'Test User' } })
    }
    if (url.pathname === '/openapi/v1/mcp/servers' && req.method === 'PUT') {
      return json(res, 200, { success: true, data: { mcp_server_list: [stdioServer, sseServer, httpServer], total_count: 3 } })
    }
    if (url.pathname === '/openapi/v1/mcp/servers/operational') {
      if (!authorized(req)) return json(res, 401, { success: false, message: 'authentication required' })
      return json(res, 200, { success: true, data: { mcp_server_list: [sseServer, httpServer], total_count: 2 } })
    }
    const mcpDetail = url.pathname.match(/^\/openapi\/v1\/mcp\/servers\/(.+)$/)
    if (mcpDetail && req.method === 'GET') {
      const id = decodeURIComponent(mcpDetail[1])
      const found = [stdioServer, sseServer, httpServer].find((item) => item.id === id)
      return found ? json(res, 200, { success: true, data: found }) : json(res, 404, { success: false, message: 'not found' })
    }
    if (url.pathname === '/openapi/v1/skills') {
      return json(res, 200, { success: true, data: { skills: [{
        id: 'test/skill-demo',
        display_name: 'Demo skill',
        description: 'A deterministic test skill.',
        owner: 'test',
        developer: 'test',
        license: 'MIT',
        category: 'developer-tools',
        downloads: 7,
        view_count: 11,
      }], total: 1, page_number: 1, page_size: 20 } })
    }
    if (url.pathname === '/openapi/v1/skills/test/skill-demo') {
      return json(res, 200, { success: true, data: {
        id: 'test/skill-demo',
        display_name: 'Demo skill',
        description: 'A deterministic test skill.',
        license: 'MIT',
        source_url: 'https://example.invalid/skill',
      } })
    }
    if (url.pathname === '/skills/test/skill-demo/archive/zip/master') {
      res.writeHead(200, { 'content-type': 'application/zip', 'content-length': skillZip.length })
      return res.end(Buffer.from(skillZip))
    }
    if (url.pathname === '/openapi/v1/agents') {
      return json(res, 200, { success: true, data: { agents: [agent], total: 1, page_number: 1, page_size: 20 } })
    }
    if (url.pathname === '/openapi/v1/agents/test/agent') {
      return json(res, 200, { success: true, data: agent })
    }
    if (url.pathname === '/mcp/sse' && req.method === 'GET') {
      if (!authorized(req)) { res.writeHead(401); return res.end() }
      const transport = new SSEServerTransport('/messages', res)
      sseSessions.set(transport.sessionId, transport)
      res.on('close', () => sseSessions.delete(transport.sessionId))
      await mcpServer().connect(transport)
      return
    }
    if (url.pathname === '/messages' && req.method === 'POST') {
      if (!authorized(req)) { res.writeHead(401); return res.end() }
      const transport = sseSessions.get(url.searchParams.get('sessionId'))
      if (!transport) { res.writeHead(404); return res.end() }
      return transport.handlePostMessage(req, res)
    }
    if (url.pathname === '/mcp/http') {
      if (!authorized(req)) { res.writeHead(401); return res.end() }
      if (req.method !== 'POST') { res.writeHead(405); return res.end() }
      const transport = new StreamableHTTPServerTransport({ sessionIdGenerator: undefined })
      const upstream = mcpServer()
      await upstream.connect(transport)
      res.on('close', () => { transport.close().catch(() => {}); upstream.close().catch(() => {}) })
      return transport.handleRequest(req, res)
    }
    json(res, 404, { success: false, message: 'not found' })
  } catch (error) {
    console.error(error)
    if (!res.headersSent) json(res, 500, { success: false, message: String(error) })
  }
})

server.listen(port, '127.0.0.1', () => console.log(`mock ModelScope listening on ${port}`))
