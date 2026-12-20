import { useEffect, useRef, useState, type CSSProperties } from "react";
import { EntryList, TagChip } from "../components/EntryList";
import { Icon } from "../components/Icon";
import { Link } from "../components/Link";
import { Markdown } from "../components/Markdown";
import { Page } from "../components/Page";
import { Reveal } from "../components/Reveal";
import { notes, posts, siteStats, tags } from "../lib/content";
import {
  useDocumentTitle,
  useFinePointer,
  useMagnetic,
  useReducedMotion,
} from "../lib/hooks";
import { navigate } from "../lib/router";
import { nowPlaying, siteConfig } from "../site.config";

const HERO_LINES = ["保持好奇，", "记录每一束微光。"];

/** 逐字标题：指针靠近的字会轻轻上浮并染上强调色 */
function HeroTitle() {
  const ref = useRef<HTMLHeadingElement>(null);
  const fine = useFinePointer();
  const reduced = useReducedMotion();

  useEffect(() => {
    const root = ref.current;
    if (!root || !fine || reduced) return;
    const chars = Array.from(root.querySelectorAll<HTMLElement>("[data-char]"));
    let raf = 0;
    let pos: { x: number; y: number } | null = null;

    const apply = () => {
      raf = 0;
      // 先读后写，避免强制同步布局
      const ps = chars.map((c) => {
        if (!pos) return 0;
        const r = c.getBoundingClientRect();
        const d = Math.hypot(
          pos.x - (r.left + r.width / 2),
          pos.y - (r.top + r.height / 2),
        );
        return Math.max(0, 1 - d / 130);
      });
      chars.forEach((c, i) => c.style.setProperty("--p", ps[i].toFixed(3)));
    };
    const onMove = (e: PointerEvent) => {
      pos = { x: e.clientX, y: e.clientY };
      if (!raf) raf = requestAnimationFrame(apply);
    };
    const onLeave = () => {
      pos = null;
      if (!raf) raf = requestAnimationFrame(apply);
    };
    root.addEventListener("pointermove", onMove, { passive: true });
    root.addEventListener("mouseleave", onLeave);
    return () => {
      cancelAnimationFrame(raf);
      root.removeEventListener("pointermove", onMove);
      root.removeEventListener("mouseleave", onLeave);
    };
  }, [fine, reduced]);

  let i = 0;
  return (
    <h1
      ref={ref}
      aria-label={HERO_LINES.join("")}
      className="garden-title font-bold leading-[1.15] tracking-tight text-ink"
    >
      {HERO_LINES.map((line) => (
        <span key={line} className="block" aria-hidden="true">
          {Array.from(line).map((ch) => (
            <span
              key={i}
              className={
                "hero-char" + ("微光".includes(ch) ? " glow-char" : "")
              }
              style={{ "--i": i++ } as CSSProperties}
            >
              <span data-char>{ch}</span>
            </span>
          ))}
        </span>
      ))}
    </h1>
  );
}

/** “正在……”状态轮播 */
function NowTicker() {
  const [i, setI] = useState(0);
  const reduced = useReducedMotion();
  useEffect(() => {
    if (reduced) return;
    const t = window.setInterval(
      () => setI((v) => (v + 1) % nowPlaying.length),
      3600,
    );
    return () => window.clearInterval(t);
  }, [reduced]);
  return (
    <p className="flex items-center gap-3 text-sm text-muted" aria-live="off">
      <span className="relative flex size-2">
        <span className="absolute inline-flex size-full animate-ping rounded-full bg-accent/60" />
        <span className="relative inline-flex size-2 rounded-full bg-accent" />
      </span>
      <span key={i} className="fade-in">
        {nowPlaying[i]}
      </span>
    </p>
  );
}

export function Home() {
  useDocumentTitle();
  const cta = useMagnetic<HTMLAnchorElement>(0.25);
  const latest = posts.slice(0, 5);
  const latestNotes = notes.slice(0, 3);

  const random = () =>
    navigate(posts[Math.floor(Math.random() * posts.length)]?.path ?? "/posts");

  return (
    <Page className="garden">
      <section className="intro">
        <div className="intro-copy">
          <NowTicker />
          <HeroTitle />
          <p className="intro-desc">
            这里是 <Link to="/about">{siteConfig.author}</Link> 的数字花园。
            <br />
            记录 Web 开发、开源项目与日常学习中的小发现。
          </p>
          <div className="flex items-center gap-4">
            <Link ref={cta} to="/posts" className="read-btn group">
              开始阅读{" "}
              <Icon
                name="arrow-right"
                size={17}
                className="transition-transform group-hover:translate-x-1"
              />
            </Link>
            <button type="button" onClick={random} className="random-btn group">
              <Icon
                name="shuffle"
                size={17}
                className="transition-transform duration-700 group-hover:rotate-180"
              />
              随机一篇
            </button>
          </div>
        </div>
        <Link
          to="/atlas"
          aria-label="探索知识星图"
          className="island"
          data-cursor="星图"
        >
          <img
            src="/island.webp"
            alt="一座有树屋与瀑布的像素浮岛"
            fetchPriority="high"
            width="1000"
            height="800"
          />
          <i />
          <i />
          <i />
        </Link>
      </section>
      <section id="latest" className="scroll-mt-24">
        <Reveal className="latest-head flex items-center justify-between">
          <h2 className="flex items-center gap-3">
            <svg
              width="23"
              height="23"
              viewBox="0 0 24 24"
              fill="none"
              stroke="var(--c-accent)"
              strokeWidth="1.8"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <path d="M4 20 15 9M6 18v-6L15 3a4.25 4.25 0 0 1 6 6l-3 3h-4l2 2-4 4z" />
            </svg>
            最近文章
          </h2>
          <Link
            to="/posts"
            className="inline-flex items-center gap-2 text-sm text-muted hover:text-accent"
          >
            全部文章 <Icon name="arrow-right" size={16} />
          </Link>
        </Reveal>
        <EntryList items={latest} groupByYear={false} />
      </section>

      <section className="py-16">
        <Reveal className="mb-8 flex items-end justify-between">
          <h2 className="text-xs uppercase tracking-[0.25em] text-faint">
            闪念笔记
          </h2>
          <Link
            to="/notes"
            className="text-xs text-muted transition-colors hover:text-accent"
          >
            全部笔记 →
          </Link>
        </Reveal>
        <div className="grid gap-5 md:grid-cols-3">
          {latestNotes.map((n, i) => (
            <Reveal key={n.key} index={i}>
              <Link
                to={n.path}
                className="group block h-full rounded-2xl border border-line p-6 transition-all duration-500 ease-[var(--ease-out-expo)] hover:-translate-y-1 hover:border-accent"
              >
                <time className="text-xs text-faint">{n.date}</time>
                <h3 className="mt-3 font-bold transition-colors group-hover:text-accent">
                  {n.title}
                </h3>
                <div className="prose-hush mt-3 line-clamp-4 !text-[13px] !leading-7 text-muted">
                  <Markdown source={n.body} />
                </div>
              </Link>
            </Reveal>
          ))}
        </div>
      </section>

      <section className="py-16">
        <Reveal className="mb-6">
          <h2 className="text-xs uppercase tracking-[0.25em] text-faint">
            从标签出发
          </h2>
        </Reveal>
        <Reveal index={1} className="flex flex-wrap gap-2.5">
          {tags.map((t) => (
            <TagChip
              key={t.name}
              tag={t.name}
              className="!px-3.5 !py-1.5 !text-sm"
            />
          ))}
          <Link
            to="/atlas"
            className="inline-flex items-center gap-1.5 rounded-full bg-accent px-4 py-1.5 text-sm font-bold text-bg transition-transform hover:scale-105"
          >
            <Icon name="tag" size={14} /> 打开星图
          </Link>
        </Reveal>
      </section>

      <Reveal className="grid grid-cols-2 gap-6 border-y border-line py-10 text-center sm:grid-cols-4">
        {[
          ["文章", siteStats.posts],
          ["笔记", siteStats.notes],
          ["标签", siteStats.tags],
          ["字数", siteStats.words],
        ].map(([label, n]) => (
          <div key={label}>
            <p className="text-3xl font-bold tabular-nums text-ink">
              {n.toLocaleString()}
            </p>
            <p className="mt-1 text-xs text-faint">{label}</p>
          </div>
        ))}
      </Reveal>
    </Page>
  );
}
