import figma, { html } from '@figma/code-connect/html';

figma.connect('https://www.figma.com/design/xMyqJcdKJ8xoEUBdMQJ38y/B2B.components?node-id=5717-4199', {
  props: {
    value: figma.textContent('value'),
    size: figma.enum('size', {
      large: undefined,
      medium: 'medium',
    }),
    variant: figma.enum('variant', {
      default: undefined,
      plain: 'plain',
    }),
    showRemove: figma.enum('decrease', {
      minus: undefined,
      remove: 'true',
    }),
    removeLabel: figma.enum('decrease', {
      minus: undefined,
      remove: 'Remove item',
    }),
    decreased: figma.enum('decrease', {
      minus: 'onDecrease()',
      remove: undefined,
    }),
    removed: figma.enum('decrease', {
      minus: undefined,
      remove: 'onRemove()',
    }),
    decreaseDisabled: figma.enum('state', {
      rest: undefined,
      min: 'true',
      max: undefined,
      disabled: undefined,
    }),
    increaseDisabled: figma.enum('state', {
      rest: undefined,
      min: undefined,
      max: 'true',
      disabled: undefined,
    }),
    disabled: figma.enum('state', {
      rest: undefined,
      min: undefined,
      max: undefined,
      disabled: 'true',
    }),
  },
  example: ({ value, size, variant, showRemove, removeLabel, decreased, removed, decreaseDisabled, increaseDisabled, disabled }) =>
    html`<ignt-quantity-selector
      ariaLabel="Quantity"
      decreaseLabel="Remove one"
      increaseLabel="Add one"
      removeLabel="${removeLabel}"
      size="${size}"
      variant="${variant}"
      [value]="${value}"
      [showRemove]="${showRemove}"
      [decreaseDisabled]="${decreaseDisabled}"
      [increaseDisabled]="${increaseDisabled}"
      [disabled]="${disabled}"
      (decreased)="${decreased}"
      (increased)="onIncrease()"
      (removed)="${removed}"
    />`,
  imports: ["import { IgntQuantitySelectorComponent } from '@ignite/common/quantity-selector'"],
});
