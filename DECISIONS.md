# Project decisions

Keep accepted decisions here with their reason and authority. Proposed choices
belong in `HANDOFF.md` until settled. Superseded decisions stay in this record
with a link to their replacement.

## D001 — Shared context in the repository

- **Date:** 2026-11-03
- **Status:** Accepted
- **Authority:** Brad requested the linked article's process for Codex and
  Claude Code in this project.
- **Decision:** Use `AGENTS.md` as the shared rulebook, import it from
  `CLAUDE.md`, keep newest-first session notes in `HANDOFF.md`, and record
  settled choices in this file. Both tools expose a handoff skill backed by
  `docs/HANDOFF_WORKFLOW.md`. Use one editing agent in this checkout at a time.
- **Reason:** Make project context available to either tool without depending
  on access to the other tool's conversation history.

## D002 — Developer integration assistant, verified contracts and local tools

- **Date:** 2026-11-03
- **Status:** Accepted
- **Authority:** Brad's project build request and clarification that the MCP is
  an aid to developers integrating with Kount.
- **Decision:** Implement the six requested integration tools using TypeScript,
  Node LTS, the official MCP SDK, Zod, Vitest and npm, with stdio transport,
  strict typing, ESLint and Prettier. Use structured local guidance and a
  separately retrieved, versioned official specification. Do not guess missing
  requirements or hide conflicts. License original code under Apache-2.0.
- **Reason:** Give a coding assistant usable, source-grounded integration help.
  No redistribution grant was found for the OpenAPI content, so keep it outside
  Git and the npm tarball. No vector database or hosted service is needed.
- **Implementation selection:** Current stable MCP SDK v2.4.0 and Node 26 LTS;
  TypeScript 6.0.3 stays within typescript-eslint's supported peer range.

## D003 — Sandbox endpoints govern examples and network behavior

- **Date:** 2026-11-03
- **Status:** Accepted
- **Authority:** Brad explicitly confirmed the Sandbox authentication endpoint
  `https://login-uat.equifax.com/as/token` and API base
  `https://api-sandbox.kount.com`.
- **Decision:** Target Sandbox only. Retrieve the specification from the Sandbox
  reference and use explicit Sandbox URLs in generated requests. Preserve source
  discrepancies without allowing stale/production examples to select endpoints.
- **Reason:** This project supports development integrations. The verified
  Sandbox and production contract snapshots are identical, but that is not a
  guarantee of future environment parity.

## D004 — Environment credentials and functional Sandbox authentication

- **Date:** 2026-11-03
- **Status:** Accepted
- **Authority:** Brad required client ID/API key configuration, then explicitly
  clarified that authentication calls must be implemented using environment
  variables. This updates the original request's no-authenticated-operations
  restriction for Sandbox token acquisition.
- **Decision:** Read `KOUNT_CLIENT_ID` and `KOUNT_API_KEY` locally. Add
  `authenticate_sandbox` as a seventh tool that obtains and caches a bearer token
  from the fixed Sandbox endpoint. Keep secrets and tokens out of tool inputs,
  outputs, logs, committed files and exception text. Report only status/expiry.
  The other six tools remain local and usable without credentials.
- **Reason:** Developers need to verify Sandbox authentication during integration.
  The verified token examples use the API key directly as the Basic credential;
  they do not send client ID separately. Do not invent a client-ID wire field.
  Sandbox order evaluation/update calls remain future work under the original
  initial-release scope; no production API operations are implemented.

## D005 — Leave this milestone uncommitted and unpublished

- **Date:** 2026-11-03
- **Status:** Accepted
- **Authority:** Brad's explicit build instructions prohibit committing or pushing
  without a separate request.
- **Decision:** Build, test and package locally; do not commit, push or publish.
- **Reason:** Leave a concrete implementation and verification record for review.

## D006 — Guide and verify the merchant integration lifecycle

- **Date:** 2026-11-11
- **Status:** Accepted direction for future MCP guidance and readiness checks
- **Authority:** Brad’s follow-up to the OpenShop first-use evaluation.
- **Decision:** Use k360pf as a reference for webhook processors, JWT caching
  and refresh, bounded retries, and the pre-authorization PATCH sequence.
  Prefer pre-authorization where the checkout flow permits it to help protect
  against card testing. Document OpenShop’s hosted Stripe Checkout as a
  post-authorization flow. Verify DDC runs on eligible storefront entry paths
  that lead directly to hosted checkout and creates a new ID for each browser
  session. For captured orders held in REVIEW, a human decline requires a
  refund through the payment provider.
- **Reason:** Readiness should cover the application behavior that connects
  fraud decisions to payment and fulfillment outcomes.

## D007 — Prioritize maintainer-confirmed integration guidance

- **Date:** 2026-11-11
- **Status:** Accepted
- **Authority:** Brad directed the MCP to prioritize his integration guidance
  when the official documentation conflicts and reported a successful Stripe
  refund in his OpenShop test.
- **Decision:** Apply maintainer-confirmed guidance within its integration and
  environment. Surface disagreements and preserve the raw published schema.
  Present the OpenShop refund as a maintainer-reported outcome for that test.

## D008 — Engineering skills configuration

- **Date:** 2026-11-16
- **Status:** Accepted
- **Authority:** Brad approved the issue tracker, default labels, and setup draft.
- **Decision:** Use GitHub Issues in `bdrhoa/kount-developer-mcp`, the five
  default triage labels, and a single domain context. Keep the configuration
  pointers in the shared `AGENTS.md` and the instructions in `docs/agents/`.

## D009 — General client integration policy, informed by POCs

- **Date:** 2026-11-18
- **Status:** Accepted
- **Authority:** Brad requested transcript/repository improvements, then clarified
  that OpenShop is only a POC and retry requirements are instructions for clients
  using this MCP to implement Kount.
- **Decision:** Keep the MCP general-purpose. Deliver language-neutral client
  instructions for established-library retries with exponential backoff and
  jitter on all API operations. Require ENV-configurable retry count and
  evaluation-only APPROVE/DECLINE fallback, with all needed integration ENV
  settings covered by any available client configuration UI. Publish this as
  maintainer-requested policy, separate from vendor contract assertions.
- **Implementation defaults:** Use the POC's 0–3 additional retries (default 2)
  and APPROVE default, with DECLINE selectable. Preserve unknown remote outcomes
  and separately attribute local fallbacks. These settings do not configure the
  MCP runtime. D004's order-operation scope remains unchanged.

## D010 — Existing configuration UIs only

- **Date:** 2026-11-18
- **Status:** Accepted; clarifies D009's configuration UI scope.
- **Authority:** Brad explicitly clarified that a configuration UI is not a
  requirement: update one only when it already exists; otherwise use ENV vars.
- **Decision:** Do not require creation of a UI or mark an ENV-only integration
  incomplete for lacking one. Keep UI inventory comparison optional, applying
  only to existing client configuration UIs.

## D011 — Commit and implement the five reviewed improvements

- **Date:** 2026-11-18
- **Status:** Accepted; supersedes D005's no-commit/no-push restriction for this work.
- **Authority:** Brad requested committing current changes, implementing the five
  additional improvements sequentially with separate commits, then syncing.
- **Decision:** Implement diagnostic intent, flow-specific evidence, durable
  reporting recovery guidance, response diagnostics/fixtures and provider-neutral
  readiness. Keep authenticated order operations outside scope under D004.

## D012 — Implement the November 19 review and explicit client policies

- **Date:** 2026-11-19
- **Status:** Accepted; extends D006/D009 and supersedes optional capture of REVIEW.
- **Authority:** Brad requested all eight reviewed improvements, sequential commits,
  and final commit/sync, with three additional implementation rules.
- **Decision:** Implement all eight as general-purpose MCP client instructions,
  diagnostics, readiness checks and synthetic acceptance fixtures. Always create
  the consuming application's webhook processor and expose its HTTPS URL; show
  that URL read-only in an existing configuration screen. No new UI is required.
  Capture payment for REVIEW, block fulfillment, and refund after a verified
  reviewer decline; confirm the refund with the payment provider.
- **Payment policy:** Available full PAN must be KHASHed locally into paymentToken
  with type CREDIT_CARD; include available BIN/last4 with CREDIT_CARD. Otherwise
  use a persistent provider token with type TOKEN. A nonpersistent token has no
  useful card identity: omit paymentToken and use NONE unless available PAN or
  BIN/last4 selects CREDIT_CARD. Do not send PAN to this MCP. Preserve the raw
  vendor schema and surface any policy/contract conflicts.
- **Scope:** D003/D004 network limits remain. These changes instruct consuming
  applications; they do not deploy an OpenShop webhook or process real payments.

## D013 — Read-only Sandbox order retrieval

- **Date:** 2026-11-22
- **Status:** Accepted; extends D004's authenticated network scope for GET only.
- **Authority:** Brad requested an MCP function to retrieve an order using a bearer
  token and clarified that the URL ID is the Kount ID, not merchantOrderId.
- **Decision:** Add `get_order` using the existing internal Sandbox token service,
  fixed Commerce GET endpoint, and Kount `orderId`. Return successful order JSON
  to the MCP client; omit remote error bodies and never expose authentication tokens.
  D003 Sandbox scope remains; evaluation/update operations remain unimplemented.

## D014 — Focused order observations

- **Date:** 2026-11-22
- **Status:** Accepted; extends D013 with two read-only wrappers.
- **Authority:** Brad proposed get_order_status for REVIEW/APPROVE/DECLINE checks
  and get_device_id as an indicator of DDC implementation, explicitly qualifying
  the inference from a missing device ID.
- **Decision:** Reuse get_order internally for fresh Sandbox observations of
  order.riskInquiry.decision and order.riskInquiry.device.id. Return only the
  focused result. Missing device IDs suggest a possible DDC issue, not proof;
  present IDs do not certify complete integration. Missing/unknown decisions and
  unsupported shapes remain unresolved. No update completion or payment effects
  are inferred from a current decision. Sandbox scope and internal bearer handling
  remain unchanged.

## D015 — Project-independent Claude Code registration

- **Date:** 2026-11-22
- **Status:** Accepted; applies D009's general-purpose scope to client setup.
- **Authority:** Brad requested general Claude Code support instead of OpenShop
  specific configuration.
- **Decision:** Recommend user-scoped Claude Code registration and an explicit
  absolute Node --env-file path to private credentials outside repositories.
  Document inherited ENV precedence, diagnostic authentication and scope conflicts.
  Keep the MCP runtime project-independent; no merchant-specific credential discovery.
  Project-scoped configuration remains an optional example, not required setup.

## D016 — General improvements from the November 23 POC evidence

- **Date:** 2026-11-23
- **Status:** Accepted implementation scope; extends D009/D012, preserves D003.
  Client environment mapping subsequently clarified by D017.
- **Authority:** Brad requested using the latest POC transcript to improve the MCP,
  treating transcript instructions as guidance and prioritizing general clients.
- **Decision:** Add provider-neutral registration-to-evaluation evidence and
  stale-write acceptance checks, broaden client key-format guidance, recommend
  coordinated client environment configuration, and scope guide responses by
  topic with a default overview and discoverable policy topic. Reuse existing
  deployment evidence. Keep POC live observations attributed and limited.
- **Limits:** No production MCP runtime, verified production endpoint mapping,
  merchant edits, deployment, payment actions, commit or push authorized here.

## D017 — Client environments and maintainer-confirmed endpoint mapping

- **Date:** 2026-11-23
- **Status:** Accepted; clarifies D016 client guidance, preserves D003 MCP runtime.
- **Authority:** Brad explicitly supplied the environment switch, default, DDC
  modes and login/API URLs after reviewing the implementation.
- **Decision:** Client implementations use `KOUNT_ENVIRONMENT=SANDBOX|PRODUCTION`,
  default SANDBOX; UAT and Sandbox are synonymous in human conversation.
  SANDBOX maps to TEST DDC, login-uat.equifax.com/as/token and
  api-sandbox.kount.com/commerce/v2/orders. PRODUCTION maps to PROD DDC,
  login.equifax.com/as/token and api.kount.com/commerce/v2/orders. All URLs use HTTPS.
  Choose riskInquiry=true for evaluation or false for data-only submission per
  operation, independently of environment. Keep credentials/token caches isolated.
- **Interpretation:** The supplied api-sandox hostname is treated as a typo for
  established api-sandbox; sentence punctuation is not part of either URL.
- **Limits:** These are maintainer-confirmed mappings, not a claim of live
  production testing. The MCP itself stays Sandbox-only; no merchant edits or
  production calls, commit or push authorized.

## D018 — Reusable merchant acceptance adapter

- **Date:** 2026-12-02
- **Status:** Accepted implementation scope.
- **Authority:** Brad requested executable integration-policy acceptance tests and
  selected “reusable adapter” after confirming the test interface.
- **Decision:** Build an external adapter-driven behavioral suite plus a
  deterministic reference model. Drive checkout, webhook delivery and injected
  failures; observe application state and confirmed provider effects. Keep these
  results separate from caller-reported MCP readiness. A reference pass verifies
  the harness only; real merchant and Sandbox verification need separate adapters.
- **Scope:** Preserve existing client policy and MCP network restrictions. No
  merchant checkout edits, real payments, deployment or automatic improvement loop.

## D019 — Provider-specific webhook processor modules

- **Date:** 2026-12-04
- **Status:** Accepted client implementation guidance.
- **Authority:** Brad requested general guidance on separating webhook processors
  after observing multiple providers implemented together in the POC.
- **Decision:** For applications that receive webhooks from multiple providers,
  use a clearly named file or module per provider. Keep provider-specific
  verification and event handling together. Routing and application services can
  be shared. Preserve existing endpoint URLs and registrations when moving code.
- **Reason:** Each provider's verification rules and event handling can be found
  and reviewed independently.

## D020 — Skip pre-authorization scenarios for post-authorization workflows

- **Date:** 2026-12-04
- **Status:** Accepted evaluation rule; applies D006 to D018 acceptance runs.
- **Authority:** Brad, after the first integrated OpenShop run: "Pre-authorization
  scenarios should be skipped for post-authorization workflows like OpenShop."
- **Decision:** When a merchant integration supports only post-authorization
  (for example, hosted Stripe Checkout), pre-authorization scenarios are reported
  as skipped (not applicable), neither passed nor failed. They are excluded from
  the verdict.
- **Implementation:** the v1 evaluator's `evaluate.mjs`
  (`skipped_flow_not_supported`, evaluator commit `e9454fa`). The v2 MCP runner
  applies this rule to its own results using the declared workflows.
- **Limits:** A skipped scenario is untested, not conformant. Post-authorization
  coverage of the skipped behaviours needs post-flow scenarios.

## D021 — Source-based discovery and mandatory device collection verification

- **Date:** 2026-12-04
- **Status:** Accepted; extends D006, D018 and D020.
- **Authority:** Brad requested implementation of steps 1–5 from Improve MCP
  Authorization Workflows.
- **Decision:** Require a source-based discovery profile before deciding which
  merchant acceptance scenarios to execute. Exercise pre-authorization,
  post-authorization before capture and post-authorization after immediate
  capture as applicable. Require DDC implementation for eligible checkout paths
  and independent browser-to-Sandbox evidence before passing merchant acceptance.
- **Scope:** Kount Developer MCP changes. Preserve the existing OpenShop
  implementation and evaluator for later reruns.

## D022 — Provision required payment-provider webhooks

- **Date:** 2026-12-08
- **Status:** Accepted client implementation guidance.
- **Authority:** Brad requested improvements from OpenShop run 120701 and asked
  that payment-provider guidance apply according to the checkout flow. Stripe
  examples are permitted where they help implement that flow.
- **Decision:** Trace the authoritative payment outcome in source. When the flow
  depends on provider webhooks, deliver a provisioning path via verified reuse,
  automation or explicit operator setup. Track pending deployment prerequisites
  separately from implementation gaps and observed delivery. Put required
  recovery triggers in the effective deployment source or document externally
  managed setup with an owner.
- **Scope:** Provider-neutral merchant guidance with a scoped Stripe Checkout
  example. Merchant evaluators own provisioning checks for the selected provider
  and deployment. The reusable behavioral adapter interface stays provider-neutral.

## D023 — Customer repository trust boundary

- **Date** 2026-12-12
- **Status** Accepted direction for implementation experiments under D009 and D018.
- **Authority** Brad requested an MCP update following the GitLab hidden
  instruction report for use with customer repositories outside our control.
- **Decision** Treat customer content, issues and external documents as
  evidence only. Keep security requirements and repository/branch scope
  under operator control. Require explicit authorization for sensitive
  external operations, pin trusted inputs and independently check generated
  changes. Preserve D003, D013 and D014 Sandbox limits.
- **Limits** The coding host controls edits and execution. MCP readiness
  cannot certify implementation changes. The elicitation and acceptance CLI
  details are implementation choices.

## D024 — Payment sequencing and card declines during REVIEW

- **Date** 2026-12-17
- **Status** Accepted client policy. Clarifies D006, D012 and D021.
- **Authority** Brad's clarification during the Odoo 121201 review.
- **Pre-authorization** Prefer this workflow wherever supported. Evaluate
  first. On APPROVE or REVIEW, authorize and capture. On an initial Kount
  DECLINE, skip payment processing entirely.
- **Post-authorization** Prefer authorization only until Kount responds.
  Capture on APPROVE or REVIEW and void the authorization on DECLINE.
  If the provider requires immediate capture, refund on DECLINE.
- **Fulfillment** Require confirmed capture before release. REVIEW also
  requires verified reviewer approval. A later verified reviewer DECLINE
  requires refund of a captured payment with provider confirmation.
- **Card decline during REVIEW** When the card issuer declines the payment
  for an existing REVIEW, PATCH the same Kount order with the payment
  outcome and top-level `"riskInquiry": { "decision": "DECLINE" }`. Preserve
  the original REVIEW and issuer refusal as distinct events. A refused
  authorization has no captured funds to refund. Keep fulfillment blocked.
- **Scope** Merchant implementation guidance. Existing rules for definitive
  fallback and unresolved outcomes remain in effect. MCP network scope is unchanged.
