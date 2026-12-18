import { LiveAnnouncer } from '@angular/cdk/a11y';
import { provideZonelessChangeDetection } from '@angular/core';
import { TestBed, type ComponentFixture } from '@angular/core/testing';

import { IgntIconComponent } from '@ignite/icon';
import { MockProvider } from 'ng-mocks';

import { IgntIconButtonComponent } from '../../actions/icon-button/icon-button.component';
import { IgntFormFieldComponent } from '../form-field/form-field.component';
import { MockIgntIconComponent } from '../form-field/form-field.component.spec-helpers';
import { IgntSelectOptionComponent } from '../select/components/select-option/select-option.component';
import { InputSearchHostComponent } from './mocks/input-search-host.component.mock';

export const announce: jest.Mock<Promise<void>, [unknown]> = jest.fn<Promise<void>, [unknown]>(async () => Promise.resolve());

export async function createHost(inputs: Readonly<Record<string, unknown>> = {}): Promise<ComponentFixture<InputSearchHostComponent>> {
  const fixture: ComponentFixture<InputSearchHostComponent> = TestBed.createComponent(InputSearchHostComponent);
  Object.entries(inputs).forEach(([name, value]: [string, unknown]) => {
    fixture.componentRef.setInput(name, value);
  });
  await fixture.whenStable();
  return fixture;
}

export async function createOpenHost(inputs: Readonly<Record<string, unknown>> = {}): Promise<ComponentFixture<InputSearchHostComponent>> {
  const fixture: ComponentFixture<InputSearchHostComponent> = await createHost(inputs);
  getInput().focus();
  await fixture.whenStable();
  return fixture;
}

export function getActiveLabel(): string | undefined {
  return document.getElementById(getInput().getAttribute('aria-activedescendant') ?? '')?.textContent.trim();
}

export function getClearButton(fixture: ComponentFixture<InputSearchHostComponent>): HTMLButtonElement | null {
  const host: unknown = fixture.nativeElement;
  return host instanceof HTMLElement ? host.querySelector<HTMLButtonElement>('button[aria-label="Clear"]') : null;
}

export function getInput(): HTMLInputElement {
  const element: HTMLElement | null = document.getElementById('city');
  if (!(element instanceof HTMLInputElement)) {
    throw new Error('The input is not rendered');
  }
  return element;
}

export function getListbox(): HTMLElement | null {
  return document.querySelector<HTMLElement>('[role="listbox"]');
}

export function getMatches(): readonly string[] {
  return Array.from(document.querySelectorAll<HTMLElement>('.ignt-select-option-label__match')).map(
    (match: HTMLElement) => match.textContent,
  );
}

export function getNewTag(): HTMLElement | null {
  return document.getElementById('city-new');
}

export function getOption(label: string): HTMLElement {
  const option: HTMLElement | undefined = getOptions().find((element: HTMLElement) => element.textContent.trim() === label);
  if (option === undefined) {
    throw new Error(`The option ${label} is not listed`);
  }
  return option;
}

export function getOptionLabels(): readonly string[] {
  return getOptions().map((option: HTMLElement) => option.textContent.trim());
}

export function getOptions(): readonly HTMLElement[] {
  return Array.from(document.querySelectorAll<HTMLElement>('[role="option"]'));
}

export function getOutsideButton(fixture: ComponentFixture<InputSearchHostComponent>): HTMLButtonElement {
  const host: unknown = fixture.nativeElement;
  const button: HTMLButtonElement | null =
    host instanceof HTMLElement ? host.querySelector<HTMLButtonElement>('[data-testid="outside"]') : null;
  if (button === null) {
    throw new Error('The outside button is not rendered');
  }
  return button;
}

export function getPanelText(): string | undefined {
  return getListbox()?.parentElement?.textContent.trim();
}

export function getSelectedLabels(): readonly string[] {
  return getOptions()
    .filter((option: HTMLElement) => option.getAttribute('aria-selected') === 'true')
    .map((option: HTMLElement) => option.textContent.trim());
}

export async function press(
  fixture: ComponentFixture<InputSearchHostComponent>,
  key: string,
  init: KeyboardEventInit = {},
): Promise<KeyboardEvent> {
  const event = new KeyboardEvent('keydown', { bubbles: true, cancelable: true, key, ...init });
  getInput().dispatchEvent(event);
  await fixture.whenStable();
  return event;
}

export async function type(fixture: ComponentFixture<InputSearchHostComponent>, text: string): Promise<void> {
  getInput().value = text;
  getInput().dispatchEvent(new Event('input', { bubbles: true }));
  await fixture.whenStable();
}

export async function waitForAttributeObserver(fixture: ComponentFixture<InputSearchHostComponent>): Promise<void> {
  await Promise.resolve();
  await fixture.whenStable();
}

export async function setUpInputSearchTestBed(): Promise<void> {
  TestBed.configureTestingModule({ providers: [provideZonelessChangeDetection(), MockProvider(LiveAnnouncer, { announce })] });
  announce.mockClear();
  for (const component of [IgntIconButtonComponent, IgntFormFieldComponent, IgntSelectOptionComponent]) {
    TestBed.overrideComponent(component, { add: { imports: [MockIgntIconComponent] }, remove: { imports: [IgntIconComponent] } });
  }
  await TestBed.compileComponents();
}
