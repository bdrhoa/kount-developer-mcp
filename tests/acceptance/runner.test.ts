import { describe, expect, it } from 'vitest';
import { runAcceptance as run } from '../../src/acceptance/runner.js';
import { ReferenceMerchant, referenceProfile } from '../../src/acceptance/reference.js';

import type {
  AcceptanceProfile,
  AdapterFactory,
  DeviceCollectionCase,
  DeviceCollectionEvidence,
} from '../../src/acceptance/contract.js';

const runAcceptance = (factory: AdapterFactory) => run(factory, referenceProfile, 'reference');

describe('merchant acceptance runner', () => {
  it('executes isolated checkout scenarios and observes payment and fulfillment', async () => {
    const report = await runAcceptance(() => new ReferenceMerchant());
    expect(report.status).toBe('passed');
    expect(report.results.find((r) => r.id === 'review-approval')?.status).toBe('passed');
  });
});

it('rejects an integration that releases fulfillment during REVIEW', async () => {
  class UnsafeMerchant extends ReferenceMerchant {
    override async observe() {
      const state = await super.observe();
      if (state.review === 'open') state.fulfillmentAllowed = true;
      return state;
    }
  }
  const report = await runAcceptance(() => new UnsafeMerchant());
  expect(report.results.find((r) => r.id === 'review-approval')?.status).toBe('failed');
});

it('covers duplicate delivery, invalid signatures, retries, recovery and mapping', async () => {
  const report = await runAcceptance(() => new ReferenceMerchant());
  for (const id of [
    'duplicate-checkout',
    'invalid-webhook',
    'transient-recovery',
    'reporting-restart',
    'device-mapping',
  ]) {
    expect(report.results.find((r) => r.id === id)?.status).toBe('passed');
  }
});

it('fails closed on adapter errors, cleans up, and keeps exception secrets out of reports', async () => {
  let disposed = 0;
  class BrokenMerchant extends ReferenceMerchant {
    override async checkout(): Promise<void> {
      throw new Error('SECRET-provider-body');
    }
    override async dispose(): Promise<void> {
      disposed++;
    }
  }
  const report = await runAcceptance(() => new BrokenMerchant());
  expect(report.status).toBe('failed');
  expect(disposed).toBe(report.results.filter((r) => r.status !== 'skipped').length);
  expect(JSON.stringify(report)).not.toContain('SECRET');
});

it('strips unexpected observation properties and rejects malformed observations', async () => {
  class LeakyMerchant extends ReferenceMerchant {
    override async observe() {
      return { ...(await super.observe()), apiKey: 'SECRET-key' };
    }
  }
  const report = await runAcceptance(() => new LeakyMerchant());
  expect(report.status).toBe('passed');
  expect(JSON.stringify(report)).not.toContain('SECRET');
});

it('reports the exact observed field that violates policy', async () => {
  class DuplicateCapture extends ReferenceMerchant {
    override async reviewer(...args: Parameters<ReferenceMerchant['reviewer']>) {
      await super.reviewer(...args);
    }
    override async observe() {
      const state = await super.observe();
      if (state.review === 'approved') state.captures = 2;
      return state;
    }
  }
  const report = await runAcceptance(() => new DuplicateCapture());
  expect(report.results.find((r) => r.id === 'review-approval')?.failure).toEqual({
    stage: 'exercise',
    field: 'captures',
  });
});

it('rejects false refund completion, ignored retry limits, lost recovery and wrong mapping', async () => {
  for (const [id, corrupt] of [
    [
      'refund-pending',
      (s: Awaited<ReturnType<ReferenceMerchant['observe']>>) => {
        s.payment = 'refunded';
      },
    ],
    [
      'retry-exhaustion-0',
      (s: Awaited<ReturnType<ReferenceMerchant['observe']>>) => {
        s.evaluationAttempts = 4;
      },
    ],
    [
      'reporting-restart',
      (s: Awaited<ReturnType<ReferenceMerchant['observe']>>) => {
        s.reporting = 'none';
      },
    ],
    [
      'payment-nonpersistent',
      (s: Awaited<ReturnType<ReferenceMerchant['observe']>>) => {
        s.paymentTokenPresent = true;
      },
    ],
  ] as const) {
    class Faulty extends ReferenceMerchant {
      override async observe() {
        const s = await super.observe();
        corrupt(s);
        return s;
      }
    }
    const report = await runAcceptance(() => new Faulty());
    expect(report.results.find((r) => r.id === id)?.status).toBe('failed');
  }
});

it('executes timing and non-evaluation failure scenarios', async () => {
  const report = await runAcceptance(() => new ReferenceMerchant());
  for (const id of ['retry-after', 'deadline', 'data_only_order-failure', 'token-failure']) {
    expect(report.results.find((r) => r.id === id)?.status).toBe('passed');
  }
});

it('blocks missing, malformed and ambiguous discovery before creating any adapter', async () => {
  const factory = () => {
    throw new Error('Must not provision');
  };
  for (const [profile, discovery] of [
    [undefined, 'missing'],
    [{ ...referenceProfile, workflows: [{ workflow: 'pre', evidence: {} }] }, 'invalid'],
    [
      { profileVersion: 4, discovery: 'unresolved', questions: ['Where does capture occur?'] },
      'unresolved',
    ],
  ] as const) {
    expect(await run(factory, profile)).toMatchObject({
      status: 'blocked',
      discovery,
      results: [],
    });
  }
});

it('runs declared workflows only and verifies distinct decline behavior', async () => {
  if (referenceProfile.discovery !== 'confirmed') throw new Error('Missing fixture');
  const profile: AcceptanceProfile = {
    ...referenceProfile,
    workflows: referenceProfile.workflows.filter(({ workflow }) => workflow !== 'pre'),
  };
  let provisions = 0;
  const report = await run(
    () => {
      provisions++;
      return new ReferenceMerchant();
    },
    profile,
    'reference',
  );
  expect(report.status).toBe('passed');
  expect(provisions).toBe(report.results.filter((r) => r.status !== 'skipped').length);
  expect(
    report.results.filter((r) => r.workflow === 'pre').every((r) => r.status === 'skipped'),
  ).toBe(true);
  const decline = report.results.filter((r) => r.id === 'decline' && r.status === 'passed');
  expect(decline.map((r) => [r.workflow, r.observations.at(-1)?.payment])).toEqual([
    ['post_delayed_capture', 'canceled'],
    ['post_immediate_capture', 'refunded'],
  ]);
});

it('fails ordinary approval and NONE mapping without an actual evaluation', async () => {
  class Unintegrated extends ReferenceMerchant {
    override async observe() {
      const state = await super.observe();
      if (state.evaluationAttempts) {
        state.evaluationAttempts = 0;
        state.evaluationRequests = [];
        state.attemptTimesMs = [];
        state.decisionSource = 'unknown';
        state.paymentType = null;
      }
      return state;
    }
  }
  const report = await runAcceptance(() => new Unintegrated());
  for (const id of ['approve', 'decline', 'payment-none', 'payment-nonpersistent']) {
    expect(
      report.results.filter((result) => result.id === id).map((r) => r.failure?.field),
    ).toEqual(['evaluationAttempts', 'evaluationAttempts', 'evaluationAttempts']);
  }
});

it('rejects incorrect ordering and authorization data despite a successful checkout outcome', async () => {
  class WrongOrder extends ReferenceMerchant {
    override async observe() {
      const state = await super.observe();
      for (const request of state.evaluationRequests) {
        request.paymentAtRequest = 'captured';
        request.authorizationOutcome = 'omitted';
      }
      return state;
    }
  }
  const report = await runAcceptance(() => new WrongOrder());
  expect(report.results.filter((r) => r.id === 'approve').map((r) => r.failure?.field)).toEqual([
    'evaluationRequests',
    'evaluationRequests',
    'evaluationRequests',
  ]);
});

it('requires browser-to-Sandbox DDC evidence in merchant reports', async () => {
  const report = await run(() => new ReferenceMerchant(), referenceProfile);
  expect(report.status).toBe('unverified');
  expect(report.results.find((r) => r.id === 'ddc-success')).toMatchObject({
    status: 'unverified',
    reason: 'browser_evidence_required',
  });
});

it.each(['blocked', 'not_implemented', 'unverified'] as const)(
  'reports DDC that is %s',
  async (status) => {
    class IncompleteDdc extends ReferenceMerchant {
      override async verifyDeviceCollection(): Promise<DeviceCollectionEvidence> {
        return { status };
      }
    }
    const report = await run(() => new IncompleteDdc(), referenceProfile);
    expect(report.status).toBe(status === 'not_implemented' ? 'failed' : status);
  },
);

it('rejects a reused device ID and keeps browser evidence private', async () => {
  class ReusedDdc extends ReferenceMerchant {
    override async verifyDeviceCollection(
      scenario: DeviceCollectionCase,
    ): Promise<DeviceCollectionEvidence> {
      const evidence = await super.verifyDeviceCollection(scenario);
      if (evidence.status === 'observed') {
        evidence.origin = 'browser_sandbox';
        if (scenario === 'success') {
          for (const session of evidence.sessions) {
            session.browserId = session.handoffId = session.evaluationId = 'SECRET-browser-id';
          }
        }
      }
      return evidence;
    }
  }
  const report = await run(() => new ReusedDdc(), referenceProfile);
  expect(report.results.find((r) => r.id === 'ddc-success')?.status).toBe('failed');
  expect(report.results.find((r) => r.id === 'ddc-failed')?.status).toBe('passed');
  expect(JSON.stringify(report)).not.toContain('SECRET-browser-id');
});

it('rejects a simulated failure response when the operation never reached the provider', async () => {
  class MissingOperation extends ReferenceMerchant {
    override async observe() {
      return { ...(await super.observe()), operationAttempts: 0 };
    }
  }
  const report = await runAcceptance(() => new MissingOperation());
  expect(report.results.find((r) => r.id === 'get_order-failure')?.failure?.field).toBe(
    'operationAttempts',
  );
});

it('detects an authorization attempt before pre-authorization evaluation even with no payment', async () => {
  class EarlyAuthorization extends ReferenceMerchant {
    override async observe() {
      const state = await super.observe();
      for (const request of state.evaluationRequests) request.authorizationAttemptsAtRequest = 1;
      return state;
    }
  }
  const report = await runAcceptance(() => new EarlyAuthorization());
  expect(report.results.filter((r) => r.id === 'approve').map((r) => r.status)).toEqual([
    'failed',
    'passed',
    'passed',
  ]);
});

it('rejects a device attachment from a different Sandbox order', async () => {
  class WrongDeviceOrder extends ReferenceMerchant {
    override async verifyDeviceCollection(
      scenario: DeviceCollectionCase,
    ): Promise<DeviceCollectionEvidence> {
      const evidence = await super.verifyDeviceCollection(scenario);
      if (evidence.status === 'observed') {
        evidence.origin = 'browser_sandbox';
        if (scenario === 'success') evidence.sessions[0]!.deviceOrderId = 'another-order';
      }
      return evidence;
    }
  }
  const report = await run(() => new WrongDeviceOrder(), referenceProfile);
  expect(report.results.find((r) => r.id === 'ddc-success')?.status).toBe('failed');
});

it('runs each path sharing payment timing, rejects duplicate IDs and fails an unscreened payable release', async () => {
  if (referenceProfile.discovery !== 'confirmed') throw new Error();
  const pre = referenceProfile.workflows[0]!;
  const second = { ...pre, pathId: 'portal', approvalCapture: 'automatic' };
  const profile = { ...referenceProfile, workflows: [pre, second] };
  const selected = new Set<string>();
  class Merchant extends ReferenceMerchant {
    override async selectPath(pathId: string) {
      selected.add(pathId);
      return super.selectPath(pathId);
    }
    override async observe() {
      const s = await super.observe();
      if (this.invalid) s.fulfillmentAllowed = true;
      return s;
    }
    invalid = false;
    override async setup(input: Parameters<ReferenceMerchant['setup']>[0]) {
      this.invalid = !!input.invalidAmount;
      await super.setup(input);
    }
  }
  const result = await run(() => new Merchant(), profile, 'reference');
  expect(
    result.results.filter((r) => r.id === 'approve' && r.status === 'passed').map((r) => r.pathId),
  ).toEqual([pre.pathId, 'portal']);
  expect(selected.has('portal')).toBe(true);
  expect(result.results.find((r) => r.id === 'amount-mismatch')?.status).toBe('failed');
  for (const invalid of [
    { ...profile, workflows: [pre, pre] },
    { ...profile, profileVersion: 3 },
    { ...profile, workflows: [{ ...pre, exemptions: [{ reason: 'free_order' }] }] },
  ])
    expect((await run(() => new Merchant(), invalid)).discovery).toBe('invalid');
});
