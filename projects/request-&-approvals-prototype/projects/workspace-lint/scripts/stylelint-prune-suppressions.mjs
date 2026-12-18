// @ts-check
import { relative } from 'node:path';

/** @typedef {Record<string, Record<string, { count: number }>>} Suppressions file → rule → recorded count */
/** @typedef {{ source: string, invalidOptionWarnings: unknown[], warnings: { rule: string, severity: string }[] }} LintResult */

/**
 * Error counts per rule of each file in a Stylelint `json` report, keyed by path from the cwd like the baseline.
 * A file that did not parse, or was linted with an invalid rule option, is left out: its rules never ran, so its
 * recorded counts must stand.
 *
 * @param {LintResult[]} results
 * @returns {Record<string, Record<string, number>>}
 */
export function countErrors(results) {
  return Object.fromEntries(
    results
      .filter(
        ({ invalidOptionWarnings, warnings }) =>
          invalidOptionWarnings.length === 0 && !warnings.some(({ rule }) => rule === 'CssSyntaxError'),
      )
      .map(({ source, warnings }) => {
        /** @type {Record<string, number>} */
        const counts = {};
        for (const { rule, severity } of warnings) {
          if (severity === 'error') {
            counts[rule] = (counts[rule] ?? 0) + 1;
          }
        }
        return [relative(process.cwd(), source), counts];
      }),
  );
}

/**
 * ESLint's `--prune-suppressions`, which Stylelint lacks: each linted file's recorded counts drop to the errors it
 * holds now, and the keys of files gone from disk are removed. A count never rises and no file or rule is added,
 * so pruning can never baseline a new problem.
 *
 * @param {Suppressions} recorded the committed baseline
 * @param {Record<string, Record<string, number>>} actual error counts per rule of every file just linted, keyed like `recorded`
 * @param {(file: string) => boolean} exists
 * @returns {Suppressions}
 */
export function pruneSuppressions(recorded, actual, exists) {
  /** @type {Suppressions} */
  const pruned = {};
  for (const [file, rules] of Object.entries(recorded)) {
    if (!exists(file)) {
      continue;
    }
    const counts = actual[file];
    /** @type {Record<string, { count: number }>} */
    const kept = {};
    for (const [rule, { count }] of Object.entries(rules)) {
      const now = counts ? Math.min(count, counts[rule] ?? 0) : count;
      if (now > 0) {
        kept[rule] = { count: now };
      }
    }
    if (Object.keys(kept).length > 0) {
      pruned[file] = kept;
    }
  }
  return pruned;
}
