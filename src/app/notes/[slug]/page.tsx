import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import Comments from "@/components/Comments";
import { fmtDate, getNotes } from "@/lib/content";
import { renderMarkdown } from "@/lib/markdown";

type Props = { params: Promise<{ slug: string }> };

export const generateStaticParams = () => getNotes().map((p) => ({ slug: p.slug }));
export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  return { title: getNotes().find((n) => n.slug === slug)?.title };
}

export default async function Note({ params }: Props) {
  const { slug } = await params;
  const note = getNotes().find((n) => n.slug === slug);
  if (!note) notFound();
  const { html } = await renderMarkdown(note.body);
  return (
    <article className="narrow page">
      <p className="kicker px">{fmtDate(note.date)}</p>
      <h1 className="h-page" style={{ fontSize: "clamp(32px,5vw,52px)", marginBottom: 48 }}>{note.title}</h1>
      <div className="prose" dangerouslySetInnerHTML={{ __html: html }} />
      <p style={{ marginTop: 56 }}><Link href="/notes" className="btn">← 返回笔记</Link></p>
      <Comments key={slug} path={`/notes/${slug}/`} />
    </article>
  );
}
