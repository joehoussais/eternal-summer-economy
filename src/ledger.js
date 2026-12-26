import { goods, recipes } from './catalog.js'

export const sectors = Object.freeze({
  land: 'Orchards & fields',
  boats: 'Fishing',
  kitchen: 'Food & drink',
  workshop: 'Crafts & materials',
  building: 'Construction',
  guests: 'Visitors',
})

export function count(n, min = 0) {
  if (!Number.isSafeInteger(n) || n < min) throw new RangeError('Invalid quantity or amount')
  return n
}

export function value(stock) {
  let total = 0
  for (const [k, n] of Object.entries(stock)) {
    if (!Object.hasOwn(goods, k)) throw new RangeError('Unknown item ' + k)
    total += goods[k].base * count(n)
  }
  return count(total)
}

export function statement(day = 1, opening = 0) {
  return {
    day: count(day, 1),
    output: 0,
    used: 0,
    gdp: 0,
    trade: 0,
    wages: 0,
    imports: 0,
    exports: 0,
    sectors: Object.fromEntries(Object.keys(sectors).map((k) => [k, 0])),
    quantities: {},
    cash: { opening: count(opening), received: 0, spent: 0, closing: opening },
  }
}

function add(b, sector, gross, inputs) {
  count(b.output + count(gross))
  count(b.used + count(inputs))
  b.output += gross
  b.used += inputs
  b.gdp += gross - inputs
  b.sectors[sector] += gross - inputs
}

// Record actual inputs to a batch. A bonus second loaf need not use more flour.
export function produce(b, item, units = 1, used = {}) {
  if (!Object.hasOwn(goods, item)) throw new RangeError('Unknown output ' + item)
  const { base, sector } = goods[item]
  add(b, sector, base * count(units, 1), value(used))
  b.quantities[item] = (b.quantities[item] ?? 0) + units
}

// Convenience for a standard batch. The caller supplies the inventory.
export function make(b, recipe, units = 1) {
  if (!Object.hasOwn(recipes, recipe)) throw new RangeError('Unknown recipe')
  const used = Object.fromEntries(Object.entries(recipes[recipe]).map(([k, n]) => [k, n * count(units, 1)]))
  produce(b, recipe, units, used)
}

export function construct(b, fee, materials = {}) {
  const inputs = value(materials)
  add(b, 'building', count(fee) + inputs, inputs)
}

export function host(b, takings, breakfast = {}) {
  add(b, 'guests', takings, value(breakfast))
}

// A resale moves existing coins between owners. It never produces the item again.
export function trade(b, coins) {
  b.trade = count(b.trade + count(coins))
}

// Cash from outside changes the coin supply. Cargo at catalogue prices is separate.
export function settleCargo(b, signedCoins) {
  const cash = b.cash
  count(Math.abs(signedCoins))
  const key = signedCoins < 0 ? 'spent' : 'received'
  const next = count(cash[key] + Math.abs(signedCoins))
  cash.closing = count(cash.closing + signedCoins)
  cash[key] = next
}

export function verifyBooks(b) {
  const net = Object.keys(sectors).reduce((sum, k) => sum + b.sectors[k], 0)
  const { opening, received, spent, closing } = b.cash
  if (b.gdp !== b.output - b.used || b.gdp !== net)
    throw Error('Production and sectors disagree on day ' + b.day)
  if (closing - opening !== received - spent) throw Error('Cash does not balance on day ' + b.day)
  for (const n of [
    b.output,
    b.used,
    b.trade,
    b.wages,
    b.imports,
    b.exports,
    opening,
    received,
    spent,
    closing,
  ])
    count(n)
  return b
}
