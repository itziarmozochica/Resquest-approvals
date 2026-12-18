import { inject } from '@angular/core';

import type { I18nDirection } from '../../../core/models/i18n-direction.model';
import { IGNT_RADIO_GROUP, IGNT_RADIO_GROUP_ARROW_STEPS, type IgntRadioGroupContext } from '../models/radio-group.model';

/**
 * Injects the radio group an `ignt-radio` belongs to, and throws when the option is placed outside one.
 */
export function igntInjectRadioGroup(): IgntRadioGroupContext {
  const group: IgntRadioGroupContext | null = inject(IGNT_RADIO_GROUP, { optional: true });
  if (group === null) {
    throw new Error('ignt-radio must be placed inside an ignt-radio-group.');
  }
  return group;
}

/**
 * Option an arrow key moves to from the focused one, `0` for any other key or an arrow pressed with a modifier.
 */
export function igntRadioGroupStep(event: KeyboardEvent, direction: I18nDirection): -1 | 0 | 1 {
  if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) {
    return 0;
  }
  return IGNT_RADIO_GROUP_ARROW_STEPS[event.key]?.[direction] ?? 0;
}
