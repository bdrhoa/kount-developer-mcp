import { expect, it } from 'vitest';
import {
  assessIntegrationEvidence,
  integrationEvidence,
} from '../src/tools/integration-evidence.js';
import { assessHostedCheckout } from '../src/tools/hosted-checkout-evidence.js';
import { checkIntegrationReadiness } from '../src/tools/check-integration-readiness.js';
it.each(['stripe', 'unnamed_processor'])(
  'correlates %s without provider identifiers',
  (provider) => {
    for (const authorizationFlow of ['pre', 'post'] as const) {
      const input = integrationEvidence.parse({
        provider,
        attemptId: 'attempt',
        paymentId: 'payment',
        authorizationFlow,
        evaluationBeforeAuthorization: true,
        evidenceOrigin: 'mock_tested',
        evaluation: {
          attemptId: 'attempt',
          paymentId: 'payment',
          orderId: 'order',
          decision: 'APPROVE',
        },
        payment: {
          id: 'payment',
          attemptId: 'attempt',
          state: 'captured',
          fulfillmentAllowed: true,
        },
        device: {
          browserSessionId: 'session',
          handoffSessionId: 'session',
          kountSessionId: 'session',
          kountOrderId: 'order',
          kountDeviceReturned: true,
        },
      });
      expect(assessIntegrationEvidence(input).checks).toMatchObject({
        evaluationCorrelation: 'verified',
        paymentOutcome: 'verified',
        fulfillment: 'verified',
        deviceSession: 'verified',
      });
      expect(
        assessIntegrationEvidence({
          ...input,
          evaluation: { ...input.evaluation!, attemptId: 'wrong' },
        }).checks.evaluationCorrelation,
      ).toBe('failed');
      expect(
        assessIntegrationEvidence({ ...input, payment: { ...input.payment!, id: 'wrong' } }).checks
          .paymentCorrelation,
      ).toBe('failed');
      expect(
        checkIntegrationReadiness({ capabilities: [], integrationEvidence: input }).ready,
      ).toBeNull();
    }
  },
);
it('preserves missing evidence and detects unrelated events', () => {
  const minimal = { attemptId: 'attempt', authorizationFlow: 'pre' as const };
  expect(assessIntegrationEvidence(minimal).checks).toMatchObject({
    evaluationCorrelation: 'unverified',
    paymentCorrelation: 'unverified',
    authorizationTiming: 'unverified',
  });
  expect(
    assessIntegrationEvidence({
      ...minimal,
      event: { id: 'event', attemptId: 'wrong', outcome: 'accepted' },
    }).checks.eventProcessing,
  ).toBe('failed');
});
it('adapts existing Stripe evidence to the same neutral assessment', () => {
  const result = assessHostedCheckout({
    checkoutId: 'attempt',
    paymentIntentId: 'payment',
    holdMarker: true,
    endpoint: { id: 'endpoint', subscribedEvents: [] },
    delivery: {
      eventId: 'event',
      checkoutId: 'attempt',
      paymentIntentId: 'payment',
      endpointId: 'endpoint',
      eventType: 'checkout.session.completed',
      outcome: 'accepted',
    },
    kountOrder: { eventId: 'event', orderId: 'order', decision: 'APPROVE' },
    payment: { paymentIntentId: 'payment', state: 'captured', fulfillmentAllowed: true },
  });
  expect(result.correlatedEvidence.checks).toMatchObject({
    eventCorrelation: 'verified',
    evaluationCorrelation: 'verified',
    paymentOutcome: 'verified',
  });
});

it('does not treat absent expected identifiers as a verified correlation', () => {
  expect(
    assessIntegrationEvidence({
      attemptId: 'attempt',
      paymentId: 'payment',
      expectedEndpointId: 'endpoint',
      authorizationFlow: 'post',
      event: { id: 'event', attemptId: 'attempt', outcome: 'accepted' },
    }).checks,
  ).toMatchObject({ eventCorrelation: 'unverified', eventProcessing: 'unverified' });
});

it('keeps unresolved evaluations and reviewer conflicts on hold in both readiness views', () => {
  const base = {
    checkoutId: 'attempt',
    paymentIntentId: 'payment',
    holdMarker: true,
    delivery: {
      eventId: 'event',
      checkoutId: 'attempt',
      paymentIntentId: 'payment',
      endpointId: 'endpoint',
      eventType: 'checkout.session.completed',
      outcome: 'accepted' as const,
    },
    endpoint: { id: 'endpoint', subscribedEvents: [] },
  };
  const payment = {
    paymentIntentId: 'payment',
    state: 'captured' as const,
    fulfillmentAllowed: true,
  };
  const fallback = assessHostedCheckout({
    ...base,
    payment: { ...payment, fallbackDecision: 'APPROVE', evaluationFailure: 'unknown' },
  });
  const conflict = assessHostedCheckout({
    ...base,
    kountOrder: { eventId: 'event', orderId: 'order', decision: 'REVIEW' },
    payment: { ...payment, reviewerConflict: true },
  });
  expect(fallback.decision).toBeNull();
  expect(fallback.checks.fallbackAllowed).toBe('failed');
  for (const result of [fallback, conflict]) {
    expect(result.checks.fulfillment).toBe('failed');
    expect(result.correlatedEvidence.checks.fulfillment).toBe('failed');
  }
});

it('keeps a manual approval pending until capture without weakening REVIEW', () => {
  const input = integrationEvidence.parse({
    attemptId: 'attempt',
    authorizationFlow: 'pre',
    evaluation: { attemptId: 'attempt', orderId: 'order', decision: 'APPROVE' },
    payment: {
      id: 'payment',
      attemptId: 'attempt',
      state: 'authorized',
      approvalCapture: 'manual',
      fulfillmentAllowed: false,
    },
  });
  expect(assessIntegrationEvidence(input)).toMatchObject({
    awaitingManualCapture: true,
    checks: { fulfillment: 'verified', paymentOutcome: 'unverified' },
  });
  expect(
    assessIntegrationEvidence({
      ...input,
      payment: { ...input.payment!, fulfillmentAllowed: true },
    }).checks.fulfillment,
  ).toBe('failed');
  expect(
    assessIntegrationEvidence({
      ...input,
      evaluation: { ...input.evaluation!, decision: 'REVIEW' },
    }).checks.reviewCapture,
  ).toBe('failed');
});

it('requires a correlated issuer refusal PATCH for an existing REVIEW, even if a reviewer later approves', () => {
  const refusal = {
    attemptId: 'a',
    orderId: 'o',
    transactionId: 't',
    decision: 'DECLINE',
    authResult: 'DECLINED',
    transactionStatus: 'REFUSED',
    acknowledged: true,
  };
  const assess = (patch: unknown, issuerDeclined = true, fulfillmentAllowed = false) =>
    assessIntegrationEvidence(
      integrationEvidence.parse({
        attemptId: 'a',
        authorizationFlow: 'pre',
        evaluation: { attemptId: 'a', orderId: 'o', transactionId: 't', decision: 'REVIEW' },
        payment: { id: 'p', attemptId: 'a', state: 'refused', issuerDeclined, fulfillmentAllowed },
        refusalPatch: patch,
      }),
    ).checks;
  expect(assess(refusal)).toMatchObject({
    issuerDeclinePatch: 'verified',
    reviewCapture: 'not_applicable',
    paymentOutcome: 'verified',
    fulfillment: 'verified',
  });
  expect(assess(undefined).issuerDeclinePatch).toBe('unverified');
  for (const change of [
    { transactionId: 'other' },
    { orderId: 'other' },
    { attemptId: 'other' },
    { acknowledged: false },
    { decision: 'APPROVE' },
    { authResult: 'ERROR' },
  ])
    expect(assess({ ...refusal, ...change }).issuerDeclinePatch).toBe('failed');
  expect(assess(refusal, false).issuerDeclinePatch).toBe('failed');
  expect(assess(refusal, true, true).fulfillment).toBe('failed');
});

it('checks initial declines against the payment stage in both readiness views', () => {
  for (const [authorizationHold, state, status] of [
    [false, 'refunded', 'verified'],
    [false, 'canceled', 'failed'],
    [true, 'canceled', 'verified'],
    [true, 'refunded', 'failed'],
  ] as const) {
    const r = assessHostedCheckout({
      checkoutId: 'a',
      paymentIntentId: 'p',
      holdMarker: true,
      flow: { authorizationHold },
      endpoint: { id: 'endpoint', subscribedEvents: [] },
      delivery: {
        eventId: 'e',
        checkoutId: 'a',
        paymentIntentId: 'p',
        endpointId: 'endpoint',
        eventType: 'checkout.session.completed',
        outcome: 'accepted',
      },
      kountOrder: { orderId: 'o', eventId: 'e', decision: 'DECLINE' },
      payment: { paymentIntentId: 'p', state, fulfillmentAllowed: false },
    });
    expect(r.checks.paymentOutcome).toBe(status);
    expect(r.correlatedEvidence.checks.paymentOutcome).toBe(status);
  }
});

it('asks for the reason when a REVIEW payment is refused without issuer evidence', () => {
  const result = assessIntegrationEvidence({
    attemptId: 'a',
    authorizationFlow: 'pre',
    evaluation: { attemptId: 'a', orderId: 'o', decision: 'REVIEW' },
    payment: { attemptId: 'a', id: 'p', state: 'refused', fulfillmentAllowed: false },
  });
  expect(result.checks.issuerDeclinePatch).toBe('unverified');
  expect(result.checks.fulfillment).toBe('verified');
});
