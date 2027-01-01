import { spawnSync } from 'node:child_process'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'

export function requireValue(condition, message) {
  if (!condition) throw new Error(message)
}

export function readJson(file) {
  return JSON.parse(readFileSync(file, 'utf8'))
}

export function readLines(file) {
  return readFileSync(file, 'utf8').trim().split('\n').map(line => JSON.parse(line))
}

export function revision(root) {
  const git = args => spawnSync('git', ['-C', root, ...args], { encoding: 'utf8', timeout: 5000 })
  const head = git(['rev-parse', '--short=12', 'HEAD'])
  const changes = git(['status', '--porcelain', '--untracked-files=no'])
  return {
    revision: head.status === 0 ? head.stdout.trim() : null,
    trackedChanges: changes.status === 0 ? Boolean(changes.stdout) : null
  }
}

export function recorder() {
  const trace = []
  function event(atMs, source, kind, data) {
    const seq = trace.length + 1
    trace.push({ seq, atMs, source, kind, data })
    return seq
  }
  return { trace, event }
}

function nonemptyStrings(list) {
  return Array.isArray(list) && list.length > 0 && list.every(value => typeof value === 'string' && value.trim())
}

function validReferences(numbers, traceLength) {
  return Array.isArray(numbers) && numbers.length > 0 &&
    numbers.every(number => Number.isSafeInteger(number) && number > 0 && number <= traceLength)
}

export function validate(attempt, trace, result) {
  requireValue(attempt.format === 1 && nonemptyStrings([attempt.id, attempt.product,
    attempt.scenario?.id, attempt.setup?.id]), 'Missing attempt identity')
  requireValue(Array.isArray(trace) && trace.length > 0, 'Empty recording')
  let lastTime = 0
  for (const [index, row] of trace.entries()) {
    requireValue(row.seq === index + 1 && Number.isSafeInteger(row.atMs) && row.atMs >= lastTime &&
      nonemptyStrings([row.source, row.kind]), 'Invalid event sequence')
    lastTime = row.atMs
  }
  requireValue(nonemptyStrings(attempt.checks) && new Set(attempt.checks).size === attempt.checks.length &&
    Array.isArray(result.checks) && result.checks.length === attempt.checks.length, 'Missing or duplicate check')
  requireValue(nonemptyStrings(attempt.scope) && nonemptyStrings(result.executed), 'Missing coverage')
  const outcomes = ['invalid', 'fail', 'inconclusive', 'pass']
  for (const id of attempt.checks) {
    const check = result.checks.find(item => item.id === id)
    requireValue(check && outcomes.includes(check.status), 'Missing verdict for ' + id)
    requireValue(validReferences(check.evidence, trace.length), 'Broken evidence link')
    requireValue(nonemptyStrings(check.evaluates) &&
      check.evaluates.every(item => attempt.scope.includes(item) && result.executed.includes(item)),
    'Unsupported coverage')
  }
  requireValue(result.questions === undefined || Array.isArray(result.questions), 'Invalid questions')
  for (const question of result.questions ?? []) {
    requireValue(typeof question.question === 'string' && question.question.trim() &&
      validReferences(question.evidence, trace.length), 'Broken question link')
  }
  const overall = outcomes.find(status => result.checks.some(check => check.status === status))
  requireValue(result.status === overall, 'Outcome disagrees with checks')
}

export function inspect(folder) {
  const attempt = readJson(join(folder, 'attempt.json'))
  const trace = readLines(join(folder, 'trace.jsonl'))
  const result = readJson(join(folder, 'result.json'))
  validate(attempt, trace, result)
  return { attempt, trace, result }
}
