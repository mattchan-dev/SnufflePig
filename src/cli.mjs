import { lstatSync, existsSync, mkdirSync, mkdtempSync, readdirSync, renameSync, writeFileSync } from 'node:fs'
import { basename, join, relative, resolve, sep } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { setImmediate } from 'node:timers/promises'
import { renderReport } from './report.mjs'
import { inspect, readJson, requireValue, revision, validate } from './recording.mjs'

const validName = /^[a-z0-9-]+$/

function prepare(name, plan, adapter, root) {
  requireValue(validName.test(name), 'Invalid plan name')
  const spec = adapter.description
  const { product, scenario, setup, cases } = plan
  requireValue(Object.keys(plan).length === 4 && product === spec.product &&
    scenario === spec.scenario && setup === spec.setup, 'Unexpected plan for ' + name)
  requireValue(Array.isArray(cases) && cases.length && cases.length <= spec.maxCases, 'Invalid case count')
  const attempts = cases.map((values, index) => {
    const inputs = adapter.resolveCase(values)
    return {
      format: 1, id: name + '-' + String(index + 1).padStart(3, '0'), product,
      scope: inputs.scope ?? spec.scope,
      scenario: { id: scenario, ...inputs.scenario },
      setup: { id: setup, ...inputs.setup },
      checks: inputs.checks ?? spec.checks, outsideScope: spec.outsideScope, adapterVersion: 1
    }
  })
  return { root, adapter, attempts }
}

export function runPlan({ directory, root, name, plan, adapter }) {
  return runJobs(resolve(directory), [prepare(name, plan, adapter, resolve(root))])
}

function writeJson(file, value) {
  writeFileSync(file, JSON.stringify(value, null, 2) + '\n', { flag: 'wx' })
}

function publish(folder, attempt, trace, result) {
  validate(attempt, trace, result)
  const staging = join(folder, '.' + attempt.id)
  mkdirSync(staging)
  writeJson(join(staging, 'attempt.json'), attempt)
  writeFileSync(join(staging, 'trace.jsonl'), trace.map(row => JSON.stringify(row)).join('\n') + '\n')
  writeJson(join(staging, 'result.json'), result)
  renameSync(staging, join(folder, attempt.id))
}

export function requireFiles(folder, files = []) {
  requireValue(lstatSync(folder).isDirectory() && files.every(file => lstatSync(join(folder, file)).isFile()),
    'Expected a recording folder with regular files.')
}

export function loadRun(folder) {
  requireFiles(folder, ['run.json'])
  const index = readJson(join(folder, 'run.json'))
  requireValue(index.format === 1 && Array.isArray(index.ids) && index.ids.length &&
    new Set(index.ids).size === index.ids.length, 'Invalid run index')
  return index.ids.map(id => {
    requireValue(typeof id === 'string' && validName.test(id), 'Bad attempt ID')
    requireFiles(join(folder, id), ['attempt.json', 'trace.jsonl', 'result.json'])
    const entry = inspect(join(folder, id))
    requireValue(entry.attempt.id === id, 'Attempt ID does not match folder')
    return entry
  })
}

function brief(entries) {
  const groups = new Map()
  for (const { attempt, result } of entries) {
    const { id, product, scope, scenario, setup, build, outsideScope } = attempt
    const key = JSON.stringify([product, scope, scenario.id, setup.id, build, outsideScope])
    if (!groups.has(key)) {
      groups.set(key, { product, scope, scenario: scenario.id, setup: setup.id, build, outsideScope, cases: [] })
    }
    groups.get(key).cases.push({
      id, inputs: scenario.parameters, settings: setup.parameters, assumptions: setup.assumptions,
      checks: result.checks, questions: result.questions ?? []
    })
  }
  return [...groups.values()]
}

async function runJobs(directory, jobs, { signal, progress } = {}) {
  for (const { adapter, root } of jobs) {
    const { entry, rootVariable } = adapter.description
    if (entry) requireValue(existsSync(join(root, entry)), 'Set ' + rootVariable + ' to the required checkout')
    await adapter.preflight?.(root)
  }
  const runs = join(directory, 'runs')
  mkdirSync(runs, { recursive: true })
  const runFolder = mkdtempSync(join(runs, new Date().toISOString().replaceAll(':', '-') + '-'))
  const ids = []
  for (const { root, adapter, attempts } of jobs) {
    for (const request of attempts) {
      if (signal && ids.length) await setImmediate()
      if (signal?.aborted) break
      progress?.(request.id)
      let recording
      try {
        recording = await adapter.run(root, structuredClone(request), { runFolder, signal })
      } catch (error) {
        if (!signal?.aborted) throw error
        break
      }
      const { trace, result, build, observations, source } = recording
      publish(runFolder, { ...request, build: build ?? revision(root), observations, source }, trace, result)
      ids.push(request.id)
      progress?.(request.id, true)
    }
  }
  if (!ids.length) signal?.throwIfAborted()
  writeJson(join(runFolder, 'run.json'), { format: 1, ids })
  const entries = loadRun(runFolder)
  writeFileSync(join(runFolder, 'report.html'), renderReport(entries), { flag: 'wx' })
  const results = entries.map(({ attempt, result }) => ({ id: attempt.id, ...result }))
  return { runFolder: relative(process.cwd(), runFolder), results }
}

export async function runCLI(defaultProject) {
  const args = process.argv.slice(2)
  const json = args.includes('--json')
  const print = value => console.log(JSON.stringify(value, null, json ? 0 : 2))
  const usage = 'node ' + basename(process.argv[1]) +
    ' [--project DIRECTORY] studio|describe|plan|run NAME|all [--json]\n' +
    'node ' + basename(process.argv[1]) + ' brief|inspect RUN_FOLDER [--json] or report RUN_FOLDER'
  try {
    const positionals = args.filter(value => value !== '--json')
    let project = defaultProject
    if (positionals[0] === '--project') {
      const directory = positionals[1]
      requireValue(directory && !directory.startsWith('--'), usage)
      project = pathToFileURL(resolve(directory) + sep)
      positionals.splice(0, 2)
    }
    const [command, target, ...extra] = positionals
    if (command === '--help' || !args.length) return console.log(usage)
    requireValue(target && !extra.length, usage)
    if (command === 'report') {
      requireValue(!json, usage)
      return console.log(renderReport(loadRun(resolve(target))))
    }
    if (command === 'brief' || command === 'inspect') {
      const entries = loadRun(resolve(target))
      return print(command === 'brief' ? brief(entries) : entries)
    }
    requireValue(['describe', 'plan', 'run', 'studio'].includes(command), usage)
    const directory = fileURLToPath(project)
    const plans = join(directory, 'plans')
    const jobs = []
    for (const file of readdirSync(plans).sort()) {
      if (!file.endsWith('.json')) continue
      const name = basename(file, '.json')
      const plan = readJson(join(plans, file))
      if (target === 'all' || target === name || target === plan.product) {
        requireValue(validName.test(name), 'Invalid plan name')
        const adapter = await import(new URL('adapters/' + name + '.mjs', project))
        const spec = adapter.description
        const root = spec.repository
          ? resolve(process.env[spec.rootVariable] || join(directory, '..', '..', spec.repository))
          : resolve(directory, '..')
        jobs.push(prepare(name, plan, adapter, root))
      }
    }
    requireValue(jobs.length, 'Unknown test plan. Try describe all.')
    if (command === 'studio') {
      requireValue(!json && jobs.length === 1, 'Choose one plan to open in the studio.')
      const { createPlanStudio } = await import('./plan-studio.mjs')
      const server = createPlanStudio(directory, jobs[0], runJobs)
      return server.listen(0, '127.0.0.1', () => console.log('http://127.0.0.1:' + server.address().port + '/new'))
    }
    if (command === 'describe') return print(jobs.map(job => job.adapter.description))
    if (command === 'plan') return print(jobs.flatMap(job => job.attempts))
    const run = await runJobs(directory, jobs)
    if (json) print(run)
    else {
      console.log('Report · ' + join(run.runFolder, 'report.html'))
      for (const result of run.results) {
        console.log(result.id, result.status, ...result.checks.map(check => JSON.stringify(check.observed)))
        for (const { question } of result.questions ?? []) console.log('Open question · ' + question)
      }
    }
    const statuses = run.results.map(result => result.status)
    if (statuses.includes('invalid') || statuses.includes('inconclusive')) process.exitCode = 2
    else if (statuses.includes('fail')) process.exitCode = 1
  } catch (error) {
    if (json) print({ status: 'invalid', error: error.message })
    else console.error(error.message)
    process.exitCode = 2
  }
}
