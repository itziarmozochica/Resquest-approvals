import { basename, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

import { builtinRuleAlias } from '../../plugins/styles/builtin-rule-alias.mjs';
import { isEnforcementEnabled } from '../../utils.mjs';
import * as ngbootstrapCustomProperties from './ngbootstrap-custom-properties/rule.mjs';
import * as ngbootstrapFunctions from './ngbootstrap-functions/rule.mjs';
import * as ngbootstrapSelectors from './ngbootstrap-selectors/rule.mjs';
import * as unknownIgntCustomProperties from './unknown-ignt-custom-properties/rule.mjs';

const deprecationsSeverity = isEnforcementEnabled() ? 'error' : 'warning';

const folderRules = [
  ngbootstrapCustomProperties.rule,
  ngbootstrapFunctions.rule,
  ngbootstrapSelectors.rule,
  unknownIgntCustomProperties.rule,
];

const seenFolderIds = new Set();
const fzFolderRules = folderRules.map(rule => {
  const expectedName = `no-${basename(dirname(fileURLToPath(rule.url)))}`;
  if (rule.name !== expectedName) {
    // The directory is the only copy of the id that cannot be mistyped without the import failing, so it is what
    // validates `name`; a typo would keep the rule firing under an id no suppression is keyed on.
    throw new Error(`fz/${rule.name} does not match its folder — expected "${expectedName}"`);
  }
  if (seenFolderIds.has(rule.name)) {
    // A copy-pasted `name` in a second folder would register the same id twice, and one definition would win.
    throw new Error(`fz/${rule.name} is declared by two folders — each folder needs its own rule name`);
  }
  seenFolderIds.add(rule.name);
  if ('plugin' in rule === 'baseRule' in rule) {
    throw new Error(`fz/${rule.name} needs either a baseRule (an alias of a built-in rule) or a plugin, not both`);
  }
  if ('plugin' in rule) {
    const { ruleName } = /** @type {{ ruleName: string }} */ (rule.plugin);
    if (ruleName !== `fz/${rule.name}`) {
      // The plugin's id is what Stylelint registers, so a mismatch would leave the folder's definition unknown.
      throw new Error(`fz/${rule.name}: its plugin registers "${ruleName}"`);
    }
    return rule.plugin;
  }
  // Throws on an unknown `baseRule`, which would otherwise silently stop the rule and its debt.
  return builtinRuleAlias(`fz/${rule.name}`, rule.baseRule);
});
const fzFolderRuleDefinitions = Object.fromEntries(folderRules.map(rule => [`fz/${rule.name}`, rule.getDefinition(deprecationsSeverity)]));

/**
 * Every SCSS deprecation. A `stylelint.config.mjs` extends it next to the shared config, the way an
 * `eslint.config.mjs` extends `angularDeprecations` and `htmlDeprecations`.
 */
export default {
  plugins: fzFolderRules,
  rules: fzFolderRuleDefinitions,
};
