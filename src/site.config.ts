/**
 * 站点信息的唯一来源（Single Source of Truth）。
 * 被以下模块依赖：Header / Footer / Home / About / Friends / SearchPalette / lib/seo.ts。
 * 同步修改时请一并检查：index.html（title / meta）、public/manifest.webmanifest、scripts/generate-og.mjs。
 */
export const siteConfig = {
  title: "Xiaochen004hao 的博客",
  shortTitle: "XC · Blog",
  author: "xiaochen004hao",
  description: "xiaochen004hao 的个人博客：编程、开源、Scratch 扩展、Web 设计与日常学习。",
  tagline: "保持好奇，记录每一束微光。",
  url: "https://blog.xc4h.qzz.io/",
  lang: "zh-CN",
  since: 2026,
  theme: "Hush",
} as const;

export interface NavItem {
  path: string;
  label: string;
  hint: string;
}

export const navItems: readonly NavItem[] = [
  { path: "/", label: "首页", hint: "Home" },
  { path: "/posts", label: "文章", hint: "Writing" },
  { path: "/notes", label: "笔记", hint: "Notes" },
  { path: "/atlas", label: "星图", hint: "Atlas" },
  { path: "/friends", label: "友人", hint: "Friends" },
  { path: "/about", label: "关于", hint: "About" },
];

export const socialLinks = [
  { name: "GitHub", href: "https://github.com/xiaochen004hao", icon: "github" },
  { name: "Bilibili", href: "https://space.bilibili.com/3546624408160947", icon: "tv" },
  { name: "Email", href: "mailto:xiaochen004hao@163.com", icon: "mail" },
] as const;

export const nowPlaying = [
  "正在构建一座安静的数字花园",
  "正在研究 Astro 与创意编码",
  "正在折腾 XChatGPT 和 Scratch 扩展",
  "正在寻找效率、审美与好奇心的平衡",
] as const;

export const principles = [
  ["清晰先于装饰", "动效不是掩盖内容的魔术，而是帮助理解空间、层级与状态的语言。"],
  ["留白即内容", "把注意力还给文字。每一处间距都经过取舍，而不是随手填满。"],
  ["数据属于访客", "收藏、进度、偏好只保存在当前设备，不追踪，也不建立行为画像。"],
] as const;

