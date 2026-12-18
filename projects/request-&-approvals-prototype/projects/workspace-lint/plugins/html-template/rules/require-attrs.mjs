import { getTemplateParserServices } from '@angular-eslint/utils';

import { hasAttribute } from './utils.mjs';

const MESSAGE_ID = 'missing';

export const requireAttrsRule = {
  meta: {
    type: 'problem',
    docs: {
      description: 'Require specified attributes in Angular templates',
    },
    schema: {
      type: 'array',
      items: {
        type: 'object',
        required: ['tag', 'attr'],
        properties: {
          attr: {
            oneOf: [
              { type: 'string' },
              {
                type: 'array',
                items: { type: 'string' },
                minItems: 1,
              },
            ],
          },
          message: {
            type: 'string',
          },
          tag: {
            type: 'string',
          },
          value: {
            type: 'string',
          },
        },
        additionalProperties: false,
      },
    },
    messages: {
      [MESSAGE_ID]: "Missing '{{attr}}' attribute on '{{tag}}' tag.",
    },
  },
  create(context) {
    const parserServices = getTemplateParserServices(context);
    const optionsByTag = Map.groupBy(context.options, option => option.tag.toLowerCase());

    // `@angular-eslint/template-parser` renamed this node from `Element$1` to `Element`
    // in v19. Both keys are registered so the rule fires on either parser version.
    const checkElement = node => {
      const options = optionsByTag.get(node.name.toLowerCase());
      if (options === undefined) {
        return;
      }

      for (const option of options) {
        const candidates = Array.isArray(option.attr) ? option.attr : [option.attr];
        const matched = candidates.some(name => hasAttribute(node, name, option.value));
        if (matched) {
          continue;
        }

        context.report({
          data: {
            attr: candidates.map(name => `'${name}'`).join(' or '),
            tag: node.name,
          },
          loc: parserServices.convertElementSourceSpanToLoc(context, node),
          ...(option.message === undefined ? { messageId: MESSAGE_ID } : { message: option.message }),
        });
      }
    };

    return { Element: checkElement, Element$1: checkElement };
  },
};
