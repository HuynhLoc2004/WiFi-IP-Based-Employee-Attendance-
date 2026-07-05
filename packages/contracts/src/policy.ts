export type PolicyEnvironment = "test" | "staging" | "production";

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