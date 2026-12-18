import type { IgntIconGradient } from '../interfaces/ignt-icon-gradient';

interface IgntIconGradientDefinition {
  /** The gradient line, in the icon's own box: SVG has no angle, so it approximates the CSS one. */
  readonly line: string;
  /** Foundations colour tokens of the stops, in order and evenly spread. */
  readonly stops: readonly string[];
}

// An SVG fill cannot take a CSS gradient, so each one is rebuilt from the stops of its Foundations token.
const GRADIENTS: Record<IgntIconGradient, IgntIconGradientDefinition> = {
  // --fv-gradient-ai-pulse: 110deg, start, middle, end.
  'ai-pulse': {
    line: 'x1="-10%" y1="28%" x2="110%" y2="72%"',
    stops: ['--fv-color-gradient-ai-start', '--fv-color-gradient-ai-middle', '--fv-color-gradient-ai-end'],
  },
};

/**
 * Paints an icon's SVG with a gradient: adds the gradient inside the SVG, under `id`, and points every path at it.
 * `id` must be unique in the page: a browser resolves a repeated id to its first element, and paints nothing when that
 * one is hidden. The stops read their tokens through `style`, as an SVG attribute does not take `var()`.
 * A duotone icon is filled by Font Awesome's CSS (`--fa-primary-color`, `--fa-secondary-color`), which beats the `fill`
 * attribute, so both properties are set to the gradient too.
 */
export function paintIconWithGradient(svg: string, gradient: IgntIconGradient, id: string): string {
  const { line, stops } = GRADIENTS[gradient];
  const lastStop = Math.max(stops.length - 1, 1);
  const stopElements = stops
    .map((token, index) => `<stop offset="${(index * 100) / lastStop}%" style="stop-color:var(${token})"/>`)
    .join('');
  const definition = `<defs><linearGradient id="${id}" ${line}>${stopElements}</linearGradient></defs>`;
  const duotoneColors = `--fa-primary-color:url(#${id});--fa-secondary-color:url(#${id});`;
  return svg
    .replace(/<svg[^>]*>/u, openingTag => `${withStyle(openingTag, duotoneColors)}${definition}`)
    .replaceAll('fill="currentColor"', `fill="url(#${id})"`);
}

// A second `style` attribute would be ignored by the browser, so an existing one, in either quote, takes the declarations.
function withStyle(openingTag: string, declarations: string): string {
  const existingStyle = /\sstyle=(?<quote>["'])/u;
  const quote = existingStyle.exec(openingTag)?.groups?.quote;
  return quote === undefined
    ? openingTag.replace(/^<svg/u, `<svg style="${declarations}"`)
    : openingTag.replace(existingStyle, ` style=${quote}${declarations}`);
}
