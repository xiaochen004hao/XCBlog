import { useState } from "react";
import { EntryList } from "../components/EntryList";
import { Icon } from "../components/Icon";
import { Link } from "../components/Link";
import { Page } from "../components/Page";
import { PageHeader } from "../components/PageHeader";
import { Reveal } from "../components/Reveal";
import { allEntries, tags } from "../lib/content";
import { useDocumentTitle } from "../lib/hooks";
import { NotFound } from "./NotFound";

export function Tags() {
  useDocumentTitle("标签");
  const [hover, setHover] = useState<string | null>(null);
  const max = Math.max(...tags.map((t) => t.total), 1);

  return (
    <Page>
      <PageHeader eyebrow="Tags" title="标签">
        {tags.length} 个主题。字越大，相关内容越多——也可以到
        <Link to="/atlas" className="u-link mx-1">星图</Link>
        里看它们如何彼此相连。
      </PageHeader>
      <ul className="flex flex-wrap items-baseline gap-x-8 gap-y-5">
        {tags.map((t, i) => (
          <Reveal as="li" key={t.name} index={Math.min(i, 8)}>
            <Link
              to={`/tags/${encodeURIComponent(t.name)}`}
              onPointerEnter={() => setHover(t.name)}
              onPointerLeave={() => setHover(null)}
              className={`group inline-flex items-baseline gap-1.5 font-bold transition-all duration-500 ease-[var(--ease-out-expo)] hover:text-accent ${
                hover && hover !== t.name ? "opacity-30" : ""
              }`}
              style={{ fontSize: `${1.1 + (t.total / max) * 1.6}rem` }}
            >
              <span className="text-accent/60">#</span>
              {t.name}
              <sup className="text-[0.55em] font-normal text-faint">{t.total}</sup>
            </Link>
          </Reveal>
        ))}
      </ul>
    </Page>
  );
}

export function TagDetail({ tag }: { tag: string }) {
  useDocumentTitle(`#${tag}`);
  const items = allEntries.filter((e) => e.tags.includes(tag));
  if (!items.length) return <NotFound />;
  return (
    <Page>
      <PageHeader eyebrow="Tag" title={`#${tag}`}>
        共 {items.length} 篇相关内容（文章与笔记）。
      </PageHeader>
      <EntryList items={items} groupByYear={false} />
      <Link to="/tags" className="mt-4 inline-flex items-center gap-1.5 text-xs text-muted transition-colors hover:text-accent">
        <Icon name="arrow-left" size={14} /> 所有标签
      </Link>
    </Page>
  );
}
