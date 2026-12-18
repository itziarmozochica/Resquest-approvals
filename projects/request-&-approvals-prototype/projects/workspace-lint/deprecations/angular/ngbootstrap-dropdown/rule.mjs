/** @type {{ name: string, url: string, baseRule: string, getDefinition: (severity: 'error' | 'warn') => unknown[] }} */
export const rule = {
  name: 'no-ngbootstrap-dropdown',
  // Lets the aggregator check `name` against this file's own directory.
  url: import.meta.url,
  baseRule: 'no-restricted-imports',
  getDefinition: deprecationsSeverity => [
    deprecationsSeverity,
    {
      paths: [
        {
          name: '@ng-bootstrap/ng-bootstrap',
          importNames: ['NgbDropdown', 'NgbDropdownToggle', 'NgbDropdownMenu', 'NgbDropdownItem', 'NgbDropdownModule', 'NgbDropdownConfig'],
          message:
            '⛔ NgbDropdown is deprecated. Replace an action menu with `ignt-menu` and `[igntMenuTriggerFor]` from `@ignite/common` → https://design-components.fevertools.com/?path=/docs/components-containment-menu--docs. Fix: invoke the "fz-eslint-fix" skill; the guide is projects/workspace-lint/deprecations/angular/ngbootstrap-dropdown/migration.md',
        },
      ],
    },
  ],
};
