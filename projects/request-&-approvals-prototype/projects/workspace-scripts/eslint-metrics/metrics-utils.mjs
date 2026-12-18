// @ts-check

/**
 * Mechanics for the metrics builder: config-derived rule routing, git history
 * reads, suppression parsing, month enumeration, aggregation, and deterministic
 * JSON output. All configuration lives in `config.mjs`; this file only derives
 * behaviour from it.
 */

import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import { EXCLUDED_RULES, FAMILIES, RULE_LABELS } from './config.mjs';

const SCRIPT_DIR = path.dirname(fileURLToPath(import.meta.url));

/** Repository root (`feverzoneclient/`). */
export const REPO_ROOT = path.resolve(SCRIPT_DIR, '../../..');

/** Stylelint baselines share the ESLint shape (`file → rule → { count }`), so both are read. */
const SUPPRESSION_FILES = ['eslint-suppressions.json', 'stylelint-suppressions.json'];

/** @type {import('./config.mjs').MetricFamily[]} */
export const FAMILY_IDS = /** @type {import('./config.mjs').MetricFamily[]} */ (Object.keys(FAMILIES));

// ── Config-derived routing ──────────────────────────────────────────────────

const EXCLUDED = new Set(EXCLUDED_RULES);

/** @type {Map<string, { family: import('./config.mjs').MetricFamily; category: string }>} */
const ruleIndex = new Map();
/** @type {{ family: import('./config.mjs').MetricFamily; category: string; prefix?: string; core?: boolean }[]} */
const matchers = [];
for (const family of FAMILY_IDS) {
  for (const [slug, category] of Object.entries(FAMILIES[family].categories)) {
    if (category.rules) {
      for (const rule of category.rules) {
        ruleIndex.set(rule, { family, category: slug });
      }
    }
    if (category.match) {
      matchers.push({ family, category: slug, ...category.match });
    }
  }
}

/**
 * Resolve a rule to its family + category, or null if untracked.
 *
 * @param {string} rule
 * @returns {{ family: import('./config.mjs').MetricFamily; category: string } | null}
 */
export function resolveRule(rule) {
  if (EXCLUDED.has(rule)) {
    return null;
  }
  const explicit = ruleIndex.get(rule);
  if (explicit) {
    return explicit;
  }
  for (const matcher of matchers) {
    if (matcher.prefix && rule.startsWith(matcher.prefix)) {
      return { family: matcher.family, category: matcher.category };
    }
    if (matcher.core && !rule.includes('/')) {
      return { family: matcher.family, category: matcher.category };
    }
  }
  // Unmapped custom rule: keep it (don't undercount) under an Uncategorized bucket.
  if (rule.startsWith('fz/') || rule.startsWith('fz-template/')) {
    return { family: 'ds-adoption', category: 'uncategorized' };
  }
  return null;
}

/**
 * @param {string} rule
 * @returns {boolean}
 */
export function isTrackedRule(rule) {
  return resolveRule(rule) !== null;
}

/**
 * Friendly label for the per-rule view: explicit override, else derived from the id.
 *
 * @param {string} rule
 * @returns {string}
 */
export function ruleLabel(rule) {
  if (RULE_LABELS[rule]) {
    return RULE_LABELS[rule];
  }
  const base = rule.includes('/') ? rule.slice(rule.lastIndexOf('/') + 1) : rule;
  const words = base.replace(/^no-/, '').replace(/-/g, ' ').trim();
  return words.charAt(0).toUpperCase() + words.slice(1);
}

/**
 * @param {import('./config.mjs').MetricFamily} family
 * @returns {{ slug: string; title: string; description: string }}
 */
export function familyMeta(family) {
  const config = FAMILIES[family];
  return { slug: family, title: config.title, description: config.description };
}

/**
 * Ordered category metadata (config order); `uncategorized` is appended by the builder if present.
 *
 * @param {import('./config.mjs').MetricFamily} family
 * @returns {{ slug: string; title: string; description: string }[]}
 */
export function categoriesMeta(family) {
  return Object.entries(FAMILIES[family].categories).map(([slug, category]) => ({
    slug,
    title: category.title,
    description: category.description,
  }));
}

/**
 * @param {import('./config.mjs').MetricFamily} family
 * @returns {string}
 */
export function familyBaseline(family) {
  return FAMILIES[family].baseline;
}

/**
 * @param {import('./config.mjs').MetricFamily} family
 * @param {string} filePath
 * @returns {boolean}
 */
function isExcludedForFamily(family, filePath) {
  return FAMILIES[family].excludePaths.some(prefix => filePath.startsWith(prefix));
}

// ── Sources & IO ────────────────────────────────────────────────────────────

/**
 * @typedef {{ repoPath: string; filePrefix: string }} SuppressionSource
 * @typedef {{ id: string; label: string }} ModuleRef
 * @typedef {{
 *   total: number;
 *   by_category: Record<string, number>;
 *   by_rule: Record<string, number>;
 *   by_module: Record<string, number>;
 * }} FamilyAggregate
 * @typedef {{
 *   month: string; sha: string; total: number;
 *   by_category: Record<string, number>;
 *   by_rule: Record<string, number>;
 *   by_module: Record<string, number>;
 * }} MonthlyPoint
 */

/** @returns {SuppressionSource[]} */
export function discoverSources() {
  /** @type {SuppressionSource[]} */
  const sources = [];
  const projectsDir = path.join(REPO_ROOT, 'projects');
  const projects = fs.existsSync(projectsDir) ? fs.readdirSync(projectsDir).sort() : [];
  for (const fileName of SUPPRESSION_FILES) {
    if (fs.existsSync(path.join(REPO_ROOT, fileName))) {
      sources.push({ repoPath: fileName, filePrefix: '' });
    }
    for (const entry of projects) {
      const repoPath = path.posix.join('projects', entry, fileName);
      if (fs.existsSync(path.join(REPO_ROOT, repoPath))) {
        sources.push({ repoPath, filePrefix: `projects/${entry}/` });
      }
    }
  }
  return sources;
}

/**
 * @param {string} text
 * @returns {Record<string, Record<string, { count?: number }>>}
 */
function loadSuppressionsText(text) {
  return text.trim() ? JSON.parse(text) : {};
}

/**
 * @param {unknown} value
 * @returns {unknown}
 */
function sortKeysDeep(value) {
  if (Array.isArray(value)) {
    return value.map(sortKeysDeep);
  }
  if (value !== null && typeof value === 'object') {
    return Object.fromEntries(
      Object.keys(value)
        .sort()
        .map(key => [key, sortKeysDeep(/** @type {Record<string, unknown>} */ (value)[key])]),
    );
  }
  return value;
}

/**
 * @param {unknown} dataset
 * @returns {string}
 */
export function writeDeterministicJson(dataset) {
  return `${JSON.stringify(sortKeysDeep(dataset), null, 2)}\n`;
}

/**
 * @param {string} absolutePath
 * @returns {string}
 */
export function displayPath(absolutePath) {
  const resolved = path.resolve(absolutePath);
  return resolved.startsWith(REPO_ROOT) ? path.relative(REPO_ROOT, resolved) : resolved;
}

// ── Module attribution ──────────────────────────────────────────────────────

/**
 * @param {SuppressionSource} source
 * @param {string} filePath
 * @returns {ModuleRef}
 */
function moduleForSource(source, filePath) {
  if (source.filePrefix) {
    const parts = source.repoPath.split('/');
    const library = parts.length >= 2 && parts[0] === 'projects' ? parts[1] : 'other';
    return { id: library, label: library };
  }
  const parts = filePath.split('/');
  if (parts[0] === 'src' && parts[1] === 'app') {
    if (parts.length >= 5 && parts[2] === 'modules') {
      return { id: `src/app/modules/${parts[3]}`, label: parts[3] };
    }
    if (parts.length >= 4) {
      return { id: `src/app/${parts[2]}`, label: parts[2] };
    }
    return { id: 'src/app', label: 'app' };
  }
  if (parts[0] === 'src' && parts[1] === 'libs' && parts.length >= 3) {
    return { id: `src/libs/${parts[2]}`, label: parts[2] };
  }
  return { id: 'other', label: 'other' };
}

// ── Month helpers ───────────────────────────────────────────────────────────

/** @returns {string} `YYYY-MM` for the current UTC month. */
export function currentMonth() {
  const now = new Date();
  return `${now.getUTCFullYear()}-${String(now.getUTCMonth() + 1).padStart(2, '0')}`;
}

/**
 * @param {string} month
 * @returns {[number, number]}
 */
function parseMonth(month) {
  const [year, monthIndex] = month.split('-').map(Number);
  return [year, monthIndex];
}

/**
 * @param {string} left
 * @param {string} right
 * @returns {number}
 */
export function compareMonth(left, right) {
  return left < right ? -1 : left > right ? 1 : 0;
}

/**
 * @param {string} left
 * @param {string} right
 * @returns {string}
 */
export function minMonth(left, right) {
  return compareMonth(left, right) <= 0 ? left : right;
}

/**
 * @param {string} startMonth
 * @param {string} endMonth
 * @returns {string[]}
 */
export function enumerateMonths(startMonth, endMonth) {
  /** @type {string[]} */
  const months = [];
  let [year, month] = parseMonth(startMonth);
  const [endYear, endMonthIndex] = parseMonth(endMonth);
  while (year < endYear || (year === endYear && month <= endMonthIndex)) {
    months.push(`${year}-${String(month).padStart(2, '0')}`);
    month += 1;
    if (month > 12) {
      month = 1;
      year += 1;
    }
  }
  return months;
}

/**
 * @param {string} month
 * @returns {string}
 */
function monthEndExclusiveIso(month) {
  let [year, monthIndex] = parseMonth(month);
  monthIndex += 1;
  if (monthIndex > 12) {
    monthIndex = 1;
    year += 1;
  }
  return `${year}-${String(monthIndex).padStart(2, '0')}-01T00:00:00Z`;
}

/**
 * @param {string} ref
 * @param {string} month
 * @returns {string | null}
 */
function commitForMonth(ref, month) {
  const result = spawnSync('git', ['rev-list', '-1', `--before=${monthEndExclusiveIso(month)}`, ref], {
    cwd: REPO_ROOT,
    encoding: 'utf-8',
  });
  if (result.status !== 0) {
    return null;
  }
  const sha = (result.stdout ?? '').trim();
  return sha || null;
}

// ── Aggregation ─────────────────────────────────────────────────────────────

/**
 * @param {SuppressionSource[]} sources
 * @param {string} sha
 * @returns {{ groups: Record<string, FamilyAggregate>; modules: Map<string, string>; ruleCategory: Map<string, string> }}
 */
function aggregateMonth(sources, sha) {
  /** @type {Record<string, FamilyAggregate>} */
  const groups = {};
  for (const family of FAMILY_IDS) {
    groups[family] = { total: 0, by_category: {}, by_rule: {}, by_module: {} };
  }
  /** @type {Map<string, string>} */
  const modules = new Map();
  /** @type {Map<string, string>} ruleId -> category slug */
  const ruleCategory = new Map();

  for (const source of sources) {
    const result = spawnSync('git', ['show', `${sha}:${source.repoPath}`], { cwd: REPO_ROOT, encoding: 'utf-8' });
    if (result.status !== 0) {
      continue;
    }
    /** @type {Record<string, Record<string, { count?: number }>>} */
    let data;
    try {
      data = loadSuppressionsText(result.stdout ?? '');
    } catch {
      continue;
    }

    for (const [filePath, fileRules] of Object.entries(data)) {
      const moduleRef = moduleForSource(source, filePath);
      for (const [rule, metadata] of Object.entries(fileRules)) {
        const resolved = resolveRule(rule);
        if (!resolved || isExcludedForFamily(resolved.family, source.filePrefix + filePath)) {
          continue;
        }
        const count = Number(metadata.count ?? 0);
        if (count === 0) {
          continue;
        }
        const aggregate = groups[resolved.family];
        aggregate.total += count;
        aggregate.by_category[resolved.category] = (aggregate.by_category[resolved.category] ?? 0) + count;
        aggregate.by_rule[rule] = (aggregate.by_rule[rule] ?? 0) + count;
        aggregate.by_module[moduleRef.id] = (aggregate.by_module[moduleRef.id] ?? 0) + count;
        modules.set(moduleRef.id, moduleRef.label);
        ruleCategory.set(rule, resolved.category);
      }
    }
  }

  return { groups, modules, ruleCategory };
}

/**
 * Build sparse monthly points per family for a month range, plus the module
 * registry and the rule→category map seen across the range.
 *
 * @param {SuppressionSource[]} sources
 * @param {string} ref
 * @param {string[]} months
 * @returns {{
 *   points: Record<string, MonthlyPoint[]>;
 *   moduleFirstSeen: Map<string, { label: string; first_seen: string }>;
 *   ruleCategory: Map<string, string>;
 * }}
 */
export function buildMonthlyPoints(sources, ref, months) {
  /** @type {Record<string, MonthlyPoint[]>} */
  const points = {};
  for (const family of FAMILY_IDS) {
    points[family] = [];
  }
  /** @type {Map<string, { label: string; first_seen: string }>} */
  const moduleFirstSeen = new Map();
  /** @type {Map<string, string>} */
  const ruleCategory = new Map();

  months.forEach((month, index) => {
    const sha = commitForMonth(ref, month);
    if (!sha) {
      process.stdout.write(`[${index + 1}/${months.length}] ${month} — no commit yet, skipped\n`);
      return;
    }

    const aggregated = aggregateMonth(sources, sha);
    for (const [id, label] of aggregated.modules) {
      const existing = moduleFirstSeen.get(id);
      if (!moduleFirstSeen.has(id)) {
        moduleFirstSeen.set(id, { label, first_seen: month });
      }
    }
    for (const [rule, category] of aggregated.ruleCategory) {
      ruleCategory.set(rule, category);
    }

    for (const family of FAMILY_IDS) {
      const aggregate = aggregated.groups[family];
      points[family].push({
        month,
        sha: sha.slice(0, 10),
        total: aggregate.total,
        by_category: aggregate.by_category,
        by_rule: aggregate.by_rule,
        by_module: aggregate.by_module,
      });
    }

    process.stdout.write(
      `[${index + 1}/${months.length}] ${month} ${sha.slice(0, 10)} ` +
        FAMILY_IDS.map(family => `${family}=${aggregated.groups[family].total}`).join(' ') +
        '\n',
    );
  });

  return { points, moduleFirstSeen, ruleCategory };
}
