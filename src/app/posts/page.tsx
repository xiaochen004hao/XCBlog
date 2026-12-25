import type { Metadata } from "next";
import Link from "next/link";
import { PostRows } from "@/components/Listing";
import { getPosts, getTags } from "@/lib/content";

export const metadata: Metadata = { title: "文章" };

export default function Posts() {
  const posts = getPosts();
  const years = [...new Set(posts.map((p) => p.date.slice(0, 4)))];
  return (
    <div className="wrap page">
      <p className="kicker px">Archive · {posts.length}</p>
      <h1 className="h-page">文章</h1>
      <div className="chips" style={{ marginTop: 32 }}>
        <Link href="/posts" className="chip" aria-current="page" style={{ background: "var(--accent)", borderColor: "var(--accent)", color: "var(--bg)" }}>全部</Link>
        {getTags().map(([t, n]) => (
          <Link key={t} href={`/tags/${encodeURIComponent(t)}`} className="chip">#{t} <sup>{n}</sup></Link>
        ))}
      </div>
      {years.map((y) => (
        <section key={y} style={{ marginTop: 80 }}>
          <h2 className="px accent" style={{ fontSize: "clamp(36px,6vw,64px)", opacity: 0.5, marginBottom: 12 }} data-reveal>{y}</h2>
          <PostRows posts={posts.filter((p) => p.date.startsWith(y))} />
        </section>
      ))}
    </div>
  );
}
