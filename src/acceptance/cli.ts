#!/usr/bin/env node
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { writeFile } from 'node:fs/promises';
import { runAcceptance } from './runner.js';
import { ReferenceMerchant } from './reference.js';
import type { AdapterFactory } from './contract.js';

/** Explicit adapter loading executes trusted local code, never a remote URL. */
async function main(): Promise<void> {
  const args = process.argv.slice(2);
  const reference = args[0] === '--reference';
  const custom = args[0] === '--adapter' && args[1] && !args[1].startsWith('-');
  const outputIndex = reference ? 1 : 2;
  if (
    (!reference && !custom) ||
    (args.length !== outputIndex &&
      !(
        args.length === outputIndex + 2 &&
        args[outputIndex] === '--output' &&
        args[outputIndex + 1]
      ))
  ) {
    throw new Error('usage');
  }
  let factory: AdapterFactory = () => new ReferenceMerchant();
  if (custom) {
    const module = (await import(pathToFileURL(resolve(args[1]!)).href)) as {
      createAdapter?: AdapterFactory;
    };
    if (typeof module.createAdapter !== 'function') throw new Error('adapter');
    factory = module.createAdapter;
  }
  const report = {
    ...(await runAcceptance(factory)),
    mode: reference ? 'reference_only' : 'merchant_adapter',
  };
  const json = JSON.stringify(report, null, 2) + '\n';
  if (args[outputIndex] === '--output')
    await writeFile(resolve(args[outputIndex + 1]!), json, { flag: 'wx', mode: 0o600 });
  process.stdout.write(json);
  if (report.status !== 'passed') process.exitCode = 1;
}
main().catch(() => {
  process.stderr.write(
    'Acceptance runner failed. Usage: --reference | --adapter <trusted-local-module> [--output <new-file>]. Adapter errors and existing output files are not exposed or overwritten.\n',
  );
  process.exitCode = 1;
});
