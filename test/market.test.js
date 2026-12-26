import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { plans, roundTrip } from '../src/market.js'
import { village } from '../src/replay.js'

test('Ten loaves cost 170 coins and sell back for 119 in this example', () => {
  const { cost, recovered, net } = roundTrip({ seed: 335, day: 2, plan: 'works' }, 'bread', 12, 10)
  assert.deepEqual([cost, recovered, net], [170, 119, -51])
})

test('All 20,525 round trips in the four test runs keep a spread', () => {
  let checked = 0
  for (const plan of Object.keys(plans)) {
    const rows = JSON.parse(readFileSync(new URL('../traces/' + plan + '.json', import.meta.url), 'utf8'))
    for (const row of rows) {
      const current = {
        seed: village.seed,
        day: village.startDay + row.day - 1,
        plan: row.day === 1 ? plan : 'routine',
      }
      for (const [k, stock] of Object.entries(row.onHand)) {
        for (let units = 1; units <= stock; units++) {
          const { cost, paid, bids, recovered, net } = roundTrip(current, k, stock, units)
          assert.equal(
            paid.reduce((a, b) => a + b),
            cost,
          )
          assert.equal(
            bids.reduce((a, b) => a + b),
            recovered,
          )
          assert.equal(net, recovered - cost)
          assert.ok(net < 0, plan + ' day ' + row.day + ' × ' + units + ' ' + k)
          assert.ok(paid.every((price, i) => price > bids.at(-1 - i)))
          checked++
        }
      }
    }
  }
  assert.equal(checked, 20525)
})
