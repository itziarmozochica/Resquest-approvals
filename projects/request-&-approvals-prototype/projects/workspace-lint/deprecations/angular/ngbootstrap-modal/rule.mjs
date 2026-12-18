/** @type {{ name: string, url: string, baseRule: string, getDefinition: (severity: 'error' | 'warn') => unknown[] }} */
export const rule = {
  name: 'no-ngbootstrap-modal',
  // Lets the aggregator check `name` against this file's own directory.
  url: import.meta.url,
  baseRule: 'no-restricted-imports',
  getDefinition: deprecationsSeverity => [
    deprecationsSeverity,
    {
      paths: [
        {
          name: '@ng-bootstrap/ng-bootstrap',
          importNames: ['NgbModal', 'NgbModalRef', 'NgbModalOptions', 'NgbModalConfig', 'NgbActiveModal', 'NgbModalModule'],
          message:
            '⛔ NgbModal is deprecated. Open dialogs with `IgntDialogService` from `@ignite/common` (`openModal`, `openConfirmModal`, `openMessageModal`) → https://design-components.fevertools.com/?path=/docs/components-containment-dialog-modal--docs. Fix: invoke the "fz-eslint-fix" skill; the guide is projects/workspace-lint/deprecations/angular/ngbootstrap-modal/migration.md',
        },
      ],
    },
  ],
};
