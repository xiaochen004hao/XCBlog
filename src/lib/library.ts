import { createStore, isRecord, useStore } from "./storage";

/**
 * 本地阅读空间：收藏 / 共鸣 / 阅读历史 / 阅读足迹。
 * 所有数据仅存在当前浏览器的 localStorage，可导出 / 导入 / 清除。
 * 条目键格式：`post/<slug>` 或 `note/<slug>`。
 */
export interface HistoryEntry {
  firstAt: number;
  lastAt: number;
  progress: number; // 0..1
  visits: number;
}

export interface Library {
  bookmarks: Record<string, number>;
  likes: Record<string, number>;
  history: Record<string, HistoryEntry>;
  days: Record<string, number>; // YYYY-MM-DD -> 当天阅读次数
}

const empty: Library = { bookmarks: {}, likes: {}, history: {}, days: {} };

const num = (v: unknown, fallback = 0) => (typeof v === "number" && Number.isFinite(v) ? v : fallback);

function numberMap(raw: unknown): Record<string, number> {
  const out: Record<string, number> = {};
  if (isRecord(raw)) for (const [k, v] of Object.entries(raw)) if (typeof v === "number" && Number.isFinite(v)) out[k] = v;
  return out;
}

function sanitize(raw: unknown): Library {
  if (!isRecord(raw)) return empty;
  const history: Record<string, HistoryEntry> = {};
  if (isRecord(raw.history)) {
    for (const [k, v] of Object.entries(raw.history)) {
      if (!isRecord(v)) continue;
      history[k] = {
        firstAt: num(v.firstAt),
        lastAt: num(v.lastAt),
        progress: Math.min(1, Math.max(0, num(v.progress))),
        visits: Math.max(1, Math.round(num(v.visits, 1))),
      };
    }
  }
  return { bookmarks: numberMap(raw.bookmarks), likes: numberMap(raw.likes), history, days: numberMap(raw.days) };
}

export const libraryStore = createStore<Library>("xc:library", empty, sanitize);
export const useLibrary = () => useStore(libraryStore);

export const dayKey = (ms: number) => {
  const d = new Date(ms);
  const p = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
};

function toggle(map: Record<string, number>, key: string): Record<string, number> {
  const next = { ...map };
  if (key in next) delete next[key];
  else next[key] = Date.now();
  return next;
}

export const toggleBookmark = (key: string) => libraryStore.update((l) => ({ ...l, bookmarks: toggle(l.bookmarks, key) }));
export const toggleLike = (key: string) => libraryStore.update((l) => ({ ...l, likes: toggle(l.likes, key) }));

export function recordVisit(key: string) {
  const now = Date.now();
  libraryStore.update((l) => {
    const prev = l.history[key];
    const day = dayKey(now);
    return {
      ...l,
      history: {
        ...l.history,
        [key]: prev
          ? { ...prev, lastAt: now, visits: prev.visits + 1 }
          : { firstAt: now, lastAt: now, progress: 0, visits: 1 },
      },
      days: { ...l.days, [day]: (l.days[day] ?? 0) + 1 },
    };
  });
}

export function saveProgress(key: string, progress: number) {
  const p = Math.min(1, Math.max(0, progress));
  const entry = libraryStore.get().history[key];
  if (!entry || Math.abs(entry.progress - p) < 0.01) return;
  libraryStore.update((l) => ({ ...l, history: { ...l.history, [key]: { ...entry, progress: p, lastAt: Date.now() } } }));
}

export function removeFrom(section: "bookmarks" | "likes" | "history", key: string) {
  libraryStore.update((l) => {
    const copy = { ...l[section] } as Record<string, unknown>;
    delete copy[key];
    return { ...l, [section]: copy } as Library;
  });
}

export const clearLibrary = () => libraryStore.set(empty);

export function exportLibrary(): string {
  return JSON.stringify({ app: "xc-hush", version: 1, exportedAt: new Date().toISOString(), data: libraryStore.get() }, null, 2);
}

/** 合并导入：并集 + 取较新 / 较大值。返回是否成功 */
export function importLibrary(text: string): boolean {
  try {
    const parsed: unknown = JSON.parse(text);
    const payload = isRecord(parsed) && isRecord(parsed.data) ? parsed.data : parsed;
    if (!isRecord(payload)) return false;
    const incoming = sanitize(payload);
    libraryStore.update((cur) => {
      const history = { ...cur.history };
      for (const [k, v] of Object.entries(incoming.history)) {
        const old = history[k];
        history[k] = old
          ? { firstAt: Math.min(old.firstAt, v.firstAt), lastAt: Math.max(old.lastAt, v.lastAt), progress: Math.max(old.progress, v.progress), visits: Math.max(old.visits, v.visits) }
          : v;
      }
      const days = { ...cur.days };
      for (const [k, v] of Object.entries(incoming.days)) days[k] = Math.max(days[k] ?? 0, v);
      return { bookmarks: { ...incoming.bookmarks, ...cur.bookmarks }, likes: { ...incoming.likes, ...cur.likes }, history, days };
    });
    return true;
  } catch {
    return false;
  }
}
