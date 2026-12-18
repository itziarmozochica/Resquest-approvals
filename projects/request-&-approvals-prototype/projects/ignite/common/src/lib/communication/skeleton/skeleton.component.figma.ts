import figma, { html } from '@figma/code-connect/html';

figma.connect('https://www.figma.com/design/xMyqJcdKJ8xoEUBdMQJ38y/B2B.components?node-id=6571-106', {
  props: {
    variant: figma.enum('variant', {
      text: undefined,
      rectangle: 'rectangle',
      circle: 'circle',
    }),
  },
  example: ({ variant }) => html`<ignt-skeleton variant="${variant}"></ignt-skeleton>`,
  imports: ["import { IgntSkeletonComponent } from '@ignite/common/skeleton'"],
});
