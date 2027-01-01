import { createPear } from '../pear.mjs'
import { recorder, requireValue } from '../../src/recording.mjs'

export const description = {
  product: 'pear',
  scenario: 'continuous-squeeze',
  setup: 'simulated-pressure',
  scope: ['hug-decision'],
  checks: ['first-hug-duration'],
  outsideScope: ['physical motion', 'sensor accuracy'],
  parameters: { dipKPa: { min: 0, max: 3, unit: 'kPa' } },
  maxCases: 32
}

export function resolveCase(values) {
  const { dipKPa } = values
  const { min, max } = description.parameters.dipKPa
  requireValue(Object.keys(values).length === 1 && Number.isFinite(dipKPa) &&
    dipKPa >= min && dipKPa <= max, 'Expected just dipKPa, from 0 to 3 kPa.')
  return {
    scenario: { parameters: { holdMs: 6000 } },
    setup: {
      clock: 'virtual',
      parameters: { stepMs: 20, pressureKPa: 3, dipAtMs: 4500, dipKPa },
      assumptions: ['One pressure reading changes while the hands keep holding.']
    }
  }
}

export function run(_root, request) {
  const { holdMs } = request.scenario.parameters
  const { stepMs, pressureKPa, dipAtMs, dipKPa } = request.setup.parameters
  const update = createPear()
  const { trace, event } = recorder()
  let previousPressure
  let previousCommand
  for (let timeMs = 0; timeMs <= holdMs; timeMs += stepMs) {
    const held = timeMs < holdMs
    if (timeMs === 0 || !held) event(timeMs, 'user', 'contact', { held })
    const reading = !held ? 0 : timeMs === dipAtMs ? dipKPa : pressureKPa
    if (reading !== previousPressure) event(timeMs, 'adapter', 'pressure', { kPa: reading })
    const command = update(timeMs, reading)
    if (command !== previousCommand) event(timeMs, 'pear', 'command', { command })
    previousPressure = reading
    previousCommand = command
  }

  const hugs = trace.filter(row => row.data.command === 'hug')
  const rest = trace.find(row => row.data.command === 'rest' && row.atMs > hugs[0]?.atMs)
  const firstHugMs = rest ? rest.atMs - hugs[0].atMs : null
  const expected = { maxFirstHugMs: 4000 }
  const observed = { firstHugMs, hugs: hugs.length }
  const status = firstHugMs !== null && firstHugMs <= expected.maxFirstHugMs ? 'pass' : 'fail'
  const evidence = trace.map(row => row.seq)
  const check = { id: description.checks[0], evaluates: description.scope, expected, observed, status, evidence }
  const questions = hugs.length > 1 ? [{
    question: 'Should the toy wait for a real release before hugging again?', evidence
  }] : []
  return {
    trace, result: { status, checks: [check], questions, executed: description.scope },
    source: 'examples/pear.mjs', observations: ['contact', 'pressure', 'command']
  }
}

export const studio = {
  product: 'CrochetBot', paid: false,
  configuration: {
    title: 'Continuous squeeze',
    steps: [
      { label: 'Pressure sensor', detail: 'One sample changes during a six-second hold', type: 'Simulated', simulated: true },
      { label: 'Hug decision', detail: 'Local JavaScript pear example', type: 'Model' },
      { label: 'Hug and rest commands', detail: 'Count hugs on a virtual clock. A second hug raises a question.', type: 'Observed' }
    ],
    scope: 'First hug lasts at most four seconds',
    excludes: 'Physical motion, sensor accuracy and hardware'
  },
  describe({ setup }) {
    return { label: 'Pressure dip to ' + setup.parameters.dipKPa + ' kPa', detail: 'Six-second hold · 20 ms samples' }
  }
}
