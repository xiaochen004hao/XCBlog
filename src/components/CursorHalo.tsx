import { useEffect, useRef } from "react";
import { useFinePointer, useReducedMotion } from "../lib/hooks";
import { useSettings } from "../lib/settings";

const LINK_SELECTOR =
  'a[href], button, summary, select, label[for], [role="button"], [role="tab"], [role="option"], [data-pointer], input[type="checkbox"], input[type="radio"], input[type="range"]';
const TEXT_SELECTOR = 'input:not([type="checkbox"], [type="radio"], [type="range"], [type="file"]), textarea';

/**
 * 光标光晕：叠加在原博客自定义光标（W11 Cursor Concept）之上的“呼吸圈”。
 * - 悬停可交互元素 → 放大并轻染强调色
 * - 元素带 data-cursor="文字" → 变成带文字提示的胶囊
 * - 点击 → 收缩 + 涟漪反馈
 * 仅在精细指针设备启用；减少动态效果时取消拖尾与涟漪；可在 About 页的设置中关闭。
 */
export function CursorHalo() {
  const { halo } = useSettings();
  const fine = useFinePointer();
  const reduced = useReducedMotion();
  const rootRef = useRef<HTMLDivElement>(null);
  const labelRef = useRef<HTMLSpanElement>(null);
  const enabled = halo && fine;

  useEffect(() => {
    const el = rootRef.current;
    if (!enabled || !el) return;

    let tx = -100;
    let ty = -100;
    let x = -100;
    let y = -100;
    let raf = 0;
    let running = false;
    let seen = false;
    const ease = reduced ? 1 : 0.2;

    const tick = () => {
      x += (tx - x) * ease;
      y += (ty - y) * ease;
      el.style.transform = `translate3d(${x}px, ${y}px, 0)`;
      if (Math.abs(tx - x) > 0.1 || Math.abs(ty - y) > 0.1) raf = requestAnimationFrame(tick);
      else running = false;
    };
    const start = () => {
      if (running) return;
      running = true;
      raf = requestAnimationFrame(tick);
    };

    const onMove = (e: PointerEvent) => {
      if (e.pointerType !== "mouse") return;
      tx = e.clientX;
      ty = e.clientY;
      if (!seen) {
        seen = true;
        x = tx;
        y = ty;
      }
      el.dataset.hidden = "false";
      start();
    };

    const onOver = (e: PointerEvent) => {
      const t = e.target;
      if (!(t instanceof Element)) return;
      const labelled = t.closest("[data-cursor]");
      if (labelled) {
        if (labelRef.current) labelRef.current.textContent = labelled.getAttribute("data-cursor");
        el.dataset.state = "label";
      } else if (t.closest(TEXT_SELECTOR)) el.dataset.state = "text";
      else if (t.closest(LINK_SELECTOR)) el.dataset.state = "link";
      else el.dataset.state = "idle";
    };

    const onDown = (e: PointerEvent) => {
      if (e.pointerType !== "mouse") return;
      el.dataset.down = "true";
      if (reduced) return;
      const r = document.createElement("span");
      r.className = "ripple";
      r.style.left = `${e.clientX}px`;
      r.style.top = `${e.clientY}px`;
      r.addEventListener("animationend", () => r.remove(), { once: true });
      document.body.appendChild(r);
    };
    const onUp = () => {
      el.dataset.down = "false";
    };
    const onLeave = () => {
      el.dataset.hidden = "true";
    };

    window.addEventListener("pointermove", onMove, { passive: true });
    document.addEventListener("pointerover", onOver, { passive: true });
    window.addEventListener("pointerdown", onDown, { passive: true });
    window.addEventListener("pointerup", onUp, { passive: true });
    document.documentElement.addEventListener("mouseleave", onLeave);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("pointermove", onMove);
      document.removeEventListener("pointerover", onOver);
      window.removeEventListener("pointerdown", onDown);
      window.removeEventListener("pointerup", onUp);
      document.documentElement.removeEventListener("mouseleave", onLeave);
    };
  }, [enabled, reduced]);

  if (!enabled) return null;
  return (
    <div ref={rootRef} className="halo" data-state="idle" data-hidden="true" data-down="false" aria-hidden="true">
      <div className="halo-ring">
        <span ref={labelRef} className="halo-label" />
      </div>
    </div>
  );
}
