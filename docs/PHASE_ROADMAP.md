# CCSF Office master roadmap

The roadmap is checkpoint-driven. A phase is complete only when its acceptance
criteria are verified in a preview environment and its documentation is
updated.

## Phase 0 — Governance and free-tier controls

Status: completed and merged.

## Phase 1 — CCSF/TUT institutional shell

Status: completed and merged.

## Phase 2 — Native documents and Design Engine

Status: Completed on branch `jules/phase-2-native-documents-design-engine`.

- Moved and renamed branding assets inside `src/assets/brand/`.
- Created robust schema and modular design-engine under `src/features/documents/design-engine/`.
- Built the Premium three-panel responsive document editor workspace.
- Shipped 4 executable, pre-configured institutional templates (Operating Structure, Weekly Report, Safety Orientation, Pretoria Map).
- Designed structured JSONB database storage model inside `documents.content`.
- Implemented robust, debounced autosaves, milestone versioning, preflight diagnostic checks, and direct browser-print PDF export.

Acceptance: A user can create, edit, save, version, and print a branded native document on desktop, tablet, and mobile with high-fidelity, verified aspect-ratio preservation.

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
