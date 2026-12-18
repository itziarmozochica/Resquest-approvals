import assert from 'node:assert/strict';
import { join } from 'node:path';
import { describe, it } from 'node:test';

import { countErrors, pruneSuppressions } from './stylelint-prune-suppressions.mjs';

const exists = () => true;

describe('countErrors', () => {
  const result = (file, warnings, invalidOptionWarnings = []) => ({ source: join(process.cwd(), file), invalidOptionWarnings, warnings });

  it('counts the errors of each file per rule, keyed by its path from the cwd', () => {
    const warnings = [
      { rule: 'rule', severity: 'error' },
      { rule: 'rule', severity: 'error' },
      { rule: 'other', severity: 'warning' },
    ];

    assert.deepEqual(countErrors([result('a.scss', warnings)]), { 'a.scss': { rule: 2 } });
  });

  it('leaves out a file that did not parse or ran with an invalid rule option', () => {
    const results = [
      result('broken.scss', [{ rule: 'CssSyntaxError', severity: 'error' }]),
      result('misconfigured.scss', [], [{ text: 'Invalid option value "x" for rule "rule"' }]),
    ];

    assert.deepEqual(countErrors(results), {});
  });
});

describe('pruneSuppressions', () => {
  it('lowers a count to the errors the linted file still holds', () => {
    const recorded = { 'a.scss': { rule: { count: 3 } } };

    assert.deepEqual(pruneSuppressions(recorded, { 'a.scss': { rule: 2 } }, exists), { 'a.scss': { rule: { count: 2 } } });
  });

  it('removes a rule with no errors left, and the file once it has no rules', () => {
    const recorded = { 'a.scss': { fixed: { count: 2 } }, 'b.scss': { fixed: { count: 1 }, kept: { count: 1 } } };
    const actual = { 'a.scss': {}, 'b.scss': { kept: 1 } };

    assert.deepEqual(pruneSuppressions(recorded, actual, exists), { 'b.scss': { kept: { count: 1 } } });
  });

  it('never raises a count, adds a rule or adds a file', () => {
    const recorded = { 'a.scss': { rule: { count: 1 } } };
    const actual = { 'a.scss': { rule: 4, other: 2 }, 'new.scss': { rule: 1 } };

    assert.deepEqual(pruneSuppressions(recorded, actual, exists), recorded);
  });

  it('keeps the entries of files that were not linted', () => {
    const recorded = { 'untouched.scss': { rule: { count: 5 } } };

    assert.deepEqual(pruneSuppressions(recorded, {}, exists), recorded);
  });

  it('removes the keys of files gone from disk, linted or not', () => {
    const recorded = { 'deleted.scss': { rule: { count: 1 } }, 'kept.scss': { rule: { count: 1 } } };

    assert.deepEqual(
      pruneSuppressions(recorded, {}, file => file !== 'deleted.scss'),
      { 'kept.scss': { rule: { count: 1 } } },
    );
  });
});
