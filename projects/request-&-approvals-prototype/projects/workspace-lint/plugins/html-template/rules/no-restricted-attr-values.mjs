import { getTemplateParserServices } from '@angular-eslint/utils';

import { buildMatchers, getStaticAttributeValue, matchesAny } from './utils.mjs';

const MESSAGE_ID = 'restricted';

export const noRestrictedAttrValuesRule = {
  meta: {
    type: 'problem',
    docs: {
      description: 'Disallow specified static attribute values in Angular templates',
    },
    schema: {
      type: 'array',
      items: {
        type: 'object',
        required: ['attrPatterns', 'attrValuePatterns'],
        properties: {
          attrPatterns: {
            type: 'array',
            items: {
              type: 'string',
            },
          },
          attrValuePatterns: {
            type: 'array',
            items: {
              type: 'string',
            },
          },
          message: {
            type: 'string',
          },
        },
        additionalProperties: false,
      },
    },
    messages: {
      [MESSAGE_ID]: "'{{value}}' is restricted from being used.",
    },
  },
  create(context) {
    const parserServices = getTemplateParserServices(context);
    const checkers = context.options.map(option => ({
      attrMatchers: buildMatchers(option.attrPatterns),
      message: option.message,
      valueMatchers: buildMatchers(option.attrValuePatterns),
    }));

    // `@angular-eslint/template-parser` renamed this node from `Element$1` to `Element`
    // in v19. Both keys are registered so the rule fires on either parser version.
    const checkElement = node => {
      for (const attribute of node.attributes) {
        const value = getStaticAttributeValue(attribute);
        const matched = checkers.find(
          checker => matchesAny(attribute.name, checker.attrMatchers) && matchesAny(value, checker.valueMatchers),
        );

        if (matched === undefined) {
          continue;
        }

        context.report({
          data: {
            value,
          },
          loc: parserServices.convertNodeSourceSpanToLoc(attribute.sourceSpan),
          ...(matched.message === undefined ? { messageId: MESSAGE_ID } : { message: matched.message }),
        });
      }
    };

    return { Element: checkElement, Element$1: checkElement };
  },
};
