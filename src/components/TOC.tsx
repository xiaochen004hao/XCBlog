import { useEffect, useState } from "react";
import type { Heading } from "../lib/markdown";

/** 滚动监听：返回当前阅读位置所属的标题 id */
export function useActiveHeading(headings: readonly Heading[]): string {
  const [active, setActive] = useState(headings[0]?.id ?? "");
  useEffect(() => {
    if (!headings.length) return;
    let raf = 0;
    const compute = () => {
      let current = "";
      for (const h of headings) {
        const el = document.getElementById(h.id);
        if (el && el.getBoundingClientRect().top <= 140) current = h.id;
        else if (el) break;
      }
      setActive(current);
    };
    const onScroll = () => {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(compute);
    };
    compute();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
    };
  }, [headings]);
  return active;
}

export function scrollToHeading(id: string) {
  document.getElementById(id)?.scrollIntoView({ behavior: "smooth", block: "start" });
}

interface TOCProps {
  headings: readonly Heading[];
  active: string;
  entryPath: string;
  onNavigate?: () => void;
}

export function TOC({ headings, active, entryPath, onNavigate }: TOCProps) {
  if (!headings.length) return null;
  return (
    <nav aria-label="文章目录">
      <ul className="relative space-y-0.5 border-l border-line">
        {headings.map((h) => {
          const on = h.id === active;
          return (
            <li key={h.id}>
              <a
                href={`#${entryPath}?s=${encodeURIComponent(h.id)}`}
                onClick={(e) => {
                  e.preventDefault();
                  scrollToHeading(h.id);
                  onNavigate?.();
                }}
                aria-current={on ? "location" : undefined}
                className={`-ml-px block border-l py-1 pr-2 text-[13px] leading-snug transition-all duration-300 ${
                  on ? "border-accent text-fg" : "border-transparent text-faint hover:text-muted"
                }`}
                style={{ paddingLeft: `${0.9 + (h.level - 2) * 0.8}rem` }}
              >
                {h.text}
              </a>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
