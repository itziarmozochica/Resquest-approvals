import { basename, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

import { defineConfig } from 'eslint/config';
import { builtinRules } from 'eslint/use-at-your-own-risk';

import { isEnforcementEnabled } from '../../utils.mjs';
import { angularCdkRuleIds, getAngularCdkRuleDefinitions } from './angular-cdk.mjs';
import { angularEffectsRuleIds, getAngularEffectsRuleDefinitions } from './angular-effects.mjs';
import { angularSanitizerRuleIds, getAngularSanitizerRuleDefinitions } from './angular-sanitizer.mjs';
import { feverzoneRuleIds, getFeverzoneRuleDefinitions } from './feverzone.mjs';
import { fontawesomeRuleIds, getFontawesomeRuleDefinitions } from './fontawesome.mjs';
import * as igntButton from './fz-original-ignt-button/rule.mjs';
import * as legacyIgntToggleCard from './legacy-ignt-toggle-card/rule.mjs';
import * as legacyIgntToggle from './legacy-ignt-toggle/rule.mjs';
import * as legacyToastService from './legacy-toast-service/rule.mjs';
import { getNgBootstrapRuleDefinitions, ngBootstrapRuleIds } from './ng-bootstrap.mjs';
import * as ngbootstrapDropdown from './ngbootstrap-dropdown/rule.mjs';
import * as ngbootstrapModal from './ngbootstrap-modal/rule.mjs';

/**
 * Even though the builtinRules export is currently marked as deprecated, the community is pushing to keep the builtin rule definitions available.
 * It is still available in the ESLint v10.
 * @see https://github.com/eslint/eslint/issues/19013
 */

const deprecationsSeverity = isEnforcementEnabled() ? 'error' : 'warn';
const noRestrictedImportsRule = builtinRules.get('no-restricted-imports');
const fzNoRestrictedImportsRules = Object.fromEntries(
  [...ngBootstrapRuleIds, ...fontawesomeRuleIds, ...feverzoneRuleIds, ...angularCdkRuleIds].map(id => [id, noRestrictedImportsRule]),
);
const noRestrictedSyntaxRule = builtinRules.get('no-restricted-syntax');
const fzNoRestrictedSyntaxRules = Object.fromEntries(
  [...angularSanitizerRuleIds, ...angularEffectsRuleIds].map(id => [id, noRestrictedSyntaxRule]),
);

/**
 * Folder-shaped deprecations: one directory per rule, holding the rule and its `migration.md` guide.
 * Rules still declared in the vendor files above keep working unchanged; move one here when it gets a
 * guide, and delete the whole directory when its migration finishes. A rule's `message` names its own
 * guide path, so nothing resolves one at runtime.
 * @see ../../AGENTS.md
 */
const folderRules = [
  igntButton.rule,
  legacyIgntToggle.rule,
  legacyIgntToggleCard.rule,
  legacyToastService.rule,
  ngbootstrapDropdown.rule,
  ngbootstrapModal.rule,
];

const vendorRuleDefinitions = {
  ...getNgBootstrapRuleDefinitions(deprecationsSeverity),
  ...getFontawesomeRuleDefinitions(deprecationsSeverity),
  ...getFeverzoneRuleDefinitions(deprecationsSeverity),
  ...getAngularCdkRuleDefinitions(deprecationsSeverity),
  ...getAngularSanitizerRuleDefinitions(deprecationsSeverity),
  ...getAngularEffectsRuleDefinitions(deprecationsSeverity),
};
// Both halves of a vendor declaration: a rule whose id was deleted but whose definition was left behind
// would otherwise slip past the guard, and the folder's definition would overwrite it silently.
const vendorRuleIds = new Set([
  ...ngBootstrapRuleIds,
  ...fontawesomeRuleIds,
  ...feverzoneRuleIds,
  ...angularCdkRuleIds,
  ...angularSanitizerRuleIds,
  ...angularEffectsRuleIds,
  ...Object.keys(vendorRuleDefinitions).map(id => id.replace(/^fz\//, '')),
]);

const seenFolderIds = new Set();
const fzFolderRules = Object.fromEntries(
  folderRules.map(rule => {
    const expectedName = `no-${basename(dirname(fileURLToPath(rule.url)))}`;
    if (rule.name !== expectedName) {
      // The directory is the only copy of the id that cannot be mistyped without the import failing, so it
      // is what validates `name`. A typo, or a namespaced `fz/…`, would keep the rule FIRING under a new id
      // while every suppression keyed on the real one goes stale — which the three guards below cannot see.
      throw new Error(`fz/${rule.name} does not match its folder — expected "${expectedName}"`);
    }
    if (seenFolderIds.has(rule.name)) {
      // Object.fromEntries keeps the last of two identical keys, so a copy-pasted `name` in a second
      // folder would silently replace the first — one rule stops firing, and stops reporting debt.
      throw new Error(`fz/${rule.name} is declared by two folders — each folder needs its own rule name`);
    }
    seenFolderIds.add(rule.name);
    if (vendorRuleIds.has(rule.name)) {
      // Object spread would silently let the folder definition overwrite the vendor one (last wins) —
      // the likely mistake when moving a rule into a folder is forgetting to delete the vendor entry.
      throw new Error(`fz/${rule.name} is declared in BOTH a vendor file and a folder — delete the vendor entry`);
    }
    const base = builtinRules.get(rule.baseRule);
    if (base === undefined) {
      // Registering `undefined` would make the rule silently stop firing — and stop reporting debt.
      throw new Error(`fz/${rule.name}: unknown baseRule "${rule.baseRule}"`);
    }
    return [rule.name, base];
  }),
);
const fzFolderRuleDefinitions = Object.fromEntries(folderRules.map(rule => [`fz/${rule.name}`, rule.getDefinition(deprecationsSeverity)]));

export default defineConfig([
  {
    plugins: {
      fz: {
        rules: {
          ...fzNoRestrictedImportsRules,
          ...fzNoRestrictedSyntaxRules,
          ...fzFolderRules,
        },
      },
    },
    rules: {
      ...vendorRuleDefinitions,
      ...fzFolderRuleDefinitions,
    },
  },
]);
