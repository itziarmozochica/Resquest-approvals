import { Directive, inject } from '@angular/core';

import { IgntUUIDDirective } from '../../../core/directives/uuid.directive';

/**
 * Marks the content an `ignt-form-field` shows right after its control, inside the box: a unit such as `€`, `%` or
 * `tickets`, or a fixed part of the value such as `@fever.com`. The field reads it as part of the control's
 * description, so a screen reader says the value with it.
 */
@Directive({
  host: {
    '[id]': 'id',
  },
  hostDirectives: [IgntUUIDDirective],
  selector: '[igntFormFieldSuffix]',
  standalone: true,
})
export class IgntFormFieldSuffixDirective {
  readonly id = `ignt-form-field-suffix-${inject(IgntUUIDDirective).uuid}`;
}
