import htmlTemplatePlugin from '../../plugins/html-template/index.mjs';

const noRestrictedTags = htmlTemplatePlugin.rules['no-restricted-tags'];
const requireAttrs = htmlTemplatePlugin.rules['require-attrs'];
const noRestrictedAttrValues = htmlTemplatePlugin.rules['no-restricted-attr-values'];

/**
 * Map of native-element deprecation IDs to their underlying base rule.
 * Each ID becomes an alias rule under the `fz-template` virtual plugin so
 * reports keep a stable, per-deprecation rule ID.
 */
export const nativeElementBaseRules = {
  'no-native-table': noRestrictedTags,
  'no-native-input': noRestrictedTags,
  'no-native-nav': noRestrictedTags,
  'no-native-select': noRestrictedTags,
  'no-native-textarea': noRestrictedTags,
  'no-native-button': requireAttrs,
  'no-aria-tabs': noRestrictedAttrValues,
  'no-legacy-table-class': noRestrictedAttrValues,
};

export const nativeElementRuleIds = Object.keys(nativeElementBaseRules);

export const getNativeElementRuleDefinitions = deprecationsSeverity => ({
  'fz-template/no-native-table': [
    deprecationsSeverity,
    {
      tagPatterns: ['^table$'],
      message: 'Use Ignite Design System instead of custom tags.',
    },
  ],
  'fz-template/no-native-input': [
    deprecationsSeverity,
    {
      tagPatterns: ['^input$'],
      message: 'Use Ignite Design System input instead of custom input.',
    },
  ],
  'fz-template/no-native-nav': [
    deprecationsSeverity,
    {
      tagPatterns: ['^nav$'],
      message: 'Use Ignite Design System nav instead of custom nav.',
    },
  ],
  'fz-template/no-native-select': [
    deprecationsSeverity,
    {
      tagPatterns: ['^select$'],
      message: 'Use Ignite Design System select instead of custom select.',
    },
  ],
  'fz-template/no-native-textarea': [
    deprecationsSeverity,
    {
      tagPatterns: ['^textarea$'],
      message: 'Use Ignite Design System textarea instead of custom textarea.',
    },
  ],
  'fz-template/no-native-button': [
    deprecationsSeverity,
    {
      tag: 'button',
      attr: ['igntButton', 'ignt-icon-button'],
      message: 'Use Ignite Design System button instead of custom button.',
    },
  ],
  'fz-template/no-aria-tabs': [
    deprecationsSeverity,
    {
      attrPatterns: ['^role$'],
      attrValuePatterns: ['^(tabpanel|tablist|tab)$'],
      message: 'Use Ignite Design System tabs instead of custom tabs.',
    },
  ],
  'fz-template/no-legacy-table-class': [
    deprecationsSeverity,
    {
      attrPatterns: ['^class$'],
      attrValuePatterns: ['(^|\\s)ignt-table'],
      message: 'Use Ignite Design System table instead of a hand-written ignt-table class.',
    },
  ],
});
