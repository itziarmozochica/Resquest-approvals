// @ts-check

import { execFileSync } from 'node:child_process';
import { readFileSync, writeFileSync } from 'node:fs';

/**
 * Adds the explicit `standalone: false` flag Angular 19 requires to every Component, Directive and
 * Pipe still declared in an NgModule.
 *
 * Angular's own `explicit-standalone-flag` migration reprints each decorator through the TypeScript
 * printer, which reorders the properties and breaks the alphabetical order the component guide
 * requires, and it strips `standalone: true` from the files that carry it. This inserts the property
 * in its alphabetical position instead: one added line per decorator, nothing removed.
 *
 * The decision replicates the schematic's own three-way split (already flagged / standalone /
 * declarable), with `imports` standing in for "is standalone". It scans the tree rather than a fixed
 * file list, so it is re-runnable: after a rebase it reports whatever declarables the base branch has
 * added in the meantime, and it is a no-op on a tree that is already flagged.
 *
 * Usage:
 *   node projects/workspace-scripts/standalone-flag.mjs           # report only; exits 1 if there are cases
 *   node projects/workspace-scripts/standalone-flag.mjs --write   # apply
 */

const DECORATORS = ['Component', 'Directive', 'Pipe'];
const DECORATOR_START = new RegExp(`@(${DECORATORS.join('|')})\\s*\\(\\s*\\{`, 'g');
const KEY = /^([A-Za-z_$][\w$]*|'[^']*'|"[^"]*")\s*:/;
const FLAG = 'standalone: false';

/**
 * Whether a decorable still needs the flag. `standalone` means it is already explicit; `imports`
 * means it is standalone, which is the schematic's own proxy for the same question.
 *
 * @param {string[]} keys - Top-level property names of the decorator's object literal.
 * @returns {boolean} Whether `standalone: false` has to be added.
 */
export function needsFlag(keys) {
  return !keys.includes('standalone') && !keys.includes('imports');
}

/**
 * Walks an object literal, skipping over strings, template literals, comments and nested
 * braces/brackets, and collects its top-level property names with their offsets.
 *
 * @param {string} source - File contents.
 * @param {number} openIndex - Offset of the literal's opening brace.
 * @returns {{ end: number, keys: { name: string, start: number, entryStart: number }[] } | null}
 */
function scanObjectLiteral(source, openIndex) {
  const keys = [];
  let index = openIndex + 1;
  let depth = 1;
  let entryStart = index;
  let expectKey = true;

  while (index < source.length) {
    const char = source[index];
    const pair = source.slice(index, index + 2);

    if (pair === '//') {
      const lineEnd = source.indexOf('\n', index);
      if (lineEnd === -1) break;
      index = lineEnd;
      continue;
    }
    if (pair === '/*') {
      const commentEnd = source.indexOf('*/', index);
      if (commentEnd === -1) break;
      index = commentEnd + 2;
      continue;
    }
    if (char === '"' || char === "'") {
      index = skipQuoted(source, index, char);
      continue;
    }
    if (char === '`') {
      index = skipTemplate(source, index);
      continue;
    }
    if (char === '{' || char === '[' || char === '(') {
      depth += 1;
      index += 1;
      continue;
    }
    if (char === '}' || char === ']' || char === ')') {
      depth -= 1;
      if (depth === 0) return { end: index, keys };
      index += 1;
      continue;
    }
    if (depth === 1) {
      if (char === ',') {
        expectKey = true;
        entryStart = index + 1;
        index += 1;
        continue;
      }
      if (expectKey && !/\s/.test(char)) {
        const match = KEY.exec(source.slice(index));
        if (match) {
          keys.push({ name: match[1].replace(/^['"]|['"]$/g, ''), start: index, entryStart });
          expectKey = false;
        }
      }
    }
    index += 1;
  }

  return null;
}

/**
 * @param {string} source - File contents.
 * @param {number} index - Offset of the opening quote.
 * @param {string} quote - The quote character to close on.
 * @returns {number} Offset just past the closing quote.
 */
function skipQuoted(source, index, quote) {
  let cursor = index + 1;
  while (cursor < source.length && source[cursor] !== quote) {
    cursor += source[cursor] === '\\' ? 2 : 1;
  }
  return cursor + 1;
}

/**
 * @param {string} source - File contents.
 * @param {number} index - Offset of the opening backtick.
 * @returns {number} Offset just past the closing backtick.
 */
function skipTemplate(source, index) {
  let cursor = index + 1;
  while (cursor < source.length && source[cursor] !== '`') {
    if (source[cursor] === '\\') {
      cursor += 2;
      continue;
    }
    if (source.slice(cursor, cursor + 2) === '${') {
      let depth = 1;
      cursor += 2;
      while (cursor < source.length && depth > 0) {
        if (source[cursor] === '{') depth += 1;
        else if (source[cursor] === '}') depth -= 1;
        cursor += 1;
      }
      continue;
    }
    cursor += 1;
  }
  return cursor + 1;
}

/**
 * Finds every declarable decorator in a file.
 *
 * @param {string} source - File contents.
 * @returns {{ kind: string, openIndex: number, end: number, keys: { name: string, start: number, entryStart: number }[] }[]}
 */
export function findDecorators(source) {
  const found = [];
  DECORATOR_START.lastIndex = 0;
  let match;

  while ((match = DECORATOR_START.exec(source)) !== null) {
    const openIndex = source.indexOf('{', match.index);
    const literal = scanObjectLiteral(source, openIndex);
    if (literal === null) continue;
    found.push({ kind: match[1], openIndex, end: literal.end, keys: literal.keys });
  }

  return found;
}

/**
 * Inserts the flag in its alphabetical position among the decorator's own properties.
 *
 * @param {string} source - File contents.
 * @param {{ openIndex: number, end: number, keys: { name: string, start: number, entryStart: number }[] }} decorator - One decorator, as returned by findDecorators.
 * @returns {string} The file with one line added.
 */
export function insertFlag(source, decorator) {
  const { openIndex, end, keys } = decorator;
  const body = source.slice(openIndex + 1, end);
  const successor = keys.find(key => key.name > 'standalone');

  if (body.includes('\n')) {
    const lineStart = source.lastIndexOf('\n', openIndex) + 1;
    const baseIndent = /^[ \t]*/.exec(source.slice(lineStart))?.[0] ?? '';
    const indent = `${baseIndent}  `;

    if (successor !== undefined) {
      const at = source.lastIndexOf('\n', successor.start) + 1;
      return `${source.slice(0, at)}${indent}${FLAG},\n${source.slice(at)}`;
    }
    if (keys.length > 0) {
      const at = source.lastIndexOf('\n', end) + 1;
      return `${source.slice(0, at)}${indent}${FLAG},\n${source.slice(at)}`;
    }
    return `${source.slice(0, openIndex + 1)}\n${indent}${FLAG},\n${baseIndent}${source.slice(end)}`;
  }

  if (successor !== undefined) {
    return `${source.slice(0, successor.entryStart)} ${FLAG},${source.slice(successor.entryStart)}`;
  }

  const inner = body.trim();
  const head = inner === '' ? '' : ` ${inner}${inner.endsWith(',') ? '' : ','}`;
  return `${source.slice(0, openIndex + 1)}${head} ${FLAG} ${source.slice(end)}`;
}

/**
 * Applies the flag to every declarable in one file.
 *
 * @param {string} source - File contents.
 * @returns {{ source: string, added: { kind: string, line: number, keys: string[] }[] }}
 */
export function applyToSource(source) {
  const pending = findDecorators(source).filter(decorator => needsFlag(decorator.keys.map(key => key.name)));
  const added = pending.map(decorator => ({
    kind: decorator.kind,
    line: source.slice(0, decorator.openIndex).split('\n').length,
    keys: decorator.keys.map(key => key.name),
  }));

  // Right to left, so the offsets of the decorators still to patch stay valid.
  const patched = [...pending].reverse().reduce((current, decorator) => insertFlag(current, decorator), source);

  return { source: patched, added };
}

/**
 * @returns {string[]} Every TypeScript file Git tracks.
 */
function trackedTypeScriptFiles() {
  return execFileSync('git', ['ls-files', '*.ts'], { encoding: 'utf-8', maxBuffer: 64 * 1024 * 1024 })
    .split('\n')
    .filter(filePath => filePath.endsWith('.ts'));
}

/**
 * @param {boolean} write - Whether to apply the change or only report it.
 * @returns {number} Process exit code: 1 when there are declarables left to flag.
 */
function run(write) {
  const files = trackedTypeScriptFiles();
  let decorators = 0;
  let touched = 0;

  for (const filePath of files) {
    const source = readFileSync(filePath, 'utf8');
    if (!DECORATORS.some(decorator => source.includes(`@${decorator}`))) continue;

    const { source: patched, added } = applyToSource(source);
    if (added.length === 0) continue;

    decorators += added.length;
    touched += 1;
    for (const { kind, line, keys } of added) {
      console.log(`  ${filePath}:${line} @${kind} [${keys.join(', ')}]`);
    }
    if (write) writeFileSync(filePath, patched);
  }

  console.log(`${files.length} .ts files scanned, ${decorators} decorators in ${touched} files need \`${FLAG}\``);
  if (decorators > 0 && write) console.log('Applied. Run prettier on the touched files if your editor does not.');

  return decorators === 0 ? 0 : 1;
}

if (import.meta.url === `file://${process.argv[1]}`) {
  process.exit(run(process.argv.includes('--write')));
}
