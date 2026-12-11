// Small form helpers shared by every page.
import type { z } from "zod";

function isBlank(v: unknown): boolean {
  return v === undefined || v === null || (typeof v === "number" && Number.isNaN(v)) || (typeof v === "string" && v.trim() === "");
}

/**
 * Turn a zod error into { field: "first message" } so each input can show its own message.
 * Pass the submitted values too: an EMPTY number field then says "Enter total marks"
 * instead of the misleading "Total marks must be a number".
 */
export function zodFields(error: z.ZodError, input?: Record<string, unknown>): Record<string, string> {
  const out: Record<string, string> = {};
  for (const issue of error.issues) {
    const key = issue.path.length ? String(issue.path[0]) : "form";
    if (out[key]) continue;
    let message = issue.message;
    const m = /^(.+?) must be a number$/.exec(message);
    if (m && input && key in input && isBlank(input[key])) message = `Enter ${m[1].toLowerCase()}`;
    out[key] = message;
  }
  return out;
}

/** One clear sentence for every password rule, so the error never says less than the hint did. */
export const PASSWORD_RULE = "Use at least 8 characters, including a letter and a number.";
export function passwordError(message: string | undefined): string | undefined {
  if (!message) return message;
  return /^Password (must be at least|needs at least)/.test(message) ? PASSWORD_RULE : message;
}

/** "" -> NaN-safe number for controlled number inputs. */
export function num(value: string): number {
  return value.trim() === "" ? Number.NaN : Number(value);
}
