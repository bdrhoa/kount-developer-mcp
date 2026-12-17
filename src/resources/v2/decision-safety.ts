/** Merchant policy shared by planning, diagnostics, examples and readiness. */
export const evaluationSafety = {
  precedence:
    'An unresolved write takes precedence over retries and fallback. Persist intent and stable attempt identifiers before sending. If the provider may have accepted the evaluation, including a lost response, unusable success or interrupted intent, persist unknown, stop automatic replay, and hold payment progression and fulfillment across restart and redelivery. Never apply fallback while unresolved. A duplicate-risk flag does not make replay safe.',
  recovery:
    'Reconcile with a known Kount order ID when available. Match the persisted Kount order, merchant order and original merchant transaction/attempt and verify a usable decision. Resume that same attempt once, including capture and hold for REVIEW. A new customer payment or second evaluation is not reconciliation. If safe resumption is impossible, retain the hold and escalate. Do not assume merchantOrderId lookup or server-side idempotency.',
  retry:
    'Retry a write only if definitely unsent or the response definitively permits retry. Count token requests separately from evaluation POSTs within the shared deadline and retry budget. Honor Retry-After.',
  fallback:
    'Only a definitive Evaluate Order failure (riskInquiry=true) with no unresolved write can use configured fallback after safe retries end. Persist source, reason and attempt history before payment effects. Token, read, data-only, update and reversal failures remain separate failures with their own recovery.',
} as const;

export const reviewerConflict =
  'On opposing verified final decisions, preserve the first terminal result and both event records, escalate, and independently block pending fulfillment at the actual release boundary. Test both orders, concurrent delivery, restart and repeats. Never repeat payment effects. Escalate already completed delivery as a separate operational exception.';
