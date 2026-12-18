/** @type {{ name: string, url: string, baseRule: string, getDefinition: (severity: 'error' | 'warning') => unknown[] }} */
export const rule = {
  name: 'no-ngbootstrap-custom-properties',
  // Lets the aggregator check `name` against this file's own directory.
  url: import.meta.url,
  baseRule: 'custom-property-pattern',
  getDefinition: deprecationsSeverity => [
    '^(?!ngb-).*$',
    {
      severity: deprecationsSeverity,
      message: 'ng-bootstrap variables (--ngb-*) forbidden. Use Ignite Design System tokens.',
    },
  ],
};
