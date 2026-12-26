import { readFileSync } from 'node:fs'
import { replay, totals } from '../src/replay.js'
import { plans } from '../src/market.js'
import { sectors } from '../src/ledger.js'

const [plan = 'works', rawDay = '30'] = process.argv.slice(2)
const day = Number(rawDay)
if (!Object.hasOwn(plans, plan) || !Number.isInteger(day) || day < 1 || day > 30) {
  console.error('Usage: node demo/cli.js [works|market|table|routine] [1..30]')
  process.exitCode = 1
} else {
  const run = (name) => {
    const rows = JSON.parse(readFileSync(new URL('../traces/' + name + '.json', import.meta.url), 'utf8'))
    return totals(replay(rows.slice(0, day), name))
  }
  const b = run('routine'),
    a = run(plan)
  const compare = (x, y) => ({ routine: x, selected: y, change: y - x })
  console.log('Eternal Summer · ' + plans[plan] + ' · through day ' + day)
  console.table({
    'Real GDP': compare(b.gdp, a.gdp),
    Wages: compare(b.wages, a.wages),
    Sales: compare(b.trade, a.trade),
    'Closing coins': compare(b.cash.closing, a.cash.closing),
    'Basket cost': compare(b.basket, a.basket),
  })
  console.table(
    Object.fromEntries(
      Object.entries(sectors).map(([k, name]) => [name, compare(b.sectors[k], a.sectors[k])]),
    ),
  )
  console.log('GDP = output − inputs = ' + a.output + ' − ' + a.used + ' = ' + a.gdp)
  const { opening, received, spent, closing } = a.cash
  console.log(
    'Coins = opening + received − spent = ' + opening + ' + ' + received + ' − ' + spent + ' = ' + closing,
  )
}
