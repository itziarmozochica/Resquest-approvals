/**
 * What `IgntSelectOverlay` calls while the panel is open. Internal to `@ignite/common`.
 */
export interface IgntSelectOverlayHandlers {
  /**
   * Runs for every key pressed while the panel is the topmost overlay, wherever the focus is.
   */
  readonly keydown: (event: KeyboardEvent) => void;
  /**
   * Runs for a press outside both the panel and the form field's box.
   */
  readonly outsidePointer: () => void;
}
