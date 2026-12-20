import { flushSync } from "react-dom";
import { useMemo, useSyncExternalStore } from "react";

/**
 * 极简 hash 路由：`#/posts/hello?tag=x`。
 * 选择 hash 路由是因为产物是单文件 dist/index.html，任意静态托管/子路径/file:// 都能工作，
 * 同时文章内目录跳转使用 scrollIntoView，不会占用 hash，避免与路由冲突。
 */
const subscribe = (cb: () => void) => {
  window.addEventListener("xc-route", cb);
  return () => window.removeEventListener("xc-route", cb);
};
const legacy: Record<string, string> = {
  "/posts/markdown-elements/admonitions": "/posts/admonitions",
  "/posts/testing/cover-image": "/posts/cover-image",
  "/posts/testing/social-image": "/posts/social-image",
  "/posts/testing/long-title": "/posts/long-title",
};
export const commentPath = (path: string) =>
  (Object.keys(legacy).find((k) => legacy[k] === path) ?? path) + "/";
if (
  !location.hash &&
  /^\/(posts|notes|friends|about|tags)(\/|$)/.test(location.pathname)
) {
  const original = location.pathname.replace(/\/$/, "");
  history.replaceState(null, "", "/#" + (legacy[original] ?? original));
}
let previous = location.hash.split("?")[0];
let serial = 0;
window.addEventListener("hashchange", () => {
  const next = location.hash.split("?")[0];
  const change = next !== previous;
  previous = next;
  const commit = () =>
    flushSync(() => window.dispatchEvent(new Event("xc-route")));
  if (
    !change ||
    !document.startViewTransition ||
    matchMedia("(prefers-reduced-motion:reduce)").matches
  ) {
    commit();
    return;
  }
  const id = ++serial;
  document.documentElement.classList.add("turn");
  const vt = document.startViewTransition(commit);
  vt.finished.finally(() => {
    if (id === serial) document.documentElement.classList.remove("turn");
  });
});
const getHash = () => window.location.hash;

export interface Location {
  path: string;
  query: URLSearchParams;
}

export function parseHash(hash: string): Location {
  const raw = hash.replace(/^#/, "") || "/";
  const [pathPart, queryPart = ""] = raw.split("?");
  let path = pathPart.startsWith("/") ? pathPart : `/${pathPart}`;
  if (path.length > 1) path = path.replace(/\/+$/, "");
  try {
    path = decodeURIComponent(path);
  } catch {
    /* 保留原始路径 */
  }
  return { path, query: new URLSearchParams(queryPart) };
}

export function useLocation(): Location {
  const hash = useSyncExternalStore(subscribe, getHash, () => "");
  return useMemo(() => parseHash(hash), [hash]);
}

export function href(to: string): string {
  return `#${to}`;
}

export function navigate(to: string, opts: { replace?: boolean } = {}) {
  if (opts.replace) {
    const url = new URL(window.location.href);
    url.hash = to;
    window.history.replaceState(null, "", url);
    window.dispatchEvent(new HashChangeEvent("hashchange"));
  } else {
    window.location.hash = to;
  }
}

export const isActivePath = (current: string, target: string) =>
  target === "/"
    ? current === "/"
    : current === target || current.startsWith(`${target}/`);
