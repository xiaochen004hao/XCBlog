import type { ReactNode } from "react";

/** 页面内容容器：统一的左右留白与最大宽度。wide 用于需要侧栏目录的文章页 */
export function Page({ children, wide = false, className = "" }: { children: ReactNode; wide?: boolean; className?: string }) {
  return <div className={`mx-auto w-full px-6 ${wide ? "max-w-[80rem]" : "max-w-5xl"} ${className}`}>{children}</div>;
}
