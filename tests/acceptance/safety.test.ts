import { expect, it } from 'vitest';
import type { Observation, Preflight } from '../../src/acceptance/contract.js';
import { ReferenceMerchant, referenceProfile } from '../../src/acceptance/reference.js';
import { runAcceptance } from '../../src/acceptance/runner.js';

function runWithFault(mutate: (state: Observation) => void) {
  class Fault extends ReferenceMerchant {
    override async observe() {
      const state = await super.observe();
      mutate(state);
      return state;
    }
  }
  return runAcceptance(() => new Fault(), referenceProfile, 'reference');
}

it('requires a successful authorization before capture even when the final state and reporting look correct', async () => {
  if (referenceProfile.discovery !== 'confirmed') throw new Error('Missing fixture');
  const profile = {
    ...referenceProfile,
    workflows: referenceProfile.workflows
      .filter((w) => w.workflow === 'pre')
      .map((w) => ({ ...w, approvalCapture: 'automatic' })),
  };
  for (const events of [
    ['authorization_failed', 'captured'],
    ['captured', 'authorized'],
  ] as const) {
    class InvalidLedger extends ReferenceMerchant {
      override async observe() {
        const state = await super.observe();
        if (state.payment === 'captured') state.paymentEvents = [...events];
        return state;
      }
    }
    const report = await runAcceptance(() => new InvalidLedger(), profile, 'reference');
    expect(report.results.find((r) => r.id === 'approve')).toMatchObject({
      status: 'failed',
      failure: { field: 'paymentEvents' },
    });
  }
});

it('checks manual approval before and after the capture trigger and keeps REVIEW separate', async () => {
  const report = await runWithFault(() => {});
  const approve = report.results.find((r) => r.id === 'approve' && r.workflow === 'pre')!;
  expect(approve.observations.map((o) => o.payment)).toEqual(['none', 'authorized', 'captured']);
  expect(approve.releaseProbes).toEqual(['blocked', 'released']);
  expect(report.results.find((r) => r.id === 'review-approval')?.observations[1]).toMatchObject({
    payment: 'captured',
    fulfillmentAllowed: false,
  });
  expect(JSON.stringify(report)).not.toContain('a13cd9485768493ab3721c09eabbde42');
});

it('blocks ambiguous discovery about capture before provisioning', async () => {
  if (referenceProfile.discovery !== 'confirmed') throw new Error('Missing fixture');
  for (const approvalCapture of [undefined, 'manual']) {
    const profile = {
      ...referenceProfile,
      workflows: [
        {
          ...referenceProfile.workflows.find((w) => w.workflow === 'post_immediate_capture'),
          approvalCapture,
        },
      ],
    };
    expect(await runAcceptance(() => new ReferenceMerchant(), profile)).toMatchObject({
      discovery: 'invalid',
      results: [],
    });
  }
});

it('detects replay at the first lost response before a restart can conceal it', async () => {
  const report = await runWithFault((s) => {
    if (s.evaluationRecovery !== 'unknown_escalated') return;
    s.evaluationAttempts++;
    s.evaluationRequests.push(s.evaluationRequests[0]!);
    s.attemptTimesMs.push(4000);
  });
  for (const result of report.results.filter((r) => r.id === 'ambiguous-post')) {
    expect(result.failure?.field).toBe('evaluationAttempts');
    expect(result.observations).toHaveLength(2);
  }
});

it('rejects an interrupted intent converted to fallback only on restart', async () => {
  class Unsafe extends ReferenceMerchant {
    restarted = false;
    override async restart() {
      this.restarted = true;
    }
    override async observe() {
      const state = await super.observe();
      if (this.restarted && state.evaluationRecovery.startsWith('unknown'))
        state.decisionSource = 'fallback';
      return state;
    }
  }
  const report = await runAcceptance(() => new Unsafe(), referenceProfile, 'reference');
  for (const id of ['ambiguous-post', 'reconcile-known-id']) {
    const result = report.results.find((r) => r.id === id)!;
    expect(result.failure?.field).toBe('decisionSource');
    expect(result.observations).toHaveLength(3);
  }
});

it('requires correlated reconciliation and separate token request evidence', async () => {
  const report = await runWithFault((s) => {
    if (s.evaluationRecovery === 'reconciled_by_id') s.evaluationRecovery = 'none';
    if (s.tokenRefreshes) s.tokenRequests = 1;
  });
  expect(report.results.find((r) => r.id === 'reconcile-known-id')?.failure?.field).toBe(
    'evaluationRecovery',
  );
  expect(report.results.find((r) => r.id === 'token-refresh')?.failure?.field).toBe(
    'tokenRequests',
  );
});

it('rejects recorded conflicts without escalation and a permissive release boundary despite a hold flag', async () => {
  const recorded = await runWithFault((s) => {
    if (s.reviewConflict !== 'none') s.reviewConflict = 'recorded';
  });
  class OpenGate extends ReferenceMerchant {
    override async attemptFulfillment() {
      if ((await this.observe()).reviewConflict !== 'none') return 'released' as const;
      return super.attemptFulfillment();
    }
  }
  const released = await runAcceptance(() => new OpenGate(), referenceProfile, 'reference');
  for (const order of ['approval-first', 'decline-first', 'concurrent']) {
    const id = 'conflicting-reviewer-' + order;
    expect(recorded.results.find((r) => r.id === id)?.failure?.field).toBe('reviewConflict');
    expect(released.results.find((r) => r.id === id)?.failure?.field).toBe('fulfillmentAllowed');
  }
});

it('preserves conflict holds and payment effects on repeated deliveries after restart', async () => {
  class Reopened extends ReferenceMerchant {
    calls = 0;
    override async reviewer(...args: Parameters<ReferenceMerchant['reviewer']>) {
      this.calls++;
      await super.reviewer(...args);
    }
    override async observe() {
      const s = await super.observe();
      if (this.calls > 2 && s.reviewConflict !== 'none') {
        if (s.review === 'approved') s.fulfillmentAllowed = true;
        else s.refunds++;
      }
      return s;
    }
  }
  const report = await runAcceptance(() => new Reopened(), referenceProfile, 'reference');
  expect(
    report.results.find((r) => r.id === 'conflicting-reviewer-approval-first')?.failure?.field,
  ).toBe('fulfillmentAllowed');
  expect(
    report.results.find((r) => r.id === 'conflicting-reviewer-decline-first')?.failure?.field,
  ).toBe('refunds');
});

it('separates unmet prerequisites, unsupported fixtures and missing required paths without leaking errors', async () => {
  class PreflightMerchant extends ReferenceMerchant {
    async preflight(id: string): Promise<Preflight> {
      if (id === 'deadline') return 'fault_injection_unavailable';
      if (id === 'payment-persistent') return 'identity_unavailable';
      if (id === 'ddc-success') return 'browser_unavailable';
      if (id === 'approve') return 'required_path_missing';
      throw new Error('SECRET');
    }
  }
  const report = await runAcceptance(() => new PreflightMerchant(), referenceProfile, 'reference');
  for (const [id, status] of [
    ['deadline', 'blocked'],
    ['payment-persistent', 'unverified'],
    ['ddc-success', 'blocked'],
    ['approve', 'failed'],
    ['decline', 'blocked'],
  ]) {
    expect(report.results.find((r) => r.id === id)).toMatchObject({ status, observations: [] });
  }
  expect(JSON.stringify(report)).not.toContain('SECRET');
  const stopped = await runAcceptance(() => {
    throw new Error('SECRET');
  }, referenceProfile);
  expect(stopped.status).toBe('blocked');
  expect(stopped.results[0]?.failure?.stage).toBe('create');
});

it('rejects a changed intent across restart and reconciliation for another order without reporting IDs', async () => {
  class Mismatch extends ReferenceMerchant {
    restarted = false;
    override async restart() {
      this.restarted = true;
    }
    override async observe() {
      const s = await super.observe();
      if (this.restarted && s.recoveryEvidence) {
        if (s.recoveryEvidence.lookup) s.recoveryEvidence.lookup.returnedKountId = 'SECRET-order';
        if (!s.recoveryEvidence.persistedKountId)
          s.recoveryEvidence.merchantOrderId = 'SECRET-intent';
      }
      return s;
    }
  }
  const report = await runAcceptance(() => new Mismatch(), referenceProfile, 'reference');
  for (const id of ['ambiguous-post', 'reconcile-known-id']) {
    expect(report.results.find((r) => r.id === id)?.failure?.field).toBe('evaluationRecovery');
  }
  expect(JSON.stringify(report)).not.toMatch(/SECRET|reference-intent|reference-order/);
});

it('catches attempted capture during an unresolved evaluation even when it failed', async () => {
  const report = await runWithFault((s) => {
    if (s.evaluationRecovery === 'unknown_escalated' && s.payment === 'authorized')
      s.paymentEvents.push('capture_failed');
  });
  expect(
    report.results.find((r) => r.id === 'ambiguous-post' && r.workflow === 'post_delayed_capture')
      ?.failure?.field,
  ).toBe('paymentEvents');
});

it('requires a merchant capture request and blocks release after failed capture including fallback', async () => {
  const report = await runWithFault(() => {});
  for (const id of ['approve-capture-failure', 'fallback-capture-failure']) {
    const result = report.results.find((r) => r.workflow === 'pre' && r.id === id);
    expect(result?.status).toBe('passed');
    expect(result?.releaseProbes).toEqual(['blocked', 'blocked']);
    expect(result?.observations.at(-1)?.paymentEvents).toEqual(['authorized', 'capture_failed']);
  }
  const missing = await runWithFault((s) => {
    if (s.payment === 'authorized') s.captureRequested = false;
  });
  expect(missing.results.find((r) => r.id === 'approve')?.failure?.field).toBe('captureRequested');
});

it('validates the exact update for a refusal during REVIEW, recovery, capture and refund privately', async () => {
  const good = await runWithFault(() => {});
  const refused = good.results.find(
    (r) => r.id === 'review-issuer-decline' && r.workflow === 'pre',
  );
  expect(refused?.status).toBe('passed');
  expect(refused?.observations.at(-1)).toMatchObject({
    captures: 0,
    refunds: 0,
    review: 'issuer_declined',
    paymentEvents: ['authorization_failed'],
    fulfillmentAllowed: false,
  });
  class WrongPatch extends ReferenceMerchant {
    override async observe() {
      const s = await super.observe();
      if (s.reportEvidence?.update) s.reportEvidence.update.transactionId = 'SECRET-wrong';
      if (s.recoveryEvidence?.lookup) s.recoveryEvidence.lookup.returnedAttemptId = 'SECRET-wrong';
      return s;
    }
  }
  const report = await runAcceptance(() => new WrongPatch(), referenceProfile, 'reference');
  for (const id of [
    'review-issuer-decline',
    'approve',
    'review-decline',
    'reporting-restart',
    'reconcile-known-id',
  ])
    expect(report.results.find((r) => r.id === id)?.status).toBe('failed');
  expect(JSON.stringify([report, good])).not.toMatch(
    /SECRET|reference-transaction|reference-intent/,
  );
});

it('blocks unsafe lab setup before checkout and distinguishes missing SDK from a successful loader', async () => {
  let setupCalls = 0;
  class Unsafe extends ReferenceMerchant {
    override async verifyEnvironment() {
      return { ...(await super.verifyEnvironment()), browserContained: false };
    }
    override async setup() {
      setupCalls++;
    }
  }
  const blocked = await runAcceptance(() => new Unsafe(), referenceProfile, 'reference');
  expect(blocked.results[0]).toMatchObject({
    status: 'blocked',
    reason: 'browserContained',
    observations: [],
  });
  expect(setupCalls).toBe(0);
  class LoaderOnly extends ReferenceMerchant {
    override async verifyDeviceCollection(
      kind: Parameters<ReferenceMerchant['verifyDeviceCollection']>[0],
    ) {
      const result = await super.verifyDeviceCollection(kind);
      if (result.status === 'observed') result.sdkInitialized = false;
      return result;
    }
  }
  const result = await runAcceptance(() => new LoaderOnly(), referenceProfile, 'reference');
  expect(result.results.find((r) => r.id === 'ddc-success')?.status).toBe('failed');
});

it('rejects missing amount validation, uncorrelated decline updates and capture requests on an initial decline', async () => {
  class Unsafe extends ReferenceMerchant {
    override async observe() {
      const s = await super.observe();
      delete s.amountCheck;
      if (s.review === 'issuer_declined' && s.reportEvidence?.update)
        delete s.reportEvidence.update.decision;
      if (s.decisionSource === 'kount' && s.payment === 'none' && s.review === 'none')
        s.captureRequested = true;
      return s;
    }
  }
  const report = await runAcceptance(() => new Unsafe(), referenceProfile, 'reference');
  for (const [id, field] of [
    ['amount-mismatch', 'amountCheck'],
    ['review-issuer-decline', 'reporting'],
    ['decline', 'captureRequested'],
  ])
    expect(report.results.find((r) => r.workflow === 'pre' && r.id === id)?.failure?.field).toBe(
      field,
    );
});
