import assert from 'node:assert/strict'
import test from 'node:test'
import { spawnSync } from 'node:child_process'
import { cpSync, mkdtempSync, readFileSync, rmSync } from 'node:fs'
import { join } from 'node:path'
import { tmpdir } from 'node:os'
import { runPlan } from 'snufflepig'
import { inspect } from 'snufflepig/recording'
import { renderReport } from 'snufflepig/report'
import * as pear from '../examples/adapters/pear.mjs'

function workspace(context) {
  const directory = mkdtempSync(join(tmpdir(), 'test project #'))
  context.after(() => rmSync(directory, { recursive: true, force: true }))
  return directory
}

test('a product can run a generated plan, keep its own media and open a report offline', async context => {
  const directory = workspace(context)
  const plan = { product: 'pear', scenario: 'continuous-squeeze', setup: 'simulated-pressure', cases: [{ dipKPa: 0.7 }] }
  const adapter = { ...pear, run(root, request, options) {
    assert.equal(root, directory)
    assert.ok(options.runFolder.startsWith(join(directory, 'runs')))
    const output = pear.run(root, request)
    request.scenario.parameters.holdMs = 0
    output.trace[0].data.untrusted = '<script>alert(1)</script>'
    return output
  } }
  const inputs = { name: 'custom', adapter, directory, root: directory, plan }
  assert.throws(() => runPlan({ ...inputs, name: '../escape' }), /Invalid plan/)
  const { runFolder, results } = await runPlan(inputs)
  assert.equal(results[0].status, 'pass')
  const saved = inspect(join(runFolder, 'custom-001'))
  assert.equal(saved.attempt.scenario.parameters.holdMs, 6000)
  const html = readFileSync(join(runFolder, 'report.html'), 'utf8')
  assert.equal(renderReport([saved]), html)
  assert.ok(html.includes('&lt;script&gt;') && !html.includes('<script>'))
  assert.ok(html.includes('1 open question'))
  for (const [, id] of html.matchAll(/href="#([^"]+)"/g)) assert.ok(html.includes('id="' + id + '"'))
})

test('the CLI can use a separate project folder and rebuild its report without adapters', context => {
  const directory = workspace(context)
  for (const entry of ['examples/pear.mjs', 'examples/plans', 'examples/adapters', 'src']) {
    cpSync(new URL('../' + entry, import.meta.url), join(directory, entry), { recursive: true })
  }
  const cli = (...args) => spawnSync(process.execPath, ['snuffle.mjs', ...args], { encoding: 'utf8' })
  assert.equal(cli('--project').status, 2)
  const run = cli('--project', join(directory, 'examples'), 'run', 'all', '--json')
  assert.equal(run.status, 0, run.stderr || run.stdout)
  const { runFolder } = JSON.parse(run.stdout)
  const html = readFileSync(join(runFolder, 'report.html'), 'utf8')
  rmSync(join(directory, 'examples/adapters'), { recursive: true })
  const report = cli('report', runFolder)
  assert.equal(report.status, 0)
  assert.equal(report.stdout.trim(), html)
  assert.equal(cli('report', runFolder, '--json').status, 2)
})
