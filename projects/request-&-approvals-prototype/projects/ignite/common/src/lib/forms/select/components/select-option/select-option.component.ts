import type { Highlightable } from '@angular/cdk/a11y';
import {
  booleanAttribute,
  ChangeDetectionStrategy,
  Component,
  computed,
  ElementRef,
  inject,
  input,
  output,
  signal,
  type Signal,
} from '@angular/core';

import { IgntIconComponent } from '@ignite/icon';

import type { IgntTagColor, IgntTagVariant } from '../../../../communication/tag/models/tag.model';
import { IgntTagComponent } from '../../../../communication/tag/tag.component';
import { IgntCheckboxIndicatorComponent } from '../../../../selection/checkbox-indicator/checkbox-indicator.component';
import type { IgntSelectOption } from '../../models/select.model';
import { igntSelectOptionLabelId } from '../../utils/select.util';
import { IgntSelectOptionLabelComponent } from '../select-option-label/select-option-label.component';

/**
 * One row of the select panel: the checkbox in multiple mode, the icon, the label, the description or the reason it is
 * disabled, the tag and, in single mode, the check of the chosen option. A nested option is drawn indented and
 * described by the label of the option it is listed under, and a row in its partial state shows the partial checkbox
 * and announces it. Internal to `ignt-select`, which marks the active row through the panel's key manager.
 */
@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    '(click)': 'onClick()',
    '[attr.aria-checked]': 'ariaChecked()',
    '[attr.aria-describedby]': 'ariaDescribedBy()',
    '[attr.aria-disabled]': 'ariaDisabled()',
    '[attr.aria-selected]': 'ariaSelected()',
    '[class.ignt-select-option--active]': 'isActiveRingShown()',
    '[class.ignt-select-option--create]': 'isCreate()',
    '[class.ignt-select-option--disabled]': 'isDisabled()',
    '[class.ignt-select-option--nested]': 'isNested()',
    '[class.ignt-select-option--selected]': 'isSelectedShown()',
    '[id]': 'optionId()',
    class: 'ignt-select-option',
    role: 'option',
  },
  imports: [IgntCheckboxIndicatorComponent, IgntIconComponent, IgntSelectOptionLabelComponent, IgntTagComponent],
  selector: 'ignt-select-option',
  standalone: true,
  styleUrl: './select-option.component.scss',
  templateUrl: './select-option.component.html',
})
export class IgntSelectOptionComponent<T> implements Highlightable {
  static readonly defaultTagColor: IgntTagColor = 'gray';
  static readonly defaultTagVariant: IgntTagVariant = 'weak';
  static readonly groupTitleSelector = '[role="presentation"]';
  static readonly mixed = 'mixed';
  static readonly scrollContainerSelector = '.ignt-select-panel__list';

  readonly #element: HTMLElement = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  readonly #isActive = signal(false);

  /**
   * The option the row shows.
   */
  readonly option = input.required<IgntSelectOption<T>>();

  /**
   * Id of the row, the one the field's `aria-activedescendant` points at.
   */
  readonly optionId = input.required<string>();

  /**
   * Id of the element that describes the row: for a nested option, the label of the option it is listed under.
   */
  readonly ariaDescribedBy = input<string | null>(null);

  /**
   * Whether the active row draws the focus ring, which only the keyboard shows.
   */
  readonly isActiveShown = input(false);

  /**
   * Whether the row creates an option instead of being one: it shows as an action and has no selected state.
   */
  readonly isCreate = input(false, { transform: booleanAttribute });

  /**
   * Whether the checkbox shows its partial state. The select all row announces it with `aria-checked="mixed"`, any
   * other row with the partially selected text.
   */
  readonly isIndeterminate = input(false);

  /**
   * Whether the row shows a checkbox instead of the check, for a multiple select.
   */
  readonly isMultiple = input(false);

  /**
   * Whether the row is the select all row: it carries its state in `aria-checked` and never shows the selected
   * background.
   */
  readonly isSelectAll = input(false, { transform: booleanAttribute });

  /**
   * Whether the row is a chosen option: it shows the check or the checked checkbox, and the selected background.
   */
  readonly isSelected = input(false);

  /**
   * Text whose matches in the label show in strong weight, ignoring case and accents. None do when it is empty.
   */
  readonly matchText = input('');

  /**
   * Text announced after the texts of an option whose checkbox shows its partial state, such as "Partially selected".
   */
  readonly partiallySelectedLabel = input('');

  /**
   * Emits the option when the row is clicked, unless it is disabled.
   */
  readonly picked = output<IgntSelectOption<T>>();

  /**
   * Whether the keyboard has the row as its active option.
   */
  readonly isActive: Signal<boolean> = this.#isActive.asReadonly();

  /**
   * Whether the option cannot be chosen.
   */
  readonly isDisabled: Signal<boolean> = computed(() => this.option().disabled === true);

  protected readonly isActiveRingShown: Signal<boolean> = computed(() => this.isActive() && this.isActiveShown());

  protected readonly ariaChecked: Signal<'false' | 'mixed' | 'true' | null> = computed(() => {
    if (!this.isSelectAll()) {
      return null;
    }
    if (this.isIndeterminate()) {
      return IgntSelectOptionComponent.mixed;
    }
    return this.isSelected() ? 'true' : 'false';
  });

  protected readonly ariaDisabled: Signal<'true' | null> = computed(() => (this.isDisabled() ? 'true' : null));

  protected readonly ariaSelected: Signal<boolean | null> = computed(() =>
    this.isSelectAll() || this.isCreate() ? null : this.isSelected(),
  );

  protected readonly isCheckShown: Signal<boolean> = computed(() => this.isSelected() && !this.isMultiple());

  protected readonly isNested: Signal<boolean> = computed(() => this.option().nested === true);

  protected readonly labelId: Signal<string> = computed(() => igntSelectOptionLabelId(this.optionId()));

  protected readonly isPartialTextShown: Signal<boolean> = computed(() => this.isIndeterminate() && !this.isSelectAll());

  protected readonly isSelectedShown: Signal<boolean> = computed(() => this.isSelected() && !this.isSelectAll());

  protected readonly secondaryText: Signal<string> = computed(() => {
    const option: IgntSelectOption<T> = this.option();
    if (this.isDisabled() && option.disabledReason !== undefined && option.disabledReason !== '') {
      return option.disabledReason;
    }
    return option.description ?? '';
  });

  protected readonly tagColor: Signal<IgntTagColor> = computed(() => this.option().tag?.color ?? IgntSelectOptionComponent.defaultTagColor);

  protected readonly tagVariant: Signal<IgntTagVariant> = computed(
    () => this.option().tag?.variant ?? IgntSelectOptionComponent.defaultTagVariant,
  );

  /**
   * Chooses the row as a click does: emits the option, unless it is disabled.
   */
  pick(): void {
    if (!this.isDisabled()) {
      this.picked.emit(this.option());
    }
  }

  /**
   * Scrolls the list, and only the list, so the row is in view. The first row of a group brings its title into view
   * too.
   */
  scrollIntoList(): void {
    const list: HTMLElement | null = this.#element.closest<HTMLElement>(IgntSelectOptionComponent.scrollContainerSelector);
    if (list === null) {
      return;
    }
    const previous: Element | null = this.#element.previousElementSibling;
    const isFirstOfGroup: boolean = previous instanceof HTMLElement && previous.matches(IgntSelectOptionComponent.groupTitleSelector);
    const top: number = isFirstOfGroup && previous instanceof HTMLElement ? previous.offsetTop : this.#element.offsetTop;
    const bottom: number = this.#element.offsetTop + this.#element.offsetHeight;
    if (top < list.scrollTop) {
      list.scrollTop = top;
    } else if (bottom > list.scrollTop + list.clientHeight) {
      list.scrollTop = bottom - list.clientHeight;
    }
  }

  /**
   * Marks the row active.
   */
  setActiveStyles(): void {
    this.#isActive.set(true);
  }

  setInactiveStyles(): void {
    this.#isActive.set(false);
  }

  protected onClick(): void {
    this.pick();
  }
}
