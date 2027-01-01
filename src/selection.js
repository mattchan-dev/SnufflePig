const find = selector => document.querySelector(selector)
const choices = [...document.querySelectorAll('.choices input')]
const selected = () => choices.filter(input => input.checked)
const visible = () => choices.filter(input => !input.disabled && !input.parentElement.hidden)
const all = find('#all')
const set = find('#group')
const filter = find('#filter')
const review = find('#review')
const dialog = find('dialog')
const start = find('#start')
const consent = find('#approval input')
let pending
let busy = false

function refresh() {
  const query = filter.value.trim().toLowerCase()
  for (const input of choices) {
    const row = input.parentElement
    row.hidden = Boolean(set?.value && set.value !== row.dataset.group) ||
      !(row.textContent + ' ' + input.value + ' ' + row.dataset.group).toLowerCase().includes(query)
  }
  const shown = visible()
  const marked = shown.filter(input => input.checked).length
  const count = selected().length
  all.disabled = !shown.length
  all.checked = shown.length > 0 && marked === shown.length
  all.indeterminate = marked > 0 && marked < shown.length
  find('.bulk span').textContent = 'Select all (' + shown.length + ')'
  find('#empty').hidden = choices.some(input => !input.parentElement.hidden)
  find('#clear').disabled = !count
  find('#count').textContent = count + ' selected'
  find('#summary').textContent = count ? count + (count === 1 ? ' scenario' : ' scenarios') : 'Choose one or more scenarios'
  review.disabled = busy || !count
}

async function post(route, data) {
  const response = await fetch(route, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data) })
  const result = await response.json()
  if (!response.ok) throw new Error(result.error)
  return result
}

all.onchange = () => {
  for (const input of visible()) input.checked = all.checked
  refresh()
}
find('#clear').onclick = () => {
  for (const input of choices) input.checked = false
  refresh()
}
for (const input of choices) input.onchange = refresh
filter.oninput = refresh
if (set) set.onchange = refresh
find('#cancel').onclick = () => dialog.close()
consent.onchange = () => { start.disabled = !consent.checked }

review.onclick = async () => {
  const selection = selected().map(item => item.value)
  find('#status').textContent = ''
  busy = true
  refresh()
  try {
    pending = await post('/preview', { selection, version: review.dataset.version })
    if (JSON.stringify(selection) !== JSON.stringify(selected().map(item => item.value))) throw new Error('Selection changed. Review again.')
    find('#selected').replaceChildren(...selected().map(input => {
      const row = document.createElement('li')
      row.textContent = input.nextElementSibling.firstChild.textContent
      return row
    }))
    find('#estimate').textContent = pending.summary
    find('#approval').hidden = !pending.paid
    consent.checked = false
    start.disabled = pending.paid || Boolean(pending.blocked)
    consent.disabled = Boolean(pending.blocked)
    start.textContent = pending.paid ? 'Start paid run' : 'Start run'
    find('#warning').textContent = pending.blocked || ''
    dialog.showModal()
  } catch (error) {
    find('#status').textContent = error.message
  } finally {
    busy = false
    refresh()
  }
}

start.onclick = async () => {
  start.disabled = true
  busy = true
  const approval = consent.checked
  dialog.close()
  refresh()
  find('#status').textContent = 'Running the selected scenarios…'
  try {
    const result = await post('/start', { ticket: pending.ticket, approval })
    await watch(result)
  } catch (error) {
    find('#status').textContent = error.message
    busy = false
    refresh()
  }
}
if (location.hash) {
  try {
    const previous = new Set(JSON.parse(decodeURIComponent(location.hash.slice(1))))
    for (const input of choices) input.checked = !input.disabled && previous.has(input.value)
    find('#status').textContent = 'Review the current setup before rerunning. Only available scenarios are selected.'
  } catch {
    find('#status').textContent = 'Cannot load the previous selection.'
  }
}
refresh()

async function watch(batch) {
  busy = true
  refresh()
  let state = batch
  while (state.phase === 'running') {
    find('#status').textContent = 'Running ' + state.count + (state.count === 1 ? ' scenario…' : ' scenarios…')
    await new Promise(resolve => setTimeout(resolve, 750))
    state = await (await fetch('/status')).json()
    if (state.id !== batch.id) throw new Error('Run changed. Check history.')
  }
  if (state.phase !== 'complete') throw new Error('Run stopped. Check history for completed scenarios before trying again.')
  location.assign(state.location)
}
fetch('/status').then(response => response.json()).then(state => {
  if (state.phase === 'running' && !busy) return watch(state)
}).catch(() => {
  find('#status').textContent = 'Check history for the last batch.'
  busy = false
  refresh()
})
