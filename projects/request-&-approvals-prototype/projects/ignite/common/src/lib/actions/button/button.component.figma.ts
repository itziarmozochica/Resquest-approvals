import figma, { html } from '@figma/code-connect/html';

// leadingIcon/trailingIcon always render as the design system's "cat-space" demo icon (same
// default used in the Storybook stories): the Figma icon slot is an instance swap, and Code
// Connect can't read which real icon a given instance was swapped to without its own mapping.
figma.connect('https://www.figma.com/design/xMyqJcdKJ8xoEUBdMQJ38y/ignt.components?node-id=11-3158', {
  props: {
    label: figma.string('label'),
    leadingIcon: figma.boolean('showLeadingIcon', {
      true: html`[leadingIcon]="{ name: 'cat-space', variant: 'solid' }"`,
      false: '',
    }),
    trailingIcon: figma.boolean('showTrailingIcon', {
      true: html`[trailingIcon]="{ name: 'cat-space', variant: 'solid' }"`,
      false: '',
    }),
    variant: figma.enum('variant', {
      primary: 'primary',
      secondary: 'secondary',
      tertiary: 'tertiary',
    }),
    sentiment: figma.enum('sentiment', {
      brand: 'brand',
      danger: 'danger',
      positive: 'positive',
      neutral: 'neutral',
      ai: 'ai',
    }),
    size: figma.enum('size', {
      large: 'large',
      medium: 'medium',
      small: 'small',
    }),
    contrast: figma.enum('contrast', {
      true: true,
      false: false,
    }),
    disabled: figma.enum('disabled', {
      True: true,
      False: false,
    }),
    fab: figma.enum('fab', {
      true: true,
      false: false,
    }),
    loading: figma.enum('loading', {
      true: true,
      false: false,
    }),
  },
  example: ({ label, variant, sentiment, size, contrast, disabled, fab, loading, leadingIcon, trailingIcon }) =>
    html`<ignt-button
      label="${label}"
      variant="${variant}"
      sentiment="${sentiment}"
      size="${size}"
      contrast="${contrast}"
      disabled="${disabled}"
      fab="${fab}"
      loading="${loading}"
      ${leadingIcon}
      ${trailingIcon}
    />`,
  imports: ["import { IgntButtonComponent } from '@ignite/common/button'"],
});
