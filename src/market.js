import { basket, goods, items, recipes } from './catalog.js'

export const plans = Object.freeze({
  routine: 'Usual routine',
  market: 'Market morning',
  table: 'Long lunch',
  works: 'Work party',
})

const raw = ['tomato', 'wheat', 'lemon', 'grape', 'sardine', 'bass', 'tuna', 'wood', 'stone']
const made = ['bread', 'pie', 'supper', 'juice', 'tile', 'chair']
const bound = (x, lo, hi) => Math.min(hi, Math.max(lo, x))

// Integer arithmetic keeps the same offers on a phone, server or replay.
function hash(n) {
  n = Math.imul(n ^ (n >>> 16), 0x7feb352d)
  n = Math.imul(n ^ (n >>> 15), 0x846ca68b)
  return (n ^ (n >>> 16)) >>> 0
}

function order(list, seed, round) {
  const a = [...list]
  for (let i = a.length - 1; i > 0; i--) {
    const j = hash(seed + Math.imul(round, 7919) + i * 31) % (i + 1)
    ;[a[i], a[j]] = [a[j], a[i]]
  }
  return a
}

function draw(list, seed, day) {
  const n = list.length
  const round = Math.floor((day - 1) / n)
  const now = order(list, seed, round)
  // Two rounds may meet, but the same product never gets two days in a row.
  if (now[0] === order(list, seed, round - 1)[n - 1]) {
    ;[now[0], now[1]] = [now[1], now[0]]
  }
  return now[(day - 1) % n]
}

export function callOn(seed, day) {
  if (!Number.isSafeInteger(seed) || !Number.isSafeInteger(day) || day < 1)
    throw new RangeError('Expected an integer seed and a positive game day')
  return { raw: draw(raw, seed + 496, day), made: draw(made, seed + 496 + 4051, day) }
}

function family(item) {
  if (goods[item].sector === 'workshop') return 'works'
  return Object.hasOwn(recipes, item) ? 'table' : 'market'
}

// Stock-sensitive retail quote. The mainland premium takes precedence.
// Repeating the same local fair cuts its premium in half and then to zero.
export function buyPrice({ seed, day, plan = 'routine', repeats = 0 }, item, stock) {
  if (!Object.hasOwn(goods, item) || !Object.hasOwn(plans, plan))
    throw new RangeError('Unknown good or council plan')
  if (!Number.isSafeInteger(stock) || stock < 0 || ![0, 1, 2].includes(repeats))
    throw new RangeError('Invalid stock or number of repeat votes')
  const call = callOn(seed, day)
  const up =
    call.raw === item || call.made === item
      ? 0.4
      : family(item) === plan
        ? 0.25 * Math.max(0, 1 - repeats / 2)
        : 0
  const { base, target } = goods[item]
  const tight = bound(1 - stock / target, -0.45, 1)
  const trend = ((hash(seed + day * 97 + items.indexOf(item) * 13) % 19) - 9) / 300
  return Math.max(2, Math.round(base * (1.17 + tight * 0.59 + trend + up)))
}

// Removing stock changes the next unit's price. Quote the whole basket first.
export function marketCost(market, item, stock, units) {
  if (
    !Number.isSafeInteger(units) ||
    units < 1 ||
    units > stock ||
    !Number.isSafeInteger(stock) ||
    !Object.hasOwn(goods, item)
  )
    throw new RangeError('Expected a positive quantity within available stock')
  let total = 0
  for (let i = 0; i < units; i++) total += buyPrice(market, item, stock - i)
  return total
}

export function basketCost(quotes) {
  let total = 0
  for (const [k, n] of Object.entries(basket)) {
    if (!Number.isSafeInteger(quotes[k]) || quotes[k] <= 0)
      throw new RangeError('Missing or invalid price for ' + k)
    total += n * quotes[k]
  }
  return total
}

const reference = basketCost(Object.fromEntries(items.map((k) => [k, goods[k].base])))
export const priceLevel = (quotes) => Math.round((1000 * basketCost(quotes)) / reference) / 10

// The rate uses the unrounded basket costs, never the displayed indices.
export function inflation(quotes, prior) {
  const before = basketCost(prior)
  return Math.round((1000 * (basketCost(quotes) - before)) / before) / 10
}

// Quote a round trip for a first-time seller with no trading bonuses,
// no previous deliveries toward the mainland quota and no skill change.
// Each unit comes back to the same point on the supply curve in reverse.
export function roundTrip(market, item, stock, units) {
  const cost = marketCost(market, item, stock, units)
  const { base, target } = goods[item]
  const call = callOn(market.seed, market.day)
  const called = call.raw === item || call.made === item
  const floor = Math.floor(base * (called ? 0.75 : 0.5))
  const threshold = Math.ceil(target * 1.4)
  const paid = [],
    bids = []
  for (let j = 0; j < units; j++) {
    paid.push(buyPrice(market, item, stock - j))
    const after = stock - units + j + 1
    const retail = buyPrice(market, item, after)
    const share = retail * (0.72 + 0.013)
    const surplus = bound((2 * (after - threshold)) / target, 0, 1)
    bids.push(Math.max(floor, Math.floor(share - (share - floor) * surplus)))
  }
  const recovered = bids.reduce((total, x) => total + x, 0)
  return { cost, recovered, net: recovered - cost, paid, bids }
}
