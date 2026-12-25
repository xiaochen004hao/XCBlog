"use client";

import type { Heading } from "@/lib/markdown";
import { useCallback, useEffect, useRef, useState } from "react";

function useActive(headings: Heading[]) {
  const [active, setActive] = useState(headings[0]?.id ?? "");
  useEffect(() => {
    const on = () => {
      let id = headings[0]?.id ?? "";
      for (const h of headings) {
        const el = document.getElementById(h.id);
        if (el && el.getBoundingClientRect().top < 160) id = h.id;
      }
      setActive(id);
    };
    on();
    addEventListener("scroll", on, { passive: true });
    return () => removeEventListener("scroll", on);
  }, [headings]);
  return active;
}

function TocLinks({ headings, active, onPick }: { headings: Heading[]; active: string; onPick?: () => void }) {
  return headings.map((h) => (
    <a key={h.id} href={`#${h.id}`} data-depth={h.depth} className={h.id === active ? "on" : ""} onClick={onPick}>
      {h.text}
    </a>
  ));
}

export function Toc({ headings }: { headings: Heading[] }) {
  const active = useActive(headings);
  const nav = useRef<HTMLElement>(null);
  useEffect(() => {
    const box = nav.current, el = box?.querySelector<HTMLElement>(".on");
    if (box && el) box.scrollTo({ top: el.offsetTop - box.clientHeight / 2, behavior: "smooth" });
  }, [active]);
  if (!headings.length) return null;
  return (
    <aside className="art-side toc-panel">
      <nav ref={nav} className="toc" aria-label="目录" data-lenis-prevent style={{ position: "relative" }}>
        <p className="toc-title px">CONTENTS</p>
        <TocLinks headings={headings} active={active} />
      </nav>
    </aside>
  );
}

const Icon = ({ d }: { d: string }) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="square"><path d={d} /></svg>
);
const HEART = "M12 20l-8-8V7l3-3h2l3 3 3-3h2l3 3v5z";

// Desktop: sticky column beside the text. Small screens: a bottom dock that steps aside near comments/footer.
export function PostTools({ slug, title, headings }: { slug: string; title: string; headings: Heading[] }) {
  const [stats, setStats] = useState<{ views: number; likes: number } | null>(null);
  const [liked, setLiked] = useState(false);
  const [copied, setCopied] = useState(false);
  const [toc, setToc] = useState(false);
  const [away, setAway] = useState(false);
  const active = useActive(headings);
  const once = useRef(false);

  useEffect(() => {
    if (once.current) return;
    once.current = true;
    let viewed: string | null = null;
    try {
      setLiked(localStorage.getItem(`xc-like-${slug}`) === "1");
      viewed = sessionStorage.getItem(`xc-view-${slug}`);
    } catch {} // storage can be blocked
    fetch(`/api/stats/${slug}`, viewed ? undefined : { method: "POST", body: JSON.stringify({ type: "view" }) })
      .then((r) => (r.ok ? r.json() : Promise.reject()))
      .then((d) => {
        setStats(d);
        sessionStorage.setItem(`xc-view-${slug}`, "1");
        document.querySelectorAll("[data-views]").forEach((el) => (el.textContent = `${d.views} 次阅读`));
      })
      // no database: drop the counter instead of leaving a dash behind
      .catch(() => document.querySelectorAll<HTMLElement>("[data-views]").forEach((el) => (el.hidden = true)));
  }, [slug]);

  // the floating contents sheet closes on Escape or a tap elsewhere
  useEffect(() => {
    if (!toc) return;
    const out = (e: Event) => {
      if (e instanceof KeyboardEvent ? e.key === "Escape" : !(e.target as Element).closest(".toc-pop, .dock")) setToc(false);
    };
    addEventListener("pointerdown", out);
    addEventListener("keydown", out);
    return () => {
      removeEventListener("pointerdown", out);
      removeEventListener("keydown", out);
    };
  }, [toc]);

  useEffect(() => {
    const seen = new Set<Element>();
    const io = new IntersectionObserver((es) => {
      es.forEach((e) => (e.isIntersecting ? seen.add(e.target) : seen.delete(e.target)));
      setAway(seen.size > 0);
      if (seen.size) setToc(false);
    });
    document.querySelectorAll("#comments, .ftr").forEach((el) => io.observe(el));
    return () => io.disconnect();
  }, []);

  const like = useCallback(async () => {
    if (liked) return;
    setLiked(true);
    const res = await fetch(`/api/stats/${slug}`, { method: "POST", body: JSON.stringify({ type: "like" }) }).catch(() => null);
    if (!res?.ok) return setLiked(false);
    setStats(await res.json());
    localStorage.setItem(`xc-like-${slug}`, "1");
  }, [liked, slug]);

  const share = async () => {
    const url = location.href;
    if (navigator.share && matchMedia("(pointer: coarse)").matches) return void navigator.share({ title, url }).catch(() => {});
    if (await navigator.clipboard?.writeText(url).then(() => true, () => false)) {
      setCopied(true);
      setTimeout(() => setCopied(false), 1600);
    }
  };
  const toTop = () => (window.__lenis ? window.__lenis.scrollTo(0) : scrollTo({ top: 0, behavior: "smooth" }));
  const toComments = () => (window.__lenis ? window.__lenis.scrollTo("#comments", { offset: -90 }) : document.getElementById("comments")?.scrollIntoView());

  const buttons = (
    <>
      <button type="button" className={`icon-btn${liked ? " liked" : ""}`} onClick={like} aria-label={liked ? "已点赞" : "点赞"} title="点赞"><Icon d={HEART} /></button>
      <small className="px">{stats ? stats.likes : "–"}</small>
      <button type="button" className="icon-btn" onClick={toComments} aria-label="去评论" title="评论"><Icon d="M3 4h18v13H11l-5 4v-4H3z" /></button>
      <button type="button" className="icon-btn" onClick={share} aria-label="分享链接" title="分享">
        <Icon d={copied ? "M4 12l5 5L20 6" : "M9 15l6-6M10 6l3-3h5l3 3v5l-3 3M14 18l-3 3H6l-3-3v-5l3-3"} />
      </button>
      <button type="button" className="icon-btn" onClick={toTop} aria-label="返回顶部" title="返回顶部"><Icon d="M12 20V5M5 12l7-7 7 7" /></button>
    </>
  );

  return (
    <>
      <div className="art-side rail">{buttons}</div>
      <div className={`dock${away ? " is-away" : ""}`}>
        {headings.length > 0 && (
          <button type="button" className="icon-btn" onClick={() => setToc(!toc)} aria-label="目录" aria-expanded={toc}><Icon d="M4 6h16M4 12h11M4 18h16" /></button>
        )}
        {buttons}
      </div>
      {toc && (
        <nav className="toc toc-pop" aria-label="目录" data-lenis-prevent>
          <TocLinks headings={headings} active={active} onPick={() => setToc(false)} />
        </nav>
      )}
    </>
  );
}

export function AiSummary({ text, model }: { text: string; model?: string }) {
  const [n, setN] = useState(text.length);
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let timer = 0;
    setN(0);
    const io = new IntersectionObserver(([e]) => {
      if (!e.isIntersecting) return;
      io.disconnect();
      timer = window.setInterval(() => setN((v) => (v >= text.length ? (clearInterval(timer), v) : v + 2)), 28);
    });
    io.observe(ref.current!);
    return () => {
      io.disconnect();
      clearInterval(timer);
    };
  }, [text]);
  return (
    <div ref={ref} className="ai" data-cursor="help" title="点击可直接显示全部" onClick={() => setN(text.length)}>
      <header className="px"><span>AI SUMMARY</span><span>{model}</span></header>
      <p>
        <span className="ghost">{text}</span>
        <span className="typed" aria-hidden="true">{text.slice(0, n)}{n < text.length && <span className="caret" />}</span>
      </p>
    </div>
  );
}
