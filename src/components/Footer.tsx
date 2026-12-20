import { siteConfig, socialLinks } from "../site.config";
import { ExternalLink, Link } from "./Link";
import { Icon } from "./Icon";

export function Footer() {
  const year = new Date().getFullYear();
  return (
    <footer data-chrome className="mx-auto mt-32 w-full max-w-5xl px-6 pb-16">
      <div className="h-px w-full bg-line" />
      <div className="mt-8 flex flex-col gap-6 text-sm text-muted sm:flex-row sm:items-end sm:justify-between">
        <div className="space-y-1.5">
          <p className="text-fg">{siteConfig.tagline}</p>
          <p className="text-xs text-faint">
            © {siteConfig.since === year ? year : `${siteConfig.since}–${year}`} {siteConfig.author} · 主题 {siteConfig.theme}
          </p>
          <p className="text-xs text-faint">
            无追踪，收藏与进度仅保存在本机 · <Link to="/library" className="u-link">管理本地数据</Link>
          </p>
        </div>
        <div className="flex items-center gap-1">
          {socialLinks.map((s) => (
            <ExternalLink
              key={s.name}
              href={s.href}
              className="grid size-9 place-items-center rounded-full transition-colors hover:bg-soft hover:text-accent"
              aria-label={s.name}
              data-cursor={s.name}
            >
              <Icon name={s.icon} />
            </ExternalLink>
          ))}
          <button
            type="button"
            onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}
            className="ml-2 flex h-9 items-center gap-1.5 rounded-full border border-line px-3 text-xs transition-colors hover:border-accent hover:text-accent"
          >
            <Icon name="arrow-up" size={14} /> 顶部
          </button>
        </div>
      </div>
    </footer>
  );
}
