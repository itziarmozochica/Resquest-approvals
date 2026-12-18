import { provideZonelessChangeDetection, type Type } from '@angular/core';
import { TestBed, type ComponentFixture } from '@angular/core/testing';

import { IgntIconComponent } from '@ignite/icon';
import { MockProvider } from 'ng-mocks';

import { IgntIconButtonComponent } from '../../actions/icon-button/icon-button.component';
import { I18N_LOCALE } from '../../core/tokens/i18n-locale.token';
import { MockIgntIconComponent } from '../calendar/mocks/ignt-icon.component.mock';
import { IgntFormFieldComponent } from '../form-field/form-field.component';
import { InputDateHostComponent } from './mocks/input-date-host.component.mock';

export interface InputDateRenderOptions {
  isReadonly?: boolean;
  max?: string;
  min?: string;
  today?: string;
  value?: string;
}

let isCoarsePointer = false;

/**
 * Sets the browser date to 24 November 2026, a mouse as the pointer and English (United Kingdom) as the language, and
 * configures the hosts with the icons mocked.
 */
export async function configureInputDateTestBed(hosts: readonly Type<unknown>[] = [InputDateHostComponent]): Promise<void> {
  jest.setSystemTime(new Date('2026-11-24T10:00:00+01:00'));
  useCoarsePointer(false);
  Object.defineProperty(window, 'matchMedia', {
    configurable: true,
    value: jest.fn((query: string) => ({ matches: isCoarsePointer && query === '(pointer: coarse)' })),
  });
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

export function useCoarsePointer(isCoarse: boolean): void {
  isCoarsePointer = isCoarse;
}

export async function render(options: InputDateRenderOptions = {}): Promise<ComponentFixture<InputDateHostComponent>> {
  const fixture: ComponentFixture<InputDateHostComponent> = TestBed.createComponent(InputDateHostComponent);
  fixture.componentRef.setInput('isReadonly', options.isReadonly ?? false);
  fixture.componentRef.setInput('max', options.max);
  fixture.componentRef.setInput('min', options.min);
  fixture.componentRef.setInput('today', options.today);
  const host: InputDateHostComponent = fixture.componentInstance;
  host.control.setValue(options.value ?? '');
  await fixture.whenStable();
  return fixture;
}

export async function renderBoundHost<T>(host: Type<T>): Promise<ComponentFixture<T>> {
  const fixture: ComponentFixture<T> = TestBed.createComponent(host);
  await fixture.whenStable();
  return fixture;
}

export function dateInput(fixture: ComponentFixture<unknown>): HTMLInputElement {
  const element: Element | null = root(fixture).querySelector('input[type="date"]');
  if (!(element instanceof HTMLInputElement)) {
    throw new Error('No date input');
  }
  return element;
}

export function calendarIcon(fixture: ComponentFixture<unknown>): HTMLElement {
  const element: HTMLElement | null = root(fixture).querySelector<HTMLElement>('ignt-form-field ignt-icon');
  if (element === null) {
    throw new Error('No calendar icon');
  }
  return element;
}

export function calendar(): HTMLElement | null {
  return document.querySelector<HTMLElement>('ignt-input-date-panel ignt-calendar');
}

export function panel(): HTMLElement | null {
  return document.querySelector<HTMLElement>('ignt-input-date-panel');
}

export function shownMonth(): string {
  return document.querySelector('ignt-input-date-panel .ignt-calendar__heading')?.textContent.trim() ?? '';
}

export function day(name: string): HTMLElement {
  const element: HTMLElement | null = document.querySelector<HTMLElement>(`ignt-input-date-panel td[aria-label="${name}"]`);
  if (element === null) {
    throw new Error(`No day is named ${name}`);
  }
  return element;
}

export function todayButton(): HTMLButtonElement {
  const element: HTMLButtonElement | null = document.querySelector<HTMLButtonElement>(
    'ignt-input-date-panel .ignt-calendar__presets button',
  );
  if (element === null) {
    throw new Error('No Today button');
  }
  return element;
}

export function errorText(fixture: ComponentFixture<unknown>): string {
  return root(fixture).querySelector('[role="alert"]')?.textContent.trim() ?? '';
}

export function focusedName(): string | null | undefined {
  return document.activeElement?.getAttribute('aria-label');
}

export async function openWithClick(fixture: ComponentFixture<unknown>): Promise<void> {
  dateInput(fixture).focus();
  dateInput(fixture).click();
  await fixture.whenStable();
}

export async function pickDay(fixture: ComponentFixture<unknown>, name: string): Promise<void> {
  day(name).click();
  await fixture.whenStable();
}

export async function press(fixture: ComponentFixture<unknown>, target: HTMLElement, key: string, altKey: boolean = false): Promise<void> {
  target.dispatchEvent(new KeyboardEvent('keydown', { altKey, bubbles: true, cancelable: true, key }));
  await fixture.whenStable();
}

export async function type(fixture: ComponentFixture<unknown>, value: string): Promise<void> {
  dateInput(fixture).value = value;
  dateInput(fixture).dispatchEvent(new Event('input', { bubbles: true }));
  await fixture.whenStable();
}

export async function leave(fixture: ComponentFixture<unknown>): Promise<void> {
  dateInput(fixture).dispatchEvent(new Event('blur'));
  await fixture.whenStable();
}

export function root(fixture: ComponentFixture<unknown>): HTMLElement {
  const element: unknown = fixture.nativeElement;
  if (!(element instanceof HTMLElement)) {
    throw new Error('The fixture has no root element');
  }
  return element;
}
