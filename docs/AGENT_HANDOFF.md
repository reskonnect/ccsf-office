# Agent handoff

## Project identity

- Repository: `reskonnect/ccsf-office`
- Production branch: `main`
- Vercel project: `ccsf-office`
- Supabase project: `ydgsmnzcwkrlghlhtpgq`
- Package manager: Bun
- Verified build runtime: Bun `1.3.12`, Node.js `24.x`

Do not confuse this production repository with other CCSF repository copies.
Confirm the Git remote, Vercel Git metadata, and Supabase project ID before
changing an external system.

## Safe starting procedure

1. Read `AGENTS.md`, this file, `docs/PROJECT_STATUS.md`, and the active phase in
   `docs/PHASE_ROADMAP.md`.
2. Confirm the working tree and current branch.
3. Pull the latest `main` without rewriting history.
4. Inspect the live Supabase migration history before proposing database work.
5. Inspect the latest Vercel production deployment and runtime logs before
   diagnosing a production issue.
6. Work on one phase branch and batch changes into one verified checkpoint.

## Local commands

```sh
bun install --frozen-lockfile
bun run dev
bun run build
```

`bun run lint` currently reports the inherited formatting baseline across 33
files plus a few older TypeScript/React rules. Do not mix a repository-wide
format rewrite into an unrelated phase. Clean it in the Phase 1 lint checkpoint,
then make lint a required CI gate.

Never print or commit secret keys. The tracked browser configuration may contain
only Supabase project identifiers, URLs, and publishable keys. Service-role
keys, provider tokens, webhook secrets, and private credentials belong in
managed environment variables.

## Phase 0 facts

- Migration `20260725181049_phase_0_free_tier_hardening` already ran
  successfully. Do not apply it again manually.
- The migration is idempotent where practical, but source control is a record,
  not authorization to replay production migrations.
- `signing_tokens` intentionally has no client RLS policy.
- The leaked-password advisor is expected on the free Supabase plan.
- The 23 new foreign-key indexes may remain unused until pilot traffic grows.

## Delivery constraints

- No force pushes, rebases of published work, or amended published commits.
- No push for every small edit.
- No deployment for documentation or migration-only work.
- No GitHub Actions artifacts unless a future requirement justifies their cost.
- No direct production database mutation without a migration, verification
  query, and recorded outcome.
- No merge while required checks or the preview are failing.

## Next phase

Phase 1 begins with a repository-wide inventory of visible branding and a
written institutional brand decision. Preserve authentication compatibility
and the existing production data while replacing the placeholder
OfficeKonnect shell.
