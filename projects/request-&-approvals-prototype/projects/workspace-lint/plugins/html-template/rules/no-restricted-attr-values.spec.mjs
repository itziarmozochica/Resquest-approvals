import { noRestrictedAttrValuesRule } from './no-restricted-attr-values.mjs';
import { createTemplateRuleTester } from './rule-tester.mjs';

const ruleTester = createTemplateRuleTester();

ruleTester.run('no-restricted-attr-values', noRestrictedAttrValuesRule, {
  valid: [
    {
      code: '<section role="region"></section>',
      options: [
        {
          attrPatterns: ['role'],
          attrValuePatterns: ['tabpanel', 'tablist', 'tab'],
          message: 'Use Ignite Design System tabs instead of custom tabs.',
        },
      ],
    },
    {
      code: '<div class="alert-neutral"></div>',
      options: [
        {
          attrPatterns: ['class'],
          attrValuePatterns: ['alert-danger', 'alert-success', 'alert-warning', 'alert-info'],
          message: 'Use Ignite Design System alert instead of custom alert.',
        },
      ],
    },
  ],
  invalid: [
    {
      code: '<div role="tablist"></div>',
      errors: [{ message: 'Use Ignite Design System tabs instead of custom tabs.' }],
      options: [
        {
          attrPatterns: ['role'],
          attrValuePatterns: ['tabpanel', 'tablist', 'tab'],
          message: 'Use Ignite Design System tabs instead of custom tabs.',
        },
      ],
    },
    {
      code: '<div class="alert alert-danger"></div>',
      errors: [{ message: 'Use Ignite Design System alert instead of custom alert.' }],
      options: [
        {
          attrPatterns: ['class'],
          attrValuePatterns: ['alert-danger', 'alert-success', 'alert-warning', 'alert-info'],
          message: 'Use Ignite Design System alert instead of custom alert.',
        },
      ],
    },
  ],
});
