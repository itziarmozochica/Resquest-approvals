import { ChangeDetectionStrategy, Component } from '@angular/core';

/**
 * Gives the content of a page its side edges: 16 px of padding on each side on phone and 24 px from tablet. It sets no
 * gap and no padding above or below, so the page keeps its own vertical spacing.
 *
 * Put one `ignt-page-content` right after the page's [Page Header](?path=/docs/components-page-header--docs), as its
 * sibling in the app's page area: `main[igntShellContent] > ignt-page-header + ignt-page-content`. The page header stays
 * outside it and spaces itself.
 *
 * It lays out its children as a column: each child stretches to the full width, and the margins between children don't
 * collapse into each other. Only in a parent that is a flex column does it fill the height that parent leaves, growing
 * past it when the content is taller; in a block parent it is as tall as its content. A block that must fill the rest
 * takes `flex: 1`.
 *
 * ### When to use
 * - The content of a routed page, below its page header
 *
 * ### When NOT to use
 * - Around the page header → leave the [Page Header](?path=/docs/components-page-header--docs) outside, as the sibling before it
 * - The content of a modal or a side panel → [Dialog modal](?path=/docs/components-dialog-modal--docs) or [Dialog side panel](?path=/docs/components-dialog-sidepanel--docs) instead, which pad their own body
 * - A block inside a page → [Card](?path=/docs/components-card--docs) instead, which pads its own surface
 *
 * ### Related
 * **Alternatives**
 * - [Card](?path=/docs/components-card--docs): pads one block of the page, not the page
 */
@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    class: 'ignt-page-content',
  },
  imports: [],
  selector: 'ignt-page-content',
  standalone: true,
  styleUrl: './page-content.component.scss',
  templateUrl: './page-content.component.html',
})
export class IgntPageContentComponent {}
