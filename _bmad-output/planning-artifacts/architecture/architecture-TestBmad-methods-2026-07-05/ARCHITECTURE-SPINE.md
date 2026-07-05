---
name: "TrustAttendance MVP / WiFi-IP Gate Attendance System"
type: architecture-spine
purpose: build-substrate
altitude: initiative
paradigm: "Hexagonal Modular Monolith"
scope: "Toan bo MVP check-in dau ngay: Employee Check-in, Admin Network/Time Policy, HR Report, Receipt, Audit, Test/Production isolation"
status: draft
created: "2026-07-05"
updated: "2026-07-05"
binds: ["FR-1..FR-43", "UJ-1..UJ-5", "NFR Security/Reliability/Observability/Performance/Privacy"]
sources:
  - "_bmad-output/planning-artifacts/prds/prd.md"
companions:
  - "_bmad-output/planning-artifacts/architecture.md"
---

# Architecture Spine - TrustAttendance MVP

## Design Paradigm

TrustAttendance MVP dung **Hexagonal Modular Monolith**: domain va application services o trung tam, API/UI/database/audit/auth/time/IP extractor la adapter. Trong MVP, backend la monolith de giu transaction va audit consistency; cac domain module van tach port/interface de sau nay co the reuse `CheckInPolicyEngine` cho Android/iOS hoac tach service neu can.

```mermaid
flowchart LR
  Web[Web/Mobile Web UI] --> Api[Backend API Adapter]
  Api --> App[Application Use Cases]
  App --> Domain[Domain: CheckInPolicyEngine]
  App --> Ports[Ports: PolicyRepo, AttendanceRepo, ReceiptRepo, AuditLog, Clock, IpResolver]
  Ports --> Db[(PostgreSQL)]
  Ports --> Auth[Auth Provider]
  Ports --> Ops[Logging/Alerting]
```

## Invariants & Rules

### AD-1 - CheckInPolicyEngine la nguon quyet dinh duy nhat [ADOPTED]

- **Binds:** FR-2, FR-24..FR-28, UJ-1..UJ-3, all check-in write paths
- **Prevents:** Client web/mobile, HR tool, Admin tool hoac database trigger tu phan loai `ON_TIME`/`LATE`/`FAIL_TIME_WINDOW` khac nhau.
- **Rule:** Moi ket qua check-in phai di qua backend `CheckInPolicyEngine.evaluate(input)` voi input gom server time, public IP da resolve, active policy version, duplicate scope va employee identity; client time va client-computed status bi cam.

### AD-2 - Engine thuan domain, khong phu thuoc framework [ASSUMPTION]

- **Binds:** Backend domain package, future Android/iOS reuse
- **Prevents:** Logic policy bi khoa vao controller, ORM, HTTP request object hoac UI-specific code lam khong tai su dung duoc.
- **Rule:** `CheckInPolicyEngine` chi nhan value objects/DTO thuan va tra ve `CheckInDecision`; khong import NestJS/Express/Prisma/database/client SDK. Persistence, clock, IP extraction, auth va audit la ports nam ngoai engine.

### AD-3 - Mot employee chi co mot attendance record hop le moi business date

- **Binds:** FR-7, FR-27, SM-5
- **Prevents:** Double-click/retry/concurrent request tao nhieu record hop le cho cung employee/ky.
- **Rule:** Persistence phai enforce unique constraint tren `(environment, employeeId, businessDate, attendanceType='CHECK_IN', validRecord=true)` hoac co advisory lock/idempotency tuong duong; duplicate attempt khong overwrite record/receipt goc.

### AD-4 - Attendance Record, Receipt, Audit Event la mot logical commit

- **Binds:** FR-8, FR-24..FR-35, NFR Reliability
- **Prevents:** Receipt mo coi, attendance record khong audit, hoac audit event ghi thanh cong nhung record that bai.
- **Rule:** Check-in write path chi tra `receiptCode` khi attendance/receipt/audit da duoc persist theo cung transaction logic; neu audit persistence that bai trong Production thi fail closed.

### AD-5 - Policy version immutable; policy publish tao version moi

- **Binds:** FR-9..FR-16, FR-31, UJ-4
- **Prevents:** Record cu bi dien giai lai theo policy moi, tranh chap khong truy vet duoc.
- **Rule:** Active Network/Time Policy duoc publish thanh `PolicyVersion` bat bien; attendance/receipt/audit luu `policyVersionId`; thay doi whitelist/timezone/time window tao version moi va audit event.

### AD-6 - Receipt co hai lop quyen truy cap

- **Binds:** FR-29..FR-32, NFR Security/Privacy
- **Prevents:** Employee nhin thay public IP/raw headers/internal ids/integrity internals hoac HR thieu bang chung khi tranh chap.
- **Rule:** API Employee chi tra `employeeVisibleSummary`; `auditDetail` chi tra qua endpoint role-gated cho HR/Admin/Compliance va moi lookup/export quan trong deu co audit event.

### AD-7 - Du lieu goc immutable, correction la event bo sung

- **Binds:** FR-33..FR-35, UJ-5
- **Prevents:** HR/Admin sua truc tiep record goc lam mat niem tin vao bang chung.
- **Rule:** Khong co endpoint update status/timestamp/policyVersion/receipt goc; correction/annotation sau MVP phai la append-only event tham chieu record/receipt goc.

### AD-8 - Test va Production tach runtime va data source

- **Binds:** FR-36..FR-43, SM-3
- **Prevents:** Test seed/mock data xuat hien trong Production report hoac Production dung nham mock policy.
- **Rule:** Test va Production co database/credentials/env marker/audit store rieng; startup guard fail closed neu environment marker khong khop database/policy/audit target; Production khong duoc load mock adapters/debug bypass/fake clock.

### AD-9 - `simulated` la thuoc tinh bat buoc cho du lieu mo phong

- **Binds:** FR-39..FR-40
- **Prevents:** HR Report Production tinh nham test/demo/seed data.
- **Rule:** Moi employee/attendance/receipt/audit do test/demo/seed tao phai co `simulated=true`; Production report/export mac dinh filter `environment='production' AND simulated=false`.

### AD-10 - Public IP extraction chi tin trusted proxy chain

- **Binds:** FR-6, FR-25, NFR Security, R-1
- **Prevents:** User gia mao `X-Forwarded-For` de qua whitelist hoac proxy config khong nhat quan giua moi truong.
- **Rule:** Backend chi doc public IP tu remote address hoac headers da duoc trusted proxy/gateway cau hinh; raw headers khong vao employee summary; auditDetail luu IP da chuan hoa va source cua IP.

### AD-11 - Environment va business date la first-class domain fields

- **Binds:** FR-1, FR-10, FR-24, FR-36..FR-43
- **Prevents:** UI tu tinh ngay bang client time, record khong truy van dung ky, hoac timezone thay doi lam lech bao cao.
- **Rule:** `businessDate` duoc tinh backend theo `policyTimezone`; moi record/receipt/audit/policy version luu `environment`, `businessDate`, `serverReceivedAt`, `policyTimezone`.

### AD-12 - Backend owns authorization decisions

- **Binds:** FR-17..FR-23, FR-32, NFR Security
- **Prevents:** UI an hien sai thanh security boundary hoac endpoint tra auditDetail cho role khong hop le.
- **Rule:** Moi endpoint check role/permission server-side; Employee, HR, Admin, Compliance co permission rieng cho check-in, policy publish, report, receipt lookup, auditDetail, export.

### AD-13 - Operational failures fail closed in Production

- **Binds:** FR-28, FR-42, NFR Observability
- **Prevents:** He thong van tao attendance hop le khi thieu whitelist, audit store, DB config, policy active hoac env marker.
- **Rule:** Production startup va check-in path validate config bat buoc; missing/mismatch tao operational error/alert va khong tao attendance hop le.

### AD-14 - API response khong nham lan giua success transport va success attendance

- **Binds:** FR-3..FR-8, SM-C3
- **Prevents:** UI hien "success" cho `LATE`, `FAIL_TIME_WINDOW`, duplicate hoac timeout chua chac commit.
- **Rule:** Response tach `requestStatus` (`COMMITTED`, `REJECTED`, `DUPLICATE`, `UNKNOWN_RETRY_LOOKUP_REQUIRED`) khoi `attendanceStatus` (`ON_TIME`, `LATE`, `FAIL_TIME_WINDOW`, `IP_NOT_ALLOWED`, `DUPLICATE`).

## Consistency Conventions

| Concern | Convention |
| --- | --- |
| Naming | Domain types dung PascalCase: `AttendanceRecord`, `CheckInAttempt`, `PolicyVersion`, `Receipt`, `AuditEvent`; status enum SCREAMING_SNAKE_CASE. |
| IDs | Internal IDs dung UUID/ULID [ASSUMPTION]; public receiptCode khong suy ra employeeId. |
| Dates | Store UTC instant cho `serverReceivedAt`; store `businessDate` rieng theo `policyTimezone`. |
| Errors | API loi dung machine-readable `code`, `message`, `requestId`; khong leak raw IP/header cho Employee. |
| Logs | Log co `requestId`, `actorId`, `environment`, `policyVersionId`, `reasonCodes`; mask public IP ngoai audit store bao ve. |
| Config | Production require explicit env marker, DB URL, trusted proxy config, active policy, audit persistence. |
| Testing | Boundary test cho time windows, CIDR/IP match, duplicate concurrency, env mismatch, RBAC auditDetail. |

## Stack

| Name | Version |
| --- | --- |
| Node.js LTS | 24.18.0 [ASSUMPTION: pin theo LTS hien hanh da kiem tra 2026-07-05] |
| TypeScript | 6.0.3 [ASSUMPTION: pin theo npm latest da kiem tra 2026-07-05] |
| NestJS | 11.1.27 [ASSUMPTION: pin theo release/latest da kiem tra 2026-07-05] |
| Next.js | 16.2.10 [ASSUMPTION: pin theo release/latest da kiem tra 2026-07-05] |
| React | 19.2.7 [ASSUMPTION: pin theo npm/latest da kiem tra 2026-07-05] |
| PostgreSQL | 18.4 [ASSUMPTION: pin theo major/minor current da kiem tra 2026-07-05] |

## Structural Seed

```text
trust-attendance/
  apps/
    web/                  # Employee/Admin/HR web/mobile-web UI
    api/                  # Backend API adapter + application composition
  packages/
    domain/               # Pure CheckInPolicyEngine, entities, value objects, domain tests
    contracts/            # Shared API DTO schemas/enums; generated/mobile-safe
    test-fixtures/        # Simulated data builders; never imported by production runtime
  infra/
    db/                   # Migrations, schema, seed split by environment
    deploy/               # Environment config templates, runtime guards
  docs/
    architecture/         # Derived diagrams/decision notes if needed
```

```mermaid
sequenceDiagram
  participant E as Employee UI
  participant API as Backend API
  participant APP as CheckIn Use Case
  participant ENG as CheckInPolicyEngine
  participant DB as PostgreSQL
  participant AUD as Audit Store

  E->>API: POST /check-ins
  API->>APP: actor + request metadata
  APP->>APP: resolve trusted public IP + server time
  APP->>DB: load active PolicyVersion + duplicate scope
  APP->>ENG: evaluate(input)
  ENG-->>APP: CheckInDecision
  APP->>DB: transaction: attendance + receipt
  APP->>AUD: append audit event in same logical commit
  APP-->>API: committed result + employeeVisibleSummary
  API-->>E: receiptCode + status
```

## Capability -> Architecture Map

| Capability / Area | Lives in | Governed by |
| --- | --- | --- |
| FR-1..FR-8 Employee Check-in | `apps/web`, `apps/api`, `packages/domain` | AD-1, AD-3, AD-4, AD-11, AD-14 |
| FR-9..FR-16 Admin Policy | `apps/web`, `apps/api`, policy repository | AD-5, AD-8, AD-10, AD-13 |
| FR-17..FR-23 HR Report/Receipt Lookup | `apps/web`, report queries, receipt service | AD-6, AD-7, AD-9, AD-12 |
| FR-24..FR-28 CheckInPolicyEngine | `packages/domain` | AD-1, AD-2, AD-3, AD-10, AD-11 |
| FR-29..FR-35 Receipt/Audit/Immutable | receipt service, audit adapter, DB schema | AD-4, AD-6, AD-7 |
| FR-36..FR-43 Test/Production Isolation | infra config, runtime guard, DB schema | AD-8, AD-9, AD-13 |

## Deferred

- Multi-company/multi-tenant: deferred; MVP assumes single company with future-proof `companyId` optional only where cheap.
- Multi-office/timezone: deferred; MVP policy model may allow `siteId` but one active timezone is the default [ASSUMPTION].
- Failed attempt receipt policy: open; draft assumes failed attempts create audit events, but employee-facing receipt for failures is configurable.
- Retention policy: open; must be decided before Production launch.
- ReceiptCode format: draft assumes opaque, unique, hard-to-guess code with optional `TA-YYYYMMDD-` prefix; exact format open.
- ORM/query library: deferred until implementation setup; architecture binds ports and transactional behavior, not a specific ORM.
