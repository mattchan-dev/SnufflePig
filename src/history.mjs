import { readdirSync, lstatSync } from 'node:fs'
import { join } from 'node:path'
import { configurationView, escapeText, page } from './view.mjs'

export function runHistory(folder, unavailable = []) {
  try {
    const runs = []
    for (const item of readdirSync(folder, { withFileTypes: true })) {
      if (!item.isDirectory() || !/^[\w][\w.-]*$/.test(item.name)) continue
      try {
        const root = join(folder, item.name)
        if (!lstatSync(join(root, 'run.json'), { throwIfNoEntry: false })?.isFile()) continue
        const stat = lstatSync(root)
        runs.push({ id: item.name, started: stat.birthtimeMs || stat.mtimeMs })
      } catch {
        unavailable.push(item.name)
      }
    }
    return runs.sort((left, right) => right.started - left.started)
  } catch (error) {
    if (error.code !== 'ENOENT') unavailable.push('SnufflePig')
    return []
  }
}

export function reviewVersion({ revision, dirty }) {
  return revision ? revision.slice(0, 12) + (dirty ? ' + edits' : '') : 'Version unknown'
}

function entryRow(run, item) {
  const date = new Date(run.started)
  const day = date.toLocaleDateString('en-US', { day: 'numeric', month: 'short', year: 'numeric' })
  const time = date.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' })
  const tone = item.status === 'pass' ? 'good' : item.status === 'fail' ? 'miss' : 'other'
  const version = reviewVersion(item)
  const search = [item.revision, item.keywords, item.hint].join(' ')
  return `<li class="entry" data-outcome="${escapeText(item.outcome)}" data-key="${escapeText(search)}">
    <div class="scenario">
      <span class="play" aria-hidden="true"><svg width="18" height="18" viewBox="0 0 20 20" fill="currentColor">
      ${item.video ? '<path d="M6 3.8a1 1 0 0 1 1.5-.85l9 6.2a1 1 0 0 1 0 1.7l-9 6.2A1 1 0 0 1 6 16Z"/>' :
        '<path d="M3 4h14v2H3zm0 5h14v2H3zm0 5h9v2H3z"/>'}</svg></span>
      <div><a class="open" href="${escapeText(item.href)}">${escapeText(item.label)}</a>
      <small>${escapeText(item.subtitle)}</small></div>
    </div>
    <time datetime="${date.toISOString()}">${day}<small>${time}</small></time>
    <div class="version" title="${escapeText(item.revision || 'No commit recorded')}">${escapeText(version)}</div>
    <div class="outcome"><strong class="${tone}">${escapeText(item.outcome)}</strong>
      <small>${escapeText(item.note || '')}${item.report ? ` <a href="${escapeText(item.report)}" title="${escapeText(item.hint || '')}">Report</a>` : ''}</small>
    </div>
    <svg class="arrow" width="18" height="18" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="m7 4 6 6-6 6"/></svg>
  </li>`
}

export function historyPage({ product, groups, unavailable = [], selected, studio, unit = 'case', title = 'Run history', before = '' }) {
  if (studio) title = 'Runs'
  const items = groups.flatMap(run => run.items)
  const outcomes = [...new Set(items.map(item => item.outcome))]
  const rows = groups.map(run => {
    const failed = run.items.filter(item => item.status === 'fail' && item.scenario).map(item => item.scenario)
    const repeat = studio && failed.length ? `<a href="/new#${encodeURIComponent(JSON.stringify(failed))}">Select failed cases (${failed.length})</a>` : ''
    return `<section id="${escapeText(run.id)}" class="group">
    <div class="run-title"><b>${escapeText(run.label || run.id)}</b>${escapeText(run.info || '')} ${repeat}</div>
    ${run.configuration ? `<details class="snapshot"><summary>Recorded configuration</summary>${configurationView(run.configuration)}</details>` : ''}
    <ul>${run.items.map(item => entryRow(run, item)).join('')}</ul></section>`
  }).join('')
  return page({ product, title, studio }, `
    ${selected ? `<a class="back" href="/">← All ${escapeText(unit)}s</a>` : ''}
    <div class="heading"><h1>${escapeText(title)}</h1>${studio ? `<a class="add-run" href="/new">+ New run</a></div>
    <section id="queue" aria-label="Run queue" hidden></section>
    <p id="queue-error" role="alert" hidden></p>
    <dialog id="stop"><h2>Cancel this batch?</h2><p></p><div class="actions">
    <button id="keep">Keep batch</button><button id="confirm-stop">Cancel batch</button></div></dialog>
    <div class="heading saved"><h2>Saved results</h2>` : ''}<span id="count" role="status">${items.length} ${escapeText(unit)}${items.length === 1 ? '' : 's'}</span></div>
    ${before}
    <div id="unavailable">${unavailable.length ? `<details><summary>Could not verify ${unavailable.length} saved ${unavailable.length === 1 ? 'entry' : 'entries'}</summary>${unavailable.map(escapeText).join(', ')}</details>` : ''}</div>
    <div class="filters" role="search">
      <label><svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round">
      <circle cx="10" cy="10" r="7"/><path d="m15 15 6 6"/></svg>
      <input type="search" id="filter" aria-label="Search history" placeholder="Find a scenario, run or version"></label>
      <select id="outcome" aria-label="Result"><option value="">All results</option>${outcomes.map(value => `<option>${escapeText(value)}</option>`).join('')}</select>
      <button id="clear" hidden>Clear filters</button>
    </div>
    <div class="list"><div class="columns" aria-hidden="true"><span>Scenario</span><span>Recorded</span><span>${escapeText(product)} version</span><span>Result</span></div>
    ${rows}<p id="empty" ${items.length ? 'hidden' : ''}>${items.length ? 'No matches. Try a different search or clear the filters.' : 'No runs yet.'}</p>
    </div>
    <script>
      const unit = ${JSON.stringify(unit).replaceAll('<', '\\u003c')}

      function localTimes() {
        for (const time of document.querySelectorAll('time[datetime]')) {
          const date = new Date(time.dateTime)
          const small = time.querySelector('small')
          small.textContent = date.toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit' })
          time.replaceChildren(date.toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' }), small)
        }
      }
      localTimes()
      const search = document.getElementById('filter');
      const outcome = document.getElementById('outcome');
      const clear = document.getElementById('clear');
      let rows = [...document.querySelectorAll('.entry')];
      const rowKeys = () => rows.map(row => (row.dataset.key + ' ' + row.textContent).toLowerCase().replace(/\\s+/g,' '));
      let keys = rowKeys()
      document.addEventListener('results', () => {
        localTimes()
        rows = [...document.querySelectorAll('.entry')]
        keys = rowKeys()
        restore()
      })
      function filter() {
        const query = search.value.trim().toLowerCase();
        const words = query.split(/\\s+/);
        let visible = 0;
        rows.forEach((row, i) => {
          const matches = words.every(word => keys[i].includes(word)) || row.closest('.group').id.toLowerCase().includes(query);
          row.hidden = !!((outcome.value && row.dataset.outcome !== outcome.value) || !matches);
          if (!row.hidden) visible++;
        });
        for (const group of document.querySelectorAll('.group')) group.hidden = !group.querySelector('.entry:not([hidden])')
        clear.hidden = !search.value && !outcome.value;
        document.getElementById('count').textContent = (clear.hidden ? '' : visible + ' of ') + rows.length + ' ' + unit + (rows.length === 1 ? '' : 's');
        document.getElementById('empty').hidden = visible > 0;
        history.replaceState({query: search.value, outcome: outcome.value}, '');
      }
      function restore() {
        search.value = history.state?.query || '';
        outcome.value = history.state?.outcome || '';
        filter();
      }
      search.oninput = outcome.onchange = filter;
      clear.onclick = () => { history.replaceState(null, ''); restore(); search.focus(); };
      window.addEventListener('pageshow', restore);
    </script>`)
}
