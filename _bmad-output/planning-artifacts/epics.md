---
stepsCompleted:
  - step-01-validate-prerequisites
  - step-02-design-epics
  - step-03-create-stories
  - step-04-final-validation
inputDocuments:
  - "_bmad-output/planning-artifacts/prds/prd.md"
  - "_bmad-output/planning-artifacts/architecture.md"
  - "_bmad-output/planning-artifacts/architecture/architecture-TestBmad-methods-2026-07-05/ARCHITECTURE-SPINE.md"
---

# TestBmad-methods - Epic Breakdown

## Overview

This document provides the complete epic and story breakdown for TestBmad-methods, decomposing the requirements from the PRD, UX Design if it exists, and Architecture requirements into implementable stories.

## Requirements Inventory

### Functional Requirements

FR1: Employee Check-in phải hiển thị ngày làm việc/kỳ điểm danh, trạng thái hiện tại và CTA check-in dựa trên dữ liệu backend, không tự suy luận bằng client time.

FR2: Employee có thể gửi check-in qua backend; request không chứa timestamp quyết định nghiệp vụ từ client, backend tự lấy IP public và server time.

FR3: Khi decision là `ON_TIME`, Employee Check-in hiển thị trạng thái thành công, server timestamp, business date, receiptCode và thông điệp xác nhận.

FR4: Khi decision là `LATE`, Employee Check-in hiển thị rõ trạng thái late, server timestamp, receiptCode và thông điệp giải thích ngắn.

FR5: Khi decision là `FAIL_TIME_WINDOW`, Employee Check-in hiển thị lý do ngoài cửa sổ giờ, không ghi nhận như `ON_TIME`/`LATE`, và không hứa HR sẽ sửa hoặc duyệt lại.

FR6: Khi IP public không nằm trong whitelist, Employee Check-in hiển thị mạng hiện tại không được phép điểm danh hợp lệ, không lộ IP đầy đủ cho Employee.

FR7: Hệ thống phải chặn duplicate check-in trong cùng kỳ điểm danh và trả về record/receipt đã tồn tại hoặc trạng thái duplicate rõ ràng.

FR8: Khi backend/database/audit persistence lỗi trước khi tạo receipt, UI phải thông báo attendance chưa được xác nhận và dùng lookup/idempotency để tránh tạo record trùng khi retry.

FR9: Admin có thể quản lý IP whitelist theo môi trường và site/văn phòng nếu cần; Production không được publish policy nếu whitelist rỗng.

FR10: Admin có thể cấu hình timezone chuẩn của công ty; thay đổi timezone chỉ áp dụng cho policy version mới và không phân loại lại record cũ.

FR11: Admin có thể cấu hình cửa sổ `ON_TIME`; hệ thống phải validate cấu hình không hợp lệ trước khi publish.

FR12: Admin có thể cấu hình cửa sổ `LATE`; hệ thống phải validate overlap/gap theo policy đã chốt.

FR13: Hệ thống phải suy ra `FAIL_TIME_WINDOW` cho check-in nằm ngoài các cửa sổ hợp lệ `ON_TIME` và `LATE`.

FR14: Khi Admin lưu/publish policy, hệ thống tạo policy version mới, immutable, có hiệu lực rõ và có audit event.

FR15: Admin có thể xem lịch sử policy version và audit event liên quan đến thay đổi policy.

FR16: Admin screen phải có guardrail môi trường Test/Production, không cho whitelist/policy Test áp dụng nhầm vào Production.

FR17: HR có thể xem report theo ngày làm việc hoặc kỳ điểm danh, mặc định chỉ tính dữ liệu Production thật.

FR18: HR có thể lọc report theo trạng thái, nhân viên, phòng ban và các tiêu chí vận hành cần thiết.

FR19: HR Report phải hiển thị summary count cho các trạng thái như `ON_TIME`, `LATE`, `FAIL_TIME_WINDOW` và các nhóm liên quan.

FR20: HR có thể tra cứu attendance/receipt bằng `receiptCode`.

FR21: Receipt lookup phải hiển thị `employeeVisibleSummary` để đối chiếu với bằng chứng Employee nhìn thấy.

FR22: Receipt lookup phải hiển thị `auditDetail` chỉ khi actor có quyền phù hợp.

FR23: HR/Admin có thể export report có kiểm soát quyền, filter mặc định loại trừ dữ liệu test và tạo audit event.

FR24: `CheckInPolicyEngine` phải dùng server time làm nguồn thời gian duy nhất cho decision `ON_TIME`, `LATE`, `FAIL_TIME_WINDOW`.

FR25: `CheckInPolicyEngine` phải xác thực IP public bằng whitelist trong active policy, theo đúng môi trường.

FR26: `CheckInPolicyEngine` phải phân loại check-in thành `ON_TIME`, `LATE` hoặc `FAIL_TIME_WINDOW` sau khi IP hợp lệ và duplicate pass.

FR27: `CheckInPolicyEngine` phải chặn Employee tạo nhiều attendance record hợp lệ trong cùng kỳ điểm danh, kể cả khi request đồng thời.

FR28: Production phải fail closed nếu thiếu policy, whitelist, database write hoặc audit persistence; không có trạng thái hợp lệ tạm tính.

FR29: `employeeVisibleSummary` phải gồm receiptCode, employee display identifier, business date, server timestamp, attendance status và message.

FR30: `employeeVisibleSummary` không được lộ IP public đầy đủ, raw headers, internal user id hoặc integrity internals.

FR31: `auditDetail` phải lưu IP public, whitelist result, policyVersionId, server timestamp, engine decision, duplicate check result và reason codes.

FR32: `auditDetail` chỉ được xem bởi vai trò được phân quyền như HR/Admin/Compliance theo RBAC.

FR33: Attendance Record sau khi tạo là immutable; không có endpoint nghiệp vụ sửa trực tiếp record gốc.

FR34: Receipt sau khi tạo là immutable; receiptCode luôn trỏ tới cùng receipt gốc.

FR35: Audit trail phải append-only; policy change, check-in, failed attempt, duplicate attempt, lookup/export quan trọng đều có thể có audit event.

FR36: Test và Production phải dùng database vật lý hoặc logical database tách biệt.

FR37: Production runtime không được đọc Test database hoặc test seed data.

FR38: Test không được import Production data thô nếu chưa sanitize/anonymize.

FR39: Mọi attendance record, receipt, audit event hoặc employee mock tạo bởi test/demo/seed phải đánh dấu `simulated=true`.

FR40: HR Report mặc định phải loại trừ mọi record có `simulated=true`.

FR41: Hệ thống phải phân biệt loại dữ liệu và policy theo môi trường ở tầng domain/schema validation để ngăn lẫn Test/Production.

FR42: Production không được chạy hoặc tạo attendance record hợp lệ nếu thiếu database URL, whitelist, audit persistence hoặc environment marker.

FR43: Mọi màn hình Test/Staging phải hiển thị rõ đây không phải Production.

### NonFunctional Requirements

NFR1 Security: RBAC phải ngăn Employee xem `auditDetail`; mọi quyền xem audit, export, policy publish và receipt lookup nhạy cảm phải enforced server-side.

NFR2 Security: `receiptCode` phải đủ khó đoán để tránh enumeration; không dùng format suy ra employeeId hoặc auto-increment.

NFR3 Security/Privacy: Public IP và raw network metadata là dữ liệu nhạy cảm; Employee UI không hiển thị đầy đủ và log thường phải mask hoặc bảo vệ.

NFR4 Security: Production không được bật mock adapters, debug bypass hoặc fake server time.

NFR5 Reliability: Check-in path ưu tiên tính nhất quán dữ liệu hơn phản hồi "thành công" khi persistence chưa chắc chắn.

NFR6 Reliability: Attendance Record, Receipt và Audit Event phải được tạo theo cùng transaction logic hoặc cơ chế đảm bảo không sinh receipt mồ côi.

NFR7 Reliability: Duplicate prevention phải an toàn trước double-click, retry và request đồng thời.

NFR8 Observability: Hệ thống cần log decision reason đủ để debug nhưng không lộ dữ liệu nhạy cảm trong log không bảo vệ.

NFR9 Observability: Missing Production config, missing whitelist, audit persistence failure và database mismatch phải tạo alert hoặc operational error rõ.

NFR10 Observability: Mỗi check-in response nên có `requestId` để support đối chiếu.

NFR11 Performance: Employee check-in nên có p95 dưới 2 giây trong điều kiện bình thường để giảm retry/double-click. [ASSUMPTION cần xác nhận theo hạ tầng.]

NFR12 Performance: HR Report phải phân trang hoặc giới hạn query để không tải toàn bộ lịch sử lớn trong một lần.

NFR13 Privacy/Data Governance: `employeeVisibleSummary` chỉ chứa dữ liệu cần thiết cho Employee.

NFR14 Privacy/Data Governance: `auditDetail` chỉ hiển thị theo quyền, export report phải kiểm soát quyền và ghi audit.

NFR15 Privacy/Data Governance: Retention policy cho attendance/audit data cần được xác nhận trước Production.

### Additional Requirements

- Architecture chỉ định MVP dùng mô hình Hexagonal Modular Monolith để giữ transaction/audit consistency trong một deployable backend, đồng thời tách domain và ports để bảo vệ logic nghiệp vụ.

- Backend là nơi duy nhất xác định public IP, server time, active policy version, duplicate status và final decision.

- `CheckInPolicyEngine` phải là package domain thuần, không import controller, ORM, request object, HTTP headers, auth/session hoặc SDK vendor.

- Web UI chỉ hiển thị kết quả do backend trả về; không tự tính business date hoặc attendance status.

- Audit và receipt trong Production không phải side effect best-effort; thiếu audit persistence thì fail closed.

- Seed cấu trúc repo đề xuất gồm `apps/api`, `apps/web`, `packages/domain`, `packages/contracts`, `packages/test-fixtures`, `infra/db`, `infra/deploy`.

- Backend module seed gồm auth/RBAC, check-in, policy, receipt, report, audit và environment/runtime guard.

- `CheckInPolicyEngine` nhận input normalized gồm employeeId, environment, publicIp, serverReceivedAt, businessDate, activePolicy và duplicateState.

- Decision contract phải trả `attendanceStatus`, `validRecord`, `reasonCodes`, `policyVersionId` và `businessDate`.

- API response phải tách `requestStatus` (`COMMITTED`, `REJECTED`, `DUPLICATE`, `UNKNOWN_RETRY_LOOKUP_REQUIRED`) khỏi `attendanceStatus`.

- Data model seed cần có Employee, PolicyVersion, AttendanceRecord, Receipt và AuditEvent.

- Persistence phải enforce unique valid check-in theo `(environment, employee_id, business_date, attendance_type)` khi `valid_record=true`.

- `receipt_code` phải unique, non-sequential và hard to guess.

- Receipt immutable: không update `employee_visible_summary`, `audit_detail`, `attendance_record_id`.

- Audit append-only: application không expose update/delete audit event.

- Production report/export mặc định filter `environment='production' AND simulated=false`.

- `PolicyVersion` là snapshot immutable gồm environment, timezone, effectiveFrom, ipWhitelist, timeWindows, duplicateScope, failedAttemptAudit và failedAttemptReceipt.

- Trusted IP resolver chỉ tin remote address hoặc headers từ trusted proxy/gateway đã cấu hình; không tin raw `X-Forwarded-For` từ request không qua proxy trusted.

- Production startup guard phải kiểm tra env marker, DB URL không trùng test, active policy, whitelist không rỗng, audit persistence, mock/fake clock disabled và trusted proxy explicit.

- Test fixtures/demo/seed builders luôn set `simulated=true` và không được import bởi production runtime.

- Mỗi request cần `requestId`; decision logs nên gồm actorId, environment, businessDate, policyVersionId, attendanceStatus, reasonCodes và duplicate result.

- Test strategy phải bao gồm unit tests cho IP/CIDR, time window boundary, duplicate state, absence of client time trong engine input; application tests cho transaction/audit/fail closed; authorization tests cho auditDetail; environment tests cho Test/Production isolation.

- Starter template chưa được architecture chốt như một template cụ thể; implementation order bắt đầu bằng scaffold monorepo `apps/api`, `apps/web`, `packages/domain`, `packages/contracts`.

### UX Design Requirements

UX-DR1: Employee Check-in phải hiển thị business date/server context từ backend, trạng thái hiện tại và CTA check-in ổn định khi chưa có record hợp lệ.

UX-DR2: Employee Check-in phải có trạng thái loading/đang gửi, disable thao tác phù hợp để giảm double-click và retry tự do.

UX-DR3: Employee Check-in phải phân biệt rõ `ON_TIME`, `LATE`, `FAIL_TIME_WINDOW`, `IP_NOT_ALLOWED`, `DUPLICATE` và lỗi hệ thống; không dùng copy mơ hồ làm Employee hiểu nhầm.

UX-DR4: Employee Check-in phải hiển thị receiptCode có thể copy khi backend đã commit receipt thành công.

UX-DR5: Employee UI không hiển thị public IP đầy đủ hoặc metadata nhạy cảm; nếu cần chỉ hiển thị thông điệp an toàn như mạng công ty đã khớp/chưa khớp.

UX-DR6: Khi timeout hoặc kết quả chưa chắc commit, UI phải chuyển sang trạng thái lookup/status thay vì cho submit lại tự do.

UX-DR7: Admin Policy screen phải hiển thị active policy, timezone, whitelist, time windows và environment rõ ràng.

UX-DR8: Admin Policy screen phải hỗ trợ draft/publish policy, validate lỗi whitelist rỗng, timezone thiếu và overlap time window trước khi publish.

UX-DR9: Admin Policy screen phải hiển thị lịch sử policy version và audit context đủ để Admin đối chiếu thay đổi.

UX-DR10: Mọi màn hình Test/Staging phải có nhãn environment rõ để screenshot hoặc thao tác test không bị nhầm với Production.

UX-DR11: HR Report phải hỗ trợ filter theo business date, department, status và employee, đồng thời có pagination/query limit.

UX-DR12: HR Report phải hiển thị summary count và mặc định loại trừ simulated/test data trong Production.

UX-DR13: HR Report phải có receipt lookup theo receiptCode, hiển thị employeeVisibleSummary cho đối chiếu.

UX-DR14: HR/Admin/Compliance UI chỉ hiển thị auditDetail khi role đủ quyền; Employee không có đường xem auditDetail.

UX-DR15: Export report phải là thao tác có kiểm soát quyền, có chỉ báo filter/environment hiện tại và tạo audit event.

### FR Coverage Map

FR1: Epic 2 - Employee Check-in hien thi business date, ky diem danh, trang thai hien tai va CTA dua tren backend context.

FR2: Epic 2 - Employee gui check-in qua backend; backend tu lay IP public va server time.

FR3: Epic 2 - Employee nhan ket qua `ON_TIME` voi server timestamp, business date va receiptCode.

FR4: Epic 2 - Employee nhan ket qua `LATE` ro rang voi timestamp, receiptCode va thong diep giai thich.

FR5: Epic 2 - Employee thay ly do `FAIL_TIME_WINDOW` va khong bi hieu nham la attendance hop le.

FR6: Epic 2 - Employee thay thong bao IP/network khong hop le ma khong lo metadata nhay cam.

FR7: Epic 2 - Duplicate check-in bi chan va tra ve receipt/trang thai duplicate ro rang.

FR8: Epic 2 - Loi he thong/timeout duoc xu ly an toan bang lookup/idempotency.

FR9: Epic 1 - Admin quan ly IP whitelist theo moi truong/site va khong publish Production whitelist rong.

FR10: Epic 1 - Admin cau hinh timezone bang policy version moi, khong phan loai lai record cu.

FR11: Epic 1 - Admin cau hinh cua so `ON_TIME` co validation.

FR12: Epic 1 - Admin cau hinh cua so `LATE` co validation overlap/gap.

FR13: Epic 1 - Policy dinh nghia rule suy ra `FAIL_TIME_WINDOW` ngoai cua so hop le.

FR14: Epic 1 - Admin publish policy version immutable co audit event.

FR15: Epic 1 - Admin xem lich su policy version va audit event.

FR16: Epic 1 - Admin screen co guardrail Test/Production.

FR17: Epic 3 - HR xem report theo ngay/ky diem danh mac dinh Production real data.

FR18: Epic 3 - HR loc report theo status, employee, department va tieu chi van hanh.

FR19: Epic 3 - HR Report hien thi summary count.

FR20: Epic 3 - HR tra cuu bang receiptCode.

FR21: Epic 3 - Receipt lookup hien thi employeeVisibleSummary.

FR22: Epic 3 - Receipt lookup hien thi auditDetail theo quyen.

FR23: Epic 3 - HR/Admin export report co kiem soat quyen va audit.

FR24: Epic 2 - CheckInPolicyEngine dung server time duy nhat.

FR25: Epic 2 - CheckInPolicyEngine xac thuc IP public bang whitelist theo environment.

FR26: Epic 2 - CheckInPolicyEngine phan loai `ON_TIME`, `LATE`, `FAIL_TIME_WINDOW`.

FR27: Epic 2 - CheckInPolicyEngine chan duplicate ke ca request dong thoi.

FR28: Epic 2 - Check-in Production fail closed khi thieu policy/whitelist/db/audit.

FR29: Epic 2 - employeeVisibleSummary du thong tin Employee doi chieu.

FR30: Epic 2 - employeeVisibleSummary khong lo metadata nhay cam.

FR31: Epic 4 - auditDetail luu day du input quyet dinh va reason codes.

FR32: Epic 3 - auditDetail bi kiem soat boi RBAC trong receipt lookup/report workflows.

FR33: Epic 4 - Attendance Record immutable.

FR34: Epic 4 - Receipt immutable.

FR35: Epic 4 - Audit trail append-only.

FR36: Epic 1 - Test va Production dung database tach biet.

FR37: Epic 1 - Production runtime khong doc Test database/seed data.

FR38: Epic 1 - Test khong dung Production data tho neu chua sanitize/anonymize.

FR39: Epic 1 - Test/demo/seed data phai co `simulated=true`.

FR40: Epic 3 - HR Report mac dinh loai tru `simulated=true`.

FR41: Epic 1 - Type policy/schema validation ngan lan Test/Production.

FR42: Epic 1 - Production fail closed khi thieu cau hinh bat buoc.

FR43: Epic 1 - UI Test/Staging hien thi environment label ro rang.

## Epic List

### Epic 1: Admin thiet lap chinh sach diem danh dang tin cay

Admin co the cau hinh va publish Network/Time Policy an toan cho moi truong Test/Production, gom whitelist, timezone, cua so gio, versioning, audit va guardrail moi truong. Epic nay tao nen de Employee check-in sau do co rule khach quan de chay.

**FRs covered:** FR9, FR10, FR11, FR12, FR13, FR14, FR15, FR16, FR36, FR37, FR38, FR39, FR41, FR42, FR43

### Epic 2: Employee check-in va nhan receipt khach quan

Employee co the xem ngu canh check-in, gui check-in, nhan ket qua ro rang cho `ON_TIME`, `LATE`, `FAIL_TIME_WINDOW`, IP invalid, duplicate va loi he thong. Backend dung `CheckInPolicyEngine`, server time, trusted IP, duplicate prevention va tao receipt 2 lop.

**FRs covered:** FR1, FR2, FR3, FR4, FR5, FR6, FR7, FR8, FR24, FR25, FR26, FR27, FR28, FR29, FR30

### Epic 3: HR bao cao, tra cuu receipt va xuat du lieu co kiem soat

HR co the xem report Production mac dinh loai tru du lieu test, loc theo tieu chi van hanh, xem summary count, tra cuu receiptCode, xem summary/auditDetail theo quyen va export report co audit.

**FRs covered:** FR17, FR18, FR19, FR20, FR21, FR22, FR23, FR32, FR40

### Epic 4: Compliance-grade immutability va audit trail

Compliance/Admin/HR co the tin rang Attendance Record, Receipt va Audit Event khong bi sua ngam: record/receipt immutable, moi audit event append-only, cac lookup/export/policy/check-in quan trong co dau vet.

**FRs covered:** FR31, FR33, FR34, FR35

## Epic 1: Admin thiet lap chinh sach diem danh dang tin cay

Admin co the cau hinh va publish Network/Time Policy an toan cho moi truong Test/Production, gom whitelist, timezone, cua so gio, versioning, audit va guardrail moi truong. Epic nay tao nen de Employee check-in sau do co rule khach quan de chay.

### Story 1.1: View Active Policy and Environment Context

**Requirements Covered:** FR15, FR16, FR42, FR43

As an Admin,
I want to view the active Network/Time Policy and current environment context,
So that I can understand which attendance rules are currently governing check-in decisions.

**Acceptance Criteria:**

**Given** an Admin is authenticated and has policy access
**When** the Admin opens the Network/Time Policy screen
**Then** the system displays the active policy for the current environment, including environment, timezone, whitelist summary, `ON_TIME` window, `LATE` window, duplicate scope, and policy version
**And** the screen clearly labels Test/Staging/Production so the Admin cannot confuse environments.

**Given** no active policy exists for the current environment
**When** the Admin opens the Network/Time Policy screen
**Then** the system displays a clear missing-policy state
**And** Production check-in remains fail-closed until a valid policy is published.

**Given** the runtime environment is Test or Staging
**When** the policy screen is viewed
**Then** the UI displays a persistent non-Production environment label
**And** any policy data shown is scoped only to that environment.

### Story 1.2: Configure IP Whitelist by Environment

**Requirements Covered:** FR9, FR16, FR36, FR37, FR41

As an Admin,
I want to manage allowed public IPs or CIDR ranges for each environment,
So that only requests from approved company networks can create valid attendance records.

**Acceptance Criteria:**

**Given** an Admin is editing a policy draft
**When** the Admin adds an IP public address or CIDR range
**Then** the system validates the format
**And** stores the whitelist entry with environment scope, enabled/disabled state, label, and optional site/office metadata.

**Given** a whitelist entry already exists in Test
**When** the Admin edits a Production policy draft
**Then** the Test whitelist entry is not available for Production unless explicitly recreated in the Production policy scope
**And** the UI makes the current environment visible during editing.

**Given** a Production policy draft has an empty whitelist
**When** the Admin attempts to publish it
**Then** the system rejects the publish action
**And** explains that Production requires at least one enabled whitelist entry.

**Given** an Admin removes or disables a whitelist entry in a draft
**When** the draft is saved or published
**Then** the change is captured as part of the policy diff
**And** existing attendance records governed by older policy versions are not reclassified.

### Story 1.3: Configure Timezone and Attendance Windows

**Requirements Covered:** FR10, FR11, FR12, FR13

As an Admin,
I want to configure the company timezone and `ON_TIME`/`LATE` attendance windows,
So that check-in decisions use a clear business date and time policy.

**Acceptance Criteria:**

**Given** an Admin is editing a policy draft
**When** the Admin selects a timezone
**Then** the policy stores the timezone explicitly
**And** backend business date calculation uses that timezone, not client time.

**Given** an Admin configures the `ON_TIME` window
**When** the Admin enters start and end times
**Then** the system validates that the window is well-formed
**And** rejects missing, reversed, or invalid time values.

**Given** an Admin configures the `LATE` window
**When** the `LATE` window overlaps incorrectly with `ON_TIME` or violates policy rules
**Then** the system rejects the draft
**And** explains which window must be corrected.

**Given** a check-in server timestamp falls outside both `ON_TIME` and `LATE` windows
**When** the policy is evaluated later by the CheckInPolicyEngine
**Then** the policy supports deriving `FAIL_TIME_WINDOW`
**And** no separate manual status rule is required.

### Story 1.4: Publish Immutable Policy Versions with Audit

**Requirements Covered:** FR14, FR15, FR35, FR42

As an Admin,
I want to publish a validated policy draft as a new immutable policy version,
So that future check-ins use clear rules while historical records remain explainable.

**Acceptance Criteria:**

**Given** an Admin has a valid policy draft
**When** the Admin publishes the draft
**Then** the system creates a new immutable PolicyVersion
**And** marks it active for the selected environment according to the policy effective rules.

**Given** an existing PolicyVersion has already governed attendance records
**When** a new policy version is published
**Then** existing attendance records keep their original `policyVersionId`
**And** the system does not reclassify historical attendance statuses.

**Given** a policy version is published
**When** the publish operation commits
**Then** the system creates an audit event with actor, timestamp, environment, action, target policy version, and policy diff/context
**And** the audit event is append-only.

**Given** audit persistence fails in Production during publish
**When** the Admin attempts to publish the policy
**Then** the publish operation fails closed
**And** no new active Production policy version is silently accepted without audit evidence.

### Story 1.5: Enforce Test and Production Isolation Guardrails

**Requirements Covered:** FR16, FR36, FR37, FR38, FR39, FR41, FR42, FR43

As an Admin/Ops stakeholder,
I want Test and Production data, policy, credentials, and simulated records to be isolated,
So that HR reports and check-in decisions cannot be contaminated by test activity.

**Acceptance Criteria:**

**Given** the application starts in Production
**When** required configuration is missing or mismatched, including database URL, environment marker, active policy, whitelist, audit persistence, or trusted proxy configuration
**Then** startup or check-in write paths fail closed
**And** the system records an operational error/alert without creating valid attendance records.

**Given** Test/demo/seed data is created
**When** the system persists employees, attendance records, receipts, or audit events from those flows
**Then** each record is marked `simulated=true`
**And** test fixtures/builders are not importable by Production runtime.

**Given** Production runtime is active
**When** the system loads database, policy, seed data, or credentials
**Then** it cannot read Test database or Test seed data
**And** environment/schema validation prevents Test policy from creating Production attendance records.

**Given** Test imports or mirrors data for development
**When** Production-derived data would be used
**Then** the import requires sanitized/anonymized data
**And** raw Production personal data is rejected unless explicitly approved by governance outside the MVP flow.

**Given** any Test or Staging UI is rendered
**When** Employee, Admin, or HR views the screen
**Then** the environment label is visible and persistent
**And** receipts generated in non-Production include environment and simulated markers.

## Epic 2: Employee check-in va nhan receipt khach quan

Employee co the xem ngu canh check-in, gui check-in, nhan ket qua ro rang cho `ON_TIME`, `LATE`, `FAIL_TIME_WINDOW`, IP invalid, duplicate va loi he thong. Backend dung `CheckInPolicyEngine`, server time, trusted IP, duplicate prevention va tao receipt 2 lop.

### Story 2.1: View Current Check-in Status

**Requirements Covered:** FR1, FR7, FR8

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

**Requirements Covered:** FR2, FR24, FR25, FR26, FR27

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

**Requirements Covered:** FR3, FR4, FR29, FR30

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

**Requirements Covered:** FR5, FR6, FR25, FR26, FR28, FR30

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

**Requirements Covered:** FR7, FR27, FR35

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

**Requirements Covered:** FR17, FR40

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

**Requirements Covered:** FR18, FR19, FR40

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

**Requirements Covered:** FR20, FR21, FR32, FR35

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

**Requirements Covered:** FR22, FR32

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

**Requirements Covered:** FR23, FR32, FR35, FR40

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

**Requirements Covered:** FR33, FR34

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

**Requirements Covered:** FR31, FR32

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

**Requirements Covered:** FR35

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
