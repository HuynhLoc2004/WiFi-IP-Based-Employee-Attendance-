import { PolicyEnvironment } from '../../../../packages/contracts/src/policy.js';

export class RuntimeEnvironment {
  private environment: PolicyEnvironment;

  constructor() {
    // For now, we'll hardcode the environment.
    // In a real application, this would be determined by environment variables or configuration.
    this.environment = (process.env.NODE_ENV as PolicyEnvironment) || 'development'; // Default to 'development' or 'test'
    if (this.environment === 'development') {
      this.environment = 'test'; // Map 'development' to 'test' for policy purposes
    }
  }

  getEnvironment(): PolicyEnvironment {
    return this.environment;
  }
}