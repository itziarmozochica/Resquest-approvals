import {
  booleanAttribute,
  ChangeDetectionStrategy,
  Component,
  computed,
  DestroyRef,
  effect,
  inject,
  input,
  linkedSignal,
  model,
  output,
  signal,
  untracked,
  viewChild,
  type DoCheck,
  type ElementRef,
  type Signal,
  type TemplateRef,
} from '@angular/core';
import { NgControl, type ControlValueAccessor } from '@angular/forms';

import { IgntIconComponent, type IgntIconName } from '@ignite/icon';

import type { IgntButtonIcon } from '../../actions/button/models/button.model';
import { IgntIconButtonComponent } from '../../actions/icon-button/icon-button.component';
import { IgntSpinnerComponent } from '../../communication/spinner/spinner.component';
import { IgntTooltipDirective } from '../../communication/tooltip/tooltip.directive';
import { IgntUUIDDirective } from '../../core/directives/uuid.directive';
import { IgntFormControlState } from '../form-control-state/form-control-state';
import { IgntFormFieldComponent } from '../form-field/form-field.component';
import { IGNT_FORM_FIELD_CONTROL, type IgntFormFieldControl } from '../form-field/models/form-field-control.model';
import { IgntSelectPanelComponent } from './components/select-panel/select-panel.component';
import type { IgntSelectStatusRow } from './models/select-row.model';
import type { IgntSelectOption, IgntSelectOptions, IgntSelectValue } from './models/select.model';
import { IgntSelectKeyboard } from './select-keyboard';
import { IgntSelectOverlay } from './select-overlay';
import { IgntSelectRemote } from './select-remote';
import { IgntSelectSearch } from './select-search';
import { IgntSelectTranslationsDirective } from './select-translations.directive';
import {
  igntIsSelectValueList,
  igntSelectAllValues,
  igntSelectCountAnnouncement,
  igntSelectEnabledValues,
  igntSelectFindOption,
  igntSelectHasAll,
  igntSelectHasValue,
  igntSelectLabels,
  igntSelectLimitOptions,
  igntSelectSummary,
  igntSelectToggleValue,
  igntSelectValueList,
} from './utils/select.util';

/**
 * Lets users choose one or more options from a list.
 *
 * ### When to use
 * - One value out of a known list inside a [Form field](?path=/docs/components-form-field--docs),
 *   such as a ticket type, a city or a language
 * - Several values out of a known list, such as the languages of an event or the payment methods of a box office
 * - A list too long, or too rich, to show every choice on screen at once: groups, descriptions, icons or tags
 *
 * ### When NOT to use
 * - Free text, or a value the user creates → use [Input Text](?path=/docs/components-input-text--docs)
 * - An on/off choice → [Switch](?path=/docs/components-switch--docs) instead
 * - A short list of two or three choices that fits on screen → [Segmented control](?path=/docs/components-segmented-control--docs) instead
 * - An action on the current item → [Menu](?path=/docs/components-menu--docs) instead
 * - A filter on a list or a table → [Pill Button](?path=/docs/components-pill-button--docs) instead
 * - A few options that each need more than a word and should all be seen at once → [Option Tile](?path=/docs/components-option-tile--docs) instead
 *
 * The field is a button that opens a panel under the form field's box, with options that can carry a description, an
 * icon and a tag, titled groups, nested options drawn indented under the option above them and disabled options with
 * their reason. In multiple mode the options show a checkbox, which an option marked `indeterminate` shows partial
 * until it is chosen, the field summarises the first values, and the panel can offer select all, a maximum and a
 * footer with the count and Clear. The select never chooses nested options with the option above them: the consumer
 * does it through the value. With `searchable` the panel opens with a search box that filters the list by label and
 * description. A remote list searches on the server with `hasServerSideSearch`, asks for more with `scrolledToEnd`,
 * shows `isLoading` and `hasLoadError` as rows under the list, and labels saved values it has not loaded through
 * `selectedOptions`. It binds with Signal Forms, reactive forms, `ngModel` or a two-way `value`.
 *
 * The value is the option's `value`, compared with `Object.is`: bind ids, not objects. In multiple mode it is the
 * list of chosen values in the order they were picked, `[]` when there is none. A value with no option in the list
 * shows nothing in the field and is kept as it is.
 *
 * ### Accessibility
 * The field is a `button` with `role="combobox"`: it carries `aria-expanded`, `aria-controls`, `aria-activedescendant`
 * for the active option, and `aria-invalid`, `aria-required` and `aria-readonly` to match its state. The list is a
 * `listbox`, with `aria-multiselectable` in multiple mode, and each titled group is a `group` named by its title.
 * An option whose checkbox shows the partial state keeps `aria-selected="false"` and ends its name with a hidden
 * "Partially selected", since `aria-selected` has no mixed value. A nested option has `aria-describedby` pointing at the
 * label of the option it is listed under, so the hierarchy is heard as well as seen.
 *
 * With the panel closed, Enter, Space and the arrows open it on the chosen option, and a letter opens it on the first
 * match, or in the search box with `searchable`. With the panel open, the arrows, Home and End move the active option,
 * Enter and Space choose it, a letter jumps to a match, and Tab moves to the footer's Clear or closes the panel. A
 * polite live region announces the number of search results and, in multiple mode, the number of chosen values.
 * Translate the literals with `IGNT_SELECT_TRANSLATIONS`.
 *
 * ### Related
 * **Alternatives**
 * - [Segmented control](?path=/docs/components-segmented-control--docs): every choice visible at once, for two to five short choices
 * - [Menu](?path=/docs/components-menu--docs): a list of actions rather than a value
 * - [Option Tile](?path=/docs/components-option-tile--docs): cards for a few rich choices, all visible at once
 * - [Pill Button](?path=/docs/components-pill-button--docs): toggleable chips that filter a list or a table
 *
 * **Composes**
 * - [Form field](?path=/docs/components-form-field--docs): the shell that renders its label, box and messages
 * - [Input Text](?path=/docs/components-input-text--docs): the search box of a searchable panel
 * - [Icon](?path=/docs/components-icon--docs): the chevron, the check, the icon of an option and the loading row
 * - [Button](?path=/docs/components-button--docs): Clear in the footer of a multiple select
 * - [Icon Button](?path=/docs/components-icon-button--docs): the clear button in the field
 * - [Spinner](?path=/docs/components-spinner--docs): the loading indicator in the field
 * - [Tag](?path=/docs/components-tag--docs): the tag of an option
 */
@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    '[attr.id]': 'null',
    '[class.ignt-select--disabled]': 'isDisabled()',
    '[class.ignt-select--readonly]': 'isReadonly()',
    class: 'ignt-select',
  },
  hostDirectives: [IgntSelectTranslationsDirective, IgntUUIDDirective],
  imports: [IgntIconButtonComponent, IgntIconComponent, IgntSelectPanelComponent, IgntSpinnerComponent, IgntTooltipDirective],
  providers: [{ provide: IGNT_FORM_FIELD_CONTROL, useFactory: (): IgntFormFieldControl => inject(IgntSelectComponent).formFieldControl }],
  selector: 'ignt-select',
  standalone: true,
  styleUrl: './select.component.scss',
  templateUrl: './select.component.html',
})
export class IgntSelectComponent<T> implements ControlValueAccessor, DoCheck {
  static readonly chevronDown: IgntIconName = 'chevron-down';
  static readonly chevronUp: IgntIconName = 'chevron-up';
  static readonly dialog = 'dialog';
  static readonly listbox = 'listbox';

  readonly #formField = inject(IgntFormFieldComponent, { optional: true });
  readonly #generatedId = `ignt-select-${inject(IgntUUIDDirective).uuid}`;
  readonly #ngControl = inject(NgControl, { optional: true, self: true });
  protected readonly panel = viewChild<IgntSelectPanelComponent<T>>(IgntSelectPanelComponent);
  protected readonly fieldTooltip = viewChild(IgntTooltipDirective);
  readonly #overlay = new IgntSelectOverlay({
    keydown: (event: KeyboardEvent): void => {
      this.panel()?.handleOverlayKeydown(event);
    },
    outsidePointer: (): void => {
      this.#close();
    },
  });
  readonly #translations = inject(IgntSelectTranslationsDirective).translations;
  readonly #describedByIds = signal<readonly string[]>([]);
  readonly #hasErrorState = signal(false);
  readonly #isDirty = signal(false);
  readonly #isFocused = signal(false);
  readonly #isFormDisabled = signal(false);
  readonly #isKeyboardNavigation = signal(false);
  readonly #isRequiredState = signal(false);
  #onChange: (value: IgntSelectValue<T>) => void = () => undefined;

  #onTouched: () => void = () => undefined;

  /**
   * Options and groups of options to choose from, in the order they are listed. Texts come already translated.
   */
  readonly options = input.required<IgntSelectOptions<T>>();

  /**
   * The chosen option's `value`, or `null` when there is none. In multiple mode, the chosen values in the order they
   * were picked, `[]` when there is none. Bind it two-way for a screen with no form; with a form, bind the form control
   * instead.
   */
  readonly value = model<IgntSelectValue<T>>(null);

  /**
   * Shows a button at the end of the box that empties the value, while there is a value and the select is neither
   * disabled nor read-only.
   */
  readonly clearable = input(false, { transform: booleanAttribute });

  /**
   * Prevents interaction: the field cannot take the focus and the panel does not open. With reactive forms or
   * `ngModel`, disable the form control instead. With Signal Forms, use `disabled()` in the schema: the field writes
   * its state here, and Angular does not allow a `[disabled]` binding next to `[formField]`.
   */
  readonly disabled = input(false, { transform: booleanAttribute });

  /**
   * Shows the load error row under the list, after the options when there are some, and announces it once. The
   * select still lists the options it is given.
   */
  readonly hasLoadError = input(false, { transform: booleanAttribute });

  /**
   * Leaves the search to the consumer: the select lists the options as they are given and emits `searchChanged` once
   * the typing pauses, so the consumer loads the matches. Without it, the select filters the options itself. Closing
   * the panel clears the search and drops a search still waiting for the pause without emitting `searchChanged`, so
   * reset the options on `closed`: otherwise the panel reopens with an empty search box over the last search's matches.
   * The no results row shows as soon as `searchChanged` is emitted, so bind `isLoading` while the matches load:
   * otherwise an empty list shows "No results" until the answer arrives.
   */
  readonly hasServerSideSearch = input(false, { transform: booleanAttribute });

  /**
   * Id of the field, used by the form field's `<label for>`. A generated one when not set.
   */
  readonly id = input(this.#generatedId, {
    transform: (value: string | null | undefined): string =>
      value === null || value === undefined || value === '' ? this.#generatedId : value,
  });

  /**
   * Shows the loading row under the list, alone or after the options, announces it once, and shows a spinner in the
   * field. `scrolledToEnd` is not emitted while it is set. With `hasServerSideSearch`, set it while a search loads:
   * it hides the no results row the select would otherwise show over an empty list.
   */
  readonly isLoading = input(false, { transform: booleanAttribute });

  /**
   * Row the list shows, and announces, when the options cannot load, such as "We couldn't load your events.". The
   * `loadError` translation when empty.
   */
  readonly loadErrorMessage = input<string>('');

  /**
   * Row the list shows, and announces, while the options load, such as "Loading your events…". The `loading`
   * translation when empty.
   */
  readonly loadingMessage = input<string>('');

  /**
   * Maximum number of values of a multiple select. At the maximum, the other options are disabled with the reason, the
   * footer reads "2 of 2 selected" and select all is not offered.
   */
  readonly maxSelections = input<number | undefined>(undefined);

  /**
   * Lets people choose several values: the options show a checkbox, choosing one keeps the panel open, and the panel
   * shows a footer with the count and Clear. The value becomes the list of chosen values.
   */
  readonly multiple = input(false, { transform: booleanAttribute });

  /**
   * Row the list shows, and announces, when the search matches no option, such as "No cities match your search.".
   * The `noResults` translation when empty.
   */
  readonly noResultsMessage = input<string>('');

  /**
   * Text the field shows while there is no value, such as "Select a city". With the label inside the box it shows
   * only while the field has the focus.
   */
  readonly placeholder = input<string>('');

  /**
   * Shows the value without letting it change: the field keeps the focus and is announced, but the panel does not
   * open and neither the chevron nor the clear button show. With Signal Forms, use `readonly()` in the schema: the
   * field writes its state here, and Angular does not allow a `[readonly]` binding next to `[formField]`.
   */
  readonly readonly = input(false, { transform: booleanAttribute });

  /**
   * Shows a search box at the top of the panel, which takes the focus when it opens. Typing filters the options by
   * label and description, ignoring case and accents, and the first enabled match becomes active. The search is
   * cleared when the panel closes.
   */
  readonly searchable = input(false, { transform: booleanAttribute });

  /**
   * Placeholder and accessible name of the search box, such as "Search events by name". The `searchPlaceholder`
   * translation when empty.
   */
  readonly searchPlaceholder = input<string>('');

  /**
   * The options of saved values that `options` may not hold yet, such as the chosen events of a list loaded by pages,
   * so the field shows their labels before the list loads them.
   */
  readonly selectedOptions = input<readonly IgntSelectOption<T>[]>([]);

  /**
   * Shows a select all row above the options of a multiple select. It chooses every enabled option listed, or removes
   * them when all are chosen; with a search, the listed options are the matches. Not shown together with
   * `maxSelections`, nor while a search matches nothing.
   */
  readonly showSelectAll = input(false, { transform: booleanAttribute });

  /**
   * How many labels the field of a multiple select shows, in the order they were picked, before it adds "+N" for the
   * rest. Above it, the field is announced as "N selected".
   */
  readonly summaryThreshold = input(2);

  /**
   * Emits when the panel closes, whatever closed it.
   */
  readonly closed = output();

  /**
   * Emits when the panel opens.
   */
  readonly opened = output();

  /**
   * Emits when the list is scrolled to its last rows, once for each `options` list and never while `isLoading` is set,
   * so the consumer loads the next page. After a page fails to load, give a new `options` array, a copy of the same
   * options will do, so the next scroll to the end asks again.
   */
  readonly scrolledToEnd = output();

  /**
   * Emits the text of the search box every time it changes, also while the select filters the list itself. With
   * `hasServerSideSearch`, it emits once the typing pauses. It is not emitted when closing the panel clears the search.
   */
  readonly searchChanged = output<string>();

  readonly #value = linkedSignal<IgntSelectValue<T>>(() => this.value());

  readonly #formState = new IgntFormControlState({
    dirty: this.#isDirty.asReadonly(),
    disabled: computed(() => this.disabled() || this.#isFormDisabled()),
    readonly: this.readonly,
    required: signal(false).asReadonly(),
    value: this.#value,
  });

  readonly #isOpen = linkedSignal<boolean, boolean>({
    computation: () => false,
    source: () => this.#formState.disabled() || this.#formState.readonly(),
  });

  readonly #search = new IgntSelectSearch<T>({
    hasServerSideSearch: this.hasServerSideSearch,
    isOpen: this.#isOpen,
    noResultsMessage: this.noResultsMessage,
    options: this.options,
    searchPlaceholder: this.searchPlaceholder,
    translations: this.#translations,
  });

  readonly #remote = new IgntSelectRemote<T>({
    hasLoadError: this.hasLoadError,
    isLoading: this.isLoading,
    isOpen: this.#isOpen,
    loadErrorMessage: this.loadErrorMessage,
    loadingMessage: this.loadingMessage,
    options: this.options,
    search: this.#search,
    selectedOptions: this.selectedOptions,
    translations: this.#translations,
  });

  readonly #keyboard = new IgntSelectKeyboard<T>({
    isReadonly: this.#formState.readonly,
    isSearchable: this.searchable,
    panel: this.panel,
    close: (): void => {
      this.#close();
    },
    open: (): void => {
      this.#open();
    },
  });

  protected readonly field = viewChild.required<ElementRef<HTMLButtonElement>>('field');

  protected readonly panelTemplate = viewChild.required<TemplateRef<unknown>>('panelTemplate');

  protected readonly trailingTemplate = viewChild<TemplateRef<unknown>>('trailingTemplate');

  readonly #multipleValues: Signal<readonly T[]> = computed(() => igntSelectValueList(this.#value()));

  readonly #selectedCount: Signal<number> = computed(() => this.#multipleValues().length);

  readonly #enabledValues: Signal<readonly T[]> = computed(() => igntSelectEnabledValues(this.#search.listedOptions()));

  readonly #isLimitReached: Signal<boolean> = computed(() => {
    const max: number | undefined = this.maxSelections();
    return this.multiple() && max !== undefined && this.#selectedCount() >= max;
  });

  readonly #isEmpty: Signal<boolean> = computed(() => (this.multiple() ? this.#selectedCount() === 0 : this.#value() === null));

  readonly #selectedLabels: Signal<readonly string[]> = computed(() =>
    igntSelectLabels(this.#remote.knownOptions(), this.#multipleValues()),
  );

  protected readonly panelValues: Signal<readonly unknown[]> = computed(() => {
    const value: IgntSelectValue<T> = this.#value();
    if (this.multiple()) {
      return igntSelectValueList(value);
    }
    return value === null || igntIsSelectValueList(value) ? [] : [value];
  });

  protected readonly panelOptions: Signal<IgntSelectOptions<T>> = computed(() => {
    const max: number | undefined = this.maxSelections();
    if (!this.#isLimitReached() || max === undefined) {
      return this.#search.listedOptions();
    }
    return igntSelectLimitOptions(
      this.#search.listedOptions(),
      this.#multipleValues(),
      this.#translations().limitReached(this.#selectedCount(), max),
    );
  });

  protected readonly footerText: Signal<string> = computed(() => {
    const max: number | undefined = this.maxSelections();
    return max === undefined
      ? this.#translations().selectedCount(this.#selectedCount())
      : this.#translations().selectedCountOfMax(this.#selectedCount(), max);
  });

  protected readonly isFooterClearDisabled: Signal<boolean> = computed(() => this.#selectedCount() === 0);

  protected readonly isSelectAllShown: Signal<boolean> = computed(
    () => this.multiple() && this.showSelectAll() && this.maxSelections() === undefined && this.#search.listedCount() > 0,
  );

  protected readonly status: Signal<IgntSelectStatusRow | null> = this.#remote.status;

  protected readonly searchPlaceholderText: Signal<string> = this.#search.placeholderText;

  protected readonly dialogLabel: Signal<string> = computed(() => this.#formField?.label() ?? '');

  protected readonly isAllSelected: Signal<boolean> = computed(() => igntSelectHasAll(this.#multipleValues(), this.#enabledValues()));

  protected readonly isPartiallySelected: Signal<boolean> = computed(
    () => !this.isAllSelected() && this.#enabledValues().some((value: T) => igntSelectHasValue(this.#multipleValues(), value)),
  );

  protected readonly selectAllLabel: Signal<string> = computed(() => this.#translations().selectAll);

  protected readonly partiallySelectedLabel: Signal<string> = computed(() => this.#translations().partiallySelected);

  protected readonly announcement: Signal<string> = this.#remote.announcement.asReadonly();

  protected readonly isDisabled: Signal<boolean> = this.#formState.disabled;

  protected readonly isKeyboardNavigation: Signal<boolean> = this.#isKeyboardNavigation.asReadonly();

  protected readonly isOpen: Signal<boolean> = this.#isOpen.asReadonly();

  protected readonly isReadonly: Signal<boolean> = this.#formState.readonly;

  protected readonly selectedOption: Signal<IgntSelectOption<T> | null> = computed(() => {
    const value: IgntSelectValue<T> = this.#value();
    return value === null || igntIsSelectValueList(value) ? null : igntSelectFindOption(this.#remote.knownOptions(), value);
  });

  protected readonly isPlaceholderShown: Signal<boolean> = computed(() =>
    this.multiple() ? this.#selectedLabels().length === 0 : this.selectedOption() === null,
  );

  protected readonly fieldText: Signal<string> = computed(() => {
    if (this.isPlaceholderShown()) {
      return this.placeholder();
    }
    if (this.multiple()) {
      return igntSelectSummary(this.#selectedLabels(), this.summaryThreshold(), this.#translations().moreCount, this.#selectedCount());
    }
    return this.selectedOption()?.label ?? '';
  });

  protected readonly fieldAnnouncement: Signal<string | null> = computed(() =>
    this.multiple() && !this.isPlaceholderShown() && this.#selectedCount() > this.summaryThreshold()
      ? this.#translations().selectedCount(this.#selectedCount())
      : null,
  );

  protected readonly panelId: Signal<string> = computed(() => `${this.id()}-listbox`);

  protected readonly dialogId: Signal<string> = computed(() => `${this.id()}-dialog`);

  protected readonly ariaActiveDescendant: Signal<string | null> = computed(() =>
    this.#isOpen() && !this.searchable() ? (this.panel()?.activeOptionId() ?? null) : null,
  );

  protected readonly ariaControls: Signal<string | null> = computed(() => {
    if (!this.#isOpen()) {
      return null;
    }
    return this.searchable() ? this.dialogId() : this.panelId();
  });

  protected readonly ariaHaspopup: Signal<string> = computed(() =>
    this.searchable() ? IgntSelectComponent.dialog : IgntSelectComponent.listbox,
  );

  protected readonly ariaDescribedBy: Signal<string | null> = computed(() =>
    this.#describedByIds().length === 0 ? null : this.#describedByIds().join(' '),
  );

  protected readonly ariaInvalid: Signal<'true' | null> = computed(() => (this.#hasErrorState() ? 'true' : null));

  protected readonly ariaReadonly: Signal<'true' | null> = computed(() => (this.isReadonly() ? 'true' : null));

  protected readonly ariaRequired: Signal<'true' | null> = computed(() => (this.#isRequiredState() ? 'true' : null));

  protected readonly chevronName: Signal<IgntIconName> = computed(() =>
    this.#isOpen() ? IgntSelectComponent.chevronUp : IgntSelectComponent.chevronDown,
  );

  protected readonly clearIcon: IgntButtonIcon = { name: 'times', variant: 'solid' };

  protected readonly clearLabel: Signal<string> = computed(() => this.#translations().clear);

  protected readonly isClearShown: Signal<boolean> = computed(
    () => this.clearable() && !this.#isEmpty() && !this.isDisabled() && !this.isReadonly(),
  );

  /**
   * What `ignt-form-field` reads to render the select, provided through `IGNT_FORM_FIELD_CONTROL`. It is a separate
   * object because the contract's `disabled` and `readonly` are the form's state, while the select's own `disabled`
   * and `readonly` are inputs. Not meant for consumers.
   */
  readonly formFieldControl: IgntFormFieldControl = {
    autofilled: signal(false).asReadonly(),
    dirty: this.#formState.dirty,
    disabled: this.#formState.disabled,
    empty: this.#isEmpty,
    errors: this.#formState.errors,
    focused: this.#isFocused.asReadonly(),
    id: this.id,
    invalid: this.#formState.invalid,
    multiline: signal(false).asReadonly(),
    panelOpen: this.isOpen,
    pending: this.#formState.pending,
    readonly: this.#formState.readonly,
    required: this.#formState.required,
    submitted: this.#formState.submitted,
    touched: this.#formState.touched,
    trailing: computed(() => this.trailingTemplate() ?? null),
    valueLength: signal(0).asReadonly(),
    focus: (): void => {
      this.focus();
    },
    onContainerClick: (): void => {
      this.#toggle();
    },
    setDescribedByIds: (ids: readonly string[]): void => {
      this.#describedByIds.set(ids);
    },
    setErrorState: (hasErrorState: boolean): void => {
      this.#hasErrorState.set(hasErrorState);
    },
    setRequiredState: (isRequired: boolean): void => {
      this.#isRequiredState.set(isRequired);
    },
  };

  constructor() {
    if (this.#ngControl !== null) {
      this.#ngControl.valueAccessor = this;
    }
    effect(() => {
      if (!this.#isOpen()) {
        untracked(() => {
          this.#detachPanel();
        });
      }
    });
    inject(DestroyRef).onDestroy(() => {
      this.#detachPanel(false);
    });
  }

  /**
   * Moves the focus to the field.
   */
  focus(): void {
    this.field().nativeElement.focus();
  }

  ngDoCheck(): void {
    this.#formState.check();
  }

  registerOnChange(onChange: (value: IgntSelectValue<T>) => void): void {
    this.#onChange = onChange;
  }

  registerOnTouched(onTouched: () => void): void {
    this.#onTouched = onTouched;
  }

  setDisabledState(isDisabled: boolean): void {
    this.#isFormDisabled.set(isDisabled);
  }

  writeValue(value: IgntSelectValue<T> | undefined): void {
    this.#value.set(value ?? null);
  }

  protected onBlur(event: FocusEvent): void {
    if (this.#overlay.contains(event.relatedTarget)) {
      return;
    }
    this.#leave();
  }

  protected onClear(): void {
    this.#setValue(this.multiple() ? [] : null);
    if (this.multiple()) {
      this.#announceCount([]);
    }
    this.focus();
  }

  protected onFocus(): void {
    this.#isFocused.set(true);
  }

  protected onFocusReturned(isClosing: boolean): void {
    this.focus();
    if (isClosing) {
      this.#close();
    }
  }

  protected onKeydown(event: KeyboardEvent): void {
    this.#isKeyboardNavigation.set(true);
    if (this.#isOpen()) {
      this.#keyboard.handleOpen(event);
    } else {
      this.#keyboard.handleClosed(event);
    }
  }

  /**
   * A button fires a click when Space is released, which would toggle the panel through the form field a second
   * time: Space is handled on keydown only.
   */
  protected onKeyup(event: KeyboardEvent): void {
    if (event.key === IgntSelectKeyboard.space) {
      event.preventDefault();
    }
  }

  protected onPanelCleared(): void {
    this.#setMultipleValues([]);
  }

  protected onPanelFocusin(): void {
    this.#isFocused.set(true);
  }

  protected onPanelFocusout(event: FocusEvent): void {
    if (this.#overlay.contains(event.relatedTarget) || event.relatedTarget === this.field().nativeElement) {
      return;
    }
    this.#leave();
  }

  protected onPicked(option: IgntSelectOption<T>): void {
    if (this.multiple()) {
      this.#toggleOption(option);
    } else {
      this.#choose(option);
    }
  }

  protected onScrolledToEnd(): void {
    if (this.#remote.takeScrolledToEnd()) {
      this.scrolledToEnd.emit();
    }
  }

  protected onSearchTextChanged(text: string): void {
    this.#search.setText(text);
    if (this.hasServerSideSearch()) {
      this.#remote.searchOnPause(text, (pausedText: string) => {
        this.searchChanged.emit(pausedText);
        this.#search.setTextEmitted();
      });
      return;
    }
    this.searchChanged.emit(text);
    this.#remote.announcement.set(this.#search.resultsAnnouncement());
  }

  protected onSelectAllPicked(): void {
    if (this.#enabledValues().length > 0) {
      this.#setMultipleValues(igntSelectAllValues(this.#multipleValues(), this.#enabledValues()));
    }
  }

  #announceCount(values: readonly T[]): void {
    this.#remote.announcement.set(igntSelectCountAnnouncement(this.#translations(), values.length, this.maxSelections()));
  }

  #choose(option: IgntSelectOption<T>): void {
    if (option.disabled === true) {
      return;
    }
    if (!Object.is(option.value, this.#value())) {
      this.#setValue(option.value);
    }
    // The focus moves first: removing a focused search box fires a focusout that would read as leaving the select.
    this.focus();
    this.#close();
  }

  #close(): void {
    this.#isOpen.set(false); // bugbot-ignore: closing clears the search without emitting searchChanged, as the spec pins (B2BP-587 ADR-6); the consumer resets a remote search on closed
    this.#detachPanel();
  }

  #detachPanel(isReported = true): void {
    // Every way the panel closes ends here, a select disabled or made read-only while open included.
    this.#remote.cancelSearch();
    if (this.#overlay.detach() && isReported) {
      this.closed.emit();
    }
  }

  #leave(): void {
    this.#isFocused.set(false);
    this.#close();
    this.#onTouched();
  }

  #open(): void {
    if (this.#overlay.isAttached() || this.isDisabled() || this.isReadonly()) {
      return;
    }
    this.fieldTooltip()?.close();
    this.#overlay.attach(this.panelTemplate());
    this.#isOpen.set(true);
    this.opened.emit();
  }

  #setMultipleValues(values: readonly T[]): void {
    this.#setValue(values);
    this.#announceCount(values);
  }

  #setValue(value: IgntSelectValue<T>): void {
    this.#value.set(value);
    this.value.set(value);
    this.#isDirty.set(true);
    this.#onChange(value);
  }

  #toggle(): void {
    this.#isKeyboardNavigation.set(false);
    if (this.#isOpen()) {
      this.focus();
      this.#close();
      return;
    }
    this.#open();
    this.panel()?.activateInitial();
  }

  #toggleOption(option: IgntSelectOption<T>): void {
    if (option.disabled !== true) {
      this.#setMultipleValues(igntSelectToggleValue(this.#multipleValues(), option.value));
    }
  }
}
