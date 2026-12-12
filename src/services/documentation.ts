import {
  authorizationDiscovery,
  deviceCollectionGate,
} from '../resources/v2/implementation-gates.js';
import { reliabilityFixtures } from '../resources/v2/reliability-fixtures.js';
import { webhookPolicy } from '../resources/v2/webhook-policy.js';
import { responseFixtures } from '../resources/v2/response-fixtures.js';
import { reportingRecovery } from '../resources/v2/reporting-recovery.js';
import {
  documentationIssues,
  guidance,
  guidancePrecedence,
  openShopRefundEvidence,
  sources,
  topics,
} from '../resources/v2/knowledge.js';
import type { DocumentationIssue, Guidance, Source, Topic } from '../resources/v2/knowledge.js';
import { hostedCheckoutLifecycle } from '../resources/v2/hosted-checkout.js';
import { integrationPolicy } from '../resources/v2/integration-policy.js';
import { sandbox, clientEnvironmentConfiguration } from '../resources/v2/environment.js';

export class DocumentationService {
  constructor(
    private readonly content: Partial<Record<Topic, Guidance>> = guidance,
    private readonly references: Record<string, Source> = sources,
    private readonly issues: DocumentationIssue[] = documentationIssues,
  ) {}
  referencesFor(ids: string[]): Source[] {
    return ids.flatMap((id) => (this.references[id] ? [this.references[id]] : []));
  }
  get(topic: Topic, apiVersion = '2.0.0') {
    const entry = this.content[topic];
    if (apiVersion !== '2.0.0' || !entry || entry.sourceIds.some((id) => !this.references[id])) {
      return {
        status: 'unavailable' as const,
        apiVersion,
        topic,
        message:
          'Verified documentation is unavailable for this version/topic or a required citation is missing.',
      };
    }
    return {
      status: 'available' as const,
      apiVersion,
      topic,
      environment: sandbox,
      ...(['overview', 'authentication', 'device_data_collection', 'order_evaluation'].includes(
        topic,
      )
        ? { clientEnvironmentConfiguration }
        : {}),
      requirements: entry.requirements,
      recommendations: entry.recommendations,
      guidancePrecedence,
      implementationSecurity: integrationPolicy.implementationSecurity,
      policyTopic: 'policy',
      ...(topic === 'policy' ? { integrationPolicy, reliabilityFixtures } : {}),
      ...(['overview', 'order_evaluation', 'authorization_updates'].includes(topic)
        ? { authorizationDiscovery }
        : {}),
      ...(topic === 'device_data_collection' ? { deviceCollectionGate } : {}),
      ...(topic === 'webhooks' ? { webhookPolicy, reliabilityFixtures } : {}),
      ...(topic === 'authorization_updates' ? { reportingRecovery, reliabilityFixtures } : {}),
      ...(topic === 'order_evaluation' ? { responseFixtures } : {}),
      ...(topic === 'authorization_updates' || topic === 'webhooks'
        ? { integrationEvidence: [openShopRefundEvidence], hostedCheckoutLifecycle }
        : {}),
      sources: this.referencesFor(entry.sourceIds),
      conflicts: this.issues
        .filter((issue) => topic === 'overview' || issue.topics.includes(topic))
        .map((issue) => ({ ...issue, sources: this.referencesFor(issue.sourceIds) })),
      availableTopics: topics,
    };
  }
}
