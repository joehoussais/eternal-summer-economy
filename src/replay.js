import { basket } from './catalog.js'
import {
  statement,
  produce,
  construct,
  host,
  trade,
  settleCargo,
  verifyBooks,
  count,
  sectors,
} from './ledger.js'
import { plans, buyPrice, basketCost, priceLevel, inflation } from './market.js'

// The fixture begins at the next midnight of a six-resident test village.
// Replay day one is game day two. The vote expires that same night.
export const village = Object.freeze({ seed: 335, startDay: 2, opening: 5311 })

export function book(b, entry) {
  const [kind, n, inputs] = entry
  if (kind === 'host') host(b, n, inputs)
  else if (kind === 'construct') construct(b, n, inputs)
  else produce(b, kind, n, inputs)
}

function sum(coins) {
  return coins.reduce((a, n) => count(a + count(n)), 0)
}

// Each step starts a fresh statement, so a replay can resume from a JSON checkpoint.
export function closeDay(row, plan, previous, villageSpec = village) {
  if (!Object.hasOwn(plans, plan)) throw new RangeError('Unknown plan')
  if (row.day !== (previous?.day ?? 0) + 1) throw Error('Missing or repeated day')
  const b = statement(row.day, previous?.cash.closing ?? villageSpec.opening)
  for (const entry of row.production) book(b, entry)
  for (const coins of row.sales) trade(b, coins)
  for (const coins of row.cash) settleCargo(b, coins)
  b.wages = sum(row.wages)
  b.imports = sum(row.imports)
  b.exports = sum(row.exports)
  const market = {
    seed: villageSpec.seed,
    day: villageSpec.startDay + b.day - 1,
    plan: b.day === 1 ? plan : 'routine',
  }
  const quotes = Object.fromEntries(Object.keys(basket).map((k) => [k, buyPrice(market, k, row.onHand[k])]))
  return {
    ...verifyBooks(b),
    quotes,
    basket: basketCost(quotes),
    priceLevel: priceLevel(quotes),
    inflation: previous ? inflation(quotes, previous.quotes) : null,
  }
}

export function replay(rows, plan = 'routine', villageSpec = village, previous) {
  const days = []
  for (const row of rows) {
    previous = closeDay(row, plan, previous, villageSpec)
    days.push(previous)
  }
  return days
}

// Production, wages and turnover are flows. A closing balance or a price is
// a snapshot. Carry it forward once rather than adding up daily levels.
export function totals(days) {
  if (!days.length) throw Error('Choose at least one day')
  const last = days.at(-1)
  const b = statement(last.day, days[0].cash.opening)
  for (const [i, d] of days.entries()) {
    verifyBooks(d)
    if (i && (d.day !== days[i - 1].day + 1 || d.cash.opening !== days[i - 1].cash.closing))
      throw Error('A statement or its opening balance is missing')
    for (const k of ['output', 'used', 'gdp', 'trade', 'wages', 'imports', 'exports']) b[k] += d[k]
    for (const k of Object.keys(sectors)) b.sectors[k] += d.sectors[k]
    for (const [k, n] of Object.entries(d.quantities)) b.quantities[k] = (b.quantities[k] ?? 0) + n
    b.cash.received += d.cash.received
    b.cash.spent += d.cash.spent
  }
  b.cash.closing = last.cash.closing
  return { ...verifyBooks(b), basket: last.basket, priceLevel: last.priceLevel, quotes: { ...last.quotes } }
}
