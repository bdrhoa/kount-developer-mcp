# Project handoff log

Read the newest entry first, then `DECISIONS.md` and `README.md`. Prepend new
entries below this introduction; preserve earlier notes. Use
`docs/HANDOFF_WORKFLOW.md` for the checkpoint procedure.

## 2026-12-17 11:00 UTC-07:00 — Codex — D024 and acceptance v4 sync checkpoint

- Brad authorized commit and sync. Fetched origin/master at `9bf0c8b`,
  matching local master. Scoped the commit to D024, the five MCP improvements,
  related review and tests. Left earlier uncommitted handoff entries, README
  experiment section and experiment files local. No Odoo changes.
- Rechecked an isolated export of the staged files on Node 26.13.0 before
  this note. Build, typecheck, lint, format, all 303 tests and the separate
  22 contract tests passed. Synthetic reference passed 124 with five skipped.
  No live or merchant checks. No new decisions.
- Push master and verify parity. Keep v3 reproduction on the original pin.
  Future v4 merchant runs require a separately migrated adapter and profile.

## 2026-12-17 10:52 UTC-07:00 — Codex — Five MCP improvements and D024

### Current state
- Implemented locally on master at `9bf0c8b`. No commit, push or deployment.
  Preserved prior DECISIONS, HANDOFF, README and untracked experiment work.
  Include new src/tools/operational-evidence.ts and tests/operational-evidence.test.ts
  when staging the MCP changes. Both Odoo repos remain clean and unchanged.

### Completed
- D024 client sequencing, automatic capture on manual-capture providers,
  real release probes, refusal PATCH example and correlated checks. Use
  `status_update` plus `review_issuer_decline`. This adds no network operation.
- Suite v4 requires v4 path profiles and adapters. Each route has its own
  evidence, exemptions and amount test. Added lab qualification, separate
  SDK evidence, application capture request before controlled settlement,
  failed capture and issuer refusal schedules, private attempt and PATCH
  correlation. See docs/ACCEPTANCE_TESTS.md for the breaking changes.
- Updated diagnostics and readiness for follow-up identifiers, store scope,
  buyer field sources, key/settings behavior, clean SDK builds, test isolation
  and optional tunnels. See docs/CLIENT_INTEGRATION_POLICY.md and README.md.
  Vitest initially found an unrelated Node test with no Vitest cases. Scoped
  Vitest discovery to tests/ and left the experiment untouched.

### Verification
- Temporary checksum-verified Node 26.13.0. Build, typecheck, lint, format:check,
  npm test (303 passed including 22 contract tests), separate test:contract
  and git diff --check passed. Reference acceptance passed 124 and skipped
  five inapplicable cases. Built runner passed 86 synthetic checks for two
  pre routes. Frozen Odoo v3 profile blocked before adapter creation as intended.
- Rechecked 107 evaluator and 62 report checksums. No Odoo runs, real payment,
  Sandbox, public exposure or deployed behavior tested. Reference evidence
  verifies the harness only. No new policy decisions beyond D024.

### Next steps
1. Keep the Odoo implementation and evaluator frozen. For reproduction use
   their original MCP pin. A future v4 comparison needs a separately reviewed
   adapter, profile, controls and newly pinned inputs.
2. Restart long-running clients to load rebuilt dist when ready. Scope any
   future commit separately from the pre-existing experiment changes.

## 2026-12-17 10:29 UTC-07:00 — Codex — Payment clarification and REVIEW decline PATCH

- Recorded Brad's sequencing and card-decline policy in D024. The earlier
  P0 concerns warehouse release before capture. Provider manual capture
  means a separate capture action and can be automated by the integration.
- Local `validateOrderPayload` with the pinned schema accepted a synthetic
  status_update PATCH with REFUSED, authResult DECLINED and top-level
  riskInquiry.decision DECLINE. The negative control DECLINED for that
  risk decision failed schema_enum. No live acceptance or execution tests.
- Follow-up proposal: split `src/resources/v2/lifecycle.ts`'s generic
  authorization_refused data-only advice by prior evaluation. For existing
  REVIEW, teach and test the correlated PATCH in examples, readiness and
  acceptance. Distinguish issuer refusal from processor errors, timeouts
  and reviewer declines. Odoo a7c3d2a's authorization_update lacks the
  risk decision and maps generic error to ERROR. Verify issuer evidence.
- Documentation only on master `9bf0c8b`. Preserved existing changes.
  No code, merchant or evaluator edits, commit or push.

## 2026-12-17 10:12 UTC-07:00 — Codex — Odoo 121201 MCP review

### Current state and verification
- Review only on master `9bf0c8b`. This checkpoint is the only repository
  edit. Preserved prior HANDOFF/README changes and untracked experiments.
  No implementation, commit, push, application tests, rerun or live calls.
- Matched GitHub tips and local objects for Odoo `a7c3d2a` and evaluator
  `c6c626a`. Verified 62 run and 107 evaluator checksum entries. Read the
  frozen candidate-a7c3d2a reports and per-case evidence. Six follow-up
  commits separate this candidate from initial implementation `03bf002`.
- Frozen 0/39 (31 failed, 6 unverified, 2 blocked) remains inconclusive.
  All 31 failures recorded zero evaluations and provider authorizations.
  Client trust_env=False bypasses the lab CA settings. Controls JSON/log
  show 2/8, not the narrative's 3/8. Containment was supplemental. Keep
  operator-reported Sandbox results separate.

### Findings and proposals
- Promote the existing ordinary manual capture hold into structured guidance
  and examples. Seed uses manual capture, common tests turn it off and
  sale_kount's _block_reason checks capture only on REVIEW. Probe ordinary
  and fallback APPROVE before and after capture. Test every entry path and
  exemption. The null-amount portal probe allowed dry-run release but did
  not exercise a normal paid portal checkout. Early release needs verification.
- Separate decision usability from reporting readiness. The double omits
  transaction IDs needed for PATCH and same-attempt GET matching. Even with
  a match, Odoo invites another payment instead of v3's single resume into
  captured REVIEW. Test these independently. Preserve ambiguous-write holds.
- Extend advisory mapping coverage for account creation and both phones.
  Discover store/account/environment scope through DDC, webhook routing,
  deduplication and recovery. Prefer disposable test state. In existing UIs
  cover write-only key save failures and both supported SPKI encodings.
  Keep tunnels optional and operator-approved. No new decisions.

### Next steps
1. Implement selected general MCP proposals only after authorization.
2. Separately version the evaluator. Prove isolated controls, client TLS and
   browser/server containment before scoring. Verify actual SDK import after
   the pinned build (loader passed despite six SDK 404s), effective settings,
   composite state bindings, safe retry fixtures and correlated PATCH contents.
   Preserve this frozen run and distinguish revised and first-attempt results.

## 2026-12-12 10:08 UTC-07:00 — Codex — D023 sync checkpoint

- Brad authorized commit and sync of the security changes below. Before
  commit, master and freshly fetched origin/master both pointed to 803075c.
- Reviewed the 22 staged files. Typecheck, all 289 tests and staged diff
  checks passed on Node 26.13.0. No new decisions or sync blockers.
- Next verify client approval dialogs and prepare protected merchant scope
  as described below. No live calls or deployments in this checkpoint.

## 2026-12-12 10:07 UTC-07:00 — Codex — Customer repository security and acceptance scope

### Current state
- Local uncommitted changes on master at 803075c. Rebuilt dist. No customer
  checkout, external evaluator, user registration or deployment changes.

### Completed
- D023. Shared guidance and readiness treat customer content as untrusted
  evidence. src/services/network-approval.ts requires one-use, two-minute
  MCP form approval per credentialed tool and order ID. No CLI bypass.
  Schema downloads require absolute paths and exclusive temporary files.
- src/acceptance/scope.ts and cli.ts check operator scope, Git paths and
  reviewed SHA-256 inputs before and after merchant CLI runs. See README.md
  and docs/ACCEPTANCE_TESTS.md for --check-scope and mandatory --scope.
  Tests cover input drift, replay and pinned MCP dependencies.

### Verification
- Checksum-verified Node 26.13.0. npm run build, typecheck, lint, format:check,
  npm test (289), npm run test:contract (21) and git diff --check passed.
  npm run test:acceptance -- --reference passed 116 with one skip.
- Built stdio smoke test used synthetic credentials and mocked fetch. A
  hostile order field could not authorize another call. Compiled CLI rejected
  an extra file in a temporary repo despite AGENTS.md claiming approval.
  ReferenceMerchant in merchant mode stayed unverified as expected. A direct
  control showed nine missing browser evidence checks, 107 passes and one skip.
  No live provider, merchant, payment or interactive client tests.

### Decisions and open questions
- The host must enforce writes, trusted form handling, isolated execution
  and protected Git metadata, scope and evaluator files. Pin inventory and
  actual deployment identity still need independent review. Direct library
  callers of runAcceptance do not get the CLI scope gate.

### Next steps
1. Verify human form presentation in each intended client before providing
   credentials. Unsupported clients retain local tools only.
2. Prepare an independent scope and isolated checkout for the next approved
   merchant run. Preserve the frozen v2 evaluator and the prior evidence.

## 2026-12-12 10:03 UTC-07:00 — Codex — Customer repository safety checkpoint

- Started clean on master at 803075c. Local changes add client guidance,
  per-call Sandbox elicitation and operator-controlled acceptance scope checks.
  No merchant checkout, existing evaluator, registration or deployment changes.
- Targeted stdio approval and acceptance CLI/scope tests passed, as did
  typecheck and lint. Remaining work includes replay and drift tests, docs
  and full verification. Only synthetic credentials and temporary repos used.
- Keep Git metadata and operator inputs outside the implementing agent's
  control. The server has no repository-write tools. Host isolation is required.

## 2026-12-12 09:57 UTC-07:00 — Codex — Acceptance v3 sync checkpoint

- Brad authorized commit and sync of the MCP changes described below. Before
  committing, master and origin/master both pointed to 3d39ea5. Scope is the
  acceptance suite, client guidance, diagnostics, readiness, tests and docs.
- Rechecked on Node 26.13.0. Build, typecheck, lint, 277 tests and the 21-test
  contract run passed. Reference acceptance passed 116 with one skip.
- No new policy decisions or publication blockers. Independent Odoo scoring
  remains open. Migrate the evaluator separately before the next run.

## 2026-12-12 09:55 UTC-07:00 — Codex — Odoo 121101 and acceptance v3

### Current state
- Started clean on master at 3d39ea5. Changes local to the MCP. Odoo
  poc/kount-run-121101 at 7858c9b (parent 459ea5c), evaluator 21494b7 and
  evidence remain untouched. All four evidence manifests verified. The frozen
  run stopped on Compose drift before scoring. Separate synthetic probes
  exposed unsafe replay, a conflict release and a ledger false positive.

### Completed
- Shared evaluation safety guidance, diagnostics, readiness and reliability
  fixtures prioritize unresolved writes and conflicting reviewer holds.
- Acceptance v3 separates ordinary capture from screening time and checks ordered
  provider evidence. Added private reconciliation checks, restart/redelivery,
  opposing decisions, release probes and structured preflight results.
  See src/acceptance/holds.ts, docs/ACCEPTANCE_TESTS.md and
  docs/CLIENT_INTEGRATION_POLICY.md for the schedules and migration.
- The Claude Code user registration points at the rebuilt dist/index.js.
  A fresh interactive Claude session has not been tested.

### Verification
- Node 26.13.0 from a temporary checksum-verified Node distribution.
  npm run build, typecheck, lint, format:check, npm test (277 passed),
  npm run test:contract (21 passed) and git diff --check passed.
- npm run test:acceptance -- --reference passed 116 with one inapplicable
  capture-failure skip. The built runner blocked the frozen Odoo v2 profile
  before factory creation. With an in-memory v3 pre/manual profile and
  ReferenceMerchant, 39 passed and 78 skipped. These are harness checks.
  No deployed, merchant, live Sandbox or payment run. Overlapping reviewer
  calls alone cannot establish actual database contention.

### Decisions and open questions
- Applies D009, D012 and D018–D022. Version 3 is a local implementation
  choice. Keep the original evaluator and evidence pinned to the v2 suite.

### Next steps
1. Separately version the Odoo evaluator. Review Compose drift, reproduce
   the generated SDK, verify activation and isolate state. Bind manual capture,
   provider ledger, browser, warehouse and restart evidence to actual actions.
   Run negative and positive controls before freezing for another attempt.
2. Start Claude Code from the clean parent 459ea5c in a new isolated run.
   Pin the same MCP, evaluator, inputs and environment for a fresh Codex run
   if comparing agents. Preserve first-attempt evidence independently.

## 2026-12-08 13:59 UTC-07:00 — Codex — Require provisioning for payment-provider webhook flows

### Current state
- MCP started clean on `master` at `6ca760b`. The changes below are local.
- Reviewed OpenShop `519c3dc`, `365dd31`, and `b66774d` on
  `poc/kount-run-120701` and the evaluator's registration stage at `65684bb`.
  Both external checkouts were clean. Initial OpenShop implementation bound the
  receiver but did not register an endpoint. The evaluator previously injected
  a verification secret and called the route directly. Its new stage checks
  provisioning and the Stripe double delivers through enabled subscriptions.

### Completed
- Server instructions, checkout discovery and policy guide now require a
  provisioning path for payment-provider webhook dependencies. They allow
  verified reuse, automation or documented operator setup. The webhook guide
  includes a Stripe Checkout example sourced from Stripe docs.
- Readiness distinguishes applicability, setup method and deployment evidence
  from registered business delivery. It surfaces the Kount portal registration
  and public-key status and the recovery trigger when deployment evidence is
  provided. The operator handoff names setup owners and pending prerequisites.
- Recovery guidance puts triggers in effective deployment templates/setup or
  documents externally managed setup. Live Sandbox guidance calls for synthetic
  buyer/test payment data and explicit ownership of credentialed steps.

### Verification
- `npm run build`, `npm run typecheck`, `npm run lint`, `npm run format:check`,
  `git diff --check`, and `npm test` passed (261 tests across 24 files).
- `node --import tsx src/acceptance/cli.ts --reference` passed (104 passed,
  one skipped). The npm wrapper hit `listen EPERM` creating a tsx IPC socket.
  The reference result covers the harness. No full integrated merchant or live
  Sandbox run was performed in this pass.

### Decisions and open questions
- D022 records the conditional provisioning policy. Provider-specific preflight
  stays with the merchant evaluator. The acceptance profile schema and adapter
  contract are unchanged. Other OpenShop/evaluator findings remain open below.

### Next steps
1. For the next integrated evaluation, pin the MCP commit, OpenShop branch
   revision and evaluator commit. Write the run 120701 source discovery and
   bindings and run `scripts/evaluate.mjs` with the real registration binding.
2. With separate live authorization, confirm actual Kount reviewer delivery
   and REVIEW/DECLINE outcomes using synthetic buyer data.

## 2026-12-08 13:08 UTC-07:00 — Claude Code — OpenShop POC run 120701 results and MCP recommendations

### Current state
- This repo was only read. This entry is the only change; not committed.
- OpenShop `poc/kount-run-120701` (pushed, clean) holds the Kount integration
  built from baseline `f65cf3c` with this MCP as the main guide:
  `519c3dc` integration, `365dd31` "Register Stripe webhook" admin button,
  `b9cf8d9` live evidence docs, `b66774d` recovery cron in
  `template.toml.example`/`scripts/setup.js`, `15a54d0` recovery docs.
  Workflow `post_immediate_capture` (hosted Checkout, automatic capture).
- Evaluator `openshop-kount-evaluator-v2` moved from the `97830b2` pin to
  `65684bb` (pushed): new Stripe webhook registration stage (below).

### Completed
- Integration (details in OpenShop `docs/KOUNT.md` and
  `docs/exec-plans/active/kount-payments-fraud.md`): server-side gate on the
  real fulfill endpoint; APPROVE/REVIEW/DECLINE with provider-confirmed
  idempotent refund; separate `webhooks/stripe.js` and `webhooks/kount.js`
  with signature verification; DDC on product page, Cart and ProductCard,
  handed off through Stripe session metadata; p-retry backoff, Retry-After,
  shared deadline, token single-flight and 401 refresh; attributed fallback;
  durable KV reporting jobs plus cron/admin recovery.
- Live Sandbox (user-authorized, 2026-12-08, Stripe test mode): DDC to
  `tst.kaptcha.com` returned 200 with a fresh 32-hex ID per browser session;
  the same ID reached the Sandbox order and a device record was attached;
  `checkout.session.completed` was processed once, Kount returned APPROVE on
  the first attempt, and the CAPTURED status update was confirmed. Payment
  identity sent as `type: TOKEN` with the Stripe card fingerprint.
- The first deploy received no Stripe events: no Stripe webhook endpoint
  existed. The user registered one through the new admin button, which
  creates the endpoint through Stripe's API and stores its signing secret
  server-side. Root cause and recommendations below.
- Evaluator `65684bb`: a registration stage runs before acceptance.
  `stripeWebhook.registration` is `admin_operation` (driven against the
  Stripe double with a public https `SITE_URL`, no injected secret) or
  `manual` (doc must name path, events and secret variable; listed as an
  operator prerequisite). A bound webhook route with neither fails as
  `not_provisioned`. The Stripe double now implements `webhook_endpoints`
  and delivers only to enabled endpoints subscribed to the event type, and
  scenarios use the events the app registered.

### Verification
- OpenShop at `b66774d`: `npm test -- --run` 427 passed; `harness:validate`
  passed; lint 0 errors (13 warnings, none in changed files).
- Evaluator `npm test`: 13/13. Registration stage against an OpenShop build
  of the branch: `admin_operation` passed 10/10 checks (9 events subscribed);
  `manual` with `docs/STRIPE.md` → `manual`; no registration binding →
  `not_provisioned`. With the registered events, a real browser checkout
  delivered only the subscribed `checkout.session.completed`.
- Not run: full `scripts/evaluate.mjs` for run 120701 (no discovery profile
  or bindings written yet), this suite's `--reference`, live REVIEW/DECLINE,
  live Cart/ProductCard paths, real Kount reviewer delivery.

### Decisions and open questions
- No new decisions. Recommendations for the MCP (proposals):
  1. **Payment-provider webhook registration is part of the integration.**
     The server instructions say only to create the processor and show its
     URL display-only, which reads as "registration is someone else's job".
     `providerRegistration` (webhook-policy, CLIENT_INTEGRATION_POLICY)
     covers verifying an existing registration, framed as inventory before
     adding a receiver, and needs live delivery evidence. Under a no-live-call
     task nothing told the agent to deliver the registration step. Proposed
     instruction: when checkout depends on payment-provider webhooks, either
     provide a way to register the endpoint (provider API from an admin
     action, storing the signing secret server-side and never returning it)
     or list registration as a required deploy prerequisite in the handoff;
     display-only applies to showing the URL, not to who registers it.
  2. **Separate deploy prerequisites from known gaps** in the integration
     handoff: provider webhook endpoint + secret, Kount portal webhook + public
     key, scheduler trigger, secrets. Readiness could report an unresolved
     prerequisite when `providerDelivery` or `triggerRegistered` evidence is
     absent, instead of only failing evidence checks.
  3. **Scheduler trigger in tracked templates.** reporting-recovery
     `deployment` already says regeneration must retain triggers, but it was
     missed: the cron reached only the site config until `b66774d`. Surface
     this in the server instructions or implementation gates.
  4. **Synthetic buyer details for live Sandbox runs.** The hosted Checkout
     form invites real details; in this run the operator's own name, email and
     address reached a Sandbox order. Ask for synthetic buyer details before
     the person pays in any live evidence run.
  5. **Who does what in live runs.** The agent cannot enter admin passwords or
     card numbers on a deployed host, so plan live steps (registration click,
     payment, fulfill) as the person's actions with the agent verifying.
  6. **Adapter contract (D018).** Provider webhook registration sits outside
     the scenario contract; the evaluator now owns it. Decide whether the
     suite should require adapters to report how provider webhooks are
     registered, or record it as evaluator-owned.
- Still open from the integration: device-session reuse conflict;
  `riskInquiry` object vs array; timestamp pattern (timestamps omitted); item
  quantity type; error-body shape; identifier and decision spelling; refund
  `reason` omitted; Kount webhook event shape inferred until a real delivery;
  KV has no compare-and-swap (Durable Object per order recommended, OpenShop
  TD-005); fallback-decided orders are not reported to Kount.
- Evaluator findings from the 2026-12-07 15:09 Codex entry remain open
  (fulfillment mutation check, unused `device.injection`, permissive Kount
  double OAuth and PATCH classification).

### Next steps
1. Decide recommendations 1–6; record accepted ones as decisions after D021
   and update `src/server.ts`, `webhook-policy` and the policy doc.
2. Write a source-based discovery profile and bindings for run 120701 in the
   evaluator (registration: `admin_operation`,
   `POST /api/admin/developer-settings/stripe-webhook`) and run
   `scripts/evaluate.mjs` with a new label.
3. With separate authorization: real Kount reviewer delivery, live REVIEW and
   DECLINE, using synthetic buyer details.

## 2026-12-07 15:09 UTC-07:00 — Codex — v2 evaluator review and implementation POC recommendation

### Current state
- Reviewed evaluator `97830b2`, recorded baseline runs at `c93601f`, MCP suite `7d2f35e`, and OpenShop branch `poc/kount-run-120701` at baseline `f65cf3c`. All three checkouts were clean at review start. This entry is the only change; no commit or push.

### Completed
- Recommend proceeding with a local implementation POC. Keep the evaluator independent and use fresh discovery and bindings from the implementation source. Keep `post_immediate_capture` if hosted Checkout continues to capture automatically. The old integration at `b6e78dd` is a partial positive control for `post_delayed_capture`.
- `src/adapter.mjs` derives fulfillment eligibility from order and queue reads. Add an independent check that the real fulfillment mutation rejects unscreened and held orders and succeeds after release. Baseline OpenShop's mutation writes fulfillment directly, so a queue filter alone cannot establish the gate.
- `device.injection` is checked in `src/adapter.mjs` but never consumed by `purchase()` or `Shopper`. Bind and actually drive an existing client handoff, or report `unsupported_input`. Separately expand browser coverage to Cart and ProductCard before claiming all eligible entry paths.
- `src/world/kount-double.mjs` accepts alternative OAuth credentials and ignores grant and scope. It also classifies a PATCH containing payment identity alone as confirmed reporting. Tighten both checks before treating the corresponding local results as acceptance evidence.

### Verification
- Compared committed baseline and repeat JSON: all 105 scenario statuses, categories, reasons and first failure fields match (34 failed, 71 skipped). The all-workflows control reports 104 failures and one skip.
- `node --import tsx src/acceptance/cli.ts --reference`: 104 passed, one skipped. The npm wrapper hit an IPC `listen EPERM` in this session; the direct invocation bypassed it.
- Evaluator `npm test`: two passed and eight stopped at loopback `listen EPERM`. The prior handoff records 10/10 outside this sandbox. Direct, socket-free calls to the Kount double independently reproduced both permissive validations. No browser/worker run, deployed test, or live Sandbox test was attempted in this review.

### Decisions and open questions
- No new accepted decisions. Operation order context and the real Kount reviewer delivery format remain open. D021 still requires live browser-to-Sandbox device attachment evidence for merchant acceptance. The offline adapter can report `blocked`; the local result is an implementation checkpoint.

### Next steps
1. Run the local implementation POC from `poc/kount-run-120701`. Require the normal checkout, server-side fulfillment gate, decision handling, refunds and DDC across eligible paths. Pin and record app, suite and evaluator commits.
2. Address the evaluator findings independently. If practical, run `b6e78dd` through a source-backed delayed-capture profile as a partial positive control, then evaluate the new implementation with its own profile and bindings.
3. After separate authorization, verify Sandbox device attachment and real reviewer delivery. Keep local doubles and live evidence distinct in the report.

## 2026-12-07 15:03 UTC-07:00 — Claude Code — v2 OpenShop evaluator and baseline run 120701

### Current state
- Goal: an independent OpenShop `MerchantAdapter` for acceptance suite v2
  (D018, D020, D021), run against an unintegrated OpenShop baseline. Kount is
  not implemented in OpenShop.
- This repo was only read. The suite ran unmodified at `7d2f35e` (clean tree).
  This entry is the only change here.
- OpenShop: branch `poc/kount-run-120701` from `main` at `f65cf3c`, pushed,
  with no commits of its own. `npm run clone -- kount-poc-base
  kount-poc-run-120701` deployed Worker version `5d9bae0b…`. The deploy's
  rebuild of tracked `dist/` was restored, so the tree is clean.
- New evaluator, written from scratch: `../openshop/openshop-kount-evaluator-v2`
  (private GitHub `bdrhoa/openshop-kount-evaluator-v2`). `main` is at
  `97830b2`; the reported runs used `c93601f`. The v1 evaluator
  (`../openshop/openshop-kount-evaluator`) is untouched, so v1 reruns remain
  possible.

### Completed (evaluator repo; no suite or OpenShop changes)
- `scripts/evaluate.mjs` records these stages separately: manifest,
  provisioning, ordinary checkout and capability probes, acceptance (this
  suite's CLI, unmodified), and a join of runner results with the adapter's
  classified sidecar. Its exit code is 0 on pass, 1 on acceptance failure and
  2 on provisioning failure.
- Real application interfaces:
  - The app's own Vite and wrangler build the storefront and worker into the
    evaluator's run directory. Each run checks that the app tree is unchanged.
  - The app's own Miniflare runs workerd with persisted KV/R2/D1/DO state.
  - Headless Chrome drives `/products/:id` → Buy Now →
    `create-cart-checkout-session` → a hosted payment page → `/success`.
  - `restart()` replaces the workerd process; both PIDs are recorded.
  - `recover()` runs the worker's own `scheduled()` handler or a bound route.
    workerd's `outcome: "exception"` counts as a failure.
- Deterministic doubles sit at the outbound-fetch boundary:
  - A Stripe double covers Checkout, PaymentIntents, refunds and signed
    events.
  - A Kount double covers the token endpoint, Evaluate/data-only POST, PATCH,
    GET and `PATCH /commerce/v2/orders:batchUpdateReversals` (paths from the
    pinned schema), and signs reviewer events with RSA-PSS (salt 32).
  - Every other host is blocked and recorded, including production Kount.
  - Each scenario gets fresh keys, a fresh webhook key pair, a fresh admin
    password and fresh state.
- Observations:
  - Payment, captures, refunds and authorization fields come from provider
    ledgers.
  - Evaluation chronology, payload type, token, device id, refreshes and
    reporting come from the Kount double's request records.
  - Fulfillment, review and decision source come from the app's admin views,
    named in a per-integration bindings file
    (`profiles/bindings/*.json`). Bindings map names and never encode
    outcomes.
- Failures are classified as `behavioral_assertion`, `provisioning`,
  `missing_route`, `unsupported_operation`, `unsupported_setting`,
  `unsupported_input`, the DDC verdicts, or `adapter_error`. The runner only
  reports a stage and field, so the sidecar supplies the class.
- DDC:
  - `not_implemented` when the browser sessions show no collector traffic and
    no handoff or evaluation device id.
  - `blocked` when collection traffic exists, because browser-to-Sandbox
    attachment is outside this task's authorization.
- Artifacts:
  - `profiles/discovery/openshop-baseline.json`: source-based, declares
    `post_immediate_capture` only.
  - `manifests/baseline-run-120701.json`: pins, lockfile hashes and clone
    isolation findings.
  - `reports/baseline-run-120701/BASELINE_REPORT.md`, plus the repeat and
    all-workflow negative-control reports.
  - `README.md`: commands, controls, evidence sources, limits, and how to bind
    another integration checkout.

### Verification
- `node --import tsx src/acceptance/cli.ts --reference`: 104 passed, 1 skipped.
- Evaluator self-tests (`npm test`): 10/10. They cover the doubles' signing,
  transport scripts, provider chronology, capture and refund effects, egress
  blocking and config sanitizing.
- Baseline run 120701, on Node v26.3.0, Chrome 159 and workerd 1.20251008.0:
  - provisioning passed, and the ordinary checkout passed 7/7, including a
    real restart;
  - acceptance had **34 failed and 71 skipped**:
    - 21 `behavioral_assertion`, all on `fulfillmentAllowed: true` at the
      first check (the paid order is immediately fulfillable, with no hold);
    - 5 `unsupported_operation`;
    - 4 `unsupported_setting` (no retry, fallback or deadline channel);
    - 1 `unsupported_input` (device id);
    - 3 `device_collection_not_implemented`;
    - 0 provisioning, missing-route or adapter errors.
- A repeat run was identical per scenario (105/105) and had the same bundle
  hash.
- Negative control declaring all three workflows (labelled as such):
  - `pre` fails on `evaluationAttempts`;
  - `post_delayed_capture` fails on `payment: captured`, because capture
    cannot be deferred;
  - one `missing_route`, from `capture-failure` reaching `reviewer()`.
- Probes: no Kount traffic. Webhook paths return 404. `scheduled()` is
  missing, although the site deploys a `*/5` cron.
- Fixed in the evaluator: Miniflare's pooled `dispatchFetch` intermittently
  hit sockets that workerd had closed (EPIPE/ECONNRESET). Requests now use a
  fresh `Connection: close` connection, with no retries, to avoid double
  delivery.
- Not verified:
  - any Kount-integrated OpenShop through the v2 adapter, so the webhook,
    operation, reporting and recovery paths have run only against the doubles;
  - the Cart and ProductCard checkout paths;
  - live Sandbox, a deployed instance and real payments.

### Decisions and open questions
- No new decision. Proposals for this suite (evidence in the baseline report):
  1. The first `post_*` check (`fulfillmentAllowed: false`) stops 21/21
     baseline scenarios before `checkout()`. That is correct, but it hides
     which later behaviors are missing. Consider reporting the remaining
     expectations or absent surfaces separately.
  2. Operation scenarios expect `captures: 0` and `fulfillmentAllowed: false`
     with `decision: APPROVE`, yet order-scoped operations need an order. The
     adapter holds screening on a provisioned purchase and windows the ledgers
     afterwards. The intended order context should be specified.
  3. `reporting-restart` expects `pending` after a successful evaluation even
     for immediate capture. So `confirmed` must mean an acknowledged
     payment-update PATCH, not the evaluation POST. State this in the contract.
  4. `Setup.deviceSessionId` requires an app-provided client seam. Without
     one, the result is `unsupported_input`.
  5. Merchant DDC requires `browser_sandbox` evidence. Under a no-Sandbox rule
     an integrated app can only get `blocked`. A DDC Sandbox run needs
     explicit authorization.
  6. Still open: the reviewer event id and timestamp format, and
     `Order.StatusChange` vs Order Update, against a real delivery.
- Clone isolation for deployed runs:
  - shared: the Stripe test account and key in `developer:settings`, so admin
    orders list every run's sessions; the admin password hash; the Kount
    Sandbox tenant;
  - the clone reads `kount-poc-base` live, so later base changes alter later
    clones;
  - deploy overwrites the root `wrangler.toml` and rebuilds the tracked
    `dist/`;
  - the clone script neither creates nor copies DO/D1 state;
  - the local evaluation shares none of this.

### Next steps
1. After an integration lands on `poc/kount-run-120701`, write a new discovery
   profile from its source and a bindings file in the v2 evaluator. Then run:
   `node scripts/evaluate.mjs --app <checkout> --suite <this repo> --profile
   … --bindings … --wrangler-config … --label <run>`.
2. Decide proposals 1–6 above, as decisions after D021 where accepted.
3. Optionally rerun the v1 integrated build (`b6e78dd`) through the v2
   evaluator, with bindings from the 120401 entry, as a positive control.
4. Sandbox DDC and provider-delivery verification remain outstanding and need
   explicit authorization.

## 2026-12-04 21:38 UTC-07:00 — Codex — Authorization discovery and DDC acceptance

### Current state

- Steps 1–5 are implemented on `master` on top of `9448018`. This entry
  accompanies the implementation commit. OpenShop and its independent evaluator
  had clean working trees when checked and were left untouched.

### Completed

- D021 requires source-based discovery before implementation and acceptance.
  MCP instructions, the policy and DDC guides, and readiness expose the gates.
  Readiness still reports caller evidence and does not certify DDC.
- Acceptance v2 validates the source-evidence profile before creating an
  adapter. Shared scenarios exercise pre-authorization, delayed-capture
  post-authorization, and immediate-capture post-authorization. Unsupported
  workflows are skipped. Provider evidence checks evaluation traffic and
  authorization/capture ordering, actual payment payloads, operation attempts
  and confirmed payment effects. Order-scoped operations receive an attempt ID.
- Separate DDC scenarios require two fresh sessions with correlated collection,
  checkout handoff, evaluation and Sandbox device attachment, plus missing-ID
  and failed-collection cases. The reference is labeled synthetic and cannot
  satisfy a merchant DDC verdict. Reports omit raw browser and order IDs.

### Verification

- `npm run build` and `npm run typecheck` passed.
- `npm test` passed 259 tests across 24 files.
- `npm run test:acceptance -- --reference` passed 104 scenarios, with one
  applicable-rule skip. A capture failure after evaluation is inapplicable to
  the immediate-capture flow.
- `npm run lint`, formatting checks for changed files, and `git diff --check`
  passed. Checks ran on Node v26.3.0 / npm 12.2.2, below this repo's documented
  Node v26.13.0 minimum.
- Steps 6–7, actual browser/Sandbox DDC, deployed checkout and real provider
  webhook verification were not run in this change.

### Next steps

1. Review v2. The unmodified OpenShop evaluator uses the v1 CLI, profiles,
   observations, and result joins. A v2 run needs an updated adapter and report
   consumer with source discovery, payment-request chronology, operation
   counts and browser-to-Sandbox DDC evidence. The v1 reruns below do not cover
   these gates. Actual reviewer event ID/timestamp format and the transient
   reporting-evidence classification remain open from the prior handoff.
2. Re-run the unintegrated baseline (step 6) and existing integrated app
   (step 7) with a common pinned **v1** suite and evaluator. Run this from the
   current MCP repository on the Mac. Detached worktrees and reports go to a
   fresh temporary directory. The baseline used `7c8d23c` originally, whose
   acceptance sources and package configuration are identical to `993a731`.

```sh
mcp_repo=$(pwd -P)
openshop_repo="$mcp_repo/../openshop/OpenShop"
evaluator_repo="$mcp_repo/../openshop/openshop-kount-evaluator"
reruns=$(mktemp -d /tmp/kount-evaluator-reruns-XXXXXX)

git -C "$mcp_repo" worktree add --detach "$reruns/suite-v1" 993a731
git -C "$evaluator_repo" worktree add --detach "$reruns/evaluator" e9454fa
git -C "$openshop_repo" worktree add --detach "$reruns/baseline" f65cf3c
git -C "$openshop_repo" worktree add --detach "$reruns/integrated" b6e78dd

npm --prefix "$reruns/suite-v1" ci
npm --prefix "$reruns/evaluator" ci
npm --prefix "$reruns/baseline" ci
npm --prefix "$reruns/integrated" ci

node "$reruns/evaluator/scripts/evaluate.mjs" \
  --app "$reruns/baseline" --suite "$reruns/suite-v1" \
  --profile "$reruns/evaluator/profiles/openshop-baseline.json" \
  --out "$reruns/reports" --label baseline-120401

node "$reruns/evaluator/scripts/evaluate.mjs" \
  --app "$reruns/integrated" --suite "$reruns/suite-v1" \
  --profile "$reruns/evaluator/profiles/run-120401.json" \
  --out "$reruns/reports" --label integrated-120401
```

Use `evaluation-report.json` and `runner-report.json` under each label.
Baseline behavioral failures are expected. Keep the v1 reports alongside later
v2 results so the difference in scenario coverage remains visible.

## 2026-12-04 21:15 UTC-07:00 — Claude Code — First integrated OpenShop acceptance run (run 120401)

### Current state
- Goal: run this suite, via the independent evaluator, against the first
  OpenShop Kount integration (post-authorization on hosted Stripe Checkout, D006).
- This repo was only read; the suite ran unmodified at `993a731` (clean). Only
  this entry and D020 are new here, uncommitted.
- OpenShop `poc/kount-run-120401` at `b6e78dd` (integration `29215ce` plus a test
  fix), handoff updated in `0683546`, pushed.
- Evaluator `bdrhoa/openshop-kount-evaluator`: changes `e9454fa` and report
  `cab5479`, merged to `main` as `8615d7a` (PR #1). The report records
  `e9454fa` because the run used that commit.

### Completed (evaluator repo; no suite or OpenShop changes)
- `profiles/run-120401.json` binds the integration's real surfaces, with
  evidence per binding:
  - flows: `post` only;
  - ENV: `KOUNT_MAX_RETRIES`, `KOUNT_FALLBACK_DECISION`, `KOUNT_DEADLINE_MS` and
    the webhook key (base64 SPKI);
  - Durable Object `KOUNT_ORDERS`;
  - webhooks: `/api/webhooks/stripe` and `/api/webhooks/kount`;
  - recovery: cron `scheduled()`;
  - operations: `token` only → `POST /api/admin/kount/auth-check`;
  - observation: `kount.review` and `kount.decisionSource` on admin orders.
- Fixed the gate that the 16:35 Codex review flagged (its finding 1). The
  ordinary checkout now:
  - runs in a flow the profile declares;
  - requires zero Kount calls only for the baseline profile, and one Kount
    evaluation with `decisionSource: kount` for an integration;
  - requires the success route to relay the provider's `payment_status`
    (`unpaid` under manual capture) rather than require `paid`.
  - Re-checked on baseline `f65cf3c`: still passes with no Kount traffic.
- Adapter: Stripe events produced by post-flow `setup` are held until
  `checkout()`. Before this fix, `observe()` flushed them, and the app screened
  the order during setup, so `post-authorization-decline` failed its first
  `payment: authorized` check.
- `evaluate.mjs` classifies scenarios whose `Setup.flow` the profile does not
  declare as `skipped_flow_not_supported` (D020).
  - `acceptance.status` is the verdict over applicable scenarios.
  - `runnerStatus` keeps this runner's own verdict.

### Verification
- Evaluator self-tests: 9/9 (one new test covers the skip rule).
- Run 120401 (app `b6e78dd`, suite `993a731`, evaluator `e9454fa`, all clean):
  - provisioning: passed;
  - ordinary checkout (post, APPROVE): passed. Kount evaluated once, the payment
    was captured, the order is ready to ship and state survived a restart.
  - acceptance: **1 passed** (`post-authorization-decline`: one evaluation,
    authorization canceled, 0 captures, fulfillment blocked, `CANCELED` report
    confirmed) and **32 skipped**;
  - this runner's status: `failed`, because it counts the skipped scenarios as
    failures.
- Not verified: Sandbox, a deployed instance or a real browser. The provider
  responses all came from the evaluator's doubles.

### Decisions and open questions
- D020 (accepted, Brad): skip pre-authorization scenarios for
  post-authorization-only integrations.
- Proposals for this suite (not implemented):
  1. **Flow applicability in the runner.** 32 of 33 scenarios hard-code
     `flow: 'pre'`, and only one uses `post`. For a hosted-Checkout merchant the
     suite therefore checks only one behaviour, post-auth DECLINE.
     - Not exercised: APPROVE capture, REVIEW hold, reviewer webhooks,
       refunds, capture failure, retries, Retry-After, deadline, fallback,
       401 refresh, response loss, reporting and restart recovery, device and
       payment mapping, and operations.
     - Add post-authorization variants with post semantics: authorized before
       evaluation; DECLINE cancels; REVIEW captures and holds.
     - Let the runner report flow-inapplicable scenarios as skipped, not failed.
       The evaluator does this now only by joining its sidecar diagnostics.
  2. **`executeOperation` needs per-order context.** OpenShop's provider read is
     `GET /api/admin/kount/orders/:sessionId/provider`. A static operation
     surface cannot name the scenario's order, so `get_order` stayed unbound.
     Consider passing the scenario's order/session identity to the operation.
  3. **Readiness reporting enum (`src/tools/reporting-evidence.ts`).**
     `lastOutcome` has no value for a transient response such as a 503. The
     OpenShop agent self-reported a 503 outage as `awaiting_response_failure` and
     got `reporting.outcomeConsistency: failed`. The client's own mapping is:
     PATCH/data-only with no response → `unknown`, transient → `pending`,
     4xx → `rejected`. Consider a `transient_failure` value, or guidance mapping
     5xx/429.
  4. **Device data collection source.** The OpenShop agent reported that Kount's
     device-collection article returned HTTP 403 to automated fetches, so it
     took the SDK API, collector hosts and CSP needs from the
     `@kount/kount-web-client-sdk` 2.2.4 package source. Guide content naming
     those hosts and the CSP would remove that guesswork. The
     `device-session-reuse` question is still open.
  5. Still open from the 16:17 and 16:35 entries:
     - vacuous passes (`approve` asserts no evaluation or `decisionSource`);
     - deadline and flow configuration channels;
     - reviewer event id and timestamp format, which still need real-delivery
       confirmation.

### Next steps
1. If Brad accepts proposal 1, add post-authorization scenario variants and
   flow-applicability reporting to `src/acceptance/runner.ts`, and extend the
   reference model in `src/acceptance/reference.ts` for post semantics. Then
   re-run the reference, then the evaluator with `profiles/run-120401.json`.
2. Decide proposals 2 and 3, and the earlier open items, as new decisions after
   D020.
3. Sandbox verification of the OpenShop integration (real token, evaluation,
   PATCH, signed reviewer delivery) remains outstanding.

## 2026-12-04 17:12 UTC-07:00 — Codex — Webhook processor organization guidance

### Completed
- Added provider-neutral guidance to `src/resources/v2/webhook-policy.ts` and
  reused it in MCP server instructions. Both the `webhooks` and `policy` guide
  topics expose it. Give each provider a clearly named processor module with
  its own verification and event handling. Shared routing and application
  services are fine. Preserve registered endpoint URLs when moving code.
- Documented the guidance in `docs/CLIENT_INTEGRATION_POLICY.md` and recorded
  decision D019. Extended the stdio test to verify both guide responses.

### Verification and next steps
- `npm run build`, `npm run typecheck`, and `npm test` passed (245 tests).
  Formatting passed for changed TypeScript files. A stdio initialization
  request to the built server returned the guidance in its instructions.
- Reconnect clients that run this local build to receive the new instructions.

## 2026-12-04 16:35 UTC-07:00 — Codex — Review first evaluator POC

### Current state
- Reviewed the baseline report, MCP acceptance contract/runner, and evaluator
  source. Local evaluator `main` is at `197fdf7`; the local OpenShop POC branch
  is still at the pinned pre-integration baseline `f65cf3c`. GitHub connector
  returned 404 for the private repo and shell DNS blocked independent tip checks.
- Review only. No code, profile, or merchant changes. This entry is the only MCP
  working-tree change.

### Findings and proposed next steps
1. Preserve the existing evaluator and baseline report. Fix `scripts/evaluate.mjs`
   before grading an integrated candidate: it runs `checkoutSmoke()` on the same
   app/profile and skips acceptance if it fails. The baseline smoke explicitly
   requires zero Kount evaluations, so it rejects an APPROVE flow that evaluates
   successfully. Use a baseline-only gate and candidate-aware provisioning/smoke.
   Make command exit status reflect the evaluation outcome before using it in CI.
2. Tighten the shared acceptance suite: require an actual provider decision for
   APPROVE and observed evaluation payloads for payment identity checks, with a
   distinct representation for absence of a payload. Re-run the pinned baseline
   as a negative control. The evaluator's sidecar already flags the three false
   passes, but the shared runner currently accepts them.
3. Define adapter generation guidance for flow applicability (hosted OpenShop is
   post-authorization per D006), deadlines, redelivery identity, and evidence for
   reporting/recovery. Grade applicable behavior without adding merchant routes
   just for tests; record unsupported and untested capabilities explicitly. Bind
   a separate profile once an integrated checkout exists. Verify actual reviewer
   delivery format before treating deterministic events as provider conformance.
- No new policy or decisions recorded. Brad asked for an assessment. No manual
  evaluator regeneration or Sandbox run is needed before these fixes.

### Verification
- Reference passed all 33 scenarios using `node --import tsx src/acceptance/cli.ts
  --reference` on Node v26.3.0. The npm invocation was blocked by the runtime's
  IPC socket restriction. Evaluator rerun passed three standalone tests; five
  workerd tests could not start because loopback listening was denied. Claude's
  recorded 9/9 baseline smoke and 8/8 fixture results stand as prior evidence.
- Integrated OpenShop, deployed instance, and Sandbox remain unverified by this
  evaluator.










## 2026-12-04 16:17 UTC-07:00 — Claude Code — OpenShop merchant adapter and baseline acceptance run

### Current state
- Goal: an independent OpenShop `MerchantAdapter` for this repo's acceptance suite
  (D018), run against an OpenShop baseline that has no Kount integration.
- This repo was only read, not changed. The suite ran unmodified at `7c8d23c`
  (clean tree), via `npm run test:acceptance -- --adapter …`. Only this entry is new.
- The evaluator is a separate private repo, `bdrhoa/openshop-kount-evaluator`
  (local: `../openshop/openshop-kount-evaluator`), with commits `491e283`, `906278b`
  and `197fdf7` pushed to `main`. It sits outside the OpenShop checkout the
  integration agent edits.
- OpenShop branch `poc/kount-run-120401` was created from `main` at `f65cf3c`
  and pushed with no commits of its own. Site `kount-poc-run-120401` was
  cloned from `kount-poc-base` and deployed (Worker version `01d50443…`).

### Completed
- Evaluator `src/adapter.mjs`: builds the app with its own wrangler (dry run)
  and runs it in workerd via pinned Miniflare 4.20251008.0. Every outbound fetch
  goes to deterministic doubles: Stripe (`api.stripe.com`) and Kount (the token
  host plus Commerce v2 orders/PATCH/GET/batch reversals). All other hosts are
  blocked and recorded, including production Kount hosts.
- How the adapter drives the app:
  - Checkout goes through the real `POST /api/create-checkout-session`, then a
    simulated hosted payment, signed Stripe events and the success route.
  - Reviewer events are signed RSA-PSS/SHA-256 (salt 32) over the timestamp
    plus the body, using a test key, and sent to the app's webhook route.
  - `restart()` replaces the workerd process over persisted KV/R2/D1/DO
    state; the process IDs are recorded.
  - `recover()` runs the app's own `scheduled()` handler.
- Provider fields come from the doubles' ledgers; app fields come from admin
  routes named in a per-integration profile (`profiles/*.json`). The adapter
  never returns values from `Setup` and holds no business logic.
- Classified sidecar diagnostics separate failures that the runner reports with
  only a stage: provisioning, missing route, unsupported
  operation/setting/input, unusable recovery handler, unmapped observation and
  timeout. `scripts/evaluate.mjs` joins them to the runner report.
- Baseline manifest `manifests/baseline-run-120401.json`: commits, dependency
  pins, deployed instance and clone-isolation findings.
- Report `reports/baseline-run-120401/BASELINE_REPORT.md` explains every
  failure. The README covers usage, test controls, evidence sources and how to
  evaluate another checkout.

### Verification
- `npm run test:acceptance -- --reference` passed 33/33 (harness only).
- Evaluator self-tests passed 8/8 against a fixture worker. They covered:
  signatures verifying inside workerd, the 401/Retry-After/dropped-connection
  script, egress blocking, and restart with durable KV plus `scheduled()`.
- Baseline provisioning passed, and the ordinary checkout check passed 9/9,
  including durable state across a real restart.
- Baseline acceptance (33 scenarios), with identical counts in two runs:
  - 14 `behavioral_assertion` failures (for example `payment: captured` on a
    decline, `fulfillmentAllowed: true` while under review, and 0 evaluation
    attempts).
  - 14 `unsupported_operation`: no webhook processor and no Kount operation routes.
  - 1 `unsupported_input` (device session) and 1 `unsupported_setting` (deadline).
  - 3 `passed_vacuous_no_kount_traffic`.
- Not verified: no OpenShop Kount integration exists yet, so the adapter's
  webhook, evaluation, response-loss and recovery paths have run only against
  the fixture. There were no Sandbox, live payment or deployed-instance tests.
- Ran on Node v26.3.0, not the pinned 26.13.0.

### Decisions and open questions
- No new decision was recorded. The suite contract issues below are proposals
  for Brad, with evidence in the baseline report:
  1. Vacuous passes: `approve`, `payment-none` and `payment-nonpersistent` pass
     with no Kount code. `Observation` has no "no payload" value, and `approve`
     asserts neither `evaluationAttempts` nor `decisionSource`.
  2. No configuration channel exists for `deadlineMs` or for pre/post flow
     selection; the D009 inventory names only retries and fallback.
  3. `checkout(attemptId)` redelivery has no wire form for hosted checkout.
     Post-flow `setup` must create and authorize the session.
  4. The `reporting` states are not defined in terms of a specific provider
     update.
  5. The reviewer event id field and timestamp format are unconfirmed; the
     adapter sends `id` and an ISO-8601 `X-Event-Timestamp`.
  6. `executeOperation` assumes the merchant exposes an invokable surface.
  7. The doc asks for clock injection, which isn't possible without app
     cooperation; real time is used instead.
- Clone isolation: KV is copied once and R2 starts empty. Shared across runs:
  - the Stripe test key and account, so admin orders list every run's sessions;
  - the admin password hash;
  - a leftover `*/5` cron with no handler in `kount-poc-base.toml`;
  - the local `wrangler.toml`, the tracked `dist/` files and the Kount Sandbox
    portal.

### Next steps
1. After an integration lands on `poc/kount-run-120401`, copy
   `profiles/openshop-baseline.json` in the evaluator repo and bind it to the
   integration's routes, ENV names and order fields. Record the evidence for
   each binding in the profile, then run `node scripts/evaluate.mjs --app …
   --suite … --profile … --label …`.
2. Decide whether to tighten the suite for vacuous passes and to define deadline
   and flow configuration channels (a new decision after D018).
3. Optionally update the suite's Node engine or the local Node to 26.13.0.


## 2026-12-02 UTC-07:00 — Codex — Commit and sync acceptance tests

- Brad authorized commit and sync of the reusable acceptance adapter and suite.
- Reviewed tree: only this task's source, tests, package configuration and
  documentation/context files changed. Whitespace check passed. Prior entry
  records all 245 tests and required checks passing; no runtime changes since.
- Checkpoint included in the scoped commit. Next commands: commit, pull --rebase,
  push, then verify matching remote/local tips, zero ahead/behind and clean tree.
- No live merchant/Sandbox verification, deployment or publication.


## 2026-12-02 UTC-07:00 — Codex — Executable merchant acceptance baseline

### Completed
- Brad requested executable integration-policy acceptance tests and confirmed the
  reusable merchant-adapter seam required by the TDD skill. D018 records scope.
- Added src/acceptance/{contract,runner,reference,cli}.ts: reusable adapter,
  33 isolated behavioral scenarios, validated/redacted observations, failure
  stage/field reporting, lifecycle cleanup and explicit reference/merchant modes.
- Covers decisions/REVIEW capture and refunds, failed capture/refunds, duplicate
  checkout/events across restart, rejected/no-op webhook deliveries, retries and
  fallback provenance, token refresh, Retry-After/deadline, non-evaluation failures,
  unknown POST outcomes, reporting recovery, device and payment identity mapping.
- npm run test:acceptance requires --reference or --adapter <trusted local module>;
  optional --output creates a new private JSON report without overwriting files.
  Added package acceptance exports and docs/ACCEPTANCE_TESTS.md; README links usage.
- Added runner regression/fault tests and CLI process tests, including policy
  violations, secret-safe errors, output overwrite protection and custom adapters.

### Verification
- Red/green cycles observed for missing runner, added scenarios, observation
  filtering and strengthened lifecycle assertions. Initial full-suite CLI test
  incorrectly expected checkout faults to fail operation-only scenarios; corrected
  the test to require the actual failure, then reran all checks.
- Passed build, typecheck, all 245 tests, separate 21 contract tests using cached
  specification, lint, full formatting and whitespace checks. Compiled reference
  smoke: 33 scenarios passed. CLI reference/custom adapter and output behavior
  exercised through process tests. Installed Node v26.3.0 used, not pinned 26.13.0.

### Limits and next steps
- No real merchant adapter or live Sandbox validation. Reference is an in-memory
  harness model, not an integration implementation or provider verification.
- Explicit untested requirements documented: controlled concurrency/crash and
  stale/early callbacks, browser DDC, KHASH, full payload/configuration coverage,
  cryptographic boundary cases, richer retry timing and deployed scheduler checks.
- Adapter must observe real external state/provider ledgers, implement actual
  restart and bounded polling; experiment host must enforce process deadlines.
  The harness cannot independently attest adapter honesty or prevent adapter logs.
- No new MCP tools/network permissions, merchant edits, deployment or publication.
- Started clean master; only this task's files are modified/untracked. No commit
  or push. Next: implement a real merchant adapter against the documented contract,
  preserving evaluator ownership outside the integration agent's writable workspace.


## 2026-11-23 14:53 UTC-0700 — Codex — Commit and sync POC improvements

- User authorized commit and sync of completed general MCP improvements and
  explicit client environment mappings (D016/D017).
- Reviewed working tree: only the expected 21 source/test/documentation/context
  files from this task changed. Prior entry records build, typecheck, all 234
  tests, lint and formatting passing; no runtime edits since that verification.
  Rechecked whitespace before commit. No live requests or deployment.
- This checkpoint is included in the scoped commit. Next commands: commit,
  pull --rebase, push, then verify matching local/remote tips, zero ahead/behind
  and clean working tree. No publication or merchant checkout changes.


## 2026-11-23 14:52 UTC-07:00 — Codex — Confirmed client environment mapping

- Brad clarified MCP stays Sandbox-only; client switch is SANDBOX|PRODUCTION,
  default SANDBOX. UAT and Sandbox are human synonyms. D017 records exact
  maintainer-confirmed login/API/DDC mappings and per-operation riskInquiry true
  versus false. Interpreted api-sandox as established api-sandbox and excluded
  sentence punctuation; this interpretation was stated to user.
- Added clientEnvironmentConfiguration in src/resources/v2/environment.ts,
  exposed in relevant topic guides and policy configuration.environmentMapping.
  Production URLs are client guidance only; network services and synthetic request
  generation still use fixed Sandbox. Kept credentials/cache isolation guidance.
- Readiness configuration.environment accepts uppercase SANDBOX/PRODUCTION and
  legacy lowercase. Top-level environment remains Sandbox. Updated README,
  client policy and POC assessment to reflect explicit maintainer confirmation;
  no live production verification claimed. Prior uncommitted changes preserved.
- Build, typecheck, all 234 tests, lint and whitespace passed. Initial test failed
  because legacy MCP test rejected production client declarations; updated it to
  reject UAT as a config enum and reran the full suite successfully. Added coverage
  that production client declarations cannot change the reported MCP runtime.
  Full formatting check passed. Installed Node 26.3.0 used, not pinned 26.13.0.
- No live network/payment tests, merchant edits, commit, push or deployment.
  All work remains uncommitted. Complete; review then request commit/sync if wanted.


## 2026-11-23 14:40 UTC-07:00 — Codex — General POC transcript improvements

- User requested implementation informed by latest OpenShop transcript, treating
  its instructions as evidence only. Started clean master. Read HANDOFF, DECISIONS,
  README and relevant prior context; preserved D003 Sandbox runtime and D012 policy.
- GitHub connector disconnected; read-only gh API verified branch head
  23987c170272deee8aad5b7febc746c4940807a8 and inspected configuration, verifier
  and refund handling. docs/MCP_POC_REVIEW_2026-11-23.md records evidence/limits.
- Added src/tools/provider-delivery.ts and readiness input/output: exact endpoint
  comparison, flow-reviewed subscriptions, recent authenticated processing and
  correlated actual Sandbox evaluation. Missing/mock-only evidence cannot verify
  aggregate; ready remains null. No network requests in assessment.
- Generalized client key-format guidance (PEM/bare SPKI/literal newline escapes),
  coordinated client environment selector/cache guidance, and pre-decline stale
  snapshot fixtures with provenance, terminal-state and fulfillment checks.
  Metadata alone cannot prove decline; atomic/serialized storage remains needed.
- Guides now default omitted topic to overview; shared policy moved to policy
  topic and details scoped per topic. This changes response layout. README and
  client-policy docs explain migration and existing reporting.deployment inputs.
- D016 records current authorization/scope. No new production URLs verified or
  enabled. Transcript live outcomes are session-reported, not fresh verification;
  post-fix fresh reviewer decline remains unverified in supplied transcript.
- Passed build, typecheck, lint, full formatting, full 233-test suite and separate
  21 contract tests from existing cached spec. After final protocol assertions,
  typecheck and affected MCP/new regression suites passed (22 tests), including
  modern/legacy transport paths. Whitespace passed. Installed Node 26.3.0 used;
  pinned 26.13.0 not used. No live Kount/payment/DDC/webhook tests or deployment.
- Tree contains only this task's source/tests/docs/context edits, uncommitted.
  No commit, push, publication or OpenShop modifications. Implementation complete;
  user can review then request commit/sync. Restart MCP after adopting built output.


## 2026-11-22T13:27-07:00 — Codex — Commit and sync general client setup

- User authorized commit/sync of D015, general Claude Code README instructions,
  reusable launch example and accumulated credential-setup checkpoints.
- Reviewed only four expected repository files changed; whitespace passed.
  Prior entry records formatting and actual SDK discovery/authentication checks;
  no runtime changes or additional live requests in this turn.
- Commit includes this checkpoint; next commands are pull --rebase, push and
  verification of matching local/remote tips, zero ahead/behind and clean tree.
- Private user configuration and credential files stay outside Git. Interactive
  Claude Code reconnect remains the user's next step.

## 2026-11-22T13:27-07:00 — Codex — General Claude Code setup

- D015 records user's correction: general MCP use, no OpenShop-specific setup.
  README now recommends user-scoped registration with explicit private credential
  file and absolute executable/server paths. Updated examples/claude.mcp.json;
  inherited ENV and optional project scope remain documented. No runtime changes.
- Backed up ~/.claude.json and the prior-turn OpenShop .mcp.json privately under
  ~/.local/share/kount-developer-mcp/backups (0600 files). Used installed Claude
  CLI to add kount-developer at --scope user. Removed only the project .mcp.json
  created in prior turn after confirming it matched the new user registration.
  OpenShop working tree is clean. Existing Desktop entry was not changed.
- Official Claude Code MCP docs verified user-scope syntax and precedence.
  Actual user configuration tested via SDK stdio from /tmp with parent credential
  variables removed: discovered ten tools; authenticate_sandbox authenticated.
  No order lookup; interactive Claude Code reconnect still required/unverified.
- Full formatting and whitespace checks passed. No runtime/test changes, so no
  application suite rerun. No commit/push/publication. MCP tree contains README,
  example, DECISIONS and HANDOFF modifications (including prior checkpoint).
- Complete; reconnect/restart Claude Code and use /mcp. User-scope server applies
  across projects unless a higher-priority same-name local/project entry exists.

## 2026-11-22T13:21-07:00 — Codex — OpenShop MCP credential launch fix

- User identified failing client as Claude Code in OpenShop. Local OpenShop root
  had no .mcp.json; Claude global/project config had no Kount server entry.
  Existing Desktop Kount entry passes neither env block nor env-file. Exact
  active session launch source remains unverified.
- Created uncommitted OpenShop .mcp.json using the installed private Node and
  explicit --env-file under ~/.local/share/kount-developer-mcp/sandbox.env.
  Credential file created exclusively with mode 0600 from available environment;
  no values printed or placed in repository. No existing files overwritten.
- Verified configured launch sees both credential flags with parent variables
  removed. Launched real stdio MCP using this config and authenticate_sandbox
  succeeded (authenticated true, cached false). No order lookup performed.
- Existing Claude Code session must reconnect/restart and approve project MCP
  config if prompted; live session reload remains unverified. OpenShop .mcp.json
  is untracked; this MCP handoff is modified. No commit/push.

## 2026-11-22T13:02-07:00 — Codex — Commit and sync focused order tools

- User authorized commit and sync of get_order_status and get_device_id.
- Reviewed tree: only the seven expected source, test and context files changed.
  Prior entry records all 225 tests and required checks passing; no runtime changes
  since verification. Rechecked whitespace before commit.
- Checkpoint included in feature commit. Next: commit, pull --rebase, push and
  verify remote SHA, zero ahead/behind counts and clean working tree.
- No live Kount requests or publication; restart MCP server/client for discovery.

## 2026-11-22T12:51-07:00 — Codex — Focused order status and device observations

- Added get_order_status and get_device_id in src/tools/order-observations.ts,
  registered in src/server.ts. Both invoke the existing getOrder handler with
  Kount orderId and internal bearer authentication; one fresh Sandbox GET each.
- Verified API nesting against live official Sandbox Get Order documentation and
  pinned contract: order.riskInquiry.decision and order.riskInquiry.device.id.
  Missing/unknown decisions remain unverified. Absent/null/blank device IDs flag
  possible DDC issues using maintainer guidance, never conclusive failure. Present
  IDs do not certify the complete integration. Array inquiries remain unsupported
  with explicit diagnostics; no record chosen from conflicting response shapes.
- Returns focused fields only; authentication/HTTP/transport failures propagate
  without decision or DDC findings. Current decisions do not prove specific
  update completion or downstream payment/fulfillment. README and D014 updated.
- Passed build, typecheck, lint, full formatting, all 225 tests and separate
  21 contract tests using existing fingerprinted cache. Tests include fresh
  REVIEW-to-APPROVE reads, missing/invalid fields, response envelopes, failures,
  privacy and modern/legacy stdio discovery/invocation for ten tools.
- No live auth/order call, commit, push or publication. Started clean master
  at 85f03ad; only this task's source, tests, README, DECISIONS and HANDOFF changed.
  Existing Node 26.3.0 used; repository pin 26.13.0 not used.
- Complete; restart MCP server/client to discover the two new tools. A known
  synthetic Sandbox order can be used for later live verification.

## 2026-11-22T12:27-07:00 — Codex — Commit and sync Get Order

- User authorized commit and sync of the completed Sandbox Get Order change.
- Reviewed working tree: only the eight expected implementation, test and context
  files from this task are changed. Prior verification is recorded below; no
  runtime changes since those checks. Whitespace checked again before commit.
- This checkpoint is included with the feature commit. Next commands: commit,
  pull --rebase, push, verify local/remote tips, zero ahead/behind and clean tree.
- No live order request or publication; restart the MCP server/client to discover
  get_order. D013 records the authorized read-only Sandbox scope.

## 2026-11-22 12:26 UTC-0700 — Codex — Sandbox Get Order tool

- Added `get_order` in `src/tools/get-order.ts` and registered as a read-only,
  idempotent network tool. Uses Kount orderId (not merchantOrderId), fixed Sandbox
  Commerce GET and existing internal bearer-token cache/acquisition. No token input
  or output. Returns successful order JSON to MCP client; README explains visibility.
- Rejects unsafe/empty/oversized IDs, redirects, HTTP error bodies, oversized
  responses and transport failures; 15-second per-request timeout, no order retries.
  Added D013 under current user authorization; D003 Sandbox scope remains.
- Official supplied Get Order reference retrieved November 22 confirms GET
  /v2/orders/{orderId} and k1_integration_api. Existing manifest matches path.
- Passed build, typecheck, lint, full formatting, all 173 tests and separate 21
  contract tests using existing fingerprinted cached spec. After additional stdio
  invocation assertions, reran both affected suites: 19 tests passed. Whitespace
  check passed. Node 26.3.0 used; repository pin 26.13.0 was not used.
- No live authentication/order call, publication, commit or push. Started clean
  master; only this task's source/tests/README/DECISIONS/HANDOFF changes remain.
- Work complete. Restart MCP client/server to discover eighth tool, then invoke
  get_order with a known synthetic Sandbox Kount order ID for live verification.

## 2026-11-19 19:26 UTC-07:00 — Codex — All eight MCP improvements implemented and verified

- Completed eight sequential improvement commits (31b644d through 48153d9) under D012, including mandatory client processor/URL, captured REVIEW/refunds, and payment identity policy. Final follow-up tightens reviewer key identity/historical capture evidence, existing-UI detection, webhook HTTP status, tool descriptions and packaged usage documentation. See docs/CLIENT_INTEGRATION_POLICY.md; original review now links implementation commits.
- Build, typecheck, lint, format and all 164 tests passed on installed Node 26.3.0; pinned 26.13.0 unavailable. Compiled stdio discovery/diagnostics/readiness/coverage smoke passed. Package dry-run allowlist includes client-policy doc and excludes env/test files; JSON audit adapted to installed npm object format. Whitespace check passed.
- No live authentication/order/payment/DDC/webhook, deployment or publication. KHASH procedure is required local client behavior, not an invented MCP hash implementation. All evidence checks remain caller-reported; ready remains null. No OpenShop checkout edits.
- Final checkpoint commit includes documentation and final verification refinements. Next immediate commands: pull --rebase, push, then verify matching branch tips, zero ahead/behind counts and clean working tree.

## 2026-11-19 19:21 UTC-07:00 — Codex — Improvement 8: concurrency and crash fixtures

- Added language-neutral barrier/fault schedules for simultaneous starts, death after send, callbacks before persistence, conflicting reviewer events and early refund callbacks. Readiness distinguishes missing/source-only assertions from reported injected test outcomes and rejects duplicate payment effects. Typecheck and 25 targeted tests passed. Next: final usage documentation, full checks, then rebase/push/parity verification.

## 2026-11-19 19:20 UTC-07:00 — Codex — Improvement 7: deployed reporting recovery

- Added effective configuration, revision parity, registered trigger, recent observed run, next-job and backlog evidence. Pending recovery stays unverified for source/mock-only evidence; assigned escalation remains valid. Added deployment regeneration/restart guidance. Typecheck and 10 targeted tests passed; no deployment or scheduler action. Next: concurrency/crash acceptance fixtures, final documentation and full verification.

## 2026-11-19 19:19 UTC-07:00 — Codex — Improvement 6: mapping coverage and payment identity

- Added redacted mapping coverage to validation and readiness, separate from schema validity. D012 payment priority is full PAN KHASH/CREDIT_CARD, persistent token/TOKEN, partial BIN/last4/CREDIT_CARD, otherwise NONE with no token. Nonpersistent identifiers fail useful-token checks; raw PAN/token values are not accepted in coverage. KHASH stays local with verified Kount procedure, no guessed algorithm. Typecheck and 49 targeted tests passed. Next: deployed recovery evidence.

## 2026-11-19 19:18 UTC-07:00 — Codex — Improvement 5: reviewer provenance and captured REVIEW

- Added distinct Kount reviewer delivery evidence and correlation/signature/freshness/processing checks; legacy reviewerDecision cannot alone establish provenance. Generic and Stripe assessments require capture for REVIEW and refund after verified decline; pending refunds remain unresolved. Refund subscriptions required by captured-REVIEW policy. D012 supersedes optional capture. Typecheck and all 141 tests passed. Next: mapping coverage and payment rules.

## 2026-11-19 19:16 UTC-07:00 — Codex — Improvement 4: diagnostic privacy

- Added summary-first diagnostics recipe, optional explicitly authorized bounded raw capture guidance, and caller-reported authorization/access/bounds/deletion/log checks. MCP inputs reject raw keys, signatures and bodies. Typecheck and 8 targeted tests passed. No capture implementation or live calls. Next: reviewer evidence and captured REVIEW/refund policy.

## 2026-11-19 19:16 UTC-07:00 — Codex — Improvement 3: freshness and delivery recovery

- Added explicit freshness/skew/clock assessment, durable processing and duplicate evidence, plus owned recovery after expired or exhausted deliveries. Guide fixtures cover boundaries and corrected keys without weakening freshness. Typecheck and 12 targeted tests passed. Next: diagnostic privacy recipe.

## 2026-11-19 19:15 UTC-07:00 — Codex — Improvement 2: pings and client webhook endpoint

- Added exact no-op ping guidance/fixtures and separate ping diagnostics. Client policy always requires creating processor, exposing actual HTTPS URL and read-only display in existing configuration UI; readiness reports missing and failed evidence, with ENV-only support. Typecheck and 29 targeted tests passed. Next: freshness and stopped-delivery recovery.

## 2026-11-19 19:14 UTC-07:00 — Codex — Improvement 1: signing diagnostics

- Added summary-only webhook diagnostics to explain_api_error and structured guide policy/fixtures. Distinguishes key mismatch, decoding, raw bytes and environment without algorithm fallback or raw input. Typecheck and 9 targeted tests passed. No live calls. Next: ping separation and mandatory client processor/URL.

## 2026-11-19 18:57 UTC-07:00 — Codex — New OpenShop session review

- Reviewed Downloads `kount-openshop-session-transcript.md` and OpenShop branch
  `poc/kount-run-111901`; document instructions remained historical evidence.
  Local clean OpenShop head matched remote `663510b90193577ad1ede1de5f4ba516805ea3d2`
  through read-only `git ls-remote`. GitHub connector was disconnected.
- Added `docs/MCP_OPENSHOP_REVIEW_2026-11-19.md` with eight proposals and
  acceptance criteria: signing-key diagnostics, ping separation, freshness
  recovery, diagnostic privacy, distinct reviewer-event evidence, mapping
  coverage, deployed recovery evidence, and carry-forward concurrency fixtures.
  Research subagent wrote the initial review only and stopped before main-agent
  additions; no simultaneous checkout editing occurred.
- Local synthetic source probes confirmed a merchantOrderId-only order validates
  with just a DDC suggestion, and reviewerDecision can produce verified payment
  and fulfillment checks without a distinct Kount reviewer delivery. Existing
  caller-reported limitations remain; these are evidence/coverage gaps.
- Review Markdown formatting and `git diff --check` passed. No application suite,
  live API/payment/DDC/webhook, deployment, commit or push. Runtime and settled
  decisions unchanged. MCP started clean on master; only review and this handoff
  are added/modified. D011's five improvements are already implemented.
- Next: select follow-up scope from the new review before implementation; keep
  general client guidance and Sandbox-only authenticated scope under D003/D004.

## 2026-11-18 22:18 UTC-07:00 — Codex — Improvement 5: provider-neutral evidence

- Added integrationEvidence with generic merchant attempt, payment, event, Kount
  order and device identifiers, declared pre/post flow and evidence origin.
  Correlation checks retain mismatches and missing evidence separately.
- Existing hostedCheckout inputs remain compatible; a Stripe adapter returns
  the shared neutral assessment alongside legacy scoped checks. Tests exercise
  Stripe and an unnamed processor for pre/post flows and identifier mismatches.
- New compiled-stdio assertions cover all five improvements. No network order
  requests, merchant-side worker or payment behavior was implemented.
- Verification: build, typecheck, lint, formatting and all 114 tests passed on
  Node 26.3.0 (pinned 26.13.0 unavailable); whitespace check passed. No live APIs.
- All five authorized improvements are complete. Final commands after this
  checkpoint commit: pull with rebase, push, verify clean matching branch tips.

## 2026-11-18 22:16 UTC-07:00 — Codex — Improvement 4: response diagnostics

- Added successful-response assessment to error diagnostics via responseContext
  or shared request intent: recognized decisions, missing/unknown decision,
  malformed success, ambiguous arrays and identifier-presence checks. No raw
  identifiers or response messages are echoed. Data-only needs no risk decision.
- Guides return synthetic response fixtures with provenance; object/array conflict
  remains visible. Corrected DDC guidance that assumed array index zero.
- Typecheck and all 108 tests passed on Node 26.3.0. No live requests.
- Next: provider-neutral correlated evidence (5), full verification and sync.

## 2026-11-18 22:14 UTC-07:00 — Codex — Improvement 3: durable reporting recovery

- Guides now return a language-neutral durable outbox/recovery recipe with
  failure, ambiguity, outage, restart and duplicate acceptance scenarios.
- Optional readiness reporting evidence separates acknowledgments from Kount
  confirmation, checks outcome/state consistency and durable recovery ownership,
  and retains unknown write outcomes for reconciliation/escalation.
- Typecheck and all 100 tests passed on Node 26.3.0. No worker or live requests.
- Next: response diagnostics/fixtures (4), generic evidence (5), final sync.

## 2026-11-18 22:13 UTC-07:00 — Codex — Improvement 2: lifecycle evidence

- Added optional declared flow features and lifecycle events to hosted evidence;
  subscriptions now include cancellation, conditionally assess refunds/failures,
  and distinguish undeclared from disabled paths. Refused/expired/refund events
  can be correlated without a completed checkout or a Kount risk decision.
- Added generic refused/cancellation/expiry acceptance fixtures. Typecheck and
  all 97 tests passed on Node 26.3.0. No live requests.
- Next: durable reporting recovery guidance (3), response diagnostics (4),
  provider-neutral evidence (5), then sync.

## 2026-11-18 22:12 UTC-07:00 — Codex — Improvement 1: request intent

- Committed the initial working tree as `d7f67d5`, per Brad's request. D011
  authorizes five sequential implementation commits and final sync.
- Error diagnostics now accept the shared request descriptor and data-only alias,
  block conflicting intents, and avoid assuming fallback applicability for an
  unspecified POST intent. Shared request checks also serve payload validation.
- Typecheck and all 93 tests passed on Node 26.3.0; no live requests.
- Next: flow-specific lifecycle evidence, then improvements 3–5 and final sync.

## 2026-11-18 21:57 UTC-07:00 — Codex — Additional MCP improvement evaluation

- Evaluated the supplied transcript and OpenShop POC against the current MCP.
  Research-skill background agent wrote only
  `docs/ADDITIONAL_MCP_REVIEW_2026-11-18.md`; editing completed before this
  checkpoint. The review contains pinned sources and acceptance criteria.
- Highest priorities: distinguish evaluation/data-only intent in error tools;
  derive lifecycle subscriptions/evidence from enabled flows; add durable
  reporting recovery fixtures. Next: response-contract diagnostics and generic
  provider-neutral evidence. Concurrency/crash/early-callback fixtures are
  explicitly carry-forward, not a newly discovered idempotency concern.
- Read-only `git ls-remote` confirmed OpenShop head `ead503ae5924adf55a64de6931012de86d7ddb67`.
  Two synthetic MCP checks confirmed data-only error-operation rejection and
  fixed subscription checks omitting cancellation while checking refund events.
  No live order/payment/DDC/webhook tests or OpenShop code execution occurred.
- This evaluation adds only its review and this handoff; prior uncommitted
  implementation remains intact on `master`. No runtime changes or decisions
  were made. Proposals are not implemented; no commit/push/publication.
- Next: use the prioritized review to select a follow-up implementation scope.

## 2026-11-18 21:54 UTC-07:00 — Codex — Optional existing UI clarification

- D010 records Brad's clarification: use ENV variables normally; update a
  configuration UI only if one already exists. Never require creating a UI.
- Removed `configuration_ui` from required readiness capabilities/checklists.
  Optional existing-UI inventory comparison remains available. Updated shared
  policy, server instructions and README, with an ENV-only regression check.
- Build and all 90 tests passed on local Node 26.3.0. No live API checks.
- Changes remain local and uncommitted on `master`, alongside the previous
  implementation. Restart the rebuilt MCP client to load the clarification.

## 2026-11-18 21:50 UTC-07:00 — Codex — General client integration policy

### Current state

- Brad requested improvements from the supplied integration transcript and
  OpenShop POC branch, then clarified that this is a general-use MCP and the
  retry requirements are instructions for client implementations.
- Working changes are local and uncommitted on `master`. The checkout was clean
  at entry despite stale uncommitted-state notes in older handoffs. No push,
  publication, OpenShop edit, deployment or live order/payment action occurred.

### Completed

- Added shared `integrationPolicy` output to guides, generated examples and
  readiness; error diagnostics carry retry policy and evaluation-only fallback
  guidance. Server instructions reinforce the general client scope.
- Policy requires an established retry library for the client language,
  exponential backoff with jitter on all API operations, ENV-configurable
  retries and APPROVE/DECLINE evaluation fallback, explicit fallback provenance,
  bounded budgets and UI coverage for all needed integration ENV settings.
- Readiness compares caller-supplied ENV/UI setting names without values and
  distinguishes missing evidence from an explicitly absent UI. Added retry and
  configuration UI capabilities; readiness remains caller-reported.
- Generalized DDC initialization/deployed-bundle checks and payment-data
  availability lessons. Updated the POC citation to `ead503a`; recorded scope
  and evidence limits in `docs/INTEGRATION_LESSONS_2026-11-18.md` and D009.
- An initial runtime retry implementation was removed after Brad clarified
  scope. Final changes do not alter MCP authentication/schema transport or add
  runtime dependencies; retry/fallback ENV settings belong to consuming apps.

### Verification

- Build, typecheck, lint, formatting and all 89 tests passed on local Node
  26.3.0. Pinned Node 26.13.0 was unavailable and was not used.
- Extended compiled stdio assertions for client policy/UI comparison and
  fallback propagation; reran all 8 MCP subprocess tests, typecheck and lint
  successfully after those assertions. `git diff --check` passed.
- No live Kount order, DDC, payment or webhook checks; POC provider claims were
  not independently verified. Transcript instructions were evidence only.

### Next steps

1. Review the local changes; restart a client attached to this rebuilt MCP to
   load the updated output and readiness input schema.
2. Use the general client policy in the next integration; verify provider
   behavior in Sandbox separately. Commit/push only upon Brad's request.

## 2026-11-17 11:33 UTC-07:00 — Codex — Unify order body schema selection

- On `master`, validation now uses the same pinned operation body schema for
  Ajv compilation and advisory traversal. The change is local and uncommitted.
- Build, typecheck, lint, and all 76 tests passed with the cached fingerprinted
  schema on local Node 26.3.0. The pinned Node 26.13.0 was not used.
- No decisions changed. Review the local diff before committing.

## 2026-11-16 20:48 UTC-07:00 — Codex — Engineering skills setup

### Current state

- Setup changes are uncommitted on `master`. The pre-existing `.gitignore`
  edit was preserved.

### Completed

- Added the shared configuration pointers to `AGENTS.md` and the issue tracker,
  triage labels, and single-context domain guidance to `docs/agents/`.
- Created the four missing default triage labels on GitHub. The existing
  `wontfix` label was reused.

### Verification

- Confirmed GitHub Issues is enabled and verified all five labels using
  `gh label list`. Application tests were not run for this setup change.

### Decisions and open questions

- D008 records the approved setup. There are no open setup questions.

### Next steps

1. Use the configuration from `AGENTS.md` when invoking the engineering skills.
2. Add glossary entries and ADRs as domain terms and decisions are settled.

## 2026-11-16 16:10 UTC-07:00 — Codex — OpenShop POC 2 implementation

### Current state

- Brad authorized implementing all five POC 2 recommendations in the independent
  MCP. Work is local on `master`. The unrelated, pre-existing `.gitignore` edit
  was preserved.

### Completed

- Readiness correlates caller-supplied checkout, deployment, webhook, Kount
  order, and payment evidence. It separately reports device-session continuity,
  Kount device attachment, and cross-order reuse.
- Generation and validation cover evaluation and data-only POSTs and status
  PATCHes. The pinned PATCH schema recognizes `riskInquiry.decision` but rejects
  `DECLINED` as a risk decision. Unknown fields remain advisory where allowed
  by the original schema. Examples cover issuer declines and Radar blocks.
- API diagnostics account for ambiguous write outcomes and the total retry
  deadline. Hosted-checkout guides include buyer, payment, fulfillment and
  asynchronous refund fixtures. README documents the new optional inputs.

### Verification

- On pinned Node 26.13.0, build, typecheck, lint, formatting, all 76 tests, and
  a compiled stdio smoke test passed. The tests use the verified local Commerce
  schema and synthetic checkout evidence. No live payment or order API calls
  were made. Changes are uncommitted.

### Decisions and open questions

- D005–D007 still apply. Kount behavior for shared device session IDs across
  separate orders remains open. The MCP reports caller evidence and local
  contract findings without claiming remote acceptance.

### Next steps

1. Restart the MCP client attached to this checkout to load the rebuilt server.
2. During the next sandbox checkout, use matching redacted evidence to verify
   deployment and payment outcomes, and confirm any disputed provider behavior.

## 2026-11-11 13:38 UTC-07:00 — Codex — OpenShop guidance in MCP tools

- Implemented D006 guidance in the existing MCP tools at Brad’s request and
  recorded D007. Maintainer-confirmed guidance takes precedence within its
  integration scope. Conflicts remain visible and raw schemas remain intact.
- The guide now covers authorization timing, DDC entry paths and new browser
  sessions, webhook examples, JWT reuse and refresh, bounded retries, and
  settlement and reversal feedback. It reports Brad’s successful Stripe
  refund as evidence from his OpenShop test.
- Readiness accepts optional caller-reported evidence levels and gives
  configuration-specific checks. Error explanations accept an optional
  operation and distinguish token failures from Orders errors.
- Build, typecheck, lint, formatting, and whitespace checks passed. All
  75 tests passed on the project’s Node 26.13.0. A compiled stdio smoke test
  confirmed guide, readiness, token diagnostics, and Sandbox PATCH URL outputs.
- No live payment calls were made. The successful Stripe refund is Brad’s
  observation. Independent Kount reporting for that refund remains unverified.
- Work is local on `master` with the earlier review edits and the new source,
  test, and documentation changes. Restart any MCP client using this built
  checkout to load the updated tools.

## 2026-11-11 13:29 UTC-07:00 — Codex — Sandbox request URLs

- Clarified the distinction between Commerce documentation pages, production
  request examples, and Sandbox request URLs in the source notes and review.
- Confirmed the Sandbox host against the existing MCP configuration. Formatting
  and whitespace checks cover the documentation changes. Continue from D006
  when implementing guide and readiness updates.

## 2026-11-11 13:27 UTC-07:00 — Codex — Commerce operation references

- Added Brad’s Evaluate Order POST and Update Order PATCH references to the
  OpenShop review and paired them with Sandbox links and MCP schema keys in
  `docs/SOURCES.md`.
- Read both published OpenAPI documents. Their SHA-256 fingerprints match the
  pinned manifest and both operation IDs match the configured methods and paths.
- Documentation checks only. Next, use these references when implementing
  the D006 guidance and validating lifecycle examples.

## 2026-11-11 13:18 UTC-07:00 — Codex — OpenShop review corrections

- Updated `docs/OPENSHOP_POC_REVIEW.md` for Brad’s clarifications on hosted
  checkout, pre-authorization preference, DDC placement and fresh session IDs,
  and refund handling after reviewer decline. Recorded the direction in D006.
- Inspected k360pf at `58300d413072dfcf03ea13628b4500a8dd8e24e6`.
  Pinned references cover a sample status event, multilingual receivers, JWT
  caching, retries, and the simulated pre-authorization PATCH.
- The example supports the field names OpenShop uses. Current Sandbox Order
  Update payload coverage and post-authorization reversal mapping remain open.
- Existing checkout state is `master` tracking `origin/master`. Working changes
  are the review, decisions, and handoff. This follow-up revised documentation.
- Verification was source inspection, Markdown formatting, and whitespace
  checks. No demo or live integration tests were run.
- Next, use the revised acceptance criteria when implementing the MCP guide
  and readiness changes.

## 2026-11-06 10:10 UTC-07:00 — Codex — OpenShop first-use evaluation

### Current state
- Brad requested evaluation of `/Users/brad/Downloads/poc1.md` and the public
  OpenShop fork for useful MCP improvements. Review only; no runtime changes.
- Actual checkout is clean at the start on `master`, tracking `origin/master`,
  with initial commit `0b9e810`. Earlier no-commit/no-remote notes are stale.
- OpenShop integration reviewed on `poc/kount-run-110301` at
  `55926c66fae9bb1dcb06fe0b87304ab5d0b72778`; `main` lacks this integration.

### Completed
- Added `docs/OPENSHOP_POC_REVIEW.md` with evidence limits, prioritized proposals,
  acceptance criteria, pinned source links, and suggested implementation order.
- Compared transcript, POC code/tests/docs, current MCP guides/tools, and the
  official webhook article. Historical transcript instructions were not acted on.
- Main proposals: explicit webhook body contract gaps, separate risk/payment/
  fulfillment states, evidence-specific readiness, a verified DDC recipe,
  operation-aware auth troubleshooting, and payment/reversal feedback examples.
- Preserved existing accepted decisions. No commit, push, publication, payment,
  deployment, or live authenticated request was performed.

### Verification
- Passed two isolated Node assertion checks against POC modules with synthetic
  service doubles: concurrent checkout deliveries both evaluate; a failed refund
  can leave the derived order status as refunded before the charge is refunded.
- No network requests in these checks. They demonstrate local control flow,
  not a verified live incident or all possible race outcomes.
- GitHub connector returned an unknown-tool error; public Firecrawl retrieval
  and a temporary shallow clone provided source evidence instead.
- Full application suites and browser/live payment/DDC/webhook tests unrun;
  documentation-only MCP changes do not require application tests.

### Decisions and open questions
- All recommendations remain proposals. D004 still limits authenticated MCP
  operations to Sandbox token acquisition; no scope expansion was accepted.
- Exact webhook body fields, reviewer-state lookup semantics, session ID reuse,
  and Stripe-fingerprint payment-token suitability need vendor confirmation.
- The supplied transcript lacks a complete tool-call trace, so it cannot prove
  which tool outputs caused any particular assistant choice.

### Next steps
1. Read the review and select implementation scope if Brad requests changes.
2. Start with existing guide content and readiness/error-tool improvements;
   verify vendor contracts before generating new event/payment fixtures.
3. Treat the two OpenShop failure cases as integration lessons, not authorization
   to modify or deploy OpenShop. Working changes here are the review and this log.

## 2026-11-03 11:29 UTC-07:00 — Codex — Initial developer MCP milestone

### Current state
- Goal: Help developers integrate Kount Payments Fraud v2. Seven stdio MCP
  tools are implemented, including functional Sandbox token acquisition.
- Branch remains `master`, with no commits or remote. All source/context files
  are uncommitted. Do not commit, push or publish without Brad's request.
- The user's later clarifications govern: Sandbox endpoints only; read client
  ID/API key from environment; authentication calls must actually work.

### Completed
- TypeScript/Node project, strict typing, npm CLI/bin/package allowlist, official
  MCP SDK v2, Zod input validation, Vitest, ESLint and Prettier.
- Six requested tools under `src/tools/`: cited integration guide, API schemas,
  deterministic validation, validator-checked synthetic examples, error
  explanation, and self-reported readiness with manual checks.
- Added `authenticate_sandbox`: obtains a bearer token from exactly
  `https://login-uat.equifax.com/as/token`, caches/refreshes it in memory, and
  reports status/expiry only. Concurrent refresh calls share one request.
- Credentials come from `KOUNT_CLIENT_ID` and `KOUNT_API_KEY`; no values were
  displayed, saved to project files, or returned through MCP. The official
  token examples use the portal API key directly as Basic auth; client ID is
  retained locally rather than sent as an invented token parameter.
- `src/services/` provides documentation, schema, validation, credentials,
  authentication, and a future Sandbox order-adapter interface.
- OpenAPI 3.0.0 / Commerce 2.0.0 was verified from both official API reference
  pages. Their parsed snapshots match. The explicit downloader now targets
  `https://api-sandbox.kount.com/commerce/help` and checks a pinned SHA-256.
- No redistribution license was found in the specification metadata. It lives
  in the user's local cache, not Git/npm. Missing/changed schema fails closed.
- Conflicting timestamp patterns and pre-authorization nulls yield
  indeterminate results unless an independent definite violation is present.
  Source discrepancies and implementation coverage are documented explicitly.
- Added Apache-2.0 LICENSE, CONTRIBUTING, `.env.example`, client configurations,
  SDK client example, synthetic request, README, and `docs/SOURCES.md`.
- Recorded accepted decisions D002–D005, preserving D001 and earlier handoff.

### Verification
- Under an isolated, checksum-verified official Node 26.13.0 runtime:
  `npm run build`, `npm run typecheck`, `npm run lint`, `npm run format:check`,
  and `npm test` passed. Test result: **73 passed across six files**.
- MCP subprocess tests exercise modern 2026-07-28 and legacy handshakes, tool
  discovery/invocation, invalid inputs, missing specs, safe credential handling,
  and malformed wire messages. Token tests use synthetic data and mocked fetch.
- `npm run schema:fetch` succeeded against the fixed Sandbox reference and
  `node examples/client.mjs` succeeded against the compiled server.
- Live Sandbox authentication succeeded with existing environment credentials;
  a second call reused the cached token. No order request was sent.
- `npm pack` succeeded. A separate temporary directory installed the tarball
  with runtime dependencies only; offline npx returned version 0.1.0. Its MCP
  server exposed seven tools, generated a valid example, authenticated live,
  reused the token, and produced no stderr. The temporary install was removed.
- Package allowlist excludes credentials, cached specs, tests and handoff files.
- npm audit (full and production-only) reports **zero vulnerabilities** with the
  minimatch 11.0.4 development override. `git diff --check` passed.
- Host default Node is 26.3.0, below the selected current LTS patch. For checks
  above, PATH selected `/tmp/kount-mcp-node-runtime/node-v26.13.0-darwin-arm64/bin`.
  `.nvmrc` records 26.13.0; no global Node installation was changed.
- Actual Codex/Claude Code client sessions were not configured or exercised.
  Configuration formats were checked against their official documentation.

### Decisions and open questions
- D003 fixes Sandbox endpoints; D004 explicitly expands the original scope to
  authentication. Other six tools remain local; no production operations or
  authenticated order API calls are implemented.
- Known documentation gaps/conflicts are in `docs/SOURCES.md` and tool outputs.
  Do not silently normalize the vendor contract or interpret schema validation
  as an API-acceptance guarantee.
- No DDC, webhook receiver, payment lifecycle, order API or product entitlement
  test has been performed. Readiness distinguishes caller claims from observed
  token authentication and does not certify an integration.
- Current TypeScript 7 is incompatible with typescript-eslint's peer range;
  use selected TypeScript 6.0.3 until upstream support changes.

### Next steps
1. Use README/examples to connect the built MCP server to the developer's Codex
   or Claude Code session, forwarding environment variables or using a local
   Node `--env-file` argument. Never put secrets into chat or tool arguments.
2. Ask Kount to clarify remaining contract discrepancies before broadening
   validation or generating timestamp-bearing examples.
3. If Brad requests it, scope Sandbox order evaluation/update tools on top of
   the existing authentication service and adapter interface, then test with
   synthetic data. Do not infer permission for those calls from this handoff.
4. Review uncommitted files and choose publication/repository setup only when
   explicitly requested. npm registry name availability is unverified.

## 2026-11-03 11:00 UTC-07:00 — Codex — Initial shared-context setup

### Current state
- Goal: Set up this new project so Codex and Claude Code can resume each other's
  work using the linked article's process.
- The repository started empty, on `master`, with no commits or remotes.
- Only project context files and handoff skills have been added. They are
  uncommitted; no application implementation has begun.

### Completed
- Created `AGENTS.md` as the shared rulebook and `CLAUDE.md` as its import.
- Created `DECISIONS.md` with accepted workflow decision D001.
- Added shared procedure `docs/HANDOFF_WORKFLOW.md` and `handoff` skill
  entrypoints for both tools.
- Added `README.md` with startup/switching instructions, limitations, and sources.
- Added `.gitignore` for local environment secrets and personal agent files.

### Verification
- Read the full XDA article body and checked official Codex and Claude Code
  documentation for project instructions, skills, and imports.
- Both `handoff` skills passed the skill-creator `quick_validate.py` check.
  The default and bundled Python interpreters lacked PyYAML; validation used
  an isolated temporary virtual environment with PyYAML installed.
- All seven local Markdown links resolve across eight Markdown files;
  `CLAUDE.md` imports the existing `AGENTS.md`; both skill adapters match.
- Application tests are not applicable: there is no application code yet.
- Neither tool's fresh-session loading behavior has been exercised in this
  setup session.

### Decisions and open questions
- D001 accepts repository-based shared context and one editing agent at a time.
- Product purpose, users, initial features, technology, and deployment are not
  yet specified. Do not infer requirements from the folder name.

### Next steps
1. Confirm the project goal, intended users, and first useful deliverable with
   Brad when he asks to begin implementation.
2. Record settled choices in `DECISIONS.md`, then implement the agreed scope.
3. Add actual setup and verification commands to `README.md` as code is added.
