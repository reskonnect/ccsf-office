# Agent handoff

## Project identity

- Repository: `reskonnect/ccsf-office`
- Active Branch: `jules/phase-2-native-documents-design-engine-7322552557961610778`
- Vercel project: `ccsf-office`
- Supabase project: `ydgsmnzcwkrlghlhtpgq`
- Package manager: Bun

## Safe starting procedure

1. Read `AGENTS.md`, this file, `docs/PROJECT_STATUS.md`, and the active phase in `docs/PHASE_ROADMAP.md`.
2. Confirm the working tree and current branch.
3. Work on one cumulative branch and batch changes into verified check-ins.

## Phase 2 & Phase 3 completions & architecture

### Phase 2: Native Documents Design Engine

- **Modular Features Area:** Built inside `src/features/documents/design-engine/` with full separation of schemas (`schema.ts`), block definitions (`block-types.ts`), tokens (`brand-tokens.ts`), layout height measurements (`layout-engine.ts`), dynamic page splitting (`pagination.ts`), diagnostic preflights (`preflight.ts`), and browser vector-print helper (`export.ts`).
- **Unified Document Editor:** Implemented `editor.tsx` supporting A4/Landscape canvases, zoom multipliers, multi-page vertical scroll views, automatic block collision metrics, milestone snapshots, and non-destructive restorations.
- **Brand Assets:** Moved 4 logo PNG files to `src/assets/brand/` and exported them from `src/lib/brand-assets.ts`. All logos render with `object-fit: contain` preserving strict brand aspect ratios.
- **Templates:** Loaded 4 high-fidelity executable templates (Crime Prevention Operating Structure, Weekly Activity Report, Student Safety Orientation, Pretoria Campus Map).

### Phase 3: CCSF Sheets Workspace

- **Modular Features Area:** Built inside `src/features/spreadsheets/` with full separation of schemas (`schema.ts`), template registers (`templates.ts`), math and logical formulas engine (`formulas/engine.ts`), importing/exporting tools (`import-export.ts`), and interactive grid workspace editor (`components/workbook-editor.tsx`).
- **Deterministic Formula Engine:** Custom built safe formula parser and evaluator supporting mathematical, logical, and string functions (including `SUM`, `AVERAGE`, `MIN`, `MAX`, `COUNT`, `COUNTA`, `IF`, `AND`, `OR`, `NOT`, `ROUND`, `ABS`, `CONCAT`, `LEFT`, `RIGHT`, `LEN`, `TODAY`, `DATE`), cell references, absolute anchors (e.g. `$A$1`), ranges, multi-sheet references, dependency cascading, and cyclic checking (`#CYCLE!`). No `eval()` or `new Function()` is used.
- **XLSX & CSV importing/exporting:** Integrates the standard SheetJS library for robust, client-side, multi-sheet, formula-preserved XLSX and CSV imports and exports, calculating statistics such as `sheet_count`, `cell_count`, and `formula_count`.
- **Backend RPC Integration:** Configured dynamic dynamic page routing inside `src/routes/dashboard/documents/$documentId.tsx` to automatically trigger atomic saves via the `public.save_structured_document` RPC and restorations via `public.restore_structured_document_version` with active optimistic concurrency conflict management (handling `SQLSTATE 40001` with duplicate/reload actions).
- **Templates:** Configured 4 official CCSF templates: (1) Weekly Student Validation Tracker, (2) Crime Prevention Observation Register, (3) CCSF Team Task Tracker, and (4) Operational Budget Tracker.

## Verification checklist

All checks pass flawlessly:

- `bun run lint` (passes with ZERO errors or warnings)
- `bun run format` (correctly applied prettier configurations)
- `bun test` (32 passing tests across permissions, password requirements, native design engine, and spreadsheet formula engine)
- `bun run build` (successful production build)

## Database assumptions & security

- Native documents set `file_type = 'application/json'` and `document_kind = 'native_document'` while storing content in `content`.
- Spreadsheets set `file_type = 'application/json'` and `document_kind = 'spreadsheet'` while storing workbook JSON inside `content`.
- Legacy uploaded PDF documents keep `file_type = 'application/pdf'` and use `storage_path`, bypassing both editors.
- Permission boundaries are enforced inside routes based on workspace membership role.

## Next phase

Phase 4 begins with **Workflow, Reviews and Approvals** representing verification states and signing controls. Keep all changes fully backward-compatible and type-safe!
