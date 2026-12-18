/** @type {{ name: string, url: string, baseRule: string, getDefinition: (severity: 'error' | 'warn') => unknown[] }} */
export const rule = {
  name: 'no-fz-original-ignt-button',
  // Lets the aggregator check `name` against this file's own directory.
  url: import.meta.url,
  baseRule: 'no-restricted-imports',
  getDefinition: deprecationsSeverity => [
    deprecationsSeverity,
    {
      patterns: [
        {
          group: ['**/ignite/legacy/src/components/ignt-button/**', '@ignite/legacy/components/ignt-button/**'],
          message:
            '⛔ ignt-button (legacy Common Button) is deprecated. Replace with `IgntButtonComponent` from `@ignite/common` → https://design-components.fevertools.com/?path=/docs/components-actions-button--docs. Fix: invoke the "fz-eslint-fix" skill; the guide is projects/workspace-lint/deprecations/angular/fz-original-ignt-button/migration.md',
        },
      ],
    },
  ],
};
