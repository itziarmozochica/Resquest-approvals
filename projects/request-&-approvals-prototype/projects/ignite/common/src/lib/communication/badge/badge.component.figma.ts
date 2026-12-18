import figma, { html } from '@figma/code-connect/html';

figma.connect('https://www.figma.com/design/xMyqJcdKJ8xoEUBdMQJ38y/B2B.components?node-id=6640-79', {
  props: {
    color: figma.enum('color', {
      gray: undefined,
      red: 'red',
      brand: 'brand',
      green: 'green',
      orange: 'orange',
      blue: 'blue',
      indigo: 'indigo',
      cyan: 'cyan',
      teal: 'teal',
      purple: 'purple',
      pink: 'pink',
      yellow: 'yellow',
      black: 'black',
    }),
    variant: figma.enum('dot', {
      false: figma.enum('variant', {
        weak: undefined,
        strong: 'strong',
      }),
      true: undefined,
    }),
    count: figma.enum('dot', {
      false: figma.string('count'),
      true: undefined,
    }),
    isDot: figma.enum('dot', {
      false: undefined,
      true: 'true',
    }),
  },
  example: ({ color, variant, count, isDot }) =>
    html`<ignt-badge color="${color}" variant="${variant}" [count]="${count}" [isDot]="${isDot}"></ignt-badge>`,
  imports: ["import { IgntBadgeComponent } from '@ignite/common/badge'"],
});
