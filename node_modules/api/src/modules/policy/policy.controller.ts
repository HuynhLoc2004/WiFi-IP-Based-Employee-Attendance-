import { Router } from 'express';
import { getActivePolicyUseCase } from './active-policy.use-case';
import { rbacGuard } from '../auth/rbac.guard';

const policyRouter = Router();

policyRouter.get('/active', rbacGuard(['admin']), async (req, res) => {
  try {
    // Mocking dependencies for now
    const policy = await getActivePolicyUseCase({} as any, {} as any)();
    res.json(policy);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Internal Server Error' });
  }
});

export { policyRouter };