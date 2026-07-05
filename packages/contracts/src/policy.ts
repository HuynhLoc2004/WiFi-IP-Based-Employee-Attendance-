export type PolicyEnvironment = "test" | "staging" | "production";

export interface IpWhitelistEntry {
  id: string;
  ipAddress: string; // IP address or CIDR range
  label: string;
  enabled: boolean;
  siteId?: string; // Optional, for multi-site support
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
        onTime: { start: string; end: string };
        late: { start: string; end: string };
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
