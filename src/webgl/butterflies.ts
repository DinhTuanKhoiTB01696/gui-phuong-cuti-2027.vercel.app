import * as THREE from 'three';

export type ButterflyChoreography = 'free' | 'reading' | 'finaleConverge' | 'finaleFree';

interface ButterflyAgent {
  phase: number;
  // Tham số đường cong Lissajous / figure-8 tự do khắp không gian 3D
  ampX: number;
  ampY: number;
  ampZ: number;
  freqX: number;
  freqY: number;
  freqZ: number;
  phaseX: number;
  phaseY: number;
  phaseZ: number;
  centerX: number;
  centerY: number;
  centerZ: number;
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
  varying float vPhase;

  void main() {
    vUv = uv;
    vColorMix = aColorMix;
    vPhase = aPhase;

    // Gập cánh vỗ tự nhiên quanh trục Y
    float wingAngle = sin(uTime * aFlapSpeed + aPhase) * 1.15;
    float side = position.x >= 0.0 ? 1.0 : -1.0;
    float theta = wingAngle * side;

    float flex = abs(position.x) * 0.22 * cos(uTime * aFlapSpeed + aPhase);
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
  uniform float uTime;

  varying vec2 vUv;
  varying float vColorMix;
  varying float vPhase;

  float hash21(vec2 p) {
    p = fract(p * vec2(123.34, 456.21));
    p += dot(p, p + 45.32);
    return fract(p.x * p.y);
  }

  void main() {
    // Chuyển sắc cánh ánh kim lung linh:
    // Tâm hồng cánh sen (#ff6fb1) → cánh hồng phấn (#ffc2e2) → viền lấp lánh vàng champagne (#ffe28a)
    vec3 lotusPink = vec3(1.0, 0.435, 0.694);
    vec3 pastelPink = vec3(1.0, 0.761, 0.886);
    vec3 champagneRim = vec3(1.0, 0.886, 0.541);

    float radial = clamp(length(vUv - vec2(0.12, 0.5)) * 1.12, 0.0, 1.0);
    vec3 base = mix(lotusPink, pastelPink, smoothstep(0.08, 0.68, radial));
    float rim = smoothstep(0.62, 0.98, radial);
    vec3 col = mix(base, champagneRim, rim * (0.72 + vColorMix * 0.22));

    // Vân cánh óng ánh + đốm sao nhẹ lấp lánh trên cánh
    float vein = smoothstep(0.88, 1.0, abs(sin(vUv.y * 18.0 + vUv.x * 5.0)));
    vec2 cell = floor(vUv * 12.0);
    float starSeed = hash21(cell + floor(vPhase * 7.0));
    float starDot = step(0.87, starSeed) * (0.5 + 0.5 * sin(uTime * 4.5 + vPhase * 9.0 + starSeed * 20.0));
    col = mix(col, vec3(1.0, 0.97, 0.88), vein * 0.22 + starDot * 0.55);

    // Cân ánh sáng chuẩn HDR Selective Bloom (threshold = 1.05):
    // Thân cánh hồng phấn nằm trong 0.75–0.92 (KHÔNG cháy trắng), CHỈ viền vàng champagne mỏng chạm 1.08 để lấp lánh nhẹ
    float bodyBrightness = mix(0.76, 0.92, smoothstep(0.0, 0.65, radial));
    float rimSparkle = rim * 0.16 + starDot * 0.12;
    col *= min(1.08, bodyBrightness + rimSparkle);

    gl_FragColor = vec4(col, 0.93);
  }
`;

function createButterflyGeometry(): THREE.BufferGeometry {
  const positions: number[] = [];
  const uvs: number[] = [];

  const addWing = (side: 1 | -1) => {
    const s = side;
    const fw: Array<[number, number, number, number, number]> = [
      [0, 0.03, 0, 0, 0.5],
      [s * 0.22, 0.22, 0, 0.75, 0.95],
      [s * 0.32, 0.08, 0, 1.0, 0.65],

      [0, 0.03, 0, 0, 0.5],
      [s * 0.32, 0.08, 0, 1.0, 0.65],
      [s * 0.24, -0.04, 0, 0.8, 0.4],

      [0, 0.03, 0, 0, 0.5],
      [s * 0.08, 0.2, 0, 0.35, 0.92],
      [s * 0.22, 0.22, 0, 0.75, 0.95],
    ];
    const hw: Array<[number, number, number, number, number]> = [
      [0, -0.01, 0, 0, 0.45],
      [s * 0.22, -0.04, 0, 0.72, 0.38],
      [s * 0.16, -0.2, 0, 0.58, 0.1],

      [0, -0.01, 0, 0, 0.45],
      [s * 0.16, -0.2, 0, 0.58, 0.1],
      [s * 0.04, -0.18, 0, 0.2, 0.14],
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

/**
 * 40–50 chú bướm 3D cánh chuyển sắc hồng sen–hồng phấn–vàng champagne
 * bay tản tự do tứ tung khắp không gian 3D theo đường cong Lissajous / figure-8 ở nhiều độ sâu Z.
 */
export function createButterflySystem(count: number): ButterflySystem {
  const geo = createButterflyGeometry();
  const phases = new Float32Array(count);
  const speeds = new Float32Array(count);
  const colorMixes = new Float32Array(count);

  const agents: ButterflyAgent[] = [];
  for (let i = 0; i < count; i++) {
    const phase = Math.random() * Math.PI * 2;
    phases[i] = phase;
    speeds[i] = 7.4 + Math.random() * 4.4;
    colorMixes[i] = Math.random();

    // Đường cong Lissajous / figure-8 biên độ rộng khắp chiều ngang, dọc & chiều sâu Z
    const ampX = 2.6 + Math.random() * 4.2;
    const ampY = 1.4 + Math.random() * 2.1;
    const ampZ = 1.4 + Math.random() * 2.3;
    const baseFreq = 0.22 + Math.random() * 0.24;
    const cx = (Math.random() - 0.5) * 3.8;
    const cy = (Math.random() - 0.42) * 2.2;
    const cz = -1.2 + (Math.random() - 0.5) * 3.4;

    const px = Math.random() * Math.PI * 2;
    const py = Math.random() * Math.PI * 2;
    const pz = Math.random() * Math.PI * 2;

    agents.push({
      phase,
      ampX,
      ampY,
      ampZ,
      freqX: baseFreq,
      freqY: baseFreq * (1.35 + Math.random() * 0.75), // tỷ số phi tuần hoàn tạo đường số 8 bay tự do
      freqZ: baseFreq * (0.7 + Math.random() * 0.6),
      phaseX: px,
      phaseY: py,
      phaseZ: pz,
      centerX: cx,
      centerY: cy,
      centerZ: cz,
      pos: new THREE.Vector3(cx + Math.sin(px) * ampX, cy + Math.sin(py) * ampY, cz + Math.cos(pz) * ampZ),
      vel: new THREE.Vector3(),
      scale: 0.44 + Math.random() * 0.44,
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
    blending: THREE.NormalBlending,
    uniforms: {
      uTime: { value: 0 },
    },
  });

  const mesh = new THREE.InstancedMesh(geo, mat, count);
  mesh.frustumCulled = false;
  mesh.renderOrder = 3;

  let mode: ButterflyChoreography = 'free';
  let modeElapsed = 0;

  const target = new THREE.Vector3();
  const dummy = new THREE.Object3D();
  const lookPos = new THREE.Vector3();

  const setMode = (next: ButterflyChoreography) => {
    if (mode === next) return;
    mode = next;
    modeElapsed = 0;
  };

  const update = (time: number, dt: number) => {
    mat.uniforms.uTime.value = time;
    modeElapsed += dt;
    const smooth = 1 - Math.exp(-dt * (mode === 'finaleConverge' ? 3.2 : 1.9));

    for (let i = 0; i < count; i++) {
      const a = agents[i];

      if (mode === 'finaleConverge') {
        // 1.8s đầu ở Finale: đàn bướm tụ nhẹ xoáy vào trung tâm rồi lập tức tản bay tự do
        const shrink = Math.max(1.2, 4.8 - modeElapsed * 1.9);
        const ang = a.phase + time * 1.9;
        target.set(
          Math.cos(ang) * shrink * 1.1,
          Math.sin(ang * 1.3 + a.phaseY) * shrink * 0.72 + 0.3,
          Math.sin(ang) * shrink * 0.55 - 0.2,
        );
      } else {
        // Bay tản tự do tứ tung khắp không gian 3D bằng đường cong Lissajous / figure-8
        let tx = a.centerX + Math.sin(time * a.freqX + a.phaseX) * a.ampX;
        let ty = a.centerY + Math.sin(time * a.freqY + a.phaseY) * a.ampY;
        let tz = a.centerZ + Math.cos(time * a.freqZ + a.phaseZ) * a.ampZ;

        // Tách nhẹ khỏi chính giữa thân trái tim (reading) & mặt Phương (finaleFree) mà vẫn bay tự do
        if (mode === 'reading' || mode === 'finaleFree') {
          const minR = mode === 'finaleFree' ? 2.85 : 2.95;
          const distXY = Math.hypot(tx, ty - 0.25);
          if (distXY < minR && tz > -1.35) {
            const push = minR / Math.max(0.25, distXY);
            tx *= push;
            ty = 0.25 + (ty - 0.25) * push;
            tz -= 0.45;
          }
        }
        target.set(tx, ty, tz);
      }

      const prevX = a.pos.x;
      const prevY = a.pos.y;
      const prevZ = a.pos.z;
      a.pos.lerp(target, smooth);
      a.vel.set(a.pos.x - prevX, a.pos.y - prevY, a.pos.z - prevZ);

      dummy.position.copy(a.pos);
      if (a.vel.lengthSq() > 1e-6) {
        lookPos.copy(a.pos).add(a.vel);
        dummy.lookAt(lookPos);
        dummy.rotateX(Math.PI * 0.44);
      }
      dummy.scale.setScalar(a.scale * (mode === 'reading' ? 0.85 : 1.0));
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
