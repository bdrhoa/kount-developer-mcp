import { z } from 'zod';

const scope = [
  'orderBound',
  'channelMapped',
  'overridesChecked',
  'ddcScoped',
  'tokensScoped',
  'uniqueEndpoint',
  'crossStoreRejected',
  'deduplicationScoped',
  'recoveryBound',
] as const;
const settings = [
  'blankPreservesSecret',
  'explicitClear',
  'failedSaveExplained',
  'effectiveSourceVisible',
  'nextOperationVerified',
] as const;
const keys = ['bareSpki', 'pem', 'sameFingerprint', 'malformedRejected'] as const;
const sdk = [
  'cleanBuild',
  'assetLoaded',
  'initialized',
  'collectionCompleted',
  'handoffMatched',
  'evaluationMatched',
  'sandboxDeviceAttached',
] as const;
const isolation = [
  'disposableStorage',
  'httpTargetPinned',
  'syntheticCredentials',
  'browserContained',
  'serverContained',
  'operatorSettingsUntouched',
] as const;
const tunnel = ['operatorApproved', 'routeOnly', 'connected', 'shutdownVerified'] as const;
const checksFor = <T extends readonly [string, ...string[]]>(keys: T) =>
  z.partialRecord(z.enum(keys), z.boolean()).optional();

export const operationalEvidence = z.strictObject({
  multiStore: z.boolean().optional(),
  tunnelUsed: z.boolean().optional(),
  sdk: checksFor(sdk),
  isolation: checksFor(isolation),
  tunnel: checksFor(tunnel),
  scope: checksFor(scope),
  settings: checksFor(settings),
  keys: checksFor(keys),
});

function group(
  names: readonly string[],
  input: Partial<Record<string, boolean>> | undefined,
  applies: boolean | undefined = true,
) {
  if (!applies) return { status: 'not_applicable', checks: {} };
  const checks = Object.fromEntries(
    names.map((name) => [
      name,
      input?.[name] === undefined ? 'unverified' : input[name] ? 'verified' : 'failed',
    ]),
  );
  const values = Object.values(checks);
  return {
    status: values.includes('failed')
      ? 'failed'
      : values.includes('unverified')
        ? 'unverified'
        : 'verified',
    checks,
  };
}

export function assessOperations(input: z.infer<typeof operationalEvidence> = {}, ui?: boolean) {
  return {
    evidence: 'caller_reported_only',
    scope: group(scope, input.scope, input.multiStore !== false),
    settings: group(settings, input.settings, ui !== false),
    keys: group(keys, input.keys),
    sdk: group(sdk, input.sdk),
    isolation: group(isolation, input.isolation),
    tunnel: group(tunnel, input.tunnel, input.tunnelUsed !== false),
  };
}
