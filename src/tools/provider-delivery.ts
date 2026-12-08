import { z } from 'zod';
import { webhookUrl } from './webhook-processor.js';
import { webhookPolicy } from '../resources/v2/webhook-policy.js';

const events = z.array(z.string().regex(/^[a-zA-Z0-9_.:-]{1,100}$/)).max(100);
const age = z.number().int().nonnegative().max(31536000000);
export const providerDelivery = z.strictObject({
  registration: z
    .discriminatedUnion('required', [
      z.strictObject({ required: z.literal(false) }),
      z.strictObject({
        required: z.literal(true),
        method: z.enum(['existing', 'automation', 'operator']).optional(),
        endpointEnabled: z.boolean().optional(),
        verificationConfigured: z.boolean().optional(),
      }),
    ])
    .optional(),
  evidenceOrigin: z.enum(['source_reviewed', 'mock_tested', 'sandbox_observed']).optional(),
  registeredUrl: webhookUrl.optional(),
  deployedUrl: webhookUrl.optional(),
  requiredEvents: events.optional(),
  subscribedEvents: events.optional(),
  requiredEventsReviewedForFlow: z.boolean().optional(),
  lastDeliveryAgeMs: age.optional(),
  maxDeliveryAgeMs: age.optional(),
  handlerReached: z.boolean().optional(),
  signatureVerified: z.boolean().optional(),
  processed: z.boolean().optional(),
  evaluationObserved: z.boolean().optional(),
  evaluationCorrelatedToDelivery: z.boolean().optional(),
  usableKountDecision: z.boolean().optional(),
});
const check = (v: boolean | undefined) =>
  v === undefined ? 'unverified' : v ? 'verified' : 'failed';
export function assessProviderDelivery(input: z.infer<typeof providerDelivery> = {}) {
  const missingEvents = input.requiredEvents?.filter((e) => !input.subscribedEvents?.includes(e));
  const checks = {
    endpointMatch: check(
      input.registeredUrl && input.deployedUrl
        ? input.registeredUrl === input.deployedUrl
        : undefined,
    ),
    subscriptions: check(
      input.requiredEventsReviewedForFlow === false
        ? false
        : input.requiredEvents?.length && input.subscribedEvents
          ? missingEvents?.length
            ? false
            : input.requiredEventsReviewedForFlow
          : undefined,
    ),
    recentDelivery: check(
      input.lastDeliveryAgeMs !== undefined && input.maxDeliveryAgeMs !== undefined
        ? input.lastDeliveryAgeMs <= input.maxDeliveryAgeMs
        : undefined,
    ),
    handlerReached: check(input.handlerReached),
    signatureVerified: check(input.signatureVerified),
    processed: check(input.processed),
    evaluationObserved: check(input.evaluationObserved),
    evaluationCorrelatedToDelivery: check(input.evaluationCorrelatedToDelivery),
    usableKountDecision: check(input.usableKountDecision),
  };
  const registration = input.registration;
  const endpointEnabled = check(registration?.required ? registration.endpointEnabled : undefined);
  const verificationConfigured = check(
    registration?.required ? registration.verificationConfigured : undefined,
  );
  const provisioningChecks = [
    checks.endpointMatch,
    checks.subscriptions,
    endpointEnabled,
    verificationConfigured,
  ];
  const method = registration?.required ? registration.method : undefined;
  const provisioningStatus =
    registration?.required === false
      ? 'not_applicable'
      : provisioningChecks.includes('failed')
        ? 'failed'
        : !method
          ? 'unresolved'
          : input.evidenceOrigin === 'sandbox_observed' &&
              provisioningChecks.every((value) => value === 'verified')
            ? 'verified'
            : 'pending_verification';
  return {
    evidence: 'caller_reported_only',
    reportedEvidence: input.evidenceOrigin ?? 'missing',
    checks,
    registration: {
      required: registration?.required ?? null,
      method: method ?? null,
      status: provisioningStatus,
      checks: { endpointEnabled, verificationConfigured },
    },
    missingEvents: input.requiredEvents && input.subscribedEvents ? missingEvents : null,
    deliveryToEvaluation: [
      ...Object.values(checks),
      endpointEnabled,
      verificationConfigured,
    ].includes('failed')
      ? 'failed'
      : Object.values(checks).every((v) => v === 'verified') &&
          input.evidenceOrigin === 'sandbox_observed'
        ? 'verified'
        : 'unverified',
    instructions: webhookPolicy.providerRegistration,
    verification: webhookPolicy.deliveryVerification,
    limitation:
      'No provider API, endpoint or Kount evaluation was queried by this assessment. Report only redacted summaries; never submit webhook payloads or secrets.',
  };
}
