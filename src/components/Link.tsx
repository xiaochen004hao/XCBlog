import type { ComponentProps, MouseEvent } from "react";
import { href } from "../lib/router";

type AnchorProps = Omit<ComponentProps<"a">, "href">;

/** 站内链接：渲染为真实的 <a href="#/path">，支持新标签打开 / 复制链接 / 键盘访问 */
export function Link({ to, onClick, ...rest }: AnchorProps & { to: string }) {
  const handle = (e: MouseEvent<HTMLAnchorElement>) => {
    onClick?.(e);
    // 点击当前页面的链接不会触发 hashchange，这里手动回到顶部，行为与多页站点一致
    if (!e.defaultPrevented && window.location.hash === href(to)) {
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
  };
  return <a href={href(to)} onClick={handle} {...rest} />;
}

export function ExternalLink(props: AnchorProps & { href: string }) {
  return <a target="_blank" rel="noopener noreferrer" {...props} />;
}
