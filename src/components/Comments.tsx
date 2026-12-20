import { useEffect, useRef, useState } from "react";

export function Comments({ path }: { path: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const [attempt, retry] = useState(0);
  const [status, set] = useState("waiting");
  useEffect(() => {
    const el = ref.current!;
    let alive = true,
      instance: { destroy: () => void } | undefined;
    const observer = new IntersectionObserver(
      async ([view]) => {
        if (!view.isIntersecting || !alive) return;
        observer.disconnect();
        try {
          if (!document.querySelector("#waline-css")) {
            const link = document.createElement("link");
            link.rel = "stylesheet";
            link.id = "waline-css";
            link.href = "/waline.css";
            document.head.append(link);
          }
          const src = "/waline.js";
          const { init } = await import(/* @vite-ignore */ src);
          if (!alive) return;
          instance = init({
            el,
            path,
            serverURL: "https://waline.xc4h.qzz.io",
            lang: "zh-CN",
            dark: 'html[data-theme="dark"]',
            emoji: false,
            login: "disable",
            locale: { placeholder: "写下你的想法…" },
          });
          set("ready");
        } catch {
          if (alive) set("failed");
        }
      },
      { rootMargin: "360px" },
    );
    observer.observe(el);
    return () => {
      alive = false;
      observer.disconnect();
      instance?.destroy();
    };
  }, [path, attempt]);
  return (
    <section className="comments" data-chrome>
      <h2>评论区</h2>
      <div ref={ref} />
      {status === "waiting" && <p>正在加载评论…</p>}
      {status === "failed" && (
        <button
          className="text-accent"
          onClick={() => {
            set("waiting");
            retry((a) => a + 1);
          }}
        >
          评论加载失败，点击重试
        </button>
      )}
    </section>
  );
}
