// @ts-check
// Run with: node --test projects/workspace-scripts/standalone-flag.test.mjs

import assert from 'node:assert/strict';
import test from 'node:test';

import { applyToSource, findDecorators, needsFlag } from './standalone-flag.mjs';

test('the three-way decision matches the schematic: flagged and standalone are left alone', () => {
  assert.equal(needsFlag(['selector', 'templateUrl']), true);
  assert.equal(needsFlag(['selector', 'standalone', 'templateUrl']), false);
  assert.equal(needsFlag(['imports', 'selector', 'templateUrl']), false);
});

test('the flag lands in its alphabetical position, before the first later key', () => {
  const source = [
    '@Component({',
    "  selector: 'app-thing',",
    "  styleUrls: ['./thing.component.scss'],",
    "  templateUrl: './thing.component.html',",
    '})',
    'export class ThingComponent {}',
  ].join('\n');

  assert.equal(
    applyToSource(source).source,
    [
      '@Component({',
      "  selector: 'app-thing',",
      '  standalone: false,',
      "  styleUrls: ['./thing.component.scss'],",
      "  templateUrl: './thing.component.html',",
      '})',
      'export class ThingComponent {}',
    ].join('\n'),
  );
});

test('with no later key the flag goes last, keeping the trailing comma', () => {
  const source = ['@Pipe({', "  name: 'thing',", '})', 'export class ThingPipe {}'].join('\n');

  assert.equal(
    applyToSource(source).source,
    ['@Pipe({', "  name: 'thing',", '  standalone: false,', '})', 'export class ThingPipe {}'].join('\n'),
  );
});

test('a one-liner stays a one-liner, empty object included', () => {
  assert.equal(applyToSource('@Directive({})').source, '@Directive({ standalone: false })');
  assert.equal(applyToSource("@Pipe({ name: 'thing' })").source, "@Pipe({ name: 'thing', standalone: false })");
  assert.equal(
    applyToSource("@Component({ selector: 'a', template: '' })").source,
    "@Component({ selector: 'a', standalone: false, template: '' })",
  );
});

test('only declarables are touched, so services and modules are left alone', () => {
  for (const source of ["@Injectable({ providedIn: 'root' })", '@NgModule({ declarations: [ThingComponent] })']) {
    assert.equal(applyToSource(source).source, source);
  }
});

test('braces inside templates, strings and comments do not fool the scanner', () => {
  const source = [
    '@Component({',
    '  // A note about { braces } in a comment',
    "  selector: 'app-thing',",
    '  template: `<p>{{ value() }}</p>`,',
    '})',
    'export class ThingComponent {}',
  ].join('\n');

  const [decorator] = findDecorators(source);
  assert.deepEqual(
    decorator.keys.map(key => key.name),
    ['selector', 'template'],
  );
  assert.match(applyToSource(source).source, /selector: 'app-thing',\n {2}standalone: false,\n {2}template: /);
});

test('a second pass adds nothing, so it is safe to re-run after a rebase', () => {
  const source = ['@Component({', "  selector: 'app-thing',", "  templateUrl: './thing.component.html',", '})'].join('\n');

  const first = applyToSource(source);
  const second = applyToSource(first.source);

  assert.equal(first.added.length, 1);
  assert.equal(second.added.length, 0);
  assert.equal(second.source, first.source);
});
