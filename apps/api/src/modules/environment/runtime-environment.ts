import type { PolicyEnvironment } from '@contracts/policy.js';

export class RuntimeEnvironment {
  private environment: PolicyEnvironment;

  constructor() {
    // For now, we'll hardcode the environment.
    // In a real application, this would be determined by environment variables or configuration.
    this.environment = (process.env.NODE_ENV as PolicyEnvironment) || 'test'; // Default to 'test'
  }

  getEnvironment(): PolicyEnvironment {
    return this.environment;
  }
}