import { ChangeDetectionStrategy, Component, input } from '@angular/core';

/**
 * Title + optional count + description of a section inside a creation step, with an optional action
 * (projected) on the right. Same look everywhere: URLs, People to notify, Reminders, Validation…
 */
@Component({
  selector: 'app-section-header',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <header class="section-header">
      <div class="section-header__heading">
        <div class="section-header__title-group">
          <h2 class="section-header__title">{{ title() }}</h2>
          @if (count() !== null) {
            <span class="section-header__count" data-testid="section-header-count">{{ count() }}</span>
          }
          <ng-content select="[sectionHeaderTitleExtra]" />
        </div>
        @if (description()) {
          <p class="section-header__description">{{ description() }}</p>
        }
      </div>
      <ng-content />
    </header>
  `,
  styleUrl: './section-header.component.scss',
})
export class SectionHeaderComponent {
  readonly title = input.required<string>();
  readonly description = input<string>('');
  /** Badge next to the title; null hides it. */
  readonly count = input<number | null>(null);
}
