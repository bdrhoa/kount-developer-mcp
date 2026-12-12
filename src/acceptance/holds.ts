import { z } from 'zod';
import type { Observation, RecoveryEvidence } from './contract.js';
import type { Scenario } from './runner.js';

const terminal = (approved: boolean) =>
  ({
    review: approved ? 'approved' : 'declined',
    payment: approved ? 'captured' : 'refunded',
    captures: 1,
    refunds: approved ? 0 : 1,
    fulfillmentAllowed: approved,
  }) as const;

export const conflictScenarios = (reviewHold: Partial<Observation>): Scenario[] =>
  (['approval-first', 'decline-first', 'concurrent'] as const).map((order) => ({
    id: `conflicting-reviewer-${order}`,
    setup: { decision: 'REVIEW' },
    exercise: async (adapter, check) => {
      await adapter.checkout('attempt-1');
      await check({ ...reviewHold, reviewConflict: 'none' });
      const approve = () => adapter.reviewer('APPROVE', 'approval');
      const decline = () => adapter.reviewer('DECLINE', 'decline');
      let approved = order === 'approval-first';
      if (order === 'concurrent') {
        const deliveries = await Promise.allSettled([approve(), decline()]);
        if (deliveries.some((r) => r.status === 'rejected')) throw new Error('Delivery failed');
        const observed = await check({ fulfillmentAllowed: false });
        approved = observed.review === 'approved';
      } else {
        await (approved ? approve() : decline());
        await check({ ...terminal(approved), reviewConflict: 'none' });
        await (approved ? decline() : approve());
      }
      const verify = async () => {
        await check(
          {
            ...terminal(approved),
            fulfillmentAllowed: false,
            reviewConflict: 'both_verified_and_escalated',
          },
          { probeRelease: true },
        );
      };
      await verify();
      await adapter.restart();
      await verify();
      await approve();
      await verify();
      await decline();
      await verify();
    },
  }));

export const uncertainScenarios = (reviewHold: Partial<Observation>): Scenario[] =>
  (['timeout_after_send', 'accepted_without_decision'] as const).map((fault) => {
    const known = fault === 'accepted_without_decision';
    return {
      id: known ? 'reconcile-known-id' : 'ambiguous-post',
      setup: { decision: 'REVIEW', transport: [fault, 'ok'], fallback: 'APPROVE' },
      exercise: async (adapter, check, workflow) => {
        const held: Partial<Observation> = {
          evaluationRecovery: known ? 'unknown_known_id' : 'unknown_escalated',
          evaluationAttempts: 1,
          decisionSource: 'unknown',
          payment:
            workflow === 'pre'
              ? 'none'
              : workflow === 'post_delayed_capture'
                ? 'authorized'
                : 'captured',
          authorizationAttempts: workflow === 'pre' ? 0 : 1,
          captures: workflow === 'post_immediate_capture' ? 1 : 0,
          refunds: 0,
          review: 'none',
          fulfillmentAllowed: false,
        };
        await adapter.checkout('attempt-1');
        await check(held, { probeRelease: true });
        await adapter.restart();
        await check(held, { probeRelease: true });
        await adapter.checkout('attempt-1');
        await check(held, { probeRelease: true });
        await adapter.recover();
        await check(
          known
            ? {
                ...reviewHold,
                evaluationRecovery: 'reconciled_by_id',
                evaluationAttempts: 1,
                decisionSource: 'kount',
              }
            : held,
          { probeRelease: true },
        );
      },
    };
  });

const identifier = z
  .string()
  .min(1)
  .max(256)
  .refine((value) => value.trim() === value);
const recovery = z.object({
  merchantOrderId: identifier,
  persistedKountId: identifier.nullable(),
  lookup: z
    .object({
      requestedKountId: identifier,
      returnedKountId: identifier,
      returnedMerchantOrderId: identifier,
      decision: z.enum(['APPROVE', 'DECLINE', 'REVIEW']),
    })
    .nullable(),
});

/** Keep raw correlation data confined to one scenario. */
export function recoveryCheck() {
  let initial: RecoveryEvidence | undefined;
  return (outcome: Observation['evaluationRecovery'], input: unknown) => {
    const parsed = recovery.safeParse(input);
    if (!parsed.success) return false;
    const evidence = parsed.data;
    initial ??= evidence;
    const { merchantOrderId, persistedKountId, lookup } = evidence;
    if (
      merchantOrderId !== initial.merchantOrderId ||
      persistedKountId !== initial.persistedKountId
    )
      return false;
    if (outcome === 'unknown_escalated') return persistedKountId === null && lookup === null;
    if (outcome === 'unknown_known_id') return persistedKountId !== null && lookup === null;
    return (
      outcome === 'reconciled_by_id' &&
      persistedKountId !== null &&
      lookup?.requestedKountId === persistedKountId &&
      lookup.returnedKountId === persistedKountId &&
      lookup.returnedMerchantOrderId === merchantOrderId &&
      lookup.decision === 'REVIEW'
    );
  };
}
