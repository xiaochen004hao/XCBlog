"use client";

/* eslint-disable @next/next/no-img-element */
import { useEffect, useRef, useState } from "react";
import { createCubes, STRIDE } from "@/lib/cubes";
import { LOGO_CELLS } from "@/lib/logo";

const N = 10; // blocks per edge: a 6×6 face inside a 2-block dark surround, like the avatar
const HALF = 16; // world units from centre to canvas edge (the canvas is 2× the stage)
const IDLE = "拖动旋转 · 点击引爆";

type Voxel = {
  hx: number; hy: number; hz: number; // home
  x: number; y: number; z: number; vx: number; vy: number; vz: number;
  sx: number; sy: number; // tumble
  size: number; r: number; g: number; b: number; glow: number;
  delay: number; orbit?: number;
};

function build(): Voxel[] {
  const face = new Set(LOGO_CELLS.map(([x, y]) => `${x + 2},${y + 2}`));
  let seed = 41;
  const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const out: Voxel[] = [];
  const add = (hx: number, hy: number, hz: number, size: number, rgb: number[], glow: number, orbit?: number) => {
    const a = rand() * Math.PI * 2, d = 14 + rand() * 10;
    out.push({ hx, hy, hz, x: Math.cos(a) * d, y: Math.sin(a) * d, z: (rand() - 0.5) * 20, vx: 0, vy: 0, vz: 0, sx: rand() * 6, sy: rand() * 6, size, r: rgb[0] / 255, g: rgb[1] / 255, b: rgb[2] / 255, glow, delay: rand() * 420, orbit });
  };
  const dark = [[3, 26, 27], [5, 34, 35], [4, 30, 31], [7, 42, 43]];
  const side = [[6, 46, 48], [9, 62, 63], [5, 36, 38], [12, 80, 80], [7, 52, 54]];
  const mid = (N - 1) / 2;
  for (let i = 0; i < N; i++)
    for (let j = 0; j < N; j++)
      for (let k = 0; k < N; k++) {
        if (i && j && k && i < N - 1 && j < N - 1 && k < N - 1) continue; // hollow shell
        const front = k === N - 1;
        const on = front && face.has(`${i},${j}`);
        const pool = front ? dark : side;
        add(i - mid, mid - j, k - mid + (on ? 0.16 : 0), 1, on ? [37, 234, 234] : pool[Math.floor(rand() * pool.length)], on ? 1 : 0);
      }
  for (let i = 0; i < 9; i++) add(0, 0, 0, 0.34 + (i % 3) * 0.17, i % 2 ? [6, 46, 48] : [37, 234, 234], i % 2 ? 0 : 1, (i / 9) * Math.PI * 2);
  return out;
}

export default function VoxelCreeper() {
  const ref = useRef<HTMLCanvasElement>(null);
  const figure = useRef<HTMLElement>(null);
  const [hint, setHint] = useState(IDLE);
  const [fallback, setFallback] = useState(false);

  useEffect(() => {
    const canvas = ref.current!;
    const stage = figure.current!;
    const voxels = build();
    const gl = createCubes(canvas, voxels.length);
    if (!gl) {
      setFallback(true);
      return;
    }
    const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
    // no fly-in for visitors who asked for less motion
    if (reduce) for (const q of voxels) Object.assign(q, { x: q.hx, y: q.hy, z: q.hz, sx: 0, sy: 0, delay: 0 });
    let yaw = -0.5, pitch = 0.3, dragYaw = 0, dragPitch = 0, lookYaw = 0, lookPitch = 0, spin = 0;
    let fuse = 0, boom = -1e4, raf = 0, visible = true, born = 0, last = 0, timer = 0;
    let drag: null | { x: number; y: number; moved: number } = null;
    const pointer = { x: 99, y: 99 }; // world units, centre = 0
    const rot = new Float32Array(9);

    const resize = () => {
      const dpr = Math.min(2, devicePixelRatio || 1);
      canvas.width = canvas.height = Math.min(1600, Math.round(canvas.clientWidth * dpr));
    };

    const ignite = () => {
      if (fuse || performance.now() - boom < 2200) return;
      fuse = performance.now();
      setHint("ssssssss……");
    };
    const explode = (now: number) => {
      boom = now;
      fuse = 0;
      stage.classList.remove("boom");
      void stage.offsetWidth; // restart the shockwave
      stage.classList.add("boom");
      for (const q of voxels) {
        const k = 0.05 + Math.random() * 0.09;
        q.vx = q.hx * k + (Math.random() - 0.5) * 0.4;
        q.vy = q.hy * k + (Math.random() - 0.4) * 0.4;
        q.vz = q.hz * k + (Math.random() - 0.5) * 0.4;
      }
      setHint("BOOM！正在重组…");
      timer = window.setTimeout(() => setHint(IDLE), 2400);
    };

    const draw = (now: number) => {
      raf = visible ? requestAnimationFrame(draw) : 0;
      // hold the assembly until the loading veil lifts
      if (document.documentElement.dataset.splash === "loading") return;
      born ||= now;
      const dt = Math.min(3, last ? (now - last) / 16.67 : 1);
      last = now;
      if (fuse && now - fuse > 1000) explode(now);

      // view angles: idle sway + pointer look + drag, easing home after release
      if (!drag) {
        dragYaw += spin * dt;
        spin *= Math.pow(0.93, dt);
        if (Math.abs(spin) < 0.004) {
          dragYaw -= Math.round(dragYaw / (Math.PI * 2)) * Math.PI * 2;
          dragYaw *= Math.pow(0.975, dt);
          dragPitch *= Math.pow(0.975, dt);
        }
      }
      const sway = reduce ? 0 : Math.sin(now / 2600);
      const e = 1 - Math.pow(0.9, dt);
      yaw += (-0.42 + sway * 0.16 + lookYaw + dragYaw - yaw) * (drag ? 1 : e);
      pitch += (0.3 + lookPitch + dragPitch - pitch) * (drag ? 1 : e);
      const cy = Math.cos(yaw), sy = Math.sin(yaw), cp = Math.cos(pitch), sp = Math.sin(pitch);
      // column-major Rx(pitch) · Ry(yaw)
      rot.set([cy, sp * sy, -cp * sy, 0, cp, sp, sy, -sp * cy, cp * cy]);

      const swell = fuse ? 1 + ((now - fuse) / 1000) * 0.14 : 1;
      const flash = fuse && Math.floor((now - fuse) / 120) % 2 ? 0.85 : 0;
      const since = now - boom;
      const data = gl.data;
      for (let n = 0; n < voxels.length; n++) {
        const q = voxels[n];
        let gx = q.hx * swell, gy = q.hy * swell, gz = q.hz * swell;
        if (q.orbit !== undefined) {
          const a = q.orbit + (reduce ? 0 : now / 3200);
          // a tilted ring: passes under the chin in front and behind the crown at the back
          gx = Math.cos(a) * 10.4;
          gz = Math.sin(a) * 10.4;
          gy = -gz * 0.66 + Math.sin(a * 3 + q.orbit) * 0.7;
        }
        // blocks under the pointer lift towards you
        const px = rot[0] * q.x + rot[3] * q.y + rot[6] * q.z;
        const py = rot[1] * q.x + rot[4] * q.y + rot[7] * q.z;
        const pz = rot[2] * q.x + rot[5] * q.y + rot[8] * q.z;
        if (!drag && q.orbit === undefined && pz > 2) {
          const d = Math.hypot(px - pointer.x, py - pointer.y);
          if (d < 2.6) {
            const lift = (1 - d / 2.6) * 0.14;
            gx += q.hx * lift;
            gy += q.hy * lift;
            gz += q.hz * lift;
          }
        }
        const home = since > 700 + q.delay && now - born > q.delay;
        if (home) {
          const k = 0.055 * dt, damp = Math.pow(0.78, dt);
          q.vx = (q.vx + (gx - q.x) * k) * damp;
          q.vy = (q.vy + (gy - q.y) * k) * damp;
          q.vz = (q.vz + (gz - q.z) * k) * damp;
          const still = Math.pow(0.86, dt);
          // tumble unwinds to square once a block is back
          if (q.orbit === undefined) {
            q.sx *= still;
            q.sy *= still;
          } else {
            q.sx += 0.01 * dt;
            q.sy += 0.014 * dt;
          }
        } else if (since < 2000) {
          q.vy -= 0.008 * dt;
          q.sx += q.vx * 0.2 * dt;
          q.sy += q.vz * 0.2 * dt;
        }
        q.x += q.vx * dt;
        q.y += q.vy * dt;
        q.z += q.vz * dt;
        // shrink debris before it can reach the canvas edge
        const edge = Math.max(Math.abs(px), Math.abs(py));
        const fit = Math.max(0, Math.min(1, (HALF - 0.8 - edge) / 2.5));
        const o = n * STRIDE;
        data[o] = q.x;
        data[o + 1] = q.y;
        data[o + 2] = q.z;
        data[o + 3] = q.size * fit * 0.985;
        data[o + 4] = q.r;
        data[o + 5] = q.g;
        data[o + 6] = q.b;
        data[o + 7] = q.glow;
        data[o + 8] = q.sx;
        data[o + 9] = q.sy;
      }
      gl.draw(rot, HALF, flash, [0.1, 0.55, 0.55]);
    };

    const move = (e: PointerEvent) => {
      if (drag) {
        const dx = e.clientX - drag.x, dy = e.clientY - drag.y;
        drag.moved += Math.abs(dx) + Math.abs(dy);
        dragYaw += dx * 0.011;
        dragPitch = Math.max(-1.5, Math.min(1.2, dragPitch + dy * 0.008));
        spin = dx * 0.011;
        drag.x = e.clientX;
        drag.y = e.clientY;
      }
      if (e.pointerType !== "mouse") return;
      const r = stage.getBoundingClientRect();
      const x = e.clientX - (r.left + r.width / 2), y = e.clientY - (r.top + r.height / 2);
      pointer.x = (x / r.width) * HALF;
      pointer.y = (-y / r.height) * HALF;
      lookYaw = (x / innerWidth) * 0.9;
      lookPitch = (y / innerHeight) * 0.6;
    };
    const down = (e: PointerEvent) => {
      if (e.button !== 0) return;
      e.preventDefault(); // no text selection (and auto-scroll) while spinning the head
      drag = { x: e.clientX, y: e.clientY, moved: 0 };
      spin = 0;
      stage.classList.add("is-grabbing");
      document.documentElement.classList.add("is-grabbing");
    };
    const up = (e: PointerEvent) => {
      if (!drag) return;
      if (drag.moved < 8 && e.type === "pointerup") ignite();
      drag = null;
      stage.classList.remove("is-grabbing");
      document.documentElement.classList.remove("is-grabbing");
    };
    const leave = () => (pointer.x = pointer.y = 99);
    const key = (e: KeyboardEvent) => {
      if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        ignite();
      }
    };
    const lost = () => setFallback(true);

    resize();
    const io = new IntersectionObserver(([e]) => {
      visible = e.isIntersecting;
      last = 0;
      if (visible && !raf) raf = requestAnimationFrame(draw);
    });
    io.observe(stage);
    const ro = new ResizeObserver(resize);
    ro.observe(canvas);
    stage.addEventListener("pointerdown", down);
    stage.addEventListener("pointerleave", leave);
    stage.addEventListener("keydown", key);
    canvas.addEventListener("webglcontextlost", lost);
    addEventListener("pointermove", move, { passive: true });
    addEventListener("pointerup", up);
    addEventListener("pointercancel", up);
    return () => {
      visible = false;
      cancelAnimationFrame(raf);
      clearTimeout(timer);
      io.disconnect();
      ro.disconnect();
      document.documentElement.classList.remove("is-grabbing");
      stage.removeEventListener("pointerdown", down);
      stage.removeEventListener("pointerleave", leave);
      stage.removeEventListener("keydown", key);
      canvas.removeEventListener("webglcontextlost", lost);
      removeEventListener("pointermove", move);
      removeEventListener("pointerup", up);
      removeEventListener("pointercancel", up);
    };
  }, []);

  return (
    <figure ref={figure} className="stage" data-cursor="grab" tabIndex={0} role="button" aria-label="3D 苦力怕头像，拖动旋转，回车引爆">
      {fallback ? <img className="stage-still" src="/icon.svg" alt="" /> : <canvas ref={ref} aria-hidden="true" />}
      <figcaption className="px">{fallback ? "" : hint}</figcaption>
    </figure>
  );
}
