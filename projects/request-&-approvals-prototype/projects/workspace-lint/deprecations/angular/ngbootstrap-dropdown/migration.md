# `NgbDropdown` → `IgntMenuComponent` + `[igntMenuTriggerFor]` (`@ignite/common`)

| Field                | Value                                                                                  |
| -------------------- | -------------------------------------------------------------------------------------- |
| **Storybook**        | https://design-components.fevertools.com/?path=/docs/components-containment-menu--docs |
| **ESLint rule**      | `fz/no-ngbootstrap-dropdown` — `rule.mjs`, beside this file, is what it forbids        |
| **Suppressed files** | 24, all in the root app; 7 are specs                                                   |
| **Usages**           | 19 menus in 18 templates, 25 `ngbDropdownItem`                                         |
| **Counts verified**  | 2026-09-29 — see the note below                                                        |

**What ages here, and what must not.** Every count is a snapshot of the working tree on the date above: read the
numbers as scale rather than fact, and re-derive against `rule.mjs`'s own patterns before relying on one. The API
rows are the opposite: the prop map, the content model, the gotchas and the escalations describe the components as
they are, and a stale row there ships a broken build or a silent behaviour change, not a wrong estimate. Fix one in
the same PR as the file that revealed it.

**Shape change first.** `ngbDropdown` is a wrapper directive: the toggle and the menu are its children and the menu
renders inline, in the same DOM. Ignite splits them. The trigger element carries `[igntMenuTriggerFor]="ref"`, the
menu is an `<ignt-menu>` inside an `<ng-template #ref>`, and the CDK renders it in an overlay attached to `<body>`.
Items stop being buttons with free content and become `<ignt-menu-item>` components with a string `label`, a string
`value` and an optional `<ignt-icon>`. The menu always closes when an item is activated.

```html
<button type="button" [igntMenuTriggerFor]="rowActions">…</button>
<ng-template #rowActions>
  <ignt-menu>
    <ignt-menu-item value="edit" [label]="'common.edit' | translate" (triggered)="edit(row)">
      <ignt-icon name="pen" variant="solid" />
    </ignt-menu-item>
  </ignt-menu>
</ng-template>
```

## Prop map

| Legacy                                                               | Usages                      | Ignite                                                                                                        | Notes                                                                                                                                                                                                                 |
| -------------------------------------------------------------------- | --------------------------- | ------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `ngbDropdown` on a wrapper (`<div>`, `<span>`)                       | 17                          | drop the directive                                                                                            | Keep the wrapper only when it carries layout the page needs; its `dropdown` class goes.                                                                                                                               |
| `ngbDropdown` on a `<label>`                                         | 1                           | —                                                                                                             | **Escalation.** A form field (`multi-select`).                                                                                                                                                                        |
| `ngbDropdownToggle` on a `<button>`                                  | 14                          | `[igntMenuTriggerFor]="<ref>"` on the same button                                                             | The `dropdown-toggle` class goes: it only drew ngb's caret.                                                                                                                                                           |
| `ngbDropdownToggle` on a `<div>`                                     | 3                           | `[igntMenuTriggerFor]` on a `<button type="button">`                                                          | A `<div>` is not focusable. Swap the element and keep its classes; see Gotchas for `export-list-button`. The other two are Escalations.                                                                               |
| `ngbDropdownToggle` on `<input>`, `<fa-icon>`, `<app-filter-button>` | 2                           | —                                                                                                             | **Escalation.** Form-field triggers.                                                                                                                                                                                  |
| `ngbDropdownMenu` on a `<div>`                                       | 19                          | `<ng-template #<ref>><ignt-menu>…</ignt-menu></ng-template>`                                                  | Classes on the menu `<div>` go: `ignt-menu` styles its own panel.                                                                                                                                                     |
| `ngbDropdownItem` on a `<button>`                                    | 25                          | `<ignt-menu-item [label] [value]>`                                                                            | `value` is a required string, unique within the menu. See Content model for `label`.                                                                                                                                  |
| `(click)="handler(…)"` on an item                                    | 24                          | `(triggered)="handler(…)"`                                                                                    | `(triggered)` emits nothing, so there is no `$event`. Handlers that took it only to call `stopPropagation()` / `preventDefault()` drop the parameter: the overlay lives in `<body>` and does not bubble into the row. |
| `[disabled]` / `disabled` on an item                                 | 3                           | `[disabled]` / `disabled`                                                                                     | 1:1. A disabled item never emits `(triggered)`.                                                                                                                                                                       |
| column filter: `[class.<x>--active]="<cond>"` on the items           | 4                           | `<ignt-menu-radio-group ariaLabel="…">` around the items, each an `<ignt-menu-item-radio [checked]="<cond>">` | Single choice. Every item gets `role="menuitemradio"` and `aria-checked`, and the menu opens with focus on the checked one. Never mix a radio group and plain action items for the same choice.                       |
| `*ngFor` on an item                                                  | 7                           | `@for` around `<ignt-menu-item>`                                                                              | `track` the option id.                                                                                                                                                                                                |
| `*permissionBased`, `*optimizelyFeature`                             | 1 on an item, 2 on wrappers | on the `<ignt-menu-item>` itself                                                                              | Never on a bare `<ng-container>` wrapper: see Gotchas.                                                                                                                                                                |
| `routerLink` on an item                                              | 1                           | `(triggered)` + `Router.navigate()` in the component                                                          | `ignt-menu-item` is not a link.                                                                                                                                                                                       |
| `data-testid`, `[attr.data-testid]` on an item                       | —                           | unchanged, on the host                                                                                        |                                                                                                                                                                                                                       |
| `class` on an item                                                   | —                           | drop                                                                                                          | Item styling belongs to Ignite. A class that changed behaviour, not looks, is an Escalation.                                                                                                                          |
| `container="body"`, `[container]`                                    | 5                           | drop                                                                                                          | The CDK overlay is always attached to `<body>`.                                                                                                                                                                       |
| `display="dynamic"`                                                  | 1                           | drop                                                                                                          |                                                                                                                                                                                                                       |
| `(click)="$event.stopPropagation()"` on the trigger                  | —                           | unchanged                                                                                                     | Still needed when the trigger sits in a clickable row.                                                                                                                                                                |
| `autoClose`, `[open]`, `(openChange)`, `#ref="ngbDropdown"`          | 2, 1, 1, 2                  | —                                                                                                             | **Escalation.** No equivalent on `ignt-menu`.                                                                                                                                                                         |
| `NgbDropdownModule` in `imports`                                     | 35 files, 12 specs          | `MENU` from `@ignite/common`, plus `IgntIconComponent` when items have icons                                  | `MENU` holds the menu, both item components, the radio group and the trigger directive. In an NgModule, add the same to its `imports`.                                                                                |

## Content model

`ignt-menu` projects only `<ignt-menu-item>`, `<ignt-menu-item-radio>` and `<ignt-menu-radio-group>`, the group projects only `<ignt-menu-item-radio>`,
and every item renders its `label` string plus an optional `<ignt-icon>`.
The legacy bodies split as:

| Legacy body                                          | Ignite                                                                                                                                                          |
| ---------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `{{ 'key' \| translate }}`                           | `[label]="'key' \| translate"`                                                                                                                                  |
| `{{ expr }}`, plain text                             | `[label]="expr"`, `label="Text"`                                                                                                                                |
| text inside a `<span>` or `<div>`                    | `label` with that text; the wrapper goes                                                                                                                        |
| `<fa-icon [icon]="['fas', 'x']">` beside the text    | `<ignt-icon name="x" variant="solid" />` inside the item. Prefix → variant: `fas` solid, `far` regular, `fal` light, `fad` duotone, `fab` brand                 |
| icon taken from an option object (`option.icon`)     | retype the field from `IconProp` to `{ name: IgntIconName; variant: IgntIconVariant }` (both from `@ignite/icon`) in the `.ts`, and bind `[name]` / `[variant]` |
| items rendered through `ngTemplateOutlet`            | write the `<ignt-menu-item>` inline in the menu; see Gotchas                                                                                                    |
| a child component, or title + description per option | **Escalation.** The item has no content slot.                                                                                                                   |

## Gotchas

- **Only direct children are projected.** `ignt-menu` uses `<ng-content select="ignt-menu-item, ignt-menu-item-radio, ignt-menu-radio-group" />`
  and the group `<ng-content select="ignt-menu-item-radio" />`. An item wrapped in `<ng-container *permissionBased>` or rendered through `ngTemplateOutlet` is dropped without an
  error, and an item declared in a template outside the menu fails to inject `IgntMenuComponent`. Put structural
  directives and `@if` / `@for` on or around the item itself, never on a bare wrapper node. The one exception is a
  wrapper carrying `ngProjectAs="ignt-menu-item"`, below. `plan-card` and `plan-request-management` need this.
- **`value` is emitted by the menu, not by the item.** `(menuItemSelected)` on `<ignt-menu>` emits the `value` string;
  `(triggered)` on the item emits nothing. Keep the per-item handler with `(triggered)` when the legacy item called a
  handler with the option object: it avoids mapping ids that are not strings back to options (`reseller-list` uses
  `null`, `true` and `false`).
- **Radios are exclusive per menu.** Every `ignt-menu` scopes its own selection, so radio items placed straight in the menu
  already exclude each other. Wrap them in `<ignt-menu-radio-group>` to give the set an accessible name (`ariaLabel`),
  or when one menu holds more than one independent choice.
- **Bind `[checked]` to the current value.** A pick moves the check inside the menu, and a later change of the bound
  value moves it again, keeping one checked item. Update the value in `(triggered)` so the filter and the next open agree.
- **Alignment changes.** `[igntMenuTriggerFor]` opens the menu below the trigger aligned to its right edge, and flips
  above when there is no room. ngb aligned it to the left. There is no placement input: a menu opened from a
  left-aligned button now sits under the button's right side.
- **Selectors that compound `.dropdown-toggle`.** ngb adds `dropdown-toggle` to every toggle, so a global stylesheet
  can target `.dropdown-toggle.<x>`. Once the toggle becomes a trigger that selector stops matching. Search
  `src/theme/` for the trigger's classes and drop the `.dropdown-toggle` part: the Patrimonio theme did this for
  `table-search__header-buttons-toggle` (`plan-request-management`).
- **Two structural directives on one item.** `*permissionBased` and `*optimizelyFeature` cannot share an element. Put
  the outer one on an `<ng-container ngProjectAs="ignt-menu-item">` and the inner one on the item: `ngProjectAs` makes
  the wrapper match the menu's `select`, and the item it renders goes into that slot.
- **Icon field shared with a consumer that is not a menu.** Retyping `option.icon` breaks a template that still
  renders the same field with `<fa-icon>`. Add an Ignite-typed field next to it and bind the menu to that one; the
  `IconProp` field goes when its last `<fa-icon>` consumer migrates. `ExportOption.menuIcon` is the case, because the
  attendees download selector renders `ExportOption.icon`.
- **`export-list-button`** wraps projected content in a `<div ngbDropdownToggle>`. It becomes a `<button type="button">`
  with the same classes; check the projected content has no interactive element of its own, since a button cannot
  hold one.
- **Specs.** The menu renders in a CDK overlay outside `fixture.nativeElement`, and queries on `[ngbDropdownItem]` or
  `.dropdown-item` find nothing. Mock the trigger so the menu renders inline, as
  `users-management.component.spec.ts` does with `MockIgntMenuTriggerForDirective`, and query items by
  `data-testid`. A hand-written `ignt-menu-item` double exposes `triggered = output<void>()`.
- **Playwright.** `plan/pages/plan-list.page.ts` opens the plan card menu through `[ngbDropdownToggle]`. Point it at the
  trigger's `data-testid` in the same PR as `plan-card`, and find items with `page.getByTestId`, not inside the card:
  they are in the overlay. ngb kept every item in the DOM, hidden, so an assertion that never opened the menu still
  passed. With `ignt-menu` the items exist only while it is open: open it first and press Escape after
  (`plan/toolkits/plan-card.toolkit.ts`). Two more follow from that. A locator that picked a row's item with
  `.nth(rowIndex)` now finds only the open menu's items: take `.first()` after opening. And items change role, so
  `getByRole('button', { name })` becomes `menuitem`, or `menuitemradio` in a column filter
  (`resellers/pages/reseller-list.page.ts`).
- **Unused imports.** 6 files import `NgbDropdownModule` and render no dropdown (`attendees`, `invitations`, `venues`
  and `reservation` modules, `business-management`, `sub-reseller-detail`), and 5 specs import it for components that
  do not use it. Remove the import; nothing replaces it.
- **Migrated file, unchanged suppression count.** The rule fires on the import, so an NgModule that still lists
  `NgbDropdownModule` keeps its entry after every template it declares is migrated. Drop the module import in the same
  PR as its last template.

## Escalations — stop and state the blocker

| Pattern                                                                               | Usages  | Why                                                                           |
| ------------------------------------------------------------------------------------- | ------- | ----------------------------------------------------------------------------- |
| `autoClose="outside"` / `[autoClose]="false"`                                         | 2       | `ignt-menu` closes on every activation. Multi-choice lists need to stay open. |
| `[open]`, `(openChange)`, `#ref="ngbDropdown"` with `open()` / `close()` / `isOpen()` | 1, 1, 2 | The trigger exposes no programmatic API.                                      |
| toggle on an `<input>` (typing opens and filters the list)                            | 1       | A menu trigger is a button; this is a combobox.                               |
| toggle on `<fa-icon>` or `<app-filter-button>` inside a form field                    | 1       | Form-field triggers; they belong to the Select.                               |
| free projected content in the menu, or a component per option                         | 5       | No content slot on the menu or the item.                                      |

Every usage in this table is a form field (`role="listbox"` or a combobox), not a menu (`role="menu"`). They move to the
Ignite Select, not to `ignt-menu`.

## Known blocked files

These are selects, not menus, and wait for the Ignite Select. Do not migrate them to `ignt-menu`.

| File                                                                              | Blocker                                                    |
| --------------------------------------------------------------------------------- | ---------------------------------------------------------- |
| `shared/layout/filters/multi-select/multi-select.component.{html,ts}`, its module | `autoClose`, `[open]`, programmatic open, `<input>` toggle |
| `shared/components/templated-dropdown/templated-dropdown.component.{html,ts}`     | free projected content, `autoClose`, template ref          |
| `shared/layout/filters/select/select.component.html`, its module                  | `<app-filter-button>` toggle, option component             |
| `shared/layout/filters/templated-select/templated-select.component.{html,ts}`     | option templates, clear icon inside the toggle             |
| `shared/layout/sort-by/sort-by.component.html`, its module                        | option component with title and description                |

Their specs carry the suppression too and stay with them.
