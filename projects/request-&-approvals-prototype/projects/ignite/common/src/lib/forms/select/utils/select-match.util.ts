import type { IgntSelectMatchPart } from '../models/select-match.model';
import { igntSelectFoldText } from './select.util';

/**
 * The label cut in the pieces that match `text` and the ones that do not, in order, ignoring case and accents: `mal`
 * gives `Mál` and `aga`. Empty when nothing matches or `text` is blank.
 */
export function igntSelectMatchParts(label: string, text: string): readonly IgntSelectMatchPart[] {
  const search: string = igntSelectFoldText(text.trim());
  if (search === '') {
    return [];
  }
  const characters: readonly string[] = Array.from(label);
  // Folding can drop a character, as a combining accent, so each folded one remembers where it comes from.
  const origins: readonly number[] = characters.flatMap((character: string, index: number) =>
    Array.from(igntSelectFoldText(character).split(''), () => index),
  );
  const folded: string = characters.map(igntSelectFoldText).join('');
  const parts: IgntSelectMatchPart[] = [];
  let shownCount = 0;
  function addPart(end: number, isMatch: boolean): void {
    if (end > shownCount) {
      parts.push({ isMatch, text: characters.slice(shownCount, end).join('') });
      shownCount = end;
    }
  }
  let start: number = folded.indexOf(search);
  while (start !== -1) {
    const end: number = start + search.length;
    addPart(origins[start], false);
    addPart(origins[end] ?? characters.length, true);
    start = folded.indexOf(search, end);
  }
  if (parts.length > 0) {
    addPart(characters.length, false);
  }
  return parts;
}
