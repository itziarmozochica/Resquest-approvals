import figma, { html } from '@figma/code-connect/html';

figma.connect('https://www.figma.com/design/xMyqJcdKJ8xoEUBdMQJ38y/ignt.components?node-id=31-28220', {
  props: {
    tooltipLabel: figma.string('tooltipLabel'),
    tooltipPlacement: figma.enum('tooltipPlacement', {
      top: 'top',
      right: 'right',
      left: 'left',
      bottom: 'bottom',
    }),
  },
  example: ({ tooltipLabel, tooltipPlacement }) =>
    html`<button igntTooltip [tooltipLabel]="'${tooltipLabel}'" [tooltipPlacement]="'${tooltipPlacement}'">Trigger</button>`,
  imports: ["import { IgntTooltipDirective } from '@ignite/common/tooltip'"],
});
