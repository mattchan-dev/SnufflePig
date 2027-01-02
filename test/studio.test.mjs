import test from 'node:test'
import assert from 'node:assert/strict'
import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { createStudioServer, historyPage, runHistory } from 'snufflepig/studio'
import { runPlan } from 'snufflepig'
import * as adapter from '../examples/adapters/pear.mjs'
import { createPlanStudio } from '../src/plan-studio.mjs'

const configuration = { title: 'Synthetic setup', steps: [], scope: 'Local inputs', excludes: 'Providers' }

async function pageVersion(get) {
  const html = await (await get('/new')).text()
  return html.match(/data-version="([a-f0-9]+)"/)[1]
}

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
    catalog: () => ({ configuration, scenarios: [{ id: 'one' }, { id: 'two' }, { id: 'three', disabled: 'Unavailable' }], paid: true }),
    preview: selection => ({ summary: 'Estimate ' + selection.length * price, privateField: 'internal' }),
    execute: batch => { executed.push(batch.selection); return '/' }
  })
  const { get, post } = await client(context, server)
  const version = await pageVersion(get)
  async function preview() {
    const plan = await (await post('/preview', { selection: ['two', 'one'], version })).json()
    assert.equal(plan.privateField, undefined)
    return plan.ticket
  }
  for (const selection of [[], ['one', 'one'], ['three'], ['unknown']]) {
    assert.equal((await post('/preview', { selection, version })).status, 400)
  }
  assert.equal((await post('/preview', { selection: ['one'], version }, 'https://example.invalid')).status, 403)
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

test('a changed setup or scenario with the same ID and price invalidates review and start', async context => {
  const scenario = { id: 'one', label: 'Example', detail: 'Old detail' }
  const setup = { ...configuration }
  const executed = []
  const { get, post } = await client(context, createStudioServer({
    catalog: () => ({ configuration: setup, scenarios: [scenario], paid: true }),
    preview: () => ({ summary: 'One credit' }),
    execute: batch => { executed.push(batch.selection); return '/' }
  }))
  const selection = ['one']
  assert.equal((await post('/preview', { selection })).status, 400)
  for (const change of [() => { setup.title = 'Revised setup' }, () => { scenario.detail = 'New detail' }]) {
    const version = await pageVersion(get)
    const { ticket } = await (await post('/preview', { selection, version })).json()
    assert.ok(ticket)
    change()
    assert.equal((await post('/start', { ticket, approval: true })).status, 400)
    const stale = await post('/preview', { selection, version })
    assert.equal(stale.status, 400)
    assert.match((await stale.json()).error, /Reload/)
  }
  assert.deepEqual(executed, [])
})

test('an asynchronous review error leaves the next request usable', async context => {
  const { get } = await client(context, createStudioServer({
    async review(request, response) {
      if (request.url === '/bad') throw new Error('Private details')
      response.end('History')
    }
  }))
  const failure = await get('/bad')
  assert.equal(failure.status, 422)
  assert.doesNotMatch(await failure.text(), /Private details/)
  assert.equal(await (await get('/')).text(), 'History')
})

test('the offline pear passes only the selected pressure case to the runner and opens the report', async context => {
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
  const preview = await (await post('/preview', { selection: ['1'], version: await pageVersion(get) })).json()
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

test('the retry link includes only failed scenarios and requires an interactive Studio', () => {
  const groups = [{ id: 'mixed', started: 1, items: ['pass', 'fail', 'inconclusive', 'fail'].map((status, index) => ({
    scenario: 'case-' + index, label: 'Example', subtitle: '', outcome: status, status, href: '/example'
  })) }]
  const history = studio => historyPage({ product: 'Demo', groups, studio })
  assert.doesNotMatch(history(false), /Select failed cases/)
  const fragment = history(true).match(/href="\/new#([^"]+)"/)[1]
  assert.deepEqual(JSON.parse(decodeURIComponent(fragment)), ['case-1', 'case-3'])
  groups[0].items = groups[0].items.filter(item => item.status !== 'fail')
  assert.doesNotMatch(history(true), /Select failed cases/)
})

test('history escapes adapter fields and unavailable recording names', () => {
  const html = historyPage({ product: '<name>', unavailable: ['<bad>'], groups: [{
    started: 1, id: 'record', items: [{ label: '<script>bad', outcome: '"<b>', subtitle: '', href: '/example' }]
  }] })
  assert.doesNotMatch(html, /<script>bad|<bad>|<name>/)
  assert.match(html, /&lt;script&gt;bad/)
})

test('blocked previews never run and a failed batch keeps diagnostics private', async context => {
  let blocked = 'Missing provider'
  const execution = Promise.withResolvers()
  const { get, post } = await client(context, createStudioServer({
    catalog: () => ({ configuration, scenarios: [{ id: 'example' }], paid: true }),
    preview: () => ({ summary: 'One case', blocked }),
    execute: () => execution.promise
  }))
  const request = { selection: ['example'], version: await pageVersion(get) }
  const first = await (await post('/preview', request)).json()
  assert.equal((await post('/start', { ticket: first.ticket, approval: true })).status, 400)
  blocked = undefined
  const second = await (await post('/preview', request)).json()
  assert.equal((await post('/start', { ticket: second.ticket, approval: true })).status, 202)
  assert.equal((await post('/preview', request)).status, 200)
  execution.reject(new Error('Private details'))
  const state = await (await get('/status')).json()
  assert.equal(state.phase, 'failed')
  assert.doesNotMatch(JSON.stringify(state), /Private details/)
})

test('queued runs wait for shutdown, use one approval each and skip removed or changed plans', async context => {
  const launches = []
  const scenarios = ['one', 'two', 'three', 'four'].map(id => ({ id, label: id }))
  let changed = false
  const { get, post } = await client(context, createStudioServer({
    catalog: () => ({ configuration, scenarios, paid: true }),
    preview: ([id]) => ({ summary: id, cost: id === 'three' && changed ? 2 : 1 }),
    cancellable: true,
    execute: ({ selection }, { progress, signal }) => {
      const completion = Promise.withResolvers()
      launches.push({ selection, signal, completion })
      progress(selection[0])
      return completion.promise
    }
  }))
  const version = await pageVersion(get)
  const status = async () => (await get('/status')).json()
  async function submit(id) {
    const { ticket } = await (await post('/preview', { version, selection: [id] })).json()
    const response = await post('/start', { ticket, approval: true })
    assert.equal(response.status, 202)
    assert.equal((await post('/start', { ticket, approval: true })).status, 400)
    return response.json()
  }
  const first = await submit('one')
  const second = await submit('two')
  await submit('three')
  const last = await submit('four')
  assert.deepEqual((await status()).jobs.map(job => job.phase), ['running', 'queued', 'queued', 'queued'])
  assert.equal((await post('/cancel', second, 'https://example.invalid')).status, 403)
  assert.equal((await post('/cancel', second)).status, 200)
  assert.equal((await post('/cancel', second)).status, 409)
  assert.equal((await post('/cancel', first)).status, 200)
  assert.ok(launches[0].signal.aborted)
  assert.equal((await status()).phase, 'stopping')
  assert.equal(launches.length, 1)
  changed = true
  launches[0].completion.reject(new Error('Cancelled'))
  const state = await status()
  assert.equal(state.id, last.id)
  assert.equal(state.current, 0)
  assert.deepEqual(state.notices.map(item => item.phase), ['failed', 'cancelled', 'cancelled'])
  assert.deepEqual(launches.map(job => job.selection), [['one'], ['four']])
  assert.equal((await post('/cancel', last)).status, 409)
  assert.equal(launches[1].signal.aborted, false)
  launches[1].completion.resolve('/#last')
  assert.equal((await status()).location, '/#last')
})
