import { NgTemplateOutlet } from '@angular/common';
import {
  booleanAttribute,
  ChangeDetectionStrategy,
  Component,
  computed,
  contentChild,
  input,
  output,
  TemplateRef,
  type Signal,
} from '@angular/core';

import { IgntIconComponent, type IgntIconName } from '@ignite/icon';

import { IgntButtonComponent } from '../../actions/button/button.component';
import type { IgntButtonIcon } from '../../actions/button/models/button.model';
import { IgntIconButtonComponent } from '../../actions/icon-button/icon-button.component';
import type { IgntAlertSentiment, IgntAlertVariant } from './models/alert.model';

const ICON_BY_SENTIMENT: Record<Exclude<IgntAlertSentiment, 'neutral'>, IgntIconName> = {
  accent: 'bell',
  danger: 'exclamation-circle',
  info: 'info-circle',
  positive: 'check',
  warning: 'exclamation-triangle',
};

/**
 * Draws attention to important, persistent information tied to the page or a section of it. The `banner` variant presents it full width, for page and app level notices.
 *
 * ### When to use
 * - Communicating a persistent state, warning, or confirmation tied to the surrounding content
 * - Surfacing an error or validation summary above a form, list, or section
 * - Highlighting a contextual tip unrelated to a status (`sentiment="accent"`)
 * - A message with a neutral tone, or one that doesn't fit any other sentiment (`sentiment="neutral"`)
 * - A notice for the whole page or app, such as a system warning, a deprecation notice or a feature promotion (`variant="banner"`)
 *
 * ### When NOT to use
 * - A transient, auto-dismissing confirmation → use [Toast](?path=/docs/components-toast--docs) instead
 * - A single inline field validation message → use the `errorMessage` of [Form Field](?path=/docs/components-form-field--docs)
 *
 * ### Placement
 * `variant="banner"` spans the width of its container and has no rounded corners: place it as a direct child of the page or app layout, edge to edge. Persisting a dismissal stays with the consumer: listen to `closeAlert` and stop rendering the banner.
 * A link action goes in a projected `#igntAlertActions` template, with [Link](?path=/docs/components-link--docs) inside it.
 * The actions sit at the end of the row when the whole text fits beside them on one line, and drop below the text when it does not.
 *
 * ### Accessibility
 * The alert has no `role` and no live region, so it is not announced when it appears. The sentiment icon is hidden
 * from assistive technology: the title and the description must say what the colour and the icon show. The dismiss
 * button has only an icon, and `closeButtonAriaLabel` names it, "Close alert" by default.
 *
 * ### Related
 * **Alternatives**
 * - [Toast](?path=/docs/components-toast--docs): transient notification shown through `IgntToastService` instead of persistent, content-tied messaging
 * **Composes**
 * - [Button](?path=/docs/components-button--docs): the default action rendered from `actionLabel`
 */
@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [IgntIconComponent, IgntButtonComponent, IgntIconButtonComponent, NgTemplateOutlet],
  selector: 'ignt-alert',
  standalone: true,
  styleUrl: './alert.component.scss',
  templateUrl: './alert.component.html',
})
export class IgntAlertComponent {
  protected readonly closeIcon: IgntButtonIcon = { name: 'times', variant: 'solid' };

  /**
   * Label for the default action button, a small neutral secondary button.
   * Ignored when a `#igntAlertActions` template is projected instead.
   */
  readonly actionLabel = input<string | undefined>();

  /**
   * Accessible name for the icon-only dismiss button.
   */
  readonly closeButtonAriaLabel = input('Close alert');

  /**
   * Plain-text body, rendered when no `#igntAlertContent` template is projected.
   * Required unless a `#igntAlertContent` template is projected instead.
   */
  readonly description = input<string | undefined>();

  /**
   * Replaces the bell of an `accent` alert when another icon says more about the message, such as a lock
   * on a section that can no longer be edited.
   * Only `accent` takes a custom icon: every other sentiment keeps its own icon and ignores this input,
   * and a `neutral` alert stays without one.
   */
  readonly icon = input<IgntIconName | undefined>();

  /**
   * Colour intent of the alert.
   * - `info` — an informational message.
   * - `accent` — a contextual tip, not tied to a status.
   * - `positive` — success confirmation.
   * - `warning` — a caution the user should be aware of.
   * - `danger` — an error or destructive-state notice.
   * - `neutral` — the message is neutral in tone, or its semantics don't fit any of the other variants.
   */
  readonly sentiment = input<IgntAlertSentiment>('info');

  /**
   * Shows the dismiss (×) button and enables the `closeAlert` output.
   */
  readonly showCloseButton = input(false, { transform: booleanAttribute });

  /**
   * Bold heading shown above the content.
   */
  readonly title = input<string | undefined>();

  /**
   * Presentation of the alert.
   * - `default` — a boxed alert with rounded corners, tied to a section of the page.
   * - `banner` — a full-width notice for the page or the app, flush with its container and without rounded corners.
   */
  readonly variant = input<IgntAlertVariant>('default');

  /**
   * Emitted when the default action button is activated. No-op when a `#igntAlertActions` template is projected instead.
   */
  readonly actionClicked = output();

  /**
   * Emitted when the dismiss button is activated.
   */
  readonly closeAlert = output();

  /**
   * Full control over the actions area — anything projected here (one or more buttons, a link, etc.)
   * replaces the default `actionLabel` button entirely.
   *
   * @example
   * <ng-template #igntAlertActions>
   *   <ignt-button label="Retry" sentiment="neutral" size="small" variant="secondary" />
   * </ng-template>
   */
  protected readonly actionsTemplate = contentChild<TemplateRef<unknown>>('igntAlertActions');

  /**
   * Full control over the body content — anything projected here (a list, rich HTML, etc.)
   * replaces `description` entirely. `title` still renders separately above it.
   *
   * @example
   * <ng-template #igntAlertContent>
   *   <ul><li>Item one</li></ul>
   * </ng-template>
   */
  protected readonly contentTemplate = contentChild<TemplateRef<unknown>>('igntAlertContent');

  protected readonly displayedIcon: Signal<IgntIconName | null> = computed(() => {
    const sentiment = this.sentiment();
    if (sentiment === 'accent') {
      return this.icon() ?? ICON_BY_SENTIMENT.accent;
    }
    return sentiment === 'neutral' ? null : ICON_BY_SENTIMENT[sentiment];
  });

  protected readonly hasAction: Signal<boolean> = computed(() => this.actionsTemplate() !== undefined || this.actionLabel() !== undefined);

  protected onClose(): void {
    this.closeAlert.emit();
  }
}
