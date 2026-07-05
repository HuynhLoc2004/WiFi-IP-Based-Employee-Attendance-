# Brainstorming Report: WiFi/IP-Based Employee Attendance MVP

## 1. Product Spine

### Core Idea

Build a web MVP for employee attendance that verifies whether an employee is checking in from the company's approved network, using the public IP address of the request rather than reading WiFi SSID or local device IP.

The web MVP validates the core logic first, while keeping the backend rules reusable when the product later moves to Android and iOS apps.

### Real Job To Be Done

For employees, the job is not merely "submit attendance data." The real job is to remove anxiety at the check-in moment: employees should immediately know whether their attendance counted, why it failed if it failed, and have a receipt they can refer to later.

For HR/management, the job is to remove the need to act as a referee. The system should create a single objective source of truth that both employees and HR can trust, replacing memory-based disputes with receipt-backed evidence.

### MVP Principle

The MVP must prove the trustworthy attendance spine:

- Server-side network verification
- Server-side time policy
- Personal authenticated check-in
- One valid check-in per employee per day
- Immutable receipt/audit trail
- HR-reportable evidence
- Clear separation between test/simulated data and real production data

Features outside this spine should be deferred to the PRD or later phases.

## 2. MVP Scope

### Must Have

- Employee Check-in screen
- Admin screen for Network Policy and Time Policy configuration
- HR Report screen with receipt-code lookup
- Backend CheckInPolicyEngine
- Public IP whitelist matching
- Configurable attendance time windows
- Server time as the only source of truth
- Authenticated employee session before check-in
- One valid check-in per employee per day
- Receipt for both successful and failed check-in attempts
- Immutable append-only audit records
- Test/production separation
- Basic token/session validation and API rate limiting

### Should Have

- Receipt visibility separation:
  - Employee-safe summary
  - HR-visible business reason
  - Admin-only technical/security audit detail
- Admin audit trail for policy creation and changes
- Default exclusion of simulated records from HR reports and exports
- Easy receipt lookup from HR Report

### Could Have Later

- Exception approval workflow
- Notifications/reminders
- Employee onboarding workflow
- More detailed HR/manager/admin permission model
- Handling for full system outage or degraded mode
- Production network segmentation or internal-only backend access

### Won't Build In This MVP

- Native Android/iOS app builds
- Reading WiFi SSID from browser
- Relying on local/private device IP such as `192.168.x.x`
- Exception approval inside the app
- Complex production network segmentation
- Separate Audit Lookup screen

## 3. Functional Requirements By Screen

### 3.1 Employee Check-in

Purpose: give employees a one-touch, no-ambiguity check-in experience.

Functional requirements:

- Employee must log in before checking in.
- Main screen shows current network/check-in eligibility state clearly.
- Main action is a single prominent `Check-in` button.
- On tap/click, the client sends a check-in request to the backend.
- Client must not send or influence trusted time; server computes `serverTime`.
- UI must show immediate success or failure feedback using color and clear message.
- On supported devices later, feedback may include sound/vibration.
- Successful check-in shows a receipt immediately.
- Failed check-in also shows a failure receipt when applicable.
- If the employee already has a valid check-in for the day, the system returns the existing receipt rather than creating a duplicate.

Example receipt summary:

```text
Đã ghi nhận 08:00:12 - Văn phòng HCM - Mã #A7K2
```

Example failure summary:

```text
Không ghi nhận: Bạn chưa kết nối mạng công ty - Mã #R8Q1
```

### 3.2 Admin: Network Policy + Time Policy

Purpose: let admins configure the rules without hard-coding company-specific details.

Network Policy requirements:

- Admin can add, edit, deactivate, and view approved public IPs or CIDR ranges.
- Each policy can represent one office/branch.
- Multiple offices/branches must be supported.
- Policy must not assume only one company IP.
- Network verdict is based on request public IP matching an active policy.
- Browser SSID and local device IP are not trusted inputs.
- Test policies are allowed for MVP testing and must be explicit.

Time Policy requirements:

- Admin can configure attendance windows.
- Example policy:
  - `ON_TIME`: 07:45-08:00
  - `LATE`: 08:00:01-08:15
  - `FAIL_TIME_WINDOW`: after 08:15
- Exact times must be configurable, not hard-coded.
- Policy may be scoped by company, office, or department.
- Time policy must include timezone.

Test/production guardrails:

- Test and production environments should use separate databases.
- `NetworkPolicy.policyType` supports `production` and `test`.
- Test policies must have `expiresAt`.
- Receipts generated from test policies must be marked `simulated: true`.
- HR reports and exports exclude `simulated: true` by default.
- Test policies must track `createdBy`, `effectiveFrom`, and expiration.
- No mechanism should allow test data to silently become real data.

### 3.3 HR Report

Purpose: let HR review attendance data and resolve disputes from a shared source of truth.

Functional requirements:

- HR can view attendance records by date, employee, office, status, and verdict.
- HR Report includes search by `receiptCode`.
- Receipt lookup is integrated into HR Report, not a separate screen.
- Reports exclude `simulated: true` by default.
- HR can explicitly enable a filter to view simulated/test records.
- Network/time failures appear in HR reports.
- Duplicate/session technical states are logged but not counted as attendance failures.
- Security-related details are restricted to higher-privilege HR/admin users.

## 4. Backend Policy Engine

### CheckInPolicyEngine

The central backend rule component should be reusable by web, Android, and iOS clients.

Inputs:

- `employeeId`
- authenticated session/token
- request public IP
- `serverNow`
- active `NetworkPolicy` records
- active `AttendanceTimePolicy`
- existing check-in record for employee/date
- security context and rate-limit state

Outputs:

- `identityVerdict`
- `networkVerdict`
- `timeVerdict`
- `duplicateVerdict`
- `securityVerdict`
- `finalStatus`
- receipt/audit record

Key rules:

- Trust server time only.
- Trust request public IP as observed by backend/proxy.
- Do not trust client-provided time.
- Do not trust client-provided network name.
- Enforce one valid check-in per employee per day.
- Return existing receipt for duplicate valid check-in attempts.
- Always create audit evidence for failed attempts, with visibility controls.

## 5. Data Model Draft

### Employee

- `id`
- `employeeCode`
- `fullName`
- `email`
- `departmentId`
- `officeId`
- `status`
- `createdAt`
- `updatedAt`

### UserAccount / AuthSession

- `id`
- `employeeId`
- `role`
- `sessionId`
- `tokenHash`
- `expiresAt`
- `lastSeenAt`
- `createdAt`

MVP roles may be coarse:

- `employee`
- `hr`
- `admin`

Detailed HR/manager/admin permissions are deferred to PRD/later design.

### Office

- `id`
- `name`
- `locationLabel`
- `status`
- `createdAt`
- `updatedAt`

### NetworkPolicy

- `id`
- `officeId`
- `label`
- `publicIpOrCidr`
- `policyType`: `production` | `test`
- `status`: `active` | `inactive`
- `effectiveFrom`
- `effectiveTo`
- `expiresAt`
- `createdBy`
- `createdAt`
- `updatedBy`
- `updatedAt`
- `lastVerifiedAt`

Rules:

- `expiresAt` is required for `policyType = test`.
- Production policy changes should be more tightly controlled than test policy changes.

### AttendanceTimePolicy

- `id`
- `scopeType`: `company` | `office` | `department`
- `scopeId`
- `timezone`
- `onTimeStart`
- `onTimeEnd`
- `lateEnd`
- `allowEarlyCheckIn`
- `effectiveFrom`
- `effectiveTo`
- `status`
- `createdBy`
- `createdAt`
- `updatedBy`
- `updatedAt`

### CheckInReceipt / AttendanceAttempt

This is the core immutable audit record. It should be append-only.

- `id`
- `receiptCode`
- `employeeId`
- `serverTime`
- `attendanceDate`
- `requestPublicIp`
- `matchedNetworkPolicyId`
- `matchedTimePolicyId`
- `networkVerdict`
- `timeVerdict`
- `identityVerdict`
- `duplicateVerdict`
- `securityVerdict`
- `finalStatus`
- `countsAsAttendance`
- `simulated`
- `failureReason`
- `employeeVisibleSummary`
- `hrVisibleReason`
- `adminAuditDetail`
- `sourceEvidenceSnapshot`
- `futureActionHint`
- `createdAt`

Rules:

- Successful and failed attempts both get receipts.
- Receipts are immutable.
- Adjustments or future exception approvals must create new records referencing the original receipt.
- `FAIL_TIME_WINDOW` receipts should preserve enough data for future exception workflow.

### PolicyAuditLog

- `id`
- `entityType`: `NetworkPolicy` | `AttendanceTimePolicy`
- `entityId`
- `action`: `created` | `updated` | `deactivated`
- `beforeSnapshot`
- `afterSnapshot`
- `performedBy`
- `performedAt`
- `reason`

## 6. Verdicts And Statuses

### Identity Verdict

- `IDENTITY_VALID`
- `IDENTITY_MISSING`
- `IDENTITY_SESSION_INVALID`

### Network Verdict

- `NETWORK_MATCHED`
- `NETWORK_NOT_MATCHED`
- `NETWORK_POLICY_EXPIRED`
- `NETWORK_POLICY_MISSING`

### Time Verdict

- `EARLY`
- `ON_TIME`
- `LATE`
- `FAIL_TIME_WINDOW`

### Duplicate Verdict

- `NO_EXISTING_VALID_CHECKIN`
- `DUPLICATE_ALREADY_CHECKED_IN`

### Security Verdict

- `SECURITY_OK`
- `SECURITY_RATE_LIMITED`
- `SECURITY_TOKEN_INVALID`
- `SECURITY_SUSPECTED`

### Final Status

- `SUCCESS_VALID_CHECKIN`
- `SUCCESS_LATE_CHECKIN`
- `DUPLICATE_ALREADY_CHECKED_IN`
- `FAIL_NETWORK`
- `FAIL_TIME_WINDOW`
- `FAIL_SESSION_INVALID`
- `FAIL_SECURITY_SUSPECTED`

## 7. Reporting Semantics

### Counts As Attendance

Counts:

- `SUCCESS_VALID_CHECKIN`
- `SUCCESS_LATE_CHECKIN`

Does not count:

- `FAIL_NETWORK`
- `FAIL_TIME_WINDOW`
- `FAIL_SESSION_INVALID`
- `FAIL_SECURITY_SUSPECTED`

Technical, not attendance failure:

- `DUPLICATE_ALREADY_CHECKED_IN`

### Failure Visibility

Network/time failures:

- Stored fully
- Shown clearly to employee
- Included in HR reports

Duplicate/session states:

- Stored fully
- Not counted as attendance failure
- Treated as technical state

Security failures:

- Stored with technical detail for audit
- Employee sees generic message
- Detailed view restricted to high-privilege HR/admin

## 8. Deferred Topics For PRD

The brainstorm intentionally stops before expanding these areas:

- Employee onboarding
- Detailed role/permission design
- Reminder notifications
- Handling full system outage or backend downtime
- Exception approval workflow
- Native mobile-specific APIs and packaging
- Production network segmentation

## 9. Recommended Next Step

Use this report as input to `bmad-prd` or `bmad-spec`.

Recommended next artifact:

- PRD if the goal is product requirements and stakeholder clarity.
- SPEC if the goal is a compact machine-readable contract for implementation planning.
