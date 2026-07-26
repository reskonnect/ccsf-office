import { createFileRoute, Link } from "@tanstack/react-router";
import {
  ArrowRight,
  CheckCircle2,
  FileCheck2,
  FileText,
  Mail,
  Mic,
  PenTool,
  ShieldCheck,
  Users,
} from "lucide-react";
import { InstitutionalBrand } from "@/components/institutional-brand";
import { Button } from "@/components/ui/button";
import { INSTITUTION } from "@/lib/institution";

export const Route = createFileRoute("/")({
  component: LandingPage,
  head: () => ({
    meta: [
      {
        title: `${INSTITUTION.appName} | ${INSTITUTION.forumName}`,
      },
      {
        name: "description",
        content: `${INSTITUTION.appName} is the role-aware operational workspace for the ${INSTITUTION.forumName} at ${INSTITUTION.universityName}.`,
      },
      {
        property: "og:title",
        content: `${INSTITUTION.appName} | ${INSTITUTION.strapline}`,
      },
      {
        property: "og:description",
        content:
          "Coordinate documents, approvals, communications, contacts, and voice notes in one secure workspace.",
      },
    ],
  }),
});

const modules = [
  {
    icon: FileText,
    name: "Operational documents",
    description:
      "Create a reliable source of truth for notices, reports, meeting packs, and supporting files.",
  },
  {
    icon: PenTool,
    name: "Approvals and signatures",
    description:
      "Route documents for review and signature with clear ownership and an auditable history.",
  },
  {
    icon: Mail,
    name: "Stakeholder communication",
    description:
      "Prepare targeted, branded communication for approved campus and community audiences.",
  },
  {
    icon: Users,
    name: "Contacts and groups",
    description:
      "Maintain structured stakeholder lists for campus teams, partners, and response coordination.",
  },
  {
    icon: Mic,
    name: "Voice notes",
    description:
      "Capture authorised meeting notes on mobile and convert them into searchable working records.",
  },
  {
    icon: ShieldCheck,
    name: "Role-aware access",
    description:
      "Keep viewers, members, administrators, and owners within explicit workspace boundaries.",
  },
] as const;

const workflow = [
  {
    title: "Capture",
    description: "Record the document, stakeholder information, or approved operational note.",
  },
  {
    title: "Coordinate",
    description: "Assign the right people, review the material, and keep communication together.",
  },
  {
    title: "Close the loop",
    description: "Approve, sign, send, and retain an auditable result for the workspace.",
  },
] as const;

function LandingPage() {
  return (
    <div className="min-h-screen bg-background text-foreground">
      <div
        aria-hidden="true"
        className="h-1 bg-gradient-to-r from-primary via-institution-gold to-institution-blue"
      />
      <header className="sticky top-0 z-40 border-b bg-background/92 backdrop-blur">
        <div className="mx-auto flex h-[4.5rem] max-w-7xl items-center justify-between px-4 sm:px-6">
          <Link
            to="/"
            className="rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            <InstitutionalBrand compact />
          </Link>
          <nav className="hidden items-center gap-7 text-sm text-muted-foreground md:flex">
            <a href="#modules" className="transition-colors hover:text-foreground">
              Modules
            </a>
            <a href="#workflow" className="transition-colors hover:text-foreground">
              Workflow
            </a>
            <a href="#governance" className="transition-colors hover:text-foreground">
              Governance
            </a>
          </nav>
          <div className="flex items-center gap-2">
            <Button asChild variant="ghost" size="sm">
              <Link to="/auth/login">Sign in</Link>
            </Button>
            <Button asChild size="sm" className="hidden sm:inline-flex">
              <Link to="/auth/register">Create account</Link>
            </Button>
          </div>
        </div>
      </header>

      <main>
        <section className="relative isolate overflow-hidden">
          <div
            aria-hidden="true"
            className="absolute inset-0 -z-20 bg-[linear-gradient(135deg,color-mix(in_oklab,var(--primary)_8%,transparent),transparent_42%,color-mix(in_oklab,var(--institution-blue)_8%,transparent))]"
          />
          <div
            aria-hidden="true"
            className="absolute -right-36 top-8 -z-10 h-96 w-96 rounded-full bg-institution-blue/10 blur-3xl"
          />
          <div className="mx-auto grid max-w-7xl gap-12 px-4 py-16 sm:px-6 sm:py-24 lg:grid-cols-[1.08fr_0.92fr] lg:items-center lg:py-28">
            <div>
              <div className="inline-flex items-center gap-2 rounded-full border bg-background/80 px-3 py-1.5 text-xs font-semibold text-muted-foreground shadow-sm">
                <span className="h-2 w-2 rounded-full bg-primary" aria-hidden="true" />
                {INSTITUTION.forumName} · {INSTITUTION.universityShortName}
              </div>
              <h1 className="mt-6 max-w-3xl text-4xl font-bold leading-[1.05] tracking-tight sm:text-5xl lg:text-6xl">
                Coordinate safer campuses with{" "}
                <span className="text-primary">one trusted workspace.</span>
              </h1>
              <p className="mt-6 max-w-2xl text-lg leading-relaxed text-muted-foreground">
                Bring operational documents, approvals, communication, contacts, and meeting notes
                together for clearer coordination across the campus safety community.
              </p>
              <div className="mt-8 flex flex-wrap items-center gap-3">
                <Button asChild size="lg">
                  <Link to="/auth/register">
                    Create account <ArrowRight className="ml-2 h-4 w-4" />
                  </Link>
                </Button>
                <Button asChild variant="outline" size="lg">
                  <Link to="/auth/login">Sign in</Link>
                </Button>
              </div>
              <ul className="mt-8 grid gap-2.5 text-sm text-muted-foreground sm:grid-cols-2">
                {[
                  "Four explicit workspace roles",
                  "Responsive on desktop and mobile",
                  "TOTP multi-factor authentication",
                  "Supabase row-level security",
                ].map((item) => (
                  <li key={item} className="flex items-center gap-2">
                    <CheckCircle2 className="h-4 w-4 text-primary" aria-hidden="true" />
                    {item}
                  </li>
                ))}
              </ul>
            </div>

            <div className="relative">
              <div
                aria-hidden="true"
                className="absolute -inset-4 -z-10 rounded-[2rem] bg-gradient-to-br from-primary/20 via-institution-gold/15 to-institution-blue/20 blur-2xl"
              />
              <div className="overflow-hidden rounded-3xl border bg-card shadow-2xl">
                <div className="flex items-center justify-between border-b bg-institution-navy px-5 py-4 text-white">
                  <InstitutionalBrand compact inverse />
                  <span className="rounded-full bg-white/10 px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wider">
                    Administrator
                  </span>
                </div>
                <div className="space-y-3 p-5">
                  <div className="rounded-xl border bg-muted/35 p-4">
                    <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                      Today&apos;s workspace
                    </p>
                    <p className="mt-1 text-lg font-semibold">Campus coordination</p>
                  </div>
                  {modules.slice(0, 4).map((module) => (
                    <div
                      key={module.name}
                      className="flex items-center gap-3 rounded-xl border bg-background p-3.5"
                    >
                      <div className="grid h-9 w-9 shrink-0 place-items-center rounded-lg bg-primary/10 text-primary">
                        <module.icon className="h-4 w-4" aria-hidden="true" />
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-semibold">{module.name}</p>
                        <p className="truncate text-xs text-muted-foreground">
                          {module.description}
                        </p>
                      </div>
                      <ArrowRight className="h-4 w-4 shrink-0 text-muted-foreground" />
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </section>

        <section id="modules" className="border-y bg-muted/30">
          <div className="mx-auto max-w-7xl px-4 py-20 sm:px-6">
            <div className="max-w-2xl">
              <p className="text-sm font-semibold uppercase tracking-[0.16em] text-primary">
                Operational modules
              </p>
              <h2 className="mt-3 text-3xl font-bold tracking-tight sm:text-4xl">
                Shared tools for coordinated work.
              </h2>
              <p className="mt-4 leading-relaxed text-muted-foreground">
                Each module uses the same workspace membership and permissions, reducing duplicated
                lists, disconnected files, and unclear ownership.
              </p>
            </div>
            <div className="mt-12 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {modules.map((module) => (
                <article
                  key={module.name}
                  className="rounded-2xl border bg-card p-6 shadow-sm transition-transform hover:-translate-y-0.5"
                >
                  <div className="grid h-11 w-11 place-items-center rounded-xl bg-primary/10 text-primary">
                    <module.icon className="h-5 w-5" aria-hidden="true" />
                  </div>
                  <h3 className="mt-5 font-semibold">{module.name}</h3>
                  <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                    {module.description}
                  </p>
                </article>
              ))}
            </div>
          </div>
        </section>

        <section id="workflow">
          <div className="mx-auto grid max-w-7xl gap-12 px-4 py-20 sm:px-6 lg:grid-cols-[0.85fr_1.15fr] lg:items-start">
            <div>
              <p className="text-sm font-semibold uppercase tracking-[0.16em] text-primary">
                One operational flow
              </p>
              <h2 className="mt-3 text-3xl font-bold tracking-tight sm:text-4xl">
                From working record to accountable outcome.
              </h2>
              <p className="mt-4 leading-relaxed text-muted-foreground">
                A consistent shell keeps the next action, workspace context, and access level
                visible on desktop and mobile.
              </p>
            </div>
            <ol className="space-y-4">
              {workflow.map((step, index) => (
                <li key={step.title} className="flex gap-4 rounded-2xl border bg-card p-5">
                  <div className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-primary font-bold text-primary-foreground">
                    {index + 1}
                  </div>
                  <div>
                    <p className="font-semibold">{step.title}</p>
                    <p className="mt-1 text-sm leading-relaxed text-muted-foreground">
                      {step.description}
                    </p>
                  </div>
                </li>
              ))}
            </ol>
          </div>
        </section>

        <section id="governance" className="border-t bg-institution-navy text-white">
          <div className="mx-auto grid max-w-7xl gap-8 px-4 py-16 sm:px-6 lg:grid-cols-[1fr_auto] lg:items-center">
            <div className="max-w-3xl">
              <div className="inline-flex items-center gap-2 rounded-full bg-white/10 px-3 py-1 text-xs font-semibold">
                <FileCheck2 className="h-3.5 w-3.5" />
                Governed access
              </div>
              <h2 className="mt-4 text-3xl font-bold tracking-tight">
                Role vocabulary that staff can understand.
              </h2>
              <p className="mt-3 text-white/70">
                Viewers read, members operate, administrators manage the workspace, and owners
                retain billing and destructive authority.
              </p>
            </div>
            <Button asChild size="lg" variant="secondary">
              <Link to="/auth/login">
                Open workspace <ArrowRight className="ml-2 h-4 w-4" />
              </Link>
            </Button>
          </div>
        </section>
      </main>

      <footer className="border-t">
        <div className="mx-auto flex max-w-7xl flex-col gap-4 px-4 py-8 text-sm text-muted-foreground sm:flex-row sm:items-center sm:justify-between sm:px-6">
          <p>
            © {new Date().getFullYear()} {INSTITUTION.appName}. {INSTITUTION.universityName}.
          </p>
          <div className="flex items-center gap-5">
            <Link to="/auth/login" className="hover:text-foreground">
              Sign in
            </Link>
            <Link to="/auth/register" className="hover:text-foreground">
              Create account
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
