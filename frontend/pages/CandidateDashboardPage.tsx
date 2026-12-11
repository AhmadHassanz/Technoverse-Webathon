"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { ArrowRight, ArrowUpRight, CalendarClock, CircleCheck, CircleSlash, Clock3, ClipboardList, FileCheck2, Hourglass, Radio, Trophy } from "lucide-react";
import { PageHeader } from "@/frontend/components/shell/PageHeader";
import { Card, EmptyState, ErrorState, KpiCard, PageSkeleton, StatusBadge } from "@/frontend/components/ui";
import { useAuth } from "@/frontend/lib/auth";
import { errorMessage } from "@/frontend/lib/api-client";
import { countdownLabel, fmtDate, fmtDateTime, fmtTime, fmtTimeRange, greeting } from "@/frontend/lib/format";
import { Button } from "@/frontend/components/ui/button";
import { useApi } from "@/frontend/lib/useApi";
import { useNow } from "@/frontend/lib/useNow";
import { cn } from "@/frontend/lib/utils";
import type { CandidateExam, MyExams } from "@/shared/types";

function SectionTitle({ id, title, count, children }: { id?: string; title: string; count?: number; children: React.ReactNode }) {
  return (
    <section id={id} className="mt-10 scroll-mt-24 first:mt-0" aria-labelledby={`${title}-h`}>
      <div className="mb-4 flex items-center gap-3">
        <h2 id={`${title}-h`} className="display text-[1.25rem] tracking-[-0.025em]">
          {title}
        </h2>
        {typeof count === "number" && (
          <span className="num rounded-full bg-sand px-2 py-0.5 text-[0.6875rem] text-mute">{count}</span>
        )}
      </div>
      {children}
    </section>
  );
}

/** Big dark card for an exam that is open right now. */
function LiveCard({ exam, now }: { exam: CandidateExam; now: number }) {
  const inProgress = exam.attempt?.status === "in_progress";
  const left = Date.parse(exam.endAt) - now;
  const sameDay = new Date(exam.endAt).toDateString() === new Date(now).toDateString();
  return (
    <article className="glow-iris relative overflow-hidden rounded-[22px] bg-night p-6 text-lime shadow-pop sm:p-8">
      <div className="bg-dots-night pointer-events-none absolute inset-0" aria-hidden />
      <div className="relative grid gap-6 lg:grid-cols-[1fr_auto] lg:items-end">
        <div className="min-w-0">
          <p className="inline-flex items-center gap-2 rounded-full bg-lime px-2.5 py-1 text-[0.8125rem] font-medium text-on-lime">
            {inProgress ? "In progress" : "Open now"}
          </p>
          <h3 className="display mt-4 text-[clamp(1.8rem,3.4vw,2.6rem)] leading-[1.05] text-lime">{exam.title}</h3>
          <div className="mt-5 flex flex-wrap gap-2 text-[0.8125rem]">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-lime/15 bg-lime/5 px-3 py-1.5">
              <Clock3 className="size-3.5 text-lime" /> {exam.durationMin} minutes
            </span>
            <span className="inline-flex items-center gap-1.5 rounded-full border border-lime/15 bg-lime/5 px-3 py-1.5">
              <FileCheck2 className="size-3.5 text-lime" /> {exam.totalMarks} marks
            </span>
            <span className="inline-flex items-center gap-1.5 rounded-full border border-lime/15 bg-lime/5 px-3 py-1.5">
              <Hourglass className="size-3.5 text-lime" /> Closes {fmtTime(exam.endAt)}
              {sameDay ? " today" : `, ${fmtDate(exam.endAt)}`}
            </span>
          </div>
        </div>
        <div className="flex flex-col gap-3 lg:items-end">
          <p className="text-[0.75rem] text-night-mute">
            Window closes in <span className="num text-[0.875rem] text-lime">{countdownLabel(left)}</span>
          </p>
          {inProgress ? (
            <Link
              href={`/attempt/${exam.attempt!.id}`}
              className="inline-flex h-12 items-center justify-center gap-2 rounded-full bg-lime px-7 text-[0.9375rem] font-semibold text-on-lime  transition-transform hover:-translate-y-0.5"
            >
              Continue exam <ArrowRight className="size-4" />
            </Link>
          ) : exam.canStart ? (
            <Link
              href={`/candidate/exams/${exam.examId}`}
              className="inline-flex h-12 items-center justify-center gap-2 rounded-full bg-lime px-7 text-[0.9375rem] font-semibold text-on-lime  transition-transform hover:-translate-y-0.5"
            >
              Read instructions & start <ArrowRight className="size-4" />
            </Link>
          ) : (
            <span className="text-sm text-night-mute">{exam.blockedReason}</span>
          )}
        </div>
      </div>
    </article>
  );
}

function UpcomingCard({ exam, now }: { exam: CandidateExam; now: number }) {
  return (
    <Card as="article" className="flex flex-col p-5 transition-shadow hover:shadow-pop">
      <div className="flex items-center justify-between gap-3">
        <span className="flex size-10 items-center justify-center rounded-[12px] bg-tint text-accent-ink">
          <CalendarClock className="size-5" />
        </span>
        <span className="num rounded-full bg-night px-2.5 py-1 text-[0.6875rem] text-lime" aria-label={`Opens in ${countdownLabel(Date.parse(exam.startAt) - now)}`}>
          in {countdownLabel(Date.parse(exam.startAt) - now)}
        </span>
      </div>
      <h3 className="mt-4 text-[1rem] font-semibold leading-snug text-ink">{exam.title}</h3>
      <p className="mt-1.5 text-[0.8125rem] text-mute">
        {fmtDate(exam.startAt)}, {fmtTimeRange(exam.startAt, exam.endAt)}
      </p>
      <div className="mt-auto flex items-center gap-3 border-t border-line-soft pt-4 text-[0.75rem] text-mute">
        <span>{exam.durationMin} min</span>
        <span className="size-1 rounded-full bg-line-strong" />
        <span>{exam.totalMarks} marks</span>
        <span className="ml-auto font-medium text-mute">Not open yet</span>
      </div>
    </Card>
  );
}

function CompletedRow({ exam }: { exam: CandidateExam }) {
  // An exam that closed without an attempt was MISSED: never show it with a success tick.
  const missed = !exam.attempt;
  const badge = exam.attempt?.status ?? "missed";
  const canView = exam.resultPublished && exam.attempt;
  const meta = exam.attempt?.submittedAt
    ? `Submitted ${fmtDateTime(exam.attempt.submittedAt)}`
    : `Closed ${fmtDate(exam.endAt)} without an attempt`;
  const Icon = canView ? Trophy : missed ? CircleSlash : Hourglass;
  const inner = (
    <>
      <span
        className={cn(
          "flex size-10 shrink-0 items-center justify-center rounded-[12px]",
          canView ? "bg-tint text-accent-ink" : "bg-sand text-mute",
        )}
        aria-hidden
      >
        <Icon className="size-5" strokeWidth={1.8} />
      </span>
      <div className="min-w-0 flex-1">
        <p className="truncate text-[0.9375rem] font-medium text-ink">{exam.title}</p>
        <p className="mt-0.5 truncate text-[0.75rem] text-mute">
          {meta}, {exam.totalMarks} marks
        </p>
      </div>
      <div className="hidden sm:block">
        <StatusBadge status={badge} />
      </div>
      {canView ? (
        <span className="inline-flex shrink-0 items-center gap-1 text-[0.8125rem] font-semibold text-accent-ink">
          Result <ArrowUpRight className="size-4" />
        </span>
      ) : missed ? null : (
        <span className="hidden shrink-0 text-[0.75rem] text-mute md:block">Result not out yet</span>
      )}
    </>
  );
  const cls = "flex items-center gap-4 px-4 py-3.5 sm:px-5";
  return canView ? (
    <Link href={`/candidate/results/${exam.examId}`} className={cn(cls, "transition-colors hover:bg-paper")}>
      {inner}
    </Link>
  ) : (
    <div className={cls}>{inner}</div>
  );
}

export default function CandidateDashboardPage() {
  const { me } = useAuth();
  const { data, error, loading, reload } = useApi<MyExams>("/api/me/exams");
  const now = useNow(1000);
  const [doneLimit, setDoneLimit] = useState(10); // completed list: 10 at first, then 10 more per click
  const first = me?.fullName.split(" ")[0] ?? "";
  // Arriving with #results in the address (the sidebar "Results" link): scroll there once the list has rendered.
  useEffect(() => {
    if (data && window.location.hash === "#results") document.getElementById("results")?.scrollIntoView({ block: "start" });
  }, [data]);
  const published = data?.completed.filter((e) => e.resultPublished && e.attempt).length ?? 0;
  const nextUp = data?.upcoming.slice().sort((a, b) => Date.parse(a.startAt) - Date.parse(b.startAt))[0];
  const taken = data?.completed.filter((e) => e.attempt).length ?? 0;
  const missedCount = (data?.completed.length ?? 0) - taken;
  const nothingAhead = data ? data.available.length === 0 && data.upcoming.length === 0 : false;

  return (
    <>
      <PageHeader
        eyebrow="My examinations"
        title={`${greeting()}, ${first}.`}
        description="Everything you are enrolled in, in one calm place. Times are in your local time."
      />
      {loading && !data ? (
        <PageSkeleton />
      ) : error && !data ? (
        <ErrorState onRetry={reload} description={errorMessage(error)} />
      ) : data ? (
        <div className="animate-rise">
          <div className="mb-10 grid grid-cols-2 gap-3 sm:gap-5 xl:grid-cols-4">
            <KpiCard
              label="Open now"
              value={data.available.length}
              icon={<Radio />}
              tone={data.available.length ? "night" : "neutral"}
              note={data.available.length ? "Ready to start" : "Nothing open"}
            />
            <KpiCard
              label="Upcoming"
              value={data.upcoming.length}
              icon={<CalendarClock />}
              tone="tint"
              note={nextUp ? `Next in ${countdownLabel(Date.parse(nextUp.startAt) - now)}` : "None scheduled"}
            />
            <KpiCard
              label="Taken"
              value={taken}
              icon={<CircleCheck />}
              tone="success"
              note={missedCount ? `${missedCount} missed` : data.completed.length ? "None missed" : "Nothing finished yet"}
            />
            <KpiCard
              label="Results ready"
              value={published}
              icon={<Trophy />}
              tone="sky"
              note={published ? "Open them below" : "Awaiting publication"}
            />
          </div>

          {nothingAhead ? (
            // Both empty: one quiet line instead of two big empty boxes that push the results off screen.
            <SectionTitle title="Coming up">
              <EmptyState
                compact
                icon={<ClipboardList strokeWidth={1.8} />}
                title="Nothing open or scheduled."
                description="New exams appear here as soon as your examiner publishes them."
              />
            </SectionTitle>
          ) : (
            <>
              <SectionTitle title="Available now" count={data.available.length}>
                {data.available.length ? (
                  <div className="space-y-4">
                    {data.available.map((e) => (
                      <LiveCard key={e.examId} exam={e} now={now} />
                    ))}
                  </div>
                ) : (
                  <EmptyState
                    compact
                    icon={<ClipboardList strokeWidth={1.8} />}
                    title="Nothing open right now."
                    description="When an exam you are enrolled in opens, it appears here."
                  />
                )}
              </SectionTitle>

              <SectionTitle title="Upcoming" count={data.upcoming.length}>
                {data.upcoming.length ? (
                  <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
                    {data.upcoming.map((e) => (
                      <UpcomingCard key={e.examId} exam={e} now={now} />
                    ))}
                  </div>
                ) : (
                  <EmptyState
                    compact
                    icon={<CalendarClock strokeWidth={1.8} />}
                    title="No upcoming exams."
                    description="Scheduled exams show here with a live countdown."
                  />
                )}
              </SectionTitle>
            </>
          )}

          <SectionTitle id="results" title="Completed & results" count={data.completed.length}>
            {data.completed.length ? (
              <>
              <Card className="divide-y divide-line-soft overflow-hidden">
                {data.completed.slice(0, doneLimit).map((e) => (
                  <CompletedRow key={e.examId} exam={e} />
                ))}
              </Card>
              {data.completed.length > doneLimit && (
                <div className="mt-5 flex flex-col items-center gap-2">
                  <p className="text-[0.8125rem] text-mute">
                    Showing {doneLimit} of {data.completed.length}
                  </p>
                  <Button variant="secondary" onClick={() => setDoneLimit((n) => n + 10)}>
                    Show more
                  </Button>
                </div>
              )}
              </>
            ) : (
              <EmptyState
                icon={<CircleCheck className="size-5" strokeWidth={1.8} />}
                title="No completed exams yet"
                description="Finished exams and published results appear here."
              />
            )}
          </SectionTitle>

        </div>
      ) : null}
    </>
  );
}
