import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { plans } from '../src/market.js'
import { replay, totals } from '../src/replay.js'

const load = (name) => readFileSync(new URL(name, import.meta.url), 'utf8')
const fixture = (plan) => JSON.parse(load('../traces/' + plan + '.json'))
const [header, ...expected] = load('expected.csv')
  .trim()
  .split(/\r?\n/)
  .map((line) => line.split(','))
const copy = (x) => JSON.parse(JSON.stringify(x))

for (const plan of Object.keys(plans)) {
  const rows = fixture(plan)
  const days = replay(rows, plan)
  test(plan + ' matches each of 30 original daily statements', () => {
    const refs = expected.filter((r) => r[0] === plan)
    assert.equal(refs.length, 30)
    assert.equal(days.length, 30)
    for (const [i, b] of days.entries()) {
      const row = { ...b, ...b.sectors, ...b.cash }
      for (const [j, key] of header.entries()) {
        if (j) assert.equal(row[key], Number(refs[i][j]), plan + ' day ' + (i + 1) + ' ' + key)
      }
    }
  })
  test(plan + ' survives a JSON reload at every midnight', () => {
    for (let i = 1; i < rows.length; i++) {
      const left = replay(rows.slice(0, i), plan)
      const right = replay(rows.slice(i), plan, undefined, copy(left.at(-1)))
      assert.deepEqual([...left, ...right], days)
    }
    assert.deepEqual(rows, fixture(plan))
  })
  test(plan + ' rejects skipped or repeated dates and broken cash continuity', () => {
    assert.throws(() => replay(rows.slice(1), plan), /Missing/)
    assert.throws(() => replay([rows[0], rows[0]], plan), /repeated/)
    const broken = copy(days)
    broken[10].cash.opening++
    broken[10].cash.closing++
    assert.throws(() => totals(broken), /opening/)
  })
}

test('Moving construction forward by one day does not fix the sign of the GDP gap', () => {
  const base = fixture('routine'),
    work = fixture('works')
  const built = (rows) => rows.find((d) => d.production.some(([k]) => k === 'construct')).day
  assert.deepEqual([built(base), built(work)], [5, 4])
  const a = replay(base),
    b = replay(work, 'works')
  const gap = (d) => totals(b.slice(0, d)).gdp - totals(a.slice(0, d)).gdp
  assert.deepEqual([gap(16), gap(30)], [27, -92])
  assert.deepEqual([totals(a).wages, totals(b).wages], [1309, 1315])
  assert.equal(totals(b).basket, b.at(-1).basket)
})

test('A local edit changes the ledger while leaving the other recorded decisions fixed', () => {
  const rows = fixture('routine'),
    a = totals(replay(rows))
  rows[2].production.push(['supper', 1, { tomato: 2, sardine: 2, lemon: 1 }])
  rows[3].sales.push(60)
  const b = totals(replay(rows))
  assert.equal(b.gdp - a.gdp, 24)
  assert.equal(b.trade - a.trade, 60)
  assert.equal(b.cash.closing, a.cash.closing)
})
