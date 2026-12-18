import { defineConfig } from 'eslint/config';

import { jsRecommendedConfig, jsStrictConfig } from './js-config.mjs';

export const esmRecommendedConfig = defineConfig([
  {
    extends: [jsRecommendedConfig],
    rules: {
      ...getEsmCommonRules(),
    },
  },
]);

export const esmStrictConfig = defineConfig([
  {
    extends: [jsStrictConfig],
    rules: {
      ...getEsmCommonRules(),
    },
  },
]);

/**
 * Get ESM common rules
 *
 * @returns {ESLintRules}
 */
function getEsmCommonRules() {
  return {
    'no-undef': 'off',
    'no-console': 'off',
  };
}
