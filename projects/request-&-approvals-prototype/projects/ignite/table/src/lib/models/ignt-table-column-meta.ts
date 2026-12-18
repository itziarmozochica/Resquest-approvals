import type { TemplateRef } from '@angular/core';

import type { IgntTableColumnWidthBounds } from '../utils/table-column-width.util';
import type { IgntTableCellContext } from './ignt-table-cell-context';
import type { IgntTableColumnAlign } from './ignt-table-column-align';
import type { IgntTableColumnPin } from './ignt-table-column-pin';
import type { IgntTableColumnType } from './ignt-table-column-type';

export interface IgntTableColumnMeta<TData> {
  align?: IgntTableColumnAlign;
  cellTemplateRef?: TemplateRef<IgntTableCellContext<TData>>;
  columnType?: IgntTableColumnType;
  headerTemplateRef?: TemplateRef<void>;
  pinned?: IgntTableColumnPin;
  /** False for action columns and columns without `key`, whose generated id is set per instance, so it is not stable across page loads and cannot keep a stored width. */
  resizable?: boolean;
  widthBounds?: IgntTableColumnWidthBounds;
}
