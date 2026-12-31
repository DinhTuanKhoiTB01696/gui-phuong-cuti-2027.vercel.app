import * as THREE from 'three';

const GOLDEN_ANGLE = 2.399963229728653; // 137.507764°
const MAX_PLANTS = 45;

interface LeafSpec {
  t: number; // vị trí dọc thân cành [0..1]
  side: 1 | -1;
  yawOffset: number;
  pitch: number;
  scale: number;
  instanceIndex: number;
}

interface PetalSpec {
  tier: 0 | 1 | 2;
  angle: number;
  radius: number;
  yOffset: number;
  closedTilt: number;
  openTilt: number;
  scaleX: number;
  scaleY: number;
  instanceIndex: number;
}

interface RosePlant {
  rootGroup: THREE.Group;
  stemMesh: THREE.Mesh<THREE.TubeGeometry, THREE.MeshStandardMaterial>;
  totalStemIndices: number;
  curve: THREE.CatmullRomCurve3;
  baseX: number;
  baseY: number;
  baseZ: number;
  height: number;
  headScale: number;
  headTiltX: number;
  headTiltZ: number;
  growDelay: number;
  growDuration: number;
  bloomDuration: number;
  age: number;
  swaySpeed: number;
  swayAmp: number;
  swayPhase: number;
  calyxIndex: number;
  leaves: LeafSpec[];
  petals: PetalSpec[];
}

interface FireflyAgent {
  baseX: number;
  baseY: number;
  baseZ: number;
  ampX: number;
  ampY: number;
  ampZ: number;
  speedX: number;
  speedY: number;
  speedZ: number;
  phase: number;
  size: number;
}

const FIREFLY_VERTEX = /* glsl */ `
  uniform float uPixelRatio;
  uniform float uTime;

  attribute float aSize;
  attribute float aPhase;

  varying float vGlow;

  void main() {
    vec4 mvPos = modelViewMatrix * vec4(position, 1.0);
    gl_Position = projectionMatrix * mvPos;

    float pulse = 0.45 + 0.55 * sin(uTime * 2.4 + aPhase);
    vGlow = pulse;
    gl_PointSize = clamp(aSize * uPixelRatio * (11.0 / max(1.8, -mvPos.z)) * (0.8 + pulse * 0.35), 2.0, 22.0);
  }
`;

const FIREFLY_FRAGMENT = /* glsl */ `
  varying float vGlow;

  void main() {
    vec2 uv = gl_PointCoord * 2.0 - 1.0;
    float d = length(uv);
    if (d > 1.0) discard;

    float core = exp(-d * d * 7.5);
    float halo = pow(1.0 - d, 2.2);
    // Vàng ấm #ffe08a nhân cường độ HDR 2.4 để bắt sáng lấp lánh qua UnrealBloomPass (threshold 1.05)
    vec3 col = vec3(1.0, 0.878, 0.541) * (2.4 * (0.65 + 0.55 * vGlow));
    col = mix(col, vec3(2.8, 2.65, 2.1), core * 0.45);
    gl_FragColor = vec4(col, halo * (0.55 + 0.45 * vGlow));
  }
`;

/**
 * Hình học cánh hoa hồng / mẫu đơn 3D uốn khum kiểu vỏ sò có mép cánh uốn cong mềm ra ngoài
 * + đổ màu vertex mượt từ tâm hồng đậm (#9d174d) → hồng phấn (#f472b6) → mép hồng kem (#fce7f3).
 */
function createCuppedPetalGeometry(): THREE.BufferGeometry {
  const segU = 8;
  const segV = 9;
  const positions: number[] = [];
  const colors: number[] = [];
  const indices: number[] = [];

  const cBase = new THREE.Color('#9d174d');
  const cMid = new THREE.Color('#f472b6');
  const cEdge = new THREE.Color('#fce7f3');
  const tmp = new THREE.Color();

  for (let iv = 0; iv <= segV; iv++) {
    const v = iv / segV; // 0 = gốc gắn đài hoa, 1 = đỉnh mép cánh
    const widthProfile = Math.pow(Math.sin(Math.pow(v, 0.7) * Math.PI), 0.74) * (0.82 + 0.34 * v);
    const lipCurl = v > 0.62 ? Math.pow((v - 0.62) / 0.38, 2.0) * 0.145 : 0;

    for (let iu = 0; iu <= segU; iu++) {
      const u = (iu / segU) * 2 - 1; // -1..1
      const x = u * 0.22 * widthProfile;

      // Mép trên hơi lượn sóng nhẹ hữu cơ (tránh khối cứng)
      const organicLip = Math.cos(u * Math.PI * 0.5) * 0.032 * Math.pow(v, 1.8) - Math.abs(u) * 0.015 * v;
      const y = v * 0.44 + organicLip;

      // Lòng cánh khum sâu hình vỏ sò ôm tâm hoa (+Z) + mép trên uốn cong lật mềm ra ngoài (+Z)
      const cup = (1 - u * u) * Math.sin(v * Math.PI) * 0.125;
      const edgeFlare = u * u * v * 0.032;
      const z = cup + lipCurl + edgeFlare;

      positions.push(x, y, z);

      // Gradient tuyến tính tự nhiên (giữ <= 0.92 để KHÔNG bao giờ cháy trắng dưới HDR Bloom)
      const rimMix = Math.min(1, v * 0.85 + Math.abs(u) * 0.25);
      if (rimMix < 0.52) {
        tmp.copy(cBase).lerp(cMid, rimMix / 0.52);
      } else {
        tmp.copy(cMid).lerp(cEdge, (rimMix - 0.52) / 0.48);
      }
      // Giảm nhẹ độ sáng tổng thể để ánh đèn rim/key tôn khối cánh 3D rõ nét
      colors.push(tmp.r * 0.88, tmp.g * 0.88, tmp.b * 0.88);
    }
  }

  const row = segU + 1;
  for (let iv = 0; iv < segV; iv++) {
    for (let iu = 0; iu < segU; iu++) {
      const a = iv * row + iu;
      const b = a + 1;
      const c = (iv + 1) * row + iu;
      const d = c + 1;
      indices.push(a, b, d, a, d, c);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

/**
 * Hình học lá 3D giọt nước có nếp gấp gân giữa & độ cong rủ tự nhiên,
 * màu xanh ngọc đêm có chiều sâu (#12352c → #266b52), tuyệt đối không xanh neon nhựa.
 */
function createCurvedLeafGeometry(): THREE.BufferGeometry {
  const segU = 6;
  const segV = 8;
  const positions: number[] = [];
  const colors: number[] = [];
  const indices: number[] = [];

  const cMidrib = new THREE.Color('#12352c');
  const cBlade = new THREE.Color('#266b52');
  const tmp = new THREE.Color();

  for (let iv = 0; iv <= segV; iv++) {
    const v = iv / segV;
    const widthProfile = Math.sin(Math.pow(v, 0.78) * Math.PI) * (1.0 - 0.14 * v);

    for (let iu = 0; iu <= segU; iu++) {
      const u = (iu / segU) * 2 - 1;
      const x = u * 0.165 * widthProfile;
      const y = v * 0.52;
      // Nếp gấp chữ V quanh gân lá giữa + độ cong rủ mềm dọc chiều dài
      const vFold = Math.abs(u) * 0.042 * Math.sin(v * Math.PI);
      const droop = -v * v * 0.145;
      const z = vFold + droop;

      positions.push(x, y, z);

      const bladeMix = Math.min(1, Math.abs(u) * 0.65 + v * 0.45);
      tmp.copy(cMidrib).lerp(cBlade, bladeMix);
      colors.push(tmp.r, tmp.g, tmp.b);
    }
  }

  const row = segU + 1;
  for (let iv = 0; iv < segV; iv++) {
    for (let iu = 0; iu < segU; iu++) {
      const a = iv * row + iu;
      const b = a + 1;
      const c = (iv + 1) * row + iu;
      const d = c + 1;
      indices.push(a, b, d, a, d, c);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

/** Đài hoa hình chén nhỏ màu xanh ngọc trầm ôm lấy đáy bông hoa hồng */
function createCalyxGeometry(): THREE.BufferGeometry {
  const geo = new THREE.CylinderGeometry(0.11, 0.036, 0.16, 7, 1, false);
  geo.translate(0, 0.07, 0);
  return geo;
}

/** Tạo TubeGeometry thon dần từ gốc lên cổ hoa cho thân cành 3D mềm mại */
function createTaperedStemGeometry(curve: THREE.CatmullRomCurve3, baseRadius: number): THREE.TubeGeometry {
  const tubularSegments = 14;
  const radialSegments = 6;
  const geo = new THREE.TubeGeometry(curve, tubularSegments, baseRadius, radialSegments, false);
  const pos = geo.getAttribute('position');
  const ringVerts = radialSegments + 1;
  const center = new THREE.Vector3();
  const v = new THREE.Vector3();

  for (let i = 0; i <= tubularSegments; i++) {
    const t = i / tubularSegments;
    curve.getPointAt(t, center);
    const scale = 1.22 - t * 0.56; // gốc dày chắc, ngọn thanh mảnh
    for (let j = 0; j < ringVerts; j++) {
      const idx = i * ringVerts + j;
      v.fromBufferAttribute(pos, idx);
      v.sub(center).multiplyScalar(scale).add(center);
      pos.setXYZ(idx, v.x, v.y, v.z);
    }
  }
  geo.computeVertexNormals();
  return geo;
}

const FLOWER_TINTS = [
  new THREE.Color('#ffffff'), // hồng chuẩn từ vertex color (#9d174d → #f472b6 → #fce7f3)
  new THREE.Color('#ffd6e8'), // mẫu đơn hồng phấn dịu
  new THREE.Color('#ffe0cf'), // hồng kem champagne ấm
  new THREE.Color('#f7c6e8'), // hồng tím pastel sang trọng
];

const easeOutCubic = (t: number) => 1 - Math.pow(1 - t, 3);
const easeOutBack = (t: number) => {
  const c1 = 1.1;
  const c3 = c1 + 1;
  return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2);
};

export interface Garden3DSystem {
  group: THREE.Group;
  plantAtWorld: (worldX: number, worldZ: number) => boolean;
  setViewportAspect: (aspect: number) => void;
  update: (time: number, dt: number) => void;
  dispose: () => void;
}

/**
 * Vườn Hoa Hồng & Mẫu Đơn 3D thật xây dựng 100% trong Three.js:
 * - 28–36 cành hoa 3D cong mềm (TubeGeometry + CatmullRomCurve3) tự mọc vươn lên & đung đưa theo gió
 * - Đóa hoa 18–24 cánh uốn khum 3 tầng xếp theo góc vàng 137.5° nở rộ thật (`bloomProgress: 0 → 1`)
 * - Lá 3D uốn cong gân lá màu xanh ngọc đêm (#12352c → #266b52)
 * - Ánh sáng Rim Light vàng champagne ấm + PointLight hồng dịu dưới đáy chống cảm giác nhựa
 * - 60–80 đom đóm HDR (#ffe08a * 2.4) bay len lỏi giữa các cành hoa
 * - Tương tác chạm 30% đáy màn hình trồng thêm cành hoa hồng 3D nở ngay lập tức (tối đa 45 cành)
 */
export function createGarden3DSystem(isMobile: boolean): Garden3DSystem {
  const group = new THREE.Group();
  const petalsPerFlower = isMobile ? 18 : 22;
  const leavesPerPlant = 4;
  const initialCount = isMobile ? 28 : 34;

  // ───────── HỆ ÁNH SÁNG RIÊNG CHO VƯỜN HOA 3D (CHỈ ẢNH HƯỞNG MeshStandardMaterial, KHÔNG CHÓI ẢNH PHƯƠNG) ─────────
  const hemiLight = new THREE.HemisphereLight('#5c2c66', '#100516', 0.95);
  group.add(hemiLight);

  // DirectionalLight vàng champagne ấm chiếu từ trên-sau tạo viền sáng cánh hoa (rim light)
  const rimLight = new THREE.DirectionalLight('#ffdfb0', 2.8);
  rimLight.position.set(3.8, 6.2, -5.2);
  group.add(rimLight);

  // Key light dịu phía trước-trái tôn rõ chiều sâu 3 tầng cánh
  const keyLight = new THREE.DirectionalLight('#f8c4df', 1.15);
  keyLight.position.set(-4.2, 3.2, 4.5);
  group.add(keyLight);

  // PointLight hồng dịu từ phía dưới hắt nhẹ lên lòng cánh hoa & lá
  const underLight = new THREE.PointLight('#ff7ca8', 3.4, 16, 1.3);
  underLight.position.set(0, -1.7, 3.4);
  group.add(underLight);

  // ───────── SHARED GEOMETRIES & INSTANCED MESHES (TỐI ƯU 60FPS) ─────────
  const petalGeo = createCuppedPetalGeometry();
  const petalMat = new THREE.MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.48,
    metalness: 0.04,
    side: THREE.DoubleSide,
  });
  const maxPetals = MAX_PLANTS * petalsPerFlower;
  const petalMesh = new THREE.InstancedMesh(petalGeo, petalMat, maxPetals);
  petalMesh.frustumCulled = false;
  petalMesh.renderOrder = 3;

  const leafGeo = createCurvedLeafGeometry();
  const leafMat = new THREE.MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.56,
    metalness: 0.06,
    side: THREE.DoubleSide,
  });
  const maxLeaves = MAX_PLANTS * leavesPerPlant;
  const leafMesh = new THREE.InstancedMesh(leafGeo, leafMat, maxLeaves);
  leafMesh.frustumCulled = false;
  leafMesh.renderOrder = 2;

  const calyxGeo = createCalyxGeometry();
  const calyxMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#163f33'),
    roughness: 0.62,
    metalness: 0.05,
  });
  const calyxMesh = new THREE.InstancedMesh(calyxGeo, calyxMat, MAX_PLANTS);
  calyxMesh.frustumCulled = false;
  calyxMesh.renderOrder = 2;

  const stemMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#184235'),
    roughness: 0.65,
    metalness: 0.04,
  });

  // Ẩn toàn bộ instance trống ban đầu bằng scale 0
  const zeroMat = new THREE.Matrix4().makeScale(0, 0, 0);
  for (let i = 0; i < maxPetals; i++) {
    petalMesh.setMatrixAt(i, zeroMat);
    petalMesh.setColorAt(i, FLOWER_TINTS[0]);
  }
  for (let i = 0; i < maxLeaves; i++) leafMesh.setMatrixAt(i, zeroMat);
  for (let i = 0; i < MAX_PLANTS; i++) calyxMesh.setMatrixAt(i, zeroMat);
  petalMesh.instanceMatrix.needsUpdate = true;
  if (petalMesh.instanceColor) petalMesh.instanceColor.needsUpdate = true;
  leafMesh.instanceMatrix.needsUpdate = true;
  calyxMesh.instanceMatrix.needsUpdate = true;

  group.add(petalMesh, leafMesh, calyxMesh);

  // ───────── QUẢN LÝ CÁC CÀNH HOA 3D ─────────
  const plants: RosePlant[] = [];
  const stemGeos: THREE.TubeGeometry[] = [];
  let nextPetalSlot = 0;
  let nextLeafSlot = 0;

  let seed = 20270519;
  const rng = () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 4294967296;
  };

  const spawnPlant = (
    baseX: number,
    baseZ: number,
    height: number,
    growDelay: number,
    headScale: number,
    tintIdx: number,
  ): boolean => {
    if (plants.length >= MAX_PLANTS) return false;
    const plantIdx = plants.length;
    const baseY = -2.92 - Math.max(0, -baseZ) * 0.26;

    // Đường cong CatmullRomCurve3 uốn mềm ra rìa & hơi ngả về camera
    const leanDir = baseX >= 0 ? -1 : 1;
    const leanX = leanDir * (0.12 + rng() * 0.34) + (rng() - 0.5) * 0.25;
    const midBendX = (rng() - 0.5) * 0.42;
    const leanZ = 0.08 + rng() * 0.24;

    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 0, 0),
      new THREE.Vector3(midBendX * 0.55, height * 0.34, leanZ * 0.32),
      new THREE.Vector3(midBendX * 0.35 + leanX * 0.62, height * 0.7, leanZ * 0.72),
      new THREE.Vector3(leanX, height, leanZ),
    ]);

    const stemGeo = createTaperedStemGeometry(curve, 0.025 + headScale * 0.01);
    stemGeos.push(stemGeo);
    const totalStemIndices = stemGeo.index ? stemGeo.index.count : 0;
    stemGeo.setDrawRange(0, 0);

    const stemMesh = new THREE.Mesh(stemGeo, stemMat);
    stemMesh.renderOrder = 2;

    const rootGroup = new THREE.Group();
    rootGroup.position.set(baseX, baseY, baseZ);
    rootGroup.add(stemMesh);
    group.add(rootGroup);

    // 4 lá 3D xen kẽ hai bên thân cành
    const leaves: LeafSpec[] = [];
    for (let li = 0; li < leavesPerPlant; li++) {
      const slot = nextLeafSlot++;
      leaves.push({
        t: 0.24 + li * 0.17 + (rng() - 0.5) * 0.04,
        side: li % 2 === 0 ? 1 : -1,
        yawOffset: (rng() - 0.5) * 0.65,
        pitch: 0.62 + rng() * 0.32,
        scale: (0.72 + rng() * 0.42) * (0.85 + headScale * 0.22),
        instanceIndex: slot,
      });
    }

    // 18–22 cánh hoa xếp 3 tầng đồng tâm theo góc vàng 137.5°
    const petals: PetalSpec[] = [];
    const tint = FLOWER_TINTS[tintIdx % FLOWER_TINTS.length];
    const t1End = Math.floor(petalsPerFlower * 0.28);
    const t2End = Math.floor(petalsPerFlower * 0.64);

    for (let pi = 0; pi < petalsPerFlower; pi++) {
      const slot = nextPetalSlot++;
      const tier: 0 | 1 | 2 = pi < t1End ? 0 : pi < t2End ? 1 : 2;
      const frac = pi / Math.max(1, petalsPerFlower - 1);
      const radius = tier === 0 ? 0.025 + frac * 0.08 : tier === 1 ? 0.065 + frac * 0.08 : 0.105 + frac * 0.095;
      const closedTilt = tier === 0 ? 0.14 : tier === 1 ? 0.22 : 0.32;
      const openTilt =
        tier === 0
          ? 0.34 + rng() * 0.12
          : tier === 1
            ? 0.78 + rng() * 0.18
            : 1.18 + rng() * 0.22;

      const sBase = tier === 0 ? 0.62 : tier === 1 ? 0.88 : 1.08;
      petals.push({
        tier,
        angle: pi * GOLDEN_ANGLE,
        radius,
        yOffset: tier === 0 ? 0.055 : tier === 1 ? 0.032 : 0.012,
        closedTilt,
        openTilt,
        scaleX: sBase * (0.92 + rng() * 0.18),
        scaleY: sBase * (0.92 + rng() * 0.16),
        instanceIndex: slot,
      });
      petalMesh.setColorAt(slot, tint);
    }
    if (petalMesh.instanceColor) petalMesh.instanceColor.needsUpdate = true;

    plants.push({
      rootGroup,
      stemMesh,
      totalStemIndices,
      curve,
      baseX,
      baseY,
      baseZ,
      height,
      headScale,
      // Hơi nghiêng mặt bông hoa hướng dịu về phía camera để khoe trọn 3 tầng cánh 3D
      headTiltX: 0.38 + rng() * 0.24,
      headTiltZ: -leanDir * (0.06 + rng() * 0.16),
      growDelay,
      growDuration: 1.35 + rng() * 0.65,
      bloomDuration: 1.95 + rng() * 0.9,
      age: 0,
      swaySpeed: 0.75 + rng() * 0.55,
      swayAmp: 0.032 + rng() * 0.032,
      swayPhase: rng() * Math.PI * 2,
      calyxIndex: plantIdx,
      leaves,
      petals,
    });

    return true;
  };

  // Bố cục vòm tự nhiên: cao rực rỡ hai bên trái/phải, trũng thấp ở giữa để ôm khung hình mà KHÔNG che mặt Phương
  const halfSpanX = isMobile ? 3.55 : 6.15;
  for (let i = 0; i < initialCount; i++) {
    const u = (i + 0.5) / initialCount; // 0..1
    const baseX = (u * 2 - 1) * halfSpanX + (rng() - 0.5) * 0.34;
    const edgeFactor = Math.min(1, Math.abs(baseX) / halfSpanX); // 0 ở giữa, 1 ở hai góc
    const depthLayer = i % 3; // 0 = gần, 1 = trung, 2 = xa
    const baseZ = depthLayer === 0 ? 1.05 + rng() * 0.7 : depthLayer === 1 ? -0.35 + rng() * 0.9 : -1.85 + rng() * 0.85;

    // Hai bên rìa vươn cao 1.9–3.15 ôm khung hình, chính giữa trũng thấp 0.95–1.45 rõ đẹp mà KHÔNG che mặt Phương
    const height = 0.95 + Math.pow(edgeFactor, 1.32) * 1.95 + (rng() - 0.5) * 0.32 + (depthLayer === 2 ? 0.32 : 0);
    const headScale = 1.05 + edgeFactor * 0.44 + (rng() - 0.5) * 0.24;
    const delay = (1 - edgeFactor) * 0.55 + rng() * 0.95;
    spawnPlant(baseX, baseZ, height, delay, headScale, Math.floor(rng() * FLOWER_TINTS.length));
  }

  // ───────── 60–80 HẠT ĐOM ĐÓM 3D HDR (#ffe08a * 2.4) BAY LEN LỎI TRONG VƯỜN HOA ─────────
  const fireflyCount = isMobile ? 64 : 80;
  const ffPositions = new Float32Array(fireflyCount * 3);
  const ffSizes = new Float32Array(fireflyCount);
  const ffPhases = new Float32Array(fireflyCount);
  const fireflies: FireflyAgent[] = [];

  for (let i = 0; i < fireflyCount; i++) {
    const bx = (rng() * 2 - 1) * (halfSpanX + 0.5);
    const edge = Math.min(1, Math.abs(bx) / (halfSpanX + 0.5));
    const by = -2.65 + rng() * (1.2 + edge * 2.1);
    const bz = -2.2 + rng() * 4.2;
    const sz = 2.6 + rng() * 2.8;
    const ph = rng() * Math.PI * 2;
    ffSizes[i] = sz;
    ffPhases[i] = ph;
    ffPositions[i * 3] = bx;
    ffPositions[i * 3 + 1] = by;
    ffPositions[i * 3 + 2] = bz;
    fireflies.push({
      baseX: bx,
      baseY: by,
      baseZ: bz,
      ampX: 0.25 + rng() * 0.55,
      ampY: 0.2 + rng() * 0.45,
      ampZ: 0.2 + rng() * 0.5,
      speedX: 0.35 + rng() * 0.45,
      speedY: 0.45 + rng() * 0.55,
      speedZ: 0.3 + rng() * 0.4,
      phase: ph,
      size: sz,
    });
  }

  const ffGeo = new THREE.BufferGeometry();
  const ffPosAttr = new THREE.BufferAttribute(ffPositions, 3);
  ffPosAttr.setUsage(THREE.DynamicDrawUsage);
  ffGeo.setAttribute('position', ffPosAttr);
  ffGeo.setAttribute('aSize', new THREE.BufferAttribute(ffSizes, 1));
  ffGeo.setAttribute('aPhase', new THREE.BufferAttribute(ffPhases, 1));

  const ffMat = new THREE.ShaderMaterial({
    vertexShader: FIREFLY_VERTEX,
    fragmentShader: FIREFLY_FRAGMENT,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    uniforms: {
      uPixelRatio: { value: Math.min(window.devicePixelRatio || 1, 2) },
      uTime: { value: 0 },
    },
  });
  const fireflyPoints = new THREE.Points(ffGeo, ffMat);
  fireflyPoints.frustumCulled = false;
  fireflyPoints.renderOrder = 4;
  group.add(fireflyPoints);

  // ───────── SCRATCH MATH OBJECTS (ZERO GC ALLOCATION MỖI FRAME) ─────────
  const upVec = new THREE.Vector3(0, 1, 0);
  const ptLocal = new THREE.Vector3();
  const tanLocal = new THREE.Vector3();
  const stemQuat = new THREE.Quaternion();
  const rootMatrix = new THREE.Matrix4();
  const headMatrix = new THREE.Matrix4();
  const headQuat = new THREE.Quaternion();
  const headEuler = new THREE.Euler();
  const headScaleVec = new THREE.Vector3();
  const localMat = new THREE.Matrix4();
  const worldMat = new THREE.Matrix4();
  const partQuat = new THREE.Quaternion();
  const partEuler = new THREE.Euler();
  const partPos = new THREE.Vector3();
  const partScale = new THREE.Vector3();
  const rotZ = new THREE.Quaternion();
  const rotX = new THREE.Quaternion();
  const xAxis = new THREE.Vector3(1, 0, 0);
  const yAxis = new THREE.Vector3(0, 1, 0);
  const zAxis = new THREE.Vector3(0, 0, 1);

  const plantAtWorld = (worldX: number, worldZ: number): boolean => {
    if (plants.length >= MAX_PLANTS) return false;
    const clampedX = THREE.MathUtils.clamp(worldX, -6.2, 6.2);
    const clampedZ = THREE.MathUtils.clamp(worldZ + (rng() - 0.5) * 1.1, -1.5, 1.75);
    const edge = Math.min(1, Math.abs(clampedX) / halfSpanX);
    const height = 1.15 + edge * 1.35 + rng() * 0.45;
    const headScale = 1.15 + rng() * 0.32;
    return spawnPlant(clampedX, clampedZ, height, 0, headScale, Math.floor(rng() * FLOWER_TINTS.length));
  };

  const setViewportAspect = (aspect: number) => {
    // Co giãn chiều ngang mượt theo màn hình dọc mobile vs ngang desktop
    const sx = aspect < 0.85 ? 0.72 : aspect < 1.25 ? 0.88 : 1.0;
    group.scale.x = sx;
    ffMat.uniforms.uPixelRatio.value = Math.min(window.devicePixelRatio || 1, 2);
  };

  const update = (time: number, dt: number) => {
    ffMat.uniforms.uTime.value = time;

    // 1) Cập nhật đom đóm 3D bay len trong vườn hoa
    for (let i = 0; i < fireflyCount; i++) {
      const f = fireflies[i];
      const i3 = i * 3;
      ffPositions[i3] = f.baseX + Math.sin(time * f.speedX + f.phase) * f.ampX;
      ffPositions[i3 + 1] = f.baseY + Math.sin(time * f.speedY + f.phase * 1.3) * f.ampY;
      ffPositions[i3 + 2] = f.baseZ + Math.cos(time * f.speedZ + f.phase * 0.8) * f.ampZ;
    }
    ffPosAttr.needsUpdate = true;

    // Ánh sáng dưới vườn hoa thở dịu nhẹ
    underLight.intensity = 3.2 + Math.sin(time * 0.9) * 0.35;

    // 2) Cập nhật mọc thân cành, gió đung đưa, lá unfurl & 3 tầng cánh hoa nở bung 3D
    const radialStep = 6 * 6; // radialSegments(6) * 6 indices per quad ring
    for (let i = 0; i < plants.length; i++) {
      const p = plants[i];
      p.age += dt;

      const rawGrow = (p.age - p.growDelay) / p.growDuration;
      if (rawGrow <= 0) continue;

      const grow = easeOutCubic(Math.min(1, rawGrow));
      const bloomStart = p.growDelay + p.growDuration * 0.68;
      const rawBloom = Math.max(0, Math.min(1, (p.age - bloomStart) / p.bloomDuration));
      const bloom = easeOutCubic(rawBloom);

      // Gió đung đưa theo chiều cao cành (xoay quanh gốc đất nên biên độ tự nhiên tỷ lệ theo độ cao)
      const swayZ =
        Math.sin(time * p.swaySpeed + p.swayPhase + p.baseX * 0.4) * p.swayAmp * (0.45 + grow * 0.55) +
        Math.sin(time * p.swaySpeed * 2.1 + p.swayPhase) * p.swayAmp * 0.22;
      const swayX = Math.cos(time * p.swaySpeed * 0.82 + p.swayPhase) * p.swayAmp * 0.55;

      p.rootGroup.rotation.set(swayX, 0, swayZ);
      p.rootGroup.updateMatrix();
      rootMatrix.copy(p.rootGroup.matrix);

      // Mọc dần ống TubeGeometry dọc theo đường cong CatmullRomCurve3
      const drawCount = Math.min(
        p.totalStemIndices,
        Math.floor((p.totalStemIndices * grow) / radialStep) * radialStep + radialStep,
      );
      p.stemMesh.geometry.setDrawRange(0, Math.min(p.totalStemIndices, drawCount));

      // Cập nhật các lá 3D dọc theo thân cành
      for (let li = 0; li < p.leaves.length; li++) {
        const lf = p.leaves[li];
        const leafProg = Math.max(0, Math.min(1, (grow - lf.t) / 0.24));
        if (leafProg <= 0.001) {
          leafMesh.setMatrixAt(lf.instanceIndex, zeroMat);
          continue;
        }
        const s = easeOutBack(leafProg) * lf.scale;
        p.curve.getPointAt(lf.t, ptLocal);
        p.curve.getTangentAt(lf.t, tanLocal).normalize();
        stemQuat.setFromUnitVectors(upVec, tanLocal);

        const leafFlutter = Math.sin(time * (p.swaySpeed * 1.9) + p.swayPhase + li * 1.7) * 0.06;
        partEuler.set(lf.pitch + leafFlutter, lf.side * 1.25 + lf.yawOffset, lf.side * 0.35);
        partQuat.copy(stemQuat).multiply(rotZ.setFromEuler(partEuler));
        partScale.set(s, s, s);
        localMat.compose(ptLocal, partQuat, partScale);
        worldMat.multiplyMatrices(rootMatrix, localMat);
        leafMesh.setMatrixAt(lf.instanceIndex, worldMat);
      }

      // Vị trí & hướng của đầu bông hoa tại đỉnh thân cành đang vươn lên
      const tipT = Math.max(0.02, grow);
      p.curve.getPointAt(tipT, ptLocal);
      p.curve.getTangentAt(tipT, tanLocal).normalize();
      stemQuat.setFromUnitVectors(upVec, tanLocal);

      const budSize = Math.max(0.001, Math.min(1, (grow - 0.18) / 0.82));
      const fullScale = (0.32 + 0.68 * easeOutCubic(budSize)) * p.headScale;
      const headFlutter = Math.sin(time * p.swaySpeed * 1.5 + p.swayPhase) * 0.04;
      headEuler.set(p.headTiltX + headFlutter * 0.5, 0, p.headTiltZ + headFlutter);
      headQuat.copy(stemQuat).multiply(rotX.setFromEuler(headEuler));
      headScaleVec.set(fullScale, fullScale, fullScale);
      localMat.compose(ptLocal, headQuat, headScaleVec);
      headMatrix.multiplyMatrices(rootMatrix, localMat);

      // Đài hoa xanh ngọc trầm ôm gốc hoa
      calyxMesh.setMatrixAt(p.calyxIndex, headMatrix);

      // 3 tầng cánh hoa 3D nở bung từ nụ → đóa hoa rộ theo góc vàng 137.5°
      for (let pi = 0; pi < p.petals.length; pi++) {
        const pt = p.petals[pi];
        // Tầng ngoài mở trước nhẹ nhàng, tầng giữa theo sau, nụ lõi mở cuối tạo cảm giác hoa hồng thật
        const tierBloom =
          pt.tier === 2
            ? Math.min(1, bloom * 1.15)
            : pt.tier === 1
              ? Math.max(0, Math.min(1, (bloom - 0.14) / 0.86))
              : Math.max(0, Math.min(1, (bloom - 0.3) / 0.7));

        const breathe = Math.sin(time * 1.1 + p.swayPhase + pt.angle) * 0.025 * bloom;
        const tilt = pt.closedTilt + (pt.openTilt - pt.closedTilt) * tierBloom + breathe;
        const rad = pt.radius * (0.42 + 0.58 * tierBloom);

        partPos.set(Math.sin(pt.angle) * rad, pt.yOffset + 0.07, Math.cos(pt.angle) * rad);
        // Xoay cánh theo góc vàng quanh trục Y, rồi ngả cánh ra ngoài quanh trục X cục bộ
        partQuat.setFromAxisAngle(yAxis, pt.angle);
        rotX.setFromAxisAngle(xAxis, tilt);
        partQuat.multiply(rotX);
        // Xoắn nhẹ cánh tự nhiên (không đối xứng cơ học)
        rotZ.setFromAxisAngle(zAxis, Math.sin(pt.angle * 2.0) * 0.08);
        partQuat.multiply(rotZ);

        const sx = pt.scaleX * (0.55 + 0.45 * tierBloom);
        const sy = pt.scaleY * (0.62 + 0.38 * tierBloom);
        partScale.set(sx, sy, 1);

        localMat.compose(partPos, partQuat, partScale);
        worldMat.multiplyMatrices(headMatrix, localMat);
        petalMesh.setMatrixAt(pt.instanceIndex, worldMat);
      }
    }

    petalMesh.instanceMatrix.needsUpdate = true;
    leafMesh.instanceMatrix.needsUpdate = true;
    calyxMesh.instanceMatrix.needsUpdate = true;
  };

  const dispose = () => {
    for (const g of stemGeos) g.dispose();
    stemMat.dispose();
    petalGeo.dispose();
    petalMat.dispose();
    leafGeo.dispose();
    leafMat.dispose();
    calyxGeo.dispose();
    calyxMat.dispose();
    ffGeo.dispose();
    ffMat.dispose();
  };

  return { group, plantAtWorld, setViewportAspect, update, dispose };
}
