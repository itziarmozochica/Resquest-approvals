import assert from 'node:assert/strict';
import { join } from 'node:path';
import { describe, it } from 'node:test';

import stylelint from 'stylelint';

import { fv, ignt } from './no-unknown-custom-properties.mjs';

/**
 * @param {string} code
 * @param {Record<string, unknown>} rules
 */
async function lint(code, rules) {
  const { results } = await stylelint.lint({ code, config: { customSyntax: 'postcss-scss', plugins: [ignt.plugin, fv.plugin], rules } });
  return results[0];
}

/**
 * @param {string} code
 * @param {string[]} [referenceFiles] relative to this file, as a package config passes them
 * @param {typeof ignt} [rule]
 */
async function rejectedNames(code, referenceFiles = ['fixtures/*.scss'], rule = ignt) {
  const absolute = referenceFiles.map(glob => join(import.meta.dirname, glob));
  const { warnings } = await lint(code, { [rule.ruleName]: [true, { referenceFiles: absolute }] });
  return warnings.map(({ text }) => text);
}

describe(ignt.ruleName, () => {
  const { messages } = ignt;

  it('rejects an --ignt-* name nothing declares, with or without a fallback', async () => {
    assert.deepEqual(await rejectedNames('a { color: var(--ignt-x); inset: var(--ignt-y, 0); }'), [
      messages.rejected('--ignt-x'),
      messages.rejected('--ignt-y'),
    ]);
  });

  it('rejects a read in a Sass at-rule', async () => {
    const code = '@function f() { @return var(--ignt-x); }\na { @include m(var(--ignt-y)); }';
    assert.deepEqual(await rejectedNames(code), [messages.rejected('--ignt-x'), messages.rejected('--ignt-y')]);
  });

  it('rejects one read inside another var() fallback', async () => {
    assert.deepEqual(await rejectedNames('a { color: var(--x, var(--ignt-z)); }'), [messages.rejected('--ignt-z')]);
  });

  it('rejects a name only this file declares, as a declaration or with @property', async () => {
    const code = `
      :where(.c) { --ignt-x: 0; }
      @property --ignt-y { syntax: '*'; inherits: false; }
      a { inset: var(--ignt-x) var(--ignt-y); }
    `;
    assert.deepEqual(await rejectedNames(code), [messages.rejected('--ignt-x'), messages.rejected('--ignt-y')]);
  });

  it('knows the names a reference file declares', async () => {
    assert.deepEqual(await rejectedNames('a { inset: var(--ignt-fixture-knob); }'), []);
  });

  it('ignores other custom properties and interpolated names', async () => {
    assert.deepEqual(await rejectedNames('a { inset: var(--x) var(--fv-x) var(--ignt-#{$name}); }'), []);
  });

  it('fails the run when a reference pattern matches no file', async () => {
    await assert.rejects(rejectedNames('a {}', ['nowhere/*.css']), /no files match the reference pattern ".*\/nowhere\/\*\.css"/);
  });

  it('rejects a relative reference pattern as an invalid option', async () => {
    const { invalidOptionWarnings } = await lint('a {}', { [ignt.ruleName]: [true, { referenceFiles: ['fixtures/*.scss'] }] });
    assert.equal(invalidOptionWarnings.length, 1);
  });
});

describe(fv.ruleName, () => {
  const { messages } = fv;

  it('rejects an --fv-* name nothing declares, and one only this file declares', async () => {
    const code = ':where(.c) { --fv-y: 0; }\na { color: var(--fv-x, red); inset: var(--fv-y); }';
    assert.deepEqual(await rejectedNames(code, undefined, fv), [messages.rejected('--fv-x'), messages.rejected('--fv-y')]);
  });

  it('knows the names a reference file declares and ignores other prefixes', async () => {
    assert.deepEqual(await rejectedNames('a { inset: var(--fv-fixture-token) var(--ignt-x); }', undefined, fv), []);
  });
});
