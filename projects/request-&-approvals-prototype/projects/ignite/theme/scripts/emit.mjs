// Turns the resolved combinations (resolve.mjs, in memory) into the consumer
// formats: web (CSS + SCSS), Android resources and Swift. Every Tokens Studio
// quirk is already resolved before any emitter sees a value.
//
// Two rules shape every output:
//
// 1. Only published tokens are emitted. `com.figma.hiddenFromPublishing:
//    false` is what the publishing rule uses to say "a designer may bind
//    this"; code gets the same list, so the raw scales (color.blue.500,
//    dimension.8, font-size.16) stay out of the public surface in code exactly
//    as they do in Figma.
// 2. Brand is a file; theme and viewport are a cascade wherever the platform
//    has one. A brand can never be switched at runtime (different typeface,
//    different ramp, different radii), so it gets its own artefact. Theme and
//    viewport do switch at runtime, so they are emitted as deltas against a
//    base — dark overrides only the colours that actually change, tablet and
//    desktop only the lengths that actually change.
//
// This file is only the driver: it checks the cascade holds and asks each
// selected platform (platforms/index.mjs) for its files as strings. It
// touches no file: where they land is the post-process step, write.mjs.
import {
  assertAxesAreOrthogonal,
  assertKnownAxesAndModes,
  BASE_THEME,
  BASE_VIEWPORT,
  baseTokens,
  BREAKPOINTS,
  groupByBrand,
  viewportScopedPaths,
} from './model/cascade.mjs';
import { categoryFor, kindOf } from './model/kinds.mjs';
import { PLATFORMS } from './platforms/index.mjs';
import { descriptionParts, docsFile } from './platforms/shared/docs.mjs';

// Platform name -> its files ({ destination, contents }), for the selected
// platforms (selection.mjs); every platform when none is given.
export function renderPlatforms({ resolved, platforms = PLATFORMS.map(platform => platform.name) } = {}) {
  assertKnownAxesAndModes(resolved);
  // Descriptions differ per brand (and per theme/viewport), so each brand
  // documents its tokens with its own base combination's text: the
  // light/mobile values its :root block declares.
  const docs = new Map(
    resolved
      .filter(combo => combo.axes.theme === BASE_THEME && combo.axes.viewport === BASE_VIEWPORT)
      .map(combo => [combo.axes.brand, combo.descriptions]),
  );
  const viewportScoped = viewportScopedPaths(resolved);

  const rendered = new Map();
  for (const platform of PLATFORMS.filter(candidate => platforms.includes(candidate.name))) {
    const brands = groupByBrand(resolved, platform.name);
    for (const [brand, byKey] of brands) {
      assertAxesAreOrthogonal(byKey, brand);
    }
    rendered.set(platform.name, platform.render({ brands, viewportScoped, docs }));
  }
  return rendered;
}

// dist/docs/tokens.json, for the Storybook Foundations pages: what each
// published token is (kind, variant, description) and what each platform calls
// it (the snippet a developer copies; on web, the custom properties too). Every
// registered platform's snippets, whatever --platforms selects, so the file is
// the same for any flag. No values and no presentation: the pages read values
// from the brand stylesheet and decide what to show. Descriptions are the same
// in every brand (checks.test.mjs), so the first brand's are the text.
export function renderDocs({ resolved }) {
  // resolve.mjs resolves web whatever --platforms selects.
  const web = PLATFORMS.find(platform => platform.name === 'web');
  const [[brand, byKey]] = groupByBrand(resolved, web.name);
  const { descriptions } = resolved.find(
    combo => combo.axes.brand === brand && combo.axes.theme === BASE_THEME && combo.axes.viewport === BASE_VIEWPORT,
  );
  const ctx = { viewportScoped: viewportScopedPaths(resolved) };
  // The media queries whose flip changes a value: the OS scheme (Theme auto), then each breakpoint.
  const media = [
    '(prefers-color-scheme: dark)',
    ...Object.values(BREAKPOINTS)
      .sort((left, right) => left - right)
      .map(px => `(min-width: ${px}px)`),
  ];
  const tokens = baseTokens(byKey).map(token => {
    const { variant, properties } = categoryFor(web.categories, token).webDocs(token);
    const platforms = {};
    for (const platform of PLATFORMS) {
      const category = categoryFor(platform.categories, token);
      const snippet = (category.snippet ?? category.codeSyntax)?.(token, ctx);
      if (snippet) {
        platforms[platform.name] = platform === web ? { snippet, properties } : { snippet };
      }
    }
    return { path: token.path, kind: kindOf(token), variant, ...descriptionParts(descriptions, token.path), platforms };
  });
  return [{ destination: 'tokens.json', contents: docsFile({ media, tokens }) }];
}
