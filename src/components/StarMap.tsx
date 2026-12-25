"use client";

import Link from "next/link";
import { useEffect, useRef } from "react";

export type MapNode = { id: string; label: string; kind: "me" | "tag" | "post" | "note"; href: string; links: string[]; meta?: string };
type P = MapNode & { x: number; y: number; r: number; phase: number };

// deterministic force layout: tags ring the centre, stars settle near their tags
function layout(nodes: MapNode[]): P[] {
  let seed = 9;
  const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const tags = nodes.filter((n) => n.kind === "tag").length;
  let ti = 0;
  const pts: P[] = nodes.map((n) => {
    const a = n.kind === "tag" ? (ti++ / Math.max(1, tags)) * Math.PI * 2 : rand() * Math.PI * 2;
    const d = n.kind === "me" ? 0 : n.kind === "tag" ? 230 + (ti % 2) * 90 : 140 + rand() * 260;
    return { ...n, x: Math.cos(a) * d * 1.3, y: Math.sin(a) * d * 0.85, r: n.kind === "me" ? 10 : n.kind === "tag" ? 6 : 4, phase: rand() * 6.28 };
  });
  const by = new Map(pts.map((p) => [p.id, p]));
  for (let it = 0; it < 220; it++) {
    for (let i = 0; i < pts.length; i++)
      for (let j = i + 1; j < pts.length; j++) {
        const a = pts[i], b = pts[j];
        const dx = a.x - b.x || 0.1, dy = a.y - b.y || 0.1, d2 = dx * dx + dy * dy;
        if (d2 > 26000) continue;
        const f = 260 / d2;
        a.x += dx * f; a.y += dy * f; b.x -= dx * f; b.y -= dy * f;
      }
    for (const a of pts)
      for (const id of a.links) {
        const b = by.get(id)!;
        const dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy) || 1;
        const k = ((d - (a.kind === "tag" ? 250 : 130)) / d) * 0.012;
        a.x += dx * k; a.y += dy * k;
        if (b.kind !== "me") { b.x -= dx * k * 0.4; b.y -= dy * k * 0.4; }
      }
    pts[0].x = pts[0].y = 0;
  }
  return pts;
}

export default function StarMap({ nodes }: { nodes: MapNode[] }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const tip = useRef<HTMLDivElement>(null);
  const api = useRef<(k: number) => void>(undefined);

  useEffect(() => {
    const c = canvas.current!;
    const g = c.getContext("2d")!;
    const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const pts = layout(nodes);
    const by = new Map(pts.map((p) => [p.id, p]));
    const stars = Array.from({ length: 420 }, (_, i) => ({ x: Math.random() * 2400, y: Math.random() * 1600, z: [0.08, 0.2, 0.42][i % 3], s: Math.random() > 0.94 ? 3 : i % 3 === 2 ? 2 : 1, p: Math.random() * 6 }));
    const glow = document.createElement("canvas");
    glow.width = glow.height = 128;
    const gg = glow.getContext("2d")!;
    const grad = gg.createRadialGradient(64, 64, 0, 64, 64, 64);
    grad.addColorStop(0, "rgba(37,234,234,.55)");
    grad.addColorStop(0.4, "rgba(37,234,234,.12)");
    grad.addColorStop(1, "rgba(37,234,234,0)");
    gg.fillStyle = grad;
    gg.fillRect(0, 0, 128, 128);

    // soft nebula clouds, drawn once and reused at different depths
    const cloud = (rgb: string) => {
      const n = document.createElement("canvas");
      n.width = n.height = 256;
      const ng = n.getContext("2d")!;
      const fill = ng.createRadialGradient(128, 128, 0, 128, 128, 128);
      fill.addColorStop(0, `rgba(${rgb},.2)`);
      fill.addColorStop(0.5, `rgba(${rgb},.07)`);
      fill.addColorStop(1, `rgba(${rgb},0)`);
      ng.fillStyle = fill;
      ng.fillRect(0, 0, 256, 256);
      return n;
    };
    const teal = cloud("37,234,234"), violet = cloud("139,110,255"), blue = cloud("40,130,230");
    const clouds = [
      { img: blue, x: 0.18, y: 0.24, r: 0.55, z: 0.05 },
      { img: violet, x: 0.82, y: 0.3, r: 0.45, z: 0.09 },
      { img: teal, x: 0.64, y: 0.86, r: 0.5, z: 0.14 },
      { img: violet, x: 0.12, y: 0.82, r: 0.32, z: 0.18 },
    ];

    let W = 0, H = 0, raf = 0;
    const cam = { x: 0, y: 0, z: 0.2 };
    const goal = { x: 0, y: 0, z: 1 };
    let mouse = { x: -1e4, y: -1e4 };
    let hover: P | null = null;
    let moved = 0;
    const pointers = new Map<number, { x: number; y: number }>();
    let shoot: { x: number; y: number; t: number } | null = null;

    const fit = () => {
      const xs = pts.map((p) => p.x), ys = pts.map((p) => p.y);
      const w = Math.max(...xs) - Math.min(...xs) + 220, h = Math.max(...ys) - Math.min(...ys) + 220;
      goal.z = Math.min(1.5, Math.max(0.35, Math.min(W / w, H / h)));
      goal.x = (Math.max(...xs) + Math.min(...xs)) / 2;
      goal.y = (Math.max(...ys) + Math.min(...ys)) / 2;
    };
    const resize = () => {
      const dpr = Math.min(2, devicePixelRatio || 1);
      W = c.clientWidth; H = c.clientHeight;
      c.width = W * dpr; c.height = H * dpr;
      g.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    const zoomAt = (factor: number, sx = W / 2, sy = H / 2) => {
      const z = Math.min(3, Math.max(0.3, goal.z * factor));
      const wx = goal.x + (sx - W / 2) / goal.z, wy = goal.y + (sy - H / 2) / goal.z;
      goal.x = wx - (sx - W / 2) / z;
      goal.y = wy - (sy - H / 2) / z;
      goal.z = z;
    };
    api.current = (k) => (k === 0 ? fit() : zoomAt(k));

    const draw = (now: number) => {
      // refs are cleared before the effect cleanup runs, so a last frame may arrive unmounted
      if (!tip.current || !c.parentElement) return;
      raf = requestAnimationFrame(draw);
      cam.x += (goal.x - cam.x) * 0.1; cam.y += (goal.y - cam.y) * 0.1; cam.z += (goal.z - cam.z) * 0.08;
      g.clearRect(0, 0, W, H);
      const t = reduce ? 0 : now / 1000;
      for (const n of clouds) {
        const r = Math.max(W, H) * n.r * (1 + (cam.z - 1) * n.z);
        const x = W * n.x - cam.x * n.z + Math.sin(t * n.z + n.r * 9) * 30;
        const y = H * n.y - cam.y * n.z + Math.cos(t * n.z * 0.8 + n.r * 5) * 24;
        g.drawImage(n.img, x - r, y - r, r * 2, r * 2);
      }
      for (const s of stars) {
        const x = (((s.x - cam.x * s.z + t * s.z * 8) % (W + 40)) + W + 40) % (W + 40) - 20;
        const y = (((s.y - cam.y * s.z) % (H + 40)) + H + 40) % (H + 40) - 20;
        g.globalAlpha = 0.25 + 0.55 * Math.abs(Math.sin(t * 0.8 + s.p)) * (s.z * 2);
        g.fillStyle = s.s > 2 ? "#25eaea" : "#dff";
        g.fillRect(x, y, s.s, s.s);
      }
      g.globalAlpha = 1;
      if (!reduce && !shoot && Math.random() < 0.004) shoot = { x: Math.random() * W, y: Math.random() * H * 0.5, t: now };
      if (shoot) {
        const k = (now - shoot.t) / 900;
        for (let i = 0; i < 12; i++) {
          g.globalAlpha = Math.max(0, (1 - k) * (1 - i / 12));
          g.fillStyle = "#bff";
          g.fillRect(shoot.x + k * 340 - i * 9, shoot.y + k * 160 - i * 4.2, 3, 3);
        }
        g.globalAlpha = 1;
        if (k >= 1) shoot = null;
      }
      const screen = (p: P) => [W / 2 + (p.x + Math.sin(t * 0.6 + p.phase) * 4 - cam.x) * cam.z, H / 2 + (p.y + Math.cos(t * 0.5 + p.phase) * 4 - cam.y) * cam.z];
      const pos = new Map(pts.map((p) => [p.id, screen(p)]));
      hover = null;
      if (!pointers.size || moved < 6)
        for (const p of pts) {
          const [x, y] = pos.get(p.id)!;
          if (Math.hypot(x - mouse.x, y - mouse.y) < Math.max(18, p.r * cam.z + 10)) hover = p;
        }
      const near = new Set<string>();
      if (hover) {
        near.add(hover.id);
        hover.links.forEach((l) => near.add(l));
        pts.forEach((p) => p.links.includes(hover!.id) && near.add(p.id));
      }
      for (const p of pts)
        for (const id of p.links) {
          const [ax, ay] = pos.get(p.id)!, [bx, by2] = pos.get(by.get(id)!.id)!;
          const lit = hover && (hover.id === p.id || hover.id === id);
          g.strokeStyle = lit ? "rgba(37,234,234,.9)" : `rgba(120,220,220,${hover ? 0.07 : 0.2})`;
          g.lineWidth = lit ? 1.6 : 1;
          g.setLineDash(lit ? [6, 6] : []);
          g.lineDashOffset = -t * 24;
          g.beginPath(); g.moveTo(ax, ay); g.lineTo(bx, by2); g.stroke();
        }
      g.setLineDash([]);
      g.textAlign = "center";
      for (const p of pts) {
        const [x, y] = pos.get(p.id)!;
        const active = !hover || near.has(p.id);
        const big = hover?.id === p.id ? 1.6 : 1;
        const r = p.r * Math.sqrt(cam.z) * big;
        g.globalAlpha = active ? 1 : 0.25;
        const gr = r * (p.kind === "me" ? 9 : 6);
        g.drawImage(glow, x - gr, y - gr, gr * 2, gr * 2);
        g.fillStyle = p.kind === "tag" ? "#25eaea" : p.kind === "note" ? "#b9a8ff" : "#effffd";
        if (p.kind === "me") {
          const u = r / 3;
          g.fillStyle = "#031616"; g.fillRect(x - u * 4, y - u * 4, u * 8, u * 8);
          g.fillStyle = "#25eaea";
          [[-3, -3, 2, 2], [1, -3, 2, 2], [-1, -1, 2, 2], [-2, 0, 4, 2], [-2, 2, 1, 1], [1, 2, 1, 1]].forEach(([a, b, w, h]) => g.fillRect(x + a * u, y + b * u, w * u, h * u));
        } else {
          // pixel "plus" star
          g.fillRect(x - r, y - r / 2, r * 2, r);
          g.fillRect(x - r / 2, y - r, r, r * 2);
        }
        if (p.kind === "tag" || p.kind === "me" || cam.z > 1.15 || (hover && near.has(p.id))) {
          g.font = `${p.kind === "tag" || p.kind === "me" ? 600 : 400} 12px system-ui, sans-serif`;
          g.fillStyle = p.kind === "tag" ? "#8ff" : "#cfeeee";
          g.fillText(p.label.length > 18 ? p.label.slice(0, 17) + "…" : p.label, x, y + r + 18);
        }
      }
      g.globalAlpha = 1;
      const el = tip.current!;
      if (hover) {
        const [x, y] = pos.get(hover.id)!;
        el.hidden = false;
        el.firstElementChild!.textContent = hover.meta ?? (hover.kind === "me" ? "关于我" : "");
        el.lastElementChild!.textContent = hover.label;
        el.style.transform = `translate(${Math.min(W - el.offsetWidth - 12, x + 18)}px, ${Math.max(90, y - el.offsetHeight - 14)}px)`;
      } else el.hidden = true;
      const cursor = pointers.size && moved >= 6 ? "grabbing" : hover ? "pointer" : "grab";
      const box = c.parentElement!;
      if (box.dataset.cursor !== (cursor === "grabbing" ? "grab" : cursor)) box.dataset.cursor = cursor === "grabbing" ? "grab" : cursor;
      box.classList.toggle("is-grabbing", cursor === "grabbing");
      c.dataset.cursor = box.dataset.cursor;
      c.classList.toggle("is-grabbing", cursor === "grabbing");
    };

    const local = (e: PointerEvent | WheelEvent) => {
      const r = c.getBoundingClientRect();
      return { x: e.clientX - r.left, y: e.clientY - r.top };
    };
    const down = (e: PointerEvent) => {
      c.setPointerCapture(e.pointerId);
      if (!pointers.size) moved = 0;
      mouse = local(e);
      pointers.set(e.pointerId, mouse);
    };
    const move = (e: PointerEvent) => {
      const p = local(e);
      mouse = p;
      const prev = pointers.get(e.pointerId);
      if (!prev) return;
      if (pointers.size === 2) {
        const other = [...pointers].find(([id]) => id !== e.pointerId)![1];
        const a = Math.hypot(prev.x - other.x, prev.y - other.y), b = Math.hypot(p.x - other.x, p.y - other.y);
        if (a > 0) zoomAt(b / a, (p.x + other.x) / 2, (p.y + other.y) / 2);
        moved += 10;
      } else {
        moved += Math.hypot(p.x - prev.x, p.y - prev.y);
        goal.x -= (p.x - prev.x) / cam.z;
        goal.y -= (p.y - prev.y) / cam.z;
      }
      pointers.set(e.pointerId, p);
    };
    const up = (e: PointerEvent) => {
      if (!pointers.delete(e.pointerId)) return;
      if (e.type === "pointerup" && moved < 6 && !pointers.size) {
        const p = local(e);
        const hit = pts.find((n) => Math.hypot(W / 2 + (n.x - cam.x) * cam.z - p.x, H / 2 + (n.y - cam.y) * cam.z - p.y) < Math.max(22, n.r * cam.z + 14));
        if (hit) dispatchEvent(new CustomEvent("xc:go", { detail: hit.href }));
      }
      if (e.pointerType !== "mouse") mouse = { x: -1e4, y: -1e4 };
    };
    const wheel = (e: WheelEvent) => {
      e.preventDefault();
      const p = local(e);
      zoomAt(Math.exp(-e.deltaY * 0.0014), p.x, p.y);
    };
    const leave = () => !pointers.size && (mouse = { x: -1e4, y: -1e4 });
    const key = (e: KeyboardEvent) => {
      if ((e.target as HTMLElement).closest("input, textarea")) return;
      if (e.key === "+" || e.key === "=") zoomAt(1.3);
      if (e.key === "-") zoomAt(1 / 1.3);
      if (e.key === "0") fit();
      const step = 80 / goal.z;
      if (e.key === "ArrowLeft") goal.x -= step;
      if (e.key === "ArrowRight") goal.x += step;
      if (e.key === "ArrowUp") goal.y -= step;
      if (e.key === "ArrowDown") goal.y += step;
    };

    resize();
    fit();
    cam.x = goal.x; cam.y = goal.y; cam.z = goal.z * (reduce ? 1 : 0.35);
    // mobile toolbars change only the height: keep the view the visitor panned to
    const onResize = () => {
      const width = W;
      resize();
      if (W !== width) fit();
    };
    addEventListener("resize", onResize);
    addEventListener("keydown", key);
    c.addEventListener("pointerdown", down);
    c.addEventListener("pointermove", move);
    c.addEventListener("pointerup", up);
    c.addEventListener("pointercancel", up);
    c.addEventListener("pointerleave", leave);
    c.addEventListener("wheel", wheel, { passive: false });
    window.__lenis?.stop();
    raf = requestAnimationFrame(draw);
    return () => {
      window.__lenis?.start();
      cancelAnimationFrame(raf);
      removeEventListener("resize", onResize);
      removeEventListener("keydown", key);
      c.removeEventListener("pointerdown", down);
      c.removeEventListener("pointermove", move);
      c.removeEventListener("pointerup", up);
      c.removeEventListener("pointercancel", up);
      c.removeEventListener("pointerleave", leave);
      c.removeEventListener("wheel", wheel);
    };
  }, [nodes]);

  return (
    <div className="starmap" data-lenis-prevent>
      <canvas ref={canvas} data-cursor="grab" role="img" aria-label="文章与标签组成的星图" />
      <div ref={tip} className="map-tip" hidden><small className="px" /><span /></div>
      <div className="map-title">
        <h1>知识星图</h1>
        <p><span className="fine">拖动漫游 · 滚轮缩放 · 点击星星进入</span><span className="coarse">单指拖动 · 双指缩放 · 轻触进入</span></p>
      </div>
      <div className="map-tools">
        <button type="button" onClick={() => api.current?.(1.3)} aria-label="放大">＋</button>
        <button type="button" onClick={() => api.current?.(1 / 1.3)} aria-label="缩小">－</button>
        <button type="button" onClick={() => api.current?.(0)} aria-label="复位视角">⌂</button>
      </div>
      <ul className="sr-only">{nodes.map((n) => <li key={n.id}><Link href={n.href}>{n.label}</Link></li>)}</ul>
    </div>
  );
}
