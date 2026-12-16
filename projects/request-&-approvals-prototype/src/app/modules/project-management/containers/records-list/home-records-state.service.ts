import { Injectable, signal } from '@angular/core';

import type { RecordStatusMode, RecordTypeFilter } from './records-list.component';

/** The filters of the Project Management home table, kept while you open an item and come back. */
export interface HomeRecordsState {
  type: RecordTypeFilter;
  status: RecordStatusMode;
  launches: string[];
  cities: string[];
  title: string;
}

@Injectable({ providedIn: 'root' })
export class HomeRecordsStateService {
  readonly state = signal<HomeRecordsState | null>(null);
}
