import { provideZonelessChangeDetection, signal, type Type } from '@angular/core';
import { TestBed, type ComponentFixture } from '@angular/core/testing';

import { IgntIconComponent } from '@ignite/icon';
import { MockProvider } from 'ng-mocks';

import { IgntIconButtonComponent } from '../../actions/icon-button/icon-button.component';
import type { I18nDirection } from '../../core/models/i18n-direction.model';
import { I18N_DIRECTION } from '../../core/tokens/i18n-direction.token';
import { I18N_LOCALE } from '../../core/tokens/i18n-locale.token';
import { MockIgntIconComponent } from '../calendar/mocks/ignt-icon.component.mock';
import { IgntFormFieldComponent } from '../form-field/form-field.component';
import { InputDateTimeHostComponent } from './mocks/input-date-time-host.component.mock';

export interface HorizontalSpan {
  left: number;
  right: number;
}

export interface InputDateTimeRenderOptions {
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
export async function configureInputDateTimeTestBed(
  hosts: readonly Type<unknown>[] = [InputDateTimeHostComponent],
  direction: I18nDirection = 'ltr',
): Promise<void> {
  jest.setSystemTime(new Date('2026-11-24T10:00:00+01:00'));
  useCoarsePointer(false);
  jest.spyOn(navigator, 'language', 'get').mockImplementation(() => 'en-GB');
  Object.defineProperty(window, 'matchMedia', {
    configurable: true,
    value: jest.fn((query: string) => ({ matches: isCoarsePointer && query === '(pointer: coarse)' })),
  });
  hosts.forEach((host: Type<unknown>) => {
    TestBed.overrideComponent(host, { add: { providers: [MockProvider(I18N_LOCALE, 'en-GB', 'useValue')] } });
  });
  await TestBed.configureTestingModule({
    imports: [...hosts],
    providers: [provideZonelessChangeDetection(), MockProvider(I18N_DIRECTION, signal(direction), 'useValue')],
  })
    .overrideComponent(IgntIconButtonComponent, { add: { imports: [MockIgntIconComponent] }, remove: { imports: [IgntIconComponent] } })
    .overrideComponent(IgntFormFieldComponent, { add: { imports: [MockIgntIconComponent] }, remove: { imports: [IgntIconComponent] } })
    .compileComponents();
}

export function useCoarsePointer(isCoarse: boolean): void {
  isCoarsePointer = isCoarse;
}

export async function render(options: InputDateTimeRenderOptions = {}): Promise<ComponentFixture<InputDateTimeHostComponent>> {
  const fixture: ComponentFixture<InputDateTimeHostComponent> = TestBed.createComponent(InputDateTimeHostComponent);
  fixture.componentRef.setInput('isReadonly', options.isReadonly ?? false);
  fixture.componentRef.setInput('max', options.max);
  fixture.componentRef.setInput('min', options.min);
  fixture.componentRef.setInput('today', options.today);
  fixture.componentInstance.control.setValue(options.value ?? '');
  await fixture.whenStable();
  return fixture;
}

export async function renderHost<T>(host: Type<T>): Promise<ComponentFixture<T>> {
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

export function find(parent: ParentNode, selector: string): HTMLElement {
  const element: HTMLElement | null = parent.querySelector<HTMLElement>(selector);
  if (element === null) {
    throw new Error(`Nothing matches ${selector}`);
  }
  return element;
}

export function dateInput(fixture: ComponentFixture<unknown>, index: number = 0): HTMLInputElement {
  return inputs(fixture, 'date')[index];
}

export function timeInput(fixture: ComponentFixture<unknown>, index: number = 0): HTMLInputElement {
  return inputs(fixture, 'time')[index];
}

export function divider(fixture: ComponentFixture<unknown>): HTMLElement {
  return find(root(fixture), '[aria-hidden="true"]:empty');
}

export function calendar(): HTMLElement | null {
  return document.querySelector<HTMLElement>('ignt-input-date-panel ignt-calendar');
}

export function timePicker(): HTMLElement | null {
  return document.querySelector<HTMLElement>('ignt-input-time-panel ignt-time-picker');
}

export function day(name: string): HTMLElement {
  return find(document, `ignt-input-date-panel td[aria-label="${name}"]`);
}

export function timeOption(column: string, label: string): HTMLButtonElement {
  const option: HTMLButtonElement | undefined = Array.from(
    document.querySelectorAll<HTMLButtonElement>(`ignt-input-time-panel [data-column="${column}"] button`),
  ).find((button: HTMLButtonElement) => button.textContent.trim() === label);
  if (option === undefined) {
    throw new Error(`No option ${label} in the ${column} column`);
  }
  return option;
}

export function errorText(fixture: ComponentFixture<unknown>, index: number = 0): string {
  return Array.from(root(fixture).querySelectorAll('[role="alert"]')).at(index)?.textContent.trim() ?? '';
}

export async function click(fixture: ComponentFixture<unknown>, element: HTMLElement): Promise<void> {
  if (element instanceof HTMLInputElement) {
    element.focus();
  }
  element.click();
  await fixture.whenStable();
}

/**
 * Lays the parts out along the box: where the date input and the time part (divider and time) start and end.
 */
export function placeParts(fixture: ComponentFixture<unknown>, date: HorizontalSpan, time: HorizontalSpan): void {
  jest.spyOn(dateInput(fixture), 'getBoundingClientRect').mockReturnValue(new DOMRect(date.left, 0, date.right - date.left, 0));
  jest
    .spyOn(find(root(fixture), '.ignt-input-date-time__time'), 'getBoundingClientRect')
    .mockReturnValue(new DOMRect(time.left, 0, time.right - time.left, 0));
}

/**
 * Clicks the field's box, outside the inputs, at a horizontal position.
 */
export async function clickBoxAt(fixture: ComponentFixture<unknown>, clientX: number): Promise<void> {
  find(root(fixture), '.ignt-form-field__box').dispatchEvent(new MouseEvent('click', { bubbles: true, clientX }));
  await fixture.whenStable();
}

export async function pick(fixture: ComponentFixture<unknown>, element: HTMLElement): Promise<void> {
  element.click();
  await fixture.whenStable();
}

/**
 * Types a whole value, as the browser reports it once every segment is filled. `''` with `isHalfTyped` stands for
 * segments left half filled: the input reports no value and a bad input.
 */
export async function type(
  fixture: ComponentFixture<unknown>,
  element: HTMLInputElement,
  value: string,
  isHalfTyped = false,
): Promise<void> {
  element.value = value;
  Object.defineProperty(element, 'validity', { configurable: true, value: { badInput: isHalfTyped } });
  if (isHalfTyped) {
    clearBadInputOnWrite(element);
  }
  element.dispatchEvent(new Event('input', { bubbles: true }));
  await fixture.whenStable();
}

export async function leave(fixture: ComponentFixture<unknown>, element: HTMLInputElement): Promise<void> {
  element.focus();
  element.blur();
  await fixture.whenStable();
}

function inputs(fixture: ComponentFixture<unknown>, inputType: string): HTMLInputElement[] {
  return Array.from(root(fixture).querySelectorAll<HTMLInputElement>(`input[type="${inputType}"]`));
}

/**
 * A browser clears the segments of a half typed input once its value is written; this stands in for it.
 */
function clearBadInputOnWrite(element: HTMLInputElement): void {
  const valueProperty: PropertyDescriptor | undefined = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value');
  Object.defineProperty(element, 'value', {
    configurable: true,
    get: (): string => String(valueProperty?.get?.call(element)),
    set: (value: string): void => {
      valueProperty?.set?.call(element, value);
      Object.defineProperty(element, 'validity', { configurable: true, value: { badInput: false } });
    },
  });
}
