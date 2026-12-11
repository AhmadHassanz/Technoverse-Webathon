"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import {
  ArrowRight,
  BellRing,
  CalendarDays,
  CheckCircle2,
  ClipboardList,
  FilePen,
  LayoutGrid,
  Library,
  List,
  Plus,
  Radio,
  Search,
  Send,
  Sparkles,
  Users,
} from "lucide-react";
import { PageHeader } from "@/frontend/components/shell/PageHeader";
import {
  Card,
  CardHeader,
  EmptyState,
  ErrorState,
  KpiCard,
  PageSkeleton,
  SegmentedControl,
  StatusBadge,
  Table,
  Tabs,
  Td,
  Th,
  THead,
  Tr,
} from "@/frontend/components/ui";
import { Button, buttonStyles } from "@/frontend/components/ui/button";
import { useAuth } from "@/frontend/lib/auth";
import { errorMessage } from "@/frontend/lib/api-client";
import { countdownLabel, fmtDate, fmtDayMonth, fmtTimeRange, greeting, plural } from "@/frontend/lib/format";
import { useApi } from "@/frontend/lib/useApi";
import { useNow } from "@/frontend/lib/useNow";
import { cn } from "@/frontend/lib/utils";
import type { Exam, ExamState } from "@/shared/types";

const PAGE_SIZE = 12;
const VIEW_KEY = "examcore:exam-view";

const STATE_STYLE: Record<ExamState, { icon: typeof Radio; tile: string; bar: string; label: string }> = {
  draft: { icon: FilePen, tile: "bg-sand text-mute", bar: "bg-line-strong", label: "Draft" },
  published: { icon: Send, tile: "bg-lavender text-lavender-ink", bar: "bg-accent-ink", label: "Published" },
  ongoing: { icon: Radio, tile: "bg-night text-lime", bar: "bg-ink", label: "Live" },
  completed: { icon: CheckCircle2, tile: "bg-sand text-ink", bar: "bg-mute", label: "Completed" },
};
const STATE_ORDER: ExamState[] = ["ongoing", "published", "draft", "completed"];

/** Where each exam leads, depending on its state. */
function cardAction(exam: Exam): { label: string; tab: string } {
  if (exam.state === "draft") return { label: "Continue editing", tab: "details" };
  if (exam.state === "ongoing") return { label: "Monitor", tab: "monitor" };
  if (exam.state === "completed") {
    if (exam.resultsPublishedAt) return { label: "View results", tab: "results" };
    // Nothing was handed in: there is nothing to grade, so don't promise grading work.
    if (exam.attemptCount === 0) return { label: "Open", tab: "results" };
    return { label: "Grade & publish", tab: "grading" };
  }
  return { label: "Manage", tab: "details" };
}

function cardLine(exam: Exam): string {
  if (exam.state === "draft") return `${plural(exam.enrolledCount, "candidate")} enrolled, ${plural(exam.questionCount, "question")}`;
  if (exam.state === "completed") {
    if (exam.attemptCount === 0) return `Ended with no submissions, ${exam.enrolledCount} enrolled`;
    return `${plural(exam.attemptCount, "submission")}, ${exam.resultsPublishedAt ? "results published" : "results not published"}`;
  }
  if (exam.state === "ongoing") return `${exam.enrolledCount} enrolled, ${exam.attemptCount} started`;
  return `${exam.enrolledCount} enrolled, ${plural(exam.questionCount, "question")}`;
}

const examHref = (exam: Exam, tab = cardAction(exam).tab) => `/examiner/exams/${exam.id}?tab=${tab}`;

type Attention = { exam: Exam; title: string; detail: string; cta: string; tab: string; tone: "night" | "warning" | "tint" | "neutral" };

/** The short to-do list at the top: what needs the examiner now, most urgent first. */
function attentionItems(exams: Exam[], now: number): Attention[] {
  const out: Attention[] = [];
  for (const e of exams) {
    if (e.state === "ongoing") {
      out.push({
        exam: e,
        title: "Live now",
        detail: `${e.attemptCount} of ${e.enrolledCount} candidates have started`,
        cta: "Monitor",
        tab: "monitor",
        tone: "night",
      });
    } else if (e.state === "completed" && !e.resultsPublishedAt && e.attemptCount > 0) {
      out.push({
        exam: e,
        title: "Results not published",
        detail: `${plural(e.attemptCount, "submission")} waiting for grading or publication`,
        cta: "Grade & publish",
        tab: "grading",
        tone: "warning",
      });
    } else if (e.state === "published" && e.enrolledCount === 0 && Date.parse(e.startAt) - now < 3 * 86_400_000) {
      out.push({
        exam: e,
        title: "Opens soon, nobody enrolled",
        detail: `Opens ${fmtDate(e.startAt)}. Add candidates before it starts`,
        cta: "Add candidates",
        tab: "candidates",
        tone: "warning",
      });
    } else if (e.state === "draft") {
      const missing = [e.questionCount === 0 && "questions", e.enrolledCount === 0 && "candidates"].filter(Boolean);
      out.push({
        exam: e,
        title: missing.length ? `Draft needs ${missing.join(" and ")}` : "Draft ready to publish",
        detail: cardLine(e),
        cta: missing.length ? "Continue setup" : "Review & publish",
        tab: missing.length ? (e.questionCount === 0 ? "questions" : "candidates") : "details",
        tone: missing.length ? "neutral" : "tint",
      });
    }
  }
  const rank = { night: 0, warning: 1, tint: 2, neutral: 3 };
  return out.sort((a, b) => rank[a.tone] - rank[b.tone]);
}

const toneDot: Record<Attention["tone"], string> = {
  night: "bg-night text-lime",
  warning: "bg-lavender text-lavender-ink",
  tint: "bg-lavender text-lavender-ink",
  neutral: "bg-sand text-mute",
};

function AttentionCard({ items }: { items: Attention[] }) {
  return (
    <Card className="flex flex-col p-5 sm:p-6 lg:col-span-2">
      <CardHeader
        title="Needs your attention"
        description="Live exams, results to publish and drafts to finish, most urgent first."
        action={
          items.length > 0 && (
            <span className="num rounded-full bg-sand px-2.5 py-1 text-[0.75rem] text-mute">{plural(items.length, "item")}</span>
          )
        }
      />
      {items.length === 0 ? (
        <div className="mt-5 flex flex-1 flex-col items-center justify-center rounded-[14px] border border-dashed border-line-strong px-6 py-10 text-center">
          <Sparkles className="size-5 text-accent-ink" strokeWidth={1.6} />
          <p className="mt-3 text-[0.9375rem] font-medium text-ink">All clear</p>
          <p className="mt-1 text-sm text-mute">Nothing is waiting on you right now.</p>
        </div>
      ) : (
        <ul className="mt-5 divide-y divide-line-soft overflow-hidden rounded-[14px] border border-line">
          {items.slice(0, 5).map((it) => (
            <li key={`${it.exam.id}-${it.tab}`}>
              <Link
                href={examHref(it.exam, it.tab)}
                className="group flex items-center gap-4 px-4 py-3.5 transition-colors hover:bg-paper"
              >
                <span className={cn("flex size-9 shrink-0 items-center justify-center rounded-[10px]", toneDot[it.tone])}>
                  {(() => {
                    const Icon = STATE_STYLE[it.exam.state].icon;
                    return <Icon className="size-4" />;
                  })()}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-[0.9375rem] font-medium text-ink">{it.exam.title}</span>
                  <span className="mt-0.5 block truncate text-[0.8125rem] text-mute">
                    <span className="font-medium text-ink/75">{it.title}.</span> {it.detail}
                  </span>
                </span>
                <span className="hidden shrink-0 items-center gap-1 text-[0.8125rem] font-semibold text-ink sm:inline-flex">
                  {it.cta}
                  <ArrowRight className="size-3.5 transition-transform group-hover:translate-x-0.5" />
                </span>
                <ArrowRight className="size-4 shrink-0 text-mute sm:hidden" />
              </Link>
            </li>
          ))}
        </ul>
      )}
      {items.length > 5 && <p className="mt-3 text-[0.8125rem] text-mute">And {items.length - 5} more in the list below.</p>}
    </Card>
  );
}

function StatusMixCard({ exams, now }: { exams: Exam[]; now: number }) {
  const counts = STATE_ORDER.map((s) => ({ state: s, n: exams.filter((e) => e.state === s).length }));
  const total = exams.length || 1;
  const upcoming = exams
    .filter((e) => e.state === "published" && Date.parse(e.startAt) > now)
    .sort((a, b) => Date.parse(a.startAt) - Date.parse(b.startAt))
    .slice(0, 3);

  return (
    <Card className="flex flex-col p-5 sm:p-6">
      <CardHeader title="Status mix" description={`${plural(exams.length, "examination")} in total`} />
      <div className="mt-5 flex h-2.5 w-full gap-0.5 overflow-hidden rounded-full bg-sand" aria-hidden>
        {counts
          .filter((c) => c.n > 0)
          .map((c) => (
            <span key={c.state} className={cn("h-full", STATE_STYLE[c.state].bar)} style={{ width: `${(c.n / total) * 100}%` }} />
          ))}
      </div>
      <ul className="mt-4 grid grid-cols-2 gap-x-4 gap-y-2.5">
        {counts.map((c) => (
          <li key={c.state} className="flex items-center gap-2 text-[0.8125rem]">
            <span className={cn("size-2.5 rounded-[3px]", STATE_STYLE[c.state].bar)} aria-hidden />
            <span className="text-mute">{STATE_STYLE[c.state].label}</span>
            <span className="num ml-auto text-ink">{c.n}</span>
          </li>
        ))}
      </ul>

      <div className="mt-6 border-t border-line-soft pt-5">
        <p className="meta-label">Coming up</p>
        {upcoming.length === 0 ? (
          <p className="mt-2 text-sm text-mute">No published exams are scheduled.</p>
        ) : (
          <ul className="mt-3 space-y-3">
            {upcoming.map((e) => (
              <li key={e.id}>
                <Link href={examHref(e)} className="group flex items-center gap-3">
                  <span className="flex w-11 shrink-0 flex-col items-center rounded-[10px] border border-line bg-paper py-1 leading-none">
                    <span className="text-[0.6875rem] font-medium text-mute">{fmtDayMonth(e.startAt).split(" ")[1]}</span>
                    <span className="num mt-0.5 text-[1rem] text-ink">{new Date(e.startAt).getDate()}</span>
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-[0.875rem] font-medium text-ink group-hover:underline">{e.title}</span>
                    <span className="block text-[0.75rem] text-mute">in {countdownLabel(Date.parse(e.startAt) - now)}</span>
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </div>
    </Card>
  );
}

function ExamCard({ exam }: { exam: Exam }) {
  const action = cardAction(exam);
  return (
    <Link
      href={examHref(exam)}
      className="group relative flex flex-col overflow-hidden rounded-[18px] border border-line bg-surface p-5 shadow-card transition-[background-color,border-color,box-shadow,transform] duration-200 hover:-translate-y-0.5 hover:border-line-strong hover:shadow-pop"
    >
      <div className="flex items-start justify-between gap-3">
        <h3 className="min-w-0 text-[1rem] font-semibold leading-snug text-ink">{exam.title}</h3>
        <StatusBadge status={exam.state} className="mt-0.5 shrink-0" />
      </div>
      <p className="mt-1.5 flex items-center gap-1.5 text-[0.8125rem] text-mute">
        <CalendarDays className="size-3.5 shrink-0" />
        {fmtDate(exam.startAt)}, {fmtTimeRange(exam.startAt, exam.endAt)}, {exam.durationMin} min
      </p>
      {exam.state === "ongoing" && exam.enrolledCount > 0 && (
        <div className="mt-4">
          <div className="flex justify-between text-[0.75rem] text-mute">
            <span>Started</span>
            <span className="num">
              {exam.attemptCount}/{exam.enrolledCount}
            </span>
          </div>
          <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-sand">
            <div
              className="h-full origin-left rounded-full bg-ink"
              style={{ transform: `scaleX(${Math.min(1, exam.attemptCount / exam.enrolledCount)})` }}
            />
          </div>
        </div>
      )}
      <div className="min-h-4 flex-1" aria-hidden />
      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-line-soft pt-3.5">
        <p className="text-[0.75rem] text-mute">{cardLine(exam)}</p>
        <span className="inline-flex items-center gap-1 text-[0.8125rem] font-semibold text-ink">
          {action.label}
          <ArrowRight className="size-3.5 transition-transform group-hover:translate-x-0.5" />
        </span>
      </div>
    </Link>
  );
}

function ExamTable({ exams }: { exams: Exam[] }) {
  return (
    <Table>
      <THead>
        <tr>
          <Th>Examination</Th>
          <Th>Status</Th>
          <Th>Schedule</Th>
          <Th className="text-right">Questions</Th>
          <Th className="text-right">Enrolled</Th>
          <Th className="text-right">Attempts</Th>
          <Th />
        </tr>
      </THead>
      <tbody>
        {exams.map((e) => {
          const action = cardAction(e);
          return (
            <Tr key={e.id}>
              <Td className="max-w-[18rem]">
                <Link href={examHref(e)} className="block truncate font-medium text-ink hover:underline">
                  {e.title}
                </Link>
              </Td>
              <Td>
                <StatusBadge status={e.state} />
              </Td>
              <Td className="whitespace-nowrap text-mute">
                {fmtDate(e.startAt)}, {fmtTimeRange(e.startAt, e.endAt)}
              </Td>
              <Td className="num text-right">{e.questionCount}</Td>
              <Td className="num text-right">{e.enrolledCount}</Td>
              <Td className="num text-right">{e.attemptCount}</Td>
              <Td className="text-right">
                <Link href={examHref(e)} className={buttonStyles({ variant: "ghost", size: "sm" })}>
                  {action.label}
                  <ArrowRight className="size-3.5" />
                </Link>
              </Td>
            </Tr>
          );
        })}
      </tbody>
    </Table>
  );
}

export default function ExaminerDashboardPage() {
  const { me } = useAuth();
  const { data, error, loading, reload } = useApi<Exam[]>("/api/exams");
  const now = useNow(30_000);
  const [filter, setFilter] = useState<ExamState | "all">("all");
  const [query, setQuery] = useState("");
  // null = the examiner never chose: then the table is used once there are more than 6 exams
  // (cards are friendlier for a few exams, the table scans faster for many).
  const [savedView, setSavedView] = useState<"grid" | "list" | null>(() => {
    try {
      const v = localStorage.getItem(VIEW_KEY);
      return v === "list" || v === "grid" ? v : null;
    } catch {
      return null;
    }
  });
  const [limit, setLimit] = useState(PAGE_SIZE); // show 12 at first, then 12 more per click

  const exams = useMemo(() => data ?? [], [data]);
  const q = query.trim().toLowerCase();
  const matching = exams.filter((e) => (filter === "all" || e.state === filter) && (!q || e.title.toLowerCase().includes(q)));
  const shown = matching.slice(0, limit);
  const count = (s: ExamState) => exams.filter((e) => e.state === s).length;

  const ongoing = exams.filter((e) => e.state === "ongoing");
  const enrolled = exams.reduce((n, e) => n + e.enrolledCount, 0);
  const attention = useMemo(() => attentionItems(exams, now), [exams, now]);
  const name = me?.fullName.split(" ").slice(0, 2).join(" ") ?? "";
  const view = savedView ?? (exams.length > 6 ? "list" : "grid");
  const totalNote =
    STATE_ORDER.filter((s) => count(s) > 0)
      .map((s) => `${count(s)} ${STATE_STYLE[s].label.toLowerCase()}`)
      .join(", ") || "None yet";

  const changeView = (v: "grid" | "list") => {
    setSavedView(v);
    try {
      localStorage.setItem(VIEW_KEY, v);
    } catch {}
  };

  return (
    <>
      <PageHeader
        eyebrow="Examiner / overview"
        title={`${greeting()}, ${name}.`}
        description="Keep every examination on course. All times are shown in your local time."
        action={
          <>
            <Link href="/examiner/questions" className={buttonStyles({ variant: "secondary" })}>
              <Library className="size-4" />
              Question bank
            </Link>
            <Link href="/examiner/exams/new" className={buttonStyles()}>
              <Plus className="size-4" />
              New exam
            </Link>
          </>
        }
      />

      {loading && !data ? (
        <PageSkeleton />
      ) : error && !data ? (
        <ErrorState onRetry={reload} description={errorMessage(error)} />
      ) : (
        <div className="animate-rise">
          <div className="grid grid-cols-2 gap-3 sm:gap-5 xl:grid-cols-4">
            <KpiCard
              label="Total examinations"
              value={exams.length}
              icon={<ClipboardList />}
              note={totalNote}
            />
            <KpiCard
              label="Live now"
              value={ongoing.length}
              icon={<Radio />}
              tone={ongoing.length ? "night" : "neutral"}
              note={`${plural(ongoing.reduce((n, e) => n + e.attemptCount, 0), "candidate")} writing`}
            />
            <KpiCard label="Candidates enrolled" value={enrolled} icon={<Users />} tone="sky" note="Across your examinations" />
            <KpiCard
              label="Needs attention"
              value={attention.length}
              icon={<BellRing />}
              tone={attention.length ? "warning" : "success"}
              note={attention.length ? "See the list below" : "You are all caught up"}
            />
          </div>

          {exams.length > 0 && (
            <div className="mt-5 grid gap-5 lg:grid-cols-3">
              <AttentionCard items={attention} />
              <StatusMixCard exams={exams} now={now} />
            </div>
          )}

          <div className="mt-10 flex flex-wrap items-center gap-3">
            <div className="mr-auto flex items-center gap-3">
              <h2 className="display text-[1.25rem] tracking-[-0.025em]">Your examinations</h2>
              <span className="num rounded-full bg-sand px-2 py-0.5 text-[0.6875rem] text-mute">{matching.length}</span>
            </div>
            <div className="relative w-full sm:w-64">
              <Search className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-mute" />
              <label htmlFor="exam-search" className="sr-only">
                Search examinations
              </label>
              <input
                id="exam-search"
                type="search"
                value={query}
                onChange={(e) => {
                  setQuery(e.target.value);
                  setLimit(PAGE_SIZE);
                }}
                placeholder="Search by title"
                className="h-10 w-full rounded-full border border-line bg-surface pl-10 pr-4 text-[0.875rem] text-ink transition-[border-color,box-shadow] placeholder:text-mute hover:border-line-strong focus:border-ink/50 focus:shadow-[0_0_0_4px_var(--tint)] focus:outline-none"
              />
            </div>
            <SegmentedControl
              label="Layout"
              value={view}
              onChange={changeView}
              items={[
                { value: "grid", label: "Cards", icon: <LayoutGrid /> },
                { value: "list", label: "Table", icon: <List /> },
              ]}
            />
          </div>
          <Tabs
            className="mt-4 w-fit max-w-full"
            value={filter}
            onChange={(v) => {
              setFilter(v);
              setLimit(PAGE_SIZE);
            }}
            items={[
              { value: "all" as const, label: "All", count: exams.length },
              { value: "ongoing" as const, label: "Live", count: count("ongoing") },
              { value: "published" as const, label: "Published", count: count("published") },
              { value: "draft" as const, label: "Drafts", count: count("draft") },
              { value: "completed" as const, label: "Completed", count: count("completed") },
            ]}
          />

          {exams.length === 0 ? (
            <EmptyState
              className="mt-5"
              icon={<ClipboardList className="size-5" strokeWidth={1.6} />}
              title="No exams yet"
              description="Create your first examination, then add questions and candidates."
              action={
                <Link href="/examiner/exams/new" className={buttonStyles()}>
                  <Plus className="size-4" /> Create exam
                </Link>
              }
            />
          ) : shown.length === 0 ? (
            <EmptyState
              className="mt-5"
              icon={<Search className="size-5" strokeWidth={1.6} />}
              title="Nothing matches"
              description={q ? `No examinations match “${query.trim()}” with this status.` : "No examinations have this status."}
              action={
                <Button
                  variant="secondary"
                  onClick={() => {
                    setQuery("");
                    setFilter("all");
                  }}
                >
                  Clear filters
                </Button>
              }
            />
          ) : view === "list" ? (
            <div className="mt-5">
              <ExamTable exams={shown} />
            </div>
          ) : (
            <div className="mt-5 grid gap-4 md:grid-cols-2 2xl:grid-cols-3">
              {shown.map((exam) => (
                <ExamCard key={exam.id} exam={exam} />
              ))}
            </div>
          )}
          {matching.length > shown.length && (
            <div className="mt-6 flex flex-col items-center gap-2">
              <p className="text-[0.8125rem] text-mute">
                Showing {shown.length} of {matching.length}
              </p>
              <Button variant="secondary" onClick={() => setLimit((n) => n + PAGE_SIZE)}>
                Show more
              </Button>
            </div>
          )}
        </div>
      )}
    </>
  );
}
