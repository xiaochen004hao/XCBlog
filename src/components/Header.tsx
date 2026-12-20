import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { navItems, siteConfig } from "../site.config";
import { useScrollLock, useEscape } from "../lib/hooks";
import { useLibrary } from "../lib/library";
import { isActivePath } from "../lib/router";
import { Icon } from "./Icon";
import { Link } from "./Link";
import { ThemeToggle } from "./ThemeToggle";

interface HeaderProps {
  path: string;
  onSearch: () => void;
}

export function Header({ path, onSearch }: HeaderProps) {
  const [hidden, setHidden] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const [menu, setMenu] = useState(false);
  const library = useLibrary();
  const savedCount = Object.keys(library.bookmarks).length;
  const navRef = useRef<HTMLUListElement>(null);
  const [ind, setInd] = useState({ left: 0, width: 0, on: false });

  // 向下滚动时收起、向上滚动时出现：把空间还给正文
  useEffect(() => {
    let last = window.scrollY;
    let raf = 0;
    const onScroll = () => {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(() => {
        const y = window.scrollY;
        setScrolled(y > 8);
        if (Math.abs(y - last) > 6) {
          setHidden(y > 160 && y > last);
          last = y;
        }
      });
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("scroll", onScroll);
    };
  }, []);

  // 滑动指示条：跟随当前栏目移动
  useLayoutEffect(() => {
    const update = () => {
      const a = navRef.current?.querySelector<HTMLElement>(
        '[aria-current="page"]',
      );
      setInd(
        a
          ? { left: a.offsetLeft, width: a.offsetWidth, on: true }
          : (v) => ({ ...v, on: false }),
      );
    };
    update();
    window.addEventListener("resize", update);
    return () => window.removeEventListener("resize", update);
  }, [path]);

  // 路由变化时关闭移动菜单（在渲染期同步，避免 effect 内 setState）
  const [menuPath, setMenuPath] = useState(path);
  if (menuPath !== path) {
    setMenuPath(path);
    setMenu(false);
  }

  useScrollLock(menu);
  useEscape(() => setMenu(false), menu);

  return (
    <>
      <header
        data-chrome
        className={`fixed inset-x-0 top-0 z-40 transition-transform duration-500 ease-[var(--ease-out-expo)] ${
          hidden && !menu ? "-translate-y-full" : ""
        } ${scrolled ? "border-b border-line bg-bg/80 backdrop-blur-md" : "border-b border-transparent"}`}
      >
        <div className="sitebar mx-auto flex h-20 max-w-[70rem] items-center justify-between px-6">
          <Link
            to="/"
            className="group flex items-center gap-3"
            aria-label={`${siteConfig.title} 首页`}
          >
            <img
              src="/icon-light.svg"
              alt=""
              className="brand-icon size-10 rounded-xl transition-transform group-hover:-rotate-12"
            />
            <span className="brand-name font-bold tracking-tight">
              Xiaochen004hao
            </span>
          </Link>

          <nav aria-label="主导航" className="hidden md:block">
            <ul
              ref={navRef}
              className="relative flex items-center gap-1 lg:gap-3"
            >
              {navItems.map((item) => {
                const active = isActivePath(path, item.path);
                return (
                  <li key={item.path}>
                    <Link
                      to={item.path}
                      aria-current={active ? "page" : undefined}
                      className={`group relative block h-9 overflow-hidden rounded-full px-3.5 text-[15px] leading-9 transition-colors ${
                        active
                          ? "text-accent font-bold"
                          : "text-muted hover:text-fg"
                      }`}
                    >
                      <span className="block transition-transform duration-500 ease-[var(--ease-out-expo)] group-hover:-translate-y-full">
                        {item.label}
                      </span>
                      <span
                        aria-hidden="true"
                        className="absolute inset-x-0 top-full block text-center text-accent transition-transform duration-500 ease-[var(--ease-out-expo)] group-hover:-translate-y-full"
                      >
                        {item.hint}
                      </span>
                    </Link>
                  </li>
                );
              })}
              <span
                aria-hidden="true"
                className="pointer-events-none absolute -bottom-0.5 h-0.5 rounded bg-accent transition-all duration-500 ease-[var(--ease-out-expo)]"
                style={{
                  left: ind.left + 14,
                  width: Math.max(0, ind.width - 28),
                  opacity: ind.on ? 1 : 0,
                }}
              />
            </ul>
          </nav>

          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={onSearch}
              className="flex h-9 items-center gap-2 rounded-full px-2.5 text-sm text-muted transition-colors hover:bg-soft hover:text-fg"
              aria-label="搜索（快捷键 Ctrl/⌘ + K）"
              data-cursor="搜索"
            >
              <Icon name="search" />
              <kbd className="hidden rounded border border-line px-1.5 text-[11px] leading-5 text-faint lg:inline">
                ⌘K
              </kbd>
            </button>
            <Link
              to="/library"
              className="relative grid size-9 place-items-center rounded-full text-muted transition-colors hover:bg-soft hover:text-fg"
              aria-label={`我的阅读空间，已收藏 ${savedCount} 篇`}
              data-cursor="书架"
            >
              <Icon name="bookmark" filled={savedCount > 0} />
              {savedCount > 0 && (
                <span className="absolute right-0.5 top-0.5 grid min-w-4 place-items-center rounded-full bg-accent px-1 text-[10px] font-bold leading-4 text-bg">
                  {savedCount}
                </span>
              )}
            </Link>
            <ThemeToggle />
            <button
              type="button"
              className="grid size-9 place-items-center rounded-full text-muted transition-colors hover:bg-soft hover:text-fg md:hidden"
              onClick={() => setMenu((v) => !v)}
              aria-expanded={menu}
              aria-controls="mobile-menu"
              aria-label={menu ? "关闭菜单" : "打开菜单"}
            >
              <Icon name={menu ? "x" : "menu"} />
            </button>
          </div>
        </div>
      </header>

      {menu && (
        <div
          id="mobile-menu"
          className="fade-in fixed inset-0 z-30 bg-bg pt-24 md:hidden"
        >
          <nav
            aria-label="移动端导航"
            className="mx-auto flex max-w-5xl flex-col px-6"
          >
            {navItems.map((item, i) => (
              <Link
                key={item.path}
                to={item.path}
                aria-current={
                  isActivePath(path, item.path) ? "page" : undefined
                }
                className="drop-in flex items-baseline justify-between border-b border-line py-5 text-3xl font-bold aria-[current=page]:text-accent"
                style={{ animationDelay: `${i * 50}ms` }}
              >
                {item.label}
                <span className="text-xs font-normal text-faint">
                  {item.hint}
                </span>
              </Link>
            ))}
            <Link
              to="/library"
              className="drop-in py-5 text-sm text-muted"
              style={{ animationDelay: "320ms" }}
            >
              我的阅读空间 →
            </Link>
          </nav>
        </div>
      )}
    </>
  );
}
