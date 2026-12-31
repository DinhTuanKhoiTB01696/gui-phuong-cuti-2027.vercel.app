import * as THREE from 'three';

type BurstKind = 'chrysanthemum' | 'willow' | 'ring' | 'heart';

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

// Bảng màu đồng bộ HDR (để UnrealBloomPass tạo vầng sáng chói lấp lánh như pháo hoa thật)
const FIREWORK_COLORS: [number, number, number][] = [
  [1.0, 0.49, 0.71], // #ff7eb6 hồng đào
  [1.0, 0.85, 0.54], // #ffd88a vàng champagne
  [1.0, 0.96, 0.97], // #fff5f8 trắng kim cương
  [0.85, 0.71, 1.0], // #d8b4fe tím oải hương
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
      ? (0.45 + 0.55 * step(0.35, fract(uTime * 14.0 + position.x * 7.1 + position.y * 5.3)))
      : 1.0;

    gl_PointSize = clamp(aSize * uPixelRatio * (10.5 / max(1.8, -mvPos.z)), 0.0, 26.0);
    vColor = aColor * 1.18; // Dịu mắt, có sắc màu rõ dưới UnrealBloomPass threshold 0.90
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

    // Tia sáng sắc tâm trắng + vầng lửa mềm mượt
    float core = exp(-d * d * 7.5);
    float glow = pow(1.0 - d, 2.3);
    vec3 col = mix(vColor, vec3(1.18, 1.12, 1.14), core * 0.45);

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
  const maxSparks = isMobile ? 2200 : 4200;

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
  let nextAutoIn = 0.8;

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
        if (r < 0.42) return 'chrysanthemum';
        if (r < 0.68) return 'willow';
        if (r < 0.85) return 'ring';
        return 'heart';
      })();

    const primary = pick(FIREWORK_COLORS);
    const secondary = pick(FIREWORK_COLORS);

    // Chớp sáng tâm vụ nổ
    spawnSpark(x, y, z, 0, 0, 0, [1.0, 0.96, 0.92], 0.16, 13.0, 0.9, 0, 0);

    if (kind === 'heart') {
      const n = isMobile ? 76 : 120;
      const heartColor: [number, number, number] = Math.random() < 0.65 ? [1.0, 0.49, 0.71] : [1.0, 0.85, 0.54];
      for (let i = 0; i < n; i++) {
        const t = (i / n) * Math.PI * 2;
        const hx = 16 * Math.pow(Math.sin(t), 3);
        const hy = 13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t);
        const s = 0.23;
        spawnSpark(
          x,
          y,
          z,
          hx * s,
          hy * s,
          rand(-0.55, 0.55),
          i % 6 === 0 ? [1.0, 0.96, 0.97] : heartColor,
          rand(1.3, 1.9),
          rand(2.6, 3.8),
          0.955,
          0.65,
          Math.random() < 0.35 ? 1 : 0,
        );
      }
      return;
    }

    if (kind === 'ring') {
      const n = isMobile ? 64 : 96;
      const tiltX = rand(-0.6, 0.6);
      const tiltY = rand(-0.6, 0.6);
      const q = new THREE.Quaternion().setFromEuler(new THREE.Euler(tiltX, tiltY, 0));
      const v = new THREE.Vector3();
      for (let i = 0; i < n; i++) {
        const a = (i / n) * Math.PI * 2;
        v.set(Math.cos(a) * 3.4, Math.sin(a) * 3.4, 0).applyQuaternion(q);
        spawnSpark(
          x,
          y,
          z,
          v.x,
          v.y,
          v.z,
          i % 3 === 0 ? secondary : primary,
          rand(1.2, 1.75),
          rand(2.5, 3.6),
          0.955,
          0.85,
          Math.random() < 0.3 ? 1 : 0,
        );
      }
      return;
    }

    const isWillow = kind === 'willow';
    const n = isMobile ? (isWillow ? 84 : 100) : isWillow ? 140 : 170;
    const willowGold: [number, number, number] = [1.0, 0.85, 0.54];

    for (let i = 0; i < n; i++) {
      // Phân bố cầu 3D đồng đều (Fibonacci sphere + nhiễu tự nhiên)
      const phi = Math.acos(1 - (2 * (i + 0.5)) / n) + rand(-0.12, 0.12);
      const theta = Math.PI * (1 + Math.sqrt(5)) * i + rand(-0.2, 0.2);
      const speed = isWillow ? rand(1.6, 4.1) : rand(1.8, 4.6);

      const vx = Math.sin(phi) * Math.cos(theta) * speed;
      const vy = Math.cos(phi) * speed;
      const vz = Math.sin(phi) * Math.sin(theta) * speed;

      const c = isWillow ? (Math.random() < 0.2 ? [1.0, 0.96, 0.97] : willowGold) : Math.random() < 0.28 ? secondary : primary;
      spawnSpark(
        x,
        y,
        z,
        vx,
        vy,
        vz,
        c as [number, number, number],
        isWillow ? rand(1.8, 2.6) : rand(1.2, 1.9),
        isWillow ? rand(2.3, 3.5) : rand(2.2, 3.6),
        isWillow ? 0.968 : 0.956,
        isWillow ? 1.85 : 1.15,
        Math.random() < 0.32 ? 1 : 0,
      );
    }
  };

  const launchRocket = (avoidCenter = false) => {
    let x = rand(-4.8, 4.8);
    if (avoidCenter && Math.abs(x) < 2.2) {
      x = x < 0 ? rand(-5.2, -2.5) : rand(2.5, 5.2);
    }
    const targetY = rand(1.0, 3.3);
    const z = rand(-4.5, -1.5);
    const startY = -3.8;
    const g = 2.4;
    const vy = Math.sqrt(2 * g * (targetY - startY));
    rockets.push({
      x: x + rand(-0.4, 0.4),
      y: startY,
      z,
      vx: rand(-0.25, 0.25),
      vy,
      vz: rand(-0.12, 0.12),
      targetY,
      kind: pick(['chrysanthemum', 'willow', 'ring', 'heart'] as const),
      color: pick(FIREWORK_COLORS),
    });
  };

  const launchSalvo = (count = 5) => {
    for (let i = 0; i < count; i++) {
      window.setTimeout(() => launchRocket(density === 'finale'), i * 240);
    }
  };

  /** Bắn loạt pháo hoa trái tim 3D bình an (dùng cho nút Amen ở Hồng Ân 2027) */
  const launchHeartSalvo = (count = 5) => {
    const spreadX = [-3.6, -1.8, 0, 1.8, 3.6];
    for (let i = 0; i < count; i++) {
      window.setTimeout(() => {
        const x = spreadX[i % spreadX.length] + rand(-0.35, 0.35);
        const targetY = rand(1.4, 2.9);
        const z = rand(-3.6, -1.8);
        const startY = -3.8;
        const g = 2.4;
        const vy = Math.sqrt(2 * g * (targetY - startY));
        rockets.push({
          x,
          y: startY,
          z,
          vx: rand(-0.15, 0.15),
          vy,
          vz: 0,
          targetY,
          kind: 'heart',
          color: [1.0, 0.62, 0.78],
        });
      }, i * 260);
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
  geo.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 0, 0), 16);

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
    if (d === 'finale') nextAutoIn = Math.min(nextAutoIn, 0.35);
  };

  const update = (time: number, dt: number) => {
    mat.uniforms.uTime.value = time;

    // Lịch bắn pháo tự động theo từng màn
    nextAutoIn -= dt;
    if (nextAutoIn <= 0) {
      launchRocket(density === 'finale');
      nextAutoIn =
        density === 'finale'
          ? rand(0.65, 1.25)
          : density === 'reading'
            ? rand(2.2, 3.6)
            : rand(1.3, 2.3);
    }

    // Cập nhật tên lửa + đuôi tia lửa 3D
    for (let i = rockets.length - 1; i >= 0; i--) {
      const r = rockets[i];
      r.vy -= 2.4 * dt;
      r.x += r.vx * dt;
      r.y += r.vy * dt;
      r.z += r.vz * dt;

      if (Math.random() < 0.78) {
        spawnSpark(
          r.x,
          r.y,
          r.z,
          rand(-0.22, 0.22),
          rand(-0.6, -0.15),
          rand(-0.22, 0.22),
          [1.0, 0.88, 0.62],
          rand(0.24, 0.42),
          rand(1.4, 2.2),
          0.92,
          0.7,
          0,
        );
      }

      if (r.vy <= 0.15 || r.y >= r.targetY) {
        rockets.splice(i, 1);
        burstAt(r.x, r.y, r.z, r.kind);
      }
    }

    // Cập nhật toàn bộ hạt pháo bông 3D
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

      alphas[i] = Math.pow(1.0 - t, 1.45);
      sizes[i] = sp.size * (1.0 - t * 0.45);
      strobes[i] = t > 0.55 ? sp.strobe : 0;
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
