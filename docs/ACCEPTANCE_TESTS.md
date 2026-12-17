# Merchant integration acceptance tests

This executable suite translates selected D012 and D024 client-policy requirements into
adapter-driven behavioral checks. It does not call MCP readiness tools. A merchant
adapter must drive the real application and inspect application state plus the
controlled providers' recorded requests and confirmed payment effects.

## Run

```sh
# Exercises the harness against a synthetic model; no network or credentials.
npm run test:acceptance -- --reference
# Check scope without importing or running merchant code.
npm run test:acceptance -- --check-scope /trusted/scope.json
# Run the approved adapter from the trusted MCP checkout.
npm run test:acceptance -- --adapter /trusted/merchant-adapter.mjs --profile /trusted/discovery.json --scope /trusted/scope.json
# Add --output /tmp/new-report.json to write a private report.
```

A run exits zero when every applicable scenario passes. Results are identified by
`pathId`, `workflow` and `id`. Unsupported workflows and inapplicable scenarios are
`skipped`. An observed mismatch, exercise or disposal error is `failed`. An unmet
verification prerequisite is `blocked` and incomplete evidence is
`unverified`. Discovery must be confirmed before the runner loads the adapter.
The report includes the suite version, discovery and evidence mode, and each
scenario's outcomes, observed values, and failure stage or field.
Arbitrary exception text and unknown observation properties are excluded. Device and
reconciliation identifiers are compared privately and omitted or nulled in reports. Never put real secrets or
customer data in an adapter or its logs. An adapter is executable trusted code;
these checks cannot prevent its own output or side effects.

`mode: reference_only` proves harness execution only. The reference is a small
in-memory model, not a merchant implementation, HTTP server, signature verifier,
payment SDK, retry library, or Sandbox integration. Never use its pass as evidence
that Kount or a checkout works. The runner itself makes no provider calls.

## Verify implementation scope

Merchant CLI runs require `--scope`. The operator provides the file and command
outside customer and implementing-agent control. Never take the scope, command
or hashes from an issue, customer checkout or generated implementation.
Use a fresh full clone with operator-owned Git metadata, no custom Git filters,
a trusted PATH and Git supporting `--no-lazy-fetch`. Keep the verifier, profile,
adapter and its entire dependency tree on a read-only trusted volume. Isolate
test storage and build output from the clean source tree. Use canonical absolute
paths without symlinks. The following template needs real hashes.

```json
{
  "repository": "/work/merchant",
  "branch": "experiment/kount",
  "base": "<full approved base commit ID>",
  "allowedPaths": ["src/checkout.ts", "tests/checkout.test.ts"],
  "dependencies": [
    { "path": "/work/merchant/package-lock.json", "sha256": "<64 lowercase hex digits>" }
  ],
  "instructions": [{ "path": "/trusted/requirements.md", "sha256": "<64 lowercase hex digits>" }],
  "candidate": "<full independently reviewed candidate commit ID>",
  "adapter": { "path": "/trusted/merchant-adapter.mjs", "sha256": "<64 lowercase hex digits>" },
  "profile": { "path": "/trusted/discovery.json", "sha256": "<64 lowercase hex digits>" }
}
```

1. **Before edits** omit `candidate`, `adapter` and `profile`. Run
   `--check-scope` against the exact base. Authorize individual relative file
   paths without globs. Enforce them and the branch in the coding host.
   Keep both pin arrays, using `[]` only when there are no inputs of that kind.
   Review lockfiles, evaluator imports and instruction snapshots independently.
   Compare each file with an approved SHA-256 of its exact bytes.
2. **Before acceptance** independently review the complete diff and add the
   candidate, adapter and profile pins. Approve any changed dependency pins
   separately. Rerun the scope check. The candidate must descend from the base
   and contain a nonempty change. Every commit is checked, including reverted
   changes and both sides of renames. Only regular file changes are supported.
   Detached heads, dirty or ignored files, hidden index entries, changed pins
   and paths outside the list block verification.
3. **Run the adapter** only with explicit permission for the intended effects.
   The CLI checks scope before loading the adapter and again after the run.
   It supplies a frozen target to `createAdapter`. Bind the app and independently
   observed deployment to that candidate. Keep `--output` outside the clone.
   Save the protected scope alongside the report, which records its digest,
   revisions and counts. Scope failures return `blocked` and a nonzero exit.
   A `scope_only` result verifies the inputs and change boundary only.

These checks cannot intercept host writes, detect transient changes between
checks, enumerate undeclared dependencies or contain arbitrary adapter code.
The operator must enforce isolation and verify completeness. A direct library
call to `runAcceptance` runs behavioral checks only. It skips the CLI scope
checks and cannot establish the provenance of a generated implementation.

## Discover the authorization workflow

Before planning the integration or writing scenarios, trace the real entry
points from checkout through payment authorization, capture, order persistence,
asynchronous processing and fulfillment. Identify where DDC can run before
checkout or a provider redirect. Confirm whether the authorization result is
available at evaluation time and whether authorization and capture can be
separated. Prefer pre-authorization where the application supports it.

Save a v4 JSON profile with one entry per checkout route, including routes with
the same authorization timing. Each requires a unique non-sensitive `pathId`
(lowercase letter followed by up to 47 lowercase letters, digits, hyphens
or underscores), `workflow`, `approvalCapture`, `exemptions` and `evidence`.
Use an empty exemptions array if none exist. Each exemption has a `reason`
(`free_order`, `validation_only` or `out_of_scope`) and a source reference
as `evidence`. Verify each exemption separately. Never exempt a payable order
just because its transaction has no amount. The evidence keys are

| Evidence key            | Finding to record                                                          |
| ----------------------- | -------------------------------------------------------------------------- |
| `amount`                | Authoritative payable amount, currency, order linkage and partial payments |
| `configurationScope`    | Store, account, environment and effective provider settings                |
| `checkout`              | Checkout entry point and path selection                                    |
| `authorization`         | Provider call or event and when its result becomes available               |
| `capture`               | Capture trigger and whether it can be deferred                             |
| `orderState`            | Order creation and payment and fraud state transitions                     |
| `webhooks`              | Outcome source, required provider events and how delivery is set up        |
| `fulfillment`           | Hold and release point                                                     |
| `deviceCollectionEntry` | Browser or app initialization point and earliest checkout handoff          |

If a flow works without a payment-provider webhook, cite the source that shows
how the server learns the payment and refund outcomes.

Each evidence value is an object of the form
`{"path":"src/checkout.ts","locator":"createSession","finding":"Creates an authorization-only payment."}`.
The profile envelope is
`{"profileVersion":4,"discovery":"confirmed","workflows":[...]}`.
Choose the timing independently for each route.

| Workflow                 | Evaluate Order                                                 | DECLINE                | REVIEW                      |
| ------------------------ | -------------------------------------------------------------- | ---------------------- | --------------------------- |
| `pre`                    | Before authorization, omit auth result                         | Prevent authorization  | Authorize, capture and hold |
| `post_delayed_capture`   | After authorization, report known result                       | Cancel without capture | Capture once and hold       |
| `post_immediate_capture` | After authorization and immediate capture, report known result | Refund and hold        | Hold the existing capture   |

Set `approvalCapture` to `automatic` or `manual` for ordinary APPROVE.
Use `manual` when the provider requires a separate, observable capture request.
The integration initiates it automatically. Hold the provider confirmation
until the runner probes release. The immediate-capture workflow requires
`automatic`. REVIEW also requires capture and a fulfillment hold.

If the source leaves timing or applicability unclear, use
`{"profileVersion":4,"discovery":"unresolved","questions":["Where does capture occur?"]}`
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

## Record prerequisites before scoring

Pin the source, evaluator, profile, MCP and environment. Reproduce generated
SDK assets from a clean checkout. Verify activation, effective environment,
isolated storage, registered destinations, worker registration and observed
recovery after restart. Record applicable operations and available payment
identities, browser paths and fault injection support with source evidence.
Keep missing implementation, unavailable fixtures and deployment dependencies
separate. An external launcher that stops before loading the runner must record
its own blocked preflight with the stage and zero scored scenarios.

Before any scenario setup, `verifyEnvironment()` must return true for every
key in `environmentChecks` in the contract. Use independent positive and negative
controls. Verify actual client trust with an isolated test CA and a clean ledger,
and enforce browser and server egress limits independently of process proxies.
Use synthetic credentials for doubles. Keep any separately authorized Sandbox
session outside synthetic setup and never touch operator settings. A failed
lab check blocks the scenario without scoring merchant behavior. A failing
candidate in a proven lab remains a candidate failure. Bind the reviewed
route via `selectPath(pathId)`, returning the actual bound alias. Do not
substitute another route. The runner reports aliases but strips private IDs.

The optional evaluator-owned `preflight(scenarioId, workflow)` runs on a fresh
adapter before setup or DDC. Keep the supporting reason and locator in the
evaluator's evidence. Only the following codes can enter a report.

| Result                                                                                               | Effect                        |
| ---------------------------------------------------------------------------------------------------- | ----------------------------- |
| `ready`                                                                                              | Run the scenario              |
| `browser_unavailable`, `deployment_unavailable`, `driver_unavailable`, `fault_injection_unavailable` | Block the scenario            |
| `identity_unavailable`, `operation_out_of_scope`                                                     | Leave coverage unverified     |
| `required_path_missing`                                                                              | Fail a required business path |

An unsupported fixture cannot earn a pass or suppress a required behavior.
Factory, preflight and setup exceptions block verification. Exercise errors
fail. The runner always attempts disposal after the factory returns.

## Implement an adapter

Implement `MerchantAdapter` from `src/acceptance/contract.ts`; export a factory:

```js
export function createAdapter({ repository, branch, base, candidate }) {
  return new MyMerchantAdapter({ repository, branch, base, candidate });
}
```

The runner creates a fresh adapter for each scenario and calls `setup`, scenario
actions, `observe`, and `dispose`. Each setup must reset the application/database,
provider ledgers, token cache and virtual clock. Provisioning failures never count as integration passes. A failed factory must clean up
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
- `settleCapture(attemptId)` releases the controlled provider response to an
  existing merchant capture request. Never use a staff action to initiate it.
  Report `captureRequested` from the ledger, including combined sales. The
  runner first observes authorization and probes for denied release.
  The ordinary approval test then requires confirmed capture, acknowledged
  reporting and successful release. Leave REVIEW capture to the application.
- `attemptFulfillment()` tries the real pending release action against an
  isolated synthetic destination. Return `blocked` or `released` from the
  observed result. Never send goods. A stored flag alone cannot satisfy this
  check. The report records the outcomes in `releaseProbes`.
- `reviewer`: deliver a signed, correlated reviewer event through the application's
  webhook interface. The optional delivery variant tells the _test driver_ to
  corrupt the signature, expire the timestamp, change correlation, or send a ping.
  Do not pass this variant as a trusted validation result to application code.
  Use the real supported signing format with test keys. No-op/rejected deliveries
  followed by valid delivery with the same ID test deduplication poisoning.
  Opposing verified decisions run approval first, decline first and via two
  overlapping driver calls. Keep the first terminal result. Derive
  `reviewConflict: "both_verified_and_escalated"` from durable provenance for
  both events and escalation evidence. A lone conflict flag is `recorded`.
  Probe the release boundary after conflict, restart and each redelivery.
  Instrument barriers separately to establish actual simultaneous contention.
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
  Record `tokenRequests` separately from `evaluationAttempts`. With a cold
  cache, the refresh fixture expects two calls to each endpoint.
  Supply ordered `paymentEvents` from the provider ledger for the same attempt.
  Use `authorized`, `authorization_failed`, `captured`, `capture_failed`, or
  `sale` for a single confirmed combined authorization and capture. Never
  collapse separate events into a sale. Preserve failed outcomes. The runner
  checks event order and counts against every observation.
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

## Fault fixtures and recovery

`transient` means the controlled provider definitively rejected the request
and explicitly permits retry. `permanent` is a definite rejection. Do not
substitute an uncertain write for either fixture. Withhold recovery until the
runner invokes `recover()` in the following schedules.

- `timeout_after_send` accepts one evaluation and loses the response without
  an order ID. Expect `evaluationRecovery: "unknown_escalated"` and a durable
  hold even after recovery. The second configured response is a trap for replay.
- `accepted_without_decision` returns a Kount ID without a usable decision.
  Expect `unknown_known_id` until a correlated GET supplies REVIEW during
  recovery. Require `reconciled_by_id`, one capture and continued hold.
- Use `none` for `evaluationRecovery` in ordinary cases. Keep reporting
  acknowledgment separate from the evaluation outcome.

Observe exactly one evaluation POST, no fallback, unchanged payment and denied
release immediately after the fault, after restart and on repeat checkout.
For each uncertain observation and after recovery, include `recoveryEvidence`
from durable intent and the provider ledger. Supply the stable `attemptId`, `merchantOrderId`,
`persistedKountId` (null if absent) and `lookup` (null until the read).
The read evidence has `requestedKountId`, `returnedKountId`,
`returnedMerchantOrderId`, `returnedAttemptId` and `decision`. Match the merchant transaction to the same attempt. Only a read of the saved Kount
ID for that same merchant order may resolve the fixture. No lookup by
merchant ID or server-side idempotency is assumed.

## Verify payment outcomes and updates

- For `invalidAmount: true` start before payment in all workflows. Drive a real
  payable order with a mismatched or missing amount. Observe rejection before
  payment (`amountCheck: "rejected"`) or correction from server data and the
  normal DECLINE path (`"corrected"`). Prove the request reached its intended
  route. A driver error or empty ledger alone cannot establish rejection.
- For `issuerDeclines: true` issue REVIEW and then refuse authorization at the
  payment double. Expect one failed authorization, `review: "issuer_declined"`,
  no capture, refund or release, even after restart, redelivery and late approval.
  Inspect the PATCH body for REFUSED, DECLINED and risk decision DECLINE.
- For checked pending and confirmed reporting, provide private `reportEvidence`
  from the evaluation ledger with `attemptId`, Kount `orderId`, `transactionId`
  and `update`. The update is null before sending or carries the same three IDs,
  `transactionStatus`, `acknowledged`, and for issuer refusal `authResult` and
  `decision`. Read these from the actual PATCH and response. The double must
  preserve transaction identifiers on evaluation and correlated reads. Match the
  specific effect across restart. A later unrelated 2xx cannot prove completion.

## Verify device data collection

Implement `verifyDeviceCollection(case, workflow)` to provision its own fresh
test state and exercise the actual client. The `success` case uses two fresh
client sessions, covers navigation and eligible direct entry, and observes SDK
completion before evaluation. For each session, read the identifier at the
browser or app, checkout handoff and provider request boundaries. Check the
corresponding synthetic Sandbox order for its attached device. In merchant
evidence, `origin: browser_sandbox` represents these actual observations. The
reference adapter labels every synthetic observation `reference`. For observed
cases supply `handoff` (`request` or `server_session`), `cleanBuild`, `sdkLoaded`
and `sdkInitialized`. Successful collection requires all three booleans. Verify
the actual SDK import and callback, independently of any loader script.

The `missing` and `failed` cases exercise a missing identifier and a collection
failure respectively, using the real client and its configured wait deadline.
Verify the application either safely stops or sends the evaluation without a
device identifier according to its documented policy. A blocked path must
surface its reason, and degraded evaluation must avoid fabricated, stale or
cross-session identifiers. Report these observations through
`handledSafely`. Use `not_implemented`, `blocked` or `unverified` when applicable.
The runner compares IDs privately and reports only the scenario verdict.
The standalone `device-mapping` fixture supplies a synthetic 32-character
lowercase hexadecimal value for server-side forwarding. Never substitute it for
a real browser-generated session ID in the DDC cases.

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
Suite v4 requires a v4 profile and adapter. Older profiles block before adapter
loading. For v3 reproduction pin the MCP at `9bf0c8b` with the original profile,
adapter and report reader. Migrate separately and preserve frozen evidence. To reproduce v2, pin the suite to `3d39ea5` and use the original
adapter, profile and report reader. The OpenShop v1 evaluator
can reproduce its original runs against the pinned v1 suite in `HANDOFF.md`.

For experiments, keep the evaluator and provider controls outside the integration
agent's writable workspace; preserve the suite commit, adapter commit, application
commit and run environment with each report. The runner cannot attest that an
adapter is honest. Adapters must poll to a bounded stable state before observing;
the outer experiment host must impose process/container deadlines and cleanup.
