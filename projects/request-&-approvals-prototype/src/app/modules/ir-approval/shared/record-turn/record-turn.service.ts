// DESIGN SHORTCUT, NOT PART OF THE TASK
// Prototype-only: keeps whose turn it is on each request/approval in the browser. In FeverZone the turn is a status
// stored by the backend and changed through the API.
import { Injectable, signal } from '@angular/core';

export type RecordTurn = 'partner' | 'fever';

const STORAGE_KEY = 'ra-record-turns';

@Injectable({ providedIn: 'root' })
export class RecordTurnService {
  /** Turns changed by hand; anything not listed keeps the turn its own status implies. */
  readonly overrides = signal<Record<string, RecordTurn>>(this.#read());

  turnOf(id: string, fallback: RecordTurn | null): RecordTurn | null {
    return this.overrides()[id] ?? fallback;
  }

  set(id: string, turn: RecordTurn): void {
    this.overrides.update(current => ({ ...current, [id]: turn }));
    try {
      sessionStorage.setItem(STORAGE_KEY, JSON.stringify(this.overrides()));
    } catch {
      // Storage can be unavailable; the change then lasts only for this page load.
    }
  }

  #read(): Record<string, RecordTurn> {
    try {
      return JSON.parse(sessionStorage.getItem(STORAGE_KEY) ?? '{}') as Record<string, RecordTurn>;
    } catch {
      return {};
    }
  }
}
