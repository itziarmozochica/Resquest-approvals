import { ChangeDetectionStrategy, Component, input, output, viewChild, type TemplateRef } from '@angular/core';

import type { IgntButtonIcon } from '../../../../actions/button/models/button.model';
import { IgntIconButtonComponent } from '../../../../actions/icon-button/icon-button.component';
import { IgntTagComponent } from '../../../../communication/tag/tag.component';

/**
 * Holds the template `igntInputSearch` places at the end of the field's box, since a directive has none. It is never in
 * the page itself. Internal to `igntInputSearch`.
 */
@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [IgntIconButtonComponent, IgntTagComponent],
  selector: 'ignt-input-search-trailing',
  standalone: true,
  styleUrl: './input-search-trailing.component.scss',
  templateUrl: './input-search-trailing.component.html',
})
export class IgntInputSearchTrailingComponent {
  /**
   * Accessible name of the clear button.
   */
  readonly clearLabel = input.required<string>();

  /**
   * Id of the New tag, which describes the input.
   */
  readonly newId = input.required<string>();

  /**
   * Text of the New tag.
   */
  readonly newLabel = input.required<string>();

  /**
   * Whether the clear button shows.
   */
  readonly isClearShown = input(false);

  /**
   * Whether the New tag shows.
   */
  readonly isNewShown = input(false);

  /**
   * Emits when the clear button is activated.
   */
  readonly cleared = output();

  /**
   * The content for the end of the box.
   */
  readonly content = viewChild<TemplateRef<unknown>>('content');

  protected readonly clearIcon: IgntButtonIcon = { name: 'times', variant: 'solid' };

  protected onClear(): void {
    this.cleared.emit();
  }
}
