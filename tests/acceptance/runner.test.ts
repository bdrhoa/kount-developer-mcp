import { describe, expect, it } from 'vitest';
import { runAcceptance } from '../../src/acceptance/runner.js';
import { ReferenceMerchant } from '../../src/acceptance/reference.js';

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
  expect(disposed).toBe(report.results.length);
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
