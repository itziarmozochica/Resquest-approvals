/** fv token values the chart specs resolve, as the `feverzone-legacy` brand defines them in the light theme. */
export const chartTokensMock: Readonly<Record<string, string>> = {
  '--fv-color-border-static-primary': '#BCBFC1',
  '--fv-color-border-static-secondary': '#D5D7D8',
  '--fv-color-border-static-tertiary': '#E5E6E7',
  '--fv-color-content-static-primary': '#111213',
  '--fv-color-content-static-secondary': '#616669',
  '--fv-color-content-static-tertiary': '#808689',
  '--fv-color-data-blue-medium': '#1B6DF5',
  '--fv-color-data-cyan-medium': '#048196',
  '--fv-color-data-gray-medium': '#757575',
  '--fv-color-data-green-medium': '#178740',
  '--fv-color-data-indigo-medium': '#6063F1',
  '--fv-color-data-orange-medium': '#DD5E06',
  '--fv-color-data-pink-medium': '#E0177A',
  '--fv-color-data-purple-medium': '#9E42F6',
  '--fv-color-data-red-medium': '#E91414',
  '--fv-color-data-teal-medium': '#0E8477',
  '--fv-color-data-yellow-medium': '#937005',
  '--fv-color-surface-static-primary': '#FFFFFF',
  '--fv-color-surface-static-secondary': '#F1F2F2',
  '--fv-font-caption-default-font-family': 'Montserrat, sans-serif',
  '--fv-font-caption-default-font-size': '12px',
};

/**
 * jsdom does not cascade CSS custom properties, so the chart specs serve the fv tokens
 * through `getComputedStyle`. Restore it with `jest.restoreAllMocks()` after each test.
 */
export function mockChartTokens(): void {
  jest.spyOn(window, 'getComputedStyle').mockImplementation(
    () => ({ getPropertyValue: (token: string) => chartTokensMock[token] ?? '' }) as unknown as CSSStyleDeclaration, // the directive only calls getPropertyValue
  );
}
