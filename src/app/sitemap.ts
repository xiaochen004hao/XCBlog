import type { MetadataRoute } from "next";
import { getNotes, getPosts, getTags } from "@/lib/content";
import { nav, site } from "@/lib/site";

export default function sitemap(): MetadataRoute.Sitemap {
  const url = (path: string) => new URL(path, site.url).href;
  return [
    ...nav.map((n) => ({ url: url(n.href) })),
    ...[...getPosts(), ...getNotes()].map((e) => ({ url: url(`/${e.kind}s/${e.slug}`), lastModified: e.updated ?? e.date })),
    ...getTags().map(([t]) => ({ url: url(`/tags/${encodeURIComponent(t)}`) })),
  ];
}
