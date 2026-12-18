/** @type {{ name: string, url: string, baseRule: string, getDefinition: (severity: 'error' | 'warn') => unknown[] }} */
export const rule = {
  name: 'no-legacy-ignt-toggle-card',
  // Lets the aggregator check `name` against this file's own directory.
  url: import.meta.url,
  baseRule: 'no-restricted-imports',
  getDefinition: deprecationsSeverity => [
    deprecationsSeverity,
    {
      patterns: [
        {
          group: ['**/ignite/legacy/src/components/ignt-toggle-card/**', '@ignite/legacy/components/ignt-toggle-card/**'],
          message:
            '⛔ ignt-toggle-card (legacy Toggle Card) is deprecated. Replace with `IgntSwitchComponent` from `@ignite/common` → https://design-components.fevertools.com/?path=/docs/components-form-switch--docs',
        },
      ],
    },
  ],
};
