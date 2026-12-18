import figma, { html } from '@figma/code-connect/html';

// Mapped to the service: the card and its outlet are internal, so a markup snippet would hand Dev Mode
// code no consumer can write. `example` must still be an `html` tagged template even though it emits
// TypeScript — the parser rejects a plain string — so the call sits in text position inside the tag.
figma.connect('https://www.figma.com/design/xMyqJcdKJ8xoEUBdMQJ38y?node-id=2217%3A1825&m=dev', {
  props: {
    title: figma.boolean('showTitle', {
      true: figma.string('title'),
      false: '',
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
    showCloseButton: figma.boolean('showCloseButton', {
      true: '',
      false: ', showCloseButton: false',
    }),
    // One balanced `<ng-template>` fragment: prettier formats `html` templates as HTML and closes an
    // unclosed tag, which corrupted an earlier version split across two props.
    actionsTemplate: figma.boolean('showActions', {
      true: html`<ng-template #toastActions>${figma.children('actions')}</ng-template> `,
      false: '',
    }),
    actionsBinding: figma.boolean('showActions', {
      true: ', actions: this.toastActions',
      false: '',
    }),
    duration: figma.boolean('showProgress', {
      true: '',
      false: ', duration: Infinity',
    }),
  },
  example: ({ title, description, sentiment, showCloseButton, actionsTemplate, actionsBinding, duration }) =>
    html`${actionsTemplate}this.#toastService.show({ sentiment: '${sentiment}', title: '${title}', description:
    '${description}'${showCloseButton}${actionsBinding}${duration} });`,
  imports: ["import { IgntToastService } from '@ignite/common/toast'"],
});
