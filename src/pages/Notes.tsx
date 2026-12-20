import { BookmarkButton } from "../components/EntryActions";
import { TagChip } from "../components/EntryList";
import { Link } from "../components/Link";
import { Markdown } from "../components/Markdown";
import { Page } from "../components/Page";
import { PageHeader } from "../components/PageHeader";
import { Reveal } from "../components/Reveal";
import { notes } from "../lib/content";
import { useDocumentTitle } from "../lib/hooks";

export function Notes() {
  useDocumentTitle("笔记");
  return (
    <Page>
      <PageHeader eyebrow="Notes" title="笔记">
        没想完的文章，一闪而过的发现。不求结构完整，只要当时的念头是真的。
      </PageHeader>
      <div className="columns-1 gap-6 md:columns-2">
        {notes.map((n, i) => (
          <Reveal key={n.key} index={i % 4} className="mb-6 break-inside-avoid">
            <article className="group rounded-2xl border border-line p-6 transition-colors duration-500 hover:border-accent/60">
              <div className="flex items-center justify-between text-xs text-faint">
                <Link to={n.path} className="transition-colors hover:text-accent">
                  <time dateTime={n.date}>{n.date}</time>
                </Link>
                <BookmarkButton entry={n} variant="dock" />
              </div>
              <h2 className="mt-1 text-lg font-bold">
                <Link to={n.path} className="transition-colors hover:text-accent">
                  {n.title}
                </Link>
              </h2>
              <div className="prose-hush mt-3 !text-[14px] !leading-8">
                <Markdown source={n.body} />
              </div>
              {n.tags.length > 0 && (
                <div className="mt-5 flex flex-wrap gap-2">
                  {n.tags.map((t) => (
                    <TagChip key={t} tag={t} />
                  ))}
                </div>
              )}
            </article>
          </Reveal>
        ))}
      </div>
    </Page>
  );
}
