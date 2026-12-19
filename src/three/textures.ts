import * as THREE from "three";

/** procedural planet texture on a 2D canvas */
export function makePlanetTexture(opts: {
  base: string;
  bands?: string[];
  spots?: number;
  seed?: number;
  size?: number;
}): THREE.CanvasTexture {
  const w = opts.size || 512;
  const h = Math.floor(w / 2);
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  const ctx = c.getContext("2d")!;
  ctx.fillStyle = opts.base;
  ctx.fillRect(0, 0, w, h);
  let s = opts.seed || 7;
  const rnd = () => {
    s = (s * 1664525 + 1013904223) % 4294967296;
    return s / 4294967296;
  };
  // clouds / bands
  const bands = opts.bands || [];
  const bandCount = Math.max(bands.length * 3, 14);
  for (let i = 0; i < bandCount; i++) {
    const y = (i / bandCount) * h + (rnd() - 0.5) * 10;
    const bh = h / bandCount + rnd() * (h / bandCount);
    const col = bands.length ? bands[i % bands.length] : opts.base;
    ctx.globalAlpha = 0.25 + rnd() * 0.35;
    ctx.fillStyle = col;
    ctx.beginPath();
    ctx.ellipse(w / 2, y, w * (0.9 + rnd() * 0.3), bh, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  // spots
  const spots = opts.spots ?? 60;
  for (let i = 0; i < spots; i++) {
    const x = rnd() * w;
    const y = rnd() * h;
    const r = 4 + rnd() * 26;
    const g = ctx.createRadialGradient(x, y, 0, x, y, r);
    const light = rnd() > 0.5;
    g.addColorStop(0, light ? "rgba(255,255,255,0.22)" : "rgba(0,0,0,0.28)");
    g.addColorStop(1, "rgba(0,0,0,0)");
    ctx.globalAlpha = 1;
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  return tex;
}

/** soft radial glow sprite texture */
export function makeGlowTexture(color = "255,220,150"): THREE.CanvasTexture {
  const size = 256;
  const c = document.createElement("canvas");
  c.width = c.height = size;
  const ctx = c.getContext("2d")!;
  const g = ctx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
  g.addColorStop(0, `rgba(${color},1)`);
  g.addColorStop(0.25, `rgba(${color},0.55)`);
  g.addColorStop(0.6, `rgba(${color},0.12)`);
  g.addColorStop(1, `rgba(${color},0)`);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, size, size);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/** sun halo: soft corona glow with subtle rays */
export function makeSunHaloTexture(): THREE.CanvasTexture {
  const size = 512;
  const c = document.createElement("canvas");
  c.width = c.height = size;
  const ctx = c.getContext("2d")!;
  const cx = size / 2;
  // corona rays
  const rays = 110;
  for (let i = 0; i < rays; i++) {
    const a = (i / rays) * Math.PI * 2 + Math.sin(i * 12.9898) * 0.08;
    const len = cx * (0.6 + 0.4 * Math.abs(Math.sin(i * 7.13)));
    const w = 0.004 + 0.012 * Math.abs(Math.sin(i * 3.71));
    const rIn = cx * 0.22;
    const g = ctx.createLinearGradient(cx + Math.cos(a) * rIn, cx + Math.sin(a) * rIn, cx + Math.cos(a) * len, cx + Math.sin(a) * len);
    g.addColorStop(0, "rgba(255,228,175,0.22)");
    g.addColorStop(0.5, "rgba(255,170,90,0.07)");
    g.addColorStop(1, "rgba(255,120,40,0)");
    ctx.strokeStyle = g;
    ctx.lineWidth = size * w;
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(a) * rIn, cx + Math.sin(a) * rIn);
    ctx.lineTo(cx + Math.cos(a) * len, cx + Math.sin(a) * len);
    ctx.stroke();
  }
  // radial photosphere glow
  const g = ctx.createRadialGradient(cx, cx, 0, cx, cx, cx);
  g.addColorStop(0, "rgba(255,252,240,1)");
  g.addColorStop(0.14, "rgba(255,240,200,0.95)");
  g.addColorStop(0.22, "rgba(255,205,120,0.55)");
  g.addColorStop(0.34, "rgba(255,150,60,0.22)");
  g.addColorStop(0.55, "rgba(255,100,30,0.07)");
  g.addColorStop(0.8, "rgba(255,70,10,0.02)");
  g.addColorStop(1, "rgba(255,60,0,0)");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, size, size);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/** realistic Saturn ring cross-section: C ring, bright B ring, Cassini division, A ring, Encke gap */
export function makeRingTexture(): THREE.CanvasTexture {
  const w = 1024;
  const h = 8;
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  const ctx = c.getContext("2d")!;
  const img = ctx.createImageData(w, h);
  let s = 4242;
  const rnd = () => {
    s = (s * 1664525 + 1013904223) % 4294967296;
    return s / 4294967296;
  };
  // fine ringlets: blend of smooth profile and random density detail
  const profile = (x: number) => {
    // x: 0 = inner edge, 1 = outer edge
    let a = 0;
    let base = 0.42;
    let col = [214, 196, 168];
    if (x < 0.08) { a = 0.12 + x * 1.2; col = [150, 136, 120]; }          // faint C ring
    else if (x < 0.14) { a = 0.55; base = 0.4; }                           // inner B edge
    else if (x < 0.55) { a = 0.95; col = [232, 214, 184]; }               // dense B ring
    else if (x < 0.60) { a = 0.25; col = [150, 136, 118]; }               // inner Cassini division
    else if (x < 0.64) { a = 0.07; col = [90, 80, 70]; }                  // Cassini division
    else if (x < 0.90) { a = 0.72; col = [210, 192, 162]; }               // A ring
    else if (x < 0.915) { a = 0.12; col = [120, 108, 92]; }               // Encke gap
    else if (x < 0.98) { a = 0.42; col = [196, 178, 150]; }
    else { a = 0; }
    const soft = Math.min(1, Math.max(0, (x - 0.0) / 0.02)) * Math.min(1, Math.max(0, (1 - x) / 0.02));
    return { a: a * base * soft, col };
  };
  for (let x = 0; x < w; x++) {
    const p = profile(x / w);
    const detail = 0.72 + 0.28 * Math.sin(x * 0.9 + Math.sin(x * 0.13) * 3) + (rnd() - 0.5) * 0.22;
    const a = Math.max(0, Math.min(1, p.a * (0.85 + 0.25 * detail)));
    const shade = 0.86 + 0.18 * detail;
    for (let y = 0; y < h; y++) {
      const i = (y * w + x) * 4;
      img.data[i] = Math.min(255, p.col[0] * shade);
      img.data[i + 1] = Math.min(255, p.col[1] * shade);
      img.data[i + 2] = Math.min(255, p.col[2] * shade);
      img.data[i + 3] = Math.round(a * 255);
    }
  }
  ctx.putImageData(img, 0, 0);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.ClampToEdgeWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  return tex;
}
