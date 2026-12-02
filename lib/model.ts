/** The snapshot's protocol entry: exactly the ten fields the sealed input carries. */
export interface SnapshotProtocol {
  slug: string;
  name: string;
  category: string | null;
  chains: string[];
  tvl_usd: number;
  change_7d: number | null;
  mcap_usd: number | null;
  listed_at: string | null;
  gecko_id: string | null;
  symbol: string | null;
}

/** The whole snapshot document. */
export interface Snapshot {
  as_of: string;
  source: string;
  floor_usd: number;
  protocols: SnapshotProtocol[];
  watchlist: string[];
}

/** The constants shared with the dashboard. */
export interface ModelConstants {
  base_multiple: number;
  growth_weight: number;
  growth_floor: number;
  growth_cap: number;
  maturity_floor: number;
  maturity_range: number;
  maturity_days: number;
  unknown_age_days: number;
  category_tiers: Record<string, number>;
  category_default: number;
  chain_weight: number;
  chain_cap: number;
  momentum_span: number;
  momentum_weight: number;
}

export const MODEL: ModelConstants = {
  base_multiple: 0.25,
  growth_weight: 0.5,
  growth_floor: -60,
  growth_cap: 120,
  maturity_floor: 0.6,
  maturity_range: 0.4,
  maturity_days: 1095,
  unknown_age_days: 365,
  category_tiers: {
    Dexs: 1.25, Lending: 1.25, 'Uncollateralized Lending': 1.25, Derivatives: 1.25,
    Options: 1.15, Yield: 1.15, 'Yield Aggregator': 1.15, 'Leveraged Farming': 1.15,
    'Liquidity Manager': 1.15, Farm: 1.15,
    Bridge: 0.85, 'Cross Chain Bridge': 0.85, Chain: 0.85, Payments: 0.85,
    'Stablecoin Issuer': 0.85, 'Collateral Management': 0.85,
  },
  category_default: 1,
  chain_weight: 0.04,
  chain_cap: 5,
  momentum_span: 240,
  momentum_weight: 0.15,
};

/** The model's version label: the dashboard names it and the rules quote it. */
export const MODEL_VERSION = 'radar-2';

/** A farm step: the action, what it costs, and how long it takes. */
export interface FarmStep {
  text: string;
  cost: string;
  time: string;
}

/** One row of board.json: the ranked board's row. */
export interface BoardRow {
  rank: number;
  slug: string;
  name: string;
  category: string | null;
  chains: string[];
  tvl_usd: number;
  change_7d: number | null;
  mcap_usd: number | null;
  listed_at: string | null;
  gecko_id: string | null;
  symbol: string | null;
  token_status: 'pre-token' | 'live';
  hourly_usd: { base: number; conservative: number; verdict: 'consider' | 'below-bar' } | null;
  age_days: number | null;
  implied_value_usd: number;
  model: Breakdown;
  farm_steps: string[];
}

interface Breakdown {
  base_multiple: number;
  growth_pct: number;
  growth_multiplier: number;
  maturity_multiplier: number;
  category_multiplier: number;
  chain_multiplier: number;
  momentum_multiplier: number;
}

export type RadarRow = BoardRow & { watchlist: boolean };

/** A live-token protocol: it already trades, so the board shows the market's own value, not a model's. */
export interface LiveRow {
  slug: string;
  name: string;
  category: string | null;
  chains: string[];
  tvl_usd: number;
  mcap_usd: number | null;
  change_7d: number | null;
}

/** Everything the dashboard needs: the board, the live set, and the model it runs. */
export interface RadarData {
  as_of: string;
  source: string;
  floor_usd: number;
  model: ModelConstants;
  model_version: string;
  watchlist_size: number;
  board_size: number;
  early_size: number;
  live_size: number;
  live_board_rows: number;
  coverage: {
    total: number;
    board: number;
    live: number;
    live_cex: number;
    pre_token_cex: number;
    cex_total: number;
    watchlist: number;
    early: number;
    consider: number;
    new_listings: number;
  };
  rows: RadarRow[];
  live: LiveRow[];
}

/** Why the snapshot is not one this model can score. */
export class SnapshotError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'SnapshotError';
  }
}

const DAY_MS = 86_400_000;

/** A finite number, else `fallback`. */
function finite(value: unknown, fallback: number): number {
  return typeof value === 'number' && Number.isFinite(value) ? value : fallback;
}

/** A whole day count from `from` to `to`, clamped at zero; null when either date is absent or bad. */
export function ageDays(asOf: string, listedAt: string | null): number | null {
  if (listedAt === null) return null;
  const a = Date.parse(`${asOf}T00:00:00Z`);
  const b = Date.parse(`${listedAt}T00:00:00Z`);
  if (!Number.isFinite(a) || !Number.isFinite(b)) return null;
  return Math.max(0, Math.floor((a - b) / DAY_MS));
}

/** Rank every candidate with the same snapshot-based signals. */
export function impliedValue(protocol: SnapshotProtocol, asOf: string, model: ModelConstants) {
  const age = ageDays(asOf, protocol.listed_at);
  const rawGrowth = finite(protocol.change_7d, 0);
  const growthPct = Math.min(model.growth_cap, Math.max(model.growth_floor, rawGrowth));
  const growth = 1 + (growthPct / 100) * model.growth_weight;
  const maturity = model.maturity_floor + Math.min(age ?? model.unknown_age_days, model.maturity_days) /
    model.maturity_days * model.maturity_range;
  const category = protocol.category !== null && Object.hasOwn(model.category_tiers, protocol.category)
    ? model.category_tiers[protocol.category]! : model.category_default;
  const chains = new Set(protocol.chains).size;
  const diversity = 1 + Math.min(Math.max(chains - 1, 0), model.chain_cap - 1) * model.chain_weight;
  const excess = (rawGrowth - growthPct) / model.momentum_span;
  const momentum = 1 + Math.max(-1, Math.min(1, excess)) * model.momentum_weight;
  const breakdown: Breakdown = {
    base_multiple: model.base_multiple,
    growth_pct: growthPct,
    growth_multiplier: growth,
    maturity_multiplier: maturity,
    category_multiplier: category,
    chain_multiplier: diversity,
    momentum_multiplier: momentum,
  };
  const implied = Math.max(1, Math.round(protocol.tvl_usd * model.base_multiple *
    growth * maturity * category * diversity * momentum));
  return { implied, age, breakdown };
}

/** Whether the snapshot lacks a positive market cap. */
export function isPreToken(p: SnapshotProtocol): boolean {
  return (p.mcap_usd ?? 0) <= 0;
}

const STEP_MINUTES = [[5, 10], [10, 10], [5, 10], [5, 5], [5, 5], [5, 10]] as const;
const STEP_TIMES = STEP_MINUTES.map(([min, max]) => min === max ? `${min} min` : `${min}–${max} min`);
// Sum the six active-time midpoints (42.5 min). Check-in and settlement waits add zero active time.
const ACTIVE_HOURS = Number((STEP_MINUTES.reduce((sum, [min, max]) => sum + (min + max) / 2, 0) / 60).toFixed(4));

function trialCost(tvl: number): number {
  return tvl >= 100_000_000 ? 50 : 25;
}

function hourlyReturn(p: SnapshotProtocol, implied: number): BoardRow['hourly_usd'] {
  if (!isPreToken(p)) return null;
  const allocation = implied * 0.00002;
  const cost = trialCost(p.tvl_usd);
  const base = Number(((0.25 * allocation - cost) / ACTIVE_HOURS).toFixed(2));
  const conservative = Number(((0.05 * allocation - cost) / ACTIVE_HOURS).toFixed(2));
  return { base, conservative, verdict: base >= 5 && conservative > 0 ? 'consider' : 'below-bar' };
}

/** The protocols the board ranks, strongest first, with ranks 1..n. */
export function buildBoard(snapshot: Snapshot, model: ModelConstants = MODEL): BoardRow[] {
  const scored = snapshot.protocols
    .filter((p) => isPreToken(p) && p.category !== 'CEX')
    .map((p) => ({ p, ...impliedValue(p, snapshot.as_of, model) }))
    .sort((a, b) => b.implied - a.implied || (a.p.slug < b.p.slug ? -1 : a.p.slug > b.p.slug ? 1 : 0));
  return scored.map((s, i) => ({
    rank: i + 1,
    slug: s.p.slug,
    name: s.p.name,
    category: s.p.category,
    chains: s.p.chains,
    tvl_usd: s.p.tvl_usd,
    change_7d: s.p.change_7d,
    mcap_usd: s.p.mcap_usd,
    listed_at: s.p.listed_at,
    gecko_id: s.p.gecko_id,
    symbol: s.p.symbol,
    token_status: 'pre-token',
    hourly_usd: hourlyReturn(s.p, s.implied),
    age_days: s.age,
    implied_value_usd: s.implied,
    model: s.breakdown,
    farm_steps: farmSteps(s.p, s.age).map(stepText),
  }));
}

/** A step as one string: its action, then its cost and time, within the gate's 20..600 characters. */
export function stepText(step: FarmStep): string {
  return `${step.text} Cost: ${step.cost}. Time: ${step.time}.`;
}

type Route = readonly [entry: string, check: string, exit: string];

const ROUTES: Record<string, Route> = {
  Dexs: ['Preview a swap between assets you already recognize. Check output, price impact and minimum received',
    'Reconcile the received balance against the quote and revoke any unused approval',
    'Keep the received asset or preview a reverse swap and compare its total cost'],
  Lending: ['Preview a supply-only position in a supported market. Check the asset, variable rate and available liquidity',
    'Check available withdrawal liquidity and any change in the supply rate',
    'Preview a full withdrawal and check that the market has enough liquidity'],
  Derivatives: ['Walk through an order preview. Record funding, margin and liquidation terms before deciding whether to trade',
    'Review the quote again without placing a leveraged order',
    'Clear the draft order and confirm the account has no open exposure'],
  Yield: ['Preview a deposit into a supported vault. Compare share price, fees and withdrawal terms',
    'Check share value and withdrawal terms against your entry notes',
    'Preview redeeming all shares and check any queue or exit fee'],
  'Liquidity Manager': ['Preview a managed liquidity deposit. Review the underlying pair, range, fees and share amount',
    'Check how the underlying asset mix changed and whether the position remains in range',
    'Preview a full redemption and check the amounts of both underlying assets'],
  CDP: ['Simulate collateral and debt in the position preview. Compare liquidation levels at different collateral amounts',
    'Check how a lower collateral price changes the simulated liquidation buffer',
    'Clear the draft and record the repayment and collateral release sequence'],
  'Prediction Market': ['Review a market’s resolution rules, deadline and quoted spread using an order preview',
    'Check the resolution source and whether available liquidity has changed',
    'Clear the draft order and record the settlement conditions'],
  RWA: ['Review asset eligibility, redemption terms and minimum size. Stop if access requires permissions you lack',
    'Check the redemption schedule and any change to access terms',
    'Record the redemption route and any waiting period before considering a deposit'],
  'Stablecoin Issuer': ['Review mint and redeem routes, reserve disclosures and access requirements before committing funds',
    'Compare the mint and redeem quotes and look for fees or access restrictions',
    'Clear the draft and record the redemption path and fee conditions'],
};
const REVIEW_ROUTE: Route = [
  'Read the product documentation and identify any documented user action. Preview it if available',
  'Compare the preview with the documented balances, permissions and exit conditions',
  'Clear drafts and check the account for outstanding approvals or balances',
];

export function farmSteps(p: SnapshotProtocol, age: number | null): FarmStep[] {
  const chain = p.chains[0];
  const network = chain ? ` on ${chain}` : ' after confirming a supported network';
  const capital = trialCost(p.tvl_usd);
  const reviewDays = age === null || age < 180 ? 3 : 7;
  if (!isPreToken(p)) {
    const actions = [
      `Find ${p.name}'s official documentation. Confirm the supported deployment${network}`,
      'Check the token contract and circulating supply against the market cap in the snapshot',
      'Compare recent trading volume, liquidity and quoted spreads across listed markets',
      'Record the market cap, TVL and valuation assumptions in a dated research log',
      `After ${reviewDays} days, review market cap and TVL again and record any material changes`,
      'Check upcoming unlocks and governance proposals. Record which changes would invalidate the valuation scenario',
    ];
    return actions.map((text, i) => ({ text, cost: '$0', time: STEP_TIMES[i]! }));
  }
  const category = p.category ?? '';
  const route = ROUTES[category] ??
    (/yield|vault|farm|curator|allocator/i.test(category) ? ROUTES.Yield! :
      /lending/i.test(category) ? ROUTES.Lending! :
      /options|derivatives|basis trading/i.test(category) ? ROUTES.Derivatives! :
      /collateral|cdp/i.test(category) ? ROUTES.CDP! : REVIEW_ROUTE);
  const trial = [ROUTES.Dexs, ROUTES.Lending, ROUTES.Yield, ROUTES['Liquidity Manager']].includes(route);
  return [
    { text: `Find ${p.name}'s official documentation. Confirm the supported deployment${network} and locate its exit instructions`,
      cost: '$0', time: STEP_TIMES[0]! },
    { text: route[0] + network, cost: '$0 to preview', time: STEP_TIMES[1]! },
    { text: trial
        ? `If the preview and exit terms check out, execute one action with at most $${capital} of principal. Skip it if the minimum exceeds the cap or the quoted fees outweigh the test`
        : 'Record the preview, access requirements and any account permissions. If there is no documented self-serve action, keep this as a research-only entry',
      cost: trial ? `up to $${capital} suggested principal plus displayed fees` : '$0', time: STEP_TIMES[2]! },
    { text: 'Save the quote, network and date in a log. If you transacted, add the transaction ID and actual fees and verify the balance in the app',
      cost: '$0', time: STEP_TIMES[3]! },
    { text: `Set a ${reviewDays}-day check-in. ${route[1]}`,
      cost: '$0 to review', time: `${STEP_TIMES[4]} after ${reviewDays} days` },
    { text: `${route[2]}. If you transact, record the final balance and actual fees in the log`,
      cost: 'displayed network or exit fees if transacting', time: `${STEP_TIMES[5]} plus any settlement wait` },
  ];
}

/** The live-token protocols, by market cap, for the dashboard's Live token view. */
export function liveRows(snapshot: Snapshot): LiveRow[] {
  return snapshot.protocols
    .filter((p) => (p.mcap_usd ?? 0) > 0)
    .sort((a, b) => (b.mcap_usd ?? 0) - (a.mcap_usd ?? 0) || b.tvl_usd - a.tvl_usd)
    .map((p) => ({
      slug: p.slug,
      name: p.name,
      category: p.category,
      chains: p.chains,
      tvl_usd: p.tvl_usd,
      mcap_usd: p.mcap_usd,
      change_7d: p.change_7d,
    }));
}

/** Everything the dashboard renders, from the snapshot. */
export function buildRadar(snapshot: Snapshot, model: ModelConstants = MODEL): { board: BoardRow[]; radar: RadarData } {
  const board = buildBoard(snapshot, model);
  const live = liveRows(snapshot);
  const watchlist = new Set(snapshot.watchlist);
  const rows = board.map((row) => ({ ...row, watchlist: watchlist.has(row.slug) }));
  const liveCex = live.filter((row) => row.category === 'CEX').length;
  const preTokenCex = snapshot.protocols.filter((p) => isPreToken(p) && p.category === 'CEX').length;
  const coverage = {
    total: snapshot.protocols.length,
    board: board.length,
    live: live.length,
    live_cex: liveCex,
    pre_token_cex: preTokenCex,
    cex_total: liveCex + preTokenCex,
    watchlist: rows.filter((row) => row.watchlist).length,
    early: rows.filter((row) => !row.watchlist && row.tvl_usd < snapshot.floor_usd).length,
    consider: rows.filter((row) => row.hourly_usd?.verdict === 'consider').length,
    new_listings: rows.filter((row) => row.age_days !== null && row.age_days <= 90).length,
  };
  const radar: RadarData = {
    as_of: snapshot.as_of,
    source: snapshot.source,
    floor_usd: snapshot.floor_usd,
    model,
    model_version: MODEL_VERSION,
    watchlist_size: coverage.watchlist,
    board_size: coverage.board,
    early_size: coverage.early,
    live_size: live.length,
    live_board_rows: 0,
    coverage,
    rows,
    live,
  };
  return { board, radar };
}

/** The snapshot out of a file's text, refused unless it is the shape the model scores. */
export function parseSnapshot(text: string): Snapshot {
  let raw: unknown;
  try {
    raw = JSON.parse(text);
  } catch {
    throw new SnapshotError('snapshot.json is not JSON');
  }
  if (typeof raw !== 'object' || raw === null || Array.isArray(raw)) throw new SnapshotError('snapshot.json is not a JSON object');
  const o = raw as Record<string, unknown>;
  if (typeof o.as_of !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(o.as_of)) throw new SnapshotError('snapshot.json has no as_of date');
  if (typeof o.source !== 'string') throw new SnapshotError('snapshot.json has no source');
  if (typeof o.floor_usd !== 'number' || !Number.isSafeInteger(o.floor_usd) || o.floor_usd <= 0) throw new SnapshotError('snapshot.json has no floor_usd');
  if (!Array.isArray(o.protocols)) throw new SnapshotError('snapshot.json has no protocols array');
  if (!Array.isArray(o.watchlist) || o.watchlist.some((s) => typeof s !== 'string')) throw new SnapshotError('snapshot.json has no watchlist of slugs');
  const protocols = o.protocols.map((v, i) => {
    if (typeof v !== 'object' || v === null || Array.isArray(v)) throw new SnapshotError(`snapshot.json's protocol ${i} is not an object`);
    const p = v as Record<string, unknown>;
    if (typeof p.slug !== 'string' || typeof p.name !== 'string' || typeof p.tvl_usd !== 'number' || !Number.isFinite(p.tvl_usd)) {
      throw new SnapshotError(`snapshot.json's protocol ${i} lacks a slug, a name or a TVL`);
    }
    return {
      slug: p.slug,
      name: p.name,
      category: typeof p.category === 'string' ? p.category : null,
      chains: Array.isArray(p.chains) ? p.chains.filter((c): c is string => typeof c === 'string') : [],
      tvl_usd: p.tvl_usd,
      change_7d: typeof p.change_7d === 'number' && Number.isFinite(p.change_7d) ? p.change_7d : null,
      mcap_usd: typeof p.mcap_usd === 'number' && Number.isFinite(p.mcap_usd) ? p.mcap_usd : null,
      listed_at: typeof p.listed_at === 'string' ? p.listed_at : null,
      gecko_id: typeof p.gecko_id === 'string' ? p.gecko_id : null,
      symbol: typeof p.symbol === 'string' ? p.symbol : null,
    };
  });
  return {
    as_of: o.as_of,
    source: o.source,
    floor_usd: o.floor_usd,
    protocols,
    watchlist: o.watchlist as string[],
  };
}

/** Why a board is not one the gate will take, or null: coverage, ranks, order, one shared implied value, and farm steps. */
export function boardIssue(board: BoardRow[], snapshot: Snapshot): string | null {
  const slugs = new Set(board.map((r) => r.slug));
  const missing = snapshot.watchlist.filter((s) => !slugs.has(s));
  if (missing.length > 0) return `the board misses ${missing.length} watchlist slug${missing.length === 1 ? '' : 's'}: ${missing.slice(0, 5).join(', ')}`;
  const ranks = board.map((r) => r.rank).sort((a, b) => a - b);
  for (let i = 0; i < ranks.length; i++) if (ranks[i] !== i + 1) return `rank ${i + 1} is ${ranks[i]}`;
  for (let i = 1; i < board.length; i++) if (board[i]!.implied_value_usd > board[i - 1]!.implied_value_usd) return `row ${i + 1} outranks row ${i} on implied value`;
  if (board.length >= 2 && board[0]!.implied_value_usd === board[board.length - 1]!.implied_value_usd) {
    return `all ${board.length} rows share the same implied value $${board[0]!.implied_value_usd}: a board that ranks nothing by value is not a ranking`;
  }
  for (const r of board) {
    const steps = r.farm_steps;
    if (steps.length < 3 || steps.length > 12) return `${r.slug} has ${steps.length} farm steps`;
    for (const s of steps) if (s.length < 20 || s.length > 600) return `${r.slug} has a farm step of ${s.length} characters`;
    if (!Number.isSafeInteger(r.implied_value_usd) || r.implied_value_usd <= 0) return `${r.slug} has implied value ${r.implied_value_usd}`;
  }
  return null;
}

/** A compact data.js: the dashboard's whole dataset as one script, no fetch and no network. */
export function dataScript(radar: RadarData): string {
  return `window.RADAR=${JSON.stringify(radar)};\n`;
}
