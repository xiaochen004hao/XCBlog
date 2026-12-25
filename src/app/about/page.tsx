/* eslint-disable @next/next/no-img-element */
import type { Metadata } from "next";
import Comments from "@/components/Comments";
import { site, socials } from "@/lib/site";

export const metadata: Metadata = { title: "关于", description: "关于 xiaochen004hao - 一个正在学习一切新鲜事物的小萌新。" };

export default function About() {
  return (
    <div className="narrow page">
      <div className="about-id">
        <img src="/icon.svg" alt="xiaochen004hao 的头像" width={120} height={120} />
        <div>
          <p className="kicker px">Player Profile</p>
          <h1 className="h-page" style={{ fontSize: "clamp(30px,5vw,48px)", marginTop: 8 }}>{site.author}</h1>
          <p className="muted">{site.motto}</p>
        </div>
      </div>
      <div className="prose" style={{ marginTop: 64 }}>
        <p data-reveal>嗨，我是 <strong>{site.author}</strong>，一个正在学习一切新鲜事物的小萌新。</p>
        <h2 data-reveal>关于我</h2>
        <p data-reveal>我对编程、开源和一切有趣的技术都充满好奇心。喜欢折腾各种工具和框架，从 Web 开发到 Scratch 扩展都有涉猎。目前主要活跃在 GitHub 和 Bilibili 上，偶尔也会写一些博客文章记录学习过程。</p>
        <p data-reveal>写过一些小项目，比如 <a href="https://github.com/xiaochen004hao/XChatGPT" target="_blank" rel="noreferrer">XChatGPT</a>。也在 <a href="https://www.pythonanywhere.com/" target="_blank" rel="noreferrer">PythonAnywhere</a> 上搭建过个人站点。</p>
        <h2 data-reveal>找到我</h2>
        <ul data-reveal>
          {socials.map((s) => <li key={s.name}>{s.name}: <a href={s.href} target="_blank" rel="noreferrer me">{s.handle}</a></li>)}
        </ul>
        <h2 data-reveal>关于本站</h2>
        <p data-reveal>本站使用 Next.js 与 PostgreSQL 构建，内容以 Markdown 撰写，评论由 Waline 提供。源码与历史版本见 <a href={site.repo} target="_blank" rel="noreferrer">GitHub</a>。</p>
      </div>
      <Comments path="/about/" />
    </div>
  );
}
