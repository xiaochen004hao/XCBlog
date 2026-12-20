import {
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";
import Lenis from "lenis";
import { CursorHalo } from "./components/CursorHalo";
import { Footer } from "./components/Footer";
import { Header } from "./components/Header";
import { SearchPalette } from "./components/SearchPalette";
import { Toaster } from "./components/Toaster";
import { getNote, getPost } from "./lib/content";
import { useLocation } from "./lib/router";
import { applyReaderSettings, useSettings } from "./lib/settings";
import { applyTheme, watchSystemTheme } from "./lib/theme";
import { About } from "./pages/About";
import { ArticlePage } from "./pages/ArticlePage";
import { Atlas } from "./pages/Atlas";
import { Friends } from "./pages/Friends";
import { Home } from "./pages/Home";
import { LibraryPage } from "./pages/Library";
import { NotFound } from "./pages/NotFound";
import { Notes } from "./pages/Notes";
import { Posts } from "./pages/Posts";
import { TagDetail, Tags } from "./pages/Tags";

/** 路由表：path -> 页面。文章 / 笔记 / 标签详情通过前缀匹配 */
function resolveRoute(path: string): ReactNode {
  switch (path) {
    case "/":
      return <Home />;
    case "/posts":
      return <Posts />;
    case "/notes":
      return <Notes />;
    case "/tags":
      return <Tags />;
    case "/atlas":
      return <Atlas />;
    case "/library":
      return <LibraryPage />;
    case "/friends":
      return <Friends />;
    case "/about":
      return <About />;
  }
  const [, section, slug, ...rest] = path.split("/");
  if (!slug || rest.length) return <NotFound />;
  if (section === "posts") {
    const post = getPost(slug);
    return post ? <ArticlePage key={post.key} entry={post} /> : <NotFound />;
  }
  if (section === "notes") {
    const note = getNote(slug);
    return note ? <ArticlePage key={note.key} entry={note} /> : <NotFound />;
  }
  if (section === "tags") return <TagDetail key={slug} tag={slug} />;
  return <NotFound />;
}

const isTyping = (t: EventTarget | null) =>
  t instanceof HTMLElement &&
  (t.isContentEditable || ["INPUT", "TEXTAREA", "SELECT"].includes(t.tagName));

export default function App() {
  const { path } = useLocation();
  const settings = useSettings();
  const [searchOpen, setSearchOpen] = useState(false);
  const lastPath = useRef(path);
  useLayoutEffect(() => {
    const reduced = matchMedia("(prefers-reduced-motion: reduce)");
    let scroll: Lenis | undefined;
    const setup = () => {
      scroll?.destroy();
      scroll = undefined;
      if (!reduced.matches && path !== "/atlas")
        scroll = new Lenis({
          autoRaf: true,
          allowNestedScroll: true,
          lerp: 0.1,
          wheelMultiplier: 0.8,
          smoothWheel: true,
          gestureOrientation: "both",
          prevent: () => document.body.style.overflow === "hidden",
        });
    };
    setup();
    reduced.addEventListener("change", setup);
    return () => {
      reduced.removeEventListener("change", setup);
      scroll?.destroy();
    };
  }, [path]);

  // 阅读偏好 -> CSS 变量（绘制前同步，避免字号闪动）
  useLayoutEffect(() => applyReaderSettings(settings), [settings]);

  // 主题：跟随系统变化
  useEffect(() => {
    applyTheme(settings.theme);
  }, [settings.theme]);
  useEffect(() => watchSystemTheme(), []);

  // 路由切换回到顶部（仅 path 变化；同页 query 变化如 ?s= 不处理）
  useEffect(() => {
    if ("scrollRestoration" in history) history.scrollRestoration = "manual";
  }, []);
  useLayoutEffect(() => {
    if (lastPath.current !== path) {
      lastPath.current = path;
      window.scrollTo({ top: 0, behavior: "instant" });
    }
  }, [path]);

  // 全局快捷键
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setSearchOpen((v) => !v);
      } else if (
        e.key === "/" &&
        !e.metaKey &&
        !e.ctrlKey &&
        !e.altKey &&
        !isTyping(e.target)
      ) {
        e.preventDefault();
        setSearchOpen(true);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  return (
    <div className="flex min-h-svh flex-col">
      <a
        href="#main"
        onClick={(e) => {
          e.preventDefault();
          document.getElementById("main")?.focus();
        }}
        className="sr-only z-[100] rounded-full bg-ink px-4 py-2 text-sm text-bg focus:not-sr-only focus:fixed focus:left-4 focus:top-4"
      >
        跳到正文
      </a>
      <Header path={path} onSearch={() => setSearchOpen(true)} />
      <main
        id="main"
        tabIndex={-1}
        key={path}
        className="route-view flex-1 pt-16 outline-none"
      >
        {resolveRoute(path)}
      </main>
      {path !== "/atlas" && <Footer />}
      {searchOpen && <SearchPalette onClose={() => setSearchOpen(false)} />}
      <Toaster />
      <CursorHalo />
    </div>
  );
}
