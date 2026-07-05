import { readFileSync } from "node:fs";
import { test } from "node:test";
import assert from "node:assert/strict";
import {
  createActivePolicyContext,
  createMissingPolicyContext,
  isPolicyEnvironment,
  summarizeWhitelist,
} from "../packages/contracts/src/policy.mjs";

test("PolicyEnvironment supports test, staging, and production", () => {
  assert.equal(isPolicyEnvironment("test"), true);
  assert.equal(isPolicyEnvironment("staging"), true);
  assert.equal(isPolicyEnvironment("production"), true);
  assert.equal(isPolicyEnvironment("dev"), false);
});

test("active policy context exposes required summary fields without raw IP values", () => {
  const context = createActivePolicyContext({
    environment: "production",
    policyVersionId: "policy-v1",
    timezone: "Asia/Ho_Chi_Minh",
    whitelistEntries: [
      { value: "203.0.113.10", enabled: true, label: "HCM Office" },
      { value: "198.51.100.0/24", enabled: false, label: "Legacy Office" },
    ],
    timeWindows: {
      onTime: { start: "07:30", end: "08:30" },
      late: { start: "08:31", end: "09:30" },
    },
    duplicateScope: "employee-business-date",
  });

  assert.equal(context.status, "ACTIVE");
  assert.equal(context.environment, "production");
  assert.equal(context.checkInFailClosed, false);
  assert.deepEqual(context.whitelistSummary, {
    enabledEntryCount: 1,
    disabledEntryCount: 1,
    siteLabels: ["HCM Office", "Legacy Office"],
  });
  assert.equal(JSON.stringify(context).includes("203.0.113.10"), false);
  assert.equal(JSON.stringify(context).includes("198.51.100.0/24"), false);
});

test("missing production policy returns explicit fail-closed context", () => {
  const context = createMissingPolicyContext("production");

  assert.equal(context.status, "MISSING_POLICY");
  assert.equal(context.environment, "production");
  assert.equal(context.checkInFailClosed, true);
});

test("missing non-production policy does not claim production fail-closed writes", () => {
  const context = createMissingPolicyContext("staging");

  assert.equal(context.status, "MISSING_POLICY");
  assert.equal(context.environment, "staging");
  assert.equal(context.checkInFailClosed, false);
});

test("typed policy contract documents the discriminated union", () => {
  const source = readFileSync("packages/contracts/src/policy.ts", "utf8");

  assert.match(source, /export type PolicyEnvironment/);
  assert.match(source, /ActivePolicyContextResponse/);
  assert.match(source, /MISSING_POLICY/);
  assert.match(source, /checkInFailClosed/);
});

test("whitelist summary keeps counts and labels only", () => {
  const summary = summarizeWhitelist([
    { value: "203.0.113.10", enabled: true, label: "HQ" },
    { value: "203.0.113.11", enabled: true },
    { value: "198.51.100.0/24", enabled: false, label: "Backup" },
  ]);

  assert.deepEqual(summary, {
    enabledEntryCount: 2,
    disabledEntryCount: 1,
    siteLabels: ["HQ", "Backup"],
  });
});
