import {
  booleanAttribute,
  ChangeDetectionStrategy,
  Component,
  computed,
  ElementRef,
  inject,
  input,
  signal,
  viewChild,
  type OnInit,
  type Signal,
} from '@angular/core';

import { IgntIconComponent } from '@ignite/icon';

import { IgntTooltipDirective } from '../../../../communication/tooltip/tooltip.directive';
import { IGNT_SEGMENTED_CONTROL_CONTEXT, type IgntSegmentIcon, type IgntSegmentValue } from '../../models/segmented-control.model';

/**
 * One option of a [Segmented Control](?path=/docs/components-segmented-control--docs): a label with an
 * optional icon before it. It is exposed as a radio of the group, and the control owns which segment is selected.
 *
 * ### When to use
 * - As a direct or nested child of `ignt-segmented-control`, once per option
 *
 * ### When NOT to use
 * - Outside `ignt-segmented-control`: a segment does nothing on its own
 *
 * ### Related
 * **Alternatives**
 * - [Pill Button](?path=/docs/components-pill-button--docs): toggleable chip that can be checked on its own
 */
@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    '[class.ignt-segment--collapsible]': 'isCollapsible()',
    '[class.ignt-segment--icon-only]': 'isLabelHidden()',
    '[class.ignt-segment--overflowed]': 'isOverflowed()',
    '[class.ignt-segment--small]': 'isSmall()',
    class: 'ignt-segment',
  },
  imports: [IgntIconComponent, IgntTooltipDirective],
  selector: 'ignt-segment',
  styleUrl: './segment.component.scss',
  templateUrl: './segment.component.html',
})
export class IgntSegmentComponent implements OnInit {
  /**
   * Text of the segment, also its accessible name.
   */
  readonly label = input.required<string>();

  /**
   * Value that identifies the segment. It becomes the `value` of the control when the segment is selected, so it
   * must be unique within the control.
   */
  readonly value = input.required<IgntSegmentValue>();

  /**
   * Prevents selecting the segment and skips it in keyboard navigation.
   */
  readonly disabled = input(false, { transform: booleanAttribute });

  /**
   * Icon rendered before the label when provided.
   */
  readonly icon = input<IgntSegmentIcon | undefined>();

  readonly #context = inject(IGNT_SEGMENTED_CONTROL_CONTEXT);
  readonly #isReady = signal(false);
  protected readonly control = viewChild.required<string, ElementRef<HTMLButtonElement>>('control', { read: ElementRef });
  protected readonly labelElement = viewChild.required<string, ElementRef<HTMLElement>>('labelText', { read: ElementRef });

  protected readonly isSelected: Signal<boolean> = computed(() => this.#context.selectedValue() === this.value());
  protected readonly isIndicated: Signal<boolean> = computed(() => this.isSelected() && this.#context.isIndicatorShown());
  protected readonly isTabbable: Signal<boolean> = computed(() => this.#context.tabbableValue() === this.value());
  protected readonly isCollapsible: Signal<boolean> = this.#context.isCollapsible;
  protected readonly isOverflowed: Signal<boolean> = computed(() => this.#context.overflowedValues().includes(this.value()));
  protected readonly isLabelHidden: Signal<boolean> = computed(() => this.#context.areLabelsHidden() && this.icon() !== undefined);
  protected readonly isSmall: Signal<boolean> = computed(() => this.#context.size() === 'small');

  /** @internal Whether the inputs are set. Required inputs throw before that, so the control skips segments that are not ready. */
  readonly isReady: Signal<boolean> = this.#isReady.asReadonly();

  /** @internal The button of the segment, measured by the control to place its indicator. */
  button(): HTMLButtonElement {
    return this.control().nativeElement;
  }

  /** @internal Whether the node is inside this segment. */
  contains(node: EventTarget | null): boolean {
    return node instanceof Node && this.control().nativeElement.contains(node);
  }

  /** @internal Moves focus to the segment. */
  focus(): void {
    this.control().nativeElement.focus();
  }

  naturalWidth(): number {
    if (this.isLabelHidden()) {
      return this.button().offsetWidth;
    }
    const label = this.labelElement().nativeElement;

    return this.button().offsetWidth + label.scrollWidth - label.clientWidth;
  }

  ngOnInit(): void {
    this.#isReady.set(true);
  }

  protected onSelect(): void {
    this.#context.select(this.value());
    this.focus();
  }
}
