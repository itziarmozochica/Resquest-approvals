// dist/docs/tokens.json, the Storybook Foundations pages' contract: each
// token's kind, variant, description and per-platform snippet, plus the web
// custom properties keyed by job. Fixtures cover the variant rules, the
// property keys and the snippets; the real token set covers the file's
// independence from --platforms.
import assert from 'node:assert/strict';
import { test } from 'node:test';

import { renderDocs } from './emit.mjs';
import { BASE_THEME, BASE_VIEWPORT, BREAKPOINTS } from './model/cascade.mjs';
import { resolveCombinations } from './resolve.mjs';

const style = (extra = {}) => ({ fontFamily: 'Inter', fontWeight: 400, fontSize: '14px', lineHeight: 1.5, letterSpacing: 0, ...extra });

const FIXTURE = [
  { path: 'color-content.static.primary', type: 'color', value: '#111111' },
  { path: 'color-surface.interactive.neutral.weak.hover', type: 'color', value: '#eeeeee' },
  { path: 'color-surface.interactive.neutral.weak.focus', type: 'color', value: '#ffffff80' },
  { path: 'button.color-surface.primary.hover', type: 'color', value: '#222222' },
  { path: 'button.color-content.primary', type: 'color', value: '#ffffff' },
  { path: 'font.heading.lg', type: 'typography', value: style() },
  { path: 'font.caption.strong', type: 'typography', value: style({ fontWeight: 600 }) },
  { path: 'font.body.md.numeric', type: 'typography', value: style({ fontFamily: 'Roboto Mono' }) },
  { path: 'font.body.md.link', type: 'typography', value: style({ textDecoration: 'underline' }) },
  { path: 'focus.ring', type: 'shadow', value: '0 0 0 2px #ffffff, 0 0 0 4px #000000' },
  { path: 'elevation.raised', type: 'shadow', value: '0 1px 2px #0000001a' },
  { path: 'spacing.md', type: 'dimension', value: '16px' },
];

const DESCRIPTIONS = new Map([['spacing.md', 'The default gap.\n\nUsed in:\nCards.\n\nDo not:\nUse it for a size.']]);

const combo = tokens => ({
  axes: { brand: 'acme', theme: BASE_THEME, viewport: BASE_VIEWPORT },
  tokens: { web: tokens },
  viewportScoped: new Set(),
  descriptions: DESCRIPTIONS,
});

const contentsOf = resolved => {
  const [file] = renderDocs({ resolved });
  return file.contents;
};
const docsOf = tokens => JSON.parse(contentsOf([combo(tokens)]));
const docs = docsOf(FIXTURE);
const entry = tokenPath => docs.tokens.find(token => token.path === tokenPath);

test('colour variants: interactive and component tokens have states, a static token has none', () => {
  assert.equal(entry('color-surface.interactive.neutral.weak.hover').variant, 'hover');
  assert.equal(entry('button.color-surface.primary.hover').variant, 'hover');
  assert.equal(entry('button.color-content.primary').variant, null);
  assert.equal(entry('color-content.static.primary').variant, null);
  assert.equal(entry('color-surface.interactive.neutral.weak.focus').variant, null, 'not one of the four states');
});

test('typography variants: font.<role>[.<size>][.<variant>]', () => {
  assert.equal(entry('font.heading.lg').variant, null);
  assert.equal(entry('font.caption.strong').variant, 'strong');
  assert.equal(entry('font.body.md.numeric').variant, 'numeric');
  assert.throws(() => docsOf([{ path: 'font.body.md.numeric.extra', type: 'typography', value: style() }]), /font\.<role>/u);
  assert.throws(() => docsOf([{ path: 'surface.primary', type: 'color', value: '#111111' }]), /color-<type>/u);
});

test('web properties are keyed by the CSS property each one is for', () => {
  const textKeys = ['font-family', 'font-weight', 'font-size', 'line-height', 'letter-spacing'];
  assert.deepEqual(Object.keys(entry('font.heading.lg').platforms.web.properties), textKeys);
  assert.deepEqual(Object.keys(entry('font.body.md.link').platforms.web.properties), [...textKeys, 'text-decoration']);
  assert.equal(entry('font.heading.lg').platforms.web.properties['font-size'], '--fv-font-heading-lg-font-size');
  assert.deepEqual(entry('focus.ring').platforms.web.properties, {
    outline: '--fv-focus-ring-outline',
    'outline-offset': '--fv-focus-ring-outline-offset',
    'box-shadow': '--fv-focus-ring-shadow',
  });
  assert.deepEqual(entry('spacing.md').platforms.web.properties, { value: '--fv-spacing-md' });
});

test('every token has a web snippet; a native block only where that platform names the token', () => {
  for (const token of docs.tokens) {
    assert.ok(token.platforms.web.snippet, `${token.path}: web snippet`);
  }
  assert.equal(entry('font.heading.lg').platforms.web.snippet, '@include text-styles.fv-font-heading-lg;');
  assert.equal(
    entry('focus.ring').platforms.web.snippet,
    'outline: var(--fv-focus-ring-outline); outline-offset: var(--fv-focus-ring-outline-offset); box-shadow: var(--fv-focus-ring-shadow);',
  );
  assert.equal(entry('elevation.raised').platforms.web.snippet, 'var(--fv-elevation-raised)');
  assert.deepEqual(Object.keys(entry('font.heading.lg').platforms), ['web']);
  assert.deepEqual(Object.keys(entry('focus.ring').platforms), ['web']);
  assert.deepEqual(entry('spacing.md').platforms.android, { snippet: '@dimen/fv_spacing_md' });
  assert.deepEqual(entry('color-content.static.primary').platforms.ios, { snippet: 'Fv.<Brand>.Colors.contentStaticPrimary' });
});

test('descriptions are split into summary, usedIn and doNot', () => {
  assert.deepEqual(
    { summary: entry('spacing.md').summary, usedIn: entry('spacing.md').usedIn, doNot: entry('spacing.md').doNot },
    { summary: 'The default gap.', usedIn: 'Cards.', doNot: 'Use it for a size.' },
  );
  assert.equal(entry('font.heading.lg').usedIn, null);
});

test('media lists the OS scheme, then each breakpoint in ascending order', () => {
  const widths = Object.values(BREAKPOINTS).sort((left, right) => left - right);
  assert.deepEqual(docs.media, ['(prefers-color-scheme: dark)', ...widths.map(px => `(min-width: ${px}px)`)]);
});

test('the docs file is the same whatever --platforms selects', async () => {
  const [webOnly, iosOnly] = await Promise.all([resolveCombinations({ platforms: ['web'] }), resolveCombinations({ platforms: ['ios'] })]);
  assert.equal(contentsOf(iosOnly), contentsOf(webOnly));
});
