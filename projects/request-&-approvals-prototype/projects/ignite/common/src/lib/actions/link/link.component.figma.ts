// url=https://www.figma.com/design/xMyqJcdKJ8xoEUBdMQJ38y/B2B.components?node-id=13-2436
/// <reference types="@figma/code-connect/figma-types-no-require" />

import figma from 'figma';

import { htmlAttribute, htmlValue } from '../../../../../code-connect/html-helpers.figma';

const label = figma.selectedInstance.getString('label');
const sentiment = figma.selectedInstance.getEnum('sentiment', {
  brand: undefined,
  danger: 'danger',
  neutral: 'neutral',
});
const size = figma.selectedInstance.getEnum('size', {
  medium: undefined,
  small: 'small',
  inline: 'inline',
});
const trailingIcon = figma.selectedInstance.getBoolean('showTrailingIcon', {
  true: "[trailingIcon]=\"{ name: 'cat-space', variant: 'solid' }\"",
  false: '',
});

export default {
  id: 'link',
  metadata: { nestable: true },
  imports: ["import { IgntLinkComponent } from '@ignite/common/link'"],
  example: figma.code`<a igntLink href="#" ${htmlAttribute('sentiment', sentiment)} ${htmlAttribute('size', size)} ${htmlValue(trailingIcon)}>${htmlValue(label)}</a>`,
};
