"use client";

import { useEffect, useMemo, useRef, useState } from "react";

type Item = { title: string; href: string; type: string; text: string };

export default function Palette() {
  const [open, setOpen] = useState(false);
  const [items, setItems] = useState<Item[] | null>(null);
  const [error, setError] = useState(false);
  const [q, setQ] = useState("");
  const [sel, setSel] = useState(0);
  const list = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setOpen((o) => !o);
      } else if (e.key === "Escape") setOpen(false);
    };
    const show = () => setOpen(true);
    addEventListener("keydown", key);
    addEventListener("xc:search", show);
    return () => {
      removeEventListener("keydown", key);
      removeEventListener("xc:search", show);
    };
  }, []);

  useEffect(() => {
    if (!open) return;
    setQ("");
    setSel(0);
    window.__lenis?.stop();
    const opener = document.activeElement as HTMLElement | null;
    return () => {
      window.__lenis?.start();
      opener?.focus?.({ preventScroll: true });
    };
  }, [open]);

  // keep the keyboard selection visible
  useEffect(() => {
    list.current?.querySelector('[aria-selected="true"]')?.scrollIntoView({ block: "nearest" });
  }, [sel]);

  // separate effect so the arriving index never wipes what you've already typed
  useEffect(() => {
    if (!open || items) return;
    setError(false);
    fetch("/api/search")
      .then((r) => (r.ok ? r.json() : Promise.reject()))
      .then(setItems)
      .catch(() => setError(true));
  }, [open, items]);

  const results = useMemo(() => {
    const s = q.trim().toLowerCase();
    return (items ?? []).filter((i) => !s || (i.title + " " + i.text).toLowerCase().includes(s)).slice(0, 12);
  }, [items, q]);

  if (!open) return null;
  const pick = (i?: Item) => {
    if (!i) return;
    setOpen(false);
    dispatchEvent(new CustomEvent("xc:go", { detail: i.href }));
  };
  return (
    <div className="palette" role="dialog" aria-modal="true" aria-label="搜索" onClick={(e) => e.target === e.currentTarget && setOpen(false)}>
      <div className="palette-box" data-lenis-prevent>
        <input
          autoFocus
          aria-label="搜索"
          value={q}
          placeholder="搜索文章、笔记、页面…"
          onChange={(e) => {
            setQ(e.target.value);
            setSel(0);
          }}
          onKeyDown={(e) => {
            if (e.nativeEvent.isComposing) return;
            if (e.key === "Tab") e.preventDefault();
            if (e.key === "ArrowDown" || e.key === "ArrowUp") {
              e.preventDefault();
              setSel((s) => (s + (e.key === "ArrowDown" ? 1 : -1) + results.length) % Math.max(1, results.length));
            }
            if (e.key === "Enter") pick(results[sel]);
          }}
        />
        <div ref={list} className="palette-list" role="listbox">
          {results.map((r, i) => (
            <button key={r.href} type="button" role="option" aria-selected={i === sel} onMouseEnter={() => setSel(i)} onClick={() => pick(r)}>
              <span>{r.title}</span>
              <small className="px">{r.type}</small>
            </button>
          ))}
          {!results.length && <p className="cm-empty">{error ? "搜索索引加载失败，请关闭后重试" : items ? "这片区块里什么都没有…" : "正在读取索引…"}</p>}
        </div>
        <p className="palette-foot px">↑↓ SELECT · ENTER OPEN · ESC CLOSE</p>
      </div>
    </div>
  );
}
