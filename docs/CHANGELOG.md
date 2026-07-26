# Changelog

All notable project changes are recorded here. Dates use ISO 8601.

## Unreleased — Phase 2 Native Documents Design Engine [2026-08-01]

### Branding
- Moved and reorganized the 4 logo image files from the repo root to `src/assets/brand/`.
- Created `src/lib/brand-assets.ts` to export canonical assets.
- Integrated the brand assets within our native templates and print views with strict layout spacing.

### Document Editor & Layout Engine
- Created a robust three-region desktop document editor featuring page thumbnails/outline on the left, high-fidelity A4/landscape canvas center, and context property inspector on the right.
- Created custom block rendering styles for all required types, including RACI matrix, process step arrows, timeline paths, emergency hotline cards, and visual maps with labels.
- Implemented client-side automatic pagination calculation, overflow warnings, margins, and preflight check diagnostics.
- Configured 4 master templates preloaded in code as static, version-controlled TypeScript schemas.
- Implemented vector browser print-to-PDF styles and triggers.

### Storage & Versions
- Configured JSONB storage inside `documents.content` to keep the database completely backward-compatible.
- Developed milestone versioning snapshots and non-destructive version restoration backups inside `document_versions`.

### Quality
- Added comprehensive Bun quality gate tests for template cloning, structured JSON serialization, preflight checks, height constraints, and page duplication.
- Verified repository lint, prettier formatting, and production build checks are clean and passing.

## 2026-07-27 — Phase 1 CCSF/TUT institutional shell

- Merged Phase 1 achievements.

## 2026-07-26 — Phase 0 governance and free-tier controls

- Merged Phase 0 achievements.
