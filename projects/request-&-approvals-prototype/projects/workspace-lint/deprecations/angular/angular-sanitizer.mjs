export const angularSanitizerRuleIds = ['no-angular-sanitizer-bypass'];

/**
 * `bypassSecurityTrustHtml` / `Script` / `Style` turn Angular's built-in sanitizer off for the
 * HTML security context. A plain `[innerHTML]` binding is already sanitized by Angular, so the
 * bypass is only ever needed for markup the sanitizer would strip — and that markup must then be
 * filtered explicitly, or rendered in an isolated context.
 *
 * `bypassSecurityTrustResourceUrl` / `Url` are deliberately not covered: they guard iframe
 * embedding and link targets, different security contexts with their own call sites.
 *
 * Backed by `no-restricted-syntax`, so it must be a distinct rule id rather than another selector
 * on the shared rule: ESLint replaces that rule's options instead of merging them, so a per-file
 * override for one restriction would silently drop every other.
 */
const BYPASSED_METHODS = 'bypassSecurityTrust(Html|Script|Style)';

const SANITIZER_BYPASS_MESSAGE =
  "⛔ bypassSecurityTrustHtml/Script/Style is deprecated: it disables Angular's sanitizer. Use `SanitizeService` / the `sanitize` pipe (sanitize-html allowlist) when the markup has to survive, or bind [innerHTML] directly and let Angular sanitize (B2BP-75).";

export const getAngularSanitizerRuleDefinitions = deprecationsSeverity => ({
  'fz/no-angular-sanitizer-bypass': [
    deprecationsSeverity,
    // `sanitizer.bypassSecurityTrustHtml(value)`
    {
      selector: `MemberExpression[property.name=/^${BYPASSED_METHODS}$/]`,
      message: SANITIZER_BYPASS_MESSAGE,
    },
    // `sanitizer['bypassSecurityTrustHtml'](value)` — computed access carries the name on
    // `property.value`, so the selector above does not see it.
    {
      selector: `MemberExpression[property.value=/^${BYPASSED_METHODS}$/]`,
      message: SANITIZER_BYPASS_MESSAGE,
    },
    // `const { bypassSecurityTrustHtml } = sanitizer` — detaches the method from any member
    // expression. `ObjectPattern` keeps mock literals (`{ bypassSecurityTrustHtml: jest.fn() }`,
    // an `ObjectExpression`) out of scope.
    {
      selector: `ObjectPattern > Property[key.name=/^${BYPASSED_METHODS}$/]`,
      message: SANITIZER_BYPASS_MESSAGE,
    },
  ],
});
