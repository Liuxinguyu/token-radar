# Token Radar v2 verification

- **Fresh build and determinism.** Node 22.23.4 exited 0 for `/tmp/tr-v2` and `/tmp/tr-v2b`. Byte comparisons matched for all six files: `board.json`, `data.js`, `dossier.json`, `dashboard/app.css`, `dashboard/app.js`, and `dashboard/index.html`.
- **Browser checks.** Headless Chromium ran against `file://` at 1280 × 800 with a 600 ms settle after load or view changes. The workspace sandbox blocked Chromium's initial startup syscall. The approved retry completed all checks.

| View | Verified | Console errors | Page exceptions | Failed requests |
| --- | --- | ---: | ---: | ---: |
| Ranked board | Hero 583 / 40 / 347, plus 94 Consider. Results showed 583 of 583 protocols. | 0 | 0 | 0 |
| Rank-1 detail | Aave V3 at `#protocol/aave-v3` showed a six-step Farm plan and Net $/hour. | 0 | 0 | 0 |
| Live tokens | 128 of 128 protocols and nine CEX badges. | 0 | 0 | 0 |
| Live filtered to CEX | 9 of 128 protocols. The results line and a CEX badge were in the capture viewport. | 0 | 0 | 0 |
| Methodology | Coverage showed 583 ranked + 128 live + 47 pre-token CEX = 758, with 56 CEX overall. | 0 | 0 | 0 |
| New listings | Cohort button active and 50 of 583 protocols. | 0 | 0 | 0 |

- **Screenshots.** All four files passed PNG format and integrity checks. Each differed from its previous version in both bytes and decoded pixels, and each fit within 256 KiB.

| Screenshot | Dimensions | Bytes |
| --- | --- | ---: |
| `1-board.png` | 1280 × 800 | 132,179 |
| `2-detail.png` | 1280 × 800 | 160,136 |
| `3-filtered.png` | 1280 × 800 | 123,819 |
| `4-new.png` | 1280 × 800 | 137,224 |

- **Final rebuild.** After replacing the screenshots, the build into `/tmp/tr-v2c` exited 0. The 772,845-byte dossier fits within 1.5 MiB and embeds byte-for-byte copies of all four new PNGs. The three dashboard source files total 33,238 bytes. The dossier's dashboard text is 33,504 bytes including framing, contains all three sources in full, and fits within 65,536 bytes. The final board, data script, and three dashboard sources still match the first build byte for byte.
- **Board and coverage.** The final board has 583 unique rows, ranks 1–583 in order, non-increasing implied values, all 40 watchlist slugs, zero live rows, and zero CEX rows. An independent partition of the snapshot matched the board and Live view membership and confirmed 583 + 128 + 47 = 758 and 9 + 47 = 56.
- **README cross-check.** The existing README matches the final outputs. The board has 583 ranked protocols, 40 watchlist entries, 347 early finds, 196 other ranked protocols, and 50 new listings including 34 early finds. The coverage counts match, including 128 live, 9 live CEX, 47 pre-token CEX, and 56 total CEX. Recomputed hourly results yield 94 Consider verdicts and a base range of −$30.16/h to +$35,025.52/h. The validation table also matches the fresh build to the documented precision, with a keep decision for radar-2.

## Gaps remaining for v3

None from v2. The planned independent v3 acceptance review is still pending.
