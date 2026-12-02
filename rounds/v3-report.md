# Token Radar v3 independent acceptance

**GO for handover to commit.** All ten acceptance checks and all seven local kit gate checks passed. Node 22.23.4 built the sealed snapshot into fresh directories at `/tmp/tr-v3` and `/tmp/tr-v3b`.

## Reverse checks

1. **PASS — Board partition.** An independent script read the raw snapshot, `board.json`, and `data.js`. It partitioned all 758 snapshot slugs using positive reported market cap and the exact `CEX` category. The board slug set equaled the full pre-token non-CEX set of 583, with zero live rows and zero CEX rows.
2. **PASS — Coverage on all three surfaces.** Generated `data.js`, rendered Methodology Coverage, and README Data agree on 583 ranked + 128 live + 47 pre-token CEX = 758 and 9 live CEX + 47 pre-token CEX = 56. The 583 ranked rows split into 40 watchlist, 347 early finds, and 196 other ranked protocols.
3. **PASS — Live data and rendering.** The generated live array contains exactly the snapshot's 128 positive-cap slugs, including nine CEX. Headless Chromium displayed 128 of 128 rows and nine CEX badges. Selecting CEX displayed 9 of 128. Both workspace-sandbox starts failed with `shutdown: Operation not permitted`, including the `--no-sandbox` retry. The approved local run outside the workspace sandbox exited 0.
4. **PASS — Screenshot freshness.** Fresh 1280 × 800 Chromium captures of the board, Aave V3 detail, Live filtered to CEX, and New listings each matched the corresponding repository PNG byte for byte. The captured board displayed 583 ranked, 40 watchlist, 347 early finds and 94 Consider. The Live capture displayed 128 live, nine CEX and 9 of 128 filtered results. New listings displayed 50 of 583. Every repository PNG differs from pre-v3 HEAD `88ef735` in both file bytes and decoded pixels.
5. **PASS — Complete dashboard source.** Dashboard files total 33,238 bytes. Dossier text is 33,504 UTF-8 bytes including framing, under 65,536. All three source blocks contain the full contents of `app.css`, `app.js`, and `index.html`.
6. **PASS — Determinism.** `diff -qr /tmp/tr-v3 /tmp/tr-v3b` exited 0 with no differences across `board.json`, `data.js`, `dossier.json`, all three dashboard files, and all four copied screenshots.
7. **PASS — Watchlist.** All 40 of 40 slugs from the sealed watchlist occur in the fresh board.
8. **PASS — P1 and P2.** `node scripts/validate.mjs` reproduced the committed `scripts/validation.json` byte for byte. Generated dashboard validation matches the corresponding report fields. The README's four metric rows match to four decimals. Overall n=128, grouped n=85 families with 65 singletons, and walk-forward n=86 train, 9 test, and 33 undated. Radar-2 stays **keep** with mean error 1.2% higher than baseline. Recomputing both hourly scenarios from each board row's implied value and snapshot TVL reproduced all stored results and verdicts. The README matches 94 of 583 Consider and the base range of −$30.16/h to +$35,025.52/h.
9. **PASS — Extra reverse checks.**
   - **(a) Farm steps.** All 583 rows have six strings, 3,498 total. Trimmed lengths run from 124 to 243 characters.
   - **(b) Slugs.** All 583 board slugs exist in the snapshot, are unique, and meet the gate's length and whitespace constraints.
   - **(c) Offline dashboard.** Zero HTTP(S) addresses in HTML attribute values, CSS, inline style or import contexts, or JavaScript module specifiers. The source receipt URL renders as visible Methodology text.
   - **(d) Screenshot integrity and limits.** The four files in the table below all decoded and passed PNG integrity checks, with valid names and dimensions. All meet both the kit limits and the tighter round-plan limits.
   - **(e) Dossier.** The 772,845-byte artifact fits within 1.5 MiB and embeds the four exact PNGs. A direct `buildDossier('/tmp/tr-v3', {text_max_bytes: 65536})` call reproduced it byte for byte, independently of the two `main.ts` runs.
   - **(f) README.** Title, intro, Data, Validation, and Net $/hour match the sealed source and fresh outputs. The snapshot is 2026-11-14 at 01:18:33 UTC, with a $5M snapshot threshold and $50M watchlist floor. The board has 50 new listings within 90 days, including 34 early finds, and the rendered movers strip shows five protocols.
   - **(g) Mid-board detail.** Rank 300, Decibel (`#protocol/decibel`), rendered six farm steps. Across board, both detail views, Live, the CEX filter, New listings, and Methodology, Chromium recorded zero console errors, page exceptions, or failed requests.
10. **PASS — Classification judgment risk.** Rank 1 `aave-v3` (Lending) and rank 4 `binance-staked-eth` (Liquid Staking) both have `mcap_usd: null` in the sealed snapshot. Both are outside its watchlist. The classification follows the entry's positive-market-cap rule applied to snapshot records and the kit RULES' distinction between the watchlist and the wider board. The associated tokens trade, so the judge may still scrutinize these rows under criterion 2. The classification uses snapshot fields without name-based exclusions.

| Screenshot | Dimensions | Current bytes | Pre-v3 HEAD bytes |
| --- | --- | ---: | ---: |
| `1-board.png` | 1280 × 800 | 132,179 | 129,944 |
| `2-detail.png` | 1280 × 800 | 160,136 | 158,994 |
| `3-filtered.png` | 1280 × 800 | 123,819 | 133,227 |
| `4-new.png` | 1280 × 800 | 137,224 | 138,210 |

## Kit gate

| Gate row | Result and evidence |
| --- | --- |
| `dashboard_files` | **PASS.** Three regular, validly named files including index.html, CSS, and JS, totaling 33,238 bytes. Network-address check passed. |
| `board_file` | **PASS.** UTF-8 JSON with 583 valid rows, 955,840 bytes, nonempty names, and positive integer implied USD values within the cap. |
| `sorted_by_value` | **PASS.** Ranks are exactly 1–583. All 583 implied values are distinct and descend from $4,971,715,733 to $727,032. |
| `coverage` | **PASS.** All 40 sealed watchlist slugs appear. |
| `farm_steps` | **PASS.** All rows satisfy the gate's count and trimmed-length bounds. |
| `screenshots` | **PASS.** Four whole PNGs, each below 512 KiB, with long side 1280 and short side 800. |
| `dossier_matches` | **PASS.** Exact direct rebuild match at 772,845 bytes. |

## Final checklist from the round plan

- [x] Board has 583 rows, continuous ranks, descending implied values, and 40/40 watchlist coverage.
- [x] Coverage totals 758 and CEX totals 56, consistent across generated data, Methodology, and README.
- [x] Live view has 128 rows, including nine CEX with badges and a working CEX filter.
- [x] P1 still uses 128 live samples and retains radar-2.
- [x] P2 Consider count is 94 on the 583-row board and matches README.
- [x] Board, Live, and Methodology render with zero console errors. Dossier and dashboard text meet both size limits.
- [x] Four refreshed screenshots fit the limits and match fresh captures.
- [ ] Two builds are byte-identical. The combined checklist item remains open for the remote `main` push after handover.
- [x] Build-only round. No submit, package, bundle, make.fun CLI, or kit `curl|tar` command ran.

## Fixes and handover

No entry defects were found. No source or screenshot fixes were needed. Validation regeneration produced identical bytes, and `git diff --check` passed. The kit and snapshot were read-only throughout. All three rounds have reports. **GO for handover to commit.** Commit and push remain pending.
