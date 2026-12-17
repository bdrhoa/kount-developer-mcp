export const webhookPolicy = {
  authority: 'maintainer_requested',
  scope: 'Consuming application guidance; the MCP does not host a webhook.',
  processor:
    'Always create the consuming application Kount webhook processor, expose its actual HTTPS URL to the user, and show it display-only in an existing configuration screen. Do not create a UI solely for this. Keep the route present when the key is unconfigured and reject business events safely until configured.',
  organization:
    'When an application receives webhooks from multiple providers, put each provider’s processor in a separate, clearly named source file or module, such as webhooks/<provider>, following the project’s conventions. Keep provider-specific signature verification and event handling in that module. A shared router can delegate to these modules, and they can reuse common application services. Preserve existing endpoint URLs and registrations when moving code.',
  providerRegistration:
    'Trace the authoritative server-side payment and refund outcomes for each checkout path. When a flow depends on payment-provider webhook delivery, the implementation must include a provisioning path: reuse a verified existing registration, supply deployment automation or an authorized admin operation, or document an actionable operator step as a required deploy prerequisite. Inventory existing routes and registrations before adding one. A displayed URL and a receiver alone leave provisioning open. Where a flow needs no payment-provider webhook, record the source-backed outcome path and its coverage.',
  provisioning: [
    'For each required destination, record the exact deployed public HTTPS URL, provider account/environment, enabled event subscriptions selected from the flow, verification setting name and storage location, setup method, and owner. Inventory Kount portal registration and its public key independently.',
    'For automated registration, scope changes to owned endpoints and the intended account/environment. Verify retries converge without duplicate active endpoints, recover from partial setup, and keep signing secrets in protected server-side storage. Return only non-secret status. A registration action can coexist with a display-only URL.',
    'In local acceptance, verify automated provisioning against the provider double without pre-seeding a working endpoint or signing secret. For an operator step, verify the instructions and record it as pending until executed. Deliver business events through enabled subscriptions and exercise a successful payment without relying on the shopper returning to the site.',
  ],
  deliveryVerification:
    'For deployed evidence, confirm the enabled destination, matching URL and subscriptions, effective verification configuration and an authenticated business delivery. For a screening trigger, correlate it to a real Sandbox evaluation. Use readiness providerDelivery evidence and record Sandbox verification separately from implementation and deployment prerequisites.',
  stripeCheckoutExample: {
    appliesWhen:
      'The Stripe Checkout flow uses webhook events to drive the server-side payment outcome and screening. Derive applicability from the actual checkout flow.',
    instruction:
      'Register or reuse the enabled HTTPS destination in the correct Stripe account and test/live mode. For Checkout Sessions, handle checkout.session.completed and check payment_status. Include checkout.session.async_payment_succeeded when delayed payment methods are enabled. Add failure, cancellation or refund events only when the application uses those transitions. Verify the raw body with Stripe-Signature and the signing secret for that destination.',
    sources: [
      'https://docs.stripe.com/checkout/fulfillment.md?ui=full-page',
      'https://docs.stripe.com/webhooks',
      'https://docs.stripe.com/api/webhook_endpoints/create',
    ],
  },
  diagnostics: {
    default:
      'Summary-only: reason codes, header presence, body byte length/hash where appropriate, normalized public-key fingerprint, environment and redacted correlation. Never emit raw bodies, signatures, PAN, bearer tokens or secrets to ordinary logs or MCP results. Base64 is reversible, not redaction.',
    capture:
      'Exact raw-byte capture is optional, disabled by default and requires explicit client authorization, restricted access, size bounds, short retention with deletion and synthetic redaction/expiration tests. MCP assessment bounds are at most 256 KiB and 24 hours; these are local review limits, not vendor requirements. Do not submit captured bodies to this MCP.',
    fixtures: [
      { scenario: 'default summary-only diagnosis', expected: 'no_raw_capture_needed' },
      { scenario: 'capture without opt-in or access control', expected: 'failed_control' },
      { scenario: 'capture past retention deadline', expected: 'deleted_and_unavailable' },
      { scenario: 'sensitive input injected into diagnostics', expected: 'rejected_without_echo' },
    ],
  },
  recovery: {
    instructions: [
      'Select and document a freshness window and allowed future clock skew. The guide suggests 45 minutes; do not infer a universal delivery retry schedule. Check the receiver clock.',
      'Distinguish timestamp rejection from signature failure. A retry may retain its original timestamp and remain expired after a key correction.',
      'After retries stop, reconcile authoritative current order/reviewer state or obtain a provider-supported fresh delivery. Assign recovery ownership and preserve payment idempotency.',
      'Never remove freshness checks, widen them by default, or replay captured signed bytes as the default fix. Acknowledgment is separate from durable processing and provider-confirmed capture/refund.',
    ],
    fixtures: [
      { scenario: 'age exactly at configured past boundary', expected: 'fresh_if_clock_checked' },
      { scenario: 'one millisecond beyond past boundary', expected: 'expired' },
      { scenario: 'at configured future skew boundary', expected: 'fresh_if_clock_checked' },
      { scenario: 'beyond configured future skew', expected: 'future_timestamp_rejected' },
      {
        scenario: 'key corrected after delivery expired',
        expected: 'reconcile_or_supported_fresh_delivery',
      },
      {
        scenario: 'retry exhaustion with open review',
        expected: 'owned_recovery_no_duplicate_payment_effect',
      },
    ],
  },
  ping: {
    observedEventType: 'Webhook.TestPing',
    provenance: 'Observed OpenShop Sandbox session, November 19; not a universal vendor contract.',
    instructions:
      'If supporting unsigned portal pings, match the exact allowlisted event type and approved shape in an isolated no-op path. Never match by substring. A ping cannot mutate payment, order or fulfillment state, and its 200 proves reachability only.',
    fixtures: [
      { eventType: 'Webhook.TestPing', signed: false, outcome: 'no_op_ping_only' },
      { eventType: 'Order.StatusChange', signed: false, outcome: 'reject_unsigned_business_event' },
      { eventType: 'Order.TestPingInjected', signed: false, outcome: 'reject_not_exact_ping' },
      {
        eventType: 'Order.StatusChange',
        signed: true,
        outcome: 'verify_signature_freshness_and_process',
      },
    ],
  },
  verification:
    'Use the exact configured webhook public key. Verify RSA-PSS/SHA-256, salt 32, over timestamp text plus original body bytes; never use alternate algorithms as acceptance fallback.',
  localTesting:
    'Test ordering, signatures and duplicates locally with synthetic events. A tunnel is optional for a real public HTTPS delivery. Require explicit operator approval before exposure. Forward only POST on the webhook path, verify connectivity and shut down afterward. A ping is not proof of signed delivery.',
  routing:
    'Resolve exactly one trusted store endpoint before choosing the key. Reject unknown or ambiguous routes and mismatched signed events. Match the stored order scope after verification. Test duplicate event IDs across stores.',
  keyFormats: {
    fixture:
      'Use a synthetic 4096-bit RSA public key as single-line bare base64 SPKI and equivalent PEM. Compare canonical fingerprints. Show the bare format in help and test malformed input. The observed portal key size is an example only.',
    provenance:
      'The November 20–23 OpenShop Sandbox transcript reports bare base64 DER SubjectPublicKeyInfo from the portal; this is scoped POC evidence, not a universal portal guarantee.',
    instructions:
      'Accept PEM PUBLIC KEY armor and bare base64 DER SubjectPublicKeyInfo (SPKI). Normalize pasted literal \n escapes and surrounding whitespace locally, strictly decode and import as an RSA verification key. Reject malformed or unsupported key types. Fingerprint normalized SPKI DER bytes with SHA-256 so equivalent encodings match. Never change signature algorithm or signed bytes to accommodate key encoding.',
  },
  troubleshooting: [
    'Separate missing headers, malformed key/signature, freshness rejection, raw-byte mutation and cryptographic mismatch.',
    'Compare locally normalized SPKI SHA-256 key fingerprints for the exact endpoint and environment; check configuration overrides and rotation history before changing cryptographic code.',
    'Wrong key remains a hypothesis until confirmed. Key-discovery response shapes, scope and rotation overlap require vendor evidence.',
  ],
  fixtures: [
    { scenario: 'correct key and original bytes', expected: 'signature_verifies' },
    { scenario: 'wrong key with same modulus size', expected: 'cryptographic_mismatch' },
    { scenario: 'bare_base64_spki', expected: 'key_parses' },
    { scenario: 'pem_armored', expected: 'key_parses' },
    { scenario: 'pem_with_literal_newline_escapes', expected: 'key_parses' },
    { scenario: 'malformed or unsupported public key', expected: 'key_parse_failure' },
    { scenario: 'altered original body bytes', expected: 'signature_rejected' },
    { scenario: 'invalid signature encoding', expected: 'signature_decode_failure' },
  ],
};
