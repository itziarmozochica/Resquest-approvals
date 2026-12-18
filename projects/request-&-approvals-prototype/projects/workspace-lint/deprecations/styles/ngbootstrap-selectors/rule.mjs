/** @type {{ name: string, url: string, baseRule: string, getDefinition: (severity: 'error' | 'warning') => unknown[] }} */
export const rule = {
  name: 'no-ngbootstrap-selectors',
  // Lets the aggregator check `name` against this file's own directory.
  url: import.meta.url,
  baseRule: 'selector-disallowed-list',
  getDefinition: deprecationsSeverity => [
    ['/\\.ngb-/', '/^ngb-/', '/\\[ngb/'],
    {
      severity: deprecationsSeverity,
      message: 'ng-bootstrap selectors forbidden. Use Ignite Design System or Angular CDK.',
    },
  ],
};
