import { hexChannels, kindOf } from '../../model/kinds.mjs';
import { swiftDoc } from '../shared/docs.mjs';
import { camel, NAMESPACE, pascal } from '../shared/names.mjs';

const BYTE_MAX = 255;
const DECIMALS = 4;

// One hex byte as a 0-1 channel.
const unit = byte => (parseInt(byte, 16) / BYTE_MAX).toFixed(DECIMALS);

export function swiftColor(hex, tokenPath) {
  const { red, green, blue, alpha = 'ff' } = hexChannels(hex, tokenPath);
  return `UIColor(red: ${unit(red)}, green: ${unit(green)}, blue: ${unit(blue)}, alpha: ${unit(alpha)})`;
}

const colorSymbol = tokenPath => camel(tokenPath.replace(/^color-/u, ''));

export const kinds = ['color', 'gradient'];

const isGradient = token => kindOf(token) === 'gradient';

// iOS has no gradient output yet: a gradient is a CAGradientLayer, not a
// UIColor, and its API is a decision still to make. Until then the gradients
// are reported instead of silently dropped.
export function render(tokens, { darkIndex, root, docs }) {
  const gradients = tokens.filter(isGradient);
  if (gradients.length) {
    console.warn(`ios: ${gradients.length} gradient token(s) not emitted — no iOS gradient mapping yet`);
  }
  const colors = tokens
    .filter(token => !isGradient(token))
    .map(token => {
      const dark = darkIndex.get(token.path)?.value ?? token.value;
      const name = colorSymbol(token.path);
      const light = swiftColor(token.value, token.path);
      const decl =
        dark === token.value
          ? `    public static let ${name} = ${light}`
          : `    public static let ${name} = ${root}.dynamicColor(light: ${light}, dark: ${swiftColor(dark, token.path)})`;
      return [...swiftDoc(docs, token.path, '    '), decl].join('\n');
    });
  return ['public enum Colors {', colors.join('\n'), '}'].join('\n');
}

export const codeSyntax = token => (isGradient(token) ? undefined : `${pascal(NAMESPACE)}.<Brand>.Colors.${colorSymbol(token.path)}`);
