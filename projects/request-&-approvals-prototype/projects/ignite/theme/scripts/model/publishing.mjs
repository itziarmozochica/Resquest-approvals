// The one definition of "published": a token is in the Figma library only when
// its com.figma.hiddenFromPublishing flag is exactly false. Every token must
// declare the flag — checks.test.mjs fails one that doesn't — so a token can
// never pass the publishing check while silently missing from the generated
// output, or the other way round.
export const PUBLISHING_FLAG = 'com.figma.hiddenFromPublishing';
export const SCOPES = 'com.figma.scopes';

export const declaresPublishing = node => typeof node.$extensions?.[PUBLISHING_FLAG] === 'boolean';

export const isPublished = node => node.$extensions?.[PUBLISHING_FLAG] === false;

// The component tier: brand-owned overrides the library's components bind.
// Published with an empty scope list, so no picker offers them to a designer,
// and still in code, where the components read them.
export const COMPONENT_TOKENS = ['button.'];

export const isComponentToken = tokenPath => COMPONENT_TOKENS.some(prefix => tokenPath.startsWith(prefix));

// The gradient stops: the colours a gradient paint style binds. Figma variables
// cannot hold a gradient, so each stop is a theme variable published with an
// empty scope list, so no picker offers it, and still in code, where a
// gradient is written from its stops.
export const GRADIENT_STOPS = ['color-gradient.'];

export const isGradientStop = tokenPath => GRADIENT_STOPS.some(prefix => tokenPath.startsWith(prefix));

// A published colour with an empty scope list, outside the component tier and the gradient stops, is
// a core or brand palette step: it is in the library only so another file can
// alias it, offered by no picker. checks.test.mjs keeps that set exact.
export const isAliasOnly = (node, tokenPath) =>
  isPublished(node) &&
  node.$type === 'color' &&
  Array.isArray(node.$extensions?.[SCOPES]) &&
  !node.$extensions[SCOPES].length &&
  !isComponentToken(tokenPath) &&
  !isGradientStop(tokenPath);

// The Figma-only tier: published so another file can bind it (a layer's
// visibility, an instance's boolean property), with no counterpart in code,
// where the same rule is a breakpoint. checks.test.mjs keeps that set exact.
export const FIGMA_ONLY = ['visibility.'];

export const isFigmaOnly = tokenPath => FIGMA_ONLY.some(prefix => tokenPath.startsWith(prefix));

// What the generated outputs and the code syntax cover.
export const reachesCode = (node, tokenPath) => isPublished(node) && !isAliasOnly(node, tokenPath) && !isFigmaOnly(tokenPath);
