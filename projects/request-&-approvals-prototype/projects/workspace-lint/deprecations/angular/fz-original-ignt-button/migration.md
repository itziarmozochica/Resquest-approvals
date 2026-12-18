# `[igntButton]` → `IgntButtonComponent` (`@ignite/common`)

| Field                | Value                                                                                                           |
| -------------------- | --------------------------------------------------------------------------------------------------------------- |
| **Storybook**        | https://design-components.fevertools.com/?path=/docs/components-actions-button--docs                            |
| **ESLint rule**      | `fz/no-fz-original-ignt-button` — `rule.mjs`, beside this file, is what it forbids                              |
| **Suppressed files** | 690 — 658 root app, 23 `fz-shop-products`, 6 `ignite`, 2 `fz-control-panel`, 1 `b2b-marketplace`; 206 are specs |
| **Usages**           | 1,303 tags in 561 templates — 1,294 `<button igntButton>`, 9 `<a igntButton>`                                   |
| **Counts verified**  | 2026-09-10 — see the note below                                                                                 |

**What ages here, and what must not.** Every count in this guide is a snapshot of the working tree on the date
above; files land and drain daily, so read the numbers as scale rather than fact, and re-derive against `rule.mjs`'s
own patterns before relying on one — the first Gotcha is why a careless count came out 60% high. The API rows are
the opposite: the prop map, the content model, the gotchas and the escalations describe the components as they are,
and a stale row there ships a broken build or a silent behaviour change, not a wrong estimate. Fix one in the same
PR as the file that revealed it.

**Shape change first.** The legacy button is an attribute directive on a native element: `<button igntButton>Label</button>`
or `<a igntButton>`. Ignite's is an element that renders its own `<button>` inside: `<ignt-button label="Label" />`.
Everything the legacy version took as projected content or as a native attribute either becomes an input, stays on
the new host element, or has no home. The tables below say which.

## Prop map

| Legacy (`[igntButton]`)                                                                                                                                 | Usages                          | Ignite (`<ignt-button>`)                                                           | Notes                                                                                                                                                                                                                                                |
| ------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------- | ---------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `<button igntButton>…</button>`                                                                                                                         | 1,294                           | `<ignt-button label="…" />`                                                        | Element, not attribute. The native `<button>` is now inside; see Content model for what becomes `label`.                                                                                                                                             |
| `<a igntButton>` (8 `routerLink`, 1 external `[href]`)                                                                                                  | 9                               | —                                                                                  | **Escalation.** Ignite renders a `<button>`; no link button exists. The `[href]` one is an external link, same problem.                                                                                                                              |
| `sentiment="primary \| secondary \| tertiary"`                                                                                                          | 907 (+107 bound)                | `variant="primary \| secondary \| tertiary"`                                       | **Name crossover, same literals.** Legacy `sentiment` is Ignite's emphasis tier `variant`.                                                                                                                                                           |
| `variant="default"`                                                                                                                                     | 50 (+52 bound)                  | drop                                                                               | Ignite `sentiment` defaults to `brand`.                                                                                                                                                                                                              |
| `variant="danger"`                                                                                                                                      | 105                             | `sentiment="danger"`                                                               |                                                                                                                                                                                                                                                      |
| `variant="success"`                                                                                                                                     | 5                               | `sentiment="positive"`                                                             |                                                                                                                                                                                                                                                      |
| `variant="sharp"`                                                                                                                                       | 22                              | `sentiment="neutral"`                                                              | Ignite documents `neutral` as the sharp/dark alternative to `brand`.                                                                                                                                                                                 |
| `variant="ghost" \| "outline"`, `size="medium"`                                                                                                         | 3, 1, 4                         | drop                                                                               | Not in the legacy type. They never applied a class; migrate as `default` / `large`.                                                                                                                                                                  |
| `size="small \| large"`                                                                                                                                 | 423 (+65 bound)                 | `size="small \| large"`                                                            | 1:1.                                                                                                                                                                                                                                                 |
| `[fill]`                                                                                                                                                | 307                             | `fill` (boolean)                                                                   | `[fill]="true"` (210) → bare `fill`; `[fill]="false"` (52) → drop; expressions (45, mostly `isMobile()`) keep the binding.                                                                                                                           |
| `[loading]`                                                                                                                                             | 113                             | `loading`                                                                          | 1:1. Ignite also sets `aria-busy` and blocks activation.                                                                                                                                                                                             |
| `[disabled]` / `disabled`                                                                                                                               | 515 / 3                         | `disabled`                                                                         | Ignite uses `aria-disabled` and blocks the click, so the button stays reachable by Tab. Same outcome for forms.                                                                                                                                      |
| `type="submit"`                                                                                                                                         | 34                              | `htmlType="submit"`                                                                | Forwarded to the inner `<button>`.                                                                                                                                                                                                                   |
| `type="button"`                                                                                                                                         | 667                             | drop                                                                               | Ignite's default.                                                                                                                                                                                                                                    |
| `[leadingIcon]="['fas', 'plus']"`                                                                                                                       | 109                             | `[leadingIcon]="{ name: 'plus', variant: 'solid' }"`                               | Prefix → variant: `fas` solid, `far` regular, `fal` light, `fad` duotone, `fab` brand. Names keep FA5 spelling (105 of 109 literals exist in the Ignite sets); the two that do not are Escalations.                                                  |
| `[trailingIcon]`                                                                                                                                        | 11                              | `[trailingIcon]`                                                                   | Same mapping.                                                                                                                                                                                                                                        |
| icon held in a class field (`IconProp`)                                                                                                                 | 19 bindings                     | field typed `IgntButtonIcon` from `@ignite/common`                                 | Retype in the `.ts`, same file. `[isPrinting() ? 'fad' : 'fas', …]` style ternaries become object ternaries.                                                                                                                                         |
| `(click)`                                                                                                                                               | 1,214                           | `(click)` on the host                                                              | Bubbles from the inner button; while `disabled` or `loading` Ignite stops it, as the native `disabled` did.                                                                                                                                          |
| `aria-label` / `[attr.aria-label]`                                                                                                                      | 45                              | `ariaLabel` input                                                                  | Lands on the inner `<button>`, where it belongs.                                                                                                                                                                                                     |
| `[attr.aria-disabled]="expr"` with a `[disabled]`                                                                                                       | 0                               | drop                                                                               | Ignite emits it from `disabled()`.                                                                                                                                                                                                                   |
| `[attr.aria-disabled]="expr"` without one                                                                                                               | 6                               | `[disabled]="expr"`                                                                | Nothing to derive from, so dropping it removes the only signal a screen reader gets. Ignite also blocks the click and applies its disabled styling: check the handler does not rely on firing. All 6 today are escalation-blocked for other reasons. |
| `[attr.aria-busy]="expr"` with a `[loading]`                                                                                                            | 3                               | drop                                                                               | Ignite emits it from `loading()`.                                                                                                                                                                                                                    |
| `[attr.aria-busy]="expr"` without one                                                                                                                   | 1                               | `[loading]="expr"`                                                                 | `identify-member-modal`. Ignite renders its own spinner, so the hand-rolled `<ignt-icon class="loader" [spin]>` in the body goes with it.                                                                                                            |
| `[attr.aria-expanded]`, `aria-pressed`, `aria-haspopup`, `aria-checked`, `aria-current`                                                                 | 18                              | —                                                                                  | **Escalation.** On the host they describe the wrapper, not the control.                                                                                                                                                                              |
| `form="<id>"`                                                                                                                                           | 7                               | —                                                                                  | **Escalation.** No input forwards it to the inner button.                                                                                                                                                                                            |
| `cdkFocusInitial`                                                                                                                                       | 5                               | —                                                                                  | **Escalation.** Focus would land on the non-focusable host.                                                                                                                                                                                          |
| `data-testid`, `[attr.data-testid]`, `id`, `class`, `[title]`, `igntDialogClose`, `routerLink` on a `<button>`, `*ngIf` / `*ngFor` / `*permissionBased` | 930+59, 394, 240, 21, 39, 11, — | unchanged, on the host                                                             | Host attributes and directives stay where they are. `class` is a Gotcha when it styled the button itself.                                                                                                                                            |
| `import type { ButtonSentiment, ButtonSize, ButtonVariant }`                                                                                            | 14 files                        | `IgntButtonVariant`, `IgntButtonSize`, `IgntButtonSentiment` from `@ignite/common` | `ButtonSentiment` → `IgntButtonVariant` (same literals). `ButtonVariant` → `IgntButtonSentiment` **with value remap**: `default` → `brand`, `success` → `positive`, `sharp` → `neutral`.                                                             |

## Content model

Ignite has no projected content: `label` is a required string input. The 1,310 legacy bodies split as:

| Legacy body                              | Usages | Ignite                                                                                                         |
| ---------------------------------------- | ------ | -------------------------------------------------------------------------------------------------------------- |
| `{{ 'key' \| translate }}`               | 1,068  | `[label]="'key' \| translate"`                                                                                 |
| `{{ expr }}`                             | 75     | `[label]="expr"`                                                                                               |
| plain text                               | 48     | `label="Text"`                                                                                                 |
| `<ignt-icon>` / `<fa-icon>` beside text  | 65     | icon → `leadingIcon` / `trailingIcon` input, text → `label`. Pick the side the icon was on.                    |
| `<span>` around text                     | 37     | `label` with the span's text; a span that carried a class for layout is an Escalation.                         |
| `<img>` inside                           | 9      | **Escalation.** Ignite icons are the only graphics a button renders.                                           |
| empty body (icon-only via `leadingIcon`) | 7      | **Escalation.** Ignite's `label` is required; the icon-only control is `ignt-icon-button`, still legacy today. |

Do not bind a constant: `label="Save"`, not `[label]="'Save'"`; `fill`, not `[fill]="true"`.

## Gotchas

- **Same class name, different package.** Both components are `IgntButtonComponent`. The migration of an import is
  the path only: `…/ignt-button/ignt-button.component` → `@ignite/common`. Nothing else in the `imports:` array
  changes. If `IconsModule` was imported only for the button's icons, it can go too; check the rest of the template.
- **Specs carry the suppression too** (206 of the 690 files). 207 specs import the legacy folder; 167 of them mock
  it with `MockComponent` / `MockComponents`, the other 40 put the real component in `TestBed`. Count by import
  path, never by class name: 378 specs mention `IgntButtonComponent`, and most of those are Ignite's. The path swap
  is the same. Then read the snapshot delta:
  `<button igntButton class="button button--primary">Save</button>` becomes an `<ignt-button>` host. When the child
  is mocked, the mock renders `ng-content`, not inputs, so a spec that asserted the label via `textContent` now reads
  an empty string: change that assertion to `ngMocks.input(ngMocks.find(IgntButtonComponent), 'label')`. That is
  keeping a test green, not new coverage.
- **Playwright.** `getByTestId('…')` still finds the host (`data-testid` stays on it) and clicking it hits the inner
  button. State assertions are the exception: `toBeDisabled()` / `toBeEnabled()` on the host always read enabled,
  because `aria-disabled` lands on the inner button. Point those locators at `getByTestId('…').locator('button')`.
  `getByRole('button', { name })` finds the inner button by its label. The inner button carries a constant
  `data-testid="ignt-button"`; never target that, two buttons in one view break strict mode.
- **`class` on the host.** Layout classes (`ms-2`, `w-100`, flex utilities) keep working on the host. A class that
  restyled the legacy `.button` itself (padding, colour, `::ng-deep`) now styles a wrapper and does nothing to the
  button. Express what it set through the Button's inputs, or delete the rule once design agrees the Button's own
  look is right. Never restyle the inner button with `::ng-deep` or any selector that reaches inside
  `<ignt-button>`: its look comes from the foundations and the partner brand.
- **`disabled` semantics.** Ignite keeps the button focusable and sets `aria-disabled`; clicks and Enter are blocked
  inside the component. Pair a disabled button with a tooltip where the legacy one relied on the greyed-out look
  alone.
- **`id` on the host** (394 usages). Fine for analytics and tests. Wrong if a `<label for>` points at it; none found,
  but check the template when the button sits in a form.
- **Bound `variant` expressions** (52) such as `[variant]="isDestructive ? 'danger' : 'default'"` become
  `[sentiment]="isDestructive ? 'danger' : 'brand'"`, and the class field feeding them is retyped to
  `IgntButtonSentiment`. `strictTemplates` catches a leftover `'default'` in CI, `tsc` does not.
- **Migrated file, unchanged suppression count.** The rule fires on the import path, one per file, so the entry goes
  to zero only when no import from the legacy folder remains, type imports included.

## Escalations — stop and state the blocker

| Pattern                                                                                      | Usages | Why                                                                                                                                                               |
| -------------------------------------------------------------------------------------------- | ------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `<a igntButton>` (8 `routerLink`, 1 external `[href]`)                                       | 9      | No Ignite link button, and the 9th is an external `[href]`, not a router link. A migrated `<ignt-button routerLink>` navigates, but is a `<button>` semantically. |
| icon-only button (empty body + `leadingIcon`)                                                | 7      | `label` is required; `ignt-icon-button` is not yet on Ignite.                                                                                                     |
| `<img>` inside the body                                                                      | 9      | No graphic slot.                                                                                                                                                  |
| `form="<id>"`                                                                                | 7      | Not forwarded to the inner button.                                                                                                                                |
| `aria-expanded`, `aria-pressed`, `aria-haspopup`, `aria-checked`, `aria-current` on the host | 18     | Would describe the wrapper; the control loses the state.                                                                                                          |
| `cdkFocusInitial`                                                                            | 5      | Host is not focusable.                                                                                                                                            |
| `['far', 'pen-to-square']`, `['fas', 'file-arrow-down']`                                     | 2, 2   | Not in the Ignite icon sets. Ask for the icon or a replacement.                                                                                                   |
| a `<span>` with a layout class inside the body                                               | ?      | `label` is a string.                                                                                                                                              |

## Known blocked files

The gate charges a whole file, so these are the ones where that price is a project rather than a chore. Do not
start one inside an unrelated PR: escalate, and let it be migrated on purpose.

| File                                                                      | Legacy buttons |
| ------------------------------------------------------------------------- | -------------- |
| `reservation/…/modify-reservation.component.html`                         | 29             |
| `reservation/…/reservation-payment-cta-card.component.html`               | 14             |
| `box-office/point-of-sale/…/point-of-sale.component.html`                 | 14             |
| `box-office/one-stop-shop/…/one-stop-shop.component.html`                 | 14             |
| `ir-approval/…/information-request-detail.component.html`                 | 11             |
| `whitelabel-management/…/create-transactional-check-modal.component.html` | 10             |

A PR that touches one of these and nothing else cheaper has no smaller option to drain: label it
`lint-debt-exempt` and say why in the description.
