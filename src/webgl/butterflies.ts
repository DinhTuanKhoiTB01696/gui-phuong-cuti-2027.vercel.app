import * as THREE from 'three';

export type ButterflyChoreography = 'intro' | 'celebrate' | 'reading' | 'finale';

interface ButterflyAgent {
  phase: number;
  side: 1 | -1;
  baseX: number;
  baseY: number;
  baseZ: number;
  driftSpeed: number;
  pos: THREE.Vector3;
  vel: THREE.Vector3;
  scale: number;
}

const VERTEX_SHADER = /* glsl */ `
  uniform float uTime;

  attribute float aPhase;
  attribute float aFlapSpeed;
  attribute float aColorMix;

  varying vec2 vUv;
  varying float vColorMix;

  void main() {
    vUv = uv;
    vColorMix = aColorMix;

    // Vỗ cánh nhẹ nhàng, tự nhiên
    float wingAngle = sin(uTime * aFlapSpeed + aPhase) * 1.05;
    float side = position.x >= 0.0 ? 1.0 : -1.0;
    float theta = wingAngle * side;

    float flex = abs(position.x) * 0.18 * cos(uTime * aFlapSpeed + aPhase);
    float cs = cos(theta + flex * side);
    float sn = sin(theta + flex * side);

    vec3 p = position;
    p.x = p.x * cs;
    p.z = p.z + abs(position.x) * sn;

    vec4 worldPos = instanceMatrix * vec4(p, 1.0);
    gl_Position = projectionMatrix * modelViewMatrix * worldPos;
  }
`;

const FRAGMENT_SHADER = /* glsl */ `
  varying vec2 vUv;
  varying float vColorMix;

  void main() {
    // Màu cánh pastel dịu mắt (#ff9ec4 → #ffd88a), giữ dưới ngưỡng Bloom 0.90 để KHÔNG bao giờ cháy trắng
    vec3 rose = vec3(1.0, 0.62, 0.77);       // #ff9ec4
    vec3 champagne = vec3(1.0, 0.85, 0.54);  // #ffd88a
    vec3 softEdge = vec3(0.98, 0.88, 0.92);

    vec3 base = mix(rose, champagne, smoothstep(0.05, 0.95, vUv.x * 0.7 + vColorMix * 0.45));
    float rim = smoothstep(0.62, 1.0, length(vUv - vec2(0.45, 0.5)));
    float vein = smoothstep(0.88, 1.0, abs(sin(vUv.y * 16.0 + vUv.x * 4.0)));

    vec3 col = mix(base, softEdge, rim * 0.35 + vein * 0.14) * 0.84;
    gl_FragColor = vec4(col, 0.88);
  }
`;

/** Hình bướm 3D 2 thùy thanh mảnh, cân đối */
function createButterflyGeometry(): THREE.BufferGeometry {
  const positions: number[] = [];
  const uvs: number[] = [];

  const addWing = (side: 1 | -1) => {
    const s = side;
    const fw: Array<[number, number, number, number, number]> = [
      [0, 0.025, 0, 0, 0.5],
      [s * 0.21, 0.21, 0, 0.75, 0.95],
      [s * 0.3, 0.07, 0, 1.0, 0.65],

      [0, 0.025, 0, 0, 0.5],
      [s * 0.3, 0.07, 0, 1.0, 0.65],
      [s * 0.22, -0.04, 0, 0.8, 0.4],

      [0, 0.025, 0, 0, 0.5],
      [s * 0.08, 0.19, 0, 0.35, 0.92],
      [s * 0.21, 0.21, 0, 0.75, 0.95],
    ];
    const hw: Array<[number, number, number, number, number]> = [
      [0, -0.01, 0, 0, 0.45],
      [s * 0.2, -0.04, 0, 0.72, 0.38],
      [s * 0.15, -0.18, 0, 0.58, 0.1],

      [0, -0.01, 0, 0, 0.45],
      [s * 0.15, -0.18, 0, 0.58, 0.1],
      [s * 0.04, -0.16, 0, 0.2, 0.14],
    ];

    for (const v of [...fw, ...hw]) {
      positions.push(v[0], v[1], v[2]);
      uvs.push(v[3], v[4]);
    }
  };

  addWing(1);
  addWing(-1);

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.computeVertexNormals();
  return geo;
}

export interface ButterflySystem {
  mesh: THREE.InstancedMesh<THREE.BufferGeometry, THREE.ShaderMaterial>;
  setMode: (mode: ButterflyChoreography) => void;
  update: (time: number, dt: number) => void;
  dispose: () => void;
}

/** 16–20 chú bướm 3D nhỏ tinh tế bay lượn êm dịu ở 2 bên rìa, không chắn giữa mặt hay chữ */
export function createButterflySystem(count: number): ButterflySystem {
  const geo = createButterflyGeometry();
  const phases = new Float32Array(count);
  const speeds = new Float32Array(count);
  const colorMixes = new Float32Array(count);

  const agents: ButterflyAgent[] = [];
  for (let i = 0; i < count; i++) {
    const phase = (i / count) * Math.PI * 2 + Math.random() * 0.8;
    const side: 1 | -1 = i % 2 === 0 ? 1 : -1;
    phases[i] = phase;
    speeds[i] = 6.2 + Math.random() * 3.2;
    colorMixes[i] = Math.random();

    const baseX = side * (2.65 + Math.random() * 2.6);
    const baseY = -1.2 + Math.random() * 3.6;
    const baseZ = -2.2 + Math.random() * 2.4;

    agents.push({
      phase,
      side,
      baseX,
      baseY,
      baseZ,
      driftSpeed: 0.38 + Math.random() * 0.28,
      pos: new THREE.Vector3(baseX, baseY, baseZ),
      vel: new THREE.Vector3(),
      scale: 0.4 + Math.random() * 0.24, // kích thước nhỏ thanh thoát
    });
  }

  geo.setAttribute('aPhase', new THREE.InstancedBufferAttribute(phases, 1));
  geo.setAttribute('aFlapSpeed', new THREE.InstancedBufferAttribute(speeds, 1));
  geo.setAttribute('aColorMix', new THREE.InstancedBufferAttribute(colorMixes, 1));

  const mat = new THREE.ShaderMaterial({
    vertexShader: VERTEX_SHADER,
    fragmentShader: FRAGMENT_SHADER,
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    blending: THREE.NormalBlending, // không cộng dồn sáng gây cháy trắng
    uniforms: {
      uTime: { value: 0 },
    },
  });

  const mesh = new THREE.InstancedMesh(geo, mat, count);
  mesh.frustumCulled = false;
  mesh.renderOrder = 3;

  let mode: ButterflyChoreography = 'intro';
  const target = new THREE.Vector3();
  const dummy = new THREE.Object3D();
  const lookPos = new THREE.Vector3();

  const setMode = (next: ButterflyChoreography) => {
    mode = next;
  };

  const update = (time: number, dt: number) => {
    mat.uniforms.uTime.value = time;
    const smooth = 1 - Math.exp(-dt * 2.1);

    for (let i = 0; i < count; i++) {
      const a = agents[i];
      const t = time * a.driftSpeed + a.phase;

      // Luôn giữ khoảng thoáng trung tâm (|x| >= 2.5) để không bay chắn mặt người hoặc chữ
      const spreadX = mode === 'reading' ? 1.32 : mode === 'finale' ? 1.12 : mode === 'celebrate' ? 0.96 : 1.08;
      const swayX = Math.sin(t * 0.9) * 0.65;
      const swayY = Math.cos(t * 1.15) * 0.55 + Math.sin(t * 0.45) * 0.35;
      const swayZ = Math.sin(t * 0.7) * 0.85;

      const xRaw = a.baseX * spreadX + swayX;
      // Đẩy nhẹ ra rìa nếu vô tình tiến gần trung tâm
      const minCenterClear = mode === 'reading' ? 3.2 : 2.45;
      const safeX = Math.abs(xRaw) < minCenterClear ? a.side * minCenterClear : xRaw;

      target.set(safeX, a.baseY + swayY, a.baseZ + swayZ);

      const px = a.pos.x;
      const py = a.pos.y;
      const pz = a.pos.z;
      a.pos.lerp(target, smooth);
      a.vel.set(a.pos.x - px, a.pos.y - py, a.pos.z - pz);

      dummy.position.copy(a.pos);
      if (a.vel.lengthSq() > 1e-6) {
        lookPos.copy(a.pos).add(a.vel);
        dummy.lookAt(lookPos);
        dummy.rotateX(Math.PI * 0.42);
      }
      dummy.scale.setScalar(a.scale * (mode === 'reading' ? 0.82 : 1.0));
      dummy.updateMatrix();
      mesh.setMatrixAt(i, dummy.matrix);
    }

    mesh.instanceMatrix.needsUpdate = true;
  };

  const dispose = () => {
    geo.dispose();
    mat.dispose();
  };

  return { mesh, setMode, update, dispose };
}
