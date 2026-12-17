import { z } from 'zod';
export const lifecycleFlow = z.strictObject({
  authorizationHold: z.boolean().optional(),
  failedAttempts: z.boolean().optional(),
  refunds: z.boolean().optional(),
});
export const lifecycleEvents = [
  'authorized_checkout',
  'authorization_refused',
  'authorization_canceled',
  'authorization_expired',
  'refund_succeeded',
  'refund_pending',
  'refund_failed',
] as const;
export type LifecycleEvent = (typeof lifecycleEvents)[number];
export const stripeLifecycleEvents: Record<LifecycleEvent, string> = {
  authorized_checkout: 'checkout.session.completed',
  authorization_refused: 'payment_intent.payment_failed',
  authorization_canceled: 'payment_intent.canceled',
  authorization_expired: 'payment_intent.canceled',
  refund_succeeded: 'refund.updated',
  refund_pending: 'refund.updated',
  refund_failed: 'refund.failed',
};
export const lifecyclePaymentStates: Partial<Record<LifecycleEvent, string[]>> = {
  authorization_refused: ['refused'],
  authorization_canceled: ['canceled'],
  authorization_expired: ['expired', 'canceled'],
  refund_succeeded: ['refunded'],
  refund_pending: ['refund_pending'],
  refund_failed: ['refund_failed'],
};
export const paymentSequencing = {
  pre: 'Prefer evaluation before payment. APPROVE or REVIEW triggers authorization and automatic capture. Initial DECLINE bypasses payment entirely.',
  post_delayed_capture:
    'Prefer authorization only until evaluation returns. Automatically capture APPROVE or REVIEW. Void the authorization on initial DECLINE.',
  post_immediate_capture:
    'If authorization cannot be separated from capture, refund an initial DECLINE. Never capture again.',
  release:
    'A manual-capture provider needs an integration-driven capture request. Never wait for staff. Test the effective merchant settings. Block release until confirmed capture, including fallback APPROVE. REVIEW additionally requires verified reviewer approval. Refund captured funds once on verified reviewer decline and confirm the refund.',
  issuerDecline:
    'On confirmed card issuer refusal during REVIEW, PATCH the same Kount order and transaction with transactionStatus REFUSED, authorizationStatus.authResult DECLINED and top-level riskInquiry.decision DECLINE. Preserve original REVIEW and refusal provenance. No new evaluation, capture, refund or fulfillment. A late approval cannot release unpaid goods. Never infer issuer refusal from a timeout, processor error, fraud block or failed capture.',
} as const;

export const additionalLifecycleFixtures = [
  {
    event: 'authorization_refused',
    payment: 'refused',
    fulfillmentAllowed: false,
    kountFeedback:
      'Use a data-only POST only for an attempt without an existing Kount order. For an existing order PATCH its outcome. During REVIEW also set riskInquiry.decision to DECLINE on confirmed issuer refusal.',
  },
  {
    event: 'authorization_canceled',
    payment: 'canceled',
    fulfillmentAllowed: false,
    kountFeedback: 'Report cancellation after provider confirmation.',
  },
  {
    event: 'authorization_expired',
    payment: 'expired',
    fulfillmentAllowed: false,
    kountFeedback:
      'Confirm provider expiry and report the applicable transaction status; a late approval cannot restore authorization.',
  },
];
