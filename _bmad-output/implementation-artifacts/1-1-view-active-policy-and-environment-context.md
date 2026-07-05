---
baseline_commit: NO_VCS
---

# Story 1.1: View Active Policy and Environment Context

Status: in-progress

## Story

As an Admin,
I want to view the active Network/Time Policy and current environment context,
so that I can understand which attendance rules are currently governing check-in decisions.

## Acceptance Criteria

1. Given an Admin is authenticated and has policy access, when the Admin opens the Network/Time Policy screen, then the system displays the active policy for the current environment, including environment, timezone, whitelist summary, `ON_TIME` window, `LATE` window, duplicate scope, and policy version, and the screen clearly labels Test/Staging/Production so the Admin cannot confuse environments.
2. Given no active policy exists for the current environment, when the Admin opens the Network/Time Policy screen, then the system displays a clear missing-policy state, and Production check-in remains fail-closed until a valid policy is published.
3. Given the runtime environment is Test or Staging, when the policy screen is viewed, then the UI displays a persistent non-Production environment label, and any policy data shown is scoped only to that environment.

## Tasks / Subtasks

- [ ] Create the initial monorepo/application scaffold needed for this first implementation story. (AC: 1, 2, 3)
  - [ ] Add `apps/api`, `apps/web`, `packages/domain`, and `packages/contracts` using TypeScript-oriented workspace structure.
  - [ ] Add minimal scripts for type-check/test/build or document any deliberately deferred script.
  - [ ] Keep scaffold minimal; do not implement check-in, publishing, reports, receipts, or audit workflows in this story.
- [ ] Define shared policy/environment contracts. (AC: 1, 2, 3)
  - [ ] Create a `PolicyEnvironment` type supporting `test`, `staging`, and `production` for UI labels; backend domain may persist `test`/`production` per architecture, but UI must be able to label Staging distinctly.
  - [ ] Create an active-policy response contract containing `environment`, `timezone`, whitelist summary, `onTime` window, `late` window, `duplicateScope`, `policyVersionId`, and missing-policy/fail-closed indicators.
  - [ ] Ensure contract does not expose raw IP lists if a summary is enough for Story 1.1.
- [ ] Implement backend read path for active policy context. (AC: 1, 2)
  - [ ] Add `GET /api/policies/active` for Admin actors.
  - [ ] Add minimal server-side RBAC guard/stub so Employee/unauthorized actors cannot access Admin policy context.
  - [ ] Return current-environment scoped policy context only; do not read or mix another environment's policy.
  - [ ] Return a clear missing-policy response when no active policy exists.
  - [ ] In Production missing-policy state, expose `checkInFailClosed: true` or equivalent so UI can communicate that valid check-in writes must remain blocked.
- [ ] Implement Admin Policy UI read-only screen. (AC: 1, 2, 3)
  - [ ] Add an Admin route/page for Network/Time Policy.
  - [ ] Render active policy fields: environment, timezone, whitelist summary, `ON_TIME`, `LATE`, duplicate scope, and policy version.
  - [ ] Render missing-policy state distinctly from loading/error states.
  - [ ] Render persistent environment label, with non-Production labeling clearly visible for Test/Staging.
- [ ] Add tests for backend contract and UI states. (AC: 1, 2, 3)
  - [ ] API test: Admin can read active policy for current environment.
  - [ ] API test: unauthorized or non-Admin actor cannot read active policy.
  - [ ] API test: missing Production policy returns explicit fail-closed state.
  - [ ] API test: Test/Staging policy data is not returned while Production environment is active.
  - [ ] UI test: active policy renders all required fields.
  - [ ] UI test: missing-policy state renders clearly.
  - [ ] UI test: Test/Staging environment label is persistent.

## Dev Notes

### Source Context

- This is Epic 1's first implementation story. It starts the Admin policy foundation that later stories will extend for whitelist editing, time window editing, immutable publish, and environment isolation.
- Canonical architecture source is `_bmad-output/planning-artifacts/architecture.md`.
- Primary epic/story source is `_bmad-output/planning-artifacts/epics.md`.
- PRD source is `_bmad-output/planning-artifacts/prds/prd.md`.
- No standalone UX file is required for this backend-first phase; UX requirements in `epics.md` remain contextual but not a blocker.

### Architecture Guardrails

- Repo currently has no application source code. Treat every application file for this story as NEW unless a later dev inspection finds generated scaffold files.
- Use the architecture's Hexagonal Modular Monolith shape:
  - `apps/api/src/modules/policy/`
  - `apps/api/src/modules/auth/`
  - `apps/api/src/modules/environment/`
  - `apps/web/`
  - `packages/contracts/`
  - `packages/domain/`
- Backend remains the source of truth for environment and active policy context. The web app must display backend-returned data and must not infer business policy state from client-side values.
- This story is read-only. Do not implement draft creation, whitelist mutation, time-window mutation, policy publish, receipt lookup, HR reporting, or check-in writes.
- `CheckInPolicyEngine` does not need to be implemented here. If a placeholder is required for project structure, keep it inert and unreferenced by Story 1.1 code.
- RBAC must be enforced server-side, not only by hiding UI.
- Missing active Production policy must be represented as fail-closed for check-in write paths. Story 1.1 only surfaces the state; later stories enforce full startup/write-path guardrails.

### Data Contract Guidance

Use a contract similar to:

```ts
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
```

The exact field names may change if the implementation establishes a clearer convention, but the response must satisfy all AC fields and preserve environment scoping.

### File Structure Requirements

Expected new or touched areas:

- `package.json` and workspace config if no workspace exists.
- `tsconfig*.json` files for shared TypeScript configuration.
- `apps/api/src/main.ts`
- `apps/api/src/modules/policy/policy.controller.ts`
- `apps/api/src/modules/policy/active-policy.use-case.ts`
- `apps/api/src/modules/policy/policy.repository.port.ts`
- `apps/api/src/modules/auth/rbac.guard.ts`
- `apps/api/src/modules/environment/runtime-environment.ts`
- `apps/web/src/app/admin/policies/page.tsx` or the equivalent route selected by the web scaffold.
- `packages/contracts/src/policy.ts`
- Tests alongside implementation or under a clear test folder.

Do not add database migrations unless the chosen backend scaffold requires seeded in-memory policy data to be formalized. If a migration is added, keep it minimal and scoped to policy read data only.

### Testing Requirements

- Prefer fast unit/application tests before E2E for this story.
- Tests must cover active policy, missing policy, environment scoping, Admin authorization, and UI rendering states.
- Production missing-policy behavior must be testable as a fail-closed state, not a generic null/error.
- Test/Staging UI label must be asserted as visible text or an accessible label.

### Latest Technical Information

- Node.js official releases page shows Node v24.18.0 as Latest LTS and v26.4.0 as Latest Release on 2026-07-05. Use Active/Maintenance LTS for production-oriented scaffolding unless the user explicitly approves Current release.
- Next.js official installation docs show Latest Version 16.2.10 and minimum Node.js 20.9.
- React official versions page lists latest React as 19.2.
- PostgreSQL official versioning page lists PostgreSQL 18.4 as current supported minor for major version 18.
- TypeScript 6.0 release notes include deprecations relevant to new projects: avoid legacy `moduleResolution: "node"`; use `bundler` for bundled web code or `nodenext` for direct Node-targeted code. Avoid deprecated import assertion syntax; use import attributes if needed.

### Project Structure Notes

- The workspace is currently a planning repo with `_bmad`, `_bmad-output`, agent metadata, and an empty `README.md`; no existing app code was found.
- Git commands are currently blocked by Git safe-directory ownership protection for the sandbox user, so no recent commit intelligence could be extracted.
- Because this is the first story, no previous story file exists and no previous implementation patterns are available.

### References

- `_bmad-output/planning-artifacts/epics.md` - Epic 1 and Story 1.1 acceptance criteria.
- `_bmad-output/planning-artifacts/architecture.md` - Sections 2, 3, 4, 9, 10, 12, 14, 15, and 17.
- `_bmad-output/planning-artifacts/prds/prd.md` - FR-15, FR-16, FR-42, FR-43 and Admin Network/Time Policy section.
- Node.js releases: https://nodejs.org/en/about/previous-releases
- Next.js installation docs: https://nextjs.org/docs/app/getting-started/installation
- React versions: https://react.dev/versions
- PostgreSQL versioning: https://www.postgresql.org/support/versioning/
- TypeScript 6.0 release notes: https://www.typescriptlang.org/docs/handbook/release-notes/typescript-6-0.html

## Dev Agent Record

### Agent Model Used

Codex GPT-5

### Debug Log References

- Git baseline capture failed due to safe-directory ownership protection; baseline_commit set to NO_VCS.

### Completion Notes List

- Ultimate context engine analysis completed - comprehensive developer guide created.

### File List

- `_bmad-output/implementation-artifacts/1-1-view-active-policy-and-environment-context.md`
