import { useState, type CSSProperties } from "react";
import { copyText } from "../lib/clipboard";
import type { Entry } from "../lib/content";
import { toggleBookmark, toggleLike, useLibrary } from "../lib/library";
import { navigate } from "../lib/router";
import { toast } from "../lib/toast";
import { prefersReducedMotion } from "../lib/theme";
import { Icon } from "./Icon";

type Variant = "dock" | "full";

const base = {
  dock: "grid size-10 place-items-center rounded-full transition-colors hover:bg-soft",
  full: "flex h-10 items-center gap-2 rounded-full border border-line px-4 text-sm transition-colors hover:border-accent",
} as const;

export function BookmarkButton({ entry, variant = "full" }: { entry: Entry; variant?: Variant }) {
  const saved = entry.key in useLibrary().bookmarks;
  const onClick = () => {
    toggleBookmark(entry.key);
    if (!saved) toast("已收藏到本地阅读空间", { label: "查看", run: () => navigate("/library") });
    else toast("已取消收藏");
  };
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={saved}
      aria-label={saved ? "取消收藏" : "收藏"}
      data-cursor={saved ? "已收藏" : "收藏"}
      className={`${base[variant]} ${saved ? "text-accent" : "text-muted"}`}
    >
      <Icon name="bookmark" filled={saved} className={saved ? "heart-pop" : ""} />
      {variant === "full" && (saved ? "已收藏" : "收藏")}
    </button>
  );
}

export function LikeButton({ entry, variant = "full" }: { entry: Entry; variant?: Variant }) {
  const liked = entry.key in useLibrary().likes;
  const [burst, setBurst] = useState<number | null>(null);

  const onClick = () => {
    if (!liked && !prefersReducedMotion()) {
      const id = Date.now();
      setBurst(id);
      window.setTimeout(() => setBurst((b) => (b === id ? null : b)), 800);
    }
    toggleLike(entry.key);
  };

  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={liked}
      aria-label={liked ? "取消共鸣" : "产生共鸣"}
      data-cursor={liked ? "已共鸣" : "共鸣"}
      className={`relative ${base[variant]} ${liked ? "text-accent" : "text-muted"}`}
    >
      <Icon name="heart" filled={liked} className={liked ? "heart-pop" : ""} />
      {variant === "full" && (liked ? "已共鸣" : "共鸣")}
      {burst !== null &&
        Array.from({ length: 9 }, (_, i) => {
          const angle = (i / 9) * Math.PI * 2;
          const dist = 26 + (i % 3) * 8;
          return (
            <span
              key={`${burst}-${i}`}
              className="burst-dot"
              style={{ "--dx": `${Math.cos(angle) * dist}px`, "--dy": `${Math.sin(angle) * dist}px` } as CSSProperties}
            />
          );
        })}
    </button>
  );
}

export function ShareButton({ entry, variant = "full" }: { entry: Entry; variant?: Variant }) {
  const onClick = async () => {
    const url = `${location.origin}${location.pathname}#${entry.path}`;
    if (typeof navigator.share === "function") {
      try {
        await navigator.share({ title: entry.title, text: entry.description, url });
        return;
      } catch (err) {
        if ((err as DOMException).name === "AbortError") return;
      }
    }
    toast((await copyText(url)) ? "链接已复制" : "复制失败，请手动复制地址栏");
  };
  return (
    <button type="button" onClick={onClick} aria-label="分享" data-cursor="分享" className={`${base[variant]} text-muted`}>
      <Icon name="link" />
      {variant === "full" && "分享"}
    </button>
  );
}
