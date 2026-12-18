# Dialog (`IgntDialogService`)

**Parent:** [../../../../AGENTS.md](../../../../AGENTS.md)

## What Lives Here

| Path                                              | Role                                                                                 |
| ------------------------------------------------- | ------------------------------------------------------------------------------------ |
| `dialog.service.ts`                               | Opens modals and side panels in a CDK overlay, one shell per dialog                  |
| `components/modal-shell/`                         | Centred modal on tablet and desktop, bottom sheet on a phone                         |
| `components/sidepanel-shell/`                     | Side panel on tablet and desktop, full-height sheet on a phone                       |
| `components/dialog-{header,content,footer}/`      | The three rows a caller builds its dialog body from                                  |
| `directives/dialog-resize-animation.directive.ts` | Host directive of the modal shell: animates its height when its content changes size |

## Compact Header

`ignt-dialog-header` takes `displayType`: `default` (the full row) or `compact`. A compact header takes no room, so the
content starts at the top of the dialog, and only its close button shows, floating at the place it has in the default
row. Its title is still required: it stays in the DOM, visually hidden, because the header registers it as the dialog's
accessible name (`IGNT_DIALOG_TITLE_REGISTRY`). Auxiliary content is not shown in `compact`. Use it for a dialog whose
content carries its own visible title, such as an announcement with media.

## Resize Animation

A modal whose content changes height (a view swapped for another, content that loads late) glides to its new
height instead of jumping. The modal shell carries `IgntDialogResizeAnimationDirective` as a host directive.

- **The stylesheet decides when it runs.** The directive reads `--ignt-dialog-resize-duration` from the shell and
  animates only when it is above zero. `modal-shell.component.scss` sets it to `--fv-motion-duration-normal` on every
  viewport under `prefers-reduced-motion: no-preference`, and to `--fv-motion-duration-instant` otherwise, so both the
  bottom sheet and the centred modal animate and reduced motion keeps the instant resize. A host that wants no
  animation sets the property to `--fv-motion-duration-instant`.
- **Web Animations, not a pinned height.** CSS cannot transition `height: auto`, and pinning a measured height would
  fight the shell's grid and every caller's layout. The directive plays a finite `height` animation from the last
  measured height to the new one and leaves no style behind when it ends.
- **It stops observing while it animates.** Changing the size of an observed element inside its own
  `ResizeObserver` callback raises "ResizeObserver loop completed with undelivered notifications" on `window`, which
  error trackers record. The directive unobserves the shell before it starts the animation and observes it again
  when the animation finishes. A change that lands during the animation is caught by that new observation, which
  animates from the height just reached.
- **The first measurement never animates.** The shell's own enter animation covers the opening.
