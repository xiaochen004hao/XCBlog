import { usePreview } from "./Preview";
import { useState } from "react";
import type { Entry } from "../lib/content";
import { useFinePointer } from "../lib/hooks";
import { useLibrary } from "../lib/library";
import { CoverArt } from "./CoverArt";
import { Icon } from "./Icon";
import { Link } from "./Link";
import { Reveal } from "./Reveal";

export function TagChip({
  tag,
  className = "",
}: {
  tag: string;
  className?: string;
}) {
  return (
    <Link
      to={`/tags/${encodeURIComponent(tag)}`}
      className={`inline-flex whitespace-nowrap items-center rounded-full border border-line px-2.5 py-0.5 text-xs text-muted transition-colors hover:border-accent hover:text-accent ${className}`}
    >
      <span className="mr-0.5 text-accent/70">#</span>
      {tag}
    </Link>
  );
}

interface EntryListProps {
  items: readonly Entry[];
  groupByYear?: boolean;
}

/**
 * 文章列表。精细指针设备上，悬停某一行会出现跟随鼠标的封面预览卡，
 * 帮助在不离开列表的前提下快速辨认内容。
 */
export function EntryList({ items, groupByYear = true }: EntryListProps) {
  const library = useLibrary();
  const fine = useFinePointer();
  const preview = usePreview();
  const [hover, setHover] = useState<Entry | null>(null);
  const groups: { year: string; items: Entry[] }[] = [];
  for (const e of items) {
    const year = groupByYear ? e.date.slice(0, 4) : "";
    const last = groups[groups.length - 1];
    if (last && last.year === year) last.items.push(e);
    else groups.push({ year, items: [e] });
  }

  let n = 0;
  return (
    <div>
      {groups.map((g) => (
        <section key={g.year || "all"} className="mb-10">
          {g.year && (
            <Reveal>
              <h2 className="mb-2 flex items-baseline gap-3 text-xs tracking-widest text-faint">
                <span className="text-2xl font-bold text-fg/20">{g.year}</span>
                <span>{g.items.length} 篇</span>
              </h2>
            </Reveal>
          )}
          <ul className="divide-y divide-line border-y border-line">
            {g.items.map((e) => {
              const read = library.history[e.key];
              const saved = e.key in library.bookmarks;
              return (
                <Reveal as="li" key={e.key} index={Math.min(n++, 6)}>
                  <Link
                    to={e.path}
                    className="entry-row group"
                    onPointerEnter={() => fine && setHover(e)}
                    onPointerMove={fine ? preview.move : undefined}
                    onPointerLeave={preview.hide}
                  >
                    <span className="thumb">
                      <CoverArt
                        seed={e.slug}
                        className="h-full w-full transition-transform duration-500 group-hover:scale-110"
                      />
                    </span>
                    <span className="min-w-0">
                      <strong className="line-clamp-2 transition-colors group-hover:text-accent">
                        {e.title}
                      </strong>
                      <span className="row-meta">
                        <time>{e.date.replace(/-/g, ".")}</time>
                        <b>·</b>
                        <span>{e.minutes} 分钟阅读</span>
                        {e.tags.slice(0, 2).map((t) => (
                          <span className="mini-tag" key={t}>
                            # {t}
                          </span>
                        ))}
                      </span>
                    </span>
                    <span className="flex items-center gap-2 text-xs text-faint">
                      {saved && (
                        <Icon
                          name="bookmark"
                          size={14}
                          filled
                          className="text-accent"
                        />
                      )}
                      {read && read.progress > 0.05 && (
                        <span>{Math.round(read.progress * 100)}%</span>
                      )}
                      <Icon
                        name="arrow-up-right"
                        size={19}
                        className="transition-transform group-hover:text-accent group-hover:-translate-y-1"
                      />
                    </span>
                  </Link>
                </Reveal>
              );
            })}
          </ul>
        </section>
      ))}

      {fine &&
        preview.render(
          hover && (
            <>
              <CoverArt seed={hover.slug} className="aspect-video w-full" />
              <p>{hover.description || hover.title}</p>
            </>
          ),
        )}
    </div>
  );
}
