import { execFileSync, spawnSync } from 'node:child_process';
import { mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { describe, expect, it } from 'vitest';
import { experiment, pin } from './scope-fixture.js';
import { referenceProfile } from '../../src/acceptance/reference.js';

const cli = ['--import', 'tsx', 'src/acceptance/cli.ts'];
describe('acceptance CLI', () => {
  it('writes an explicitly labeled reference report and refuses to overwrite it', () => {
    const output = join(mkdtempSync(join(tmpdir(), 'kount-acceptance-')), 'report.json');
    const stdout = execFileSync(process.execPath, [...cli, '--reference', '--output', output], {
      encoding: 'utf8',
    });
    const report = JSON.parse(stdout);
    expect(report.mode).toBe('reference_only');
    expect(report.status).toBe('passed');
    expect(readFileSync(output, 'utf8')).toBe(stdout);
    const repeated = spawnSync(process.execPath, [...cli, '--reference', '--output', output], {
      encoding: 'utf8',
    });
    expect(repeated.status).toBe(1);
    expect(readFileSync(output, 'utf8')).toBe(stdout);
  });

  it('loads a local adapter, fails the command for policy violations, and redacts errors', () => {
    const { folder, save, path } = experiment();
    const adapter = join(folder, 'adapter.mjs');
    const reference = pathToFileURL(join(process.cwd(), 'src/acceptance/reference.ts')).href;
    writeFileSync(
      adapter,
      `import { ReferenceMerchant } from ${JSON.stringify(reference)};
export function createAdapter() { return new class extends ReferenceMerchant {
  async checkout() { throw new Error('SECRET-do-not-print'); }
}(); }`,
    );
    const profile = join(folder, 'profile.json');
    writeFileSync(profile, JSON.stringify(referenceProfile));
    save({ adapter: pin(adapter), profile: pin(profile) });
    const result = spawnSync(
      process.execPath,
      [...cli, '--adapter', adapter, '--profile', profile, '--scope', path],
      {
        encoding: 'utf8',
      },
    );
    expect(result.status).toBe(1);
    expect(JSON.parse(result.stdout).mode).toBe('merchant_adapter');
    expect(
      JSON.parse(result.stdout).results.some((r: { status: string }) => r.status === 'failed'),
    ).toBe(true);
    expect(result.stdout + result.stderr).not.toContain('SECRET');
  });

  it('blocks missing scope and altered inputs before adapter import', () => {
    const { folder, save, path } = experiment();
    const adapter = join(folder, 'adapter.mjs');
    const profile = join(folder, 'discovery.json');
    writeFileSync(adapter, 'process.exit(29)');
    writeFileSync(profile, JSON.stringify(referenceProfile));
    const run = (...args: string[]) => {
      const result = spawnSync(
        process.execPath,
        [...cli, '--adapter', adapter, '--profile', profile, ...args],
        { encoding: 'utf8' },
      );
      expect(result.status).toBe(1);
      return JSON.parse(result.stdout);
    };
    expect(run()).toMatchObject({ status: 'blocked', code: 'scope_required' });
    save({ adapter: pin(adapter), profile: pin(profile) });
    writeFileSync(profile, JSON.stringify(referenceProfile) + ' ');
    expect(run('--scope', path)).toMatchObject({ status: 'blocked', code: 'pin_mismatch' });
    save({ adapter: pin(adapter), profile: pin(profile) });
    writeFileSync(adapter, 'process.exit(30)');
    expect(run('--scope', path)).toMatchObject({ status: 'blocked', code: 'pin_mismatch' });
  });

  it('supplies the checked target and blocks drift after the adapter runs', () => {
    const { folder, save, path, scope } = experiment();
    const adapter = join(folder, 'adapter.mjs');
    const profile = join(folder, 'profile.json');
    writeFileSync(profile, JSON.stringify(referenceProfile));
    writeFileSync(
      adapter,
      `
      import {writeFileSync} from 'node:fs';
      export function createAdapter(target) {
        if (target.candidate !== ${JSON.stringify(scope.candidate)}) process.exit(29);
        writeFileSync(target.repository+'/drift','unapproved');
        throw new Error('synthetic');
      }
    `,
    );
    save({ adapter: pin(adapter), profile: pin(profile) });
    const check = execFileSync(process.execPath, [...cli, '--check-scope', path], {
      encoding: 'utf8',
    });
    expect(JSON.parse(check)).toMatchObject({
      mode: 'scope_only',
      status: 'verified',
      changedPaths: 1,
    });
    const result = spawnSync(
      process.execPath,
      [...cli, '--adapter', adapter, '--profile', profile, '--scope', path],
      { encoding: 'utf8' },
    );
    expect(result.status).toBe(1);
    expect(JSON.parse(result.stdout)).toMatchObject({ status: 'blocked', code: 'dirty_checkout' });
  });

  it('reports a missing discovery profile before loading adapter code', () => {
    const result = spawnSync(process.execPath, [...cli, '--adapter', '/missing/adapter.mjs'], {
      encoding: 'utf8',
    });
    expect(result.status).toBe(1);
    expect(JSON.parse(result.stdout)).toMatchObject({
      status: 'blocked',
      discovery: 'missing',
      results: [],
    });
  });

  it('fails rather than silently running the reference when no adapter is selected', () => {
    const result = spawnSync(process.execPath, cli, { encoding: 'utf8' });
    expect(result.status).toBe(1);
    expect(result.stdout).toBe('');
  });
});
