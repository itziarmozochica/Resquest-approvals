import figma, { html } from '@figma/code-connect/html';

figma.connect('https://www.figma.com/design/xMyqJcdKJ8xoEUBdMQJ38y/B2B.components?node-id=6955-232', {
  props: {
    size: figma.enum('size', {
      large: undefined,
      small: 'small',
    }),
    hideLabelsOnMobile: figma.enum('iconOnly', {
      true: 'true',
      false: undefined,
    }),
    segments: figma.children('segment'),
  },
  example: ({ size, hideLabelsOnMobile, segments }) =>
    html`<ignt-segmented-control ariaLabel="Options" size="${size}" [hideLabelsOnMobile]="${hideLabelsOnMobile}" [(value)]="value">
      ${segments}
    </ignt-segmented-control>`,
  imports: ["import { IgntSegmentComponent, IgntSegmentedControlComponent } from '@ignite/common/segmented-control'"],
});
