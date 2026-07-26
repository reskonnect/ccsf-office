import { createFileRoute, Link, Outlet } from "@tanstack/react-router";
import { InstitutionalBrand } from "@/components/institutional-brand";
import { INSTITUTION } from "@/lib/institution";

export const Route = createFileRoute("/auth")({
  component: AuthLayout,
});

function AuthLayout() {
  return (
    <div className="relative flex min-h-screen items-center justify-center overflow-hidden bg-slate-50 px-4 py-10 dark:bg-slate-950">
      <div
        aria-hidden="true"
        className="absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-primary via-institution-gold to-institution-blue"
      />
      <div
        aria-hidden="true"
        className="absolute inset-0 bg-[radial-gradient(circle_at_top_left,color-mix(in_oklab,var(--primary)_8%,transparent),transparent_45%)]"
      />
      <div className="relative w-full max-w-md space-y-7">
        <Link
          to="/"
          className="mx-auto block w-fit rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          <InstitutionalBrand />
        </Link>
        <div className="rounded-2xl border bg-card p-6 shadow-xl shadow-slate-900/5 sm:p-8">
          <div className="outlet-container">
            <style>{`
              .outlet-container > * {
                animation: fadeIn 0.25s ease-out;
              }
              @keyframes fadeIn {
                from { opacity: 0; transform: translateY(8px); }
                to { opacity: 1; transform: translateY(0); }
              }
            `}</style>
            <Outlet />
          </div>
        </div>
        <p className="text-center text-xs leading-relaxed text-muted-foreground">
          {INSTITUTION.forumName}
          <br />
          {INSTITUTION.universityName}
        </p>
      </div>
    </div>
  );
}
