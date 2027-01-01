import assert from 'node:assert/strict'
import test from 'node:test'
import { createPear } from '../examples/pear.mjs'
import { resolveCase, run } from '../examples/adapters/pear.mjs'
import { recorder, validate } from '../src/recording.mjs'

test('the toy holds for four seconds and only rearms below the release threshold', () => {
  const update = createPear()
  assert.equal(update(0, 3), 'hug')
  assert.equal(update(3980, 3), 'hug')
  assert.equal(update(4000, 3), 'rest')
  assert.equal(update(4500, 0.8), 'rest')
  assert.equal(update(4520, 3), 'rest')
  assert.equal(update(4540, 0.7), 'rest')
  assert.equal(update(4560, 3), 'hug')
  assert.equal(update(4580, 0), 'rest')
})

test('the adapter rejects invalid readings and unknown settings', () => {
  for (const bad of [-1, 4, '0.7', null, NaN]) assert.throws(() => resolveCase({ dipKPa: bad }))
  assert.throws(() => resolveCase({ dipKPa: 0, extra: true }))
  for (const dipKPa of [0, 3]) assert.equal(resolveCase({ dipKPa }).setup.parameters.dipKPa, dipKPa)
})

test('the recorder preserves command timing without running the toy', () => {
  const { event, trace } = recorder()
  assert.equal(event(260, 'stub', 'command', { command: 'hug' }), 1)
  assert.deepEqual(trace, [{ seq: 1, atMs: 260, source: 'stub', kind: 'command', data: { command: 'hug' } }])
})

test('repeats stay an open question even when the first hug passes', () => {
  const baseline = run(null, resolveCase({ dipKPa: 0.8 }))
  const changed = run(null, resolveCase({ dipKPa: 0.7 }))
  const contacts = example => example.trace.filter(row => row.kind === 'contact').map(row => row.atMs)
  for (const example of [baseline, changed]) {
    assert.deepEqual(contacts(example), [0, 6000])
    assert.equal(example.result.status, 'pass')
    assert.equal(example.result.checks[0].observed.firstHugMs, 4000)
  }
  assert.equal(baseline.result.questions.length, 0)
  assert.equal(changed.result.questions.length, 1)
  assert.deepEqual(changed.trace.filter(row => row.data.command === 'hug').map(row => row.atMs), [0, 4520])
})

test('a damaged recording cannot support a passing claim', () => {
  const attempt = { format: 1, id: 'id', product: 'pear', scenario: { id: 'hold' },
    setup: { id: 'direct' }, checks: ['first-hug-duration'], scope: ['hug-decision'] }
  const original = run(null, resolveCase({ dipKPa: 0.7 }))
  validate(attempt, original.trace, original.result)
  for (const corrupt of [
    data => { data.trace[1].seq = 9 },
    data => { data.trace[4].atMs = 1 },
    data => { data.result.checks[0].evidence = [1000] },
    data => { data.result.questions[0].evidence = [] },
    data => { data.result.executed = ['stub'] },
    data => { data.result.status = 'fail' },
    data => { data.result.checks[0].status = 'unknown' },
    data => { data.result.checks = [] }
  ]) {
    const copy = structuredClone(original)
    corrupt(copy)
    assert.throws(() => validate(attempt, copy.trace, copy.result))
  }
})
