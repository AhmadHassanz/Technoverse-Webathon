"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Dialog } from "@base-ui/react/dialog";
import {
  ArrowRight,
  CornerDownLeft,
  FileText,
  LogOut,
  Palette,
  PanelLeft,
  Search,
  type LucideIcon,
} from "lucide-react";
import { cn } from "@/frontend/lib/utils";
import { useAuth } from "@/frontend/lib/auth";
import { useApi } from "@/frontend/lib/useApi";
import { fmtDate } from "@/frontend/lib/format";
import { THEME_OPTIONS } from "@/frontend/lib/themes";
import { Kbd } from "@/frontend/components/ui/kbd";
import { StatusBadge } from "@/frontend/components/ui";
import { navGroups } from "./nav";
import type { Exam, MyExams, Role } from "@/shared/types";

type Command = {
  id: string;
  group: string;
  label: string;
  hint?: string;
  keywords?: string;
  icon: LucideIcon;
  status?: string;
  run: () => void;
};

/** Exams the signed-in user can jump to (loaded only while the palette is open). */
function useExamCommands(role: Role, open: boolean, go: (href: string) => void): Command[] {
  const staff = role !== "candidate";
  const staffExams = useApi<Exam[]>(open && staff ? "/api/exams" : null);
  const myExams = useApi<MyExams>(open && !staff ? "/api/me/exams" : null);

  return useMemo(() => {
    if (staff) {
      return (staffExams.data ?? []).map((e) => ({
        id: `exam-${e.id}`,
        group: "Examinations",
        label: e.title,
        hint: fmtDate(e.startAt),
        keywords: e.state,
        icon: FileText,
        status: e.state,
        run: () => go(`/examiner/exams/${e.id}`),
      }));
    }
    const d = myExams.data;
    if (!d) return [];
    return [...d.available, ...d.upcoming, ...d.completed].map((e) => {
      const href =
        e.attempt?.status === "in_progress"
          ? `/attempt/${e.attempt.id}`
          : e.resultPublished && e.attempt
            ? `/candidate/results/${e.examId}`
            : `/candidate/exams/${e.examId}`;
      return {
        id: `exam-${e.examId}`,
        group: "Examinations",
        label: e.title,
        hint: fmtDate(e.startAt),
        keywords: e.state,
        icon: FileText,
        status: e.attempt?.status ?? e.state,
        run: () => go(href),
      };
    });
  }, [staff, staffExams.data, myExams.data, go]);
}

export function CommandPalette({
  role,
  open,
  onOpenChange,
  onToggleSidebar,
}: {
  role: Role;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onToggleSidebar: () => void;
}) {
  const router = useRouter();
  const { logout, updatePreferences } = useAuth();
  const [query, setQuery] = useState("");
  const [active, setActive] = useState(0);
  const listRef = useRef<HTMLDivElement>(null);

  const close = useCallback(() => onOpenChange(false), [onOpenChange]);
  const go = useCallback(
    (href: string) => {
      onOpenChange(false);
      router.push(href);
    },
    [onOpenChange, router],
  );

  const examCommands = useExamCommands(role, open, go);

  const commands = useMemo<Command[]>(() => {
    const pages: Command[] = navGroups[role].flatMap((g) =>
      g.items.map((i) => ({
        id: `nav-${i.href}`,
        group: "Go to",
        label: i.label,
        hint: g.label,
        icon: i.icon,
        run: () => go(i.href),
      })),
    );
    const actions: Command[] = [
      {
        id: "toggle-sidebar",
        group: "Actions",
        label: "Collapse or expand the sidebar",
        keywords: "menu panel",
        icon: PanelLeft,
        run: () => {
          close();
          onToggleSidebar();
        },
      },
      {
        id: "sign-out",
        group: "Actions",
        label: "Sign out",
        keywords: "logout log out exit",
        icon: LogOut,
        run: async () => {
          close();
          await logout();
          router.replace("/login");
        },
      },
    ];
    const themes: Command[] = THEME_OPTIONS.map((t) => ({
      id: `theme-${t.value}`,
      group: "Theme",
      label: `${t.label} theme`,
      hint: t.note,
      keywords: "appearance colour color dark light",
      icon: Palette,
      run: () => {
        void updatePreferences({ theme: t.value }).catch(() => undefined);
        close();
      },
    }));
    return [...pages, ...examCommands, ...actions, ...themes];
  }, [role, examCommands, logout, updatePreferences, onToggleSidebar, close, go, router]);

  const q = query.trim().toLowerCase();
  const filtered = useMemo(() => {
    if (!q) return commands;
    const words = q.split(/\s+/);
    return commands.filter((c) => {
      const hay = `${c.label} ${c.hint ?? ""} ${c.keywords ?? ""} ${c.group}`.toLowerCase();
      return words.every((w) => hay.includes(w));
    });
  }, [commands, q]);

  // Group in display order, keeping one flat index for the keyboard.
  const grouped = useMemo(() => {
    const out: { group: string; items: { cmd: Command; index: number }[] }[] = [];
    filtered.forEach((cmd, index) => {
      let g = out.find((x) => x.group === cmd.group);
      if (!g) out.push((g = { group: cmd.group, items: [] }));
      g.items.push({ cmd, index });
    });
    return out;
  }, [filtered]);

  const current = Math.min(active, Math.max(0, filtered.length - 1));

  useEffect(() => {
    listRef.current?.querySelector<HTMLElement>(`[data-index="${current}"]`)?.scrollIntoView({ block: "nearest" });
  }, [current]);

  return (
    <Dialog.Root
      open={open}
      onOpenChange={(next) => {
        onOpenChange(next);
        if (!next) {
          setQuery("");
          setActive(0);
        }
      }}
    >
      <Dialog.Portal>
        <Dialog.Backdrop className="fixed inset-0 z-[90] bg-overlay backdrop-blur-[3px] transition-opacity duration-150 data-[ending-style]:opacity-0 data-[starting-style]:opacity-0" />
        <Dialog.Popup
          className="fixed left-1/2 top-[12vh] z-[91] flex max-h-[70vh] w-[calc(100vw-1.5rem)] max-w-xl -translate-x-1/2 flex-col overflow-hidden rounded-[18px] border border-line bg-surface shadow-pop outline-none transition-[opacity,transform] duration-150 data-[ending-style]:scale-[0.98] data-[ending-style]:opacity-0 data-[starting-style]:scale-[0.98] data-[starting-style]:opacity-0"
          aria-label="Command palette"
        >
          <Dialog.Title className="sr-only">Search and jump</Dialog.Title>
          <div className="flex items-center gap-3 border-b border-line px-4">
            <Search className="size-4 shrink-0 text-mute" />
            <input
              autoFocus
              value={query}
              onChange={(e) => {
                setQuery(e.target.value);
                setActive(0);
              }}
              onKeyDown={(e) => {
                if (e.key === "ArrowDown") {
                  e.preventDefault();
                  setActive((i) => (filtered.length ? (Math.min(i, filtered.length - 1) + 1) % filtered.length : 0));
                } else if (e.key === "ArrowUp") {
                  e.preventDefault();
                  setActive((i) => (filtered.length ? (Math.min(i, filtered.length - 1) - 1 + filtered.length) % filtered.length : 0));
                } else if (e.key === "Enter") {
                  e.preventDefault();
                  filtered[current]?.run();
                }
              }}
              placeholder={role === "candidate" ? "Search your exams, pages, themes…" : "Search examinations, pages, themes…"}
              aria-label="Search"
              role="combobox"
              aria-expanded="true"
              aria-controls="cmdk-list"
              aria-activedescendant={filtered[current] ? `cmdk-${filtered[current].id}` : undefined}
              className="h-14 w-full bg-transparent text-[0.9375rem] text-ink outline-none placeholder:text-mute/70 focus-visible:outline-none"
            />
            <Kbd>Esc</Kbd>
          </div>

          <div ref={listRef} id="cmdk-list" role="listbox" className="scrollbar-thin flex-1 overflow-y-auto p-2">
            {filtered.length === 0 ? (
              <p className="px-3 py-10 text-center text-sm text-mute">No results for “{query}”.</p>
            ) : (
              grouped.map((g) => (
                <div key={g.group} className="mb-1 last:mb-0" role="group" aria-label={g.group}>
                  <p className="px-3 pb-1.5 pt-2.5 text-[0.75rem] font-medium text-mute">{g.group}</p>
                  {g.items.map(({ cmd, index }) => {
                    const Icon = cmd.icon;
                    const isActive = index === current;
                    return (
                      <button
                        key={cmd.id}
                        id={`cmdk-${cmd.id}`}
                        type="button"
                        role="option"
                        aria-selected={isActive}
                        data-index={index}
                        onMouseMove={() => active !== index && setActive(index)}
                        onClick={() => cmd.run()}
                        className={cn(
                          "flex w-full items-center gap-3 rounded-[10px] px-3 py-2.5 text-left transition-colors",
                          isActive ? "bg-sand" : "",
                        )}
                      >
                        <span
                          className={cn(
                            "flex size-8 shrink-0 items-center justify-center rounded-[9px] border border-line bg-surface",
                            isActive ? "text-ink" : "text-mute",
                          )}
                        >
                          <Icon className="size-4" strokeWidth={1.8} />
                        </span>
                        <span className="min-w-0 flex-1">
                          <span className="block truncate text-[0.875rem] font-medium text-ink">{cmd.label}</span>
                          {cmd.hint && <span className="block truncate text-[0.75rem] text-mute">{cmd.hint}</span>}
                        </span>
                        {cmd.status && (
                          <span className="hidden sm:block">
                            <StatusBadge status={cmd.status} />
                          </span>
                        )}
                        {isActive && <ArrowRight className="size-4 shrink-0 text-mute" />}
                      </button>
                    );
                  })}
                </div>
              ))
            )}
          </div>

          <div className="hidden items-center gap-4 border-t border-line bg-paper px-4 py-2.5 text-[0.75rem] text-mute sm:flex">
            <span className="inline-flex items-center gap-1.5">
              <Kbd>↑</Kbd>
              <Kbd>↓</Kbd> to move
            </span>
            <span className="inline-flex items-center gap-1.5">
              <Kbd>
                <CornerDownLeft />
              </Kbd>
              to open
            </span>
            <span className="ml-auto inline-flex items-center gap-1.5">
              <Kbd>Ctrl</Kbd>
              <Kbd>K</Kbd> anywhere
            </span>
          </div>
        </Dialog.Popup>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
