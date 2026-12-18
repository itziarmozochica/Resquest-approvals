import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import type { ComponentFixture } from '@angular/core/testing';
import { By } from '@angular/platform-browser';

import type { IgntIconName } from '@ignite/icon';

@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  selector: 'ignt-icon',
  template: '<i [attr.data-icon]="name()"></i>',
})
export class MockIgntIconComponent {
  readonly fixedWidth = input(false);
  readonly name = input<IgntIconName | undefined>(undefined);
  readonly size = input<string>('');
  readonly spin = input(false);
  readonly variant = input<string>('');
}

export function query<T extends Element>(fixture: ComponentFixture<unknown>, selector: string, type: abstract new () => T): T {
  const element: unknown = fixture.debugElement.query(By.css(selector)).nativeElement;
  if (!(element instanceof type)) {
    throw new Error(`No element matches ${selector}`);
  }
  return element;
}

export function getField(fixture: ComponentFixture<unknown>): HTMLElement {
  return query(fixture, 'ignt-form-field', HTMLElement);
}

export function getInput(fixture: ComponentFixture<unknown>): HTMLInputElement {
  return query(fixture, '[igntInput]', HTMLInputElement);
}

export function getText(fixture: ComponentFixture<unknown>, selector: string): string {
  return query(fixture, selector, HTMLElement).textContent.trim();
}

export function typeInto(fixture: ComponentFixture<unknown>, value: string): void {
  const element: HTMLInputElement = getInput(fixture);
  element.value = value;
  element.dispatchEvent(new Event('input'));
}
