import assert from 'node:assert/strict'
import test from 'node:test'
import { zipSync, strToU8 } from 'fflate'
import { extractZip, stripSingleRoot } from '../src/host/zip.js'
import { normalizeTransport, normalizeMcpSummary, normalizeSkillSummary, normalizeAgentSummary } from '../src/host/modelscope.js'
import { skillNameFor } from '../src/host/skills.js'
import { agentCompatibility } from '../src/host/agents.js'

test('normalizes ModelScope transports', () => {
  assert.equal(normalizeTransport('streamable_http'), 'streamable_http')
  assert.equal(normalizeTransport('streamable-http'), 'streamable_http')
  assert.equal(normalizeTransport('sse'), 'sse')
  assert.equal(normalizeTransport('stdio'), 'stdio')
})

test('normalizes public summaries without trusting missing fields', () => {
  assert.deepEqual(normalizeMcpSummary({ id: 'a/b', name: 'Demo', tags: ['x'] }), {
    id: 'a/b', name: 'Demo', description: '', categories: [], tags: ['x'], views: 0, hosted: false,
  })
  assert.equal(normalizeSkillSummary({ id: '@a/s', display_name: 'S' }).name, 'S')
  assert.equal(normalizeAgentSummary({ id: 'a/x', name: 'Agent', framework: 'ms-agent' }).framework, 'ms-agent')
})

test('creates stable namespace-safe skill names', () => {
  const a = skillNameFor('@Demo/skill-one')
  const b = skillNameFor('@Demo/skill-one')
  const c = skillNameFor('@Demo/skill-two')
  assert.equal(a, b)
  assert.notEqual(a, c)
  assert.match(a, /^ms-[a-z0-9-]+-[a-f0-9]{6}$/)
  assert.ok(a.length <= 40)
})

test('extracts a normal skill zip and strips its single root', async () => {
  const zip = zipSync({
    'demo/SKILL.md': strToU8('---\nname: demo\ndescription: Demo\n---\nBody\n'),
    'demo/references/a.txt': strToU8('ok'),
  })
  const files = stripSingleRoot(await extractZip(zip))
  assert.ok(files.get('SKILL.md'))
  assert.equal(files.get('references/a.txt').toString(), 'ok')
})

test('rejects traversal paths in zip archives', async () => {
  const zip = zipSync({ '../escape.txt': strToU8('bad') })
  await assert.rejects(() => extractZip(zip), /技能包/)
})

test('agent compatibility reports lossy conversion instead of silently dropping', () => {
  const report = agentCompatibility({
    framework: 'ms-agent',
    models: [{ modelName: 'x' }],
    systemFiles: [{ name: 'AGENTS.md', content: 'x' }, { name: 'agent.json', content: '{}' }],
    skills: [{ name: 's', content: 'x' }],
    mcps: [
      { name: 'ok', command: 'node', args: ['x'], enabled: true },
      { name: 'secret', command: 'node', env: { TOKEN: 'x' }, enabled: true },
    ],
  })
  assert.equal(report.installable, true)
  assert.equal(report.partial, true)
  assert.equal(report.counts.skills, 1)
  assert.equal(report.counts.mcps, 1)
  assert.equal(report.counts.skippedMcps, 1)
  assert.ok(report.issues.some((issue) => issue.text.includes('agent.json')))
})
