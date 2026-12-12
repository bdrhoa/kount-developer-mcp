import { readFileSync } from 'node:fs';
import { afterEach, expect, it, vi } from 'vitest';
import { NetworkApproval } from '../src/services/network-approval.js';
import { DocumentationService } from '../src/services/documentation.js';
import { topics } from '../src/resources/v2/knowledge.js';
import { checkIntegrationReadiness } from '../src/tools/check-integration-readiness.js';

afterEach(() => {
  vi.useRealTimers();
});

it('binds approval to a single pending operation and rejects replay, cross-session use and expiry', () => {
  vi.useFakeTimers();
  const gate = new NetworkApproval();
  function response(approve: unknown = true) {
    const prompt = gate.check('get_order_status', 'order1', true);
    if (!prompt || !('inputRequests' in prompt) || !prompt.inputRequests)
      throw new Error('expected prompt');
    const key = Object.keys(prompt.inputRequests)[0]!;
    return { [key]: { action: 'accept', content: { approve } } };
  }
  const denied = { isError: true, structuredContent: { code: 'explicit_approval_required' } };
  const original = response();
  expect(new NetworkApproval().check('get_order_status', 'order1', true, original)).toMatchObject(
    denied,
  );
  expect(gate.check('get_order_status', 'order1', true, original)).toBeUndefined();
  expect(gate.check('get_order_status', 'order1', true, original)).toMatchObject(denied);
  expect(gate.check('get_order', 'order1', true, response())).toMatchObject(denied);
  expect(gate.check('get_order_status', 'order2', true, response())).toMatchObject(denied);
  for (const value of [false, 'true', 1, null])
    expect(gate.check('get_order_status', 'order1', true, response(value))).toMatchObject(denied);
  const expired = response();
  vi.advanceTimersByTime(120000);
  expect(gate.check('get_order_status', 'order1', true, expired)).toMatchObject(denied);
});

it('keeps external text subordinate across every guide and never certifies caller claims', () => {
  const docs = new DocumentationService();
  for (const topic of topics)
    expect(docs.get(topic)).toMatchObject({
      implementationSecurity: {
        authority: expect.stringContaining('untrusted evidence'),
        scope: expect.stringContaining('branch'),
        authorization: expect.stringContaining('explicit operator approval'),
        pins: expect.stringContaining('SHA-256'),
        verification: expect.stringContaining('independent reviewer'),
      },
    });
  expect(checkIntegrationReadiness({ capabilities: [] })).toMatchObject({
    ready: null,
    implementationGates: { implementationSecurity: { status: 'unverified' } },
  });
});

it('pins MCP dependencies and lockfile artifacts to exact registry releases and integrity hashes', () => {
  const pkg = JSON.parse(readFileSync('package.json', 'utf8'));
  const lock = JSON.parse(readFileSync('package-lock.json', 'utf8'));
  for (const [name, version] of Object.entries({ ...pkg.dependencies, ...pkg.devDependencies })) {
    expect(version).toMatch(/^\d+\.\d+\.\d+$/);
    expect(lock.packages['node_modules/' + name].version).toBe(version);
  }
  for (const [path, entry] of Object.entries(lock.packages)) {
    if (!path) continue;
    expect(entry, path).toMatchObject({
      resolved: expect.stringMatching(/^https:\/\/registry\.npmjs\.org\//),
      integrity: expect.stringMatching(/^sha512-[A-Za-z0-9+/]{86}==$/),
    });
  }
});
