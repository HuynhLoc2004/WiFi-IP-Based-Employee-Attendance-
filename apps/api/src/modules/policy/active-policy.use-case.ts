import type { ActivePolicyContextResponse, PolicyEnvironment } from '@trust-attendance/contracts/policy';
import { PolicyRepositoryPort } from './policy.repository.port.js';
import { RuntimeEnvironment } from '../environment/runtime-environment.js';
import { IpWhitelistService } from './ip-whitelist.service.js';

export function getActivePolicyUseCase(
  policyRepository: PolicyRepositoryPort,
  runtimeEnvironment: RuntimeEnvironment,
  ipWhitelistService: IpWhitelistService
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

      return {
        status: 'ACTIVE',
        environment: environment,
        policyVersionId: 'mock-policy-v1',
        timezone: 'Asia/Saigon',
        ipWhitelist: ipWhitelist,
        whitelistSummary: {
          enabledEntryCount: ipWhitelist.filter(e => e.enabled).length,
          disabledEntryCount: ipWhitelist.filter(e => !e.enabled).length,
          siteLabels: siteLabels.length > 0 ? siteLabels : undefined,
        },
        timeWindows: {
          onTime: { start: '08:00', end: '09:00' },
          late: { start: '09:01', end: '10:00' },
        },
        duplicateScope: 'employee-business-date',
        checkInFailClosed: false,
      };
    }
  };
}
