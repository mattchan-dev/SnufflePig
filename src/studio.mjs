import { createHash, randomUUID } from 'node:crypto'
import { createServer } from 'node:http'
import { isDeepStrictEqual } from 'node:util'
import { createQueue } from './queue.mjs'
import { newRun } from './view.mjs'
import { requireValue } from './recording.mjs'
export { historyPage, runHistory, reviewVersion } from './history.mjs'

function reply(response, status, value) {
  response.writeHead(status, { 'Content-Type': 'application/json' })
  response.end(JSON.stringify(value))
}

async function readBody(request) {
  let body = ''
  request.setEncoding('utf8')
  for await (const chunk of request) {
    body += chunk
    requireValue(body.length <= 32768, 'Request too large')
  }
  return JSON.parse(body)
}

function catalogVersion(snapshot) {
  return createHash('sha256').update(JSON.stringify(snapshot)).digest('hex')
}

export function createStudioServer({ catalog, preview, execute, review, cancellable }) {
  const pending = new Map()
  const queue = createQueue({ execute, proposal, cancellable })
  function proposal(selection, version) {
    const snapshot = catalog()
    requireValue(catalogVersion(snapshot) === version, 'Reload the catalog')
    const { scenarios, configuration, paid } = snapshot
    const available = new Set(scenarios.filter(item => !item.disabled).map(item => item.id))
    requireValue(Array.isArray(selection) && selection.length && new Set(selection).size === selection.length &&
      selection.every(id => available.has(id)), 'Choose distinct available scenarios')
    const plan = preview(selection)
    requireValue(typeof paid === 'boolean' && typeof plan.summary === 'string', 'Invalid preview')
    const labels = selection.map(id => scenarios.find(item => item.id === id).label ?? id)
    return structuredClone({ selection, configuration, paid, plan, labels })
  }
  return createServer(async (request, response) => {
    response.setHeader('Cache-Control', 'no-store')
    response.setHeader('X-Content-Type-Options', 'nosniff')
    response.setHeader('Cross-Origin-Resource-Policy', 'same-origin')
    response.setHeader('Content-Security-Policy', "frame-ancestors 'none'; base-uri 'none'")
    const host = '127.0.0.1:' + request.socket.localPort
    if (request.headers.host !== host) return response.writeHead(403).end()
    const route = request.url
    if (['GET', 'HEAD'].includes(request.method)) {
      try {
        if (catalog && route === '/status') return reply(response, 200, queue.status())
        if (catalog && route === '/new') {
          const snapshot = catalog()
          const html = newRun(snapshot, catalogVersion(snapshot))
          response.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' })
          return response.end(html)
        }
        return await review(request, response)
      } catch {
        if (response.headersSent) return response.destroy()
        return response.writeHead(422).end('Cannot open this recording. Check the saved evidence.')
      }
    }
    if (!catalog || request.method !== 'POST' || !['/preview', '/start', '/cancel'].includes(route) ||
      request.headers.origin !== 'http://' + host || request.headers['content-type'] !== 'application/json') {
      return response.writeHead(403).end()
    }
    try {
      const body = await readBody(request)
      if (route === '/cancel') {
        if (!queue.cancel(body.id, body.phase)) return reply(response, 409, { error: 'This run can no longer be cancelled.' })
        return reply(response, 200, queue.status())
      }
      for (const [ticket, plan] of pending) if (Date.now() >= plan.expires) pending.delete(ticket)
      if (route === '/preview') {
        const batch = proposal(body.selection, body.version)
        const { summary, blocked } = batch.plan
        const ticket = randomUUID()
        pending.set(ticket, { batch, version: body.version, expires: Date.now() + 300000 })
        return reply(response, 200, { ticket, paid: batch.paid, summary, blocked, queued: queue.status().jobs.length > 0 })
      }
      requireValue(Object.keys(body).every(key => ['ticket', 'approval'].includes(key)) && pending.has(body.ticket), 'Review the batch first')
      const { batch, expires, version } = pending.get(body.ticket)
      pending.delete(body.ticket)
      requireValue(Date.now() < expires && !batch.plan.blocked && (!batch.paid || body.approval === true) &&
        isDeepStrictEqual(batch, proposal(batch.selection, version)), 'Review the batch again')
      return reply(response, 202, queue.enqueue(batch, version))
    } catch {
      return reply(response, 400, { error: 'Selection, setup or approval changed or is invalid. Reload the page and review the run again.' })
    }
  })
}
