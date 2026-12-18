# `ToastService` (legacy) → `IgntToastService` (`@ignite/common`)

| Field                | Value                                                                                                                 |
| -------------------- | --------------------------------------------------------------------------------------------------------------------- |
| **Storybook**        | https://design-components.fevertools.com/?path=/docs/components-communication-toast--docs                             |
| **ESLint rule**      | `fz/no-legacy-toast-service` — `rule.mjs`, beside this file, is what it forbids                                       |
| **Suppressed files** | 583 — 552 root app, 16 `fz-guestlists`, 8 `fz-control-panel`, 4 `fz-shop-products`, 3 `fz-ads-manager`; 284 are specs |
| **Usages**           | 583 importing files, across 12 distinct import specifiers                                                             |
| **Counts verified**  | 2026-09-25 — see the note below                                                                                       |

**What ages here, and what must not.** Every count is a snapshot of the working tree on the date above: read the
numbers as scale rather than fact, and re-derive against `rule.mjs`'s own patterns before relying on one. The API
rows are the opposite — the call table, the content model, the gotchas and the escalations describe the services as
they are, and a stale row there ships a broken build or a silent behaviour change, not a wrong estimate.

**Why the rule matches the AST.** The service is imported by twelve different specifiers — the
`@fz-original` alias, and eleven relative shapes, five of which carry no `shared/` segment because the
importer already lives inside `src/app/shared/`. A path glob cannot cover them without also matching
`@ignite/common`'s barrel, which re-exports `IgntToastService` from a path ending the same way, so the rule
requires the source **and** the imported symbol together. Counting by glob under-reported this migration by
18 files.

**Shape change first.** The legacy service is a message queue: `add()` pushes a record onto a list that the
`app-toast` component renders. `IgntToastService` renders the toast itself, in a popover outlet, and hands back a
ref. Two differences decide most call sites: **it returns a ref** instead of nothing, and **it generates the id**
instead of accepting one. Anything that dismissed a toast later by an id it chose keeps the ref instead.

## Name the sentiment in the method, not in an object

`IgntToastService` has one shorthand per sentiment, and **that is the call to write**:

```ts
this.#toastService.danger('Could not save the price list.');
this.#toastService.positive('Price list created.', { title: 'Done' });
this.#toastService.warning('8 of 10 leads assigned, 2 failed.');
this.#toastService.info('Your export is on its way.');
```

The shorthand takes the message first and everything else in an options object, so the sentiment is part of the
verb rather than a field the reader has to find. It reads as a sentence and it cannot be given the wrong
sentiment by editing a distant property.

Reach for `show()` only when the shorthand genuinely cannot express the call:

- **the sentiment is computed**, e.g. `show({ description, sentiment: succeeded ? 'positive' : 'danger' })`
- **the sentiment is `accent` or `neutral`**, which have no shorthand
- **the body is a template** rather than text, because `content` is a config field and the shorthands take a
  `description` string

A literal sentiment inside `show({ … })` is the thing to replace. If you are writing
`show({ description: 'Saved', sentiment: 'positive' })`, write `positive('Saved')`.

## Call map

| Legacy                                  | `IgntToastService`                                      | Notes                                                                                                                                                     |
| --------------------------------------- | ------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `addError(message)`                     | `danger(message)`                                       |                                                                                                                                                           |
| `addSuccess(message, title)`            | `positive(message, { title })`                          |                                                                                                                                                           |
| `addWarning(message)`                   | `warning(message)`                                      |                                                                                                                                                           |
| `add({ message, sentiment: 'danger' })` | `danger(message)`                                       | Same for `'positive'`, `'warning'` and `'info'`. A literal sentiment always has a shorthand.                                                              |
| `add({ message, sentiment: expr })`     | `show({ description: message, sentiment: expr })`       | A computed sentiment is what `show()` is for.                                                                                                             |
| `add({ message, sentiment: 'accent' })` | `show({ description: message, sentiment: 'accent' })`   | `accent` and `neutral` have no shorthand.                                                                                                                 |
| `add({ title })`                        | `…(message, { title })`                                 | An option on every shorthand.                                                                                                                             |
| `add({ type: ToastType.ERROR })`        | `danger(…)`                                             | `INFO` → `info`, `SUCCESS` → `positive`, `WARNING` → `warning`.                                                                                           |
| `add({ translationKey })`               | `…(translate.instant(key))`                             | The legacy component translated in its own template; the design system takes resolved strings.                                                            |
| `add({ titleTranslationKey })`          | `…(message, { title: translate.instant(key) })`         | Same.                                                                                                                                                     |
| `add({ delay })`                        | `…(message, { duration })`                              | Milliseconds either way.                                                                                                                                  |
| `add({ autoHide: false })`              | `…(message, { duration: Infinity })`                    | `0` and negatives are persistent too. The progress bar hides itself when the toast is persistent.                                                         |
| `add({})` with no `delay`               | no `duration`                                           | **Behaviour change.** The legacy default was 10s for everything; the design system uses 4s, or 7s for `warning` and `danger`.                             |
| `add({ messageTemplate })`              | `show({ content, sentiment })`                          | A `TemplateRef` either way, declared in the caller's own component so the caller's styles apply. `content` is a config field, so this one needs `show()`. |
| `add({ actionLabel, actionClicked })`   | `…(message, { actionLabel }).onAction().subscribe(…)`   | The action is reported on the ref. It emits once and completes; it also completes when the toast goes away unused, so the subscription needs no teardown. |
| `add({ contrast })`                     | drop                                                    | The design-system toast is always the contrast design.                                                                                                    |
| `add({ messageIsHtml })`                | —                                                       | **Escalation.**                                                                                                                                           |
| `addSuccessHtml(message)`               | —                                                       | **Escalation.**                                                                                                                                           |
| `add({ id })` then `remove(id)`         | `const ref = …` then `ref.dismiss()`                    | Ids are generated. Keep the ref, or keep `ref.id` and call `dismiss(ref.id)`.                                                                             |
| `clear()`                               | `dismissAll()`                                          |                                                                                                                                                           |
| `hasActiveToastWithMessage(message)`    | `toasts().some(toast => toast.description === message)` | `toasts()` is a signal of what is on screen.                                                                                                              |
| `toastsList$`                           | `toasts()`                                              | The `EventEmitter` exists to drive the legacy renderer. Nothing outside the legacy service subscribes to it.                                              |

## Content model

| Legacy body            | `IgntToastService`                                                                        |
| ---------------------- | ----------------------------------------------------------------------------------------- |
| `message` string       | the shorthand's first argument, or `description` under `show()`                           |
| `translationKey`       | the same, translated at the call site                                                     |
| `messageTemplate`      | `content`, under `show()`                                                                 |
| `messageIsHtml` markup | **Escalation.** The design system renders no caller HTML; there is no markup body at all. |

## Gotchas

- **Durations shrink on migration.** A call that never set `delay` showed for 10s and now shows for 4s, or 7s for
  a warning or an error. Pass `duration: 10000` where the old timing mattered, rather than assuming parity.
- **`remove(id)` has no equivalent taking a caller-chosen id.** The design system generates its own, so a migrated
  file holds the ref that `show()` or a shorthand returned.
- **`MockProvider(ToastService)` becomes `MockProvider(IgntToastService, …)`** in specs, and every method has to
  return a ref: a double returning `undefined` fails at the first `.onAction()` or `.dismiss()`. Make the double
  append to its own `toasts` signal too, or anything reading `toasts()` sees an empty list.
- **Toasts render in the browser top layer**, not inside the component under test. A spec that queried the toast
  inside its own fixture finds nothing; query `document.body`.
- **The dismiss button's accessible name comes from `IGNT_TOAST_TRANSLATIONS`**, not from the call. Do not look for
  a `closeButtonAriaLabel` option; the application provides it once.
- **`no-inline-config` is on**, so an `eslint-disable` comment does nothing except read as an attempt to fake the
  fix.

## Escalations — stop and state the blocker

| Pattern               | Usages | Why                                                                                                                                                                 |
| --------------------- | ------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `messageIsHtml: true` | 2      | The design system renders text, not markup. A link inside the message has no home unless the call site can declare a `content` template, which a service cannot do. |
| `addSuccessHtml(…)`   | 1      | Same, through the shorthand.                                                                                                                                        |

## Known blocked files

| File                                                                   | Blocker                                                                                                                                                |
| ---------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `reservation/services/reservation-checkout-payment-methods.service.ts` | `messageIsHtml` on translated error copy; ten `errors.*` keys carry a support link. It is a service, so it cannot declare a template.                  |
| `project-management/containers/records-list/records-list.component.ts` | `addSuccessHtml` with an inline link to the plan dashboard. A component, so a `content` template or an `actionLabel` both work; needs a copy decision. |
| `shop-products/retail/containers/retail-view/retail-view.component.ts` | `messageIsHtml` list of plan links, styled through `::ng-deep`. A component, so a `content` template works; needs the styles moved with it.            |
