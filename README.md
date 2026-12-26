# Eternal Summer · The village economy

[**Play the 3D game**](https://eternal-summer-theta.vercel.app/) &nbsp; · &nbsp; [**Replay the vote**](https://joehoussais.github.io/eternal-summer-economy/) &nbsp; · &nbsp; [**Try to corner the market**](https://joehoussais.github.io/eternal-summer-economy/#shop)

In Eternal Summer, your friends keep working, eating and spending money after they log off. What happens if everyone takes a day to help build a table?

We ran the same six-person village four times on December 26, 2026. Only the first day's vote changed. With a work party, the long table was ready **a day early**. By [day 16](https://joehoussais.github.io/eternal-summer-economy/#works-16), the village had produced 27 coins more than usual. By [day 30](https://joehoussais.github.io/eternal-summer-economy/#works-30), it had produced **92 less**. Workers took home six more coins.

<a href="https://joehoussais.github.io/eternal-summer-economy/#works-4"><img src="demo/quay.png" width="620" alt="Interactive replay of a seaside village. Blue crates count fish, red crates count crops and the long table appears on the square when construction finishes."></a>

*The miniature above visualizes the ledger. [Open the game](https://eternal-summer-theta.vercel.app/) to walk through the village.*

| First day's vote | Table ready | Real GDP | Wages | Sales | Coins left in the village |
| :--- | ---: | ---: | ---: | ---: | ---: |
| Usual routine | Day 5 | 5,480 | 1,309 | 8,827 | 5,059 |
| [Work party](https://joehoussais.github.io/eternal-summer-economy/#works-4) | Day 4 | 5,388 | 1,315 | 8,699 | 4,960 |
| [Long lunch](https://joehoussais.github.io/eternal-summer-economy/#table-30) | Day 5 | 5,505 | 1,327 | 8,877 | 5,086 |
| [Market morning](https://joehoussais.github.io/eternal-summer-economy/#market-30) | Day 5 | 5,376 | 1,288 | 8,722 | 5,042 |

The figures cover 30 days in one test village. A different village can get a different result.

## What if the bridge closes?

[Compare the crossings](https://joehoussais.github.io/eternal-summer-economy/bridge.html) for a hotel under construction on the quay. Close the bridge for three days or two weeks, then try the longer closure with an emergency ferry. Compare each day with the open bridge and check when the first guests arrive.

The [daily figures](traces/bridge.json) cover four versions of one fictional project. The reader displays recorded totals. It contains no simulation rules. Room receipts count coins paid by guests before costs.

## What you can run

This is the open-source **economics module** of Eternal Summer. It includes the pricing rules, production accounts, 56 goods, 23 recipes and an interactive replay. The full game, its art, multiplayer server and the code that decides what villagers do remain private.

The [four vote files](traces/) hold one row per day. Each row lists production batches, sales, wages, cash settlements, cargo values and the closing stocks of seven goods. Day one in the replay is day two in the game. The game generated the decisions in a test village, without player saves. The public code calculates their consequences. Edit an order or a recipe to try a different assumption. Later decisions stay fixed in a replay.

Use Node.js 22 or later. No package install, build, account or API key is needed.

```sh
git clone https://github.com/joehoussais/eternal-summer-economy.git
cd eternal-summer-economy
node --test
node demo/cli.js works 16
node demo/cli.js works 30
```

The first argument selects `routine`, `works`, `table` or `market`. The second selects day 1 through 30. To run the illustration locally, serve this directory with `python3 -m http.server 8000 --bind 127.0.0.1` and open [localhost](http://127.0.0.1:8000/).

## What counts as production?

Two sardines, two tomatoes and a lemon are worth 20 coins at base prices. Fish soup is worth 44. If the ingredients were produced yesterday, [cooking today](https://joehoussais.github.io/eternal-summer-economy/#kitchen) adds 24 to real GDP. Selling the bowl twice adds 120 in sales at 60 coins a sale, and zero to GDP.

```js
import { statement, make, trade, verifyBooks } from './src/ledger.js'

const today = statement()
make(today, 'supper')
trade(today, 60)
trade(today, 60)
verifyBooks(today)
console.log(today.gdp, today.trade) // 24 120
```

## Can you buy all the bread and sell it back for more?

Each purchase leaves fewer loaves on the shelf, so the next one can cost more. The quay prices each loaf again as you put it back. A first-time seller gets a lower bid at the same stock level.

```js
import { roundTrip } from './src/market.js'

const market = { seed: 335, day: 2, plan: 'works' }
const lot = roundTrip(market, 'bread', 12, 10)
console.log(lot.cost, lot.recovered, lot.net) // 170 119 -51
```

The [market test](test/market.test.js) tries every available quantity of every basket good at each of the 120 closes. None of the 20,525 round trips makes a profit under the test conditions. The seller has no bonuses, no prior deliveries and no change of skill during the sale.

## How to check it

- [Production](src/ledger.js) uses constant prices. Gross output minus inputs must equal the sum of value added across six sectors. For the work party, 8,701 − 3,313 = 5,388.
- [Money](src/replay.js) moves between villagers in local trades. Payments to and from the mainland change the supply. The same run closes with 5,311 + 3,903 − 4,254 = 4,960 coins.
- [Prices](src/market.js) respond to stocks, daily demand and votes. The index tracks a fixed basket of seven goods. The calculation uses actual basket costs before rounding the inflation rate.
- [Reference results](test/expected.csv) come from the full game. The tests compare the public calculation with each day's totals and repeat the replay after a JSON save and reload at every midnight.

In [Eternal Summer](https://eternal-summer-theta.vercel.app/), choose **Just visit** or resume with **Play**. Press **G** or open **Menu → Village stats & votes → Try 30 days** to run a fresh forecast in your own village.

[MIT license](LICENSE) for the contents of this repository.
