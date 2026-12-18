import { Directive } from '@angular/core';
import { NG_VALIDATORS } from '@angular/forms';

import { IgntInputDirective } from '../../input/input.directive';
import type { IgntDateRangeEndKind } from '../models/date-range-input.model';
import { IgntDateRangeBoundDirective } from './date-range-bound.directive';

/**
 * Marks the native date input that holds the start of an `ignt-date-range-input`. It makes the input a field input, and
 * gives it its accessible name, its native bounds and its validators.
 */
@Directive({
  hostDirectives: [{ directive: IgntInputDirective, inputs: ['id'] }],
  providers: [{ multi: true, provide: NG_VALIDATORS, useExisting: IgntDateRangeStartDirective }],
  selector: 'input[igntDateRangeStart]',
  standalone: true,
})
export class IgntDateRangeStartDirective extends IgntDateRangeBoundDirective {
  readonly kind: IgntDateRangeEndKind = 'start';
}
