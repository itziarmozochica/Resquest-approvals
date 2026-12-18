import {
  afterRenderEffect,
  booleanAttribute,
  computed,
  DestroyRef,
  Directive,
  ElementRef,
  HostAttributeToken,
  inject,
  input,
  Renderer2,
  signal,
  type DoCheck,
  type Signal,
  type TemplateRef,
} from '@angular/core';

import { IgntUUIDDirective } from '../../core/directives/uuid.directive';
import { IgntFormControlState } from '../form-control-state/form-control-state';
import {
  IGNT_FORM_FIELD_CONTROL,
  type IgntFormFieldControl,
  type IgntFormFieldControlError,
} from '../form-field/models/form-field-control.model';
import { igntValueLength } from './input.util';

/**
 * Lets users enter a short text on one line, such as a name, an email or a search.
 *
 * ### When to use
 * - The single-line input inside a [Form field](?path=/docs/components-form-field--docs): `type` text, email,
 *   tel, url, password or search
 * - Clear, show password, loading or an action at the end of the box, composed in the field's trailing content: a
 *   loading value takes a [Spinner](?path=/docs/components-spinner--docs) there plus `inputLoading`
 * - A `<textarea>` together with `igntTextarea`, which sizes it: see [Textarea](?path=/docs/components-textarea--docs)
 *
 * ### When NOT to use
 * - An input outside a form field: the directive styles the input for the field box only
 * - A number → use [Input Number](?path=/docs/components-input-number--docs)
 * - A date → [Input Date](?path=/docs/components-input-date--docs) instead: `type="date"` with `igntInputDate`
 *   next to this directive
 * - A time on its own → [Input Time](?path=/docs/components-input-time--docs) instead: `type="time"` with
 *   `igntInputTime` next to this directive
 * - Plain text over several lines → [Textarea](?path=/docs/components-textarea--docs) instead
 * - Formatted long text → [Rich Text Editor](?path=/docs/components-rich-text-editor--docs) instead
 *
 * The input stays native, so autofill, password managers and input modes keep working. It works with Signal Forms
 * `[formField]`, reactive forms, `ngModel` or no form at all.
 *
 * The browser's own clear button on `type="search"` and reveal button on `type="password"` are hidden, so a clear or
 * show password button in the trailing content is the only one.
 *
 * With reactive forms the required marker comes from `Validators.required`. A required rule built another way, such
 * as `Validators.compose()` or a custom validator, shows no marker: add the native `required` attribute to the input.
 *
 * ### Related
 * **Alternatives**
 * - [Rich Text Editor](?path=/docs/components-rich-text-editor--docs): rich text with a toolbar instead of plain text
 * - [Textarea](?path=/docs/components-textarea--docs): plain text over several lines
 *
 * **Composes**
 * - [Form field](?path=/docs/components-form-field--docs): the shell that renders its label, box and messages
 */
@Directive({
  host: {
    '(animationstart)': 'onAnimationStart($event)',
    '(blur)': 'onBlur()',
    '(focus)': 'onFocus()',
    '(input)': 'onInput()',
    '[attr.aria-busy]': 'ariaBusy()',
    '[id]': 'id()',
    class: 'ignt-input',
  },
  hostDirectives: [IgntUUIDDirective],
  providers: [{ provide: IGNT_FORM_FIELD_CONTROL, useExisting: IgntInputDirective }],
  selector: 'input[igntInput], textarea[igntInput]',
  standalone: true,
})
export class IgntInputDirective implements IgntFormFieldControl, DoCheck {
  static readonly autofillEndAnimation = 'ignt-input-autofill-end';
  static readonly autofillStartAnimation = 'ignt-input-autofill-start';
  static readonly ariaDescribedBy = 'aria-describedby';
  /**
   * Name of the attribute that `setErrorState` sets to `true` on the input, and removes when the error state ends.
   * A constant, not an input.
   */
  static readonly ariaInvalid = 'aria-invalid';
  /**
   * Name of the attribute that `setRequiredState` sets to `true` on the input, and removes when the input is not
   * required. A constant, not an input.
   */
  static readonly ariaRequired = 'aria-required';
  static readonly observedAttributes: readonly string[] = ['disabled', 'readonly', 'required'];
  static readonly textareaLocalName = 'textarea';

  readonly #element: HTMLInputElement | HTMLTextAreaElement =
    inject<ElementRef<HTMLInputElement | HTMLTextAreaElement>>(ElementRef).nativeElement;
  readonly #generatedId = `ignt-input-${inject(IgntUUIDDirective).uuid}`;
  readonly #renderer = inject(Renderer2);
  readonly #descriptionSource = signal<Signal<string | null> | null>(null);
  readonly #fieldDescribedByIds = signal<readonly string[]>([]);
  readonly #isAutofilled = signal(false);
  readonly #isFocused = signal(false);
  readonly #isNativeBadInput = signal(false);
  readonly #isNativeDirty = signal(false);
  readonly #isNativeDisabled = signal(this.#element.disabled);
  readonly #isNativeReadonly = signal(this.#element.readOnly);
  readonly #isNativeRequired = signal(this.#element.required);
  readonly #fieldLabelIdSource = signal<Signal<string> | null>(null);
  readonly #nativeValue = signal(this.#element.value);
  readonly #panelOpenSource = signal<Signal<boolean> | null>(null);
  readonly #trailingSource = signal<Signal<TemplateRef<unknown> | null> | null>(null);
  readonly #formState = new IgntFormControlState(
    {
      dirty: this.#isNativeDirty.asReadonly(),
      disabled: this.#isNativeDisabled.asReadonly(),
      readonly: this.#isNativeReadonly.asReadonly(),
      required: this.#isNativeRequired.asReadonly(),
      value: this.#nativeValue.asReadonly(),
    },
    () => {
      this.#nativeValue.set(this.#element.value);
    },
  );
  #containerClickHandler: ((event: MouseEvent) => void) | null = null;

  /**
   * Ids of elements outside the field that also describe the input, before the field's hint, message and counter.
   * Defaults to the static `aria-describedby` attribute; bind ids that change here, not to the attribute.
   */
  readonly ariaDescribedBy = input<string | null>(inject(new HostAttributeToken(IgntInputDirective.ariaDescribedBy), { optional: true }));

  /**
   * Id of the input, used by the field's `<label for>`. A generated one when not set.
   */
  readonly id = input(this.#generatedId, {
    transform: (value: string | null | undefined): string =>
      value === null || value === undefined || value === '' ? this.#generatedId : value,
  });

  /**
   * Marks the input as busy for assistive technology while its value loads, such as a translation on its way. Pair it
   * with an Ignite Spinner in the field's trailing content: the Spinner shows and announces the loading, this only
   * marks the input.
   */
  readonly inputLoading = input(false, { transform: booleanAttribute });

  readonly autofilled: Signal<boolean> = this.#isAutofilled.asReadonly();

  readonly dirty: Signal<boolean> = this.#formState.dirty;

  readonly disabled: Signal<boolean> = this.#formState.disabled;

  readonly errors: Signal<readonly IgntFormFieldControlError[]> = this.#formState.errors;

  readonly focused: Signal<boolean> = this.#isFocused.asReadonly();

  readonly fieldLabelId: Signal<string | null> = computed(() => this.#fieldLabelIdSource()?.() ?? null);

  readonly multiline: Signal<boolean> = signal(this.#element.localName === IgntInputDirective.textareaLocalName).asReadonly();

  readonly invalid: Signal<boolean> = this.#formState.invalid;

  readonly panelOpen: Signal<boolean> = computed(() => this.#panelOpenSource()?.() ?? false);

  readonly pending: Signal<boolean> = this.#formState.pending;

  readonly readonly: Signal<boolean> = this.#formState.readonly;

  readonly required: Signal<boolean> = this.#formState.required;

  readonly submitted: Signal<boolean> = this.#formState.submitted;

  readonly touched: Signal<boolean> = this.#formState.touched;

  readonly trailing: Signal<TemplateRef<unknown> | null> = computed(() => this.#trailingSource()?.() ?? null);

  /**
   * Current value of the control: the form's value under Signal Forms, the element's value otherwise.
   */
  readonly value: Signal<unknown> = this.#formState.value;

  readonly valueLength: Signal<number> = computed(() => igntValueLength(this.value()));

  readonly empty: Signal<boolean> = computed(() => this.valueLength() === 0 && !this.#isNativeBadInput());

  protected readonly ariaBusy: Signal<'true' | null> = computed(() => (this.inputLoading() ? 'true' : null));

  readonly #describedBy: Signal<string> = computed(() =>
    [this.ariaDescribedBy(), this.#descriptionSource()?.() ?? null, ...this.#fieldDescribedByIds()]
      .filter((id: string | null) => id !== null && id !== '')
      .join(' '),
  );

  constructor() {
    const observer =
      typeof MutationObserver === 'undefined'
        ? null
        : new MutationObserver(() => {
            this.#syncNativeAttributes();
          });
    observer?.observe(this.#element, { attributeFilter: [...IgntInputDirective.observedAttributes], attributes: true });
    inject(DestroyRef).onDestroy(() => {
      observer?.disconnect();
    });
    afterRenderEffect(() => {
      this.#setAttribute(IgntInputDirective.ariaDescribedBy, this.#describedBy());
    });
  }

  focus(): void {
    this.#element.focus();
  }

  ngDoCheck(): void {
    this.#syncNativeValue();
    this.#formState.check();
  }

  /**
   * Hands a click in the field's box to the handler a directive on the same input registered, if any.
   */
  onContainerClick(event: MouseEvent): void {
    this.#containerClickHandler?.(event);
  }

  /**
   * Lets a directive on the same input describe it with an element of its own, such as the New tag of
   * `igntInputSearch`, through the id of that element. One source at a time; a later call replaces it.
   */
  registerDescription(elementId: Signal<string | null>): void {
    this.#descriptionSource.set(elementId);
  }

  /**
   * Lets a directive on the same input give an id to the field's `<label>`, so a panel it opens, such as the list of
   * `igntInputSearch`, can be named by the label. One source at a time; a later call replaces it.
   */
  registerFieldLabelId(labelId: Signal<string>): void {
    this.#fieldLabelIdSource.set(labelId);
  }

  /**
   * Lets a directive on the same input act on a click in the field's box, such as `igntInputTime` opening its panel.
   * One handler at a time; a later call replaces it.
   */
  registerOnContainerClick(handler: (event: MouseEvent) => void): void {
    this.#containerClickHandler = handler;
  }

  /**
   * Lets a directive on the same input report the panel it opens, such as the calendar of `igntInputDate`, so the field
   * keeps its selected border while the panel is open. One source at a time; a later call replaces it.
   */
  registerPanelOpen(isOpen: Signal<boolean>): void {
    this.#panelOpenSource.set(isOpen);
  }

  /**
   * Lets a directive on the same input place content at the end of the field's box, such as the clear button of
   * `igntInputSearch`. One source at a time; a later call replaces it.
   */
  registerTrailing(content: Signal<TemplateRef<unknown> | null>): void {
    this.#trailingSource.set(content);
  }

  setDescribedByIds(ids: readonly string[]): void {
    this.#fieldDescribedByIds.set(ids);
  }

  setErrorState(hasErrorState: boolean): void {
    this.#setAttribute(IgntInputDirective.ariaInvalid, hasErrorState ? 'true' : '');
  }

  setRequiredState(isRequired: boolean): void {
    this.#setAttribute(IgntInputDirective.ariaRequired, isRequired ? 'true' : '');
  }

  /**
   * The form field styles start an animation when the browser autofills the input and another when it clears it,
   * because autofill can fill the input without an `input` event. Component styles scope the animation names, so the
   * match is on the end of the name.
   */
  protected onAnimationStart(event: AnimationEvent): void {
    if (event.animationName.endsWith(IgntInputDirective.autofillStartAnimation)) {
      this.#isAutofilled.set(true);
    } else if (event.animationName.endsWith(IgntInputDirective.autofillEndAnimation)) {
      this.#isAutofilled.set(false);
    }
  }

  protected onBlur(): void {
    this.#isFocused.set(false);
    this.#syncNativeValue();
  }

  protected onFocus(): void {
    this.#isFocused.set(true);
  }

  protected onInput(): void {
    this.#isNativeDirty.set(true);
    this.#syncNativeValue();
  }

  #setAttribute(name: string, value: string): void {
    if (value === '') {
      this.#renderer.removeAttribute(this.#element, name);
    } else {
      this.#renderer.setAttribute(this.#element, name, value);
    }
  }

  #syncNativeAttributes(): void {
    this.#isNativeDisabled.set(this.#element.disabled);
    this.#isNativeReadonly.set(this.#element.readOnly);
    this.#isNativeRequired.set(this.#element.required);
  }

  #syncNativeValue(): void {
    this.#nativeValue.set(this.#element.value);
    this.#isNativeBadInput.set(this.#element.validity.badInput);
  }
}
