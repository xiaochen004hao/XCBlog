"use client";

import Lenis from "lenis";
import { usePathname } from "next/navigation";
import { useEffect, useRef } from "react";

declare global {
  interface Window {
    __lenis?: Lenis;
    __hydrated?: boolean;
  }
}

export default function Motion() {
  const path = usePathname();
  const gauge = useRef<HTMLDivElement>(null);
  const thumb = useRef<HTMLElement>(null);
  const bar = useRef<HTMLDivElement>(null);

  // smooth scroll + progress + custom scrollbar (native one is hidden so the cursor never falls back)
  useEffect(() => {
    const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const lenis = reduce ? undefined : new Lenis({ lerp: 0.1, autoRaf: true, allowNestedScroll: true });
    window.__lenis = lenis;
    window.__hydrated = true; // the loading veil waits for this

    const g = gauge.current!, t = thumb.current!;
    const root = document.documentElement;
    let frame = 0;
    const paint = () => {
      frame = 0;
      const max = root.scrollHeight - innerHeight;
      const p = max > 0 ? Math.min(1, scrollY / max) : 0;
      bar.current!.style.transform = `scaleX(${p})`;
      g.style.display = max > 4 ? "" : "none";
      const h = Math.max(40, (innerHeight / root.scrollHeight) * g.clientHeight);
      t.style.height = `${h}px`;
      t.style.transform = `translateY(${p * (g.clientHeight - h)}px)`;
    };
    const queue = () => (frame ||= requestAnimationFrame(paint));
    const ro = new ResizeObserver(queue);
    ro.observe(document.body);
    addEventListener("scroll", queue, { passive: true });
    addEventListener("resize", queue);

    const drag = (e: PointerEvent) => {
      const r = g.getBoundingClientRect(), h = t.offsetHeight;
      const p = Math.min(1, Math.max(0, (e.clientY - r.top - h / 2) / (r.height - h)));
      const top = p * (root.scrollHeight - innerHeight);
      if (lenis) lenis.scrollTo(top, { immediate: true });
      else scrollTo(0, top);
    };
    const up = () => {
      g.classList.remove("is-grabbing");
      root.classList.remove("is-grabbing");
      removeEventListener("pointermove", drag);
      removeEventListener("pointerup", up);
      removeEventListener("pointercancel", up);
    };
    const down = (e: PointerEvent) => {
      e.preventDefault();
      g.classList.add("is-grabbing");
      root.classList.add("is-grabbing");
      drag(e);
      addEventListener("pointermove", drag);
      addEventListener("pointerup", up);
      addEventListener("pointercancel", up);
    };
    g.addEventListener("pointerdown", down);
    queue();
    return () => {
      up();
      lenis?.destroy();
      window.__lenis = undefined;
      ro.disconnect();
      cancelAnimationFrame(frame);
      removeEventListener("scroll", queue);
      removeEventListener("resize", queue);
      g.removeEventListener("pointerdown", down);
    };
  }, []);

  // scroll reveal (re-scans after every navigation and for late content)
  useEffect(() => {
    window.__lenis?.resize();
    const io = new IntersectionObserver(
      (entries) =>
        entries.forEach((e) => {
          if (!e.isIntersecting) return;
          e.target.setAttribute("data-seen", "");
          io.unobserve(e.target);
        }),
      { rootMargin: "0px 0px -6% 0px" },
    );
    const scan = () => document.querySelectorAll("[data-reveal]:not([data-seen])").forEach((el) => io.observe(el));
    const mo = new MutationObserver(scan);
    // don't spend the entrance animations behind the loading veil
    const start = () => {
      scan();
      mo.observe(document.getElementById("main")!, { childList: true, subtree: true });
    };
    if (document.documentElement.dataset.splash === "loading") addEventListener("xc:revealed", start, { once: true });
    else start();
    return () => {
      removeEventListener("xc:revealed", start);
      io.disconnect();
      mo.disconnect();
    };
  }, [path]);

  return (
    <>
      <div ref={bar} className="progress" aria-hidden="true" />
      <div ref={gauge} className="gauge" data-cursor="grab" aria-hidden="true">
        <i ref={thumb} />
      </div>
    </>
  );
}
