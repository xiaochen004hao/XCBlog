import { Icon } from "../components/Icon";
import { ExternalLink, Link } from "../components/Link";
import { Page } from "../components/Page";
import { PageHeader } from "../components/PageHeader";
import { ReadingSettings } from "../components/ReadingSettings";
import { Reveal } from "../components/Reveal";
import { useDocumentTitle } from "../lib/hooks";
import { nowPlaying, principles, siteConfig, socialLinks } from "../site.config";

const shortcuts: [string, string][] = [
  ["Ctrl / ⌘ + K", "打开搜索"],
  ["/", "打开搜索（不在输入框时）"],
  ["Esc", "关闭弹层 / 退出聚光灯阅读"],
  ["↑ ↓ ↵", "在搜索结果中选择并打开"],
];

export function About() {
  useDocumentTitle("关于");
  return (
    <Page>
      <img src="/icon-light.svg" className="brand-icon float-right mt-20 size-16 rounded-2xl" alt="xiaochen004hao"/><PageHeader eyebrow="About" title="关于">
        嗨，我是 <strong className="text-fg">{siteConfig.author}</strong>，一个正在学习一切新鲜事物的小萌新。
      </PageHeader>

      <div className="grid gap-16 md:grid-cols-[1fr_16rem]">
        <div className="space-y-16">
          <Reveal as="section" className="space-y-4 text-[15px] leading-8 text-muted">
            <h2 className="text-xs uppercase tracking-[0.25em] text-faint">关于我</h2>
            <p>
              我对编程、开源和一切有趣的技术都充满好奇。喜欢折腾各种工具和框架，从 Web 开发到 Scratch 扩展都有涉猎。目前主要活跃在 GitHub 和
              Bilibili 上，偶尔也会写一些文章记录学习的过程。
            </p>
            <p>
              写过一些小项目，比如{" "}
              <ExternalLink href="https://github.com/xiaochen004hao/XChatGPT" className="u-link">
                XChatGPT
              </ExternalLink>
              ；也在 PythonAnywhere 上搭建过个人站点。
            </p>
          </Reveal>

          <Reveal as="section" className="space-y-4">
            <h2 className="text-xs uppercase tracking-[0.25em] text-faint">正在做的事</h2>
            <ul className="divide-y divide-line border-y border-line text-sm">
              {nowPlaying.map((n) => (
                <li key={n} className="flex items-center gap-3 py-3 text-muted">
                  <span className="size-1.5 rounded-full bg-accent" />
                  {n}
                </li>
              ))}
            </ul>
          </Reveal>

          <Reveal as="section" className="space-y-6">
            <h2 className="text-xs uppercase tracking-[0.25em] text-faint">这个博客的三条原则</h2>
            <ol className="space-y-6">
              {principles.map(([title, desc], i) => (
                <li key={title} className="grid grid-cols-[2.5rem_1fr] gap-2">
                  <span className="text-2xl font-bold text-accent/40">{String(i + 1).padStart(2, "0")}</span>
                  <div>
                    <h3 className="font-bold">{title}</h3>
                    <p className="mt-1 text-sm leading-7 text-muted">{desc}</p>
                  </div>
                </li>
              ))}
            </ol>
          </Reveal>

          <Reveal as="section" className="space-y-4">
            <h2 className="text-xs uppercase tracking-[0.25em] text-faint">找到我</h2>
            <ul className="flex flex-wrap gap-3">
              {socialLinks.map((s) => (
                <li key={s.name}>
                  <ExternalLink
                    href={s.href}
                    className="inline-flex h-10 items-center gap-2 rounded-full border border-line px-4 text-sm text-muted transition-colors hover:border-accent hover:text-accent"
                  >
                    <Icon name={s.icon} size={16} />
                    {s.name}
                    <Icon name="arrow-up-right" size={12} />
                  </ExternalLink>
                </li>
              ))}
            </ul>
          </Reveal>

          <Reveal as="section" className="space-y-4">
            <h2 className="text-xs uppercase tracking-[0.25em] text-faint">快捷键</h2>
            <dl className="grid gap-x-6 gap-y-3 text-sm sm:grid-cols-[auto_1fr]">
              {shortcuts.map(([k, d]) => (
                <div key={k} className="contents">
                  <dt>
                    <kbd className="rounded-md border border-line bg-soft px-2 py-0.5 text-xs">{k}</kbd>
                  </dt>
                  <dd className="text-muted">{d}</dd>
                </div>
              ))}
            </dl>
          </Reveal>
        </div>

        <Reveal as="aside" index={2} className="h-fit space-y-4 rounded-2xl border border-line p-6 md:sticky md:top-28">
          <h2 className="text-xs uppercase tracking-[0.25em] text-faint">显示偏好</h2>
          <ReadingSettings />
          <p className="border-t border-line pt-4 text-xs leading-6 text-faint">
            偏好与阅读记录只保存在本机。<Link to="/library" className="u-link">管理数据 →</Link>
          </p>
        </Reveal>
      </div>
    </Page>
  );
}
