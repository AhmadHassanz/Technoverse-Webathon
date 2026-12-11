"use client";

// Landing page — Design System 03 "Quiet Signal".
// A charcoal stage with a light serif headline, the real exam workspace straddling the stage
// and the paper below, a facts strip, how it works, a tabbed platform tour, roles, FAQ and a
// closing stage. Every number on this page is a real product rule, not a marketing claim.

import Image from "next/image";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import {
  Activity,
  ArrowRight,
  BookOpenCheck,
  Check,
  FileCheck2,
  Library,
  Menu,
  Plus,
  QrCode,
  ShieldUser,
  Timer,
  UserCog,
  X,
} from "lucide-react";
import { roleHome, useAuth } from "@/frontend/lib/auth";
import { Logo } from "@/frontend/components/shell/AppShell";
import { cn } from "@/frontend/lib/utils";
import { CountUp, PixelField, Reveal, TiltIn, WordReveal } from "@/frontend/components/motion";
import { useCinematicScroll } from "@/frontend/lib/cinematic";

const NAV = [
  { label: "How it works", href: "#how" },
  { label: "Platform", href: "#platform" },
  { label: "Roles", href: "#roles" },
  { label: "FAQ", href: "#faq" },
];

const FACTS = [
  { value: "45 s", label: "Until a dropped connection shows on the live monitor" },
  { value: "10 min", label: "Most outage time an examiner can give back, never more" },
  { value: "5 s", label: "Grace after time is up, so a last click still counts" },
  { value: "3", label: "Question types: single answer, multiple answer, written" },
];

const STEPS = [
  { icon: Library, title: "Prepare", text: "A question bank by topic and difficulty, and a blueprint that makes every random paper equally hard." },
  { icon: Timer, title: "Take", text: "One server clock, autosave on every change and an offline outbox when the Wi-Fi drops." },
  { icon: Activity, title: "Review", text: "A live monitor, integrity indicators with context, fair time compensation and grading." },
  { icon: FileCheck2, title: "Verify", text: "Results with feedback, and a report with a QR code anyone can check." },
];

const TOUR = [
  {
    key: "resilience",
    label: "Resilience",
    title: "Bad Wi-Fi does not end an exam",
    text: "Answers wait in an outbox on the device and sync the moment the network returns. The timer is the server's, so a refresh changes nothing.",
  },
  {
    key: "fairness",
    label: "Fairness",
    title: "Every random paper, equally hard",
    text: "Examiners set a difficulty blueprint. Each candidate gets different questions drawn to the same mix, and analytics show the spread after publishing.",
  },
  {
    key: "integrity",
    label: "Integrity",
    title: "Signals for review, never verdicts",
    text: "A hidden tab or a connection gap is logged with its context for the examiner. Indicators never change a score on their own.",
  },
  {
    key: "verification",
    label: "Verification",
    title: "Proof without oversharing",
    text: "Every published report carries a code and a QR. The verify page shows the exam, initials, score and date, and nothing more.",
  },
] as const;

type TourKey = (typeof TOUR)[number]["key"];

const ROLES = [
  { icon: UserCog, role: "Examiner", points: ["Question bank with CSV import", "Difficulty blueprints", "Live monitor, grading and analytics"] },
  { icon: BookOpenCheck, role: "Candidate", points: ["One calm dashboard", "A focused, offline-aware workspace", "Feedback and verified reports"] },
  { icon: ShieldUser, role: "Administrator", points: ["Create and import accounts", "Assign institutional roles", "Turn access on or off"] },
];

const FAQS = [
  { q: "Can candidates keep working offline?", a: "Yes. Answers are stored on the device during a connection gap and synced on reconnection. The server timer keeps running, and examiners can approve fair compensation for the outage." },
  { q: "How are randomised papers kept fair?", a: "Examiners set a difficulty blueprint, for example 4 easy, 3 medium and 2 hard. Every paper is drawn to the same blueprint, and analytics show the difficulty spread after publishing." },
  { q: "Are integrity indicators proof of misconduct?", a: "No. Indicators such as a hidden tab or a connection gap are a starting point for review, not a verdict. They never change a score on their own." },
  { q: "How does report verification work?", a: "Each published report has a unique code and QR. Anyone can open the verify page to confirm the exam, initials, score and date, without seeing personal details." },
];

const WRAP = "mx-auto w-full max-w-[1200px] px-5 sm:px-8";

/* Lenis smooth scroll (teammate's cinematic scroll, frontend/lib/cinematic.ts) */
const LENIS_CSS = `
html.lenis, html.lenis body { height: auto; }
.lenis:not(.lenis-autoToggle).lenis-stopped { overflow: clip; }
.lenis.lenis-smooth iframe { pointer-events: none; }
`;


/* ------------------------------------------------------------------ */

function Pill({ href, children, tone = "light", className }: { href: string; children: React.ReactNode; tone?: "light" | "ghost"; className?: string }) {
  const styles = {
    light: "bg-lime text-on-lime hover:bg-lime/90",
    ghost: "border border-night-line text-lime hover:border-night-mute hover:bg-lime/[0.06]",
  };
  const cls = cn(
    "group inline-flex h-12 items-center justify-center gap-2 rounded-full px-7 text-base font-medium transition-[background-color,border-color,transform] duration-200 ease-out active:scale-[0.98]",
    styles[tone],
    className,
  );
  return href.startsWith("#") ? (
    <a href={href} className={cls}>{children}</a>
  ) : (
    <Link href={href} className={cls}>{children}</Link>
  );
}

/* ---------- the tour's visuals: product pieces built in markup ---------- */

function ResilienceVisual() {
  const rows = [
    { t: "10:02", text: "Answer to question 4 saved", tone: "text-lime" },
    { t: "10:03", text: "Connection lost, answers kept on this device", tone: "text-warning-soft" },
    { t: "10:05", text: "Question 5 answered offline", tone: "text-night-mute" },
    { t: "10:06", text: "Back online, outbox synced", tone: "text-lime" },
  ];
  return (
    <ol className="divide-y divide-night-line">
      {rows.map((r) => (
        <li key={r.t} className="flex items-baseline gap-4 py-3.5">
          <span className="num w-12 shrink-0 text-[0.8125rem] text-night-mute">{r.t}</span>
          <span className={cn("text-[0.9375rem]", r.tone)}>{r.text}</span>
        </li>
      ))}
    </ol>
  );
}

function FairnessVisual() {
  const papers = ["Paper A", "Paper B", "Paper C"];
  const mix = [
    { label: "Easy", n: 4, cls: "bg-sky" },
    { label: "Medium", n: 3, cls: "bg-warning-soft" },
    { label: "Hard", n: 2, cls: "bg-lavender" },
  ];
  return (
    <div>
      <div className="space-y-3">
        {papers.map((p) => (
          <div key={p} className="flex items-center gap-4">
            <span className="w-16 shrink-0 text-[0.875rem] text-night-mute">{p}</span>
            <div className="flex flex-1 gap-1">
              {mix.flatMap((m) =>
                Array.from({ length: m.n }).map((_, i) => <span key={`${m.label}${i}`} className={cn("h-9 flex-1 rounded-[6px]", m.cls)} />),
              )}
            </div>
          </div>
        ))}
      </div>
      <div className="mt-5 flex flex-wrap gap-4 text-[0.8125rem] text-night-mute">
        {mix.map((m) => (
          <span key={m.label} className="inline-flex items-center gap-2">
            <span className={cn("size-3 rounded-[3px]", m.cls)} /> {m.label}, {m.n} on every paper
          </span>
        ))}
      </div>
    </div>
  );
}

function IntegrityVisual() {
  const rows = [
    { name: "Ali Raza", state: "Online", note: "Question 7 of 9", tone: "bg-success-soft text-success" },
    { name: "Sara Khan", state: "Tab hidden", note: "Away for 12 s, logged for review", tone: "bg-warning-soft text-warning" },
    { name: "Hamza Ali", state: "Offline", note: "Answers held on the device", tone: "bg-lavender text-lavender-ink" },
  ];
  return (
    <ul className="divide-y divide-night-line">
      {rows.map((r) => (
        <li key={r.name} className="flex items-center justify-between gap-4 py-3.5">
          <div className="min-w-0">
            <p className="text-[0.9375rem] text-lime">{r.name}</p>
            <p className="truncate text-[0.8125rem] text-night-mute">{r.note}</p>
          </div>
          <span className={cn("shrink-0 rounded-full px-2.5 py-1 text-[0.75rem] font-medium", r.tone)}>{r.state}</span>
        </li>
      ))}
    </ul>
  );
}

function VerificationVisual() {
  return (
    <div className="flex flex-col gap-6 sm:flex-row sm:items-center">
      <span className="grid size-28 shrink-0 place-items-center rounded-[14px] bg-lime text-on-lime">
        <QrCode className="size-16" strokeWidth={1.3} />
      </span>
      <dl className="grid flex-1 grid-cols-[auto_minmax(0,1fr)] gap-x-6 gap-y-3 text-[0.9375rem]">
        <dt className="text-night-mute">Exam</dt>
        <dd className="text-lime">Database Systems, Midterm</dd>
        <dt className="text-night-mute">Candidate</dt>
        <dd className="text-lime">A. R.</dd>
        <dt className="text-night-mute">Outcome</dt>
        <dd className="text-lime">Passed</dd>
        <dt className="text-night-mute">Code</dt>
        <dd className="num text-lime">C97L57LLPJ</dd>
      </dl>
    </div>
  );
}

const VISUALS: Record<TourKey, () => React.ReactElement> = {
  resilience: ResilienceVisual,
  fairness: FairnessVisual,
  integrity: IntegrityVisual,
  verification: VerificationVisual,
};

/* ------------------------------------------------------------------ */

export default function HomePage() {
  const { me, loading } = useAuth();
  const router = useRouter();
  const [menu, setMenu] = useState(false);
  const [open, setOpen] = useState(0);
  const [tab, setTab] = useState<TourKey>("resilience");
  const rootRef = useRef<HTMLDivElement>(null);
  useCinematicScroll(rootRef);

  useEffect(() => {
    if (!loading && me) router.replace(roleHome(me.role));
  }, [loading, me, router]);

  const active = TOUR.find((t) => t.key === tab) ?? TOUR[0];
  const Visual = VISUALS[active.key];

  return (
    <div ref={rootRef} className="min-h-screen bg-parchment text-ink">
      <style>{LENIS_CSS}</style>
      {/* ============ NAV ============ */}
      <header className="sticky top-0 z-50 bg-night text-lime">
        <div className={cn(WRAP, "flex h-16 items-center justify-between gap-6")}>
          <Logo />
          <nav className="hidden items-center gap-8 md:flex" aria-label="Landing">
            {NAV.map((item) => (
              <a key={item.href} href={item.href} className="text-[0.9375rem] text-night-mute transition-colors duration-200 hover:text-lime">
                {item.label}
              </a>
            ))}
          </nav>
          <div className="hidden items-center gap-5 md:flex">
            <Link href="/signup" className="text-[0.9375rem] text-night-mute transition-colors duration-200 hover:text-lime">
              Create account
            </Link>
            <Link href="/login" className="inline-flex h-9 items-center rounded-full bg-lime px-4 text-[0.9375rem] text-on-lime transition-colors duration-200 hover:bg-lime/85">
              Log in
            </Link>
          </div>
          <button
            type="button"
            className="flex size-10 items-center justify-center rounded-full border border-night-line text-lime md:hidden"
            onClick={() => setMenu((v) => !v)}
            aria-label={menu ? "Close menu" : "Open menu"}
            aria-expanded={menu}
          >
            {menu ? <X className="size-5" /> : <Menu className="size-5" />}
          </button>
        </div>
        {menu && (
          <div className="animate-rise border-t border-night-line md:hidden">
            <div className={cn(WRAP, "py-3")}>
              {NAV.map((item) => (
                <a key={item.href} href={item.href} onClick={() => setMenu(false)} className="block py-3 text-base text-night-mute hover:text-lime">
                  {item.label}
                </a>
              ))}
              <div className="mt-3 grid grid-cols-2 gap-2 pb-2">
                <Link href="/signup" className="flex h-11 items-center justify-center rounded-full border border-night-line text-[0.9375rem] text-lime">
                  Create account
                </Link>
                <Link href="/login" className="flex h-11 items-center justify-center rounded-full bg-lime text-[0.9375rem] text-on-lime">
                  Log in
                </Link>
              </div>
            </div>
          </div>
        )}
      </header>

      {/* ============ HERO (charcoal stage) ============ */}
      <section className="glow-iris relative overflow-hidden pb-[24vw] text-lime sm:pb-48 lg:pb-60">
        <PixelField fade="sides" />

        <div className={cn(WRAP, "relative pt-20 text-center sm:pt-24")}>
          <h1 className="display mx-auto max-w-[900px] text-balance text-[clamp(2.7rem,6.4vw,5rem)] leading-[1.02] text-lime">
            <WordReveal parts={["Exams that let ", { text: "knowledge", className: "text-gradient" }, " speak"]} delay={120} />
          </h1>
          <p className="animate-rise mx-auto mt-6 max-w-[520px] text-[1.125rem] leading-relaxed text-night-mute [animation-delay:520ms]">
            Secure online exams that survive bad Wi-Fi and grade every paper fairly.
          </p>
          <div className="animate-rise mt-9 flex flex-col items-center justify-center gap-3 sm:flex-row [animation-delay:640ms]">
            <Pill href="/login">
              Log in to ExamCore <ArrowRight className="nudge size-4" />
            </Pill>
            <Pill href="#how" tone="ghost">
              See how it works
            </Pill>
          </div>
        </div>
      </section>

      {/* ============ SIGNATURE: the real workspace, straddling stage and paper ============ */}
      <TiltIn className={cn(WRAP, "relative z-10 -mt-[20vw] sm:-mt-36 lg:-mt-48")}>
        <figure className="animate-rise overflow-hidden rounded-[18px] border border-line bg-surface p-1.5 shadow-pop [animation-delay:760ms] sm:rounded-[22px] sm:p-2">
          {/* On phones the full desktop screen would shrink to unreadable 9px text, so show a readable
              crop (timer, save status and the question) at twice the size instead. */}
          <div className="aspect-square overflow-hidden rounded-[13px] sm:aspect-auto sm:rounded-[16px]">
            <Image
              src="/landing/workspace-blue.png"
              alt="The ExamCore exam workspace: a question with four options, the server timer, the save status and the question navigator."
              width={1440}
              height={900}
              priority
              sizes="(max-width: 640px) 200vw, 1200px"
              className="h-auto w-[200%] max-w-none -translate-x-[24.5%] sm:w-full sm:translate-x-0"
            />
          </div>
        </figure>
      </TiltIn>

      {/* ============ FACTS ============ */}
      <section className={cn(WRAP, "pt-24 sm:pt-32")}>
        <div className="grid gap-1.5 rounded-[20px] border border-line bg-paper p-1.5 lg:grid-cols-[minmax(0,1.15fr)_repeat(4,minmax(0,1fr))]">
          <Reveal className="flex flex-col justify-end p-6 sm:p-7">
            <h2 className="display text-[2rem] leading-[1.08]">Built for exam day</h2>
          </Reveal>
          <div className="grid grid-cols-2 gap-1.5 lg:contents">
            {FACTS.map((f, i) => (
              <Reveal key={f.label} delay={i * 90} className="flex min-h-[170px] flex-col justify-between rounded-[14px] border border-line bg-surface p-5 sm:p-6">
                <p className="display whitespace-nowrap text-[2.1rem] leading-none sm:text-[2.6rem]">
                  <CountUp value={f.value} />
                </p>
                <p className="mt-6 text-[0.875rem] leading-snug text-mute">{f.label}</p>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* ============ HOW IT WORKS ============ */}
      {/* The heading holds still on wide screens while the four step cards pile up beside it. */}
      <section id="how" className={cn(WRAP, "scroll-mt-20 pt-28 sm:pt-36")}>
        <div className="grid gap-10 lg:grid-cols-[minmax(0,0.85fr)_minmax(0,1.15fr)] lg:gap-16">
          <div className="lg:sticky lg:top-28 lg:self-start">
            <h2 className="display display-lg max-w-[520px]">From question bank to verified report</h2>
            <p className="mt-6 max-w-[440px] text-[1.0625rem] leading-relaxed text-mute">
              One flow for the whole exam, with the hard parts handled for you: the clock, the network and fairness.
            </p>
          </div>
          <ol data-stack className="space-y-6">
            {STEPS.map(({ icon: Icon, title, text }, i) => (
              <li
                key={title}
                data-stack-card
                style={{ top: `calc(6rem + ${i * 1.25}rem)` }}
                className="sticky flex min-h-50 origin-top flex-col rounded-[22px] border border-line bg-surface p-7 shadow-pop sm:p-9"
              >
                <div data-stack-body className="flex flex-1 flex-col">
                  <div className="flex items-center justify-between">
                    <span className="num text-[0.8125rem] text-mute">0{i + 1} / 0{STEPS.length}</span>
                    <Icon className="size-5 text-mute" strokeWidth={1.6} />
                  </div>
                  <h3 className="display mt-auto pt-10 text-[2.2rem] leading-none">{title}</h3>
                  <p className="mt-3 max-w-[440px] text-[1rem] leading-relaxed text-mute">{text}</p>
                </div>
              </li>
            ))}
          </ol>
        </div>
      </section>

      {/* ============ PLATFORM TOUR (charcoal stage, tabs) ============ */}
      <section id="platform" className="glow-iris relative mt-28 scroll-mt-16 overflow-hidden py-20 text-lime sm:mt-36 sm:py-28">
        <PixelField fade="soft" intensity={0.6} cell={18} size={9} />
        <div className={cn(WRAP, "relative grid gap-12 lg:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)] lg:gap-16")}>
          <Reveal>
            <h2 className="display display-lg text-lime">What makes it hold up</h2>
            <div role="tablist" aria-label="Platform tour" className="scrollbar-none mt-10 flex gap-6 overflow-x-auto border-b border-night-line">
              {TOUR.map((t) => (
                <button
                  key={t.key}
                  type="button"
                  role="tab"
                  id={`tab-${t.key}`}
                  aria-selected={tab === t.key}
                  aria-controls="tour-panel"
                  onClick={() => setTab(t.key)}
                  className={cn(
                    "-mb-px shrink-0 border-b-2 pb-3 text-[0.9375rem] transition-colors duration-200",
                    tab === t.key ? "border-lime text-lime" : "border-transparent text-night-mute hover:text-lime",
                  )}
                >
                  {t.label}
                </button>
              ))}
            </div>
            <div key={active.key} className="animate-rise">
              <h3 className="display mt-8 text-[1.75rem] text-lime">{active.title}</h3>
              <p className="mt-3 max-w-[460px] text-[1.0625rem] leading-relaxed text-night-mute">{active.text}</p>
            </div>
          </Reveal>
          <div
            id="tour-panel"
            role="tabpanel"
            aria-labelledby={`tab-${active.key}`}
            className="self-center rounded-[20px] border border-night-line bg-night-2 p-6 sm:p-8"
          >
            <div key={active.key} className="animate-rise">
              <Visual />
            </div>
          </div>
        </div>
      </section>

      {/* ============ ROLES ============ */}
      <section id="roles" className={cn(WRAP, "scroll-mt-20 pt-28 sm:pt-36")}>
        <Reveal>
          <h2 className="display display-lg max-w-[560px]">One platform, three clear roles</h2>
        </Reveal>
        <div className="mt-12 grid gap-4 md:grid-cols-3">
          {ROLES.map(({ icon: Icon, role, points }, i) => (
            <Reveal as="article" key={role} delay={i * 110} className="flex flex-col rounded-[18px] border border-line bg-surface p-7">
              <Icon className="size-6 text-mute" strokeWidth={1.5} />
              <h3 className="display mt-8 text-[1.75rem]">{role}</h3>
              <ul className="mt-5 space-y-3 border-t border-line pt-5">
                {points.map((pt) => (
                  <li key={pt} className="flex items-start gap-3 text-[0.9375rem] text-mute">
                    <Check className="mt-1 size-4 shrink-0 text-accent-ink" strokeWidth={2} />
                    {pt}
                  </li>
                ))}
              </ul>
            </Reveal>
          ))}
        </div>
      </section>

      {/* ============ FAQ ============ */}
      <section id="faq" className={cn(WRAP, "scroll-mt-20 pt-28 sm:pt-36")}>
        <div className="grid gap-10 lg:grid-cols-[minmax(0,0.8fr)_minmax(0,1.2fr)]">
          <Reveal>
            <h2 className="display display-lg">Questions examiners ask</h2>
          </Reveal>
          <Reveal delay={120} className="border-t border-line">
            {FAQS.map((f, i) => {
              const isOpen = open === i;
              return (
                <div key={f.q} className="border-b border-line">
                  <button
                    type="button"
                    onClick={() => setOpen(isOpen ? -1 : i)}
                    aria-expanded={isOpen}
                    className="flex w-full items-center justify-between gap-6 py-6 text-left text-[1.0625rem] font-medium text-ink"
                  >
                    {f.q}
                    <Plus className={cn("size-5 shrink-0 text-mute transition-transform duration-300 ease-out", isOpen && "rotate-45")} />
                  </button>
                  {isOpen && <p className="animate-rise max-w-[620px] pb-6 text-base leading-relaxed text-mute">{f.a}</p>}
                </div>
              );
            })}
          </Reveal>
        </div>
      </section>

      {/* ============ CLOSING STAGE + FOOTER ============ */}
      <section className={cn(WRAP, "pt-28 sm:pt-36")}>
        <div className="glow-iris relative overflow-hidden rounded-[24px] px-6 py-20 text-center text-lime sm:py-28">
          <PixelField fade="sides" />
          <Reveal>
          <h2 className="display relative mx-auto max-w-[720px] text-balance text-[clamp(2.2rem,4.6vw,3.6rem)] leading-[1.05] text-lime">
            Run exams that hold up under pressure
          </h2>
          <div className="relative mt-9 flex flex-col items-center justify-center gap-3 sm:flex-row">
            <Pill href="/login">
              Log in <ArrowRight className="nudge size-4" />
            </Pill>
            <Pill href="/verify/C97L57LLPJ" tone="ghost">
              Verify a sample report
            </Pill>
          </div>
          </Reveal>
        </div>
      </section>

      <footer className={cn(WRAP, "flex flex-col gap-6 py-14 sm:flex-row sm:items-center sm:justify-between")}>
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:gap-5">
          <Logo tone="dark" />
          <p className="text-[0.875rem] text-mute">COMSATS University Lahore, Technoverse 5.0</p>
        </div>
        <nav className="flex flex-wrap gap-x-6 gap-y-2" aria-label="Footer">
          {[
            { label: "Log in", href: "/login" },
            { label: "Create account", href: "/signup" },
            { label: "Verify a report", href: "/verify/C97L57LLPJ" },
          ].map(({ label, href }) => (
            <Link key={href} href={href} className="text-[0.875rem] text-mute transition-colors duration-200 hover:text-ink">
              {label}
            </Link>
          ))}
        </nav>
      </footer>
    </div>
  );
}
