## Token Radar v1 report

- Changed `lib/model.ts`, `dashboard/app.js`, `dashboard/index.html`, and `main.ts`. Updated `README.md` and added `rounds/v1-report.md`.
- The board ranks 583 pre-token protocols in descending implied value, with ranks 1–583, all 40 watchlist entries, 347 early finds, and 196 other protocols at or above the floor. It has zero live or CEX rows. The board has 50 new listings and 94 “consider” verdicts.
- Snapshot coverage is 583 ranked + 128 live + 47 pre-token CEX = 758. The Live view includes all 128 live protocols. Its 9 CEX and the 47 excluded pre-token CEX account for all 56 CEX. The Live view also shows total reported market cap.
- The Node 22.23.4 build and assertions passed. The validator output matched the committed report byte for byte. Overall n=128, with mean and median log error of 1.7897 and 1.5821 for radar-2, and 1.7683 and 1.5914 for the baseline.
- The dossier is 782,197 bytes and dashboard source is 33,238 bytes. Both are within their limits.
- Screenshot refresh is deferred to v2. The dossier uses the four existing captures.
