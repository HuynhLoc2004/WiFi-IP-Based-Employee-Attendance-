---
title: "Solution Design: TrustAttendance MVP / WiFi-IP Gate Attendance System"
status: "draft"
created: "2026-07-05"
updated: "2026-07-05"
language: "vi"
source: "_bmad-output/planning-artifacts/prds/prd.md"
spine: "_bmad-output/planning-artifacts/architecture/architecture-TestBmad-methods-2026-07-05/ARCHITECTURE-SPINE.md"
---

# Solution Design: TrustAttendance MVP / WiFi-IP Gate Attendance System

## 1. Mục tiêu kiến trúc

Tài liệu này chuyển PRD đã chốt thành thiết kế kỹ thuật có thể dùng để chia epic/story và triển khai. Trọng tâm là bảo vệ ba sự thật của MVP:

- Quyết định điểm danh chỉ đến từ server-side `CheckInPolicyEngine`.
- Attendance Record, Receipt và Audit Event là bằng chứng bất biến, append-only.
- Test và Production không lẫn dữ liệu, credential, policy hoặc mock adapter.

Repo hiện tại là planning workspace, chưa có source code ứng dụng. Vì vậy phần implementation structure dưới đây là seed khởi tạo, không phải ratify từ code có sẵn. Các quyết định chưa được PRD chốt được đánh dấu `[ASSUMPTION]`.

## 2. Kiến trúc tổng thể

MVP dùng mô hình **Hexagonal Modular Monolith**. Backend giữ transaction consistency trong một ứng dụng deployable, nhưng domain và ports được tách để tránh khóa logic nghiệp vụ vào framework.

```mermaid
flowchart TB
  subgraph Clients
    Emp[Employee Web/Mobile Web]
    Admin[Admin Policy UI]
    HR[HR Report UI]
  end

  subgraph Backend["Backend API - Modular Monolith"]
    API[HTTP Controllers]
    Authz[Auth/RBAC Guard]
    UseCases[Application Use Cases]
    Engine[Pure CheckInPolicyEngine]
    Ports[Ports/Interfaces]
  end

  subgraph Persistence
    PG[(PostgreSQL)]
    Audit[(Audit Events)]
  end

  Emp --> API
  Admin --> API
  HR --> API
  API --> Authz
  Authz --> UseCases
  UseCases --> Engine
  UseCases --> Ports
  Ports --> PG
  Ports --> Audit
```

### Quyết định chính

- Backend là nơi duy nhất xác định public IP, server time, active policy version, duplicate status và final decision.
- `CheckInPolicyEngine` nằm trong package domain thuần, không import controller, ORM, request object hoặc SDK vendor.
- Web UI chỉ hiển thị kết quả do backend trả về; không tự tính business date hay attendance status.
- Audit và receipt không phải side effect "best effort" trong Production; thiếu audit persistence thì fail closed.

## 3. Stack đề xuất

Các version dưới đây được pin ở thời điểm 2026-07-05 và nên kiểm tra lại khi scaffold code thật.

| Layer | Tech | Version | Ghi chú |
| --- | --- | --- | --- |
| Runtime | Node.js LTS | 24.18.0 | [ASSUMPTION] Dùng một runtime cho web/backend để giảm độ phức tạp MVP. |
| Language | TypeScript | 6.0.3 | [ASSUMPTION] Shared types/contracts giữa web, backend và future mobile bridge. |
| Backend | NestJS | 11.1.27 | [ASSUMPTION] Module boundary rõ, guard/interceptor tốt cho RBAC/audit. |
| Web | Next.js | 16.2.10 | [ASSUMPTION] Phù hợp web/mobile web, Admin/HR dashboard. |
| UI runtime | React | 19.2.7 | Đi cùng Next.js. |
| Database | PostgreSQL | 18.4 | Strong relational constraints cho duplicate prevention, audit/report query. |

Nguồn version đã kiểm tra: Node.js previous releases, PostgreSQL versioning/support, GitHub releases/npm registry cho Next.js/NestJS/React/TypeScript.

## 4. Module backend

```text
apps/api/src/
  main.ts
  modules/
    auth/
      rbac.guard.ts
      current-actor.decorator.ts
    check-in/
      check-in.controller.ts
      check-in.use-case.ts
      check-in.presenter.ts
    policy/
      policy.controller.ts
      publish-policy.use-case.ts
      policy.repository.port.ts
    receipt/
      receipt.controller.ts
      receipt-lookup.use-case.ts
      receipt.repository.port.ts
    report/
      report.controller.ts
      attendance-report.query.ts
    audit/
      audit-log.port.ts
      audit-event.factory.ts
    environment/
      runtime-guard.service.ts
      trusted-ip-resolver.ts

packages/domain/src/
  check-in-policy-engine.ts
  entities/
    attendance-record.ts
    policy-version.ts
    receipt.ts
    audit-event.ts
  value-objects/
    business-date.ts
    server-instant.ts
    public-ip.ts
    time-window.ts
  decisions/
    check-in-decision.ts
  errors/
    domain-error.ts
```

### Boundary rule cho `CheckInPolicyEngine`

Engine chỉ được nhận input đã normalize:

```ts
type CheckInEvaluationInput = {
  employeeId: string;
  environment: "test" | "production";
  publicIp: string;
  serverReceivedAt: string;
  businessDate: string;
  activePolicy: PolicySnapshot;
  duplicateState: "NO_EXISTING_VALID_RECORD" | "EXISTING_VALID_RECORD";
};
```

Engine trả về decision thuần:

```ts
type CheckInDecision = {
  attendanceStatus: "ON_TIME" | "LATE" | "FAIL_TIME_WINDOW" | "IP_NOT_ALLOWED" | "DUPLICATE";
  validRecord: boolean;
  reasonCodes: string[];
  policyVersionId: string;
  businessDate: string;
};
```

Engine không được:

- Đọc database.
- Đọc HTTP headers.
- Gọi auth/session.
- Ghi audit.
- Dùng client time.
- Import framework backend.

## 5. Luồng check-in

```mermaid
sequenceDiagram
  participant UI as Employee UI
  participant API as API Controller
  participant UC as CheckInUseCase
  participant IP as TrustedIpResolver
  participant Repo as Repositories
  participant ENG as CheckInPolicyEngine
  participant DB as DB Transaction

  UI->>API: POST /api/check-ins
  API->>UC: actor/session + requestId
  UC->>IP: resolve(request)
  IP-->>UC: normalized publicIp + source
  UC->>Repo: load active PolicyVersion
  UC->>Repo: check existing valid record
  UC->>ENG: evaluate(input)
  ENG-->>UC: decision + reasonCodes
  UC->>DB: create attendance/receipt/audit atomically
  DB-->>UC: committed receiptCode
  UC-->>API: response DTO
  API-->>UI: employeeVisibleSummary
```

### Response contract

Transport success không đồng nghĩa attendance success. API response phải tách:

- `requestStatus`: `COMMITTED`, `REJECTED`, `DUPLICATE`, `UNKNOWN_RETRY_LOOKUP_REQUIRED`.
- `attendanceStatus`: `ON_TIME`, `LATE`, `FAIL_TIME_WINDOW`, `IP_NOT_ALLOWED`, `DUPLICATE`.
- `receiptCode`: chỉ có khi backend đã commit receipt.
- `requestId`: luôn có để support/audit.

## 6. Data model seed

```mermaid
erDiagram
  EMPLOYEE ||--o{ ATTENDANCE_RECORD : creates
  POLICY_VERSION ||--o{ ATTENDANCE_RECORD : governs
  ATTENDANCE_RECORD ||--|| RECEIPT : has
  ATTENDANCE_RECORD ||--o{ AUDIT_EVENT : references
  POLICY_VERSION ||--o{ AUDIT_EVENT : published_by

  EMPLOYEE {
    uuid id
    string display_id
    string full_name
    string department
    string role
    boolean simulated
    string environment
  }

  POLICY_VERSION {
    uuid id
    string environment
    string timezone
    jsonb whitelist_entries
    jsonb time_windows
    boolean active
    timestamptz published_at
    uuid published_by
  }

  ATTENDANCE_RECORD {
    uuid id
    uuid employee_id
    date business_date
    string attendance_type
    string status
    boolean valid_record
    uuid policy_version_id
    timestamptz server_received_at
    string environment
    boolean simulated
  }

  RECEIPT {
    uuid id
    string receipt_code
    uuid attendance_record_id
    jsonb employee_visible_summary
    jsonb audit_detail
    string environment
    boolean simulated
    timestamptz created_at
  }

  AUDIT_EVENT {
    uuid id
    string action
    uuid actor_id
    string target_type
    uuid target_id
    jsonb context
    string environment
    boolean simulated
    timestamptz created_at
  }
```

### Constraints bắt buộc

- Unique valid check-in: `(environment, employee_id, business_date, attendance_type)` where `valid_record=true`.
- Unique receipt lookup: `receipt_code` unique, non-sequential, hard to guess.
- Receipt immutable: không update `employee_visible_summary`, `audit_detail`, `attendance_record_id`.
- Audit append-only: application không expose update/delete audit event.
- Report Production default filter: `environment='production' AND simulated=false`.

## 7. Policy model

`PolicyVersion` là snapshot bất biến:

```json
{
  "policyVersionId": "uuid",
  "environment": "production",
  "timezone": "Asia/Ho_Chi_Minh",
  "effectiveFrom": "2026-07-05T00:00:00+07:00",
  "ipWhitelist": [
    { "id": "office-hcm-1", "type": "CIDR", "value": "203.0.113.0/24", "enabled": true }
  ],
  "timeWindows": {
    "onTime": { "start": "07:30", "end": "08:30" },
    "late": { "start": "08:31", "end": "09:30" }
  },
  "duplicateScope": "employee-business-date",
  "failedAttemptAudit": true,
  "failedAttemptReceipt": false
}
```

[ASSUMPTION] MVP dùng một công ty, một timezone mặc định là `Asia/Ho_Chi_Minh`; schema vẫn để `environment` và có thể thêm `companyId/siteId` sau nếu scope mở rộng.

## 8. Receipt 2 lớp

Employee response:

```json
{
  "requestId": "req_...",
  "requestStatus": "COMMITTED",
  "attendanceStatus": "ON_TIME",
  "receiptCode": "TA-20260705-K7P9Q2",
  "employeeVisibleSummary": {
    "receiptCode": "TA-20260705-K7P9Q2",
    "employeeDisplayId": "EMP-001",
    "businessDate": "2026-07-05",
    "serverTimestamp": "2026-07-05T08:12:03+07:00",
    "attendanceStatus": "ON_TIME",
    "message": "Check-in recorded by server policy."
  }
}
```

Privileged receipt lookup:

```json
{
  "receiptCode": "TA-20260705-K7P9Q2",
  "employeeVisibleSummary": {},
  "auditDetail": {
    "employeeId": "uuid",
    "requestId": "req_...",
    "publicIp": "203.0.113.10",
    "ipWhitelistMatched": true,
    "matchedWhitelistEntryId": "office-hcm-1",
    "policyVersionId": "uuid",
    "policyTimezone": "Asia/Ho_Chi_Minh",
    "serverReceivedAt": "2026-07-05T01:12:03Z",
    "engineDecision": "ON_TIME",
    "reasonCodes": ["IP_WHITELIST_MATCHED", "WITHIN_ON_TIME_WINDOW", "NO_DUPLICATE"],
    "duplicateCheck": {
      "checked": true,
      "duplicate": false,
      "scope": "employee-business-date"
    }
  }
}
```

## 9. API surface seed

| Method | Path | Actor | Purpose |
| --- | --- | --- | --- |
| `GET` | `/api/me/check-in-status?businessDate=` | Employee | Lay trang thai hien tai va receipt neu da check-in. |
| `POST` | `/api/check-ins` | Employee | Gui check-in. |
| `GET` | `/api/policies/active` | Admin | Xem active policy. |
| `POST` | `/api/policies/drafts` | Admin | Tao/chinh draft policy. |
| `POST` | `/api/policies/{id}/publish` | Admin | Publish thanh policy version moi. |
| `GET` | `/api/reports/attendance` | HR/Admin | Report co filter/pagination. |
| `GET` | `/api/receipts/{receiptCode}` | Employee/HR/Admin/Compliance | Employee lay summary; role cao hon lay auditDetail neu du quyen. |
| `POST` | `/api/reports/attendance/export` | HR/Admin | Export va tao audit event. |

## 10. Security & privacy

- RBAC server-side là boundary thật; UI chỉ hỗ trợ trải nghiệm.
- Employee không bao giờ nhận `auditDetail`.
- Public IP và raw network metadata là dữ liệu nhạy cảm; log thường phải mask hoặc chỉ ghi hash/partial.
- ReceiptCode phải khó đoán; không dùng auto-increment hoặc format suy ra employeeId.
- Trusted proxy config phải explicit; không tin `X-Forwarded-For` nếu request không đi qua proxy được trust.
- Export report và receipt lookup có audit event khi chứa dữ liệu nhạy cảm.

## 11. Reliability & consistency

Check-in use case phải ưu tiên đúng hơn nhanh:

1. Resolve server time và public IP.
2. Load active policy.
3. Kiểm tra duplicate bằng read + unique constraint/transaction.
4. Evaluate bằng engine thuần.
5. Persist attendance/receipt/audit theo một logical commit.
6. Chỉ trả receiptCode sau commit.

Nếu timeout không rõ kết quả, UI không được submit tự do. UI phải gọi status/lookup theo business date hoặc backend dùng idempotency key [ASSUMPTION].

## 12. Test/Production isolation

Production startup guard kiểm tra:

- `APP_ENV=production`.
- Production DB URL không trùng test DB URL.
- Active production policy tồn tại và whitelist không rỗng.
- Audit persistence enabled.
- Mock adapters/fake clock/debug bypass disabled.
- Trusted proxy config explicit.

Test data rules:

- Seed/demo/test builders luôn set `simulated=true`.
- Test UI hiển thị environment label rõ.
- Production report/export mặc định loại simulated data.
- Test không import Production data thô nếu chưa sanitize/anonymize.

## 13. Observability

Mỗi request có `requestId`. Decision logs nên gồm:

- `requestId`
- `actorId`
- `environment`
- `businessDate`
- `policyVersionId`
- `attendanceStatus`
- `reasonCodes`
- duplicate result

Alert/operational errors cần có cho:

- Missing active policy.
- Empty/missing whitelist in Production.
- Audit persistence failure.
- DB/environment mismatch.
- Spike của `IP_NOT_ALLOWED` tại giờ check-in.

## 14. Frontend views

Employee Check-in:

- Hiển thị business date/server context từ backend.
- Nút check-in ổn định, disable khi đang gửi.
- Trạng thái `ON_TIME`, `LATE`, `FAIL_TIME_WINDOW`, `IP_NOT_ALLOWED`, `DUPLICATE` rõ ràng.
- Không hiển thị public IP đầy đủ.

Admin Policy:

- Xem active policy và lịch sử version.
- Draft/publish policy.
- Validate overlap time window, whitelist rỗng, timezone thiếu.
- Hiển thị environment rõ, đặc biệt Test.

HR Report:

- Filter business date, department, status, employee.
- Default Production exclude simulated.
- Receipt lookup theo `receiptCode`.
- AuditDetail chỉ hiện khi role đủ quyền.

## 15. Test strategy cho Dev Team

Unit tests domain:

- IP whitelist exact/CIDR match/mismatch.
- Boundary time window: start/end `ON_TIME`, start/end `LATE`, outside -> `FAIL_TIME_WINDOW`.
- Duplicate state -> `DUPLICATE`.
- Client time không có mặt trong engine input.

Application tests:

- Successful `ON_TIME` creates attendance + receipt + audit.
- `LATE` creates record/receipt đúng status.
- IP invalid không tạo valid attendance.
- Concurrent duplicate chỉ tạo một valid record.
- Audit failure in Production -> no receipt success.
- Missing policy/whitelist -> fail closed.

Authorization tests:

- Employee cannot read auditDetail.
- HR/Admin/Compliance permissions separated.
- Export creates audit event.

Environment tests:

- Production cannot use test DB/config.
- Production report excludes `simulated=true`.
- Test seed always marks simulated.

## 16. Open decisions

- Multi-company: MVP đang giả định single company; nếu muốn SaaS/multi-tenant, cần chốt trước khi scaffold DB.
- Multi-office/timezone: MVP giả định một timezone; nhiều site có thể thêm `siteId` vào policy sau.
- Failed attempt receipt: cần chốt có tạo employee-facing receipt cho fail IP/time window hay chỉ audit event nội bộ.
- Retention: cần chính sách lưu/xóa/anonymize attendance/receipt/audit trước Production.
- ReceiptCode format: đề xuất opaque hard-to-guess; format nghiệp vụ cố định chưa cần trong MVP.
- ORM/query library: chưa chốt; architecture chỉ ràng buộc repository ports, transaction, constraints.

## 17. Implementation order đề xuất

1. Scaffold monorepo `apps/api`, `apps/web`, `packages/domain`, `packages/contracts`.
2. Implement `CheckInPolicyEngine` với unit tests boundary.
3. Thiết kế schema PostgreSQL + migrations + unique constraints.
4. Implement check-in use case transaction + audit.
5. Implement Employee Check-in UI.
6. Implement Admin Policy publish/versioning.
7. Implement HR Report + receipt lookup + RBAC.
8. Implement runtime guards, environment labels, observability.
9. Add e2e tests cho UJ-1..UJ-5 và FR-36..FR-43.
