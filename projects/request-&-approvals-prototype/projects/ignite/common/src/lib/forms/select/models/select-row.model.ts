import type { IgntSelectOption } from './select.model';

/**
 * One option of the panel's list, with the id that `aria-activedescendant` points at. Internal to `ignt-select`.
 */
export interface IgntSelectOptionRow<T> {
  /** Id of the label that describes a nested option: the label of the option it is listed under. */
  describedBy: string | null;
  id: string;
  /** Whether the checkbox shows its partial state. */
  isIndeterminate: boolean;
  isSelected: boolean;
  option: IgntSelectOption<T>;
}

/**
 * Title of a group of the panel's list, with its id for the group's `aria-labelledby`. Internal to `ignt-select`.
 */
export interface IgntSelectRowGroup {
  label: string;
  labelId: string;
}

/**
 * An entry at the top level of the panel's list: a group with its options, or one option on its own, with a `null`
 * group. Internal to `ignt-select`.
 */
export interface IgntSelectRow<T> {
  group: IgntSelectRowGroup | null;
  id: string;
  options: readonly IgntSelectOptionRow<T>[];
}

/**
 * A row under the list that is not an option: the loading row, the load error row or the no results row. Internal to
 * `ignt-select`.
 */
export interface IgntSelectStatusRow {
  isError: boolean;
  isLoading: boolean;
  text: string;
}
