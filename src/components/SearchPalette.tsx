import { Fragment, useEffect, useMemo, useRef, useState, type KeyboardEvent, type ReactNode } from "react";
import { posts, search } from "../lib/content";
import { useScrollLock } from "../lib/hooks";
import { navigate } from "../lib/router";
import { settingsStore } from "../lib/settings";
import { nextThemeMode, setTheme } from "../lib/theme";
import { Icon, type IconName } from "./Icon";

interface Item {
  id: string;
  title: string;
  sub?: string;
  icon: IconName;
  meta?: string;
  run: () => void;
}

const escapeRe = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

function Mark({ text, terms }: { text: string; terms: string[] }) {
  if (!terms.length) return <>{text}</>;
  const parts = text.split(new RegExp(`(${terms.map(escapeRe).join("|")})`, "gi"));
  const lower = new Set(terms.map((t) => t.toLowerCase()));
  return (
    <>
      {parts.map((p, i) =>
        lower.has(p.toLowerCase()) ? (
          <mark key={i} className="rounded-sm bg-accent/15 text-accent">
            {p}
          </mark>
        ) : (
          <Fragment key={i}>{p}</Fragment>
        ),
      )}
    </>
  );
}

export function SearchPalette({ onClose }: { onClose: () => void }) {
  const [query, setQuery] = useState("");
  const [active, setActive] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);
  const listRef = useRef<HTMLUListElement>(null);
  useScrollLock(true);

  useEffect(() => {
    const prev = document.activeElement as HTMLElement | null;
    inputRef.current?.focus();
    return () => prev?.focus?.();
  }, []);

  const go = (path: string) => {
    onClose();
    navigate(path);
  };

  const items = useMemo<Item[]>(() => {
    const q = query.trim();
    if (q) {
      return search(q, 10).map((h) => ({
        id: h.entry.key,
        title: h.entry.title,
        sub: h.snippet,
        icon: h.entry.kind === "post" ? "list" : "corner",
        meta: h.entry.kind === "post" ? "文章" : "笔记",
        run: () => go(h.entry.path),
      }));
    }
    const randomPost = () => go(posts[Math.floor(Math.random() * posts.length)]?.path ?? "/posts");
    return [
      { id: "random", title: "随机读一篇", sub: "让好奇心决定下一站", icon: "shuffle", meta: "动作", run: randomPost },
      { id: "library", title: "我的阅读空间", sub: "收藏 · 历史 · 共鸣", icon: "bookmark", meta: "前往", run: () => go("/library") },
      { id: "atlas", title: "知识星图", sub: "沿着标签漫游", icon: "tag", meta: "前往", run: () => go("/atlas") },
      {
        id: "theme",
        title: "切换主题",
        sub: "跟随系统 → 浅色 → 深色",
        icon: "sun",
        meta: "动作",
        run: () => {
          onClose();
          setTheme(nextThemeMode(settingsStore.get().theme));
        },
      },
      ...posts.slice(0, 4).map<Item>((p) => ({ id: p.key, title: p.title, sub: p.description, icon: "list", meta: "最新", run: () => go(p.path) })),
    ];
    // go/onClose 为稳定语义函数，仅在 query 变化时重建列表
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [query]);

  useEffect(() => {
    listRef.current?.querySelector<HTMLElement>('[aria-selected="true"]')?.scrollIntoView({ block: "nearest" });
  }, [active, items]);

  const terms = query.trim().split(/\s+/).filter(Boolean);

  const onKeyDown = (e: KeyboardEvent) => {
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setActive((a) => (items.length ? (a + 1) % items.length : 0));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setActive((a) => (items.length ? (a - 1 + items.length) % items.length : 0));
    } else if (e.key === "Enter") {
      e.preventDefault();
      items[active]?.run();
    } else if (e.key === "Escape") {
      e.preventDefault();
      onClose();
    } else if (e.key === "Tab") {
      e.preventDefault(); // 焦点保持在输入框，方向键负责导航
    }
  };

  return (
    <div className="fixed inset-0 z-[80]" role="dialog" aria-modal="true" aria-label="搜索">
      <div className="fade-in absolute inset-0 bg-bg/70 backdrop-blur-md" onClick={onClose} />
      <div
        className="drop-in relative mx-auto mt-[10vh] w-[min(92vw,40rem)] overflow-hidden rounded-2xl border border-line bg-bg shadow-2xl shadow-black/10"
        onKeyDown={onKeyDown}
      >
        <div className="flex items-center gap-3 border-b border-line px-5">
          <Icon name="search" className="shrink-0 text-faint" />
          <input
            ref={inputRef}
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setActive(0);
            }}
            role="combobox"
            aria-expanded="true"
            aria-controls="search-results"
            aria-activedescendant={items[active] ? `search-item-${active}` : undefined}
            placeholder="搜索文章、笔记、标签…"
            className="h-14 w-full bg-transparent text-base outline-none placeholder:text-faint"
            autoComplete="off"
            spellCheck={false}
          />
          <kbd className="rounded border border-line px-1.5 text-[11px] leading-5 text-faint">ESC</kbd>
        </div>

        <ul ref={listRef} id="search-results" role="listbox" className="max-h-[50vh] overflow-y-auto p-2">
          {items.length === 0 && (
            <li className="px-4 py-10 text-center text-sm text-muted">
              没有找到“{query}”相关内容
              <span className="mt-1 block text-xs text-faint">试试更短的关键词，或浏览标签</span>
            </li>
          )}
          {!query && <li className="px-3 pb-1 pt-2 text-[11px] uppercase tracking-widest text-faint">快捷操作 · 最新</li>}
          {items.map((it, i) => (
            <li
              key={it.id}
              id={`search-item-${i}`}
              role="option"
              aria-selected={i === active}
              onMouseMove={() => active !== i && setActive(i)}
              onClick={it.run}
              className={`flex items-start gap-3 rounded-xl px-3 py-2.5 transition-colors ${i === active ? "bg-soft" : ""}`}
            >
              <span className={`mt-0.5 grid size-7 shrink-0 place-items-center rounded-lg border border-line ${i === active ? "text-accent" : "text-muted"}`}>
                <Icon name={it.icon} size={15} />
              </span>
              <span className="min-w-0 flex-1">
                <span className="block truncate text-sm font-bold">
                  <Mark text={it.title} terms={terms} />
                </span>
                {it.sub && (
                  <span className="mt-0.5 line-clamp-2 block text-xs text-muted">
                    <Mark text={it.sub} terms={terms} />
                  </span>
                )}
              </span>
              {it.meta && <span className="mt-1 shrink-0 text-[11px] text-faint">{it.meta}</span>}
            </li>
          ))}
        </ul>

        <div className="flex items-center justify-between border-t border-line px-5 py-2.5 text-[11px] text-faint">
          <span className="flex gap-3">
            <Hint>↑↓ 选择</Hint>
            <Hint>↵ 打开</Hint>
          </span>
          <span>{query ? `${items.length} 条结果` : "输入以搜索全文"}</span>
        </div>
      </div>
    </div>
  );
}

const Hint = ({ children }: { children: ReactNode }) => <span>{children}</span>;
