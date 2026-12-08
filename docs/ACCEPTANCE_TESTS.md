# Merchant integration acceptance tests

This executable suite translates selected D012/client-policy requirements into
adapter-driven behavioral checks. It does not call MCP readiness tools. A merchant
adapter must drive the real application and inspect application state plus the
controlled providers' recorded requests and confirmed payment effects.

## Run

```sh
# Exercises the harness against a synthetic model; no network or credentials.
npm run test:acceptance -- --reference
# Runs a trusted, local adapter using the source-based discovery profile.
npm run test:acceptance -- --adapter /absolute/path/merchant-adapter.mjs --profile /absolute/path/discovery.json
# Add --output /tmp/new-report.json to write a private report.
```

A run exits zero when every applicable scenario passes. Results are identified by
`workflow` and `id`. Unsupported workflows and inapplicable scenarios are
`skipped`. An observed mismatch or adapter error is `failed`. An unmet
verification prerequisite is `blocked` and incomplete evidence is
`unverified`. Discovery must be confirmed before the runner loads the adapter.
The report includes the suite version, discovery and evidence mode, and each
scenario's outcomes, observed values, and failure stage or field.
Arbitrary exception text and unknown observation properties are excluded. Only
suite-owned synthetic device identifiers are accepted. Never put real secrets or
customer data in an adapter or its logs. An adapter is executable trusted code;
these checks cannot prevent its own output or side effects.

`mode: reference_only` proves harness execution only. The reference is a small
in-memory model, not a merchant implementation, HTTP server, signature verifier,
payment SDK, retry library, or Sandbox integration. Never use its pass as evidence
that Kount or a checkout works. The runner itself makes no provider calls.

## Discover the authorization workflow

Before planning the integration or writing scenarios, trace the real entry
points from checkout through payment authorization, capture, order persistence,
asynchronous processing and fulfillment. Identify where DDC can run before
checkout or a provider redirect. Confirm whether the authorization result is
available at evaluation time and whether authorization and capture can be
separated. Prefer pre-authorization where the application supports it.

Save the reviewed findings in a v2 JSON profile. Each supported workflow entry
has a `workflow` and an `evidence` object with these keys:

| Evidence key            | Finding to record                                                   |
| ----------------------- | ------------------------------------------------------------------- |
| `checkout`              | Checkout entry point and path selection                             |
| `authorization`         | Provider call or event and when its result becomes available        |
| `capture`               | Capture trigger and whether it can be deferred                      |
| `orderState`            | Order creation and payment and fraud state transitions              |
| `webhooks`              | Outcome source, required provider events and how delivery is set up |
| `fulfillment`           | Hold and release point                                              |
| `deviceCollectionEntry` | Browser or app initialization point and earliest checkout handoff   |

If a flow works without a payment-provider webhook, cite the source that shows
how the server learns the payment and refund outcomes.

Each evidence value is an object of the form
`{"path":"src/checkout.ts","locator":"createSession","finding":"Creates an authorization-only payment."}`.
The profile envelope is
`{"profileVersion":2,"discovery":"confirmed","workflows":[...]}`.
Use one entry for each supported workflow type:

| Workflow                 | Evaluate Order                                                 | DECLINE                | REVIEW                      |
| ------------------------ | -------------------------------------------------------------- | ---------------------- | --------------------------- |
| `pre`                    | Before authorization, omit auth result                         | Prevent authorization  | Authorize, capture and hold |
| `post_delayed_capture`   | After authorization, report known result                       | Cancel without capture | Capture once and hold       |
| `post_immediate_capture` | After authorization and immediate capture, report known result | Refund and hold        | Hold the existing capture   |

If the source leaves timing or applicability unclear, use
`{"profileVersion":2,"discovery":"unresolved","questions":["Where does capture occur?"]}`
and resolve the open questions before running acceptance. The runner validates
the shape and completeness of the profile. The evaluator author must verify the
findings against the pinned application source.

## Check payment-provider provisioning

When a discovered flow depends on a payment-provider webhook, have the merchant
evaluator check how the deployed endpoint becomes enabled before running checkout
scenarios. Reuse the existing destination, exercise deployment or admin automation
from a fresh environment with no endpoint or signing secret, or verify an actionable
operator runbook and report setup as pending. If no setup path exists, report a
provisioning failure. Verify the destination URL, account and environment,
subscriptions and verification configuration. Configure the double to deliver
only through the enabled subscriptions and drive a normal checkout without a
browser return. Direct signed deliveries can still exercise handler behavior.
Report deployed registration and live Sandbox business delivery with their own evidence.

This preflight belongs in the merchant evaluator. The shared `MerchantAdapter`
contract continues to cover portable behavior across payment workflows.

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

- `setup`: configure synthetic provider responses, failure injection and
  settings for the selected `workflow`. `flow` is the coarse `pre` or `post`
  label. For post checkout cases, create the authorized (or already captured)
  state and defer screening triggers until `checkout`. For operation cases,
  provision any necessary order context and reset the observation ledgers after
  provisioning. Exercise the application's existing configuration channel for
  retry, fallback and total deadline settings.
- `checkout`: invoke the actual checkout for the specified stable attempt ID.
  Repeating it means redelivery of the same attempt, not another purchase.
- `reviewer`: deliver a signed, correlated reviewer event through the application's
  webhook interface. The optional delivery variant tells the _test driver_ to
  corrupt the signature, expire the timestamp, change correlation, or send a ping.
  Do not pass this variant as a trusted validation result to application code.
  Use the real supported signing format with test keys. No-op/rejected deliveries
  followed by valid delivery with the same ID test deduplication poisoning.
- `executeOperation(operation, { attemptId })`: resolve the fixture's order
  from the attempt when the operation requires one. Invoke the actual token,
  data-only, read, update or reversal path with the configured permanent
  provider failure. Count the attempted operation at the provider boundary.
- `restart`: actually replace/restart the merchant process while retaining its
  durable storage. Keeping an in-memory object alive is insufficient in a real adapter.
- `recover`: restore the reporting provider and execute the independently scheduled
  recovery path, without re-running checkout or payment effects.
- `observe`: read externally observable state and controlled-provider ledgers.
  Captures count **confirmed** successful captures; refunds count refund requests
  (including pending/failed requests). `payment: refunded` requires provider
  confirmation. Evaluate attempts and refreshes come from provider request records.
  For each evaluation request, record the provider's payment state and count
  authorization attempts at the time of the request, including failed ones.
  Classify the authorization outcome in the actual evaluation payload. Device ID, payment
  type and token presence come from the outgoing evaluation payload.
  `paymentType: null` represents absence of that payload. Explicit payload
  `payment.type: NONE` has its own value.
  `reporting: confirmed` requires provider acknowledgment of the relevant payment
  update for the scenario order. An HTTP 200 from the application's webhook
  handler is insufficient.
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

## Verify device data collection

Implement `verifyDeviceCollection(case, workflow)` to provision its own fresh
test state and exercise the actual client. The `success` case uses two fresh
client sessions, covers navigation and eligible direct entry, and observes SDK
completion before evaluation. For each session, read the identifier at the
browser or app, checkout handoff and provider request boundaries. Check the
corresponding synthetic Sandbox order for its attached device. In merchant
evidence, `origin: browser_sandbox` represents these actual observations. The
reference adapter labels every synthetic observation `reference`.

The `missing` and `failed` cases exercise a missing identifier and a collection
failure respectively, using the real client and its configured wait deadline.
Verify the application either safely stops or sends the evaluation without a
device identifier according to its documented policy. A blocked path must
surface its reason, and degraded evaluation must avoid fabricated, stale or
cross-session identifiers. Report these observations through
`handledSafely`. Use `not_implemented`, `blocked` or `unverified` when applicable.
The runner compares IDs privately and reports only the scenario verdict.
The standalone `device-mapping` synthetic fixture checks server-side forwarding.

## Executable coverage

- APPROVE captures and permits fulfillment. DECLINE prevents authorization,
  cancels an existing authorization or refunds an existing capture according to
  the selected workflow.
- REVIEW captures and blocks fulfillment; approval never captures twice; decline
  refunds; pending/failed refunds never masquerade as confirmed refunds.
- Capture failure blocks fulfillment, including a subsequent reviewer approval.
- Duplicate checkout/reviewer processing across restart does not repeat effects.
- Invalid, stale, unrelated and ping deliveries have no business effects.
- Transient recovery, zero/three retry limits, permanent rejection, attributed
  APPROVE/DECLINE fallback, token refresh, Retry-After and deadline exhaustion.
- Non-evaluation failures cannot become approvals.
- Unknown POST outcome survives restart; pending reporting recovers independently.
- Device SDK completion, session freshness, correlation and Sandbox attachment
  with a browser-capable adapter. Synthetic device-session mapping and
  persistent token, partial card, absent identity and nonpersistent token checks.

## Scope and evidence limits

The suite is a versioned acceptance baseline, not exhaustive policy certification.
It does **not yet execute** barrier-controlled concurrency/crash schedules from
`reliability-fixtures.ts`, early/stale refund callbacks, separate issuer refusal
and capture failure before immediate-capture evaluation, KHASH conformance, full
payload schema/mapping
coverage, environment/UI configuration, real cryptographic boundary cases,
backoff jitter distributions, HTTP-date Retry-After, full authentication/deadline
accounting, or deployed scheduler verification. Existing MCP unit/contract tests
remain separate. A pass must not erase these untested requirements.

The runner ships with the synthetic reference adapter. Browser and live Sandbox
checks require a merchant adapter and an authorized, synthetic Sandbox setup.
Through the CLI, v2 expects a discovery profile and v2 evidence fields. A v1
adapter or report consumer needs an explicit migration. The OpenShop v1 evaluator
can reproduce its original runs against the pinned v1 suite in `HANDOFF.md`.

For experiments, keep the evaluator and provider controls outside the integration
agent's writable workspace; preserve the suite commit, adapter commit, application
commit and run environment with each report. The runner cannot attest that an
adapter is honest. Adapters must poll to a bounded stable state before observing;
the outer experiment host must impose process/container deadlines and cleanup.
