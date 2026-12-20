---
title: Scratch 扩展开发笔记：从一个积木开始
description: 用最小的例子理解 Scratch 3 扩展的结构：getInfo、opcode 与参数。
date: 2026-10-05
tags: [Scratch, 开源]
---

Scratch 扩展本质上是一个**带有 `getInfo()` 方法的类**：告诉编辑器“我有哪些积木”，再为每个积木提供同名的实现方法。

## 最小扩展

```js
class Hello {
  getInfo() {
    return {
      id: "hello",
      name: "你好",
      blocks: [
        {
          opcode: "greet",
          blockType: Scratch.BlockType.REPORTER,
          text: "向 [NAME] 问好",
          arguments: {
            NAME: { type: Scratch.ArgumentType.STRING, defaultValue: "世界" },
          },
        },
      ],
    };
  }

  greet(args) {
    return `你好，${args.NAME}！`;
  }
}

Scratch.extensions.register(new Hello());
```

## 理解 opcode

`opcode` 是积木与实现之间的“桥”：积木执行时，运行时会调用扩展上**同名的方法**，并把参数打包成对象传入。写错名字不会报错，只会静默失败——调试时先检查它。

> [!NOTE]
> 非沙箱扩展可以访问更多能力，但也意味着更高的风险。分享给他人之前，请确认只使用了必要的权限。

## 调试清单

- [x] `id` 全局唯一，且只包含小写字母与数字；
- [x] 每个 `opcode` 都有对应方法；
- [ ] 异步积木记得返回 Promise；
- [ ] 用多种参数类型测试边界输入。

欢迎在 [GitHub](https://github.com/xiaochen004hao) 上交流你的扩展。
