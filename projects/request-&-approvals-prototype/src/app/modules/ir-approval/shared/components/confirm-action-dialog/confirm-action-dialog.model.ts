/**
 * `cancel` drops unsaved work (X icon); `remove` deletes something for good (warning icon);
 * `duplicate` makes a copy (copy icon, brand button instead of danger).
 */
export type ConfirmActionKind = 'cancel' | 'duplicate' | 'remove';

/**
 * Texts of a cancel or remove confirmation, already translated. `actionLabel` is both the title and the danger
 * button on the right ("Cancel creation", "Remove printing configuration"); `dismissLabel` is the secondary button.
 */
export interface ConfirmActionDialogData {
  actionLabel: string;
  description: string;
  dismissLabel: string;
  kind: ConfirmActionKind;
  question: string;
}
