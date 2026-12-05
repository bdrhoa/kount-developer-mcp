import { execFileSync, spawnSync } from 'node:child_process';
import { mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { describe, expect, it } from 'vitest';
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
    const folder = mkdtempSync(join(tmpdir(), 'kount-adapter-'));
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
    const result = spawnSync(
      process.execPath,
      [...cli, '--adapter', adapter, '--profile', profile],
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
