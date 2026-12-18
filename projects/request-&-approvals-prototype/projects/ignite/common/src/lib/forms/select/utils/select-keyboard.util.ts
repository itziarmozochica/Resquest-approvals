/**
 * The keyCode a browser reports for a key an input method is processing.
 */
const imeProcessKeyCode = 229;

/**
 * Whether an input method is composing when `event` fires. Safari ends the composition before the key that confirms
 * or cancels it, so only the deprecated keyCode 229 still marks that key.
 */
export function igntSelectIsComposing(event: KeyboardEvent): boolean {
  // eslint-disable-next-line @typescript-eslint/no-deprecated -- Safari fires compositionend before the confirming key, and keyCode 229 is the only signal left
  return event.isComposing || event.keyCode === imeProcessKeyCode;
}
