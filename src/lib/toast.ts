import { useSyncExternalStore } from "react";

export interface ToastItem {
  id: number;
  message: string;
  action?: { label: string; run: () => void };
}

let items: ToastItem[] = [];
let seq = 0;
const listeners = new Set<() => void>();
const emit = () => listeners.forEach((l) => l());

export function dismissToast(id: number) {
  items = items.filter((t) => t.id !== id);
  emit();
}

/** 全局轻提示；同一时刻只保留最新一条，避免堆叠 */
export function toast(message: string, action?: ToastItem["action"], ms = 3200) {
  const id = ++seq;
  items = [{ id, message, action }];
  emit();
  window.setTimeout(() => dismissToast(id), action ? ms + 3000 : ms);
}

const subscribe = (cb: () => void) => {
  listeners.add(cb);
  return () => listeners.delete(cb);
};
export const useToasts = () => useSyncExternalStore(subscribe, () => items, () => items);
