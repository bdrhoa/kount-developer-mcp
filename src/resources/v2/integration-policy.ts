import { paymentSequencing } from './lifecycle.js';
import { implementationSecurity } from './implementation-security.js';
import { evaluationSafety, reviewerConflict } from './decision-safety.js';
import { authorizationDiscovery, deviceCollectionGate } from './implementation-gates.js';
import { clientEnvironmentConfiguration } from './environment.js';
import { paymentPolicy } from './payment-policy.js';
import { webhookPolicy } from './webhook-policy.js';
import { recoveryDeploymentConfiguration } from './reporting-recovery.js';
/** Maintainer-requested integration policy, not a claim about the vendor contract. */
export const integrationPolicy = {
  authority: 'maintainer_requested',
  scope: 'General Kount merchant integrations; implemented by the consuming application.',
  implementationSecurity,
  authorizationDiscovery,
  paymentSequencing,
  buyerMapping: {
    account_creation:
      'Use the actual registered buyer account creation timestamp for account.creationDateTime, never the order date. Omit account for guests. Preserve the published timestamp conflict.',
    billing_phone: 'Map transactions[].billedPerson.phoneNumber only from a valid billing contact.',
    recipient_phone:
      'Map recipientPerson.phoneNumber independently. The recipient may be a different person.',
    validation:
      'Validate in the storefront. Use E.123 international notation for valid phone numbers. Only use a parent contact when the direct number is absent and it represents the same person. Omit invalid input without inventing digits. Report only sources and omission reasons to readiness.',
  },
  transactionUpdates:
    'Persist the merchant attempt ID and matching Kount order and transaction IDs. A usable decision can lack the transaction ID needed for reporting. Resolve it by a correlated read or escalate. Never select the first transaction by position. Confirm the exact PATCH target, attempt, transaction and outcome independently of payment success. A stale or unrelated acknowledgment cannot complete reporting.',
  deviceCollection: deviceCollectionGate,
  payment: paymentPolicy,
  evaluationSafety,
  review: {
    conflict: reviewerConflict,
    capture:
      'Always capture payment for REVIEW, confirm processor success and report capture to Kount. Keep fulfillment blocked while review is open.',
    approval:
      'A verified Kount reviewer approval releases fulfillment only after confirmed capture. Do not capture a second time.',
    decline:
      'After verified reviewer decline, refund captured funds idempotently through the payment provider. Never refund a refused card authorization. Keep fulfillment blocked; pending/failed refunds remain unresolved until provider confirmation. Report refund outcomes to Kount separately.',
    failures:
      'Capture failure is unresolved REVIEW, never successful payment or fulfillment permission. A webhook 200 or refund request is not proof of a completed refund.',
  },
  webhooks: webhookPolicy,
  deployment: {
    scheduler: recoveryDeploymentConfiguration,
    handoff:
      'Record generated SDK assets and reproducible build steps, activation state and effective environment, worker registration and observed recovery after restart. List required deployment setup with an owner and status for each item: applicable provider destinations and signing settings, Kount portal registration and public key, recovery triggers, and environment settings. Record pending operator prerequisites, remaining implementation gaps, and observed Sandbox outcomes in the handoff.',
    sandbox:
      'When authorized to verify a deployed Sandbox flow, agree who performs each credentialed step, including registration, test checkout and fulfillment. Use synthetic buyer identity, email and address and provider test payment data. Let the operator perform steps that require their credentials or permissions, then verify the correlated outcomes with redacted evidence.',
  },
  retries: {
    implementation:
      'Use an established retry library for the implementation language; do not hand-roll retry loops. For example, p-retry is an option for JavaScript/TypeScript; select and verify an appropriate library for the client application language.',
    coverage: [
      'token',
      'evaluate_order',
      'data_only_order',
      'update_order',
      'get_order',
      'batch_update_reversals',
    ],
    maxRetries: {
      env: 'KOUNT_MAX_RETRIES',
      default: 2,
      min: 0,
      max: 3,
      meaning: 'Additional attempts after the initial request; zero means one attempt.',
    },
    strategy:
      'Exponential backoff with jitter, bounded attempt timeouts and a total operation deadline including authentication, refreshes and sleeps. Use a shared retry budget to avoid multiplying nested retries.',
    transientFailures:
      'Treat network failures, timeouts, HTTP 408, 429 and 5xx as retry candidates only for safe reads, token acquisition or writes proven safe to retry. For Commerce 401, invalidate the cached token and refresh within the same bounded budget. Do not repeatedly retry invalid token credentials or permanent 4xx errors.',
    rateLimits:
      'Honor Retry-After (seconds or HTTP date). If the required wait exceeds the remaining deadline or configured cap, stop or defer; never shorten it and retry early.',
    writeReplay: evaluationSafety.precedence,
  },
  evaluationFallback: {
    env: 'KOUNT_FALLBACK_DECISION',
    default: 'APPROVE',
    allowed: ['APPROVE', 'DECLINE'],
    appliesTo: 'Evaluate Order POST with riskInquiry=true only',
    trigger: evaluationSafety.fallback,
    provenance:
      'Persist decisionSource=fallback, fallbackReason, attempt count and sanitized correlation identifiers. Never label a local fallback as a Kount decision. Persist it before payment side effects; duplicate deliveries must resume rather than change the decision.',
    effects:
      'Use the normal application decision path for APPROVE or DECLINE, respecting authorization flow and provider-confirmed payment state. REVIEW is a valid Kount decision and never triggers fallback. Token, data-only, GET, PATCH and reversal errors never become approvals; preserve failed updates for recovery.',
    visibility:
      'Surface fallback use and alert on sustained failures, including bad credentials or invalid requests. An APPROVE fallback can allow orders during a configuration fault.',
  },
  configuration: {
    environment:
      'Both policy settings must be configurable through ENV variables. Validate values centrally; reject invalid configuration with a clear error rather than silently changing policy.',
    ui: 'Use ENV variables normally. Creating a configuration UI is not required. Only when the consuming application already has a configuration UI, update it to include every environment setting needed for its enabled integration features. Use the same setting definitions, defaults, validation and precedence as ENV configuration. Mask secrets, restrict server-side access, show effective non-secret values, and surface save failures. Test that UI and ENV changes affect the next operation or document required restarts.',
    stores:
      'Discover shared and per-store configuration, account and environment. Derive channel from a stable merchant mapping. Resolve credentials, effective overrides and DDC from the order context. Scope sessions, token caches, event deduplication and workers to the correct account and environment. Persist the originating scope for delayed events, PATCH and recovery. Test two stores with colliding IDs, cross-store events, changed settings, ambiguous endpoints and global overrides.',
    secrets:
      'In existing settings screens show stored, overridden or missing without revealing the API key. Blank retains the stored value. Clearing must be explicit. Name invalid fields and explain re-entry after a failed save. Test save, clear, override and the next effective operation.',
    environmentMapping: clientEnvironmentConfiguration,
    environmentSelection: [
      'Use one validated client environment selector KOUNT_ENVIRONMENT=SANDBOX or PRODUCTION, default SANDBOX, to derive token URL, API base and browser DDC mode together. Reject unknown values and conflicting legacy overrides; migrate existing settings explicitly.',
      'Use the maintainer-confirmed environmentMapping for client token/API/DDC configuration. UAT and Sandbox mean the same environment in conversation. The MCP runtime and generated requests remain Sandbox-only; production client support uses separate production credentials. riskInquiry=true or false is selected per operation, independently of environment.',
      'Scope credentials, cached tokens and concurrent refresh ownership by environment, token URL and credential identity/version. Invalidate on credential change; never reuse Sandbox tokens in production or print secrets as cache keys.',
    ],
    inventory: [
      { env: 'KOUNT_CLIENT_ID', feature: 'authentication and device collection', secret: false },
      { env: 'KOUNT_API_KEY', feature: 'authentication', secret: true },
      { env: 'KOUNT_MAX_RETRIES', feature: 'all API requests', secret: false },
      { env: 'KOUNT_FALLBACK_DECISION', feature: 'evaluation fallback only', secret: false },
      {
        env: 'KOUNT_WEBHOOK_PUBLIC_KEY',
        feature: 'signature verification for the required client webhook processor',
        secret: false,
      },
      { env: 'KOUNT_CHANNEL', feature: 'tenant channel when used', secret: false },
      {
        env: 'KOUNT_ENVIRONMENT',
        feature: 'single client environment selector; derive token/API/DDC configuration together',
        secret: false,
      },
    ],
    scope:
      'The inventory is a starting point, not an exhaustive provider-independent ENV list. Include application-specific payment/webhook settings and other feature settings actually used. This MCP fixes Sandbox endpoints and has no configuration UI or order adapter; its own settings are documented separately.',
  },
  verification: [
    'Exercise retry counts 0 and 3, transient recovery, exhaustion, jitter, Retry-After, permanent rejection, token refresh, and the total deadline using mocked transport.',
    'Verify APPROVE and DECLINE fallbacks, valid REVIEW, missing decisions, decision provenance, duplicate delivery, payment side-effect idempotency and fulfillment gating.',
    'If a configuration UI already exists, verify its ENV parity for all enabled features without exposing secrets. Otherwise use ENV variables; no UI is needed.',
  ],
};
