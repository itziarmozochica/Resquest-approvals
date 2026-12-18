import { linkedSignal, type Signal } from '@angular/core';

export function isAppendedChunk<TData>(previous: readonly TData[], next: readonly TData[]): boolean {
  if (previous.length === 0) return true;
  if (next.length < previous.length) return false;
  const lastIndex = previous.length - 1;

  return next[0] === previous[0] && next[lastIndex] === previous[lastIndex];
}

export function countDataReplacements<TData>(data: Signal<readonly TData[]>): Signal<number> {
  return linkedSignal<readonly TData[], number>({
    source: data,
    computation: (rows, previous) => {
      if (previous === undefined) return 0;

      return isAppendedChunk(previous.source, rows) ? previous.value : previous.value + 1;
    },
  });
}
