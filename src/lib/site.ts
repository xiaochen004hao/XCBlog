export const site = {
  title: "Xiaochen004hao 的 博客",
  author: "xiaochen004hao",
  url: "https://blog.xc4h.qzz.io/",
  description: "xiaochen004hao's blog",
  motto: "一个小萌新（也许是苦力怕）",
  intro: "一个正在学习一切新鲜事物的小萌新。这个博客是我用来记录学习笔记和分享一些有趣的东西的地方，还正在建设中，我会将它打造成一个真正美观、有用的博客。",
  repo: "https://github.com/xiaochen004hao/xc-astro-blog",
  waline: process.env.NEXT_PUBLIC_WALINE_SERVER || "https://waline.xc4h.qzz.io",
};

export const nav = [
  { href: "/", label: "首页", en: "HOME" },
  { href: "/posts", label: "文章", en: "POSTS" },
  { href: "/notes", label: "笔记", en: "NOTES" },
  { href: "/map", label: "星图", en: "MAP" },
  { href: "/friends", label: "友人", en: "ALLIES" },
  { href: "/about", label: "关于", en: "ABOUT" },
];

export const socials = [
  { name: "GitHub", href: "https://github.com/xiaochen004hao", handle: "@xiaochen004hao" },
  { name: "Bilibili", href: "https://space.bilibili.com/3546624408160947", handle: "xiaochen004hao" },
];

export type Friend = { name: string; description: string; url: string; avatar?: string; shot?: string };

export const friends: Friend[] = [
  { name: "Xiaochen004hao", description: "一个小萌新（也许是苦力怕）", url: "https://blog.xc4h.qzz.io/", avatar: "/icon.svg", shot: "/friends/xc-shot.webp" },
  { name: "清羽飞扬", description: "柳影曳曳，清酒孤灯，扬笔撒墨，心境如霜", url: "https://blog.liushen.fun/", avatar: "/friends/liushen.webp", shot: "/friends/liushen-shot.webp" },
  { name: "时歌的博客", description: "理解以真实为本，但真实本身并不会自动呈现", url: "https://www.lapis.cafe/", avatar: "/friends/lapis.webp", shot: "/friends/lapis-shot.webp" },
  { name: "AirTouchの小站", description: "Stay Hungry, Stay Foolish", url: "https://www.xsl.im/", avatar: "/friends/airtouch.webp", shot: "/friends/airtouch-shot.webp" },
  { name: "Exyone Blog", description: "一隅藏天地，流水遇知音。", url: "https://exyon.ee/", avatar: "/friends/exyone.svg", shot: "/friends/exyone-shot.webp" },
  { name: "bbb-lsy07", description: "科技激荡人文，洞见智慧本真。", url: "https://blog.tsoo.net/", avatar: "/friends/tsoo.webp", shot: "/friends/tsoo-shot.webp" },
];

export const friendRules = [
  "已在贵站中添加本站相关友链信息",
  "网站最好拥有独立域名，当然也可以是免费子域名，但不要太夸张",
  "至少五篇原创文章，且最近半年有更新，当然越多越好了（",
  "内容健康向上，不违反法律法规",
  "不接受广告、推广、销售等商业性质的友链",
];
