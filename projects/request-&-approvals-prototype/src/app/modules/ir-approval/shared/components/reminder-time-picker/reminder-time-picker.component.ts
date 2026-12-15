import { ChangeDetectionStrategy, Component, ElementRef, HostListener, computed, inject, input, output, signal } from '@angular/core';

import { FontAwesomeModule } from '@fortawesome/angular-fontawesome';

/**
 * "Time to remind" field: same trigger and hour/minute columns as the time picker of Sessions › Reschedule
 * (date-time-picker in time mode + time-picker-overlay), whose styles it reuses.
 * DESIGN SHORTCUT, NOT PART OF THE TASK: the alert config only stores the hour, so the minutes live here.
 */
@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [FontAwesomeModule],
  selector: 'app-reminder-time-picker',
  standalone: true,
  styleUrls: [
    '../../../../sessions/sessions-time-slot-reschedule/components/date-time-picker/date-time-picker.component.scss',
    '../../../../sessions/sessions-time-slot-reschedule/components/time-picker-overlay/time-picker-overlay.component.scss',
    './reminder-time-picker.component.scss',
  ],
  templateUrl: './reminder-time-picker.component.html',
})
export class ReminderTimePickerComponent {
  readonly #host = inject<ElementRef<HTMLElement>>(ElementRef);

  readonly label = input<string>('');
  readonly hour = input<number | null>(null);
  readonly disabled = input<boolean>(false);
  readonly hourChange = output<number>();

  readonly hours = Array.from({ length: 24 }, (_, i) => i);
  readonly minutes = Array.from({ length: 60 }, (_, i) => i);
  readonly minute = signal(0);
  readonly open = signal(false);

  readonly formattedTime = computed(() => {
    const hour = this.hour();
    return hour === null ? '' : `${pad(hour)}:${pad(this.minute())}`;
  });

  readonly pad = pad;

  toggle(): void {
    if (!this.disabled()) {
      this.open.update(open => !open);
    }
  }

  selectHour(hour: number): void {
    this.hourChange.emit(hour);
  }

  selectMinute(minute: number): void {
    this.minute.set(minute);
  }

  scroll(container: HTMLElement, direction: 1 | -1): void {
    container.scrollBy({ top: direction * 60, behavior: 'smooth' });
  }

  @HostListener('document:click', ['$event'])
  onDocumentClick(event: MouseEvent): void {
    if (this.open() && !this.#host.nativeElement.contains(event.target as Node)) {
      this.open.set(false);
    }
  }
}

function pad(value: number): string {
  return value.toString().padStart(2, '0');
}
