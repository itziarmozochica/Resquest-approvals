# `NgbModal` / `NgbActiveModal` → `IgntDialogService` (`@ignite/common`)

| Field                | Value                                                                                                                                                                                                                                 |
| -------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Storybook**        | https://design-components.fevertools.com/?path=/docs/components-containment-dialog-modal--docs (also `-dialog-confirm--docs`, `-dialog-message--docs`)                                                                                |
| **ESLint rule**      | `fz/no-ngbootstrap-modal` — `rule.mjs`, beside this file, is what it forbids                                                                                                                                                          |
| **Suppressed files** | 251, all in the root app; 112 are specs                                                                                                                                                                                               |
| **Usages**           | 239 `open(...)` calls in 145 files; 31 content components inject `NgbActiveModal`; 75 files open `MessageModalComponent`                                                                                                              |
| **Counts verified**  | 2026-10-09 — see the note below                                                                                                                                                                                                       |
| **Plan**             | Spec: [`plans/B2BP/B2BP-1544_dialogs-ignite-migration.md`](../../../../../plans/B2BP/B2BP-1544_dialogs-ignite-migration.md). Batches: [`plans/B2BP/B2BP-1544_migrate-modal.md`](../../../../../plans/B2BP/B2BP-1544_migrate-modal.md) |

**What ages here, and what must not.** Every count is a snapshot of the working tree on the date above: read the
numbers as scale rather than fact, and re-derive against `rule.mjs`'s own patterns before relying on one. The API
rows are the opposite: the prop map, the content model, the gotchas and the escalations describe the components as
they are, and a stale row there ships a broken build or a silent behaviour change, not a wrong estimate. Fix one in
the same PR as the file that revealed it.

**Shape change first.** ng-bootstrap opens a dialog and then talks to it: the opener writes inputs through
`ref.componentInstance` after `open()`, listens to the component's outputs, and reads a `result` promise that rejects
on dismiss next to separate `closed` and `dismissed` streams. The content component injects `NgbActiveModal` and lays
itself out with `app-modal-content` or Bootstrap `.modal-*` markup. Ignite takes everything up front. The opener passes
`data` in the options. The content component reads it with `inject(IGNT_DIALOG_DATA)`, closes with
`inject(IGNT_DIALOG_REF).close(result)`, and lays out with `ignt-dialog-header`, `ignt-dialog-content` and
`ignt-dialog-footer`. There is one result stream, `closed$`: it emits the value passed to `close()`, or `undefined` for
the X button, Escape and the backdrop. Message and confirm dialogs need no content component at all:
`openMessageModal` and `openConfirmModal` render them. The reference content component is
`src/app/agreements/components/create-agreement-panel/`.

```ts
// before
const ref = this.modalService.open(SomeDialogComponent, { size: 'lg', backdrop: 'static' });
ref.componentInstance.item = item;
ref.closed.subscribe(saved => this.reload(saved));

// after
this.#dialogService
  .openModal<boolean, SomeDialogData>(SomeDialogComponent, { size: 'md', data: { item }, disableCloseShortcuts: true })
  .closed$.pipe(filter(saved => saved !== undefined))
  .subscribe(saved => this.reload(saved));
```

## Prop map

Opener side: `NgbModal.open()` options and the `NgbModalRef` it returns.

| Legacy                                                               | Usages    | Ignite                                                     | Notes                                                                                                     |
| -------------------------------------------------------------------- | --------- | ---------------------------------------------------------- | --------------------------------------------------------------------------------------------------------- |
| `modalService.open(C)`                                               | 239       | `dialogService.openModal(C, { size })`                     | Always pass `size` (rows below): the Ignite default `md` is 720px, ng-bootstrap's default is 500px.       |
| no `size`, `size: 'sm'`, `size: 'md'`                                | 225       | `size: 'sm'` (480px)                                       | ng-bootstrap renders 500px, 300px and 500px (`md` is not an ng-bootstrap size).                           |
| `size: 'lg'` (800px)                                                 | 14        | `size: 'md'` (720px)                                       | Closest footprint.                                                                                        |
| `size: 'xl'` (1140px)                                                | 0         | `size: 'lg'` (990px)                                       | Closest footprint.                                                                                        |
| `backdrop: 'static'` and/or `keyboard: false`                        | 50        | `disableCloseShortcuts: true`                              | One flag for both: a dialog that blocked only the backdrop now also ignores Escape.                       |
| `centered`, `scrollable`, `animation`, `container`                   | 17        | drop                                                       | Ignite always centres; `ignt-dialog-content` scrolls.                                                     |
| `windowClass`, `modalDialogClass`, `backdropClass`                   | 18        | drop; move the styles to the content component's `:host`   | Prove the footprint with the before/after screenshot. A layout `:host` cannot reproduce is an escalation. |
| `injector`                                                           | 5         | `injector`                                                 | Both default to the root injector.                                                                        |
| `ref.componentInstance.x = v`                                        | 105 files | `data: { x: v }`                                           | Type the data as an interface in the feature's `models/`.                                                 |
| `componentInstance.someOutput.subscribe(fn)`, emitting once on close |           | the value travels as the close result                      | Drop the output.                                                                                          |
| `componentInstance.someOutput.subscribe(fn)`, emitting while open    |           | a callback in `data` (`onSearch: (query: string) => void`) |                                                                                                           |
| `componentInstance.someMethod(v)` after opening                      |           | a `Signal` in `data` that the opener keeps writing         |                                                                                                           |
| `ref.closed`                                                         | 89 refs   | `ref.closed$.pipe(filter(r => r !== undefined))`           |                                                                                                           |
| `ref.dismissed`                                                      | 46 refs   | `ref.closed$.pipe(filter(r => r === undefined))`           |                                                                                                           |
| `await ref.result`, `ref.result.then(ok, dismissed)`, `.catch(...)`  | 14 refs   | `firstValueFrom(ref.closed$)` with an `undefined` branch   | The promise no longer rejects: every `catch` / second `then` argument becomes an `undefined` check.       |
| `ref.hidden`                                                         | 4 refs    | `ref.closed$`                                              |                                                                                                           |
| `ref.close(r)` from the opener                                       |           | `ref.close(r)`                                             |                                                                                                           |
| `modalService.dismissAll()`                                          | 3         | `dialogService.closeAll()`                                 | Exists once S2 (B2BP-1711) merges; until then an escalation.                                              |
| `modalService.hasOpenModals()`                                       | 2         | `dialogService.hasOpenDialogs()`                           | Same.                                                                                                     |

Message and confirm dialogs: `MessageModalComponent` and `ConfirmationModalComponent` inputs.

| Legacy                                                                            | Ignite                                                                                                                                                    | Notes                                                                                 |
| --------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------- |
| MessageModal without `cancelButtonLabel`                                          | `openMessageModal(title, messages.join('\n\n'), { injector })`                                                                                            | One paragraph per former message; no X; close shortcuts off by default.               |
| MessageModal with `cancelButtonLabel`                                             | `openConfirmModal(title, messages.join('\n\n'), { injector, isDestructive })`                                                                             | Cancel is tertiary on the left; no X, Escape or backdrop.                             |
| `acceptButtonLabel`, `cancelButtonLabel`                                          | `injector: Injector.create({ parent: this.#injector, providers: [{ provide: IGNT_DIALOG_TRANSLATIONS, useValue: signal({ okButton, cancelButton }) }] })` | Same as `projects/fz-ads-manager/src/lib/utils/open-campaign-status-confirm.util.ts`. |
| `showDangerAcceptButton`                                                          | `isDestructive: true`                                                                                                                                     |                                                                                       |
| `errorCode` + `errorCodeLabel`                                                    | a final paragraph `"<label>: <code>"`                                                                                                                     |                                                                                       |
| `confirmInformationTitle`, `confirmInformationData`, `confirmInformationQuestion` | extra paragraphs, in that order                                                                                                                           |                                                                                       |
| `swapModalActions`                                                                | invert the result at the caller                                                                                                                           | Only the unsaved-changes guard uses it.                                               |
| `useTitleAsHeader`, `useWrapper`, `useCustomMessagesStyle`, `hasCloseButton`      | drop                                                                                                                                                      | The Ignite header always carries the title.                                           |
| `showWarningIcon`                                                                 | drop                                                                                                                                                      | Visible change: a before/after screenshot pair is mandatory.                          |
| `infoBannerText`, `infoBannerSentiment`, `showDangerCancelButton`                 | a small content component on `ignt-dialog-*`, with `ignt-alert` for the banner                                                                            |                                                                                       |
| `logError`                                                                        | set only by the legacy `ErrorModalService`; see Error dialog calls                                                                                        | Only `ErrorModalService` sets it.                                                     |
| `responseEmitter`                                                                 | `closed$` value                                                                                                                                           |                                                                                       |
| ConfirmationModal `question`, `explanation`, `messages`, `note`                   | joined in that order with `'\n\n'` as the confirm message                                                                                                 |                                                                                       |
| ConfirmationModal `acceptFirst`                                                   | drop                                                                                                                                                      | Ignite always puts cancel left and accept right.                                      |

## Error dialog calls (S3)

`ErrorModalService` callers do not import `NgbModal`, so they carry no suppression. They move file by file from the
legacy service (`src/app/shared/services/error-modal/error-modal.service.ts`, `@deprecated`) to the new one
(`src/app/shared/error-modal/error-modal.service.ts`), which opens `ErrorModalComponent` on the Ignite dialog; Escape and a backdrop click still close it. Both
classes are named `ErrorModalService`: check the import path. Only the service opens `ErrorModalComponent`.

| Legacy call                                        | New call                                                                 | Note                                               |
| -------------------------------------------------- | ------------------------------------------------------------------------ | -------------------------------------------------- |
| `inject(ErrorModalService)`, constructor parameter | the same class name from `shared/error-modal/error-modal.service`        |                                                    |
| `open()`                                           | `open(translate.instant('common.errorTitle'))`                           | the title arrives translated                       |
| `open({ error })`, `open({ message })`             | `open(translate.instant('common.errorTitle'), { error })`, `{ message }` |                                                    |
| `open({ title: key, ... })`                        | `open(translate.instant(key), { ... })`                                  |                                                    |
| `errorCode`, `showErrorCode`                       | unchanged in the options                                                 |                                                    |
| `logError`                                         | fire `show_error_modal` through `@fz/fz-tracking` next to the call       | an app without `provideTracking` must keep working |
| `callback`                                         | run the expression before `open()`                                       | it already ran at call time                        |
| `windowClass` (`kiosk-modal`)                      | `kiosk: true`                                                            | before/after pair at the kiosk viewport            |
| `showWarningIcon`                                  | drop                                                                     | mandatory before/after pair                        |
| `buildErrorMessages(options)`                      | the same method on the new service                                       |                                                    |
| `MockProvider(ErrorModalService, ...)`             | the same, new import; `open` expectations take the title first           |                                                    |

A `BaseTicketingComponent` subclass passes the service to `super()`: the base class and its six subclasses switch in
one batch (S3-15).

## Content model

| Legacy body                                                | Ignite                                                                                                                        |
| ---------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------- |
| `@Input()` fields set through `componentInstance`          | `readonly #data = inject<SomeDialogData>(IGNT_DIALOG_DATA)` and fields derived from it                                        |
| `NgbActiveModal` in the constructor                        | `readonly #dialogRef = inject<IgntDialogRef<R>>(IGNT_DIALOG_REF)`                                                             |
| `activeModal.close(r)`                                     | `this.#dialogRef.close(r)`                                                                                                    |
| `activeModal.dismiss(reason)`                              | `this.#dialogRef.close()` (no caller reads the reason)                                                                        |
| `<app-modal-content [title]="t" [hasCloseButton]="false">` | `<ignt-dialog-header hideCloseButton>{{ t }}</ignt-dialog-header>`, then `<ignt-dialog-content>`, then `<ignt-dialog-footer>` |
| `.modal-header` / `.modal-body` / `.modal-footer`          | the same three primitives                                                                                                     |
| a button calling `activeModal.dismiss()` or `close(value)` | `igntDialogClose` / `[igntDialogClose]="value"` on the button (`IgntDialogCloseDirective`)                                    |
| `ModalContentModule` in `imports`                          | `IgntDialogModule` (header, content, footer) and `IgntDialogCloseDirective` when used                                         |

`ignt-dialog-footer` renders a Cancel button of its own; add `hideCancelButton` when the footer already has one.

## Gotchas

- **`undefined` is the dismissal.** A content component that closes with `undefined` on purpose (a "done, nothing
  changed" path) becomes indistinguishable from the X button. Close with an explicit value.
- **A file migrates whole.** Move every ng-bootstrap dialog of the file in one pull request, one commit per dialog
  type, and remove the `NgbModal` import and the spec's `NgbModal` mock with the last one. Only a blocker (an HTML
  message) or a later batch of the box office cluster keeps a file open; until then the spec keeps both mocks.
- **Never open an ng-bootstrap dialog from an Ignite content component.** The CDK overlay container sits above
  `ngb-modal-window` (`src/theme/general/_modals.scss`), so the inner dialog renders behind the outer one. Move the
  inner dialog in the same pull request, or escalate.
- **Message and confirm text is plain text** with `white-space: pre-line`. A translation or literal that carries markup
  shows raw tags: see Escalations.
- **Labels need the opener's injector** as the parent of the `IGNT_DIALOG_TRANSLATIONS` injector; the root injector
  loses route-scoped providers the content may need.
- **Specs.** An opener spec provides `{ provide: IgntDialogService, useValue: { openModal: jest.fn(() => ({ closed$: of(result), close: jest.fn() })) } }`
  (or `openConfirmModal` / `openMessageModal`). A content component spec provides `IGNT_DIALOG_DATA` and a
  `IGNT_DIALOG_REF` double with `close: jest.fn()`.
- **Playwright.** Page objects that select `ngb-modal-window` switch to the `ModalToolkit` Ignite locator in the same
  pull request.

## Escalations — stop and state the blocker

| Pattern                                                                       | Usages | Why                                                                                                                                         |
| ----------------------------------------------------------------------------- | ------ | ------------------------------------------------------------------------------------------------------------------------------------------- |
| A message or confirm text whose translation or literal carries HTML markup    | 8      | Plain-text dialogs would show raw tags; the approach is decided in S11 (B2BP-1720). Record the site on S11 in Jira and in the pull request. |
| A window class whose layout the content component's `:host` cannot reproduce  |        | Needs a layout decision; raise it in the pull request.                                                                                      |
| A content component that opens an ng-bootstrap dialog the PR cannot also move |        | Z-order: see Gotchas.                                                                                                                       |
| `dismissAll()` / `hasOpenModals()` before S2 (B2BP-1711) merges               | 5      | The Ignite equivalents do not exist yet.                                                                                                    |

## Known blocked files

None yet.
