import { ActiveDescendantKeyManager } from '@angular/cdk/a11y';
import { NgTemplateOutlet } from '@angular/common';
import {
  afterNextRender,
  afterRenderEffect,
  ChangeDetectionStrategy,
  Component,
  computed,
  DestroyRef,
  ElementRef,
  inject,
  Injector,
  input,
  output,
  signal,
  untracked,
  viewChild,
  viewChildren,
  type Signal,
} from '@angular/core';

import { IgntFormFieldComponent } from '../../../form-field/form-field.component';
import type { IgntFormFieldIcon } from '../../../form-field/models/form-field.model';
import { IgntInputDirective } from '../../../input/input.directive';
import type { IgntSelectRow, IgntSelectStatusRow } from '../../models/select-row.model';
import type { IgntSelectOption, IgntSelectOptionIcon, IgntSelectOptions } from '../../models/select.model';
import { igntSelectIsComposing } from '../../utils/select-keyboard.util';
import { igntSelectHasValue, igntSelectIsScrolledToEnd, igntSelectRows, igntSelectTypeaheadIndex } from '../../utils/select.util';
import { IgntSelectOptionComponent } from '../select-option/select-option.component';
import { IgntSelectPanelFooterComponent } from '../select-panel-footer/select-panel-footer.component';

const arrowDownKey = 'ArrowDown';
const arrowUpKey = 'ArrowUp';
const endKey = 'End';
const homeKey = 'Home';

/**
 * Floating surface `ignt-select` opens under its field: the listbox with its groups and options and, in multiple mode,
 * the select all row and the footer with the count and Clear. It owns the active option, which the field announces
 * through `aria-activedescendant` while the focus stays on the field. With search it is a dialog: the search box at the
 * top takes the focus when the panel opens, drives the list and announces the active option instead of the field. A
 * status row under the list says when the options load, fail to load or match nothing, and scrolling to the last rows
 * asks for more. `igntInputSearch` opens it too, as the list of suggestions of a text field. Internal to `@ignite/common`.
 */
@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    '(mousedown)': 'onMousedown($event)',
    '[attr.aria-label]': 'dialogAriaLabel()',
    '[attr.id]': 'dialogHostId()',
    '[attr.role]': 'dialogRole()',
    class: 'ignt-select-panel',
  },
  imports: [IgntFormFieldComponent, IgntInputDirective, IgntSelectOptionComponent, IgntSelectPanelFooterComponent, NgTemplateOutlet],
  selector: 'ignt-select-panel',
  standalone: true,
  styleUrl: './select-panel.component.scss',
  templateUrl: './select-panel.component.html',
})
export class IgntSelectPanelComponent<T> {
  static readonly arrowDown = arrowDownKey;
  static readonly arrowUp = arrowUpKey;
  static readonly createIcon: IgntSelectOptionIcon = { name: 'plus', variant: 'light' };
  static readonly dialog = 'dialog';
  static readonly end = endKey;
  static readonly enter = 'Enter';
  static readonly escape = 'Escape';
  static readonly home = homeKey;
  static readonly navigationKeys: readonly string[] = [arrowDownKey, arrowUpKey, endKey, homeKey];
  static readonly searchIcon: IgntFormFieldIcon = { name: 'search', variant: 'light' };
  static readonly tab = 'Tab';
  static readonly typeaheadResetMs = 500;
  static readonly visibleRowCount = 8;

  readonly #element: HTMLElement = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  readonly #injector = inject(Injector);
  readonly #activeOptionId = signal<string | null>(null);
  /** The option the active row held when it became active: rows are reused by index, so a new list can swap it. */
  #activeOption: IgntSelectOption<T> | null = null;
  readonly #isSearchNavigation = signal(false); // bugbot-ignore: onMousedown resets it, so a press in the panel drops the ring the search box keys turned on
  #typed = '';
  #typeaheadTimer: ReturnType<typeof setTimeout> | null = null;

  /**
   * Id of the element that names the list, the field itself.
   */
  readonly labelledBy = input.required<string>();

  /**
   * Options and groups to list, in order.
   */
  readonly options = input.required<IgntSelectOptions<T>>();

  /**
   * Id of the listbox, referenced by `aria-controls` on the field. Option ids start with it.
   */
  readonly panelId = input.required<string>();

  /**
   * Accessible name and text of the footer's Clear.
   */
  readonly clearLabel = input('');

  /**
   * Label of the row that creates an option, under the list and always in view, or empty for no row.
   */
  readonly createLabel = input('');

  /**
   * Id of the panel while it is a dialog, with search, referenced by `aria-controls` on the field.
   */
  readonly dialogId = input('');

  /**
   * Accessible name of the panel while it is a dialog, with search: the label of the field.
   */
  readonly dialogLabel = input('');

  /**
   * Text of the footer, such as "3 selected". The footer shows in multiple mode only.
   */
  readonly footerText = input('');

  /**
   * Whether the first enabled option becomes active when a new list no longer holds the active one. Otherwise none is.
   */
  readonly isActiveOptionReplaced = input(true);

  /**
   * Whether the active option draws the focus ring: only while the keyboard drives the list, not after a click.
   */
  readonly isActiveShown = input(false);

  /**
   * Whether every enabled option is chosen: select all shows its checkbox checked.
   */
  readonly isAllSelected = input(false);

  /**
   * Whether the footer's Clear is disabled, because there is no value to clear.
   */
  readonly isClearDisabled = input(false);

  /**
   * Whether the rows show a checkbox, the panel shows the footer and the list is multiselectable.
   */
  readonly isMultiple = input(false);

  /**
   * Whether some of the enabled options, but not all, are chosen: select all shows its partial checkbox.
   */
  readonly isPartiallySelected = input(false);

  /**
   * Whether the panel is a dialog with a search box at the top, which takes the focus and drives the list.
   */
  readonly isSearchable = input(false);

  /**
   * Whether the select all row shows as the first option of the list.
   */
  readonly isSelectAllShown = input(false);

  /**
   * Text whose matches in the labels show in strong weight.
   */
  readonly matchText = input('');

  /**
   * Text announced after the texts of an option whose checkbox shows its partial state.
   */
  readonly partiallySelectedLabel = input('');

  /**
   * Placeholder and accessible name of the search box.
   */
  readonly searchPlaceholder = input('');

  /**
   * Label of the select all row.
   */
  readonly selectAllLabel = input('');

  /**
   * The status row under the list: loading, the load error or no results, or `null` for none.
   */
  readonly status = input<IgntSelectStatusRow | null>(null);

  /**
   * Values of the select, whose options show the check or the checked checkbox.
   */
  readonly values = input<readonly unknown[]>([]);

  /**
   * Emits when the footer's Clear is activated and it is enabled.
   */
  readonly cleared = output();

  /**
   * Emits when the create row is chosen.
   */
  readonly createPicked = output();

  /**
   * Emits when the focus has to go back to the field, with whether the panel closes too: Escape, Tab from the last
   * element of the panel and Shift+Tab from the search box close it; Shift+Tab from Clear without search keeps it open.
   */
  readonly focusReturned = output<boolean>();

  /**
   * Emits the option a click chooses. Disabled options emit nothing.
   */
  readonly picked = output<IgntSelectOption<T>>();

  /**
   * Emits every time the list is scrolled and its last rows are in view.
   */
  readonly scrolledToEnd = output();

  /**
   * Emits the text of the search box on every change.
   */
  readonly searchTextChanged = output<string>();

  /**
   * Emits when the select all row is chosen.
   */
  readonly selectAllPicked = output();

  /**
   * Id of the active option, for the field's `aria-activedescendant`, or `null` when none is active.
   */
  readonly activeOptionId: Signal<string | null> = this.#activeOptionId.asReadonly();

  protected readonly footer = viewChild.required(IgntSelectPanelFooterComponent);

  protected readonly list = viewChild.required<ElementRef<HTMLElement>>('list');

  protected readonly optionRows = viewChildren<IgntSelectOptionComponent<T>>(IgntSelectOptionComponent);

  protected readonly searchBox = viewChild<ElementRef<HTMLInputElement>>('searchBox');

  protected readonly searchIcon: IgntFormFieldIcon = IgntSelectPanelComponent.searchIcon;

  protected readonly dialogAriaLabel: Signal<string | null> = computed(() =>
    this.isSearchable() && this.dialogLabel() !== '' ? this.dialogLabel() : null,
  );

  protected readonly dialogHostId: Signal<string | null> = computed(() => (this.isSearchable() ? this.dialogId() : null));

  protected readonly dialogRole: Signal<string | null> = computed(() => (this.isSearchable() ? IgntSelectPanelComponent.dialog : null));

  protected readonly isActiveRingShown: Signal<boolean> = computed(() => this.isActiveShown() || this.#isSearchNavigation());

  protected readonly searchId: Signal<string> = computed(() => `${this.panelId()}-search`);

  protected readonly ariaMultiselectable: Signal<'true' | null> = computed(() => (this.isMultiple() ? 'true' : null));

  protected readonly rows: Signal<readonly IgntSelectRow<T>[]> = computed(() =>
    igntSelectRows(this.options(), this.panelId(), this.values(), this.isMultiple()),
  );

  protected readonly createId: Signal<string> = computed(() => `${this.panelId()}-create`);

  protected readonly createOption: Signal<IgntSelectOption<null>> = computed<IgntSelectOption<null>>(() => ({
    icon: IgntSelectPanelComponent.createIcon,
    label: this.createLabel(),
    value: null,
  }));

  protected readonly isCreateShown: Signal<boolean> = computed(() => this.createLabel() !== '');

  protected readonly selectAllId: Signal<string> = computed(() => `${this.panelId()}-select-all`);

  protected readonly selectAllOption: Signal<IgntSelectOption<null>> = computed<IgntSelectOption<null>>(() => ({
    label: this.selectAllLabel(),
    value: null,
  }));

  readonly #keyManager = new ActiveDescendantKeyManager<IgntSelectOptionComponent<T>>(this.optionRows, this.#injector).skipPredicate(
    (row: IgntSelectOptionComponent<T>) => row.isDisabled(),
  );

  constructor() {
    const subscription = this.#keyManager.change.subscribe(() => {
      const activeRow: IgntSelectOptionComponent<T> | null = this.#keyManager.activeItem;
      this.#activeOptionId.set(activeRow?.optionId() ?? null);
      this.#activeOption = activeRow?.option() ?? null;
      afterNextRender(
        () => {
          activeRow?.scrollIntoList();
        },
        { injector: this.#injector },
      );
    });
    afterNextRender(
      () => {
        this.focusSearch();
      },
      { injector: this.#injector },
    );
    afterRenderEffect(() => {
      // Read the rows too: a list of the same length reuses the row instances, and the query alone does not change.
      this.rows();
      const rows: readonly IgntSelectOptionComponent<T>[] = this.optionRows();
      untracked(() => {
        this.#keepActiveRow(rows);
      });
    });
    inject(DestroyRef).onDestroy(() => {
      subscription.unsubscribe();
      this.#clearTypeahead();
      this.#keyManager.destroy();
    });
  }

  /**
   * Makes the first enabled option active, leaving out the select all row, or none when the list has no enabled option.
   */
  activateFirstOption(): void {
    const first: IgntSelectOptionComponent<T> | undefined = this.optionRows().find(
      (row: IgntSelectOptionComponent<T>) => !row.isSelectAll() && !row.isDisabled(),
    );
    if (first === undefined) {
      this.#keyManager.setActiveItem(-1);
    } else {
      this.#keyManager.setActiveItem(first);
    }
  }

  /**
   * Makes the first chosen option active, or the first enabled row when no enabled option is chosen.
   */
  activateInitial(): void {
    const values: readonly unknown[] = this.values();
    const chosen: IgntSelectOptionComponent<T> | undefined = this.optionRows().find(
      (row: IgntSelectOptionComponent<T>) =>
        !row.isSelectAll() && !row.isDisabled() && igntSelectHasValue<unknown>(values, row.option().value),
    );
    if (chosen === undefined) {
      this.#keyManager.setFirstItemActive();
    } else {
      this.#keyManager.setActiveItem(chosen);
    }
  }

  /**
   * Leaves no option active, so `pickActive()` picks nothing until the arrow keys move again.
   */
  clearActiveOption(): void {
    this.#keyManager.setActiveItem(-1);
  }

  /**
   * Moves the focus to the footer's Clear. Returns whether there is one.
   */
  focusClear(): boolean {
    return this.footer().focusClear();
  }

  /**
   * Moves the focus to the search box. Returns whether there is one.
   */
  focusSearch(): boolean {
    const searchBox: HTMLInputElement | undefined = this.searchBox()?.nativeElement;
    if (searchBox === undefined) {
      return false;
    }
    searchBox.focus();
    return true;
  }

  /**
   * Moves the active option for Arrow Down, Arrow Up, Home and End, skipping disabled options and group titles,
   * with no wrap-around.
   */
  handleKeydown(event: KeyboardEvent): void {
    switch (event.key) {
      case IgntSelectPanelComponent.arrowDown:
        this.#keyManager.setNextItemActive();
        break;
      case IgntSelectPanelComponent.arrowUp:
        this.#keyManager.setPreviousItemActive();
        break;
      case IgntSelectPanelComponent.end:
        this.#keyManager.setLastItemActive();
        break;
      case IgntSelectPanelComponent.home:
        this.#keyManager.setFirstItemActive();
        break;
      default:
        return;
    }
    event.preventDefault();
  }

  /**
   * Handles a key pressed anywhere while the panel is the topmost overlay: Escape, and Tab or Shift+Tab inside the
   * panel, which move between the search box and the footer's Clear before they hand the focus back to the field.
   */
  handleOverlayKeydown(event: KeyboardEvent): void {
    // An Escape that cancels a composition in the search box belongs to the input method, not to the panel.
    if (igntSelectIsComposing(event)) {
      return;
    }
    if (event.key === IgntSelectPanelComponent.escape) {
      event.preventDefault();
      this.focusReturned.emit(true);
    } else if (event.key === IgntSelectPanelComponent.tab && event.target instanceof Node && this.#element.contains(event.target)) {
      this.#onTab(event);
    }
  }

  /**
   * Whether `target` is the search box.
   */
  isSearchBox(target: EventTarget | null): boolean {
    return target !== null && target === this.searchBox()?.nativeElement;
  }

  /**
   * Chooses the active row as a click would. Returns whether a row was active.
   */
  pickActive(): boolean {
    const activeRow: IgntSelectOptionComponent<T> | null = this.#keyManager.activeItem;
    if (activeRow === null || !this.optionRows().includes(activeRow)) {
      return false;
    }
    activeRow.pick();
    return true;
  }

  /**
   * Scrolls the list back to its first option, so the matches of a new text never show from the middle.
   */
  scrollToStart(): void {
    this.list().nativeElement.scrollTop = 0;
  }

  /**
   * Moves the active option to the first option that starts with the letters typed in a row. Typing the same letter
   * again cycles through its matches. Returns whether an option matched.
   */
  typeahead(letter: string): boolean {
    this.#clearTypeahead();
    this.#typed = `${this.#typed}${letter}`;
    this.#typeaheadTimer = setTimeout(() => {
      this.#typed = '';
      this.#typeaheadTimer = null;
    }, IgntSelectPanelComponent.typeaheadResetMs);
    const options: readonly IgntSelectOption<T>[] = this.optionRows().map((row: IgntSelectOptionComponent<T>) =>
      row.isSelectAll() ? { ...row.option(), disabled: true } : row.option(),
    );
    const index: number = igntSelectTypeaheadIndex(options, this.#keyManager.activeItemIndex ?? -1, this.#typed);
    if (index === -1) {
      return false;
    }
    this.#keyManager.setActiveItem(index);
    return true;
  }

  protected onClear(): void {
    this.cleared.emit();
  }

  protected onCreatePicked(): void {
    this.createPicked.emit();
  }

  protected onListScroll(event: Event): void {
    // bugbot-ignore: the spec pins that a list too short to scroll never fires scrolledToEnd (B2BP-587, Remote lists)
    if (event.target instanceof HTMLElement && igntSelectIsScrolledToEnd(event.target, IgntSelectPanelComponent.visibleRowCount)) {
      this.scrolledToEnd.emit();
    }
  }

  protected onMousedown(event: MouseEvent): void {
    this.#isSearchNavigation.set(false);
    if (this.isSearchBox(event.target)) {
      return;
    }
    event.preventDefault();
  }

  protected onPicked(option: IgntSelectOption<T>): void {
    this.#activateRow((row: IgntSelectOptionComponent<T>) => !row.isSelectAll() && row.option() === option);
    this.picked.emit(option);
  }

  protected onSearchInput(event: Event): void {
    if (!(event.target instanceof HTMLInputElement)) {
      return;
    }
    this.#isSearchNavigation.set(true);
    this.searchTextChanged.emit(event.target.value);
    afterNextRender(
      () => {
        this.activateFirstOption();
      },
      { injector: this.#injector },
    );
  }

  protected onSearchKeydown(event: KeyboardEvent): void {
    // An input method composing the search text owns its keys: Enter confirms the composition, it does not choose.
    if (igntSelectIsComposing(event)) {
      return;
    }
    const isNavigationKey: boolean = IgntSelectPanelComponent.navigationKeys.includes(event.key); // bugbot-ignore: the spec pins Home and End to the first and last enabled option while the panel is open, search box included (B2BP-587, Keyboard)
    if (event.key === IgntSelectPanelComponent.enter) {
      event.preventDefault();
      this.pickActive();
    } else if (isNavigationKey) {
      this.#isSearchNavigation.set(true);
      this.handleKeydown(event);
    }
  }

  protected onSelectAllPicked(): void {
    this.#activateRow((row: IgntSelectOptionComponent<T>) => row.isSelectAll());
    this.selectAllPicked.emit();
  }

  #activateRow(isPickedRow: (row: IgntSelectOptionComponent<T>) => boolean): void {
    const pickedRow: IgntSelectOptionComponent<T> | undefined = this.optionRows().find(isPickedRow);
    if (pickedRow !== undefined) {
      this.#keyManager.setActiveItem(pickedRow);
    }
  }

  #clearTypeahead(): void {
    if (this.#typeaheadTimer !== null) {
      clearTimeout(this.#typeaheadTimer);
      this.#typeaheadTimer = null;
    }
  }

  /**
   * After the rows change, as when a remote list replaces its options, moves the active option to the first enabled one
   * when the active row is gone, now holds another option or has become disabled, or, with search, when none is active.
   * With `isActiveOptionReplaced` off, a lost active option leaves none active.
   */
  #keepActiveRow(rows: readonly IgntSelectOptionComponent<T>[]): void {
    const activeRow: IgntSelectOptionComponent<T> | null = this.#keyManager.activeItem;
    const isActiveRowGone: boolean = activeRow !== null && !rows.includes(activeRow);
    const isActiveOptionChanged: boolean =
      activeRow !== null && (!Object.is(activeRow.option().value, this.#activeOption?.value) || activeRow.isDisabled());
    const isActiveOptionLost: boolean = isActiveRowGone || isActiveOptionChanged;
    if (isActiveOptionLost && !this.isActiveOptionReplaced()) {
      this.clearActiveOption();
      return;
    }
    if (isActiveOptionLost || (activeRow === null && this.isSearchable() && rows.length > 0)) {
      this.activateFirstOption();
      // The first enabled row can be the active one already, which the key manager does not report as a change.
      this.#activeOption = this.#keyManager.activeItem?.option() ?? null;
    }
  }

  #onTab(event: KeyboardEvent): void {
    const isFromSearch: boolean = this.isSearchBox(event.target);
    const isMovedInside: boolean = event.shiftKey ? !isFromSearch && this.focusSearch() : isFromSearch && this.focusClear();
    if (isMovedInside || event.shiftKey) {
      event.preventDefault();
    }
    if (!isMovedInside) {
      this.focusReturned.emit(!event.shiftKey || isFromSearch);
    }
  }
}
