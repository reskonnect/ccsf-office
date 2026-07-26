# CCSF Office architecture

## System overview

CCSF Office is a server-rendered React application built with TanStack Start,
TanStack Router, TanStack Query, Vite, and TypeScript. Vercel builds and hosts
the application. Supabase provides Postgres, Auth, Storage, and row-level
security.

```text
Browser
  |
  v
Vercel / TanStack Start
  |-- application routes and SSR
  |-- server functions
  |-- public job and webhook endpoints
  |
  v
Supabase
  |-- Postgres + RLS
  |-- Auth
  `-- Storage
```

## Application structure

- `src/routes/` contains file-based routes for the public landing page,
  authentication, dashboard, documents, contacts, mail, voice notes, settings,
  public job ticking, and the Brevo webhook.
- `src/lib/` contains server functions and domain services for workspaces,
  documents, templates, letterheads, signatures, signing, contacts, campaigns,
  voice notes, devices, notifications, integrations, and background jobs.
- `src/components/` contains the application and shared UI components.
- `src/integrations/supabase/` contains the generated database types and
  Supabase clients.
- `supabase/migrations/` is the source-controlled database history.
- `src/server.ts` wraps the TanStack Start server entry and converts
  catastrophic SSR failures into a stable HTML error response.

## Runtime boundaries

- Browser code uses the Supabase publishable key and remains subject to RLS.
- Service-role credentials must remain server-only and must never be committed.
- Guest signing tokens are service-role-only. Public signing functions validate
  token hashes server-side.
- File delivery should use Supabase Storage URLs. Vercel should coordinate
  access, not proxy large file bodies.
- Long-running or retryable work belongs in the existing jobs layer rather than
  in a request that can exceed a Vercel function timeout.

## Delivery architecture

GitHub is the source of truth. Vercel is connected to
`reskonnect/ccsf-office`, with `main` as production. Pull-request branches may
produce previews. Documentation, planning, and migration-only changes are
filtered so they do not spend Vercel build capacity.

GitHub Actions is a checkpoint verifier, not a deployment engine. Vercel owns
the build/deployment path; CI verifies the deployment control and production
build once per pull request checkpoint. Repository-wide lint becomes a required
gate after its inherited baseline is cleaned in Phase 1.
