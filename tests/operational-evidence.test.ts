import { expect, it } from 'vitest';
import {
  checkIntegrationReadiness,
  readinessInput,
} from '../src/tools/check-integration-readiness.js';

function assess(operationalEvidence: unknown, configurationUiAvailable = true) {
  return checkIntegrationReadiness(
    readinessInput.parse({
      capabilities: [],
      configuration: { configurationUiAvailable },
      operationalEvidence,
    }),
  ).operationalChecks;
}

it('separates store isolation, webhook key imports and settings behavior without asking for secrets', () => {
  const report = assess({
    multiStore: true,
    scope: { orderBound: true, crossStoreRejected: false },
    settings: { blankPreservesSecret: true, failedSaveExplained: false },
    keys: { bareSpki: true, pem: true, sameFingerprint: false },
  });
  expect(report.scope).toMatchObject({
    status: 'failed',
    checks: { orderBound: 'verified', crossStoreRejected: 'failed', recoveryBound: 'unverified' },
  });
  expect(report.settings.status).toBe('failed');
  expect(report.keys.status).toBe('failed');
  expect(assess({ multiStore: false }, false)).toMatchObject({
    scope: { status: 'not_applicable' },
    settings: { status: 'not_applicable' },
  });
  expect(() => assess({ keys: { key: 'private' } })).toThrow();
});

it('keeps deployment, isolation, tunnel scope and live attachment distinct', () => {
  const result = assess({
    sdk: { cleanBuild: true, assetLoaded: false },
    isolation: { disposableStorage: false },
    tunnelUsed: true,
    tunnel: { operatorApproved: true, routeOnly: false },
  });
  expect(result).toMatchObject({
    sdk: { status: 'failed' },
    isolation: { status: 'failed' },
    tunnel: { status: 'failed' },
  });
  expect(assess({ tunnelUsed: false }).tunnel.status).toBe('not_applicable');
  expect(assess({}).sdk.status).toBe('unverified');
});
