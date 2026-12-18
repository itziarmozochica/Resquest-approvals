/**
 * Second line of a menu item: the reason it is disabled while it is, otherwise its description, as a Select option does.
 */
export function menuItemSecondaryText(description: string | undefined, disabledReason: string | undefined, disabled: boolean): string {
  if (disabled && disabledReason !== undefined && disabledReason !== '') {
    return disabledReason;
  }
  return description ?? '';
}
