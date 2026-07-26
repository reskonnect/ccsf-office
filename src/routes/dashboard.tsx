import { createFileRoute, Link, Outlet, useLocation } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import {
  Bell,
  ChevronRight,
  FileText,
  LayoutDashboard,
  LogOut,
  Mail,
  Menu,
  Mic,
  Settings,
  ShieldAlert,
  Users,
  X,
} from "lucide-react";
import { InstitutionalBrand } from "@/components/institutional-brand";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { useAuth } from "@/hooks/use-auth";
import { useWorkspaceMembership } from "@/hooks/use-workspace-membership";
import { supabase } from "@/integrations/supabase/client";
import { cn } from "@/lib/utils";
import { WORKSPACE_ROLE_DEFINITIONS } from "@/lib/workspace-permissions";

export const Route = createFileRoute("/dashboard")({
  component: DashboardLayout,
});

const primaryNavItems = [
  { name: "Overview", shortName: "Home", href: "/dashboard", icon: LayoutDashboard },
  { name: "Documents", shortName: "Documents", href: "/dashboard/documents", icon: FileText },
  { name: "Mail Centre", shortName: "Mail", href: "/dashboard/mail", icon: Mail },
  { name: "Voice Notes", shortName: "Voice", href: "/dashboard/voice", icon: Mic },
  { name: "Contacts", shortName: "Contacts", href: "/dashboard/contacts", icon: Users },
] as const;

function DashboardLayout() {
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const { user } = useAuth();
  const membership = useWorkspaceMembership();
  const location = useLocation();

  useEffect(() => {
    setIsSidebarOpen(false);
  }, [location.pathname]);

  useEffect(() => {
    if (!isSidebarOpen) return;
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") setIsSidebarOpen(false);
    };
    window.addEventListener("keydown", closeOnEscape);
    return () => window.removeEventListener("keydown", closeOnEscape);
  }, [isSidebarOpen]);

  const handleLogout = async () => {
    await supabase.auth.signOut();
  };

  const isActive = (href: string) => {
    if (href === "/dashboard") {
      return location.pathname === "/dashboard" || location.pathname === "/dashboard/";
    }
    return location.pathname.startsWith(href);
  };

  const role = membership.data?.role;
  const roleDefinition = role ? WORKSPACE_ROLE_DEFINITIONS[role] : null;

  const navLinkClass = (href: string, inverse = false) =>
    cn(
      "flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
      inverse
        ? isActive(href)
          ? "bg-white text-institution-navy shadow-sm"
          : "text-white/75 hover:bg-white/10 hover:text-white"
        : isActive(href)
          ? "bg-primary/10 text-primary"
          : "text-muted-foreground hover:bg-muted hover:text-foreground",
    );

  return (
    <div className="flex h-screen bg-slate-50 dark:bg-slate-950">
      <aside className="hidden w-72 flex-col bg-institution-navy text-white lg:flex">
        <div className="border-b border-white/10 px-5 py-5">
          <Link
            to="/dashboard"
            className="block rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
          >
            <InstitutionalBrand inverse />
          </Link>
        </div>
        <div className="border-b border-white/10 px-5 py-4">
          <p className="text-[10px] font-semibold uppercase tracking-[0.15em] text-white/50">
            Active workspace
          </p>
          <p className="mt-1 truncate text-sm font-semibold">
            {membership.data?.workspaceName ?? "Loading workspace"}
          </p>
          <p className="mt-1 text-xs text-white/60">{roleDefinition?.label ?? "Checking access"}</p>
        </div>
        <nav className="flex-1 space-y-1 p-4" aria-label="Workspace navigation">
          <p className="px-3 pb-2 pt-1 text-[10px] font-semibold uppercase tracking-[0.15em] text-white/45">
            Operations
          </p>
          {primaryNavItems.map((item) => (
            <Link
              key={item.name}
              to={item.href}
              className={navLinkClass(item.href, true)}
              aria-current={isActive(item.href) ? "page" : undefined}
            >
              <item.icon className="h-4 w-4" aria-hidden="true" />
              {item.name}
            </Link>
          ))}
        </nav>
        <div className="border-t border-white/10 p-4">
          <Link
            to="/dashboard/settings"
            className={navLinkClass("/dashboard/settings", true)}
            aria-current={isActive("/dashboard/settings") ? "page" : undefined}
          >
            <Settings className="h-4 w-4" aria-hidden="true" />
            Settings
          </Link>
          <button
            type="button"
            onClick={handleLogout}
            className="mt-1 flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium text-white/70 transition-colors hover:bg-red-500/15 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
          >
            <LogOut className="h-4 w-4" aria-hidden="true" />
            Sign out
          </button>
        </div>
      </aside>

      {isSidebarOpen ? (
        <button
          type="button"
          aria-label="Close navigation"
          className="fixed inset-0 z-40 bg-slate-950/55 backdrop-blur-sm lg:hidden"
          onClick={() => setIsSidebarOpen(false)}
        />
      ) : null}
      <aside
        id="mobile-navigation"
        aria-label="Mobile workspace navigation"
        className={cn(
          "fixed inset-y-0 left-0 z-50 flex w-[min(20rem,88vw)] flex-col bg-card shadow-2xl transition-transform duration-200 ease-out lg:hidden",
          isSidebarOpen ? "translate-x-0" : "-translate-x-full",
        )}
      >
        <div className="flex items-center justify-between border-b px-5 py-4">
          <InstitutionalBrand compact />
          <Button
            type="button"
            variant="ghost"
            size="icon"
            onClick={() => setIsSidebarOpen(false)}
            aria-label="Close navigation"
          >
            <X className="h-5 w-5" />
          </Button>
        </div>
        <div className="border-b bg-muted/40 px-5 py-4">
          <p className="truncate text-sm font-semibold">
            {membership.data?.workspaceName ?? "Loading workspace"}
          </p>
          <p className="mt-0.5 text-xs text-muted-foreground">
            {roleDefinition?.label ?? "Checking access"}
          </p>
        </div>
        <nav className="flex-1 space-y-1 overflow-y-auto p-4">
          {primaryNavItems.map((item) => (
            <Link
              key={item.name}
              to={item.href}
              className={navLinkClass(item.href)}
              aria-current={isActive(item.href) ? "page" : undefined}
            >
              <item.icon className="h-4 w-4" aria-hidden="true" />
              {item.name}
            </Link>
          ))}
          <div className="my-3 border-t" />
          <Link
            to="/dashboard/settings"
            className={navLinkClass("/dashboard/settings")}
            aria-current={isActive("/dashboard/settings") ? "page" : undefined}
          >
            <Settings className="h-4 w-4" aria-hidden="true" />
            Settings
          </Link>
        </nav>
        <div className="border-t p-4">
          <Button
            type="button"
            variant="ghost"
            className="w-full justify-start"
            onClick={handleLogout}
          >
            <LogOut className="mr-3 h-4 w-4" />
            Sign out
          </Button>
        </div>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col overflow-hidden">
        <header className="flex h-16 items-center justify-between border-b bg-card px-4 lg:px-8">
          <div className="flex min-w-0 items-center gap-3">
            <Button
              type="button"
              variant="ghost"
              size="icon"
              className="lg:hidden"
              onClick={() => setIsSidebarOpen(true)}
              aria-controls="mobile-navigation"
              aria-expanded={isSidebarOpen}
              aria-label="Open navigation"
            >
              <Menu className="h-5 w-5" />
            </Button>
            <div className="min-w-0">
              <p className="truncate text-sm font-semibold">
                {membership.data?.workspaceName ?? "CCSF Workspace"}
              </p>
              <p className="hidden items-center gap-1 text-xs text-muted-foreground sm:flex">
                Operations
                <ChevronRight className="h-3 w-3" aria-hidden="true" />
                {roleDefinition?.label ?? "Member"}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <Button type="button" variant="ghost" size="icon" aria-label="Notifications">
              <Bell className="h-5 w-5" />
            </Button>
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button
                  type="button"
                  variant="ghost"
                  className="relative h-9 w-9 rounded-full"
                  aria-label="Open account menu"
                >
                  <Avatar className="h-9 w-9 border">
                    <AvatarImage
                      src={user?.user_metadata?.avatar_url}
                      alt={user?.email ?? "Account"}
                    />
                    <AvatarFallback>{user?.email?.[0]?.toUpperCase() ?? "U"}</AvatarFallback>
                  </Avatar>
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent className="w-64" align="end" forceMount>
                <DropdownMenuLabel className="font-normal">
                  <div className="flex flex-col space-y-1">
                    <p className="text-sm font-medium leading-none">
                      {user?.user_metadata?.full_name ?? "CCSF user"}
                    </p>
                    <p className="truncate text-xs leading-none text-muted-foreground">
                      {user?.email}
                    </p>
                    {roleDefinition ? (
                      <p className="pt-1 text-xs font-medium text-primary">
                        {roleDefinition.label}
                      </p>
                    ) : null}
                  </div>
                </DropdownMenuLabel>
                <DropdownMenuSeparator />
                <DropdownMenuItem asChild>
                  <Link to="/dashboard/settings">Profile and security</Link>
                </DropdownMenuItem>
                <DropdownMenuSeparator />
                <DropdownMenuItem
                  onClick={handleLogout}
                  className="text-red-700 focus:text-red-700"
                >
                  Sign out
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </header>

        {role === "viewer" ? (
          <div className="flex items-center gap-2 border-b border-amber-200 bg-amber-50 px-4 py-2 text-xs text-amber-900 lg:px-8">
            <ShieldAlert className="h-4 w-4 shrink-0" aria-hidden="true" />
            Viewer access is read-only. Ask a workspace administrator before attempting operational
            changes.
          </div>
        ) : null}

        <main className="flex-1 overflow-y-auto p-4 pb-24 lg:p-8">
          <div className="mx-auto max-w-7xl">
            <Outlet />
          </div>
        </main>

        <nav
          className="fixed inset-x-0 bottom-0 z-30 grid h-16 grid-cols-5 border-t bg-card/95 px-1 backdrop-blur lg:hidden"
          aria-label="Primary mobile navigation"
        >
          {primaryNavItems
            .filter((item) => item.href !== "/dashboard/voice")
            .slice(0, 4)
            .map((item) => (
              <Link
                key={item.name}
                to={item.href}
                className={cn(
                  "flex flex-col items-center justify-center gap-1 text-[10px] font-medium transition-colors",
                  isActive(item.href) ? "text-primary" : "text-muted-foreground",
                )}
                aria-current={isActive(item.href) ? "page" : undefined}
              >
                <item.icon className="h-5 w-5" aria-hidden="true" />
                {item.shortName}
              </Link>
            ))}
          <button
            type="button"
            onClick={() => setIsSidebarOpen(true)}
            className="flex flex-col items-center justify-center gap-1 text-[10px] font-medium text-muted-foreground"
            aria-controls="mobile-navigation"
            aria-expanded={isSidebarOpen}
          >
            <Menu className="h-5 w-5" aria-hidden="true" />
            More
          </button>
        </nav>
      </div>
    </div>
  );
}
