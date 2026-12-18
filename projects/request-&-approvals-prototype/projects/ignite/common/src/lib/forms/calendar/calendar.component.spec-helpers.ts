import { provideZonelessChangeDetection, signal, type Type } from '@angular/core';
import { TestBed, type ComponentFixture } from '@angular/core/testing';

import { IgntIconComponent } from '@ignite/icon';
import { MockProvider } from 'ng-mocks';

import { IgntIconButtonComponent } from '../../actions/icon-button/icon-button.component';
import type { I18nDirection } from '../../core/models/i18n-direction.model';
import { I18N_DIRECTION } from '../../core/tokens/i18n-direction.token';
import { I18N_LOCALE } from '../../core/tokens/i18n-locale.token';
import { CalendarHostComponent } from './mocks/calendar-host.component.mock';
import { MockIgntIconComponent } from './mocks/ignt-icon.component.mock';
import { IGNT_CALENDAR_TRANSLATIONS, type IgntCalendarTranslations } from './models/calendar-translations';
import type { IgntDatePreset } from './models/calendar.model';

export interface CalendarRenderOptions {
  direction?: I18nDirection;
  disabled?: boolean;
  locale?: string;
  max?: string | null;
  min?: string | null;
  presets?: readonly IgntDatePreset[] | null;
  showOutsideDays?: boolean;
  today?: string | null;
  translations?: Partial<IgntCalendarTranslations>;
  value?: string | null;
}

/**
 * Sets the browser date to 24 November 2026 and configures the hosts, with the icon mocked.
 */
export async function configureCalendarTestBed(hosts: readonly Type<unknown>[] = [CalendarHostComponent]): Promise<void> {
  jest.setSystemTime(new Date('2026-11-24T10:00:00+01:00'));
  await TestBed.configureTestingModule({
    imports: [...hosts],
    providers: [provideZonelessChangeDetection()],
  })
    .overrideComponent(IgntIconButtonComponent, { add: { imports: [MockIgntIconComponent] }, remove: { imports: [IgntIconComponent] } })
    .compileComponents();
}

export async function render(options: CalendarRenderOptions = {}): Promise<ComponentFixture<CalendarHostComponent>> {
  TestBed.overrideComponent(CalendarHostComponent, {
    set: {
      providers: [
        MockProvider(I18N_LOCALE, options.locale ?? 'en-GB', 'useValue'),
        MockProvider(I18N_DIRECTION, signal<I18nDirection>(options.direction ?? 'ltr'), 'useValue'),
        MockProvider(IGNT_CALENDAR_TRANSLATIONS, signal<Partial<IgntCalendarTranslations>>(options.translations ?? {}), 'useValue', true),
      ],
    },
  });
  const fixture: ComponentFixture<CalendarHostComponent> = TestBed.createComponent(CalendarHostComponent);
  fixture.componentRef.setInput('disabled', options.disabled ?? false);
  fixture.componentRef.setInput('max', options.max ?? null);
  fixture.componentRef.setInput('min', options.min ?? null);
  fixture.componentRef.setInput('presets', options.presets ?? null);
  fixture.componentRef.setInput('showOutsideDays', options.showOutsideDays ?? true);
  fixture.componentRef.setInput('today', options.today ?? null);
  const host: CalendarHostComponent = fixture.componentInstance;
  host.value.set(options.value ?? null);
  await fixture.whenStable();
  return fixture;
}

export async function renderFormHost<T>(host: Type<T>): Promise<ComponentFixture<T>> {
  TestBed.overrideComponent(host, { add: { providers: [MockProvider(I18N_LOCALE, 'en-GB', 'useValue')] } });
  const fixture: ComponentFixture<T> = TestBed.createComponent(host);
  await fixture.whenStable();
  return fixture;
}

export function root(fixture: ComponentFixture<unknown>): HTMLElement {
  const element: unknown = fixture.nativeElement;
  if (!(element instanceof HTMLElement)) {
    throw new Error('The fixture has no root element');
  }
  return element;
}

export function query(fixture: ComponentFixture<unknown>, selector: string): HTMLElement {
  const element: HTMLElement | null = root(fixture).querySelector<HTMLElement>(selector);
  if (element === null) {
    throw new Error(`No element matches ${selector}`);
  }
  return element;
}

export function queryAll(fixture: ComponentFixture<unknown>, selector: string): HTMLElement[] {
  return Array.from(root(fixture).querySelectorAll<HTMLElement>(selector));
}

export function button(fixture: ComponentFixture<unknown>, label: string): HTMLButtonElement {
  const element: HTMLButtonElement | null = root(fixture).querySelector<HTMLButtonElement>(`button[aria-label="${label}"]`);
  if (element === null) {
    throw new Error(`No button is named ${label}`);
  }
  return element;
}

export function day(fixture: ComponentFixture<unknown>, name: string): HTMLElement {
  return query(fixture, `td[aria-label="${name}"]`);
}

export function heading(fixture: ComponentFixture<unknown>): string {
  return query(fixture, '.ignt-calendar__heading').textContent.trim();
}

export function tabStop(fixture: ComponentFixture<unknown>): string | null {
  return query(fixture, 'td[tabindex="0"]').getAttribute('aria-label');
}

export function texts(fixture: ComponentFixture<unknown>, selector: string): string[] {
  return queryAll(fixture, selector).map((element: HTMLElement) => element.textContent.trim());
}

export function todayButton(fixture: ComponentFixture<unknown>): HTMLButtonElement {
  const element: HTMLButtonElement | null = root(fixture).querySelector<HTMLButtonElement>('.ignt-calendar__presets button');
  if (element === null) {
    throw new Error('No Today button');
  }
  return element;
}

export function presetButtons(fixture: ComponentFixture<unknown>): HTMLButtonElement[] {
  return Array.from(root(fixture).querySelectorAll<HTMLButtonElement>('.ignt-calendar__presets button'));
}

export function focusedName(): string | null | undefined {
  return document.activeElement?.getAttribute('aria-label');
}

export async function click(fixture: ComponentFixture<unknown>, label: string): Promise<void> {
  button(fixture, label).click();
  await fixture.whenStable();
}

export async function press(
  fixture: ComponentFixture<unknown>,
  target: HTMLElement,
  key: string,
  shiftKey: boolean = false,
): Promise<void> {
  target.dispatchEvent(new KeyboardEvent('keydown', { bubbles: true, cancelable: true, key, shiftKey }));
  await fixture.whenStable();
}
