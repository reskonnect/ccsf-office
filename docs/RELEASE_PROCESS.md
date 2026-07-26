# Release process

This process minimizes GitHub Actions, Vercel builds, and accidental production
changes while keeping each checkpoint reviewable.

## One-checkpoint workflow

1. Start from the latest `main`.
2. Create one branch named `agent/phase-<number>-<short-name>`.
3. Make and review related changes locally.
4. Run focused checks and `bun run build`. After the Phase 1 lint-baseline
   checkpoint, also require `bun run lint`.
5. Create one atomic checkpoint commit.
6. Push the branch once and open one pull request.
7. Wait for the single GitHub CI run and Vercel preview.
8. Test the full changed flow in the preview.
9. Correct failures locally and batch any necessary follow-up into as few
   pushes as possible.
10. Merge after review and promote the already validated deployment when the
    hosting workflow permits it.
11. Update the project status and changelog.

Do not force-push, rewrite published history, or amend a commit that has already
synced to Lovable.

## What triggers GitHub Actions

`.github/workflows/ci.yml` runs only:

- when a pull request targeting `main` contains runtime-relevant changes; or
- when a maintainer explicitly runs it with `workflow_dispatch`.

Documentation, Markdown-only, and Supabase-migration-only pull requests do not
start CI. Superseded runs on the same pull request are cancelled. The workflow
does not upload artifacts.

If this workflow is configured as a required branch-protection check, confirm
that GitHub does not leave the check pending for ignored paths before enforcing
that rule.

## What triggers Vercel

- `journal-*`, `docs-*`, and `planning-*` branches do not deploy.
- Documentation-only, workflow-only, and Supabase-migration-only commits are
  ignored by `scripts/vercel-ignore-build.mjs`.
- Application, dependency, lockfile, configuration, asset, and deployment
  control changes build normally.
- A newer deployment cancels an older queued or building deployment for the
  same connected project.

The ignore script follows Vercel semantics: exit code `0` means skip the build;
exit code `1` means continue the build.

## Emergency production fix

Use a narrowly scoped `agent/hotfix-<short-name>` branch, retain the same local
verification and preview steps, and document the fix in `docs/CHANGELOG.md`.
Never bypass data backups or authorization checks because a change is urgent.

## Rollback

- Prefer reverting the faulty commit with a new commit.
- Prefer promoting the last known-good Vercel deployment when available.
- Never use history rewriting on a published branch.
- Database rollback must be a reviewed forward migration. Do not edit or delete
  a migration that has already run.
