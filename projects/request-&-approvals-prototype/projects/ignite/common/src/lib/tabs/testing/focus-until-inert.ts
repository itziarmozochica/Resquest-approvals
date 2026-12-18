/**
 * Focuses the element and blurs it the moment `inert` is set on it, the way a browser drops the focus to the body. jsdom does
 * not implement `inert`, so a spec that relies on that loss of focus calls this instead.
 */
export function igntFocusUntilInert(element: HTMLElement | null): void {
  if (!element) {
    return;
  }
  element.focus();
  jest.spyOn(element, 'setAttribute').mockImplementation((name: string, value: string) => {
    Element.prototype.setAttribute.call(element, name, value);
    if (name === 'inert') {
      element.blur();
    }
  });
}
