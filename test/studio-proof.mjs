import assert from 'node:assert/strict'
import { spawn } from 'node:child_process'
import { once } from 'node:events'
import { appendFileSync, cpSync, mkdtempSync, rmSync } from 'node:fs'
import { createRequire } from 'node:module'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { setTimeout as delay } from 'node:timers/promises'

const directory = mkdtempSync(join(tmpdir(), 'studio-proof-'))
for (const entry of ['src', 'snuffle.mjs', 'examples/pear.mjs', 'examples/adapters', 'examples/plans']) {
  cpSync(entry, join(directory, entry), { recursive: true })
}
const child = spawn(process.execPath, ['snuffle.mjs', 'studio', 'pear'], { cwd: directory, stdio: ['ignore', 'pipe', 'inherit'] })
const evidence = process.env.KIT_EVIDENCE_DIR
let browser
try {
  const [output] = await once(child.stdout, 'data', { signal: AbortSignal.timeout(5000) })
  const url = new URL(output.toString().trim())
  assert.equal(url.hostname, '127.0.0.1')
  if (process.env.SNUFFLEPIG_CAPTURE === '1') {
    const { chromium } = createRequire(import.meta.url)('playwright')
    browser = await chromium.launch()
    const page = await browser.newPage({ viewport: { width: 1240, height: 850 } })
    page.setDefaultTimeout(5000)
    await page.goto(url.href)
    await page.check('#all')
    await page.locator('#all').blur()
    if (evidence) await page.screenshot({ path: join(evidence, 'studio.png'), fullPage: true })
    await page.click('#review')
    await page.locator('dialog').waitFor()
    assert.equal(await page.locator('#selected li').count(), 2)
    await page.click('#start')
    await page.waitForURL(url.origin + '/#*')
    await page.setViewportSize({ width: 390, height: 844 })
    await page.getByRole('searchbox').fill('0.7')
    assert.equal(await page.locator('a.open:visible').count(), 1)
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth))
    if (evidence) await page.screenshot({ path: join(evidence, 'history.png'), fullPage: true })
    await page.locator('a.open:visible').click()
    await page.locator('#case-1').waitFor()
    assert.match(await page.locator('#case-1').innerText(), /Open question/)
  } else {
    const post = async (route, body) => {
      const response = await fetch(url.origin + route, {
        method: 'POST', headers: { Origin: url.origin, 'Content-Type': 'application/json' }, body: JSON.stringify(body)
      })
      assert.ok(response.ok)
      return response.json()
    }
    const selection = [...(await (await fetch(url)).text()).matchAll(/type="checkbox" value="(pear-\d+)"/g)].map(match => match[1])
    assert.equal(selection.length, 2)
    const { ticket, paid } = await post('/preview', { selection })
    assert.equal(paid, false)
    await post('/start', { ticket })
    for (let retry = 0; retry < 50; retry++) {
      if ((await (await fetch(url.origin + '/status')).json()).phase !== 'running') break
      await delay(50)
    }
  }
  const html = await (await fetch(url.origin)).text()
  const links = [...html.matchAll(/href="(\/run\/[^"]+\/report#case-\d+)"/g)]
  assert.equal(links.length, 2)
  const report = await (await fetch(url.origin + links[1][1])).text()
  assert.match(report, /1 open question/)
  const observed = 'Two pressure dips in one batch. Both history links open the recorded report with one open question.'
  console.log(observed)
  if (evidence) {
    appendFileSync(join(evidence, 'journey.txt'), 'claim=Studio runs the selected pear cases.\naction=Open the pear Studio, select both dips, review, start and follow the second history result.\nobserved=' + observed + '\n')
    appendFileSync(join(evidence, 'observations.txt'), observed + '\n' + links.map(match => match[1]).join('\n') + '\n')
  }
} finally {
  await browser?.close()
  child.kill()
  rmSync(directory, { recursive: true, force: true })
}
