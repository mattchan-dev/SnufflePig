import { readFileSync } from 'node:fs'

const styles = readFileSync(new URL('./studio.css', import.meta.url), 'utf8')
const activity = readFileSync(new URL('./activity.js', import.meta.url), 'utf8')
const controls = readFileSync(new URL('./selection.js', import.meta.url), 'utf8')
export const escapeText = value => String(value).replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;')

export function page({ product, title, studio, active }, body) {
  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
  <title>${escapeText(title)} · ${escapeText(product)} · SnufflePig</title><style>${styles}</style></head><body>
  <header><div class="wrap">
    <svg aria-hidden="true" width="34" height="34" viewBox="0 0 40 40" fill="#ffb3c4" stroke="#181620" stroke-width="2" stroke-linejoin="round">
      <path d="M5 17Q1 12 3 4Q10 3 16 9M35 17Q39 12 37 4Q30 3 24 9M4 22C4 3 36 3 36 22Q36 36 20 36Q4 36 4 22Z"/>
      <rect x="10.5" y="20" width="19" height="12" rx="6" fill="#ff849e"/><path d="M16.5 25v2m7-2v2" stroke-width="3" stroke-linecap="round"/>
      <circle cx="13" cy="16" r="1"/><circle cx="27" cy="16" r="1"/>
    </svg>SnufflePig <span>/</span> ${escapeText(product)}
    ${studio ? `<nav><a href="/new" ${active ? 'aria-current="page"' : ''}>New run</a><a href="/" ${active ? '' : 'aria-current="page"'}>Runs</a></nav>` : ''}
  </div></header><main class="wrap">${body}</main>${studio ? `<script type="module">${activity}</script>` : ''}</body></html>`
}

export function configurationView({ title, steps, scope, excludes, notice }) {
  return `<h2>${escapeText(title)}</h2>
  <ol class="graph">${steps.map(({ label, detail, type, simulated }) => `
    <li><div><b>${escapeText(label)}</b><small>${escapeText(detail)}</small></div>
    <span class="tag ${simulated ? 'sim' : ''}">${escapeText(type)}</span></li>`).join('')}</ol>
  <dl><dt>Tests</dt><dd>${escapeText(scope)}</dd><dt>Excludes</dt><dd>${escapeText(excludes)}</dd></dl>
  ${notice ? `<p class="notice">${escapeText(notice)}</p>` : ''}`
}

export function newRun({ product, scenarios, configuration, paid }, version) {
  const groups = [...new Set(scenarios.map(item => item.group).filter(Boolean))]
  return page({ product, title: 'New test run', studio: true, active: true }, `
  <div class="heading"><h1>New test run</h1></div>
  <a href="/" id="live" hidden></a>
  <div class="workspace">
    <section class="panel chooser">
      <div class="heading"><h2>Scenarios</h2><span id="count" role="status"></span></div>
      <div class="filters"><input id="filter" aria-label="Find scenarios" placeholder="Find scenarios" type="search">
        ${groups.length > 1 ? `<select aria-label="Scenario set" id="group"><option value="">All sets</option>${groups.map(group => `<option>${escapeText(group)}</option>`).join('')}</select>` : ''}
      </div>
      <div class="bulk"><label><input type="checkbox" id="all"> <span>Select all</span></label><button id="clear">Clear</button></div>
      <div class="choices">${scenarios.map(item => `
        <label data-group="${escapeText(item.group ?? '')}"><input type="checkbox" value="${escapeText(item.id)}" ${item.disabled ? 'disabled' : ''}>
        <span>${escapeText(item.label)}<small>${escapeText(item.disabled || item.detail)}</small></span></label>`).join('')}
        <p id="empty" hidden>No scenarios match. Try a different search or set.</p>
      </div>
    </section>
    <section class="panel setup"><div class="eyebrow">Configuration</div>${configurationView(configuration)}</section>
  </div>
  <div class="actions"><div><b id="summary"></b><small>${paid ? 'Paid services · Review costs before approving' : 'Local test · No charge'}</small></div>
    <button class="primary" id="review" data-version="${version}" disabled>Review run <span aria-hidden="true">→</span></button></div>
  <p id="status" role="status"></p>
  <dialog aria-labelledby="review-title"><h2 id="review-title">Review run</h2>
    <p>${escapeText(configuration.title)}</p><ul id="selected"></ul><div id="estimate"></div><p id="timing"></p>
    <label id="approval" hidden><input type="checkbox"> I approve paid services for this batch.</label>
    <p id="warning" role="alert"></p><div class="actions"><button id="cancel">Back</button>
    <button class="primary" id="start">Start run</button></div>
  </dialog><script>${controls}</script>`)
}
