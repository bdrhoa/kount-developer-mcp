# Merchant integration acceptance tests

This executable suite translates selected D012/client-policy requirements into
adapter-driven behavioral checks. It does not call MCP readiness tools. A merchant
adapter must drive the real application and inspect application state plus the
controlled providers' recorded requests and confirmed payment effects.

## Run

```sh
# Exercises the harness against a synthetic model; no network or credentials.
npm run test:acceptance -- --reference
# Runs a trusted, locally implemented merchant adapter.
npm run test:acceptance -- --adapter /absolute/path/merchant-adapter.mjs
# Write a new private JSON report; an existing file is never overwritten.
npm run test:acceptance -- --adapter /absolute/path/merchant-adapter.mjs --output /tmp/new-report.json
```

Exit status is zero only when every scenario passes; adapter, setup, observation,
assertion and cleanup failures fail the run. Output includes a versioned JSON
report, individual scenario outcomes, observed values, and the failing stage/field.
Arbitrary exception text and unknown observation properties are excluded. Only
suite-owned synthetic device identifiers are accepted. Never put real secrets or
customer data in an adapter or its logs. An adapter is executable trusted code;
these checks cannot prevent its own output or side effects.

`mode: reference_only` proves harness execution only. The reference is a small
in-memory model, not a merchant implementation, HTTP server, signature verifier,
payment SDK, retry library, or Sandbox integration. Never use its pass as evidence
that Kount or a checkout works. The runner itself makes no provider calls.

## Implement an adapter

Implement `MerchantAdapter` from `src/acceptance/contract.ts`; export a factory:

```js
export function createAdapter() {
  return new MyMerchantAdapter();
}
```

The runner creates a fresh adapter for each scenario and calls `setup`, scenario
actions, `observe`, and `dispose`. Each setup must reset the application/database,
provider ledgers, token cache and virtual clock. Provisioning failures are labeled
`setup` and never counted as integration passes. A failed factory must clean up
its own partially allocated resources. Dispose must release all owned resources.

- `setup`: configure synthetic provider responses, authorization flow, failure
  injection and settings. `flow: post` means evaluation after authorization but
  before capture. The baseline must already support a working checkout.
- `checkout`: invoke the actual checkout for the specified stable attempt ID.
  Repeating it means redelivery of the same attempt, not another purchase.
- `reviewer`: deliver a signed, correlated reviewer event through the application's
  webhook interface. The optional delivery variant tells the _test driver_ to
  corrupt the signature, expire the timestamp, change correlation, or send a ping.
  Do not pass this variant as a trusted validation result to application code.
  Use the real supported signing format with test keys. No-op/rejected deliveries
  followed by valid delivery with the same ID test deduplication poisoning.
- `executeOperation`: invoke the named client token/data-only/read/update/reversal
  path with the configured permanent provider failure. Observe failure rather
  than a fabricated approval or successful update.
- `restart`: actually replace/restart the merchant process while retaining its
  durable storage. Keeping an in-memory object alive is insufficient in a real adapter.
- `recover`: restore the reporting provider and execute the independently scheduled
  recovery path, without re-running checkout or payment effects.
- `observe`: read externally observable state and controlled-provider ledgers.
  Captures count **confirmed** successful captures; refunds count refund requests
  (including pending/failed requests). `payment: refunded` requires provider
  confirmation. Evaluate attempts and refreshes come from provider request records.
  Device ID/type/token presence come from the actual outgoing order payload.
  `reporting: confirmed` requires provider confirmation, never a webhook HTTP 200.
  Do not synthesize expected values from setup or use MCP readiness declarations.

Inject time at the provider/client clock boundary. `attemptTimesMs` records relative
monotonic request start times. Retry-After is a minimum wait; later retries are
allowed within the deadline. A retry wait longer than the remaining deadline
must stop/defer. Timing scenarios currently model an immediate response with a
Retry-After delay; they do not establish timeout/authentication accounting.

`timeout_after_send` models acceptance followed by response loss with a durable
unknown outcome and no automatic replay during restart/redelivery. The scenario
requires preserving uncertainty and blocking fulfillment while unresolved. It
makes no assertion of server-side idempotency or merchant-ID lookup support.

## Executable coverage

- APPROVE captures and permits fulfillment; pre-authorization DECLINE does not
  charge; post-authorization DECLINE cancels the existing authorization.
- REVIEW captures and blocks fulfillment; approval never captures twice; decline
  refunds; pending/failed refunds never masquerade as confirmed refunds.
- Capture failure blocks fulfillment, including a subsequent reviewer approval.
- Duplicate checkout/reviewer processing across restart does not repeat effects.
- Invalid, stale, unrelated and ping deliveries have no business effects.
- Transient recovery, zero/three retry limits, permanent rejection, attributed
  APPROVE/DECLINE fallback, token refresh, Retry-After and deadline exhaustion.
- Non-evaluation failures cannot become approvals.
- Unknown POST outcome survives restart; pending reporting recovers independently.
- Synthetic device-session mapping; persistent token, partial card, absent identity
  and nonpersistent token mapping (no raw PAN or real tokens).

## Scope and evidence limits

The suite is a versioned acceptance baseline, not exhaustive policy certification.
It does **not yet execute** barrier-controlled concurrency/crash schedules from
`reliability-fixtures.ts`, early/stale refund callbacks, browser DDC collection or
returned device verification, KHASH conformance, full payload schema/mapping
coverage, environment/UI configuration, real cryptographic boundary cases,
backoff jitter distributions, HTTP-date Retry-After, full authentication/deadline
accounting, or deployed scheduler verification. Existing MCP unit/contract tests
remain separate. A pass must not erase these untested requirements.

No merchant adapter or live Sandbox suite ships in this change. Real provider
contract checks require a separately implemented adapter and authorized synthetic
Sandbox setup; deterministic tests and Sandbox observations must be reported
separately. These tests do not enable new MCP network operations or production use.

For experiments, keep the evaluator and provider controls outside the integration
agent's writable workspace; preserve the suite commit, adapter commit, application
commit and run environment with each report. The runner cannot attest that an
adapter is honest. Adapters must poll to a bounded stable state before observing;
the outer experiment host must impose process/container deadlines and cleanup.
