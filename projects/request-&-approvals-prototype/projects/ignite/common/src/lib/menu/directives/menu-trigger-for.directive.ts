import { CdkMenuTrigger } from '@angular/cdk/menu';
import { Directive, inject } from '@angular/core';

@Directive({
  hostDirectives: [
    {
      directive: CdkMenuTrigger,
      inputs: ['cdkMenuTriggerFor: igntMenuTriggerFor'],
      // Lets a trigger that draws its own open state (a dropdown pill's angle and aria-expanded) follow the menu,
      // however it opens: click, Enter, Space or an arrow key.
      outputs: ['cdkMenuOpened: igntMenuOpened', 'cdkMenuClosed: igntMenuClosed'],
    },
  ],
  selector: '[igntMenuTriggerFor]',
  standalone: true,
})
export class IgntMenuTriggerForDirective {
  readonly #cdkMenuTrigger = inject(CdkMenuTrigger);

  constructor() {
    this.#cdkMenuTrigger.menuPosition = [
      {
        originX: 'end',
        originY: 'bottom',
        overlayX: 'end',
        overlayY: 'top',
      },
      {
        originX: 'end',
        originY: 'top',
        overlayX: 'end',
        overlayY: 'bottom',
      },
    ];
  }
}
