import matter from "gray-matter";
import fs from "node:fs";
import path from "node:path";

export type Entry = {
  slug: string;
  kind: "post" | "note";
  title: string;
  description: string;
  date: string;
  updated?: string;
  tags: string[];
  pinned: boolean;
  draft: boolean;
  cover?: { src: string; alt: string };
  aiSummary?: string;
  aiModel?: string;
  minutes: number;
  words: number;
  body: string;
};

const iso = (v: unknown) => (v ? new Date(v as string).toISOString() : undefined);

function read(dir: "posts" | "notes"): Entry[] {
  const root = path.join(process.cwd(), "content", dir);
  if (!fs.existsSync(root)) return [];
  return fs
    .readdirSync(root)
    .filter((f) => f.endsWith(".md"))
    .map((file) => {
      const { data, content } = matter(fs.readFileSync(path.join(root, file), "utf8"));
      const cjk = (content.match(/[\u4e00-\u9fff]/g) || []).length;
      const latin = (content.replace(/[\u4e00-\u9fff]/g, " ").match(/[A-Za-z0-9]+/g) || []).length;
      return {
        slug: file.replace(/\.md$/, ""),
        kind: dir === "posts" ? "post" : "note",
        title: String(data.title ?? file),
        description: String(data.description ?? ""),
        date: iso(data.publishDate) ?? new Date(0).toISOString(),
        updated: iso(data.updatedDate),
        tags: (data.tags as string[] | undefined) ?? [],
        pinned: Boolean(data.pinned),
        draft: Boolean(data.draft),
        cover: data.coverImage as Entry["cover"],
        aiSummary: data.aiSummary as string | undefined,
        aiModel: data.aiModel as string | undefined,
        minutes: Math.max(1, Math.round(cjk / 400 + latin / 220)),
        words: cjk + latin,
        body: content,
      } satisfies Entry;
    })
    .filter((e) => !(e.draft && process.env.NODE_ENV === "production"))
    .sort((a, b) => b.date.localeCompare(a.date));
}

export const getPosts = () => read("posts");
export const getNotes = () => read("notes");

export function getTags() {
  const map = new Map<string, number>();
  for (const p of getPosts()) for (const t of p.tags) map.set(t, (map.get(t) ?? 0) + 1);
  return [...map.entries()].sort((a, b) => b[1] - a[1]);
}

export const fmtDate = (d: string) =>
  new Date(d).toLocaleDateString("zh-CN", { year: "numeric", month: "2-digit", day: "2-digit", timeZone: "UTC" }).replaceAll("/", ".");
