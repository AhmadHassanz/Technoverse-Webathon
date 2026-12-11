"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { createContext, useCallback, useContext, useEffect, useState } from "react";
import {
  ChevronRight,
  ChevronsUpDown,
  LogOut,
  Menu,
  Palette,
  PanelLeft,
  Search,
  Type,
  X,
} from "lucide-react";
import { cn } from "@/frontend/lib/utils";
import { useAuth } from "@/frontend/lib/auth";
import { THEME_OPTIONS } from "@/frontend/lib/themes";
import { ThemePicker, ThemeSwatch } from "@/frontend/components/shell/ThemePicker";
import { CommandPalette } from "@/frontend/components/shell/CommandPalette";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/frontend/components/ui/tooltip";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuSeparator,
  DropdownMenuShortcut,
  DropdownMenuSub,
  DropdownMenuSubContent,
  DropdownMenuSubTrigger,
  DropdownMenuTrigger,
} from "@/frontend/components/ui/dropdown-menu";
import { Kbd } from "@/frontend/components/ui/kbd";
import { Separator } from "@/frontend/components/ui/separator";
import { crumbsFor, initials, navGroups, navItems, roleLabel } from "./nav";
import type { Role } from "@/shared/types";

/* ------------------------------------------------------------------ */
/* Page title for the breadcrumbs (detail pages set it, e.g. an exam)  */
/* ------------------------------------------------------------------ */

const ShellContext = createContext<{ setPageTitle: (t: string | null) => void }>({ setPageTitle: () => {} });

/** Call from a detail page to show its name in the header breadcrumbs. */
export function usePageTitle(title: string | null | undefined) {
  const { setPageTitle } = useContext(ShellContext);
  useEffect(() => {
    setPageTitle(title ?? null);
    return () => setPageTitle(null);
  }, [title, setPageTitle]);
}

/** A link like "/candidate#results" on the page we are already on: Next.js does nothing, so scroll to the section ourselves. */
function scrollToHash(e: React.MouseEvent, href: string, pathname: string) {
  const [path, hash] = href.split("#");
  if (!hash || path !== pathname) return; // other pages: normal navigation (the page scrolls itself once loaded)
  e.preventDefault();
  document.getElementById(hash)?.scrollIntoView({ behavior: "smooth", block: "start" });
  window.history.replaceState(null, "", href);
}

const SIDEBAR_KEY = "examcore:sidebar";

/* ------------------------------------------------------------------ */
/* Logo                                                                */
/* ------------------------------------------------------------------ */

function LogoMark({ tone = "light", className }: { tone?: "light" | "dark"; className?: string }) {
  return (
    <span
      aria-hidden
      className={cn(
        "grid size-[18px] shrink-0 grid-cols-2 gap-[3px] transition-transform duration-300 ease-out group-hover:rotate-90",
        tone === "light" ? "text-lime" : "text-ink",
        className,
      )}
    >
      <span className="rounded-[2px] bg-current" />
      <span className="rounded-[2px] bg-current" />
      <span className="rounded-[2px] bg-current" />
      <span className={cn("rounded-[2px]", tone === "light" ? "bg-current opacity-40" : "bg-cobalt")} />
    </span>
  );
}

export function Logo({
  className,
  tone = "light",
  compact = false,
}: {
  className?: string;
  tone?: "light" | "dark";
  compact?: boolean;
}) {
  return (
    <Link href="/" className={cn("group inline-flex items-center gap-2.5", className)} aria-label="ExamCore home">
      <LogoMark tone={tone} />
      {!compact && (
        <span
          className={cn(
            "text-[1.2rem] font-semibold leading-none tracking-[-0.03em]",
            tone === "light" ? "text-lime" : "text-ink",
          )}
        >
          examcore
        </span>
      )}
    </Link>
  );
}

/* ------------------------------------------------------------------ */
/* User menu (sidebar footer)                                          */
/* ------------------------------------------------------------------ */

const TEXT_SIZES = [
  { value: "sm", label: "Small" },
  { value: "md", label: "Medium" },
  { value: "lg", label: "Large" },
] as const;

function UserMenu({ collapsed, onSearch }: { collapsed: boolean; onSearch: () => void }) {
  const router = useRouter();
  const { logout, me, updatePreferences } = useAuth();
  const theme = me?.preferences.theme ?? "light";
  const fontScale = me?.preferences.fontScale ?? "md";

  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        className={cn(
          "flex w-full items-center gap-3 rounded-[12px] p-2 text-left outline-none transition-colors hover:bg-sand focus-visible:bg-sand data-[popup-open]:bg-sand",
          collapsed && "justify-center",
        )}
        aria-label="Account menu"
      >
        <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-night text-[0.75rem] font-medium text-lime">
          {initials(me?.fullName)}
        </span>
        {!collapsed && (
          <>
            <span className="min-w-0 flex-1">
              <span className="block truncate text-[0.875rem] font-medium text-ink">{me?.fullName}</span>
              <span className="block truncate text-[0.75rem] text-mute">{me?.email}</span>
            </span>
            <ChevronsUpDown className="size-4 shrink-0 text-mute" />
          </>
        )}
      </DropdownMenuTrigger>
      <DropdownMenuContent side="right" align="end" sideOffset={10} className="w-64">
        <DropdownMenuGroup>
          <DropdownMenuLabel className="flex items-center gap-3 py-2 font-normal">
            <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-night text-[0.75rem] font-medium text-lime">
              {initials(me?.fullName)}
            </span>
            <span className="min-w-0">
              <span className="block truncate text-[0.875rem] font-medium text-ink">{me?.fullName}</span>
              <span className="block truncate text-[0.75rem] text-mute">{me && roleLabel[me.role]}</span>
            </span>
          </DropdownMenuLabel>
        </DropdownMenuGroup>
        <DropdownMenuSeparator />
        <DropdownMenuItem onClick={onSearch}>
          <Search />
          Search and jump
          <DropdownMenuShortcut>Ctrl K</DropdownMenuShortcut>
        </DropdownMenuItem>
        <DropdownMenuSub>
          <DropdownMenuSubTrigger>
            <Palette />
            Theme
          </DropdownMenuSubTrigger>
          <DropdownMenuSubContent className="w-56">
            <DropdownMenuRadioGroup
              value={theme}
              onValueChange={(v) => void updatePreferences({ theme: v as typeof theme }).catch(() => undefined)}
            >
              {THEME_OPTIONS.map((t) => (
                <DropdownMenuRadioItem key={t.value} value={t.value}>
                  <ThemeSwatch swatch={t.swatch} className="size-6 rounded-[7px]" />
                  {t.label}
                </DropdownMenuRadioItem>
              ))}
            </DropdownMenuRadioGroup>
          </DropdownMenuSubContent>
        </DropdownMenuSub>
        <DropdownMenuSub>
          <DropdownMenuSubTrigger>
            <Type />
            Text size
          </DropdownMenuSubTrigger>
          <DropdownMenuSubContent className="w-44">
            <DropdownMenuRadioGroup
              value={fontScale}
              onValueChange={(v) => void updatePreferences({ fontScale: v as typeof fontScale }).catch(() => undefined)}
            >
              {TEXT_SIZES.map((t) => (
                <DropdownMenuRadioItem key={t.value} value={t.value}>
                  {t.label}
                </DropdownMenuRadioItem>
              ))}
            </DropdownMenuRadioGroup>
          </DropdownMenuSubContent>
        </DropdownMenuSub>
        <DropdownMenuSeparator />
        <DropdownMenuItem
          variant="destructive"
          onClick={async () => {
            await logout();
            router.replace("/login");
          }}
        >
          <LogOut />
          Sign out
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

/* ------------------------------------------------------------------ */
/* Sidebar                                                             */
/* ------------------------------------------------------------------ */

function SidebarContent({
  role,
  pathname,
  collapsed = false,
  onNavigate,
  onSearch,
}: {
  role: Role;
  pathname: string;
  collapsed?: boolean;
  onNavigate?: () => void;
  onSearch: () => void;
}) {
  return (
    <div className="relative flex h-full flex-col overflow-hidden border-r border-line bg-paper text-ink">
      <div className={cn("flex h-16 shrink-0 items-center", collapsed ? "justify-center px-0" : "px-6")}>
        <Logo tone="dark" compact={collapsed} />
      </div>

      <nav className="scrollbar-thin flex-1 overflow-y-auto overflow-x-hidden px-3 pt-4" aria-label="Primary">
        {navGroups[role].map((group, gi) => (
          <div key={group.label} className={cn(gi > 0 && "mt-6")}>
            {collapsed ? (
              gi > 0 && <Separator className="mx-auto mb-3 w-8" />
            ) : (
              <p className="px-3 pb-2 text-[0.75rem] font-medium text-mute">{group.label}</p>
            )}
            <ul className="flex flex-col gap-1">
              {group.items.map((item) => {
                const active = item.match(pathname);
                const Icon = item.icon;
                const link = (
                  <Link
                    href={item.href}
                    onClick={(e) => {
                      scrollToHash(e, item.href, pathname);
                      onNavigate?.();
                    }}
                    className={cn(
                      "group relative flex h-10 items-center gap-3 rounded-[12px] border text-[0.9375rem] transition-colors duration-200",
                      collapsed ? "mx-auto w-10 justify-center px-0" : "px-3",
                      active
                        ? "border-transparent bg-tint font-medium text-accent-ink"
                        : "border-transparent text-mute hover:bg-sand hover:text-ink",
                    )}
                    aria-current={active ? "page" : undefined}
                    aria-label={collapsed ? item.label : undefined}
                  >
                    <Icon
                      className={cn("size-[17px] shrink-0", active ? "text-accent-ink" : "text-mute group-hover:text-ink")}
                      strokeWidth={1.7}
                    />
                    {!collapsed && <span className="truncate">{item.label}</span>}
                  </Link>
                );
                return (
                  <li key={`${item.href}-${item.label}`}>
                    {collapsed ? (
                      <Tooltip>
                        <TooltipTrigger render={link} />
                        <TooltipContent side="right" sideOffset={10}>
                          {item.label}
                        </TooltipContent>
                      </Tooltip>
                    ) : (
                      link
                    )}
                  </li>
                );
              })}
            </ul>
          </div>
        ))}

      </nav>

      <div className="shrink-0 border-t border-line p-3">
        <UserMenu collapsed={collapsed} onSearch={onSearch} />
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Header pieces                                                       */
/* ------------------------------------------------------------------ */

function Breadcrumbs({ role, pathname, pageTitle }: { role: Role; pathname: string; pageTitle: string | null }) {
  const crumbs = crumbsFor(role, pathname, pageTitle);
  return (
    <nav aria-label="Breadcrumb" className="hidden min-w-0 md:block">
      <ol className="flex min-w-0 items-center gap-1.5 text-[0.8125rem]">
        {crumbs.map((c, i) => {
          const last = i === crumbs.length - 1;
          return (
            <li key={`${c.label}-${i}`} className={cn("flex min-w-0 items-center gap-1.5", last ? "" : "shrink-0")}>
              {i > 0 && <ChevronRight className="size-3.5 shrink-0 text-line-strong" aria-hidden />}
              {last || !c.href ? (
                <span className="truncate font-medium text-ink" aria-current={last ? "page" : undefined}>
                  {c.label}
                </span>
              ) : (
                <Link href={c.href} className="text-mute transition-colors hover:text-ink">
                  {c.label}
                </Link>
              )}
            </li>
          );
        })}
      </ol>
    </nav>
  );
}

function SearchButton({ onClick }: { onClick: () => void }) {
  return (
    <>
      <button
        type="button"
        onClick={onClick}
        className="hidden h-9 w-56 items-center gap-2.5 rounded-full border border-line bg-surface pl-3.5 pr-1.5 text-[0.8125rem] text-mute transition-colors hover:border-line-strong hover:text-ink lg:flex xl:w-72"
      >
        <Search className="size-4" />
        <span className="flex-1 text-left">Search…</span>
        <span className="flex items-center gap-1">
          <Kbd>Ctrl</Kbd>
          <Kbd>K</Kbd>
        </span>
      </button>
      <button
        type="button"
        onClick={onClick}
        aria-label="Search"
        className="flex size-9 items-center justify-center rounded-full border border-line bg-surface text-ink transition-colors hover:border-line-strong lg:hidden"
      >
        <Search className="size-4" />
      </button>
    </>
  );
}

/* ------------------------------------------------------------------ */
/* Shell                                                               */
/* ------------------------------------------------------------------ */

export function AppShell({ role, children }: { role: Role; children: React.ReactNode }) {
  const pathname = usePathname();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [paletteOpen, setPaletteOpen] = useState(false);
  const [pageTitle, setPageTitle] = useState<string | null>(null);
  // The shell only renders after sign-in has loaded in the browser, so reading localStorage here is safe.
  const [collapsed, setCollapsed] = useState(() => {
    try {
      return localStorage.getItem(SIDEBAR_KEY) === "1";
    } catch {
      return false;
    }
  });
  const { me } = useAuth();
  const items = navItems(role);

  const toggleSidebar = useCallback(() => {
    setCollapsed((c) => {
      try {
        localStorage.setItem(SIDEBAR_KEY, c ? "0" : "1");
      } catch {}
      return !c;
    });
  }, []);

  // Ctrl/Cmd+K opens search, Ctrl/Cmd+B collapses the sidebar.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (!(e.ctrlKey || e.metaKey) || e.altKey) return;
      const k = e.key.toLowerCase();
      if (k === "k") {
        e.preventDefault();
        setPaletteOpen((o) => !o);
      } else if (k === "b") {
        e.preventDefault();
        toggleSidebar();
      }
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [toggleSidebar]);

  const openSearch = useCallback(() => {
    setMobileOpen(false);
    setPaletteOpen(true);
  }, []);

  return (
    <ShellContext.Provider value={{ setPageTitle }}>
      <TooltipProvider delay={250}>
        <div
          className={cn(
            "min-h-screen bg-parchment md:grid md:transition-[grid-template-columns] md:duration-300 md:ease-out",
            collapsed ? "md:grid-cols-[76px_minmax(0,1fr)]" : "md:grid-cols-[256px_minmax(0,1fr)]",
          )}
        >
          <aside className="hidden md:sticky md:top-0 md:block md:h-screen">
            <SidebarContent role={role} pathname={pathname} collapsed={collapsed} onSearch={openSearch} />
          </aside>

          {mobileOpen && (
            <div className="fixed inset-0 z-[70] flex md:hidden">
              <button
                type="button"
                aria-label="Close navigation"
                className="animate-fade absolute inset-0 bg-overlay backdrop-blur-[2px]"
                onClick={() => setMobileOpen(false)}
              />
              <div className="animate-slide-left relative h-full w-[280px] max-w-[85vw]">
                <button
                  type="button"
                  aria-label="Close navigation"
                  className="absolute right-3 top-4 z-10 rounded-full p-2 text-mute transition-colors hover:bg-sand hover:text-ink"
                  onClick={() => setMobileOpen(false)}
                >
                  <X className="size-4" />
                </button>
                <SidebarContent
                  role={role}
                  pathname={pathname}
                  onNavigate={() => setMobileOpen(false)}
                  onSearch={openSearch}
                />
              </div>
            </div>
          )}

          <div className="flex min-h-screen min-w-0 flex-col">
            <header className="sticky top-0 z-40 flex h-16 shrink-0 items-center justify-between gap-3 border-b border-line bg-parchment/80 px-4 backdrop-blur-xl sm:px-6 lg:px-8">
              <div className="flex min-w-0 items-center gap-2">
                <button
                  type="button"
                  aria-label="Open navigation"
                  className="-ml-1 flex size-9 items-center justify-center rounded-full border border-line bg-surface text-ink md:hidden"
                  onClick={() => setMobileOpen(true)}
                >
                  <Menu className="size-[18px]" strokeWidth={1.8} />
                </button>
                <span className="md:hidden">
                  <Logo tone="dark" />
                </span>
                <Tooltip>
                  <TooltipTrigger
                    render={
                      <button
                        type="button"
                        onClick={toggleSidebar}
                        aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
                        aria-expanded={!collapsed}
                        className="-ml-2 hidden size-9 items-center justify-center rounded-full text-mute transition-colors hover:bg-sand hover:text-ink md:flex"
                      />
                    }
                  >
                    <PanelLeft className="size-[18px]" strokeWidth={1.8} />
                  </TooltipTrigger>
                  <TooltipContent side="bottom">
                    {collapsed ? "Expand" : "Collapse"} sidebar <Kbd>Ctrl B</Kbd>
                  </TooltipContent>
                </Tooltip>
                <Separator orientation="vertical" className="mx-1.5 hidden h-4! self-center! md:block" />
                <Breadcrumbs role={role} pathname={pathname} pageTitle={pageTitle} />
              </div>
              <div className="flex shrink-0 items-center gap-2">
                <SearchButton onClick={openSearch} />
                <ThemePicker />
                <span
                  className="flex size-9 items-center justify-center rounded-full bg-night text-[0.6875rem] font-medium text-lime md:hidden"
                  aria-hidden
                >
                  {initials(me?.fullName)}
                </span>
              </div>
            </header>

            <main className="min-w-0 flex-1 px-4 pb-28 pt-6 sm:px-6 sm:pt-8 md:pb-12 lg:px-10 lg:pt-10">
              <div className="mx-auto w-full max-w-[1240px]">{children}</div>
            </main>
          </div>

          {/* Phone bottom tab bar */}
          <nav
            aria-label="Primary (mobile)"
            className="pad-safe-bottom fixed inset-x-3 bottom-3 z-50 flex items-center justify-around gap-1 rounded-[24px] border border-line bg-surface/95 px-2 pt-2 shadow-pop backdrop-blur-xl md:hidden"
          >
            {items.map((item) => {
              const active = item.match(pathname);
              const Icon = item.icon;
              return (
                <Link
                  key={`m-${item.href}-${item.label}`}
                  href={item.href}
                  onClick={(e) => scrollToHash(e, item.href, pathname)}
                  aria-current={active ? "page" : undefined}
                  className={cn(
                    "flex min-w-[64px] flex-1 flex-col items-center gap-1 rounded-[14px] px-2 py-1.5 text-[0.6875rem] font-medium transition-colors",
                    active ? "text-accent-ink" : "text-mute",
                  )}
                >
                  <span
                    className={cn(
                      "flex h-7 w-11 items-center justify-center rounded-full transition-colors",
                      active ? "bg-cobalt text-on-cobalt" : "",
                    )}
                  >
                    <Icon className="size-[17px]" strokeWidth={2} />
                  </span>
                  {item.short}
                </Link>
              );
            })}
          </nav>

          <CommandPalette role={role} open={paletteOpen} onOpenChange={setPaletteOpen} onToggleSidebar={toggleSidebar} />
        </div>
      </TooltipProvider>
    </ShellContext.Provider>
  );
}
