import { NgTemplateOutlet } from '@angular/common';
import { booleanAttribute, ChangeDetectionStrategy, Component, contentChild, input, output, type TemplateRef } from '@angular/core';

import type { IgntIconName } from '@ignite/icon';

import type { IgntAlertComponent } from '../../src/lib/communication/alert/alert.component';
import type { IgntAlertSentiment, IgntAlertVariant } from '../../src/lib/communication/alert/models/alert.model';

/**
 * The alert's public surface. A mapped type sheds the class-ness of `IgntAlertComponent`, so its
 * `protected` members stop blocking `implements` (a bare `implements IgntAlertComponent` fails with
 * TS2720, "did you mean to extend"), while `keyof` still demands every public input and output.
 */
type IgntAlertPublicApi = Pick<IgntAlertComponent, keyof IgntAlertComponent>;

/**
 * Reflecting double for `<ignt-alert>`, for specs of components that consume the alert.
 *
 * `MockComponent(IgntAlertComponent)` renders nothing, so a consumer that passes its copy through
 * `[description]` loses that copy from the DOM and from its snapshot, leaving the component instance
 * as the only place to assert it — which the `angular-unit-testing-fever` feverzoneclient card (items 11 and 12) rules out.
 * This double renders the copy instead, so those specs keep asserting what the user sees.
 *
 * **DOM contract — consumer specs depend on it, and it lands in their snapshots.** Keep the template
 * minimal and stable: `[data-testid="ignt-alert-description"]` carrying the copy plus a `data-sentiment`
 * attribute, and `[data-testid="ignt-alert-title"]` when a title is bound. Every input is *declared* so the
 * contract below is enforced, but only the copy is *rendered* — declaring costs nothing in snapshots,
 * rendering does — the projected body, the projected actions and the close button are gated on their own
 * inputs, so they cost nothing until a consumer binds them, and no snapshot moves when one finally does.
 * `actionLabel` is rendered as a bare `[data-testid="ignt-alert-action-button"]`, mirroring the real
 * component's fallback: the projected `#igntAlertActions` template wins when present, else the label draws a
 * button. Both slots have to reach the DOM, because a consumer that moved a projected button onto
 * `actionLabel` would otherwise lose every way to click it — `actionClicked` would have no path at all, and
 * the handler behind it would silently stop being reachable from any spec.
 *
 * **The `data-testid` names mirror the real component; `data-sentiment` does NOT — it is this double's own
 * hook and exists nowhere in production.** The real component reflects `sentiment` as `ignt-alert--<x>` on
 * an inner div, which is styling internals: a consumer spec asserting that class would be testing THIS
 * package through its own subject, and would break on a BEM rename that has nothing to do with the
 * consumer. So a consumer verifies the input it passed, observed through a hook the test layer owns —
 * which is what this attribute is for, and why it is not worth adding to production to make the two
 * literally interchangeable. Consequence: **a spec that swaps this double for the real component keeps its
 * testid and copy queries, but loses `dataset.sentiment`.** Mount the real component only when the
 * behaviour under test is the real one's — `#igntAlertContent` resolving through `contentChild`, which no
 * double can prove.
 *
 * ```ts
 * imports: [MockIgntAlertComponent],
 * // …
 * const description = alert.query(By.css('[data-testid="ignt-alert-description"]')).nativeElement;
 * expect(description.dataset.sentiment).toBe('warning');
 * expect(description.textContent).toContain('some.translation.key');
 * ```
 *
 * It lives next to the real component, and `implements IgntAlertPublicApi` binds it to that component's
 * inputs and outputs: renaming or adding one breaks compilation here, in the same package and the same PR.
 */
@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [NgTemplateOutlet],
  selector: 'ignt-alert',
  standalone: true,
  templateUrl: './alert.component.mock.html',
})
export class MockIgntAlertComponent implements IgntAlertPublicApi {
  readonly actionLabel = input<string | undefined>();
  readonly closeButtonAriaLabel = input('Close alert');
  readonly description = input<string | undefined>();
  readonly icon = input<IgntIconName | undefined>();
  readonly sentiment = input<IgntAlertSentiment>('info');
  readonly showCloseButton = input(false, { transform: booleanAttribute });
  readonly title = input<string | undefined>();
  readonly variant = input<IgntAlertVariant>('default');

  readonly actionClicked = output();
  readonly closeAlert = output();

  /**
   * Mirrors the real component's actions slot, so a mocked alert never swallows projected buttons.
   * Both slots are `protected` on the real component, so `IgntAlertPublicApi` cannot pin either of them —
   * they have to be mirrored by hand, and forgetting one is invisible to the type system.
   */
  protected readonly actionsTemplate = contentChild<TemplateRef<unknown>>('igntAlertActions');

  /** Mirrors the real component's projection slot, so a mocked alert never swallows a projected body. */
  protected readonly contentTemplate = contentChild<TemplateRef<unknown>>('igntAlertContent');
}
