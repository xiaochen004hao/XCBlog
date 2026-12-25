"use client";

import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";

// Delegated niceties: code copy, image lightbox, click pixels, no native drag ghosts.
export default function Extras() {
  const [zoom, setZoom] = useState<string | null>(null);
  const path = usePathname();
  useEffect(() => setZoom(null), [path]);

  useEffect(() => {
    const click = async (e: MouseEvent) => {
      const t = e.target as HTMLElement;
      const copy = t.closest<HTMLButtonElement>("[data-copy]");
      if (copy) {
        const text = copy.dataset.copy || copy.closest("figure")?.querySelector("pre")?.textContent || "";
        const ok = await navigator.clipboard?.writeText(text).then(() => true, () => false);
        const old = copy.textContent;
        copy.textContent = ok ? "已复制 ✓" : "复制失败";
        setTimeout(() => (copy.textContent = old), 1600);
      }
      if (t.matches("img[data-zoom]")) setZoom((t as HTMLImageElement).src);
    };
    const spark = (e: PointerEvent) => {
      if (e.pointerType !== "mouse" || e.button !== 0 || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
      for (let i = 0; i < 6; i++) {
        const s = document.createElement("i");
        s.className = "sparks";
        s.style.left = `${e.clientX - 3}px`;
        s.style.top = `${e.clientY - 3}px`;
        document.body.appendChild(s);
        const a = (i / 6) * Math.PI * 2 + Math.random();
        const r = 18 + Math.random() * 16;
        s.animate(
          [{ transform: "none", opacity: 1 }, { transform: `translate(${Math.cos(a) * r}px,${Math.sin(a) * r + 10}px) scale(.3)`, opacity: 0 }],
          { duration: 480, easing: "cubic-bezier(.2,.8,.3,1)" },
        ).onfinish = () => s.remove();
      }
    };
    const drag = (e: DragEvent) => {
      if (!(e.target as HTMLElement).closest?.("textarea, input")) e.preventDefault();
    };
    document.addEventListener("click", click);
    document.addEventListener("pointerdown", spark);
    document.addEventListener("dragstart", drag);
    return () => {
      document.removeEventListener("click", click);
      document.removeEventListener("pointerdown", spark);
      document.removeEventListener("dragstart", drag);
    };
  }, []);

  useEffect(() => {
    if (!zoom) return;
    window.__lenis?.stop();
    const key = (e: KeyboardEvent) => e.key === "Escape" && setZoom(null);
    addEventListener("keydown", key);
    return () => {
      window.__lenis?.start();
      removeEventListener("keydown", key);
    };
  }, [zoom]);

  if (!zoom) return null;
  return (
    <div className="zoom" role="dialog" aria-label="图片预览" data-cursor="pointer" onClick={() => setZoom(null)}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={zoom} alt="" />
    </div>
  );
}
