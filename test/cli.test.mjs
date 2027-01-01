import assert from 'node:assert/strict'
import test from 'node:test'
import { spawnSync } from 'node:child_process'
import { cpSync, existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { tmpdir } from 'node:os'

test('a fresh offline checkout can plan, run twice and read both recordings', context => {
  const cwd = mkdtempSync(join(tmpdir(), 'snufflepig-test-'))
  context.after(() => rmSync(cwd, { recursive: true, force: true }))
  for (const entry of ['src', 'snuffle.mjs', 'examples/pear.mjs', 'examples/adapters', 'examples/plans']) {
    cpSync(new URL('../' + entry, import.meta.url), join(cwd, entry), { recursive: true })
  }
  function command(action, name, expectedStatus = 0) {
    const result = spawnSync(process.execPath, ['snuffle.mjs', action, name, '--json'], { cwd, encoding: 'utf8' })
    assert.equal(result.status, expectedStatus, result.stderr || result.stdout)
    return JSON.parse(result.stdout)
  }
  assert.equal(command('describe', 'all')[0].product, 'pear')
  assert.equal(command('plan', 'pear').length, 2)
  assert.equal(command('run', 'unknown', 2).status, 'invalid')
  assert.equal(existsSync(join(cwd, 'examples/runs')), false)
  const first = command('run', 'pear')
  const second = command('run', 'all')
  assert.notEqual(first.runFolder, second.runFolder)
  const summary = command('brief', first.runFolder)
  assert.deepEqual(summary[0].cases.map(row => row.checks[0].observed.hugs), [1, 2])
  assert.deepEqual(command('inspect', second.runFolder), command('inspect', first.runFolder))
  const index = join(cwd, first.runFolder, 'run.json')
  writeFileSync(index, JSON.stringify({ format: 1, ids: ['..'] }))
  assert.equal(command('inspect', first.runFolder, 2).status, 'invalid')
  const plan = join(cwd, 'examples/plans/pear.json')
  const bad = JSON.parse(readFileSync(plan))
  bad.cases[1].dipKPa = -1
  writeFileSync(plan, JSON.stringify(bad))
  assert.equal(command('plan', 'pear', 2).status, 'invalid')
})
