export type PolicyEnvironment = "test" | "staging" | "production";

export interface IpWhitelistEntry {
  id: string;
  ipAddress: string; // IP address or CIDR range
  label: string;
  enabled: boolean;
  siteId?: string; // Optional, for multi-site support
}

export interface TimeWindow {
  start: string; // e.g., "08:00"
  end: string;   // e.g., "09:00"
}

export interface TimePolicyConfig {
  timezone: string; // e.g., "Asia/Saigon"
  onTimeWindow: TimeWindow;
  lateWindow: TimeWindow;
}

export type ActivePolicyContextResponse =
  | {
      status: "ACTIVE";
      environment: PolicyEnvironment;
      policyVersionId: string;
      timezone: string;
      whitelistSummary: {
        enabledEntryCount: number;
        disabledEntryCount?: number;
        siteLabels?: string[];
      };
      ipWhitelist: IpWhitelistEntry[]; // Add the full IP whitelist
      timeWindows: {
        onTime: TimeWindow;
        late: TimeWindow;
      };
      duplicateScope: "employee-business-date";
      checkInFailClosed: false;
    }
  | {
      status: "MISSING_POLICY";
      environment: PolicyEnvironment;
      message: string;
      checkInFailClosed: boolean;
    };
