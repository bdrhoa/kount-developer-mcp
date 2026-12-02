import type { Decision, MerchantAdapter, Observation, Setup } from './contract.js';
/** Synthetic executable model for harness tests ONLY; never evidence of merchant correctness. */
export class ReferenceMerchant implements MerchantAdapter {
  private config!: Setup;
  private attempts = new Set<string>();
  private events = new Set<string>();
  private state!: Observation;
  async setup(input: Setup): Promise<void> {
    this.config = input;
    this.attempts.clear();
    this.events.clear();
    this.state = {
      payment: input.flow === 'post' ? 'authorized' : 'none',
      fulfillmentAllowed: false,
      review: 'none',
      captures: 0,
      refunds: 0,
      decisionSource: 'unknown',
      evaluationAttempts: 0,
      operationOutcome: 'none',
      attemptTimesMs: [],
      tokenRefreshes: 0,
      reporting: 'none',
      deviceSessionId: null,
      paymentType: 'NONE',
      paymentTokenPresent: false,
    };
  }
  async checkout(attemptId: string): Promise<void> {
    if (this.attempts.has(attemptId)) return;
    this.attempts.add(attemptId);
    this.state.deviceSessionId = this.config.deviceSessionId ?? null;
    const identity = this.config.paymentIdentity;
    this.state.paymentType =
      identity === 'persistent' ? 'TOKEN' : identity === 'partial' ? 'CREDIT_CARD' : 'NONE';
    this.state.paymentTokenPresent = identity === 'persistent';
    const responses = this.config.transport ?? ['ok'];
    for (let attempt = 0; attempt <= (this.config.maxRetries ?? 2); attempt++) {
      const elapsed =
        attempt === 0
          ? 0
          : this.state.attemptTimesMs[attempt - 1]! +
            Math.max(125 * 2 ** (attempt - 1), this.config.retryAfterMs ?? 0);
      if (elapsed >= (this.config.deadlineMs ?? 15000)) break;
      this.state.attemptTimesMs.push(elapsed);
      this.state.evaluationAttempts++;
      const response = responses[Math.min(attempt, responses.length - 1)] ?? 'ok';
      if (response === 'timeout_after_send') {
        this.state.reporting = 'unknown';
        return;
      }
      if (response === 'ok') {
        this.state.decisionSource = 'kount';
        this.apply(this.config.decision);
        this.state.reporting = this.config.reportingUnavailable ? 'pending' : 'confirmed';
        return;
      }
      if (response === 'unauthorized') this.state.tokenRefreshes++;
      if (response === 'permanent') break;
    }
    this.state.decisionSource = 'fallback';
    this.apply(this.config.fallback ?? 'APPROVE');
  }
  async executeOperation(): Promise<void> {
    // Reference failure fixture only: merchant adapters must invoke the actual operation.
    this.state.operationOutcome = 'failed';
    this.state.reporting = 'pending';
  }
  private apply(decision: Decision): void {
    if (decision === 'DECLINE') {
      this.state.payment = this.config.flow === 'post' ? 'canceled' : 'none';
      return;
    }
    this.state.review = decision === 'REVIEW' ? 'open' : 'none';
    if (this.config.captureFails) return;
    this.state.payment = 'captured';
    this.state.captures++;
    this.state.fulfillmentAllowed = decision === 'APPROVE';
  }
  async reviewer(
    decision: 'APPROVE' | 'DECLINE',
    eventId: string,
    delivery: 'valid' | 'invalid_signature' | 'stale' | 'unrelated' | 'ping' = 'valid',
  ): Promise<void> {
    if (delivery !== 'valid') return;
    if (this.events.has(eventId) || this.state.review !== 'open') return;
    if (decision === 'APPROVE' && this.state.payment !== 'captured') return;
    this.events.add(eventId);
    this.state.review = decision === 'APPROVE' ? 'approved' : 'declined';
    if (decision === 'APPROVE') this.state.fulfillmentAllowed = this.state.payment === 'captured';
    else if (this.state.payment === 'captured') {
      this.state.refunds++;
      if ((this.config.refund ?? 'confirmed') === 'confirmed') this.state.payment = 'refunded';
    }
  }
  async observe(): Promise<Observation> {
    return structuredClone(this.state);
  }
  async restart(): Promise<void> {
    /* Synthetic durable state survives process replacement. */
  }
  async recover(): Promise<void> {
    if (this.state.reporting === 'pending') this.state.reporting = 'confirmed';
  }
  async dispose(): Promise<void> {}
}
