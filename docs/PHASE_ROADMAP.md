# CCSF Office master roadmap

The roadmap is checkpoint-driven. A phase is complete only when its acceptance
criteria are verified in a preview environment and its documentation is
updated.

## Phase 0 — Governance and free-tier controls

Status: completed and merged in pull request #1.

- Record the current architecture, project state, release method, and handoff.
- Apply and source-control the free-tier database hardening migration.
- Limit GitHub Actions to pull requests and manual runs.
- Cancel superseded CI.
- Avoid CI artifacts.
- Skip Vercel deployments for journal, documentation, planning, and
  migration-only changes.

Acceptance: migration verified, the production build passes, the existing lint
baseline is recorded, one preview passes, and the Phase 0 checkpoint is merged.

## Phase 1 — CCSF/TUT institutional shell

Status: implementation and local verification complete on
`agent/phase-1-institutional-shell`; checkpoint preview and review pending.

- Confirm the approved CCSF/TUT name, logo, colors, typography, and usage rules.
- Replace OfficeKonnect placeholder branding throughout public, auth, and
  dashboard surfaces.
- Define workspace roles and permission vocabulary.
- Align desktop and mobile navigation to the approved information architecture.
- Enforce stronger free-plan-compatible password rules and prepare MFA UX.
- Clean and normalize the existing lint baseline, then enable repository-wide
  lint as a required checkpoint gate.

Acceptance: branding is consistent, navigation is responsive, role boundaries
are documented and tested, and authentication changes do not lock out existing
users.

## Phase 2 — Native documents

- Implement editable native documents, templates, and institutional
  letterheads.
- Define autosave, versioning, export, and recovery behavior.
- Keep large binary assets in Supabase Storage.

Acceptance: a user can create, edit, save, version, and export a branded
document on desktop and mobile.

## Phase 3 — Spreadsheet workspace

- Add spreadsheet creation and editing.
- Support controlled XLSX and CSV import/export.
- Validate file size, formula, and parsing limits.

Acceptance: representative workbooks round-trip without silent data loss.

## Phase 4 — Review and work queues

- Add assignment, review, approval, rejection, and resubmission workflows.
- Add role-aware queues, states, ownership, and audit events.

Acceptance: every state transition is authorized, traceable, and recoverable.

## Phase 5 — E-signing

- Complete sender and signer workflows on desktop and mobile.
- Support fields, participants, reminders, expiry, completion, and audit trail.
- Harden public token handling and document access.

Acceptance: a multi-party signing request can be completed end to end and its
audit record can be independently verified.

## Phase 6 — Controlled collaboration

- Add comments, mentions, presence, and notifications.
- Define visibility and retention rules.
- Limit realtime subscriptions to active work.

Acceptance: collaboration respects workspace and document permissions without
creating unbounded realtime or notification usage.

## Phase 7 — Pilot hardening

- Review RLS policies and query plans.
- Test accessibility, performance, error recovery, and responsive behavior.
- Add security, mobile, and pilot acceptance testing.
- Establish resource alerts and incident procedures.

Acceptance: pilot scenarios pass, high-risk findings are closed, and operating
limits are documented.

## Phase 8 — Production release

- Produce user and administrator manuals.
- Freeze an architecture and data-model snapshot.
- Complete release, rollback, support, and ownership procedures.
- Move to a compliant hosting plan or platform before institutional/commercial
  use if the Vercel Hobby eligibility rules require it.

Acceptance: an authorized release owner signs off the production checklist and
support handoff.
