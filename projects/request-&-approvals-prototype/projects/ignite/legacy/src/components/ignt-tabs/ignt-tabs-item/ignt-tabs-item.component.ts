import { coerceBooleanProperty } from '@angular/cdk/coercion';
import { TemplatePortal } from '@angular/cdk/portal';
import {
  ChangeDetectionStrategy,
  Component,
  EventEmitter,
  inject,
  input,
  Input,
  OnInit,
  Output,
  TemplateRef,
  viewChild,
  ViewContainerRef,
} from '@angular/core';

import { IconProp } from '@fortawesome/fontawesome-svg-core';
import { IgntTabsVariant, IgntTabsVariantET } from '@ignite/legacy/enums/ignt-tabs.enum';

/**
 * @deprecated Use `IgntTabComponent` from `@ignite/common` instead.
 */
@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  selector: 'ignt-tabs-item',
  standalone: true,
  templateUrl: './ignt-tabs-item.html',
})
export class IgntTabsItemComponent implements OnInit {
  #contentPortal!: TemplatePortal;
  #isActive = false;
  #isSelectable = true;
  readonly #viewContainerRef = inject(ViewContainerRef);
  readonly label = input.required<string>();
  get content(): TemplatePortal {
    return this.#contentPortal;
  }
  @Input()
  get isActive() {
    return this.#isActive;
  }
  set isActive(value: boolean) {
    this.#isActive = coerceBooleanProperty(value);
  }
  @Input()
  get isSelectable() {
    return this.#isSelectable;
  }
  set isSelectable(value: boolean) {
    this.#isSelectable = coerceBooleanProperty(value);
  }
  @Input() icon?: IconProp = undefined;
  protected readonly plainContent = viewChild(TemplateRef);
  @Output() readonly tabClick: EventEmitter<void> = new EventEmitter<void>();

  // @ContentChild(IgntTabsContentDirective, { read: TemplateRef })
  templateContent: TemplateRef<unknown> | null = null;
  @Input() variant = IgntTabsVariant[IgntTabsVariant.default] as IgntTabsVariantET;

  ngOnInit(): void {
    const template = this.templateContent || this.plainContent();
    if (!template) {
      throw new Error('IgntTabsItemComponent: No template content found');
    }
    this.#contentPortal = new TemplatePortal(template, this.#viewContainerRef);
  }
}
