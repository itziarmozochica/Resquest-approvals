import { NgTemplateOutlet } from '@angular/common';
import {
  afterNextRender,
  afterRenderEffect,
  booleanAttribute,
  ChangeDetectionStrategy,
  Component,
  computed,
  contentChild,
  inject,
  input,
  signal,
  type Signal,
  type TemplateRef,
} from '@angular/core';

import { IgntIconComponent } from '@ignite/icon';

import { IgntFormFieldFooterComponent } from './components/footer/form-field-footer.component';
import { IgntFormFieldLabelComponent } from './components/label/form-field-label.component';
import { IgntFormFieldPrefixDirective } from './directives/form-field-prefix.directive';
import { IgntFormFieldSuffixDirective } from './directives/form-field-suffix.directive';
import { IgntFormFieldTranslationsDirective } from './form-field-translations.directive';
import { IGNT_ERROR_STATE_MATCHER } from './models/error-state-matcher.model';
import { IGNT_FORM_FIELD_CONTROL, type IgntFormFieldControl, type IgntFormFieldControlError } from './models/form-field-control.model';
import type { IgntFormFieldTranslations } from './models/form-field-translations';
import type {
  IgntFormFieldFooterSizing,
  IgntFormFieldIcon,
  IgntFormFieldIds,
  IgntFormFieldLabelPosition,
  IgntFormFieldLabelVariant,
  IgntFormFieldSentiment,
  IgntFormFieldSize,
} from './models/form-field.model';
import { igntFormFieldErrorText } from './utils/form-field-error.util';
import { igntFormFieldIds } from './utils/form-field-ids.util';

/**
 * Shell around one form control: the label row, the box with an optional leading icon and trailing content, the
 * message row and the character counter. It reads the projected control through `IGNT_FORM_FIELD_CONTROL`, so the
 * same field works with Signal Forms, reactive forms, `ngModel` or no form at all. Project the control as its
 * content, a control for the end of the label row with the `igntFormFieldLabelAction` attribute, and content for the
 * end of the box with the `igntFormFieldTrailing` attribute. A control can place content of its own at the end of the
 * box through the `trailing` member of `IgntFormFieldControl`; it comes before the projected trailing content. A unit
 * right before or after the value, such as `€`, goes in an element marked with `IgntFormFieldPrefixDirective` or
 * `IgntFormFieldSuffixDirective`: it shows in the secondary colour and describes the control, except while an inside
 * label rests, when it is hidden and left out of the description.
 *
 * ### When to use
 * - A single-line text input with its label, hint and validation message, through the `igntInput` directive
 * - A textarea, through `igntInput` and `igntTextarea`: the box then grows with the text
 * - Any input that needs the required marker, an info tooltip, a warning or a character limit
 *
 * ### When NOT to use
 * - Formatted long text → [Rich Text Editor](?path=/docs/components-rich-text-editor--docs) instead
 * - An on/off choice → [Switch](?path=/docs/components-switch--docs) instead
 *
 * ### Spacing
 * Stack fields in a form with `gap: var(--fv-spacing-xs)`. The row under the box keeps its space with no message, so
 * a larger gap leaves the fields too far apart and no gap puts an error against the label below. Every field in the
 * stack keeps that row: without it, the gap alone separates a box from the next label.
 * Leave `--fv-spacing-xl` (32px) after a control that reserves no row: a standalone Checkbox or Switch, or a field with
 * `footerSizing="dynamic"`. That is the 8px gap plus the missing 24px row. Ignite has no form container yet, so set the
 * gap on the container of each form.
 *
 * ### Accessibility
 * The label is a native `label` bound to the control, and stays available to assistive technology while `showLabel`
 * hides it. The control is described by the hint, the error, the status text, the unit and the character limit that
 * are shown. The error is a `role="alert"` region and the status text a `role="status"` region, so both are announced
 * when they appear. The required asterisk and the visible counter are hidden from assistive technology: `igntInput`
 * sets `aria-required` on the control, and a polite live region announces the characters left once the user stops
 * typing. The info button is named by `infoButtonLabel` of `IGNT_FORM_FIELD_TRANSLATIONS`, "More information" by
 * default.
 *
 * ### Related
 * **Alternatives**
 * - [Rich Text Editor](?path=/docs/components-rich-text-editor--docs): rich text with a toolbar instead of plain text
 * **Composes**
 * - [Tooltip](?path=/docs/components-tooltip--docs): the text of the info button next to the label
 */
@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    '(click)': 'onClick($event)',
    '(mousedown)': 'onMouseDown($event)',
    '[class.ignt-form-field--animated]': 'isAnimated()',
    '[class.ignt-form-field--danger]': 'isDanger()',
    '[class.ignt-form-field--disabled]': 'isDisabled()',
    '[class.ignt-form-field--focused]': 'isFocused()',
    '[class.ignt-form-field--inside]': 'isInside()',
    '[class.ignt-form-field--label-resting]': 'isLabelResting()',
    '[class.ignt-form-field--medium]': 'isMedium()',
    '[class.ignt-form-field--multiline]': 'isMultiline()',
    '[class.ignt-form-field--open]': 'isPanelOpen()',
    '[class.ignt-form-field--readonly]': 'isReadonly()',
    '[class.ignt-form-field--resting]': 'isLabelResting()',
    '[class.ignt-form-field--warning]': 'isWarning()',
    class: 'ignt-form-field',
  },
  hostDirectives: [IgntFormFieldTranslationsDirective],
  imports: [IgntFormFieldFooterComponent, IgntFormFieldLabelComponent, IgntIconComponent, NgTemplateOutlet],
  selector: 'ignt-form-field',
  standalone: true,
  styleUrl: './form-field.component.scss',
  templateUrl: './form-field.component.html',
})
export class IgntFormFieldComponent {
  static readonly boxSelector = '.ignt-form-field__box';
  static readonly infoButtonSelector = '.ignt-form-field-label__info';
  static readonly danger: IgntFormFieldSentiment = 'danger';
  static readonly floating: IgntFormFieldLabelVariant = 'floating';
  static readonly inside: IgntFormFieldLabelPosition = 'inside';
  static readonly labelTextSelector = '.ignt-form-field-label__text';
  static readonly medium: IgntFormFieldSize = 'medium';
  static readonly neutral: IgntFormFieldSentiment = 'neutral';
  static readonly positive: IgntFormFieldSentiment = 'positive';
  static readonly resting: IgntFormFieldLabelVariant = 'resting';
  static readonly trailingSelector = '[igntFormFieldTrailing]';
  static readonly warning: IgntFormFieldSentiment = 'warning';

  readonly #errorStateMatcher = inject(IGNT_ERROR_STATE_MATCHER);
  readonly #isAnimated = signal(false);
  readonly #translations = inject(IgntFormFieldTranslationsDirective).translations;

  /**
   * Names the control. Rendered as its `<label>`, so clicking it focuses the control.
   */
  readonly label = input.required<string>();

  /**
   * Turns the counter on and sets its maximum. The limit is soft: typing past it is allowed, and the field shows its
   * error state until the value fits again. A form that must refuse a longer value adds its own length rule.
   */
  readonly characterLimit = input<number | undefined>(undefined);

  /**
   * Error text that wins over the text carried by the error and over the registered text for its key.
   */
  readonly errorMessage = input<string>('');

  /**
   * Space of the message row under the box.
   * - `fixed` — the default: the row keeps its space with no message, so an error that appears moves nothing below.
   * - `dynamic` — the row takes space only while there is a hint, a message or a counter, for fields that never show
   *   validation messages such as a search or a filter.
   */
  readonly footerSizing = input<IgntFormFieldFooterSizing>('fixed');

  /**
   * Shows the error state for a control bound to no form, where nothing else can report it. Shows `errorMessage`, or a
   * generic text when it is empty.
   */
  readonly hasError = input(false, { transform: booleanAttribute });

  /**
   * Help text under the box. An error, a warning or a positive message replaces it in the same row.
   */
  readonly hint = input<string>('');

  /**
   * Text of the info button next to the label, shown in a tooltip on hover and on keyboard focus. No button when empty.
   */
  readonly infoTooltip = input<string>('');

  /**
   * Where the label sits.
   * - `outside` — above the box, in every size.
   * - `inside` — a floating label inside the box: it rests at the size of the value while the field is empty and
   *   unfocused, and rises when the field is focused or filled. Large only; a medium field and a textarea render it
   *   outside.
   *
   * Where the field sits decides it: inside in a row with other controls, outside everywhere else. See the Label
   * position section of the Form Field page.
   */
  readonly labelPosition = input<IgntFormFieldLabelPosition>('outside');

  /**
   * Icon at the start of the box, such as a magnifying glass for a search.
   */
  readonly leadingIcon = input<IgntFormFieldIcon | undefined>(undefined);

  /**
   * Confirmation the user cannot infer, such as "Discount code applied". Colours the message only, never the box.
   */
  readonly positiveMessage = input<string>('');

  /**
   * Shows the label. When `false` the label is hidden but still names the control for assistive technology.
   */
  readonly showLabel = input(true, { transform: booleanAttribute });

  /**
   * Height of the box.
   * - `large` — 48 px, the default, for touch and most forms.
   * - `medium` — 40 px, for dense areas. A textarea ignores it and stays large.
   */
  readonly size = input<IgntFormFieldSize>('large');

  /**
   * Tells the user a valid value is unusual. Colours the box border and keeps the field valid.
   */
  readonly warningMessage = input<string>('');

  protected readonly control = contentChild(IGNT_FORM_FIELD_CONTROL, { descendants: true });

  protected readonly prefix = contentChild(IgntFormFieldPrefixDirective, { descendants: true });

  protected readonly suffix = contentChild(IgntFormFieldSuffixDirective, { descendants: true });

  protected readonly isAnimated: Signal<boolean> = this.#isAnimated.asReadonly();

  protected readonly controlId: Signal<string | null> = computed(() => this.control()?.id() ?? null);

  protected readonly controlTrailing: Signal<TemplateRef<unknown> | null> = computed(() => this.control()?.trailing?.() ?? null);

  protected readonly ids: Signal<IgntFormFieldIds> = computed(() => igntFormFieldIds(this.controlId() ?? ''));

  protected readonly fieldLabelId: Signal<string | null> = computed(() => this.control()?.fieldLabelId?.() ?? null);

  protected readonly isDisabled: Signal<boolean> = computed(() => this.control()?.disabled() ?? false);

  protected readonly isFocused: Signal<boolean> = computed(() => this.control()?.focused() ?? false);

  protected readonly isMultiline: Signal<boolean> = computed(() => this.control()?.multiline() ?? false);

  protected readonly isPanelOpen: Signal<boolean> = computed(() => this.control()?.panelOpen?.() ?? false);

  protected readonly isMedium: Signal<boolean> = computed(() => this.size() === IgntFormFieldComponent.medium && !this.isMultiline());

  protected readonly isReadonly: Signal<boolean> = computed(() => this.control()?.readonly() ?? false);

  protected readonly isRequired: Signal<boolean> = computed(() => this.control()?.required() ?? false);

  protected readonly isInside: Signal<boolean> = computed(
    () => !this.isMedium() && !this.isMultiline() && this.showLabel() && this.labelPosition() === IgntFormFieldComponent.inside,
  );

  protected readonly insideLabelVariant: Signal<IgntFormFieldLabelVariant> = computed(() => {
    const control: IgntFormFieldControl | undefined = this.control();
    const isFloating: boolean = control !== undefined && (control.focused() || !control.empty() || control.autofilled());
    return isFloating ? IgntFormFieldComponent.floating : IgntFormFieldComponent.resting;
  });

  protected readonly isLabelResting: Signal<boolean> = computed(
    () => this.isInside() && this.insideLabelVariant() === IgntFormFieldComponent.resting,
  );

  protected readonly isRequiredShown: Signal<boolean> = computed(() => this.showLabel() && this.isRequired());

  protected readonly labelInfoTooltip: Signal<string> = computed(() => (this.showLabel() ? this.infoTooltip() : ''));

  protected readonly infoButtonLabel: Signal<string> = computed(() => this.#translations().infoButtonLabel);

  protected readonly valueLength: Signal<number> = computed(() => this.control()?.valueLength() ?? 0);

  readonly #isOverLimit: Signal<boolean> = computed(() => {
    const limit: number | undefined = this.characterLimit();
    return limit !== undefined && this.valueLength() > limit;
  });

  readonly #isReportingControlErrors: Signal<boolean> = computed(() => {
    const control: IgntFormFieldControl | undefined = this.control();
    const isControlErrorState: boolean =
      control !== undefined &&
      this.#errorStateMatcher.isErrorState({
        isDirty: control.dirty(),
        isInvalid: control.invalid(),
        isPending: control.pending(),
        isSubmitted: control.submitted(),
        isTouched: control.touched(),
      });
    return this.hasError() || isControlErrorState;
  });

  protected readonly hasErrorState: Signal<boolean> = computed(
    () => !this.isReadonly() && (this.#isReportingControlErrors() || this.#isOverLimit()),
  );

  protected readonly sentiment: Signal<IgntFormFieldSentiment> = computed(() => {
    if (this.isReadonly()) {
      return IgntFormFieldComponent.neutral;
    }
    if (this.hasErrorState()) {
      return IgntFormFieldComponent.danger;
    }
    if (this.warningMessage() !== '') {
      return IgntFormFieldComponent.warning;
    }
    if (this.positiveMessage() !== '') {
      return IgntFormFieldComponent.positive;
    }
    return IgntFormFieldComponent.neutral;
  });

  protected readonly isDanger: Signal<boolean> = computed(() => this.sentiment() === IgntFormFieldComponent.danger);

  protected readonly isWarning: Signal<boolean> = computed(() => this.sentiment() === IgntFormFieldComponent.warning);

  protected readonly errorText: Signal<string> = computed(() => {
    if (!this.isDanger()) {
      return '';
    }
    const translations: IgntFormFieldTranslations = this.#translations();
    const errors: readonly IgntFormFieldControlError[] = this.#isReportingControlErrors() ? (this.control()?.errors() ?? []) : [];
    const limitText: string = this.#isOverLimit() ? translations.errorCharacterLimit(this.characterLimit() ?? 0) : '';
    return igntFormFieldErrorText(this.errorMessage(), errors, translations, limitText);
  });

  protected readonly statusText: Signal<string> = computed(() => {
    if (this.isWarning()) {
      return this.warningMessage();
    }
    return this.sentiment() === IgntFormFieldComponent.positive ? this.positiveMessage() : '';
  });

  protected readonly hintText: Signal<string> = computed(() => (this.sentiment() === IgntFormFieldComponent.neutral ? this.hint() : ''));

  /** A unit hidden while the inside label rests is left out too, so a screen reader never reads what is not shown. */
  readonly #describedByIds: Signal<readonly string[]> = computed(() =>
    [
      this.isLabelResting() ? '' : (this.prefix()?.id ?? ''),
      this.isLabelResting() ? '' : (this.suffix()?.id ?? ''),
      this.hintText() === '' ? '' : this.ids().hint,
      this.errorText() === '' ? '' : this.ids().error,
      this.statusText() === '' ? '' : this.ids().status,
      this.characterLimit() === undefined ? '' : this.ids().counterLimit,
    ].filter((id: string) => id !== ''),
  );

  constructor() {
    afterNextRender(() => {
      this.#isAnimated.set(true);
    });
    afterRenderEffect(() => {
      const control: IgntFormFieldControl | undefined = this.control();
      control?.setDescribedByIds(this.#describedByIds());
      control?.setErrorState(this.hasErrorState());
      control?.setRequiredState(this.isRequired());
    });
  }

  protected onClick(event: MouseEvent): void {
    const control: IgntFormFieldControl | undefined = this.control();
    const target: EventTarget | null = event.target;
    if (control === undefined || control.disabled() || !(target instanceof Element)) {
      return;
    }
    if (target.closest(IgntFormFieldComponent.boxSelector) === null) {
      return;
    }
    if (target.closest(IgntFormFieldComponent.labelTextSelector) !== null) {
      event.preventDefault();
    }
    if (
      target.closest(IgntFormFieldComponent.trailingSelector) !== null ||
      target.closest(IgntFormFieldComponent.infoButtonSelector) !== null
    ) {
      return;
    }
    if (!control.focused() && control.focusesOnContainerClick !== true) {
      control.focus();
    }
    control.onContainerClick?.(event);
  }

  protected onMouseDown(event: MouseEvent): void {
    const target: EventTarget | null = event.target;
    if (!(this.control()?.focused() ?? false) || !(target instanceof Element)) {
      return;
    }
    if (target.closest(IgntFormFieldComponent.boxSelector) !== null && target.closest(IgntFormFieldComponent.labelTextSelector) !== null) {
      event.preventDefault();
    }
  }
}
