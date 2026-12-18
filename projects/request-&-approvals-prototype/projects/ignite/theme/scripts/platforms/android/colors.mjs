// CSS writes #RRGGBBAA, Android reads #AARRGGBB.
import { hexChannels, kindOf } from '../../model/kinds.mjs';
import { xmlDoc } from '../shared/docs.mjs';
import { androidName } from '../shared/names.mjs';

export function androidColor(hex, tokenPath) {
  const { red, green, blue, alpha = 'ff' } = hexChannels(hex, tokenPath);
  return `#${alpha}${red}${green}${blue}`.toUpperCase();
}

export const kinds = ['color', 'gradient'];

const isGradient = token => kindOf(token) === 'gradient';

// Android has no gradient output yet: a gradient is a drawable, not a colour
// resource, and which drawable is a decision still to make. Until then the
// gradients are reported once per brand, from its base layer, instead of
// silently dropped.
function reportGradients(tokens, { brand, dir }) {
  const gradients = tokens.filter(isGradient);
  if (gradients.length && dir === 'values') {
    console.warn(`android: ${brand}: ${gradients.length} gradient token(s) not emitted — no Android gradient mapping yet`);
  }
}

export const render = (tokens, ctx) =>
  reportGradients(tokens, ctx) ??
  tokens
    .filter(token => !isGradient(token))
    .map(token =>
      [
        ...xmlDoc(ctx.docs, token.path, '    '),
        `    <color name="${androidName(token.path)}">${androidColor(token.value, token.path)}</color>`,
      ].join('\n'),
    )
    .join('\n');

export const codeSyntax = token => (isGradient(token) ? undefined : `@color/${androidName(token.path)}`);
