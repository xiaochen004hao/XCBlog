import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { PostRows } from "@/components/Listing";
import { getPosts, getTags } from "@/lib/content";

type Props = { params: Promise<{ tag: string }> };

const decode = (s: string) => {
  try {
    return decodeURIComponent(s);
  } catch {
    return s;
  }
};

export const generateStaticParams = () => getTags().map(([tag]) => ({ tag }));
export async function generateMetadata({ params }: Props): Promise<Metadata> {
  return { title: `#${decode((await params).tag)}` };
}

export default async function Tag({ params }: Props) {
  const tag = decode((await params).tag);
  const posts = getPosts().filter((p) => p.tags.includes(tag));
  if (!posts.length) notFound();
  return (
    <div className="wrap page">
      <p className="kicker px">Tag · {posts.length}</p>
      <h1 className="h-page">#{tag}</h1>
      <div className="chips" style={{ marginTop: 32 }}>
        <Link href="/posts" className="chip">全部</Link>
        {getTags().map(([t, n]) => (
          <Link key={t} href={`/tags/${encodeURIComponent(t)}`} className="chip" style={t === tag ? { background: "var(--accent)", borderColor: "var(--accent)", color: "var(--bg)" } : undefined}>#{t} <sup>{n}</sup></Link>
        ))}
      </div>
      <div style={{ marginTop: 64 }}>
        <PostRows posts={posts} />
      </div>
    </div>
  );
}
