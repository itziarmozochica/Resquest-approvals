import { assertGradient, assertHex, kindOf } from '../../model/kinds.mjs';
import { cssVar } from '../shared/names.mjs';
import { cssBlock } from './brand.mjs';

export const kinds = ['color', 'gradient'];

const isGradient = token => kindOf(token) === 'gradient';

export const render = (tokens, ctx) =>
  cssBlock(tokens, ctx, token => [
    [cssVar(token.path), isGradient(token) ? assertGradient(token.value, token.path) : assertHex(token.value, token.path)],
  ]);

// A gradient is a Figma paint style, and styles carry no code syntax.
export const codeSyntax = token => (isGradient(token) ? undefined : `var(${cssVar(token.path)})`);

export const snippet = token => `var(${cssVar(token.path)})`;

const STATES = ['default', 'hover', 'selected', 'selected-hover'];
const COLOR_PATH = /^(?<component>.+\.)?color-[a-z-]+\.(?<rest>.+)$/u;
const INTERACTIVE = 'interactive';

// The naming anatomy is [component] · color-<type> · [static|interactive] ·
// role · [state]. The last segment is a state only where states exist: on an
// interactive token, and on a component token (button.color-surface.primary.hover).
// Anywhere else a trailing "hover" would be part of the role.
function colorVariant(tokenPath) {
  const match = COLOR_PATH.exec(tokenPath);
  if (!match) {
    throw new Error(`${tokenPath}: a colour token needs a color-<type> segment`);
  }
  const { component, rest } = match.groups;
  const segments = rest.split('.');
  const [scope] = segments;
  const last = segments.pop();
  return (component || scope === INTERACTIVE) && STATES.includes(last) ? last : null;
}

export const webDocs = token => ({
  variant: isGradient(token) ? null : colorVariant(token.path),
  properties: { value: cssVar(token.path) },
});
