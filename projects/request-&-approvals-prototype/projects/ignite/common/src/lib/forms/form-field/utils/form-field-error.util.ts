import type { ValidationErrors } from '@angular/forms';

import type { IgntFormFieldControlError } from '../models/form-field-control.model';
import type { IgntFormFieldTranslations } from '../models/form-field-translations';

type BuiltInErrorText = (limit: number | undefined, translations: IgntFormFieldTranslations) => string | undefined;

const KIND_ALIASES: Readonly<Record<string, string>> = {
  maxLength: 'maxlength',
  minLength: 'minlength',
};

const LIMIT_KEYS: readonly string[] = ['min', 'max', 'minLength', 'maxLength', 'requiredLength'];

const BUILT_IN_ERROR_TEXT: Readonly<Partial<Record<string, BuiltInErrorText>>> = {
  email: (_limit, translations) => translations.errorEmail,
  max: (limit, translations) => (limit === undefined ? undefined : translations.errorMax(limit)),
  maxlength: (limit, translations) => (limit === undefined ? undefined : translations.errorMaxLength(limit)),
  min: (limit, translations) => (limit === undefined ? undefined : translations.errorMin(limit)),
  minlength: (limit, translations) => (limit === undefined ? undefined : translations.errorMinLength(limit)),
  pattern: (_limit, translations) => translations.errorPattern,
  phone: (_limit, translations) => translations.errorPhone,
  required: (_limit, translations) => translations.errorRequired,
};

/**
 * Normalises one Signal Forms validation error, or one entry of a reactive `ValidationErrors` map, into the error the
 * form field reads.
 */
export function igntToFormFieldError(kind: string, detail: unknown): IgntFormFieldControlError {
  return {
    kind: KIND_ALIASES[kind] ?? kind,
    limit: readLimit(detail),
    message: readMessage(detail),
  };
}

/**
 * Normalises a reactive `ValidationErrors` map, keeping the order the form returns.
 */
export function igntToFormFieldErrors(errors: ValidationErrors | null): readonly IgntFormFieldControlError[] {
  return Object.entries(errors ?? {}).map(([kind, detail]: [string, unknown]) => igntToFormFieldError(kind, detail));
}

/**
 * Text of the error the field shows, from the most specific source: the field's own text, then the first error with a
 * text (the text it carries, or the registered text for its key), then `fallbackText`, then the generic invalid text.
 */
export function igntFormFieldErrorText(
  fieldMessage: string,
  errors: readonly IgntFormFieldControlError[],
  translations: IgntFormFieldTranslations,
  fallbackText = '',
): string {
  const candidates: readonly string[] = [
    fieldMessage,
    ...errors.map((error: IgntFormFieldControlError) => errorTextOf(error, translations)),
    fallbackText,
    translations.errorInvalid,
  ];
  return candidates.find((text: string) => text !== '') ?? '';
}

function errorTextOf(error: IgntFormFieldControlError, translations: IgntFormFieldTranslations): string {
  if (error.message !== undefined && error.message !== '') {
    return error.message;
  }
  const builtInText: BuiltInErrorText | undefined = BUILT_IN_ERROR_TEXT[error.kind];
  return builtInText?.(error.limit, translations) ?? '';
}

function readProperty(source: unknown, key: string): unknown {
  return typeof source === 'object' && source !== null ? Reflect.get(source, key) : undefined;
}

function readLimit(detail: unknown): number | undefined {
  return LIMIT_KEYS.map((key: string) => readProperty(detail, key)).find((value: unknown): value is number => typeof value === 'number');
}

function readMessage(detail: unknown): string | undefined {
  const message: unknown = typeof detail === 'string' ? detail : readProperty(detail, 'message');
  return typeof message === 'string' ? message : undefined;
}
