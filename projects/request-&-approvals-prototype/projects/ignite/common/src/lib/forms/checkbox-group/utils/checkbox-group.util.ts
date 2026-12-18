/**
 * Whether the group's value holds the option's value.
 */
export function igntCheckboxGroupHasValue<T>(value: readonly T[], optionValue: T): boolean {
  return value.some((item: T) => Object.is(item, optionValue));
}

/**
 * The group's value after the user checks or unchecks one option: the checked options' values in the order of
 * `optionValues`, then every value that matches no option, kept as it was.
 */
export function igntCheckboxGroupToggle<T>(
  value: readonly T[],
  optionValues: readonly T[],
  optionValue: T,
  isChecked: boolean,
): readonly T[] {
  const checkedOptionValues: readonly T[] = optionValues.filter((item: T, index: number) => {
    const isFirst: boolean = optionValues.findIndex((other: T) => Object.is(other, item)) === index;
    return isFirst && (Object.is(item, optionValue) ? isChecked : igntCheckboxGroupHasValue(value, item));
  });
  return [...checkedOptionValues, ...value.filter((item: T) => !igntCheckboxGroupHasValue(optionValues, item))];
}
