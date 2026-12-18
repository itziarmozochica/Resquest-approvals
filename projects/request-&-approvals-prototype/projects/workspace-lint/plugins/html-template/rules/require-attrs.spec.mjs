import { requireAttrsRule } from './require-attrs.mjs';
import { createTemplateRuleTester } from './rule-tester.mjs';

const ruleTester = createTemplateRuleTester();
const requireIgntButtonOption = {
  attr: 'igntButton',
  message: 'Use Ignite Design System button instead of custom button.',
  tag: 'button',
};

ruleTester.run('require-attrs', requireAttrsRule, {
  valid: [
    {
      code: '<button type="button" igntButton>Save</button>',
      options: [requireIgntButtonOption],
    },
    {
      code: '<button type="button" [igntButton]="true">Save</button>',
      options: [requireIgntButtonOption],
    },
    {
      code: '<a href="/dashboard">Dashboard</a>',
      options: [requireIgntButtonOption],
    },
  ],
  invalid: [
    {
      code: '<button type="button">Save</button>',
      errors: [{ message: 'Use Ignite Design System button instead of custom button.' }],
      options: [requireIgntButtonOption],
    },
  ],
});
