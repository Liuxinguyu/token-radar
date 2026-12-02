# Token Radar v3 · 583 ranked pre-token protocols from the 2026-11-14 DeFiLlama snapshot

[![make.fun Token Radar](https://make.fun/badge/token-radar-01.svg)](https://make.fun/bounty/token-radar-01)
[![Token Radar rank](https://make.fun/badge/token-radar-01/Liuxinguyu/token-radar/rank.svg)](https://make.fun/bounty/token-radar-01/leaderboard)
[![Token Radar rewards](https://make.fun/badge/token-radar-01/Liuxinguyu/token-radar/reward.svg)](https://make.fun/bounty/token-radar-01)

Token Radar ranks 583 pre-token protocols by implied value. Open any ranked row for its signal breakdown, six-step farm plan, and hourly return scenarios. Use Early finds for below-floor protocols outside the watchlist or New listings for the 50 ranked protocols first tracked within 90 days of the snapshot. Fastest movers shows the top 5 by 7-day TVL change. The Live tokens tab shows all 128 protocols with positive reported market caps, including 9 centralized exchanges (CEX). Methodology summarizes the board by category and by chain.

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

Category weights encode a qualitative launch-precedent assumption. Implied value is a scenario for comparison with other protocols and, where available, recorded market caps. Trial budgets and check-in windows are plan parameters.

## Data

The sealed DefiLlama `/protocols` snapshot was fetched on **2026-11-14 at 01:18:33 UTC** and contains 758 protocols tracked at $5M TVL or above. The watchlist floor is $50M. The 758 protocols split into 583 ranked pre-token protocols, 128 live protocols (including 9 CEX), and 47 pre-token CEX. The board excludes all 56 centralized exchanges (9 live + 47 pre-token) because they fall outside the scope of token-launch research.

A positive reported market cap classifies a protocol as live. The other 630 protocols count as pre-token, including zero, negative and missing caps. The 583 ranked rows include 40 watchlist entries, 347 early finds below the floor and outside the watchlist, and 196 other pre-token protocols at or above the floor. New listings total 50, including 34 early finds.

## Validation

Run `node scripts/validate.mjs` with Node 22 to regenerate [the full report](scripts/validation.json), including both models' per-family means. The script uses the shipped radar-2 model and the same sealed snapshot. The error metric is `|ln(implied value / market cap)|` across protocols with positive reported market cap. The base-only baseline is `max(1, round(TVL × 0.25))`.

| Evaluation | n | radar-2 mean | radar-2 median | Baseline mean | Baseline median |
| --- | ---: | ---: | ---: | ---: | ---: |
| Overall | 128 protocols | 1.7897 | 1.5821 | 1.7683 | 1.5914 |
| Across family means | 85 families | 1.7043 | 1.6262 | 1.7042 | 1.6988 |
| Walk-forward train, before 2026-01-01 | 86 protocols | 1.6409 | 1.4437 | 1.6296 | 1.3937 |
| Walk-forward test, on or after 2026-01-01 | 9 protocols | 2.1901 | 2.3681 | 2.1583 | 1.9402 |

Families use category × first chain. Of the 85 families, 65 have one protocol. The model has no fitted parameters, so leave-one-family-out cannot refit. This is a grouped error evaluation. The walk-forward comparison scores both date cohorts with the same fixed model and baseline. The 33 undated protocols appear in the overall and grouped results. The small test cohort (n=9) limits interpretation.

**Keep radar-2.** Replacement requires a reduction of more than 10% in mean error versus the baseline. Radar-2’s overall mean error is 1.2% higher and its median is slightly lower.

## Net $/hour

`Net $/hour = (P(airdrop) × 0.00002 × implied value − trial cost) / 0.7083`. The scenario assumes a single active farmer gets 0.002% of implied token value, an airdrop probability of 25% in the base case and 5% in the conservative case, a trial cost of $50 at TVL of $100M or more and $25 below it, and 42.5 active minutes (0.7083 hours). The six step midpoints are 7.5 + 10 + 7.5 + 5 + 5 + 7.5 minutes. Check-in and settlement waits add zero active minutes.

Results are rounded to cents and retain negative returns. The **consider** verdict requires at least +$5/h in the base case and a positive conservative result. In this snapshot, 94 of 583 ranked pre-token rows qualify. Base results range from −$30.16/h to +$35,025.52/h.

## Files

- `main.ts` reads the snapshot, validates the board, and writes the output bundle.
- `lib/model.ts` contains scoring, research and farm plans, and hourly scenarios.
- `scripts/validate.mjs` evaluates the shipped model against reported market caps.
- `dashboard/` contains the offline board, detail, live-token, and methodology views.
- `screenshots/` contains Chromium captures of the board, detail, filtered and new-listings views.
- `vendor/makefun-board.ts` builds the make.fun dossier.
- Generated `board.json` contains ranked rows and plans. Generated `data.js` supplies the dashboard. Generated `dossier.json` packages dashboard source and screenshots for judging.
- `LICENSE` contains the MIT license.
