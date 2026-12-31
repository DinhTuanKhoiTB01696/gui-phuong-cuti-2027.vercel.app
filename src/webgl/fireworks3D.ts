import * as THREE from 'three';

type BurstKind = 'chrysanthemum' | 'willow' | 'doubleRing' | 'heart';

const TRAIL_LEN = 10; // 10 điểm lịch sử → 9 đoạn LineSegments kéo đuôi sáng dài mượt uốn theo trọng lực

interface TrailRay {
  active: boolean;
  // Lịch sử vị trí 3D [0 = đầu tia hiện tại, TRAIL_LEN-1 = đuôi xa nhất]
  hx: Float32Array;
  hy: Float32Array;
  hz: Float32Array;
  vx: number;
  vy: number;
  vz: number;
  r: number;
  g: number;
  b: number;
  hdr: number;
  age: number;
  life: number;
  size: number;
  drag: number;
  gravity: number;
  strobe: number;
}

interface FlashSpark {
  active: boolean;
  x: number;
  y: number;
  z: number;
  r: number;
  g: number;
  b: number;
  age: number;
  life: number;
  size: number;
}

interface Rocket {
  hx: Float32Array;
  hy: Float32Array;
  hz: Float32Array;
  vx: number;
  vy: number;
  vz: number;
  targetY: number;
  kind: BurstKind;
  paletteIdx: number;
}

// 5 bảng màu lễ hội rực rỡ, độ tương phản cao trên trời đêm (#090410 → #16071c)
const PALETTES: Array<{ primary: [number, number, number]; secondary: [number, number, number] }> = [
  // 1. Vàng Champagne #ffd166 + Trắng sáng #ffffff
  { primary: [1.0, 0.82, 0.4], secondary: [1.0, 1.0, 1.0] },
  // 2. Hồng Magenta #ff3d8b + Hồng phấn #ff99c8
  { primary: [1.0, 0.239, 0.545], secondary: [1.0, 0.6, 0.784] },
  // 3. Tím Oải Hương #c084fc + Vàng hồng #fbcfe8
  { primary: [0.753, 0.518, 0.988], secondary: [0.984, 0.812, 0.91] },
  // 4. Xanh Băng Ngọc #38bdf8 + Bạc sáng #e0f2fe
  { primary: [0.22, 0.741, 0.973], secondary: [0.878, 0.949, 0.996] },
  // 5. Cam San Hô #fb7185 + Vàng kim #fde047
  { primary: [0.984, 0.443, 0.522], secondary: [0.992, 0.878, 0.278] },
];

const TRAIL_VERTEX = /* glsl */ `
  attribute vec3 aColor;
  attribute float aAlpha;
  varying vec3 vColor;
  varying float vAlpha;

  void main() {
    vColor = aColor;
    vAlpha = aAlpha;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const TRAIL_FRAGMENT = /* glsl */ `
  varying vec3 vColor;
  varying float vAlpha;

  void main() {
    if (vAlpha <= 0.01) discard;
    gl_FragColor = vec4(vColor, vAlpha);
  }
`;

const HEAD_VERTEX = /* glsl */ `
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
      ? (0.25 + 0.75 * step(0.35, fract(uTime * 16.0 + position.x * 7.3 + position.y * 5.9)))
      : 1.0;

    gl_PointSize = clamp(aSize * uPixelRatio * (15.0 / max(1.8, -mvPos.z)), 0.0, 56.0);
    vColor = aColor;
    vAlpha = aAlpha * flicker;
  }
`;

const HEAD_FRAGMENT = /* glsl */ `
  varying vec3 vColor;
  varying float vAlpha;

  void main() {
    if (vAlpha <= 0.01) discard;
    vec2 uv = gl_PointCoord * 2.0 - 1.0;
    float d = length(uv);
    if (d > 1.0) discard;

    float core = exp(-d * d * 8.0);
    float glow = pow(1.0 - d, 1.85);
    vec3 col = mix(vColor, vec3(3.2, 3.05, 2.95), core * 0.6);
    gl_FragColor = vec4(col, glow * vAlpha);
  }
`;

const rand = (a: number, b: number) => a + Math.random() * (b - a);
const pick = <T,>(arr: readonly T[]) => arr[(Math.random() * arr.length) | 0];

export type FireworkDensity = 'calm' | 'reading' | 'finale';

export interface Fireworks3DSystem {
  group: THREE.Group;
  setDensity: (d: FireworkDensity) => void;
  setViewportAspect: (aspect: number) => void;
  setPixelRatio: (pr: number) => void;
  burstAt: (x: number, y: number, z: number, kind?: BurstKind, paletteIdx?: number) => void;
  launchImmediateTriple: (frameCenter?: boolean) => void;
  launchFinaleBarrage: () => void;
  launchGrandSalvo: (count?: number, frameCenter?: boolean) => void;
  launchHeartSalvo: (count?: number) => void;
  update: (time: number, dt: number) => void;
  dispose: () => void;
}

/**
 * Hệ thống Pháo Hoa Vệt Sáng 3D (Volumetric Trail Fireworks):
 * - Rocket vút lên từ sau vườn hoa 3D kèm vệt đuôi lửa vàng cam rực sáng
 * - Mỗi quả nổ tung 90–140 tia sáng 3D kéo vệt đuôi 6 đoạn LineSegments uốn theo trọng lực
 * - Đầu tia HDR 2.4–3.2 bắt sáng rực rỡ qua UnrealBloomPass (threshold = 1.05) tạo quầng pháo hoa thật!
 */
export function createFireworks3DSystem(isMobile: boolean): Fireworks3DSystem {
  const group = new THREE.Group();
  const maxRays = isMobile ? 1600 : 2800;
  const maxRockets = 24;
  const maxFlashes = 24;

  const segmentsPerRay = TRAIL_LEN - 1;
  const totalTrailVerts = (maxRays + maxRockets) * segmentsPerRay * 2;
  const trailPositions = new Float32Array(totalTrailVerts * 3);
  const trailColors = new Float32Array(totalTrailVerts * 3);
  const trailAlphas = new Float32Array(totalTrailVerts);

  const totalHeadVerts = maxRays * 4 + maxRockets * 2 + maxFlashes;
  const headPositions = new Float32Array(totalHeadVerts * 3);
  const headColors = new Float32Array(totalHeadVerts * 3);
  const headSizes = new Float32Array(totalHeadVerts);
  const headAlphas = new Float32Array(totalHeadVerts);
  const headStrobes = new Float32Array(totalHeadVerts);

  const pool: TrailRay[] = Array.from({ length: maxRays }, () => ({
    active: false,
    hx: new Float32Array(TRAIL_LEN),
    hy: new Float32Array(TRAIL_LEN),
    hz: new Float32Array(TRAIL_LEN),
    vx: 0,
    vy: 0,
    vz: 0,
    r: 1,
    g: 1,
    b: 1,
    hdr: 2.6,
    age: 0,
    life: 1,
    size: 0,
    drag: 0.96,
    gravity: 1.5,
    strobe: 0,
  }));

  const flashes: FlashSpark[] = Array.from({ length: maxFlashes }, () => ({
    active: false,
    x: 0,
    y: -999,
    z: 0,
    r: 1,
    g: 1,
    b: 1,
    age: 0,
    life: 0.2,
    size: 0,
  }));

  let rayCursor = 0;
  let flashCursor = 0;
  const rockets: Rocket[] = [];
  const pendingTimers: number[] = [];
  let density: FireworkDensity = 'calm';
  let nextAutoIn = 0.35;
  let trailAccum = 0;
  let viewportAspect = window.innerWidth / Math.max(1, window.innerHeight);

  const schedule = (fn: () => void, ms: number) => {
    const id = window.setTimeout(() => {
      const idx = pendingTimers.indexOf(id);
      if (idx >= 0) pendingTimers.splice(idx, 1);
      fn();
    }, ms);
    pendingTimers.push(id);
  };

  const spawnRay = (
    x: number,
    y: number,
    z: number,
    vx: number,
    vy: number,
    vz: number,
    c: [number, number, number],
    hdr: number,
    life: number,
    size: number,
    drag: number,
    gravity: number,
    strobe = 0,
  ) => {
    const r = pool[rayCursor];
    rayCursor = (rayCursor + 1) % maxRays;
    r.active = true;
    for (let k = 0; k < TRAIL_LEN; k++) {
      r.hx[k] = x;
      r.hy[k] = y;
      r.hz[k] = z;
    }
    r.vx = vx;
    r.vy = vy;
    r.vz = vz;
    r.r = c[0];
    r.g = c[1];
    r.b = c[2];
    r.hdr = hdr;
    r.age = 0;
    r.life = life;
    r.size = size;
    r.drag = drag;
    r.gravity = gravity;
    r.strobe = strobe;
  };

  const spawnFlash = (x: number, y: number, z: number, c: [number, number, number]) => {
    const f = flashes[flashCursor];
    flashCursor = (flashCursor + 1) % maxFlashes;
    f.active = true;
    f.x = x;
    f.y = y;
    f.z = z;
    f.r = c[0];
    f.g = c[1];
    f.b = c[2];
    f.age = 0;
    f.life = 0.22;
    f.size = 24.0;
  };

  const burstAt = (x: number, y: number, z: number, forcedKind?: BurstKind, forcedPaletteIdx?: number) => {
    const kind: BurstKind =
      forcedKind ??
      (() => {
        const roll = Math.random();
        if (roll < 0.36) return 'chrysanthemum';
        if (roll < 0.62) return 'willow';
        if (roll < 0.82) return 'doubleRing';
        return 'heart';
      })();

    const pal = PALETTES[forcedPaletteIdx ?? ((Math.random() * PALETTES.length) | 0)];
    const primary = pal.primary;
    const secondary = pal.secondary;

    spawnFlash(x, y, z, primary);

    if (kind === 'heart') {
      const n = isMobile ? 92 : 120;
      const heartCol: [number, number, number] = [1.0, 0.24, 0.55]; // hồng magenta rực
      const goldTrim: [number, number, number] = [1.0, 0.84, 0.44];
      for (let i = 0; i < n; i++) {
        const t = (i / n) * Math.PI * 2;
        const hx = 16 * Math.pow(Math.sin(t), 3);
        const hy = 13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t);
        const layerScale = i % 3 === 0 ? 0.19 : 0.255;
        spawnRay(
          x,
          y,
          z,
          hx * layerScale,
          hy * layerScale,
          rand(-0.45, 0.45),
          i % 4 === 0 ? goldTrim : heartCol,
          rand(2.7, 3.4),
          rand(1.5, 2.15),
          rand(5.6, 8.2),
          0.952,
          0.75,
          Math.random() < 0.45 ? 1 : 0,
        );
      }
      return;
    }

    if (kind === 'doubleRing') {
      const outerN = isMobile ? 60 : 82;
      const innerN = isMobile ? 36 : 52;
      const tiltX = rand(-0.55, 0.55);
      const tiltY = rand(-0.55, 0.55);
      const q = new THREE.Quaternion().setFromEuler(new THREE.Euler(tiltX, tiltY, 0));
      const v = new THREE.Vector3();

      for (let i = 0; i < outerN; i++) {
        const a = (i / outerN) * Math.PI * 2;
        v.set(Math.cos(a) * 4.5, Math.sin(a) * 4.5, 0).applyQuaternion(q);
        spawnRay(
          x,
          y,
          z,
          v.x,
          v.y,
          v.z,
          primary,
          rand(2.7, 3.4),
          rand(1.4, 1.95),
          rand(5.8, 8.4),
          0.952,
          0.95,
          Math.random() < 0.4 ? 1 : 0,
        );
      }
      for (let i = 0; i < innerN; i++) {
        const a = (i / innerN) * Math.PI * 2;
        v.set(Math.cos(a) * 2.55, Math.sin(a) * 2.55, 0).applyQuaternion(q);
        spawnRay(
          x,
          y,
          z,
          v.x,
          v.y,
          v.z,
          secondary,
          rand(2.6, 3.3),
          rand(1.25, 1.75),
          rand(5.0, 7.2),
          0.95,
          0.88,
          Math.random() < 0.35 ? 1 : 0,
        );
      }
      return;
    }

    const isWillow = kind === 'willow';
    const n = isMobile ? (isWillow ? 92 : 104) : isWillow ? 120 : 140;
    const willowGold: [number, number, number] = [1.0, 0.82, 0.4];
    const willowCream: [number, number, number] = [1.0, 0.94, 0.72];

    for (let i = 0; i < n; i++) {
      const phi = Math.acos(1 - (2 * (i + 0.5)) / n) + rand(-0.08, 0.08);
      const theta = Math.PI * (1 + Math.sqrt(5)) * i + rand(-0.16, 0.16);
      const isInner = !isWillow && i % 4 === 0;
      const speed = isWillow ? rand(2.2, 4.7) : isInner ? rand(1.5, 2.5) : rand(3.0, 5.4);

      const vx = Math.sin(phi) * Math.cos(theta) * speed;
      const vy = Math.cos(phi) * speed;
      const vz = Math.sin(phi) * Math.sin(theta) * speed;

      const c = isWillow
        ? Math.random() < 0.25
          ? willowCream
          : willowGold
        : isInner
          ? secondary
          : primary;

      spawnRay(
        x,
        y,
        z,
        vx,
        vy,
        vz,
        c,
        rand(2.65, 3.4),
        isWillow ? rand(2.2, 2.95) : rand(1.45, 2.05),
        isWillow ? rand(5.6, 8.2) : rand(5.4, 8.4),
        isWillow ? 0.966 : 0.954,
        isWillow ? 2.15 : 1.25,
        Math.random() < 0.42 ? 1 : 0,
      );
    }
  };

  /** Tính tọa độ nổ luôn nằm 100% TRONG khung camera ở cả Desktop ngang & Mobile dọc */
  const pickTargetCoords = (zone: 'left' | 'right' | 'top' | 'any', frameCenter: boolean) => {
    const z = rand(-3.1, -1.4);
    const camZ = viewportAspect < 0.85 ? 9.6 : 7.8;
    const dist = camZ - z;
    const halfH = dist * Math.tan(THREE.MathUtils.degToRad(23));
    const halfW = halfH * viewportAspect;
    const safeW = Math.min(5.6, Math.max(1.9, halfW * 0.82));

    let chosenZone = zone;
    if (zone === 'any') {
      if (frameCenter) {
        const r = Math.random();
        chosenZone = r < 0.38 ? 'left' : r < 0.76 ? 'right' : 'top';
      } else {
        return { x: rand(-safeW, safeW), y: rand(0.95, 3.25), z };
      }
    }

    if (chosenZone === 'left') {
      const inner = Math.min(safeW * 0.48, 2.35);
      return { x: rand(-safeW, -inner), y: rand(0.9, 3.05), z };
    }
    if (chosenZone === 'right') {
      const inner = Math.min(safeW * 0.48, 2.35);
      return { x: rand(inner, safeW), y: rand(0.9, 3.05), z };
    }
    return { x: rand(-safeW * 0.55, safeW * 0.55), y: rand(2.55, Math.min(3.75, halfH * 0.84)), z };
  };

  const launchRocket = (
    frameCenter = false,
    forcedZone: 'left' | 'right' | 'top' | 'any' = 'any',
    forcedKind?: BurstKind,
    forcedPaletteIdx?: number,
  ) => {
    if (rockets.length >= maxRockets) return;
    const { x, y: targetY, z } = pickTargetCoords(forcedZone, frameCenter);
    const startY = -3.15;
    const g = 5.4; // phóng nhanh gọn (~0.65–0.85s) thấy quả nổ ngay không phải chờ lâu!
    const vy = Math.sqrt(2 * g * Math.max(1.5, targetY - startY));
    const startX = x + rand(-0.45, 0.45);
    const vx = (x - startX) / (vy / g);

    const hx = new Float32Array(TRAIL_LEN);
    const hy = new Float32Array(TRAIL_LEN);
    const hz = new Float32Array(TRAIL_LEN);
    hx.fill(startX);
    hy.fill(startY);
    hz.fill(z);

    rockets.push({
      hx,
      hy,
      hz,
      vx,
      vy,
      vz: 0,
      targetY,
      kind: forcedKind ?? pick(['chrysanthemum', 'willow', 'doubleRing', 'heart'] as const),
      paletteIdx: forcedPaletteIdx ?? ((Math.random() * PALETTES.length) | 0),
    });
  };

  /** Bắn ngay lập tức 3 quả pháo hoa lớn ở TRÁI, PHẢI, PHÍA TRÊN (tránh mặt Phương) để thấy rực rỡ ngay giây đầu! */
  const launchImmediateTriple = (frameCenter = true) => {
    const zones: Array<'left' | 'right' | 'top'> = ['left', 'right', 'top'];
    const kinds: BurstKind[] = ['chrysanthemum', 'willow', 'doubleRing'];
    zones.forEach((zone, idx) => {
      schedule(() => {
        const { x, y, z } = pickTargetCoords(zone, frameCenter);
        burstAt(x, y, z, kinds[idx], (idx * 2) % PALETTES.length);
      }, idx * 180);
    });
  };

  /**
   * ĐẠI TIỆC PHÁO HOA 5 GIÂY LIÊN HOÀN NGAY KHI ẢNH PHƯƠNG HIỆN RA:
   * - Bắn tổng cộng 17 quả pháo hoa 3D lớn đa sắc trong trọn 5.0 giây (cách nhau 0.26–0.34s/quả)
   * - Luân phiên trái – phải – đỉnh đầu (tuyệt đối tránh vùng khuôn mặt & bó hoa Phương ở giữa)
   * - Đủ 4 kiểu rực rỡ: Trái Tim 3D (hồng), Liễu Rủ Vàng Champagne, Vòng Kép Hồng-Tím, Cúc Tròn Xanh Ngọc-Vàng Kim
   * - Sau 5s cao trào, tự động nối tiếp nhịp đều 0.9–1.2s/quả liên tục không dừng!
   */
  const launchFinaleBarrage = () => {
    const barragePlan: Array<{ zone: 'left' | 'right' | 'top'; kind: BurstKind; pal: number }> = [
      { zone: 'left', kind: 'heart', pal: 1 },        // Trái Tim 3D Hồng Magenta
      { zone: 'right', kind: 'willow', pal: 0 },      // Liễu Rủ Vàng Champagne
      { zone: 'top', kind: 'doubleRing', pal: 2 },    // Vòng Kép Tím Oải Hương - Hồng
      { zone: 'left', kind: 'chrysanthemum', pal: 3 },// Cúc Tròn Xanh Băng Ngọc
      { zone: 'right', kind: 'heart', pal: 1 },       // Trái Tim 3D Hồng
      { zone: 'top', kind: 'willow', pal: 0 },        // Liễu Rủ Vàng Champagne
      { zone: 'left', kind: 'doubleRing', pal: 4 },   // Vòng Kép San Hô - Vàng Kim
      { zone: 'right', kind: 'chrysanthemum', pal: 3 },
      { zone: 'top', kind: 'heart', pal: 1 },
      { zone: 'left', kind: 'willow', pal: 0 },
      { zone: 'right', kind: 'doubleRing', pal: 2 },
      { zone: 'top', kind: 'chrysanthemum', pal: 4 },
      { zone: 'left', kind: 'heart', pal: 1 },
      { zone: 'right', kind: 'willow', pal: 0 },
      { zone: 'top', kind: 'doubleRing', pal: 2 },
      { zone: 'left', kind: 'chrysanthemum', pal: 3 },
      { zone: 'right', kind: 'heart', pal: 1 },
    ];

    let offsetMs = 0;
    barragePlan.forEach((item, idx) => {
      const fireAt = offsetMs;
      offsetMs += 265 + ((idx * 37) % 75); // 265–339ms/quả → tổng ~5.0 giây liên hoàn!
      schedule(() => {
        if (idx < 3 || idx % 2 === 0) {
          // Nổ trực tiếp không delay để mật độ 5 giây dày rực rỡ tức thì
          const p = pickTargetCoords(item.zone, true);
          burstAt(p.x, p.y, p.z, item.kind, item.pal);
        } else {
          // Xen kẽ tên lửa vút lên nổ tung tạo nhịp sống động 3D
          launchRocket(true, item.zone, item.kind, item.pal);
        }
      }, fireAt);
    });

    // Giữ nhịp tự động tiếp nối ngay sau 5 giây cao trào (không ngắt quãng)
    nextAutoIn = 5.25;
  };

  /** Bắn loạt đại tiệc 5 quả pháo hoa đa sắc phủ khắp bầu trời phía sau Phương */
  const launchGrandSalvo = (count = 5, frameCenter = true) => {
    const zones: Array<'left' | 'right' | 'top'> = ['left', 'right', 'top', 'left', 'right'];
    for (let i = 0; i < count; i++) {
      const z = zones[i % zones.length];
      const palIdx = i % PALETTES.length;
      if (i < 2) {
        // 2 quả đầu nổ cực nhanh để phản hồi tức thì khi bấm nút
        schedule(() => {
          const p = pickTargetCoords(z, frameCenter);
          burstAt(p.x, p.y, p.z, i === 0 ? 'chrysanthemum' : 'heart', palIdx);
        }, i * 160);
      } else {
        schedule(() => launchRocket(frameCenter, z, undefined, palIdx), i * 200);
      }
    }
  };

  const launchHeartSalvo = (count = 4) => {
    for (let i = 0; i < count; i++) {
      schedule(() => launchRocket(false, 'any', 'heart', 1), i * 220);
    }
  };

  // ───────── MESH 1: LINE SEGMENTS KÉO VỆT ĐUÔI PHÁO HOA 3D ─────────
  const trailGeo = new THREE.BufferGeometry();
  const tPosAttr = new THREE.BufferAttribute(trailPositions, 3);
  const tColAttr = new THREE.BufferAttribute(trailColors, 3);
  const tAlphaAttr = new THREE.BufferAttribute(trailAlphas, 1);
  tPosAttr.setUsage(THREE.DynamicDrawUsage);
  tColAttr.setUsage(THREE.DynamicDrawUsage);
  tAlphaAttr.setUsage(THREE.DynamicDrawUsage);
  trailGeo.setAttribute('position', tPosAttr);
  trailGeo.setAttribute('aColor', tColAttr);
  trailGeo.setAttribute('aAlpha', tAlphaAttr);
  trailGeo.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 0, 0), 20);

  const trailMat = new THREE.ShaderMaterial({
    vertexShader: TRAIL_VERTEX,
    fragmentShader: TRAIL_FRAGMENT,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
  const trailLines = new THREE.LineSegments(trailGeo, trailMat);
  trailLines.frustumCulled = false;
  trailLines.renderOrder = 3;
  group.add(trailLines);

  // ───────── MESH 2: ĐẦU TIA SÁNG HDR & CHỚP TÂM VỤ NỔ ─────────
  const headGeo = new THREE.BufferGeometry();
  const hPosAttr = new THREE.BufferAttribute(headPositions, 3);
  const hColAttr = new THREE.BufferAttribute(headColors, 3);
  const hSizeAttr = new THREE.BufferAttribute(headSizes, 1);
  const hAlphaAttr = new THREE.BufferAttribute(headAlphas, 1);
  const hStrobeAttr = new THREE.BufferAttribute(headStrobes, 1);
  hPosAttr.setUsage(THREE.DynamicDrawUsage);
  hColAttr.setUsage(THREE.DynamicDrawUsage);
  hSizeAttr.setUsage(THREE.DynamicDrawUsage);
  hAlphaAttr.setUsage(THREE.DynamicDrawUsage);
  hStrobeAttr.setUsage(THREE.DynamicDrawUsage);
  headGeo.setAttribute('position', hPosAttr);
  headGeo.setAttribute('aColor', hColAttr);
  headGeo.setAttribute('aSize', hSizeAttr);
  headGeo.setAttribute('aAlpha', hAlphaAttr);
  headGeo.setAttribute('aStrobe', hStrobeAttr);
  headGeo.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 0, 0), 20);

  const headMat = new THREE.ShaderMaterial({
    vertexShader: HEAD_VERTEX,
    fragmentShader: HEAD_FRAGMENT,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    uniforms: {
      uPixelRatio: { value: Math.min(window.devicePixelRatio || 1, 2) },
      uTime: { value: 0 },
    },
  });
  const headPoints = new THREE.Points(headGeo, headMat);
  headPoints.frustumCulled = false;
  headPoints.renderOrder = 4;
  group.add(headPoints);

  const setDensity = (d: FireworkDensity) => {
    density = d;
    if (d === 'finale') nextAutoIn = Math.min(nextAutoIn, 0.4);
  };

  const setViewportAspect = (aspect: number) => {
    viewportAspect = Math.max(0.4, aspect);
  };

  const setPixelRatio = (pr: number) => {
    headMat.uniforms.uPixelRatio.value = pr;
  };

  const update = (time: number, dt: number) => {
    headMat.uniforms.uTime.value = time;

    // Dịch lịch sử 10 điểm theo nhịp cố định ~19ms để đuôi tia pháo hoa dài, cong mượt ở cả 60Hz và 120Hz/144Hz
    trailAccum += dt;
    const shiftTrail = trailAccum >= 0.019;
    if (shiftTrail) trailAccum = trailAccum % 0.019;

    // Tự động bắn pháo hoa đều đặn (sau đợt 5s Finale, giữ đều 0.9–1.2s/quả liên tục!)
    nextAutoIn -= dt;
    if (nextAutoIn <= 0) {
      launchRocket(density === 'finale');
      nextAutoIn =
        density === 'finale'
          ? rand(0.9, 1.2)
          : density === 'reading'
            ? rand(2.0, 3.0)
            : rand(0.95, 1.55);
    }

    let tVert = 0;
    let hVert = 0;

    // 1) Cập nhật Rocket bay lên với vệt đuôi lửa vàng cam sáng rực
    for (let i = rockets.length - 1; i >= 0; i--) {
      const r = rockets[i];
      r.vy -= 5.4 * dt;

      if (shiftTrail) {
        for (let k = TRAIL_LEN - 1; k > 0; k--) {
          r.hx[k] = r.hx[k - 1];
          r.hy[k] = r.hy[k - 1];
          r.hz[k] = r.hz[k - 1];
        }
      }
      r.hx[0] += r.vx * dt;
      r.hy[0] += r.vy * dt;
      r.hz[0] += r.vz * dt;

      if (r.vy <= 0.25 || r.hy[0] >= r.targetY) {
        const bx = r.hx[0];
        const by = r.hy[0];
        const bz = r.hz[0];
        const kind = r.kind;
        const palIdx = r.paletteIdx;
        rockets.splice(i, 1);
        burstAt(bx, by, bz, kind, palIdx);
        continue;
      }

      // Vẽ vệt đuôi lửa vàng cam HDR của Rocket
      for (let s = 0; s < segmentsPerRay; s++) {
        const f0 = 1 - s / segmentsPerRay;
        const f1 = 1 - (s + 1) / segmentsPerRay;
        const v0 = tVert * 3;
        trailPositions[v0] = r.hx[s];
        trailPositions[v0 + 1] = r.hy[s];
        trailPositions[v0 + 2] = r.hz[s];
        trailColors[v0] = 2.9 * f0;
        trailColors[v0 + 1] = 1.85 * f0;
        trailColors[v0 + 2] = 0.65 * f0;
        trailAlphas[tVert] = f0;
        tVert++;

        const v1 = tVert * 3;
        trailPositions[v1] = r.hx[s + 1];
        trailPositions[v1 + 1] = r.hy[s + 1];
        trailPositions[v1 + 2] = r.hz[s + 1];
        trailColors[v1] = 2.5 * f1;
        trailColors[v1 + 1] = 1.35 * f1;
        trailColors[v1 + 2] = 0.35 * f1;
        trailAlphas[tVert] = f1 * 0.85;
        tVert++;
      }

      // Đầu lửa Rocket sáng chói
      const hv3 = hVert * 3;
      headPositions[hv3] = r.hx[0];
      headPositions[hv3 + 1] = r.hy[0];
      headPositions[hv3 + 2] = r.hz[0];
      headColors[hv3] = 3.2;
      headColors[hv3 + 1] = 2.35;
      headColors[hv3 + 2] = 1.1;
      headSizes[hVert] = 8.5;
      headAlphas[hVert] = 1.0;
      headStrobes[hVert] = 0;
      hVert++;
    }

    // 2) Cập nhật toàn bộ các tia sáng 3D kéo vệt đuôi 6 đoạn cong theo trọng lực
    const frameFactor = dt * 60;
    for (let i = 0; i < maxRays; i++) {
      const r = pool[i];
      if (!r.active) continue;

      r.age += dt;
      if (r.age >= r.life) {
        r.active = false;
        continue;
      }

      const dragStep = Math.pow(r.drag, frameFactor);
      r.vx *= dragStep;
      r.vy = r.vy * dragStep - r.gravity * dt;
      r.vz *= dragStep;

      // Dịch lịch sử tọa độ theo nhịp cố định để vệt đuôi cong dài mượt mọi tần số quét
      if (shiftTrail) {
        for (let k = TRAIL_LEN - 1; k > 0; k--) {
          r.hx[k] = r.hx[k - 1];
          r.hy[k] = r.hy[k - 1];
          r.hz[k] = r.hz[k - 1];
        }
      }
      r.hx[0] += r.vx * dt;
      r.hy[0] += r.vy * dt;
      r.hz[0] += r.vz * dt;

      const t = r.age / r.life;
      const lifeAlpha = Math.pow(1.0 - t, 1.35);
      const hdrNow = r.hdr * (0.65 + 0.55 * (1.0 - t));

      for (let s = 0; s < segmentsPerRay; s++) {
        const w0 = Math.pow(1 - s / segmentsPerRay, 1.45);
        const w1 = Math.pow(1 - (s + 1) / segmentsPerRay, 1.45);

        const v0 = tVert * 3;
        trailPositions[v0] = r.hx[s];
        trailPositions[v0 + 1] = r.hy[s];
        trailPositions[v0 + 2] = r.hz[s];
        trailColors[v0] = r.r * hdrNow * w0;
        trailColors[v0 + 1] = r.g * hdrNow * w0;
        trailColors[v0 + 2] = r.b * hdrNow * w0;
        trailAlphas[tVert] = lifeAlpha * w0;
        tVert++;

        const v1 = tVert * 3;
        trailPositions[v1] = r.hx[s + 1];
        trailPositions[v1 + 1] = r.hy[s + 1];
        trailPositions[v1 + 2] = r.hz[s + 1];
        trailColors[v1] = r.r * hdrNow * w1;
        trailColors[v1 + 1] = r.g * hdrNow * w1;
        trailColors[v1 + 2] = r.b * hdrNow * w1;
        trailAlphas[tVert] = lifeAlpha * w1;
        tVert++;
      }

      // Đầu tia sáng lấp lánh HDR + 3 hạt lửa rải dọc đuôi 10 điểm tạo vệt pháo hoa cực rực rỡ!
      const hv3 = hVert * 3;
      headPositions[hv3] = r.hx[0];
      headPositions[hv3 + 1] = r.hy[0];
      headPositions[hv3 + 2] = r.hz[0];
      headColors[hv3] = r.r * (hdrNow * 1.25);
      headColors[hv3 + 1] = r.g * (hdrNow * 1.25);
      headColors[hv3 + 2] = r.b * (hdrNow * 1.25);
      headSizes[hVert] = r.size * (1.0 - t * 0.36);
      headAlphas[hVert] = lifeAlpha;
      headStrobes[hVert] = t > 0.48 ? r.strobe : 0;
      hVert++;

      // Hạt lửa dọc đuôi (k = 2)
      const m3 = hVert * 3;
      headPositions[m3] = r.hx[2];
      headPositions[m3 + 1] = r.hy[2];
      headPositions[m3 + 2] = r.hz[2];
      headColors[m3] = r.r * (hdrNow * 0.92);
      headColors[m3 + 1] = r.g * (hdrNow * 0.92);
      headColors[m3 + 2] = r.b * (hdrNow * 0.92);
      headSizes[hVert] = r.size * 0.62 * (1.0 - t * 0.42);
      headAlphas[hVert] = lifeAlpha * 0.78;
      headStrobes[hVert] = 0;
      hVert++;

      // Hạt lửa giữa đuôi (k = 5)
      const e3 = hVert * 3;
      headPositions[e3] = r.hx[5];
      headPositions[e3 + 1] = r.hy[5];
      headPositions[e3 + 2] = r.hz[5];
      headColors[e3] = r.r * (hdrNow * 0.66);
      headColors[e3 + 1] = r.g * (hdrNow * 0.66);
      headColors[e3 + 2] = r.b * (hdrNow * 0.66);
      headSizes[hVert] = r.size * 0.44 * (1.0 - t * 0.48);
      headAlphas[hVert] = lifeAlpha * 0.56;
      headStrobes[hVert] = 0;
      hVert++;

      // Hạt lửa cuối đuôi (k = 8)
      const t3 = hVert * 3;
      headPositions[t3] = r.hx[8];
      headPositions[t3 + 1] = r.hy[8];
      headPositions[t3 + 2] = r.hz[8];
      headColors[t3] = r.r * (hdrNow * 0.42);
      headColors[t3 + 1] = r.g * (hdrNow * 0.42);
      headColors[t3 + 2] = r.b * (hdrNow * 0.42);
      headSizes[hVert] = r.size * 0.3 * (1.0 - t * 0.52);
      headAlphas[hVert] = lifeAlpha * 0.34;
      headStrobes[hVert] = 0;
      hVert++;
    }

    // 3) Chớp sáng trung tâm ngay khoảnh khắc phát nổ
    for (let i = 0; i < maxFlashes; i++) {
      const f = flashes[i];
      if (!f.active) continue;
      f.age += dt;
      if (f.age >= f.life) {
        f.active = false;
        continue;
      }
      const ft = f.age / f.life;
      const hv3 = hVert * 3;
      headPositions[hv3] = f.x;
      headPositions[hv3 + 1] = f.y;
      headPositions[hv3 + 2] = f.z;
      headColors[hv3] = f.r * 2.8;
      headColors[hv3 + 1] = f.g * 2.8;
      headColors[hv3 + 2] = f.b * 2.8;
      headSizes[hVert] = f.size * (1.0 - ft * 0.55);
      headAlphas[hVert] = Math.pow(1.0 - ft, 1.8);
      headStrobes[hVert] = 0;
      hVert++;
    }

    trailGeo.setDrawRange(0, tVert);
    tPosAttr.needsUpdate = true;
    tColAttr.needsUpdate = true;
    tAlphaAttr.needsUpdate = true;

    headGeo.setDrawRange(0, hVert);
    hPosAttr.needsUpdate = true;
    hColAttr.needsUpdate = true;
    hSizeAttr.needsUpdate = true;
    hAlphaAttr.needsUpdate = true;
    hStrobeAttr.needsUpdate = true;
  };

  const dispose = () => {
    for (const id of pendingTimers) window.clearTimeout(id);
    pendingTimers.length = 0;
    trailGeo.dispose();
    trailMat.dispose();
    headGeo.dispose();
    headMat.dispose();
  };

  return {
    group,
    setDensity,
    setViewportAspect,
    setPixelRatio,
    burstAt,
    launchImmediateTriple,
    launchFinaleBarrage,
    launchGrandSalvo,
    launchHeartSalvo,
    update,
    dispose,
  };
}
