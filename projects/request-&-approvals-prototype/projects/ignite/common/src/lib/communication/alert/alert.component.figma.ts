import figma, { html } from '@figma/code-connect/html';

// The `_actions inline simulation (Figma)` property is a Figma-only mockup toggle with no code
// counterpart and is intentionally left unmapped.
figma.connect('https://www.figma.com/design/xMyqJcdKJ8xoEUBdMQJ38y/ignt.components?node-id=26-20736', {
  props: {
    title: figma.boolean('showTitle', {
      true: figma.string('title'),
      false: undefined,
    }),
    description: figma.string('description'),
    sentiment: figma.enum('sentiment', {
      info: 'info',
      accent: 'accent',
      positive: 'positive',
      warning: 'warning',
      danger: 'danger',
      neutral: 'neutral',
    }),
    showCloseButton: figma.boolean('showCloseButton'),
    actionsOpen: figma.boolean('showActions', {
      true: '<ng-template #igntAlertActions>',
      false: undefined,
    }),
    actions: figma.boolean('showActions', {
      true: figma.children('button'),
      false: undefined,
    }),
    actionsClose: figma.boolean('showActions', {
      true: '</ng-template>',
      false: undefined,
    }),
    variant: figma.enum('variant', {
      default: undefined,
      banner: 'banner',
    }),
  },
  example: ({ title, description, sentiment, showCloseButton, variant, actionsOpen, actions, actionsClose }) =>
    html`<ignt-alert
      title="${title}"
      description="${description}"
      sentiment="${sentiment}"
      showCloseButton="${showCloseButton}"
      variant="${variant}"
    >
      ${actionsOpen}${actions}${actionsClose}
    </ignt-alert>`,
  imports: ["import { IgntAlertComponent } from '@ignite/common/alert'"],
});
