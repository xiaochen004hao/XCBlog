// Deterministic isometric voxel landscapes used as post covers (theme-aware SVG, no image requests).
function rng(seed: string) {
  let h = 2166136261;
  for (const c of seed) h = Math.imul(h ^ c.charCodeAt(0), 16777619);
  return () => {
    h = Math.imul(h ^ (h >>> 15), 2246822507);
    h = Math.imul(h ^ (h >>> 13), 3266489909);
    return ((h ^= h >>> 16) >>> 0) / 4294967296;
  };
}

const tone = (p: number) => `color-mix(in oklab, var(--cube) ${p}%, var(--cube-base))`;

export function voxelSvg(seed: string, size = 8): string {
  const r = rng(seed);
  const W = 400, H = 260, a = 21, b = a / 2;
  const phase = r() * 6, freq = 0.55 + r() * 0.5;
  const peakX = 1 + Math.floor(r() * (size - 2)), peakY = 1 + Math.floor(r() * (size - 2));
  let out = "";
  const cube = (x: number, y: number, z: number, top: number, cls = "") => {
    const sx = +(W / 2 + (x - y) * a).toFixed(1);
    const sy = +(96 + (x + y) * b - z * a * 0.82).toFixed(1);
    const d = +(a * 0.82).toFixed(1);
    return `<g${cls}><path style="fill:${tone(top)}" d="M${sx} ${sy - b}l${a} ${b}l-${a} ${b}l-${a}-${b}z"/><path style="fill:${tone(Math.round(top * 0.55))}" d="M${sx - a} ${sy}l${a} ${b}v${d}l-${a}-${b}z"/><path style="fill:${tone(Math.round(top * 0.3))}" d="M${sx + a} ${sy}l-${a} ${b}v${d}l${a}-${b}z"/></g>`;
  };
  for (let s = 0; s < size * 2 - 1; s++) {
    for (let x = 0; x < size; x++) {
      const y = s - x;
      if (y < 0 || y >= size) continue;
      const dist = Math.hypot(x - peakX, y - peakY);
      const h = Math.max(0, Math.round(Math.sin(x * freq + phase) + Math.cos(y * freq) + Math.max(0, 3.2 - dist) + r() * 0.6));
      const top = Math.min(92, 16 + h * 15 + Math.floor(r() * 8));
      for (let z = 0; z <= h; z++) out += cube(x, y, z, z === h ? top : top - 8);
      if (r() > 0.93) out += cube(x, y, h + 1, 100);
    }
  }
  // floating blocks + pixel stars
  let sky = "";
  for (let i = 0; i < 22; i++) sky += `<rect x="${Math.floor(r() * 98) * 4}" y="${Math.floor(r() * 24) * 4}" width="${r() > 0.85 ? 6 : 3}" height="${r() > 0.85 ? 6 : 3}" style="fill:${tone(30 + Math.floor(r() * 50))}"/>`;
  const fx = r() > 0.5 ? 1 : size - 2;
  return `<svg viewBox="0 0 ${W} ${H}" preserveAspectRatio="xMidYMid slice" xmlns="http://www.w3.org/2000/svg" aria-hidden="true" class="voxel">${sky}${out}${cube(fx, size - 1 - fx, 6.2, 100, ' class="voxel-float"')}</svg>`;
}
