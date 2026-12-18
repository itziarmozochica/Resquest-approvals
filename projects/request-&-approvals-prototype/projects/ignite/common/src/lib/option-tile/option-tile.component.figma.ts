import figma, { html } from '@figma/code-connect/html';

figma.connect('https://www.figma.com/design/xMyqJcdKJ8xoEUBdMQJ38y/B2B.components?node-id=5123-330', {
  props: {
    title: figma.textContent('Title'),
    hideTitle: figma.boolean('showTitle', {
      true: undefined,
      false: 'true',
    }),
    supportingText: figma.boolean('showSupportingText', {
      true: figma.textContent('Supporting text'),
      false: undefined,
    }),
    iconName: figma.boolean('showIcon', {
      true: 'cat-space',
      false: undefined,
    }),
    align: figma.enum('align', {
      center: 'center',
      start: 'start',
    }),
    selected: figma.enum('selected', {
      true: 'true',
      false: undefined,
    }),
    disabled: figma.enum('state', {
      default: undefined,
      hover: undefined,
      focus: undefined,
      disabled: 'true',
    }),
    multiple: figma.boolean('showMultiSelector', {
      true: 'true',
      false: undefined,
    }),
    body: figma.boolean('showBody', {
      true: figma.nestedProps('_Option Tile - Body content', {
        description: figma.textContent('Lorem ipsum dolor sit amet, consectetur adipiscing elit. Donec feugiat maximus nibh quis mattis'),
        descriptionIcon: figma.enum('type', {
          description: undefined,
          'icon + description': 'cat-space',
        }),
      }),
      false: { description: undefined, descriptionIcon: undefined },
    }),
    footer: figma.boolean('showFooter', {
      true: figma.nestedProps('_Option Tile - Footer content', {
        label: figma.enum('availabilityLabel', {
          True: figma.textContent('XXX'),
          False: undefined,
        }),
        availability: figma.enum('availabilityLabel', {
          True: undefined,
          False: 'true',
        }),
        sentiment: figma.enum('footerSentiment', {
          info: 'info',
          positive: 'positive',
          accent: 'accent',
          warning: 'warning',
          danger: 'danger',
          neutral: 'neutral',
        }),
      }),
      false: { label: undefined, availability: undefined, sentiment: undefined },
    }),
    media: figma.boolean('showMedia', {
      true: html`<img igntOptionTileMedia alt="" src="" />`,
      false: undefined,
    }),
    tag: figma.boolean('showTag', {
      true: figma.children('tag'),
      false: undefined,
    }),
  },
  example: ({ title, hideTitle, supportingText, iconName, align, selected, disabled, multiple, body, footer, media, tag }) =>
    html`<ignt-option-tile
      title="${title}"
      [hideTitle]="${hideTitle}"
      supportingText="${supportingText}"
      iconName="${iconName}"
      align="${align}"
      description="${body.description}"
      descriptionIcon="${body.descriptionIcon}"
      footerLabel="${footer.label}"
      [footerAvailability]="${footer.availability}"
      footerSentiment="${footer.sentiment}"
      [selected]="${selected}"
      [disabled]="${disabled}"
      [multiple]="${multiple}"
      (tileClick)="onTileClick()"
    >
      ${media} ${tag}
    </ignt-option-tile>`,
  imports: ["import { IgntOptionTileComponent } from '@ignite/common/option-tile'"],
});
