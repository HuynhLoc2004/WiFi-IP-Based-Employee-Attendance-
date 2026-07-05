import { Router } from 'express';
import { getActivePolicyUseCase } from './active-policy.use-case.js';
import { rbacGuard } from '../auth/rbac.guard.js';
import { IpWhitelistService } from './ip-whitelist.service.js';
import { RuntimeEnvironment } from '../environment/runtime-environment.js';
import { TimePolicyService } from './time-policy.service.js';

const policyRouter = Router();

policyRouter.get('/active', rbacGuard(['admin']), async (req, res) => {
  try {
    // Mocking dependencies for now
    const runtimeEnv = new RuntimeEnvironment();
    const ipWhitelistService = new IpWhitelistService(runtimeEnv);
    const timePolicyService = new TimePolicyService();
    const policy = await getActivePolicyUseCase({} as any, runtimeEnv, ipWhitelistService, timePolicyService)();
    res.json(policy);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Internal Server Error' });
  }
});

export { policyRouter };