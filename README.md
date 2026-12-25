# XC4H 博客

Next.js + PostgreSQL（阅读量 / 点赞）+ 你原有的 Waline 评论服务。

## 写文章
把 Markdown 放进 `content/posts/` 或 `content/notes/`，frontmatter 与原 Astro 博客一致
（`title / description / publishDate / tags / pinned / draft / coverImage.src / aiSummary / aiModel`）。
图片放 `public/content/`，用 `/content/xxx.webp` 引用。没有封面时会按文件名自动生成体素地形。
修改内容后需要重新构建。

## 常改的地方
- 个人信息、导航、友链：`src/lib/site.ts`
- 主题色：`src/app/globals.css` 顶部变量
- 像素光标：编辑 `scripts/gen-cursors.mjs` 后运行 `node scripts/gen-cursors.mjs`

## 部署
环境变量 `DATABASE_URL`；首次部署执行 `npx drizzle-kit push`。
可选 `NEXT_PUBLIC_WALINE_SERVER` 覆盖评论服务地址。
