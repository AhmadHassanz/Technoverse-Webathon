"use client";

import Link from "next/link";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { cn } from "@/frontend/lib/utils";
import {
  ArrowLeft,
  ChevronLeft,
  ChevronRight,
  CircleAlert,
  FileText,
  Loader2,
  X,
} from "lucide-react";
import { Button, type ButtonProps } from "./button";
import { CountUp } from "@/frontend/components/motion";

// Re-exported so pages can import every UI piece from "@/frontend/components/ui".
export { Button };

/* ------------------------------------------------------------------ */
/* Form primitives                                                     */
/* ------------------------------------------------------------------ */

export function Field({
  label,
  htmlFor,
  hint,
  error,
  optional,
  children,
  className,
}: {
  label?: string;
  htmlFor?: string;
  hint?: string;
  error?: string | null;
  optional?: boolean;
  children: ReactNode;
  className?: string;
}) {
  return (
    <div className={cn("flex flex-col gap-2", className)}>
      {label && (
        <label
          htmlFor={htmlFor}
          className="flex items-baseline justify-between gap-3 text-[0.8125rem] font-medium text-ink"
        >
          <span>{label}</span>
          {optional && <span className="text-xs font-normal text-mute">Optional</span>}
        </label>
      )}
      {children}
      {error ? (
        <p role="alert" className="text-xs text-danger">
          {error}
        </p>
      ) : hint ? (
        <p className="text-xs text-mute">{hint}</p>
      ) : null}
    </div>
  );
}

const fieldBase =
  "w-full rounded-[10px] border border-line bg-surface px-3.5 text-[0.9375rem] text-ink transition-[border-color,box-shadow] placeholder:text-mute hover:border-line-strong focus:border-ink/50 focus:shadow-[0_0_0_4px_var(--tint)] focus:outline-none disabled:cursor-not-allowed disabled:bg-sand/40 disabled:text-mute aria-[invalid=true]:border-danger aria-[invalid=true]:focus:outline-danger/40";

export function Input({
  className,
  invalid,
  ...props
}: React.InputHTMLAttributes<HTMLInputElement> & { invalid?: boolean }) {
  return (
    <input
      aria-invalid={invalid || undefined}
      className={cn(fieldBase, "h-11", className)}
      {...props}
    />
  );
}

export function Textarea({
  className,
  invalid,
  ...props
}: React.TextareaHTMLAttributes<HTMLTextAreaElement> & { invalid?: boolean }) {
  return (
    <textarea
      aria-invalid={invalid || undefined}
      className={cn(fieldBase, "min-h-28 resize-y py-3 leading-relaxed", className)}
      {...props}
    />
  );
}

export function Select({
  className,
  invalid,
  children,
  ...props
}: React.SelectHTMLAttributes<HTMLSelectElement> & { invalid?: boolean }) {
  return (
    <div className="relative">
      <select
        aria-invalid={invalid || undefined}
        className={cn(fieldBase, "h-11 cursor-pointer appearance-none pr-9", className)}
        {...props}
      >
        {children}
      </select>
      <ChevronRight
        aria-hidden
        className="pointer-events-none absolute right-3 top-1/2 size-3.5 -translate-y-1/2 rotate-90 text-mute"
      />
    </div>
  );
}

export function Checkbox({
  label,
  className,
  ...props
}: React.InputHTMLAttributes<HTMLInputElement> & { label?: ReactNode }) {
  return (
    <label className={cn("inline-flex cursor-pointer items-start gap-2.5 text-sm text-ink", className)}>
      <input
        type="checkbox"
        className="mt-0.5 size-4 shrink-0 cursor-pointer rounded-[3px] border border-line accent-cobalt"
        {...props}
      />
      {label && <span className="leading-snug">{label}</span>}
    </label>
  );
}

export function Radio({
  label,
  className,
  ...props
}: React.InputHTMLAttributes<HTMLInputElement> & { label?: ReactNode }) {
  return (
    <label className={cn("inline-flex cursor-pointer items-start gap-2.5 text-sm text-ink", className)}>
      <input
        type="radio"
        className="mt-0.5 size-4 shrink-0 cursor-pointer accent-cobalt"
        {...props}
      />
      {label && <span className="leading-snug">{label}</span>}
    </label>
  );
}

/* ------------------------------------------------------------------ */
/* Surfaces                                                            */
/* ------------------------------------------------------------------ */

export function Card({
  className,
  children,
  as: Tag = "div",
}: {
  className?: string;
  children: ReactNode;
  as?: "div" | "section" | "article" | "form";
}) {
  return (
    <Tag className={cn("surface-card min-w-0", className)}>{children}</Tag>
  );
}

export function CardHeader({
  title,
  eyebrow,
  description,
  action,
  className,
}: {
  title: ReactNode;
  eyebrow?: string;
  description?: ReactNode;
  action?: ReactNode;
  className?: string;
}) {
  return (
    <div className={cn("flex flex-wrap items-start justify-between gap-4", className)}>
      <div>
        {eyebrow && <p className="meta-label mb-2">{eyebrow}</p>}
        <h2 className="display text-[1.15rem] leading-tight tracking-[-0.02em]">{title}</h2>
        {description && (
          <p className="mt-2 max-w-2xl text-sm leading-relaxed text-mute">{description}</p>
        )}
      </div>
      {action}
    </div>
  );
}

export function Badge({
  children,
  tone = "neutral",
  className,
}: {
  children: ReactNode;
  tone?: "neutral" | "blue" | "tint" | "success" | "warning" | "danger" | "solid" | "lavender" | "sky";
  dot?: boolean;
  className?: string;
}) {
  const tones: Record<string, string> = {
    neutral: "bg-sand text-mute ring-1 ring-inset ring-line",
    blue: "bg-lavender text-lavender-ink border-transparent",
    tint: "bg-lavender text-lavender-ink border-transparent",
    success: "bg-success-soft text-success border-transparent",
    warning: "bg-warning-soft text-warning border-transparent",
    danger: "bg-danger-soft text-danger border-transparent",
    solid: "bg-cobalt text-on-cobalt border-transparent",
    lavender: "bg-lavender text-lavender-ink border-transparent",
    sky: "bg-sky text-sky-ink border-transparent",
  };
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 py-1 text-[0.75rem] font-medium leading-none ring-1 ring-inset ring-current/15 first-letter:uppercase",
        tones[tone],
        className,
      )}
    >
      {children}
    </span>
  );
}

export function StatusBadge({ status, className }: { status: string; className?: string }) {
  const map: Record<string, { tone: Parameters<typeof Badge>[0]["tone"]; label?: string }> = {
    draft: { tone: "neutral" },
    published: { tone: "tint" },
    ongoing: { tone: "solid", label: "live" },
    completed: { tone: "success" },
    in_progress: { tone: "lavender" },
    submitted: { tone: "sky" },
    auto_submitted: { tone: "warning" },
    graded: { tone: "success" },
    not_started: { tone: "neutral", label: "not started" },
    missed: { tone: "neutral", label: "missed" },
    pending: { tone: "warning" },
    approved: { tone: "success" },
    rejected: { tone: "danger" },
  };
  const entry = map[status] ?? { tone: "neutral" as const };
  const label = entry.label ?? status.replace(/_/g, " ");
  return (
    <Badge tone={entry.tone} dot className={className}>
      {label}
    </Badge>
  );
}

/** Question difficulty, drawn the same way on every screen (bank, exam pool, analytics). */
export function DifficultyBadge({ level, className }: { level: string; className?: string }) {
  const tone = level === "hard" ? "danger" : level === "medium" ? "warning" : "success";
  return (
    <Badge tone={tone} className={className}>
      {level}
    </Badge>
  );
}

export function StatTile({
  label,
  value,
  note,
  size = "md",
  className,
}: {
  label: string;
  value: ReactNode;
  note?: ReactNode;
  size?: "md" | "lg";
  className?: string;
}) {
  return (
    <Card className={cn("relative min-w-0 overflow-hidden px-4 py-4 sm:px-6 sm:py-5", className)}>
      <p className="meta-label">{label}</p>
      <p
        className={cn(
          "display mt-3 leading-none text-ink",
          size === "lg" ? "text-[2.25rem] sm:text-[2.75rem]" : "text-[1.85rem] sm:text-[2.25rem]",
        )}
      >
        {value}
      </p>
      {note && <p className="mt-3 text-[0.8125rem] leading-snug text-mute">{note}</p>}
    </Card>
  );
}

const kpiTones = {
  neutral: "bg-sand text-ink",
  tint: "bg-lavender text-lavender-ink",
  sky: "bg-sky text-sky-ink",
  // One accent: KPI chips are neutral or Klein-blue tint; red is kept for real problems only.
  success: "bg-sand text-ink",
  warning: "bg-lavender text-lavender-ink",
  danger: "bg-danger-soft text-danger",
  night: "bg-night text-lime",
};

/** Dashboard metric card: label + icon chip on top, big number, short note below. */
export function KpiCard({
  label,
  value,
  note,
  icon,
  tone = "neutral",
  footer,
  className,
}: {
  label: string;
  value: ReactNode;
  note?: ReactNode;
  icon: ReactNode;
  tone?: keyof typeof kpiTones;
  footer?: ReactNode;
  className?: string;
}) {
  return (
    <Card className={cn("flex min-w-0 flex-col p-4 sm:p-5", className)}>
      <div className="flex items-start justify-between gap-3">
        <p className="meta-label min-w-0 pt-1 leading-snug">{label}</p>
        <span className={cn("flex size-8 shrink-0 items-center justify-center rounded-[10px] sm:size-10 sm:rounded-[12px] [&_svg]:size-4 sm:[&_svg]:size-[18px]", kpiTones[tone])}>
          {icon}
        </span>
      </div>
      <p className="display mt-2 text-[2rem] leading-none text-ink sm:text-[2.4rem]">
        <CountUp value={value} />
      </p>
      {note && <p className="mt-2.5 text-[0.8125rem] leading-snug text-mute">{note}</p>}
      {footer && <div className="mt-4">{footer}</div>}
    </Card>
  );
}

/** Two or more buttons that act as one switch (e.g. grid / list view). */
export function SegmentedControl<T extends string>({
  value,
  onChange,
  items,
  label,
}: {
  value: T;
  onChange: (v: T) => void;
  items: { value: T; label: string; icon?: ReactNode }[];
  label: string;
}) {
  return (
    <div role="radiogroup" aria-label={label} className="inline-flex shrink-0 items-center gap-0.5 rounded-full border border-line bg-surface p-1">
      {items.map((it) => {
        const active = it.value === value;
        return (
          <button
            key={it.value}
            type="button"
            role="radio"
            aria-checked={active}
            aria-label={it.icon ? it.label : undefined}
            title={it.icon ? it.label : undefined}
            onClick={() => onChange(it.value)}
            className={cn(
              "inline-flex h-8 items-center justify-center gap-1.5 rounded-full px-2.5 text-[0.8125rem] font-medium transition-colors [&_svg]:size-4",
              active ? "bg-cobalt text-on-cobalt" : "text-mute hover:bg-sand hover:text-ink",
            )}
          >
            {it.icon ?? it.label}
          </button>
        );
      })}
    </div>
  );
}

export function ProgressBar({
  value,
  total,
  className,
  tone = "cobalt",
  label,
}: {
  value: number;
  total: number;
  className?: string;
  tone?: "cobalt" | "warning" | "success" | "danger";
  label?: string;
}) {
  const pct = total <= 0 ? 0 : Math.min(100, Math.max(0, (value / total) * 100));
  const tones = {
    cobalt: "bg-accent-ink",
    warning: "bg-warning",
    success: "bg-success",
    danger: "bg-danger",
  };
  return (
    <div
      className={cn("h-2 w-full overflow-hidden rounded-full bg-sand", className)}
      role="progressbar"
      aria-valuenow={value}
      aria-valuemin={0}
      aria-valuemax={total}
      aria-label={label}
    >
      <div className={cn("h-full w-full origin-left rounded-full transition-transform duration-500 ease-out", tones[tone])} style={{ transform: `scaleX(${pct / 100})` }} />
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Table                                                               */
/* ------------------------------------------------------------------ */

export function Table({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <div className={cn("surface-card overflow-hidden", className)}>
      <div className="overflow-x-auto scrollbar-thin">
        <table className="w-full min-w-[640px] border-collapse text-left text-sm">{children}</table>
      </div>
    </div>
  );
}

export function THead({ children }: { children: ReactNode }) {
  return <thead className="border-b border-line bg-paper">{children}</thead>;
}

export function Th({ children, className }: { children?: ReactNode; className?: string }) {
  return (
    <th
      className={cn(
        "whitespace-nowrap px-5 py-3 text-[0.8125rem] font-medium text-mute",
        className,
      )}
      scope="col"
    >
      {children}
    </th>
  );
}

export function Tr({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <tr className={cn("border-t border-line-soft transition-colors first:border-t-0 hover:bg-paper/70", className)}>{children}</tr>
  );
}

export function Td({
  children,
  className,
  ...props
}: React.TdHTMLAttributes<HTMLTableCellElement>) {
  return (
    <td className={cn("px-5 py-3.5 align-middle text-[0.875rem]", className)} {...props}>
      {children}
    </td>
  );
}

/** "Showing 1–25 of 59 questions" with Previous / Next. `page` is 0-based. */
export function Pager({
  page,
  pageSize,
  total,
  noun,
  onPage,
  className,
}: {
  page: number;
  pageSize: number;
  total: number;
  noun: string;
  onPage: (page: number) => void;
  className?: string;
}) {
  const pages = Math.max(1, Math.ceil(total / pageSize));
  const from = total === 0 ? 0 : page * pageSize + 1;
  const to = Math.min(total, (page + 1) * pageSize);
  return (
    <div className={cn("flex flex-wrap items-center justify-between gap-3", className)}>
      <p className="text-[0.8125rem] text-mute" aria-live="polite">
        Showing {from}–{to} of {total} {noun}
      </p>
      {pages > 1 && (
        <div className="flex items-center gap-2">
          <Button variant="secondary" size="sm" disabled={page <= 0} onClick={() => onPage(page - 1)}>
            <ChevronLeft className="size-4" /> Previous
          </Button>
          <span className="num text-[0.8125rem] text-mute">
            {page + 1} / {pages}
          </span>
          <Button variant="secondary" size="sm" disabled={page >= pages - 1} onClick={() => onPage(page + 1)}>
            Next <ChevronRight className="size-4" />
          </Button>
        </div>
      )}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Tabs                                                                */
/* ------------------------------------------------------------------ */

/** Keeps the active tab visible inside a sideways-scrolling tab bar (moves only the bar, never the page). */
function revealTab(el: HTMLButtonElement | null) {
  const bar = el?.parentElement;
  if (!el || !bar || bar.scrollWidth <= bar.clientWidth) return;
  const left = el.getBoundingClientRect().left - bar.getBoundingClientRect().left;
  if (left < 0 || left + el.offsetWidth > bar.clientWidth) bar.scrollLeft += left - 16;
}

export function Tabs<T extends string>({
  items,
  value,
  onChange,
  className,
}: {
  items: { value: T; label: string; count?: number }[];
  value: T;
  onChange: (value: T) => void;
  className?: string;
}) {
  // When the bar scrolls sideways (phones), fade the edge that hides more tabs, so it is clear there is more.
  const bar = useRef<HTMLDivElement>(null);
  const [more, setMore] = useState({ left: false, right: false });
  useEffect(() => {
    const el = bar.current;
    if (!el) return;
    const update = () =>
      setMore((m) => {
        const left = el.scrollLeft > 2;
        const right = el.scrollLeft + el.clientWidth < el.scrollWidth - 2;
        return m.left === left && m.right === right ? m : { left, right };
      });
    const ro = new ResizeObserver(update);
    ro.observe(el);
    el.addEventListener("scroll", update, { passive: true });
    return () => {
      ro.disconnect();
      el.removeEventListener("scroll", update);
    };
  }, []);
  const fade = 28;
  const mask =
    more.left || more.right
      ? `linear-gradient(to right, ${more.left ? "transparent" : "#000"} 0, #000 ${more.left ? fade : 0}px, #000 calc(100% - ${more.right ? fade : 0}px), ${more.right ? "transparent" : "#000"} 100%)`
      : undefined;
  return (
    <div
      ref={bar}
      style={mask ? { maskImage: mask, WebkitMaskImage: mask } : undefined}
      className={cn(
        "scrollbar-none flex items-center gap-1 overflow-x-auto rounded-full border border-line bg-surface p-1",
        className,
      )}
      role="tablist"
    >
      {items.map((item) => {
        const active = item.value === value;
        return (
          <button
            key={item.value}
            type="button"
            role="tab"
            aria-selected={active}
            ref={active ? revealTab : undefined}
            onClick={() => onChange(item.value)}
            className={cn(
              "relative inline-flex h-9 shrink-0 items-center gap-2 whitespace-nowrap rounded-full px-4 text-[0.875rem] font-medium transition-colors duration-200",
              active
                ? "bg-cobalt text-on-cobalt"
                : "text-mute hover:bg-sand hover:text-ink",
            )}
          >
            {item.label}
            {typeof item.count === "number" && (
              <span
                className={cn(
                  "num rounded-full px-1.5 py-0.5 text-[0.6875rem] leading-none",
                  active ? "bg-on-cobalt/15 text-on-cobalt" : "bg-sand text-mute",
                )}
              >
                {item.count}
              </span>
            )}
          </button>
        );
      })}
    </div>
  );
}

export function LinkTabs({
  items,
  active,
}: {
  items: { href: string; label: string }[];
  active: string;
}) {
  return (
    <div className="scrollbar-none flex items-center gap-1 overflow-x-auto rounded-full border border-line bg-surface p-1">
      {items.map((item) => {
        const isActive = item.href === active;
        return (
          <Link
            key={item.href}
            href={item.href}
            className={cn(
              "inline-flex h-9 shrink-0 items-center whitespace-nowrap rounded-full px-4 text-[0.875rem] font-medium transition-colors duration-200",
              isActive ? "bg-cobalt text-on-cobalt" : "text-mute hover:bg-sand hover:text-ink",
            )}
          >
            {item.label}
          </Link>
        );
      })}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Modal / Drawer                                                      */
/* ------------------------------------------------------------------ */

const widths = {
  sm: "max-w-md",
  md: "max-w-xl",
  lg: "max-w-2xl",
  xl: "max-w-3xl",
};

export function Modal({
  open,
  onClose,
  eyebrow,
  title,
  description,
  children,
  footer,
  width = "md",
  labelledBy,
}: {
  open: boolean;
  onClose: () => void;
  eyebrow?: string;
  title: ReactNode;
  description?: ReactNode;
  children?: ReactNode;
  footer?: ReactNode;
  width?: keyof typeof widths;
  labelledBy?: string;
}) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    document.addEventListener("keydown", onKey);
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = previous;
    };
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div className="animate-fade fixed inset-0 z-[80] flex items-end justify-center overflow-y-auto bg-overlay backdrop-blur-[3px] sm:items-start sm:px-4 sm:py-[6vh]">
      <button
        type="button"
        aria-label="Close dialog"
        className="absolute inset-0 cursor-default"
        onClick={onClose}
        tabIndex={-1}
      />
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby={labelledBy}
        className={cn(
          // phones: a sheet sliding up from the bottom edge; wider screens: a centred dialog that pops in
          "animate-sheet sm:animate-pop relative z-10 max-h-[92vh] w-full overflow-y-auto rounded-t-[22px] border border-line bg-surface p-6 pb-8 shadow-pop sm:max-h-none sm:overflow-visible sm:rounded-[20px] sm:p-8",
          widths[width],
        )}
      >
        {eyebrow && <p className="eyebrow mb-4">{eyebrow}</p>}
        <h2 id={labelledBy} className="display display-md text-balance">
          {title}
        </h2>
        {description && (
          <div className="mt-3 text-[0.9375rem] leading-relaxed text-mute">{description}</div>
        )}
        {children && <div className="mt-6">{children}</div>}
        {footer && <div className="mt-8 flex flex-wrap justify-between gap-3 border-t border-line pt-5">{footer}</div>}
      </div>
    </div>
  );
}

export function Drawer({
  open,
  onClose,
  side = "right",
  title,
  children,
  footer,
  widthClass,
}: {
  open: boolean;
  onClose: () => void;
  side?: "right" | "left" | "bottom";
  title: ReactNode;
  children: ReactNode;
  footer?: ReactNode;
  widthClass?: string;
}) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  if (!open) return null;
  const positions =
    side === "bottom"
      ? "inset-x-0 bottom-0 max-h-[86vh] w-full rounded-t-[22px] border-t"
      : side === "left"
        ? "inset-y-0 left-0 h-full w-full max-w-md border-r"
        : "inset-y-0 right-0 h-full w-full max-w-lg border-l";
  // the panel slides in from the edge it is attached to
  const entrance = side === "bottom" ? "animate-sheet" : side === "left" ? "animate-slide-left" : "animate-slide-right";

  return (
    <div className="animate-fade fixed inset-0 z-[75] flex bg-overlay backdrop-blur-[3px]">
      <button
        type="button"
        aria-label="Close panel"
        className="absolute inset-0 cursor-default"
        onClick={onClose}
        tabIndex={-1}
      />
      <div
        role="dialog"
        aria-modal="true"
        aria-label={typeof title === "string" ? title : undefined}
        className={cn(
          "relative flex flex-col border-line bg-surface shadow-pop",
          entrance,
          positions,
          widthClass,
        )}
      >
        <div className="flex items-start justify-between gap-4 border-b border-line px-6 py-5">
          <div>
            <p className="eyebrow">Workspace</p>
            <h2 className="display mt-1 text-[1.25rem] tracking-[-0.025em]">{title}</h2>
          </div>
          <button
            type="button"
            aria-label="Close"
            onClick={onClose}
            className="rounded-full p-1.5 text-mute transition-colors hover:bg-sand hover:text-ink"
          >
            <X className="size-4" />
          </button>
        </div>
        <div className="flex-1 overflow-y-auto p-6 scrollbar-thin">{children}</div>
        {footer && <div className="border-t border-line p-5">{footer}</div>}
      </div>
    </div>
  );
}

export function ConfirmModal({
  open,
  onClose,
  eyebrow = "Confirm action",
  title,
  description,
  warning,
  warningDetail,
  confirmLabel,
  cancelLabel = "Cancel",
  tone = "danger",
  onConfirm,
  busy,
}: {
  open: boolean;
  onClose: () => void;
  eyebrow?: string;
  title: ReactNode;
  description: ReactNode;
  warning?: string;
  warningDetail?: string;
  confirmLabel: string;
  cancelLabel?: string;
  tone?: "danger" | "primary";
  onConfirm: () => void;
  busy?: boolean;
}) {
  return (
    <Modal
      open={open}
      onClose={onClose}
      eyebrow={eyebrow}
      title={title}
      description={description}
      footer={
        <>
          <Button variant="secondary" onClick={onClose} disabled={busy}>
            {cancelLabel}
          </Button>
          <Button
            variant={tone === "danger" ? "danger" : "primary"}
            onClick={onConfirm}
            disabled={busy}
          >
            {busy && <Loader2 className="size-4 animate-spin" />}
            {confirmLabel}
          </Button>
        </>
      }
    >
      {warning && (
        <div className="rounded-[12px] border border-warning/25 bg-warning-soft px-4 py-3.5">
          <p className="text-sm font-medium text-warning">{warning}</p>
          {warningDetail && <p className="mt-1 text-xs leading-relaxed text-ink/75">{warningDetail}</p>}
        </div>
      )}
    </Modal>
  );
}

/* ------------------------------------------------------------------ */
/* States                                                              */
/* ------------------------------------------------------------------ */

export function Spinner({ className }: { className?: string }) {
  return <Loader2 className={cn("size-4 animate-spin", className)} aria-hidden />;
}

export function Skeleton({ className }: { className?: string }) {
  return <div className={cn("animate-pulse rounded-[12px] bg-line-soft", className)} />;
}

export function EmptyState({
  icon,
  title,
  description,
  action,
  className,
  compact,
}: {
  icon?: ReactNode;
  title: string;
  description: string;
  action?: ReactNode;
  className?: string;
  /** One-line version for sections that are simply empty right now. */
  compact?: boolean;
}) {
  if (compact) {
    return (
      <div
        className={cn(
          "flex items-center gap-3 rounded-[14px] border border-dashed border-line-strong px-4 py-3.5 text-left",
          className,
        )}
      >
        <span className="flex size-8 shrink-0 items-center justify-center rounded-full border border-line bg-surface text-mute [&_svg]:size-4">
          {icon ?? <FileText strokeWidth={1.6} />}
        </span>
        <span className="min-w-0 text-sm">
          <span className="font-medium text-ink">{title}</span> <span className="text-mute">{description}</span>
        </span>
        {action && <span className="ml-auto shrink-0">{action}</span>}
      </div>
    );
  }
  return (
    <div
      className={cn(
        "bg-dots flex flex-col items-center justify-center rounded-[18px] border border-dashed border-line-strong px-6 py-14 text-center",
        className,
      )}
    >
      <div className="mb-4 flex size-12 items-center justify-center rounded-full border border-line bg-surface text-ink">
        {icon ?? <FileText className="size-5" strokeWidth={1.6} />}
      </div>
      <h3 className="display text-[1.2rem] tracking-[-0.025em]">{title}</h3>
      <p className="mt-2 max-w-md text-sm leading-relaxed text-mute">{description}</p>
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}

export function ErrorState({
  title = "We could not load this page",
  description = "Something went wrong. Check your connection and try again.",
  onRetry,
  className,
}: {
  title?: string;
  description?: string;
  onRetry?: () => void;
  className?: string;
}) {
  return (
    <div className={cn("surface-card flex flex-col items-center px-6 py-14 text-center", className)}>
      <CircleAlert className="size-6 text-danger" strokeWidth={1.6} />
      <h3 className="display mt-4 text-[1.2rem] tracking-[-0.025em]">{title}</h3>
      <p className="mt-2 max-w-md text-sm text-mute">{description}</p>
      {onRetry && (
        <Button variant="secondary" className="mt-5" onClick={onRetry}>
          Retry
        </Button>
      )}
    </div>
  );
}

export function PageSkeleton() {
  return (
    <div className="space-y-6" aria-busy="true" aria-label="Loading page">
      <div className="space-y-3">
        <Skeleton className="h-3 w-36" />
        <Skeleton className="h-10 w-2/3 max-w-lg" />
        <Skeleton className="h-4 w-96 max-w-full" />
      </div>
      <div className="grid gap-5 sm:grid-cols-3">
        <Skeleton className="h-32" />
        <Skeleton className="h-32" />
        <Skeleton className="h-32" />
      </div>
      <Skeleton className="h-72" />
    </div>
  );
}

export function BackLink({ href, children }: { href: string; children: ReactNode }) {
  return (
    <Link
      href={href}
      className="group flex w-fit items-center gap-1.5 rounded-full border border-line bg-surface px-3 py-1.5 text-[0.75rem] font-medium text-mute transition-colors hover:border-line-strong hover:text-ink"
    >
      <ArrowLeft className="size-3.5 transition-transform group-hover:-translate-x-0.5" />
      {children}
    </Link>
  );
}

export function IconButton({
  label,
  children,
  ...props
}: ButtonProps & { label: string }) {
  return (
    <Button variant="quiet" size="icon" aria-label={label} title={label} {...props}>
      {children}
    </Button>
  );
}
