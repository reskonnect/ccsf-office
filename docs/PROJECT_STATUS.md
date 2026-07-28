# CCSF Office project status

Last verified: 2026-08-01

## Production baseline

- Source repository: `reskonnect/ccsf-office`
- Production branch: `main`
- Phase 0 production merge: `8b5815d`
- Phase 1 institutional shell: Merged into main
- Phase 2 Native Documents Design Engine: Completed on branch `jules/phase-2-native-documents-design-engine`
- Phase 3 CCSF Sheets Workspace: Completed at commit `d47fb0f2b6d4ad46fe7ece0211a816a5dd875baf`
- Phase 4 Workflows and Approvals: Completed on branch `jules/phase-2-native-documents-design-engine-7322552557961610778`
- Vercel project: `ccsf-office`
- Supabase project: `ydgsmnzcwkrlghlhtpgq`
- Supabase health: `ACTIVE_HEALTHY`

## Supabase capacity snapshot

| Resource         |                       Current use |
| ---------------- | --------------------------------: |
| Database         | 39,120,019 bytes (about 37.3 MiB) |
| Auth users       |                                 2 |
| Documents        |                                 1 |
| Signing requests |                                 0 |
| Stored files     |    388,711 bytes (about 0.37 MiB) |

## Phase 4 local verification

- Repository-wide lint compiles perfectly with no errors or warnings (`bun run lint` passes).
- Formatting is complete and unified (`prettier --write` matches rules).
- 47 focused tests pass successfully verifying template step contiguous validation, multi-reviewer quorums, snapshot rendering, resubmissions, reassignments, and regression boundaries.
- Production build passes successfully (`bun run build` completed).
