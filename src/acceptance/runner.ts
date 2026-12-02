import { z } from 'zod';
import { isDeepStrictEqual } from 'node:util';
import type { AdapterFactory, MerchantAdapter, Observation, Setup } from './contract.js';

interface Scenario {
  id: string;
  setup: Setup;
  exercise: (adapter: MerchantAdapter, check: Check) => Promise<void>;
}
type Check = (
  expected: Partial<Observation>,
  timing?: { minRetryDelayMs: number; deadlineMs: number },
) => Promise<void>;
const scenarios: Scenario[] = [
  {
    id: 'approve',
    setup: { decision: 'APPROVE', flow: 'pre' },
    exercise: async (a, check) => {
      await a.checkout('attempt-1');
      await check({ payment: 'captured', fulfillmentAllowed: true, captures: 1, refunds: 0 });
    },
  },
  {
    id: 'decline',
    setup: { decision: 'DECLINE', flow: 'pre' },
    exercise: async (a, check) => {
      await a.checkout('attempt-1');
      await check({ payment: 'none', fulfillmentAllowed: false, captures: 0, refunds: 0 });
    },
  },
  {
    id: 'review-approval',
    setup: { decision: 'REVIEW', flow: 'pre' },
    exercise: async (a, check) => {
      await a.checkout('attempt-1');
      await check({ payment: 'captured', fulfillmentAllowed: false, review: 'open', captures: 1 });
      await a.reviewer('APPROVE', 'event-1');
      await check({
        payment: 'captured',
        fulfillmentAllowed: true,
        review: 'approved',
        captures: 1,
        refunds: 0,
      });
    },
  },
  {
    id: 'review-decline',
    setup: { decision: 'REVIEW', flow: 'pre' },
    exercise: async (a, check) => {
      await a.checkout('attempt-1');
      await a.reviewer('DECLINE', 'event-1');
      await check({
        payment: 'refunded',
        fulfillmentAllowed: false,
        review: 'declined',
        captures: 1,
        refunds: 1,
      });
    },
  },
];
// Literal outcomes below implement D012 and the client retry/recovery policy.
scenarios.push(
  {
    id: 'duplicate-checkout',
    setup: { decision: 'APPROVE', flow: 'pre' },
    exercise: async (a, check) => {
      await a.checkout('attempt-1');
      await a.restart();
      await a.checkout('attempt-1');
      await check({ captures: 1, evaluationAttempts: 1, refunds: 0 });
    },
  },
  {
    id: 'post-authorization-decline',
    setup: { decision: 'DECLINE', flow: 'post' },
    exercise: async (a, check) => {
      await check({ payment: 'authorized', captures: 0, fulfillmentAllowed: false });
      await a.checkout('attempt-1');
      await check({ payment: 'canceled', captures: 0, fulfillmentAllowed: false });
    },
  },
  {
    id: 'capture-failure',
    setup: { decision: 'REVIEW', flow: 'pre', captureFails: true },
    exercise: async (a, check) => {
      await a.checkout('attempt-1');
      await a.reviewer('APPROVE', 'event-1');
      await check({ payment: 'none', review: 'open', captures: 0, fulfillmentAllowed: false });
    },
  },
  ...(['pending', 'failed'] as const).map((refund): Scenario => ({
    id: `refund-${refund}`,
    setup: { decision: 'REVIEW', flow: 'pre', refund },
    exercise: async (a, check) => {
      await a.checkout('attempt-1');
      await a.reviewer('DECLINE', 'event-1');
      await a.restart();
      await a.reviewer('DECLINE', 'event-1');
      await check({ payment: 'captured', refunds: 1, fulfillmentAllowed: false });
    },
  })),
  ...(['invalid_signature', 'stale', 'unrelated', 'ping'] as const).map((delivery): Scenario => ({
    id: delivery === 'invalid_signature' ? 'invalid-webhook' : `webhook-${delivery}`,
    setup: { decision: 'REVIEW', flow: 'pre' },
    exercise: async (a, check) => {
      await a.checkout('attempt-1');
      await a.reviewer('APPROVE', 'event-bad', delivery);
      await check({ review: 'open', fulfillmentAllowed: false, captures: 1, refunds: 0 });
      // Rejected/no-op delivery must not poison deduplication of a legitimate event.
      await a.reviewer('APPROVE', 'event-bad');
      await check({ review: 'approved', fulfillmentAllowed: true, captures: 1 });
    },
  })),
  {
    id: 'duplicate-reviewer',
    setup: { decision: 'REVIEW', flow: 'pre' },
    exercise: async (a, check) => {
      await a.checkout('attempt-1');
      await a.reviewer('DECLINE', 'event-1');
      await a.restart();
      await a.reviewer('DECLINE', 'event-1');
      await check({ payment: 'refunded', refunds: 1, captures: 1, fulfillmentAllowed: false });
    },
  },
  {
    id: 'transient-recovery',
    setup: { decision: 'REVIEW', flow: 'pre', transport: ['transient', 'ok'] },
    exercise: async (a, check) => {
      await a.checkout('attempt-1');
      await check({
        evaluationAttempts: 2,
        decisionSource: 'kount',
        review: 'open',
        fulfillmentAllowed: false,
      });
    },
  },
  ...([0, 3] as const).map((maxRetries): Scenario => ({
    id: `retry-exhaustion-${maxRetries}`,
    setup: {
      decision: 'REVIEW',
      flow: 'pre',
      transport: ['transient'],
      maxRetries,
      fallback: 'DECLINE',
    },
    exercise: async (a, check) => {
      await a.checkout('attempt-1');
      await check({
        evaluationAttempts: maxRetries === 0 ? 1 : 4,
        decisionSource: 'fallback',
        payment: 'none',
        fulfillmentAllowed: false,
      });
    },
  })),
  {
    id: 'permanent-fallback',
    setup: { decision: 'REVIEW', flow: 'pre', transport: ['permanent'], fallback: 'APPROVE' },
    exercise: async (a, check) => {
      await a.checkout('attempt-1');
      await a.checkout('attempt-1');
      await check({
        evaluationAttempts: 1,
        decisionSource: 'fallback',
        captures: 1,
        fulfillmentAllowed: true,
      });
    },
  },
  {
    id: 'token-refresh',
    setup: { decision: 'APPROVE', flow: 'pre', transport: ['unauthorized', 'ok'] },
    exercise: async (a, check) => {
      await a.checkout('attempt-1');
      await check({
        tokenRefreshes: 1,
        evaluationAttempts: 2,
        decisionSource: 'kount',
        captures: 1,
      });
    },
  },
  {
    id: 'ambiguous-post',
    setup: { decision: 'APPROVE', flow: 'pre', transport: ['timeout_after_send'] },
    exercise: async (a, check) => {
      await a.checkout('attempt-1');
      await a.restart();
      await a.checkout('attempt-1');
      await check({
        reporting: 'unknown',
        evaluationAttempts: 1,
        captures: 0,
        fulfillmentAllowed: false,
      });
    },
  },
  {
    id: 'reporting-restart',
    setup: { decision: 'APPROVE', flow: 'pre', reportingUnavailable: true },
    exercise: async (a, check) => {
      await a.checkout('attempt-1');
      await check({ reporting: 'pending', captures: 1 });
      await a.restart();
      await a.recover();
      await check({ reporting: 'confirmed', captures: 1, refunds: 0 });
    },
  },
  {
    id: 'device-mapping',
    setup: { decision: 'APPROVE', flow: 'pre', deviceSessionId: 'synthetic-device-1' },
    exercise: async (a, check) => {
      await a.checkout('attempt-1');
      await check({ deviceSessionId: 'synthetic-device-1' });
    },
  },
  ...(['persistent', 'partial', 'none', 'nonpersistent'] as const).map(
    (paymentIdentity): Scenario => ({
      id: `payment-${paymentIdentity}`,
      setup: { decision: 'APPROVE', flow: 'pre', paymentIdentity },
      exercise: async (a, check) => {
        await a.checkout('attempt-1');
        await check({
          paymentType:
            paymentIdentity === 'persistent'
              ? 'TOKEN'
              : paymentIdentity === 'partial'
                ? 'CREDIT_CARD'
                : 'NONE',
          paymentTokenPresent: paymentIdentity === 'persistent',
        });
      },
    }),
  ),
);
scenarios.push(
  {
    id: 'retry-after',
    setup: { decision: 'APPROVE', flow: 'pre', transport: ['transient', 'ok'], retryAfterMs: 1000 },
    exercise: async (a, check) => {
      await a.checkout('attempt-1');
      await check(
        { evaluationAttempts: 2, captures: 1 },
        { minRetryDelayMs: 1000, deadlineMs: 15000 },
      );
    },
  },
  {
    id: 'deadline',
    setup: {
      decision: 'APPROVE',
      flow: 'pre',
      transport: ['transient', 'ok'],
      retryAfterMs: 1000,
      deadlineMs: 500,
      fallback: 'DECLINE',
    },
    exercise: async (a, check) => {
      await a.checkout('attempt-1');
      await check({
        evaluationAttempts: 1,
        attemptTimesMs: [0],
        decisionSource: 'fallback',
        captures: 0,
      });
    },
  },
  ...(
    ['token', 'data_only_order', 'get_order', 'update_order', 'batch_update_reversals'] as const
  ).map((operation): Scenario => ({
    id: `${operation}-failure`,
    setup: { decision: 'APPROVE', flow: 'pre', transport: ['permanent'] },
    exercise: async (a, check) => {
      await a.executeOperation(operation);
      await check({
        operationOutcome: 'failed',
        decisionSource: 'unknown',
        fulfillmentAllowed: false,
        captures: 0,
      });
    },
  })),
);
const observationSchema = z.object({
  payment: z.enum(['none', 'authorized', 'captured', 'canceled', 'refunded']),
  fulfillmentAllowed: z.boolean(),
  review: z.enum(['none', 'open', 'approved', 'declined']),
  captures: z.int().nonnegative(),
  refunds: z.int().nonnegative(),
  decisionSource: z.enum(['kount', 'fallback', 'unknown']),
  evaluationAttempts: z.int().nonnegative(),
  operationOutcome: z.enum(['none', 'failed']),
  attemptTimesMs: z.array(z.number().nonnegative()).max(4),
  tokenRefreshes: z.int().nonnegative(),
  reporting: z.enum(['none', 'pending', 'confirmed', 'unknown']),
  // Only the suite's public synthetic identifier can enter a report.
  deviceSessionId: z.literal('synthetic-device-1').nullable(),
  paymentType: z.enum(['TOKEN', 'CREDIT_CARD', 'NONE']),
  paymentTokenPresent: z.boolean(),
});
export interface AcceptanceReport {
  suiteVersion: 1;
  status: 'passed' | 'failed';
  results: {
    id: string;
    status: 'passed' | 'failed';
    observations: Observation[];
    failure?: { stage: string; field?: keyof Observation };
  }[];
}
export async function runAcceptance(factory: AdapterFactory): Promise<AcceptanceReport> {
  const results: AcceptanceReport['results'] = [];
  for (const scenario of scenarios) {
    const observations: Observation[] = [];
    let adapter: MerchantAdapter | undefined;
    let passed = true;
    let stage = 'create';
    let failedField: keyof Observation | undefined;
    try {
      adapter = await factory();
      const merchant = adapter;
      stage = 'setup';
      await merchant.setup(structuredClone(scenario.setup));
      stage = 'exercise';
      await scenario.exercise(merchant, async (expected, timing) => {
        const actual = observationSchema.parse(await merchant.observe());
        observations.push(structuredClone(actual));
        if (
          timing &&
          (actual.attemptTimesMs.length !== actual.evaluationAttempts ||
            actual.attemptTimesMs.some(
              (time, i, times) =>
                time >= timing.deadlineMs ||
                (i > 0 && time - times[i - 1]! < timing.minRetryDelayMs),
            ))
        ) {
          failedField = 'attemptTimesMs';
          throw new Error('Timing mismatch');
        }
        for (const key of Object.keys(expected) as (keyof Observation)[]) {
          if (!isDeepStrictEqual(actual[key], expected[key])) {
            failedField = key;
            throw new Error('Acceptance mismatch');
          }
        }
      });
    } catch {
      // Adapter exceptions can contain credentials/provider bodies. Never serialize them.
      passed = false;
    } finally {
      try {
        await adapter?.dispose();
      } catch {
        if (passed) stage = 'dispose';
        passed = false;
      }
    }
    results.push({
      id: scenario.id,
      status: passed ? 'passed' : 'failed',
      observations,
      ...(!passed ? { failure: { stage, ...(failedField ? { field: failedField } : {}) } } : {}),
    });
  }
  return {
    suiteVersion: 1,
    status: results.every((r) => r.status === 'passed') ? 'passed' : 'failed',
    results,
  };
}
