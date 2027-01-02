import assert from 'node:assert/strict'
import { spawn } from 'node:child_process'
import { once } from 'node:events'
import { appendFileSync, cpSync, mkdirSync, mkdtempSync, renameSync, rmSync, writeFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { setTimeout as delay } from 'node:timers/promises'
import { loadRun, runPlan } from '../src/cli.mjs'
import { renderReport } from '../src/report.mjs'
import { createStudioServer, historyPage, runHistory } from '../src/studio.mjs'

const evidence = process.env.KIT_EVIDENCE_DIR
const directory = mkdtempSync(join(tmpdir(), 'studio-proof-'))
const runs = join(directory, 'examples/runs')
const cases = ['pear-001', 'pear-002']
const labels = ['Pressure dip to 0.8 kPa', 'Pressure dip to 0.7 kPa']

function record(claim, action, observed) {
  console.log(observed)
  if (evidence) {
    appendFileSync(join(evidence, 'journey.txt'), 'claim=' + claim + '\naction=' + action + '\nobserved=' + observed + '\n')
    appendFileSync(join(evidence, 'observations.txt'), action + '\n' + observed + '\n')
  }
}

async function capture(page, name) {
  if (evidence) await page.screenshot({ path: join(evidence, name + '.png'), fullPage: true })
}

async function waitForBatch(origin, id, ready) {
  for (let retry = 0; retry < 120; retry++) {
    const state = await (await fetch(origin + '/status')).json()
    if (state.id === id && ready(state)) return state
    await delay(50)
  }
  assert.fail('Batch did not reach expected state')
}

async function submit(origin, selection) {
  const html = await (await fetch(origin + '/new')).text()
  const version = html.match(/data-version="([a-f0-9]+)"/)[1]
  async function post(route, body) {
    const response = await fetch(origin + route, {
      method: 'POST', headers: { Origin: origin, 'Content-Type': 'application/json' }, body: JSON.stringify(body)
    })
    assert.ok(response.ok)
    return response.json()
  }
  const { ticket, paid } = await post('/preview', { selection, version })
  assert.equal(paid, false)
  return post('/start', { ticket })
}

async function runViaHttp(origin, selection) {
  const batch = await submit(origin, selection)
  const state = await waitForBatch(origin, batch.id, row => row.phase === 'complete')
  return state.location.slice(2)
}

async function runViaBrowser(page, origin, selection, names = labels) {
  await page.goto(origin + '/new')
  assert.match(await page.innerText('.setup'), /First hug lasts at most four seconds/)
  if (selection.length === 2) {
    await page.check('#all')
    await page.locator('#all').blur()
    await capture(page, 'studio')
  } else {
    await page.check('input[value="' + selection[0] + '"]')
  }
  await page.click('#review')
  await page.locator('dialog').waitFor()
  assert.deepEqual(await page.locator('#selected li').allTextContents(), selection.map(id => names[Number(id.slice(-3)) - 1]))
  const previous = await (await fetch(origin + '/status')).json()
  await page.click('#start')
  await page.waitForURL(origin + '/')
  const batch = await (await fetch(origin + '/status')).json()
  assert.ok(batch.id && batch.id !== previous.id)
  const state = await waitForBatch(origin, batch.id, row => row.phase === 'complete')
  const id = state.location.slice(2)
  await page.locator('[id="' + id + '"]').waitFor()
  return id
}

async function checkHistory(page, origin, id) {
  const history = await (await fetch(origin)).text()
  const links = [...history.matchAll(/href="(\/run\/[^"]+\/report#case-\d+)"/g)].map(match => match[1])
  assert.deepEqual(links, cases.map((_, index) => '/run/' + id + '/report#case-' + index))
  for (const [index, link] of links.entries()) {
    if (page) {
      await page.goto(origin + '/')
      await page.getByRole('link', { name: labels[index], exact: true }).click()
      await page.waitForURL(origin + link)
      const section = page.locator('#case-' + index)
      assert.equal(await section.locator('h2').innerText(), cases[index])
      assert.equal((await section.innerText()).includes('Open question'), index === 1)
    } else {
      const report = await (await fetch(origin + link)).text()
      const section = report.split('<section id="case-' + index + '">')[1].split('</section>')[0]
      assert.ok(section.includes('<h2>' + cases[index] + '</h2>'))
      assert.equal(section.includes('Open question'), index === 1)
    }
  }
  record('Both history links identify their saved cases.', page ? 'Chromium opened both links.' : 'HTTP fetched both links and checked each target section.',
    links[0] + ' → pear-001, no question. ' + links[1] + ' → pear-002, open question.')
  if (!page) return
  const collision = '2030-01-01T10-10-10.700Z-example'
  renameSync(join(runs, id), join(runs, collision))
  await page.setViewportSize({ width: 390, height: 844 })
  await page.goto(origin + '/')
  await page.getByRole('searchbox').fill(labels[1])
  const result = page.locator('a.open:visible')
  assert.deepEqual(await result.allTextContents(), [labels[1]])
  assert.equal(await result.getAttribute('href'), '/run/' + collision + '/report#case-1')
  assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth))
  await capture(page, 'history')
  record('A run ID containing 0.7 cannot match the whole pressure label.',
    'Chromium searched the two-case recording on a phone layout.', collision + ' → only ' + labels[1] + ' appeared.')
}

async function recordMixedResults() {
  const plan = { product: 'demo', scenario: 'response', setup: 'synthetic', cases: [
    { id: 'first', label: 'First example', ms: 50 },
    { id: 'second', label: 'Second example', ms: 120 },
    { id: 'paused', label: 'Paused example', ms: 130 },
    { id: 'removed', label: 'Removed example', ms: 140 },
    { id: 'last', label: 'Last example', ms: 150 }
  ] }
  const adapter = {
    description: { ...plan, maxCases: 5, scope: ['timing'], checks: ['response-time'] },
    resolveCase: parameters => ({ scenario: { parameters } }),
    run(_, attempt) {
      const { ms } = attempt.scenario.parameters
      const status = ms <= 100 ? 'pass' : 'fail'
      const checks = [{ id: 'response-time', evaluates: ['timing'], status, expected: { maxMs: 100 }, observed: { ms }, evidence: [1] }]
      return { trace: [{ seq: 1, source: 'fixture', kind: 'response', atMs: ms, data: { ms } }],
        result: { status, checks, executed: ['timing'] } }
    }
  }
  const { runFolder } = await runPlan({ name: 'mixed', root: directory, directory, plan, adapter })
  const entries = loadRun(runFolder)
  assert.deepEqual(entries.map(entry => entry.result.status), ['pass', 'fail', 'fail', 'fail', 'fail'])
  const items = entries.map(({ attempt, result }, index) => ({
    scenario: attempt.scenario.parameters.id, label: attempt.scenario.parameters.label, subtitle: 'Recorded response',
    outcome: result.status, status: result.status, href: '/report#case-' + index
  }))
  return { entries, group: { id: 'mixed', started: Date.now(), items } }
}

async function checkPaidApproval(page) {
  const executions = []
  const { entries, group } = await recordMixedResults()
  const configuration = {
    title: 'Synthetic setup', scope: 'Approval', excludes: 'Real providers',
    steps: [
      { label: 'Response time', detail: 'Synthetic input in milliseconds', type: 'Simulated', simulated: true },
      { label: 'Batch approval', detail: 'Requires fresh consent for each run', type: 'Real' },
      { label: 'Execution', detail: 'Records the selected IDs without billing', type: 'Simulated', simulated: true }
    ]
  }
  const scenarios = [
    { id: 'first', label: 'First example', detail: '50 ms response' },
    { id: 'second', label: 'Second example', detail: 'Original input' },
    { id: 'paused', label: 'Paused example', disabled: 'Unavailable' },
    { id: 'last', label: 'Last example', detail: '150 ms response' }
  ]
  let hold = false
  const server = createStudioServer({
    catalog: () => ({ product: 'Approval demo', paid: true, configuration, scenarios }),
    preview: () => ({ summary: 'One test credit. Simulated billing. No charge.' }),
    cancellable: true,
    execute(batch, { signal, progress }) {
      executions.push(batch.selection)
      if (!hold) return '/'
      progress(batch.selection[0])
      progress(batch.selection[0], true)
      progress(batch.selection[1])
      return new Promise(resolve => signal.addEventListener('abort', () => resolve('/'), { once: true }))
    },
    review(request, response) {
      response.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' })
      response.end(request.url === '/report' ? renderReport(entries) : historyPage({ product: 'Approval demo', studio: true, groups: [group] }))
    }
  })
  try {
    server.listen(0, '127.0.0.1')
    await once(server, 'listening')
    const origin = 'http://127.0.0.1:' + server.address().port
    await page.goto(origin + '/new')
    await page.check('input[value="second"]')
    configuration.title = 'Revised setup'
    scenarios[1].detail = 'Revised input · 120 ms response'
    await page.click('#review')
    await page.getByText(/Reload the page/).waitFor()
    assert.equal(await page.isVisible('dialog'), false)
    await page.reload()
    await page.getByText('Revised input · 120 ms response').waitFor()
    await page.check('input[value="second"]')
    await page.click('#review')
    await page.locator('dialog').waitFor()
    assert.match(await page.innerText('dialog'), /Revised setup/)
    assert.deepEqual(await page.locator('#selected li').allTextContents(), ['Second example'])
    assert.ok(await page.isDisabled('#start'))
    await capture(page, 'approval-required')
    await page.check('#approval input')
    assert.ok(await page.isEnabled('#start'))
    assert.deepEqual(executions, [])
    await capture(page, 'approval-checked')
    await page.click('#start')
    await page.waitForURL(origin + '/')
    assert.deepEqual(executions, [['second']])
    record('Paid approval applies to the setup shown.', 'Chromium tried a stale page, reloaded, selected only the second example and checked consent before starting.',
      'Stale review refused. Start disabled until consent. Synthetic executor saw ' + JSON.stringify(executions) + ' once. No paid provider.')
    await page.setViewportSize({ width: 1240, height: 850 })
    const retry = page.getByRole('link', { name: 'Select failed cases (4)', exact: true })
    await retry.waitFor()
    await capture(page, 'mixed-results')
    await retry.click()
    await page.getByText(/Only available scenarios are selected/).waitFor()
    const selected = await page.locator('.choices input:checked').evaluateAll(inputs => inputs.map(input => input.value))
    assert.deepEqual(selected, ['second', 'last'])
    assert.ok(await page.isDisabled('input[value="paused"]'))
    assert.equal(await page.locator('input[value="removed"]').count(), 0)
    assert.doesNotMatch(await page.innerText('.choices'), /undefined/)
    await capture(page, 'retry-selection')
    await page.click('#review')
    await page.locator('dialog').waitFor()
    assert.deepEqual(await page.locator('#selected li').allTextContents(), ['Second example', 'Last example'])
    assert.equal(await page.isChecked('#approval input'), false)
    assert.ok(await page.isDisabled('#start'))
    assert.deepEqual(executions, [['second']])
    await capture(page, 'retry-review')
    await page.check('#approval input')
    await page.click('#start')
    await page.waitForURL(origin + '/')
    assert.deepEqual(executions, [['second'], selected])
    record('Retry includes only available failed cases and needs fresh consent.',
      'Chromium opened a saved synthetic run with one pass and four failures, followed Select failed cases, reviewed and approved.',
      'Skipped first (passed), paused (disabled) and removed (absent). Selected, reviewed and executed once after new consent: ' + JSON.stringify(executions[1]))
    hold = true
    for (const selection of [['first', 'second'], ['last']]) {
      await page.locator('nav a[href="/new"]').click()
      for (const id of selection) await page.check('input[value="' + id + '"]')
      await page.click('#review')
      await page.check('#approval input')
      if (selection.length === 1) assert.equal(await page.innerText('#start'), 'Queue paid run')
      await page.click('#start')
      await page.getByText('Running 2 of 2 · Second example').waitFor()
    }
    await page.getByText('Queued #1 · Last example').waitFor()
    assert.equal(executions.length, 3)
    await capture(page, 'run-queue')
    await page.locator('nav a[href="/new"]').click()
    const live = page.locator('#live')
    await live.waitFor()
    assert.match(await live.innerText(), /Running 2 of 2 · Second example · 1 queued · View runs/)
    await capture(page, 'new-run-active')
    await live.click()
    await page.waitForURL(origin + '/')
    await page.getByText('Queued #1 · Last example').waitFor()
    record('New run links to live work.', 'Opened New run with one waiting batch and followed View runs.',
      'New run showed Running 2 of 2 · Second example · 1 queued. Runs showed Last example waiting.')
    await page.setViewportSize({ width: 390, height: 840 })
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth))
    await capture(page, 'run-queue-mobile')
    await page.click('.queued button')
    const other = await page.context().browser().newPage()
    try {
      await other.goto(origin + '/')
      await other.click('.queued button')
      await other.click('#confirm-stop')
      await other.getByText('Cancelled · Last example').waitFor()
    } finally {
      await other.close()
    }
    await page.click('#confirm-stop')
    await page.locator('#queue-error').waitFor()
    await capture(page, 'stale-cancel')
    await page.getByText('Cancelled · Last example').waitFor()
    await page.click('.running button')
    await page.click('#keep')
    await page.click('.running button')
    await page.click('#confirm-stop')
    await page.getByText('Cancelled · First example, Second example').waitFor()
    await page.locator('#queue-error').waitFor({ state: 'hidden' })
    await capture(page, 'cancel-recovered')
    record('A successful cancellation clears the previous alert.',
      'A second tab removed the waiting batch before confirmation. Confirmed the stale request and then stopped the running batch.',
      'The stale confirmation showed an alert. The active cancellation cleared it without a reload.')
    assert.equal(executions.length, 3)
    record('Runs shows the current scenario and queue while New run stays available.',
      'Chromium submitted two synthetic batches, removed the waiting one and cancelled the running one.',
      'Running 2 of 2 · Second example. Queued #1 · Last example. Only the first batch launched. Both showed Cancelled. No paid provider.')
  } finally {
    server.close()
  }
}

async function checkQueue(page) {
  const inputs = [0.8, 0.7, 0.6, ...Array(12).fill(0.5)]
  const ids = inputs.map((_, index) => 'timed-' + String(index + 1).padStart(3, '0'))
  const names = inputs.map(value => 'Pressure dip to ' + value + ' kPa')
  writeFileSync(join(directory, 'examples/plans/timed.json'), JSON.stringify({
    product: 'pear', scenario: 'continuous-squeeze', setup: 'simulated-pressure',
    cases: inputs.map(dipKPa => ({ dipKPa }))
  }))
  writeFileSync(join(directory, 'examples/adapters/timed.mjs'), `
    export { description, studio, resolveCase } from './pear.mjs'
    import { run as pear } from './pear.mjs'
    import { setTimeout as delay } from 'node:timers/promises'
    export function run(root, request, { signal }) {
      const pressure = request.setup.parameters.dipKPa
      if (pressure === 0.7) return delay(30000, null, { signal })
      if (pressure === 0.6) return delay(400).then(() => pear(root, request))
      if (pressure === 0.5) Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, 70)
      return pear(root, request)
    }
  `)
  const worker = spawn(process.execPath, ['snuffle.mjs', 'studio', 'timed'], { cwd: directory, stdio: ['ignore', 'pipe', 'inherit'] })
  try {
    const [output] = await once(worker.stdout, 'data', { signal: AbortSignal.timeout(5000) })
    const { origin } = new URL(output.toString().trim())
    async function cancel(batch) {
      const result = await fetch(origin + '/cancel', {
        method: 'POST', headers: { Origin: origin, 'Content-Type': 'application/json' },
        body: JSON.stringify({ id: batch.id, phase: 'running' })
      })
      assert.equal(result.status, 200)
    }
    const first = await submit(origin, ids.slice(0, 2))
    const active = await waitForBatch(origin, first.id, row => row.current === 1 && row.completed === 1)
    const next = await submit(origin, [ids[2]])
    assert.equal(next.phase, 'queued')
    const before = new Set(runHistory(runs).map(run => run.id))
    const damaged = join(runs, 'unreadable')
    if (page) {
      await page.setViewportSize({ width: 1200, height: 830 })
      await page.goto(origin + '/')
      await page.getByText('Running 2 of 2 · ' + names[1]).waitFor()
      await page.getByText('Queued #1 · ' + names[2]).waitFor()
      await page.getByText(/0:0[1-9] elapsed/).waitFor()
      await capture(page, 'plan-progress')
      await page.click('.running button')
      mkdirSync(damaged)
      writeFileSync(join(damaged, 'run.json'), '{}')
      await page.click('#confirm-stop')
    } else {
      await delay(1100)
      await cancel(first)
    }
    const finished = await waitForBatch(origin, next.id, row => row.phase === 'complete')
    assert.equal(finished.notices[0].id, first.id)
    assert.equal(finished.notices[0].phase, 'cancelled')
    const advanced = finished.location.slice(2)
    const partial = runHistory(runs).find(run => !before.has(run.id) && run.id !== 'unreadable' && run.id !== advanced)
    assert.deepEqual(loadRun(join(runs, partial.id)).map(entry => entry.attempt.id), [ids[0]])
    assert.deepEqual(loadRun(join(runs, advanced)).map(entry => entry.attempt.id), [ids[2]])
    const link = '/run/' + partial.id + '/report#case-0'
    if (page) {
      await page.locator('#unavailable summary').waitFor()
      await page.locator('[id="' + advanced + '"]').waitFor()
      await capture(page, 'plan-advanced')
      renameSync(damaged, join(directory, 'removed'))
      const extra = await submit(origin, [ids[2]])
      const complete = await waitForBatch(origin, extra.id, row => row.phase === 'complete')
      await page.locator('[id="' + complete.location.slice(2) + '"]').waitFor()
      await page.locator('#unavailable summary').waitFor({ state: 'detached' })
      await page.locator('a[href="' + link + '"]').click()
      await page.waitForURL(origin + link)
      assert.equal(await page.locator('#case-0 h2').innerText(), ids[0])
      await runViaBrowser(page, origin, [ids[2]], names)
      record('The warning follows live results.', 'Added and removed a damaged index without leaving Runs.',
        'The unavailable warning appeared and cleared. Opened the first saved report. Delayed run linked to its own result.')
    } else {
      assert.ok((await (await fetch(origin)).text()).includes(link))
      assert.ok((await (await fetch(origin + link)).text()).includes(ids[0]))
    }
    record('A cancelled plan retains results and releases its queue slot.',
      'Ran a timed pear adapter. Aborted the second attempt while a second batch waited.',
      'Started at ' + active.started + '. Completed one case, cancelled the next. Saved ' + link + '. Automatically ran ' + advanced + ' with ' + ids[2] + '.')
    const synchronous = await submit(origin, ids.slice(3))
    await waitForBatch(origin, synchronous.id, row => row.completed > 0)
    await cancel(synchronous)
    const cancelled = await waitForBatch(origin, synchronous.id, row => row.phase === 'cancelled')
    assert.equal(cancelled.jobs.length, 0)
    const saved = loadRun(join(runs, runHistory(runs)[0].id))
    assert.ok(saved.length > 0 && saved.length < 12)
    record('Synchronous work yields to cancellation.', 'Submitted 12 synchronous scenarios and cancelled during the batch.',
      'Saved ' + saved.length + ' of 12. No remaining work.')
  } finally {
    worker.kill()
  }
}

let browser, child
try {
  for (const entry of ['src', 'snuffle.mjs', 'examples/pear.mjs', 'examples/adapters', 'examples/plans']) {
    cpSync(entry, join(directory, entry), { recursive: true })
  }
  child = spawn(process.execPath, ['snuffle.mjs', 'studio', 'pear'], { cwd: directory, stdio: ['ignore', 'pipe', 'inherit'] })
  const [output] = await once(child.stdout, 'data', { signal: AbortSignal.timeout(5000) })
  const { origin, hostname } = new URL(output.toString().trim())
  assert.equal(hostname, '127.0.0.1')
  if (process.env.SNUFFLEPIG_CAPTURE === '1') {
    const { chromium } = createRequire(import.meta.url)('playwright')
    browser = await chromium.launch()
  }
  const page = await browser?.newPage({ viewport: { width: 1240, height: 850 } })
  page?.setDefaultTimeout(5000)
  for (const selection of [cases, ['pear-002']]) {
    const id = page ? await runViaBrowser(page, origin, selection) : await runViaHttp(origin, selection)
    const entries = loadRun(join(runs, id))
    assert.deepEqual(entries.map(entry => entry.attempt.id), selection)
    const outcomes = entries.map(({ attempt, result }) => {
      assert.equal(attempt.setup.configuration.scope, 'First hug lasts at most four seconds')
      assert.equal(attempt.setup.configuration.steps.at(-1).type, 'Observed')
      assert.equal(result.status, 'pass')
      const { firstHugMs, hugs } = result.checks[0].observed
      assert.equal(firstHugMs, 4000)
      assert.equal(hugs, cases.indexOf(attempt.id) + 1)
      assert.equal(result.questions.length, hugs - 1)
      return { id: attempt.id, firstHugMs, hugs, questions: result.questions.length }
    })
    record('Studio runs only the selected IDs.', (page ? 'Chromium' : 'HTTP without a browser') + ' reviewed and started ' + selection.join(', '),
      id + ' saved ' + JSON.stringify(outcomes))
    if (selection.length === 2) await checkHistory(page, origin, id)
  }
  assert.equal(runHistory(runs).length, 2)
  if (page) await checkPaidApproval(page)
  await checkQueue(page)
} finally {
  await browser?.close()
  child?.kill()
  rmSync(directory, { recursive: true, force: true })
}
