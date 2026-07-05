import type { ActivePolicyContextResponse } from '@contracts/policy.js';

export interface PolicyRepositoryPort {
  getActivePolicy(environment: string): Promise<ActivePolicyContextResponse | null>;
}