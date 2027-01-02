import { randomUUID } from 'node:crypto'
import { isDeepStrictEqual } from 'node:util'
import { requireValue } from './recording.mjs'

export function createQueue({ execute, proposal, cancellable }) {
  const jobs = []
  let latest = { phase: 'idle' }
  let revision = 0
  const notices = []

  function status() {
    return { ...(jobs[0]?.view ?? latest), jobs: jobs.map(job => job.view), notices, revision }
  }

  function stopped(view, phase) {
    notices.unshift({ phase, id: view.id, labels: view.labels })
    notices.splice(5)
  }

  async function dispatch() {
    const job = jobs[0]
    if (!job || job.view.phase !== 'queued') return
    const { view, batch, version, controller } = job
    view.phase = 'running'
    view.cancellable = cancellable === true
    view.started = Date.now()
    const progress = (scenario, finished = false) => {
      const index = batch.selection.indexOf(scenario)
      if (index < 0 || view.phase !== 'running' || jobs[0] !== job) return
      view.current = index
      if (finished) {
        view.completed++
        view.current = null
        revision++
      }
    }
    try {
      requireValue(isDeepStrictEqual(batch, proposal(batch.selection, version)), 'Plan changed')
      const location = await execute(batch, { signal: controller.signal, progress })
      requireValue(typeof location === 'string' && /^\/(?![\\/])/.test(location), 'Expected a local results page')
      latest = { phase: 'complete', id: view.id, location }
    } catch {
      latest = { phase: 'failed', id: view.id }
    }
    if (controller.signal.aborted) latest = { phase: 'cancelled', id: view.id }
    if (latest.phase !== 'complete') stopped(view, latest.phase)
    jobs.shift()
    revision++
    dispatch()
  }

  function enqueue(batch, version) {
    const view = { id: randomUUID(), phase: 'queued', count: batch.selection.length,
      labels: batch.labels, completed: 0, cancellable: true }
    jobs.push({ batch, version, view, controller: new AbortController() })
    dispatch()
    return view
  }

  function cancel(id, phase) {
    const index = jobs.findIndex(job => job.view.id === id)
    const job = jobs[index]
    if (!job?.view.cancellable || job.view.phase !== phase) return false
    if (index === 0) {
      job.view.phase = 'stopping'
      job.view.cancellable = false
      job.controller.abort()
    } else {
      jobs.splice(index, 1)
      stopped(job.view, 'cancelled')
    }
    return true
  }

  return { enqueue, cancel, status }
}
