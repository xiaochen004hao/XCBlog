# XC4H 博客

Next.js (App Router) + PostgreSQL（阅读量 / 点赞）+ 你原有的 Waline 评论服务。

## 部署到 Vercel

1. 把仓库推到 GitHub。**请确认 `public/` 整个目录（含图片）都已提交**，推送后在 GitHub 网页上应能看到 `public/friends/`、`public/content/`、`public/siteshot.png`。
2. 在 Vercel 导入仓库，框架保持 Next.js。
3. 阅读量和点赞需要一个 Postgres（例如 Vercel Marketplace 里的 Neon），把连接串填到环境变量 `DATABASE_URL`。数据表会在第一次访问时自动创建。
   不配置数据库也能正常部署和浏览，只是不显示阅读量、点赞不可用。
4. 可选：`NEXT_PUBLIC_WALINE_SERVER` 覆盖评论服务地址。

## 写文章

把 Markdown 放进 `content/posts/` 或 `content/notes/`，frontmatter 与原 Astro 博客一致
（`title / description / publishDate / updatedDate / tags / pinned / draft / coverImage.src / aiSummary / aiModel`）。
图片放 `public/content/`，用 `/content/xxx.webp` 引用。没有封面时按文件名自动生成体素地形。提交后重新部署生效。

## 常改的地方

- 个人信息、导航、友链：`src/lib/site.ts`。友链头像和预览图放在 `public/friends/`
- 主题色：`src/app/globals.css` 顶部变量
- 首页 3D 头像的表情：`src/lib/logo.ts`（启动画面共用）
- 像素光标：编辑 `scripts/gen-cursors.mjs` 后运行 `node scripts/gen-cursors.mjs`

## 本地开发

复制 `.env.example` 为 `.env`，然后 `npm install && npm run dev`。
