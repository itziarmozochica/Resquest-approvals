import { getTemplateParserServices } from '@angular-eslint/utils';

import { buildMatchers, matchesAny } from './utils.mjs';

const MESSAGE_ID = 'restricted';

export const noRestrictedTagsRule = {
  meta: {
    type: 'problem',
    docs: {
      description: 'Disallow specified tags in Angular templates',
    },
    schema: {
      type: 'array',
      items: {
        type: 'object',
        required: ['tagPatterns'],
        properties: {
          message: {
            type: 'string',
          },
          tagPatterns: {
            type: 'array',
            items: {
              type: 'string',
            },
          },
        },
        additionalProperties: false,
      },
    },
    messages: {
      [MESSAGE_ID]: "'{{tag}}' tag is restricted from being used.",
    },
  },
  create(context) {
    const parserServices = getTemplateParserServices(context);
    const checkers = context.options.map(option => ({
      matchers: buildMatchers(option.tagPatterns),
      message: option.message,
    }));

    // `@angular-eslint/template-parser` renamed this node from `Element$1` to `Element`
    // in v19. Both keys are registered so the rule fires on either parser version.
    const checkElement = node => {
      const matched = checkers.find(checker => matchesAny(node.name, checker.matchers));
      if (matched === undefined) {
        return;
      }

      context.report({
        data: {
          tag: node.name,
        },
        loc: parserServices.convertElementSourceSpanToLoc(context, node),
        ...(matched.message === undefined ? { messageId: MESSAGE_ID } : { message: matched.message }),
      });
    };

    return { Element: checkElement, Element$1: checkElement };
  },
};
