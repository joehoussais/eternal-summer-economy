import { basket, goods } from '../src/catalog.js'
import { sectors, statement } from '../src/ledger.js'
import { plans, roundTrip } from '../src/market.js'
import { book, replay, totals, village } from '../src/replay.js'
import { amount, signed, tone, byId as $, experiment, track } from './experiment.js'
import { illustration } from './illustration.js'

const effects = {
  works: 'The quay pays more for building materials on day one. Neighbours help build the long table.',
  table:
    'For one day, the village eats out. Buyers pay more for prepared food and neighbours meet at the café.',
  market: 'For one day, buyers pay more for fresh food. Neighbours bring scarce goods to the quay.',
}
const labels = { gdp: 'Real GDP', wages: 'Wages', trade: 'Sales', cash: 'Coin supply', basket: 'Basket cost' }
const metric = (row, key) => (key === 'cash' ? row.cash.closing : row[key])
const group = (items) => items.map(([k, n]) => n + ' × ' + goods[k].label.toLowerCase()).join(', ')
const summary = (rows, head) =>
  '<thead><tr>' +
  head.map((c) => '<th scope="col">' + c + '</th>').join('') +
  '</tr></thead>' +
  ['tbody', 'tfoot']
    .map(
      (tag) =>
        '<' +
        tag +
        '>' +
        (tag === 'tbody' ? rows.slice(0, -1) : rows.slice(-1))
          .map(
            (r) =>
              '<tr>' +
              r.map((v, i) => (i ? '<td>' + v + '</td>' : '<th scope="row">' + v + '</th>')).join('') +
              '</tr>',
          )
          .join('') +
        '</' +
        tag +
        '>',
    )
    .join('')
const compare = (label, x, y) => [
  label,
  amount(x),
  amount(y),
  '<b class="' + tone(y - x) + '">' + signed(y - x) + '</b>',
]
const runs = {}
let plan = 'works',
  day = 30,
  key = 'gdp',
  timer,
  draw,
  previousView = ''

function chart() {
  const values = runs[plan].sum.map((r, i) => metric(r, key) - metric(runs.routine.sum[i], key))
  const max = Math.max(1, ...values),
    min = Math.min(-1, ...values)
  const X = (i) => 7 + (i * 466) / 29,
    Y = (n) => 8 + ((max - n) * 94) / (max - min)
  const path = values.map((v, i) => (i ? 'L' : 'M') + X(i) + ' ' + Y(v)).join(' ')
  const gap = values[day - 1],
    base = metric(runs.routine.sum[day - 1], key),
    zero = Y(0)
  $('gap').textContent = signed(gap) + ' coin' + (Math.abs(gap) === 1 ? '' : 's')
  $('gap').className = tone(gap)
  $('versus').textContent =
    amount(base + gap) +
    ' with ' +
    (plan === 'market' ? 'a market morning' : plan === 'works' ? 'a work party' : 'a long lunch') +
    ' vs ' +
    amount(base) +
    ' as usual' +
    (['cash', 'basket'].includes(key) ? ' on day ' : ' through day ') +
    day
  $('chartAlt').textContent =
    labels[key] +
    ' difference against the usual routine, day 1 through 30. Selected day ' +
    day +
    ', ' +
    signed(gap) +
    ' coins.'
  $('upArea').setAttribute('height', zero)
  $('downArea').setAttribute('y', zero)
  $('downArea').setAttribute('height', 110 - zero)
  $('zero').setAttribute('d', 'M0 ' + zero + ' H480')
  document.querySelectorAll('.line').forEach((p) => p.setAttribute('d', path))
  document.querySelectorAll('.area').forEach((p) => p.setAttribute('d', path + ' L473 ' + zero + ' H7 Z'))
  $('rule').setAttribute('d', 'M' + X(day - 1) + ' 0 V110')
  $('cursor').setAttribute('cx', X(day - 1))
  $('cursor').setAttribute('cy', Y(gap))
  $('cursor').setAttribute('fill', gap < 0 ? '#af4228' : '#00695e')
  $('day').value = day
  $('day').setAttribute(
    'aria-valuetext',
    'Day ' + day + ', ' + signed(gap) + ' coins in ' + labels[key] + ' compared with usual',
  )
  $('position').textContent = day + ' / 30'
  track($('day'))
  if (previousView !== plan + key) {
    const high = values.indexOf(max) + 1
    const points = [...new Set([runs[plan].built, high > 5 && high < 30 ? high : 16, 30])]
    $('stops').replaceChildren(
      ...points.map((n) => {
        const b = document.createElement('button')
        b.value = n
        b.textContent = 'Day ' + n + ' · ' + (n === runs[plan].built ? 'table built' : signed(values[n - 1]))
        b.onclick = () => jump(n)
        return b
      }),
    )
    previousView = plan + key
  }
  for (const b of $('stops').children) {
    if (+b.value === day) b.setAttribute('aria-current', 'step')
    else b.removeAttribute('aria-current')
  }
}

function shop() {
  const item = $('good').value,
    row = runs[plan].rows[day - 1],
    stock = row.onHand[item],
    slider = $('take')
  slider.max = stock
  const n = +slider.value
  const market = { seed: village.seed, day: village.startDay + day - 1, plan: day === 1 ? plan : 'routine' }
  const { cost, recovered, net, paid, bids } = roundTrip(market, item, stock, n)
  $('marketWhen').textContent =
    plans[plan] +
    ' · day ' +
    day +
    '. The quay has ' +
    stock +
    ' units in stock. Each purchase can raise the next price. Compare each unit with its offer on the way back.'
  $('quantity').textContent = n + ' of ' + stock
  track(slider)
  $('spread').innerHTML = paid
    .map(
      (v, i) =>
        '<div style="height:' +
        (100 * v) / paid.at(-1) +
        '%"><i style="height:' +
        (100 * bids[n - 1 - i]) / v +
        '%"></i></div>',
    )
    .join('')
  $('bill').innerHTML =
    '<p>First unit <b>' +
    paid[0] +
    '</b> · Last unit <b>' +
    paid.at(-1) +
    '</b></p><p>You pay <b>' +
    amount(cost) +
    '</b> coins and get <b>' +
    amount(recovered) +
    '</b> back.</p><strong class="' +
    tone(net) +
    '">Net ' +
    signed(net) +
    ' coin' +
    (Math.abs(net) === 1 ? '' : 's') +
    '</strong>'
}

function updateBooks() {
  const a = runs[plan].sum[day - 1],
    b = runs.routine.sum[day - 1]
  const header = ['Sector', 'Usual', plans[plan], 'Change']
  $('sectors').innerHTML = summary(
    Object.entries(sectors)
      .map(([k, v]) => compare(v, b.sectors[k], a.sectors[k]))
      .concat([compare('Real GDP', b.gdp, a.gdp)]),
    header,
  )
  $('identity').textContent =
    amount(a.output) +
    ' output − ' +
    amount(a.used) +
    ' inputs = ' +
    amount(a.gdp) +
    ' real GDP through day ' +
    day +
    '.'
  $('prices').innerHTML = summary(
    Object.keys(basket)
      .map((k) =>
        compare(basket[k] + ' × ' + goods[k].label, basket[k] * b.quotes[k], basket[k] * a.quotes[k]),
      )
      .concat([compare('Basket cost', b.basket, a.basket)]),
    ['Day ' + day, ...header.slice(1)],
  )
  const rate = runs[plan].days[day - 1].inflation
  $('priceNote').textContent =
    'Price index ' +
    a.priceLevel.toFixed(1) +
    ' at the close. A basket at base prices costs 58 coins (index 100).' +
    (rate == null ? '' : ' Change from yesterday is ' + signed(rate) + '%.')
  const { opening, received, spent, closing } = a.cash
  $('cashLine').textContent =
    amount(opening) +
    ' coins at the start + ' +
    amount(received) +
    ' received from outside − ' +
    amount(spent) +
    ' paid out = ' +
    amount(closing) +
    ' coins left. Local trades keep the same coins in the village.'
}

function updateJournal() {
  const row = runs[plan].rows[day - 1],
    d = runs[plan].days[day - 1]
  $('dayNote').textContent =
    plans[plan] + ' · ' + row.production.length + ' entries on day ' + day + '. All amounts are in coins.'
  const rows = row.production.map((entry) => {
    const [kind, n, used = {}] = entry,
      single = statement(day)
    book(single, entry)
    const name =
      kind === 'host' ? 'Visitor stays' : kind === 'construct' ? 'Long table' : n + ' × ' + goods[kind].label
    return [name, group(Object.entries(used)) || '—', single.output, single.used, signed(single.gdp)]
  })
  rows.push(['Daily total', '', d.output, d.used, signed(d.gdp)])
  $('entries').innerHTML = summary(rows, ['Production', 'Ingredients or materials', 'Output', 'Used', 'GDP'])
  $('dayCash').textContent =
    'Wages ' +
    amount(d.wages) +
    ' · Sales ' +
    amount(d.trade) +
    ' · Imports ' +
    d.imports +
    ' · Exports ' +
    d.exports +
    '. Cargo uses base prices. Settlement amounts depend on the deal.'
  $('raw').href = './traces/' + plan + '.json'
}

function accounts() {
  const a = runs[plan].sum[day - 1],
    b = runs.routine.sum[day - 1]
  $('headline').textContent = plans[plan] + ' vs. the usual routine'
  $('asof').textContent = 'Through day ' + day + ' · coins'
  for (const button of $('results').children) {
    const k = button.value,
      val = metric(a, k),
      ref = metric(b, k)
    button.setAttribute('aria-pressed', String(key === k))
    button.innerHTML =
      '<span class="metric">' +
      labels[k] +
      '</span><span class="amount">' +
      amount(val) +
      '</span>' +
      '<span class="delta"><b class="' +
      tone(val - ref) +
      '">' +
      signed(val - ref) +
      '</b> vs ' +
      amount(ref) +
      '</span>'
  }
  const lines = Object.keys(sectors)
    .map((k) => [k, a.sectors[k] - b.sectors[k]])
    .filter(([, n]) => n !== 0)
    .sort((a, b) => Math.abs(b[1]) - Math.abs(a[1]))
  const first = lines[0]
  const built = runs[plan].built,
    usual = runs.routine.built
  const story =
    day >= built
      ? 'The long table was ready on day ' +
        built +
        (built < usual ? ', a day early.' : ', the same day as usual.')
      : 'The long table is still under construction.'
  const ties = lines.filter(([, v]) => Math.abs(v) === Math.abs(first?.[1]))
  const reason = first
    ? ' The largest GDP ' +
      (ties.length > 1 ? 'changes were in ' : 'change was in ') +
      ties.map(([k, n]) => sectors[k].toLowerCase() + ' (' + signed(n) + ' coins)').join(' and ') +
      '.'
    : ' So far every sector has produced the same value as usual.'
  $('conclusion').textContent = story + reason
  $('journalSummary').textContent =
    'Inspect day ' + day + ' · ' + runs[plan].rows[day - 1].production.length + ' production entries'
  if ($('shop').open) shop()
  if ($('books').open) updateBooks()
  if ($('journal').open) updateJournal()
}

function update(quick = false) {
  const run = runs[plan],
    d = run.days[day - 1]
  const sum = (keys) => keys.reduce((total, k) => total + (d.quantities[k] ?? 0), 0)
  const harvest = sum(['lemon', 'tomato', 'wheat', 'grape']),
    catchCount = sum(['sardine', 'bass', 'tuna'])
  for (const b of $('options').children) b.setAttribute('aria-pressed', String(b.value === plan))
  $('effect').textContent = effects[plan]
  $('date').textContent = $('harbour').hidden ? 'Illustration · day 30' : 'Day ' + day
  $('harvest').textContent = harvest
  $('catch').textContent = catchCount
  $('build').textContent = 'Table · day ' + run.built + ' ↗'
  $('harbour').setAttribute(
    'aria-label',
    'Day ' +
      day +
      '. ' +
      harvest +
      ' harvest crates, ' +
      catchCount +
      ' fish. Table ' +
      (run.built <= day ? 'complete' : 'not yet built') +
      '. Drag or use arrow keys to turn, and Home to reset.',
  )
  chart()
  accounts()
  draw({ day, built: run.built <= day, harvest, catchCount }, quick)
}
function stop() {
  clearInterval(timer)
  timer = undefined
  $('play').textContent = '▶'
  $('play').setAttribute('aria-label', 'Play month')
}
function jump(n, quick = false) {
  stop()
  day = Math.max(1, Math.min(30, n))
  update(quick)
}
function controls() {
  for (const b of $('options').children)
    b.onclick = () => {
      plan = b.value
      jump(day)
    }
  $('play').onclick = () => {
    if (timer) {
      stop()
      update()
      return
    }
    if (day === 30) jump(1)
    $('play').textContent = 'Ⅱ'
    $('play').setAttribute('aria-label', 'Pause month')
    timer = setInterval(() => {
      day++
      if (day === 30) stop()
      update()
    }, 760)
  }
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) stop()
  })
  $('day').oninput = (e) => jump(+e.target.value, true)
  $('metric').onchange = (e) => {
    key = e.target.value
    chart()
    accounts()
  }
  const graph = $('graph')
  function seek(e) {
    const rect = graph.getBoundingClientRect()
    const n = Math.max(
      1,
      Math.min(30, Math.round(((((e.clientX - rect.left) / rect.width) * 480 - 7) / 466) * 29) + 1),
    )
    if (n !== day || timer) jump(n, true)
  }
  graph.onpointerdown = (e) => {
    graph.setPointerCapture(e.pointerId)
    seek(e)
  }
  graph.onpointermove = (e) => {
    if (graph.hasPointerCapture(e.pointerId)) seek(e)
  }
  $('build').onclick = () => jump(runs[plan].built)
  for (const k of ['gdp', 'wages', 'trade', 'cash']) {
    const b = document.createElement('button')
    b.value = k
    b.title = 'Show ' + labels[k] + ' on the chart'
    b.onclick = () => {
      key = k
      $('metric').value = k
      chart()
      accounts()
      $('metric').focus({ preventScroll: true })
      $('metric').scrollIntoView({ block: 'nearest' })
    }
    $('results').append(b)
  }
  for (const k of Object.keys(basket)) $('good').add(new Option(goods[k].label, k))
  $('good').value = 'bread'
  $('good').onchange = $('take').oninput = shop
  $('shop').ontoggle = () => {
    if ($('shop').open) shop()
  }
  $('books').ontoggle = () => {
    if ($('books').open) updateBooks()
  }
  $('journal').ontoggle = () => {
    if ($('journal').open) updateJournal()
  }
  experiment()
}

async function start() {
  await Promise.all(
    Object.keys(plans).map(async (p) => {
      const response = await fetch('./traces/' + p + '.json')
      if (!response.ok) throw Error('Missing ledger ' + p)
      const rows = await response.json()
      const days = replay(rows, p)
      const built = rows.find((d) => d.production.some((e) => e[0] === 'construct')).day
      const sum = days.map((d, i) => totals(days.slice(0, i + 1)))
      runs[p] = { rows, days, sum, built }
    }),
  )
  $('app').hidden = false
  draw = illustration($('harbour'), $('left'), $('right'))
  controls()
  function link() {
    const hash = location.hash.slice(1)
    if (['shop', 'books', 'journal', 'kitchen'].includes(hash)) {
      if (hash !== 'kitchen') $(hash).open = true
      requestAnimationFrame(() => $(hash).scrollIntoView({ block: 'start' }))
    }
    const match = /^(works|market|table)-(\d{1,2})$/.exec(hash)
    if (match) {
      plan = match[1]
      jump(+match[2])
    }
  }
  $('status').hidden = true
  update()
  link()
  window.addEventListener('hashchange', link)
}
start().catch((e) => {
  $('app').hidden = true
  $('status').textContent =
    'Could not open the replay. Reload the page, or serve this folder over HTTP if you are running it locally.'
  console.error(e)
})
