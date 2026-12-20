import { useSyncExternalStore } from "react";

/**
 * 带容错的 localStorage 外部 store。
 * - 隐私模式 / 配额满 / JSON 损坏时回退到内存，不会让页面崩溃；
 * - 监听 `storage` 事件，多标签页之间实时同步；
 * - 快照引用稳定，满足 useSyncExternalStore 的要求。
 */
export interface PersistentStore<T> {
  get: () => T;
  set: (next: T) => void;
  update: (fn: (prev: T) => T) => void;
  subscribe: (cb: () => void) => () => void;
}

export function createStore<T>(key: string, initial: T, sanitize: (raw: unknown) => T): PersistentStore<T> {
  const listeners = new Set<() => void>();

  const read = (): T => {
    try {
      const raw = localStorage.getItem(key);
      return raw ? sanitize(JSON.parse(raw)) : initial;
    } catch {
      return initial;
    }
  };

  let cache = read();

  const emit = () => listeners.forEach((l) => l());

  window.addEventListener("storage", (e) => {
    if (e.key === key || e.key === null) {
      cache = read();
      emit();
    }
  });

  const set = (next: T) => {
    cache = next;
    try {
      localStorage.setItem(key, JSON.stringify(next));
    } catch {
      /* 存储不可用：保留内存态 */
    }
    emit();
  };

  return {
    get: () => cache,
    set,
    update: (fn) => set(fn(cache)),
    subscribe: (cb) => {
      listeners.add(cb);
      return () => listeners.delete(cb);
    },
  };
}

export function useStore<T>(store: PersistentStore<T>): T {
  return useSyncExternalStore(store.subscribe, store.get, store.get);
}

export const isRecord = (v: unknown): v is Record<string, unknown> => typeof v === "object" && v !== null && !Array.isArray(v);
