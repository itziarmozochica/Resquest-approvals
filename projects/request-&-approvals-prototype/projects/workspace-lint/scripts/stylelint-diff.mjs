#!/usr/bin/env node
// @ts-check
import { execSync, spawnSync } from 'child_process';
import { existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import micromatch from 'micromatch';
import { findAffectedFiles } from 'workspace-scripts/git-affected.mjs';

import { countErrors, pruneSuppressions } from './stylelint-prune-suppressions.mjs';

const isCI = process.env.CI === 'true';
const SUPPRESSIONS_FILE = 'stylelint-suppressions.json';

stylelintProject();

function stylelintProject() {
  const projectRoot = execSync('git rev-parse --show-prefix', { encoding: 'utf-8' }).trim();
  try {
    console.log(`📝 Linting SCSS files in ${projectRoot}`);

    const affectedFiles = findAffectedFiles(isCI, { extensions: ['.scss'] })
      // Match the affected files against the lint file patterns
      .filter(filePath => micromatch.isMatch(filePath, `${projectRoot}**/*.scss`))
      // At the root, leave each workspace package's files to its own run, with its config, ignore file and baseline
      .filter(filePath => projectRoot !== '' || !filePath.startsWith('projects/'))
      // Remove the project root from the file path
      .map(filePath => filePath.replace(projectRoot, ''));

    if (affectedFiles.length === 0) {
      console.log(`No affected files found.`);
      console.log(`✅ Linting completed\n`);
      return;
    }

    console.log(`\nWe are about to lint these files:`);
    console.log('----------------------------');
    console.log(affectedFiles.join('\n'));
    console.log('----------------------------\n');

    const result = spawnSync('pnpm', ['exec', 'stylelint', ...affectedFiles, '--quiet', '--allow-empty-input'], {
      stdio: 'inherit',
    });

    if (result.error) {
      throw result.error;
    }
    // Like `lint-diff`'s `--prune-suppressions`: local runs only, whatever the lint result.
    if (!isCI && existsSync(SUPPRESSIONS_FILE)) {
      pruneBaseline(affectedFiles);
    }
    if (result.status !== 0) {
      process.exit(result.status ?? 1);
    }

    console.log(`✅ Linting completed\n`);
  } catch (error) {
    console.error(`Error linting:`, error.message);
    process.exit(1);
  }
}

/**
 * Lowers the baseline to what the linted files hold now. Their real counts come from a second run against an
 * empty baseline, since the first one hides every recorded problem.
 * @param {string[]} files
 */
function pruneBaseline(files) {
  let recorded;
  try {
    recorded = JSON.parse(readFileSync(SUPPRESSIONS_FILE, 'utf-8'));
  } catch (error) {
    throw new Error(`${SUPPRESSIONS_FILE} is not valid JSON, so it was not pruned: ${error.message}`);
  }
  const dir = mkdtempSync(join(tmpdir(), 'stylelint-prune-'));
  try {
    const emptyBaseline = join(dir, SUPPRESSIONS_FILE);
    const report = join(dir, 'report.json');
    writeFileSync(emptyBaseline, '{}');
    const run = spawnSync(
      'pnpm',
      [
        'exec',
        'stylelint',
        ...files,
        '--allow-empty-input',
        '--formatter',
        'json',
        '--output-file',
        report,
        '--suppress-location',
        emptyBaseline,
      ],
      { stdio: 'ignore' },
    );
    if (run.error) {
      throw run.error;
    }
    const pruned = pruneSuppressions(recorded, countErrors(JSON.parse(readFileSync(report, 'utf-8'))), existsSync);
    if (JSON.stringify(pruned) !== JSON.stringify(recorded)) {
      writeFileSync(SUPPRESSIONS_FILE, `${JSON.stringify(pruned, null, 2)}\n`);
      console.log(`✂️  Pruned ${SUPPRESSIONS_FILE}: keep it in your change.`);
    }
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}
