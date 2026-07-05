import type { PolicyEnvironment, IpWhitelistEntry } from '@trust-attendance/contracts/policy';
import { RuntimeEnvironment } from '../environment/runtime-environment.js';

export class IpWhitelistService {
  private runtimeEnvironment: RuntimeEnvironment;

  constructor(runtimeEnvironment: RuntimeEnvironment) {
    this.runtimeEnvironment = runtimeEnvironment;
  }

  getIpWhitelist(): IpWhitelistEntry[] {
    const environment = this.runtimeEnvironment.getEnvironment();

    if (environment === 'test' || environment === 'development') {
      // Mock/sandbox IPs for test/development environments
      return [
        { id: 'mock-1', ipAddress: '127.0.0.1', label: 'Localhost', enabled: true },
        { id: 'mock-2', ipAddress: '192.168.1.0/24', label: 'Local Network', enabled: true },
      ];
    } else if (environment === 'production') {
      // In a real application, this would come from environment variables or a configuration service
      const productionIpWhitelist = process.env.PRODUCTION_IP_WHITELIST;
      if (productionIpWhitelist) {
        try {
          const parsedList: IpWhitelistEntry[] = JSON.parse(productionIpWhitelist);
          return parsedList.filter(entry => entry.enabled);
        } catch (error) {
          console.error('Error parsing PRODUCTION_IP_WHITELIST:', error);
          return [];
        }
      }
      return [];
    }
    return [];
  }

  isIpWhitelisted(ipAddress: string): boolean {
    const whitelist = this.getIpWhitelist();
    // Simple check for now, more robust CIDR matching would be needed for production
    return whitelist.some(entry => entry.enabled && entry.ipAddress === ipAddress);
  }
}