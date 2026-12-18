/** @type {{ name: string, url: string, baseRule: string, getDefinition: (severity: 'error' | 'warning') => unknown[] }} */
export const rule = {
  name: 'no-ngbootstrap-functions',
  // Lets the aggregator check `name` against this file's own directory.
  url: import.meta.url,
  baseRule: 'function-disallowed-list',
  getDefinition: deprecationsSeverity => [
    ['/^ngb-/'],
    {
      severity: deprecationsSeverity,
      message: 'ng-bootstrap functions forbidden. Use Ignite Design System or Angular CDK.',
    },
  ],
};
