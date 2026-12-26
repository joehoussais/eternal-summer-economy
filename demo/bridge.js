// Display the four recorded months as supplied. No decisions or economic
// rules run here. All values come from the daily aggregates.
const $ = id => document.getElementById(id)
const text = (id, value) => { $(id).textContent = value }
const number = new Intl.NumberFormat('en-US', { maximumFractionDigits: 3 }).format
const names = { open: 'None', short: '3 days', long: '14 days', ferry: '14 days + ferry' }
const reopen = { short: 8, long: 19, ferry: 19 }
const metrics = {
  deliveries: ['Timber deliveries', 'Units that arrived today'],
  stock: ['Timber left', 'Units in stock at the close of the day'],
  price: ['Timber price', 'Coins per unit of timber'],
  basket: ['Basket cost', 'Coins for a basket that includes timber'],
  arrivals: ['Visiting workers', 'Visiting workers available today'],
  crew: ['Paid crew', 'Construction workers paid today'],
  wage: ['Daily pay offered', 'Coins offered for one shift'],
  land: ['Quay lot price', 'Coins for a plot on the quay'],
  interest: ['Loan rate', 'Interest quoted for a 30-day loan', '%'],
  debt: ['Debt outstanding', 'Coins owed at the close of the day'],
  defaults: ['Defaults', 'Loan defaults since day one'],
  built: ['Hotel built', 'Share of construction complete', '%'],
  rooms: ['Rooms occupied', 'Rooms with guests tonight'],
  income: ['Room receipts', 'Coins collected from guests since day one'],
}
const format = (key, value) => number(value) + (metrics[key][2] || '')
const cell = (row, value) => {
  const td = row.insertCell()
  td.textContent = value
  return td
}
const heading = (row, label, scope = 'row') => {
  const th = document.createElement('th')
  th.textContent = label
  th.scope = scope
  row.append(th)
  return th
}

function monthly(data) {
  const firstGuests = rows => rows.find(d => d.rooms > 0)
  const when = (row, empty) => row ? 'Day ' + row.day : empty
  const body = $('months').tBodies[0]
  for (const [run, label] of Object.entries(names)) {
    const rows = data[run], row = body.insertRow()
    row.dataset.run = run
    heading(row, label)
    cell(row, when(rows.find(d => d.built >= 100), 'Unfinished'))
    cell(row, when(firstGuests(rows), 'None yet'))
    cell(row, number(rows.at(-1).income))
  }
  const crossing = firstGuests(data.ferry)?.day, waiting = firstGuests(data.long)?.day
  let opening = ''
  if (crossing && waiting && crossing !== waiting) {
    const days = Math.abs(waiting - crossing)
    opening = 'With the emergency ferry, the first guests arrived ' + days + (days === 1 ? ' day' : ' days') +
      (crossing < waiting ? ' earlier. ' : ' later. ')
  }
  const gap = data.ferry.at(-1).income - data.long.at(-1).income
  const receipts = gap === 0
    ? 'Room receipts were the same in both runs.'
    : 'Over the month, the hotel collected ' + number(Math.abs(gap)) + (Math.abs(gap) === 1 ? ' coin' : ' coins') +
       (gap > 0 ? ' more' : ' less') + ' with the ferry.'
  text('difference', 'Compare the two 14-day closures. ' + opening + receipts)

  const empty = data.long.find(d => d.stock === 0)
  const late = data.long.find(d => d.defaults > 0)
  if (empty && late) {
    const link = (run, day, key, words) => {
      const a = document.createElement('a')
      a.href = '#' + run + '-' + day + '-' + key
      a.className = 'link'
      a.textContent = words
      a.onclick = () => document.querySelector('.plot').scrollIntoView({ block: 'center' })
      return a
    }
    const p = $('milestones')
    p.append('Without the ferry, the crew ran out of timber on ', link('long', empty.day, 'stock', 'day ' + empty.day),
      '. The first loan default came on ', link('long', late.day, 'defaults', 'day ' + late.day), '. ')
    if (data.ferry.at(-1).defaults === 0) p.append('The ferry run ended with ', link('ferry', 30, 'defaults', 'no defaults'), '.')
  }
}

function dailyTables() {
  const rows = new Map(), labels = []
  const keys = Object.keys(metrics)
  for (const [name, group] of [['Supplies and work', keys.slice(0, 7)], ['Land, credit and the hotel', keys.slice(7)]]) {
    const table = document.createElement('table')
    table.createCaption().textContent = name
    const top = table.createTHead().insertRow()
    heading(top, 'Measure', 'col')
    heading(top, 'Open', 'col')
    labels.push(heading(top, '', 'col'))
    const body = table.createTBody()
    for (const key of group) {
      const row = body.insertRow(), button = document.createElement('button')
      button.type = 'button'
      button.textContent = metrics[key][0]
      button.dataset.key = key
      button.title = 'Plot ' + button.textContent.toLowerCase()
      heading(row, '').append(button)
      rows.set(key, [cell(row, ''), cell(row, '')])
      $('measure').add(new Option(metrics[key][0], key))
    }
    $('details').append(table)
  }
  return (run, baseline, selected) => {
    for (const title of labels) title.textContent = names[run]
    for (const [key, [open, other]] of rows) {
      open.textContent = format(key, baseline[key])
      other.textContent = format(key, selected[key])
      other.classList.toggle('changed', baseline[key] !== selected[key])
    }
  }
}

const x = day => 7 + (day - 1) * 466 / 29
const attribute = (id, name, value) => $(id).setAttribute(name, value)
function draw(data, run, key, day) {
  const visible = [...data.open, ...data[run]].map(row => row[key])
  const low = Math.min(0, ...visible)
  const high = Math.max(1, key === 'built' ? 100 : 0, ...visible)
  const y = value => 104 - 98 * (value - low) / (high - low)
  const path = rows => 'M' + rows.map(row => x(row.day) + ',' + y(row[key])).join(' L')
  attribute('trial', 'd', path(data[run]))
  attribute('open', 'd', path(data.open))
  attribute('closure', 'x', x(4.5))
  attribute('closure', 'width', x(reopen[run] - 0.5) - x(4.5))
  attribute('rule', 'd', 'M' + x(day) + ' 0v110')
  for (const [id, rows] of [['reference', data.open], ['cursor', data[run]]]) {
    attribute(id, 'cx', x(day))
    attribute(id, 'cy', y(rows[day - 1][key]))
  }
}

function picture(run, row) {
  const closed = row.day >= 5 && row.day < reopen[run]
  const ferry = closed && run === 'ferry'
  const route = closed ? 'Bridge closed' : 'Bridge open'
  text('route', route)
  text('mapTitle', 'Day ' + row.day + '. ' + route + (ferry ? ' with an emergency ferry' : '') +
    '. The hotel is ' + format('built', row.built) + ' complete.')
  const show = (id, on) => { $(id).style.display = on ? '' : 'none' }
  show('barricades', closed)
  show('ferry', ferry)
  show('crane', row.built < 100)
  show('finished', row.built >= 100)
  attribute('signboard', 'fill', closed ? '#9a3925' : '#14504a')
  attribute('lorry', 'transform', closed || !row.deliveries ? 'translate(73 -7)' : 'translate(281 -10)')
  attribute('facade', 'height', 70 * row.built / 100)
  attribute('facade', 'y', -70 * row.built / 100)
  text('timber', number(row.deliveries))
  text('crew', number(row.crew))
  text('hotel', format('built', row.built))
}

function start(data) {
  for (const run of Object.keys(names)) {
    const days = data[run]
    if (!Array.isArray(days) || days.length !== 30 || days.some((row, i) =>
      row.day !== i + 1 || Object.keys(metrics).some(key => !Number.isFinite(row[key])))) {
      throw new Error('Incomplete crossing record')
    }
  }
  monthly(data)
  const daily = dailyTables()
  const choices = document.querySelectorAll('#options button')
  const measures = document.querySelectorAll('[data-key]')
  const stops = document.querySelectorAll('#stops button')
  const months = document.querySelectorAll('#months [data-run]')
  let run, day, key, timer

  function render(link = true) {
    const baseline = data.open[day - 1], selected = data[run][day - 1]
    $('measure').value = key
    $('day').value = day
    $('day').style.setProperty('--percent', 100 * (day - 1) / 29 + '%')
    attribute('day', 'aria-valuetext', 'Day ' + day + ' of 30')
    text('position', 'Day ' + day + ' / 30')
    text('asof', 'Day ' + day + ' · ' + names[run])
    text('unit', metrics[key][1])
    text('scenario', names[run])
    text('observed', format(key, selected[key]))
    text('baseline', format(key, baseline[key]))
    text('chartAlt', metrics[key][0] + ' on day ' + day + '. ' + names[run] + ' closure, ' +
      format(key, selected[key]) + '. Open bridge, ' + format(key, baseline[key]) + '.')
    text('crossing', 'Closed from day 5 through day ' + (reopen[run] - 1) +
      (run === 'ferry' ? '. An emergency ferry runs during the closure.' : '. The bridge reopens on day ' + reopen[run] + '.'))
    $('reopen').value = reopen[run]
    text('reopen', 'Day ' + reopen[run] + ' · Reopens')
    for (const b of choices) b.setAttribute('aria-pressed', b.value === run)
    for (const b of stops) b.setAttribute('aria-current', String(Number(b.value) === day))
    for (const b of measures) b.setAttribute('aria-pressed', b.dataset.key === key)
    for (const row of months) row.classList.toggle('selected', row.dataset.run === run)
    picture(run, selected)
    daily(run, baseline, selected)
    draw(data, run, key, day)
    if (link) history.replaceState(null, '', '#' + run + '-' + day + '-' + key)
  }

  function pause() {
    clearInterval(timer)
    timer = undefined
    text('play', '▶')
    attribute('play', 'aria-label', 'Play month')
  }
  function visit(n) {
    pause()
    day = Math.max(1, Math.min(30, n))
    render()
  }
  function fromLink() {
    pause()
    const match = /^#(long|short|ferry)-(\d{1,2})(?:-([a-z]+))?$/.exec(location.hash)
    run = match?.[1] || 'long'
    day = match && +match[2] >= 1 && +match[2] <= 30 ? +match[2] : 18
    key = Object.hasOwn(metrics, match?.[3]) ? match[3] : 'built'
    render(false)
  }
  for (const b of choices) b.onclick = () => { run = b.value; render() }
  for (const b of stops) b.onclick = () => visit(+b.value)
  for (const b of measures) b.onclick = () => {
    key = b.dataset.key
    render()
    if (b.closest('table')) $('measure').focus({ preventScroll: true })
    document.querySelector('.plot').scrollIntoView({ block: 'nearest' })
  }
  $('measure').onchange = e => { key = e.target.value; render() }
  $('day').oninput = e => visit(+e.target.value)
  $('play').onclick = () => {
    if (timer) return pause()
    if (day === 30) { day = 1; render() }
    text('play', 'Ⅱ')
    attribute('play', 'aria-label', 'Pause month')
    timer = setInterval(() => {
      day++
      render()
      if (day === 30) pause()
    }, 850)
  }
  const graph = $('graph')
  function point(e) {
    const box = graph.getBoundingClientRect()
    const at = Math.round(((e.clientX - box.left) * 480 / box.width - 7) * 29 / 466) + 1
    if (at !== day || timer) visit(at)
  }
  graph.onpointerdown = e => {
    if (e.button !== 0) return
    graph.setPointerCapture(e.pointerId)
    point(e)
  }
  graph.onpointermove = e => { if (graph.hasPointerCapture(e.pointerId)) point(e) }
  window.addEventListener('hashchange', fromLink)
  document.addEventListener('visibilitychange', () => { if (document.hidden) pause() })
  fromLink()
  $('status').hidden = true
  $('app').hidden = false
}

fetch('./traces/bridge.json', { credentials: 'omit' })
  .then(response => {
    if (!response.ok) throw new Error('Missing crossing record')
    return response.json()
  })
  .then(start)
  .catch(() => {
    text('status', 'The four months could not load. ')
    const retry = document.createElement('button')
    retry.type = 'button'
    retry.className = 'link'
    retry.textContent = 'Try again'
    retry.onclick = () => location.reload()
    $('status').append(retry)
  })
