import type { Metadata } from "next";
import StarMap, { type MapNode } from "@/components/StarMap";
import { getNotes, getPosts, getTags } from "@/lib/content";
import { site } from "@/lib/site";

export const metadata: Metadata = { title: "星图" };

export default function MapPage() {
  const tags = getTags();
  const nodes: MapNode[] = [
    { id: "me", label: site.author, kind: "me", href: "/about", links: [] },
    ...tags.map(([t, n]): MapNode => ({ id: `t:${t}`, label: `#${t}`, kind: "tag", href: `/tags/${encodeURIComponent(t)}`, links: ["me"], meta: `${n} 篇文章` })),
    ...getPosts().map((p): MapNode => ({ id: p.slug, label: p.title, kind: "post", href: `/posts/${p.slug}`, links: p.tags.length ? p.tags.map((t) => `t:${t}`) : ["me"], meta: "文章" })),
    ...getNotes().map((p): MapNode => ({ id: `n:${p.slug}`, label: p.title, kind: "note", href: `/notes/${p.slug}`, links: ["me"], meta: "笔记" })),
  ];
  return <StarMap nodes={nodes} />;
}
