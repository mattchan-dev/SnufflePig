const find = selector => document.querySelector(selector)
const queue = find('#queue')
const link = find('#live')
const dialog = find('#stop')
const error = find('#queue-error')
let revision = 0
let rendered
let target

function elapsed(started) {
  const seconds = Math.max(0, Math.floor((Date.now() - started) / 1000))
  return Math.floor(seconds / 60) + ':' + String(seconds % 60).padStart(2, '0')
}

function describe(job) {
  if (job.phase === 'stopping') return 'Stopping…'
  if (job.completed === job.count) return 'Saving results…'
  if (job.current == null) return 'Running · ' + job.labels.join(', ')
  return 'Running ' + (job.completed + 1) + ' of ' + job.count + ' · ' + job.labels[job.current]
}

function showJob(job, position) {
  const row = document.createElement('article')
  row.className = 'batch ' + job.phase
  row.innerHTML = '<div><strong></strong><small></small></div>'
  row.querySelector('strong').textContent = position ? 'Queued #' + position + ' · ' + job.labels.join(', ') : describe(job)
  const info = row.querySelector('small')
  if (position) info.textContent = job.count + (job.count === 1 ? ' scenario' : ' scenarios') + ' · Starts automatically'
  else {
    info.append(job.completed + ' of ' + job.count + ' finished · ')
    const timer = document.createElement('span')
    timer.id = 'elapsed'
    info.append(timer)
    const bar = document.createElement('progress')
    bar.max = job.count
    bar.value = job.completed
    bar.setAttribute('aria-label', 'Scenarios finished')
    info.after(bar)
  }
  if (job.cancellable) {
    const button = document.createElement('button')
    button.textContent = position ? 'Remove' : 'Cancel batch'
    button.onclick = () => {
      target = job
      find('#stop h2').textContent = position ? 'Remove from queue?' : 'Cancel this batch?'
      find('#stop p').textContent = job.labels.join(', ') + '. ' + (position ?
        'This batch will not run.' : 'Request a stop and skip the remaining scenarios in this batch. The current scenario may finish first. Saved results and any charges so far remain.')
      find('#confirm-stop').textContent = position ? 'Remove from queue' : 'Cancel batch'
      dialog.showModal()
    }
    row.append(button)
  }
  return row
}

function draw({ jobs, notices }) {
  const signature = JSON.stringify([jobs, notices])
  if (signature !== rendered) {
    const rows = jobs.map(showJob)
    for (const notice of notices) {
      const line = document.createElement('p')
      line.textContent = (notice.phase === 'failed' ? 'Could not finish' : 'Cancelled') + ' · ' + notice.labels.join(', ')
      rows.push(line)
    }
    queue.hidden = !rows.length
    queue.replaceChildren(...rows)
    rendered = signature
  }
  if (jobs.length) find('#elapsed').textContent = elapsed(jobs[0].started) + ' elapsed'
}

async function update() {
  const state = await (await fetch('/status')).json()
  const active = state.jobs[0]
  if (error?.textContent.startsWith('Cannot refresh')) error.hidden = true
  if (link) {
    link.hidden = !active
    if (active) link.textContent = describe(active) + ' · ' + (state.jobs.length - 1) + ' queued · View runs →'
    return
  }
  draw(state)
  if (revision !== state.revision && state.revision) {
    const response = await fetch('/')
    if (!response.ok) throw new Error()
    const expanded = [...document.querySelectorAll('.snapshot[open]')].map(item => item.closest('.group').id)
    const page = new DOMParser().parseFromString(await response.text(), 'text/html')
    find('#unavailable').replaceWith(page.querySelector('#unavailable'))
    find('.list').replaceWith(page.querySelector('.list'))
    for (const id of expanded) document.getElementById(id)?.querySelector('.snapshot')?.setAttribute('open', '')
    find('#outcome').replaceChildren(...page.querySelector('#outcome').children)
    document.dispatchEvent(new Event('results'))
  }
  revision = state.revision
}

if (queue) {
  find('#keep').onclick = () => dialog.close()
  find('#confirm-stop').onclick = async () => {
    dialog.close()
    try {
      const response = await fetch('/cancel', { method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id: target.id, phase: target.phase }) })
      if (!response.ok) throw new Error()
      error.hidden = true
    } catch {
      error.hidden = false
      error.textContent = 'Could not confirm cancellation. Check the current batch before trying again.'
    }
  }
}

async function poll() {
  try {
    await update()
  } catch {
    const message = error || link
    message.hidden = false
    message.textContent = 'Cannot refresh the queue. Check that Studio is running.'
  }
  setTimeout(poll, 1000)
}
poll()
