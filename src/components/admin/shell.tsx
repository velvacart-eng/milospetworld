"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Activity,
  BarChart3,
  ChevronLeft,
  ChevronRight,
  ExternalLink,
  FolderTree,
  FlaskConical,
  Globe,
  Image,
  LayoutDashboard,
  Link2,
  LogOut,
  Menu,
  Package,
  PenLine,
  ScrollText,
  Search,
  Settings,
  ShieldCheck,
  SearchCheck,
  Tags,
  Users,
  X,
  type LucideIcon,
} from "lucide-react";
import { logoutAction } from "@/app/admin/actions";
import type { AdminNavGroup, AdminNavIcon } from "@/lib/admin/nav";

const NAV_ICONS: Record<AdminNavIcon, LucideIcon> = {
  dashboard: LayoutDashboard,
  products: Package,
  categories: FolderTree,
  brands: Tags,
  needs: Tags,
  markets: Globe,
  research: FlaskConical,
  safety: ShieldCheck,
  editorial: PenLine,
  affiliates: Link2,
  media: Image,
  analytics: BarChart3,
  seo: SearchCheck,
  users: Users,
  settings: Settings,
  audit: ScrollText,
  system: Activity,
};

const COLLAPSED_KEY = "mpw-admin-sidebar";

function NavLinks({
  groups,
  collapsed,
  onNavigate,
}: {
  groups: AdminNavGroup[];
  collapsed: boolean;
  onNavigate?: () => void;
}) {
  const pathname = usePathname();
  return (
    <nav aria-label="Admin" className="flex-1 space-y-5 overflow-y-auto px-3 py-4">
      {groups.map((group) => (
        <div key={group.label}>
          {!collapsed && (
            <p className="mb-1 px-2 text-[11px] font-semibold uppercase tracking-wider text-charcoal/50">
              {group.label}
            </p>
          )}
          <ul className="space-y-0.5">
            {group.items.map((item) => {
              const active =
                item.href === "/admin"
                  ? pathname === "/admin"
                  : pathname.startsWith(item.href);
              const Icon = NAV_ICONS[item.icon] ?? LayoutDashboard;
              return (
                <li key={item.href}>
                  <Link
                    href={item.href}
                    onClick={onNavigate}
                    title={collapsed ? item.label : undefined}
                    aria-current={active ? "page" : undefined}
                    className={`flex items-center gap-3 rounded-lg px-2.5 py-2 text-sm font-medium transition-colors ${
                      active
                        ? "bg-primary text-white"
                        : "text-charcoal/70 hover:bg-soft-green hover:text-primary"
                    } ${collapsed ? "justify-center" : ""}`}
                  >
                    <Icon className="h-4.5 w-4.5 shrink-0" aria-hidden />
                    {!collapsed && <span className="truncate">{item.label}</span>}
                  </Link>
                </li>
              );
            })}
          </ul>
        </div>
      ))}
    </nav>
  );
}

export function AdminShell({
  groups,
  email,
  roles,
  children,
}: {
  groups: AdminNavGroup[];
  email: string | null;
  roles: string[];
  children: React.ReactNode;
}) {
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [accountOpen, setAccountOpen] = useState(false);

  useEffect(() => {
    const t = setTimeout(() => {
      try {
        setCollapsed(localStorage.getItem(COLLAPSED_KEY) === "1");
      } catch {
        /* storage unavailable */
      }
    }, 0);
    return () => clearTimeout(t);
  }, []);

  const toggleCollapsed = () => {
    setCollapsed((c) => {
      try {
        localStorage.setItem(COLLAPSED_KEY, c ? "0" : "1");
      } catch {
        /* ignore */
      }
      return !c;
    });
  };

  const sidebarWidth = collapsed ? "w-[68px]" : "w-64";

  return (
    <div className="min-h-screen bg-soft-green">
      {/* Desktop sidebar */}
      <aside
        className={`fixed inset-y-0 left-0 z-30 hidden flex-col border-r border-border bg-white transition-[width] md:flex ${sidebarWidth}`}
      >
        <div className="flex h-14 items-center justify-between border-b border-border px-4">
          {!collapsed && (
            <Link href="/admin" className="font-heading text-base font-bold text-primary">
              Milo&apos;s Admin
            </Link>
          )}
          <button
            type="button"
            onClick={toggleCollapsed}
            aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
            className="rounded-md p-1.5 text-charcoal/60 hover:bg-soft-green hover:text-primary"
          >
            {collapsed ? <ChevronRight className="h-4 w-4" /> : <ChevronLeft className="h-4 w-4" />}
          </button>
        </div>
        <NavLinks groups={groups} collapsed={collapsed} />
      </aside>

      {/* Mobile drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-40 md:hidden">
          <div
            className="absolute inset-0 bg-charcoal/40"
            onClick={() => setMobileOpen(false)}
            aria-hidden
          />
          <aside className="absolute inset-y-0 left-0 flex w-72 flex-col bg-white shadow-popover">
            <div className="flex h-14 items-center justify-between border-b border-border px-4">
              <span className="font-heading text-base font-bold text-primary">Milo&apos;s Admin</span>
              <button
                type="button"
                onClick={() => setMobileOpen(false)}
                aria-label="Close navigation"
                className="rounded-md p-1.5 text-charcoal/60 hover:bg-soft-green"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <NavLinks groups={groups} collapsed={false} onNavigate={() => setMobileOpen(false)} />
          </aside>
        </div>
      )}

      <div className={`flex min-h-screen flex-col ${collapsed ? "md:pl-[68px]" : "md:pl-64"}`}>
        {/* Top navigation */}
        <header className="sticky top-0 z-20 flex h-14 items-center gap-3 border-b border-border bg-white/95 px-4 backdrop-blur">
          <button
            type="button"
            onClick={() => setMobileOpen(true)}
            aria-label="Open navigation"
            className="rounded-md p-2 text-charcoal/60 hover:bg-soft-green md:hidden"
          >
            <Menu className="h-5 w-5" />
          </button>

          <Link
            href="/admin/search"
            className="hidden items-center gap-2 rounded-lg border border-border bg-soft-green px-3 py-1.5 text-sm text-charcoal/50 transition-colors hover:border-primary/40 sm:flex sm:w-72"
          >
            <Search className="h-4 w-4" aria-hidden />
            <span className="truncate">Search admin…</span>
            <kbd className="ml-auto rounded border border-border bg-white px-1.5 text-[10px] text-charcoal/40">
              /
            </kbd>
          </Link>
          <Link
            href="/admin/search"
            aria-label="Search"
            className="rounded-md p-2 text-charcoal/60 hover:bg-soft-green sm:hidden"
          >
            <Search className="h-5 w-5" />
          </Link>

          <div className="ml-auto flex items-center gap-2">
            <Link
              href="/"
              target="_blank"
              className="hidden items-center gap-1.5 rounded-lg px-3 py-1.5 text-sm text-charcoal/60 hover:bg-soft-green sm:flex"
            >
              <ExternalLink className="h-4 w-4" aria-hidden />
              View site
            </Link>

            {/* Account menu */}
            <div className="relative">
              <button
                type="button"
                onClick={() => setAccountOpen((o) => !o)}
                aria-expanded={accountOpen}
                aria-haspopup="menu"
                className="flex items-center gap-2 rounded-lg px-2 py-1.5 text-sm hover:bg-soft-green"
              >
                <span className="flex h-8 w-8 items-center justify-center rounded-full bg-primary text-xs font-bold text-white">
                  {(email ?? "?").slice(0, 1).toUpperCase()}
                </span>
                <span className="hidden max-w-40 truncate text-charcoal/80 lg:inline">
                  {email ?? "Account"}
                </span>
              </button>
              {accountOpen && (
                <>
                  <div className="fixed inset-0 z-10" onClick={() => setAccountOpen(false)} aria-hidden />
                  <div
                    role="menu"
                    className="absolute right-0 z-20 mt-1 w-56 rounded-xl border border-border bg-white p-1.5 shadow-popover"
                  >
                    <div className="border-b border-border px-3 py-2">
                      <p className="truncate text-sm font-medium text-charcoal">{email ?? "Account"}</p>
                      {roles.length > 0 && (
                        <p className="truncate text-xs text-charcoal/50">{roles.join(", ")}</p>
                      )}
                    </div>
                    <Link
                      href="/"
                      role="menuitem"
                      className="mt-1 flex items-center gap-2 rounded-lg px-3 py-2 text-sm text-charcoal/70 hover:bg-soft-green"
                    >
                      <ExternalLink className="h-4 w-4" aria-hidden /> View public site
                    </Link>
                    <form action={logoutAction}>
                      <button
                        type="submit"
                        role="menuitem"
                        className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-sm text-charcoal/70 hover:bg-soft-green"
                      >
                        <LogOut className="h-4 w-4" aria-hidden /> Sign out
                      </button>
                    </form>
                  </div>
                </>
              )}
            </div>
          </div>
        </header>

        <main className="flex-1 px-4 py-6 sm:px-6 lg:px-8">{children}</main>
      </div>
    </div>
  );
}
