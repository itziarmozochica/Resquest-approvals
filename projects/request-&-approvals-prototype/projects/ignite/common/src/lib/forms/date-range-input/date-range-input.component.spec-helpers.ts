import { provideZonelessChangeDetection, type Type } from '@angular/core';
import { TestBed, type ComponentFixture } from '@angular/core/testing';

import { IgntIconComponent } from '@ignite/icon';
import { MockProvider } from 'ng-mocks';

import { IgntIconButtonComponent } from '../../actions/icon-button/icon-button.component';
import { I18N_LOCALE } from '../../core/tokens/i18n-locale.token';
import { MockIgntIconComponent } from '../calendar/mocks/ignt-icon.component.mock';
import { IgntFormFieldComponent } from '../form-field/form-field.component';
import type { IgntFormFieldLabelPosition } from '../form-field/models/form-field.model';
import type { IgntDateRangePreset, IgntDateRangePresetKey } from '../range-calendar/models/range-calendar.model';
import { DateRangeInputHostComponent } from './mocks/date-range-input-host.component.mock';
import { DateRangeInputNgModelHostComponent } from './mocks/date-range-input-ng-model-host.component.mock';
import { DateRangeInputSignalFormsHostComponent } from './mocks/date-range-input-signal-forms-host.component.mock';

export interface DateRangeInputRenderOptions {
  end?: string;
  isReadonly?: boolean;
  labelPosition?: IgntFormFieldLabelPosition;
  max?: string | null;
  maxLength?: number | null;
  min?: string | null;
  presets?: readonly (IgntDateRangePreset | IgntDateRangePresetKey)[];
  start?: string;
}

const hosts: readonly Type<unknown>[] = [
  DateRangeInputHostComponent,
  DateRangeInputNgModelHostComponent,
  DateRangeInputSignalFormsHostComponent,
];

/**
 * Sets the browser date to Tuesday 24 November 2026 and English (United Kingdom) as the language, and configures the
 * hosts with the icons mocked.
 */
export async function configureDateRangeInputTestBed(): Promise<void> {
  jest.setSystemTime(new Date('2026-11-24T10:00:00+01:00'));
  hosts.forEach((host: Type<unknown>) => {
    TestBed.overrideComponent(host, { add: { providers: [MockProvider(I18N_LOCALE, 'en-GB', 'useValue')] } });
  });
  await TestBed.configureTestingModule({
    imports: [...hosts],
    providers: [provideZonelessChangeDetection()],
  })
    .overrideComponent(IgntIconButtonComponent, { add: { imports: [MockIgntIconComponent] }, remove: { imports: [IgntIconComponent] } })
    .overrideComponent(IgntFormFieldComponent, { add: { imports: [MockIgntIconComponent] }, remove: { imports: [IgntIconComponent] } })
    .compileComponents();
}

export async function render(options: DateRangeInputRenderOptions = {}): Promise<ComponentFixture<DateRangeInputHostComponent>> {
  const fixture: ComponentFixture<DateRangeInputHostComponent> = TestBed.createComponent(DateRangeInputHostComponent);
  fixture.componentRef.setInput('isReadonly', options.isReadonly ?? false);
  fixture.componentRef.setInput('labelPosition', options.labelPosition ?? 'outside');
  fixture.componentRef.setInput('max', options.max ?? null);
  fixture.componentRef.setInput('maxLength', options.maxLength ?? null);
  fixture.componentRef.setInput('min', options.min ?? null);
  if (options.presets !== undefined) {
    fixture.componentRef.setInput('presets', options.presets);
  }
  fixture.componentInstance.period.setValue({ end: options.end ?? '', start: options.start ?? '' });
  await fixture.whenStable();
  return fixture;
}

export async function renderBoundHost<T>(host: Type<T>): Promise<ComponentFixture<T>> {
  const fixture: ComponentFixture<T> = TestBed.createComponent(host);
  await fixture.whenStable();
  return fixture;
}

export function startInput(fixture: ComponentFixture<unknown>): HTMLInputElement {
  return inputOf(fixture, '[igntDateRangeStart]');
}

export function endInput(fixture: ComponentFixture<unknown>): HTMLInputElement {
  return inputOf(fixture, '[igntDateRangeEnd]');
}

export function calendarIcon(fixture: ComponentFixture<unknown>): HTMLElement {
  const element: HTMLElement | null = root(fixture).querySelector<HTMLElement>('ignt-form-field ignt-icon');
  if (element === null) {
    throw new Error('No calendar icon');
  }
  return element;
}

export function panel(): HTMLElement | null {
  return document.querySelector<HTMLElement>('ignt-date-range-input-panel');
}

export function shownMonths(): string[] {
  return Array.from(document.querySelectorAll('ignt-date-range-input-panel table[role="grid"]')).map(
    (grid: Element) => grid.getAttribute('aria-label') ?? '',
  );
}

export function day(date: string): HTMLElement {
  const cells: HTMLElement[] = Array.from(document.querySelectorAll<HTMLElement>('ignt-date-range-input-panel td[aria-label]'));
  const element: HTMLElement | undefined = cells.find((cell: HTMLElement) => (cell.getAttribute('aria-label') ?? '').includes(`, ${date}`));
  if (element === undefined) {
    throw new Error(`No day is named ${date}`);
  }
  return element;
}

export function drawnRange(): string[] {
  return Array.from(document.querySelectorAll('ignt-date-range-input-panel td[aria-label]'))
    .filter((cell: Element) => cell.matches('[aria-selected="true"], .ignt-calendar-month-grid__day--in-range'))
    .map((cell: Element) => cell.getAttribute('aria-label') ?? '');
}

export function button(label: string): HTMLElement {
  const buttons: HTMLElement[] = Array.from(document.querySelectorAll<HTMLElement>('ignt-date-range-input-panel button'));
  const element: HTMLElement | undefined = buttons.find((candidate: HTMLElement) => candidate.textContent.trim() === label);
  if (element === undefined) {
    throw new Error(`No button reads ${label}`);
  }
  return element;
}

export function isBlocked(element: HTMLElement): boolean {
  return element.getAttribute('aria-disabled') === 'true' || element.hasAttribute('disabled');
}

export function errorText(fixture: ComponentFixture<unknown>): string {
  return root(fixture).querySelector('[role="alert"]')?.textContent.trim() ?? '';
}

export function announcement(): string {
  return document.querySelector('ignt-date-range-input-panel .ignt-range-calendar__visually-hidden')?.textContent.trim() ?? '';
}

export async function openWithClick(fixture: ComponentFixture<unknown>, input: HTMLInputElement = startInput(fixture)): Promise<void> {
  input.focus();
  input.click();
  await fixture.whenStable();
}

export async function click(fixture: ComponentFixture<unknown>, element: HTMLElement): Promise<void> {
  element.click();
  await fixture.whenStable();
}

export async function press(fixture: ComponentFixture<unknown>, target: HTMLElement, key: string, altKey: boolean = false): Promise<void> {
  target.dispatchEvent(new KeyboardEvent('keydown', { altKey, bubbles: true, cancelable: true, key }));
  await fixture.whenStable();
}

export async function type(fixture: ComponentFixture<unknown>, input: HTMLInputElement, value: string): Promise<void> {
  input.value = value;
  input.dispatchEvent(new Event('input', { bubbles: true }));
  await fixture.whenStable();
}

export async function leave(fixture: ComponentFixture<unknown>, input: HTMLInputElement): Promise<void> {
  input.dispatchEvent(new Event('blur'));
  await fixture.whenStable();
}

export function root(fixture: ComponentFixture<unknown>): HTMLElement {
  const element: unknown = fixture.nativeElement;
  if (!(element instanceof HTMLElement)) {
    throw new Error('The fixture has no root element');
  }
  return element;
}

function inputOf(fixture: ComponentFixture<unknown>, selector: string): HTMLInputElement {
  const element: Element | null = root(fixture).querySelector(selector);
  if (!(element instanceof HTMLInputElement)) {
    throw new Error(`No input matches ${selector}`);
  }
  return element;
}
