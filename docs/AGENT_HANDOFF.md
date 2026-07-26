# Agent handoff

## Project identity

- Repository: `reskonnect/ccsf-office`
- Production branch: `main`
- Phase 2 branch: `jules/phase-2-native-documents-design-engine`
- Vercel project: `ccsf-office`
- Supabase project: `ydgsmnzcwkrlghlhtpgq`
- Package manager: Bun

## Safe starting procedure

1. Read `AGENTS.md`, this file, `docs/PROJECT_STATUS.md`, and the active phase in `docs/PHASE_ROADMAP.md`.
2. Confirm the working tree and current branch.
3. Work on one phase branch and batch changes into one verified checkpoint.

## Phase 2 completions & architecture

Phase 2 introduces a premium native document-design engine for Tshwane University of Technology (TUT) and CCSF.

- **Modular Features Area:** Built inside `src/features/documents/design-engine/` with full separation of schemas (`schema.ts`), block definitions (`block-types.ts`), tokens (`brand-tokens.ts`), layout height measurements (`layout-engine.ts`), dynamic page splitting (`pagination.ts`), diagnostic preflights (`preflight.ts`), and browser vector-print helper (`export.ts`).
- **Unified Document Editor:** Implemented `editor.tsx` supporting A4/Landscape canvases, zoom multipliers, multi-page vertical scroll views, automatic block collision metrics, milestone snapshots, and non-destructive restorations.
- **Brand Assets:** Moved 4 logo PNG files to `src/assets/brand/` and exported them from `src/lib/brand-assets.ts`. All logos render with `object-fit: contain` preserving strict brand aspect ratios.
- **Storage Model:** Uses standard `documents.content` JSONB. This avoids storage round-trips and keeps the database completely backward-compatible.
- **Templates:** Loaded 4 high-fidelity executable templates (Crime Prevention Operating Structure, Weekly Activity Report, Student Safety Orientation, Pretoria Campus Map).

## Verification checklist

All checks pass flawlessly:
- `bun run lint` (passes with ZERO errors or warnings)
- `bun run format` (correctly applied prettier configurations)
- `bun test` (12 passing tests across permissions, password requirements, and native design engine)
- `bun run build` (successful production build)

## Database assumptions & security

- Native documents set `file_type = 'application/json'` and `storage_path = null` while storing content in `content`.
- Legacy uploaded PDF documents keep `file_type = 'application/pdf'` and use `storage_path`, bypassing the native designer completely.
- Permission boundaries are enforced inside routes based on workspace membership role.

## Next phase

Phase 3 begins with the **Spreadsheet Workspace** representing spreadsheet creation and editing, supporting controlled XLSX/CSV imports/exports while validating formulas and size constraints. Keep all changes fully backward-compatible and type-safe!
