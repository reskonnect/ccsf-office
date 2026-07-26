# ADR 0001: Free-tier-first delivery

- Status: Accepted
- Date: 2026-07-26

## Context

CCSF Office is in controlled development and pilot preparation. GitHub Actions,
Vercel, and Supabase all have plan limits. A workflow that deploys every small
edit spends those limits without improving release quality and can prevent work
on unrelated repositories when an account-level Actions restriction is reached.

The application also stores documents and may later support more collaboration,
signing, and background processing. These capabilities must not be designed
around unlimited database scans, function execution, artifact storage, or
egress.

## Decision

Use a checkpoint-based delivery model:

- one active phase branch;
- local batching and verification;
- one atomic commit and push per normal checkpoint;
- pull-request or manual GitHub CI only;
- cancellation of superseded runs;
- no CI artifacts by default;
- one Vercel preview per checkpoint;
- no Vercel build for documentation-only or migration-only commits;
- Supabase Storage for document bodies and direct/signed file delivery;
- pagination, indexed joins, and bounded queries;
- forward-only, source-controlled database migrations.

Vercel owns deployment. GitHub Actions verifies the checkpoint and does not
duplicate the deployment build or publish artifacts.

## Consequences

This approach reduces automated run count and makes each deployment meaningful.
It also means contributors must test locally before pushing and must avoid
fragmenting one logical change across many remote commits.

Some changes, such as a deployment-control change, still require a preview even
if they do not change application UI. A skipped CI or deployment is not a test
result; reviewers must confirm that the skip was expected for the changed
paths.

Vercel Hobby eligibility must be reassessed before official institutional or
commercial operation. Free-tier-first is a pilot delivery choice, not a promise
that every future production requirement can remain free.
