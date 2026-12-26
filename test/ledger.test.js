import test from 'node:test'
import assert from 'node:assert/strict'
import { recipes, goods, basket } from '../src/catalog.js'
import {
  statement,
  produce,
  construct,
  host,
  make,
  trade,
  settleCargo,
  verifyBooks,
  value,
} from '../src/ledger.js'
import { buyPrice, marketCost, callOn, basketCost, priceLevel, inflation } from '../src/market.js'

test('From the pier to the café, each ingredient counts once', () => {
  const b = statement(1, 200)
  produce(b, 'sardine', 2)
  produce(b, 'tomato', 2)
  produce(b, 'lemon')
  assert.equal(b.gdp, 20)
  make(b, 'supper')
  assert.deepEqual([b.output, b.used, b.gdp], [64, 20, 44])
  assert.equal(b.sectors.kitchen, 24)
  trade(b, 61)
  trade(b, 75)
  assert.deepEqual([b.gdp, b.trade, b.cash.closing], [44, 136, 200])
  verifyBooks(b)
})

test('All 23 recipes subtract ingredients already counted on a previous day', () => {
  assert.equal(Object.keys(recipes).length, 23)
  for (const [item, ingredients] of Object.entries(recipes)) {
    const b = statement(2)
    make(b, item, 3)
    assert.equal(b.gdp, 3 * (goods[item].base - value(ingredients)), item)
    assert.equal(b.quantities[item], 3)
    verifyBooks(b)
  }
})

test('A bonus loaf uses no extra wheat', () => {
  const b = statement()
  produce(b, 'bread', 2, { wheat: 2 })
  assert.equal(b.gdp, 18)
  verifyBooks(b)
})

test('Construction counts the fee, hospitality deducts the breakfast', () => {
  const b = statement()
  construct(b, 18, { wood: 7, chair: 2, bread: 3, tomato: 6 })
  host(b, 156, { pie: 1, juice: 1 })
  assert.deepEqual([b.sectors.building, b.sectors.guests, b.gdp], [18, 80, 98])
  verifyBooks(b)
})

test('Only settlements with the mainland move the coin supply', () => {
  const b = statement(1, 100)
  settleCargo(b, 22)
  settleCargo(b, -4)
  trade(b, 50)
  assert.deepEqual(b.cash, { opening: 100, received: 22, spent: 4, closing: 118 })
  assert.equal(b.gdp, 0)
  assert.throws(() => settleCargo(b, -119))
  assert.equal(b.cash.closing, 118)
  verifyBooks(b)
})

test('Reject malformed books, quantities and unknown goods', () => {
  const b = statement()
  for (const n of [0, -1, 0.5, NaN, Number.MAX_SAFE_INTEGER]) assert.throws(() => make(b, 'bread', n))
  assert.throws(() => produce(b, 'no-such-good', 1))
  assert.throws(() => make(b, 'toString'))
  assert.throws(() => value({ unknown: 2 }))
  assert.equal(b.gdp, 0)
  b.sectors.boats++
  assert.throws(() => verifyBooks(b), /Production/)
  b.sectors.boats--
  b.cash.received++
  assert.throws(() => verifyBooks(b), /Cash/)
})

test('Double the price of bread, leaving quantities and other prices fixed', () => {
  const quotes = Object.fromEntries(Object.keys(basket).map((k) => [k, goods[k].base]))
  const next = { ...quotes, bread: quotes.bread * 2 }
  assert.deepEqual(
    [basketCost(quotes), priceLevel(quotes), basketCost(next), priceLevel(next)],
    [58, 100, 70, 120.7],
  )
  assert.equal(inflation(next, quotes), 20.7)
  assert.equal(inflation(quotes, next), -17.1)
  assert.throws(() => priceLevel({ wheat: 3 }))
})

test('The mainland calls every eligible good once per round and never on consecutive days', () => {
  for (const seed of [0, 1, 335, 32767, 34008200]) {
    const calls = Array.from({ length: 90 }, (_, i) => callOn(seed, i + 1))
    for (const [family, size] of [
      ['made', 6],
      ['raw', 9],
    ]) {
      const goods = calls.map((c) => c[family])
      for (let i = 0; i < goods.length; i += size) assert.equal(new Set(goods.slice(i, i + size)).size, size)
      for (let i = 1; i < goods.length; i++) assert.notEqual(goods[i], goods[i - 1])
    }
  }
})

test('Every price is monotone in stock and a split order costs the same', () => {
  assert.equal(Object.keys(goods).length, 56)
  for (const plan of ['routine', 'market', 'works', 'table']) {
    for (const [k, { target }] of Object.entries(goods)) {
      const m = { seed: 335, day: 2, plan }
      let previous = Infinity
      for (let n = 0; n <= 2 * target; n++) {
        const quote = buyPrice(m, k, n)
        assert.ok(quote >= 2 && quote <= previous, k)
        previous = quote
      }
      assert.equal(marketCost(m, k, target, 4), marketCost(m, k, target, 1) + marketCost(m, k, target - 1, 3))
    }
  }
  assert.throws(() => marketCost({ seed: 0, day: 2 }, 'bread', 3, 4))
})

test('A repeat vote tapers off and the mainland premium never stacks', () => {
  const m = { seed: 335, day: 2 },
    good = callOn(m.seed, m.day).made
  assert.equal(buyPrice(m, good, 3), buyPrice({ ...m, plan: 'table' }, good, 3))
  const item = good === 'supper' ? 'pie' : 'supper'
  const prices = [0, 1, 2].map((repeats) => buyPrice({ ...m, plan: 'table', repeats }, item, 3))
  assert.ok(prices[0] > prices[1] && prices[1] > prices[2])
  assert.equal(prices[2], buyPrice(m, item, 3))
})
