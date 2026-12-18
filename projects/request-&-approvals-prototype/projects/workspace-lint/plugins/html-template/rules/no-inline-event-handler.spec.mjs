import { noInlineEventHandlerRule } from './no-inline-event-handler.mjs';
import { createTemplateRuleTester } from './rule-tester.mjs';

const ruleTester = createTemplateRuleTester();

ruleTester.run('no-inline-event-handler', noInlineEventHandlerRule, {
  valid: [
    {
      code: '<div (click)="togglePlanCell(kiosk.id)"></div>',
    },
    {
      code: '<form [formGroup]="form" (ngSubmit)="search()"></form>',
    },
    {
      code: '<input type="date" (focus)="showNativeDatePicker(field)" />',
    },
    {
      code: '<div class="only-in-mobile"></div>',
    },
    {
      code: '<app-onboarding onboarding="true"></app-onboarding>',
    },
    {
      code: '<div once="x" only="y"></div>',
    },
    {
      code: '<app-kiosk-setup [onsiteSetup]="onsiteSetupSelected"></app-kiosk-setup>',
    },
    {
      code: '<app-kiosk-setup [attr.data-onboarding]="step"></app-kiosk-setup>',
    },
  ],
  invalid: [
    {
      code: `<div onclick="classList.toggle('active')"></div>`,
      errors: [{ messageId: 'inlineEventHandler' }],
    },
    {
      code: '<form onsubmit="return false"></form>',
      errors: [{ messageId: 'inlineEventHandler' }],
    },
    {
      code: '<input type="date" onfocus="this.showPicker()" />',
      errors: [{ messageId: 'inlineEventHandler' }],
    },
    {
      code: `<div ONCLICK="alert('x')"></div>`,
      errors: [{ messageId: 'inlineEventHandler' }],
    },
    {
      code: '<div onclick></div>',
      errors: [{ messageId: 'inlineEventHandler' }],
    },
    {
      code: '<div [onclick]="handler"></div>',
      errors: [{ messageId: 'inlineEventHandler' }],
    },
    {
      code: '<div [attr.onclick]="handler"></div>',
      errors: [{ messageId: 'inlineEventHandler' }],
    },
    {
      code: '<div bind-attr.onclick="handler"></div>',
      errors: [{ messageId: 'inlineEventHandler' }],
    },
    {
      code: `<div onclick="a()" onmouseover="b()"></div>`,
      errors: [{ messageId: 'inlineEventHandler' }, { messageId: 'inlineEventHandler' }],
    },
  ],
});
