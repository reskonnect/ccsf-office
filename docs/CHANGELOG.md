# Changelog

All notable project changes are recorded here. Dates use ISO 8601.

## Unreleased — Phase 3 CCSF Sheets Spreadsheet Workspace [2026-08-01]

### Spreadsheet Workspace Editor

- Developed a high-fidelity interactive grid workspace under `src/features/spreadsheets/` with sheet creation, renaming, duplication, reordering, and deletion.
- Integrated standard formatting tools (bold, italic, underline, alignment), and preset institutional red/navy/gold background styling.
- Engineered a formula bar with inline selection address tracking and live evaluations.

### Deterministic Formula Engine

- Designed a recursion-safe cell dependency evaluator supporting 20+ formulas including math (`SUM`, `AVERAGE`, `MIN`, `MAX`, `ABS`, `ROUND`), logic (`IF`, `AND`, `OR`, `NOT`), strings (`CONCAT`, `LEFT`, `RIGHT`, `LEN`), and date/time (`TODAY`, `DATE`).
- Implemented support for cell range expansion (`A1:B3`), absolute anchors (`$A$1`), cross-sheet queries (`Sheet2!A1`), cascading tree updates, and circular cycle loops detection (`#CYCLE!`).

### XLSX & CSV Importing / Exporting

- Integrated SheetJS (`xlsx`) for multi-sheet, formula-preserved spreadsheet workbook imports and exports.
- Added automatic statistics calculation (`sheet_count`, `cell_count`, `formula_count`).

### Backend RPC Integration

- Bound dynamic route saves to the `public.save_structured_document` and restorations to `public.restore_structured_document_version` RPC triggers.
- Handled `SQLSTATE 40001` saving conflicts with dedicated dialog controls ("Reload latest", "Save as duplicate", and "Cancel").
- Implemented automatic local recovery via `localStorage` caches.

### Quality & Tests

- Added 20 focused unit test cases under `src/features/spreadsheets/tests/` verifying formula parsing, absolute anchors, cross-sheet cells, circular cycles, and metrics calculations.

---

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

---

## 2026-07-27 — Phase 1 CCSF/TUT institutional shell

- Merged Phase 1 achievements.

---

## 2026-07-26 — Phase 0 governance and free-tier controls

- Merged Phase 0 achievements.
