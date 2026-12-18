export function parseCssTimeToMs(cssTime: string): number | null {
  const time = cssTime.trim();
  if (time.endsWith('ms')) {
    return parseFloat(time);
  }
  if (time.endsWith('s')) {
    return parseFloat(time) * 1000;
  }
  return null;
}
