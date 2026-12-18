#!/usr/bin/env node
// @ts-check

/**
 * This script lints changed files for a given Angular project applying enforcement rules.
 * Useful for local developement (Husky hooks) and CI (feature branches) to ensure code quality and consistency.
 *
 * We use the ESLint CLI because we rely on the Bulk Suppressions feature for enforcement purposes.
 * At the moment, the ESLint CLI is the only way use this feature. Once it is available in the ESLint Node API,
 * we can iterate and check if it works out-of-the-box with the Angular CLI by using the `ng lint` command as Angular Lint Builder uses
 * the ESLint Node API under the hood.
 *
 * @see {@link https://github.com/eslint/eslint/issues/19603}
 */
import { execSync, spawnSync } from 'child_process';

import micromatch from 'micromatch';
import { getTargetOptions } from 'workspace-scripts/angular-workspace.mjs';
import { findAffectedFiles } from 'workspace-scripts/git-affected.mjs';

const isCI = process.env.CI === 'true';

lintProject(isCI);

/**
 * Lints a project.
 * @param {boolean} isCI - Whether the linting is running in CI mode.
 */

function lintProject(isCI) {
  const projectRoot = execSync('git rev-parse --show-prefix', { encoding: 'utf-8' }).trim();
  try {
    console.log(`📝 Linting TS files in ${projectRoot}`);
    const lintConfig = getLintConfigFromAngularJson(isCI);
    const affectedFiles = findAffectedFiles(isCI, { extensions: ['.ts', '.mjs', '.html', '.js'] })
      // Match the affected files against the lint file patterns
      .filter(filePath => micromatch.isMatch(filePath, `${projectRoot}${lintConfig.lintFilePatterns[0]}`))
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

    const args = [
      'exec',
      'eslint',
      ...affectedFiles,
      '--quiet',
      '--config',
      lintConfig.eslintConfig,
      ...(!isCI ? ['--prune-suppressions'] : []),
      '--suppressions-location',
      lintConfig.suppressionsLocation,
      '--no-error-on-unmatched-pattern',
      '--no-inline-config',
      ...process.argv.slice(2),
    ];

    const result = spawnSync('pnpm', args, {
      stdio: 'inherit',
      env: {
        ...process.env,
        WORKSPACE_LINT_ENFORCEMENT_ENABLED: 'true',
      },
    });

    if (result.error) {
      throw result.error;
    }
    if (result.status !== 0) {
      process.exit(result.status ?? 1);
    }

    console.log(`✅ Linting completed.`);
  } catch (error) {
    if (error.status === 1 && !error.stderr) {
      process.exit(1);
    }
    console.error(`Error linting files:`, error.message);
    process.exit(1);
  }
}

/**
 * Reads angular.json and extracts lint configuration for a project.
 *
 * @param {boolean} isCI - Whether the linting is running in CI mode
 * @returns {{
 *   eslintConfig: string,
 *   lintFilePatterns: string[],
 *   suppressionsLocation: string,
 *   format: string,
 *   quiet: boolean
 * }} Lint configuration
 */
function getLintConfigFromAngularJson(isCI = false) {
  const lintTargetOptions = getTargetOptions(undefined, 'lint', isCI ? 'ci' : undefined);

  return {
    eslintConfig: lintTargetOptions.eslintConfig || 'eslint.config.mjs',
    lintFilePatterns: lintTargetOptions.lintFilePatterns || [],
    suppressionsLocation: 'eslint-suppressions.json',
    format: lintTargetOptions.format,
    quiet: lintTargetOptions.quiet,
  };
}
