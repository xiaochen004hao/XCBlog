import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { AiSummary, PostTools, Toc } from "@/components/Article";
import Comments from "@/components/Comments";
import { Cover } from "@/components/Listing";
import { fmtDate, getPosts } from "@/lib/content";
import { renderMarkdown } from "@/lib/markdown";

type Props = { params: Promise<{ slug: string }> };

export const generateStaticParams = () => getPosts().map((p) => ({ slug: p.slug }));
export const revalidate = 3600;

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const p = getPosts().find((x) => x.slug === slug);
  return p ? { title: p.title, description: p.description } : {};
}

export default async function Post({ params }: Props) {
  const { slug } = await params;
  const posts = getPosts();
  const i = posts.findIndex((p) => p.slug === slug);
  if (i < 0) notFound();
  const post = posts[i];
  const { html, headings } = await renderMarkdown(post.body);
  const newer = posts[i - 1], older = posts[i + 1];

  return (
    <article className="wrap page">
      <header className="art-head">
        <div className="chips">
          {post.tags.map((t) => <Link key={t} href={`/tags/${encodeURIComponent(t)}`} className="chip">#{t}</Link>)}
        </div>
        <h1>{post.title}</h1>
        <div className="meta mono">
          <span>{fmtDate(post.date)}</span>
          {post.updated && <span>更新于 {fmtDate(post.updated)}</span>}
          {post.words > 0 && <span>{post.words} 字 · {post.minutes} 分钟</span>}
          <span data-views>— 次阅读</span>
        </div>
      </header>
      <div data-reveal>
        <Cover post={post} className="art-cover" />
      </div>
      <div className="art-grid">
        <Toc headings={headings} />
        <div className="art-main">
          {post.aiSummary && <AiSummary text={post.aiSummary} model={post.aiModel} />}
          <div className="prose" dangerouslySetInnerHTML={{ __html: html }} />
          <nav className="pager" aria-label="上一篇和下一篇">
            {older ? <Link href={`/posts/${older.slug}`}><small className="px">← PREV</small><span>{older.title}</span></Link> : <i />}
            {newer && <Link href={`/posts/${newer.slug}`}><small className="px">NEXT →</small><span>{newer.title}</span></Link>}
          </nav>
          {/* same path format as the previous Astro site, so existing comments carry over */}
          <Comments key={slug} path={`/posts/${slug}/`} />
        </div>
        <PostTools key={slug} slug={slug} title={post.title} headings={headings} />
      </div>
    </article>
  );
}
