import * as THREE from 'three';

type BurstKind = 'chrysanthemum' | 'willow' | 'doubleRing' | 'heart';

interface Spark {
  active: boolean;
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  r: number;
  g: number;
  b: number;
  age: number;
  life: number;
  size: number;
  drag: number;
  gravity: number;
  strobe: number;
}

interface Rocket {
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  targetY: number;
  kind: BurstKind;
  color: [number, number, number];
}

// Bảng màu pháo bông lễ hội sang trọng đa sắc (vàng champagne, hồng cánh sen, tím oải hương, xanh ngọc băng, san hô, kim cương)
const FESTIVE_COLORS: [number, number, number][] = [
  [1.0, 0.82, 0.4],   // #ffd166 vàng champagne
  [1.0, 0.3, 0.58],   // #ff4d94 hồng cánh sen
  [0.75, 0.52, 0.99], // #c084fc tím oải hương
  [0.49, 0.83, 0.99], // #7dd3fc xanh ngọc băng
  [1.0, 0.49, 0.37],  // #ff7e5f san hô rực
  [1.0, 1.0, 1.0],    // #ffffff trắng kim cương
];

const VERTEX_SHADER = /* glsl */ `
  uniform float uPixelRatio;
  uniform float uTime;

  attribute vec3 aColor;
  attribute float aSize;
  attribute float aAlpha;
  attribute float aStrobe;

  varying vec3 vColor;
  varying float vAlpha;

  void main() {
    vec4 mvPos = modelViewMatrix * vec4(position, 1.0);
    gl_Position = projectionMatrix * mvPos;

    float flicker = aStrobe > 0.5
      ? (0.35 + 0.65 * step(0.32, fract(uTime * 15.0 + position.x * 7.1 + position.y * 5.3)))
      : 1.0;

    gl_PointSize = clamp(aSize * uPixelRatio * (13.0 / max(1.8, -mvPos.z)), 0.0, 42.0);
    // HDR 1.65–1.95 để bắt sáng lộng lẫy rực rỡ qua UnrealBloomPass
    vColor = aColor * (1.65 + aStrobe * 0.3);
    vAlpha = aAlpha * flicker;
  }
`;

const FRAGMENT_SHADER = /* glsl */ `
  varying vec3 vColor;
  varying float vAlpha;

  void main() {
    if (vAlpha <= 0.01) discard;
    vec2 uv = gl_PointCoord * 2.0 - 1.0;
    float d = length(uv);
    if (d > 1.0) discard;

    float core = exp(-d * d * 6.5);
    float glow = pow(1.0 - d, 1.95);
    vec3 col = mix(vColor, vec3(1.85, 1.8, 1.82), core * 0.62);

    gl_FragColor = vec4(col, glow * vAlpha);
  }
`;

const rand = (a: number, b: number) => a + Math.random() * (b - a);
const pick = <T,>(arr: readonly T[]) => arr[(Math.random() * arr.length) | 0];

export type FireworkDensity = 'calm' | 'reading' | 'finale';

export interface Fireworks3DSystem {
  points: THREE.Points<THREE.BufferGeometry, THREE.ShaderMaterial>;
  setDensity: (d: FireworkDensity) => void;
  burstAt: (x: number, y: number, z: number, kind?: BurstKind) => void;
  launchSalvo: (count?: number) => void;
  launchHeartSalvo: (count?: number) => void;
  update: (time: number, dt: number) => void;
  dispose: () => void;
}

export function createFireworks3DSystem(isMobile: boolean): Fireworks3DSystem {
  const maxSparks = isMobile ? 3600 : 6600;

  const positions = new Float32Array(maxSparks * 3);
  const colors = new Float32Array(maxSparks * 3);
  const sizes = new Float32Array(maxSparks);
  const alphas = new Float32Array(maxSparks);
  const strobes = new Float32Array(maxSparks);

  const pool: Spark[] = Array.from({ length: maxSparks }, () => ({
    active: false,
    x: 0,
    y: -999,
    z: 0,
    vx: 0,
    vy: 0,
    vz: 0,
    r: 1,
    g: 1,
    b: 1,
    age: 0,
    life: 1,
    size: 0,
    drag: 0.96,
    gravity: 1.5,
    strobe: 0,
  }));

  let cursor = 0;
  const rockets: Rocket[] = [];
  let density: FireworkDensity = 'calm';
  let nextAutoIn = 0.7;

  const spawnSpark = (
    x: number,
    y: number,
    z: number,
    vx: number,
    vy: number,
    vz: number,
    c: [number, number, number],
    life: number,
    size: number,
    drag: number,
    gravity: number,
    strobe = 0,
  ) => {
    const sp = pool[cursor];
    cursor = (cursor + 1) % maxSparks;
    sp.active = true;
    sp.x = x;
    sp.y = y;
    sp.z = z;
    sp.vx = vx;
    sp.vy = vy;
    sp.vz = vz;
    sp.r = c[0];
    sp.g = c[1];
    sp.b = c[2];
    sp.age = 0;
    sp.life = life;
    sp.size = size;
    sp.drag = drag;
    sp.gravity = gravity;
    sp.strobe = strobe;
  };

  const burstAt = (x: number, y: number, z: number, forcedKind?: BurstKind) => {
    const kind: BurstKind =
      forcedKind ??
      (() => {
        const r = Math.random();
        if (r < 0.36) return 'chrysanthemum';
        if (r < 0.64) return 'willow';
        if (r < 0.84) return 'doubleRing';
        return 'heart';
      })();

    const primary = pick(FESTIVE_COLORS);
    const secondary = pick(FESTIVE_COLORS);

    // Chớp sáng tâm vụ nổ lộng lẫy
    spawnSpark(x, y, z, 0, 0, 0, [1.0, 0.98, 0.94], 0.18, 16.0, 0.88, 0, 0);

    if (kind === 'heart') {
      const n = isMobile ? 120 : 170;
      const heartCol: [number, number, number] = Math.random() < 0.65 ? [1.0, 0.3, 0.58] : [1.0, 0.82, 0.4];
      for (let i = 0; i < n; i++) {
        const t = (i / n) * Math.PI * 2;
        const hx = 16 * Math.pow(Math.sin(t), 3);
        const hy = 13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t);
        const s = 0.25 + (i % 2) * 0.03;
        spawnSpark(
          x,
          y,
          z,
          hx * s,
          hy * s,
          rand(-0.55, 0.55),
          i % 5 === 0 ? [1.0, 1.0, 1.0] : heartCol,
          rand(1.45, 2.15),
          rand(3.0, 4.4),
          0.956,
          0.62,
          Math.random() < 0.42 ? 1 : 0,
        );
      }
      return;
    }

    if (kind === 'doubleRing') {
      // Hai vòng sáng đồng tâm 3D đa sắc lộng lẫy
      const outerN = isMobile ? 76 : 110;
      const innerN = isMobile ? 48 : 72;
      const tiltX = rand(-0.65, 0.65);
      const tiltY = rand(-0.65, 0.65);
      const q = new THREE.Quaternion().setFromEuler(new THREE.Euler(tiltX, tiltY, 0));
      const v = new THREE.Vector3();

      for (let i = 0; i < outerN; i++) {
        const a = (i / outerN) * Math.PI * 2;
        v.set(Math.cos(a) * 4.2, Math.sin(a) * 4.2, 0).applyQuaternion(q);
        spawnSpark(x, y, z, v.x, v.y, v.z, primary, rand(1.35, 1.95), rand(3.0, 4.3), 0.956, 0.85, Math.random() < 0.4 ? 1 : 0);
      }
      for (let i = 0; i < innerN; i++) {
        const a = (i / innerN) * Math.PI * 2;
        v.set(Math.cos(a) * 2.35, Math.sin(a) * 2.35, 0).applyQuaternion(q);
        spawnSpark(x, y, z, v.x, v.y, v.z, secondary, rand(1.2, 1.75), rand(2.6, 3.8), 0.955, 0.78, Math.random() < 0.35 ? 1 : 0);
      }
      return;
    }

    const isWillow = kind === 'willow';
    const n = isMobile ? (isWillow ? 120 : 140) : isWillow ? 185 : 220;
    const willowGold: [number, number, number] = [1.0, 0.82, 0.4];

    for (let i = 0; i < n; i++) {
      const phi = Math.acos(1 - (2 * (i + 0.5)) / n) + rand(-0.1, 0.1);
      const theta = Math.PI * (1 + Math.sqrt(5)) * i + rand(-0.18, 0.18);
      const isInnerCore = !isWillow && i % 5 === 0;
      const speed = isWillow ? rand(1.8, 4.6) : isInnerCore ? rand(1.1, 2.2) : rand(2.4, 5.2);

      const vx = Math.sin(phi) * Math.cos(theta) * speed;
      const vy = Math.cos(phi) * speed;
      const vz = Math.sin(phi) * Math.sin(theta) * speed;

      const c = isWillow
        ? Math.random() < 0.18
          ? [1.0, 1.0, 1.0]
          : willowGold
        : isInnerCore
          ? secondary
          : Math.random() < 0.16
            ? [1.0, 1.0, 1.0]
            : primary;

      spawnSpark(
        x,
        y,
        z,
        vx,
        vy,
        vz,
        c as [number, number, number],
        isWillow ? rand(2.0, 2.85) : rand(1.35, 2.15),
        isWillow ? rand(2.8, 4.2) : rand(2.6, 4.3),
        isWillow ? 0.968 : 0.957,
        isWillow ? 1.9 : 1.15,
        Math.random() < 0.4 ? 1 : 0,
      );
    }
  };

  /** Ở màn Finale, tập trung bắn ở trời TRÁI, PHẢI và PHÍA TRÊN khung ảnh Phương (tránh chắn đè mặt & hoa) */
  const launchRocket = (framePortrait = false, forcedKind?: BurstKind) => {
    let x = rand(-5.2, 5.2);
    let targetY = rand(1.1, 3.5);
    if (framePortrait) {
      const zone = Math.random();
      if (zone < 0.38) {
        x = rand(-5.8, -2.95); // trái ảnh
        targetY = rand(0.9, 3.5);
      } else if (zone < 0.76) {
        x = rand(2.95, 5.8); // phải ảnh
        targetY = rand(0.9, 3.5);
      } else {
        x = rand(-2.6, 2.6); // phía trên cao hẳn khỏi đầu
        targetY = rand(2.85, 4.05);
      }
    }
    const z = rand(-4.4, -1.6);
    const startY = -3.8;
    const g = 2.4;
    const vy = Math.sqrt(2 * g * (targetY - startY));
    rockets.push({
      x: x + rand(-0.35, 0.35),
      y: startY,
      z,
      vx: rand(-0.22, 0.22),
      vy,
      vz: rand(-0.1, 0.1),
      targetY,
      kind: forcedKind ?? pick(['chrysanthemum', 'willow', 'doubleRing', 'heart'] as const),
      color: pick(FESTIVE_COLORS),
    });
  };

  const launchSalvo = (count = 5) => {
    for (let i = 0; i < count; i++) {
      window.setTimeout(() => launchRocket(density === 'finale'), i * 220);
    }
  };

  const launchHeartSalvo = (count = 5) => {
    for (let i = 0; i < count; i++) {
      window.setTimeout(() => launchRocket(false, 'heart'), i * 240);
    }
  };

  const geo = new THREE.BufferGeometry();
  const posAttr = new THREE.BufferAttribute(positions, 3);
  const colAttr = new THREE.BufferAttribute(colors, 3);
  const sizeAttr = new THREE.BufferAttribute(sizes, 1);
  const alphaAttr = new THREE.BufferAttribute(alphas, 1);
  const strobeAttr = new THREE.BufferAttribute(strobes, 1);

  posAttr.setUsage(THREE.DynamicDrawUsage);
  colAttr.setUsage(THREE.DynamicDrawUsage);
  sizeAttr.setUsage(THREE.DynamicDrawUsage);
  alphaAttr.setUsage(THREE.DynamicDrawUsage);
  strobeAttr.setUsage(THREE.DynamicDrawUsage);

  geo.setAttribute('position', posAttr);
  geo.setAttribute('aColor', colAttr);
  geo.setAttribute('aSize', sizeAttr);
  geo.setAttribute('aAlpha', alphaAttr);
  geo.setAttribute('aStrobe', strobeAttr);
  geo.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 0, 0), 18);

  const mat = new THREE.ShaderMaterial({
    vertexShader: VERTEX_SHADER,
    fragmentShader: FRAGMENT_SHADER,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    uniforms: {
      uPixelRatio: { value: Math.min(window.devicePixelRatio || 1, 2) },
      uTime: { value: 0 },
    },
  });

  const points = new THREE.Points(geo, mat);
  points.frustumCulled = false;
  points.renderOrder = 4;

  const setDensity = (d: FireworkDensity) => {
    density = d;
    if (d === 'finale') nextAutoIn = Math.min(nextAutoIn, 0.3);
  };

  const update = (time: number, dt: number) => {
    mat.uniforms.uTime.value = time;

    nextAutoIn -= dt;
    if (nextAutoIn <= 0) {
      launchRocket(density === 'finale');
      nextAutoIn =
        density === 'finale'
          ? rand(0.8, 1.2) // liên hoàn nhịp nhàng quanh ảnh Phương
          : density === 'reading'
            ? rand(2.1, 3.3)
            : rand(1.2, 2.1);
    }

    // Tên lửa vút lên với đuôi tia lửa rực rỡ
    for (let i = rockets.length - 1; i >= 0; i--) {
      const r = rockets[i];
      r.vy -= 2.4 * dt;
      r.x += r.vx * dt;
      r.y += r.vy * dt;
      r.z += r.vz * dt;

      if (Math.random() < 0.88) {
        spawnSpark(
          r.x,
          r.y,
          r.z,
          rand(-0.26, 0.26),
          rand(-0.65, -0.15),
          rand(-0.26, 0.26),
          [1.0, 0.85, 0.48],
          rand(0.28, 0.48),
          rand(1.8, 2.8),
          0.92,
          0.72,
          0,
        );
      }

      if (r.vy <= 0.15 || r.y >= r.targetY) {
        rockets.splice(i, 1);
        burstAt(r.x, r.y, r.z, r.kind);
      }
    }

    const frameFactor = dt * 60;
    for (let i = 0; i < maxSparks; i++) {
      const sp = pool[i];
      const i3 = i * 3;
      if (!sp.active) {
        alphas[i] = 0;
        sizes[i] = 0;
        continue;
      }

      sp.age += dt;
      if (sp.age >= sp.life) {
        sp.active = false;
        alphas[i] = 0;
        sizes[i] = 0;
        continue;
      }

      const dragStep = Math.pow(sp.drag, frameFactor);
      sp.vx *= dragStep;
      sp.vy = sp.vy * dragStep - sp.gravity * dt;
      sp.vz *= dragStep;

      sp.x += sp.vx * dt;
      sp.y += sp.vy * dt;
      sp.z += sp.vz * dt;

      const t = sp.age / sp.life;
      positions[i3] = sp.x;
      positions[i3 + 1] = sp.y;
      positions[i3 + 2] = sp.z;

      colors[i3] = sp.r;
      colors[i3 + 1] = sp.g;
      colors[i3 + 2] = sp.b;

      alphas[i] = Math.pow(1.0 - t, 1.35);
      sizes[i] = sp.size * (1.0 - t * 0.42);
      strobes[i] = t > 0.52 ? sp.strobe : 0;
    }

    posAttr.needsUpdate = true;
    colAttr.needsUpdate = true;
    sizeAttr.needsUpdate = true;
    alphaAttr.needsUpdate = true;
    strobeAttr.needsUpdate = true;
  };

  const dispose = () => {
    geo.dispose();
    mat.dispose();
  };

  return { points, setDensity, burstAt, launchSalvo, launchHeartSalvo, update, dispose };
}
