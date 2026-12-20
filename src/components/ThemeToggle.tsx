import type { MouseEvent } from "react";
import { useSettings } from "../lib/settings";
import { nextThemeMode, setTheme } from "../lib/theme";
import { Icon, type IconName } from "./Icon";

const meta: Record<string, { icon: IconName; label: string }> = {
  system: { icon: "monitor", label: "跟随系统" },
  light: { icon: "sun", label: "浅色" },
  dark: { icon: "moon", label: "深色" },
};

export function ThemeToggle({ className = "" }: { className?: string }) {
  const { theme } = useSettings();
  const current = meta[theme];
  const next = nextThemeMode(theme);

  const onClick = (e: MouseEvent<HTMLButtonElement>) => {
    const r = e.currentTarget.getBoundingClientRect();
    // 键盘触发时 clientX/Y 为 0，取按钮中心作为揭幕圆心
    const origin = e.detail === 0 ? { x: r.left + r.width / 2, y: r.top + r.height / 2 } : { x: e.clientX, y: e.clientY };
    setTheme(next, origin);
  };

  return (
    <button
      type="button"
      onClick={onClick}
      className={`grid size-9 place-items-center rounded-full text-muted transition-colors hover:bg-soft hover:text-fg ${className}`}
      aria-label={`主题：${current.label}，点击切换为${meta[next].label}`}
      data-cursor={current.label}
    >
      <Icon name={current.icon} />
    </button>
  );
}
