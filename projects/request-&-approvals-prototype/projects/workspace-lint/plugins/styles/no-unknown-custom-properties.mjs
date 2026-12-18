// @ts-check
import fs from 'node:fs';
import { isAbsolute } from 'node:path';

import stylelint from 'stylelint';

const {
  createPlugin,
  utils: { report, ruleMessages, validateOptions },
} = stylelint;

/** @typedef {NonNullable<NonNullable<import('stylelint').PostcssResult['opts']['syntax']>['parse']>} Parse */

// The cast is there because this repo's @types/node predates `fs.globSync` (Node 22).
const globSync = /** @type {(pattern: string) => string[]} */ (/** @type {{ globSync: unknown }} */ (/** @type {unknown} */ (fs)).globSync);

/**
 * `fz/no-unknown-ignt-custom-properties`, the migration queue: no generated file declares an `--ignt-*` foundation any
 * more, so a foundation read moves to its `--fv-*` token.
 */
export const ignt = unknownCustomProperties(
  'ignt',
  'For a foundation, read its --fv-* token. A component knob needs a reference file that declares it: a declaration in this file or a var() fallback does not count.',
);

/** `fz/no-unknown-fv-custom-properties`, the typo guard: only the generated brand files declare `--fv-*` tokens. */
export const fv = unknownCustomProperties(
  'fv',
  'Only the generated brand files (projects/ignite/theme/dist/web/brands) declare --fv-* tokens: a declaration in this file or a var() fallback does not count.',
);

/**
 * The built-in `no-unknown-custom-properties`, narrowed to `--<prefix>-*` and strict: a name is known only when one of
 * the `referenceFiles` declares it, as `--<prefix>-x: …` or `@property --<prefix>-x`. A declaration in the linted file
 * itself or a `var()` fallback does not count.
 *
 * Stylelint 16 does not tell a rule which config it came from, so `referenceFiles` takes absolute globs; a config
 * builds them from its own directory, as Stylelint 17 resolves its `referenceFiles`.
 *
 * @param {string} prefix
 * @param {string} hint what to do instead, appended to the rejection
 */
function unknownCustomProperties(prefix, hint) {
  const ruleName = `fz/no-unknown-${prefix}-custom-properties`;
  const messages = ruleMessages(ruleName, {
    rejected: (/** @type {string} */ name) => `Unexpected unknown custom property "${name}". ${hint}`,
  });
  // A `var()` reading a `--<prefix>-*` name. A name built with Sass interpolation (`--ignt-#{$x}`) cannot be checked.
  const usage = new RegExp(String.raw`var\(\s*(--${prefix}-[\w-]+)(?![\w-]|#\{)`, 'g');
  const declaration = new RegExp(`^--${prefix}-`);
  /** @type {Map<string, Set<string>>} the names each set of reference globs declares, read once per process */
  const referenceCache = new Map();

  /** @type {import('stylelint').Rule<true, { referenceFiles?: string | string[] } | undefined>} */
  const rule = (primary, secondaryOptions) => (root, result) => {
    const valid = validateOptions(
      result,
      ruleName,
      { actual: primary },
      { actual: secondaryOptions, possible: { referenceFiles: [isAbsoluteGlob] }, optional: true },
    );
    if (!valid) {
      return;
    }
    const parse = /** @type {Parse} */ (result.opts.syntax?.parse);
    const known = referenceNames([secondaryOptions?.referenceFiles ?? []].flat(), parse);

    /**
     * @param {Parameters<typeof report>[0]['node']} node
     * @param {string} value
     */
    const check = (node, value) => {
      for (const [, name] of value.matchAll(usage)) {
        if (!known.has(name)) {
          report({ message: messages.rejected(name), node, word: name, result, ruleName });
        }
      }
    };
    root.walkDecls(decl => check(decl, decl.value));
    // Sass reads a custom property outside a declaration too: `@return var(--ignt-x)`, `@include m(var(--ignt-x))`.
    root.walkAtRules(atRule => check(atRule, atRule.params));
  };

  rule.ruleName = ruleName;
  rule.messages = messages;

  /**
   * @param {string[]} globs absolute
   * @param {Parse} parse the parser of the linted file's syntax
   */
  function referenceNames(globs, parse) {
    const key = JSON.stringify(globs);
    let names = referenceCache.get(key);
    if (!names) {
      names = new Set();
      for (const glob of globs) {
        const files = globSync(glob);
        if (files.length === 0) {
          throw new Error(`${ruleName}: no files match the reference pattern "${glob}".`);
        }
        for (const file of files) {
          addDeclared(parse(fs.readFileSync(file, 'utf8'), { from: file }), names);
        }
      }
      referenceCache.set(key, names);
    }
    return names;
  }

  /**
   * @param {ReturnType<Parse>} root
   * @param {Set<string>} names
   */
  function addDeclared(root, names) {
    root.walkDecls(declaration, ({ prop }) => {
      names.add(prop);
    });
    root.walkAtRules('property', ({ params }) => {
      names.add(params.trim());
    });
  }

  return { plugin: createPlugin(ruleName, rule), ruleName, messages };
}

/** @param {unknown} value */
function isAbsoluteGlob(value) {
  return typeof value === 'string' && isAbsolute(value);
}
