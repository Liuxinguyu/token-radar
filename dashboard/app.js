'use strict';

const radar = window.RADAR;
const root = document.querySelector('main');
const money = new Intl.NumberFormat('en-US', {
  style: 'currency', currency: 'USD', notation: 'compact', maximumFractionDigits: 2,
});
const whole = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 0 });
const percent = new Intl.NumberFormat('en-US', { maximumFractionDigits: 2, signDisplay: 'exceptZero' });
const multiplier = new Intl.NumberFormat('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 4 });
const states = { board: { sort: 'rank' }, live: { sort: 'mcap_usd' } };
const defaults = { query: '', category: '', chain: '', min: '', cohort: '' };
Object.values(states).forEach((state) => Object.assign(state, defaults));

const escape = (value) => String(value).replace(/[&<>"']/g, (char) =>
  ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[char]);
const dollars = (value) => value === null ? 'Unreported' : money.format(value);
const categoryOf = (row) => row.category ?? 'Uncategorized';
const cohortOf = (row) => row.watchlist ? 'Watchlist' : row.tvl_usd < radar.floor_usd ? 'Early find' : 'Pre-token';
const hourly = new Intl.NumberFormat('en-US', {
  style: 'currency', currency: 'USD', signDisplay: 'exceptZero', minimumFractionDigits: 2,
});
/** First tracked within 90 days of the snapshot: the new-listings cohort. */
const isNew = (row) => row.age_days !== null && row.age_days !== undefined && row.age_days <= 90;
const factor = (value) => '×' + multiplier.format(value);
document.querySelector('#snapshot').textContent = 'SNAPSHOT / ' + radar.as_of;

function options(values, selected, label) {
  const choices = [...new Set(values)].sort((a, b) => a.localeCompare(b));
  return '<option value="">' + label + '</option>' + choices.map((value) =>
    `<option value="${escape(value)}" ${selected === value ? 'selected' : ''}>${escape(value)}</option>`).join('');
}

function chainBadges(chains) {
  if (!chains.length) return '<span class="muted">Unreported</span>';
  return `<span class="chain" title="${escape(chains.join(', '))}">${escape(chains[0])}${chains.length > 1
    ? ` <b>+${chains.length - 1}</b>` : ''}</span>`;
}

function renderRows(view) {
  const live = view === 'live';
  const rows = live ? radar.live : radar.rows;
  const state = states[view];
  const query = state.query.trim().toLowerCase();
  const visible = rows.filter((row) =>
    (!query || [row.name, row.slug, categoryOf(row), ...row.chains].some((value) => value.toLowerCase().includes(query))) &&
    (!state.category || categoryOf(row) === state.category) &&
    (!state.chain || row.chains.includes(state.chain)) &&
    (!state.cohort || (state.cohort === 'New listing' ? isNew(row) : cohortOf(row) === state.cohort)) &&
    row.tvl_usd >= Number(state.min));
  visible.sort((a, b) => state.sort === 'rank' ? a.rank - b.rank :
    (b[state.sort] ?? -Infinity) - (a[state.sort] ?? -Infinity) || (a.rank ?? 0) - (b.rank ?? 0));
  const cohort = state.cohort ? ' · ' + state.cohort : '';
  document.querySelector('#results').textContent = `${visible.length} of ${rows.length} protocols${cohort}`;
  document.querySelector('tbody').innerHTML = visible.length ? visible.map((row) => {
    const change = row.change_7d;
    const value = live ? row.mcap_usd : row.implied_value_usd;
    const label = live ? '' : cohortOf(row);
    const badge = label === 'Early find' ? 'early' : '';
    return `<tr ${live ? '' : `data-slug="${escape(row.slug)}"`}>
      ${live ? '' : `<td class="rank">${String(row.rank).padStart(2, '0')}</td>`}
      <td>${live ? `<strong>${escape(row.name)}</strong>${row.category === 'CEX' ? ' <span class="cohort live">CEX</span>' : ''}` :
        `<a class="row-link" href="#protocol/${encodeURIComponent(row.slug)}">${escape(row.name)}</a>
          <span class="cohort ${badge}">${label}</span>${isNew(row) ? ' <span class="cohort new">NEW</span>' : ''}`}</td>
      <td>${escape(categoryOf(row))}</td><td>${chainBadges(row.chains)}</td>
      <td class="number" title="${whole.format(row.tvl_usd)}">${dollars(row.tvl_usd)}</td>
      <td class="number ${change === null || change === 0 ? 'muted' : change > 0 ? 'up' : 'down'}">${change === null ? 'Unreported' : percent.format(change) + '%'}</td>
      <td class="number value" title="${whole.format(value)}">${dollars(value)}</td>
    </tr>`;
  }).join('') : `<tr><td colspan="${live ? 6 : 7}" class="empty">No matches. Clear filters or broaden your search.</td></tr>`;
}

function renderBoard(view) {
  const live = view === 'live';
  const state = states[view];
  const rows = live ? radar.live : radar.rows;
  const stats = live ? [
    [radar.live_size, 'Live tokens'], [radar.coverage.live_cex, 'Centralized exchanges'],
    [dollars(rows.reduce((total, row) => total + row.mcap_usd, 0)), 'Total market cap'],
  ] : [
    [radar.board_size, 'Ranked protocols'], [radar.watchlist_size, 'Watchlist'], [radar.early_size, 'Early finds'],
    [radar.coverage.consider, 'Consider · $/h'],
  ];
  const sorts = live ? [['mcap_usd', 'Market cap']] : [['rank', 'Board rank'], ['implied_value_usd', 'Implied value']];
  sorts.push(['tvl_usd', 'TVL'], ['change_7d', '7d change']);
  const movers = live ? [] : [...rows].filter((row) => row.change_7d !== null)
    .sort((a, b) => b.change_7d - a.change_7d).slice(0, 5);
  root.innerHTML = `<section class="hero">
    <div>
      <p class="eyebrow">${live ? 'MARKET REFERENCE' : 'PRE-TOKEN RESEARCH'}</p>
      <h1>${live ? 'Live tokens' : 'The launch board'}</h1>
      <p class="intro">${live ? 'Protocols with a positive market cap recorded by DefiLlama.' :
        `${rows.length} pre-token protocols ranked by implied value.`}</p>
    </div>
    <dl class="stats">${stats.map(([value, label]) => `<div><dt>${label}</dt><dd>${value}</dd></div>`).join('')}</dl>
  </section>
  ${live ? '' : `<section class="movers panel" aria-label="Fastest movers by 7-day TVL change">
    <div class="panel-heading"><h2>Fastest movers · 7d TVL change</h2><span>TOP 5 OF ${rows.length}</span></div>
    <ol>${movers.map((row) => `<li><a href="#protocol/${encodeURIComponent(row.slug)}">
      <strong>${escape(row.name)}</strong>
      <span class="mover-change ${row.change_7d > 0 ? 'up' : 'down'}">${percent.format(row.change_7d)}%</span>
      <small>Rank ${String(row.rank).padStart(2, '0')} · TVL ${dollars(row.tvl_usd)} · Implied ${dollars(row.implied_value_usd)}</small>
    </a></li>`).join('')}</ol>
  </section>`}
  <section class="board" aria-label="${live ? 'Market comparisons' : 'Protocol rankings'}">
    <div class="filters">
      <label class="search">Search<input type="search" name="query" placeholder="Name, category or chain" value="${escape(state.query)}"></label>
      <label>Category<select name="category">${options(rows.map(categoryOf), state.category, 'All categories')}</select></label>
      <label>Chain<select name="chain">${options(rows.flatMap((row) => row.chains), state.chain, 'All chains')}</select></label>
      <label>Min. TVL (USD)<input type="number" name="min" min="0" placeholder="Any TVL" value="${escape(state.min)}"></label>
      <label>Sort by<select name="sort">${sorts.map(([value, label]) => `<option value="${value}" ${state.sort === value ? 'selected' : ''}>${label}</option>`).join('')}</select></label>
    </div>
    <div class="results-bar">
      ${live ? '' : `<div class="cohorts" aria-label="Cohort">${[['', 'All protocols'], ['Watchlist', 'Watchlist'], ['Early find', 'Early finds'], ['New listing', 'New listings']]
        .map(([value, label]) => `<button data-cohort="${value}" aria-pressed="${state.cohort === value}">${label}</button>`).join('')}</div>`}
      <span id="results" role="status"></span><button class="reset" id="reset">Clear filters</button>
    </div>
    <div class="table-wrap"><table aria-label="${live ? 'Live-token market values' : 'Ranked protocols'}">
      <thead><tr>${live ? '' : '<th scope="col">Rank</th>'}<th scope="col">Protocol</th>
      <th scope="col">Category</th><th scope="col">Chains</th><th class="number" scope="col">TVL</th>
      <th class="number" scope="col">7d TVL change</th><th class="number" scope="col">${live ? 'Market cap' : 'Implied value'}</th></tr></thead>
      <tbody></tbody></table></div>
  </section>
  <footer>DefiLlama sealed snapshot · ${radar.as_of} ${live ? '' : `· ${dollars(radar.floor_usd)} watchlist floor · <a href="#model">${escape(radar.model_version)} methodology</a>`}</footer>`;
  root.querySelector('.filters').addEventListener('input', (event) => {
    state[event.target.name] = event.target.value;
    renderRows(view);
  });
  root.querySelector('#reset').addEventListener('click', () => {
    Object.assign(state, defaults, { sort: live ? 'mcap_usd' : 'rank' });
    renderBoard(view);
    root.querySelector('[name=query]').focus();
  });
  root.querySelectorAll('[data-cohort]').forEach((button) => button.addEventListener('click', () => {
    state.cohort = button.dataset.cohort;
    root.querySelectorAll('[data-cohort]').forEach((item) => item.setAttribute('aria-pressed', String(item === button)));
    renderRows(view);
  }));
  root.querySelector('tbody').addEventListener('click', (event) => {
    if (event.target.closest('a') || window.getSelection()?.toString()) return;
    const row = event.target.closest('tr[data-slug]');
    if (row) row.querySelector('a').click();
  });
  renderRows(view);
}

function renderDetail(row) {
  const b = row.model;
  const live = row.token_status === 'live';
  const returns = row.hourly_usd;
  const change = row.change_7d === null ? 'Unreported' : percent.format(row.change_7d) + '%';
  const facts = [
    ['TVL', whole.format(row.tvl_usd)], ['7d TVL change', change],
    ['First tracked', row.listed_at ?? 'Unreported'], ['Tracked age', row.age_days === null ? 'Unreported' : row.age_days + ' days'],
    ['Chains', row.chains.join(', ') || 'Unreported'],
  ];
  const factors = [
    ['TVL base', b.base_multiple], ['7d growth', b.growth_multiplier], ['Maturity', b.maturity_multiplier],
    ['Category', b.category_multiplier], ['Chain diversity', b.chain_multiplier], ['Tail momentum', b.momentum_multiplier],
  ];
  const pairs = (items) => items.map(([label, value]) => `<div><dt>${label}</dt><dd>${escape(value)}</dd></div>`).join('');
  root.innerHTML = `<a class="back" href="#board">← Ranked board</a>
    <section class="hero detail-hero"><div>
      <p class="eyebrow">RANK ${String(row.rank).padStart(2, '0')} / ${escape(cohortOf(row).toUpperCase())}${isNew(row) ? ' · NEW ON RADAR' : ''}</p>
      <h1>${escape(row.name)}</h1><p class="intro">${live
        ? `Token live — market cap ${dollars(row.mcap_usd)}; implied value is a scenario, not a prediction`
        : `${escape(categoryOf(row))} · No positive market cap in the snapshot`}</p>
    </div><dl class="stats">${live ? `<div><dt>Market cap</dt><dd>${dollars(row.mcap_usd)}</dd></div>` : ''}
      <div><dt>Implied value</dt><dd>${dollars(row.implied_value_usd)}</dd></div></dl></section>
    <div class="detail-grid">
      <section class="panel plan"><div class="panel-heading"><h2>${live ? 'Research plan' : 'Farm plan'}</h2>
        <span>${live ? 'RESEARCH ONLY' : 'TRIAL AND EXIT CHECKS'}</span></div>
      ${live ? '<p class="muted">The token already trades. These steps are for research only, with no farm execution.</p>' : ''}
      <ol>${row.farm_steps.map((step) => {
        const [action, rest] = step.split(' Cost: ');
        const [cost, time] = rest.split(' Time: ');
        return `<li><div>${escape(action)}</div><small><b>Cost</b> ${escape(cost.replace(/\.$/, ''))} <span>·</span> <b>Time</b> ${escape(time.replace(/\.$/, ''))}</small></li>`;
      }).join('')}</ol></section>
      <aside class="detail-side">
        <section class="panel"><div class="panel-heading"><h2>Net $/hour</h2>
          <span class="cohort ${returns?.verdict === 'consider' ? 'new' : ''}">${returns?.verdict ?? 'n/a'}</span></div>
          ${returns ? `<dl class="pairs">${pairs([['Base', hourly.format(returns.base)], ['Conservative', hourly.format(returns.conservative)]])}</dl>
            <div class="total"><a href="#model">Scenario assumptions ↗</a></div>`
            : '<div class="total">— · Token already trades</div>'}</section>
        <section class="panel"><div class="panel-heading"><h2>Value breakdown</h2><a href="#model">${escape(radar.model_version)} ↗</a></div>
          <dl class="pairs">${pairs(factors.map(([label, value]) => [label, factor(value)]))}</dl>
          <div class="total">Implied value <strong>${whole.format(row.implied_value_usd)}</strong></div></section>
        <section class="panel"><div class="panel-heading"><h2>Snapshot facts</h2></div><dl class="pairs">${pairs(facts)}</dl></section>
      </aside>
    </div>`;
}

function renderCategorySummary() {
  const categories = new Map();
  let boardTotal = 0;
  for (const row of radar.rows) {
    const category = categoryOf(row);
    const stats = categories.get(category) ?? { count: 0, total: 0 };
    stats.count++;
    stats.total += row.implied_value_usd;
    boardTotal += row.implied_value_usd;
    categories.set(category, stats);
  }
  const ordered = [...categories].sort(([a, first], [b, second]) =>
    second.total - first.total || a.localeCompare(b));
  const summary = document.querySelector('#category-summary').content.cloneNode(true);
  const usd = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' });
  summary.querySelector('tbody').innerHTML = ordered.map(([category, { count, total }]) =>
    `<tr><th scope="row">${escape(category)}</th><td class="number">${count}</td>
      <td class="number">${usd.format(total)}</td><td class="number">${usd.format(total / count)}</td>
      <td class="number">${(100 * total / boardTotal).toFixed(1)}%</td></tr>`).join('');
  summary.querySelector('tfoot').innerHTML =
    `<tr><th scope="row">All categories</th><td class="number">${radar.rows.length}</td>
      <td class="number">${usd.format(boardTotal)}</td><td class="number">${usd.format(boardTotal / radar.rows.length)}</td>
      <td class="number">100.0%</td></tr>`;
  root.append(summary);
}

/** The chains the board actually runs on: protocols per chain and their implied value. */
function renderChainSummary() {
  const chains = new Map();
  for (const row of radar.rows) {
    for (const chain of new Set(row.chains)) {
      const stats = chains.get(chain) ?? { count: 0, total: 0 };
      stats.count++;
      stats.total += row.implied_value_usd;
      chains.set(chain, stats);
    }
  }
  const ordered = [...chains].sort(([a, first], [b, second]) =>
    second.count - first.count || second.total - first.total || a.localeCompare(b)).slice(0, 8);
  const summary = document.querySelector('#chain-summary').content.cloneNode(true);
  const usd = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' });
  summary.querySelector('tbody').innerHTML = ordered.map(([chain, { count, total }]) =>
    `<tr><th scope="row">${escape(chain)}</th><td class="number">${count}</td>
      <td class="number">${usd.format(total)}</td></tr>`).join('');
  root.append(summary);
}

function renderMethod() {
  const m = radar.model;
  const coverage = radar.coverage;
  const other = coverage.board - coverage.watchlist - coverage.early;
  const { overall, grouped, walk_forward: walk, replacement } = radar.validation;
  const error = ({ mean, median }) => mean === null ? '—' : `${mean.toFixed(4)} / ${median.toFixed(4)}`;
  const comparison = (stats) => `radar-2 ${error(stats.radar_2)}, baseline ${error(stats.baseline)}`;
  const meanChange = replacement.mean_improvement_fraction === null ? 'unavailable' :
    percent.format(-100 * replacement.mean_improvement_fraction) + '% versus baseline';
  const tiers = Object.entries(Object.groupBy(Object.keys(m.category_tiers), (key) => m.category_tiers[key]))
    .sort(([a], [b]) => Number(b) - Number(a))
    .map(([value, categories]) => `${factor(Number(value))} ${categories.join(', ')}`);
  const signals = [
    ['TVL base', `${factor(m.base_multiple)} of recorded TVL sets the base.`],
    ['7d growth', `1 + ${m.growth_weight} × clamp(7d TVL change, ${m.growth_floor}, ${m.growth_cap}) ÷ 100. Missing change is zero.`],
    ['Maturity', `${m.maturity_floor} + ${m.maturity_range} × min(tracked days, ${m.maturity_days}) ÷ ${m.maturity_days}. Missing age uses ${m.unknown_age_days} days.`],
    ['Category', `${tiers.join(' · ')} · ${factor(m.category_default)} for other or unreported categories.`],
    ['Chain diversity', `1 + ${m.chain_weight} × max(0, min(unique chains, ${m.chain_cap}) − 1).`],
    ['Tail momentum', `1 + ${m.momentum_weight} × clamp((raw change − clamped change) ÷ ${m.momentum_span}, −1, 1).`],
  ];
  root.innerHTML = `<section class="hero"><div><p class="eyebrow">${escape(radar.model_version.toUpperCase())}</p><h1>How the rank is built</h1>
    <p class="intro">A launch-value scenario from the sealed DefiLlama snapshot. The model estimates neither launch odds nor individual rewards.</p></div></section>
    <section class="panel method"><div class="panel-heading"><h2>Implied value</h2></div>
    <p class="formula">TVL × base × growth × maturity × category × chain diversity × tail momentum</p>
    <p class="muted">Rounded to whole USD with a minimum of $1. The category tiers encode a qualitative launch-precedent assumption.</p>
    <dl>${signals.map(([label, line]) => `<div><dt>${label}</dt><dd>${escape(line)}</dd></div>`).join('')}</dl></section>
    <section class="panel method"><div class="panel-heading"><h2>Coverage and source</h2></div>
    <p>The ${coverage.board} ranked pre-token protocols include ${coverage.watchlist} watchlist entries, ${coverage.early} early finds below the floor,
      and ${other} other pre-token protocols at or above the floor.</p>
    <p>The snapshot covers ${coverage.total} protocols: ${coverage.board} ranked protocols + ${coverage.live} live tokens (including ${coverage.live_cex} CEX)
      + ${coverage.pre_token_cex} pre-token CEX. The ranked board excludes all ${coverage.cex_total} centralized exchanges because they fall outside the scope of token-launch research.</p>
    <p>Sealed source · ${escape(radar.source)} · ${escape(radar.as_of)} · ${dollars(radar.floor_usd)} watchlist floor.
      New listings are the ${coverage.new_listings} ranked protocols first tracked within 90 days.
      The Live tokens tab shows all ${coverage.live} protocols with positive reported market caps, including ${coverage.live_cex} centralized exchanges.</p></section>
    <section class="panel method"><div class="panel-heading"><h2>Validation</h2></div>
    <p>Absolute natural log error |ln(implied value ÷ market cap)|. Positive market caps only.
      Baseline = max(1, round(TVL × 0.25)). Results are mean / median.</p>
    <p>Overall (n=${overall.radar_2.n}) · ${comparison(overall)}.</p>
    <p>Grouped evaluation · ${grouped.count} families by category × first chain, ${grouped.singletons} singletons.
      The model has no fitted parameters, so leave-one-family-out cannot refit.
      Across family means, ${comparison(grouped)}.</p>
    <p>Walk-forward split at ${walk.cutoff}. Train (n=${walk.train.radar_2.n}) · ${comparison(walk.train)}.
      Test (n=${walk.test.radar_2.n}) · ${comparison(walk.test)}. The small test cohort limits interpretation.
      ${walk.undated} undated records are included only in the overall and grouped results.</p>
    <p>Decision · ${replacement.decision.toUpperCase()} radar-2 under the rule requiring a mean error improvement
      of more than 10% to replace it. Mean error change is ${meanChange}.</p></section>
    <section class="panel method"><div class="panel-heading"><h2>$/hour</h2></div>
    <p class="formula">(P(airdrop) × allocation value − trial cost) ÷ active hours</p>
    <p>Allocation assumes a single active farmer receives 0.002% of implied token value. Airdrop probabilities
      are assumed to be 25% (base) and 5% (conservative). These are scenario inputs.</p>
    <p>Trial cost assumes $50 at TVL of $100M or more and $25 below it. Active time assumes 42.5 minutes
      (0.7083 hours) from step midpoints of 7.5 + 10 + 7.5 + 5 + 5 + 7.5 minutes. Waiting adds zero active time.</p>
    <p>Consider requires base net return of at least +$5/h and positive conservative net return.
      Live rows have no airdrop-farming scenario.</p></section>`;
  renderCategorySummary();
  renderChainSummary();
}

function route() {
  const hash = location.hash.slice(1);
  const protocol = hash.startsWith('protocol/') ? radar.rows.find((row) => encodeURIComponent(row.slug) === hash.slice(9)) : null;
  const view = hash === 'live' || hash === 'model' ? hash : 'board';
  document.querySelectorAll('nav a').forEach((link) => {
    if (link.dataset.view === view) link.setAttribute('aria-current', 'page');
    else link.removeAttribute('aria-current');
  });
  if (protocol) renderDetail(protocol);
  else if (view === 'model') renderMethod();
  else renderBoard(view);
  window.scrollTo(0, 0);
}
window.addEventListener('hashchange', () => {
  route();
  root.focus({ preventScroll: true });
});
route();
