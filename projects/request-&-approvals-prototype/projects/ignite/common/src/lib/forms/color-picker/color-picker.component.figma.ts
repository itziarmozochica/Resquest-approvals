import figma, { html } from '@figma/code-connect/html';

// "hover" and "focus" are interaction states the browser applies to the hex field, not inputs —
// they map to the same disabled=false output as "rest". The Figma presets are example data colours;
// in code each consumer passes its own hex list.
figma.connect('https://www.figma.com/design/xMyqJcdKJ8xoEUBdMQJ38y/ignt.components?node-id=4503-89', {
  props: {
    value: figma.string('Value'),
    disabled: figma.enum('State', {
      Rest: 'false',
      Hover: 'false',
      Focus: 'false',
      Disabled: 'true',
    }),
    presets: figma.boolean('Show presets', {
      true: html`[presets]="['#e91414', '#1b6df5', '#6063f1', '#0e8477', '#9e42f6']"`,
      false: '',
    }),
  },
  example: ({ value, disabled, presets }) =>
    html`<ignt-color-picker
      ariaLabel="Colour"
      value="${value}"
      [disabled]="${disabled}"
      ${presets}
      (valueChange)="onColourChange($event)"
    />`,
  imports: ["import { IgntColorPickerComponent } from '@ignite/common/color-picker'"],
});
