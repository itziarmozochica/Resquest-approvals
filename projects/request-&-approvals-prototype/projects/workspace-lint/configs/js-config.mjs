import eslint from '@eslint/js';
import { defineConfig } from 'eslint/config';

export const jsRecommendedConfig = defineConfig([
  {
    linterOptions: {
      reportUnusedDisableDirectives: 'off',
    },
  },
  {
    extends: [eslint.configs.recommended],
    rules: {
      ...getJsCommonRules(),
    },
  },
]);

export const jsStrictConfig = defineConfig([
  {
    linterOptions: {
      reportUnusedDisableDirectives: 'off',
    },
  },
  {
    extends: [eslint.configs.all],
    rules: {
      ...getJsCommonRules(),
      'max-lines': ['error', { max: 500, skipBlankLines: true, skipComments: true }],
    },
  },
]);

/**
 * Get JS common rules
 *
 * @returns {ESLintRules}
 */
function getJsCommonRules() {
  return {
    'no-console': [
      'error',
      {
        allow: ['error', 'warn'],
      },
    ],
    'no-empty-function': [
      'error',
      {
        allow: ['constructors', 'arrowFunctions'],
      },
    ],
    'no-empty': ['error', { allowEmptyCatch: true }],
    'sort-imports': 'off', // Handled by Prettier
    'one-var': 'off',
    'new-cap': 'off',
    'no-ternary': 'off',
    'func-style': 'off',
    'sort-keys': 'off', // Handled by Perfectionist
    'max-lines-per-function': 'off',
    'max-statements': 'off',
    'capitalized-comments': 'off',
    'no-inline-comments': 'off',
    'no-undef': 'off',
    'no-undefined': 'off',
    'no-useless-assignment': 'off',
    'no-warning-comments': 'off',
  };
}
