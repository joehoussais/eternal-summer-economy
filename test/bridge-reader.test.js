import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'

const runs = JSON.parse(readFileSync(new URL('../traces/bridge.json', import.meta.url), 'utf8'))
const columns = [
  'day', 'deliveries', 'stock', 'price', 'crew', 'wage', 'arrivals', 'land',
  'interest', 'debt', 'defaults', 'built', 'rooms', 'income', 'basket',
].sort()

test('Public crossing records contain only the daily numeric totals used by the reader', () => {
  assert.deepEqual(Object.keys(runs).sort(), ['ferry', 'long', 'open', 'short'])
  for (const days of Object.values(runs)) {
    assert.equal(days.length, 30)
    for (const [i, row] of days.entries()) {
      assert.deepEqual(Object.keys(row).sort(), columns)
      assert.ok(Object.values(row).every(Number.isFinite))
      assert.equal(row.day, i + 1)
      assert.ok(row.built >= 0 && row.built <= 100)
    }
  }
})

test('All four crossings start with the same four days before the closure', () => {
  for (const days of Object.values(runs)) assert.deepEqual(days.slice(0, 4), runs.open.slice(0, 4))
})
