import { writeFileSync, mkdirSync } from "node:fs";
import { join } from "node:path";

mkdirSync(join(process.cwd(), "public", "covers"), { recursive: true });

function rng(seed: number) {
  let s = seed;
  return () => {
    s = (s * 1664525 + 1013904223) % 4294967296;
    return s / 4294967296;
  };
}

function stars(seed: number, count: number) {
  const r = rng(seed);
  let out = "";
  for (let i = 0; i < count; i++) {
    const x = (r() * 1200).toFixed(1);
    const y = (r() * 675).toFixed(1);
    const rad = (r() * 1.6 + 0.3).toFixed(2);
    const o = (r() * 0.7 + 0.2).toFixed(2);
    out += `<circle cx="${x}" cy="${y}" r="${rad}" fill="#fff" opacity="${o}"/>`;
  }
  return out;
}

type Theme = { file: string; seed: number; c1: string; c2: string; c3: string; motif: string };

const themes: Theme[] = [
  { file: "cover-starparty.svg", seed: 11, c1: "#060b24", c2: "#2a1a6b", c3: "#f5c56b", motif: "milky" },
  { file: "cover-workshop.svg", seed: 22, c1: "#071a2e", c2: "#0b4f6c", c3: "#38e8d8", motif: "rings" },
  { file: "cover-moon.svg", seed: 33, c1: "#070b1f", c2: "#1c2b5e", c3: "#dfe8ff", motif: "moon" },
  { file: "cover-meteor.svg", seed: 44, c1: "#0b0a22", c2: "#4a1d6e", c3: "#f5c56b", motif: "meteor" },
  { file: "cover-nebula.svg", seed: 55, c1: "#0a0620", c2: "#6d1f6e", c3: "#38e8d8", motif: "nebula" },
  { file: "cover-galaxy.svg", seed: 66, c1: "#050818", c2: "#3b1c7a", c3: "#f5c56b", motif: "galaxy" },
];

function build(t: Theme) {
  const r = rng(t.seed);
  let art = "";
  if (t.motif === "milky") {
    art += `
      <g transform="rotate(-18 600 337)">
        <ellipse cx="600" cy="337" rx="620" ry="110" fill="url(#band)" opacity="0.85"/>
        <ellipse cx="600" cy="337" rx="520" ry="55" fill="${t.c3}" opacity="0.13"/>
        <ellipse cx="600" cy="337" rx="380" ry="26" fill="#fff" opacity="0.10"/>
      </g>
      <g stroke="${t.c3}" stroke-width="2" opacity="0.9" fill="none">
        <path d="M600 560 L560 520 L650 505 Z" fill="${t.c3}" opacity="0.9"/>
        <line x1="590" y1="540" x2="480" y2="610"/><line x1="620" y1="540" x2="720" y2="610"/><line x1="600" y1="560" x2="600" y2="650"/>
      </g>
      <circle cx="600" cy="525" r="16" fill="${t.c3}" opacity="0.85"/>`;
  } else if (t.motif === "rings") {
    for (let i = 0; i < 5; i++) {
      art += `<circle cx="600" cy="337" r="${80 + i * 70}" fill="none" stroke="${t.c3}" stroke-opacity="${0.5 - i * 0.08}" stroke-width="${2 + i}" stroke-dasharray="${10 + i * 6} ${14 + i * 4}"/>`;
    }
    art += `<circle cx="600" cy="337" r="58" fill="url(#planet)"/><circle cx="600" cy="337" r="58" fill="none" stroke="#fff" stroke-opacity="0.4"/>`;
  } else if (t.motif === "moon") {
    for (let i = 0; i < 12; i++) {
      const a = r() * Math.PI * 2, d = r() * 150;
      const x = 600 + Math.cos(a) * d, y = 320 + Math.sin(a) * d;
      const rad = 6 + r() * 28;
      art += `<circle cx="${x.toFixed(0)}" cy="${y.toFixed(0)}" r="${rad.toFixed(0)}" fill="#0a1230" opacity="0.32"/>`;
    }
    art += `<circle cx="600" cy="320" r="175" fill="url(#moon)"/>
      <path d="M430 300 a175 175 0 0 0 300 140 a200 200 0 0 1 -300 -140 Z" fill="#05081a" opacity="0.55"/>`;
  } else if (t.motif === "meteor") {
    for (let i = 0; i < 7; i++) {
      const x = 150 + r() * 900, y = 60 + r() * 300, len = 90 + r() * 160;
      art += `<line x1="${x}" y1="${y}" x2="${x - len}" y2="${y + len * 0.55}" stroke="url(#streak)" stroke-width="${2 + r() * 2}" stroke-linecap="round"/>`;
    }
    art += `<path d="M0 640 L180 560 L340 600 L520 540 L700 590 L880 535 L1050 585 L1200 545 L1200 675 L0 675 Z" fill="#04060f"/>`;
  } else if (t.motif === "nebula") {
    art += `<ellipse cx="400" cy="300" rx="300" ry="180" fill="${t.c3}" opacity="0.28" filter="url(#blur)"/>
      <ellipse cx="780" cy="380" rx="280" ry="200" fill="#ff5fa2" opacity="0.22" filter="url(#blur)"/>
      <ellipse cx="600" cy="330" rx="150" ry="100" fill="#fff" opacity="0.16" filter="url(#blur)"/>`;
  } else if (t.motif === "galaxy") {
    for (let arm = 0; arm < 2; arm++) {
      for (let i = 0; i < 90; i++) {
        const tt = i / 90, a = tt * 5.6 + arm * Math.PI, rad = 20 + tt * 220;
        const x = 600 + Math.cos(a) * rad, y = 330 + Math.sin(a) * rad * 0.55;
        art += `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${(1 + r() * 2.5).toFixed(1)}" fill="${i % 3 === 0 ? t.c3 : "#fff"}" opacity="${(0.85 - tt * 0.5).toFixed(2)}"/>`;
      }
    }
    art += `<circle cx="600" cy="330" r="26" fill="${t.c3}" filter="url(#blur)"/><circle cx="600" cy="330" r="9" fill="#fff"/>`;
  }

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="675" viewBox="0 0 1200 675">
  <defs>
    <radialGradient id="bg" cx="50%" cy="40%" r="80%">
      <stop offset="0%" stop-color="${t.c2}"/>
      <stop offset="55%" stop-color="${t.c1}"/>
      <stop offset="100%" stop-color="#02030a"/>
    </radialGradient>
    <linearGradient id="band" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0%" stop-color="${t.c3}" stop-opacity="0"/>
      <stop offset="30%" stop-color="${t.c2}"/>
      <stop offset="50%" stop-color="#fff" stop-opacity="0.75"/>
      <stop offset="70%" stop-color="${t.c2}"/>
      <stop offset="100%" stop-color="${t.c3}" stop-opacity="0"/>
    </linearGradient>
    <radialGradient id="planet" cx="35%" cy="30%" r="80%">
      <stop offset="0%" stop-color="#bff7f2"/>
      <stop offset="45%" stop-color="${t.c3}"/>
      <stop offset="100%" stop-color="#06202e"/>
    </radialGradient>
    <radialGradient id="moon" cx="35%" cy="30%" r="80%">
      <stop offset="0%" stop-color="#ffffff"/>
      <stop offset="55%" stop-color="#c9d6f2"/>
      <stop offset="100%" stop-color="#4a5a8a"/>
    </radialGradient>
    <linearGradient id="streak" x1="1" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="#fff" stop-opacity="0"/>
      <stop offset="100%" stop-color="${t.c3}" stop-opacity="0.95"/>
    </linearGradient>
    <filter id="blur" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="32"/></filter>
    <filter id="soft" x="-10%" y="-10%" width="120%" height="120%"><feGaussianBlur stdDeviation="6"/></filter>
  </defs>
  <rect width="1200" height="675" fill="url(#bg)"/>
  ${stars(t.seed + 7, 260)}
  ${art}
  <rect width="1200" height="675" fill="url(#vignette)"/>
  <defs><radialGradient id="vignette" cx="50%" cy="50%" r="75%"><stop offset="55%" stop-color="#000" stop-opacity="0"/><stop offset="100%" stop-color="#000" stop-opacity="0.65"/></radialGradient></defs>
</svg>`;
  writeFileSync(join(process.cwd(), "public", "covers", t.file), svg);
}

for (const t of themes) build(t);

// favicon: golden lantern
writeFileSync(
  join(process.cwd(), "public", "favicon.svg"),
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><rect width="64" height="64" rx="14" fill="#04060f"/>
  <circle cx="32" cy="32" r="20" fill="#f5c56b" opacity="0.15"/>
  <path d="M24 18h16M22 46h20M26 18v4M38 18v4M25 46v-4M39 46v-4" stroke="#f5c56b" stroke-width="3" stroke-linecap="round"/>
  <rect x="26" y="22" width="12" height="20" rx="4" fill="#f5c56b"/>
  <circle cx="32" cy="32" r="5" fill="#fff7e0"/>
  <path d="M32 22c-4 4-4 16 0 20" stroke="#fff" stroke-width="1.5" fill="none" opacity="0.7"/></svg>`,
);
console.log("covers generated");
