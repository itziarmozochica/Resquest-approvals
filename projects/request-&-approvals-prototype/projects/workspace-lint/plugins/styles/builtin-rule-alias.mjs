// @ts-check
import stylelint from 'stylelint';

const {
  createPlugin,
  rules: builtinRules,
  utils: { checkAgainstRule, report, ruleMessages },
} = stylelint;

/**
 * A Stylelint plugin that runs the built-in `baseRule` with its own options and reports under its own `name`, the way
 * the ESLint deprecations register `fz/*` ids against a built-in rule. Two aliases of one built-in rule keep their own
 * settings, messages and suppression keys; the built-in id holds a single setting per file.
 *
 * @param {string} name
 * @param {string} baseRule a built-in rule name; an unknown one throws, so a typo cannot silently stop a rule
 */
export function builtinRuleAlias(name, baseRule) {
  if (!(baseRule in builtinRules)) {
    throw new Error(`${name}: "${baseRule}" is not a built-in Stylelint rule.`);
  }
  /** @type {import('stylelint').Rule} */
  const rule = (primary, secondaryOptions) => async (root, result) => {
    // No `result`: the base rule then reports into a scratch result, so its own default severity cannot mark the file errored.
    await checkAgainstRule({ ruleName: baseRule, ruleSettings: [primary, secondaryOptions], root }, warning => {
      report({
        ruleName: name,
        result,
        node: /** @type {Parameters<typeof report>[0]['node']} */ (warning.node),
        start: { line: warning.line, column: warning.column },
        end: { line: warning.endLine ?? warning.line, column: warning.endColumn ?? warning.column },
        message: warning.text.replace(`(${baseRule})`, `(${name})`),
      });
    });
  };
  rule.ruleName = name;
  rule.messages = ruleMessages(name, {});
  return createPlugin(name, rule);
}
