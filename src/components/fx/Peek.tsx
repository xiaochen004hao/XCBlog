"use client";

import { voxelSvg } from "@/lib/voxel";
import { usePathname } from "next/navigation";
import { useEffect, useRef } from "react";

// One shared floating preview. It lives in viewport coordinates and re-hit-tests on scroll,
// so it can never drift away from the link you're pointing at.
export default function Peek() {
  const box = useRef<HTMLDivElement>(null);
  const hide = useRef<() => void>(undefined);
  const path = usePathname();

  useEffect(() => {
    if (!matchMedia("(hover: hover) and (pointer: fine)").matches) return;
    const el = box.current!;
    let current: Element | null = null;
    let mx = 0, my = 0, x = 0, y = 0, raf = 0;

    const target = () => {
      const w = el.offsetWidth, h = el.offsetHeight;
      let tx = mx + 28, ty = my - h / 2;
      if (tx + w > innerWidth - 16) tx = mx - w - 28;
      return [Math.max(12, tx), Math.min(innerHeight - h - 12, Math.max(12, ty))];
    };
    const loop = () => {
      const [tx, ty] = target();
      x += (tx - x) * 0.16;
      y += (ty - y) * 0.16;
      el.style.transform = `translate3d(${x}px,${y}px,0) rotate(${Math.max(-5, Math.min(5, (tx - x) * 0.05))}deg)`;
      raf = current || el.classList.contains("on") ? requestAnimationFrame(loop) : 0;
    };
    const show = (next: HTMLElement | null) => {
      if (next === current) return;
      current = next;
      if (!next) return el.classList.remove("on");
      const slide = document.createElement("div");
      if (next.dataset.peekImg) {
        const img = new Image();
        img.alt = "";
        slide.className = "loading";
        img.onload = () => (slide.className = "");
        img.onerror = () => {
          slide.className = "";
          img.insertAdjacentHTML("afterend", voxelSvg(next.dataset.peekLabel || "xc"));
          img.remove();
        };
        img.src = next.dataset.peekImg;
        slide.appendChild(img);
      } else slide.innerHTML = voxelSvg(next.dataset.peek || "xc");
      const label = document.createElement("span");
      label.className = "peek-label mono";
      label.textContent = next.dataset.peekLabel || "";
      slide.appendChild(label);
      el.replaceChildren(slide);
      if (!el.classList.contains("on")) [x, y] = target();
      el.classList.add("on");
      raf ||= requestAnimationFrame(loop);
    };
    const find = (n: Element | null) => (n?.closest("[data-peek], [data-peek-img]") as HTMLElement | null) ?? null;
    const move = (e: PointerEvent) => {
      mx = e.clientX;
      my = e.clientY;
      show(find(e.target as Element));
    };
    const scroll = () => current && show(find(document.elementFromPoint(mx, my)));
    const out = () => show(null);
    hide.current = out;
    addEventListener("pointermove", move, { passive: true });
    addEventListener("scroll", scroll, { passive: true });
    addEventListener("blur", out);
    addEventListener("pointerdown", out);
    document.documentElement.addEventListener("pointerleave", out);
    return () => {
      cancelAnimationFrame(raf);
      removeEventListener("pointermove", move);
      removeEventListener("scroll", scroll);
      removeEventListener("blur", out);
      removeEventListener("pointerdown", out);
      document.documentElement.removeEventListener("pointerleave", out);
    };
  }, []);

  useEffect(() => hide.current?.(), [path]);

  return <div ref={box} className="peek" aria-hidden="true" />;
}
