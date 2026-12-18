import { Directive, inject } from '@angular/core';

import { IgntUUIDDirective } from '../../../core/directives/uuid.directive';

/**
 * Marks the content an `ignt-form-field` shows right before its control, inside the box: a unit such as `€` or a fixed
 * part of the value such as `https://`. The field reads it as part of the control's description, so a screen reader
 * says the value with it.
 */
@Directive({
  host: {
    '[id]': 'id',
  },
  hostDirectives: [IgntUUIDDirective],
  selector: '[igntFormFieldPrefix]',
  standalone: true,
})
export class IgntFormFieldPrefixDirective {
  readonly id = `ignt-form-field-prefix-${inject(IgntUUIDDirective).uuid}`;
}
