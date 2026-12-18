#!/usr/bin/env node
// @ts-check

/**
 * Diff-scoped tech-debt gate, layered on top of the freely-editable `eslint-suppressions.json` and
 * `stylelint-suppressions.json` baselines. Thresholds live in the Platform-owned manifest (`lint-debt.config.json`, repo root).
 *
 * It runs two independent checks per workspace package (mirroring how `lint-diff` is wired):
 *
 *   1. NO-INCREASE gate — the committed suppression counts may not GROW versus the merge-base.
 *      Adding a *suppressed* violation (baselining new debt) is blocked. This is the hard floor
 *      that replaces CODEOWNERS on the suppression files. Blocks locally AND in CI by default.
 *      Opt-out: `LINT_DEBT_ALLOW_INCREASE=true` (local), an exempt label/branch, or manifest config.
 *
 *   2. REDUCTION gate — the files a PR touches must SHED at least `minReduction` suppressions per
 *      rule bucket:  have_b <= max(0, avail_b - minReduction_b)  ("reduce by N, or drain to zero
 *      if fewer exist"). Each bucket carries its own enforcement, so a new one can roll out
 *      warn-first while the established buckets keep blocking.
 *
 * An `enforce` level is set on `noIncrease` and on each reduction BUCKET:
 *   - "strict" → block local + CI     - "warn-local" → block CI, warn local     - "off" → skip
 * `LINT_DEBT_DRY_RUN=true` downgrades every gate to warn-only (use during the warn-first rollout).
 * `--format json` replaces the report with one JSON object on stdout; exit codes are unchanged. Tools in
 * this repo do not parse that: they import `debtGate()` and get the same object in-process (the agent Stop
 * hook does), the way ESLint offers a Node API beside its CLI.
 *
 * Usage: node lint-debt.mjs [--format text|json]
 *
 * Counts are compared against the merge-base (`git merge-base <target> HEAD`) so a PR is only ever
 * judged on its own delta, never on concurrent movement of the target branch. The check is pure
 * JSON math — it never runs ESLint — so it is cheap and deterministic.
 *
 * @see lint-debt.config.json
 * @see projects/workspace-lint/schemas/lint-debt.schema.json
 */
import { execSync } from 'node:child_process';
import { existsSync, readFileSync, writeSync } from 'node:fs';
import { join } from 'node:path';
import { parseArgs } from 'node:util';

import micromatch from 'micromatch';
import { findAffectedFiles } from 'workspace-scripts/git-affected.mjs';

/** One shape, side by side in each scope; their keys never collide (`.ts`, `.html`, `.mjs` against `.scss`). */
const SUPPRESSIONS_FILES = ['eslint-suppressions.json', 'stylelint-suppressions.json'];
const MANIFEST_FILE = 'lint-debt.config.json';
const AFFECTED_EXTENSIONS = ['.ts', '.mjs', '.html', '.scss'];
const ENFORCE_LEVELS = ['strict', 'warn-local', 'off'];

const isCI = process.env.CI === 'true';
const isDryRun = process.env.LINT_DEBT_DRY_RUN === 'true';

/** Cap on the files each gate lists before collapsing the rest into a count. */
const MAX_REPORTED_FILES = 20;

/** The human report's sink for the current run; `debtGate` sets it. */
let say = /** @type {(line: string) => void} */ (() => {});

/**
 * @typedef {{
 *   package: string,
 *   skipped: string | null,
 *   noIncrease: ReturnType<typeof checkNoIncrease> | null,
 *   reduction: ReturnType<typeof checkReduction> | null,
 * }} DebtReport one package's verdict; files are repo-relative.
 */

// Entry point. `import.meta.main` (Node ≥ 22.18) is true only when this file is what `node` was asked to run —
// directly or through the `lint-debt` bin — and false when the Stop hook imports `debtGate` from it. The
// cast is there because this repo's @types/node predates the field.
if (/** @type {{ main?: boolean }} */ (import.meta).main) {
  main();
}

/** The CLI: `--format text` prints the report, `--format json` prints the object; exit 1 on an enforcing failure. */
function main() {
  const { values: cli } = parseArgs({ args: process.argv.slice(2), options: { format: { type: 'string', default: 'text' } } });
  if (cli.format !== 'text' && cli.format !== 'json') {
    console.error(`lint-debt: unknown --format "${cli.format}" (expected: text | json).`);
    process.exit(1);
  }
  let verdict;
  try {
    verdict = debtGate({ log: cli.format === 'json' ? () => {} : console.log });
  } catch (error) {
    console.error(`lint-debt: ${error.message}`);
    process.exit(1);
  }
  if (cli.format === 'json') {
    // writeSync + exitCode: process.exit would not flush an asynchronous pipe.
    writeSync(1, `${JSON.stringify(verdict.report)}\n`);
  }
  if (verdict.failed) {
    process.exitCode = 1;
  }
}

/**
 * @template T
 * @param {T[]} items
 * @param {(item: T) => string} render
 * @param {string} noun what the leftovers are, e.g. 'file(s)'
 */
function capped(items, render, noun) {
  items.slice(0, MAX_REPORTED_FILES).forEach(item => say(render(item)));
  if (items.length > MAX_REPORTED_FILES) {
    say(`        … and ${items.length - MAX_REPORTED_FILES} more ${noun}`);
  }
}

/**
 * Runs both gates for the package at `cwd` and returns the verdict. Throws on a broken manifest.
 * @param {{ cwd?: string, log?: (line: string) => void }} [options] `log` receives the human report; silent by default.
 * @returns {{ report: DebtReport, failed: boolean }} `failed` is true only for an enforcing failure.
 */
export function debtGate({ cwd = process.cwd(), log = () => {} } = {}) {
  const previous = process.cwd();
  process.chdir(cwd);
  say = log;
  try {
    return gate();
  } finally {
    say = () => {};
    process.chdir(previous);
  }
}

/** @returns {{ report: DebtReport, failed: boolean }} */
function gate() {
  const repoRoot = git('git rev-parse --show-toplevel');
  const projectRoot = git('git rev-parse --show-prefix'); // '' at repo root, else 'projects/<pkg>/'
  const packageLabel = projectRoot || '(root app)';
  /** @type {DebtReport} */
  const report = { package: packageLabel, skipped: null, noIncrease: null, reduction: null };
  const skip = (/** @type {string} */ reason) => {
    say(`⏭️  lint-debt: skipped — ${reason}.`);
    return { report: { ...report, skipped: reason }, failed: false };
  };

  const manifest = readManifest(join(repoRoot, MANIFEST_FILE));
  if (!manifest) {
    return skip(`no ${MANIFEST_FILE} found`);
  }

  say(`⚖️  lint-debt: ${packageLabel}${isDryRun ? ' (dry-run: warn-only)' : ''}`);

  const exemption = getPrLevelExemption(manifest.exemptions ?? {});
  if (exemption) {
    return skip(exemption);
  }

  const mergeBase = resolveBaseCommit();
  if (!mergeBase) {
    // No resolvable base (e.g. a shallow CI checkout that lacks the target ref). Comparing against
    // an empty baseline would flag ALL existing debt as newly added — skip instead of false-failing.
    return skip('could not resolve a base ref (TURBO_SCM_BASE/CHANGE_TARGET)');
  }
  const branchSuppressions = Object.assign({}, ...SUPPRESSIONS_FILES.map(file => readSuppressionsFromDisk(file)));
  const masterSuppressions = Object.assign(
    {},
    ...SUPPRESSIONS_FILES.map(file => readSuppressionsFromGit(mergeBase, `${projectRoot}${file}`)),
  );
  const isExemptPath = buildPathExemption(manifest.exemptions?.paths ?? []);

  report.noIncrease = checkNoIncrease(manifest, masterSuppressions, branchSuppressions, isExemptPath, projectRoot);
  report.reduction = checkReduction(manifest, masterSuppressions, branchSuppressions, isExemptPath, projectRoot);

  const failed =
    (report.noIncrease.enforce === 'error' && report.noIncrease.increases.length > 0) ||
    report.reduction.buckets.some(bucket => !bucket.ok && bucket.enforce === 'error');
  return { report, failed };
}

/**
 * Gate 1 — no suppression count may grow vs. the merge-base (adding baselined debt is blocked).
 * @returns {{ enforce: 'error'|'warn'|'skip', increases: { file: string, ruleId: string, before: number, after: number }[] }} files repo-relative.
 */
function checkNoIncrease(manifest, master, branch, isExemptPath, projectRoot) {
  let mode = resolveMode(manifest.noIncrease?.enforce ?? 'strict');
  if (mode === 'skip') {
    return { enforce: mode, increases: [] };
  }
  if (process.env.LINT_DEBT_ALLOW_INCREASE === 'true') {
    say(`   no-increase: opted out via LINT_DEBT_ALLOW_INCREASE — warn-only.`);
    mode = 'warn';
  }

  const increases = [];
  for (const [file, rules] of Object.entries(branch)) {
    if (isExemptPath(file)) {
      continue;
    }
    for (const [ruleId, entry] of Object.entries(rules)) {
      const before = master[file]?.[ruleId]?.count ?? 0;
      const after = entry?.count ?? 0;
      if (after > before) {
        increases.push({ file: `${projectRoot}${file}`, ruleId, before, after });
      }
    }
  }

  if (increases.length === 0) {
    say(`   ✅ no-increase: no new suppressed violations.`);
    return { enforce: mode, increases };
  }

  const enforcing = mode === 'error';
  say(
    `   ${enforcing ? '❌' : '⚠️ '} no-increase: ${increases.length} suppressed violation(s) added on this branch. Baselining new debt is blocked${enforcing ? '' : ' (warning only)'}.`,
  );
  capped(
    increases,
    ({ file, ruleId, before, after }) => `      • ${file.slice(projectRoot.length)} — ${ruleId}: ${before} → ${after}`,
    'suppression(s)',
  );
  say(`      Fix them in the code, then re-run \`pnpm lint:diff\` so each count returns to its baseline.`);
  return { enforce: mode, increases };
}

/**
 * Gate 2 — the touched files must shed `minReduction` suppressions per bucket.
 * @returns {{ buckets: {
 *   name: string, enforce: 'error'|'warn', rules: string[], required: number, baseline: number, current: number,
 *   toRemove: number, ok: boolean, outstanding: { file: string, ruleIds: string[] }[]
 * }[] }} buckets that are not `off`; files repo-relative.
 */
function checkReduction(manifest, master, branch, isExemptPath, projectRoot) {
  // Enforcement lives on the bucket, not the gate: a newly added bucket rolls out warn-first without
  // weakening the ones already enforcing, and there is exactly one place to look for a bucket's severity.
  const allBuckets = manifest.reduction?.buckets ?? [];
  const modes = allBuckets.map(bucket => resolveMode(bucket.enforce));
  // `every` on an empty array is true, so this also covers "no buckets at all".
  if (modes.every(mode => mode === 'skip')) {
    return { buckets: [] };
  }

  const excludePaths = manifest.exemptions?.paths ?? [];
  // findAffectedFiles returns repo-relative paths across ALL packages. Keep only the files that
  // belong to THIS package (root app = anything outside projects/) before making them
  // package-relative — otherwise a sibling/root path could collide with a suppression key here
  // and skew the bucket tallies.
  const belongsHere = projectRoot
    ? repoRelPath => repoRelPath.startsWith(projectRoot)
    : repoRelPath => !repoRelPath.startsWith('projects/');
  const touched = new Set(
    findAffectedFiles(isCI, { extensions: AFFECTED_EXTENSIONS, quiet: true })
      .filter(belongsHere)
      .map(repoRelPath => repoRelPath.slice(projectRoot.length)) // package-relative
      .filter(pkgRelPath => !micromatch.isMatch(pkgRelPath, excludePaths)), // package-relative, matching isExemptPath
  );
  if (touched.size === 0) {
    say(`   ✅ reduction: no affected files.`);
    return { buckets: [] };
  }

  // First-match precedence over ALL buckets, including `off` ones: an off bucket still CLAIMS its rules.
  // Filtering it out here would release them to the next matching bucket, so disabling one bucket would
  // silently change another's tally — the coupling per-bucket `enforce` exists to remove.
  const bucketOf = ruleId => allBuckets.findIndex(bucket => micromatch.isMatch(ruleId, bucket.rules));
  const tally = allBuckets.map(() => ({ avail: 0, have: 0 }));
  // What is still owed, per bucket: the touched files that carry the debt and the rules they carry.
  // A suppressed violation prints NOTHING from ESLint, so this report is the only place a developer
  // ever learns the file is deprecated — it has to name the file, the rule and the recipe.
  const outstanding = allBuckets.map(() => /** @type {Map<string, Set<string>>} */ (new Map()));
  accumulate(master, touched, isExemptPath, bucketOf, (index, count) => (tally[index].avail += count));
  accumulate(branch, touched, isExemptPath, bucketOf, (index, count, ruleId, file) => {
    tally[index].have += count;
    const rulesForFile = outstanding[index].get(file) ?? new Set();
    outstanding[index].set(file, rulesForFile.add(ruleId));
  });

  const buckets = allBuckets.flatMap((bucket, index) => {
    // An `off` bucket claims and tallies (above) but reports and demands nothing — inert, not deleted.
    if (modes[index] === 'skip') {
      return [];
    }
    const { avail, have } = tally[index];
    const required = Math.min(bucket.minReduction ?? 0, avail);
    const toRemove = Math.max(0, have - (avail - required));
    return [
      {
        name: bucket.name,
        enforce: modes[index],
        rules: bucket.rules,
        required,
        baseline: avail,
        current: have,
        toRemove,
        ok: toRemove === 0,
        outstanding: [...outstanding[index].entries()]
          .sort(([a], [b]) => a.localeCompare(b))
          .map(([file, ruleIds]) => ({ file: `${projectRoot}${file}`, ruleIds: [...ruleIds].sort() })),
      },
    ];
  });

  const failing = buckets.filter(bucket => !bucket.ok);
  if (failing.length === 0) {
    say(
      `   ✅ reduction: ${buckets.map(bucket => `"${bucket.name}" ${bucket.baseline} → ${bucket.current} (need ${bucket.required})`).join(', ')}.`,
    );
    return { buckets };
  }

  const enforcing = failing.some(bucket => bucket.enforce === 'error');
  say(
    `   ${enforcing ? '❌' : '⚠️ '} reduction: files changed on this branch still carry suppressed lint debt. Touching a file makes its debt due${enforcing ? '' : ' (warning only)'}.`,
  );
  for (const bucket of failing) {
    say(
      `      Remove ${bucket.toRemove} suppressed violation(s) of ${bucket.rules.join(' or ')} (bucket "${bucket.name}"${bucket.enforce === 'error' ? '' : ', warning only'}: baseline ${bucket.baseline}, now ${bucket.current}) from one of:`,
    );
    capped(bucket.outstanding, ({ file, ruleIds }) => `        ${file.slice(projectRoot.length)} — ${ruleIds.join(', ')}`, 'file(s)');
  }
  say(
    `      Ask your agent to invoke the \`fz-eslint-fix\` skill: it finds the lines and, for fz/* and fz-template/* rules, follows the migration guide.`,
  );
  return { buckets };
}

/**
 * Sums suppression counts over the touched, non-exempt files, routing each rule's count to its bucket.
 * @param {Record<string, Record<string, {count: number}>>} suppressions
 * @param {Set<string>} touched
 * @param {(file: string) => boolean} isExemptPath
 * @param {(ruleId: string) => number} bucketOf
 * @param {(bucketIndex: number, count: number, ruleId: string, file: string) => void} add
 */
function accumulate(suppressions, touched, isExemptPath, bucketOf, add) {
  for (const [file, rules] of Object.entries(suppressions)) {
    if (!touched.has(file) || isExemptPath(file)) {
      continue;
    }
    for (const [ruleId, entry] of Object.entries(rules)) {
      const index = bucketOf(ruleId);
      if (index >= 0) {
        add(index, entry?.count ?? 0, ruleId, file);
      }
    }
  }
}

/**
 * Resolves a manifest `enforce` level to a runtime mode for the current environment.
 * @param {'strict'|'warn-local'|'off'} level
 * @returns {'error'|'warn'|'skip'}
 */
function resolveMode(level) {
  if (level === 'off') {
    return 'skip';
  }
  const base = level === 'strict' ? 'error' : isCI ? 'error' : 'warn';
  return isDryRun ? 'warn' : base;
}

/**
 * @param {string[]} paths - Glob patterns of files exempt from every gate.
 * @returns {(file: string) => boolean}
 */
function buildPathExemption(paths) {
  return file => paths.length > 0 && micromatch.isMatch(file, paths);
}

/**
 * @param {Record<string, unknown>} exemptions
 * @returns {string | null} A reason if the whole PR is exempt, else null.
 */
function getPrLevelExemption(exemptions) {
  // CHANGE_BRANCH holds the real source branch on Jenkins PR builds; there GIT_BRANCH is "PR-<id>"
  // and the checkout is detached (rev-parse → "HEAD"), so hotfix/revert prefixes only match via it.
  const branch = (process.env.CHANGE_BRANCH ?? process.env.GIT_BRANCH ?? git('git rev-parse --abbrev-ref HEAD')).replace(/^origin\//, '');
  const matchedPrefix = /** @type {string[]} */ (exemptions.branchPrefixes ?? []).find(prefix => branch.startsWith(prefix));
  if (matchedPrefix) {
    return `branch "${branch}" matches exempt prefix "${matchedPrefix}"`;
  }

  const exemptLabels = /** @type {string[]} */ (exemptions.labels ?? []);
  const prLabels = (process.env.PR_LABELS ?? '')
    .split(',')
    .map(label => label.trim())
    .filter(Boolean);
  const matchedLabel = prLabels.find(label => exemptLabels.includes(label));
  if (matchedLabel) {
    return `PR carries exempt label "${matchedLabel}"`;
  }

  if (/** @type {string[]} */ (exemptions.kinds ?? []).includes('revert') && isRevertOnlyBranch()) {
    return 'PR contains only revert commits';
  }

  if (/** @type {string[]} */ (exemptions.kinds ?? []).includes('merge') && isMergeInProgress()) {
    // ponytail: transient — once the merge commit lands, merge-base advances past the merged
    // branch's already-baselined debt, so CI re-validates the result cleanly with no exemption.
    return 'merge in progress — incoming debt was already baselined on the merged branch';
  }

  return null;
}

/** @returns {boolean} True during an in-progress `git merge` (before the merge commit is created). */
function isMergeInProgress() {
  try {
    execSync('git rev-parse -q --verify MERGE_HEAD', { stdio: 'ignore' });
    return true;
  } catch {
    return false;
  }
}

/** @returns {boolean} True when every non-merge commit since the base is a revert. */
function isRevertOnlyBranch() {
  const mergeBase = resolveBaseCommit();
  if (!mergeBase) {
    return false;
  }
  const subjects = git(`git log --no-merges --format=%s ${mergeBase}..HEAD`)
    .split('\n')
    .map(line => line.trim())
    .filter(Boolean);
  return subjects.length > 0 && subjects.every(subject => subject.startsWith('Revert '));
}

/**
 * Resolves the merge-base commit to diff against. Prefers TURBO_SCM_BASE (origin-qualified by the
 * Jenkinsfile, matching `turbo --affected`), then CHANGE_TARGET, then origin/master. A bare branch
 * name (e.g. Jenkins CHANGE_TARGET="master") is also retried as `origin/<name>`, since shallow CI
 * checkouts often lack the local branch.
 * @returns {string | null} The merge-base commit SHA, or null when no candidate resolves.
 */
function resolveBaseCommit() {
  const raw = process.env.TURBO_SCM_BASE ?? process.env.CHANGE_TARGET ?? 'origin/master';
  const candidates = raw.includes('/') ? [raw] : [raw, `origin/${raw}`];
  for (const ref of candidates) {
    try {
      return execSync(`git merge-base ${ref} HEAD`, { encoding: 'utf-8', stdio: ['ignore', 'pipe', 'ignore'] }).trim();
    } catch {
      // Try the next candidate ref (stderr silenced — a miss here is expected, not an error).
    }
  }
  return null;
}

/** @param {string} path @returns {any | null} */
function readManifest(path) {
  if (!existsSync(path)) {
    return null;
  }
  let manifest;
  try {
    manifest = JSON.parse(readFileSync(path, 'utf-8'));
  } catch (error) {
    throw new Error(`failed to parse ${MANIFEST_FILE}: ${error.message}`);
  }
  validateManifest(manifest);
  return manifest;
}

/**
 * Rejects a broken manifest before any output, listing every problem by bucket.
 * @param {any} manifest
 */
function validateManifest(manifest) {
  const problems = [];
  const level = manifest.noIncrease?.enforce;
  if (level !== undefined && !ENFORCE_LEVELS.includes(level)) {
    problems.push(`noIncrease.enforce is "${level}"`);
  }
  if (manifest.reduction?.enforce !== undefined) {
    problems.push('reduction.enforce is no longer read: set `enforce` on each bucket instead');
  }
  (manifest.reduction?.buckets ?? []).forEach((bucket, index) => {
    if (!ENFORCE_LEVELS.includes(bucket.enforce)) {
      problems.push(
        `bucket "${bucket.name ?? `#${index + 1}`}" has enforce ${bucket.enforce === undefined ? 'missing' : `"${bucket.enforce}"`}`,
      );
    }
  });
  if (problems.length > 0) {
    throw new Error(
      `invalid ${MANIFEST_FILE} (enforce must be one of: ${ENFORCE_LEVELS.join(' | ')}):\n${problems.map(problem => `  - ${problem}`).join('\n')}`,
    );
  }
}

/** @param {string} path @returns {Record<string, Record<string, {count: number}>>} */
function readSuppressionsFromDisk(path) {
  return existsSync(path) ? JSON.parse(readFileSync(path, 'utf-8')) : {};
}

/** @param {string} ref @param {string} repoRelPath @returns {Record<string, Record<string, {count: number}>>} */
function readSuppressionsFromGit(ref, repoRelPath) {
  try {
    return JSON.parse(execSync(`git show ${ref}:${repoRelPath}`, { encoding: 'utf-8', stdio: ['ignore', 'pipe', 'ignore'] }));
  } catch {
    return {}; // File absent at the base (e.g. a brand-new package) → no prior debt.
  }
}

/** @param {string} command @returns {string} Trimmed stdout. */
function git(command) {
  return execSync(command, { encoding: 'utf-8' }).trim();
}
