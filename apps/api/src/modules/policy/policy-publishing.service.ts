import { Injectable } from '@nestjs/common';
import type { PolicyVersion, PolicyEnvironment, IpWhitelistEntry, TimeWindow } from '@contracts/policy.js';
import { v4 as uuidv4 } from 'uuid';

@Injectable()
export class PolicyPublishingService {
  // This would typically interact with a database or a repository
  private policyVersions: PolicyVersion[] = [];

  async publishPolicy(
    environment: PolicyEnvironment,
    timezone: string,
    onTimeWindow: TimeWindow,
    lateWindow: TimeWindow,
    ipWhitelist: IpWhitelistEntry[],
  ): Promise<PolicyVersion> {
    // 1. Validate policy draft
    this.validatePolicyDraft(environment, ipWhitelist, onTimeWindow, lateWindow);

    // 2. Create new immutable PolicyVersion
    const newPolicyVersion: PolicyVersion = {
      policyVersionId: uuidv4(),
      environment,
      effectiveFrom: new Date().toISOString(),
      timezone,
      onTimeWindow,
      lateWindow,
      ipWhitelist,
      duplicateScope: 'employee-business-date', // Fixed for now
      failedAttemptAudit: true, // Assuming true for MVP
      failedAttemptReceipt: false, // Assuming false for MVP
    };

    // In a real application, this would involve persisting to a database
    this.policyVersions.push(newPolicyVersion);

    // 3. Mark it active for the selected environment (simplified for in-memory)
    // In a real system, this would involve updating a pointer to the active policy for the environment.
    // For this in-memory example, we'll just return the new policy.

    // 4. Generate an audit event (placeholder)
    console.log(`Audit: Policy published for environment ${environment}, version ${newPolicyVersion.policyVersionId}`);

    return newPolicyVersion;
  }

  private validatePolicyDraft(
    environment: PolicyEnvironment,
    ipWhitelist: IpWhitelistEntry[],
    onTimeWindow: TimeWindow,
    lateWindow: TimeWindow,
  ): void {
    // Production requires at least one enabled whitelist entry
    if (environment === 'production' && ipWhitelist.filter(entry => entry.enabled).length === 0) {
      throw new Error('Production policy requires at least one enabled IP whitelist entry.');
    }

    // Validate time windows
    this.validateTimeWindow(onTimeWindow, 'ON_TIME');
    this.validateTimeWindow(lateWindow, 'LATE');
    this.validateTimeWindowOverlap(onTimeWindow, lateWindow);
  }

  private validateTimeWindow(window: TimeWindow, name: string): void {
    if (!window.start || !window.end) {
      throw new Error(`${name} window start and end times are required.`);
    }
    // Basic format validation (e.g., "HH:MM")
    if (!/^\d{2}:\d{2}$/.test(window.start) || !/^\d{2}:\d{2}$/.test(window.end)) {
      throw new Error(`${name} window times must be in HH:MM format.`);
    }
    // Further time logic could be added here (e.g., start < end)
  }

  private validateTimeWindowOverlap(onTime: TimeWindow, late: TimeWindow): void {
    // Convert "HH:MM" to minutes for easier comparison
    const toMinutes = (time: string) => {
      const [hours, minutes] = time.split(':').map(Number);
      return hours * 60 + minutes;
    };

    const onTimeStart = toMinutes(onTime.start);
    const onTimeEnd = toMinutes(onTime.end);
    const lateStart = toMinutes(late.start);
    const lateEnd = toMinutes(late.end);

    // Check for overlap between onTime and late windows
    // This is a simplified check; a more robust solution would handle wrap-around (e.g., 23:00-01:00)
    if (
      (onTimeStart < lateEnd && lateStart < onTimeEnd) ||
      (lateStart < onTimeEnd && onTimeStart < lateEnd)
    ) {
      throw new Error('ON_TIME and LATE windows cannot overlap.');
    }
  }
}