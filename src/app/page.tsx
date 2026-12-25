import Link from "next/link";
import VoxelCreeper from "@/components/VoxelCreeper";
import { PostCard, PostRows } from "@/components/Listing";
import { fmtDate, getNotes, getPosts, getTags } from "@/lib/content";
import { friends, site, socials } from "@/lib/site";

export default function Home() {
  const posts = getPosts();
  const notes = getNotes();
  const pinned = posts.filter((p) => p.pinned).slice(0, 3);
  const stats: [number, string][] = [[posts.length, "篇文章 POSTS"], [notes.length, "条笔记 NOTES"], [getTags().length, "个标签 TAGS"], [friends.length - 1, "位友人 ALLIES"]];

  return (
    <div className="wrap">
      <section className="hero">
        <div>
          <p className="kicker px">{site.author}</p>
          <h1>
            <span>Hello</span> <span>World!<i className="caret" /></span>
          </h1>
          <p className="hero-intro">嗨，我是 <strong className="accent">{site.author}</strong>，{site.intro}</p>
          <div className="hero-actions">
            <Link href="/posts" className="btn solid">阅读文章 →</Link>
            {socials.map((s) => (
              <a key={s.name} className="btn" href={s.href} target="_blank" rel="noreferrer me">{s.name}</a>
            ))}
          </div>
        </div>
        <VoxelCreeper />
        <div className="scroll-cue px" aria-hidden="true"><i />SCROLL</div>
      </section>

      <div className="rule" />
      <div className="stats">
        {stats.map(([n, l], i) => (
          <div key={l} data-reveal style={{ ["--d" as string]: `${i * 80}ms` }}>
            <b className="px">{String(n).padStart(2, "0")}</b>
            <span>{l}</span>
          </div>
        ))}
      </div>
      <div className="rule" />

      {pinned.length > 0 && (
        <section className="section">
          <div className="sec-head" data-reveal><div><p className="kicker px">Pinned</p><h2>置顶文章</h2></div></div>
          <div className="cards">{pinned.map((p, i) => <PostCard key={p.slug} post={p} delay={i * 100} />)}</div>
        </section>
      )}

      <section className="section">
        <div className="sec-head" data-reveal>
          <div><p className="kicker px">Recent</p><h2>最近文章</h2></div>
          <Link href="/posts" className="btn">全部文章</Link>
        </div>
        <PostRows posts={posts.slice(0, 6)} />
      </section>

      {notes.length > 0 && (
        <section className="section">
          <div className="sec-head" data-reveal>
            <div><p className="kicker px">Notes</p><h2>随手笔记</h2></div>
            <Link href="/notes" className="btn">全部笔记</Link>
          </div>
          <div className="notes">
            {notes.slice(0, 5).map((n) => (
              <Link key={n.slug} href={`/notes/${n.slug}`} className="note" data-reveal>
                <span className="px accent" style={{ fontSize: 11 }}>{fmtDate(n.date)}</span>
                <h3>{n.title}</h3>
                <p>{n.description || n.body.replace(/!?\[([^\]]*)\]\([^)]*\)|[#>*`_]/g, "$1").trim().slice(0, 90)}</p>
              </Link>
            ))}
          </div>
        </section>
      )}

      <section className="section" data-reveal>
        <Link href="/map" className="portal">
          <p className="px">STAR MAP</p>
          <h2>走进知识星图</h2>
          <span className="btn" style={{ background: "#25eaea", color: "#031616" }}>启程 →</span>
        </Link>
      </section>
    </div>
  );
}
