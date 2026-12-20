---
title: 从 Astro Cactus 到 Hush：一次重构的取舍
description: 保留 Cactus 的配色与自定义光标，重写交互与阅读体验。记录这次重构里发现的真实问题，以及每一个设计决定背后的理由。
date: 2026-12-12
tags: [博客, 前端, 设计]
---

Astro Cactus 是一个很好的起点：语义化 HTML、暗色模式、Markdown 友好。但用久之后，我发现自己想要的是另一种气质——**更多留白，更安静，交互更有“人味”**。于是有了 Hush。

## 保留什么

不是推倒重来。有三样东西我一定要留下：

| 保留项 | 原因 |
| --- | --- |
| 亮色 crimson / 暗色 emerald 强调色 | 它是这个博客的“声音” |
| 等宽字体的标题与元信息 | 一眼就认得出的 Cactus 气质 |
| W11 风格的自定义光标 | 是我个人的小偏爱 |

## 重构中发现的问题

审视旧实现时，有几处是真正的 bug，而不是风格问题：

1. **光标资源写成了绝对路径**。`url("/w11-cursor-concept-free/arrow.cur")` 在子路径部署（比如 GitHub Pages 的 `/repo/`）下会直接 404，光标静默失效。
2. **主题闪烁**。如果在组件内部才读取 `localStorage`，暗色用户每次刷新都会先看到一帧白屏。
3. **存储不可用时崩溃**。隐私模式下 `localStorage.setItem` 会抛出异常，任何没有 `try/catch` 的读写都会拖垮整个页面。
4. **`!important` 满天飞**。样式优先级失控后，每加一个状态都要再加一个 `!important`。

> [!WARNING]
> 光标是“可访问性边缘”的功能：它不能影响键盘用户，也不应该在触屏设备上出现。Hush 只在 `(hover: hover) and (pointer: fine)` 时启用光晕。

## 对应的修法

光标改为由构建工具处理的相对资源，随产物一起打包；主题在首帧之前用一段极小的内联脚本写入：

```js
// index.html <head> 内联：在首帧绘制前执行
const saved = JSON.parse(localStorage.getItem("xc:settings") || "{}");
const dark = saved.theme === "dark" ||
  (saved.theme !== "light" && matchMedia("(prefers-color-scheme: dark)").matches);
document.documentElement.dataset.theme = dark ? "dark" : "light";
```

所有存储读写都经过同一个带容错的 store，失败时退回内存态，页面照常工作。

## 一个原则

> [!TIP]
> 重构时问自己：这个效果帮助读者理解了什么？如果答案是“没有，只是好看”，那就让它再安静一点。

留白不是空，而是把“选择”这件事做完之后留下的东西。
