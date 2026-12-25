import Link from "next/link";
import { fmtDate, type Entry } from "@/lib/content";
import { voxelSvg } from "@/lib/voxel";

export function Cover({ post, className = "" }: { post: Entry; className?: string }) {
  if (post.cover)
    return (
      <div className={`cover ${className}`}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={post.cover.src} alt={post.cover.alt} loading={className.includes("art-cover") ? "eager" : "lazy"} decoding="async" />
      </div>
    );
  return <div className={`cover ${className}`} dangerouslySetInnerHTML={{ __html: voxelSvg(post.slug) }} />;
}

export function PostRows({ posts }: { posts: Entry[] }) {
  return (
    <div className="rows">
      {posts.map((p, i) => (
        <Link
          key={p.slug}
          href={`/posts/${p.slug}`}
          className="row"
          data-reveal
          style={{ ["--d" as string]: `${Math.min(i, 6) * 60}ms` }}
          data-peek={p.cover ? undefined : p.slug}
          data-peek-img={p.cover?.src}
          data-peek-label={`${p.minutes} MIN · ${p.tags.join(" / ")}`}
        >
          <time className="px" dateTime={p.date}>{fmtDate(p.date)}</time>
          <div style={{ minWidth: 0 }}>
            <h3>{p.title}</h3>
            <p>{p.description}</p>
          </div>
          <span className="go" aria-hidden="true">→</span>
        </Link>
      ))}
    </div>
  );
}

export function PostCard({ post, delay = 0 }: { post: Entry; delay?: number }) {
  return (
    <Link href={`/posts/${post.slug}`} className="card" data-reveal style={{ ["--d" as string]: `${delay}ms` }}>
      <div className="corners">
        <Cover post={post} />
      </div>
      <div className="meta mono"><span>{fmtDate(post.date)}</span><span>{post.minutes} 分钟</span>{post.tags.slice(0, 3).map((t) => <span key={t}>#{t}</span>)}</div>
      <h3 style={{ marginTop: 8 }}>{post.title}</h3>
      <p>{post.description}</p>
    </Link>
  );
}
