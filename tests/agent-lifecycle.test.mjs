import assert from 'node:assert/strict'
import { promises as fs } from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import test from 'node:test'
import { parse } from 'yaml'
import {
  buildAgentPackage,
  inspectAgentInstallation,
} from '../src/host/agents.js'
import { ModelScopeService } from '../src/host/service.js'

const detail = {
  id: 'test/agent',
  name: 'Test research agent',
  description: 'A deterministic test agent.',
  framework: 'ms-agent',
  systemFiles: [{ name: 'AGENTS.md', content: 'You are a careful research assistant.' }],
  skills: [{ name: 'research-notes', description: 'Take notes.', content: '# Notes\n\nBe concise.' }],
  mcps: [],
  models: [],
}

function presetFromPackage(dir) {
  return fs.readFile(path.join(dir, 'cordis.patch.yml'), 'utf8').then((text) => {
    const patch = parse(text)
    return patch[0].insert.find((row) => row.name === '@deepseek-ai/dsh-agent-preset')
  })
}

async function makeHarness(t, { application = 'applied', ready = true } = {}) {
  const root = await fs.mkdtemp(path.join(os.tmpdir(), 'dsh-modelscope-agent-test-'))
  t.after(() => fs.rm(root, { recursive: true, force: true }))
  const dataRoot = path.join(root, 'data')
  await fs.mkdir(dataRoot, { recursive: true })
  const state = {
    application,
    removeApplication: 'applied',
    ready,
    bundle: null,
    nextInstall: null,
    installs: [],
    removes: [],
  }
  const pluginManager = {
    async installBundle(dir, options) {
      state.installs.push({ dir, options })
      if (state.nextInstall) {
        const next = state.nextInstall
        state.nextInstall = null
        if (next.throw) throw next.throw
        if (next.application === 'failed') return next.result
      }
      const manifest = JSON.parse(await fs.readFile(path.join(dir, 'package.json'), 'utf8'))
      const patch = parse(await fs.readFile(path.join(dir, 'cordis.patch.yml'), 'utf8'))
      const row = patch[0].insert.find((item) => item.name === '@deepseek-ai/dsh-agent-preset')
      state.bundle = { name: manifest.name, enabled: true }
      state.presetId = row.config.id
      if (state.application === 'restart-required') state.ready = false
      return { application: state.application }
    },
    async removeBundle(name) {
      state.removes.push(name)
      if (state.removeApplication === 'failed') return { application: 'failed', error: { diagnostic: 'remove failed' } }
      if (state.removeApplication === 'restart-required') return { application: 'restart-required' }
      state.bundle = null
      return { application: 'applied' }
    },
    async listBundles({ names } = {}) {
      if (!state.bundle || (names && !names.includes(state.bundle.name))) return []
      return [{ ...state.bundle, error: state.bundleError }]
    },
  }
  const agentPresets = {
    async list() {
      return state.bundle && state.ready ? [{ id: state.presetId, name: 'Test research agent' }] : []
    },
    async resolve(id) {
      if (!state.bundle || !state.ready || id !== state.presetId) throw new Error('preset is not mounted')
      return { id }
    },
  }
  const services = { pluginManager, agentPresets }
  const service = new ModelScopeService({ get: (name) => services[name] }, { dataDir: dataRoot })
  service.home = path.join(root, 'home')
  service.skillRoot = path.join(service.home, 'skills')
  service.client = { detail: async () => structuredClone(detail) }
  await service.ledger.init()
  return { root, dataRoot, state, service }
}

function jobStub() {
  return { steps: [], step(title, detail, state = 'running') { this.steps.push({ title, detail, state }) } }
}

test('agent builds use isolated revisions and declare the official DSH preset', async (t) => {
  const root = await fs.mkdtemp(path.join(os.tmpdir(), 'dsh-modelscope-agent-build-'))
  t.after(() => fs.rm(root, { recursive: true, force: true }))
  const first = await buildAgentPackage({ detail, sourceId: detail.id, dataRoot: root })
  const second = await buildAgentPackage({ detail, sourceId: detail.id, dataRoot: root })
  assert.notEqual(first.revisionDir, second.revisionDir)
  assert.notEqual(first.packageDir, second.packageDir)
  await fs.access(path.join(first.packageDir, 'package.json'))
  const row = await presetFromPackage(first.packageDir)
  assert.equal(row.name, '@deepseek-ai/dsh-agent-preset')
  assert.equal(row.config.id, first.presetId)
  assert.equal(row.config.name, detail.name)
  assert.ok(row.config.plugins.some((plugin) => plugin.name === '@deepseek-ai/dsh-skill-filesystem'))
  const skillProvider = row.config.plugins.find((plugin) => plugin.name === '@deepseek-ai/dsh-skill-filesystem')
  assert.deepEqual(skillProvider.config.customSkillDirs, [path.join(first.packageDir, 'skills')])
})

test('agent health reflects the official preset registry, not just bundle enablement', async () => {
  const target = { bundleName: 'dsh-modelscope-agent-a', presetId: 'ms-a' }
  const pluginManager = { async listBundles() { return [{ name: target.bundleName, enabled: true }] } }
  const ready = await inspectAgentInstallation({ target, state: 'installed' }, {
    pluginManager,
    agentPresets: { async list() { return [{ id: 'ms-a', name: 'Research' }] }, async resolve() { return {} } },
  })
  assert.equal(ready.state, 'installed')
  assert.equal(ready.ready, true)
  assert.equal(ready.presetName, 'Research')

  const failed = await inspectAgentInstallation({ target, state: 'installed' }, {
    pluginManager,
    agentPresets: { async list() { return [{ id: 'ms-a', name: 'Research' }] }, async resolve() { throw new Error('broken preset') } },
  })
  assert.equal(failed.state, 'failed')
  assert.equal(failed.ready, false)
  assert.match(failed.error, /broken preset/)

  const pendingRemoval = await inspectAgentInstallation({ target, state: 'installed', pending: { action: 'remove' } }, {
    pluginManager,
    agentPresets: { async list() { return [] } },
  })
  assert.equal(pendingRemoval.state, 'restart-required')
  assert.equal(pendingRemoval.ready, false)
  assert.equal(pendingRemoval.pendingAction, 'remove')
})

test('agent installation waits for DSH restart and becomes ready only after reconciliation', async (t) => {
  const { state, service } = await makeHarness(t, { application: 'restart-required' })
  const result = await service.installAgentResource({ id: detail.id }, {}, jobStub())
  assert.equal(result.needsRestart, true)
  let entries = await service.installations()
  assert.equal(entries.length, 1)
  assert.equal(entries[0].live.state, 'restart-required')
  assert.equal(entries[0].live.ready, false)
  assert.equal(entries[0].live.pendingAction, 'install')
  const target = entries[0].target
  await fs.access(target.path)

  state.ready = true
  entries = await service.installations()
  assert.equal(entries[0].live.state, 'installed')
  assert.equal(entries[0].live.ready, true)
  assert.equal(entries[0].pending, undefined)
  assert.equal(state.removes.length, 0)
})

test('agent update failure restores the previous official preset package', async (t) => {
  const { service, state } = await makeHarness(t)
  await service.installAgentResource({ id: detail.id }, {}, jobStub())
  const [old] = await service.installations()
  const oldTarget = structuredClone(old.target)

  state.nextInstall = {
    application: 'failed',
    result: { application: 'failed', error: { diagnostic: 'new preset rejected' } },
  }
  await assert.rejects(
    () => service.installAgentResource({ id: detail.id }, {}, jobStub()),
    /更新 DSH 模式失败.*旧模式已恢复/,
  )
  const [after] = await service.installations()
  assert.equal(after.live.state, 'installed')
  assert.equal(after.live.ready, true)
  assert.equal(after.target.path, oldTarget.path)
  assert.equal(state.bundle.name, oldTarget.bundleName)
  await fs.access(oldTarget.path)
})

test('agent removal waits for restart and cleans its revision only after the bundle is gone', async (t) => {
  const { service, state } = await makeHarness(t)
  await service.installAgentResource({ id: detail.id }, {}, jobStub())
  const [entry] = await service.installations()
  const target = entry.target
  state.removeApplication = 'restart-required'
  const removed = await service.removeInstallation({ installationId: entry.id })
  assert.equal(removed.needsRestart, true)
  await fs.access(target.path)
  let entries = await service.installations()
  assert.equal(entries[0].live.pendingAction, 'remove')
  assert.equal(entries[0].live.state, 'restart-required')

  state.removeApplication = 'applied'
  state.bundle = null
  entries = await service.installations()
  assert.equal(entries.length, 0)
  await assert.rejects(() => fs.access(target.path))
})
