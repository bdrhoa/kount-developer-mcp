import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { lstatSync, readFileSync, realpathSync, statSync } from 'node:fs';
import { dirname, isAbsolute, join, relative, sep } from 'node:path';
import { z } from 'zod';

const revision = z.string().regex(/^(?:[a-f0-9]{40}|[a-f0-9]{64})$/);
const filePin = z.strictObject({
  path: z.string().refine(isAbsolute),
  sha256: z.string().regex(/^[a-f0-9]{64}$/),
});
const scopeSchema = z.strictObject({
  repository: z.string().refine(isAbsolute),
  branch: z.string().min(1),
  base: revision,
  candidate: revision.optional(),
  allowedPaths: z
    .array(
      z
        .string()
        .min(1)
        .refine(
          (path) =>
            !/[\\*?[\]]/.test(path) &&
            !/\p{Cc}/u.test(path) &&
            path.split('/').every((part) => !['', '.', '..', '.git'].includes(part.toLowerCase())),
        ),
    )
    .min(1),
  dependencies: z.array(filePin),
  instructions: z.array(filePin),
  adapter: filePin.optional(),
  profile: filePin.optional(),
});
type Scope = z.infer<typeof scopeSchema>;

export class ScopeError extends Error {}
function requireCheck(ok: boolean, code: string): asserts ok {
  if (!ok) throw new ScopeError(code);
}

function outside(root: string, path: string) {
  const rel = relative(root, realpathSync(path));
  return rel === '..' || rel.startsWith('..' + sep) || isAbsolute(rel);
}

function pinned(pin: z.infer<typeof filePin>) {
  requireCheck(
    realpathSync(pin.path) === pin.path && statSync(pin.path).isFile(),
    'invalid_pin_path',
  );
  const bytes = readFileSync(pin.path);
  requireCheck(createHash('sha256').update(bytes).digest('hex') === pin.sha256, 'pin_mismatch');
  return bytes;
}

/** Read only a fresh operator-owned clone. Git metadata and executable must be
 * trusted. Do not inherit repository selectors, credentials or global helpers. */
function verifyCheckout(scope: Scope) {
  const { repository, branch, base, candidate, allowedPaths } = scope;
  function git(...args: string[]) {
    const output = execFileSync(
      'git',
      [
        '--no-optional-locks',
        '--no-replace-objects',
        '--no-lazy-fetch',
        '-c',
        'core.fsmonitor=false',
        '-c',
        'core.hooksPath=/dev/null',
        '-c',
        'core.untrackedCache=false',
        ...args,
      ],
      {
        cwd: repository,
        timeout: 30000,
        maxBuffer: 16 * 1024 * 1024,
        stdio: ['ignore', 'pipe', 'ignore'],
        env: {
          PATH: process.env.PATH,
          GIT_CONFIG_GLOBAL: '/dev/null',
          GIT_CONFIG_NOSYSTEM: '1',
          GIT_TERMINAL_PROMPT: '0',
          GIT_ALLOW_PROTOCOL: '',
        },
      },
    );
    return new TextDecoder('utf-8', { fatal: true }).decode(output);
  }
  requireCheck(
    realpathSync(repository) === repository &&
      git('rev-parse', '--show-toplevel') === repository + '\n',
    'wrong_repository',
  );
  requireCheck(git('symbolic-ref', 'HEAD') === 'refs/heads/' + branch + '\n', 'wrong_branch');
  requireCheck(git('rev-parse', 'HEAD') === (candidate ?? base) + '\n', 'wrong_revision');
  requireCheck(
    git('ls-files', '-v', '-z')
      .split('\0')
      .every((row) => !row || row.startsWith('H ')),
    'hidden_index_changes',
  );
  requireCheck(
    git(
      'status',
      '--porcelain=v1',
      '-z',
      '--untracked-files=all',
      '--ignored=matching',
      '--ignore-submodules=none',
    ) === '',
    'dirty_checkout',
  );
  // An allowed literal path must not traverse an existing symlink or hard link.
  for (const file of allowedPaths) {
    let current = repository;
    const parts = file.split('/');
    for (const [index, part] of parts.entries()) {
      current = join(current, part);
      const entry = lstatSync(current, { throwIfNoEntry: false });
      if (!entry) break;
      requireCheck(
        index === parts.length - 1 ? entry.isFile() && entry.nlink === 1 : entry.isDirectory(),
        'unsafe_target_path',
      );
    }
  }
  if (!candidate) return 0;
  git('merge-base', '--is-ancestor', base, candidate);
  requireCheck(
    git('diff-tree', '--no-commit-id', '-r', '--name-only', '-z', base, candidate, '--') !== '',
    'empty_change',
  );

  // Inspect every commit, including reverted edits. With rename detection off,
  // both paths must be allowed. Only regular files can change.
  const records = git(
    'log',
    '--format=',
    '--raw',
    '-m',
    '--root',
    '--no-abbrev',
    '-z',
    '--no-renames',
    '--no-ext-diff',
    '--no-textconv',
    base + '..' + candidate,
    '--',
  ).split('\0');
  const changed = new Set<string>();
  const allowed = new Set(allowedPaths);
  requireCheck(records.pop() === '' && records.length % 2 === 0, 'invalid_diff');
  for (let i = 0; i < records.length; i += 2) {
    requireCheck(
      /^:(?:000000|100644|100755) (?:000000|100644|100755) [a-f0-9]+ [a-f0-9]+ [AMD]$/.test(
        records[i]!,
      ),
      'unsupported_change',
    );
    const path = records[i + 1]!;
    requireCheck(allowed.has(path), 'outside_allowed_paths');
    changed.add(path);
  }
  requireCheck(changed.size > 0, 'empty_change');
  return changed.size;
}

/** The operator supplies the scope independently of the merchant and model.
 * No discovery text is interpreted as a path, policy, command or approval. */
export function verifyScope(
  path: string,
  run?: { adapter: string; profile: string; output: string | undefined },
  expectedDigest?: string,
) {
  requireCheck(isAbsolute(path) && realpathSync(path) === path, 'invalid_scope_path');
  const bytes = readFileSync(path);
  const scopeSha256 = createHash('sha256').update(bytes).digest('hex');
  requireCheck(expectedDigest === undefined || expectedDigest === scopeSha256, 'scope_changed');
  const scope = scopeSchema.parse(JSON.parse(bytes.toString('utf8')));
  const root = scope.repository;
  requireCheck(outside(root, path), 'scope_inside_checkout');
  const changedPaths = verifyCheckout(scope);
  for (const pin of scope.dependencies) pinned(pin);
  for (const pin of scope.instructions) {
    requireCheck(outside(root, pin.path), 'instructions_inside_checkout');
    pinned(pin);
  }
  if (scope.adapter) {
    requireCheck(outside(root, scope.adapter.path), 'evaluator_inside_checkout');
    pinned(scope.adapter);
  }
  let profile: unknown;
  if (scope.profile) {
    requireCheck(outside(root, scope.profile.path), 'evaluator_inside_checkout');
    profile = JSON.parse(pinned(scope.profile).toString('utf8')) as unknown;
  }
  if (run) {
    requireCheck(!!scope.candidate && !!scope.adapter && !!scope.profile, 'missing_run_pins');
    requireCheck(
      scope.adapter.path === run.adapter && scope.profile.path === run.profile,
      'wrong_run_inputs',
    );
    if (run.output) requireCheck(outside(root, dirname(run.output)), 'output_inside_checkout');
  }
  return {
    profile,
    target: Object.freeze({
      repository: root,
      branch: scope.branch,
      base: scope.base,
      candidate: scope.candidate,
    }),
    evidence: {
      scopeSha256,
      base: scope.base,
      candidate: scope.candidate ?? null,
      changedPaths,
      dependencyPins: scope.dependencies.length,
      instructionPins: scope.instructions.length,
    },
  };
}
