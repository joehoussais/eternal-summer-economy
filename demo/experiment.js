import { recipes, goods } from '../src/catalog.js'
import { statement, make, trade, verifyBooks } from '../src/ledger.js'

const numberFormat = new Intl.NumberFormat('en-US')
export const amount = (n) => numberFormat.format(n)
export const signed = (n) => (n < 0 ? '−' : n > 0 ? '+' : '') + amount(Math.abs(n))
export const tone = (n) => (n < 0 ? 'neg' : n > 0 ? 'pos' : '')
export const byId = (id) => document.getElementById(id)
export function track(input) {
  input.style.setProperty('--percent', (100 * (input.value - input.min)) / (input.max - input.min) + '%')
}
export function experiment() {
  const recipe = byId('recipe'),
    batch = byId('batch'),
    price = byId('resale')
  const pair = (label, n) => '<div class="pair"><span>' + label + '</span><b>' + n + '</b></div>'
  for (const k of Object.keys(recipes)) recipe.add(new Option(goods[k].label, k))
  for (let i = 1; i <= 12; i++) batch.add(new Option(i, i))
  recipe.value = 'supper'
  function update() {
    const item = recipe.value,
      n = +batch.value,
      p = +price.value
    const b = statement()
    make(b, item, n)
    trade(b, p * n)
    trade(b, p * n)
    verifyBooks(b)
    track(price)
    byId('each').textContent = p + ' coins'
    byId('receipt').textContent = n + ' × ' + goods[item].label + ' · coins'
    byId('inputs').innerHTML =
      pair('Output at base prices', amount(b.output)) +
      Object.entries(recipes[item])
        .map(([k, q]) => pair(q * n + ' × ' + goods[k].label, '−' + amount(q * n * goods[k].base)))
        .join('')
    byId('newValue').innerHTML = pair('Real GDP added', signed(b.gdp))
    byId('sale').innerHTML =
      pair('Two sales at ' + amount(n * p) + ' each', amount(b.trade)) + pair('Extra GDP from resale', '0')
    byId('explain').textContent =
      'The inputs were counted when they were produced. Making ' +
      (n > 1 ? 'these goods' : 'this item') +
      ' adds ' +
      amount(b.gdp) +
      ' coins of value. Selling twice moves coins between owners.'
  }
  recipe.onchange = () => {
    price.value = Math.round(goods[recipe.value].base * 1.35)
    update()
  }
  batch.onchange = price.oninput = update
  update()
}
