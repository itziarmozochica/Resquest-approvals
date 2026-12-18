// @ts-check

/**
 * Single source of truth for the ESLint suppression **Metrics** dashboards.
 *
 * Everything declarative lives here: the families, their human-readable
 * title/description (shown to management, designers and devs), per-family
 * baseline + path exclusions, and the categories that group rules.
 *
 * - Custom families (`ds-adoption`, `legacy-migrations`) list explicit `rules`.
 * - `code-quality` rules are open-ended, so its categories use a `match`
 *   (`prefix` or `core`); individual rules still surface in the per-rule view.
 *
 * To add a rule: drop it into the right category's `rules` (custom) — third-party
 * rules auto-route by prefix. Then run `pnpm metrics:eslint:generate --force`.
 *
 * @typedef {'ds-adoption' | 'legacy-migrations' | 'code-quality'} MetricFamily
 * @typedef {{ title: string; description: string; rules?: string[]; match?: { prefix?: string; core?: boolean } }} CategoryConfig
 * @typedef {{ title: string; description: string; baseline: string; excludePaths: string[]; categories: Record<string, CategoryConfig> }} FamilyConfig
 */

/** @type {Record<MetricFamily, FamilyConfig>} */
export const FAMILIES = {
  'ds-adoption': {
    title: 'Design System Adoption',
    description: 'Legacy UI still to migrate to the Ignite design system. Lower is better.',
    baseline: '2026-04',
    excludePaths: ['src/libs/ignite-design-system/', 'projects/ignite/legacy/', 'projects/ignite-storybook/src/legacy/'],
    categories: {
      'ng-bootstrap': {
        title: 'ng-bootstrap directives',
        description: 'ng-bootstrap directives (dropdowns, tooltips, datepickers…) to replace with Ignite equivalents.',
        rules: [
          'fz/no-ngbootstrap',
          'fz/no-ngbootstrap-alert',
          'fz/no-ngbootstrap-dropdown',
          'fz/no-ngbootstrap-tooltip',
          'fz/no-ngbootstrap-datepicker',
          'fz/no-ngbootstrap-typeahead',
          'fz/no-ngbootstrap-accordion',
          'fz/no-ngbootstrap-timepicker',
          'fz/no-ngbootstrap-popover',
          'fz/no-ngbootstrap-toast',
        ],
      },
      'dialogs-modals': {
        title: 'Dialogs & Modals',
        description: 'ng-bootstrap and legacy fz-original modals/dialogs to replace with Ignite dialogs.',
        rules: [
          'fz/no-ngbootstrap-modal',
          'fz/no-fz-original-message-modal',
          'fz/no-fz-original-message-dialog',
          'fz/no-fz-original-centered-dialog',
          'fz/no-fz-original-confirmation-modal',
          'fz/no-fz-original-clipboard-modal',
          'fz/no-angular-cdk-dialog',
        ],
      },
      'native-html': {
        title: 'Native HTML elements',
        description: 'Raw native elements (<button>, <input>, <table>…) to replace with accessible Ignite components.',
        rules: [
          'fz-template/no-native-button',
          'fz-template/no-native-input',
          'fz-template/no-native-select',
          'fz-template/no-native-table',
          'fz-template/no-native-textarea',
          'fz-template/no-native-nav',
          'fz-template/no-aria-tabs',
        ],
      },
      icons: {
        title: 'Icons',
        description: 'FontAwesome and the legacy icons module to replace with Ignite icons.',
        rules: ['fz/no-fz-original-icons-module', 'fz/no-fontawesome-icon'],
      },
      sidepanels: {
        title: 'Sidepanels / Bottom sheets',
        description: 'Legacy lateral sliders / bottom sheets to replace with Ignite panels.',
        rules: ['fz/no-fz-original-lateral-slider', 'fz/no-fz-original-lateral-slider-panel'],
      },
      pills: {
        title: 'Pills',
        description: 'Legacy fz-original pills to replace with Ignite pills.',
        rules: ['fz/no-fz-original-ignt-pill'],
      },
      buttons: {
        title: 'Buttons',
        description: 'Legacy fz-original buttons to replace with Ignite buttons.',
        rules: ['fz/no-fz-original-ignt-button'],
      },
      alerts: {
        title: 'Alerts',
        description: 'Legacy fz-original alerts to replace with Ignite alerts.',
        rules: ['fz/no-fz-original-ignt-alert'],
      },
      toasts: {
        title: 'Toasts',
        description: 'Legacy ToastService call sites to replace with IgntToastService.',
        rules: ['fz/no-legacy-toast-service'],
      },
      switches: {
        title: 'Switches',
        description: 'Legacy toggles and toggle cards to replace with the Ignite switch.',
        rules: ['fz/no-legacy-ignt-toggle', 'fz/no-legacy-ignt-toggle-card'],
      },
      foundations: {
        title: 'Foundations',
        description: '--ignt-* custom property reads that no Ignite reference file declares, to replace with --fv-* foundation tokens.',
        rules: ['fz/no-unknown-ignt-custom-properties'],
      },
    },
  },

  'legacy-migrations': {
    title: 'Legacy Migrations',
    description: 'Platform refactors enforced by custom lint rules that are not design-system (e.g. analytics tracking). Lower is better.',
    baseline: '2026-04',
    excludePaths: ['src/libs/ignite-design-system/', 'projects/ignite/legacy/', 'projects/ignite-storybook/src/legacy/'],
    categories: {
      tracking: {
        title: 'Legacy tracking',
        description: 'Legacy analytics tracking to migrate to @fz/fz-tracking.',
        rules: ['fz/no-fz-legacy-tracking'],
      },
      'payment-methods': {
        title: 'Payment methods per country',
        description: 'Direct PaymentMethodsPerCountry usage to resolve through BoxOfficePaymentMethodsService.',
        rules: ['fz/no-fz-legacy-payment-methods-per-country'],
      },
    },
  },

  'code-quality': {
    title: 'Code Quality',
    description: 'Type-safety and lint debt from standard tooling. Lower is better.',
    baseline: '2026-02',
    excludePaths: [],
    categories: {
      'typescript-eslint': {
        title: 'TypeScript ESLint',
        description: 'TypeScript type-safety rules (no-explicit-any, unused vars…).',
        match: { prefix: '@typescript-eslint/' },
      },
      'angular-eslint': {
        title: 'Angular ESLint',
        description: 'Angular component and template lint rules.',
        match: { prefix: '@angular-eslint/' },
      },
      playwright: {
        title: 'Playwright',
        description: 'Playwright E2E test-quality rules.',
        match: { prefix: 'playwright/' },
      },
      'eslint-core': {
        title: 'ESLint core',
        description: 'Core ESLint rules not provided by a plugin.',
        match: { core: true },
      },
    },
  },
};

/**
 * Rules excluded from all metrics: `no-restricted-imports` became the custom
 * `fz/no-ngbootstrap*` rules and only appears in Feb–Mar history; counting it
 * would double-count that migration. `fz/no-ngbootstrap-selectors` is the
 * Stylelint side of the ng-bootstrap migration, kept out of the ng-bootstrap
 * category until it is tracked on purpose.
 */
export const EXCLUDED_RULES = ['no-restricted-imports', '@typescript-eslint/no-restricted-imports', 'fz/no-ngbootstrap-selectors'];

/**
 * Optional friendly labels for the per-rule view. Anything not listed is derived
 * from the rule id (strip plugin prefix + leading `no-`, humanize).
 *
 * @type {Record<string, string>}
 */
export const RULE_LABELS = {
  'fz-template/no-native-button': 'Native buttons',
  'fz-template/no-native-input': 'Native inputs',
  'fz-template/no-native-select': 'Native selects',
  'fz-template/no-native-table': 'Native tables',
  'fz-template/no-native-textarea': 'Native textareas',
  'fz-template/no-native-nav': 'Native nav',
  'fz-template/no-aria-tabs': 'ARIA tabs',
  '@typescript-eslint/no-explicit-any': 'Explicit any',
  'fz/no-unknown-ignt-custom-properties': 'Unknown --ignt-* custom properties',
};
