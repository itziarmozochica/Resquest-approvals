/** A column the columns panel lists: fixed when it cannot be hidden, toggleable otherwise. */
export interface IgntTableManagedColumn {
  /** False for a column that cannot be hidden (the primary one, or an unkeyed one): listed as fixed, never toggled. */
  hideable: boolean;
  /** Column id: its `key`, or the internal id of a column declared without one. */
  id: string;
  label: string;
}
