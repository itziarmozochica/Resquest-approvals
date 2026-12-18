import { createRequire } from 'node:module';
import { after, describe, it } from 'node:test';
import { RuleTester } from '@angular-eslint/test-utils';

const require = createRequire(import.meta.url);
const templateParser = require('@angular-eslint/template-parser');

RuleTester.afterAll = after;
RuleTester.describe = describe;
RuleTester.it = it;

export function createTemplateRuleTester() {
  return new RuleTester({
    languageOptions: {
      parser: templateParser,
    },
  });
}
