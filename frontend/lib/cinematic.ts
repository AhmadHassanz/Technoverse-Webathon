"use client";

// Scroll motion for the landing page (GSAP + ScrollTrigger + Lenis).
// Only motion that explains something is kept: the workspace shot straightens (depth), the
// step cards stack up (order). The page is complete without this file: with JavaScript off
// or "reduce motion" on, visitors get the plain static page.
//
// Markup hooks (data attributes) the page uses:
//   data-hero-media              the workspace shot: tilted back at rest, flat once the hero scrolls away
//   data-parallax="-0.12"        layer moves slower than the page (value = share of viewport height)
//   data-stack + data-stack-card sticky cards: earlier cards recede as the next one arrives
//   data-stack-body              the part of a card that dims (the card itself stays opaque)

import { useEffect, type RefObject } from "react";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import Lenis from "lenis";

gsap.registerPlugin(ScrollTrigger);

export function useCinematicScroll(root: RefObject<HTMLElement | null>) {
  useEffect(() => {
    const el = root.current;
    if (!el) return;

    const mm = gsap.matchMedia();

    mm.add("(prefers-reduced-motion: no-preference)", () => {
      // ---- smooth scroll, driven by GSAP's ticker so ScrollTrigger stays in sync ----
      const lenis = new Lenis({ lerp: 0.08, smoothWheel: true, wheelMultiplier: 0.9, anchors: true });
      lenis.on("scroll", ScrollTrigger.update);
      const tick = (time: number) => lenis.raf(time * 1000);
      gsap.ticker.add(tick);
      gsap.ticker.lagSmoothing(0);

      const q = gsap.utils.selector(el);

      // ---- the workspace shot: tilted back at rest, flat by the time it reaches the upper screen ----
      q("[data-hero-media]").forEach((media) => {
        gsap.fromTo(
          media,
          { rotateX: 12, scale: 0.94, transformPerspective: 1400, transformOrigin: "center top" },
          {
            rotateX: 0,
            scale: 1,
            ease: "none",
            scrollTrigger: { trigger: media, start: "top 85%", end: "top 15%", scrub: 1 },
          },
        );
      });

      // ---- parallax layers ----
      q("[data-parallax]").forEach((layer) => {
        const speed = Number(layer.dataset.parallax || -0.12);
        gsap.to(layer, {
          y: () => window.innerHeight * speed,
          ease: "none",
          scrollTrigger: {
            trigger: layer.parentElement ?? layer,
            start: "top bottom",
            end: "bottom top",
            scrub: 1,
            invalidateOnRefresh: true,
          },
        });
      });

      // ---- sticky card stack: each card recedes while the next one slides over it ----
      q("[data-stack]").forEach((stack) => {
        const cards = gsap.utils.toArray<HTMLElement>(stack.querySelectorAll("[data-stack-card]"));
        cards.forEach((card, i) => {
          const next = cards[i + 1];
          if (!next) return;
          // The card itself stays opaque (so it hides the cards behind it); only its content dims.
          const body = card.querySelector("[data-stack-body]");
          gsap
            .timeline({
              scrollTrigger: { trigger: next, start: "top 80%", end: "top 30%", scrub: true, invalidateOnRefresh: true },
            })
            .to(card, { scale: 0.92 + i * 0.015, ease: "none" }, 0)
            .to(body, { autoAlpha: 0.4, ease: "none" }, 0);
        });
      });

      // Layout shifts after images and web fonts load would leave trigger points stale.
      const refresh = () => ScrollTrigger.refresh();
      window.addEventListener("load", refresh);
      document.fonts?.ready.then(refresh).catch(() => {});

      return () => {
        window.removeEventListener("load", refresh);
        gsap.ticker.remove(tick);
        gsap.ticker.lagSmoothing(500, 33);
        lenis.destroy();
      };
    }, el);

    return () => mm.revert();
  }, [root]);
}
