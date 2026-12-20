---
title: 本地优先的阅读空间：收藏、进度与隐私
description: 不要账号，也不追踪。用 localStorage 和 useSyncExternalStore 做一个可靠、可导出、跨标签同步的本地书架。
date: 2026-11-20
updated: 2026-12-10
tags: [前端, 隐私, React]
---

一个博客真的需要账号系统吗？对于“收藏几篇文章、记住读到哪里”这样的需求，答案是：不需要。数据留在读者自己的设备上，既省事，也尊重隐私。

## 设计目标

- **可靠**：存储不可用（隐私模式、配额满）时不能崩溃；
- **同步**：在两个标签页里收藏，另一个标签页要立刻看到；
- **可迁移**：能导出 JSON，也能导入合并；
- **无副作用**：不请求网络，不写 Cookie。

## 一个小而稳的 store

核心是一个带容错的外部 store，再用 `useSyncExternalStore` 接到 React：

```ts
export function createStore<T>(key: string, initial: T, sanitize: (raw: unknown) => T) {
  const listeners = new Set<() => void>();
  const read = () => {
    try {
      const raw = localStorage.getItem(key);
      return raw ? sanitize(JSON.parse(raw)) : initial;
    } catch {
      return initial; // JSON 损坏或存储不可用
    }
  };
  let cache = read();

  window.addEventListener("storage", (e) => {
    if (e.key === key) { cache = read(); listeners.forEach((l) => l()); }
  });

  return {
    get: () => cache,
    subscribe: (cb: () => void) => (listeners.add(cb), () => listeners.delete(cb)),
    set(next: T) {
      cache = next;
      try { localStorage.setItem(key, JSON.stringify(next)); } catch { /* 仅保留内存态 */ }
      listeners.forEach((l) => l());
    },
  };
}
```

> [!NOTE]
> `getSnapshot` 必须返回**稳定的引用**。每次都返回新对象会让 React 陷入无限渲染，所以这里缓存了解析结果。

## 读到哪儿了

阅读进度是最容易“做过头”的功能。我的做法很克制：只在滚动停下后保存百分比；下次打开时不强行跳转，而是给一个**可以忽略的提示**：“上次读到 42%，继续阅读？”

这样既帮到想继续的人，也不会打扰想从头读的人。

## 数据永远属于访客

所有记录都可以在[阅读空间](/library)里导出、导入或一键清除。清除浏览器数据也会同时移除它们——这是特性，不是缺陷。
