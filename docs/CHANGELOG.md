# Changelog

All notable project changes are recorded here. Dates use ISO 8601.

## Unreleased — Phase 1 CCSF/TUT institutional shell

### Application

- Replaced OfficeKonnect placeholder branding with a provisional text-only
  CCSF Office identity for TUT brand review.
- Aligned desktop and mobile navigation around the same operational
  information architecture.
- Surfaced the active workspace and server-backed membership role.
- Added a documented and tested viewer, member, administrator, and owner
  permission vocabulary.

### Authentication

- Added a shared 12-character mixed-character password policy for registration,
  password changes, and password recovery without blocking existing sign-ins.
- Added a complete opt-in TOTP authenticator enrollment, challenge, and
  unenrollment flow.
- Added the missing password-reset destination.

### Quality

- Added focused Bun tests for password and workspace permission boundaries.
- Normalized the inherited formatting baseline and made repository-wide lint
  and tests required checkpoint gates.

## 2026-07-26 — Phase 0 governance and free-tier controls

### Database

- Applied migration `20260725181049_phase_0_free_tier_hardening`.
- Removed public object-name enumeration from the public `avatars` bucket while
  preserving direct public avatar URLs.
- Removed the duplicate `public.idx_voice_ws` index.
- Added 23 indexes covering foreign-key columns.
- Documented `public.signing_tokens` as intentionally service-role-only.
- Made no destructive table or data changes.

### Delivery

- Added the project status, architecture, roadmap, release process, handoff, and
  free-tier-first architecture decision record.
- Added pull-request/manual-only production-build CI with superseded-run
  cancellation, path filtering, no uploaded artifacts, and a deployment-control
  syntax check.
- Added Vercel branch filtering, automatic job cancellation, and a
  documentation/migration-only ignore script.
- Recorded the inherited repository-wide lint baseline for a dedicated Phase 1
  cleanup instead of mass-formatting application code in Phase 0.
