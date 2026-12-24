import { Client } from '@modelcontextprotocol/sdk/client/index.js'
import { StdioClientTransport } from '@modelcontextprotocol/sdk/client/stdio.js'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const here = path.dirname(fileURLToPath(import.meta.url))
const transportMode = process.env.TEST_MCP_TRANSPORT || 'http'
const url = process.env.TEST_MCP_URL || `http://127.0.0.1:3090/mcp/${transportMode}`
const transport = new StdioClientTransport({
  command: process.execPath,
  args: [path.join(here, '..', 'dist', 'sse-bridge.mjs')],
  env: {
    ...process.env,
    MODELSCOPE_MCP_URL: url,
    MODELSCOPE_MCP_TRANSPORT: transportMode === 'sse' ? 'sse' : 'http',
    MODELSCOPE_ALLOW_LOCAL: '1',
    MODELSCOPE_MCP_TOKEN: 'test-token',
  },
  stderr: 'pipe',
})
transport.stderr?.on('data', (chunk) => process.stderr.write(chunk))
const client = new Client({ name: 'bridge-smoke', version: '1.0.0' }, { capabilities: {} })
await client.connect(transport)
const tools = await client.listTools()
const result = await client.callTool({ name: 'remote_echo', arguments: { message: 'hello' } })
console.log(JSON.stringify({ tools: tools.tools.map((tool) => tool.name), result }, null, 2))
await client.close()
