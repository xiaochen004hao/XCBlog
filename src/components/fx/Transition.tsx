"use client";

import { usePathname, useRouter } from "next/navigation";
import { useEffect, useRef } from "react";

// "Pixel dither wave": blocks grow out of the click point, swallow the page, then dissolve.
const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];

export default function Transition() {
  const router = useRouter();
  const path = usePathname();
  const canvas = useRef<HTMLCanvasElement>(null);
  const pending = useRef<null | { x: number; y: number; covered: Promise<void> }>(null);
  const run = useRef<(x: number, y: number, out: boolean) => Promise<void>>(undefined);
  const arrived = useRef<() => void>(undefined);

  useEffect(() => {
    const c = canvas.current!;
    const g = c.getContext("2d")!;
    let raf = 0, safety = 0, finish: (() => void) | undefined;

    run.current = (ox, oy, out) =>
      new Promise<void>((resolve) => {
        cancelAnimationFrame(raf);
        finish?.();
        finish = resolve;
        const w = (c.width = innerWidth), h = (c.height = c.clientHeight || innerHeight);
        const s = Math.max(26, Math.round(w / 40));
        const style = getComputedStyle(document.documentElement);
        const bg = style.getPropertyValue("--bg"), accent = style.getPropertyValue("--accent");
        const far = Math.hypot(Math.max(ox, w - ox), Math.max(oy, h - oy));
        const dur = out ? 560 : 440;
        const t0 = performance.now();
        const frame = (now: number) => {
          const t = Math.min(1, (now - t0) / dur);
          g.clearRect(0, 0, w, h);
          for (let y = 0; y * s < h; y++)
            for (let x = 0; x * s < w; x++) {
              const d = (Math.hypot((x + 0.5) * s - ox, (y + 0.5) * s - oy) / far) * 0.6 + (BAYER[(x & 3) + (y & 3) * 4] / 16) * 0.14;
              let k = Math.min(1, Math.max(0, (t - d) / 0.26));
              if (out) k = 1 - k;
              if (k <= 0) continue;
              const size = k >= 1 ? s + 1 : Math.ceil(s * k);
              g.fillStyle = k > 0.72 ? bg : accent;
              g.fillRect(x * s + (s - size) / 2, y * s + (s - size) / 2, size, size);
            }
          if (t < 1) raf = requestAnimationFrame(frame);
          else {
            finish = undefined;
            resolve();
          }
        };
        raf = requestAnimationFrame(frame);
      });

    const done = () => {
      clearTimeout(safety);
      const p = pending.current;
      if (!p) return;
      pending.current = null;
      p.covered.then(() => {
        if (location.hash) document.getElementById(decodeURIComponent(location.hash.slice(1)))?.scrollIntoView();
        else window.__lenis ? window.__lenis.scrollTo(0, { immediate: true, force: true }) : scrollTo(0, 0);
        requestAnimationFrame(() =>
          requestAnimationFrame(() => {
            c.classList.remove("block");
            document.documentElement.classList.remove("is-routing");
            run.current!(p.x, p.y, true).then(() => !pending.current && g.clearRect(0, 0, c.width, c.height));
          }),
        );
      });
    };
    arrived.current = done;

    const go = (href: string, x: number, y: number) => {
      const url = new URL(href, location.href);
      const target = url.pathname + url.search + url.hash;
      if (url.pathname === location.pathname) {
        window.__lenis ? window.__lenis.scrollTo(0) : scrollTo({ top: 0, behavior: "smooth" });
        return;
      }
      if (pending.current) return;
      if (matchMedia("(prefers-reduced-motion: reduce)").matches) return router.push(target);
      c.classList.add("block");
      document.documentElement.classList.add("is-routing");
      const covered = run.current!(x, y, false);
      pending.current = { x, y, covered };
      router.prefetch(target);
      covered.then(() => {
        router.push(target);
        // never leave the veil up if a navigation fails
        safety = window.setTimeout(done, 8000);
      });
    };

    const click = (e: MouseEvent) => {
      if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      const a = (e.target as Element).closest?.("a[href]") as HTMLAnchorElement | null;
      if (!a || a.target === "_blank" || a.hasAttribute("download")) return;
      const url = new URL(a.href);
      if (url.origin !== location.origin || /\.\w+$/.test(url.pathname)) return;
      if (url.pathname === location.pathname && url.hash) {
        // in-page anchors: one scroller only (native jump + smooth scroll would fight each other)
        const el = document.getElementById(decodeURIComponent(url.hash.slice(1)));
        if (!el) return;
        e.preventDefault();
        const top = el.getBoundingClientRect().top + scrollY - 100;
        if (window.__lenis) window.__lenis.scrollTo(top, { force: true });
        else scrollTo(0, top);
        history.pushState(null, "", url.hash);
        return;
      }
      e.preventDefault();
      go(a.href, e.clientX || innerWidth / 2, e.clientY || innerHeight / 2);
    };
    const custom = (e: Event) => go((e as CustomEvent<string>).detail, innerWidth / 2, innerHeight / 2);
    addEventListener("click", click, true);
    addEventListener("xc:go", custom);
    return () => {
      cancelAnimationFrame(raf);
      clearTimeout(safety);
      removeEventListener("click", click, true);
      removeEventListener("xc:go", custom);
    };
  }, [router]);

  useEffect(() => arrived.current?.(), [path]);

  return <canvas ref={canvas} className="wipe" aria-hidden="true" />;
}
