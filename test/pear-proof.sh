#!/bin/sh
set -eu
node --input-type=module <<'NODE'
import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { writeFileSync } from 'node:fs'
import { join } from 'node:path'

function cli(command, target) {
  const output = execFileSync(process.execPath, ['snuffle.mjs', command, target, '--json'], { encoding: 'utf8' })
  return JSON.parse(output)
}

const { runFolder } = cli('run', 'pear')
const observations = cli('inspect', runFolder).map(({ attempt, trace, result }) => ({
  dipKPa: attempt.setup.parameters.dipKPa,
  hugTimesMs: trace.filter(event => event.kind === 'command' && event.data.command === 'hug').map(event => event.atMs),
  status: result.status,
  questions: result.questions.length
}))
assert.deepEqual(observations, [
  { dipKPa: 0.8, hugTimesMs: [0], status: 'pass', questions: 0 },
  { dipKPa: 0.7, hugTimesMs: [0, 4520], status: 'pass', questions: 1 }
])

const output = observations.map(row => JSON.stringify(row)).join('\n')
const evidence = process.env.KIT_EVIDENCE_DIR
if (evidence) {
  writeFileSync(join(evidence, 'journey.txt'), [
    'claim=The public pear example reveals a second hug during a single squeeze.',
    'action=Run node snuffle.mjs run pear and inspect the saved command times for both simulated pressure dips.',
    'observed=Both duration checks passed. Only the 0.7 kPa case produced a second hug at 4520 ms and an open question.'
  ].join('\n') + '\n')
  writeFileSync(join(evidence, 'observations.txt'), output + '\n')
}
console.log(output)
NODE
