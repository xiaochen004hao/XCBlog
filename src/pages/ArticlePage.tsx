import { commentPath } from "../lib/router";
import { Comments } from "../components/Comments";
import { useEffect, useMemo, useRef, useState } from "react";
import { ArticleDock } from "../components/ArticleDock";
import { CoverArt } from "../components/CoverArt";
import { TagChip } from "../components/EntryList";
import {
  BookmarkButton,
  LikeButton,
  ShareButton,
} from "../components/EntryActions";
import { Icon } from "../components/Icon";
import { Link } from "../components/Link";
import { Markdown } from "../components/Markdown";
import { Page } from "../components/Page";
import { Reveal } from "../components/Reveal";
import { TOC, useActiveHeading } from "../components/TOC";
import { adjacent, formatDate, related, type Entry } from "../lib/content";
import { useDocumentTitle, useEscape } from "../lib/hooks";
import { libraryStore, recordVisit, saveProgress } from "../lib/library";
import { getHeadings } from "../lib/markdown";
import { useLocation } from "../lib/router";
import { toast } from "../lib/toast";

const clamp = (n: number) => Math.min(1, Math.max(0, n));

/**
 * 阅读进度的度量：正文顶部到达视口 60% 处记为 0%，正文底部到达视口 40% 处记为 100%。
 * progressToScroll 是它的逆运算，用于“继续阅读”。
 */
const START = 0.6;
const END = 0.4;
function measureProgress(el: HTMLElement) {
  const r = el.getBoundingClientRect();
  const vh = window.innerHeight;
  const start = vh * START;
  return clamp((start - r.top) / (r.height + start - vh * END));
}
function progressToScroll(el: HTMLElement, p: number) {
  const r = el.getBoundingClientRect();
  const vh = window.innerHeight;
  const start = vh * START;
  const den = r.height + start - vh * END;
  return Math.max(0, r.top + window.scrollY - (start - p * den));
}

export function ArticlePage({ entry }: { entry: Entry }) {
  useDocumentTitle(entry.title);
  const { query } = useLocation();
  const section = query.get("s");
  const isPost = entry.kind === "post";

  const proseRef = useRef<HTMLDivElement>(null);
  const recorded = useRef<string | null>(null);
  const [progress, setProgress] = useState(0);
  const [spot, setSpot] = useState(false);
  const [previous] = useState(() => libraryStore.get().history[entry.key]);

  const headings = useMemo(() => getHeadings(entry.body), [entry.body]);
  const active = useActiveHeading(headings);
  const { prev, next } = useMemo(() => adjacent(entry), [entry]);
  const more = useMemo(() => (isPost ? related(entry) : []), [entry, isPost]);

  // 记录阅读历史；如有未读完的进度，给一个可忽略的“继续阅读”提示
  useEffect(() => {
    if (recorded.current === entry.key) return;
    recorded.current = entry.key;
    recordVisit(entry.key);
    if (
      previous &&
      previous.progress > 0.05 &&
      previous.progress < 0.95 &&
      !section
    ) {
      toast(`上次读到 ${Math.round(previous.progress * 100)}%`, {
        label: "继续阅读",
        run: () => {
          const el = proseRef.current;
          if (el)
            window.scrollTo({
              top: progressToScroll(el, previous.progress),
              behavior: "smooth",
            });
        },
      });
    }
  }, [entry.key, previous, section]);

  // 通过 ?s=<heading-id> 直达章节
  useEffect(() => {
    if (!section) return;
    const raf = requestAnimationFrame(() =>
      document.getElementById(section)?.scrollIntoView({ block: "start" }),
    );
    return () => cancelAnimationFrame(raf);
  }, [section]);

  // 滚动进度
  useEffect(() => {
    let raf = 0;
    const update = () => {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(
        () =>
          proseRef.current && setProgress(measureProgress(proseRef.current)),
      );
    };
    update();
    window.addEventListener("scroll", update, { passive: true });
    window.addEventListener("resize", update);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("scroll", update);
      window.removeEventListener("resize", update);
    };
  }, []);

  // 滚动停下后再落盘，避免频繁写 localStorage
  useEffect(() => {
    if (progress <= 0) return;
    const t = window.setTimeout(() => saveProgress(entry.key, progress), 700);
    return () => window.clearTimeout(t);
  }, [progress, entry.key]);

  // 聚光灯阅读：仅点亮视口中线附近的块
  useEffect(() => {
    const root = proseRef.current;
    if (!spot || !root) return;
    const io = new IntersectionObserver(
      (entries) =>
        entries.forEach((e) =>
          e.target.classList.toggle("is-lit", e.isIntersecting),
        ),
      { rootMargin: "-40% 0px -40% 0px" },
    );
    Array.from(root.children).forEach((c) => io.observe(c));
    return () => {
      io.disconnect();
      root
        .querySelectorAll(".is-lit")
        .forEach((n) => n.classList.remove("is-lit"));
    };
  }, [spot]);
  useEscape(() => setSpot(false), spot);

  // 聚光灯状态写到 <html>，让页头 / 页脚 / 目录等 [data-chrome] 区域一并淡出
  useEffect(() => {
    document.documentElement.setAttribute("data-spot", spot ? "on" : "off");
    return () => document.documentElement.removeAttribute("data-spot");
  }, [spot]);

  const toggleSpot = () => {
    setSpot((v) => {
      if (!v) toast("聚光灯阅读已开启 · 按 Esc 退出");
      return !v;
    });
  };

  const backTo = isPost ? "/posts" : "/notes";

  return (
    <Page wide>
      <div className="mx-auto max-w-[var(--reader-width)] xl:grid xl:max-w-none xl:grid-cols-[1fr_var(--reader-width)_1fr]">
        <div aria-hidden="true" className="hidden xl:block" />

        <article className="min-w-0 pt-6 sm:pt-12">
          <div data-chrome>
            <Reveal>
              <Link
                to={backTo}
                className="inline-flex items-center gap-1.5 text-xs text-muted transition-colors hover:text-accent"
              >
                <Icon name="arrow-left" size={14} />
                {isPost ? "全部文章" : "全部笔记"}
              </Link>
            </Reveal>
          </div>

          <header className="mt-8">
            <Reveal index={1}>
              <h1 className="text-3xl font-bold leading-tight tracking-tight text-ink sm:text-4xl">
                {entry.title}
              </h1>
            </Reveal>
            <Reveal
              index={2}
              className="mt-5 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-faint"
            >
              <time dateTime={entry.date}>{formatDate(entry.dateMs)}</time>
              {entry.updated && (
                <>
                  <span aria-hidden="true">·</span>
                  <span>更新于 {entry.updated}</span>
                </>
              )}
              <span aria-hidden="true">·</span>
              <span className="inline-flex items-center gap-1">
                <Icon name="clock" size={12} />
                {entry.minutes} 分钟 · {entry.words} 字
              </span>
            </Reveal>
            {entry.description && (
              <Reveal
                index={3}
                className="mt-6 border-l-2 border-accent pl-4 text-sm leading-7 text-muted"
              >
                {entry.description}
              </Reveal>
            )}
            {entry.tags.length > 0 && (
              <Reveal index={4} className="mt-6 flex flex-wrap gap-2">
                {entry.tags.map((t) => (
                  <TagChip key={t} tag={t} />
                ))}
              </Reveal>
            )}
          </header>

          <Reveal index={5}>
            <div ref={proseRef} className="prose-hush mt-12">
              {entry.slug === "cover-image" && (
                <img
                  src="/cover.webp"
                  alt="Astro 构建壁纸"
                  className="rounded-xl"
                />
              )}
              <Markdown source={entry.body} entryPath={entry.path} />
            </div>
          </Reveal>

          {isPost && (
            <ArticleDock
              entry={entry}
              progress={progress}
              headings={headings}
              activeHeading={active}
              spot={spot}
              onToggleSpot={toggleSpot}
            />
          )}
        </article>
        <div className="min-w-0 xl:col-start-2 xl:row-start-2">
          <footer data-chrome className="mt-20">
            <div
              className="flex items-center gap-4 text-xs text-faint"
              aria-hidden="true"
            >
              <span className="h-px flex-1 bg-line" />
              <span className="tracking-[0.4em]">END</span>
              <span className="h-px flex-1 bg-line" />
            </div>
            <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
              <BookmarkButton entry={entry} />
              <LikeButton entry={entry} />
              <ShareButton entry={entry} />
            </div>
            <p className="mt-4 text-center text-xs text-faint">
              收藏与共鸣只保存在你的设备上，不会被上传
            </p>

            {(prev || next) && (
              <nav
                aria-label="上一篇与下一篇"
                className="mt-16 grid gap-4 sm:grid-cols-2"
              >
                {prev ? (
                  <Link
                    to={prev.path}
                    className="group rounded-xl border border-line p-5 transition-colors hover:border-accent"
                  >
                    <span className="flex items-center gap-1 text-xs text-faint">
                      <Icon name="arrow-left" size={12} /> 较早
                    </span>
                    <span className="mt-2 block font-bold transition-colors group-hover:text-accent">
                      {prev.title}
                    </span>
                  </Link>
                ) : (
                  <span />
                )}
                {next && (
                  <Link
                    to={next.path}
                    className="group rounded-xl border border-line p-5 text-right transition-colors hover:border-accent"
                  >
                    <span className="flex items-center justify-end gap-1 text-xs text-faint">
                      较新 <Icon name="arrow-right" size={12} />
                    </span>
                    <span className="mt-2 block font-bold transition-colors group-hover:text-accent">
                      {next.title}
                    </span>
                  </Link>
                )}
              </nav>
            )}

            {more.length > 0 && (
              <section className="mt-16" aria-labelledby="related">
                <h2
                  id="related"
                  className="mb-5 text-xs uppercase tracking-[0.25em] text-faint"
                >
                  相关阅读
                </h2>
                <ul className="grid gap-4 sm:grid-cols-3">
                  {more.map((p) => (
                    <li key={p.key}>
                      <Link to={p.path} className="group block">
                        <div className="overflow-hidden rounded-lg border border-line">
                          <CoverArt
                            seed={p.slug}
                            className="aspect-[4/3] w-full transition-transform duration-700 ease-[var(--ease-out-expo)] group-hover:scale-105"
                          />
                        </div>
                        <span className="mt-3 block text-sm font-bold leading-snug transition-colors group-hover:text-accent">
                          {p.title}
                        </span>
                        <span className="mt-1 block text-xs text-faint">
                          {p.minutes} 分钟
                        </span>
                      </Link>
                    </li>
                  ))}
                </ul>
              </section>
            )}
          </footer>
          <Comments path={commentPath(entry.path)} />
        </div>

        <aside
          data-chrome
          className="hidden xl:block xl:col-start-3 xl:row-start-1"
          aria-label="目录"
        >
          {headings.length > 0 && (
            <div className="sticky top-28 ml-10 w-44 pt-24">
              <p className="mb-3 text-[11px] uppercase tracking-[0.25em] text-faint">
                目录
              </p>
              <TOC headings={headings} active={active} entryPath={entry.path} />
            </div>
          )}
        </aside>
      </div>

      {/* 顶部阅读进度条 */}
      <div
        aria-hidden="true"
        className="fixed inset-x-0 top-0 z-50 h-0.5"
        data-chrome
      >
        <div
          className="h-full origin-left bg-accent"
          style={{ transform: `scaleX(${progress})` }}
        />
      </div>
    </Page>
  );
}
