import eslintConfigPrettier from 'eslint-config-prettier';
import jestPlugin from 'eslint-plugin-jest';
import perfectionist from 'eslint-plugin-perfectionist';
import { defineConfig } from 'eslint/config';
import tseslint from 'typescript-eslint';

import { jsRecommendedConfig, jsStrictConfig } from './js-config.mjs';

export const tsRecommendedConfig = defineConfig([
  {
    extends: [jsRecommendedConfig, tseslint.configs.recommended],
    rules: {
      ...getTsCommonRules(),
    },
  },

  // Disabled rules in favor of Prettier
  eslintConfigPrettier,

  // Perfectionist
  getPerfectionistCommonConfig('warn'),
]);

export const tsStrictConfig = defineConfig([
  {
    extends: [jsStrictConfig, tseslint.configs.all],
    rules: {
      ...getTsCommonRules(),
      '@typescript-eslint/no-use-before-define': [
        'error',
        {
          functions: false,
          classes: true,
          variables: true,
          allowNamedExports: false,
          enums: true,
          typedefs: true,
          ignoreTypeReferences: true,
        },
      ],
      '@typescript-eslint/strict-boolean-expressions': ['error', { allowNullableBoolean: true }],
      '@typescript-eslint/switch-exhaustiveness-check': ['error', { considerDefaultExhaustiveForUnions: true }],
      '@typescript-eslint/no-deprecated': 'warn',
      '@typescript-eslint/no-magic-numbers': 'off',
      '@typescript-eslint/explicit-function-return-type': ['error', { allowExpressions: true }],
      '@typescript-eslint/no-unused-vars': [
        'error',
        {
          argsIgnorePattern: '^_',
        },
      ],
      '@typescript-eslint/no-extraneous-class': ['error', { allowWithDecorator: true }],
      '@typescript-eslint/max-params': ['error', { max: 4 }],
    },
  },

  // Disabled rules in favor of Prettier
  eslintConfigPrettier,

  // Jest
  {
    files: ['**/*.spec.ts'],
    plugins: { jest: jestPlugin },
    rules: {
      '@typescript-eslint/unbound-method': 'off',
      'jest/unbound-method': 'error',
      '@typescript-eslint/init-declarations': 'off',
      'max-classes-per-file': 'off',
    },
  },

  // Perfectionist
  getPerfectionistCommonConfig(),
]);

/**
 * Get TS common rules
 *
 * @returns {ESLintRules}
 */
function getTsCommonRules() {
  return {
    /** 👇 @typescript-eslint version is used instead because they conflict between each other */
    'no-unused-vars': 'off',
    'no-undef': 'off',
    'no-dupe-class-members': 'off',
    'no-redeclare': 'off',
    /** 👆 */
    '@typescript-eslint/explicit-member-accessibility': [
      'warn',
      {
        accessibility: 'no-public',
      },
    ],
    '@typescript-eslint/no-empty-object-type': ['error', { allowInterfaces: 'with-single-extends' }],
    '@typescript-eslint/naming-convention': [
      'error',
      {
        selector: 'parameterProperty',
        format: ['camelCase'],
      },
    ],
    '@typescript-eslint/no-inferrable-types': [
      'error',
      {
        ignoreParameters: true,
      },
    ],
    '@typescript-eslint/no-unsafe-type-assertion': 'off',
    '@typescript-eslint/class-methods-use-this': 'off',
    '@typescript-eslint/prefer-destructuring': 'off',
    '@typescript-eslint/member-ordering': 'off', // Handled by Perfectionist
    '@typescript-eslint/no-unnecessary-boolean-literal-compare': 'off',
    '@typescript-eslint/prefer-readonly-parameter-types': 'off',
  };
}

/**
 * Get Perfectionist config
 *
 * @param {'warn'|'error'} severity
 * @returns {ESLintConfig}
 */
function getPerfectionistCommonConfig(severity = 'error') {
  return {
    plugins: {
      perfectionist,
    },
    rules: {
      'perfectionist/sort-classes': [
        severity,
        {
          type: 'alphabetical',
          order: 'asc',
          ignoreCase: true,
          customGroups: [
            {
              elementValuePattern: '\\binput\\.required\\s*[<(]',
              groupName: 'input-required',
            },
            {
              elementValuePattern: '\\binput\\s*[<(]',
              groupName: 'input',
            },
            {
              elementValuePattern: '\\bmodel\\.required\\s*[<(]',
              groupName: 'model-required',
            },
            {
              elementValuePattern: '\\bmodel\\s*[<(]',
              groupName: 'model',
            },
            {
              elementValuePattern: '\\boutput\\s*[<(]',
              groupName: 'output',
            },
          ],
          groups: [
            'model-required',
            'input-required',
            'model',
            'input',
            'output',
            'constructor',
            'abstract-method',
            'override-method',
            'method',
            'protected-method',
            'private-method',
          ],
        },
      ],
      'perfectionist/sort-interfaces': [
        'warn',
        {
          type: 'alphabetical',
          order: 'asc',
          ignoreCase: true,
          groups: [
            'required-index-signature',
            'optional-index-signature',
            'required-property',
            'optional-property',
            'required-method',
            'optional-method',
          ],
        },
      ],
      'perfectionist/sort-object-types': [
        'warn',
        {
          type: 'alphabetical',
          order: 'asc',
          ignoreCase: true,
          groups: [
            'required-index-signature',
            'optional-index-signature',
            'required-property',
            'optional-property',
            'required-method',
            'optional-method',
          ],
        },
      ],
      'perfectionist/sort-objects': [
        'warn',
        {
          type: 'alphabetical',
          order: 'asc',
          ignoreCase: true,
          groups: ['unknown', 'method'],
        },
      ],
      'perfectionist/sort-enums': [
        'warn',
        {
          type: 'alphabetical',
          order: 'asc',
          ignoreCase: true,
        },
      ],
    },
  };
}
