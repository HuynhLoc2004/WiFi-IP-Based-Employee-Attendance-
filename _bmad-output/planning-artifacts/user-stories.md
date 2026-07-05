---
title: "User Stories: TrustAttendance MVP"
status: "in-progress"
created: "2026-07-05"
updated: "2026-07-05"
source: "_bmad-output/planning-artifacts/epics.md"
---

# User Stories: TrustAttendance MVP

## Epic 2: Employee check-in va nhan receipt khach quan

Employee co the xem ngu canh check-in, gui check-in, nhan ket qua ro rang cho `ON_TIME`, `LATE`, `FAIL_TIME_WINDOW`, IP invalid, duplicate va loi he thong. Backend dung `CheckInPolicyEngine`, server time, trusted IP, duplicate prevention va tao receipt 2 lop.

### Story 2.1: View Current Check-in Status

As an Employee,
I want to view my current business date and check-in status,
So that I know whether I need to check in and what the system has already recorded.

**Acceptance Criteria:**

**Given** an Employee is authenticated
**When** the Employee opens the Check-in screen
**Then** the system displays the backend-provided business date, attendance period, current status, and available action
**And** the UI does not derive business date or status from client time.

**Given** the Employee has no valid attendance record for the current period
**When** the Check-in screen loads
**Then** the UI displays a check-in CTA
**And** the CTA is enabled only when backend status indicates check-in can be attempted.

**Given** the Employee already has an attendance record for the current period
**When** the Check-in screen loads
**Then** the UI displays the recorded attendance status and receiptCode
**And** the UI does not offer a new record-creating CTA.

**Given** the backend cannot determine an active policy or business date
**When** the Check-in screen loads
**Then** the UI displays a safe unavailable state
**And** it does not show an assumed attendance result.

### Story 2.2: Submit Check-in Through Server Policy Engine

As an Employee,
I want to submit my check-in through the backend,
So that the system decides attendance using server time, trusted public IP, active policy, and duplicate state instead of client-provided facts.

**Acceptance Criteria:**

**Given** an Employee is authenticated and eligible to attempt check-in
**When** the Employee presses the check-in CTA
**Then** the client sends a backend check-in request with actor/session identity and non-sensitive client metadata only
**And** the request does not include client timestamp as a decision input.

**Given** the backend receives a check-in request
**When** it prepares the evaluation input
**Then** it resolves trusted public IP, serverReceivedAt, businessDate, active PolicyVersion, environment, and duplicate state server-side
**And** passes only normalized input into `CheckInPolicyEngine`.

**Given** `CheckInPolicyEngine` evaluates the request
**When** it returns a decision
**Then** the decision includes attendanceStatus, validRecord, reasonCodes, policyVersionId, and businessDate
**And** the engine does not read database, HTTP headers, auth/session, or client time directly.

**Given** the check-in request is being processed
**When** the UI is waiting for a response
**Then** the check-in CTA is disabled or placed in a submitting state
**And** the Employee cannot accidentally submit multiple free-form record-creating requests from the same screen state.

### Story 2.3: Record Successful ON_TIME and LATE Check-ins with Receipt

As an Employee,
I want successful check-ins to create a durable attendance record and receipt,
So that I immediately receive objective proof of whether I was `ON_TIME` or `LATE`.

**Acceptance Criteria:**

**Given** `CheckInPolicyEngine` returns `ON_TIME` with `validRecord=true`
**When** the backend commits the check-in
**Then** it creates an Attendance Record, Receipt, and audit event in one logical transaction
**And** the API response returns `requestStatus=COMMITTED`, `attendanceStatus=ON_TIME`, `receiptCode`, `requestId`, and `employeeVisibleSummary`.

**Given** `CheckInPolicyEngine` returns `LATE` with `validRecord=true`
**When** the backend commits the check-in
**Then** it creates an Attendance Record, Receipt, and audit event in one logical transaction
**And** the API response returns `requestStatus=COMMITTED`, `attendanceStatus=LATE`, `receiptCode`, `requestId`, and `employeeVisibleSummary`.

**Given** the Employee receives an `ON_TIME` result
**When** the Check-in screen displays the result
**Then** it shows success, server timestamp, business date, receiptCode, and a clear confirmation message
**And** the receiptCode can be copied.

**Given** the Employee receives a `LATE` result
**When** the Check-in screen displays the result
**Then** it clearly shows `LATE`, server timestamp, business date, receiptCode, and a short explanation
**And** it does not use wording that implies the Employee was on time.

**Given** the Employee response includes `employeeVisibleSummary`
**When** the UI renders the receipt summary
**Then** it includes receiptCode, employee display identifier, business date, server timestamp, attendance status, and message
**And** it does not include full public IP, raw headers, internal user id, or integrity internals.

### Story 2.4: Display Time Window and Network Rejection Outcomes

As an Employee,
I want failed check-in attempts to explain whether the issue is time window or network eligibility,
So that I understand why attendance was not recorded as valid without exposing sensitive metadata.

**Acceptance Criteria:**

**Given** `CheckInPolicyEngine` returns `FAIL_TIME_WINDOW`
**When** the backend responds to the check-in request
**Then** the API response separates transport success from attendance failure using `requestStatus=REJECTED` and `attendanceStatus=FAIL_TIME_WINDOW`
**And** no valid `ON_TIME` or `LATE` attendance record is created.

**Given** the Employee receives `FAIL_TIME_WINDOW`
**When** the Check-in screen displays the result
**Then** it shows that the attempt was outside the allowed time window
**And** it gives a short, neutral instruction to contact HR only if needed, without promising correction or approval.

**Given** trusted public IP does not match the active policy whitelist
**When** the backend evaluates the check-in request
**Then** the response uses `attendanceStatus=IP_NOT_ALLOWED` or equivalent network rejection status
**And** no valid Production attendance record is created.

**Given** the Employee receives a network rejection
**When** the Check-in screen displays the result
**Then** it explains that the current network is not allowed for valid attendance
**And** it does not display the full public IP, raw headers, or other sensitive network metadata.

**Given** failed attempts are configured to create audit evidence
**When** `FAIL_TIME_WINDOW` or IP rejection occurs
**Then** the system records reasonCodes and requestId for privileged audit review
**And** any employee-facing receipt or message clearly marks the outcome as failed/rejected.

### Story 2.5: Prevent Duplicate Valid Check-ins

As an Employee,
I want repeated or concurrent check-in attempts to resolve to one valid attendance record,
So that double-clicks, retries, or network delays do not create conflicting proof.

**Acceptance Criteria:**

**Given** an Employee already has a valid attendance record for the current business date and check-in period
**When** the Employee attempts to check in again
**Then** the backend returns `requestStatus=DUPLICATE` or an equivalent duplicate response
**And** the response includes the existing attendance status and receiptCode when permitted.

**Given** two check-in requests from the same Employee and period are processed concurrently
**When** both requests reach persistence
**Then** the system creates at most one valid attendance record
**And** duplicate prevention is enforced by a transaction, unique constraint, lock, idempotency mechanism, or equivalent reliable guard.

**Given** a duplicate attempt is detected
**When** the UI displays the result
**Then** it shows the previously recorded status and receiptCode or a clear duplicate message
**And** it does not imply a new check-in record was created.

**Given** duplicate attempts are configured for audit
**When** a duplicate occurs
**Then** the duplicate attempt is logged as an append-only audit event
**And** it does not overwrite the original Attendance Record or Receipt.

**Given** the Employee refreshes or reopens the Check-in screen after a duplicate response
**When** the current status endpoint is loaded
**Then** it shows the original valid record and receiptCode
**And** the record remains tied to its original server timestamp and policyVersionId.

## Epic 3: HR bao cao, tra cuu receipt va xuat du lieu co kiem soat

HR co the xem report Production mac dinh loai tru du lieu test, loc theo tieu chi van hanh, xem summary count, tra cuu receiptCode, xem summary/auditDetail theo quyen va export report co audit.

### Story 3.1: View Production Attendance Report with Default Test Data Exclusion

As an HR user,
I want to view attendance report data for a selected business date or period,
So that I can monitor real Production attendance without test or simulated records contaminating the report.

**Acceptance Criteria:**

**Given** an HR user is authenticated and has report access
**When** HR opens the Attendance Report screen
**Then** the system displays report data for the selected business date or attendance period
**And** the default report scope is Production real data only.

**Given** attendance records include `simulated=true` records
**When** HR views the default Production report
**Then** records marked `simulated=true` are excluded from rows, summary counts, and default exports
**And** the UI indicates the current report environment/scope.

**Given** HR changes the business date or period filter
**When** the report reloads
**Then** rows and summary counts are recalculated for the selected range
**And** the query remains limited or paginated to avoid loading unbounded history.

**Given** the Production runtime is active
**When** the report query executes
**Then** it does not read Test database or Test seed data
**And** it uses the Production reporting source only.

### Story 3.2: Filter Attendance Report and Show Summary Counts

As an HR user,
I want to filter attendance records and see summary counts,
So that I can quickly understand attendance patterns and find relevant employees without manually scanning the full report.

**Acceptance Criteria:**

**Given** HR is viewing the Attendance Report
**When** HR filters by attendance status such as `ON_TIME`, `LATE`, `FAIL_TIME_WINDOW`, `IP_NOT_ALLOWED`, or duplicate-related states
**Then** the report rows update to match the selected statuses
**And** summary counts update using the same filter scope.

**Given** HR filters by employee or department
**When** the filter is applied
**Then** the report shows only matching records
**And** the selected filters remain visible in the UI.

**Given** the report contains more rows than the configured page size
**When** HR navigates the report
**Then** pagination or query limits are enforced
**And** the UI does not attempt to load the full historical dataset at once.

**Given** the report is rendered
**When** summary counts are displayed
**Then** counts include at minimum `ON_TIME`, `LATE`, `FAIL_TIME_WINDOW`, and relevant rejected/duplicate categories available in the dataset
**And** simulated/test records remain excluded by default in Production.

### Story 3.3: Lookup Receipt by receiptCode

As an HR user,
I want to look up an attendance receipt by `receiptCode`,
So that I can objectively compare an Employee-provided receipt with the system record during a dispute or inquiry.

**Acceptance Criteria:**

**Given** HR has receipt lookup permission
**When** HR enters a valid receiptCode
**Then** the system returns the matching receipt record
**And** displays `employeeVisibleSummary` exactly enough to compare with the Employee-facing proof.

**Given** HR enters a receiptCode that does not exist
**When** the lookup is submitted
**Then** the system displays a not-found result
**And** does not reveal whether nearby or similarly formatted receiptCodes exist.

**Given** the receipt belongs to a non-Production or simulated record
**When** HR looks it up from a Production report context
**Then** the UI clearly indicates the environment/simulated status
**And** the record is not silently mixed into Production report counts.

**Given** a receipt lookup succeeds
**When** the result is displayed
**Then** it includes receiptCode, employee display identifier, business date, server timestamp, attendance status, and message
**And** it does not expose auditDetail unless the actor has the required permission.

**Given** receipt lookup contains sensitive operational context
**When** HR performs the lookup
**Then** the lookup can be recorded as an audit event according to audit policy
**And** the event includes actor, timestamp, action, target receipt, and requestId.

### Story 3.4: View auditDetail with Role-Based Access

As an authorized HR/Admin/Compliance user,
I want to view protected audit details for a receipt or attendance record,
So that I can understand why the system made a decision without exposing sensitive metadata to unauthorized users.

**Acceptance Criteria:**

**Given** an Employee or unauthorized actor requests receipt details
**When** the receipt is returned
**Then** the response includes only `employeeVisibleSummary`
**And** `auditDetail`, public IP, raw headers, internal user id, reason internals, and integrity internals are not included.

**Given** an HR user has permission to view auditDetail for attendance reconciliation
**When** HR opens audit detail for a receipt
**Then** the system displays allowed audit fields such as serverReceivedAt, policyVersionId, policyTimezone, engineDecision, reasonCodes, duplicate check result, and IP whitelist result
**And** access is enforced server-side, not by UI hiding alone.

**Given** Admin or Compliance has broader audit permission
**When** they view auditDetail
**Then** the system may display deeper privileged fields according to RBAC policy
**And** all sensitive fields remain protected from roles without that permission.

**Given** auditDetail is viewed
**When** the lookup contains sensitive operational metadata
**Then** the system records an audit event according to audit policy
**And** includes actor, timestamp, action, target, requestId, and environment.

**Given** a role lacks auditDetail permission
**When** that actor calls the auditDetail endpoint directly
**Then** the backend denies access
**And** no sensitive audit fields are returned.

### Story 3.5: Export Attendance Report with Permission and Audit Controls

As an HR/Admin user,
I want to export attendance report data using the current filters,
So that I can share or archive attendance evidence without leaking unauthorized or simulated data.

**Acceptance Criteria:**

**Given** an HR/Admin user has export permission
**When** they export the attendance report
**Then** the export uses the currently selected filters, date/period, environment scope, and pagination/export limit rules
**And** Production exports exclude `simulated=true` records by default.

**Given** a user lacks export permission
**When** they attempt to export via UI or direct API call
**Then** the backend denies the export
**And** no report file or export payload is produced.

**Given** an export is generated
**When** the export includes attendance fields
**Then** it includes only fields allowed for the actor's role
**And** sensitive auditDetail fields are excluded unless the actor has explicit permission for them.

**Given** an export action succeeds or fails
**When** the action completes
**Then** the system records an audit event with actor, timestamp, action, filters/scope, environment, result, and requestId
**And** the event is append-only.

**Given** the user is exporting from Test or Staging
**When** the export is generated
**Then** the export clearly marks the environment
**And** simulated/test status is visible so the file cannot be mistaken for Production evidence.

## Epic 4: Compliance-grade immutability va audit trail

Compliance/Admin/HR co the tin rang Attendance Record, Receipt va Audit Event khong bi sua ngam: record/receipt immutable, moi audit event append-only, cac lookup/export/policy/check-in quan trong co dau vet.

### Story 4.1: Preserve Immutable Attendance Records and Receipts

As a Compliance/Admin stakeholder,
I want attendance records and receipts to be immutable after creation,
So that later disputes can rely on original system evidence instead of mutable operational data.

**Acceptance Criteria:**

**Given** an Attendance Record has been created
**When** any normal product API or UI attempts to update its original status, server timestamp, policyVersionId, employeeId, or business date
**Then** the backend rejects the mutation
**And** the original record remains unchanged.

**Given** a Receipt has been created
**When** any normal product API or UI attempts to overwrite its receiptCode, employeeVisibleSummary, auditDetail, or attendanceRecord reference
**Then** the backend rejects the mutation
**And** the receiptCode continues to resolve to the same original receipt.

**Given** a correction or annotation is needed after a record exists
**When** an authorized role records the correction
**Then** the system creates a separate append-only event referencing the original record or receipt
**And** does not alter the original evidence.

**Given** HR looks up a historical receipt after policy changes
**When** the receipt is returned
**Then** it still shows the original server timestamp, original status, and original policyVersionId
**And** it is not recalculated using a newer policy version.

### Story 4.2: Capture Complete auditDetail for Check-in Decisions

As a Compliance/Admin stakeholder,
I want each receipt's auditDetail to capture the inputs and reason codes behind the check-in decision,
So that the organization can explain why a record was `ON_TIME`, `LATE`, rejected, or duplicate.

**Acceptance Criteria:**

**Given** a check-in attempt is evaluated
**When** the system creates auditDetail for the resulting receipt or audit evidence
**Then** auditDetail includes employeeId or protected employee reference, requestId, normalized publicIp, IP whitelist match result, matchedWhitelistEntryId when applicable, policyVersionId, policyTimezone, serverReceivedAt, engineDecision, reasonCodes, duplicate check result, environment, and simulated marker
**And** these fields are stored only in the protected audit layer, not the Employee-visible summary.

**Given** IP whitelist evaluation occurs
**When** auditDetail is generated
**Then** it records whether the IP matched, which whitelist entry matched if any, and the trusted IP source
**And** it does not rely on untrusted raw client headers as proof.

**Given** duplicate detection occurs
**When** auditDetail is generated
**Then** it records whether duplicate was checked, whether duplicate was detected, duplicate scope, and reference to the original record when applicable
**And** the duplicate attempt does not overwrite the original record.

**Given** a policy-based decision is made
**When** auditDetail is reviewed by an authorized role
**Then** it can explain the decision using server time, business date, policyVersionId, policy timezone, and reasonCodes
**And** it does not need to recompute the result from current policy.

**Given** auditDetail contains sensitive metadata
**When** any actor requests it
**Then** access remains governed by RBAC from Epic 3
**And** unauthorized responses do not include protected auditDetail fields.

### Story 4.3: Append Audit Events for Critical Attendance Workflows

As a Compliance/Internal Audit user,
I want critical attendance workflows to produce append-only audit events,
So that policy changes, check-ins, failed attempts, duplicate attempts, lookups, and exports can be reconstructed later.

**Acceptance Criteria:**

**Given** a policy publish succeeds or fails
**When** the action completes
**Then** the system appends an audit event with actor, timestamp, action, target policy/version, environment, result, requestId, and diff/context when available
**And** it does not modify or delete older audit events.

**Given** a check-in attempt results in `ON_TIME`, `LATE`, `FAIL_TIME_WINDOW`, `IP_NOT_ALLOWED`, or `DUPLICATE`
**When** the action completes according to audit policy
**Then** the system appends an audit event with actor/employee reference, timestamp, action, target record or attempt, environment, status, reasonCodes, policyVersionId, and requestId
**And** the event is separate from any mutable UI state.

**Given** a receipt lookup or auditDetail view occurs
**When** the lookup contains sensitive or dispute-relevant evidence
**Then** the system appends an audit event with actor, timestamp, action, target receipt/record, environment, and requestId
**And** the audit event does not expose protected metadata to unauthorized actors.

**Given** a report export succeeds or fails
**When** the export action completes
**Then** the system appends an audit event with actor, timestamp, action, filter/scope, environment, result, and requestId
**And** the event remains queryable for later compliance review.

**Given** any product workflow attempts to update or delete an audit event
**When** the request reaches the backend
**Then** the backend rejects the update/delete operation
**And** audit history remains append-only.
