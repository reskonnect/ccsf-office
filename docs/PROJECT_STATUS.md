# CCSF Office project status

Last verified: 2026-07-26

## Production baseline

- Source repository: `reskonnect/ccsf-office`
- Production branch: `main`
- Phase 0 production merge: `8b5815d`
- Vercel project: `ccsf-office`
- Supabase project: `ydgsmnzcwkrlghlhtpgq`
- Supabase health: `ACTIVE_HEALTHY`

Phase 0 is deliberately code-independent. It hardens the existing Supabase
project and adds delivery controls without changing the application runtime.

Phase 1 implementation is complete locally on
`agent/phase-1-institutional-shell` and is ready for its single preview
checkpoint. Its working brand, role vocabulary, navigation model, and
authentication decisions are recorded in `docs/BRAND_AND_ACCESS.md`.

## Supabase capacity snapshot

The following values were read from the live project after migration
`20260725181049_phase_0_free_tier_hardening`:

| Resource         |                       Current use |
| ---------------- | --------------------------------: |
| Database         | 39,120,019 bytes (about 37.3 MiB) |
| Auth users       |                                 2 |
| Documents        |                                 1 |
| Signing requests |                                 0 |
| Stored files     |    388,711 bytes (about 0.37 MiB) |

The project has substantial pilot headroom. Keep that headroom by compressing
documents, paginating lists, placing files in Supabase Storage, and returning
signed or public Storage URLs instead of proxying file bodies through Vercel.

## Phase 0 verification

- The Phase 0 migration is recorded in Supabase migration history.
- All 23 foreign-key indexes created by the migration are present.
- Duplicate index `public.idx_voice_ws` is absent.
- Retained index `public.idx_voice_notes_ws_created` is present.
- Storage policy `avatars public read` is absent.
- The `avatars` bucket remains public, preserving existing public object URLs.
- `public.signing_tokens` is documented as service-role-only.
- No tables or application data were deleted.

## Known advisories

- Supabase reports that leaked-password protection is disabled. This is not
  available on the current free plan. Phase 1 should enforce stronger password
  rules in the app and prepare MFA support.
- Supabase reports that `signing_tokens` has RLS enabled without client
  policies. This is intentional: clients must not query guest signing tokens.
- Existing RLS performance and multiple-permissive-policy advisories should be
  handled incrementally, with regression tests, in later security/performance
  work. They are not evidence that Phase 0 failed.
- Newly added indexes can appear unused while the pilot dataset and traffic are
  small. Do not remove them solely because the unused-index advisor lists them.
- Formal CCSF/TUT logo files and institutional brand approval remain external
  dependencies. Phase 1 therefore uses a provisional text-only mark and records
  the approval boundary explicitly.

## Phase 1 local verification

- Repository-wide lint passes with no warnings.
- Six focused password-policy and workspace-permission tests pass.
- The production client, server-rendered application, and Cloudflare-module
  server output build successfully.
- The public shell and registration flow render successfully in the in-app
  browser with no console errors.
- No Supabase migration or production deployment is required for Phase 1.

## Current delivery policy

- Develop one phase on one `agent/phase-*` branch.
- Batch related edits locally.
- Push one atomic checkpoint instead of one push per small edit.
- Run GitHub CI only for pull requests or explicit manual dispatch.
- Cancel superseded CI runs.
- Skip Vercel builds for documentation-only and migration-only commits.
- Create one preview deployment per checkpoint.
- Merge only after the checkpoint preview and checks pass.
- Promote the validated deployment when possible instead of rebuilding it.
