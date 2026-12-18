import { defineConfig } from 'eslint/config';

import { isEnforcementEnabled } from '../../utils.mjs';
import { getInlineEventHandlerRuleDefinitions, inlineEventHandlerBaseRules } from './inline-event-handlers.mjs';
import { getNativeElementRuleDefinitions, nativeElementBaseRules } from './native-elements.mjs';

const deprecationsSeverity = isEnforcementEnabled() ? 'error' : 'warn';

const fzTemplateBaseRules = {
  ...inlineEventHandlerBaseRules,
  ...nativeElementBaseRules,
};

export const htmlInlineEventHandlers = defineConfig([
  {
    plugins: {
      'fz-template': {
        rules: fzTemplateBaseRules,
      },
    },
    rules: {
      ...getInlineEventHandlerRuleDefinitions(),
    },
  },
]);

export default defineConfig([
  ...htmlInlineEventHandlers,
  {
    rules: {
      ...getNativeElementRuleDefinitions(deprecationsSeverity),
    },
  },
]);
