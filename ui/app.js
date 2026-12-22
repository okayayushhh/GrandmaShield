'use strict'
const { rules, summary, demo } = Shield
const $ = (selector) => document.querySelector(selector)
const modal = $('dialog')
const escapeText = (v) =>
  String(v)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
const paths = {
  overview: 'M3 10 12 3l9 7v9a2 2 0 0 1-2 2h-5v-7h-4v7H5a2 2 0 0 1-2-2z',
  checks: 'M3 6l1.8 1.8L8 4m-5 9 1.8 1.8L8 11m-5 9 1.8 1.8L8 18M12 6h9m-9 7h9m-9 7h9',
  history: 'M3 11a9 9 0 1 1 2 7M3 5v6h6m3-4v5l3 2',
  help: 'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M9.3 9a2.8 2.8 0 1 1 4.6 2.2Q12 12.5 12 14m0 3h.01',
  down: 'm6 9 6 6 6-6',
  right: 'm9 6 6 6-6 6',
  arrow: 'M4 12h16m-6-6 6 6-6 6',
  clock: 'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M12 6v6l4 2',
  scan: 'M3 8V5a2 2 0 0 1 2-2h3m8 0h3a2 2 0 0 1 2 2v3m0 8v3a2 2 0 0 1-2 2h-3M8 21H5a2 2 0 0 1-2-2v-3M2 12h20',
  wall: 'M4 4h16q2 0 2 2v12q0 2-2 2H4q-2 0-2-2V6q0-2 2-2M2 9.3h20M2 14.7h20M8 4v5m8-5v5m-4 .5v5M8 15v5m8-5v5',
  refresh: 'M21 4v6h-6M3 20v-6h6M4 9a8.5 8.5 0 0 1 14.5-3L21 10M3 14l2.5 4A8.5 8.5 0 0 0 20 15',
  lock: 'M7 10V7a5 5 0 0 1 10 0v3M6 10h12a2 2 0 0 1 2 2v7a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2v-7a2 2 0 0 1 2-2m6 5v2',
  shield: 'M12 2 3 6v6q0 6 9 10 9-4 9-10V6ZM8 12l3 3 5-6',
  users: 'M14 8a4 4 0 1 1-8 0 4 4 0 1 1 8 0M3 21v-2q0-4 7-4t7 4v2m1-17q5 4 0 8m2 3q2 1 2 5',
  monitor: 'M4 3h16q2 0 2 2v10q0 2-2 2H4q-2 0-2-2V5q0-2 2-2M12 17v4m-4 0h8',
  folder: 'M3 5q0-2 2-2h5l3 4h7q2 0 2 2v9q0 2-2 2H5q-2 0-2-2Z',
  close: 'm6 6 12 12M18 6 6 18',
  check: 'm4 12 5 5L20 6',
  download: 'M12 3v12m-5-5 5 5 5-5M3 16v3q0 2 2 2h14q2 0 2-2v-3',
  info: 'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M12 11v6m0-10h.01',
}
const icon = (name, size = 20) =>
  `<svg aria-hidden="true" viewBox="0 0 24 24" width="${size}" height="${size}" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="${paths[name]}"/></svg>`
const tile = (name, color = 'green') => `<div class="tile ${color}">${icon(name, 28)}</div>`
const button = (action, label, style = 'outline') =>
  `<button class="${style}" data-act="${action}">${label}</button>`
const pages = { overview: 'Overview', checks: 'All checks', history: 'History' }
const stateNames = { pass: 'Passed', issue: 'Needs attention', unknown: 'Unverified' }
const memory = new Map()
const readStore = (key) => {
  if (memory.has(key)) return memory.get(key)
  try {
    return JSON.parse(localStorage.getItem('gs1:' + key))
  } catch {
    return null
  }
}
const store = (key, value) => {
  try {
    localStorage.setItem('gs1:' + key, JSON.stringify(value))
  } catch {
    memory.set(key, value)
  }
}
let access = location.protocol === 'http:' ? location.hash.slice(1) : ''
try {
  if (access && location.protocol === 'http:') {
    sessionStorage.setItem('gs-access', access)
    history.replaceState(null, '', location.pathname)
  } else if (location.protocol === 'http:') access = sessionStorage.getItem('gs-access') || ''
} catch {}
const [, system, key] = /^(darwin|linux|lab)-([a-f0-9]{64})$/.exec(access) || []
const lab = system === 'lab'
let live = Boolean(system)
let page = 'overview',
  filter = 'all',
  report,
  toastId,
  busy = false
let fixed = readStore('fixed')
if (!Array.isArray(fixed)) fixed = []
const recordsKey = () => (live ? system : 'demo')
const records = () => {
  const value = readStore(recordsKey())
  return Array.isArray(value) ? value : []
}
function save(r, kind) {
  report = r
  const { score, issues, unknown } = summary(report.checks)
  const entry = { time: r.time, kind, score, issues: issues.length, unknown: unknown.length }
  store(recordsKey(), [entry, ...records()].slice(0, 50))
}
function notify(text) {
  clearTimeout(toastId)
  $('#toast').textContent = text
  toastId = setTimeout(() => ($('#toast').textContent = ''), 4300)
}
function show(content, closable = true) {
  modal.innerHTML =
    '<div class="modal">' +
    (closable
      ? '<button autofocus aria-label="Close" class="close quiet" data-act="close">' +
        icon('close', 22) +
        '</button>'
      : '') +
    content +
    '</div>'
  if (!modal.open) modal.showModal()
  modal.scrollTop = 0
}
function timeAgo() {
  const minutes = Math.floor((Date.now() - report.time) / 60000)
  if (minutes < 1) return 'just now'
  if (minutes < 60) return minutes + ' min ago'
  return new Date(report.time).toLocaleString([], {
    month: 'short',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  })
}
function gauge(score) {
  return `<div class="gauge"><svg aria-hidden="true" viewBox="0 0 200 200">
    <circle cx="100" cy="100" r="91" fill="#f6fffa" stroke="#c0e7d9" stroke-width="16"/>
    <circle cx="100" cy="100" r="91" fill="none" stroke="${score !== null && score < 60 ? '#c66c27' : '#0a9077'}" stroke-width="16" stroke-linecap="round" stroke-dasharray="${(score || 0) * 5.7177} 572"/>
    </svg><div><strong>${score ?? '–'}<small>/100</small></strong><span>Security score</span></div></div>`
}
function row(c, overview = false) {
  const r = rules[c.id],
    issue = c.state === 'issue'
  return `<article class="row">${tile(r.icon, r.color)}
    <div><h3>${issue ? r.action : r.title}</h3><p>${escapeText(issue ? r.why : c.evidence)}</p>
    ${overview ? '' : `<div class="status ${c.state}">${stateNames[c.state]}</div>`}</div>
    ${button('detail:' + c.id, (issue ? 'Review fix' : 'Details') + icon('right', 17))}</article>`
}
function overview() {
  const { score, issues, unknown } = summary(report.checks)
  if (live) issues.sort((a, b) => Number(!!b.fix) - Number(!!a.fix))
  const n = issues.length,
    u = unknown.length
  const title =
    score === null
      ? 'More access needed'
      : n
        ? score >= 70
          ? 'You’re almost there!'
          : 'Let’s make things safer'
        : u
          ? 'Checkup complete'
          : 'All checks passed!'
  const desc = n
    ? `${n} ${n === 1 ? 'thing needs' : 'things need'} your attention.`
    : u
      ? 'Some settings couldn’t be checked.'
      : 'Everything we checked looks good.'
  return `<div class="heading"><h1>Security overview</h1><div class="timestamp">${icon('clock', 18)} <span id="stamp">Last scan ${timeAgo()}</span></div></div>
    ${live ? `<div class="device-line">${icon('monitor', 18)} ${escapeText(report.device)} · ${report.checks.length - u} of ${report.checks.length} settings verified · ${lab ? 'Temporary lab' : 'Live scan'}</div>` : ''}
    <section class="hero">${gauge(score)}
      <div class="hero-copy"><h2>${title}</h2><p>${desc}</p>
      ${button('scan', icon('scan', 22) + 'Run a scan', 'primary')}</div>
      <img class="grandma" src="ui/grandma.png" alt="">
    </section>
    ${u ? `<div class="footnote">${icon('info')} ${u} ${u === 1 ? 'setting was' : 'settings were'} unverified and excluded from your score. ${button('unverified', 'Review', 'link')}</div>` : ''}
    <div class="section-title"><div class="flex"><h2>Recommended fixes</h2>${n ? `<span class="count">${n}</span>` : ''}</div>
    ${button('checks', 'View all checks' + icon('arrow', 19), 'link')}</div>
    <div class="list">${n ? issues.map((c) => row(c, true)).join('') : `<div class="row">${tile('check')}<div><h3>No pending fixes</h3><p>${u ? 'Review unverified settings with someone you trust.' : 'Run another scan after changing settings or installing software.'}</p></div></div>`}</div>`
}
function allChecks() {
  const groups = { all: report.checks, issue: [], pass: [], unknown: [] }
  for (const c of report.checks) groups[c.state].push(c)
  return `<div class="heading"><h1>All checks</h1>${button('export', icon('download') + 'Save report')}</div>
    <p class="meta">${icon('monitor')}${escapeText(report.device)} · ${live ? 'Live results' : 'Demo results'} · ${summary(report.checks).score ?? '–'}/100</p>
    <div class="filters">${Object.keys(groups)
      .map(
        (k) =>
          `<button data-act="filter:${k}" aria-pressed="${filter === k}">${stateNames[k] || 'All'} (${groups[k].length})</button>`,
      )
      .join('')}</div>
    <div class="list">${groups[filter].map((c) => row(c)).join('') || '<div class="panel">No checks in this group.</div>'}</div>
    ${button('scan', icon('scan') + 'Run a scan', 'link full')}`
}
function historyPage() {
  return `<div class="heading"><h1>History</h1>${button('export', icon('download') + 'Save latest report')}</div>
    <p class="meta">${live ? 'Live' : 'Demo'} activity · ${memory.has(recordsKey()) ? 'History is temporary in this browser' : 'Up to 50 results saved in this browser'}</p><br>
    <div class="list">${
      records()
        .map(
          (e) => `<div class="row">${tile('history')}<div><h3>${escapeText(e.kind)}</h3>
    <p>${new Date(e.time).toLocaleString()} · ${escapeText(e.issues)} to review · ${escapeText(e.unknown)} unverified</p></div><div class="score">${escapeText(e.score ?? '–')}/100</div></div>`,
        )
        .join('') ||
      '<div class="panel">No saved history yet. Make sure browser storage is enabled.</div>'
    }</div>`
}
function render() {
  $('nav').innerHTML = Object.entries(pages)
    .map(
      ([id, label]) =>
        `<button data-act="${id}" ${page === id ? 'aria-current="page"' : ''}>${icon(id)}${label}</button>`,
    )
    .join('')
  $('#help').innerHTML = icon('help') + '<span>Help</span>'
  $('#mode').classList.toggle('live', live)
  $('#mode').innerHTML =
    '<span class="dot"></span>' +
    (live ? (lab ? 'Linux lab' : system === 'linux' ? 'Live Linux' : 'This Mac') : 'Demo mode') +
    icon('down', 17)
  $('footer').innerHTML =
    icon('lock', 16) +
    (live
      ? lab
        ? 'Linux lab · Changes stay inside the temporary virtual machine.'
        : 'Your scan results stay on this computer.'
      : 'Demo mode · No changes are made to your computer.')
  document.title = pages[page] + ' · GrandmaShield'
  $('#main').innerHTML =
    page === 'overview' ? overview() : page === 'checks' ? allChecks() : historyPage()
}
function go(next, newFilter = 'all') {
  page = next
  filter = newFilter
  render()
  $('#main').focus({ preventScroll: true })
  window.scrollTo(0, 0)
}
function details(id) {
  const c = report.checks.find((x) => x.id === id)
  if (!c) return
  const r = rules[id],
    issue = c.state === 'issue'
  const change =
    id === 'lock'
      ? 'Enable locking when the screen goes blank, with no extra delay. Set the screen to go blank after five minutes, keeping any shorter delay. You’ll need your password to get back in.'
      : 'Remove group and other access to ' +
        (id === 'home' ? 'your home folder' : 'your .ssh folder') +
        '. This may stop shared access. Permissions on files inside stay the same.'
  show(`${tile(r.icon, r.color)}<h2 id="modalTitle">${issue ? r.action : r.title}</h2>
    <div class="status ${c.state}">${stateNames[c.state]}</div>
    <p>${escapeText(c.evidence)}</p>
    ${
      c.state === 'pass'
        ? ''
        : `<h3>Why it matters</h3><p>${r.why}</p>
    <h3>${c.fix ? 'What will change' : 'What you can do'}</h3>
    <p>${c.fix ? (live ? change : { firewall: 'Turn on the sample computer’s firewall.', lock: 'Lock the sample screen after five minutes of inactivity.', updates: 'Schedule daily updates on the sample computer.' }[id]) : r.steps}</p>`
    }
    <div class="note">${icon('info')}${!live ? 'This is a simulation. Your computer won’t change.' : c.fix ? (lab ? 'This changes a real folder in the Linux lab. Your Mac files won’t change.' : 'This changes your current Linux account. Only continue if you agree.') : 'This is a read-only check. Scan again after any changes.'}</div>
    <details class="scoring"><summary>How this affects the score</summary><p>This check carries ${r.weight} points. ${c.state === 'unknown' ? 'It is left out until it can be checked.' : 'Your score is the percentage of all available points you earned. Only verified checks count.'}</p></details>
    <div class="buttons">${button('close', c.fix ? 'Cancel' : 'Close', 'secondary')}${c.fix ? button('fix:' + id, live ? 'Apply fix' : 'Apply demo fix', 'primary') : issue ? button('scan', 'Scan again', 'primary') : ''}</div>`)
}
function modes() {
  show(`${tile('monitor')}<h2 id="modalTitle">Choose a computer</h2>
    <button class="choice" data-act="demo">${icon('shield', 25)}<span class="grow">Demo mode<small>Practice with a sample Ubuntu computer.</small></span>${!live ? icon('check') : ''}</button>
    ${system ? `<button class="choice" data-act="live">${icon('monitor', 25)}<span class="grow">${lab ? 'Linux lab' : system === 'linux' ? 'This Linux computer' : 'This Mac'}<small>${lab ? 'Run live checks on a temporary Ubuntu system.' : system === 'linux' ? 'Check real settings and review available fixes.' : 'Read-only scan of ten settings on this Mac.'}</small></span>${live ? icon('check') : ''}</button>` : '<p>For live checks, start GrandmaShield using Start.command on Mac or Linux.</p>'}
    <div class="buttons">${button('reset', 'Reset demo', 'link')}${button('close', 'Done', 'primary')}</div>`)
}
function help() {
  show(`${tile('help')}<h2 id="modalTitle">How can we help?</h2>
    <details open><summary>Where do I start?</summary><p>Choose a computer in the top right. Run a scan, then select Review fix to see why a setting matters. You decide which changes to make.</p></details>
    <details><summary>What does my score mean?</summary><p>We add the weights of passed checks, divide by the total weight of all verified checks and round to a percentage. More important checks carry more weight. Unverified settings are excluded. Even 100 doesn’t guarantee safety.</p></details>
    <details><summary>Can this change my computer?</summary><p>The demo uses a sample Ubuntu computer. Mac scans only read settings. On Linux, supported changes require you to select Apply fix. Other settings include instructions to follow yourself.</p></details>
    <details><summary>Where are my results saved?</summary><p>History saves up to 50 summaries per mode in this browser. Use Save report under All checks to download the latest details. Clearing site data removes saved history.</p></details>
    <details><summary>Does this check for viruses?</summary><p>No. GrandmaShield looks at selected settings. Keep using your usual security tools, backups and software updates.</p></details>`)
}
function download() {
  const s = summary(report.checks)
  const contents = [
    'GrandmaShield security report',
    live ? 'Live scan' : 'DEMO — simulated results',
    report.device,
    new Date(report.time).toLocaleString(),
    'Security score: ' + (s.score ?? '–') + '/100',
    s.pass.length +
      ' passed, ' +
      s.issues.length +
      ' to review, ' +
      s.unknown.length +
      ' unverified',
    'Score = share of verified weight passed, rounded. A high score does not guarantee safety.',
    '',
    ...report.checks.flatMap((c) => {
      const r = rules[c.id]
      return [
        r.title + ' — ' + stateNames[c.state] + ' (weight ' + r.weight + ')',
        c.evidence,
        c.state !== 'pass' ? r.steps : '',
        '',
      ]
    }),
  ].join('\n')
  const link = document.createElement('a')
  link.href = URL.createObjectURL(new Blob([contents], { type: 'text/plain;charset=utf-8' }))
  link.download =
    'GrandmaShield-' +
    recordsKey() +
    '-' +
    new Date(report.time).toISOString().slice(0, 10) +
    '.txt'
  document.body.append(link)
  link.click()
  link.remove()
  setTimeout(() => URL.revokeObjectURL(link.href), 5000)
}
async function scan(id, target = live) {
  if (busy) return
  busy = true
  show(
    `<div class="scanning" role="status"><div class="tile green"><div class="spin">${icon('refresh', 35)}</div></div>
    <h2 id="modalTitle">${id ? 'Checking the fix…' : target ? (lab ? 'Checking the Linux lab…' : 'Checking this computer…') : 'Running a demo scan…'}</h2>
    <p>${id ? 'Verifying the new setting.' : 'Reviewing your security settings.'}</p></div>`,
    false,
  )
  try {
    const nextFixed = id ? [...fixed, id] : fixed
    const [r] = await Promise.all([
      target
        ? fetch(id ? '/fix/' + id : '/scan', {
            method: 'POST',
            headers: { 'X-Shield-Key': key },
            signal: AbortSignal.timeout(30000),
          }).then((res) => {
            if (!res.ok) throw Error()
            return res.json().then((data) => {
              if (data.platform !== system || data.source !== (lab ? 'lab' : 'live'))
                throw Error('Unexpected system')
              return data
            })
          })
        : demo(nextFixed),
      new Promise((resolve) => setTimeout(resolve, id ? 650 : 1250)),
    ])
    if (!target && id) {
      fixed = nextFixed
      store('fixed', fixed)
    }
    live = target
    save(r, id ? rules[id].title + ' · ' + (target ? 'Fix verified' : 'Demo fix') : 'Security scan')
    modal.close()
    go('overview')
    const s = summary(r.checks)
    notify(
      (id ? (live ? 'Fix verified' : 'Demo fix applied') : 'Scan complete') +
        ' · ' +
        s.pass.length +
        ' of ' +
        r.checks.length +
        ' checks passed',
    )
  } catch {
    show(
      `<h2 id="modalTitle">${id ? 'Fix couldn’t be verified' : 'Can’t reach the scanner'}</h2><p>${id ? 'The setting might have changed. Scan again and review it before trying another fix.' : 'Check that GrandmaShield is running and use the private link in the terminal to reopen it.'}</p>
      <div class="buttons">${button('demo', 'Use demo')}${button('scan', 'Scan again', 'primary')}</div>`,
      false,
    )
    live = target
  } finally {
    busy = false
  }
}
function openDemo(reset = false) {
  $('.brand').disabled = false
  $('.tools').classList.remove('hidden')
  live = false
  notify('')
  if (reset) {
    fixed = []
    store('fixed', [])
    store('demo', [])
  }
  const r = demo(fixed)
  if (records().length) {
    r.time = records()[0].time
    report = r
  } else save(r, 'Sample security scan')
  go('overview')
}
modal.addEventListener('cancel', (e) => {
  if (busy || !modal.querySelector('.close')) e.preventDefault()
})
modal.addEventListener('click', (e) => {
  if (e.target === modal && !busy && modal.querySelector('.close')) modal.close()
})
document.addEventListener('click', (e) => {
  const el = e.target.closest('[data-act]')
  if (!el || busy) return
  const [action, id] = el.dataset.act.split(':')
  if (modal.open) modal.close()
  if (Object.hasOwn(pages, action)) go(action)
  else if (action === 'filter') {
    filter = id
    render()
    $(`[data-act="filter:${id}"]`).focus()
  } else if (action === 'detail') details(id)
  else if (action === 'fix') scan(id)
  else if (action === 'scan') scan()
  else if (action === 'mode') modes()
  else if (action === 'help') help()
  else if (action === 'live') scan(null, true)
  else if (action === 'demo') openDemo()
  else if (action === 'reset')
    show(
      `<h2 id="modalTitle">Start the demo over?</h2><p>This clears demo history and restores the three sample issues. Live results stay saved.</p><div class="buttons">${button('close', 'Cancel')}${button('confirmReset', 'Reset demo', 'primary')}</div>`,
    )
  else if (action === 'confirmReset') openDemo(true)
  else if (action === 'unverified') go('checks', 'unknown')
  else if (action === 'export') download()
})
setInterval(() => {
  if ($('#stamp')) $('#stamp').textContent = 'Last scan ' + timeAgo()
}, 15000)
function showLauncherGuide() {
  const localFile = location.protocol === 'file:'
  $('.brand').disabled = true
  $('.tools').classList.add('hidden')
  $('#main').innerHTML = `<section class="panel launch">
    ${tile('shield')}<h1>Check this computer</h1>
    <p>${localFile ? 'A browser alone can’t read your security settings. Start the local scanner from the extracted GrandmaShield folder.' : 'This page needs the private link printed when you start GrandmaShield. Open the whole link, including the part after #.'}</p>
    <h3>On a Mac</h3><p>Open <strong>Start.command</strong> in the extracted folder.</p>
    <h3>On Linux or macOS</h3><p>Open a terminal in that folder and run <code>sh start.sh</code>.</p>
    <p>For a report in the terminal, run <code>sh start.sh --scan</code>.</p>
    <div class="note">${icon('info')}No scan has run in this tab. The optional demo uses sample data.</div>
    ${button('demo', 'Try the sample demo', 'secondary')}
  </section>`
}
if (live) scan()
else if (document.documentElement.hasAttribute('data-demo')) openDemo()
else showLauncherGuide()
