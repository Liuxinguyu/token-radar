# Token Radar v3 — 讨论轮次计划（铁律：至少 3 轮才交版）

任务：按用户已定 CEX 口径做 v3。主榜只排 pre-token 非 CEX；live/CEX 行不删数据，
保留在 P3 Coverage 会计板（758 全量对得上快照）与 Live 分组/筛选里；标题、hero 与版面数字同步改。
上一版已提交 Kind Echo（entry 01a22b26）。只建不提交。

## 快照实测基数（2026-12-03，Node 22.23.4 实测，非编造）
- 快照 758 行：live（mcap>0）128，pre-token 630；CEX 共 56（其中 live 9、pre-token 47）。
- 新主榜 = pre-token 且非 CEX = **583 行**；观察名单 40 条全部是 pre-token 非 CEX，主榜仍 40/40。
- Coverage 会计恒等式：583（主榜）+ 128（live，含 9 个 CEX-live）+ 47（pre-token CEX）= 758；
  另：CEX 合计 56 = 9 + 47。
- 基线（改前 HEAD 88ef735）构建已跑通：758 行、consider 114 条、dossier 781,736 字节。

## v1 目标 — 最小可提交版本
- `lib/model.ts`：`buildBoard` 只收 pre-token 且 category !== 'CEX'（583 行，rank 1..583 连续，
  implied 降序）；`liveRows` 改为全部 128 条 live（含 9 CEX），按 mcap 降序，不再截 24 条、不再排除 CEX；
  `RadarData` 新增 `coverage` 对象（total 758、board 583、live 128、live_cex 9、pre_cex 47、cex_total 56、
  watchlist 40、early N、consider N），`buildRadar` 实算；`boardIssue` 保持观察名单 40/40 校验。
- `dashboard/app.js` + `index.html`：主榜 hero/眉题改为 PRE-TOKEN 口径，统计改为 583 / 40 / early N /
  consider N；cohort 按钮去掉 Live 档（主榜已无 live 行）；Live 视图展示全部 128 条、CEX 行打 CEX 徽章、
  统计含 CEX 数；Methodology Coverage 节写出 758 会计恒等式（每个数字有来源收据：快照日期/来源/floor）。
- `main.ts`：stdout 行改为新口径计数；`data.js` 带 coverage。
- `README.md`：数字同步（583 主榜、758 会计、128 live、56 CEX、consider 数以实测为准）。
- 验收：`main.ts` 跑通、board.json 583 行、Coverage 对账、dossier ≤ 1.5 MiB 且 dashboard 文本 ≤ 65,536 字节。

## v2 目标 — 逐项回应缺口
- 回应 v1 验收发现的每一项缺口（逐条打勾或写明不改的理由）。
- 数字复核：board.json 行数、rank 连续性、implied 降序、观察名单 40/40、early/consider/new-listings
  计数全部用脚本重算，不靠肉眼；README 与版面数字逐项对表。
- 两次运行字节一致（grader 跑两次须相同输出）；dashboard 三视图（board/live/model）无控制台报错；
  758 行→583 行渲染实测。
- 截图重拍 4 张（数字变了必须重拍；长边 ≤1280px，每张 ≤256KiB；board/detail/filtered/new 四视图，
  其中 filtered 或 live 视图须能看出 CEX/live 被保留在 Live 分组里）。

## v3 目标 — 独立验收与反向挑错
- 独立验收：按硬门槛逐项过（见下），任一不通过退回。
- 反向挑错：至少从以下扣分点逐项证伪或修复——
  1. 主榜混入 live 或 CEX 行（judge 标准 2：主榜须分离已发币；混入即扣分）。
  2. Coverage 会计对不上 758（数字与代码/截图不一致，judge 标准 1 直接扣分）。
  3. Live 视图仍截 24 条或仍排除 CEX（与“live/CEX 保留在 Live 分组”口径矛盾）。
  4. 截图过期（仍显示 758 行或含 live 行），截图与代码不一致。
  5. dashboard 源码超 65,536 字节导致 dossier 截断，judge 读到残缺源码。
  6. 两次运行输出字节不一致（grader 两次运行须相同）。
  7. 观察名单 40/40 丢失（gate coverage 项直接判 invalid）。
  8. P1 验证 / P2 $/小时数字在改版后未重算或与 README 脱节（114 consider 是 630 口径下的数，
     583 口径须重算）。
- 交版前 4 项检查：≥3 轮且每轮有记录；硬门槛全过；无未关闭高优先级问题。

## 硬门槛（交版前逐项打勾）
- [ ] board.json 583 行，rank 1..583 连续，implied 降序，观察名单 40/40
- [ ] Coverage：583 + 128 + 47 = 758；CEX 56 = 9 + 47；版面/Methodology/README 三处一致
- [ ] Live 视图 128 行（含 9 CEX，CEX 有徽章/可筛）
- [ ] P1 验证数字不变（验证样本仍为 128 live，radar-2 keep 结论不变）或重算后更新
- [ ] P2 consider 数按 583 口径重算并同步
- [ ] dashboard 三视图无控制台报错；dossier ≤ 1.5 MiB；dashboard 文本 ≤ 65,536 字节
- [ ] 截图 4 张重拍，尺寸/大小合规，内容与新版一致
- [ ] 两次构建字节一致；git push 到远端 main
- [ ] 只建不提交：未跑任何 submit/package/bundle 命令
