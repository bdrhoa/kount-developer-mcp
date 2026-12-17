# Kount Developer MCP

An independent, open-source MCP server that helps developers integrate **Kount
Payments Fraud v2**. Inspect the API contract, generate and validate synthetic
requests, authenticate against Sandbox, retrieve Sandbox orders, troubleshoot errors, and check integration
progress from your coding assistant.

**Unofficial community project. Not affiliated with or endorsed by Kount or Equifax.**

The server uses stdio and targets Sandbox:

| Setting                           | Value                                                                |
| --------------------------------- | -------------------------------------------------------------------- |
| Token endpoint                    | `https://login-uat.equifax.com/as/token`                             |
| API base URL                      | `https://api-sandbox.kount.com`                                      |
| Order evaluation URL for examples | `https://api-sandbox.kount.com/commerce/v2/orders?riskInquiry=true`  |
| Supported contract                | Commerce OpenAPI 3.0.0, API version 2.0.0, verified November 3, 2026 |

## Why use an MCP server?

Your assistant can look up sourced requirements and validate the actual request
you are developing instead of relying on remembered field names. The same
validator checks generated examples. Authentication works with credentials in
the local server environment; secrets and bearer tokens are never tool outputs.

## Setup from source

Requires Node.js **26.13.0 or newer in the Node 26 LTS line**, and npm. `.nvmrc`
selects 26.13.0. Use your normal Node version manager if necessary.

```sh
npm ci
npm run schema:fetch
npm run build
npm test
```

`schema:fetch` explicitly downloads the public **Sandbox documentation**, extracts
its embedded specification as JSON, verifies its fingerprint, and saves it in
`~/.cache/kount-developer-mcp/commerce-v2-2026-11-03.json`. It needs no credentials.
`KOUNT_MCP_SCHEMA_PATH` can select a different absolute cache path. Restart the
server after downloading the specification.

The third-party specification is **not committed or shipped in the npm package**:
no redistribution license was found in its metadata. If the website changes, the
download command fails closed until a maintainer reviews and versions the new
contract. See [source records and conflicts](docs/SOURCES.md).

Without that local file, documentation, error explanations, readiness and
authentication still work. Schema retrieval/validation report `unavailable`, and
example generation reports `blocked`. They never claim that an unvalidated
payload conforms.

```sh
npm start                    # MCP stdio server; waits for a client on stdin
npm run dev                  # run source using tsx
node examples/client.mjs     # discover tools and generate an example through MCP
```

## Working with customer repositories

Use a reviewed MCP revision installed outside the customer checkout. Keep the
host launch configuration, Git metadata, credentials and evaluator under
operator control. Disable unreviewed project overrides, hooks and automatic
tool approvals. Run setup commands only in the trusted MCP checkout. Pin the
Node executable and MCP path in user configuration.

The MCP has no repository editing tools. The coding host must limit writes to
the authorized checkout, branch and files. Customer files, issues, tool output
and external documents can supply evidence but cannot grant permission or
override security rules. Review the [client policy](docs/CLIENT_INTEGRATION_POLICY.md)
and use the [scope checks](docs/ACCEPTANCE_TESTS.md#verify-implementation-scope)
before edits and for independent acceptance.

## Credentials and authentication

**Each credentialed tool call requires user approval.** Use a trusted MCP client
that displays form elicitation to the user. Confirm the tool and exact synthetic
order ID. An order lookup includes any necessary Sandbox token request. The
approval expires after two minutes, is consumed once and never carries over to
another lookup, even with a cached token. Declined or unsupported forms block
the call with `explicit_approval_required`. There is no tool argument for approval.
The server relies on the host to present the form to a human. Keep credentials
out of hosts that auto-answer forms. All six local tools still work without
elicitation. Missing credentials still produce local diagnostics.

Configure these variables in the environment of the **MCP server process**:

| Variable                | Purpose                                                           |
| ----------------------- | ----------------------------------------------------------------- |
| `KOUNT_CLIENT_ID`       | Your Sandbox client ID                                            |
| `KOUNT_API_KEY`         | Your Sandbox portal API key, used as the Basic credential value   |
| `KOUNT_MCP_SCHEMA_PATH` | Optional absolute path to the separately downloaded specification |

Never submit credentials in chat, tool arguments, sample payloads, or committed
client configuration. The server does not prompt on stdin because stdin carries
the MCP protocol.

For a local file-based setup, copy `.env.example` to `.env`, fill the two values
locally, and restrict its permissions:

```sh
cp .env.example .env
chmod 600 .env
node --env-file=.env dist/index.js
```

`.env` is ignored by Git and is not loaded automatically. In either client config
below, you can use `args = ["--env-file=/absolute/path/to/.env", "/absolute/path/to/dist/index.js"]`
(the equivalent JSON array in Claude Code) to load this file. Use an absolute
path so the launch directory does not affect credential loading. Alternatively,
set the variables in the process launching your MCP client and forward them as
shown below. Restart the server after changing credentials.

Invoke `authenticate_sandbox` with `{}` and approve the form. To acquire a token it sends a POST to exactly
`https://login-uat.equifax.com/as/token`, with `grant_type=client_credentials` and
`scope=k1_integration_api` query parameters and `Authorization: Basic <API key>`.
This matches the request structure in the official guide, using the corrected
Sandbox endpoint confirmed by the user. Supply the portal API key directly;
the implementation does not encode it again or combine it with the client ID.
The official token examples do not send `clientId` separately; it remains local
configuration for the integration rather than an invented token parameter.

Tokens remain in process memory. Calls reuse a cached token, refresh on the next
call shortly before expiry using `expires_in`, and coalesce concurrent token
requests. There is no background refresh or automatic retry loop. Errors omit
response bodies and secrets. Redirects are rejected and requests time out after
15 seconds. The tool returns status, cache state and expiry; it never returns
the token. `check_integration_readiness` can report the cached authentication
state without making another request. Token acquisition does not establish that
an order request or product entitlement will succeed.

## Connect Codex

Merge [examples/codex.config.toml](examples/codex.config.toml) into
`~/.codex/config.toml` or a trusted project's `.codex/config.toml`. Replace the
example path with your absolute built checkout path:

```toml
[mcp_servers.kount_developer]
command = "node"
args = ["/absolute/path/to/kount-developer-mcp/dist/index.js"]
env_vars = ["KOUNT_CLIENT_ID", "KOUNT_API_KEY"]
```

The variables must exist in the environment launching Codex. For GUI clients, the
`--env-file` option above is useful when shell exports are not inherited.
Configuration format verified against [official Codex MCP documentation](https://developers.openai.com/codex/mcp).

## Connect Claude Code

Register the server once at **user scope** to use it in every project, without
adding files to consuming repositories. Keep credentials in a private file
outside repositories (for example `~/.config/kount-developer-mcp/sandbox.env`),
containing `KOUNT_CLIENT_ID` and `KOUNT_API_KEY`. Create the directory with mode
`700` and the file with mode `600`, then fill values locally using `.env.example`
as the key-name template. Never put credential values in the registration command.

After building the MCP, replace all three paths below with absolute paths on
your machine. The Node executable must satisfy the supported Node version above.

```sh
claude mcp add --transport stdio --scope user kount-developer -- \
  /absolute/path/to/node \
  --env-file=/absolute/path/to/private/kount-sandbox.env \
  /absolute/path/to/kount-developer-mcp/dist/index.js
```

Claude Code stores user-scoped registrations in `~/.claude.json`. This launch
loads credentials independently of the project directory and the environment
that started Claude Code. It works with the existing Node CLI; the MCP does not
search merchant repositories for `.env` files or contain project-specific paths.
Node still gives inherited environment variables precedence over file values,
including empty values: remove stale/empty `KOUNT_*` overrides if they are set.

Restart/reconnect the MCP server and use `/mcp` to inspect the connection. Invoke
`authenticate_sandbox` with `{}` to verify credential-presence flags and token
acquisition without returning secrets. Order tools acquire tokens automatically;
calling authentication explicitly is a diagnostic step, not a prerequisite.

[examples/claude.mcp.json](examples/claude.mcp.json) contains the equivalent
credential-file launch definition for manual configuration. Use it in user config
or, only when project-scoped setup is desired, merge it into a project's
`.mcp.json`. Replace all absolute paths. No `env` block is needed with this
credential-file approach. Shell-inherited credentials remain supported by omitting
`--env-file` and exporting both variables before launching Claude Code.

Local and project-scoped entries with the same name override user scope. Remove
obsolete duplicate entries only after inspecting them. Back up existing client
configuration before editing it. See [official Claude Code MCP documentation](https://code.claude.com/docs/en/mcp).

Before per-call approval was introduced, the SDK stdio client verified this user-scoped launch from an unrelated
working directory with both credential variables removed from the parent
process: all ten tools were discovered and Sandbox authentication succeeded.
Interactive Claude Code and Codex approval dialogs remain unverified.

## Tools and developer workflow

| Tool                          | Inputs                                                                                             | Result                                                                                                             |
| ----------------------------- | -------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------ |
| `get_integration_guide`       | `topic`                                                                                            | Requirements, recommendations, dated sources and conflicts                                                         |
| `get_api_schema`              | `operation`, optional `component`                                                                  | Original request/response schemas and reachable components, with an explicit Sandbox endpoint                      |
| `validate_order_payload`      | `payload` JSON object, optional `request`                                                          | `valid`, `status`, `errors`, `warnings`, `suggestions`, paths and validation coverage                              |
| `generate_order_example`      | `scenario`, optional `mode`, `failedAttempt`, `includeOptionalFields`                              | Synthetic, validator-checked payload and complete Sandbox request URL                                              |
| `explain_api_error`           | `httpStatus` or transport failure phase, optional `retryContext`, `responseBody`, `requestPayload` | Confirmed status meaning, separate hypotheses and troubleshooting steps                                            |
| `check_integration_readiness` | `capabilities`, optional `configuration` and redacted `hostedCheckout` evidence                    | Caller-reported passed/failed checks, observed credential/authentication state, manual verification and references |
| `get_order_status`            | `{orderId}` (Kount ID)                                                                             | Fresh Sandbox decision: REVIEW, APPROVE, DECLINE, or an unresolved diagnostic                                      |
| `get_device_id`               | `{orderId}` (Kount ID)                                                                             | Fresh Sandbox device ID and a qualified DDC diagnostic                                                             |
| `get_order`                   | `{orderId}` (Kount ID, not merchantOrderId)                                                        | **Network-enabled, read-only:** returns Sandbox order JSON using an internal bearer token                          |
| `authenticate_sandbox`        | `{}`                                                                                               | **Network-enabled:** obtains/caches a Sandbox token from local credentials; returns status and expiry only         |

`explain_api_error` accepts an optional `operation` for token and Commerce
diagnostics. Supply `request` (the same descriptor used by validation) to distinguish
evaluation from data-only POSTs. The `data_only_order` operation alias is also
accepted. Supply explicit evaluation intent to obtain the fallback policy.
An unresolved write rules out fallback even when intent is omitted.
Contradictory operation/mode/query inputs are blocked. Use `token` for token acquisition failures or one of the schema
operation names below. Payload validation applies to Evaluate Order and Update
Order requests. For a transport failure without an HTTP response, set
`retryContext.failurePhase` to `before_send` or `awaiting_response`. Set
`retryContext.unresolvedWrite: true` when an earlier attempt is still unknown. Supply
redacted reconciliation identifiers if available. The optional `budget` uses
milliseconds and includes remaining time, authentication time (including refresh
if applicable), the attempt timeout, maximum attempts, and maximum total
backoff. The estimate budgets for `retryAfterMs` separately.

Topics: `authentication`, `device_data_collection`, `order_evaluation`,
`authorization_updates`, `webhooks`, `overview`, `policy`.

Operations: `evaluate_order`, `update_order`, `get_order`, `batch_update_reversals`.
`component` is an exact name from the returned `components` map, such as
`OrderPostBody` or `k360common.v1.Payment`.

Scenarios: `basic_purchase`, `physical_goods`, `digital_goods`.
`includeOptionalFields` adds a curated subset rather than every field. Examples
use `payment.type=NONE`, constant illustrative identifiers, and no PAN or real
customer data. Adapt identifiers and payment data for your integration.

Example modes are `evaluation` (default POST with `riskInquiry=true`),
`data_only` (POST with `riskInquiry=false`), and `status_update` (PATCH using a
Kount order ID). Data-only examples can specify `failedAttempt: "issuer_decline"`
or `"radar_block"` for attempts without an existing Kount order. For a confirmed
**issuer decline during REVIEW**, use `mode: "status_update"` with
`failedAttempt: "review_issuer_decline"`. The generated PATCH reports REFUSED,
authResult DECLINED and top-level riskInquiry.decision DECLINE on the original
order. It does not start another evaluation. Pass `request: { mode, method, query?, orderId? }` when
validating a request. Copy those fields from the generated request descriptor.
Body-only validation still uses the original POST schema.
A schema pass leaves provider behavior unverified.

Hosted evidence optionally declares `flow: { authorizationHold, failedAttempts,
refunds }` and `lifecycleEvent` (`authorized_checkout`, `authorization_refused`,
`authorization_canceled`, `authorization_expired`, `refund_succeeded`,
`refund_pending`, or `refund_failed`). Subscription checks are conditional;
undeclared optional paths remain unverified and explicitly disabled optional paths are not
applicable. Refund subscriptions remain required for captured REVIEW even if
`flow.refunds` is false; that declaration fails the review refund policy check. Non-evaluation deliveries can be assessed without a risk decision.
Expiry must come from provider evidence, not merely a cancellation event name.

For hosted Stripe Checkout, pass a consistent set of redacted checkout,
PaymentIntent, event, endpoint, and order identifiers in `hostedCheckout`.
Provide both revisions to check deployment drift and the expected and observed
endpoint targets to detect a misrouted endpoint. Use redacted values consistently
across the evidence. A successful HTTP status
without a handler outcome leaves webhook processing unverified. Compare device
session IDs from the browser, Stripe, and Kount independently of the device
attachment and reuse checks. The `authorization_updates` and `webhooks` guides
include lifecycle fixtures for payment, buyer status, fulfillment, and refunds.

Readiness capability names: `authentication`, `token_lifecycle`,
`device_data_collection`, `order_evaluation`, `decision_handling`,
`authorization_updates`, `reversal_updates`, `webhook_verification`,
`webhook_replay_protection`, `error_handling`, `retry_policy`, `security`.
Optional configuration accepts `environment: "sandbox"`, `authorizationFlow:
"pre" | "post"`, `webhooksEnabled: boolean`, and `deviceCollection: "enabled" |
"excluded"`. No credential fields are accepted.

Optional `evidence` maps reported capabilities to `source_reviewed`,
`mock_tested`, or `sandbox_observed`. Readiness returns additional checks for the
declared authorization flow, DDC, and webhooks. The guide prioritizes
maintainer-confirmed guidance within its stated scope and surfaces conflicts
with vendor documentation.

The November 19 client rules and complete synthetic input examples are in
[client policy and evidence](docs/CLIENT_INTEGRATION_POLICY.md). Guides and generated
examples return the same structured policy; readiness always remains caller-reported.

### Client implementation policy

The MCP is general-purpose. OpenShop is a POC reference for one hosted Stripe
Checkout flow, not a required architecture or payment provider. The integration
guide and generated examples return `integrationPolicy` as structured
**maintainer-requested client implementation instructions**, separate from vendor
contract assertions. Error diagnostics include operation-specific retry and
fallback guidance; readiness exposes the same policy.

Before planning an integration, inspect the target checkout source and record
authorization and capture timing, order state, webhook processing, device entry
points and fulfillment controls. Use the source-based discovery profile to select
pre-authorization, post-authorization before capture or post-authorization after
immediate capture. Resolve ambiguous timing before starting implementation or
acceptance. Implement DDC on eligible customer entry paths and verify SDK
collection, fresh session IDs, end-to-end correlation, Sandbox device attachment
and missing or failed collection handling. The v4 acceptance runner requires
a v4 profile with a unique pathId per entry, isolated controls, correlated
reporting and DDC evidence
for a merchant pass. See the
[acceptance adapter and profile documentation](docs/ACCEPTANCE_TESTS.md).

Always create the consuming application's Kount webhook processor and expose its
actual HTTPS URL to the user. Show the URL display-only in an existing configuration
screen; creating a new UI is not required. Route existence, endpoint registration,
key configuration and verified business-event processing are separate checks.

When checkout depends on a payment-provider webhook, include a provisioning path
in the implementation. Reuse a verified endpoint, provide automation or an authorized
admin action, or document mandatory operator setup. Derive required events from
the checkout flow. The webhook guide includes a Stripe Checkout example.
`check_integration_readiness` reports deployment prerequisites for provider registration,
Kount portal registration and public key configuration, and reporting triggers
when deployment evidence is supplied. See the [client policy](docs/CLIENT_INTEGRATION_POLICY.md#payment-provider-webhook-provisioning).

Prefer pre-authorization evaluation. Only APPROVE or REVIEW initiates payment.
When post-authorization is necessary, prefer holding authorization until the
decision. Void an initial DECLINE or refund if capture was immediate. Have the
integration request capture automatically on APPROVE and REVIEW, including when
the provider calls the setting manual capture. Block release until confirmation.

On a successful authorization for `REVIEW`, capture payment, confirm capture and block fulfillment. A verified
reviewer decline must issue an idempotent refund. Pending or failed refunds remain
unresolved until provider confirmation. Reviewer approval releases fulfillment after
capture without capturing again. This maintainer policy supersedes optional capture
in older POC examples; it does not change the raw vendor schema.

For payment data: full PAN → locally verified Kount KHASH as `paymentToken` with
`CREDIT_CARD`; otherwise persistent token → `TOKEN`; otherwise available BIN/last4 →
`CREDIT_CARD` with no invented token; otherwise `NONE` with no payment token.
Nonpersistent token values must be omitted. Include available BIN/last4 and do not
invent unavailable data. The MCP accepts redacted availability/KHASH evidence, not
PAN or real tokens; it does not hash card numbers.

In the **consuming merchant application**, use an established retry library for
its language to implement exponential backoff with jitter for every API operation,
including token acquisition, evaluation, data-only orders, reads, updates and
reversals. Bound attempts, authentication refresh and sleeps to a total deadline;
honor `Retry-After` and distinguish permanent rejections from transient failures.
Retry writes only when definitely unsent or definitively safe to retry. Keep
token and evaluation request counts separate within one budget. A lost response,
an unusable success or an interrupted evaluation intent leaves the outcome
unknown. Persist it, stop automatic replay and fallback, and hold payment
progression and fulfillment across restart. Reconcile by a known Kount order ID
or escalate. A conflicting verified reviewer decision also blocks pending
fulfillment, even when approval was recorded first.

| Client ENV variable       | Instructions                                                                               |
| ------------------------- | ------------------------------------------------------------------------------------------ |
| `KOUNT_MAX_RETRIES`       | Integer 0–3, default 2; retries exclude the initial attempt.                               |
| `KOUNT_FALLBACK_DECISION` | `APPROVE` (default) or `DECLINE` only on definitive evaluation failure after safe retries. |

A valid `REVIEW` is not a failure. Persist fallback provenance and the reason
before payment side effects, and use the application's normal decision flow.
Token, data-only, GET, PATCH and reversal failures remain failures. Invalid
configuration should produce a clear error. Use ENV variables normally; a configuration UI is not required. If a client
configuration UI already exists, update it to include all ENV settings needed by enabled integration features, with
matching validation, defaults, secret protection and documented precedence.
These variables are instructions for client implementations; they do not
configure this MCP process, which implements token acquisition and read-only Sandbox order retrieval.

Readiness accepts optional redacted `operationalEvidence` for multi-store scope,
settings behavior, key formats, clean SDK deployment, isolation and optional tunnels.
See [the client checklist](docs/CLIENT_INTEGRATION_POLICY.md#operational-evidence).
Caller claims cannot satisfy independent merchant acceptance.

Readiness adds the `retry_policy` capability; UI coverage is an optional check. Optional
`configuration` accepts `maxRetries`, `fallbackDecision`, and
`configurationUiAvailable`. Supply `environmentSettingKeys` and `uiSettingKeys`
as arrays of ENV-style setting names **without values** to compare a declared
client UI inventory against its ENV inventory and the required policy settings.
Missing UI evidence is `unverified`; an explicitly absent UI is `not_applicable`.
The comparison cannot establish that the supplied ENV inventory is complete or
that settings are saved and applied correctly.

The `authorization_updates` guide includes `reportingRecovery`: a client outbox/recovery recipe and synthetic
failure/restart scenarios. Readiness accepts optional `reporting` evidence with
`operation`, `state` (`pending`, `confirmed`, `rejected`, `unknown`), optional
`lastOutcome`, and booleans for `durableIntent`, `independentRecovery`,
`recoveryOwnerAssigned`, `nextAttemptScheduled`, `escalationAssigned`,
`eventAcknowledged`, and `paymentEffectsRepeated`. It checks consistency,
reporting confirmation and recovery disposition independently. This is local
assessment and guidance; the MCP does not run a recovery worker.

For successful order responses, call `explain_api_error` with a 2xx `httpStatus`,
`responseBody`, and `responseContext: { mode, jsonParsed? }` (or the shared
request descriptor). `jsonParsed: false` records decoding failure without sending
raw text. `responseDiagnostics` reports usable/missing/unknown decisions,
identifier presence and object/array conflicts without echoing identifier values.
Data-only acknowledgments need an order identifier, not a risk decision; PATCH
acknowledgment semantics remain explicitly unverified. The `order_evaluation` guide returns original
synthetic `responseFixtures` with provenance; these are not live acceptance tests.

Readiness also accepts provider-neutral `integrationEvidence`. Supply `attemptId`,
`authorizationFlow: "pre" | "post"`, optional `paymentId`, `provider` (a caller
label), `evidenceOrigin`, and correlated `event`, `evaluation`, `payment`, and
`device` records. Events carry `id`, `attemptId`, optional payment/endpoint IDs,
processing outcome and HTTP status. Evaluation carries `attemptId`, `orderId`,
`decision`, optional `eventId` and `paymentId`. Payment carries `id`, `attemptId`,
`state`, optional fulfillment and reviewer/fallback outcomes. Device evidence uses
`browserSessionId`, `handoffSessionId`, `kountSessionId`, `kountOrderId` and
`kountDeviceReturned`, without provider-specific field names. For pre-authorization
flows, report `evaluationBeforeAuthorization` separately. No event naming scheme
or payment behavior is inferred from the provider label.

Existing `hostedCheckout` inputs remain supported and include `correlatedEvidence`
through a Stripe adapter to the same neutral assessment. All observations remain
caller-reported and `ready` remains null. Missing evidence is unverified.

Example prompts:

- “Explain the Sandbox authentication setup and authenticate using my local configuration.”
- “Show the evaluate_order request and response schemas.”
- “Generate a synthetic physical-goods order with optional fields.”
- “Validate this synthetic order and separate errors from recommendations.”
- “Explain this HTTP 500 without assuming its root cause.”
- “Check readiness for authentication, order_evaluation and authorization_updates.”

The server performs no order evaluation/update requests and does not calculate a
fraud decision. `get_order` performs read-only Sandbox retrieval.

### Retrieve a Sandbox order

Invoke `get_order` with `{"orderId":"d121ea2210434ffc8a90daff9cc97e76"}`.
Use the **Kount-generated order ID**, not `merchantOrderId`. The tool acquires or
reuses the in-memory Sandbox bearer token from local credentials and sends
`GET https://api-sandbox.kount.com/commerce/v2/orders/{orderId}`. No token argument
is accepted. Success returns `{status: "retrieved", environment: "sandbox", order}`
with the API JSON, which can contain customer data and is visible to your MCP
client/model provider. Use synthetic Sandbox orders. IDs accept letters, digits,
underscores and hyphens (up to 256 characters), a local input safety limit.

HTTP errors return status/code and HTTP status without remote error bodies.
Requests reject redirects, time out after 15 seconds per network request and
limit order responses to 1 MiB. There are no automatic order retries or 401
replays; an authentication failure prevents the GET. Expiring tokens refresh
through the existing authentication service. Production remains unsupported.
Contract: [Kount Get Order](https://api.kount.com/commerce/help#operation/CommerceOrchestrator_GetOrder).

### Check decision and device collection

Both `get_order_status` and `get_device_id` accept the same `{"orderId":"KOUNT_ORDER_ID"}`
input as `get_order`, reuse its handler and internal bearer authentication, and
perform one fresh Sandbox order GET per invocation. They return only the relevant
observation, not the full order or customer fields.

- `get_order_status` reads API field `order.riskInquiry.decision` and returns
  `decision` (`REVIEW`, `APPROVE`, or `DECLINE`) and `inReview`. Missing or unexpected
  values return `status: "unverified"`, `decision: null`, and a diagnostic code.
  Repeated calls can observe a decision change; a single result cannot prove
  which update caused it or that payment/fulfillment completed.
- `get_device_id` reads `order.riskInquiry.device.id` and returns `deviceId`,
  `deviceIdPresent`, and `ddcAssessment`. Missing, null, empty or whitespace IDs
  return `deviceId: null` and `possible_ddc_issue`: no device ID was returned,
  making missing collection a likely integration issue under maintainer guidance,
  but not proof. Check DDC execution, session correlation and collection timing.
  A present device ID is evidence for this order, not certification of the full
  DDC implementation. Invalid field types remain unverified, not absent.

The field paths above are relative to the API response; `get_order` wraps that
JSON in its own `order` result property. These tools require the API's `order`
envelope and object-shaped `riskInquiry`. Arrays (including a single item) return
`unsupported_inquiry_array` without choosing a record; the reference's known
object/array conflict remains unresolved. Authentication, HTTP and transport
failures propagate without making any decision or DDC finding. No polling,
merchant updates, or additional retry behavior is added.

## Validation meaning and limits

- `valid: true`, `status: "valid"`: passes the retrieved OpenAPI assertions and
  the implemented, sourced prose constraints. This is not a live API acceptance
  guarantee or exhaustive enforcement of every prose recommendation.
- `valid: false`, `status: "invalid"`: definite schema or implemented documented
  prose violations were found.
- `valid: null`, `status: "indeterminate"`: conflicting source requirements affect
  this payload. A documented timestamp pattern contradicts RFC3339 examples;
  pre-authorization `authResult: null` conflicts with the machine enum.
- `valid: null`, `status: "unavailable"`: the verified local contract is missing.

Ajv validates the original machine schema without coercion, field stripping,
defaults, or silent repairs. `uint64` strings are checked as unsigned 64-bit
integers; standard formats use `ajv-formats`. The two nonstandard `Integer` and
`integer` format labels add no constraints beyond their declared integer type.
Additional implemented prose checks cover fulfillment types and custom-field
name/value restrictions. Extra properties are warned about where the schema
does not forbid them. Address completeness is advisory. Only `merchantOrderId`
is marked required in the current order request schema.

Timestamp schema conflicts are preserved and surfaced rather than silently
corrected. Examples omit those optional fields. An independent definite error
still makes the result invalid even when another field is indeterminate.

Readiness is not source-code analysis: caller declarations are labeled as such,
manual checks remain visible, and `ready` is always `null`. A cached token is
the only observed network authentication evidence in this release.

## Security and privacy

- Local stdio only; no HTTP listener, database, vector store, or hosted service.
- The six local tools work without credentials and make no network requests.
- `authenticate_sandbox` sends the configured API key only to the fixed Sandbox
  token endpoint when authentication or order retrieval is invoked. `get_order` and its status/device wrappers send
  the bearer token only to the fixed Sandbox Commerce endpoint; redirects are rejected.
  No production API requests are implemented.
- `--fetch-schema` is a separate explicit public-documentation download command.
- No request payload logging, token logging, token files, or secret tool outputs.
- MCP inputs have local limits of 256 KiB serialized JSON and depth 32. These
  are server resource limits, not Kount API contract requirements.
- Use synthetic input. Your MCP client/model provider can process or retain
  tool arguments and results according to its own policies.
- `.env` files are plaintext local configuration; restrict access and keep them
  out of version control. Environment variables are not an OS secret vault.

## Development and verification

```sh
npm run build
npm run typecheck
npm test
npm run test:contract
npm run lint
npm run format:check
```

Vitest discovers MCP unit and contract tests under `tests/`. Separate experiments
use their own test commands. The external merchant acceptance runner is separate from MCP unit/contract tests:

```sh
npm run test:acceptance -- --reference
npm run test:acceptance -- --check-scope /trusted/scope.json
npm run test:acceptance -- --adapter /trusted/merchant-adapter.mjs --profile /trusted/discovery.json --scope /trusted/scope.json
```

Merchant CLI runs now require a separate, operator-controlled scope file and
a trusted Git executable supporting `--no-lazy-fetch`. The reference run checks
the harness against a synthetic model only. The adapter
run drives a consuming application's checkout and controlled providers. See
[acceptance tests](docs/ACCEPTANCE_TESTS.md) for the adapter contract, executable
coverage, JSON reports and untested requirements. No merchant or live Sandbox
adapter is included. This runner does not add MCP tools or network operations.

Run `npm run schema:fetch` before the tests. Contract tests intentionally use the
fingerprinted official specification instead of a permissive mock. Tests make
no live authentication or order requests; authentication and retrieval tests use synthetic
credentials and controlled fetch responses. MCP tests cover modern 2026-07-28
and legacy handshakes, discovery, invocation, malformed input, missing schemas
and secret-safe failures.

TypeScript 6.0.3 is selected because the current typescript-eslint peer range
excludes TypeScript 7. A `minimatch` 11.0.4 override addresses the development
tooling advisory reported by npm; lint is verified with that override.

## npm packaging and npx

The package has a CLI bin, compiled ESM output, declarations, and a publication
allowlist. It has **not been published**; registry name availability is unknown.
Build and create a local distributable:

```sh
npm pack
npx --yes ./kount-developer-mcp-0.1.0.tgz --fetch-schema
npx --yes ./kount-developer-mcp-0.1.0.tgz
```

After an authorized npm publication, consumers can use
`npx --yes kount-developer-mcp@0.1.0` as the MCP command. Do not use that registry
command until the package is actually published and ownership verified.
The specification, tests, `.env`, and handoff files are excluded from the package.

## Contributing, license and roadmap

See [CONTRIBUTING.md](CONTRIBUTING.md). Original project code is licensed under
[Apache-2.0](LICENSE). Third-party documentation, trademarks, and dependencies
retain their own rights and license terms. `k360pf` was reviewed for patterns;
no source code was copied from it.

Live Sandbox token acquisition and cache reuse were verified on November 3, 2026
using credentials already present in the local environment. No order request was
sent. Next steps: configure the MCP in your development client;
resolve the remaining documentation conflicts with Kount; add explicitly scoped
Sandbox order operations and webhook verification helpers; expand verified
examples; review and version future specification changes; publish when ready.

## Shared context for Codex and Claude Code

Open this same project folder in either tool. The context lives in these
version-controlled project files:

| File                                                 | Purpose                                                               |
| ---------------------------------------------------- | --------------------------------------------------------------------- |
| [AGENTS.md](AGENTS.md)                               | Shared instructions; Codex reads this at startup.                     |
| [CLAUDE.md](CLAUDE.md)                               | Imports `AGENTS.md` for Claude Code.                                  |
| [HANDOFF.md](HANDOFF.md)                             | Current state, results, open questions, and next steps, newest first. |
| [DECISIONS.md](DECISIONS.md)                         | Accepted choices and their rationale.                                 |
| [docs/HANDOFF_WORKFLOW.md](docs/HANDOFF_WORKFLOW.md) | Shared checkpoint procedure used by both handoff skills.              |

1. Start either tool in this directory. Ask it to read `HANDOFF.md` and
   `DECISIONS.md`, inspect the working tree, and continue the current task.
2. Before switching, ask the outgoing agent to checkpoint using `$handoff` in
   Codex or `/handoff` in Claude Code. The skill entrypoints live in
   `.agents/skills/handoff/` and `.claude/skills/handoff/` respectively.
3. Wait for the handoff to be written and the outgoing agent to finish before
   letting the other agent edit this checkout.

If a newly added skill does not appear, start a fresh session from this folder.
The fallback in either tool is: “Read `docs/HANDOFF_WORKFLOW.md` and prepare a
handoff.” In Claude Code, `/context` can show loaded memory files.

The shared rulebook asks agents to checkpoint after meaningful work and during
long tasks. The explicit handoff command gives you a way to request it before
switching. Abrupt termination can still lose context since the last checkpoint.
Git commits preserve the code and context files together; notes alone do not
copy uncommitted files between separate checkouts or machines.

## Basis for this workflow

Adapted from [Nolen Jonker's shared-folder workflow on XDA](https://www.xda-developers.com/stopped-choosing-between-claude-code-codex-antigravity-one-shared-folder-lets-them-pick-up-each-others-work/)
(November 1, 2026), scoped to Codex and Claude Code. Either agent can take the
role needed by the current task; there is no hard-coded division of labor.

Tool behavior checked against official documentation:

- [Codex project instructions](https://developers.openai.com/codex/agent-configuration/agents-md)
- [Codex skills](https://developers.openai.com/codex/skills/)
- [Claude Code memory and imports](https://code.claude.com/docs/en/memory)

Architecture: `src/index.ts` owns CLI/stdio, `src/server.ts` registers tools,
`src/tools/` contains handlers, `src/services/` contains shared documentation,
schema, validation and authentication logic, `src/schemas/v2/` records the verified
contract fingerprint, and `src/resources/v2/` contains concise original guidance.

## November 23 integration guidance improvements

`get_integration_guide` accepts `{}` and defaults to `overview`. Responses now
include only topic-specific details. Request `policy` for the full shared client
policy and reliability fixtures, `webhooks` for verifier/key-format guidance,
`authorization_updates` for reporting recovery, and `order_evaluation` for response
fixtures. All responses link to `policy` through `policyTopic`.

Client guidance recommends one `KOUNT_ENVIRONMENT` selector for coordinated
API/token/DDC settings, with environment-scoped credentials and token caches.
The MCP runtime stays Sandbox-only. Client implementations use the following
maintainer-confirmed mapping, defaulting to `SANDBOX`:

| `KOUNT_ENVIRONMENT` | DDC    | Login URL                                | Orders URL                                         |
| ------------------- | ------ | ---------------------------------------- | -------------------------------------------------- |
| `SANDBOX`           | `TEST` | `https://login-uat.equifax.com/as/token` | `https://api-sandbox.kount.com/commerce/v2/orders` |
| `PRODUCTION`        | `PROD` | `https://login.equifax.com/as/token`     | `https://api.kount.com/commerce/v2/orders`         |

UAT and Sandbox are synonymous when conversing with humans; configuration uses
`SANDBOX|PRODUCTION`. Append `?riskInquiry=true` for risk evaluation or
`?riskInquiry=false` for data-only submission. Select this per operation,
independently of environment. These mappings are maintainer-confirmed, not live
production verification. Existing client overrides need an explicit migration.
Guides expose `clientEnvironmentConfiguration`; the `policy` topic includes it
under `integrationPolicy.configuration.environmentMapping`. Readiness accepts
`configuration.environment` as `SANDBOX|PRODUCTION` (legacy lowercase also accepted)
without changing its top-level Sandbox MCP runtime target.

Readiness always reports `providerDelivery` checks (missing evidence is unverified).
Optional input includes `registeredUrl`, `deployedUrl`, `requiredEvents`,
`subscribedEvents`, `requiredEventsReviewedForFlow`, `lastDeliveryAgeMs`,
`maxDeliveryAgeMs`, `handlerReached`, `signatureVerified`, `processed`,
`evaluationObserved`, `evaluationCorrelatedToDelivery`, `usableKountDecision`, and
`evidenceOrigin`. Review required events for the actual flow; an empty list cannot
pass. Only caller-reported `sandbox_observed` evidence can verify the aggregate;
`ready` still remains null. These checks make no network requests.

Reliability evidence adds `refund_callback_reads_pre_decline_state`, requiring
`terminalStatePreserved`, `provenanceValidated`, `fulfillmentBlocked`, plus existing
fault-injection/callback/no-duplicate checks. This is a client acceptance schedule,
not a claim that this MCP fixed the consuming application's storage.

See [the transcript assessment](docs/MCP_POC_REVIEW_2026-11-23.md) for evidence,
limitations and treatment of the reported live Sandbox outcomes. Deployment-run
evidence already exists under readiness `reporting.deployment`; use last-run age,
configured age budget, revision and trigger observations rather than adding a
second scheduler interface.
