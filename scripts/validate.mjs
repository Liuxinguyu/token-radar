import { readFileSync, writeFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { impliedValue, MODEL, parseSnapshot } from '../lib/model.ts';

const snapshotFile = new URL(
  '../../kits-new/token-radar/token-radar-01-kit/input/snapshot.json',
  import.meta.url,
);
const cutoff = '2026-01-01';

function summarize(values) {
  const n = values.length;
  const sorted = [...values].sort((a, b) => a - b);
  return {
    n,
    mean: n ? values.reduce((sum, value) => sum + value, 0) / n : null,
    median: n ? (sorted[Math.floor((n - 1) / 2)] + sorted[Math.floor(n / 2)]) / 2 : null,
  };
}

function errors(rows) {
  return {
    radar_2: summarize(rows.map((row) => row.radar_2)),
    baseline: summarize(rows.map((row) => row.baseline)),
  };
}

export function validate(snapshot, model = MODEL) {
  const families = new Map();
  const rows = snapshot.protocols.filter((p) => p.mcap_usd > 0).map((p) => {
    const { implied } = impliedValue(p, snapshot.as_of, model);
    const base = Math.max(1, Math.round(p.tvl_usd * 0.25));
    const row = {
      listed_at: p.listed_at,
      radar_2: Math.abs(Math.log(implied / p.mcap_usd)),
      baseline: Math.abs(Math.log(base / p.mcap_usd)),
    };
    const family = JSON.stringify([p.category, p.chains[0] ?? null]);
    if (!families.has(family)) families.set(family, []);
    families.get(family).push(row);
    return row;
  });
  const familyErrors = [...families].map(([key, members]) => {
    const [category, first_chain] = JSON.parse(key);
    const { radar_2, baseline } = errors(members);
    return { category, first_chain, n: members.length, radar_2_mean: radar_2.mean, baseline_mean: baseline.mean };
  });
  const overall = errors(rows);
  const baselineMean = overall.baseline.mean;
  const improvement = baselineMean ? (baselineMean - overall.radar_2.mean) / baselineMean : null;
  const train = rows.filter((row) => row.listed_at && row.listed_at < cutoff);
  const test = rows.filter((row) => row.listed_at && row.listed_at >= cutoff);
  return {
    as_of: snapshot.as_of,
    source: snapshot.source,
    metric: 'Absolute natural log error |ln(implied / market cap)| for positive market caps',
    baseline: 'max(1, round(TVL × 0.25))',
    overall,
    grouped: {
      method: 'Family = category × first chain. The model has no fitted parameters, so leave-one-family-out cannot refit. This is a grouped error evaluation.',
      count: familyErrors.length,
      singletons: familyErrors.filter((family) => family.n === 1).length,
      radar_2: summarize(familyErrors.map((family) => family.radar_2_mean)),
      baseline: summarize(familyErrors.map((family) => family.baseline_mean)),
      families: familyErrors,
    },
    walk_forward: {
      cutoff,
      train: errors(train),
      test: errors(test),
      undated: rows.length - train.length - test.length,
    },
    replacement: {
      rule: 'Replace radar-2 only if its mean error beats the baseline by more than 10%.',
      mean_improvement_fraction: improvement,
      decision: improvement > 0.10 ? 'replace' : 'keep',
    },
  };
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const snapshot = parseSnapshot(readFileSync(process.argv[2] ?? snapshotFile, 'utf8'));
  const json = JSON.stringify(validate(snapshot), null, 2) + '\n';
  writeFileSync(new URL('validation.json', import.meta.url), json);
  process.stdout.write(json);
}
