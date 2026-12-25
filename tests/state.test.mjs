import assert from 'node:assert/strict'
import { promises as fs } from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import test from 'node:test'
import { Ledger } from '../src/host/state.js'

test('ledger readers observe writes from a replaced Host instance after reload', async (t) => {
  const root = await fs.mkdtemp(path.join(os.tmpdir(), 'dsh-modelscope-ledger-test-'))
  t.after(() => fs.rm(root, { recursive: true, force: true }))
  const first = new Ledger(root)
  const second = new Ledger(root)
  await first.init()
  await second.init()
  assert.deepEqual(second.list(), [])

  await first.update('agent:test/one', { kind: 'agent', state: 'installed' })
  assert.deepEqual(second.list(), [])
  await second.refresh()
  assert.equal(second.get('agent:test/one').state, 'installed')

  await first.update('agent:test/two', { kind: 'agent', state: 'restart-required' })
  await second.update('agent:test/one', { state: 'failed' })
  await second.refresh()
  assert.equal(second.get('agent:test/one').state, 'failed')
  assert.equal(second.get('agent:test/two').state, 'restart-required')
})
