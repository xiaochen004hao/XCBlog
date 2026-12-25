import type { Metadata } from "next";
import Link from "next/link";
import { fmtDate, getNotes } from "@/lib/content";

export const metadata: Metadata = { title: "笔记" };

export default function Notes() {
  return (
    <div className="wrap page">
      <p className="kicker px">Notebook</p>
      <h1 className="h-page">笔记</h1>
      <p className="lead">更短、更精炼的碎片记录。</p>
      <div className="notes" style={{ marginTop: 64 }}>
        {getNotes().map((n) => (
          <Link key={n.slug} href={`/notes/${n.slug}`} className="note" data-reveal>
            <span className="px accent" style={{ fontSize: 11 }}>{fmtDate(n.date)}</span>
            <h3>{n.title}</h3>
            <p>{n.description || n.body.replace(/!?\[([^\]]*)\]\([^)]*\)|[#>*`_]/g, "$1").trim().slice(0, 140)}</p>
          </Link>
        ))}
      </div>
    </div>
  );
}
