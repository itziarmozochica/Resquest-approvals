import angular from 'angular-eslint';
import { defineConfig } from 'eslint/config';

import { isEnforcementEnabled } from '../utils.mjs';

/**
 * Rules Angular 19 turns on, or changes the behaviour of, over code that predates them. They ride the
 * repo's own ratchet: `error` where enforcement is on, so `lint:diff` blocks new violations on the
 * files a PR touches against the baseline in `eslint-suppressions.json`; `warn` where it is off, so
 * `lint:ci` keeps master green and reports them as metrics instead.
 *
 * @todo Remove each rule from this list as its violations are fixed.
 */
const suppressedRulesSeverity = isEnforcementEnabled() ? 'error' : 'warn';
const angularV19SuppressedRules = {
  // v19 extends the rule to signal outputs, where 18 only read the `@Output()` decorator: 2 findings,
  // both `select = output<…>()` in fz-guestlists. Renaming them is a public API change, not an upgrade.
  '@angular-eslint/no-output-native': suppressedRulesSeverity,
  // 200 findings, 94% of them the `readonly` half of the rule. The other half wants
  // `@Input()` migrated to `input()`, which is a migration rather than an upgrade.
  '@angular-eslint/prefer-signals': suppressedRulesSeverity,
};

/**
 * Rules angular-eslint 20 turns on over code that predates them. Same ratchet as the v19 block:
 * `error` where enforcement is on, so `lint:diff` blocks new violations against the baseline in
 * `eslint-suppressions.json`; `warn` where it is off, so `lint:ci` keeps master green.
 *
 * @todo Remove each rule from this list as its violations are fixed.
 */
const angularV20SuppressedRules = {
  // Promoted into `recommended` as `error` by angular-eslint 20: 1,343 findings in `src/app` alone,
  // every one of them a constructor-injected legacy service. Angular ships a schematic
  // (`ng generate @angular/core:inject`) but running it is a migration, not an upgrade.
  '@angular-eslint/prefer-inject': suppressedRulesSeverity,
};

const angularSuppressedRules = {
  '@angular-eslint/sort-keys-in-type-decorator': 'off', // Asks for a semantic key order; the component guide requires alphabetical.
  '@angular-eslint/use-injectable-provided-in': 'warn', // Sometimes services are provided at route or component level.
};

const angularMigrationRules = {
  // Angular's explicit-standalone-flag migration adds the flag this rule reports.
  // Must be 'off', not 'warn': the rule is fixable and its fix strips the flag
  // (18 rewrites it to `true`, 19 removes the property), which fix-on-save applies.
  '@angular-eslint/prefer-standalone': 'off',
};

export const angularRecommendedConfig = defineConfig([
  {
    plugins: {
      angularProcessInlineTemplates: angular.processInlineTemplates,
    },
    processor: angular.processInlineTemplates,
    extends: [angular.configs.tsRecommended],
    rules: {
      ...angularMigrationRules,
      ...angularV20SuppressedRules,
    },
  },
]);

export const angularStrictConfig = defineConfig([
  {
    plugins: {
      angularProcessInlineTemplates: angular.processInlineTemplates,
    },
    processor: angular.processInlineTemplates,
    extends: [angular.configs.tsAll],
    rules: {
      ...angularSuppressedRules,
      ...angularV19SuppressedRules,
      ...angularV20SuppressedRules,
    },
  },

  // Jest
  {
    files: ['**/*.spec.ts'],
    rules: {
      '@angular-eslint/component-max-inline-declarations': 'warn',
    },
  },
]);
