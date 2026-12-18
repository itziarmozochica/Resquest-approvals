import { Directive, inject, input, TemplateRef } from '@angular/core';

/**
 * Marks an `ng-template` as the content of the `igntTab` with the same `value`. The template is created only while its tab is
 * selected, or once it has been selected when `keepAlive` is on, so a heavy panel costs nothing until it is opened.
 *
 * Declare the panels inside `ignt-tabs`, next to the tabs. Tabs that are links have no panels: the router renders their content.
 *
 * ### When to use
 * - The content of a tab, declared once and rendered on demand
 *
 * ### When NOT to use
 * - Tabs that are links to routes → leave the panels out and let the router outlet render the page
 *
 * ### Related
 * **Composes**
 * - [Tabs](?path=/docs/components-tabs--docs): renders the template inside the panel of the selected tab
 */
@Directive({
  selector: 'ng-template[igntTabPanel]',
  standalone: true,
})
export class IgntTabPanelDirective {
  /**
   * Value of the tab this panel belongs to. It must match the `value` of exactly one `igntTab`.
   */
  readonly value = input.required<string>({ alias: 'igntTabPanel' });

  /**
   * Template that `ignt-tabs` renders inside the panel.
   */
  readonly templateRef = inject<TemplateRef<unknown>>(TemplateRef);
}
