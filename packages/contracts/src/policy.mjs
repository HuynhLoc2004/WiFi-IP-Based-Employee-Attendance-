const POLICY_ENVIRONMENTS = new Set(["test", "staging", "production"]);

export function isPolicyEnvironment(value) {
  return POLICY_ENVIRONMENTS.has(value);
}

export function summarizeWhitelist(entries) {
  const enabledEntryCount = entries.filter((entry) => entry.enabled).length;
  const disabledEntryCount = entries.length - enabledEntryCount;
  const siteLabels = entries
    .map((entry) => entry.label)
    .filter((label) => typeof label === "string" && label.length > 0);

  return {
    enabledEntryCount,
    disabledEntryCount,
    siteLabels,
  };
}

export function createActivePolicyContext(policy) {
  assertEnvironment(policy.environment);

  return {
    status: "ACTIVE",
    environment: policy.environment,
    policyVersionId: policy.policyVersionId,
    timezone: policy.timezone,
    whitelistSummary: summarizeWhitelist(policy.whitelistEntries),
    timeWindows: policy.timeWindows,
    duplicateScope: policy.duplicateScope,
    checkInFailClosed: false,
  };
}

export function createMissingPolicyContext(environment) {
  assertEnvironment(environment);

  return {
    status: "MISSING_POLICY",
    environment,
    message: `No active Network/Time Policy exists for ${environment}.`,
    checkInFailClosed: environment === "production",
  };
}

function assertEnvironment(environment) {
  if (!isPolicyEnvironment(environment)) {
    throw new Error(`Unsupported policy environment: ${environment}`);
  }
}
