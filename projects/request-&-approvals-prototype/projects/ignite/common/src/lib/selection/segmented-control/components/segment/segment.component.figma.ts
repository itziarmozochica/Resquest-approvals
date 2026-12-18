import figma, { html } from '@figma/code-connect/html';

figma.connect('https://www.figma.com/design/xMyqJcdKJ8xoEUBdMQJ38y/B2B.components?node-id=6955-166', {
  props: {
    label: figma.string('label'),
    value: figma.string('label'),
    icon: figma.enum('iconOnly', {
      true: "{ name: 'cat-space', variant: 'solid' }",
      false: figma.boolean('showIcon', {
        true: "{ name: 'cat-space', variant: 'solid' }",
        false: undefined,
      }),
    }),
    disabled: figma.enum('disabled', {
      true: 'true',
      false: undefined,
    }),
  },
  example: ({ label, value, icon, disabled }) =>
    html`<ignt-segment label="${label}" value="${value}" [icon]="${icon}" [disabled]="${disabled}" />`,
  imports: ["import { IgntSegmentComponent } from '@ignite/common/segmented-control'"],
});
