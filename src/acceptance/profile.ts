import { z } from 'zod';

export const workflows = ['pre', 'post_delayed_capture', 'post_immediate_capture'] as const;
export type Workflow = (typeof workflows)[number];

const sourceReference = z.strictObject({
  path: z.string().trim().min(1).max(300),
  locator: z.string().trim().min(1).max(300),
  finding: z.string().trim().min(1).max(500),
});
const workflowEvidence = z.strictObject({
  checkout: sourceReference,
  amount: sourceReference,
  configurationScope: sourceReference,
  authorization: sourceReference,
  capture: sourceReference,
  orderState: sourceReference,
  webhooks: sourceReference,
  fulfillment: sourceReference,
  deviceCollectionEntry: sourceReference,
});

export const acceptanceProfile = z.discriminatedUnion('discovery', [
  z.strictObject({
    profileVersion: z.literal(4),
    discovery: z.literal('confirmed'),
    workflows: z
      .array(
        z
          .strictObject({
            pathId: z.string().regex(/^[a-z][a-z0-9_-]{0,47}$/),
            exemptions: z
              .array(
                z.strictObject({
                  reason: z.enum(['free_order', 'validation_only', 'out_of_scope']),
                  evidence: sourceReference,
                }),
              )
              .max(20),
            workflow: z.enum(workflows),
            approvalCapture: z.enum(['automatic', 'manual']),
            evidence: workflowEvidence,
          })
          .refine(
            (entry) =>
              entry.workflow !== 'post_immediate_capture' || entry.approvalCapture === 'automatic',
          ),
      )
      .min(1)
      .max(64)
      .refine((entries) => new Set(entries.map((entry) => entry.pathId)).size === entries.length),
  }),
  z.strictObject({
    profileVersion: z.literal(4),
    discovery: z.literal('unresolved'),
    questions: z.array(z.string().trim().min(1).max(500)).min(1).max(20),
  }),
]);
export type AcceptanceProfile = z.infer<typeof acceptanceProfile>;
