"use client";

import { useEffect, useRef, useState } from "react";
import { LOGO_CELLS } from "./Splash";

type Cube = { hx: number; hy: number; hz: number; x: number; y: number; z: number; vx: number; vy: number; vz: number; size: number; on: boolean; orbit?: number };

const FACES: { n: [number, number, number]; v: number[]; shade: number }[] = [
  { n: [0, 0, -1], v: [0, 1, 3, 2], shade: 1 },
  { n: [0, 0, 1], v: [5, 4, 6, 7], shade: 0.6 },
  { n: [-1, 0, 0], v: [4, 0, 2, 6], shade: 0.55 },
  { n: [1, 0, 0], v: [1, 5, 7, 3], shade: 0.55 },
  { n: [0, -1, 0], v: [4, 5, 1, 0], shade: 1.3 },
  { n: [0, 1, 0], v: [2, 3, 7, 6], shade: 0.38 },
];

// Your logo, extruded into 3D voxels. Move to look around, drag to spin, click to light the fuse.
export default function VoxelCreeper() {
  const ref = useRef<HTMLCanvasElement>(null);
  const [hint, setHint] = useState("拖动旋转 · 点击引爆");

  useEffect(() => {
    const c = ref.current!;
    const stage = c.parentElement!;
    const g = c.getContext("2d")!;
    const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const face = new Set(LOGO_CELLS.map(([x, y]) => `${x},${y}`));
    const make = (hx: number, hy: number, hz: number, size: number, on: boolean, orbit?: number): Cube => ({ hx, hy, hz, x: hx * 3, y: hy * 3, z: hz * 3, vx: 0, vy: 0, vz: 0, size, on, orbit });
    const cubes: Cube[] = [];
    for (let y = 0; y < 6; y++)
      for (let x = 0; x < 6; x++) {
        const on = face.has(`${x},${y}`);
        cubes.push(make(x - 2.5, y - 2.5, on ? -0.34 : 0, 0.96, on));
        cubes.push(make(x - 2.5, y - 2.5, 1, 0.96, false));
      }
    for (let i = 0; i < 6; i++) cubes.push(make(0, 0, 0, 0.22 + (i % 3) * 0.1, i % 2 === 0, (i / 6) * Math.PI * 2));

    let yaw = -0.6, pitch = 0.35, ty = -0.45, tp = 0.28, spin = 0, fuse = 0, boom = -1e4, raf = 0, visible = true;
    let drag: null | { x: number; y: number; moved: number } = null;
    let S = 0;
    const size = () => {
      const dpr = Math.min(2, devicePixelRatio || 1);
      S = c.clientWidth;
      c.width = c.height = S * dpr;
      g.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    const explode = () => {
      boom = performance.now();
      for (const q of cubes) {
        const k = 0.12 + Math.random() * 0.2;
        q.vx = q.hx * k * 0.5 + (Math.random() - 0.5) * 0.2;
        q.vy = q.hy * k * 0.5 + (Math.random() - 0.6) * 0.2;
        q.vz = (Math.random() - 0.6) * 0.5;
      }
    };

    const draw = (now: number) => {
      raf = visible ? requestAnimationFrame(draw) : 0;
      if (fuse && now - fuse > 900) {
        fuse = 0;
        explode();
        setHint("BOOM! 正在重组…");
        setTimeout(() => setHint("拖动旋转 · 点击引爆"), 2200);
      }
      yaw += (ty + Math.sin(now / 2400) * 0.12 - yaw) * 0.06 + spin;
      pitch += (tp - pitch) * 0.06;
      spin *= 0.94;
      const swell = fuse ? 1 + ((now - fuse) / 900) * 0.16 : 1;
      const flash = !!fuse && Math.floor((now - fuse) / 110) % 2 === 1;
      const cy = Math.cos(yaw), sy = Math.sin(yaw), cp = Math.cos(pitch), sp = Math.sin(pitch);
      const rot = (x: number, y: number, z: number) => {
        const x1 = x * cy - z * sy, z1 = x * sy + z * cy;
        return [x1, y * cp - z1 * sp, y * sp + z1 * cp];
      };
      const unit = S / 2 / 10.5; // canvas is twice the stage so debris has room to fly
      const project = (p: number[]) => {
        const f = 16 / (16 + p[2]);
        return [S / 2 + p[0] * unit * f, S / 2 + p[1] * unit * f];
      };
      g.clearRect(0, 0, S, S);
      const released = now - boom > 750;
      const list = cubes.map((q) => {
        let gx = q.hx * swell, gy = q.hy * swell + (reduce ? 0 : Math.sin(now / 900 + q.hx * 0.7) * 0.05), gz = q.hz * swell;
        if (q.orbit !== undefined) {
          const a = q.orbit + now / 2600;
          gx = Math.cos(a) * 4.4;
          gz = Math.sin(a) * 4.4;
          gy = Math.sin(a * 2) * 1.2;
        }
        if (released) {
          q.vx = (q.vx + (gx - q.x) * 0.035) * 0.84;
          q.vy = (q.vy + (gy - q.y) * 0.035) * 0.84;
          q.vz = (q.vz + (gz - q.z) * 0.035) * 0.84;
        } else {
          q.vy += 0.004;
          q.vx *= 0.97;
          q.vz *= 0.97;
        }
        q.x += q.vx;
        q.y += q.vy;
        q.z += q.vz;
        return { q, p: rot(q.x, q.y, q.z) };
      });
      list.sort((a, b) => b.p[2] - a.p[2]);
      for (const { q, p } of list) {
        // fade debris out before it can meet the canvas edge
        const [px, py] = project(p);
        g.globalAlpha = Math.max(0, Math.min(1, (S * 0.48 - Math.max(Math.abs(px - S / 2), Math.abs(py - S / 2))) / (S * 0.16)));
        if (!g.globalAlpha) continue;
        const h = q.size / 2;
        const verts: number[][] = [];
        for (let i = 0; i < 8; i++) verts.push(project(rot(q.x + (i & 1 ? h : -h), q.y + (i & 2 ? h : -h), q.z + (i & 4 ? h : -h))));
        for (const f of FACES) {
          if (rot(...f.n)[2] >= 0.02) continue;
          const base = flash ? [235, 255, 255] : q.on ? [37, 234, 234] : [9, 52, 54];
          const s = f.shade * (q.on ? 1 : 0.9 + ((q.hx + q.hy * 3) % 3) * 0.06);
          g.fillStyle = `rgb(${base.map((v) => Math.min(255, Math.round(v * s))).join()})`;
          g.strokeStyle = g.fillStyle;
          g.beginPath();
          f.v.forEach((i, n) => (n ? g.lineTo(verts[i][0], verts[i][1]) : g.moveTo(verts[i][0], verts[i][1])));
          g.closePath();
          g.fill();
          g.stroke();
        }
      }
    };

    const move = (e: PointerEvent) => {
      if (drag) {
        const dx = e.clientX - drag.x;
        drag.moved += Math.abs(dx) + Math.abs(e.clientY - drag.y);
        spin = dx * 0.006;
        ty += dx * 0.004;
        drag.x = e.clientX;
        drag.y = e.clientY;
      } else if (e.pointerType === "mouse") {
        const r = c.parentElement!.getBoundingClientRect();
        ty = -0.45 + ((e.clientX - (r.left + r.width / 2)) / innerWidth) * 1.2;
        tp = 0.28 - ((e.clientY - (r.top + r.height / 2)) / innerHeight) * 0.9;
      }
    };
    const down = (e: PointerEvent) => {
      drag = { x: e.clientX, y: e.clientY, moved: 0 };
      c.parentElement!.classList.add("is-grabbing");
    };
    const up = (e: PointerEvent) => {
      if (drag && drag.moved < 6 && e.type === "pointerup" && !fuse && performance.now() - boom > 1800) {
        fuse = performance.now();
        setHint("ssssssss……");
      }
      drag = null;
      c.parentElement!.classList.remove("is-grabbing");
    };
    size();
    const io = new IntersectionObserver(([e]) => {
      visible = e.isIntersecting;
      if (visible && !raf) raf = requestAnimationFrame(draw);
    });
    io.observe(c);
    const ro = new ResizeObserver(size);
    ro.observe(c);
    c.parentElement!.addEventListener("pointerdown", down);
    addEventListener("pointermove", move, { passive: true });
    addEventListener("pointerup", up);
    addEventListener("pointercancel", up);
    return () => {
      cancelAnimationFrame(raf);
      visible = false;
      io.disconnect();
      ro.disconnect();
      stage.removeEventListener("pointerdown", down);
      removeEventListener("pointermove", move);
      removeEventListener("pointerup", up);
      removeEventListener("pointercancel", up);
    };
  }, []);

  return (
    <figure className="stage" data-cursor="grab">
      <canvas ref={ref} role="img" aria-label="可交互的 3D 体素苦力怕头像" />
      <figcaption className="px">{hint}</figcaption>
    </figure>
  );
}
