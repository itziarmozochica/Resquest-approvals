import type { IgntSelectOption, IgntSelectOptionGroup, IgntSelectOptions, IgntSelectOptionTag } from '../../select/models/select.model';
import { igntIsSelectOptionGroup, igntSelectFlatOptions, igntSelectHasValue } from '../../select/utils/select.util';

/**
 * Whether an option has `text` as its label, ignoring case and the blanks around it. Accents count: `Malaga` is not
 * `Málaga`.
 */
export function igntInputSearchHasLabel<T>(options: IgntSelectOptions<T>, text: string): boolean {
  const search: string = normalise(text);
  return igntSelectFlatOptions(options).some((option: IgntSelectOption<T>) => normalise(option.label) === search);
}

/**
 * The options with `tag` on the ones whose value is in `newValues`.
 */
export function igntInputSearchTagOptions<T>(
  options: IgntSelectOptions<T>,
  newValues: readonly T[],
  tag: IgntSelectOptionTag,
): IgntSelectOptions<T> {
  if (newValues.length === 0) {
    return options;
  }
  function tagOption(option: IgntSelectOption<T>): IgntSelectOption<T> {
    return igntSelectHasValue(newValues, option.value) ? { ...option, tag } : option;
  }
  return options.map((item: IgntSelectOption<T> | IgntSelectOptionGroup<T>) =>
    igntIsSelectOptionGroup(item) ? { ...item, options: item.options.map(tagOption) } : tagOption(item),
  );
}

function normalise(text: string): string {
  return text.trim().normalize('NFC').toLocaleLowerCase();
}
