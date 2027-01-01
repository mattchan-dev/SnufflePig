#!/bin/sh
set -eu
node --input-type=module <<'NODE'
import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { copyFileSync, readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'

const transcript = []
function cli(command, target) {
  const args = ['snuffle.mjs', command, target, '--json']
  const output = execFileSync(process.execPath, args, { encoding: 'utf8' })
  transcript.push('node ' + args.join(' '), output.trim())
  return JSON.parse(output)
}

const { runFolder } = cli('run', 'pear')
const [{ cases }] = cli('brief', runFolder)
const attempts = cli('inspect', runFolder)
const reportPath = join(runFolder, 'report.html')
const report = readFileSync(reportPath, 'utf8')
assert.match(report, /2 of 2 cases passed/)
assert.match(report, /1 open question/)
assert.deepEqual(cases.map(row => row.id), ['pear-001', 'pear-002'])
assert.deepEqual(attempts.map(row => row.attempt.id), cases.map(row => row.id))

const observations = [reportPath]
for (const [index, { attempt, trace, result }] of attempts.entries()) {
  const dipKPa = index === 0 ? 0.8 : 0.7
  const commands = [[0, 'hug'], [4000, 'rest']]
  if (index === 1) commands.push([4520, 'hug'], [6000, 'rest'])
  const readings = trace.filter(event => event.kind === 'pressure').map(event => [event.atMs, event.data.kPa])
  const contact = trace.filter(event => event.kind === 'contact').map(event => [event.atMs, event.data.held])
  assert.deepEqual(contact, [[0, true], [6000, false]])
  assert.deepEqual(readings, [[0, 3], [4500, dipKPa], [4520, 3], [6000, 0]])
  assert.deepEqual(trace.filter(event => event.kind === 'command').map(event => [event.atMs, event.data.command]), commands)
  assert.deepEqual(cases[index].checks[0].observed, { firstHugMs: 4000, hugs: index + 1 })
  assert.equal(result.status, 'pass')
  assert.equal(result.questions.length, index)
  assert.ok(report.includes('href="#case-' + index + '">' + attempt.id + '</a>'))
  assert.ok(report.includes('id="case-' + index + '"'))
  observations.push(JSON.stringify({ id: attempt.id, contact, readings, commands, status: result.status, questions: result.questions.length }))
}

const evidence = process.env.KIT_EVIDENCE_DIR
if (evidence) {
  const build = attempts[0].attempt.build
  const trees = build.revision ? execFileSync('git', ['ls-tree', 'HEAD', 'src', 'examples', 'test', 'snuffle.mjs'], { encoding: 'utf8' }) : ''
  writeFileSync(join(evidence, 'journey.txt'), [
    'claim=The public walkthrough reveals a second hug during one squeeze.',
    'action=Run node snuffle.mjs run pear --json, then brief and inspect with --json on the same runFolder. Check both case links in report.html.',
    'observed=Pressure first differed at 4500 ms. Only pear-002 requested another hug at 4520 ms. Both duration checks passed.'
  ].join('\n') + '\n')
  writeFileSync(join(evidence, 'observations.txt'), [
    'Git checkout used for the CLI example (the Runner tests a candidate commit, which can differ from the PR head): ' + JSON.stringify(build),
    'Compare these Git objects for the Studio code, examples and proofs across checkouts.',
    trees,
    ...observations,
    'The guide images and animation use synthetic inputs. The proof uses the public pear and no paid providers.',
    ...transcript
  ].join('\n') + '\n')
  for (const file of ['report.png', 'pear.png', 'replay.png', 'calls.png', 'checks.png', 'timeline.png',
    'presszero-replay.png', 'presszero-replay.gif']) {
    copyFileSync('docs/images/demos/' + file, join(evidence, 'guide-' + file))
  }
}
console.log(observations.join('\n'))
NODE
node test/studio-proof.mjs
