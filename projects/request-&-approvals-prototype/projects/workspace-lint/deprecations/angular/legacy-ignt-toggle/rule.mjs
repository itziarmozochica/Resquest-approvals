/** @type {{ name: string, url: string, baseRule: string, getDefinition: (severity: 'error' | 'warn') => unknown[] }} */
export const rule = {
  name: 'no-legacy-ignt-toggle',
  // Lets the aggregator check `name` against this file's own directory.
  url: import.meta.url,
  baseRule: 'no-restricted-imports',
  getDefinition: deprecationsSeverity => [
    deprecationsSeverity,
    {
      patterns: [
        {
          group: ['**/ignite/legacy/src/components/ignt-toggle/**', '@ignite/legacy/components/ignt-toggle/**'],
          message:
            '⛔ ignt-toggle (legacy Toggle) is deprecated. Replace with `IgntSwitchComponent` from `@ignite/common` → https://design-components.fevertools.com/?path=/docs/components-form-switch--docs',
        },
      ],
    },
  ],
};
