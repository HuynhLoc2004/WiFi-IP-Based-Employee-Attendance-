import { Injectable } from '@nestjs/common';
import type { TimePolicyConfig, TimeWindow } from '@contracts/policy.js';

@Injectable()
export class TimePolicyService {
  // For now, return a hardcoded policy. This will be replaced with actual policy retrieval later.
  getActiveTimePolicy(): TimePolicyConfig {
    const onTimeWindow: TimeWindow = { start: '08:00', end: '09:00' };
    const lateWindow: TimeWindow = { start: '09:01', end: '10:00' };

    return {
      timezone: 'Asia/Saigon', // Example timezone
      onTimeWindow,
      lateWindow,
    };
  }
}