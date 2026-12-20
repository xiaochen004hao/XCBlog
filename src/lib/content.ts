import { parseFrontmatter } from "./frontmatter";

/**
 * 内容层（等价于 Astro 的 Content Collections）。
 * 文章位于 src/content/post/*.md，笔记位于 src/content/note/*.md，文件名即 slug。
 * 构建期通过 import.meta.glob 读取，并做 schema 校验：缺字段的条目会被跳过并在控制台告警，
 * `draft: true` 的条目在生产构建中被过滤。
 */
export type Kind = "post" | "note";

export interface Entry {
  kind: Kind;
  slug: string;
  key: string; // `${kind}/${slug}`
  title: string;
  description: string;
  date: string; // ISO yyyy-mm-dd
  dateMs: number;
  updated?: string;
  tags: string[];
  pinned: boolean;
  body: string;
  words: number;
  minutes: number;
  path: string; // 路由路径
}

const postFiles = import.meta.glob("../content/post/*.md", { query: "?raw", import: "default", eager: true }) as Record<string, string>;
const noteFiles = import.meta.glob("../content/note/*.md", { query: "?raw", import: "default", eager: true }) as Record<string, string>;

export function measure(body: string): { words: number; minutes: number } {
  const plain = body.replace(/```[\s\S]*?```/g, " ");
  const cjk = (plain.match(/[\u3400-\u9fff]/g) ?? []).length;
  const latin = (plain.match(/[A-Za-z0-9_]+/g) ?? []).length;
  return { words: cjk + latin, minutes: Math.max(1, Math.ceil(cjk / 450 + latin / 220)) };
}

function build(kind: Kind, files: Record<string, string>): Entry[] {
  const out: Entry[] = [];
  for (const [file, raw] of Object.entries(files)) {
    const slug = file.split("/").pop()!.replace(/\.md$/, "");
    const { data, body } = parseFrontmatter(raw);
    const title = typeof data.title === "string" ? data.title : "";
    const date = typeof data.date === "string" ? data.date : "";
    const dateMs = Date.parse(date);
    if (!title || Number.isNaN(dateMs)) {
      console.warn(`[content] 已跳过 ${file}：缺少有效的 title 或 date`);
      continue;
    }
    if (data.draft === true && import.meta.env.PROD) continue;
    const { words, minutes } = measure(body);
    out.push({
      kind,
      slug,
      key: `${kind}/${slug}`,
      title,
      description: typeof data.description === "string" ? data.description : "",
      date,
      dateMs,
      updated: typeof data.updated === "string" ? data.updated : undefined,
      tags: Array.isArray(data.tags) ? [...new Set(data.tags)] : [],
      pinned: data.pinned === true,
      body,
      words,
      minutes,
      path: `/${kind === "post" ? "posts" : "notes"}/${slug}`,
    });
  }
  return out.sort((a, b) => b.dateMs - a.dateMs || a.slug.localeCompare(b.slug));
}

export const posts: readonly Entry[] = build("post", postFiles);
export const notes: readonly Entry[] = build("note", noteFiles);
export const allEntries: readonly Entry[] = [...posts, ...notes].sort((a, b) => b.dateMs - a.dateMs);

const byKey = new Map(allEntries.map((e) => [e.key, e]));
export const getEntry = (key: string) => byKey.get(key);
export const getPost = (slug: string) => byKey.get(`post/${slug}`);
export const getNote = (slug: string) => byKey.get(`note/${slug}`);

export interface TagInfo {
  name: string;
  posts: number;
  notes: number;
  total: number;
}

export const tags: readonly TagInfo[] = (() => {
  const map = new Map<string, TagInfo>();
  for (const e of allEntries) {
    for (const t of e.tags) {
      const info = map.get(t) ?? { name: t, posts: 0, notes: 0, total: 0 };
      if (e.kind === "post") info.posts++;
      else info.notes++;
      info.total++;
      map.set(t, info);
    }
  }
  return [...map.values()].sort((a, b) => b.total - a.total || a.name.localeCompare(b.name, "zh-CN"));
})();

export function related(entry: Entry, limit = 3): Entry[] {
  return posts
    .filter((p) => p.key !== entry.key)
    .map((p) => ({ p, score: p.tags.filter((t) => entry.tags.includes(t)).length }))
    .filter((x) => x.score > 0)
    .sort((a, b) => b.score - a.score || b.p.dateMs - a.p.dateMs)
    .slice(0, limit)
    .map((x) => x.p);
}

export function adjacent(entry: Entry): { prev?: Entry; next?: Entry } {
  const list = entry.kind === "post" ? posts : notes;
  const i = list.findIndex((e) => e.key === entry.key);
  // 列表按时间倒序：i+1 是更早的一篇，i-1 是更新的一篇
  return { prev: list[i + 1], next: list[i - 1] };
}

/* ---------- 全文检索 ---------- */
interface Indexed {
  entry: Entry;
  title: string;
  tags: string;
  desc: string;
  body: string;
}

const index: Indexed[] = allEntries.map((entry) => ({
  entry,
  title: entry.title.toLowerCase(),
  tags: entry.tags.join(" ").toLowerCase(),
  desc: entry.description.toLowerCase(),
  body: entry.body.replace(/[`*#>_~]/g, "").replace(/\s+/g, " ").toLowerCase(),
}));

export interface SearchHit {
  entry: Entry;
  score: number;
  snippet: string;
}

export function search(query: string, limit = 8): SearchHit[] {
  const terms = query.toLowerCase().split(/\s+/).filter(Boolean);
  if (!terms.length) return [];
  const hits: SearchHit[] = [];
  for (const it of index) {
    let score = 0;
    let ok = true;
    for (const t of terms) {
      const s =
        (it.title.includes(t) ? 10 : 0) + (it.tags.includes(t) ? 6 : 0) + (it.desc.includes(t) ? 3 : 0) + (it.body.includes(t) ? 1 : 0);
      if (!s) {
        ok = false;
        break;
      }
      score += s;
    }
    if (!ok) continue;
    let snippet = it.entry.description;
    const at = it.body.indexOf(terms[0]);
    if (at >= 0 && !it.title.includes(terms[0])) {
      const start = Math.max(0, at - 24);
      const plain = it.entry.body.replace(/[`*#>_~]/g, "").replace(/\s+/g, " ");
      snippet = `${start > 0 ? "…" : ""}${plain.slice(start, at + 70)}…`;
    }
    hits.push({ entry: it.entry, score, snippet });
  }
  return hits.sort((a, b) => b.score - a.score || b.entry.dateMs - a.entry.dateMs).slice(0, limit);
}

/* ---------- 日期 ---------- */
// frontmatter 日期按 UTC 解析，格式化同样使用 UTC，避免时区造成“差一天”
const longFmt = new Intl.DateTimeFormat("zh-CN", { year: "numeric", month: "long", day: "numeric", timeZone: "UTC" });
export const formatDate = (ms: number) => longFmt.format(ms);
export const isoShort = (e: Entry) => e.date.slice(0, 10);

export const siteStats = {
  posts: posts.length,
  notes: notes.length,
  words: allEntries.reduce((n, e) => n + e.words, 0),
  tags: tags.length,
};
