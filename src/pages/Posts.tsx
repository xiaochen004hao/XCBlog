import { useMemo, useState } from "react";
import { EntryList } from "../components/EntryList";
import { Icon } from "../components/Icon";
import { Page } from "../components/Page";
import { PageHeader } from "../components/PageHeader";
import { posts, siteStats } from "../lib/content";
import { useDocumentTitle } from "../lib/hooks";

export function Posts() {
  useDocumentTitle("文章");
  const [q, setQ] = useState("");
  const [tag, setTag] = useState<string | null>(null);
  const [oldFirst, setOldFirst] = useState(false);

  const postTags = useMemo(() => {
    const m = new Map<string, number>();
    posts.forEach((p) => p.tags.forEach((t) => m.set(t, (m.get(t) ?? 0) + 1)));
    return [...m.entries()].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0], "zh-CN"));
  }, []);

  const items = useMemo(() => {
    const term = q.trim().toLowerCase();
    const list = posts.filter(
      (p) =>
        (!tag || p.tags.includes(tag)) &&
        (!term || p.title.toLowerCase().includes(term) || p.description.toLowerCase().includes(term) || p.tags.some((t) => t.toLowerCase().includes(term))),
    );
    return oldFirst ? [...list].reverse() : list;
  }, [q, tag, oldFirst]);

  return (
    <Page>
      <PageHeader eyebrow="Writing" title="文章">
        共 {siteStats.posts} 篇长文。适合完整阅读的教程、实践与思考，按时间倒序排列。
      </PageHeader>

      <div className="mb-10 space-y-4">
        <div className="flex items-center gap-3">
          <label className="group relative flex-1">
            <span className="sr-only">筛选文章</span>
            <Icon name="search" size={16} className="absolute left-4 top-1/2 -translate-y-1/2 text-faint transition-colors group-focus-within:text-accent" />
            <input
              type="search"
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="按标题、摘要、标签筛选…"
              className="h-11 w-full rounded-full border border-line bg-transparent pl-11 pr-4 text-sm outline-none transition-colors placeholder:text-faint focus:border-accent"
            />
          </label>
          <button
            type="button"
            onClick={() => setOldFirst((v) => !v)}
            className="h-11 shrink-0 rounded-full border border-line px-4 text-xs text-muted transition-colors hover:border-accent hover:text-accent"
            aria-label={`排序：${oldFirst ? "最早优先" : "最新优先"}，点击切换`}
          >
            {oldFirst ? "最早 ↑" : "最新 ↓"}
          </button>
        </div>

        <div className="flex flex-wrap gap-2" role="group" aria-label="按标签筛选">
          {[null, ...postTags.map(([t]) => t)].map((t) => {
            const on = t === tag;
            return (
              <button
                key={t ?? "all"}
                type="button"
                aria-pressed={on}
                onClick={() => setTag(t)}
                className={`rounded-full border px-3 py-1 text-xs transition-all duration-300 ${
                  on ? "border-accent bg-accent text-bg" : "border-line text-muted hover:border-accent hover:text-accent"
                }`}
              >
                {t ? `#${t}` : "全部"}
              </button>
            );
          })}
        </div>
      </div>

      {items.length ? (
        <EntryList items={items} />
      ) : (
        <div className="fade-in rounded-2xl border border-dashed border-line py-20 text-center text-sm text-muted">
          <p>没有符合条件的文章</p>
          <button
            type="button"
            className="mt-3 text-accent underline-offset-4 hover:underline"
            onClick={() => {
              setQ("");
              setTag(null);
            }}
          >
            清除筛选
          </button>
        </div>
      )}
    </Page>
  );
}
