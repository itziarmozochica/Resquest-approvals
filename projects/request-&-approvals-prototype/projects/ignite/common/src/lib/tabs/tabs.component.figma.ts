import figma, { html } from '@figma/code-connect/html';

figma.connect('https://www.figma.com/design/xMyqJcdKJ8xoEUBdMQJ38y/B2B.components?node-id=6825-313', {
  props: {
    hasExtraLine: figma.boolean('showExtraLine', {
      true: undefined,
      false: 'false',
    }),
    tabs: figma.children('tab-item'),
  },
  example: ({ hasExtraLine, tabs }) =>
    html`<ignt-tabs ariaLabel="Sections" [hasExtraLine]="${hasExtraLine}" [(value)]="value">${tabs}</ignt-tabs>`,
  imports: ["import { IgntTabComponent, IgntTabsComponent } from '@ignite/common/tabs'"],
});
