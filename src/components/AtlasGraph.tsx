import { useEffect, useRef, useState } from "react";
import { allEntries, tags, type Entry } from "../lib/content";
import { navigate } from "../lib/router";
import { prefersReducedMotion } from "../lib/theme";
import { Icon } from "./Icon";

/**
 * 知识星图：文章 / 笔记通过共同标签相连的力导向图（Canvas 2D，零依赖）。
 * - 悬停：点亮节点及其邻居；拖动：重新排布；点击：进入内容 / 标签页
 * - 触屏：第一次点击选中并显示信息卡，再次点击进入
 * - 性能：模拟冷却后停止 rAF；页面不可见时浏览器自动暂停；减少动态效果时直接渲染收敛后的静态布局
 */
interface GNode {
  id: string;
  kind: "post" | "note" | "tag";
  label: string;
  r: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
  pinned: boolean;
  path: string;
  entry?: Entry;
}

function buildGraph() {
  const nodes: GNode[] = [];
  const index = new Map<string, number>();
  const add = (n: Omit<GNode, "x" | "y" | "vx" | "vy" | "pinned">) => {
    // 黄金角螺旋作为初始位置：确定性、分布均匀，每次打开布局一致
    const i = nodes.length;
    const a = i * 2.399963;
    const d = 30 + Math.sqrt(i) * 28;
    index.set(n.id, i);
    nodes.push({
      ...n,
      x: Math.cos(a) * d,
      y: Math.sin(a) * d,
      vx: 0,
      vy: 0,
      pinned: false,
    });
  };
  for (const t of tags)
    add({
      id: `tag/${t.name}`,
      kind: "tag",
      label: `#${t.name}`,
      r: 5 + Math.min(6, t.total * 1.2),
      path: `/tags/${encodeURIComponent(t.name)}`,
    });
  for (const e of allEntries) {
    add({
      id: e.key,
      kind: e.kind,
      label: e.title,
      r: e.kind === "post" ? 7 + Math.min(5, e.words / 600) : 4.5,
      path: e.path,
      entry: e,
    });
  }
  const links: [number, number][] = [];
  const adj: Set<number>[] = nodes.map(() => new Set());
  for (const e of allEntries) {
    const a = index.get(e.key)!;
    for (const t of e.tags) {
      const b = index.get(`tag/${t}`);
      if (b === undefined) continue;
      links.push([a, b]);
      adj[a].add(b);
      adj[b].add(a);
    }
  }
  return { nodes, links, adj };
}

const readColors = () => {
  const cs = getComputedStyle(document.documentElement);
  const get = (v: string, fb: string) => cs.getPropertyValue(v).trim() || fb;
  return {
    bg: get("--c-bg", "#fff"),
    fg: get("--c-fg", "#222"),
    muted: get("--c-muted", "#666"),
    faint: get("--c-faint", "#999"),
    accent: get("--c-accent", "#c33"),
  };
};

const clip = (s: string, n: number) => (s.length > n ? `${s.slice(0, n)}…` : s);

export function AtlasGraph() {
  const wrapRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [info, setInfo] = useState<{
    kind: GNode["kind"];
    label: string;
    desc: string;
    path: string;
  } | null>(null);

  useEffect(() => {
    const wrap = wrapRef.current;
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext("2d");
    if (!wrap || !canvas || !ctx) return;

    const { nodes, links, adj } = buildGraph();
    const reduced = prefersReducedMotion();
    let w = 0;
    let h = 0;
    let dpr = 1;
    let scale = 1;
    let alpha = 1;
    let raf = 0;
    let hover = -1;
    let drag = -1;
    let downAt: { x: number; y: number } | null = null;
    let moved = false;
    let reselect = false; // 触屏：再次点击已选中的节点才跳转
    let colors = readColors();

    const step = () => {
      const n = nodes.length;
      const k = 5200 * scale * scale;
      for (let i = 0; i < n; i++) {
        for (let j = i + 1; j < n; j++) {
          const a = nodes[i];
          const b = nodes[j];
          let dx = b.x - a.x;
          let dy = b.y - a.y;
          let d2 = dx * dx + dy * dy;
          if (d2 < 0.01) {
            dx = Math.random() - 0.5;
            dy = Math.random() - 0.5;
            d2 = 0.5;
          }
          const d = Math.sqrt(d2);
          if (d > 320) continue;
          const f = (k * alpha) / Math.max(380, d2);
          const fx = (dx / d) * f;
          const fy = (dy / d) * f;
          a.vx -= fx;
          a.vy -= fy;
          b.vx += fx;
          b.vy += fy;
        }
      }
      for (const [ia, ib] of links) {
        const a = nodes[ia];
        const b = nodes[ib];
        const dx = b.x - a.x;
        const dy = b.y - a.y;
        const d = Math.sqrt(dx * dx + dy * dy) || 1;
        const diff = ((d - 115 * scale) / d) * 0.09 * alpha;
        a.vx += dx * diff;
        a.vy += dy * diff;
        b.vx -= dx * diff;
        b.vy -= dy * diff;
      }
      for (const nd of nodes) {
        if (nd.pinned) {
          nd.vx = nd.vy = 0;
          continue;
        }
        nd.vx = (nd.vx - nd.x * (w > 900 ? 0.007 : 0.023) * alpha) * 0.82;
        nd.vy = (nd.vy - nd.y * 0.018 * alpha) * 0.82;
        nd.x = Math.max(
          -w / 2 + 36,
          Math.min(w / 2 - 36, nd.x + Math.max(-14, Math.min(14, nd.vx))),
        );
        nd.y = Math.max(
          -h / 2 + 95,
          Math.min(h / 2 - 48, nd.y + Math.max(-14, Math.min(14, nd.vy))),
        );
      }
    };

    const draw = () => {
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, w, h);
      ctx.translate(w / 2, h / 2);
      const lit = hover >= 0 ? new Set<number>([hover, ...adj[hover]]) : null;

      ctx.lineWidth = 1;
      for (const [ia, ib] of links) {
        const a = nodes[ia];
        const b = nodes[ib];
        const on = !lit || ia === hover || ib === hover;
        ctx.globalAlpha = on ? (lit ? 0.7 : 0.28) : 0.05;
        ctx.strokeStyle = on && lit ? colors.accent : colors.faint;
        ctx.beginPath();
        ctx.moveTo(a.x, a.y);
        ctx.lineTo(b.x, b.y);
        ctx.stroke();
      }

      nodes.forEach((nd, i) => {
        const on = !lit || lit.has(i);
        ctx.globalAlpha = on ? 1 : 0.15;
        const r = nd.r * (i === hover ? 1.25 : 1);
        ctx.beginPath();
        ctx.arc(nd.x, nd.y, r, 0, Math.PI * 2);
        if (nd.kind === "post") {
          ctx.shadowColor = colors.accent;
          ctx.shadowBlur = i === hover ? 25 : 12;
          ctx.fillStyle = colors.accent;
          ctx.fill();
          ctx.shadowBlur = 0;
        } else if (nd.kind === "note") {
          ctx.fillStyle = colors.muted;
          ctx.fill();
        } else {
          ctx.fillStyle = colors.bg;
          ctx.fill();
          ctx.strokeStyle = i === hover ? colors.accent : colors.faint;
          ctx.lineWidth = 1.5;
          ctx.stroke();
        }
      });

      ctx.font =
        '12px system-ui, GardenText, GardenHead, ui-monospace, "SF Mono", Menlo, Consolas, "PingFang SC", "Microsoft YaHei", monospace';
      ctx.textAlign = "center";
      nodes.forEach((nd, i) => {
        const on = !lit || lit.has(i);
        const show =
          nd.kind === "note"
            ? !!lit && on
            : on && (nd.kind === "post" || !!lit || nd.r > 8);
        if (!show) return;
        ctx.globalAlpha = on ? (i === hover ? 1 : lit ? 0.9 : 0.75) : 0;
        ctx.fillStyle =
          i === hover
            ? colors.accent
            : nd.kind === "tag"
              ? colors.muted
              : colors.fg;
        const text =
          nd.kind === "tag" ? nd.label : clip(nd.label, w < 650 ? 5 : 10);
        ctx.fillText(text, nd.x, nd.y - nd.r - 7);
      });
      ctx.globalAlpha = 1;
    };

    const frame = () => {
      raf = 0;
      if (alpha > 0.004) {
        step();
        alpha *= 0.985;
      }
      draw();
      if (alpha > 0.004 || drag >= 0) schedule();
    };
    const schedule = () => {
      if (!raf) raf = requestAnimationFrame(frame);
    };

    const resize = () => {
      const r = wrap.getBoundingClientRect();
      w = Math.max(200, r.width);
      h = Math.max(280, r.height);
      dpr = Math.min(2, window.devicePixelRatio || 1);
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      canvas.style.width = `${w}px`;
      canvas.style.height = `${h}px`;
      alpha = 1;
      scale = Math.min(1.25, Math.max(0.6, Math.min(w, h) / 520));
      schedule();
    };

    const local = (e: PointerEvent) => {
      const r = canvas.getBoundingClientRect();
      return { x: e.clientX - r.left - w / 2, y: e.clientY - r.top - h / 2 };
    };
    const hit = (x: number, y: number) => {
      let best = -1;
      let bestD = Infinity;
      nodes.forEach((nd, i) => {
        const d = Math.hypot(nd.x - x, nd.y - y);
        if (d < nd.r + 9 && d < bestD) {
          best = i;
          bestD = d;
        }
      });
      return best;
    };
    const setHover = (i: number) => {
      if (i === hover) return;
      hover = i;
      canvas.dataset.hovering = i >= 0 ? "true" : "false";
      const nd = nodes[i];
      setInfo(
        nd
          ? {
              kind: nd.kind,
              label: nd.label,
              desc: nd.entry
                ? nd.entry.description
                : `${[...adj[i]].length} 篇相关内容`,
              path: nd.path,
            }
          : null,
      );
      schedule();
    };

    const onMove = (e: PointerEvent) => {
      const p = local(e);
      if (drag >= 0) {
        const nd = nodes[drag];
        if (
          downAt &&
          Math.hypot(e.clientX - downAt.x, e.clientY - downAt.y) > 4
        )
          moved = true;
        nd.x = p.x;
        nd.y = p.y;
        alpha = Math.max(alpha, 0.3);
        schedule();
        return;
      }
      if (e.pointerType === "mouse") setHover(hit(p.x, p.y));
    };
    const onDown = (e: PointerEvent) => {
      const p = local(e);
      const i = hit(p.x, p.y);
      if (i < 0) {
        if (e.pointerType !== "mouse") setHover(-1);
        return;
      }
      const wasSelected = hover === i;
      setHover(i);
      drag = i;
      moved = false;
      downAt = { x: e.clientX, y: e.clientY };
      nodes[i].pinned = true;
      canvas.setPointerCapture(e.pointerId);
      reselect = wasSelected;
    };
    const onUp = (e: PointerEvent) => {
      if (drag < 0) return;
      const nd = nodes[drag];
      nd.pinned = false;
      const shouldGo = !moved && (e.pointerType === "mouse" || reselect);
      drag = -1;
      downAt = null;
      if (shouldGo) navigate(nd.path);
      else schedule();
    };
    const onLeave = (e: PointerEvent) => {
      if (drag < 0 && e.pointerType === "mouse") setHover(-1);
    };

    const themeObserver = new MutationObserver(() => {
      colors = readColors();
      schedule();
    });
    themeObserver.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ["data-theme"],
    });

    const ro = new ResizeObserver(resize);
    ro.observe(wrap);
    resize();

    if (reduced) {
      for (let i = 0; i < 320; i++) {
        step();
        alpha *= 0.985;
      }
      alpha = 0;
      draw();
    }

    canvas.addEventListener("pointermove", onMove);
    canvas.addEventListener("pointerdown", onDown);
    canvas.addEventListener("pointerup", onUp);
    canvas.addEventListener("pointercancel", onUp);
    canvas.addEventListener("pointerleave", onLeave);
    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
      themeObserver.disconnect();
      canvas.removeEventListener("pointermove", onMove);
      canvas.removeEventListener("pointerdown", onDown);
      canvas.removeEventListener("pointerup", onUp);
      canvas.removeEventListener("pointercancel", onUp);
      canvas.removeEventListener("pointerleave", onLeave);
    };
  }, []);

  return (
    <div>
      <div
        ref={wrapRef}
        className="relative h-[calc(100dvh-4rem)] w-full overflow-hidden"
      >
        <canvas
          ref={canvasRef}
          data-crosshair
          className="absolute inset-0 touch-none"
          role="img"
          aria-label="知识星图：文章、笔记与标签的关系网络。下方提供等价的列表。"
        />
        <div className="pointer-events-none absolute inset-x-0 bottom-0 flex items-end justify-between gap-4 p-4 sm:p-5">
          <div
            className="min-h-[3.5rem] max-w-[22rem] rounded-xl border border-line bg-bg/85 px-4 py-3 text-xs backdrop-blur-md transition-opacity duration-300"
            style={{ opacity: info ? 1 : 0 }}
          >
            {info && (
              <>
                <p className="flex items-center gap-1.5 text-accent">
                  {info.kind === "post"
                    ? "文章"
                    : info.kind === "note"
                      ? "笔记"
                      : "标签"}
                  <Icon name="arrow-up-right" size={12} />
                </p>
                <p className="mt-1 line-clamp-1 text-sm font-bold">
                  {info.label}
                </p>
                <p className="mt-0.5 line-clamp-2 text-muted">{info.desc}</p>
              </>
            )}
          </div>
          <ul
            className="hidden shrink-0 gap-4 rounded-full border border-line bg-bg/85 px-4 py-2 text-[11px] text-muted backdrop-blur-md sm:flex"
            aria-hidden="true"
          >
            <li className="flex items-center gap-1.5">
              <span className="size-2.5 rounded-full bg-accent" />
              文章
            </li>
            <li className="flex items-center gap-1.5">
              <span className="size-2 rounded-full bg-muted" />
              笔记
            </li>
            <li className="flex items-center gap-1.5">
              <span className="size-2.5 rounded-full border-[1.5px] border-faint" />
              标签
            </li>
          </ul>
        </div>
      </div>

      <ul className="sr-only">
        {allEntries.map((e) => (
          <li key={e.key}>
            <a href={`#${e.path}`}>{e.title}</a>（标签：
            {e.tags.join("、") || "无"}）
          </li>
        ))}
      </ul>
    </div>
  );
}
