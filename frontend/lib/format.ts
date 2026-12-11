// Date / number formatting helpers used across the frontend.
// ONE date style everywhere: "24 Nov 2026" and "24 Nov 2026, 14:05" (24-hour, local time).
// Built by hand (not toLocaleString) so every browser and locale prints exactly the same thing.

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const WEEKDAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const pad2 = (n: number) => String(n).padStart(2, "0");

function parse(iso: string | null | undefined): Date | null {
  if (!iso) return null;
  const d = new Date(iso);
  return Number.isNaN(d.getTime()) ? null : d;
}

/** 24 Nov 2026 */
export function fmtDate(iso: string | null | undefined): string {
  const d = parse(iso);
  if (!d) return "—";
  return `${d.getDate()} ${MONTHS[d.getMonth()]} ${d.getFullYear()}`;
}

/** 24 Nov */
export function fmtDayMonth(iso: string | null | undefined): string {
  const d = parse(iso);
  if (!d) return "—";
  return `${d.getDate()} ${MONTHS[d.getMonth()]}`;
}

/** Tue 24 Nov 2026, 14:05 */
export function fmtLongDateTime(iso: string | null | undefined): string {
  const d = parse(iso);
  if (!d) return "—";
  return `${WEEKDAYS[d.getDay()]} ${fmtDate(iso)}, ${fmtTime(iso)}`;
}

/** 24 Nov 2026, 14:05 */
export function fmtDateTime(iso: string | null | undefined): string {
  const d = parse(iso);
  if (!d) return "—";
  return `${fmtDate(iso)}, ${fmtTime(iso)}`;
}

/** 14:05 (24-hour) */
export function fmtTime(iso: string | null | undefined): string {
  const d = parse(iso);
  if (!d) return "—";
  return `${pad2(d.getHours())}:${pad2(d.getMinutes())}`;
}

/** Short name of the viewer's time zone: "PKT" in Pakistan, otherwise what the browser reports. */
export function tzLabel(): string {
  try {
    const tz = Intl.DateTimeFormat().resolvedOptions().timeZone;
    if (tz === "Asia/Karachi") return "PKT";
    const part = new Intl.DateTimeFormat("en-GB", { timeZoneName: "short" })
      .formatToParts(new Date())
      .find((p) => p.type === "timeZoneName");
    return part?.value ?? "";
  } catch {
    return "";
  }
}

/**
 * 09:00–10:00. An end at midnight reads "24:00" (same evening, not the next morning);
 * an end on a later day carries that date: "22:00–26 Nov, 02:00".
 */
export function fmtTimeRange(start: string, end: string): string {
  const s = parse(start);
  const e = parse(end);
  if (!s || !e) return "—";
  const sameDay = s.toDateString() === e.toDateString();
  const midnightNext =
    e.getHours() === 0 && e.getMinutes() === 0 && new Date(e.getTime() - 60_000).toDateString() === s.toDateString();
  if (sameDay) return `${fmtTime(start)}–${fmtTime(end)}`;
  if (midnightNext) return `${fmtTime(start)}–24:00`;
  return `${fmtTime(start)}–${fmtDayMonth(end)}, ${fmtTime(end)}`;
}

/** 28 Nov 2026, 09:00–10:00 PKT */
export function fmtWindow(start: string, end: string): string {
  const tz = tzLabel();
  return `${fmtDate(start)}, ${fmtTimeRange(start, end)}${tz ? ` ${tz}` : ""}`;
}

/** 28 Nov 2026, 09:00–10:00 PKT, 60 minutes, 40 marks */
export function fmtExamLine(
  start: string,
  end: string,
  durationMin: number,
  totalMarks: number,
): string {
  return `${fmtWindow(start, end)}, ${durationMin} minutes, ${totalMarks} marks`;
}

/** ISO → value for <input type="datetime-local"> in local time. */
export function toLocalInput(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(
    d.getHours(),
  )}:${pad(d.getMinutes())}`;
}

export function pct(n: number | null | undefined, digits = 0): string {
  if (n === null || n === undefined || Number.isNaN(n)) return "—";
  return `${n.toFixed(digits)}%`;
}

export function round(n: number, digits = 1): string {
  return Number(n.toFixed(digits)).toString();
}

/** Seconds → 00:42:18 */
export function mmss(totalSeconds: number): string {
  const s = Math.max(0, Math.floor(totalSeconds));
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const sec = s % 60;
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${pad(h)}:${pad(m)}:${pad(sec)}`;
}

/** 134 → 2m 14s */
export function gapLabel(totalSeconds: number): string {
  const s = Math.max(0, Math.floor(totalSeconds));
  const m = Math.floor(s / 60);
  const sec = s % 60;
  if (m === 0) return `${sec}s`;
  return `${m}m ${sec}s`;
}

/** 23:18:42 */
export function countdownLabel(msRemaining: number): string {
  const s = Math.max(0, Math.floor(msRemaining / 1000));
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const sec = s % 60;
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${pad(h)}:${pad(m)}:${pad(sec)}`;
}

export function initials(name: string): string {
  return name
    .replace(/^(Dr|Mr|Ms|Mrs)\.?\s+/i, "")
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() ?? "")
    .join("");
}

export function plural(n: number, one: string, many = `${one}s`): string {
  return `${n} ${n === 1 ? one : many}`;
}

export function greeting(): string {
  const h = new Date().getHours();
  if (h < 12) return "Good morning";
  if (h < 17) return "Good afternoon";
  return "Good evening";
}
