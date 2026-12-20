import { useEffect, useRef, type PointerEvent, type ReactNode } from "react";
import { createPortal } from "react-dom";

export function usePreview() {
  const box = useRef<HTMLDivElement>(null);
  const hide = () => box.current?.classList.remove("shown");
  useEffect(() => {
    window.addEventListener("scroll", hide, true);
    window.addEventListener("resize", hide);
    return () => {
      window.removeEventListener("scroll", hide, true);
      window.removeEventListener("resize", hide);
    };
  }, []);
  function move(e: PointerEvent) {
    const el = box.current;
    if (!el || e.pointerType === "touch") return;
    const x = e.clientX + 292 < innerWidth ? e.clientX + 24 : e.clientX - 280;
    const y = e.clientY + 225 < innerHeight ? e.clientY + 18 : e.clientY - 215;
    el.style.transform = `translate3d(${Math.max(8, x)}px,${Math.max(8, y)}px,0)`;
    el.classList.add("shown");
  }
  return {
    move,
    hide,
    render: (content: ReactNode) =>
      createPortal(
        <div ref={box} aria-hidden className="float-preview">
          <div>{content}</div>
        </div>,
        document.body,
      ),
  };
}
