"use client";

import { nav } from "@/lib/site";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useCallback, useEffect, useRef, useState, type MouseEvent } from "react";

// stair-stepped circle used to reveal the other theme
function pixelCircle(x: number, y: number, r: number) {
  const n = 44, pts: string[] = [];
  const at = (i: number) => [x + Math.cos((i / n) * Math.PI * 2) * r, y + Math.sin((i / n) * Math.PI * 2) * r];
  for (let i = 0; i < n; i++) {
    const [ax, ay] = at(i), [bx] = at(i + 1);
    pts.push(`${ax}px ${ay}px`, `${bx}px ${ay}px`);
  }
  return `polygon(${pts.join(",")})`;
}

function toggleTheme(e: MouseEvent<HTMLButtonElement>) {
  const d = document.documentElement;
  const next = d.dataset.theme === "dark" ? "light" : "dark";
  const apply = () => {
    d.dataset.theme = next;
    try {
      localStorage.setItem("theme", next);
    } catch {}
  };
  if (!document.startViewTransition || matchMedia("(prefers-reduced-motion: reduce)").matches) return apply();
  const b = e.currentTarget.getBoundingClientRect();
  const x = b.left + b.width / 2, y = b.top + b.height / 2;
  const r = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y)) * 1.12;
  document.startViewTransition(apply).ready.then(() =>
    d.animate({ clipPath: [pixelCircle(x, y, 0), pixelCircle(x, y, r)] }, { duration: 750, easing: "cubic-bezier(.55,0,.25,1)", pseudoElement: "::view-transition-new(root)", fill: "both" }),
  ).catch(() => {});
}

export default function Header() {
  const path = usePathname();
  const [open, setOpen] = useState(false);
  const navRef = useRef<HTMLElement>(null);
  const ink = useRef<HTMLSpanElement>(null);
  const hdr = useRef<HTMLElement>(null);
  const active = (h: string) => (h === "/" ? path === "/" : path.startsWith(h) || (h === "/posts" && path.startsWith("/tags")));

  const place = useCallback((el?: Element | null) => {
    const i = ink.current!;
    const a = (el ?? navRef.current?.querySelector('[aria-current="page"]')) as HTMLElement | null;
    i.style.opacity = a ? "1" : "0";
    if (!a) return;
    i.style.width = `${a.offsetWidth - 28}px`;
    i.style.transform = `translateX(${a.offsetLeft + 14}px)`;
  }, []);

  useEffect(() => {
    setOpen(false);
    place();
    document.fonts?.ready.then(() => place());
    hdr.current?.classList.remove("is-hidden");
  }, [path, place]);

  useEffect(() => {
    let last = scrollY;
    const on = () => {
      const h = hdr.current!;
      h.classList.toggle("is-scrolled", scrollY > 20);
      if (Math.abs(scrollY - last) > 6) {
        h.classList.toggle("is-hidden", scrollY > last && scrollY > 240);
        last = scrollY;
      }
    };
    const resize = () => place();
    on();
    addEventListener("scroll", on, { passive: true });
    addEventListener("resize", resize);
    return () => {
      removeEventListener("scroll", on);
      removeEventListener("resize", resize);
    };
  }, [place]);

  useEffect(() => {
    if (!open) return;
    window.__lenis?.stop();
    const wide = matchMedia("(min-width: 801px)");
    const close = () => setOpen(false);
    const key = (e: KeyboardEvent) => e.key === "Escape" && close();
    addEventListener("keydown", key);
    wide.addEventListener("change", close);
    return () => {
      window.__lenis?.start();
      removeEventListener("keydown", key);
      wide.removeEventListener("change", close);
    };
  }, [open]);

  // follow the system theme until the visitor picks one
  useEffect(() => {
    const system = matchMedia("(prefers-color-scheme: dark)");
    const sync = () => {
      try {
        if (!localStorage.getItem("theme")) document.documentElement.dataset.theme = system.matches ? "dark" : "light";
      } catch {}
    };
    system.addEventListener("change", sync);
    return () => system.removeEventListener("change", sync);
  }, []);

  return (
    <>
      <header ref={hdr} className="hdr">
        <div className="hdr-in">
          <Link href="/" className="brand px" onClick={() => setOpen(false)}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/icon.svg" alt="" width={34} height={34} />
            <span>XC4H</span>
          </Link>
          <nav ref={navRef} className="nav" aria-label="主导航" onPointerLeave={() => place()}>
            {nav.map((n) => (
              <Link key={n.href} href={n.href} aria-current={active(n.href) ? "page" : undefined} onPointerEnter={(e) => place(e.currentTarget)}>
                {n.label}
              </Link>
            ))}
            <span ref={ink} className="nav-ink" />
          </nav>
          <div className="hdr-act">
            <button type="button" className="icon-btn" aria-label="搜索 (Ctrl+K)" onClick={() => dispatchEvent(new Event("xc:search"))}>
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="square"><path d="M4 4h12v12H4zM16 16l5 5" /></svg>
            </button>
            <button type="button" className="icon-btn" aria-label="切换明暗主题" onClick={toggleTheme}>
              <svg viewBox="0 0 24 24" fill="currentColor"><path d="M8 3h8v2h3v3h2v8h-2v3h-3v2H8v-2H5v-3H3V8h2V5h3zm4 3v12h4v-2h2V8h-2V6z" /></svg>
            </button>
            <button type="button" className="icon-btn menu-btn" aria-label="菜单" aria-expanded={open} onClick={() => setOpen((o) => !o)}>
              <svg viewBox="0 0 24 24" fill="currentColor">{open ? <path d="M5 4h3v3h3v3h2V7h3V4h3v3h-3v3h-3v4h3v3h3v3h-3v-3h-3v-3h-2v3H8v3H5v-3h3v-3h3v-4H8V7H5z" /> : <path d="M3 6h18v3H3zm0 9h18v3H3z" />}</svg>
            </button>
          </div>
        </div>
      </header>
      <nav className={`sheet${open ? " is-open" : ""}`} aria-label="移动导航" data-lenis-prevent>
        {nav.map((n) => (
          <Link key={n.href} href={n.href} onClick={() => setOpen(false)}>
            {n.label}
            <span className="px">{n.en}</span>
          </Link>
        ))}
      </nav>
    </>
  );
}
