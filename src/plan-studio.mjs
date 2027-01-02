import { basename, join } from 'node:path'
import { loadRun } from './cli.mjs'
import { requireValue } from './recording.mjs'
import { renderReport } from './report.mjs'
import { createStudioServer, historyPage, runHistory } from './studio.mjs'

export function createPlanStudio(directory, job, runJobs) {
  const view = job.adapter.studio
  requireValue(view?.paid === false && view.configuration && view.describe, 'This plan needs an offline studio description.')
  const { product, configuration, describe } = view
  const scenarios = job.attempts.map(attempt => ({ ...describe(attempt), id: attempt.id }))
  const runs = join(directory, 'runs')
  return createStudioServer({
    catalog: () => ({ product, configuration, scenarios, paid: false }),
    preview: selection => ({ summary: selection.length + ' selected · Runs locally at no charge.' }),
    cancellable: true,
    async execute({ selection }, controls) {
      const attempts = job.attempts.filter(attempt => selection.includes(attempt.id))
        .map(attempt => ({ ...attempt, setup: { ...attempt.setup, configuration } }))
      const result = await runJobs(directory, [{ ...job, attempts }], controls)
      return '/#' + basename(result.runFolder)
    },
    review(request, response) {
      const unavailable = []
      const history = runHistory(runs, unavailable)
      const read = id => loadRun(join(runs, id))
      const report = history.find(run => request.url === '/run/' + run.id + '/report')
      if (report) {
        const html = renderReport(read(report.id))
        response.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' })
        return response.end(html)
      }
      if (request.url !== '/') return response.writeHead(404).end()
      const groups = []
      for (const run of history) {
        try {
          const records = read(run.id)
          const items = records.flatMap(({ attempt, result }, index) => {
            if (attempt.product !== job.adapter.description.product || attempt.scenario.id !== job.adapter.description.scenario) return []
            return [{
              scenario: attempt.id, label: describe(attempt).label, subtitle: attempt.setup.id, outcome: result.status, status: result.status,
              note: result.questions?.length ? 'Open question' : '', revision: attempt.build?.revision,
              dirty: attempt.build?.trackedChanges, href: '/run/' + run.id + '/report#case-' + index
            }]
          })
          const snapshot = records.find(({ attempt }) => attempt.product === job.adapter.description.product &&
            attempt.scenario.id === job.adapter.description.scenario)?.attempt.setup.configuration
          if (snapshot) requireValue(Array.isArray(snapshot.steps) && snapshot.steps.every(step => step?.label), 'Invalid configuration')
          if (items.length) groups.push({ ...run, items, configuration: snapshot })
        } catch {
          unavailable.push(run.id)
        }
      }
      const body = historyPage({ product, studio: true, groups, unavailable })
      response.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' })
      response.end(body)
    }
  })
}
