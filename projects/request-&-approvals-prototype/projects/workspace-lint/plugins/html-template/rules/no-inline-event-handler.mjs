import { getTemplateParserServices } from '@angular-eslint/utils';

import { isDomEventHandler } from './dom-event-handlers.mjs';
import { getBoundAttributeKey } from './utils.mjs';

const MESSAGE_ID = 'inlineEventHandler';

const ATTR_PREFIX = /^attr\./iu;

export const noInlineEventHandlerRule = {
  meta: {
    type: 'problem',
    docs: {
      description: 'Disallow inline DOM event handler attributes in Angular templates',
    },
    schema: [],
    messages: {
      [MESSAGE_ID]: "'{{name}}' is an inline event handler. Use the matching Angular event binding instead.",
    },
  },
  create(context) {
    const parserServices = getTemplateParserServices(context);

    const report = (name, sourceSpan) => {
      context.report({
        data: {
          name,
        },
        loc: parserServices.convertNodeSourceSpanToLoc(sourceSpan),
        messageId: MESSAGE_ID,
      });
    };

    // `@angular-eslint/template-parser` renamed this node from `Element$1` to `Element`
    // in v19. Both keys are registered so the rule fires on either parser version.
    const checkElement = node => {
      for (const attribute of node.attributes) {
        if (isDomEventHandler(attribute.name)) {
          report(attribute.name, attribute.sourceSpan);
        }
      }

      for (const input of node.inputs) {
        const key = getBoundAttributeKey(input);

        if (isDomEventHandler(key.replace(ATTR_PREFIX, ''))) {
          report(key, input.sourceSpan);
        }
      }
    };

    return { Element: checkElement, Element$1: checkElement };
  },
};
