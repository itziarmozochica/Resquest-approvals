// @ts-check

import { execFileSync, execSync } from 'node:child_process';

/**
 * Finds and returns a list of changed files in the current Git working tree.
 * In CI mode, it compares the current branch or commit against the target branch (default: origin/master).
 * In local mode, it collects staged, unstaged, and committed files.
 * Only files with specified extensions that are added or modified are included.
 * Returns an array of unique file paths.
 *
 * @param {Object} options - Configuration options
 * @param {string[]} [options.extensions] - File extensions to include (default: [])
 * @param {string[]} [options.excludedFiles] - Files to exclude from the results (default: [])
 * @param {boolean} [options.quiet] - Suppress the narration on stdout; errors still go to stderr (default: false)
 * @returns {string[]} Array of changed file paths matching the criteria
 */
export function findAffectedFiles(isCI, options = { extensions: [], excludedFiles: [] }) {
  const log = options.quiet ? () => {} : console.log;
  let changedFilesRaw = '';

  try {
    if (isCI) {
      /**
       * Prefer TURBO_SCM_BASE (already qualified as `origin/<branch>` by the Jenkinsfile
       * and matches Turbo's own --affected base). Fall back to raw Jenkins vars, then master.
       */
      const baseRef = process.env.TURBO_SCM_BASE ?? process.env.CHANGE_TARGET ?? 'origin/master';
      const branchRef = process.env.TURBO_SCM_HEAD ?? process.env.GIT_BRANCH ?? 'HEAD';
      const resolvedBaseRef = resolveGitRef(baseRef, undefined, true);
      const resolvedBranchRef = resolveGitRef(branchRef, 'HEAD');
      log(`CI mode detected. Comparing ${resolvedBranchRef} (${branchRef}) against ${resolvedBaseRef} (${baseRef})...`);
      changedFilesRaw = execSync(`git diff --name-only --diff-filter=AM ${resolvedBaseRef}...${resolvedBranchRef}`, {
        encoding: 'utf-8',
      });
    } else {
      log('Local mode detected. Collecting staged, unstaged, and committed TypeScript files...');
      const staged = execSync(`git diff --cached --name-only --diff-filter=AM`, { encoding: 'utf-8' });
      const unstaged = execSync(`git diff --name-only --diff-filter=AM`, { encoding: 'utf-8' });
      const committed = execSync(`git diff origin/master...HEAD --name-only --diff-filter=AM`, { encoding: 'utf-8' });
      changedFilesRaw = `${staged}\n${unstaged}\n${committed}`;
    }
  } catch (error) {
    console.error('Failed to get changed files from Git:', error.message);
    throw error;
  }
  const allChangedFiles = Array.from(
    new Set(
      changedFilesRaw
        .split('\n')
        .map(f => f.trim())
        .filter(f => f && typeof f === 'string' && options.extensions?.some(ext => f.endsWith(ext))),
    ),
  );
  const excludedFilesFound = [];
  const filteredFiles = allChangedFiles.filter(file => {
    const isExcluded = options.excludedFiles?.includes(file) ?? false;
    if (isExcluded) {
      excludedFilesFound.push(file);
    }
    return !isExcluded;
  });
  if (excludedFilesFound.length > 0) {
    log('📝 Skipped files (too delicate for strict checks):');
    excludedFilesFound.forEach(file => log(`  - ${file}`));
    log('');
  }

  return filteredFiles;
}

/**
 * Resolves Jenkins branch names to Git refs available in the local checkout.
 * @param {string} ref - Git ref or branch name from the environment.
 * @param {string} [fallbackRef] - Ref to try last when Jenkins exposes a logical name only.
 * @param {boolean} [preferRemote] - Whether to prefer origin refs for unqualified branch names.
 * @returns {string} Resolved ref that can be used by Git commands.
 */
function resolveGitRef(ref, fallbackRef, preferRemote = false) {
  const candidates = buildGitRefCandidates(ref, fallbackRef, preferRemote);
  const resolvedRef = candidates.find(candidate => isGitRefAvailable(candidate));
  if (resolvedRef === undefined) {
    throw new Error(`Unable to resolve Git ref "${ref}". Tried: ${candidates.join(', ')}`);
  }
  return resolvedRef;
}

/**
 * @param {string} ref - Git ref or branch name from the environment.
 * @param {string} [fallbackRef] - Ref to try last.
 * @param {boolean} [preferRemote] - Whether to prefer origin refs for unqualified branch names.
 * @returns {string[]} Candidate refs in resolution order.
 */
function buildGitRefCandidates(ref, fallbackRef, preferRemote = false) {
  const candidates = [];
  if (!ref.startsWith('refs/') && !ref.startsWith('origin/')) {
    if (preferRemote) {
      candidates.push(`origin/${ref}`, `refs/remotes/origin/${ref}`, ref, `refs/heads/${ref}`);
    } else {
      candidates.push(ref, `origin/${ref}`, `refs/remotes/origin/${ref}`, `refs/heads/${ref}`);
    }
  } else {
    candidates.push(ref);
  }
  if (ref.startsWith('origin/')) {
    candidates.push(`refs/remotes/${ref}`);
  }
  if (fallbackRef !== undefined) {
    candidates.push(fallbackRef);
  }

  return Array.from(new Set(candidates));
}

/**
 * @param {string} ref - Candidate Git ref.
 * @returns {boolean} Whether the ref resolves to a commit.
 */
function isGitRefAvailable(ref) {
  try {
    execFileSync('git', ['rev-parse', '--verify', '--quiet', `${ref}^{commit}`], {
      encoding: 'utf-8',
      stdio: ['ignore', 'pipe', 'ignore'],
    });
    return true;
  } catch {
    return false;
  }
}
