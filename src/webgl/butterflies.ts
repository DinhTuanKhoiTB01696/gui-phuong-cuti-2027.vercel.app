import * as THREE from 'three';

export type ButterflyChoreography = 'introIdle' | 'introSwirl' | 'reading' | 'finaleConverge' | 'finaleOrbit';

interface ButterflyAgent {
  phase: number;
  orbitRadius: number;
  orbitSpeed: number;
  heightBase: number;
  heightAmp: number;
  pos: THREE.Vector3;
  vel: THREE.Vector3;
  scale: number;
  angleOffset: number;
}

const VERTEX_SHADER = /* glsl */ `
  uniform float uTime;

  attribute float aPhase;
  attribute float aFlapSpeed;
  attribute float aColorMix;

  varying vec2 vUv;
  varying float vColorMix;
  varying float vWingSide;

  void main() {
    vUv = uv;
    vColorMix = aColorMix;
    vWingSide = sign(position.x);

    // Gập cánh trái / phải quanh trục Y trong Vertex Shader:
    // wingAngle = sin(uTime * flapSpeed + instancePhase) * 1.15
    float wingAngle = sin(uTime * aFlapSpeed + aPhase) * 1.15;
    float side = position.x >= 0.0 ? 1.0 : -1.0;
    float theta = wingAngle * side;

    // Độ uốn nhẹ ở rìa cánh tạo cảm giác cánh bướm thật mềm mại
    float flex = abs(position.x) * 0.22 * cos(uTime * aFlapSpeed + aPhase);
    float cs = cos(theta + flex * side);
    float sn = sin(theta + flex * side);

    vec3 p = position;
    float rx = p.x * cs;
    float rz = p.z + abs(p.x) * sn;
    p.x = rx;
    p.z = rz;

    vec4 worldPos = instanceMatrix * vec4(p, 1.0);
    gl_Position = projectionMatrix * modelViewMatrix * worldPos;
  }
`;

const FRAGMENT_SHADER = /* glsl */ `
  varying vec2 vUv;
  varying float vColorMix;
  varying float vWingSide;

  void main() {
    // Dải chuyển sắc cánh: hồng pastel → vàng champagne → ánh ngọc trai bắt sáng UnrealBloomPass
    vec3 rose = vec3(1.0, 0.54, 0.78);
    vec3 champagne = vec3(1.0, 0.85, 0.56);
    vec3 pearl = vec3(1.0, 0.96, 0.98);

    vec3 base = mix(rose, champagne, smoothstep(0.0, 1.0, vUv.x * 0.75 + vColorMix * 0.45));
    // Viền cánh óng ánh ngọc trai & vân mảnh
    float rim = smoothstep(0.55, 1.0, length(vUv - vec2(0.45, 0.5)));
    float vein = smoothstep(0.86, 1.0, abs(sin(vUv.y * 18.0 + vUv.x * 5.0)));

    vec3 col = mix(base, pearl, rim * 0.6 + vein * 0.22);
    // HDR > 1.0 để bắt sáng lung linh qua UnrealBloomPass
    col *= 1.18 + rim * 0.35;

    float alpha = 0.92;
    gl_FragColor = vec4(col, alpha);
  }
`;

/** Dựng hình cánh bướm 3D 2 thùy (cánh trên rộng + cánh dưới thuôn) cân đối 2 bên trục Y */
function createButterflyGeometry(): THREE.BufferGeometry {
  const positions: number[] = [];
  const uvs: number[] = [];

  const addWing = (side: 1 | -1) => {
    const s = side;
    // Cánh trên (forewing) 3 tam giác tạo dáng cong mềm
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
    // Cánh dưới (hindwing)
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

export function createButterflySystem(count: number): ButterflySystem {
  const geo = createButterflyGeometry();
  const phases = new Float32Array(count);
  const speeds = new Float32Array(count);
  const colorMixes = new Float32Array(count);

  const agents: ButterflyAgent[] = [];
  for (let i = 0; i < count; i++) {
    const phase = Math.random() * Math.PI * 2;
    phases[i] = phase;
    speeds[i] = 7.5 + Math.random() * 4.5;
    colorMixes[i] = Math.random();

    const angle = (i / count) * Math.PI * 2;
    const radius = 3.2 + Math.random() * 4.0;
    agents.push({
      phase,
      orbitRadius: radius,
      orbitSpeed: (0.28 + Math.random() * 0.34) * (i % 2 === 0 ? 1 : -1),
      heightBase: (Math.random() - 0.5) * 3.8,
      heightAmp: 0.45 + Math.random() * 0.75,
      pos: new THREE.Vector3(Math.cos(angle) * radius, (Math.random() - 0.5) * 3.5, (Math.random() - 0.5) * 4.0 - 1.0),
      vel: new THREE.Vector3(),
      scale: 0.55 + Math.random() * 0.62,
      angleOffset: angle,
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
    blending: THREE.AdditiveBlending,
    uniforms: {
      uTime: { value: 0 },
    },
  });

  const mesh = new THREE.InstancedMesh(geo, mat, count);
  mesh.frustumCulled = false;
  mesh.renderOrder = 3;

  let mode: ButterflyChoreography = 'introIdle';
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
    const smooth = 1 - Math.exp(-dt * (mode === 'introSwirl' || mode === 'finaleConverge' ? 3.2 : 1.7));

    for (let i = 0; i < count; i++) {
      const a = agents[i];
      const theta = a.angleOffset + time * a.orbitSpeed;

      if (mode === 'introIdle') {
        const r = a.orbitRadius * 1.15;
        target.set(
          Math.cos(theta) * r,
          a.heightBase + Math.sin(time * 0.9 + a.phase) * a.heightAmp,
          Math.sin(theta) * r * 0.55 - 1.4,
        );
      } else if (mode === 'introSwirl') {
        // Bay thành dải xoáy ánh sáng từ góc tối tụ về trung tâm thắp sáng chữ 2027
        const spiral = Math.max(0.55, 5.2 - modeElapsed * 1.45);
        const fastTheta = a.angleOffset + time * 1.65;
        target.set(
          Math.cos(fastTheta) * spiral * (0.7 + (i % 5) * 0.14),
          Math.sin(fastTheta * 1.4 + a.phase) * (spiral * 0.36) + 0.3,
          Math.sin(fastTheta) * spiral * 0.45,
        );
      } else if (mode === 'reading') {
        // Bay dịu ở rìa xa không làm rối mắt khi đọc thư
        const r = 4.6 + (a.orbitRadius - 3.2) * 0.65;
        target.set(
          Math.cos(theta * 0.55) * r,
          a.heightBase * 1.05 + Math.sin(time * 0.7 + a.phase) * 0.6,
          Math.sin(theta * 0.55) * 2.2 - 2.4,
        );
      } else if (mode === 'finaleConverge') {
        // Hội tụ xoay vòng quanh khung hình khi chân dung đang tụ hạt
        const shrink = Math.max(1.2, 4.4 - modeElapsed * 1.2);
        const vortexAngle = a.angleOffset + time * 2.05;
        target.set(
          Math.cos(vortexAngle) * shrink,
          Math.sin(vortexAngle) * shrink * 0.85 + 0.28,
          Math.sin(vortexAngle * 2.0 + a.phase) * 1.3 + 0.3,
        );
      } else {
        // Tản ra bay lượn duyên dáng quanh chân dung Phương & bó hoa (không che chính giữa khuôn mặt)
        const ringR = 2.65 + (i % 7) * 0.32;
        const slowAngle = a.angleOffset + time * (a.orbitSpeed * 0.75);
        target.set(
          Math.cos(slowAngle) * ringR * 1.15,
          Math.sin(slowAngle) * ringR * 0.82 + 0.3 + Math.sin(time * 1.2 + a.phase) * 0.25,
          Math.sin(slowAngle * 1.3 + a.phase) * 1.35 + 0.25,
        );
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
        dummy.rotateX(Math.PI * 0.45);
      }
      const pulseScale = a.scale * (mode === 'reading' ? 0.78 : 1.0);
      dummy.scale.setScalar(pulseScale);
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
