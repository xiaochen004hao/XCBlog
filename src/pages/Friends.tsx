import { useMemo, useState } from "react";
import { Icon } from "../components/Icon";
import { ExternalLink } from "../components/Link";
import { Page } from "../components/Page";
import { PageHeader } from "../components/PageHeader";
import { Reveal } from "../components/Reveal";
import { useDocumentTitle } from "../lib/hooks";
import data from "../friends.json";
import { usePreview } from "../components/Preview";
import { Comments } from "../components/Comments";
const friends = data.categories[0].links.map((f, i) => ({
  ...f,
  avatar: i === 0 ? "/icon-light.svg" : f.avatar,
  siteshot: i === 0 ? "/siteshot.png" : i === 1 ? "/liushen.png" : f.siteshot,
}));
type Friend = (typeof friends)[number];

function Avatar({ friend }: { friend: Friend }) {
  const [failed, setFailed] = useState(false);
  if (!friend.avatar || failed) {
    return (
      <span
        className="grid size-12 shrink-0 place-items-center rounded-full bg-soft text-lg font-bold text-accent"
        aria-hidden="true"
      >
        {Array.from(friend.name)[0]}
      </span>
    );
  }
  return (
    <img
      src={friend.avatar}
      alt=""
      loading="lazy"
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className="size-12 shrink-0 rounded-full border border-line object-cover"
    />
  );
}

export function Friends() {
  useDocumentTitle("友人");
  const [over, setOver] = useState<Friend>();
  const preview = usePreview();
  // 每次进入随机排序，不偏袒任何一位朋友（挂载时确定一次，避免重渲染抖动）
  const list = useMemo(() => [...friends].sort(() => Math.random() - 0.5), []);
  return (
    <Page>
      <PageHeader eyebrow="Friends" title="友人">
        一些常去串门的小站。顺序每次随机，不分先后。
      </PageHeader>
      <ul className="grid gap-5 sm:grid-cols-2">
        {list.map((f, i) => (
          <Reveal as="li" key={f.url} index={i % 4}>
            <ExternalLink
              href={f.url}
              onPointerEnter={() => setOver(f)}
              onPointerMove={preview.move}
              onPointerLeave={preview.hide}
              className="group flex h-full items-center gap-4 rounded-2xl border border-line p-5 transition-all duration-500 ease-[var(--ease-out-expo)] hover:-translate-y-1 hover:border-accent"
              data-cursor="访问"
            >
              <Avatar friend={f} />
              <span className="min-w-0 flex-1">
                <span className="block truncate font-bold transition-colors group-hover:text-accent">
                  {f.name}
                </span>
                <span className="mt-0.5 line-clamp-2 block text-xs leading-5 text-muted">
                  {f.description}
                </span>
              </span>
              <Icon
                name="arrow-up-right"
                size={16}
                className="text-faint transition-all duration-500 group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-accent"
              />
            </ExternalLink>
          </Reveal>
        ))}
      </ul>
      {preview.render(
        over && (
          <div key={over.url}>
            {over.siteshot ? (
              <img
                className="aspect-video w-full object-cover"
                alt=""
                src={over.siteshot}
              />
            ) : (
              <div className="flex h-28 items-center justify-center gap-3 bg-soft">
                <Avatar friend={over} />
                {over.name}
              </div>
            )}
            <p>{new URL(over.url).hostname}</p>
          </div>
        ),
      )}
      <Comments path="/friends/" />
    </Page>
  );
}
