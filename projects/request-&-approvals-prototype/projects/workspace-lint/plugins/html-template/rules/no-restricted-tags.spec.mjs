import { noRestrictedTagsRule } from './no-restricted-tags.mjs';
import { createTemplateRuleTester } from './rule-tester.mjs';

const ruleTester = createTemplateRuleTester();

ruleTester.run('no-restricted-tags', noRestrictedTagsRule, {
  valid: ['<ignt-table></ignt-table>', '<app-table-wrapper></app-table-wrapper>'],
  invalid: [
    {
      code: '<table><tr><td>Legacy</td></tr></table>',
      errors: [{ message: 'Use Ignite Design System instead of custom tags.' }],
      options: [
        {
          message: 'Use Ignite Design System instead of custom tags.',
          tagPatterns: ['^table$'],
        },
      ],
    },
    {
      code: '<input type="text" />',
      errors: [{ message: 'Use Ignite Design System input instead of custom input.' }],
      options: [
        {
          message: 'Use Ignite Design System input instead of custom input.',
          tagPatterns: ['^input$'],
        },
      ],
    },
  ],
});
