import assert from 'node:assert/strict'
import { spawn } from 'node:child_process'
import { once } from 'node:events'
import { appendFileSync, cpSync, mkdtempSync, renameSync, rmSync } from 'node:fs'
import { createRequire } from 'node:module'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { setTimeout as delay } from 'node:timers/promises'
import { loadRun } from '../src/cli.mjs'
import { createStudioServer, runHistory } from '../src/studio.mjs'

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

async function runViaHttp(origin, selection) {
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
  let state = await post('/start', { ticket })
  for (let retry = 0; retry < 50 && state.phase === 'running'; retry++) {
    await delay(50)
    state = await (await fetch(origin + '/status')).json()
  }
  assert.equal(state.phase, 'complete')
  return state.location.slice(2)
}

async function runViaBrowser(page, origin, selection) {
  await page.goto(origin + '/new')
  assert.match(await page.innerText('.setup'), /First hug lasts at most four seconds/)
  if (selection.length === 2) {
    await page.check('#all')
    await page.locator('#all').blur()
    await capture(page, 'studio')
  } else {
    await page.check('input[value="pear-002"]')
  }
  await page.click('#review')
  await page.locator('dialog').waitFor()
  assert.deepEqual(await page.locator('#selected li').allTextContents(), selection.map(id => labels[cases.indexOf(id)]))
  await page.click('#start')
  await page.waitForURL(origin + '/#*')
  return new URL(page.url()).hash.slice(1)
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

async function checkPaidApproval(page) {
  const executions = []
  const configuration = { title: 'Synthetic setup', steps: [], scope: 'Approval', excludes: 'Real providers' }
  const scenarios = [{ id: 'first', label: 'First example' }, { id: 'second', label: 'Second example', detail: 'Original input' }]
  const server = createStudioServer({
    catalog: () => ({ product: 'Approval demo', paid: true, configuration, scenarios }),
    preview: () => ({ summary: 'One test credit. Simulated billing. No charge.' }),
    execute: batch => { executions.push(batch.selection); return '/' },
    review: (_, response) => response.end('Synthetic run complete')
  })
  try {
    server.listen(0, '127.0.0.1')
    await once(server, 'listening')
    const origin = 'http://127.0.0.1:' + server.address().port
    await page.goto(origin + '/new')
    await page.check('input[value="second"]')
    configuration.title = 'Revised setup'
    scenarios[1].detail = 'Revised input'
    await page.click('#review')
    await page.getByText(/Reload the page/).waitFor()
    assert.equal(await page.isVisible('dialog'), false)
    await page.reload()
    await page.getByText('Revised input').waitFor()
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
  } finally {
    server.close()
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
} finally {
  await browser?.close()
  child?.kill()
  rmSync(directory, { recursive: true, force: true })
}
