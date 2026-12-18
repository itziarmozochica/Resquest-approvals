import { LiveAnnouncer } from '@angular/cdk/a11y';
import {
  afterRenderEffect,
  ApplicationRef,
  booleanAttribute,
  computed,
  createComponent,
  DestroyRef,
  Directive,
  effect,
  ElementRef,
  EnvironmentInjector,
  inject,
  Injector,
  input,
  inputBinding,
  output,
  outputBinding,
  signal,
  untracked,
  type ComponentRef,
  type Signal,
} from '@angular/core';

import { IgntInputDirective } from '../input/input.directive';
import { IgntSelectPanelComponent } from '../select/components/select-panel/select-panel.component';
import type { IgntSelectStatusRow } from '../select/models/select-row.model';
import type { IgntSelectTranslations } from '../select/models/select-translations';
import type { IgntSelectOption, IgntSelectOptions } from '../select/models/select.model';
import { IgntSelectOverlay } from '../select/select-overlay';
import { IgntSelectScrollEnd } from '../select/select-scroll-end';
import { IgntSelectSearchPause } from '../select/select-search-pause';
import { IgntSelectTranslationsDirective } from '../select/select-translations.directive';
import { igntSelectIsComposing } from '../select/utils/select-keyboard.util';
import { igntSelectFlatOptions, igntSelectHasValue } from '../select/utils/select.util';
import { IgntInputSearchTrailingComponent } from './components/input-search-trailing/input-search-trailing.component';
import type { IgntInputSearchStatus } from './models/input-search.model';
import { igntInputSearchHasLabel, igntInputSearchTagOptions } from './utils/input-search.util';

/**
 * Suggests options under a text field while the user types, such as cities or venues. The text stays free: the user can
 * leave a text that is not in the list, or create an option from it.
 *
 * ### When to use
 * - A text field inside a [Form field](?path=/docs/components-form-field--docs) where suggestions help, but any text is
 *   valid
 * - A value the user picks from a list or creates, such as a venue or a channel
 * - A search that lists its results under the field and opens the one the user picks, also when they come from a server
 *   with `inputSearchServerSide`
 *
 * ### When NOT to use
 * - The value must be one of the options → [Select](?path=/docs/components-select--docs) instead
 * - A search with no suggestions → [Input Text](?path=/docs/components-input-text--docs) with `type="search"` instead
 * - Filtering the rows of a table → the search of the [Table](?path=/docs/components-table--docs) (`searchConfig`) instead
 *
 * ### Accessibility
 * The input is a `combobox` with `aria-autocomplete="list"` and `aria-expanded`. While the list is open,
 * `aria-controls` points at it and `aria-activedescendant` at the active option. The focus never leaves the input:
 * Arrow Down and Arrow Up move the active option, Enter picks it and Escape closes the list. With no active option,
 * Enter keeps what it does in the form. The list is a `listbox` named by the label of the field. The number of
 * results and the loading, error and empty rows are announced, and so is the option the user creates. The create row is
 * the last option of the list, and the New tag describes the input. The clear button comes after the input in the Tab
 * order and returns the focus to the input.
 *
 * ### Related
 * **Alternatives**
 * - [Select](?path=/docs/components-select--docs): the value is always one of the options
 * - [Input Text](?path=/docs/components-input-text--docs): the same field with no suggestions
 * - [Table](?path=/docs/components-table--docs): its own search filters the rows
 *
 * **Composes**
 * - [Form field](?path=/docs/components-form-field--docs): the label, the box and the messages around the input
 * - [Icon Button](?path=/docs/components-icon-button--docs): the clear button
 */
@Directive({
  host: {
    '(blur)': 'onBlur()',
    '(focus)': 'onFocus()',
    '(input)': 'onInput()',
    '(keydown)': 'onKeydown($event)',
    '[attr.aria-activedescendant]': 'ariaActiveDescendant()',
    '[attr.aria-controls]': 'ariaControls()',
    '[attr.aria-expanded]': 'isOpen()',
    'aria-autocomplete': 'list',
    autocomplete: 'off',
    class: 'ignt-input-search',
    role: 'combobox',
  },
  hostDirectives: [IgntSelectTranslationsDirective],
  selector: 'input[igntInputSearch]',
  standalone: true,
})
export class IgntInputSearchDirective<T> {
  readonly #element: HTMLInputElement = inject<ElementRef<HTMLInputElement>>(ElementRef).nativeElement;
  readonly #input = inject(IgntInputDirective, { self: true });
  readonly #liveAnnouncer = inject(LiveAnnouncer);
  readonly #translations: Signal<IgntSelectTranslations> = inject(IgntSelectTranslationsDirective).translations;
  readonly #isCreateRequested = signal(false);
  readonly #isDismissed = signal(false);
  readonly #isKeyboardNavigation = signal(false);
  readonly #panelRef = signal<ComponentRef<IgntSelectPanelComponent<T>> | null>(null);
  readonly #searchPause = new IgntSelectSearchPause();
  readonly #overlay = new IgntSelectOverlay({
    keydown: (): void => undefined,
    outsidePointer: (): void => {
      this.#isDismissed.set(true);
    },
  });

  /**
   * Options and groups of options to suggest for the current text, in order. The list shows while the input has the
   * focus and there is at least one, or an `inputSearchStatus`, so an empty list with no status hides it. The part of
   * each label that matches the text shows in strong weight.
   */
  readonly inputSearchOptions = input.required<IgntSelectOptions<T>>();

  /**
   * Whether the user can create an option from the text: a row under the options offers it while no option has that text
   * as its label. It waits while the options load or could not load.
   */
  readonly inputSearchCreatable = input(false, { transform: booleanAttribute });

  /**
   * Values of the options the user has created and not saved yet. They show a New tag in the list, and the field shows it
   * too while it holds one of them.
   */
  readonly inputSearchNewValues = input<readonly T[]>([]);

  /**
   * Value of the option the field holds, which the list shows as selected, or `null` when the text is not one of the
   * options.
   */
  readonly inputSearchSelectedValue = input<T | null>(null);

  /**
   * Waits for the typing to pause before it emits `inputSearchChanged`, so the screen searches on the server once and not
   * on every key. Meanwhile the create row and the `empty` row do not show and the number of results is not announced,
   * because they still belong to the previous text. Set `inputSearchStatus` to `loading` while the matches load.
   */
  readonly inputSearchServerSide = input(false, { transform: booleanAttribute });

  /**
   * Row under the options while they load (`loading`), when they could not load (`error`) or when none matches the text
   * (`empty`), or `null` for none. The row shows the list even with no options.
   */
  readonly inputSearchStatus = input<IgntInputSearchStatus | null>(null);

  /**
   * Text of the `inputSearchStatus` row, such as "No venues match your search". The text of `IGNT_SELECT_TRANSLATIONS`
   * when not set.
   */
  readonly inputSearchStatusMessage = input('');

  /**
   * Emits the text of the input every time the user changes it. With `inputSearchServerSide`, it emits once the typing
   * pauses, or at once when the clear button empties the field. A pick drops a search that still waits. Leaving the field
   * or closing the list does not, because the text stays.
   */
  readonly inputSearchChanged = output<string>();

  /**
   * Emits the text to create an option from, when the user chooses the create row. Nothing is created on its own: add
   * the option and select it, or open a form first.
   */
  readonly inputSearchCreateRequested = output<string>();

  /**
   * Emits the option the user picks, with a click or with Enter. The text of the input does not change on its own: write
   * it, or do what the option means.
   */
  readonly inputSearchPicked = output<IgntSelectOption<T>>();

  /**
   * Emits when the list is scrolled to its last rows, once for each `inputSearchOptions` list and never while a search
   * waits or `inputSearchStatus` is `loading`, so the screen loads the next page. After a page fails to load, give a new
   * array, a copy of the same options will do, so the next scroll to the end asks again.
   */
  readonly inputSearchScrolledToEnd = output();

  readonly #isSearching: Signal<boolean> = computed(() => this.#searchPause.isPending() || this.inputSearchStatus() === 'loading');

  readonly #scrollEnd = new IgntSelectScrollEnd<T>(this.inputSearchOptions, this.#isSearching);

  readonly #status: Signal<IgntInputSearchStatus | null> = computed(() => {
    const status: IgntInputSearchStatus | null = this.inputSearchStatus();
    return status === 'empty' && this.#searchPause.isPending() ? null : status;
  });

  readonly #clearLabel: Signal<string> = computed(() => this.#translations().clear);

  readonly #isClearShown: Signal<boolean> = computed(() => !this.#input.empty() && !this.#input.disabled() && !this.#input.readonly());

  readonly #optionCount: Signal<number> = computed(() => igntSelectFlatOptions(this.inputSearchOptions()).length);

  readonly #text: Signal<string> = computed(() => {
    const value: unknown = this.#input.value();
    return typeof value === 'string' ? value.trim() : '';
  });

  readonly #isCreateShown: Signal<boolean> = computed(() => {
    const status: IgntInputSearchStatus | null = this.#status();
    return (
      this.inputSearchCreatable() &&
      !this.#searchPause.isPending() &&
      this.#text() !== '' &&
      this.inputSearchSelectedValue() === null &&
      (status === null || status === 'empty') &&
      !igntInputSearchHasLabel(this.inputSearchOptions(), this.#text())
    );
  });

  readonly #createLabel: Signal<string> = computed(() => (this.#isCreateShown() ? this.#translations().create(this.#text()) : ''));

  readonly #isNewShown: Signal<boolean> = computed(() => {
    const value: T | null = this.inputSearchSelectedValue();
    return value !== null && igntSelectHasValue(this.inputSearchNewValues(), value);
  });

  readonly #newLabel: Signal<string> = computed(() => this.#translations().newOption);

  readonly #listedOptions: Signal<IgntSelectOptions<T>> = computed(() =>
    igntInputSearchTagOptions(this.inputSearchOptions(), this.inputSearchNewValues(), { color: 'brand', label: this.#newLabel() }),
  );

  /**
   * Whether the list of suggestions is open.
   */
  readonly isOpen: Signal<boolean> = computed(
    () =>
      this.#input.focused() &&
      !this.#isDismissed() &&
      !this.#input.disabled() &&
      !this.#input.readonly() &&
      (this.#optionCount() > 0 || this.#status() !== null || this.#isCreateShown()),
  );

  readonly #matchText: Signal<string> = computed(() => (this.inputSearchSelectedValue() === null ? this.#text() : ''));

  readonly #statusRow: Signal<IgntSelectStatusRow | null> = computed(() => {
    const status: IgntInputSearchStatus | null = this.#status();
    if (status === null || this.#isCreateShown()) {
      return null;
    }
    const { loadError, loading, noResults }: IgntSelectTranslations = this.#translations();
    const defaultTexts: Readonly<Record<IgntInputSearchStatus, string>> = { empty: noResults, error: loadError, loading };
    const message: string = this.inputSearchStatusMessage();
    return { isError: status === 'error', isLoading: status === 'loading', text: message === '' ? defaultTexts[status] : message };
  });

  readonly #announcement: Signal<string> = computed(() => {
    const { created, noResults, resultsCount }: IgntSelectTranslations = this.#translations();
    if (this.#isCreateRequested() && this.#isNewShown()) {
      return created(this.#text());
    }
    if (!this.isOpen() || this.#searchPause.isPending()) {
      return '';
    }
    if (this.#statusRow() !== null || this.#text() === '') {
      return this.#statusRow()?.text ?? '';
    }
    return this.#optionCount() === 0 ? noResults : resultsCount(this.#optionCount());
  });

  readonly #labelId: Signal<string> = computed(() => `${this.#input.id()}-label`);

  readonly #newId: Signal<string> = computed(() => `${this.#input.id()}-new`);

  readonly #panelId: Signal<string> = computed(() => `${this.#input.id()}-listbox`);

  readonly #selectedValues: Signal<readonly T[]> = computed(() => {
    const value: T | null = this.inputSearchSelectedValue();
    return value === null ? [] : [value];
  });

  /**
   * Id of the active option while the list is open.
   */
  protected readonly ariaActiveDescendant: Signal<string | null> = computed(() =>
    this.isOpen() ? (this.#panelRef()?.instance.activeOptionId() ?? null) : null,
  );

  /**
   * Id of the list while it is open.
   */
  protected readonly ariaControls: Signal<string | null> = computed(() => (this.isOpen() ? this.#panelId() : null));

  constructor() {
    this.#input.registerOnContainerClick(() => {
      this.#isDismissed.set(false);
    });
    this.#input.registerFieldLabelId(this.#labelId);
    this.#input.registerPanelOpen(this.isOpen);
    this.#input.registerDescription(computed(() => (this.#isNewShown() ? this.#newId() : null)));
    const trailingRef: ComponentRef<IgntInputSearchTrailingComponent> = this.#createTrailing();
    this.#input.registerTrailing(computed(() => trailingRef.instance.content() ?? null));
    afterRenderEffect({
      write: () => {
        const isOpen: boolean = this.isOpen();
        untracked(() => {
          if (isOpen) {
            this.#attachPanel();
          } else {
            this.#detachPanel();
          }
        });
      },
    });
    effect(() => {
      const announcement: string = this.#announcement();
      if (announcement !== '') {
        this.#liveAnnouncer.announce(announcement).catch((): undefined => undefined);
      }
    });
    inject(DestroyRef).onDestroy(() => {
      this.#overlay.detach();
      trailingRef.destroy();
    });
  }

  protected onBlur(): void {
    this.#isKeyboardNavigation.set(false);
  }

  protected onFocus(): void {
    this.#isDismissed.set(false);
  }

  protected onInput(): void {
    this.#isCreateRequested.set(false);
    this.#isDismissed.set(false);
    this.#isKeyboardNavigation.set(false);
    this.#panelRef()?.instance.clearActiveOption();
    this.#panelRef()?.instance.scrollToStart();
    this.#search(this.#element.value);
  }

  protected onKeydown(event: KeyboardEvent): void {
    if (igntSelectIsComposing(event)) {
      return;
    }
    switch (event.key) {
      case IgntSelectPanelComponent.arrowDown:
      case IgntSelectPanelComponent.arrowUp:
        this.#onArrow(event);
        break;
      case IgntSelectPanelComponent.enter:
        if (this.isOpen() && this.#panelRef()?.instance.pickActive() === true) {
          event.preventDefault();
          event.stopPropagation();
        }
        break;
      case IgntSelectPanelComponent.escape:
        if (this.isOpen()) {
          event.preventDefault();
          event.stopPropagation();
          this.#isDismissed.set(true);
        }
        break;
      default:
    }
  }

  #attachPanel(): void {
    const panelRef: ComponentRef<IgntSelectPanelComponent<T>> | null = this.#overlay.attachComponent(IgntSelectPanelComponent<T>, [
      inputBinding('createLabel', this.#createLabel),
      inputBinding('isActiveOptionReplaced', () => false),
      inputBinding('isActiveShown', this.#isKeyboardNavigation),
      inputBinding('labelledBy', this.#labelId),
      inputBinding('matchText', this.#matchText),
      inputBinding('options', this.#listedOptions),
      inputBinding('panelId', this.#panelId),
      inputBinding('status', this.#statusRow),
      inputBinding('values', this.#selectedValues),
      outputBinding('createPicked', () => {
        this.#onCreatePicked();
      }),
      outputBinding('picked', (option: IgntSelectOption<T>) => {
        this.#onPicked(option);
      }),
      outputBinding('scrolledToEnd', () => {
        this.#onScrolledToEnd();
      }),
    ]);
    if (panelRef !== null) {
      this.#panelRef.set(panelRef);
    }
  }

  #clear(): void {
    this.#element.value = '';
    this.#element.dispatchEvent(new Event('input', { bubbles: true }));
    this.#searchPause.flush();
    this.#element.dispatchEvent(new Event('change', { bubbles: true }));
    this.#element.focus();
  }

  #createTrailing(): ComponentRef<IgntInputSearchTrailingComponent> {
    const trailingRef: ComponentRef<IgntInputSearchTrailingComponent> = createComponent(IgntInputSearchTrailingComponent, {
      bindings: [
        inputBinding('clearLabel', this.#clearLabel),
        inputBinding('isClearShown', this.#isClearShown),
        inputBinding('isNewShown', this.#isNewShown),
        inputBinding('newId', this.#newId),
        inputBinding('newLabel', this.#newLabel),
        outputBinding('cleared', () => {
          this.#clear();
        }),
      ],
      elementInjector: inject(Injector),
      environmentInjector: inject(EnvironmentInjector),
    });
    inject(ApplicationRef).attachView(trailingRef.hostView);
    return trailingRef;
  }

  #detachPanel(): void {
    this.#overlay.detach();
    this.#panelRef.set(null);
  }

  #onArrow(event: KeyboardEvent): void {
    if (this.isOpen()) {
      this.#isKeyboardNavigation.set(true);
      this.#panelRef()?.instance.handleKeydown(event);
    } else if (this.#isDismissed() && event.key === IgntSelectPanelComponent.arrowDown) {
      event.preventDefault();
      this.#isDismissed.set(false);
    }
  }

  #onCreatePicked(): void {
    this.#isDismissed.set(true);
    this.#isKeyboardNavigation.set(false);
    this.#isCreateRequested.set(true);
    this.inputSearchCreateRequested.emit(this.#text());
  }

  #onPicked(option: IgntSelectOption<T>): void {
    this.#searchPause.cancel();
    this.#isCreateRequested.set(false);
    this.#isDismissed.set(true);
    this.#isKeyboardNavigation.set(false);
    this.inputSearchPicked.emit(option);
  }

  #onScrolledToEnd(): void {
    if (this.#scrollEnd.take()) {
      this.inputSearchScrolledToEnd.emit();
    }
  }

  #search(text: string): void {
    if (!this.inputSearchServerSide()) {
      this.#searchPause.cancel();
      this.inputSearchChanged.emit(text);
      return;
    }
    this.#searchPause.schedule(text, (pausedText: string) => {
      if (!this.#input.disabled() && !this.#input.readonly()) {
        this.inputSearchChanged.emit(pausedText);
      }
    });
  }
}
