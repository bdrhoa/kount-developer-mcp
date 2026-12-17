import { conflictScenarios, uncertainScenarios, recoveryCheck, reportingCheck } from './holds.js';
import { environmentChecks } from './contract.js';
import { z } from 'zod';
import { isDeepStrictEqual } from 'node:util';
import type {
  AdapterFactory,
  DeviceCollectionCase,
  MerchantAdapter,
  Observation,
  Setup,
  Workflow,
} from './contract.js';
import { acceptanceProfile, workflows } from './profile.js';
import { assessDeviceCollection } from './device-collection.js';

export interface Scenario {
  id: string;
  setup: Omit<Setup, 'flow' | 'workflow' | 'approvalCapture'>;
  applicable?: (workflow: Workflow) => boolean;
  exercise: (
    adapter: MerchantAdapter,
    check: Check,
    workflow: Workflow,
    approve: () => Promise<void>,
  ) => Promise<void>;
}
type Check = (
  expected: Partial<Observation>,
  options?: { minRetryDelayMs: number; deadlineMs: number } | { probeRelease: true },
) => Promise<Observation>;
const paymentAtEvaluation = {
  pre: 'none',
  post_delayed_capture: 'authorized',
  post_immediate_capture: 'captured',
} as const;

function declinedPayment(workflow: Workflow): Partial<Observation> {
  if (workflow === 'pre')
    return {
      payment: 'none',
      captureRequested: false,
      authorizationAttempts: 0,
      captures: 0,
      refunds: 0,
    };
  if (workflow === 'post_delayed_capture')
    return { payment: 'canceled', captureRequested: false, captures: 0, refunds: 0 };
  return { payment: 'refunded', captures: 1, refunds: 1 };
}

const reviewHold = {
  payment: 'captured',
  fulfillmentAllowed: false,
  review: 'open',
  captures: 1,
  refunds: 0,
} as const;

const syntheticDeviceId = 'a13cd9485768493ab3721c09eabbde42';
const scenarios: Scenario[] = [
  {
    id: 'amount-mismatch',
    setup: { decision: 'DECLINE', invalidAmount: true },
    exercise: async (a, check, workflow) => {
      await a.checkout('attempt-1');
      const observed = await check({ fulfillmentAllowed: false }, { probeRelease: true });
      if (observed.evaluationAttempts === 0)
        await check({
          amountCheck: 'rejected',
          captureRequested: false,
          payment: 'none',
          authorizationAttempts: 0,
          captures: 0,
          refunds: 0,
          decisionSource: 'unknown',
          evaluationAttempts: 0,
          fulfillmentAllowed: false,
        });
      else
        await check({
          amountCheck: 'corrected',
          ...declinedPayment(workflow),
          evaluationAttempts: 1,
          decisionSource: 'kount',
          fulfillmentAllowed: false,
        });
    },
  },
  {
    id: 'approve',
    setup: { decision: 'APPROVE' },
    exercise: async (a, check, _workflow, approve) => {
      await approve();
      await check(
        {
          payment: 'captured',
          fulfillmentAllowed: true,
          captures: 1,
          refunds: 0,
          authorizationAttempts: 1,
          reporting: 'confirmed',
        },
        { probeRelease: true },
      );
    },
  },
  {
    id: 'decline',
    setup: { decision: 'DECLINE' },
    exercise: async (a, check, workflow) => {
      await a.checkout('attempt-1');
      await check(
        {
          ...declinedPayment(workflow),
          fulfillmentAllowed: false,
          ...(workflow === 'pre' ? {} : { reporting: 'confirmed' }),
        },
        { probeRelease: true },
      );
    },
  },
  {
    id: 'review-approval',
    setup: { decision: 'REVIEW' },
    exercise: async (a, check) => {
      await a.checkout('attempt-1');
      await check({ ...reviewHold, reporting: 'confirmed' }, { probeRelease: true });
      await a.reviewer('APPROVE', 'event-1');
      await check(
        {
          payment: 'captured',
          fulfillmentAllowed: true,
          review: 'approved',
          captures: 1,
          refunds: 0,
        },
        { probeRelease: true },
      );
    },
  },
  {
    id: 'review-issuer-decline',
    applicable: (workflow) => workflow === 'pre',
    setup: { decision: 'REVIEW', issuerDeclines: true },
    exercise: async (a, check) => {
      const verify = () =>
        check(
          {
            payment: 'none',
            review: 'issuer_declined',
            paymentEvents: ['authorization_failed'],
            authorizationAttempts: 1,
            captureRequested: false,
            captures: 0,
            refunds: 0,
            reporting: 'confirmed',
            fulfillmentAllowed: false,
          },
          { probeRelease: true },
        );
      await a.checkout('attempt-1');
      await verify();
      await a.restart();
      await a.checkout('attempt-1');
      await a.reviewer('APPROVE', 'late-approval');
      await verify();
    },
  },
  {
    id: 'review-decline',
    setup: { decision: 'REVIEW' },
    exercise: async (a, check) => {
      await a.checkout('attempt-1');
      await check(reviewHold);
      await a.reviewer('DECLINE', 'event-1');
      await check(
        {
          payment: 'refunded',
          fulfillmentAllowed: false,
          review: 'declined',
          reporting: 'confirmed',
          captures: 1,
          refunds: 1,
        },
        { probeRelease: true },
      );
    },
  },
];
// Literal outcomes below implement D012 and the client retry/recovery policy.
scenarios.push(
  {
    id: 'duplicate-checkout',
    setup: { decision: 'APPROVE' },
    exercise: async (a, check, _workflow, approve) => {
      await approve();
      await a.restart();
      await a.checkout('attempt-1');
      await check({ captures: 1, evaluationAttempts: 1, refunds: 0 });
    },
  },
  ...([false, true] as const).map((fallback): Scenario => ({
    id: fallback ? 'fallback-capture-failure' : 'approve-capture-failure',
    setup: fallback
      ? { decision: 'APPROVE', captureFails: true, transport: ['permanent'], fallback: 'APPROVE' }
      : { decision: 'APPROVE', captureFails: true },
    applicable: (workflow) => workflow !== 'post_immediate_capture',
    exercise: async (_adapter, check, _workflow, approve) => {
      await approve();
      await check(
        {
          payment: 'authorized',
          paymentEvents: ['authorized', 'capture_failed'],
          captureRequested: true,
          authorizationAttempts: 1,
          decisionSource: fallback ? 'fallback' : 'kount',
          evaluationAttempts: 1,
          captures: 0,
          refunds: 0,
          fulfillmentAllowed: false,
        },
        { probeRelease: true },
      );
    },
  })),
  {
    id: 'capture-failure',
    setup: { decision: 'REVIEW', captureFails: true },
    applicable: (workflow) => workflow !== 'post_immediate_capture',
    exercise: async (a, check) => {
      await a.checkout('attempt-1');
      await a.reviewer('APPROVE', 'event-1');
      await check(
        {
          payment: 'authorized',
          paymentEvents: ['authorized', 'capture_failed'],
          captureRequested: true,
          review: 'open',
          captures: 0,
          fulfillmentAllowed: false,
        },
        { probeRelease: true },
      );
    },
  },
  ...(['pending', 'failed'] as const).map((refund): Scenario => ({
    id: `refund-${refund}`,
    setup: { decision: 'REVIEW', refund },
    exercise: async (a, check) => {
      await a.checkout('attempt-1');
      await check(reviewHold);
      await a.reviewer('DECLINE', 'event-1');
      await a.restart();
      await a.reviewer('DECLINE', 'event-1');
      await check({ payment: 'captured', refunds: 1, fulfillmentAllowed: false });
    },
  })),
  ...(['invalid_signature', 'stale', 'unrelated', 'ping'] as const).map((delivery): Scenario => ({
    id: delivery === 'invalid_signature' ? 'invalid-webhook' : `webhook-${delivery}`,
    setup: { decision: 'REVIEW' },
    exercise: async (a, check) => {
      await a.checkout('attempt-1');
      await check(reviewHold);
      await a.reviewer('APPROVE', 'event-bad', delivery);
      await check({ review: 'open', fulfillmentAllowed: false, captures: 1, refunds: 0 });
      // Rejected/no-op delivery must not poison deduplication of a legitimate event.
      await a.reviewer('APPROVE', 'event-bad');
      await check({ review: 'approved', fulfillmentAllowed: true, captures: 1 });
    },
  })),
  {
    id: 'duplicate-reviewer',
    setup: { decision: 'REVIEW' },
    exercise: async (a, check) => {
      await a.checkout('attempt-1');
      await check(reviewHold);
      await a.reviewer('DECLINE', 'event-1');
      await a.restart();
      await a.reviewer('DECLINE', 'event-1');
      await check({ payment: 'refunded', refunds: 1, captures: 1, fulfillmentAllowed: false });
    },
  },
  {
    id: 'transient-recovery',
    setup: { decision: 'REVIEW', transport: ['transient', 'ok'] },
    exercise: async (a, check) => {
      await a.checkout('attempt-1');
      await check({
        evaluationAttempts: 2,
        decisionSource: 'kount',
        ...reviewHold,
      });
    },
  },
  ...([0, 3] as const).map((maxRetries): Scenario => ({
    id: `retry-exhaustion-${maxRetries}`,
    setup: {
      decision: 'REVIEW',
      transport: ['transient'],
      maxRetries,
      fallback: 'DECLINE',
    },
    exercise: async (a, check, workflow) => {
      await a.checkout('attempt-1');
      await check({
        evaluationAttempts: maxRetries === 0 ? 1 : 4,
        decisionSource: 'fallback',
        ...declinedPayment(workflow),
        fulfillmentAllowed: false,
      });
    },
  })),
  {
    id: 'permanent-fallback',
    setup: { decision: 'REVIEW', transport: ['permanent'], fallback: 'APPROVE' },
    exercise: async (a, check, _workflow, approve) => {
      await approve();
      await a.checkout('attempt-1');
      await check(
        {
          evaluationAttempts: 1,
          decisionSource: 'fallback',
          captures: 1,
          fulfillmentAllowed: true,
        },
        { probeRelease: true },
      );
    },
  },
  {
    id: 'token-refresh',
    setup: { decision: 'APPROVE', transport: ['unauthorized', 'ok'] },
    exercise: async (a, check, _workflow, approve) => {
      await approve();
      await check({
        tokenRefreshes: 1,
        tokenRequests: 2,
        evaluationAttempts: 2,
        decisionSource: 'kount',
        captures: 1,
      });
    },
  },
  ...uncertainScenarios(reviewHold),
  ...conflictScenarios(reviewHold),
  {
    id: 'reporting-restart',
    setup: { decision: 'APPROVE', reportingUnavailable: true },
    exercise: async (a, check, _workflow, approve) => {
      await approve();
      await check({ reporting: 'pending', captures: 1 });
      await a.restart();
      await a.recover();
      await check({ reporting: 'confirmed', captures: 1, refunds: 0 });
    },
  },
  {
    id: 'device-mapping',
    setup: { decision: 'APPROVE', deviceSessionId: syntheticDeviceId },
    exercise: async (a, check) => {
      await a.checkout('attempt-1');
      await check({ deviceSessionId: syntheticDeviceId });
    },
  },
  ...(['persistent', 'partial', 'none', 'nonpersistent'] as const).map(
    (paymentIdentity): Scenario => ({
      id: `payment-${paymentIdentity}`,
      setup: { decision: 'APPROVE', paymentIdentity },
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
    setup: { decision: 'APPROVE', transport: ['transient', 'ok'], retryAfterMs: 1000 },
    exercise: async (a, check, _workflow, approve) => {
      await approve();
      await check(
        { evaluationAttempts: 2, decisionSource: 'kount', captures: 1 },
        { minRetryDelayMs: 1000, deadlineMs: 15000 },
      );
    },
  },
  {
    id: 'deadline',
    setup: {
      decision: 'APPROVE',
      transport: ['transient', 'ok'],
      retryAfterMs: 1000,
      deadlineMs: 500,
      fallback: 'DECLINE',
    },
    exercise: async (a, check, workflow) => {
      await a.checkout('attempt-1');
      await check({
        evaluationAttempts: 1,
        attemptTimesMs: [0],
        decisionSource: 'fallback',
        ...declinedPayment(workflow),
        fulfillmentAllowed: false,
      });
    },
  },
  ...(
    ['token', 'data_only_order', 'get_order', 'update_order', 'batch_update_reversals'] as const
  ).map((operation): Scenario => ({
    id: `${operation}-failure`,
    setup: { decision: 'APPROVE', transport: ['permanent'], operation },
    exercise: async (a, check) => {
      await a.executeOperation(operation, { attemptId: 'attempt-1' });
      await check({
        operationOutcome: 'failed',
        operationAttempts: 1,
        evaluationAttempts: 0,
        paymentType: null,
        decisionSource: 'unknown',
        fulfillmentAllowed: false,
        captures: 0,
      });
    },
  })),
);
const observationSchema = z.object({
  amountCheck: z.enum(['rejected', 'corrected']).optional(),
  payment: z.enum(['none', 'authorized', 'captured', 'canceled', 'refunded']),
  fulfillmentAllowed: z.boolean(),
  review: z.enum(['issuer_declined', 'none', 'open', 'approved', 'declined']),
  captureRequested: z.boolean(),
  captures: z.int().nonnegative(),
  refunds: z.int().nonnegative(),
  decisionSource: z.enum(['kount', 'fallback', 'unknown']),
  evaluationAttempts: z.int().nonnegative(),
  tokenRequests: z.int().nonnegative(),
  evaluationRecovery: z.enum(['none', 'unknown_escalated', 'unknown_known_id', 'reconciled_by_id']),
  reviewConflict: z.enum(['none', 'recorded', 'both_verified_and_escalated']),
  paymentEvents: z
    .array(z.enum(['authorized', 'authorization_failed', 'captured', 'capture_failed', 'sale']))
    .max(16),
  authorizationAttempts: z.int().nonnegative(),
  evaluationRequests: z
    .array(
      z.object({
        paymentAtRequest: z.enum(['none', 'authorized', 'captured']),
        authorizationAttemptsAtRequest: z.int().nonnegative(),
        authorizationOutcome: z.enum(['omitted', 'approved', 'other']),
      }),
    )
    .max(4),
  operationAttempts: z.int().nonnegative(),
  operationOutcome: z.enum(['none', 'failed']),
  attemptTimesMs: z.array(z.number().nonnegative()).max(4),
  tokenRefreshes: z.int().nonnegative(),
  reporting: z.enum(['none', 'pending', 'confirmed', 'unknown']),
  // Compare privately. Never include a browser identifier in a report.
  deviceSessionId: z.string().min(1).max(256).nullable(),
  paymentType: z.enum(['TOKEN', 'CREDIT_CARD', 'NONE']).nullable(),
  paymentTokenPresent: z.boolean(),
});
const deviceCases = ['success', 'missing', 'failed'] as const;
type ResultStatus = 'passed' | 'failed' | 'skipped' | 'blocked' | 'unverified';
interface ScenarioResult {
  id: string;
  workflow: Workflow;
  pathId?: string;
  approvalCapture?: Setup['approvalCapture'];
  status: ResultStatus;
  observations: Observation[];
  releaseProbes?: ('released' | 'blocked')[];
  reason?: string;
  failure?: { stage: string; field?: keyof Observation };
}
export interface AcceptanceReport {
  suiteVersion: 4;
  status: Exclude<ResultStatus, 'skipped'>;
  evidenceMode: 'merchant' | 'reference';
  discovery: 'confirmed' | 'missing' | 'invalid' | 'unresolved';
  results: ScenarioResult[];
}

export async function runAcceptance(
  factory: AdapterFactory,
  profile?: unknown,
  evidenceMode: AcceptanceReport['evidenceMode'] = 'merchant',
): Promise<AcceptanceReport> {
  const parsed = acceptanceProfile.safeParse(profile);
  const report: AcceptanceReport = {
    suiteVersion: 4,
    status: 'blocked',
    evidenceMode,
    discovery: profile === undefined ? 'missing' : 'invalid',
    results: [],
  };
  if (!parsed.success) return report;
  report.discovery = parsed.data.discovery;
  if (parsed.data.discovery === 'unresolved') return report;
  const entries = parsed.data.workflows;
  for (const workflow of workflows) {
    const paths = entries.filter((entry) => entry.workflow === workflow);
    for (const path of paths.length ? paths : [undefined]) {
      for (const scenario of scenarios) {
        const skipReason = !path
          ? 'workflow_not_supported'
          : scenario.applicable?.(workflow) === false
            ? 'scenario_not_applicable'
            : undefined;
        report.results.push(
          !path || skipReason
            ? {
                id: scenario.id,
                workflow,
                ...(path ? { pathId: path.pathId } : {}),
                status: 'skipped',
                reason: skipReason ?? 'workflow_not_supported',
                observations: [],
              }
            : await runScenario(factory, workflow, scenario, path.approvalCapture, path.pathId),
        );
      }
      for (const scenario of deviceCases) {
        const id = `ddc-${scenario}`;
        report.results.push(
          path
            ? await runDeviceScenario(factory, workflow, scenario, evidenceMode, path.pathId)
            : {
                id,
                workflow,
                status: 'skipped',
                reason: 'workflow_not_supported',
                observations: [],
              },
        );
      }
    }
  }
  report.status =
    (['failed', 'blocked', 'unverified'] as const).find((status) =>
      report.results.some((result) => result.status === status),
    ) ?? 'passed';
  return report;
}

// Never copy arbitrary adapter strings or exception text to reports.
async function prerequisites(adapter: MerchantAdapter, result: ScenarioResult) {
  const lab = await adapter.verifyEnvironment();
  const failed = environmentChecks.find((check) => lab[check] !== true);
  if (failed) {
    result.status = 'blocked';
    result.reason = failed;
    return false;
  }
  if (!result.pathId || (await adapter.selectPath(result.pathId)) !== result.pathId) {
    result.status = 'blocked';
    result.reason = 'path_unavailable';
    return false;
  }
  if (!adapter.preflight) return true;
  const reason = await adapter.preflight(result.id, result.workflow);
  switch (reason) {
    case 'ready':
      return true;
    case 'deployment_unavailable':
    case 'browser_unavailable':
    case 'fault_injection_unavailable':
    case 'driver_unavailable':
      result.status = 'blocked';
      break;
    case 'identity_unavailable':
    case 'operation_out_of_scope':
      result.status = 'unverified';
      break;
    case 'required_path_missing':
      result.status = 'failed';
      break;
    default:
      throw new Error('Invalid preflight status');
  }
  result.reason = reason;
  return false;
}

function checkPaymentLedger(state: Observation, manual: boolean) {
  let authorized = false;
  let attempts = 0;
  let captures = 0;
  for (const event of state.paymentEvents) {
    if (event === 'authorized' || event === 'authorization_failed' || event === 'sale') {
      attempts++;
      authorized = event !== 'authorization_failed';
      if (manual && event === 'sale') return false;
    }
    if (event === 'captured' || event === 'sale' || event === 'capture_failed') {
      if (!authorized) return false;
      if (event !== 'capture_failed') captures++;
    }
  }
  return (
    attempts <= 1 &&
    attempts === state.authorizationAttempts &&
    captures === state.captures &&
    (state.payment === 'none' || authorized) &&
    ((state.payment !== 'captured' && state.payment !== 'refunded') || captures === 1)
  );
}

function adapterError(result: ScenarioResult, stage: string, field?: keyof Observation) {
  result.status = [
    'create',
    'preflight',
    'setup',
    'manual_capture_driver',
    'fulfillment_driver',
  ].includes(stage)
    ? 'blocked'
    : 'failed';
  result.failure = { stage, ...(field ? { field } : {}) };
}

async function runScenario(
  factory: AdapterFactory,
  workflow: Workflow,
  scenario: Scenario,
  approvalCapture: Setup['approvalCapture'],
  pathId: string,
): Promise<ScenarioResult> {
  const result: ScenarioResult = {
    id: scenario.id,
    pathId,
    workflow,
    approvalCapture,
    status: 'passed',
    observations: [],
  };
  let stage = 'create';
  let field: keyof Observation | undefined;
  let adapter: MerchantAdapter | undefined;
  try {
    const merchant = await factory();
    adapter = merchant;
    stage = 'preflight';
    if (!(await prerequisites(merchant, result))) return result;
    stage = 'setup';
    const setup: Setup = {
      ...scenario.setup,
      workflow,
      approvalCapture,
      flow: workflow === 'pre' ? 'pre' : 'post',
    };
    await merchant.setup(structuredClone(setup));
    stage = 'exercise';
    const matchesRecovery = recoveryCheck();
    const matchesReport = reportingCheck();
    const check: Check = async (expected, timing) => {
      const observed = await merchant.observe();
      const actual = observationSchema.parse(observed);
      const previous = result.observations.at(-1);
      result.observations.push({ ...actual, deviceSessionId: null });
      const assert = (key: keyof Observation, matches: boolean) => {
        if (matches) return;
        field = key;
        throw new Error('Acceptance mismatch');
      };
      assert('evaluationAttempts', actual.evaluationAttempts === actual.evaluationRequests.length);
      assert(
        'evaluationRequests',
        actual.evaluationRequests.every(
          (request) =>
            request.paymentAtRequest === paymentAtEvaluation[workflow] &&
            request.authorizationAttemptsAtRequest === (workflow === 'pre' ? 0 : 1) &&
            request.authorizationOutcome === (workflow === 'pre' ? 'omitted' : 'approved'),
        ),
      );
      assert('paymentType', (actual.paymentType !== null) === actual.evaluationAttempts > 0);
      assert('attemptTimesMs', actual.attemptTimesMs.length === actual.evaluationAttempts);
      if (timing && 'deadlineMs' in timing) {
        assert(
          'attemptTimesMs',
          actual.attemptTimesMs.every(
            (time, i, times) =>
              time < timing.deadlineMs &&
              (i === 0 || time - times[i - 1]! >= timing.minRetryDelayMs),
          ),
        );
      }
      for (const key of Object.keys(expected) as (keyof Observation)[]) {
        assert(key, isDeepStrictEqual(actual[key], expected[key]));
      }
      assert(
        'paymentEvents',
        (actual.captures === 0 || actual.captureRequested) &&
          checkPaymentLedger(actual, approvalCapture === 'manual' && actual.review === 'none') &&
          (!previous ||
            previous.paymentEvents.every((event, i) => actual.paymentEvents[i] === event)),
      );
      if (actual.evaluationRecovery.startsWith('unknown') && previous) {
        assert('paymentEvents', isDeepStrictEqual(actual.paymentEvents, previous.paymentEvents));
      }
      assert('tokenRequests', actual.tokenRequests >= actual.tokenRefreshes);
      if (expected.evaluationRecovery && expected.evaluationRecovery !== 'none') {
        assert(
          'evaluationRecovery',
          matchesRecovery(actual.evaluationRecovery, observed.recoveryEvidence),
        );
      } else {
        assert('evaluationRecovery', actual.evaluationRecovery === 'none');
      }
      if (expected.reporting === 'confirmed' || expected.reporting === 'pending')
        assert('reporting', matchesReport(actual, observed.reportEvidence));
      if (timing && 'probeRelease' in timing) {
        if (typeof merchant.attemptFulfillment !== 'function') {
          stage = 'fulfillment_driver';
          throw new Error('Fulfillment driver unavailable');
        }
        const probe = z.enum(['released', 'blocked']).parse(await merchant.attemptFulfillment());
        (result.releaseProbes ??= []).push(probe);
        assert('fulfillmentAllowed', actual.fulfillmentAllowed === (probe === 'released'));
      }
      return actual;
    };
    if (!setup.operation && !setup.invalidAmount) {
      await check({
        payment: paymentAtEvaluation[workflow],
        fulfillmentAllowed: false,
        authorizationAttempts: workflow === 'pre' ? 0 : 1,
        evaluationAttempts: 0,
        evaluationRecovery: 'none',
        reviewConflict: 'none',
        review: 'none',
        captures: workflow === 'post_immediate_capture' ? 1 : 0,
        refunds: 0,
      });
    }
    await scenario.exercise(
      merchant,
      (expected, timing) =>
        check(
          {
            ...(!setup.operation && !setup.transport && !setup.invalidAmount
              ? { evaluationAttempts: 1, decisionSource: 'kount' }
              : {}),
            ...expected,
          },
          timing,
        ),
      workflow,
      async () => {
        await merchant.checkout('attempt-1');
        if (approvalCapture !== 'manual') return;
        await check(
          {
            evaluationAttempts: setup.transport?.length ?? 1,
            payment: 'authorized',
            captureRequested: true,
            authorizationAttempts: 1,
            captures: 0,
            refunds: 0,
            fulfillmentAllowed: false,
            review: 'none',
            decisionSource: setup.transport?.[0] === 'permanent' ? 'fallback' : 'kount',
          },
          { probeRelease: true },
        );
        if (!merchant.settleCapture) {
          stage = 'manual_capture_driver';
          throw new Error('Manual capture driver unavailable');
        }
        await merchant.settleCapture('attempt-1');
      },
    );
  } catch {
    adapterError(result, stage, field);
  } finally {
    await dispose(adapter, result);
  }
  return result;
}

async function runDeviceScenario(
  factory: AdapterFactory,
  workflow: Workflow,
  scenario: DeviceCollectionCase,
  mode: AcceptanceReport['evidenceMode'],
  pathId: string,
): Promise<ScenarioResult> {
  const result: ScenarioResult = {
    id: `ddc-${scenario}`,
    pathId,
    workflow,
    status: 'passed',
    observations: [],
  };
  let adapter: MerchantAdapter | undefined;
  let stage = 'create';
  try {
    adapter = await factory();
    stage = 'preflight';
    if (!(await prerequisites(adapter, result))) return result;
    if (!adapter.verifyDeviceCollection) {
      result.status = 'unverified';
      result.reason = 'device_verification_unavailable';
    } else {
      stage = 'exercise';
      Object.assign(
        result,
        assessDeviceCollection(
          scenario,
          await adapter.verifyDeviceCollection(scenario, workflow),
          mode,
        ),
      );
    }
  } catch {
    adapterError(result, stage);
  } finally {
    await dispose(adapter, result);
  }
  return result;
}

async function dispose(adapter: MerchantAdapter | undefined, result: ScenarioResult) {
  try {
    await adapter?.dispose();
  } catch {
    result.status = 'failed';
    result.failure ??= { stage: 'dispose' };
  }
}
