"use client";

import { Megaphone, X } from "lucide-react";
import { fmtTime } from "@/frontend/lib/format";
import type { Announcement } from "@/shared/types";

/** New examiner announcements (from the attempt + every heartbeat). Dismissible; the list stays available. */
export function AnnouncementBanner({
  items,
  dismissed,
  onDismiss,
}: {
  items: Announcement[];
  dismissed: Set<string>;
  onDismiss: (id: string) => void;
}) {
  const open = items.filter((a) => !dismissed.has(a.id));
  if (open.length === 0) return null;
  return (
    <div className="px-4 py-2 sm:px-8" role="status" aria-live="polite">
      {open.map((a) => (
        <div key={a.id} className="flex items-start gap-3 py-1 text-[0.875rem] text-ink">
          <Megaphone className="mt-0.5 size-4 shrink-0 text-accent-ink" aria-hidden />
          <p className="flex-1">
            <span className="font-medium">Examiner, {fmtTime(a.createdAt)}: </span>
            {a.message}
          </p>
          <button
            type="button"
            aria-label="Dismiss announcement"
            onClick={() => onDismiss(a.id)}
            className="-my-1.5 flex size-8 shrink-0 items-center justify-center rounded-full text-mute hover:bg-sand hover:text-ink"
          >
            <X className="size-4" />
          </button>
        </div>
      ))}
    </div>
  );
}
