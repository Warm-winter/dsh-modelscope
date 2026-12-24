import { promises as fs } from 'node:fs'
import os from 'node:os'
import path from 'node:path'

export function defaultDataRoot() {
  if (process.env.DSH_MODELSCOPE_DATA_DIR) return path.resolve(process.env.DSH_MODELSCOPE_DATA_DIR)
  if (process.platform === 'win32') {
    return path.join(process.env.LOCALAPPDATA || path.join(os.homedir(), 'AppData', 'Local'), 'dsh-modelscope')
  }
  return path.join(process.env.XDG_DATA_HOME || path.join(os.homedir(), '.local', 'share'), 'dsh-modelscope')
}

export function dshHome() {
  return path.resolve(process.env.DSH_HOME || path.join(os.homedir(), '.dsh'))
}

export function skillRoot() {
  return path.join(dshHome(), 'skills')
}

const EMPTY = Object.freeze({ schemaVersion: 1, installations: {} })

export class Ledger {
  constructor(root) {
    this.root = root
    this.file = path.join(root, 'ledger.json')
    this.data = structuredClone(EMPTY)
    this.queue = Promise.resolve()
  }

  async init() {
    await fs.mkdir(this.root, { recursive: true })
    try {
      const raw = JSON.parse(await fs.readFile(this.file, 'utf8'))
      if (raw && raw.schemaVersion === 1 && raw.installations && typeof raw.installations === 'object') {
        this.data = { schemaVersion: 1, installations: raw.installations }
      }
    } catch (error) {
      if (error?.code !== 'ENOENT') {
        const backup = `${this.file}.broken-${Date.now()}`
        await fs.rename(this.file, backup).catch(() => {})
      }
    }
  }

  list() {
    return Object.values(this.data.installations).map((entry) => structuredClone(entry))
  }

  get(id) {
    const value = this.data.installations[id]
    return value ? structuredClone(value) : undefined
  }

  async update(id, patch) {
    this.queue = this.queue.then(async () => {
      const current = this.data.installations[id] || {}
      const next = { ...current, ...patch, id, updatedAt: new Date().toISOString() }
      if (!current.createdAt) next.createdAt = next.updatedAt
      this.data.installations[id] = next
      await this.#flush()
      return structuredClone(next)
    })
    return this.queue
  }

  async remove(id) {
    this.queue = this.queue.then(async () => {
      delete this.data.installations[id]
      await this.#flush()
    })
    return this.queue
  }

  async #flush() {
    await fs.mkdir(this.root, { recursive: true })
    const temp = `${this.file}.${process.pid}.${Date.now()}.tmp`
    await fs.writeFile(temp, JSON.stringify(this.data, null, 2), { mode: 0o600 })
    await fs.rename(temp, this.file)
  }
}
