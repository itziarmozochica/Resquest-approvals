// `no-restricted-imports` matches the specifier string, and this service is imported by twelve different
// ones: the `@fz-original` alias, five depths of `…/shared/services/toast/toast.service`, five of
// `…/services/toast/toast.service` from inside `src/app/shared/` (no `shared/` segment to anchor a glob
// on), and `../toast/toast.service` from a sibling service folder. A glob wide enough for the last two
// also matches `@ignite/common`'s own barrel line, which re-exports `IgntToastService` from
// `./lib/communication/toast/toast.service`. Matching the AST instead lets the source and the imported
// symbol be required together, which is the only thing that separates this service from the two others
// in the repo — b2b-marketplace's is also called `ToastService`, and Ignite's shares the path tail.
const SOURCE = String.raw`/toast\/toast\.service$/`;
const SYMBOLS = String.raw`/^(Toast|ToastLegacy|ToastService|ToastType)$/`;

/** @type {{ name: string, url: string, baseRule: string, getDefinition: (severity: 'error' | 'warn') => unknown[] }} */
export const rule = {
  name: 'no-legacy-toast-service',
  // Lets the aggregator check `name` against this file's own directory.
  url: import.meta.url,
  baseRule: 'no-restricted-syntax',
  getDefinition: deprecationsSeverity => [
    deprecationsSeverity,
    {
      // `:has()` rather than a child selector: matching the specifier reports once per imported symbol, so a
      // file taking both `ToastService` and `ToastType` would count twice and inflate the debt against every
      // other rule, which counts one per import.
      selector: `ImportDeclaration[source.value=${SOURCE}]:has(ImportSpecifier[imported.name=${SYMBOLS}])`,
      message:
        '⛔ ToastService (legacy) is deprecated. Replace with `IgntToastService` from `@ignite/common` → https://design-components.fevertools.com/?path=/docs/components-communication-toast--docs. Fix: invoke the "fz-eslint-fix" skill; the guide is projects/workspace-lint/deprecations/angular/legacy-toast-service/migration.md',
    },
  ],
};
