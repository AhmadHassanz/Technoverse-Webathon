// The themes a user can pick. `swatch` = [page background, card, main accent] shown in the picker.
// The real colours live in app/globals.css ([data-theme="..."]); these are only previews.
import type { Preferences } from "@/shared/types";

export type ThemeName = Preferences["theme"];

export const THEME_OPTIONS: { value: ThemeName; label: string; note: string; swatch: [string, string, string] }[] = [
  { value: "light", label: "Light", note: "Warm paper, Klein blue", swatch: ["#f8f7f4", "#fffffe", "#1f3fd1"] },
  { value: "dark", label: "Dark", note: "Charcoal, easy at night", swatch: ["#171615", "#1f1e1c", "#3d5cff"] },
  { value: "contrast", label: "High contrast", note: "Black and white, thick borders", swatch: ["#060606", "#060606", "#9fb1ff"] },
];

export function themeLabel(value: ThemeName | undefined): string {
  return THEME_OPTIONS.find((t) => t.value === value)?.label ?? "Light";
}
