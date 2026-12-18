import type { IgntSelectOptionRow, IgntSelectRow } from '../models/select-row.model';
import type { IgntSelectTranslations } from '../models/select-translations';
import type { IgntSelectOption, IgntSelectOptionGroup, IgntSelectOptions, IgntSelectValue } from '../models/select.model';

const MATCH_RANKS = { equal: 0, none: 3, start: 1, within: 2 } as const;

/**
 * Whether an entry of the list is a group of options rather than an option.
 */
export function igntIsSelectOptionGroup<T>(item: IgntSelectOption<T> | IgntSelectOptionGroup<T>): item is IgntSelectOptionGroup<T> {
  return 'options' in item;
}

/**
 * Every option of the list in the order it is listed, with the groups opened up.
 */
export function igntSelectFlatOptions<T>(options: IgntSelectOptions<T>): readonly IgntSelectOption<T>[] {
  return options.flatMap((item: IgntSelectOption<T> | IgntSelectOptionGroup<T>) => (igntIsSelectOptionGroup(item) ? item.options : [item]));
}

/**
 * The option whose value is `value`, compared with `Object.is`, or `null` when the list has none.
 */
export function igntSelectFindOption<T>(options: IgntSelectOptions<T>, value: T | null): IgntSelectOption<T> | null {
  return igntSelectFlatOptions(options).find((option: IgntSelectOption<T>) => Object.is(option.value, value)) ?? null;
}

/**
 * Whether `values` holds `value`, compared with `Object.is`.
 */
export function igntSelectHasValue<T>(values: readonly T[], value: T): boolean {
  return values.some((item: T) => Object.is(item, value));
}

/**
 * Whether a select's value is the list of values of a multiple select.
 */
export function igntIsSelectValueList<T>(value: IgntSelectValue<T>): value is readonly T[] {
  return Array.isArray(value);
}

/**
 * The values of a multiple select in the order they were picked: the list itself, nothing for `null`, and a single
 * value written by a form as a list of one.
 */
export function igntSelectValueList<T>(value: IgntSelectValue<T>): readonly T[] {
  if (igntIsSelectValueList(value)) {
    return value;
  }
  return value === null ? [] : [value];
}

/**
 * Whether `values` holds every one of `wanted`, and at least one: an empty `wanted` is never all chosen.
 */
export function igntSelectHasAll<T>(values: readonly T[], wanted: readonly T[]): boolean {
  return wanted.length > 0 && wanted.every((value: T) => igntSelectHasValue(values, value));
}

/**
 * The labels of the options of `values`, in the order of `values`. Values with no option are left out.
 */
export function igntSelectLabels<T>(options: IgntSelectOptions<T>, values: readonly T[]): readonly string[] {
  return values
    .map((value: T) => igntSelectFindOption(options, value)?.label)
    .filter((label: string | undefined): label is string => label !== undefined);
}

/**
 * The values with `value` removed when they hold it, or added at the end when they do not.
 */
export function igntSelectToggleValue<T>(values: readonly T[], value: T): readonly T[] {
  return igntSelectHasValue(values, value) ? values.filter((item: T) => !Object.is(item, value)) : [...values, value];
}

/**
 * The values of the enabled options of the list, in the order they are listed.
 */
export function igntSelectEnabledValues<T>(options: IgntSelectOptions<T>): readonly T[] {
  return igntSelectFlatOptions(options)
    .filter((option: IgntSelectOption<T>) => option.disabled !== true)
    .map((option: IgntSelectOption<T>) => option.value);
}

/**
 * The values after select all: every enabled value is removed when all of them are chosen; otherwise the missing ones
 * are added at the end, in the order they are listed. Values of other options are kept.
 */
export function igntSelectAllValues<T>(values: readonly T[], enabledValues: readonly T[]): readonly T[] {
  if (igntSelectHasAll(values, enabledValues)) {
    return values.filter((value: T) => !igntSelectHasValue(enabledValues, value));
  }
  return [...values, ...enabledValues.filter((value: T) => !igntSelectHasValue(values, value))];
}

/**
 * The list with every option that is neither chosen nor already disabled turned into a disabled option with `reason`,
 * for a multiple select that holds its maximum.
 */
export function igntSelectLimitOptions<T>(options: IgntSelectOptions<T>, values: readonly T[], reason: string): IgntSelectOptions<T> {
  function limit(option: IgntSelectOption<T>): IgntSelectOption<T> {
    return option.disabled === true || igntSelectHasValue(values, option.value)
      ? option
      : { ...option, disabled: true, disabledReason: reason };
  }
  return options.map((item: IgntSelectOption<T> | IgntSelectOptionGroup<T>) =>
    igntIsSelectOptionGroup(item) ? { ...item, options: item.options.map(limit) } : limit(item),
  );
}

/**
 * Text of the field of a multiple select: the first `threshold` labels joined with commas, then `more` with the number
 * of values left out, as in "English, Spanish +1". `count` is the number of values, which is more than the labels when
 * some value has no known option; those values are counted in the "+N". Empty when there is no label.
 */
export function igntSelectSummary(
  labels: readonly string[],
  threshold: number,
  more: (count: number) => string,
  count: number = labels.length,
): string {
  if (labels.length === 0) {
    return '';
  }
  const shown: string = labels.slice(0, threshold).join(', ');
  const hiddenCount: number = count - Math.min(labels.length, threshold);
  return hiddenCount > 0 ? `${shown} ${more(hiddenCount)}` : shown;
}

/**
 * Id of the label of the row of an option: the option's description of the nested options under it points at it.
 */
export function igntSelectOptionLabelId(optionId: string): string {
  return `${optionId}-label`;
}

/**
 * The rows of the panel: each option with an id made from `idPrefix` and its position in the flat list, whether its
 * value is one of `values`, and, in a multiple select, whether it shows its partial state, which an `indeterminate`
 * option does until it is chosen; each group with the id of its title. A nested option is described by the label of
 * the nearest option above it that is not nested, looking no further up than the start of its group, or than the
 * group above it when it is in none. A group with no option is left out.
 */
export function igntSelectRows<T>(
  options: IgntSelectOptions<T>,
  idPrefix: string,
  values: readonly unknown[],
  isMultiple: boolean,
): readonly IgntSelectRow<T>[] {
  const items: IgntSelectOptions<T> = options.filter(
    (item: IgntSelectOption<T> | IgntSelectOptionGroup<T>) => !igntIsSelectOptionGroup(item) || item.options.length > 0,
  );
  const offsets: readonly number[] = items.reduce<readonly number[]>(
    (previous: readonly number[], item: IgntSelectOption<T> | IgntSelectOptionGroup<T>) => [
      ...previous,
      (previous.at(-1) ?? 0) + (igntIsSelectOptionGroup(item) ? item.options.length : 1),
    ],
    [0],
  );
  let parentLabelId: string | null = null;
  return items.map((item: IgntSelectOption<T> | IgntSelectOptionGroup<T>, index: number): IgntSelectRow<T> => {
    const offset: number = offsets[index];
    function toOptionRow(option: IgntSelectOption<T>, optionIndex: number): IgntSelectOptionRow<T> {
      const id = `${idPrefix}-option-${offset + optionIndex}`;
      const isSelected: boolean = igntSelectHasValue<unknown>(values, option.value);
      const isNested: boolean = option.nested === true;
      parentLabelId = isNested ? parentLabelId : igntSelectOptionLabelId(id);
      return {
        describedBy: isNested ? parentLabelId : null,
        id,
        isIndeterminate: isMultiple && !isSelected && option.indeterminate === true,
        isSelected,
        option,
      };
    }
    if (igntIsSelectOptionGroup(item)) {
      parentLabelId = null;
      const groupOptions: readonly IgntSelectOptionRow<T>[] = item.options.map(toOptionRow);
      parentLabelId = null;
      return {
        group: { label: item.label, labelId: `${idPrefix}-group-${index}-label` },
        id: `${idPrefix}-group-${index}`,
        options: groupOptions,
      };
    }
    return { group: null, id: `${idPrefix}-option-${offset}`, options: [toOptionRow(item, 0)] };
  });
}

/**
 * Text folded for matching: lower case and with no accents, so `Málaga` matches `mal`.
 */
export function igntSelectFoldText(text: string): string {
  return text
    .normalize('NFD')
    .replace(/\p{Mn}/gu, '')
    .toLocaleLowerCase();
}

/**
 * The list with only the options whose label, description or keywords hold `text`, ignoring case and accents. The
 * options a text equals come first, then the ones a text starts with, then the rest, each in the order they are
 * listed; a group sorts its own options and keeps its place, and a group with none is left out. The matches are listed
 * flat: a nested option comes without `nested`, since its place no longer shows the option it is listed under. An empty
 * or blank text keeps the list as it is.
 */
export function igntSelectFilterOptions<T>(options: IgntSelectOptions<T>, text: string): IgntSelectOptions<T> {
  const search: string = igntSelectFoldText(text.trim());
  if (search === '') {
    return options;
  }
  function rankOf(option: IgntSelectOption<T>): number {
    const texts: readonly string[] = [option.label, option.description ?? '', ...(option.keywords ?? [])].map(igntSelectFoldText);
    if (texts.includes(search)) {
      return MATCH_RANKS.equal;
    }
    if (texts.some((optionText: string) => optionText.startsWith(search))) {
      return MATCH_RANKS.start;
    }
    return texts.some((optionText: string) => optionText.includes(search)) ? MATCH_RANKS.within : MATCH_RANKS.none;
  }
  function unnest(option: IgntSelectOption<T>): IgntSelectOption<T> {
    return option.nested === true ? { ...option, nested: false } : option;
  }
  function filterAndSort(items: readonly IgntSelectOption<T>[]): readonly IgntSelectOption<T>[] {
    return items
      .map((option: IgntSelectOption<T>) => ({ option, rank: rankOf(option) }))
      .filter(({ rank }: { rank: number }) => rank !== MATCH_RANKS.none)
      .sort((first: { rank: number }, second: { rank: number }) => first.rank - second.rank)
      .map(({ option }: { option: IgntSelectOption<T> }) => unnest(option));
  }
  if (!options.some(igntIsSelectOptionGroup)) {
    return filterAndSort(igntSelectFlatOptions(options));
  }
  return options.flatMap((item: IgntSelectOption<T> | IgntSelectOptionGroup<T>): IgntSelectOptions<T> => {
    if (!igntIsSelectOptionGroup(item)) {
      return rankOf(item) === MATCH_RANKS.none ? [] : [unnest(item)];
    }
    const groupOptions: readonly IgntSelectOption<T>[] = filterAndSort(item.options);
    return groupOptions.length === 0 ? [] : [{ ...item, options: groupOptions }];
  });
}

/**
 * Index of the option a typed text moves to, or `-1` when none matches. The same letter typed again cycles through
 * the options that start with it, starting after the active one; a longer text matches from the active one on.
 * Disabled options are skipped.
 */
export function igntSelectTypeaheadIndex<T>(options: readonly IgntSelectOption<T>[], activeIndex: number, typed: string): number {
  const text: string = igntSelectFoldText(typed);
  if (text === '') {
    return -1;
  }
  const isRepeatedLetter: boolean = text.replaceAll(text[0], '') === '';
  const search: string = isRepeatedLetter ? text[0] : text;
  const start: number = isRepeatedLetter ? activeIndex + 1 : Math.max(activeIndex, 0);
  for (let step = 0; step < options.length; step += 1) {
    const index: number = (start + step) % options.length;
    const option: IgntSelectOption<T> = options[index];
    if (option.disabled !== true && igntSelectFoldText(option.label).startsWith(search)) {
      return index;
    }
  }
  return -1;
}

/**
 * What a multiple select announces when its values change: "Limit reached · 2 of 2" at the maximum, "3 selected"
 * otherwise.
 */
export function igntSelectCountAnnouncement(translations: IgntSelectTranslations, count: number, max: number | undefined): string {
  return max !== undefined && count >= max ? translations.limitReached(count, max) : translations.selectedCount(count);
}

/**
 * The options whose labels the select knows: the `given` ones first, then those of `known` whose value none of the
 * `given` ones holds, so a chosen value keeps its label after a search replaces the list.
 */
export function igntSelectKnownOptions<T>(
  given: readonly IgntSelectOption<T>[],
  known: readonly IgntSelectOption<T>[],
): readonly IgntSelectOption<T>[] {
  const givenKeys: ReadonlySet<unknown> = new Set(given.map((option: IgntSelectOption<T>) => igntSelectValueKey(option.value)));
  return [...given, ...known.filter((option: IgntSelectOption<T>) => !givenKeys.has(igntSelectValueKey(option.value)))];
}

const NEGATIVE_ZERO_KEY: unique symbol = Symbol('-0');

/**
 * A key for a `Set` that tells values apart as `Object.is` does: a `Set` compares with SameValueZero, which holds `0`
 * and `-0` equal, so `-0` gets a key of its own.
 */
function igntSelectValueKey(value: unknown): unknown {
  return Object.is(value, -0) ? NEGATIVE_ZERO_KEY : value;
}

/**
 * Whether a scrolling list shows its last rows: what is left below the view is at most one row of the `visibleRows`
 * rows the view holds.
 */
export function igntSelectIsScrolledToEnd(
  list: Pick<HTMLElement, 'clientHeight' | 'scrollHeight' | 'scrollTop'>,
  visibleRows: number,
): boolean {
  return list.scrollHeight - list.scrollTop - list.clientHeight <= list.clientHeight / visibleRows;
}
