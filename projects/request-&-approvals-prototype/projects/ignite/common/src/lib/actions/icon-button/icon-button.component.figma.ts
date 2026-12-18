import figma, { html } from '@figma/code-connect/html';

figma.connect('https://www.figma.com/design/xMyqJcdKJ8xoEUBdMQJ38y/B2B.components?node-id=13-993', {
  props: {
    variant: figma.enum('variant', {
      primary: undefined,
      secondary: 'secondary',
      tertiary: 'tertiary',
    }),
    sentiment: figma.enum('sentiment', {
      brand: undefined,
      neutral: 'neutral',
      danger: 'danger',
      ai: 'ai',
    }),
    size: figma.enum('size', {
      large: undefined,
      medium: 'medium',
      small: 'small',
      xsmall: 'xsmall',
    }),
    fab: figma.enum('fab', {
      true: 'true',
      false: undefined,
    }),
    selected: figma.enum('state', {
      'active/selected': 'true',
      'selected-hover': 'true',
    }),
    loading: figma.enum('loading', {
      true: 'true',
      false: undefined,
    }),
    tooltip: figma.enum('state', {
      hover: figma.nestedProps('tooltip', {
        ariaLabel: figma.string('tooltipLabel'),
        tooltipPlacement: figma.enum('tooltipPlacement', {
          top: undefined,
          right: 'right',
          bottom: 'bottom',
          left: 'left',
        }),
      }),
      rest: { ariaLabel: 'Describe the action', tooltipPlacement: undefined },
      'active/selected': { ariaLabel: 'Describe the action', tooltipPlacement: undefined },
      'selected-hover': { ariaLabel: 'Describe the action', tooltipPlacement: undefined },
      focus: { ariaLabel: 'Describe the action', tooltipPlacement: undefined },
      'n/a': { ariaLabel: 'Describe the action', tooltipPlacement: undefined },
    }),
    disabled: figma.enum('loading', {
      true: undefined,
      false: figma.enum('disabled', {
        true: 'true',
        false: undefined,
      }),
    }),
  },
  example: ({ variant, sentiment, size, fab, selected, loading, disabled, tooltip }) =>
    html`<ignt-icon-button
      ariaLabel="${tooltip.ariaLabel}"
      tooltipPlacement="${tooltip.tooltipPlacement}"
      variant="${variant}"
      sentiment="${sentiment}"
      size="${size}"
      [icon]="{ name: 'cat-space', variant: 'solid' }"
      [fab]="${fab}"
      [selected]="${selected}"
      [loading]="${loading}"
      [disabled]="${disabled}"
    />`,
  imports: ["import { IgntIconButtonComponent } from '@ignite/common/icon-button'"],
});
