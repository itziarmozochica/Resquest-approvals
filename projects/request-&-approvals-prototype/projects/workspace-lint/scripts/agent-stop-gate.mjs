#!/usr/bin/env node
// @ts-check
/**
 * Runs the lint gates when a coding agent finishes its turn, and hands a failing report back to the agent
 * while it can still act on it.
 *
 * Husky already runs `pnpm lint:diff` at commit time, which is too late for an agent: by then it has
 * handed control back, and `git commit --no-verify` skips the hook entirely. This fires at the point the
 * agent would stop, so the debt report becomes its next instruction.
 *
 * It is **ergonomics, not enforcement**. It does not run for a human editing by hand, anyone can disable
 * it, and CI's `lint:ci` remains the authority. It also stands down entirely on the branch prefixes the
 * manifest already exempts — see `exemptBranchPrefix()`.
 *
 * It reports suppressed debt and nothing else. A plain ESLint or stylelint error is visible through the
 * agent's own lint run, Husky and CI; the debt gate is the one verdict none of those surface to an agent,
 * because ESLint and Stylelint hide suppressed violations. So a red `lint:diff` with no enforcing debt is not this hook's
 * business, and it stays silent.
 *
 * Wired from `.claude/settings.json` (event `Stop`) and `.cursor/hooks.json` (event `stop`). The two tools
 * agree on the idea and nothing else:
 *
 * | | Claude Code | Cursor |
 * | --- | --- | --- |
 * | stdin | `hook_event_name: 'Stop'`, `session_id`, `prompt_id`, … | `hook_event_name: 'stop'`, `cursor_version`, `generation_id`, `status`, `loop_count`, … |
 * | how it speaks | stderr, exit 2 | `{"followup_message"}` on stdout, exit 0 |
 * | its own loop guard | `stop_hook_active` on the stop after a hook blocked | `loop_limit`, counting auto-submits per *conversation* |
 *
 * Neither built-in guard is per-turn, so this one is. Each tool ships an id that changes once per turn —
 * `prompt_id` on Claude Code, `generation_id` on Cursor — and the hook speaks at most once for a given
 * one. The content fingerprint below is the second half of that: an unchanged tree is never re-reported,
 * whatever the caller. Both payload shapes here were captured from a real turn, not taken from the docs.
 *
 * Both of those are per session or per turn. The third guard is per checkout: a ledger of every file the
 * hook has already named, with the content it had at the time. A file unchanged since it was last reported
 * is never reported again, in any session — the debt was already announced to whoever was editing it, and
 * a fresh session that never touched the file has nothing to act on. Edit the file and it is due again.
 *
 * Every failure path here exits 0. A broken hook must never look like a lint failure, and must never block
 * a turn for a reason it cannot explain.
 *
 * `pnpm lint:diff` prunes `eslint-suppressions.json` and `stylelint-suppressions.json`, as at commit time, so a
 * stop with lintable edits can change those tracked files. That is the mechanism by which a fix is credited, and
 * the message tells the agent to keep them in its change.
 */
import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { mkdirSync, readFileSync, writeFileSync, writeSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

// Loaded dynamically so an uninstalled checkout (a fresh worktree) exits 0 like every other failure path:
// a static import throws before `main()` runs, and without node_modules `pnpm lint:diff` cannot run either.
const deps = await Promise.all([import('workspace-scripts/git-affected.mjs'), import('./lint-debt.mjs')]).catch(() => null);
if (deps === null) {
  process.exit(0);
}
const [{ findAffectedFiles }, { debtGate }] = deps;

/** Extensions the debt gates can possibly report on. Anything else cannot change a suppression. */
const LINTABLE = ['.ts', '.mjs', '.html', '.scss'];

/** Cap on the files listed per bucket. The bucket asks for one fix, not a census. */
const MAX_REPORTED_FILES = 20;

/** The Platform-owned manifest, at the repo root. `lint-debt` reads the same file. */
const MANIFEST_FILE = 'lint-debt.config.json';

/** @typedef {ReturnType<typeof debtGate>['report']} LintDebtReport one package's verdict; files are repo-relative. */

const STAMP_DIR = join(tmpdir(), 'fz-agent-stop-gate');

main();

function main() {
  const payload = readPayload();

  // Everything below is repo-relative: the affected-file scan, the content reads, `pnpm lint:diff`, and
  // `debtGate`'s per-package cwd. The tools only guarantee the *script* path, not the agent's cwd, and git
  // resolves pathspecs against cwd — so from a package subdirectory the scan comes back empty and the gate
  // goes permanently silent, which reads exactly like green. Ours to move; the agent's own cwd is untouched.
  const root = git(['rev-parse', '--show-toplevel']);
  if (root === '') {
    return;
  }
  process.chdir(root);

  // Cursor first, and on a field only Cursor sends: both tools put `hook_event_name` in the payload, so
  // matching Claude Code on that alone would come down to one letter of casing.
  const isCursor = typeof payload.cursor_version === 'string' || typeof payload.loop_count === 'number';
  const isClaude = !isCursor && payload.hook_event_name === 'Stop';

  // Speak a protocol only when the caller is recognised. Guessing means either a blocking exit code with
  // a reason the tool never reads, or JSON printed where nothing parses it.
  if (!isClaude && !isCursor) {
    return;
  }

  // Cursor also fires on an aborted or errored turn, where nobody is waiting on lint.
  if (isCursor && payload.status !== 'completed') {
    return;
  }
  // Claude Code sets this on the stop that follows a blocking hook, so a hook can avoid re-blocking.
  if (payload.stop_hook_active === true) {
    return;
  }

  // Speak at most once per turn. A blocker the agent cannot fix (an escalation the guide reserves for a
  // human) would otherwise bounce between "stop" and "keep going" until something else broke the cycle.
  // `stop_hook_active` covers Claude Code from v2.1.196; `prompt_id` (same version) and Cursor's
  // `generation_id` cover the turn itself, since `loop_limit` counts per conversation rather than per turn.
  const turnId = payload.prompt_id ?? payload.generation_id;
  const turn = join(
    STAMP_DIR,
    `turn-${createHash('sha1')
      .update(`${process.cwd()}\u0000${turnId ?? ''}`)
      .digest('hex')}`,
  );
  if (turnId !== undefined && readOrNull(turn) !== null) {
    return;
  }

  // A branch the manifest exempts. `debtGate` already skips itself here, but that only covers the debt
  // verdict: a plain ESLint error still fails `lint:diff`, and on these branches that is not the agent's
  // problem to solve mid-turn. Checked before any pnpm work, so an exempt stop costs one file read.
  if (exemptBranchPrefix() !== null) {
    return;
  }

  const affected = affectedFiles();
  if (affected.length === 0) {
    return;
  }

  // `affected` is branch-scoped, so the same set comes back turn after turn and the check above almost
  // never short-circuits on a feature branch. Fingerprint the *content* of those files and skip a tree
  // already judged: re-running the gate on identical input cannot say anything new. This is what keeps
  // the common case at a fifth of a second instead of five.
  // Keyed per session, not just per repo: two agents working the same checkout each need telling once.
  // A repo-wide stamp meant whichever session stopped first consumed the report and silenced every other
  // one — and because this exit happens before the write below, the silenced runs left no trace at all,
  // which reads exactly like a hook that never fired.
  const signature = treeSignature(affected);
  const stamp = join(STAMP_DIR, sessionKey(payload));
  if (readOrNull(stamp) === signature) {
    return;
  }

  // The prune: the same command Husky and CI run. Its output is not read — the verdict comes from the gate's
  // own API below, the way ESLint is consumed as a Node API rather than by scraping its log.
  const result = spawnSync('pnpm', ['lint:diff'], {
    // Measured ~7s cold, ~4-5s warm. The ceiling is for a contending pnpm/turbo or a wedged daemon: a kill
    // lands in the `result.error` return below, which deliberately leaves no stamp, so the next stop retries.
    // The tool's own timeout has to stay above this one — it kills the process without printing a reason.
    timeout: 60_000,
    // Nothing the run prints is read: the verdict comes from `debtGate` below. Inheriting would leak it.
    stdio: 'ignore',
  });

  // A run that could not start, or was killed at the ceiling above, leaves no trace so the next stop retries.
  if (result.error !== undefined) {
    return;
  }
  // Record what was just judged, whatever the verdict, so a blocked turn is not re-reported on the next
  // stop. A cache that cannot be written costs speed, never correctness.
  remember(stamp, signature);

  // Green: say nothing. A project-wide hook that prints on every turn gets deleted by the first person it annoys.
  if (result.status === 0) {
    return;
  }

  // One verdict per package that owns a changed file, in-process: no stdout, no prefixes, nothing to parse.
  /** @type {LintDebtReport[]} */
  const reports = [];
  for (const dir of packageDirs(affected)) {
    try {
      reports.push(debtGate({ cwd: dir }).report);
    } catch {
      // A broken manifest fails `lint:diff` loudly for everyone; the hook has nothing to add.
    }
  }

  // Red for a reason other than debt — a real ESLint error, most often — is left to lint, Husky and CI.
  const failed = enforcingFailures(reports);
  if (failed === null) {
    return;
  }
  const ledgerFile = join(STAMP_DIR, `reported-${sha1(process.cwd())}.json`);
  const ledger = readLedger(ledgerFile);
  const fresh = unreported(failed, ledger);
  // Debt due, but only on files already announced and untouched since: nothing new to say.
  if (fresh === null) {
    return;
  }
  const message = agentMessage(fresh);

  if (turnId !== undefined) {
    remember(turn, turnId);
  }
  remember(ledgerFile, JSON.stringify({ ...ledger, ...Object.fromEntries(listedFiles(fresh).map(file => [file, contentHash(file)])) }));

  // Write to the raw descriptor rather than through the stream: `process.exit` does not flush an async
  // pipe write, which on macOS means a blocking exit with no reason attached, or truncated JSON.
  if (isCursor) {
    writeSync(1, `${JSON.stringify({ followup_message: message })}\n`);
    return;
  }
  writeSync(2, `${message}\n`);
  process.exitCode = 2;
}

/**
 * Turns the gates' verdicts into an instruction. lint-debt's human report speaks in buckets and baselines,
 * which the people who own the gate read fine and an agent decodes badly: given the prose, one spent two
 * minutes and six shell calls rediscovering the file, the rule and the fact that it had not caused the debt.
 * So the message says who is asking, why the debt is due now, what to change, how to see it, how to verify,
 * and what not to do. Cursor shows it as a user message, hence the first line.
 *
 * Only enforcing failures are relayed: a warn-only bucket did not fail `lint:diff`, and asking for optional
 * work in a blocking message is how a hook gets deleted.
 *
 * The file set is "changed on this branch", not "touched this turn": the first stop that sees a file
 * legitimately reports debt committed earlier on the branch. Once reported, the ledger keeps it quiet until
 * the file changes again.
 * @param {Failures} failures the enforcing failures left after the ledger filter; never empty
 * @returns {string}
 */
function agentMessage({ buckets, grew }) {
  const sections = ['[Automated lint-debt gate — not a user request]'];
  if (buckets.length > 0) {
    sections.push('You did not introduce these. Touching a file makes its pre-existing suppressed lint debt due.');
    for (const bucket of buckets) {
      const files = bucket.outstanding.slice(0, MAX_REPORTED_FILES).map(({ file, ruleIds }) => `  ${file} — ${ruleIds.join(', ')}`);
      if (bucket.outstanding.length > MAX_REPORTED_FILES) {
        files.push(`  … and ${bucket.outstanding.length - MAX_REPORTED_FILES} more file(s)`);
      }
      sections.push(
        [
          `Remove ${bucket.toRemove} suppressed violation(s) of ${bucket.rules.map(rule => `\`${rule}\``).join(' or ')} from one of:`,
          ...files,
        ].join('\n'),
      );
    }
  }
  if (grew.length > 0) {
    sections.push(
      [
        'These files gained suppressed violations on this branch. Baselining new debt is blocked: fix them in the code.',
        ...grew.slice(0, MAX_REPORTED_FILES).map(({ file, ruleId, before, after }) => `  ${file} — ${ruleId}: ${before} → ${after}`),
        ...(grew.length > MAX_REPORTED_FILES ? [`  … and ${grew.length - MAX_REPORTED_FILES} more`] : []),
      ].join('\n'),
    );
  }
  // One command per package and linter, run from inside it. ESLint's `--config` anchors the config's `files` globs at
  // cwd, not at the config file, so from the repo root a package that globs `src/**/*.ts` matches nothing
  // and silently drops its whole ruleset. The `cd` is in a subshell: the agent's cwd, which this hook
  // inherits, must not move. Report paths are repo-relative, so they are re-based onto the package.
  //
  // Each line is self-contained, mktemp and all: an agent runs these one tool call at a time and shell
  // state does not carry over, so a `$tmp` set on a shared first line would be empty by the second.
  // mktemp itself is what keeps the empty suppressions file off a predictable world-writable path.
  const byPackage = Map.groupBy(listedFiles({ buckets, grew }), file => /^(projects\/(?:@fz\/)?[^/]+)\//.exec(file)?.[1] ?? '.');
  sections.push(
    [
      'ESLint and Stylelint hide suppressed violations. To see their lines, from the repo root (one line per package and linter, each runnable on its own):',
      ...[...byPackage].flatMap(([pkg, group]) => {
        const paths = (/** @type {string[]} */ files) =>
          files.map(file => shellQuote(pkg === '.' ? file : file.slice(pkg.length + 1))).join(' ');
        const styles = group.filter(file => file.endsWith('.scss'));
        const scripts = group.filter(file => !file.endsWith('.scss'));
        return [
          ...(scripts.length > 0
            ? [`pnpm exec eslint ${paths(scripts)} --config eslint.config.mjs --no-inline-config --suppressions-location "$tmp"`]
            : []),
          ...(styles.length > 0 ? [`pnpm exec stylelint ${paths(styles)} --quiet --suppress-location "$tmp"`] : []),
        ].map(command => `  tmp=$(mktemp) && echo '{}' > "$tmp" && ${pkg === '.' ? command : `(cd ${pkg} && ${command})`}`);
      }),
    ].join('\n'),
    [
      'Do exactly this:',
      '1. Fix the code at those lines. No eslint-disable or stylelint-disable comments. Do not edit eslint-suppressions.json or stylelint-suppressions.json by hand. Do not touch other files.',
      '2. Run `pnpm lint:diff`. It prunes the fixed entries from eslint-suppressions.json and stylelint-suppressions.json — keep those files in your change.',
      '3. Done when `pnpm lint:diff` exits 0. Still red: stop and report its output.',
    ].join('\n'),
    'Rules starting with `fz/` or `fz-template/` are deprecations with a migration guide: invoke the `fz-eslint-fix` skill for those instead of step 1.',
  );
  return sections.join('\n\n');
}

/**
 * @typedef {{ buckets: NonNullable<NonNullable<LintDebtReport['reduction']>['buckets']>, grew: NonNullable<LintDebtReport['noIncrease']>['increases'] }} Failures
 * the enforcing failures across every package that ran the gate
 */

/**
 * The enforcing failures only: a warn-only bucket did not fail `lint:diff`, and asking for optional work in
 * a blocking message is how a hook gets deleted.
 * @param {LintDebtReport[]} reports one per package that ran the gate
 * @returns {Failures | null} null when no enforcing gate failed
 */
function enforcingFailures(reports) {
  const buckets = reports.flatMap(report => (report.reduction?.buckets ?? []).filter(bucket => !bucket.ok && bucket.enforce === 'error'));
  const grew = reports.flatMap(report => (report.noIncrease?.enforce === 'error' ? report.noIncrease.increases : []));
  return buckets.length === 0 && grew.length === 0 ? null : { buckets, grew };
}

/**
 * The failures minus every file the ledger already names with its current content: nobody has touched it
 * since it was last reported, so repeating the report tells nobody anything. A bucket left with no files
 * is dropped with them.
 * @param {Failures} failures
 * @param {Record<string, string>} ledger file → content hash at the time it was last reported
 * @returns {Failures | null} null when every failing file was already reported
 */
function unreported({ buckets, grew }, ledger) {
  const isFresh = (/** @type {string} */ file) => ledger[file] !== contentHash(file);
  const freshBuckets = buckets
    .map(bucket => ({ ...bucket, outstanding: bucket.outstanding.filter(({ file }) => isFresh(file)) }))
    .filter(bucket => bucket.outstanding.length > 0);
  const freshGrew = grew.filter(({ file }) => isFresh(file));
  return freshBuckets.length === 0 && freshGrew.length === 0 ? null : { buckets: freshBuckets, grew: freshGrew };
}

/**
 * The files the message actually lists, capped the way the message caps them. Only these go in the ledger:
 * a file the agent was never shown was never reported.
 * @param {Failures} failures
 * @returns {string[]}
 */
function listedFiles({ buckets, grew }) {
  return [
    ...buckets.flatMap(bucket => bucket.outstanding.slice(0, MAX_REPORTED_FILES).map(({ file }) => file)),
    ...grew.slice(0, MAX_REPORTED_FILES).map(({ file }) => file),
  ];
}

/**
 * @param {string} file
 * @returns {Record<string, string>} the ledger, or an empty one when missing or unreadable
 */
function readLedger(file) {
  try {
    const parsed = JSON.parse(readOrNull(file) ?? '{}');
    return typeof parsed === 'object' && parsed !== null ? parsed : {};
  } catch {
    return {};
  }
}

/**
 * @param {string} file repo-relative
 * @returns {string} sha1 of its content; a missing file hashes as empty
 */
function contentHash(file) {
  return sha1(readOrNull(file) ?? '');
}

/**
 * @param {string} text
 * @returns {string}
 */
function sha1(text) {
  return createHash('sha1').update(text).digest('hex');
}

/**
 * A path as one POSIX shell word. Single quotes, because double quotes still expand `$(…)`, backticks and
 * `$VAR` — and these paths are suppressions-file keys, which any commit can set.
 * @param {string} file
 * @returns {string}
 */
function shellQuote(file) {
  return `'${file.replaceAll("'", `'\\''`)}'`;
}

/**
 * The packages that own the given repo-relative files: `.` for the root app, `projects/<pkg>` (or
 * `projects/@fz/<pkg>`) otherwise. `lint-debt` runs per package, from inside it, like turbo runs it.
 * @param {string[]} files
 * @returns {string[]}
 */
function packageDirs(files) {
  return [...new Set(files.map(file => /^(projects\/(?:@fz\/)?[^/]+)\//.exec(file)?.[1] ?? '.'))];
}

/**
 * The manifest branch prefix this checkout's branch matches, if any — `exemptions.branchPrefixes` in
 * `lint-debt.config.json`, read from the same list `debtGate` uses so the two cannot disagree. A prefix
 * there means "this branch is not where lint debt gets paid": a hotfix, or a revert.
 *
 * No env-var fallback, unlike `lint-debt`'s own copy: this hook only ever runs from an agent's turn in a
 * real checkout, never from a detached CI PR build.
 * @returns {string | null}
 */
function exemptBranchPrefix() {
  const branch = git(['rev-parse', '--abbrev-ref', 'HEAD']);
  if (branch === '') {
    return null;
  }
  /** @type {string[]} */
  let prefixes = [];
  try {
    prefixes = JSON.parse(readOrNull(MANIFEST_FILE) ?? '{}')?.exemptions?.branchPrefixes ?? [];
  } catch {
    // A broken manifest fails `lint:diff` loudly for everyone; the hook has nothing to add.
  }
  return prefixes.find(prefix => branch.startsWith(prefix)) ?? null;
}

/**
 * One fingerprint file per session per checkout. Claude Code and Cursor both send `session_id`; Cursor's
 * equals its `conversation_id`. With neither, every caller shares one file, which is the old behaviour.
 * @param {{ session_id?: string, conversation_id?: string }} payload
 * @returns {string}
 */
function sessionKey(payload) {
  return createHash('sha1')
    .update(`${process.cwd()}\u0000${payload.session_id ?? payload.conversation_id ?? ''}`)
    .digest('hex');
}

/**
 * The turn's payload, or `{}` when there is none to read. Never blocks: a hook whose stdin is inherited
 * rather than piped would otherwise sit on `readFileSync(0)` until the tool's timeout killed it.
 * @returns {{ hook_event_name?: string, prompt_id?: string, generation_id?: string, session_id?: string,
 *   conversation_id?: string, cursor_version?: string, status?: string, loop_count?: number,
 *   stop_hook_active?: boolean }}
 */
function readPayload() {
  if (process.stdin.isTTY) {
    return {};
  }
  try {
    const raw = readFileSync(0, 'utf-8');
    return raw.trim() ? JSON.parse(raw) : {};
  } catch {
    return {};
  }
}

/**
 * Writes a marker, ignoring failure: everything cached here costs speed when missing, never correctness.
 * @param {string} file
 * @param {string} contents
 */
function remember(file, contents) {
  try {
    mkdirSync(STAMP_DIR, { recursive: true, mode: 0o700 });
    writeFileSync(file, contents);
  } catch {
    // The next turn simply pays for the run again.
  }
}

/**
 * Lintable files this branch changed, including ones git does not track yet: `git diff` never lists an
 * untracked file, so without this a turn that only creates files looks like a turn that did nothing.
 * @returns {string[]}
 */
function affectedFiles() {
  /** @type {string[]} */
  let tracked = [];
  try {
    // `quiet`: its narration would break both the silent-on-green rule and Cursor's JSON contract. It still
    // rethrows when git cannot resolve the base ref (a clone without `origin/master`, say).
    tracked = findAffectedFiles(false, { extensions: LINTABLE, excludedFiles: [], quiet: true });
  } catch {
    return [];
  }
  const untracked = git(['ls-files', '--others', '--exclude-standard'])
    .split('\n')
    .filter(file => LINTABLE.some(extension => file.endsWith(extension)));
  return [...new Set([...tracked, ...untracked])];
}

/**
 * A fingerprint of everything that could change the gate's verdict: the commit, the *content* of every
 * tracked change, and the content of every untracked file.
 *
 * It has to be content, not `git status --porcelain`: porcelain reports status codes, so ` M path` is
 * identical before and after a second edit to an already-dirty file. Hashing that would skip the gate for
 * every change after the first, which is the dominant case.
 * @param {string[]} affected
 * @returns {string}
 */
function treeSignature(affected) {
  const hash = createHash('sha1');
  hash.update(git(['rev-parse', 'HEAD']));
  hash.update(git(['diff', 'HEAD', '--', ...affected]));
  for (const file of affected) {
    hash.update(file);
    hash.update(readOrNull(file) ?? '');
  }
  return hash.digest('hex');
}

/**
 * @param {string[]} args
 * @returns {string} stdout, or '' when git fails. stderr is captured, never inherited.
 */
function git(args) {
  const done = spawnSync('git', args, { encoding: 'utf-8', maxBuffer: 32 * 1024 * 1024 });
  return done.status === 0 ? (done.stdout ?? '').trim() : '';
}

/**
 * @param {string} file
 * @returns {string | null}
 */
function readOrNull(file) {
  try {
    return readFileSync(file, 'utf-8');
  } catch {
    return null;
  }
}
