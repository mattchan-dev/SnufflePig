import test from 'node:test'
import assert from 'node:assert/strict'
import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { createStudioServer, historyPage, runHistory } from 'snufflepig/studio'
import { runPlan } from 'snufflepig'
import * as adapter from '../examples/adapters/pear.mjs'
import { createPlanStudio } from '../src/plan-studio.mjs'

async function client(context, server) {
  await new Promise((resolve, reject) => server.once('error', reject).listen(0, '127.0.0.1', resolve))
  context.after(() => server.close())
  const base = 'http://127.0.0.1:' + server.address().port
  return {
    get: path => fetch(base + path),
    post: (path, body, origin = base) => fetch(base + path, {
      method: 'POST', headers: { origin, 'Content-Type': 'application/json' }, body: JSON.stringify(body)
    })
  }
}

test('paid batches require a fresh one-use approval of the exact server-side plan', async context => {
  const executed = []
  let price = 1
  const server = createStudioServer({
    catalog: () => ({ scenarios: [{ id: 'one' }, { id: 'two' }, { id: 'three', disabled: 'Unavailable' }], paid: true }),
    preview: selection => ({ summary: 'Estimate ' + selection.length * price, privateField: 'internal' }),
    execute: batch => { executed.push(batch.selection); return '/' }
  })
  const { get, post } = await client(context, server)
  async function preview() {
    const plan = await (await post('/preview', { selection: ['two', 'one'] })).json()
    assert.equal(plan.privateField, undefined)
    return plan.ticket
  }
  for (const selection of [[], ['one', 'one'], ['three'], ['unknown']]) {
    assert.equal((await post('/preview', { selection })).status, 400)
  }
  assert.equal((await post('/preview', { selection: ['one'] }, 'https://example.invalid')).status, 403)
  const missing = await preview()
  assert.equal((await post('/start', { ticket: missing })).status, 400)
  const stale = await preview()
  price = 2
  assert.equal((await post('/start', { ticket: stale, approval: true })).status, 400)
  const ticket = await preview()
  assert.deepEqual(executed, [])
  assert.equal((await post('/start', { ticket, approval: true, selection: ['three'] })).status, 400)
  assert.equal((await post('/start', { ticket, approval: true })).status, 202)
  assert.equal((await (await get('/status')).json()).phase, 'complete')
  assert.equal((await post('/start', { ticket, approval: true })).status, 400)
  assert.deepEqual(executed, [['two', 'one']])
})

test('the offline pear runs one selected pressure case, stores it once and opens the report', async context => {
  const directory = mkdtempSync(join(tmpdir(), 'pear-studio-'))
  context.after(() => rmSync(directory, { recursive: true, force: true }))
  const cases = [{ dipKPa: 0.8 }, { dipKPa: 0.7 }]
  const attempts = cases.map((values, index) => ({ id: String(index), ...adapter.resolveCase(values) }))
  const { get, post } = await client(context, createPlanStudio(directory, { adapter, attempts }, async (_, [job]) => {
    const { product, scenario, setup } = adapter.description
    return runPlan({ name: 'pear', root: directory, directory, adapter,
      plan: { product, scenario, setup, cases: job.attempts.map(row => cases[Number(row.id)]) } })
  }))
  const page = await (await get('/new')).text()
  assert.match(page, /CrochetBot/)
  assert.match(page, /0\.7 kPa/)
  assert.match(page, /Local test · No charge/)
  const preview = await (await post('/preview', { selection: ['1'] })).json()
  assert.equal(preview.paid, false)
  assert.equal((await post('/start', { ticket: preview.ticket })).status, 202)
  assert.equal((await (await get('/status')).json()).phase, 'complete')
  const history = await (await get('/')).text()
  assert.match(history, /0\.7 kPa/)
  assert.doesNotMatch(history, /0\.8 kPa/)
  const runs = runHistory(join(directory, 'runs'))
  assert.equal(runs.length, 1)
  const report = await get('/run/' + runs[0].id + '/report')
  assert.match(await report.text(), /Open question/)
  assert.equal((await get('/run/bad/report')).status, 404)
})

test('history escapes adapter fields and skips unavailable recordings', () => {
  const html = historyPage({ product: '<name>', unavailable: ['<bad>'], groups: [{
    started: 1, id: 'record', items: [{ label: '<script>bad', outcome: '"<b>', subtitle: '', href: '/example' }]
  }] })
  assert.doesNotMatch(html, /<script>bad|<bad>|<name>/)
  assert.match(html, /&lt;script&gt;bad/)
})

test('blocked previews and concurrent batches never reach execution', async context => {
  let blocked = 'Missing provider'
  const execution = Promise.withResolvers()
  const { get, post } = await client(context, createStudioServer({
    catalog: () => ({ scenarios: [{ id: 'example' }], paid: true }),
    preview: () => ({ summary: 'One case', blocked }),
    execute: () => execution.promise
  }))
  const selection = ['example']
  const first = await (await post('/preview', { selection })).json()
  assert.equal((await post('/start', { ticket: first.ticket, approval: true })).status, 400)
  blocked = undefined
  const second = await (await post('/preview', { selection })).json()
  assert.equal((await post('/start', { ticket: second.ticket, approval: true })).status, 202)
  assert.equal((await post('/preview', { selection })).status, 409)
  execution.reject(new Error('Private details'))
  const state = await (await get('/status')).json()
  assert.equal(state.phase, 'failed')
  assert.doesNotMatch(JSON.stringify(state), /Private details/)
})
