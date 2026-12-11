"use client";

import { Check, CloudOff, Loader2, RefreshCw } from "lucide-react";
import { cn } from "@/frontend/lib/utils";

export type SaveState = "saved" | "saving" | "offline" | "reconnecting";

/** Always tells the truth about what is saved. Lives in an aria-live region. */
export function SaveStatusPill({ state, pending, className, compact }: { state: SaveState; pending: number; className?: string; compact?: boolean }) {
  const map = {
    saved: { Icon: Check, text: compact ? "Saved" : "All answers saved", cls: "bg-success-soft text-success" },
    saving: { Icon: Loader2, text: "Saving…", cls: "bg-sand text-mute" },
    offline: { Icon: CloudOff, text: compact ? `Offline, ${pending}` : `Offline, ${pending} on device`, cls: "bg-danger-soft text-danger" },
    reconnecting: { Icon: RefreshCw, text: compact ? `Syncing ${pending}` : `Syncing ${pending} answer${pending === 1 ? "" : "s"}…`, cls: "bg-tint text-accent-ink" },
  }[state];
  const { Icon } = map;
  return (
    <p
      aria-live="polite"
      className={cn("inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-3 py-1.5 text-[0.75rem] font-semibold", map.cls, className)}
    >
      {/* Keyed by state: when the state changes, the new icon and text give a short "swap" so the
          change is noticed. The live region itself stays mounted, so screen readers still announce it. */}
      <span key={state} className="animate-swap inline-flex items-center gap-1.5">
        <Icon className={cn("size-3.5", (state === "saving" || state === "reconnecting") && "animate-spin")} aria-hidden />
        {map.text}
      </span>
    </p>
  );
}
