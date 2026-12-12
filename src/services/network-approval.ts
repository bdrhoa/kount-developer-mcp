import { randomUUID } from 'node:crypto';
import { acceptedContent, inputRequired } from '@modelcontextprotocol/server';
import { z } from 'zod';

const approval = z.strictObject({ approve: z.boolean() });
const denied = {
  isError: true,
  content: [
    {
      type: 'text' as const,
      text: 'Sandbox operation blocked. Explicit user approval in a trusted MCP client with form elicitation is required for each call.',
    },
  ],
  structuredContent: { status: 'blocked', code: 'explicit_approval_required' },
};

/** One stdio connection. Only the trusted host can answer an elicitation.
 * Never accept authorization via tool arguments, metadata or echoed request state. */
export class NetworkApproval {
  private readonly pending = new Map<string, { operation: string; expires: number }>();

  check(
    tool: string,
    orderId: string | undefined,
    supportsForm: boolean,
    responses?: Record<string, unknown>,
  ) {
    const operation = JSON.stringify([tool, orderId]);
    const now = Date.now();
    for (const [key, request] of this.pending) if (request.expires <= now) this.pending.delete(key);
    if (responses !== undefined) {
      const keys = Object.keys(responses);
      const request = keys.length === 1 ? this.pending.get(keys[0]!) : undefined;
      for (const key of keys) this.pending.delete(key);
      if (
        supportsForm &&
        request?.operation === operation &&
        acceptedContent(responses, keys[0]!, approval)?.approve === true
      )
        return;
      return denied;
    }
    if (!supportsForm || this.pending.size >= 64) return denied;
    const key = randomUUID();
    this.pending.set(key, { operation, expires: now + 120_000 });
    const action = orderId
      ? `Read Sandbox order "${orderId}" from api-sandbox.kount.com with ${tool} and share ${tool === 'get_order' ? 'the full order, potentially including customer data' : 'the requested observation'} with the client/model. This may also obtain a token.`
      : 'Authenticate to Kount Sandbox (authenticate_sandbox) or reuse the cached token.';
    return inputRequired({
      inputRequests: {
        [key]: inputRequired.elicit({
          message: `${action} Allow this call once using local credentials (token host login-uat.equifax.com)?`,
          requestedSchema: {
            type: 'object',
            properties: { approve: { type: 'boolean', title: 'Allow once' } },
            required: ['approve'],
          },
        }),
      },
    });
  }
}
