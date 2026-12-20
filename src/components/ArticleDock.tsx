import { useState } from "react";
import type { Entry } from "../lib/content";
import { useClickOutside, useEscape, useScrollY } from "../lib/hooks";
import type { Heading } from "../lib/markdown";
import { BookmarkButton, LikeButton, ShareButton } from "./EntryActions";
import { Icon } from "./Icon";
import { ReadingSettings } from "./ReadingSettings";
import { TOC } from "./TOC";

interface DockProps {
  entry: Entry;
  progress: number;
  headings: readonly Heading[];
  activeHeading: string;
  spot: boolean;
  onToggleSpot: () => void;
}

type Panel = "toc" | "settings" | null;

/** 底部悬浮工具坞：阅读进度环、目录、收藏、共鸣、聚光灯、分享、阅读偏好 */
export function ArticleDock({
  entry,
  progress,
  headings,
  activeHeading,
  spot,
  onToggleSpot,
}: DockProps) {
  const y = useScrollY();
  const [panel, setPanel] = useState<Panel>(null);
  const visible = y > 90 || progress > 0.95;
  const close = () => setPanel(null);
  const ref = useClickOutside<HTMLDivElement>(close, panel !== null);
  useEscape(close, panel !== null);

  const pct = Math.round(progress * 100);
  const C = 2 * Math.PI * 15;
  const toggle = (p: Exclude<Panel, null>) =>
    setPanel((cur) => (cur === p ? null : p));
  const btn =
    "grid size-10 place-items-center rounded-full text-muted transition-colors hover:bg-soft hover:text-fg";

  return (
    <div
      ref={ref}
      inert={!visible}
      className={`reading-dock sticky bottom-5 mt-12 z-40 flex justify-center px-4 transition-all duration-700 ease-[var(--ease-out-expo)] ${
        visible
          ? "translate-y-0 opacity-100"
          : "pointer-events-none translate-y-8 opacity-0"
      }`}
    >
      <div className="relative">
        {panel && (
          <div
            className="dock-panel pop-in absolute bottom-full left-1/2 mb-3 w-72 -translate-x-1/2 rounded-2xl border border-line bg-bg/95 p-5 shadow-2xl shadow-black/10 backdrop-blur-md"
            role="dialog"
            aria-label={panel === "toc" ? "目录" : "阅读偏好"}
          >
            {panel === "toc" ? (
              <div className="max-h-[50vh] overflow-y-auto">
                <TOC
                  headings={headings}
                  active={activeHeading}
                  entryPath={entry.path}
                  onNavigate={close}
                />
              </div>
            ) : (
              <ReadingSettings />
            )}
          </div>
        )}

        <div className="flex items-center gap-0.5 rounded-full border border-line bg-bg/85 p-1.5 shadow-lg shadow-black/5 backdrop-blur-md">
          <button
            type="button"
            onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}
            className="relative grid size-10 place-items-center rounded-full transition-colors hover:bg-soft"
            aria-label={`阅读进度 ${pct}%，点击回到顶部`}
            data-cursor="回顶部"
          >
            <svg
              viewBox="0 0 36 36"
              className="absolute inset-0 size-10 -rotate-90"
              aria-hidden="true"
            >
              <circle
                cx="18"
                cy="18"
                r="15"
                fill="none"
                stroke="var(--c-line)"
                strokeWidth="2"
              />
              <circle
                cx="18"
                cy="18"
                r="15"
                fill="none"
                stroke="var(--c-accent)"
                strokeWidth="2"
                strokeLinecap="round"
                strokeDasharray={C}
                strokeDashoffset={C * (1 - progress)}
              />
            </svg>
            <span className="relative text-[10px] font-bold tabular-nums">
              {pct}
            </span>
          </button>

          {headings.length > 0 && (
            <button
              type="button"
              onClick={() => toggle("toc")}
              className={`${btn} xl:hidden`}
              aria-expanded={panel === "toc"}
              aria-label="目录"
            >
              <Icon name="list" />
            </button>
          )}
          <BookmarkButton entry={entry} variant="dock" />
          <LikeButton entry={entry} variant="dock" />
          <ShareButton entry={entry} variant="dock" />
          <span className="mx-1 h-5 w-px bg-line" aria-hidden="true" />
          <button
            type="button"
            onClick={onToggleSpot}
            aria-pressed={spot}
            aria-label="聚光灯阅读"
            data-cursor="聚光灯"
            className={`${btn} ${spot ? "text-accent" : ""}`}
          >
            <Icon name="focus" />
          </button>
          <button
            type="button"
            onClick={() => toggle("settings")}
            className={`${btn} ${panel === "settings" ? "text-accent" : ""}`}
            aria-expanded={panel === "settings"}
            aria-label="阅读偏好"
            data-cursor="Aa"
          >
            <Icon name="type" />
          </button>
        </div>
      </div>
    </div>
  );
}
