// One navigation list per role. The sidebar, the phone tab bar, the breadcrumbs
// and the command palette (Ctrl+K) all read from here, so they never disagree.
import {
  BookOpenCheck,
  ClipboardList,
  LayoutGrid,
  Library,
  PlusCircle,
  Trophy,
  Users,
  type LucideIcon,
} from "lucide-react";
import type { Role } from "@/shared/types";

export type NavItem = {
  href: string;
  label: string;
  short: string;
  icon: LucideIcon;
  match: (path: string) => boolean;
};

export type NavGroup = { label: string; items: NavItem[] };

const examinerOverview: NavItem = {
  href: "/examiner",
  label: "Overview",
  short: "Overview",
  icon: LayoutGrid,
  match: (p) => p === "/examiner" || (p.startsWith("/examiner/exams") && p !== "/examiner/exams/new"),
};
const questionBank: NavItem = {
  href: "/examiner/questions",
  label: "Question bank",
  short: "Bank",
  icon: Library,
  match: (p) => p.startsWith("/examiner/questions"),
};
const newExam: NavItem = {
  href: "/examiner/exams/new",
  label: "New examination",
  short: "New",
  icon: PlusCircle,
  match: (p) => p === "/examiner/exams/new",
};

export const navGroups: Record<Role, NavGroup[]> = {
  admin: [
    {
      label: "Administration",
      items: [{ href: "/admin", label: "Users", short: "Users", icon: Users, match: (p) => p === "/admin" }],
    },
    {
      label: "Examinations",
      items: [
        { ...examinerOverview, label: "Examinations", short: "Exams", icon: ClipboardList },
        questionBank,
        newExam,
      ],
    },
  ],
  examiner: [
    { label: "Workspace", items: [examinerOverview, questionBank] },
    { label: "Create", items: [newExam] },
  ],
  candidate: [
    {
      label: "Workspace",
      items: [
        {
          href: "/candidate",
          label: "My examinations",
          short: "Exams",
          icon: BookOpenCheck,
          match: (p) => p === "/candidate" || p.startsWith("/candidate/exams"),
        },
        {
          href: "/candidate#results",
          label: "Results",
          short: "Results",
          icon: Trophy,
          match: (p) => p.startsWith("/candidate/results"),
        },
      ],
    },
  ],
};

export function navItems(role: Role): NavItem[] {
  return navGroups[role].flatMap((g) => g.items);
}

export const roleLabel: Record<Role, string> = {
  admin: "Administrator",
  examiner: "Examiner",
  candidate: "Candidate",
};

/** Breadcrumb trail for a path: section first, then the page. `pageTitle` names a detail page (an exam). */
export function crumbsFor(role: Role, path: string, pageTitle?: string | null): { label: string; href?: string }[] {
  const home = navItems(role)[0];
  const trail: { label: string; href?: string }[] = [{ label: roleLabel[role], href: home.href }];
  if (path.startsWith("/examiner/exams/") && path !== "/examiner/exams/new") {
    trail.push({ label: role === "admin" ? "Examinations" : "Overview", href: "/examiner" });
    trail.push({ label: pageTitle || "Examination" });
    return trail;
  }
  if (path.startsWith("/candidate/exams/")) {
    trail.push({ label: "My examinations", href: "/candidate" });
    trail.push({ label: pageTitle || "Instructions" });
    return trail;
  }
  if (path.startsWith("/candidate/results/")) {
    trail.push({ label: "Results", href: "/candidate#results" });
    trail.push({ label: pageTitle || "Result" });
    return trail;
  }
  const item = navItems(role).find((i) => i.match(path));
  if (item) trail.push({ label: item.label });
  return trail;
}

export function initials(name?: string) {
  if (!name) return "··";
  const parts = name.replace(/^(dr|mr|ms|mrs|prof)\.?\s+/i, "").trim().split(/\s+/);
  return ((parts[0]?.[0] ?? "") + (parts[1]?.[0] ?? "")).toUpperCase();
}
