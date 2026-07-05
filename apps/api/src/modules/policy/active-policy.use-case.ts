import type { ActivePolicyContextResponse, PolicyEnvironment } from '@trust-attendance/contracts/policy';
import type { PolicyRepositoryPort } from './policy.repository.port.js';
import { RuntimeEnvironment } from '../environment/runtime-environment.js';
import { IpWhitelistService } from './ip-whitelist.service.js';
import { TimePolicyService } from './time-policy.service.js';

export function getActivePolicyUseCase(
  policyRepository: PolicyRepositoryPort,
  runtimeEnvironment: RuntimeEnvironment,
  ipWhitelistService: IpWhitelistService,
  timePolicyService: TimePolicyService
): () => Promise<ActivePolicyContextResponse> {
  return async () => {
    const environment: PolicyEnvironment = runtimeEnvironment.getEnvironment();

    // For now, we'll return a mock policy.
    // In a real scenario, this would fetch from the policyRepository.
    if (environment === 'production') {
      return {
        status: 'MISSING_POLICY',
        environment: 'production',
        message: 'No active policy found for production environment.',
        checkInFailClosed: true,
      };
    } else {
      const ipWhitelist = ipWhitelistService.getIpWhitelist();
      const siteLabels = [...new Set(ipWhitelist.map(e => e.siteId).filter(Boolean) as string[])];
      const timePolicy = timePolicyService.getActiveTimePolicy();

      return {
        status: 'ACTIVE',
        environment: environment,
        policyVersionId: 'mock-policy-v1',
        timezone: timePolicy.timezone,
        ipWhitelist: ipWhitelist,
        whitelistSummary: {
          enabledEntryCount: ipWhitelist.filter(e => e.enabled).length,
          disabledEntryCount: ipWhitelist.filter(e => !e.enabled).length,
          siteLabels: siteLabels.length > 0 ? siteLabels : undefined,
        },
        timeWindows: {
          onTime: timePolicy.onTimeWindow,
          late: timePolicy.lateWindow,
        },
        duplicateScope: 'employee-business-date',
        checkInFailClosed: false,
      };
    }
  };
}
