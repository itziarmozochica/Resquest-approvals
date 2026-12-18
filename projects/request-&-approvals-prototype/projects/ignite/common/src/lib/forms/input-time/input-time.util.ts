import type { IgntTimePickerHourCycle } from '../time-picker/models/time-picker.model';
import { igntLocaleHourCycle } from '../time-picker/utils/time.util';

const probeClass = 'ignt-input-time-probe';
const probeStyle = `.${probeClass}::-webkit-calendar-picker-indicator { display: none; }`;
const probeTime = '23:00';
const probeText = '00:00';
const twelveHourWidthRatio = 1.3;

/**
 * The clock a native time input is drawn with. Chrome follows the system's 24-hour setting, which no API exposes, so
 * the language alone can be wrong. A time input with no width of its own is as wide as its text, plus the browser's
 * own clock indicator, which the copy hides: with AM and PM the text is far wider than `00:00` in the same font, with
 * 24 hours about as wide. Measured once on a hidden copy of the input. Without a layout to measure, the language's
 * clock.
 */
export function igntDrawnHourCycle(input: HTMLInputElement, locale: string): IgntTimePickerHourCycle {
  const document: Document = input.ownerDocument;
  const style: CSSStyleDeclaration = getComputedStyle(input);
  const sheet: HTMLStyleElement = document.createElement('style');
  sheet.textContent = probeStyle;
  document.head.append(sheet);
  const probe: HTMLInputElement = document.createElement('input');
  probe.className = probeClass;
  probe.type = 'time';
  probe.value = probeTime;
  const text: HTMLSpanElement = document.createElement('span');
  text.textContent = probeText;
  [probe, text].forEach((element: HTMLElement) => {
    Object.assign(element.style, {
      border: '0',
      fontFamily: style.fontFamily,
      fontSize: style.fontSize,
      fontVariantNumeric: style.fontVariantNumeric,
      fontWeight: style.fontWeight,
      letterSpacing: style.letterSpacing,
      padding: '0',
      position: 'absolute',
      visibility: 'hidden',
      whiteSpace: 'pre',
    });
    document.body.append(element);
  });
  const probeWidth: number = probe.getBoundingClientRect().width;
  const textWidth: number = text.getBoundingClientRect().width;
  probe.remove();
  text.remove();
  sheet.remove();
  if (probeWidth === 0 || textWidth === 0) {
    return igntLocaleHourCycle(locale);
  }
  return probeWidth > textWidth * twelveHourWidthRatio ? 'h12' : 'h23';
}

/**
 * Whether the page runs on a touch screen, where a time input opens the device's own picker.
 */
export function igntIsCoarsePointer(view: Window | null): boolean {
  return typeof view?.matchMedia === 'function' && view.matchMedia('(pointer: coarse)').matches;
}
