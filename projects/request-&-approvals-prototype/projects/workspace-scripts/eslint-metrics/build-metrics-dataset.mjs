// @ts-check

/**
 * Build the monthly ESLint suppression Metrics datasets.
 *
 * Emits one file per family (`<family>-monthly.json`) plus a shared module
 * registry (`modules.reference.json`). Each file embeds the human metadata
 * (family + category titles/descriptions, per-rule labels) so the dashboard
 * needs no config at runtime, and carries `by_category` / `by_rule` / `by_module`
 * per month.
 *
 * Per-family baseline + `last_processed_month` checkpoint: a normal run recomputes
 * each family from its checkpoint (inclusive); `--force` rebuilds from each
 * family's baseline. The builder aggregates the union month range once.
 *
 * Usage:
 *   node build-metrics-dataset.mjs [--force] [--month=YYYY-MM] [--ref=<git ref>] [-o|--out-dir <dir>]
 */

import fs from 'node:fs';
import path from 'node:path';
import { parseArgs } from 'node:util';

import {
  buildMonthlyPoints,
  categoriesMeta,
  compareMonth,
  currentMonth,
  discoverSources,
  displayPath,
  enumerateMonths,
  FAMILY_IDS,
  familyBaseline,
  familyMeta,
  minMonth,
  REPO_ROOT,
  resolveRule,
  ruleLabel,
  writeDeterministicJson,
} from './metrics-utils.mjs';

const DEFAULT_OUT_DIR = path.join(REPO_ROOT, 'projects/ignite-storybook/public/metrics');
const MODULES_FILE = 'modules.reference.json';

const UNCATEGORIZED_META = {
  slug: 'uncategorized',
  title: 'Uncategorized',
  description: 'Tracked custom rules not yet assigned to a category — add them in config.mjs.',
};

/**
 * @param {string} filePath
 * @returns {Record<string, unknown> | null}
 */
function readJsonOrNull(filePath) {
  if (!fs.existsSync(filePath)) {
    return null;
  }
  try {
    return JSON.parse(fs.readFileSync(filePath, 'utf-8'));
  } catch {
    return null;
  }
}

/**
 * @param {unknown} left
 * @param {string} right
 * @returns {string}
 */
function maxMonth(left, right) {
  return typeof left === 'string' && compareMonth(left, right) > 0 ? left : right;
}

/**
 * Category metadata for a family (config order), appending `uncategorized` if any month uses it.
 *
 * @param {import('./config.mjs').MetricFamily} family
 * @param {{ by_category: Record<string, number> }[]} months
 * @returns {{ slug: string; title: string; description: string }[]}
 */
function categoriesFor(family, months) {
  const meta = categoriesMeta(family);
  const hasUncategorized = months.some(point => (point.by_category.uncategorized ?? 0) > 0);
  return hasUncategorized ? [...meta, UNCATEGORIZED_META] : meta;
}

/**
 * Per-rule metadata (id, owning category, friendly label), sorted by total desc.
 *
 * @param {{ by_rule: Record<string, number> }[]} months
 * @param {Map<string, string>} ruleCategory
 * @returns {{ id: string; category: string; label: string }[]}
 */
function rulesFor(months, ruleCategory) {
  /** @type {Map<string, number>} */
  const totals = new Map();
  for (const point of months) {
    for (const [rule, value] of Object.entries(point.by_rule)) {
      totals.set(rule, (totals.get(rule) ?? 0) + value);
    }
  }
  return [...totals.entries()]
    .sort((left, right) => right[1] - left[1] || left[0].localeCompare(right[0]))
    .map(([id]) => ({ id, category: ruleCategory.get(id) ?? resolveRule(id)?.category ?? 'uncategorized', label: ruleLabel(id) }));
}

function main() {
  const { values } = parseArgs({
    args: process.argv.slice(2),
    options: {
      force: { type: 'boolean', default: false },
      ref: { type: 'string', default: 'master' },
      month: { type: 'string', default: '' },
      'out-dir': { type: 'string', short: 'o', default: DEFAULT_OUT_DIR },
    },
  });

  const outDir = String(values['out-dir']);
  const force = Boolean(values.force);
  const ref = String(values.ref);
  const month = String(values.month);

  const sources = discoverSources();
  if (sources.length === 0) {
    process.stderr.write('No eslint-suppressions.json or stylelint-suppressions.json sources found.\n');
    process.exit(1);
  }

  const end = month || currentMonth();

  /** @type {Record<string, string>} */
  const starts = {};
  /** @type {Record<string, Record<string, unknown> | null>} */
  const existingByFamily = {};
  for (const family of FAMILY_IDS) {
    const existing = readJsonOrNull(path.join(outDir, `${family}-monthly.json`));
    existingByFamily[family] = existing;
    const checkpoint = existing && typeof existing.last_processed_month === 'string' ? existing.last_processed_month : null;
    starts[family] = month ? month : force || !checkpoint ? familyBaseline(family) : checkpoint;
  }

  const unionStart = month ? month : FAMILY_IDS.map(family => starts[family]).reduce((acc, value) => minMonth(acc, value));
  if (compareMonth(unionStart, end) > 0) {
    process.stdout.write(`Nothing to do: start ${unionStart} is after current month ${end}.\n`);
    return;
  }

  const months = enumerateMonths(unionStart, end);
  process.stdout.write(
    `Building ${unionStart}..${end} (${months.length}) from ref "${ref}" across ${sources.length} sources` +
      `${force ? ' [--force]' : ''}${month ? ` [--month=${month}]` : ''}\n`,
  );

  const { points, moduleFirstSeen, ruleCategory } = buildMonthlyPoints(sources, ref, months);
  const generatedAt = new Date().toISOString();
  fs.mkdirSync(outDir, { recursive: true });

  for (const family of FAMILY_IDS) {
    const baseline = familyBaseline(family);
    const startFamily = starts[family];
    let recomputed = points[family].filter(point => compareMonth(point.month, baseline) >= 0);
    recomputed = month
      ? recomputed.filter(point => point.month === month)
      : recomputed.filter(point => compareMonth(point.month, startFamily) >= 0);

    const existing = existingByFamily[family];
    const existingMonths = Array.isArray(existing?.months)
      ? /** @type {import('./metrics-utils.mjs').MonthlyPoint[]} */ (existing.months)
      : [];
    const recomputedHasMonth = month ? recomputed.some(point => point.month === month) : false;
    const kept = month
      ? recomputedHasMonth
        ? existingMonths.filter(point => point.month !== month)
        : existingMonths
      : force
        ? []
        : existingMonths.filter(point => compareMonth(point.month, startFamily) < 0);
    if (month && !recomputedHasMonth) {
      process.stdout.write(`  [skip] ${family} ${month} — no commit found; existing data preserved.\n`);
    }
    const merged = [...kept, ...recomputed].sort((left, right) => compareMonth(left.month, right.month));

    const dataset = {
      generated_at: generatedAt,
      baseline_month: baseline,
      last_processed_month: month ? maxMonth(existing?.last_processed_month, merged.at(-1)?.month ?? month) : (merged.at(-1)?.month ?? end),
      family: familyMeta(family),
      categories: categoriesFor(family, merged),
      rules: rulesFor(merged, ruleCategory),
      months: merged,
    };

    const target = path.join(outDir, `${family}-monthly.json`);
    fs.writeFileSync(target, writeDeterministicJson(dataset));
    process.stdout.write(`  wrote ${displayPath(target)} (${merged.length} months, ${dataset.rules.length} rules)\n`);
  }

  // Shared module registry (preserve prior first_seen unless --force).
  const existingModules = readJsonOrNull(path.join(outDir, MODULES_FILE));
  /** @type {Map<string, { label: string; first_seen: string }>} */
  const registry = new Map();
  if (Array.isArray(existingModules?.modules) && !force) {
    for (const entry of /** @type {{ id: string; label: string; first_seen: string }[]} */ (existingModules.modules)) {
      registry.set(entry.id, { label: entry.label, first_seen: entry.first_seen });
    }
  }
  for (const [id, info] of moduleFirstSeen) {
    const existing = registry.get(id);
    registry.set(id, {
      label: info.label,
      first_seen: existing ? minMonth(existing.first_seen, info.first_seen) : info.first_seen,
    });
  }
  const modules = [...registry.entries()]
    .map(([id, info]) => ({ id, label: info.label, first_seen: info.first_seen }))
    .sort((left, right) => left.id.localeCompare(right.id));

  fs.writeFileSync(path.join(outDir, MODULES_FILE), writeDeterministicJson({ generated_at: generatedAt, count: modules.length, modules }));
  process.stdout.write(`  wrote ${displayPath(path.join(outDir, MODULES_FILE))} (${modules.length} modules)\n`);
}

main();
