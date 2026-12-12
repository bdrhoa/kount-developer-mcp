#!/usr/bin/env node
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { ScopeError, verifyScope } from './scope.js';
import { writeFile } from 'node:fs/promises';
import { runAcceptance } from './runner.js';
import { ReferenceMerchant, referenceProfile } from './reference.js';
import type { AdapterFactory } from './contract.js';

/** Explicit adapter loading executes trusted local code, never a remote URL. */
async function main(): Promise<void> {
  const args = process.argv.slice(2);
  if (args[0] === '--check-scope' && args.length === 2) {
    const { evidence } = checked(args[1]!);
    process.stdout.write(
      JSON.stringify({ mode: 'scope_only', status: 'verified', ...evidence }) + '\n',
    );
    return;
  }
  const reference = args[0] === '--reference';
  const custom = args[0] === '--adapter' && args[1] && !args[1].startsWith('-');
  const options = new Map<string, string>();
  if (!reference && !custom) throw new Error('usage');
  for (let i = reference ? 1 : 2; i < args.length; i += 2) {
    const flag = args[i]!;
    const value = args[i + 1];
    if (
      (flag !== '--output' && (reference || !['--profile', '--scope'].includes(flag))) ||
      !value ||
      value.startsWith('-') ||
      options.has(flag)
    )
      throw new Error('usage');
    options.set(flag, value);
  }
  const output = options.get('--output');
  const profile = options.get('--profile');
  const scope = options.get('--scope');
  const run = custom && profile ? { adapter: args[1]!, profile, output } : undefined;
  if (run && !scope) throw new ScopeError('scope_required');
  if (custom && !run && output) throw new ScopeError('profile_required');
  const before = run && scope ? checked(scope, run) : undefined;
  const factory: AdapterFactory = async () => {
    if (reference) return new ReferenceMerchant();
    if (!run || !before) throw new ScopeError('scope_required');
    // runAcceptance defers factory creation until discovery passes.
    const target = before.target;
    const module = (await import(pathToFileURL(run.adapter).href)) as {
      createAdapter?: (checkout: typeof target) => ReturnType<AdapterFactory>;
    };
    if (typeof module.createAdapter !== 'function') throw new Error('adapter');
    return module.createAdapter(target);
  };
  const report = {
    ...(await runAcceptance(
      factory,
      reference ? referenceProfile : before?.profile,
      reference ? 'reference' : 'merchant',
    )),
    ...(before ? { scope: before.evidence } : {}),
    mode: reference ? 'reference_only' : 'merchant_adapter',
  };
  if (before && scope) checked(scope, run, before.evidence.scopeSha256);
  const json = JSON.stringify(report, null, 2) + '\n';
  if (output) await writeFile(resolve(output), json, { flag: 'wx', mode: 0o600 });
  process.stdout.write(json);
  if (report.status !== 'passed') process.exitCode = 1;
}
function checked(...args: Parameters<typeof verifyScope>) {
  try {
    return verifyScope(...args);
  } catch (error) {
    if (error instanceof ScopeError) throw error;
    throw new ScopeError('scope_unverifiable');
  }
}

main().catch((error: unknown) => {
  if (error instanceof ScopeError) {
    process.stdout.write(JSON.stringify({ status: 'blocked', code: error.message }) + '\n');
    process.exitCode = 1;
    return;
  }
  process.stderr.write(
    'Acceptance runner failed. Usage: --reference | --check-scope <scope.json> | --adapter <trusted-local-module> --profile <discovery.json> --scope <scope.json> [--output <new-file>]. Adapter errors and existing output files are not exposed or overwritten.\n',
  );
  process.exitCode = 1;
});
