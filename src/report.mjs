function escapeText(value) {
  return String(value).replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;')
}

function fields(data) {
  return Object.entries(data ?? {}).map(([name, value]) => {
    const label = name.replace(/([a-z])([A-Z])/g, '$1 $2').replaceAll('_', ' ')
      .replace(/ Ms$/, ' (ms)').replace(/ K[Pp]a$/, ' (kPa)').replace(/ Ml$/, ' (mL)')
    const text = typeof value === 'object' ? JSON.stringify(value) : value
    return `<span>${escapeText(label)} <b>${escapeText(text)}</b></span>`
  }).join(' ')
}

function evidenceLinks(prefix, numbers) {
  return numbers.map(number => `<a href="#${prefix}-${number}">#${number}</a>`).join(' ')
}

function detail({ attempt, result, trace }, index) {
  const prefix = 'case-' + index
  const questions = (result.questions ?? []).map(item =>
    `<aside><strong>Open question</strong> ${escapeText(item.question)}
      <div>${evidenceLinks(prefix, item.evidence)}</div></aside>`)
  const checks = result.checks.map(check =>
    `<h3>${escapeText(check.id)} · ${check.status}</h3>
    <div>Expected &nbsp; ${fields(check.expected)}</div>
    <div>Observed &nbsp; ${fields(check.observed)}</div>
    <details><summary>Evidence · ${check.evidence.length} events</summary>${evidenceLinks(prefix, check.evidence)}</details>`)
  const rows = trace.map(row =>
    `<tr id="${prefix}-${row.seq}"><td>#${row.seq}</td><td>${row.atMs}</td>
      <td>${escapeText(row.source)}<br><b>${escapeText(row.kind)}</b></td><td>${fields(row.data)}</td></tr>`)
  return `<section id="${prefix}">
    <a class="back" href="#top">All cases ↑</a><h2>${escapeText(attempt.id)}</h2>
    <p>${escapeText(attempt.scenario.id)} · ${escapeText(attempt.setup.id)} · ${escapeText(attempt.setup.clock ?? 'unspecified')} clock</p>
    <div>${fields(attempt.scenario.parameters)} ${fields(attempt.setup.parameters)}</div>
    <details><summary>Scope and assumptions</summary>
    <p>Executed · ${escapeText(result.executed.join(', '))}<br>
    Evaluated · ${escapeText([...new Set(result.checks.flatMap(check => check.evaluates))].join(', '))}<br>
    Outside scope · ${escapeText(attempt.outsideScope?.join(', ') || 'unspecified')}</p>
    <p>${escapeText(attempt.setup.assumptions?.join(' ') || 'No assumptions recorded.')}</p>
    ${fields(attempt.build)}</details>
    ${questions.join('')}${checks.join('')}
    <table><thead><tr><th>Event</th><th>ms</th><th>Source / signal</th><th>Data</th></tr></thead>
    <tbody>${rows.join('')}</tbody></table></section>`
}

// Entries come from the validated recording reader. No adapter or network is needed.
export function renderReport(entries) {
  const questions = entries.flatMap(({ result }, index) => (result.questions ?? []).map(item =>
    `<aside><a href="#case-${index}">${escapeText(item.question)}</a></aside>`))
  const summary = entries.map(({ attempt, result }, index) =>
    `<tr><td><a href="#case-${index}">${escapeText(attempt.id)}</a></td>
    <td class="${result.status}">${result.status}</td>
    <td>${result.checks.map(check => fields(check.observed)).join('<br>')}</td></tr>`)
  const passed = entries.filter(entry => entry.result.status === 'pass').length
  return `<!doctype html>
<html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'unsafe-inline'; base-uri 'none'">
<title>SnufflePig · Run report</title>
<style>
*{box-sizing:border-box}
body{margin:0 auto;padding:30px 5%;max-width:1100px;background:#fffdf8;color:#34484f;font:16px/1.55 system-ui,sans-serif;overflow-wrap:anywhere}
header{font-weight:800;font-size:21px;letter-spacing:-.6px;color:#9a2747;border-bottom:2px solid #172c35;padding-bottom:12px}
h1,h2{font:600 clamp(26px,4vw,38px)/1.2 Georgia,serif;color:#172c35;margin:24px 0 12px}
h3{margin-bottom:8px}h2{font-size:26px;margin-top:0}
a,summary{color:#00665b;font-weight:650;text-underline-offset:3px;cursor:pointer}
a:hover,summary:hover{color:#9a2747}
aside{margin:16px 0;padding:13px 16px;background:#fde9ed;border-left:4px solid #9a2747}
aside a{color:#922544}
section{margin:34px 0;padding-top:20px;border-top:2px solid #172c35;scroll-margin:12px}
details{margin:10px 0}details a,aside div a{display:inline-block;padding:3px}
span{display:inline-block;background:#f1f4f1;border-radius:5px;padding:2px 7px;margin:2px 0;font-size:14px;max-width:100%}
b{color:#172c35;font-variant-numeric:tabular-nums}
table{border-collapse:collapse;text-align:left;width:100%;margin:18px 0;font-size:15px}
th,td{border-bottom:1px solid #d9ded7;padding:10px;vertical-align:top}
th{background:#e4f3ec}td{background:white}tr:target td{background:#ffefb8}tr{scroll-margin:20vh}
.pass{color:#00665b}.invalid,.fail,.inconclusive{color:#9a2747;font-weight:bold}
.back{float:right;margin-left:10px}
@media(max-width:640px){table{font-size:13px}td,th{padding:7px 3px}span{font-size:12px;padding:2px 3px}body{padding:16px 3%}td:last-child{width:42%}}
</style>
<body id="top"><header>SnufflePig · Run report</header>
<h1>${passed} of ${entries.length} cases passed</h1>
<p>${questions.length} open question${questions.length === 1 ? '' : 's'} · Select a case to inspect its inputs, checks and recorded events.</p>
${questions.join('')}
<table><thead><tr><th>Case</th><th>Result</th><th>Observed</th></tr></thead><tbody>${summary.join('')}</tbody></table>
${entries.map(detail).join('')}
</body></html>`
}
