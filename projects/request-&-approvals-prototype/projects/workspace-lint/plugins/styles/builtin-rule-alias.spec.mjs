import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import stylelint from 'stylelint';

import { builtinRuleAlias } from './builtin-rule-alias.mjs';

/**
 * @param {string} code
 * @param {Record<string, unknown>} rules
 */
async function problems(code, rules) {
  const plugins = Object.keys(rules).map(name => builtinRuleAlias(name, 'selector-disallowed-list'));
  const { results } = await stylelint.lint({ code, config: { plugins, rules } });
  return results[0].warnings.map(({ line, rule, text }) => ({ line, rule, text }));
}

describe('builtinRuleAlias', () => {
  it('reports what the built-in rule finds, under its own id and message', async () => {
    assert.deepEqual(await problems('.ngb-x {}', { 'fz/a': [['/\\.ngb-/'], { message: 'No ngb.' }] }), [
      { line: 1, rule: 'fz/a', text: 'No ngb. (fz/a)' },
    ]);
  });

  it('keeps the settings of two aliases of one built-in rule apart', async () => {
    const rules = { 'fz/a': [['/\\.ngb-/'], { message: 'No ngb.' }], 'fz/b': [['/ignt-table/'], { message: 'No table.' }] };
    assert.deepEqual(await problems('.ngb-x {}\n.ignt-table__cell {}', rules), [
      { line: 1, rule: 'fz/a', text: 'No ngb. (fz/a)' },
      { line: 2, rule: 'fz/b', text: 'No table. (fz/b)' },
    ]);
  });

  it('leaves a file it only warns about unerrored', async () => {
    const { results } = await stylelint.lint({
      code: '.ngb-x {}',
      config: {
        plugins: [builtinRuleAlias('fz/a', 'selector-disallowed-list')],
        rules: { 'fz/a': [['/\\.ngb-/'], { severity: 'warning' }] },
      },
    });
    assert.equal(results[0].errored, false);
  });

  it('throws on a base rule Stylelint does not have', () => {
    assert.throws(() => builtinRuleAlias('fz/a', 'selector-disalowed-list'), /"selector-disalowed-list" is not a built-in/);
  });
});
