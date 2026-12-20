import { createElement, type CSSProperties, type ReactNode } from "react";
import { useReveal } from "../lib/hooks";

interface RevealProps {
  children: ReactNode;
  as?: "div" | "section" | "li" | "article" | "header" | "aside" | "p";
  index?: number;
  className?: string;
}

/** 滚动进入视口时淡入上浮；index 用于错峰（依赖 index.css 的 .reveal） */
export function Reveal({ children, as = "div", index = 0, className = "" }: RevealProps) {
  const ref = useReveal<HTMLElement>();
  return createElement(
    as,
    { ref, className: `reveal ${className}`, style: { "--i": index } as CSSProperties },
    children,
  );
}
