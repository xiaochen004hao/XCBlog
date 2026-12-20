import { createStore, isRecord, useStore } from "./storage";

export type ThemeMode = "system" | "light" | "dark";
export type ReaderFont = "sans" | "serif";
export type ReaderWidth = "narrow" | "normal" | "wide";

export interface Settings {
  theme: ThemeMode;
  font: ReaderFont;
  size: number;
  width: ReaderWidth;
  halo: boolean;
}

export const defaultSettings: Settings = { theme: "light", font: "sans", size: 17, width: "normal", halo: true };

const pick = <T extends string>(v: unknown, allowed: readonly T[], fallback: T): T =>
  typeof v === "string" && (allowed as readonly string[]).includes(v) ? (v as T) : fallback;

function sanitize(raw: unknown): Settings {
  if (!isRecord(raw)) return defaultSettings;
  const size = typeof raw.size === "number" && Number.isFinite(raw.size) ? Math.min(22, Math.max(15, Math.round(raw.size))) : 17;
  return {
    theme: pick(raw.theme, ["system", "light", "dark"], "system"),
    font: pick(raw.font, ["sans", "serif"], "sans"),
    size,
    width: pick(raw.width, ["narrow", "normal", "wide"], "normal"),
    halo: typeof raw.halo === "boolean" ? raw.halo : true,
  };
}

export const settingsStore = createStore<Settings>("xc:settings", defaultSettings, sanitize);
export const useSettings = () => useStore(settingsStore);
export const patchSettings = (patch: Partial<Settings>) => settingsStore.update((s) => sanitize({ ...s, ...patch }));

const widthMap: Record<ReaderWidth, string> = { narrow: "35rem", normal: "42rem", wide: "52rem" };

/** 将阅读偏好写入 CSS 变量；被 App.tsx 在设置变化时调用 */
export function applyReaderSettings(s: Settings) {
  const root = document.documentElement.style;
  root.setProperty("--reader-size", `${s.size}px`);
  root.setProperty("--reader-width", widthMap[s.width]);
  root.setProperty("--reader-font", s.font === "serif" ? "var(--font-serif)" : "var(--font-sans)");
}
