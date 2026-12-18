import { Overlay, type ConnectedPosition, type OverlayRef } from '@angular/cdk/overlay';
import { ComponentPortal } from '@angular/cdk/portal';
import { DOCUMENT } from '@angular/common';
import {
  afterNextRender,
  computed,
  DestroyRef,
  Directive,
  effect,
  ElementRef,
  inject,
  Injector,
  input,
  LOCALE_ID,
  signal,
  untracked,
  ViewContainerRef,
  type ComponentRef,
  type DoCheck,
  type Signal,
} from '@angular/core';
import { NG_VALIDATORS, type AbstractControl, type ValidationErrors, type Validator } from '@angular/forms';

import { Subscription } from 'rxjs';

import { I18N_DIRECTION } from '../../core/tokens/i18n-direction.token';
import { IgntFormFieldComponent } from '../form-field/form-field.component';
import { IgntInputDirective } from '../input/input.directive';
import type { IgntTimePickerTranslations } from '../time-picker/models/time-picker-translations';
import type { IgntTimePickerHourCycle, IgntTimePickerStep } from '../time-picker/models/time-picker.model';
import { IgntTimePickerTranslationsDirective } from '../time-picker/time-picker-translations.directive';
import { igntFormatTimeForDisplay, igntIsTimeInRange, igntLocaleHourCycle, igntParseTime } from '../time-picker/utils/time.util';
import { IgntInputTimePanelComponent } from './components/input-time-panel/input-time-panel.component';
import { igntDrawnHourCycle, igntIsCoarsePointer } from './input-time.util';

const panelGap = 4;

const panelPositions: readonly ConnectedPosition[] = [
  { offsetY: panelGap, originX: 'start', originY: 'bottom', overlayX: 'start', overlayY: 'top' },
  { offsetY: -panelGap, originX: 'start', originY: 'top', overlayX: 'start', overlayY: 'bottom' },
];

const anchorEndPositions: readonly ConnectedPosition[] = [
  { offsetY: panelGap, originX: 'end', originY: 'bottom', overlayX: 'end', overlayY: 'top' },
  { offsetY: -panelGap, originX: 'end', originY: 'top', overlayX: 'end', overlayY: 'bottom' },
];

/**
 * Lets users enter a time of day, such as an opening time or the start of a session.
 *
 * ### When to use
 * - A time of day inside a [Form field](?path=/docs/components-form-field--docs), with the
 *   field's `leadingIcon` set to the light clock
 *
 * ### When NOT to use
 * - A duration, or a date and a time together
 * - A time picked inside another panel → [Time picker](?path=/docs/components-time-picker--docs) instead
 *
 * People type the time, or pick the hour and the minutes from a list.
 *
 * ### Accessibility
 * The input has `aria-haspopup="dialog"` and `aria-expanded`, and `aria-controls` pointing at the panel while it is
 * open. Alt + Arrow Down opens the panel and moves the focus to the picked hour, or else the first available one.
 * Escape closes it, and the focus goes back to the input.
 *
 * ### Related
 * **Alternatives**
 * - [Time picker](?path=/docs/components-time-picker--docs): the panel on its own, with no input
 *
 * **Composes**
 * - [Time picker](?path=/docs/components-time-picker--docs): the panel of hours and minutes it opens
 */
@Directive({
  host: {
    '(blur)': 'onBlur($event)',
    '(click)': 'onClick()',
    '(input)': 'onInput()',
    '(keydown)': 'onKeydown($event)',
    '[attr.aria-controls]': 'ariaControls()',
    '[attr.aria-expanded]': 'isOpen()',
    '[attr.max]': 'nativeMax()',
    '[attr.min]': 'nativeMin()',
    '[attr.step]': 'nativeStep()',
    '[class.ignt-input-time--empty]': 'isEmpty()',
    'aria-haspopup': 'dialog',
    class: 'ignt-input-time',
  },
  hostDirectives: [IgntTimePickerTranslationsDirective],
  providers: [{ multi: true, provide: NG_VALIDATORS, useExisting: IgntInputTimeDirective }],
  selector: 'input[igntInputTime]',
  standalone: true,
})
export class IgntInputTimeDirective implements DoCheck, Validator {
  static readonly arrowDown = 'ArrowDown';
  static readonly escape = 'Escape';
  static readonly errorTimeIncomplete = 'igntTimeIncomplete';
  static readonly errorTimeMax = 'igntTimeMax';
  static readonly errorTimeMin = 'igntTimeMin';
  static readonly errorTimeRange = 'igntTimeRange';
  static readonly secondsPerMinute = 60;

  readonly #document = inject(DOCUMENT);
  readonly #element: HTMLInputElement = inject<ElementRef<HTMLInputElement>>(ElementRef).nativeElement;
  readonly #i18nDirection = inject(I18N_DIRECTION);
  readonly #injector = inject(Injector);
  readonly #locale: string = this.#document.defaultView?.navigator.language ?? inject(LOCALE_ID);
  readonly #overlay = inject(Overlay);
  readonly #translations = inject(IgntTimePickerTranslationsDirective).translations;
  readonly #viewContainerRef = inject(ViewContainerRef);
  readonly #hourCycle = signal<IgntTimePickerHourCycle>(igntLocaleHourCycle(this.#locale));
  readonly #isOpen = signal(false);
  #inputDirective: IgntInputDirective | null = null;
  #hasValidatedLimits = false;
  #isValidatedBadInput = false;
  #onValidatorChange: () => void = () => undefined;
  #overlayRef: OverlayRef | null = null;
  #panelRef: ComponentRef<IgntInputTimePanelComponent> | null = null;
  #subscriptions = new Subscription();

  readonly #panelId: Signal<string> = computed(() => `${this.#input().id()}-panel`);

  /**
   * Element the panel opens under, lined up with its end edge, such as the time part at the end of a field that holds
   * more than a time. Without it, the panel opens under the field's box, lined up with its start edge.
   */
  readonly inputTimeAnchor = input<HTMLElement | undefined>(undefined);

  /**
   * Last time the field accepts, included: `'23:00'`. A maximum before the minimum makes a range across midnight
   * (`'22:00'` to `'02:00'`).
   */
  readonly inputTimeMax = input<string | undefined>(undefined);

  /**
   * First time the field accepts, included: `'08:00'`.
   */
  readonly inputTimeMin = input<string | undefined>(undefined);

  /**
   * Whether the panel is open.
   */
  readonly isOpen: Signal<boolean> = this.#isOpen.asReadonly();

  /**
   * Minutes between two times the panel offers: 1, 2, 3, 4, 5, 6, 10, 12, 15, 20, 30 or 60. A typed time off the step
   * stays valid.
   */
  readonly inputTimeStep = input<IgntTimePickerStep>(15);

  protected readonly ariaControls: Signal<string | null> = computed(() => (this.#isOpen() ? this.#panelId() : null));

  protected readonly isEmpty: Signal<boolean> = computed(() => this.#input().empty());

  protected readonly nativeMax: Signal<string | null> = computed(() => this.inputTimeMax() ?? null);

  protected readonly nativeMin: Signal<string | null> = computed(() => this.inputTimeMin() ?? null);

  protected readonly nativeStep: Signal<number> = computed(() => this.inputTimeStep() * IgntInputTimeDirective.secondsPerMinute);

  constructor() {
    afterNextRender(() => {
      this.#input().registerOnContainerClick((event: MouseEvent) => {
        if (event.target !== this.#element) {
          this.#open();
        }
      });
      this.#input().registerPanelOpen(this.isOpen);
      this.#hourCycle.set(igntDrawnHourCycle(this.#element, this.#locale));
    });
    effect(() => {
      this.inputTimeMin();
      this.inputTimeMax();
      this.#translations();
      if (!this.#hasValidatedLimits) {
        this.#hasValidatedLimits = true;
        return;
      }
      untracked(() => {
        this.#onValidatorChange();
      });
    });
    inject(DestroyRef).onDestroy(() => {
      this.#close();
    });
  }

  ngDoCheck(): void {
    if (this.#panelRef !== null && (this.#element.disabled || this.#element.readOnly)) {
      this.#close();
    }
  }

  registerOnValidatorChange(onValidatorChange: () => void): void {
    this.#onValidatorChange = onValidatorChange;
  }

  validate(control: AbstractControl): ValidationErrors | null {
    const value: unknown = control.value;
    const translations: IgntTimePickerTranslations = this.#translations();
    if (typeof value !== 'string' || value === '') {
      this.#isValidatedBadInput = this.#element.validity.badInput;
      return this.#isValidatedBadInput ? { [IgntInputTimeDirective.errorTimeIncomplete]: translations.errorTimeIncomplete } : null;
    }
    this.#isValidatedBadInput = false;
    const min: string | undefined = this.inputTimeMin();
    const max: string | undefined = this.inputTimeMax();
    if (igntParseTime(value) === null || igntIsTimeInRange(value, min, max)) {
      return null;
    }
    if (min !== undefined && max !== undefined) {
      return { [IgntInputTimeDirective.errorTimeRange]: translations.errorTimeRange(this.#display(min), this.#display(max)) };
    }
    if (min !== undefined) {
      return { [IgntInputTimeDirective.errorTimeMin]: translations.errorTimeMin(this.#display(min)) };
    }
    return { [IgntInputTimeDirective.errorTimeMax]: translations.errorTimeMax(this.#display(max ?? '')) };
  }

  protected onBlur(event: FocusEvent): void {
    if (this.#element.validity.badInput !== this.#isValidatedBadInput) {
      this.#onValidatorChange();
    }
    if (!this.#isInsidePanel(event.relatedTarget)) {
      this.#close();
    }
  }

  protected onClick(): void {
    this.#open();
  }

  protected onInput(): void {
    this.#panelRef?.setInput('value', this.#currentValue());
  }

  protected onKeydown(event: KeyboardEvent): void {
    if (event.altKey && event.key === IgntInputTimeDirective.arrowDown) {
      event.preventDefault();
      this.#open();
      this.#panelRef?.changeDetectorRef.detectChanges();
      this.#panelRef?.instance.focus();
      return;
    }
    if (event.key === IgntInputTimeDirective.escape && this.#isOpen()) {
      event.preventDefault();
      event.stopPropagation();
      this.#close();
    }
  }

  #close(): void {
    this.#subscriptions.unsubscribe();
    this.#subscriptions = new Subscription();
    this.#overlayRef?.dispose();
    this.#overlayRef = null;
    this.#panelRef = null;
    this.#isOpen.set(false);
  }

  #currentValue(): string | null {
    return this.#element.value === '' ? null : this.#element.value;
  }

  #display(value: string): string {
    return igntFormatTimeForDisplay(value, this.#hourCycle(), this.#locale);
  }

  #input(): IgntInputDirective {
    this.#inputDirective ??= this.#injector.get(IgntInputDirective, undefined, { self: true });
    return this.#inputDirective;
  }

  #isInsidePanel(target: EventTarget | null): boolean {
    return target instanceof Node && this.#overlayRef !== null && this.#overlayRef.overlayElement.contains(target);
  }

  #open(): void {
    if (this.#overlayRef !== null || this.#input().disabled() || this.#input().readonly()) {
      return;
    }
    if (igntIsCoarsePointer(this.#document.defaultView)) {
      this.#openNativePicker();
      return;
    }
    const anchorElement: HTMLElement | undefined = this.inputTimeAnchor();
    const anchor: HTMLElement = anchorElement ?? this.#element.closest<HTMLElement>(IgntFormFieldComponent.boxSelector) ?? this.#element;
    const positions: readonly ConnectedPosition[] = anchorElement === undefined ? panelPositions : anchorEndPositions;
    const overlayRef: OverlayRef = this.#overlay.create({
      direction: this.#i18nDirection(),
      positionStrategy: this.#overlay
        .position()
        .flexibleConnectedTo(anchor)
        .withPositions([...positions])
        .withPush(false),
      scrollStrategy: this.#overlay.scrollStrategies.reposition(),
    });
    this.#overlayRef = overlayRef;
    const panelRef: ComponentRef<IgntInputTimePanelComponent> = overlayRef.attach(
      new ComponentPortal(IgntInputTimePanelComponent, this.#viewContainerRef),
    );
    this.#panelRef = panelRef;
    panelRef.setInput('hourCycle', this.#hourCycle());
    panelRef.setInput('max', this.inputTimeMax() ?? null);
    panelRef.setInput('min', this.inputTimeMin() ?? null);
    panelRef.setInput('panelId', this.#panelId());
    panelRef.setInput('step', this.inputTimeStep());
    panelRef.setInput('value', this.#currentValue());
    this.#subscriptions.add(
      panelRef.instance.picked.subscribe((value: string) => {
        this.#write(value);
      }),
    );
    this.#subscriptions.add(
      overlayRef.keydownEvents().subscribe((event: KeyboardEvent) => {
        if (event.key !== IgntInputTimeDirective.escape) {
          return;
        }
        event.preventDefault();
        this.#close();
        this.#element.focus();
      }),
    );
    this.#subscriptions.add(
      overlayRef.outsidePointerEvents().subscribe((event: MouseEvent) => {
        if (event.target instanceof Node && anchor.contains(event.target)) {
          return;
        }
        this.#close();
      }),
    );
    // Safari and Firefox on macOS do not focus a button on press, and nothing focuses the panel's padding or headings,
    // so the input's blur would carry no panel target and close the panel before the click lands.
    overlayRef.overlayElement.addEventListener('mousedown', (event: MouseEvent) => {
      event.preventDefault();
    });
    overlayRef.overlayElement.addEventListener('focusout', (event: FocusEvent) => {
      if (event.relatedTarget !== this.#element && !this.#isInsidePanel(event.relatedTarget)) {
        this.#close();
      }
    });
    this.#isOpen.set(true);
  }

  #openNativePicker(): void {
    try {
      this.#element.showPicker();
    } catch {
      this.#element.focus();
    }
  }

  #write(value: string): void {
    this.#element.value = value;
    this.#element.dispatchEvent(new Event('input', { bubbles: true }));
    this.#element.dispatchEvent(new Event('change', { bubbles: true }));
  }
}
