import { noInlineEventHandlerRule } from './rules/no-inline-event-handler.mjs';
import { noRestrictedAttrValuesRule } from './rules/no-restricted-attr-values.mjs';
import { noRestrictedTagsRule } from './rules/no-restricted-tags.mjs';
import { requireAttrsRule } from './rules/require-attrs.mjs';

/**
 * This plugin is a copy of @html-eslint/eslint-plugin.
 * We copied some rules over to our own plugin so they can be used along with the Angular ESLint Template plugin/parser.
 *
 * @see https://github.com/angular-eslint/angular-eslint/blob/77943ba54314f3414b326a96d9a519c2f314e3dd/docs/WRITING_CUSTOM_RULES.md#creating-an-html-template-rule
 * @see https://github.com/yeonjuan/html-eslint/blob/main/packages/eslint-plugin/lib/rules
 */
export default {
  meta: {
    name: 'html-template',
  },
  rules: {
    'no-inline-event-handler': noInlineEventHandlerRule,
    'no-restricted-attr-values': noRestrictedAttrValuesRule,
    'no-restricted-tags': noRestrictedTagsRule,
    'require-attrs': requireAttrsRule,
  },
};
