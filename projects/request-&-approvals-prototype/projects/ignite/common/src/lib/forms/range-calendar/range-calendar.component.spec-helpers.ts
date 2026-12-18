import { provideZonelessChangeDetection, signal } from '@angular/core';
import { TestBed, type ComponentFixture } from '@angular/core/testing';
import { By } from '@angular/platform-browser';

import { IgntIconComponent } from '@ignite/icon';
import { MockProvider } from 'ng-mocks';

import { IgntIconButtonComponent } from '../../actions/icon-button/icon-button.component';
import type { I18nDirection } from '../../core/models/i18n-direction.model';
import { I18N_DIRECTION } from '../../core/tokens/i18n-direction.token';
import { I18N_LOCALE } from '../../core/tokens/i18n-locale.token';
import { MockIgntIconComponent } from '../calendar/mocks/ignt-icon.component.mock';
import { RangeCalendarHostComponent } from './mocks/range-calendar-host.component.mock';
import { RangeCalendarProjectedHostComponent } from './mocks/range-calendar-projected-host.component.mock';
import type { IgntDateRangePreset, IgntDateRangePresetKey, IgntRangeCalendarMonths } from './models/range-calendar.model';

export interface RangeCalendarRenderOptions {
  direction?: I18nDirection;
  disabled?: boolean;
  end?: string | null;
  locale?: string;
  max?: string | null;
  maxLength?: number | null;
  min?: string | null;
  months?: IgntRangeCalendarMonths;
  presets?: readonly (IgntDateRangePreset | IgntDateRangePresetKey)[];
  start?: string | null;
  today?: string | null;
}

/**
 * Sets the browser date to Tuesday 24 November 2026 and configures the host, with the icon mocked.
 */
export async function configureRangeCalendarTestBed(): Promise<void> {
  jest.setSystemTime(new Date('2026-11-24T10:00:00+01:00'));
  await TestBed.configureTestingModule({
    imports: [RangeCalendarHostComponent, RangeCalendarProjectedHostComponent],
    providers: [provideZonelessChangeDetection()],
  })
    .overrideComponent(IgntIconButtonComponent, {
      add: { imports: [MockIgntIconComponent] },
      remove: { imports: [IgntIconComponent] },
    })
    .compileComponents();
}

export async function render(options: RangeCalendarRenderOptions = {}): Promise<ComponentFixture<RangeCalendarHostComponent>> {
  TestBed.overrideComponent(RangeCalendarHostComponent, {
    set: {
      providers: [
        MockProvider(I18N_LOCALE, options.locale ?? 'en-GB', 'useValue'),
        MockProvider(I18N_DIRECTION, signal<I18nDirection>(options.direction ?? 'ltr'), 'useValue'),
      ],
    },
  });
  const fixture: ComponentFixture<RangeCalendarHostComponent> = TestBed.createComponent(RangeCalendarHostComponent);
  fixture.componentRef.setInput('disabled', options.disabled ?? false);
  fixture.componentRef.setInput('max', options.max ?? null);
  fixture.componentRef.setInput('maxLength', options.maxLength ?? null);
  fixture.componentRef.setInput('min', options.min ?? null);
  fixture.componentRef.setInput('months', options.months ?? 2);
  if (options.presets !== undefined) {
    fixture.componentRef.setInput('presets', options.presets);
  }
  fixture.componentRef.setInput('today', options.today ?? null);
  const host: RangeCalendarHostComponent = fixture.componentInstance;
  host.start.set(options.start ?? null);
  host.end.set(options.end ?? null);
  await fixture.whenStable();
  return fixture;
}

export async function renderProjected(): Promise<ComponentFixture<RangeCalendarProjectedHostComponent>> {
  TestBed.overrideComponent(RangeCalendarProjectedHostComponent, {
    set: { providers: [MockProvider(I18N_LOCALE, 'en-GB', 'useValue')] },
  });
  const fixture: ComponentFixture<RangeCalendarProjectedHostComponent> = TestBed.createComponent(RangeCalendarProjectedHostComponent);
  await fixture.whenStable();
  return fixture;
}

/**
 * The labels of the preset pills, in order, with `pressed` or `disabled` after the ones in that state.
 */
export function presets(fixture: ComponentFixture<unknown>): string[] {
  return fixture.debugElement
    .queryAll(By.css('.ignt-range-calendar__presets button[aria-pressed]'))
    .map(({ nativeElement }: { nativeElement: HTMLButtonElement }) =>
      [
        nativeElement.textContent.trim(),
        nativeElement.getAttribute('aria-pressed') === 'true' ? 'pressed' : '',
        nativeElement.disabled ? 'disabled' : '',
      ]
        .filter((part: string) => part !== '')
        .join(' '),
    );
}

/**
 * The day cell whose accessible name holds `date` as a whole, `'3 December 2026'`, so it never matches the 13th.
 */
export function day(fixture: ComponentFixture<unknown>, date: string): HTMLElement {
  const cell: HTMLElement | undefined = fixture.debugElement
    .queryAll(By.css('[role="grid"] td[aria-label]'))
    .map(({ nativeElement }: { nativeElement: HTMLElement }) => nativeElement)
    .find((element: HTMLElement) => hasDate(element.getAttribute('aria-label') ?? '', date));
  if (cell === undefined) {
    throw new Error(`No day named "${date}"`);
  }
  return cell;
}

export function hasDate(accessibleName: string, date: string): boolean {
  return ` ${accessibleName.replaceAll(',', ' ')} `.includes(` ${date} `);
}

export function grids(fixture: ComponentFixture<unknown>): string[] {
  return fixture.debugElement
    .queryAll(By.css('[role="grid"]'))
    .map(({ nativeElement }: { nativeElement: HTMLElement }) => nativeElement.getAttribute('aria-label') ?? '');
}

export function button(fixture: ComponentFixture<unknown>, label: string): HTMLButtonElement {
  const found: HTMLButtonElement | undefined = fixture.debugElement
    .queryAll(By.css('button'))
    .map(({ nativeElement }: { nativeElement: HTMLButtonElement }) => nativeElement)
    .find((element: HTMLButtonElement) => (element.getAttribute('aria-label') ?? element.textContent.trim()) === label);
  if (found === undefined) {
    throw new Error(`No button labelled "${label}"`);
  }
  return found;
}

/**
 * Whether an Ignite button refuses clicks: it stays focusable and says so with `aria-disabled`.
 */
export function isBlocked(element: HTMLButtonElement): boolean {
  return element.getAttribute('aria-disabled') === 'true';
}

export function focusedDay(fixture: ComponentFixture<unknown>): string | null {
  return queryElement(fixture, 'td[tabindex="0"]').getAttribute('aria-label');
}

export function queryElement(fixture: ComponentFixture<unknown>, selector: string): HTMLElement {
  const found: HTMLElement | undefined = fixture.debugElement
    .queryAll(By.css(selector))
    .map(({ nativeElement }: { nativeElement: HTMLElement }) => nativeElement)
    .at(0);
  if (found === undefined) {
    throw new Error(`No element matches ${selector}`);
  }
  return found;
}

export function text(fixture: ComponentFixture<unknown>, selector: string): string {
  return queryElement(fixture, selector).textContent.trim();
}

export function namesWith(fixture: ComponentFixture<unknown>, selector: string): string[] {
  return fixture.debugElement
    .queryAll(By.css(selector))
    .map(({ nativeElement }: { nativeElement: HTMLElement }) => nativeElement.getAttribute('aria-label') ?? '');
}

export function press(element: HTMLElement, key: string, init: KeyboardEventInit = {}): void {
  element.dispatchEvent(new KeyboardEvent('keydown', { bubbles: true, cancelable: true, key, ...init }));
}
