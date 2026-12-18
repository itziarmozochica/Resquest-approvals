import type { IgntFormFieldIds } from '../models/form-field.model';

/**
 * Ids of the elements that describe the control of one form field, built from the control's own id.
 */
export function igntFormFieldIds(controlId: string): IgntFormFieldIds {
  return {
    counterLimit: `ignt-form-field-counter-${controlId}`,
    error: `ignt-form-field-error-${controlId}`,
    hint: `ignt-form-field-hint-${controlId}`,
    status: `ignt-form-field-status-${controlId}`,
  };
}
