import { join } from 'node:path';

import { fv } from '../plugins/styles/no-unknown-custom-properties.mjs';

/**
 * The Stylelint config every package extends from its own `stylelint.config.mjs`, like the ESLint configs beside it.
 * Paths in it resolve from this file.
 */
export default {
  plugins: ['stylelint-prettier', fv.plugin],
  extends: ['stylelint-config-recommended-scss'],
  rules: {
    'at-rule-disallowed-list': ['debug'],
    'at-rule-no-vendor-prefix': true,
    'color-named': 'never',
    'declaration-block-single-line-max-declarations': 1,
    'function-url-quotes': 'always',
    'length-zero-no-unit': true,
    'media-feature-name-no-vendor-prefix': true,
    'property-no-vendor-prefix': true,
    'rule-empty-line-before': [
      'always-multi-line',
      {
        except: ['first-nested'],
        ignore: ['after-comment'],
      },
    ],
    'scss/at-function-pattern': '^[a-z]+([a-z0-9-]+[a-z0-9]+)?$',
    'scss/at-import-partial-extension-disallowed-list': ['scss'],
    'scss/dollar-variable-colon-space-after': 'always',
    'scss/dollar-variable-colon-space-before': 'never',
    'scss/dollar-variable-pattern': '^[_]?[a-z]+([a-z0-9-]+[a-z0-9]+)?$',
    'scss/percent-placeholder-pattern': '^[a-z]+([a-z0-9-]+[a-z0-9]+)?$',
    'scss/selector-no-redundant-nesting-selector': true,
    'selector-max-id': 0,
    'selector-no-vendor-prefix': true,
    'selector-pseudo-element-colon-notation': 'double',
    'shorthand-property-no-redundant-values': true,
    'value-no-vendor-prefix': true,
    'annotation-no-unknown': [
      true,
      {
        ignoreAnnotations: ['default'],
      },
    ],
    'prettier/prettier': true,
    'fz/no-unknown-fv-custom-properties': [
      true,
      { referenceFiles: [join(import.meta.dirname, '../../ignite/theme/dist/web/brands/*.css')] },
    ],
    'selector-class-pattern': [
      '^(?:(?:o|c|u|t|s|is|has|_|js|qa)-)?[a-zA-Z0-9]+(?:-[a-zA-Z0-9]+)*(?:__[a-zA-Z0-9]+(?:-[a-zA-Z0-9]+)*)?(?:--[a-zA-Z0-9]+(?:-[a-zA-Z0-9]+)*)?(?:\\[.+\\])?$',
      {
        severity: 'warning',
      },
    ],
    'font-family-no-missing-generic-family-keyword': null,
    'no-descending-specificity': null,
    'scss/at-rule-no-unknown': [
      true,
      {
        ignoreAtRules: ['starting-style'],
      },
    ],
    'scss/no-global-function-names': null,
    'scss/operator-no-newline-after': null,
    'scss/operator-no-newline-before': null,
    'no-invalid-position-at-import-rule': null,
    'unit-no-unknown': [
      true,
      {
        ignoreUnits: ['dvh'],
      },
    ],
    'property-no-unknown': [
      true,
      {
        ignoreProperties: ['aspect-ratio'],
      },
    ],
    'selector-pseudo-element-no-unknown': [
      true,
      {
        ignorePseudoElements: ['ng-deep'],
      },
    ],
    'property-disallowed-list': [
      [
        'margin-left',
        'margin-right',
        'padding-left',
        'padding-right',
        'border-left',
        'border-right',
        'border-left-width',
        'border-right-width',
        'border-left-style',
        'border-right-style',
        'border-left-color',
        'border-right-color',
        'border-top-left-radius',
        'border-top-right-radius',
        'border-bottom-left-radius',
        'border-bottom-right-radius',
        'left',
        'right',
      ],
      {
        severity: 'warning',
        message:
          'Use CSS logical properties for RTL support. See: margin-inline-start/end, padding-inline-start/end, inset-inline-start/end, border-inline-start/end, border-start-start-radius, etc.',
      },
    ],
    'declaration-property-value-disallowed-list': [
      {
        'text-align': ['left', 'right'],
      },
      {
        severity: 'warning',
        message: "Use 'text-align: start' or 'text-align: end' for RTL support instead of 'left' or 'right'.",
      },
    ],
  },
};
