import { useMemo, useRef, useState } from "react";
import { CoverArt } from "../components/CoverArt";
import { Icon } from "../components/Icon";
import { Link } from "../components/Link";
import { Page } from "../components/Page";
import { PageHeader } from "../components/PageHeader";
import { Reveal } from "../components/Reveal";
import { getEntry } from "../lib/content";
import { useDocumentTitle } from "../lib/hooks";
import { clearLibrary, dayKey, exportLibrary, importLibrary, removeFrom, useLibrary, type Library as LibraryData } from "../lib/library";
import { toast } from "../lib/toast";

type Tab = "bookmarks" | "history" | "likes";
const tabs: { id: Tab; label: string; empty: string }[] = [
  { id: "bookmarks", label: "我的收藏", empty: "还没有收藏。阅读时点击书签图标，就能把喜欢的内容留在这台设备上。" },
  { id: "history", label: "阅读历史", empty: "还没有阅读记录。去读一篇文章吧，进度会自动保存。" },
  { id: "likes", label: "产生共鸣", empty: "还没有共鸣。读到触动你的内容时，点一下心形图标。" },
];

const WEEKS = 26;

function buildHeatmap(days: LibraryData["days"]) {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const start = new Date(today);
  start.setDate(start.getDate() - (WEEKS * 7 - 1) - today.getDay()); // 对齐到周日
  const cells: { key: string; count: number; future: boolean }[] = [];
  for (let d = new Date(start); d <= new Date(today.getTime() + (6 - today.getDay()) * 864e5); d.setDate(d.getDate() + 1)) {
    const key = dayKey(d.getTime());
    cells.push({ key, count: days[key] ?? 0, future: d > today });
  }
  // 连续阅读天数：从今天（或昨天）向前数
  let streak = 0;
  const cursor = new Date(today);
  if (!days[dayKey(cursor.getTime())]) cursor.setDate(cursor.getDate() - 1);
  while (days[dayKey(cursor.getTime())]) {
    streak++;
    cursor.setDate(cursor.getDate() - 1);
  }
  return { cells, streak, active: Object.values(days).filter((n) => n > 0).length };
}

const level = (n: number) => (n === 0 ? 0 : n < 2 ? 1 : n < 4 ? 2 : n < 7 ? 3 : 4);
const levelClass = ["bg-soft", "bg-accent/25", "bg-accent/45", "bg-accent/70", "bg-accent"];

export function LibraryPage() {
  useDocumentTitle("阅读空间");
  const lib = useLibrary();
  const [tab, setTab] = useState<Tab>("bookmarks");
  const [confirmClear, setConfirmClear] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  const heat = useMemo(() => buildHeatmap(lib.days), [lib.days]);

  const rows = useMemo(() => {
    const source: [string, number][] =
      tab === "history"
        ? Object.entries(lib.history).map(([k, v]) => [k, v.lastAt] as [string, number])
        : Object.entries(lib[tab]);
    return source.sort((a, b) => b[1] - a[1]).map(([key, at]) => ({ key, at, entry: getEntry(key) }));
  }, [lib, tab]);

  const counts: Record<Tab, number> = {
    bookmarks: Object.keys(lib.bookmarks).length,
    history: Object.keys(lib.history).length,
    likes: Object.keys(lib.likes).length,
  };

  const onExport = () => {
    const blob = new Blob([exportLibrary()], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `xc-hush-library-${dayKey(Date.now())}.json`;
    a.click();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    toast("已导出 JSON");
  };

  const onImport = async (file: File | undefined) => {
    if (!file) return;
    const ok = importLibrary(await file.text());
    toast(ok ? "导入成功，已与本地数据合并" : "导入失败：文件格式不正确");
    if (fileRef.current) fileRef.current.value = "";
  };

  const onClear = () => {
    if (!confirmClear) {
      setConfirmClear(true);
      window.setTimeout(() => setConfirmClear(false), 3500);
      return;
    }
    clearLibrary();
    setConfirmClear(false);
    toast("本地记录已清空");
  };

  const active = tabs.find((t) => t.id === tab)!;
  const fmt = new Intl.DateTimeFormat("zh-CN", { month: "numeric", day: "numeric" });

  return (
    <Page>
      <PageHeader eyebrow="Library" title="我的阅读空间">
        没有账号，没有追踪。收藏、阅读进度与共鸣只保存在当前浏览器；清除浏览器数据会同时移除它们，你也可以随时导出备份。
      </PageHeader>

      <Reveal className="mb-12 rounded-2xl border border-line p-6">
        <div className="mb-4 flex flex-wrap items-baseline justify-between gap-2">
          <h2 className="text-xs uppercase tracking-[0.25em] text-faint">阅读足迹 · 近 {WEEKS} 周</h2>
          <p className="text-xs text-muted">
            共 <b className="text-fg">{heat.active}</b> 天 · 连续 <b className="text-accent">{heat.streak}</b> 天
          </p>
        </div>
        <div className="scrollbar-none overflow-x-auto pb-1">
          <div className="grid w-max grid-flow-col grid-rows-7 gap-[3px]" role="img" aria-label={`近 ${WEEKS} 周共阅读 ${heat.active} 天，当前连续 ${heat.streak} 天`}>
            {heat.cells.map((c) => (
              <span
                key={c.key}
                title={c.future ? undefined : `${c.key}：${c.count} 次阅读`}
                className={`size-3 rounded-[3px] transition-transform hover:scale-150 ${c.future ? "opacity-0" : levelClass[level(c.count)]}`}
              />
            ))}
          </div>
        </div>
      </Reveal>

      <div className="grid gap-10 md:grid-cols-[13rem_1fr]">
        <aside className="space-y-8">
          <div role="tablist" aria-label="阅读记录类型" className="flex gap-2 md:flex-col md:gap-1">
            {tabs.map((t) => (
              <button
                key={t.id}
                role="tab"
                type="button"
                aria-selected={tab === t.id}
                onClick={() => setTab(t.id)}
                className={`flex flex-1 items-center justify-between rounded-xl px-4 py-2.5 text-left text-sm transition-colors md:flex-none ${
                  tab === t.id ? "bg-soft font-bold text-fg" : "text-muted hover:bg-soft/60 hover:text-fg"
                }`}
              >
                {t.label}
                <span className="text-xs tabular-nums text-faint">{counts[t.id]}</span>
              </button>
            ))}
          </div>

          <div className="hidden space-y-2 md:block">
            <p className="px-1 text-[11px] uppercase tracking-widest text-faint">数据</p>
            <DataButtons onExport={onExport} onImport={() => fileRef.current?.click()} onClear={onClear} confirm={confirmClear} />
          </div>
        </aside>

        <section role="tabpanel" aria-label={active.label}>
          {rows.length === 0 ? (
            <div className="fade-in rounded-2xl border border-dashed border-line px-6 py-20 text-center">
              <Icon name="bookmark" size={28} className="mx-auto text-faint" />
              <p className="mx-auto mt-4 max-w-xs text-sm text-muted">{active.empty}</p>
              <Link to="/posts" className="mt-6 inline-flex rounded-full bg-ink px-5 py-2 text-sm font-bold text-bg">
                去发现内容
              </Link>
            </div>
          ) : (
            <ul className="divide-y divide-line border-y border-line">
              {rows.map(({ key, at, entry }) => (
                <li key={key} className="fade-in group flex items-center gap-4 py-4">
                  {entry ? (
                    <>
                      <div className="hidden w-20 shrink-0 overflow-hidden rounded-lg border border-line sm:block">
                        <CoverArt seed={entry.slug} className="aspect-[4/3] w-full" />
                      </div>
                      <Link to={entry.path} className="min-w-0 flex-1">
                        <span className="block truncate font-bold transition-colors group-hover:text-accent">{entry.title}</span>
                        <span className="mt-1 block text-xs text-faint">
                          {entry.kind === "post" ? "文章" : "笔记"} · {fmt.format(at)}
                          {tab === "history" && lib.history[key] && ` · 读到 ${Math.round(lib.history[key].progress * 100)}% · ${lib.history[key].visits} 次`}
                        </span>
                        {tab === "history" && lib.history[key] && (
                          <span className="mt-2 block h-0.5 w-full max-w-48 overflow-hidden rounded bg-line">
                            <span className="block h-full bg-accent" style={{ width: `${lib.history[key].progress * 100}%` }} />
                          </span>
                        )}
                      </Link>
                    </>
                  ) : (
                    <p className="min-w-0 flex-1 truncate text-sm text-faint">已下线的内容 · {key}</p>
                  )}
                  <button
                    type="button"
                    onClick={() => removeFrom(tab, key)}
                    className="grid size-9 shrink-0 place-items-center rounded-full text-faint transition-colors hover:bg-soft hover:text-accent"
                    aria-label={`移除 ${entry?.title ?? key}`}
                  >
                    <Icon name="x" size={16} />
                  </button>
                </li>
              ))}
            </ul>
          )}

          <div className="mt-10 space-y-2 md:hidden">
            <p className="text-[11px] uppercase tracking-widest text-faint">数据</p>
            <DataButtons onExport={onExport} onImport={() => fileRef.current?.click()} onClear={onClear} confirm={confirmClear} />
          </div>
        </section>
      </div>

      <input ref={fileRef} type="file" accept="application/json,.json" className="hidden" onChange={(e) => void onImport(e.target.files?.[0])} />
    </Page>
  );
}

function DataButtons({ onExport, onImport, onClear, confirm }: { onExport: () => void; onImport: () => void; onClear: () => void; confirm: boolean }) {
  const b = "flex h-10 w-full items-center gap-2 rounded-xl border border-line px-4 text-xs text-muted transition-colors hover:border-accent hover:text-accent";
  return (
    <div className="flex flex-wrap gap-2 md:flex-col">
      <button type="button" onClick={onExport} className={`${b} md:w-full`}>
        <Icon name="download" size={14} /> 导出 JSON
      </button>
      <button type="button" onClick={onImport} className={b}>
        <Icon name="upload" size={14} /> 导入并合并
      </button>
      <button type="button" onClick={onClear} className={`${b} ${confirm ? "!border-accent !bg-accent !text-bg" : ""}`}>
        <Icon name="trash" size={14} /> {confirm ? "再点一次确认清空" : "清空本地记录"}
      </button>
    </div>
  );
}
