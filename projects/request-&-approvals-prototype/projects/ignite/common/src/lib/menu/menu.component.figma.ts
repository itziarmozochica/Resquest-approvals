import figma, { html } from '@figma/code-connect/html';

const props = {
  items: figma.children('menu-item'),
};

figma.connect('https://www.figma.com/design/xMyqJcdKJ8xoEUBdMQJ38y/B2B.components?node-id=6909-3723', {
  variant: { selection: 'none' },
  props,
  example: ({ items }) =>
    html`<ng-template #menu>
      <ignt-menu (menuItemSelected)="onMenuItemSelected($event)">${items}</ignt-menu>
    </ng-template>`,
  imports: ["import { MENU } from '@ignite/common/menu'"],
});

figma.connect('https://www.figma.com/design/xMyqJcdKJ8xoEUBdMQJ38y/B2B.components?node-id=6909-3723', {
  variant: { selection: 'single' },
  props,
  example: ({ items }) =>
    html`<ng-template #menu>
      <ignt-menu (menuItemSelected)="onMenuItemSelected($event)">
        <ignt-menu-radio-group ariaLabel="Label">${items}</ignt-menu-radio-group>
      </ignt-menu>
    </ng-template>`,
  imports: ["import { MENU } from '@ignite/common/menu'"],
});
