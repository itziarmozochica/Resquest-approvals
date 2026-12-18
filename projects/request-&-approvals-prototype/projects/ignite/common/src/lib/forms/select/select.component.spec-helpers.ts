import { provideZonelessChangeDetection } from '@angular/core';
import { TestBed, type ComponentFixture } from '@angular/core/testing';

import { IgntIconComponent } from '@ignite/icon';

import { IgntIconButtonComponent } from '../../actions/icon-button/icon-button.component';
import { IgntSpinnerComponent } from '../../communication/spinner/spinner.component';
import { IgntFormFieldFooterComponent } from '../form-field/components/footer/form-field-footer.component';
import { IgntFormFieldLabelComponent } from '../form-field/components/label/form-field-label.component';
import { IgntFormFieldComponent } from '../form-field/form-field.component';
import { MockIgntIconComponent } from '../form-field/form-field.component.spec-helpers';
import { IgntSelectOptionComponent } from './components/select-option/select-option.component';
import { IgntSelectPanelFooterComponent } from './components/select-panel-footer/select-panel-footer.component';
import type { IgntSelectOptions } from './models/select.model';
import { IgntSelectComponent } from './select.component';

export const cityOptionsMock: IgntSelectOptions<string> = [
  { label: 'Barcelona', value: 'barcelona' },
  { label: 'Madrid', value: 'madrid' },
  { label: 'Malaga', value: 'malaga' },
  { disabled: true, disabledReason: 'Sold out', label: 'Bilbao', value: 'bilbao' },
];

export const languageOptionsMock: IgntSelectOptions<string> = [
  { label: 'English', value: 'english' },
  { label: 'Spanish', value: 'spanish' },
  { label: 'Catalan', value: 'catalan' },
  { label: 'French', value: 'french' },
];

export const ticketOptionsMock: IgntSelectOptions<string> = [
  { label: 'Free', value: 'free' },
  { disabled: true, label: 'Paid', value: 'paid' },
  { label: 'Shops', value: 'shops' },
];

export const richOptionsMock: IgntSelectOptions<string> = [
  {
    description: 'Fridays at 21:00',
    icon: { name: 'music', variant: 'light' },
    label: 'Jazz Night',
    tag: { color: 'purple', label: 'New' },
    value: 'jazz',
  },
  { disabled: true, disabledReason: 'Sold out', label: 'Family pack', value: 'family' },
];

export const groupedOptionsMock: IgntSelectOptions<string> = [
  {
    label: 'Spain',
    options: [
      { label: 'Madrid', value: 'madrid' },
      { label: 'Bilbao', value: 'bilbao' },
    ],
  },
  { label: 'Portugal', options: [{ label: 'Lisbon', value: 'lisbon' }] },
  { label: 'France', options: [] },
];

export function getActiveOptionText(fixture: ComponentFixture<unknown>): string {
  const id: string | null = getField(fixture).getAttribute('aria-activedescendant');
  return (
    document
      .getElementById(id ?? '')
      ?.querySelector('.ignt-select-option__label')
      ?.textContent.trim() ?? ''
  );
}

export function getChevron(fixture: ComponentFixture<unknown>): string | null {
  return getHost(fixture).querySelector('.ignt-select__chevron [data-icon]')?.getAttribute('data-icon') ?? null;
}

export function getClearButton(fixture: ComponentFixture<unknown>): HTMLButtonElement | null {
  return getHost(fixture).querySelector('.ignt-select__clear button');
}

export function getField(fixture: ComponentFixture<unknown>): HTMLButtonElement {
  return query(getHost(fixture), '[role="combobox"]', HTMLButtonElement);
}

export function getListbox(): HTMLElement | null {
  return document.querySelector('[role="listbox"]');
}

export function getOption(label: string): HTMLElement {
  const option: Element | undefined = Array.from(document.querySelectorAll('[role="option"]')).find(
    (element: Element) => element.querySelector('.ignt-select-option__label')?.textContent.trim() === label,
  );
  if (!(option instanceof HTMLElement)) {
    throw new Error(`No option is labelled ${label}`);
  }
  return option;
}

export function press(fixture: ComponentFixture<unknown>, key: string): void {
  getField(fixture).dispatchEvent(new KeyboardEvent('keydown', { bubbles: true, cancelable: true, key }));
}

export function query<T extends Element>(root: ParentNode, selector: string, type: abstract new () => T): T {
  const element: Element | null = root.querySelector(selector);
  if (!(element instanceof type)) {
    throw new Error(`No element matches ${selector}`);
  }
  return element;
}

export function getHost(fixture: ComponentFixture<unknown>): HTMLElement {
  const host: unknown = fixture.nativeElement;
  if (!(host instanceof HTMLElement)) {
    throw new Error('The fixture has no host element');
  }
  return host;
}

export async function setUpSelectTestBed(): Promise<void> {
  TestBed.configureTestingModule({ providers: [provideZonelessChangeDetection()] });
  for (const component of [
    IgntIconButtonComponent,
    IgntFormFieldComponent,
    IgntFormFieldFooterComponent,
    IgntFormFieldLabelComponent,
    IgntSelectComponent,
    IgntSelectOptionComponent,
    IgntSelectPanelFooterComponent,
    IgntSpinnerComponent,
  ]) {
    TestBed.overrideComponent(component, { add: { imports: [MockIgntIconComponent] }, remove: { imports: [IgntIconComponent] } });
  }
  await TestBed.compileComponents();
}
