import angular from 'angular-eslint';
import { defineConfig } from 'eslint/config';

import { isEnforcementEnabled } from '../utils.mjs';

/**
 * Template rules Angular 19 turns on, or changes the behaviour of, over templates that predate them.
 * They ride the repo's own ratchet: `error` where enforcement is on, so `lint:diff` blocks new
 * violations on the files a PR touches against the baseline in `eslint-suppressions.json`; `warn`
 * where it is off, so `lint:ci` keeps master green and reports them as metrics instead.
 *
 * @todo Remove each rule from this list as its violations are fixed.
 */
const suppressedRulesSeverity = isEnforcementEnabled() ? 'error' : 'warn';
const templateV19SuppressedRules = {
  // The rule existed at 18 and reported nothing; v19 counts the `@if` / `@for` blocks this repo
  // migrated to, so 107 templates cross the default threshold.
  '@angular-eslint/template/cyclomatic-complexity': suppressedRulesSeverity,
  // New in v19: 3 findings.
  '@angular-eslint/template/prefer-contextual-for-variables': suppressedRulesSeverity,
  // New in v19: 36 findings.
  '@angular-eslint/template/prefer-static-string-properties': suppressedRulesSeverity,
  // New in v19: 75 findings.
  '@angular-eslint/template/prefer-template-literal': suppressedRulesSeverity,
};

export const htmlRecommendedConfig = defineConfig([
  {
    extends: [angular.configs.templateRecommended],
  },
]);

export const htmlStrictConfig = defineConfig([
  {
    extends: [angular.configs.templateAll],
    rules: {
      '@angular-eslint/template/i18n': 'off', // We don't use i18n in our templates.
      '@angular-eslint/template/no-call-expression': 'off', // This rule causes issues with Signal bindings. Re-check once we migrate to Angular v19.
      ...templateV19SuppressedRules,
    },
  },
]);
