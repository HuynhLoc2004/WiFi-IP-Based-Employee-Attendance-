import { ActivePolicyContextResponse, PolicyEnvironment } from '../../../../packages/contracts/src/policy.js';
import { PolicyRepositoryPort } from './policy.repository.port.js';
import { RuntimeEnvironment } from '../environment/runtime-environment.js';

export function getActivePolicyUseCase(
  policyRepository: PolicyRepositoryPort,
  runtimeEnvironment: RuntimeEnvironment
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
      return {
        status: 'ACTIVE',
        environment: environment,
        policyVersionId: 'mock-policy-v1',
        timezone: 'Asia/Saigon',
        whitelistSummary: {
          enabledEntryCount: 5,
          siteLabels: ['Office A', 'Office B'],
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