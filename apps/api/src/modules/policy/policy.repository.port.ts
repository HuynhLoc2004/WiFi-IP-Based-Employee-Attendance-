import { ActivePolicyContextResponse } from '../../../../packages/contracts/src/policy.js';

export interface PolicyRepositoryPort {
  getActivePolicy(environment: string): Promise<ActivePolicyContextResponse | null>;
}