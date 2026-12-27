import { Suspense, useMemo, useRef, useState, useEffect } from "react";
import { Canvas, useFrame, useLoader, useThree } from "@react-three/fiber";
import * as THREE from "three";
import { makeGlowTexture, makeRingTexture } from "./textures";

export type BodyInfo = { name: string; latin: string; desc: string; fact: string };

const BODIES: Record<string, BodyInfo> = {
  lamp: { name: "چراغ", latin: "CHERAGH", desc: "نماد دانش و آگاهی؛ روزنه‌ای از نور در دل تاریکی کیهان.", fact: "نور چراغ راهنمای سفر شما در این جهان دیجیتال است." },
  earth: { name: "زمین", latin: "Earth", desc: "سیاره ما؛ تنها خانه شناخته‌شده حیات در کیهان.", fact: "سن زمین حدود ۴٫۵۴ میلیارد سال است و در فاصله ۱۵۰ میلیون کیلومتری از خورشید قرار دارد." },
  moon: { name: "ماه", latin: "Moon", desc: "نزدیک‌ترین همسایه کیهانی زمین و تنها جرم آسمانی که انسان روی آن قدم گذاشته است.", fact: "ماه هر ۲۷٫۳ روز یک بار دور زمین می‌چرخد و همیشه یک روی خود را به ما نشان می‌دهد." },
  sun: { name: "خورشید", latin: "Sun", desc: "ستاره مرکزی منظومه شمسی که نور و انرژی حیات را فراهم می‌کند.", fact: "۹۹٫۸۶٪ جرم کل منظومه شمسی در خورشید متمرکز است." },
  mercury: { name: "عطارد", latin: "Mercury", desc: "نزدیک‌ترین سیاره به خورشید و کوچک‌ترین سیاره منظومه شمسی.", fact: "یک روز عطارد (چرخش به دور خود) حدود ۵۹ روز زمینی طول می‌کشد." },
  venus: { name: "زهره", latin: "Venus", desc: "داغ‌ترین سیاره منظومه شمسی با جو غلیظ دی‌اکسید کربن.", fact: "دمای سطح زهره حدود ۴۶۵ درجه سلسیوس است؛ hotter از عطارد!" },
  mars: { name: "مریخ", latin: "Mars", desc: "سیاره سرخ؛ اصلی‌ترین مقصد برنامه‌های اکتشاف سرنشین‌دار آینده.", fact: "مریخ دو قمر کوچک به نام‌های فوبوس و دیموس دارد." },
  jupiter: { name: "مشتری", latin: "Jupiter", desc: "بزرگ‌ترین سیاره منظومه شمسی، غول گازی با لکه سرخ بزرگ.", fact: "جرم مشتری بیش از دو برابر مجموع جرم همه سیارات دیگر است." },
  saturn: { name: "زحل", latin: "Saturn", desc: "سیاره حلقه‌دار زیبا که حلقه‌هایش از یخ و سنگ ساخته شده‌اند.", fact: "حلقه‌های زحل عمدتاً از ذرات یخ با اندازه‌های مختلف تشکیل شده‌اند." },
  uranus: { name: "اورانوس", latin: "Uranus", desc: "سیاره یخی و آبی‌ـ‌سبز با محور چرخش کج؛ روی خودش می‌غلتد.", fact: "محور اورانوس حدود ۹۸ درجه کج است؛ یعنی تقریباً روی پهلو می‌چرخد." },
  neptune: { name: "نپتون", latin: "Neptune", desc: "دورترین سیاره منظومه شمسی با بادهای فوق‌سریع.", fact: "یک سال نپتون حدود ۱۶۵ سال زمینی طول می‌کشد." },
};

const SUN_POS: [number, number, number] = [10, 2, -70];

const KEYFRAMES: { p: number; pos: [number, number, number]; look: [number, number, number] }[] = [
  // Start at the logo
  { p: 0.0, pos: [0, 0.3, 15.5], look: [0, 0, 6] },
  // Pass beside Earth (not through it)
  { p: 0.15, pos: [7, 2.5, -8], look: [0, 0, -14] },
  { p: 0.25, pos: [8, 3, -14], look: [0, 0, -14] },
  // Enter the solar system, pass beside the sun (not through it)
  { p: 0.35, pos: [12, 4, -28], look: [10, 2, -70] },
  { p: 0.5, pos: [16, 6, -50], look: [10, 2, -70] },
  { p: 0.6, pos: [18, 7, -62], look: [10, 2, -70] },
  { p: 0.7, pos: [16, 8, -78], look: [10, 2, -70] },
  // Leave the solar system, enter the galaxy
  { p: 0.8, pos: [4, 7, -110], look: [-30, 10, -260] },
  { p: 0.9, pos: [-12, 9, -170], look: [-30, 10, -260] },
  { p: 1.0, pos: [-26, 13, -212], look: [-30, 10, -260] },
];

function smooth(t: number) {
  // quintic smoothstep — extra-smooth camera easing
  return t * t * t * (t * (t * 6 - 15) + 10);
}

function samplePath(p: number) {
  const k = KEYFRAMES;
  if (p <= k[0].p) return k[0];
  if (p >= k[k.length - 1].p) return k[k.length - 1];
  for (let i = 0; i < k.length - 1; i++) {
    if (p >= k[i].p && p <= k[i + 1].p) {
      const t = smooth((p - k[i].p) / (k[i + 1].p - k[i].p));
      return {
        pos: [
          k[i].pos[0] + (k[i + 1].pos[0] - k[i].pos[0]) * t,
          k[i].pos[1] + (k[i + 1].pos[1] - k[i].pos[1]) * t,
          k[i].pos[2] + (k[i + 1].pos[2] - k[i].pos[2]) * t,
        ] as [number, number, number],
        look: [
          k[i].look[0] + (k[i + 1].look[0] - k[i].look[0]) * t,
          k[i].look[1] + (k[i + 1].look[1] - k[i].look[1]) * t,
          k[i].look[2] + (k[i + 1].look[2] - k[i].look[2]) * t,
        ] as [number, number, number],
      };
    }
  }
  return k[k.length - 1];
}

function CameraRig({ reduced }: { reduced: boolean }) {
  const { camera } = useThree();
  const pos = useRef(new THREE.Vector3(0, 0.3, 15.5));
  const look = useRef(new THREE.Vector3(0, 0.2, 6));
  const cur = useRef(new THREE.Vector3(0, 0.3, 15.5));
  const curLook = useRef(new THREE.Vector3(0, 0.2, 6));

  useFrame((state, dt) => {
    const max = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
    const p = Math.min(1, Math.max(0, window.scrollY / max));
    const k = samplePath(p);
    pos.current.set(k.pos[0], k.pos[1], k.pos[2]);
    look.current.set(k.look[0], k.look[1], k.look[2]);
    const px = reduced ? 0 : state.pointer.x;
    const py = reduced ? 0 : state.pointer.y;
    const intensity = 1.6 * (1 - p * 0.4);
    pos.current.x += px * intensity;
    pos.current.y += py * intensity * 0.7;
    // gentle floating
    pos.current.y += Math.sin(state.clock.elapsedTime * 0.35) * 0.12;
    const lerp = 1 - Math.pow(0.0003, dt);
    cur.current.lerp(pos.current, lerp);
    curLook.current.lerp(look.current, lerp);
    camera.position.copy(cur.current);
    camera.lookAt(curLook.current);
  });
  return null;
}

function StarField({ count }: { count: number }) {
  const geo = useMemo(() => {
    const g = new THREE.BufferGeometry();
    const arr = new Float32Array(count * 3);
    const col = new Float32Array(count * 3);
    let s = 12345;
    const rnd = () => {
      s = (s * 1664525 + 1013904223) % 4294967296;
      return s / 4294967296;
    };
    const palette = [
      [1, 1, 1],
      [0.75, 0.85, 1],
      [1, 0.9, 0.75],
      [0.85, 0.75, 1],
      [0.7, 1, 0.95],
    ];
    for (let i = 0; i < count; i++) {
      const r = 90 + rnd() * 320;
      const theta = rnd() * Math.PI * 2;
      const phi = Math.acos(2 * rnd() - 1);
      arr[i * 3] = r * Math.sin(phi) * Math.cos(theta) - 10;
      arr[i * 3 + 1] = r * Math.cos(phi) * 0.8 + 5;
      arr[i * 3 + 2] = r * Math.sin(phi) * Math.sin(theta) - 60;
      const c = palette[Math.floor(rnd() * palette.length)];
      col[i * 3] = c[0];
      col[i * 3 + 1] = c[1];
      col[i * 3 + 2] = c[2];
    }
    g.setAttribute("position", new THREE.BufferAttribute(arr, 3));
    g.setAttribute("color", new THREE.BufferAttribute(col, 3));
    return g;
  }, [count]);

  const mat = useMemo(
    () =>
      new THREE.PointsMaterial({
        size: 1.5,
        sizeAttenuation: true,
        vertexColors: true,
        transparent: true,
        opacity: 0.95,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        map: makeGlowTexture("255,255,255"),
      }),
    [],
  );

  const ref = useRef<THREE.Points>(null);
  useFrame((state) => {
    if (ref.current) ref.current.rotation.y = state.clock.elapsedTime * 0.004;
  });
  return <points ref={ref} geometry={geo} material={mat} />;
}

function NebulaLayer() {
  const textures = useMemo(() => {
    return [
      { tex: makeGlowTexture("150,90,255"), pos: [-90, 30, -180] as [number, number, number], scale: 190, op: 0.4 },
      { tex: makeGlowTexture("60,140,255"), pos: [80, -20, -140] as [number, number, number], scale: 160, op: 0.32 },
      { tex: makeGlowTexture("56,232,216"), pos: [30, 50, -110] as [number, number, number], scale: 100, op: 0.16 },
      { tex: makeGlowTexture("255,130,190"), pos: [-50, -30, -230] as [number, number, number], scale: 170, op: 0.26 },
    ];
  }, []);
  const refs = useRef<(THREE.Sprite | null)[]>([]);
  useFrame((state) => {
    refs.current.forEach((s, i) => {
      if (!s) return;
      const t = state.clock.elapsedTime;
      s.material.rotation = t * 0.02 * (i % 2 ? 1 : -1) + i;
      const base = textures[i].op;
      s.material.opacity = base * (0.85 + 0.15 * Math.sin(t * 0.3 + i * 1.7));
    });
  });
  return (
    <>
      {textures.map((n, i) => (
        <sprite
          key={i}
          ref={(el) => {
            refs.current[i] = el;
          }}
          position={n.pos}
          scale={[n.scale, n.scale, 1]}
        >
          <spriteMaterial map={n.tex} transparent opacity={n.op} depthWrite={false} blending={THREE.AdditiveBlending} fog={false} />
        </sprite>
      ))}
    </>
  );
}

function Selectable({
  info,
  onSelect,
  children,
}: {
  info: string;
  onSelect?: (b: BodyInfo) => void;
  children: React.ReactNode;
}) {
  const [hover, setHover] = useState(false);
  useEffect(() => {
    document.body.style.cursor = hover ? "pointer" : "";
    return () => {
      document.body.style.cursor = "";
    };
  }, [hover]);
  return (
    <group
      onClick={(e) => {
        e.stopPropagation();
        onSelect?.(BODIES[info]);
      }}
      onPointerOver={(e) => {
        e.stopPropagation();
        setHover(true);
      }}
      onPointerOut={() => setHover(false)}
      scale={hover ? 1.04 : 1}
    >
      {children}
    </group>
  );
}

const EARTH_VERTEX = `
varying vec2 vUv;
varying vec3 vNormalW;
varying vec3 vWorld;
void main() {
  vUv = uv;
  vec4 wp = modelMatrix * vec4(position, 1.0);
  vWorld = wp.xyz;
  vNormalW = normalize(mat3(modelMatrix) * normal);
  gl_Position = projectionMatrix * viewMatrix * wp;
}
`;

// Blue Marble day map + city lights on the night side + ocean sun glint + air rim
const EARTH_FRAGMENT = `
uniform sampler2D uDay;
uniform sampler2D uNight;
uniform sampler2D uSpec;
uniform vec3 uSun;
varying vec2 vUv;
varying vec3 vNormalW;
varying vec3 vWorld;
void main() {
  vec3 N = normalize(vNormalW);
  vec3 L = normalize(uSun - vWorld);
  vec3 V = normalize(cameraPosition - vWorld);
  float ndl = dot(N, L);
  float day = smoothstep(-0.14, 0.3, ndl);
  vec3 dayCol = texture2D(uDay, vUv).rgb;
  vec3 nightCol = texture2D(uNight, vUv).rgb;
  float water = texture2D(uSpec, vUv).r;
  vec3 H = normalize(L + V);
  float glint = pow(max(dot(N, H), 0.0), 46.0) * water * day * 0.9;
  float fres = pow(1.0 - max(dot(N, V), 0.0), 3.0);
  vec3 air = vec3(0.28, 0.55, 1.0) * fres * (0.2 + 0.85 * day);
  vec3 col = dayCol * (0.05 + day * 1.3);
  col += dayCol * vec3(1.0, 0.85, 0.65) * pow(max(ndl, 0.0), 1.0) * 0.18 * day;
  col += nightCol * (1.0 - day) * 1.7;
  col += vec3(1.0, 0.94, 0.82) * glint;
  col += air;
  gl_FragColor = vec4(col, 1.0);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}
`;

const CLOUD_FRAGMENT = `
uniform sampler2D uMap;
uniform vec3 uSun;
varying vec2 vUv;
varying vec3 vNormalW;
varying vec3 vWorld;
void main() {
  vec4 c = texture2D(uMap, vUv);
  vec3 N = normalize(vNormalW);
  vec3 L = normalize(uSun - vWorld);
  float day = smoothstep(-0.2, 0.4, dot(N, L));
  float a = c.a * (0.18 + 0.62 * day);
  vec3 col = vec3(1.0, 0.98, 0.95) * (0.12 + 1.0 * day);
  gl_FragColor = vec4(col, a);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}
`;

function Earth({ onSelect, reduced, textures }: { onSelect?: (b: BodyInfo) => void; reduced: boolean; textures: any }) {
  const earth = useRef<THREE.Mesh>(null);
  const clouds = useRef<THREE.Mesh>(null);
  const moonPivot = useRef<THREE.Group>(null);
  const sunPos = useMemo(() => new THREE.Vector3(10, 2, -70), []);
  const earthMat = useMemo(
    () =>
      new THREE.ShaderMaterial({
        uniforms: {
          uDay: { value: textures.earth },
          uNight: { value: textures.lights },
          uSpec: { value: textures.spec },
          uSun: { value: sunPos },
        },
        vertexShader: EARTH_VERTEX,
        fragmentShader: EARTH_FRAGMENT,
      }),
    [textures, sunPos],
  );
  const cloudMat = useMemo(
    () =>
      new THREE.ShaderMaterial({
        uniforms: { uMap: { value: textures.clouds }, uSun: { value: sunPos } },
        vertexShader: EARTH_VERTEX,
        fragmentShader: CLOUD_FRAGMENT,
        transparent: true,
        depthWrite: false,
      }),
    [textures, sunPos],
  );
  useFrame((state) => {
    const t = state.clock.elapsedTime;
    if (earth.current) earth.current.rotation.y = reduced ? 2.2 : 2.2 + t * 0.045;
    if (clouds.current) clouds.current.rotation.y = reduced ? 2.5 : 2.5 + t * 0.058;
    if (moonPivot.current) moonPivot.current.rotation.y = reduced ? 1.2 : t * 0.06;
  });
  return (
    <group position={[0, 0, -14]}>
      <Selectable info="earth" onSelect={onSelect}>
        <mesh ref={earth} rotation={[0.25, 0, 0.2]} material={earthMat}>
          <sphereGeometry args={[4.2, 64, 64]} />
        </mesh>
        <mesh ref={clouds} rotation={[0.25, 0, 0.2]} material={cloudMat}>
          <sphereGeometry args={[4.28, 48, 48]} />
        </mesh>
        {/* atmosphere glow */}
        <mesh scale={1.045}>
          <sphereGeometry args={[4.2, 48, 48]} />
          <meshBasicMaterial color="#3f8fff" transparent opacity={0.1} side={THREE.BackSide} blending={THREE.AdditiveBlending} depthWrite={false} />
        </mesh>
      </Selectable>
      <group ref={moonPivot}>
        <Selectable info="moon" onSelect={onSelect}>
          <mesh position={[7.6, 0.6, 0]}>
            <sphereGeometry args={[1.1, 32, 32]} />
            <meshStandardMaterial map={textures.moon} roughness={1} />
          </mesh>
        </Selectable>
      </group>
    </group>
  );
}

function Sun({ reduced }: { reduced: boolean }) {
  const light = useRef<THREE.PointLight>(null);
  const core = useRef<THREE.Mesh>(null);
  const glow = useRef<THREE.Sprite>(null);
  useFrame((state) => {
    const t = state.clock.elapsedTime;
    if (core.current) core.current.scale.setScalar(1 + 0.018 * Math.sin(t * 1.4));
    if (glow.current) {
      const s = 26 + 1.5 * Math.sin(t * 0.8);
      glow.current.scale.set(s, s, 1);
      glow.current.material.opacity = 0.55 + 0.08 * Math.sin(t * 1.1);
    }
    if (light.current) light.current.intensity = 90 * (0.96 + 0.04 * Math.sin(t * 2.0));
  });
  return (
    <group position={SUN_POS}>
      <mesh ref={core}>
        <sphereGeometry args={[4.4, 64, 64]} />
        <meshBasicMaterial color="#ffd93e" toneMapped={false} />
      </mesh>
      <sprite ref={glow} scale={[26, 26, 1]}>
        <spriteMaterial map={useMemo(() => makeGlowTexture("255,210,120"), [])} transparent opacity={0.55} depthWrite={false} blending={THREE.AdditiveBlending} />
      </sprite>
      <pointLight ref={light} color="#fff0d6" intensity={90} distance={360} decay={0} />
    </group>
  );
}

function Planet({
  name,
  radius,
  distance,
  speed,
  initialAngle,
  onSelect,
  children,
  tilt = 0.2,
  reduced,
}: {
  name: string;
  radius: number;
  distance: number;
  speed: number;
  initialAngle: number;
  onSelect?: (b: BodyInfo) => void;
  children: React.ReactNode;
  tilt?: number;
  reduced: boolean;
}) {
  const pivot = useRef<THREE.Group>(null);
  const mesh = useRef<THREE.Group>(null);
  useFrame((state) => {
    const t = state.clock.elapsedTime;
    if (pivot.current) pivot.current.rotation.y = initialAngle + (reduced ? 0 : t * speed);
    if (mesh.current) mesh.current.rotation.y = reduced ? 0 : t * (0.35 / Math.max(0.5, radius));
  });
  return (
    <group position={SUN_POS}>
      <group ref={pivot} rotation={[0.05, 0, 0.04]}>
        <group position={[distance, 0, 0]}>
          <Selectable info={name} onSelect={onSelect}>
            <group ref={mesh} rotation={[tilt, 0, 0]}>
              {children}
            </group>
          </Selectable>
        </group>
      </group>
    </group>
  );
}

// ring geometry with radial UVs so the ring texture maps across the radius
function makeRingGeo(inner: number, outer: number) {
  const g = new THREE.RingGeometry(inner, outer, 160, 4);
  const pos = g.attributes.position;
  const uv = g.attributes.uv;
  for (let i = 0; i < pos.count; i++) {
    const r = Math.hypot(pos.getX(i), pos.getY(i));
    uv.setXY(i, (r - inner) / (outer - inner), 0.5);
  }
  uv.needsUpdate = true;
  return g;
}

function SolarSystem({ onSelect, reduced }: { onSelect?: (b: BodyInfo) => void; reduced: boolean }) {
  // real NASA-based equirectangular maps (Solar System Scope, CC BY 4.0)
  const raw = {
    mercury: useLoader(THREE.TextureLoader, "/textures/planet_mercury.jpg"),
    venus: useLoader(THREE.TextureLoader, "/textures/planet_venus_atmosphere.jpg"),
    mars: useLoader(THREE.TextureLoader, "/textures/planet_mars.jpg"),
    jupiter: useLoader(THREE.TextureLoader, "/textures/planet_jupiter.jpg"),
    saturn: useLoader(THREE.TextureLoader, "/textures/planet_saturn.jpg"),
    uranus: useLoader(THREE.TextureLoader, "/textures/planet_uranus.jpg"),
    neptune: useLoader(THREE.TextureLoader, "/textures/planet_neptune.jpg"),
  };
  const ring = useMemo(() => makeRingTexture(), []);
  useMemo(() => {
    for (const t of Object.values(raw)) {
      t.colorSpace = THREE.SRGBColorSpace;
      t.anisotropy = 8;
      t.wrapS = THREE.RepeatWrapping;
    }
  }, [raw]);
  const tex = { ...raw, ring };
  const ringGeo = useMemo(() => makeRingGeo(1.32, 2.38), []);

  return (
    <>
      <Planet name="mercury" radius={0.5} distance={9} speed={0.32} initialAngle={0.4} onSelect={onSelect} reduced={reduced} tilt={0.02}>
        <mesh><sphereGeometry args={[0.5, 48, 48]} /><meshStandardMaterial map={tex.mercury} roughness={1} metalness={0} /></mesh>
      </Planet>
      <Planet name="venus" radius={0.92} distance={13.5} speed={0.24} initialAngle={2.1} onSelect={onSelect} reduced={reduced} tilt={3.09}>
        <mesh><sphereGeometry args={[0.92, 48, 48]} /><meshStandardMaterial map={tex.venus} roughness={0.95} metalness={0} /></mesh>
      </Planet>
      <Planet name="mars" radius={0.68} distance={18.5} speed={0.18} initialAngle={3.4} onSelect={onSelect} reduced={reduced} tilt={0.44}>
        <mesh><sphereGeometry args={[0.68, 48, 48]} /><meshStandardMaterial map={tex.mars} roughness={1} metalness={0} /></mesh>
      </Planet>
      <Planet name="jupiter" radius={2.7} distance={27} speed={0.12} initialAngle={5.2} onSelect={onSelect} reduced={reduced} tilt={0.05}>
        <mesh><sphereGeometry args={[2.7, 64, 64]} /><meshStandardMaterial map={tex.jupiter} roughness={1} metalness={0} /></mesh>
      </Planet>
      <Planet name="saturn" radius={2.25} distance={37.5} speed={0.09} initialAngle={0.9} onSelect={onSelect} reduced={reduced} tilt={0.47}>
        <mesh><sphereGeometry args={[2.25, 64, 64]} /><meshStandardMaterial map={tex.saturn} roughness={1} metalness={0} /></mesh>
        <mesh geometry={ringGeo} rotation={[Math.PI / 2, 0, 0]}>
          <meshBasicMaterial map={tex.ring} transparent side={THREE.DoubleSide} depthWrite={false} />
        </mesh>
      </Planet>
      <Planet name="uranus" radius={1.55} distance={46.5} speed={0.06} initialAngle={2.7} onSelect={onSelect} reduced={reduced} tilt={1.71}>
        <mesh><sphereGeometry args={[1.55, 48, 48]} /><meshStandardMaterial map={tex.uranus} roughness={1} metalness={0} /></mesh>
      </Planet>
      <Planet name="neptune" radius={1.5} distance={55} speed={0.045} initialAngle={4.0} onSelect={onSelect} reduced={reduced} tilt={0.49}>
        <mesh><sphereGeometry args={[1.5, 48, 48]} /><meshStandardMaterial map={tex.neptune} roughness={1} metalness={0} /></mesh>
      </Planet>
    </>
  );
}

function Galaxy({ reduced }: { reduced: boolean }) {
  const geo = useMemo(() => {
    const count = 6000;
    const g = new THREE.BufferGeometry();
    const pos = new Float32Array(count * 3);
    const col = new Float32Array(count * 3);
    let s = 987;
    const rnd = () => {
      s = (s * 1664525 + 1013904223) % 4294967296;
      return s / 4294967296;
    };
    const cCore = new THREE.Color("#ffe3a8");
    const cMid = new THREE.Color("#b78cff");
    const cEdge = new THREE.Color("#4a7dff");
    for (let i = 0; i < count; i++) {
      const arms = 3;
      const arm = i % arms;
      const t = Math.pow(rnd(), 0.65);
      const radius = 2 + t * 62;
      const angle = t * 5.5 + (arm * Math.PI * 2) / arms + (rnd() - 0.5) * (0.5 - t * 0.3);
      const spread = (1 - t) * 2.2 + 0.6;
      pos[i * 3] = Math.cos(angle) * radius + (rnd() - 0.5) * spread * 2;
      pos[i * 3 + 1] = (rnd() - 0.5) * spread * (2.5 - t) + (rnd() - 0.5) * 1.5;
      pos[i * 3 + 2] = Math.sin(angle) * radius * 0.55 + (rnd() - 0.5) * spread * 2;
      const c = t < 0.35 ? cCore.clone().lerp(cMid, t / 0.35) : cMid.clone().lerp(cEdge, (t - 0.35) / 0.65);
      const b = 0.6 + rnd() * 0.6;
      col[i * 3] = c.r * b;
      col[i * 3 + 1] = c.g * b;
      col[i * 3 + 2] = c.b * b;
    }
    g.setAttribute("position", new THREE.BufferAttribute(pos, 3));
    g.setAttribute("color", new THREE.BufferAttribute(col, 3));
    return g;
  }, []);
  const ref = useRef<THREE.Points>(null);
  const dot = useMemo(
    () =>
      new THREE.PointsMaterial({
        size: 1.6,
        sizeAttenuation: true,
        vertexColors: true,
        transparent: true,
        opacity: 0.95,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        map: makeGlowTexture("255,255,255"),
      }),
    [],
  );
  useFrame((state) => {
    if (ref.current && !reduced) ref.current.rotation.y = state.clock.elapsedTime * 0.015;
  });
  return (
    <group position={[-30, 10, -260]} rotation={[0.5, 0, -0.25]}>
      <points ref={ref} geometry={geo} material={dot} />
      <sprite scale={[70, 70, 1]}>
        <spriteMaterial map={useMemo(() => makeGlowTexture("200,180,255"), [])} transparent opacity={0.45} depthWrite={false} blending={THREE.AdditiveBlending} />
      </sprite>
    </group>
  );
}

// center piece: the CHERAGH logo replaces the old 3D lamp in the same spot
function Logo({
  onSelect,
  reduced,
  textures,
  logo,
}: {
  onSelect?: (b: BodyInfo) => void;
  reduced: boolean;
  textures: { glow: THREE.Texture };
  logo: THREE.Texture;
}) {
  const plane = useRef<THREE.Mesh>(null);
  const glow = useRef<THREE.Sprite>(null);
  const light = useRef<THREE.PointLight>(null);
  const start = useRef<number | null>(null);
  const energy = useRef(0);
  const { camera } = useThree();

  useFrame((state, dt) => {
    const t = state.clock.elapsedTime;
    if (start.current === null) start.current = t;
    const target = reduced ? 1 : Math.min(1, (t - start.current) / 1.8);
    energy.current += (target - energy.current) * Math.min(1, dt * 2.4);
    const e = smooth(Math.min(1, energy.current));
    const mobile = window.innerWidth < 768;
    const x = mobile ? 0 : -2.1;
    const y = mobile ? 3 : (0.5 + Math.sin(t * 0.9) * 0.1);
    const s = mobile ? 0.42 + e * 0.06 : 0.74 + e * 0.26;
    if (light.current) {
      light.current.intensity = e * 11 * (0.94 + 0.06 * Math.sin(t * 2.2));
      light.current.position.set(x, y, 1.2);
    }
    if (plane.current) {
      plane.current.quaternion.copy(camera.quaternion);
      plane.current.scale.setScalar(s);
      plane.current.position.set(x, y, 0.05);
    }
    if (glow.current) {
      glow.current.position.set(x, y, -0.8);
      const g = mobile ? 4.5 : 9;
      glow.current.scale.set(g, g, 1);
    }
  });

  return (
    <group position={[0, 0, 6]}>
      <Selectable info="lamp" onSelect={onSelect}>
        <mesh ref={plane} position={[0.15, 0.3, 0.05]}>
          <planeGeometry args={[2.0, 3.08]} />
          <meshBasicMaterial map={logo} transparent opacity={0.96} depthWrite={false} toneMapped={false} />
        </mesh>
        <pointLight ref={light} color="#ffd58a" intensity={0} distance={60} decay={0} position={[0.15, 0.3, 1.2]} />
        <sprite ref={glow} position={[0.15, 0.3, -0.8]} scale={[9, 9, 1]}>
          <spriteMaterial map={textures.glow} transparent opacity={0.32} depthWrite={false} blending={THREE.AdditiveBlending} />
        </sprite>
      </Selectable>
    </group>
  );
}

function Scene({ onSelect, reduced, quality }: { onSelect?: (b: BodyInfo) => void; reduced: boolean; quality: "low" | "high" }) {
  const textures = {
    earth: useLoader(THREE.TextureLoader, "/textures/earth.jpg"),
    lights: useLoader(THREE.TextureLoader, "/textures/earth_lights.png"),
    spec: useLoader(THREE.TextureLoader, "/textures/earth_spec.jpg"),
    clouds: useLoader(THREE.TextureLoader, "/textures/earth_clouds.png"),
    moon: useLoader(THREE.TextureLoader, "/textures/moon.jpg"),
    logo: useLoader(THREE.TextureLoader, "/logo-light.png"),
  };
  useMemo(() => {
    textures.earth.colorSpace = THREE.SRGBColorSpace;
    textures.lights.colorSpace = THREE.SRGBColorSpace;
    textures.spec.colorSpace = THREE.NoColorSpace;
    textures.clouds.colorSpace = THREE.SRGBColorSpace;
    textures.moon.colorSpace = THREE.SRGBColorSpace;
    textures.logo.colorSpace = THREE.SRGBColorSpace;
    textures.earth.anisotropy = 8;
  }, [textures]);
  const glowTex = useMemo(() => ({ glow: makeGlowTexture("255,210,130"), glowBlue: makeGlowTexture("80,160,255") }), []);

  return (
    <>
      <color attach="background" args={["#03050e"]} />
      <fog attach="fog" args={["#03050e", 120, 460]} />
      <ambientLight intensity={0.22} color="#8fa4ff" />
      <hemisphereLight args={["#3b4d9a", "#0a0a1a", 0.35]} />
      <CameraRig reduced={reduced} />
      <StarField count={quality === "high" ? 4200 : 1600} />
      <NebulaLayer />
      <Suspense fallback={null}>
        <Logo onSelect={onSelect} reduced={reduced} textures={glowTex} logo={textures.logo} />
        <Sun reduced={reduced} />
        <Earth onSelect={onSelect} reduced={reduced} textures={{ ...textures, ...glowTex }} />
        <SolarSystem onSelect={onSelect} reduced={reduced} />
        <Galaxy reduced={reduced} />
      </Suspense>
    </>
  );
}

export default function SpaceJourney({ onSelect }: { onSelect?: (b: BodyInfo) => void }) {
  const [webgl, setWebgl] = useState(true);
  const [reduced, setReduced] = useState(false);
  const [quality, setQuality] = useState<"low" | "high">("high");

  useEffect(() => {
    try {
      const c = document.createElement("canvas");
      if (!c.getContext("webgl2") && !c.getContext("webgl")) setWebgl(false);
    } catch {
      setWebgl(false);
    }
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    setReduced(mq.matches);
    const onChange = () => setReduced(mq.matches);
    mq.addEventListener?.("change", onChange);
    const isMobile = window.innerWidth < 768 || /Android|iPhone|iPad/i.test(navigator.userAgent);
    setQuality(isMobile ? "low" : "high");
    return () => mq.removeEventListener?.("change", onChange);
  }, []);

  if (!webgl) {
    return (
      <div className="fixed inset-0 -z-10 aurora-bg">
        <div className="absolute inset-0 opacity-70" style={{ backgroundImage: "radial-gradient(2px 2px at 20% 30%, #fff, transparent), radial-gradient(1px 1px at 70% 20%, #fff, transparent), radial-gradient(2px 2px at 40% 70%, #ffe3a8, transparent), radial-gradient(1px 1px at 85% 60%, #fff, transparent), radial-gradient(1.5px 1.5px at 10% 85%, #9f8cff, transparent)" }} />
      </div>
    );
  }

  return (
    <div className="fixed inset-0 -z-10">
      <Canvas
        dpr={quality === "high" ? [1, 1.75] : [1, 1.25]}
        camera={{ fov: 55, near: 0.1, far: 900, position: [0, 0.3, 15.5] }}
        gl={{ antialias: quality === "high", powerPreference: "high-performance", alpha: false }}
        onCreated={({ gl }) => {
          gl.toneMapping = THREE.ACESFilmicToneMapping;
          gl.toneMappingExposure = 1.15;
        }}
      >
        <Scene onSelect={onSelect} reduced={reduced} quality={quality} />
      </Canvas>
    </div>
  );
}
