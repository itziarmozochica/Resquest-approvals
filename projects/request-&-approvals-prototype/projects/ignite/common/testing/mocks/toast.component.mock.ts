import { NgTemplateOutlet } from '@angular/common';
import { ChangeDetectionStrategy, Component, input, output, type TemplateRef } from '@angular/core';

import type { IgntToastSentiment } from '../../src/lib/communication/toast/models/toast.model';
import type { IgntToastComponent } from '../../src/lib/communication/toast/toast.component';

/**
 * The toast card's public surface. A mapped type sheds the class-ness of `IgntToastComponent`, so its
 * `protected` members stop blocking `implements` (a bare `implements IgntToastComponent` fails with TS2720,
 * "did you mean to extend"), while `keyof` still demands every public input and output.
 */
type IgntToastPublicApi = Pick<IgntToastComponent, keyof IgntToastComponent>;

/**
 * Reflecting double for `<ignt-toast>`, used by the specs of `IgntToastService` and `IgntToastOutletComponent`.
 *
 * Those two both render the card, and each had grown its own hand-rolled stand-in. Both had drifted: neither
 * declared `actions`, so `[actions]` in the outlet template bound to nothing and logged NG0303 on every run,
 * and the slot was untested above the card. `implements IgntToastPublicApi` makes that impossible to repeat —
 * an added, renamed or retyped input breaks compilation here, in the same package and the same PR.
 *
 * **DOM contract — the specs above depend on it, and it lands in their snapshots.** The scalar inputs are
 * reflected as `data-*` on the description element rather than each getting its own node, so asserting one
 * more of them never moves a snapshot. `content` and `actions` render through `ngTemplateOutlet` so a
 * projected body or projected controls are never swallowed, and `actionLabel` falls back to a plain button,
 * mirroring the real component's own fallback — otherwise a spec that moved a control onto `actionLabel`
 * would have no way left to click it and `actionClicked` would be unreachable.
 *
 * **The `data-testid` names mirror the real component; the other `data-*` hooks do NOT — they belong to this
 * double and exist nowhere in production.** The real card reflects `sentiment` as `ignt-toast--<x>` on an
 * inner div, which is styling internals: asserting that class would break on a BEM rename that has nothing
 * to do with the consumer.
 *
 * Mount the real component instead whenever the behaviour under test is the real one's — the pausable timer,
 * the progress bar, or `:focus-visible` gating.
 */
@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [NgTemplateOutlet],
  selector: 'ignt-toast',
  templateUrl: './toast.component.mock.html',
})
export class MockIgntToastComponent implements IgntToastPublicApi {
  readonly closeButtonAriaLabel = input.required<string>();
  readonly description = input.required<string>();
  readonly duration = input.required<number>();
  readonly sentiment = input.required<IgntToastSentiment>();
  readonly showCloseButton = input.required<boolean>();

  readonly actionLabel = input<string | undefined>();
  readonly actions = input<TemplateRef<unknown> | undefined>();
  readonly content = input<TemplateRef<unknown> | undefined>();
  readonly title = input<string | undefined>();

  readonly actionClicked = output();
  readonly dismissed = output();
}
