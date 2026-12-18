import playwright from 'eslint-plugin-playwright';
import { defineConfig } from 'eslint/config';

import { isEnforcementEnabled } from '../utils.mjs';

const suppressedRulesSeverity = isEnforcementEnabled() ? 'error' : 'warn';

export default defineConfig([
  {
    extends: [playwright.configs['flat/recommended']],
    rules: {
      'no-console': 'off',
      'playwright/valid-title': 'off',
      'playwright/no-wait-for-timeout': suppressedRulesSeverity,
      'playwright/no-networkidle': suppressedRulesSeverity,
    },
  },
]);
