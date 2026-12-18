export const angularEffectsRuleIds = ['no-angular-allow-signal-writes'];

/**
 * `allowSignalWrites` stopped doing anything in Angular 19: writes inside `effect()` are always
 * allowed, and the option only logs a deprecation warning on every effect creation. It is still
 * declared — deprecated — on `CreateEffectOptions` as of v22, so the compiler never catches it.
 *
 * The property name is restricted outright rather than only under `effect()`: nothing else in the
 * repo carries it, and matching the call would miss the options object built as a variable.
 *
 * Backed by `no-restricted-syntax`, so it must be a distinct rule id rather than another selector
 * on the shared rule: ESLint replaces that rule's options instead of merging them, so a per-file
 * override for one restriction would silently drop every other.
 */
const ALLOW_SIGNAL_WRITES_MESSAGE =
  '⛔ allowSignalWrites has no effect since Angular 19: writes inside effect() are always allowed, and the option only logs a deprecation warning. Delete it, along with the options object when nothing else is left in it (B2BP-1160).';

export const getAngularEffectsRuleDefinitions = deprecationsSeverity => ({
  'fz/no-angular-allow-signal-writes': [
    deprecationsSeverity,
    // `effect(fn, { allowSignalWrites: true })`
    {
      selector: 'Property[key.name="allowSignalWrites"]',
      message: ALLOW_SIGNAL_WRITES_MESSAGE,
    },
    // `effect(fn, { 'allowSignalWrites': true })` — a string key carries the name on
    // `key.value`, so the selector above does not see it.
    {
      selector: 'Property[key.value="allowSignalWrites"]',
      message: ALLOW_SIGNAL_WRITES_MESSAGE,
    },
  ],
});
