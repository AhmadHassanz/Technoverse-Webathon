"use client";

// Motion system, built from the brand's own shape: the square pixel of the ExamCore mark.
// - PixelField: a living grid of squares on Klein-blue stages (slow light wave + pointer glow).
// - WordReveal: headline words rise from behind a mask, one after another.
// - Reveal: content fades and rises when it scrolls into view (optionally staggered).
// - TiltIn: a scroll-linked 3D tilt that settles flat (used for the product shot).
// - CountUp: numbers count up once when they first appear.
// Everything respects prefers-reduced-motion (static, final state) and pauses off-screen.

import { useEffect, useRef, useState, useSyncExternalStore, type CSSProperties, type ReactNode } from "react";
import { cn } from "@/frontend/lib/utils";

function prefersReducedMotion() {
  return typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

const REDUCED_QUERY = "(prefers-reduced-motion: reduce)";

/** Live reduced-motion preference (false on the server). */
function useReducedMotion() {
  return useSyncExternalStore(
    (cb) => {
      const mq = window.matchMedia(REDUCED_QUERY);
      mq.addEventListener("change", cb);
      return () => mq.removeEventListener("change", cb);
    },
    () => window.matchMedia(REDUCED_QUERY).matches,
    () => false,
  );
}

/**
 * True once the element has entered the viewport (never flips back). With reduced motion, CSS shows everything at once.
 * Also true for anything the reader has already scrolled PAST: jumping with End, Ctrl+F or an anchor link
 * skips over sections without them ever "intersecting", and they must not stay blank.
 */
function useInView<T extends Element>(rootMargin = "0px 0px -12% 0px") {
  const ref = useRef<T>(null);
  const [seen, setSeen] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el || seen) return;
    if (typeof IntersectionObserver === "undefined") {
      // Very old browser: just show it (in a callback, not synchronously in the effect).
      const r = requestAnimationFrame(() => setSeen(true));
      return () => cancelAnimationFrame(r);
    }
    const reachedOrPassed = () => el.getBoundingClientRect().top < window.innerHeight;
    let raf = 0;
    const onScroll = () => {
      if (raf) return;
      raf = requestAnimationFrame(() => {
        raf = 0;
        if (reachedOrPassed()) setSeen(true);
      });
    };
    const io = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting || entry.boundingClientRect.bottom < 0) setSeen(true);
      },
      { rootMargin },
    );
    io.observe(el);
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("hashchange", onScroll);
    window.addEventListener("beforeprint", () => setSeen(true), { once: true });
    return () => {
      io.disconnect();
      cancelAnimationFrame(raf);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("hashchange", onScroll);
    };
  }, [rootMargin, seen]);
  return [ref, seen] as const;
}

/* ------------------------------------------------------------------ */
/* PixelField                                                          */
/* ------------------------------------------------------------------ */

/**
 * Canvas grid of square pixels for blue stages. A soft diagonal wave of light drifts across,
 * pixels near the pointer brighten and grow, and the field fades out towards `fade` edges.
 * Decorative only (aria-hidden); draws one still frame when motion is reduced.
 * The ambient wave slows down and stops within AMBIENT_MS (WCAG 2.2.2: nothing moves on its own
 * for more than 5 seconds); after that the field only moves in answer to the pointer.
 */
const AMBIENT_MS = 5000;
export function PixelField({
  className,
  cell = 14,
  size = 8,
  intensity = 1,
  fade = "sides",
}: {
  className?: string;
  /** Distance between pixel centres, in CSS px. */
  cell?: number;
  /** Pixel edge at rest, in CSS px. */
  size?: number;
  /** 0..1+ multiplier for the overall brightness. */
  intensity?: number;
  /** Where the field is visible: from both sides (hero), one side (panels) or everywhere, softly. */
  fade?: "sides" | "left" | "right" | "soft";
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) return;

    const reduced = prefersReducedMotion();
    const pointer = { x: -9999, y: -9999, tx: -9999, ty: -9999 };
    let w = 0;
    let h = 0;
    let raf = 0;
    let visible = true;
    let color = "255,255,255";
    let t0 = -1;

    const readColor = () => {
      // The pixel colour follows the theme (white on Klein blue, white on black in contrast).
      const v = getComputedStyle(canvas).getPropertyValue("--lime").trim() || "#ffffff";
      const m = v.match(/^#?([0-9a-f]{6})$/i);
      if (m) {
        const n = parseInt(m[1], 16);
        color = `${(n >> 16) & 255},${(n >> 8) & 255},${n & 255}`;
      }
    };

    const resize = () => {
      const r = canvas.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      w = r.width;
      h = r.height;
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    // How visible the field is at (x, y): 0 = hidden, 1 = full.
    const edge = (x: number, y: number) => {
      const nx = x / w;
      const ny = y / h;
      if (fade === "soft") return 0.55;
      const fromSide = fade === "left" ? 1 - nx : fade === "right" ? nx : Math.abs(nx - 0.5) * 2; // 0 centre, 1 edge
      const side = Math.max(0, (fromSide - 0.28) / 0.72);
      const vertical = 1 - Math.abs(ny - 0.55) * 0.9;
      return Math.max(0, side * side * vertical);
    };

    // Ambient time slows to zero over AMBIENT_MS: speed falls linearly (eased), so it settles, never snaps.
    const ambientTime = (t: number) => {
      if (t0 < 0) t0 = t;
      const p = Math.min(1, (t - t0) / AMBIENT_MS);
      return ((AMBIENT_MS / 1000) * (p - (p * p) / 2));
    };
    const ambientDone = (t: number) => t0 >= 0 && t - t0 >= AMBIENT_MS;
    const pointerSettled = () => Math.abs(pointer.tx - pointer.x) < 0.5 && Math.abs(pointer.ty - pointer.y) < 0.5;

    const draw = (t: number) => {
      ctx.clearRect(0, 0, w, h);
      pointer.x += (pointer.tx - pointer.x) * 0.12;
      pointer.y += (pointer.ty - pointer.y) * 0.12;
      const cols = Math.ceil(w / cell) + 1;
      const rows = Math.ceil(h / cell) + 1;
      const time = ambientTime(t);
      for (let j = 0; j < rows; j++) {
        for (let i = 0; i < cols; i++) {
          const cx = i * cell + cell / 2;
          const cy = j * cell + cell / 2;
          const base = edge(cx, cy);
          // A slow light wave travelling diagonally, plus a faint twinkle per pixel.
          const wave = reduced ? 0.5 : 0.5 + 0.5 * Math.sin(i * 0.22 + j * 0.13 - time * 1.1);
          const twinkle = reduced ? 0 : 0.5 + 0.5 * Math.sin(time * 1.7 + ((i * 73856093) ^ (j * 19349663)) % 97);
          const dx = cx - pointer.x;
          const dy = cy - pointer.y;
          const near = Math.max(0, 1 - Math.sqrt(dx * dx + dy * dy) / 170);
          const alpha = Math.min(0.85, (base * (0.12 + wave * 0.2 + twinkle * 0.05) + near * near * 0.55) * intensity);
          if (alpha < 0.012) continue;
          const s = size * (0.82 + wave * 0.18 + near * 0.45);
          ctx.fillStyle = `rgba(${color},${alpha.toFixed(3)})`;
          ctx.fillRect(cx - s / 2, cy - s / 2, s, s);
        }
      }
    };

    const loop = (t: number) => {
      draw(t);
      raf = 0;
      // Keep going while the ambient wave is still settling or the pointer glow is moving.
      if (visible && !document.hidden && (!ambientDone(t) || !pointerSettled())) raf = requestAnimationFrame(loop);
    };
    const start = () => {
      cancelAnimationFrame(raf);
      if (reduced) draw(0);
      else raf = requestAnimationFrame(loop);
    };

    readColor();
    resize();
    start();

    const ro = new ResizeObserver(() => {
      resize();
      if (reduced) draw(0);
    });
    ro.observe(canvas);

    const io = new IntersectionObserver(([e]) => {
      visible = e.isIntersecting;
      if (visible) start();
      else {
        cancelAnimationFrame(raf);
        raf = 0;
      }
    });
    io.observe(canvas);

    // Pointer glow: listen on the stage (the canvas itself ignores pointer events).
    const host = canvas.parentElement;
    const wake = () => {
      if (!raf && visible && !document.hidden) raf = requestAnimationFrame(loop);
    };
    const onMove = (e: PointerEvent) => {
      const r = canvas.getBoundingClientRect();
      pointer.tx = e.clientX - r.left;
      pointer.ty = e.clientY - r.top;
      if (pointer.x < -999) {
        pointer.x = pointer.tx;
        pointer.y = pointer.ty;
      }
      wake();
    };
    const onLeave = () => {
      pointer.tx = -9999;
      pointer.ty = -9999;
      wake();
    };
    if (!reduced && host) {
      host.addEventListener("pointermove", onMove);
      host.addEventListener("pointerleave", onLeave);
    }
    const onVis = () => !document.hidden && visible && start();
    document.addEventListener("visibilitychange", onVis);
    // Theme switches change --lime: re-read it.
    const mo = new MutationObserver(() => {
      readColor();
      if (reduced) draw(0);
    });
    mo.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });

    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
      io.disconnect();
      mo.disconnect();
      document.removeEventListener("visibilitychange", onVis);
      host?.removeEventListener("pointermove", onMove);
      host?.removeEventListener("pointerleave", onLeave);
    };
  }, [cell, size, intensity, fade]);

  return <canvas ref={canvasRef} aria-hidden className={cn("pointer-events-none absolute inset-0 h-full w-full", className)} />;
}

/* ------------------------------------------------------------------ */
/* WordReveal                                                          */
/* ------------------------------------------------------------------ */

type Part = string | { text: string; className?: string };

/**
 * Splits a headline into words that rise from behind a mask, one after another.
 * `parts` may mix plain strings and styled spans; "\n" forces a line break.
 */
export function WordReveal({ parts, delay = 0, step = 70 }: { parts: Part[]; delay?: number; step?: number }) {
  let n = 0;
  const out: ReactNode[] = [];
  parts.forEach((p, pi) => {
    const text = typeof p === "string" ? p : p.text;
    const cls = typeof p === "string" ? undefined : p.className;
    text.split(/(\n| )/).forEach((tok, ti) => {
      const key = `${pi}-${ti}`;
      if (tok === "\n") return out.push(<br key={key} />);
      if (tok === " ") return out.push(" ");
      if (!tok) return;
      const d = delay + n++ * step;
      out.push(
        <span key={key} className="word-mask">
          <span className={cn("word-rise", cls)} style={{ animationDelay: `${d}ms` } as CSSProperties}>
            {tok}
          </span>
        </span>,
      );
    });
  });
  // Screen readers get the plain sentence once.
  const plain = parts.map((p) => (typeof p === "string" ? p : p.text)).join("").replace(/\n/g, " ");
  return (
    <>
      <span className="sr-only">{plain}</span>
      <span aria-hidden>{out}</span>
    </>
  );
}

/* ------------------------------------------------------------------ */
/* Reveal                                                              */
/* ------------------------------------------------------------------ */

/** Fades and rises its content into place the first time it scrolls into view. */
export function Reveal({
  children,
  className,
  delay = 0,
  as: Tag = "div",
}: {
  children: ReactNode;
  className?: string;
  delay?: number;
  as?: "div" | "li" | "article" | "section";
}) {
  const [ref, seen] = useInView<HTMLDivElement>();
  return (
    <Tag
      ref={ref as never}
      data-shown={seen ? "" : undefined}
      className={cn("reveal", className)}
      style={{ transitionDelay: seen ? `${delay}ms` : "0ms" }}
    >
      {children}
    </Tag>
  );
}

/* ------------------------------------------------------------------ */
/* TiltIn                                                              */
/* ------------------------------------------------------------------ */

/** Scroll-linked 3D tilt: starts leaning back and settles flat as it reaches the middle of the screen. */
export function TiltIn({ children, className }: { children: ReactNode; className?: string }) {
  const outer = useRef<HTMLDivElement>(null);
  const inner = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = outer.current;
    const target = inner.current;
    if (!el || !target || prefersReducedMotion()) return;
    let raf = 0;
    const update = () => {
      raf = 0;
      const r = el.getBoundingClientRect();
      const vh = window.innerHeight;
      // 0 when the top is at the bottom of the screen, 1 when it has scrolled a little past the top,
      // so on first load (image half on screen) it still leans back clearly and settles as you scroll.
      const p = Math.min(1, Math.max(0, (vh - r.top) / (vh * 1.15)));
      const e = 1 - Math.pow(1 - p, 2);
      target.style.transform = `perspective(1400px) rotateX(${(1 - e) * 26}deg) scale(${0.9 + e * 0.1})`;
    };
    const onScroll = () => {
      if (!raf) raf = requestAnimationFrame(update);
    };
    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
    };
  }, []);
  return (
    <div ref={outer} className={className}>
      <div ref={inner} className="origin-top will-change-transform">
        {children}
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* CountUp                                                             */
/* ------------------------------------------------------------------ */

/**
 * Counts a number up from 0 the first time it is seen. Non-numeric values are shown as they are.
 * Keeps any suffix ("45 s" counts 0 → 45 and keeps " s").
 */
export function CountUp({ value, duration = 900 }: { value: ReactNode; duration?: number }) {
  const [ref, seen] = useInView<HTMLSpanElement>("0px");
  const match = typeof value === "number" || typeof value === "string" ? String(value).match(/^(\d+)(.*)$/) : null;
  const end = match ? Number(match[1]) : 0;
  const suffix = match ? match[2] : "";
  const [n, setN] = useState(0);
  const reduced = useReducedMotion();
  const instant = reduced || end === 0;

  useEffect(() => {
    if (!match || !seen || instant) return;
    let raf = 0;
    const t0 = performance.now();
    const tick = (t: number) => {
      const p = Math.min(1, (t - t0) / duration);
      setN(Math.round(end * (1 - Math.pow(1 - p, 4))));
      if (p < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [seen, end, duration, instant]);

  if (!match) return <>{value}</>;
  return (
    <span ref={ref} className="tabular-nums">
      <span className="sr-only">{`${end}${suffix}`}</span>
      <span aria-hidden>
        {instant ? end : seen ? n : 0}
        {suffix}
      </span>
    </span>
  );
}
