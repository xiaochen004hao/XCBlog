import { patchSettings, settingsStore, type ThemeMode } from "./settings";

const prefersDark = () => window.matchMedia("(prefers-color-scheme: dark)").matches;
export const prefersReducedMotion = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

export const resolveTheme = (mode: ThemeMode): "light" | "dark" => (mode === "system" ? (prefersDark() ? "dark" : "light") : mode);

export function applyTheme(mode: ThemeMode) {
  const resolved = resolveTheme(mode);
  document.documentElement.setAttribute("data-theme", resolved);
  const meta = document.querySelectorAll<HTMLMetaElement>('meta[name="theme-color"]');
  meta.forEach((m) => m.setAttribute("content", resolved === "dark" ? "#1f2124" : "#fafafa"));
}

/**
 * 切换主题。支持 View Transitions API 时以点击位置为圆心做“揭幕”动画，
 * 不支持或用户偏好减少动态效果时直接切换。
 */
export function setTheme(mode: ThemeMode, origin?: { x: number; y: number }) {
  const run = () => {
    patchSettings({ theme: mode });
    applyTheme(mode);
  };
  if (typeof document.startViewTransition !== "function" || prefersReducedMotion()) {
    run();
    return;
  }
  const root = document.documentElement.style;
  root.setProperty("--vt-x", `${origin?.x ?? window.innerWidth / 2}px`);
  root.setProperty("--vt-y", `${origin?.y ?? 0}px`);
  document.startViewTransition(run);
}

const order: ThemeMode[] = ["system", "light", "dark"];
export const nextThemeMode = (mode: ThemeMode): ThemeMode => order[(order.indexOf(mode) + 1) % order.length];

/** 在 system 模式下跟随系统偏好变化；返回清理函数 */
export function watchSystemTheme(): () => void {
  const mq = window.matchMedia("(prefers-color-scheme: dark)");
  const onChange = () => {
    if (settingsStore.get().theme === "system") applyTheme("system");
  };
  mq.addEventListener("change", onChange);
  return () => mq.removeEventListener("change", onChange);
}
