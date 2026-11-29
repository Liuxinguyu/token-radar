# Token Radar v2: 178 ranked pre-token protocols, 40 watchlist, 138 early finds, 24 live tokens — implied values from a $50M-floor DeFiLlama snapshot

[![make.fun Token Radar](https://make.fun/badge/token-radar-01.svg)](https://make.fun/bounty/token-radar-01)
[![Token Radar rank](https://make.fun/badge/token-radar-01/Liuxinguyu/token-radar/rank.svg)](https://make.fun/bounty/token-radar-01/leaderboard)
[![Token Radar rewards](https://make.fun/badge/token-radar-01/Liuxinguyu/token-radar/reward.svg)](https://make.fun/bounty/token-radar-01)

Token Radar ranks protocols that record no token in the sealed input. Open any row to see the signal breakdown and a six-step farm plan with suggested trial costs, time estimates, and an exit check. Use the Early finds filter to focus on below-floor candidates, or New listings for the 26 protocols first tracked within 90 days of the snapshot. The Fastest movers strip on the board surfaces the top 5 protocols by 7-day TVL change. The Live tokens tab shows recorded market caps for the top 24 non-exchange protocols with positive market caps. The Methodology tab breaks the board down by category (protocol count, total and average implied value, share of board) and by chain (top 8 chains by board protocols).

## Run locally

From this repository root, with Node 22.18 or later:

```bash
mkdir -p /tmp/tr-out && MAKEFUN_OUTPUT_DIR=/tmp/tr-out node main.ts --input /home/hatch/workspace/goals/web3/files/makefun-build-packs/work/kits-new/token-radar/token-radar-01-kit/input/snapshot.json
```

Open `/tmp/tr-out/dashboard/index.html` in a browser. The page loads the sibling `data.js` directly from disk. The CLI also accepts the snapshot directory and defaults to `/input` and `/output` in the grader.

## radar-2 model

`Implied USD = max(1, round(TVL × base × growth × maturity × category × chain diversity × tail momentum))`

| Term | Rule |
| --- | --- |
| Base | 0.25 × recorded TVL anchors the estimate. |
| Growth | `1 + 0.50 × clamp(change_7d, −60, 120) / 100` gives 0.70–1.60×. Missing change uses zero. |
| Maturity | `0.60 + 0.40 × min(tracked days, 1095) / 1095` gives 0.60–1.00×. Missing tracked age uses 365 days. |
| Category | 1.25× for Dexs, Lending, Uncollateralized Lending and Derivatives, including the snapshot’s perps category proxy. 1.15× for Options, Yield, Yield Aggregator, Leveraged Farming, Liquidity Manager and Farm. 0.85× for Bridge, Cross Chain Bridge, Chain, Payments, Stablecoin Issuer and Collateral Management. Other categories use 1.00×. |
| Chain diversity | `1 + 0.04 × max(0, min(distinct chains, 5) − 1)` gives 1.00–1.16×. |
| Tail momentum | `1 + 0.15 × clamp((raw change − clamped change) / 240, −1, 1)` gives 0.85–1.15× and only activates outside the growth clamp. |

Category weights encode a qualitative launch-precedent assumption. Implied value is a launch scenario, with no estimated probability or wallet-level payout. Trial budgets and check-in windows are plan parameters. Confirm supported workflows and actual fees in the protocol’s own documentation and interface.

## Data

The sealed DefiLlama snapshot is dated **2026-11-14** and contains 758 protocols tracked at $5M TVL or above. The $50M floor defines the house watchlist. The board keeps every watchlist slug and adds up to 160 high-scoring, below-floor records with no market cap, CoinGecko ID, or symbol. The early screen excludes visible version markers, exchange names, and wrapped, staked, or bridged product categories. The sealed records omit parent-protocol relationships, so some product relationships may be invisible.

## Files

- `main.ts` reads the snapshot, validates the board, and writes the output bundle.
- `lib/model.ts` contains candidate selection, scoring, and farm plans.
- `dashboard/` contains the offline board, detail, live-token, and methodology views.
- `screenshots/` contains Chromium captures of the board, detail, filtered and new-listings views.
- `vendor/makefun-board.ts` builds the make.fun dossier.
- Generated `board.json` contains ranked rows and plans. Generated `data.js` supplies the dashboard. Generated `dossier.json` packages dashboard source and screenshots for judging.
- `LICENSE` contains the MIT license.
