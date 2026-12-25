import { MessageChannel } from 'node:worker_threads'

// DSH's HMR service forbids nested profile transactions. A plugin instance that
// was mounted during a reload can keep that async context on its callbacks, so
// invoke profile-mutating official services through a channel created when this
// module is first loaded.
const jobs = new Map()
let sequence = 0
const channel = new MessageChannel()
channel.port1.on('message', (id) => {
  const job = jobs.get(id)
  jobs.delete(id)
  job?.()
})
channel.port1.unref()

export function outsideAsyncContext(operation) {
  return new Promise((resolve, reject) => {
    const id = ++sequence
    jobs.set(id, () => {
      Promise.resolve().then(operation).then(resolve, reject)
    })
    channel.port2.postMessage(id)
  })
}
