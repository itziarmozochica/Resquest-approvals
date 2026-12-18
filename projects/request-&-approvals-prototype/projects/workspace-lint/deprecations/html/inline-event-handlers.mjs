import htmlTemplatePlugin from '../../plugins/html-template/index.mjs';

const noInlineEventHandler = htmlTemplatePlugin.rules['no-inline-event-handler'];

export const inlineEventHandlerBaseRules = {
  'no-inline-event-handler': noInlineEventHandler,
};

export const getInlineEventHandlerRuleDefinitions = () => ({
  'fz-template/no-inline-event-handler': 'error',
});
