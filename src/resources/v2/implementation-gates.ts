export const authorizationDiscovery = {
  required: true,
  instruction:
    'Before planning the integration or generating acceptance scenarios, inspect the target application source and record the authorization workflow for each in-scope checkout path.',
  sourceEvidence: [
    'Inventory every checkout route, provider and store even when workflows match. Trace storefront, portal, direct link, guest, saved payment, partial and multi-order paths. Record a stable pathId, server-side payable amount and currency, order linkage, effective capture settings and source-backed exemptions. Exercise genuine free orders and validation-only transactions separately. A null, zero or mismatched payment must never release a payable order without a screened payment. Probe the actual release action.',
    'Checkout entry points and payment provider calls',
    'Authorization trigger and where its outcome becomes available',
    'Discover ordinary approval capture separately from screening time and REVIEW. Identify the initiator, how the integration requests capture automatically on manual-capture providers, successful authorization evidence, intermediate hold, capture acknowledgment source and actual release condition',
    'Inventory applicable operations, available payment identity data, fault injection, browser constraints and deployment dependencies per path. Cite reasons for absences. Separate unavailable test fixtures from missing required behavior.',
    'Order creation and state transitions',
    'Authoritative server-side payment and refund outcome paths, including required webhook events, existing registration and verification setup, or the source-backed path that works without a provider webhook',
    'Fulfillment hold and release',
    'Client entry points where device collection can run before payment or redirect',
  ],
  workflows: {
    pre: 'Prefer where supported. APPROVE and REVIEW trigger authorization and capture. Initial DECLINE skips payment. PATCH the subsequent authorization result and set riskInquiry.decision to DECLINE on confirmed issuer refusal during REVIEW.',
    post_delayed_capture:
      'Evaluate the known authorization before capture. Cancel the authorization on DECLINE.',
    post_immediate_capture:
      'Where capture cannot be separated, evaluate with the known authorization after capture. Hold fulfillment before evaluation and refund a DECLINE.',
  },
  unresolved:
    'Record the missing evidence and clarify the lifecycle before choosing a workflow or running acceptance. Preserve each supported workflow when the application has more than one.',
} as const;

export const deviceCollectionGate = {
  required: true,
  instruction:
    'Implement DDC on all eligible customer checkout entry paths, including direct links. Verify actual SDK initialization and collection in the application before risk evaluation.',
  verification: [
    'Reproduce pinned assets in a clean deployment build. Independently verify the served SDK itself, its import, initialization and callbacks. A loader response cannot prove this. Surface missing assets in health checks. Accept explicit parameters or verified server-side session handoff.',
    'Use the SDK appropriate for the platform and configured environment. Check the served application, SDK load, CSP, callbacks and bounded waiting before checkout or redirect.',
    'Start with a fresh ID per browser or app session. Preserve it through navigation, checkout and provider handoff and compare it with the ID sent in the actual Evaluate Order request.',
    'Verify the same Sandbox order returns an attached device. Exercise independent fresh sessions, including direct entry, and confirm a new identifier.',
    'Exercise a missing identifier and collection failure. Bound the wait and check the declared failure handling. Never insert a constant, stale or fabricated identifier.',
  ],
  completion:
    'Record implementation absence, unavailable verification and verified runtime behavior separately. Source inspection and test-injected identifiers cannot satisfy the end-to-end DDC gate. A documented vendor exclusion for an ineligible path is not evidence of collection.',
} as const;
