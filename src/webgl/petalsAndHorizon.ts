import * as THREE from 'three';

interface PetalAgent {
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  rx: number;
  ry: number;
  rz: number;
  vrx: number;
  vry: number;
  vrz: number;
  scale: number;
  phase: number;
}

const PETAL_VERTEX = /* glsl */ `
  attribute float aShade;
  varying float vShade;
  varying float vDepth;
  varying vec2 vUv;

  void main() {
    vShade = aShade;
    vUv = uv;
    vec4 mvPos = modelViewMatrix * instanceMatrix * vec4(position, 1.0);
    vDepth = -mvPos.z;
    gl_Position = projectionMatrix * mvPos;
  }
`;

const PETAL_FRAGMENT = /* glsl */ `
  varying float vShade;
  varying float vDepth;
  varying vec2 vUv;

  void main() {
    vec3 sakura = vec3(0.98, 0.72, 0.84);
    vec3 rose = vec3(0.9, 0.48, 0.68);
    vec3 cream = vec3(0.96, 0.9, 0.93);

    vec3 col = mix(sakura, rose, vShade * 0.62);
    col = mix(col, cream, smoothstep(0.55, 1.0, vUv.y) * 0.35) * 0.85;

    float depthFade = clamp(1.18 - (vDepth - 3.2) * 0.085, 0.22, 0.82);
    gl_FragColor = vec4(col, depthFade * 0.84);
  }
`;

const WATER_VERTEX = /* glsl */ `
  varying vec3 vWorldPos;
  void main() {
    vec4 wp = modelMatrix * vec4(position, 1.0);
    vWorldPos = wp.xyz;
    gl_Position = projectionMatrix * viewMatrix * wp;
  }
`;

const WATER_FRAGMENT = /* glsl */ `
  uniform float uTime;
  uniform float uGlowIntensity;
  varying vec3 vWorldPos;

  void main() {
    float dist = length(vWorldPos.xz * vec2(0.16, 0.14));
    float ripple = sin(vWorldPos.x * 2.6 + uTime * 1.0) * cos(vWorldPos.z * 3.0 - uTime * 0.85);
    float shimmer = smoothstep(0.38, 0.98, ripple * 0.5 + 0.5);

    float centerReflect = exp(-pow(vWorldPos.x * 0.38, 2.0)) * smoothstep(1.0, 0.0, dist);
    vec3 deepWater = vec3(0.05, 0.02, 0.07);
    vec3 reflectCol = mix(vec3(0.88, 0.46, 0.68), vec3(0.96, 0.82, 0.55), shimmer);

    vec3 col = deepWater + reflectCol * centerReflect * (0.1 + shimmer * 0.16) * uGlowIntensity;
    float edgeFade = smoothstep(1.0, 0.12, dist);
    gl_FragColor = vec4(col, edgeFade * 0.65);
  }
`;

/** Hình cánh hoa anh đào / hoa hồng uốn cong tự nhiên 3D */
function createPetalGeometry(): THREE.BufferGeometry {
  const shape = new THREE.Shape();
  shape.moveTo(0, -0.09);
  shape.bezierCurveTo(0.08, -0.04, 0.09, 0.06, 0.02, 0.1);
  shape.quadraticCurveTo(0, 0.075, -0.02, 0.1);
  shape.bezierCurveTo(-0.09, 0.06, -0.08, -0.04, 0, -0.09);

  const geo = new THREE.ShapeGeometry(shape, 5);
  const pos = geo.getAttribute('position');
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    pos.setZ(i, (x * x + y * y) * 1.8);
  }
  geo.computeVertexNormals();
  return geo;
}

export interface PetalsAndHorizonSystem {
  group: THREE.Group;
  update: (time: number, dt: number, waterGlow: number) => void;
  dispose: () => void;
}

/** Cánh hoa anh đào/hồng 3D bay lượn + mặt hồ phản chiếu dịu (đã xóa sạch các chấm tròn rời rạc) */
export function createPetalsAndHorizon(isMobile: boolean): PetalsAndHorizonSystem {
  const group = new THREE.Group();
  const count = isMobile ? 130 : 200;

  const petalGeo = createPetalGeometry();
  const shades = new Float32Array(count);
  const agents: PetalAgent[] = [];

  for (let i = 0; i < count; i++) {
    shades[i] = Math.random();
    agents.push({
      x: (Math.random() - 0.5) * 14,
      y: (Math.random() - 0.5) * 9,
      z: (Math.random() - 0.5) * 8 - 1.2,
      vx: -0.22 - Math.random() * 0.3,
      vy: -0.32 - Math.random() * 0.38,
      vz: (Math.random() - 0.5) * 0.16,
      rx: Math.random() * Math.PI * 2,
      ry: Math.random() * Math.PI * 2,
      rz: Math.random() * Math.PI * 2,
      vrx: (Math.random() - 0.5) * 1.2,
      vry: (Math.random() - 0.5) * 1.4,
      vrz: (Math.random() - 0.5) * 1.0,
      scale: 0.72 + Math.random() * 0.85,
      phase: Math.random() * Math.PI * 2,
    });
  }

  petalGeo.setAttribute('aShade', new THREE.InstancedBufferAttribute(shades, 1));
  const petalMat = new THREE.ShaderMaterial({
    vertexShader: PETAL_VERTEX,
    fragmentShader: PETAL_FRAGMENT,
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
  });

  const petals = new THREE.InstancedMesh(petalGeo, petalMat, count);
  petals.frustumCulled = false;
  petals.renderOrder = 1;
  group.add(petals);

  const waterGeo = new THREE.PlaneGeometry(24, 14);
  const waterMat = new THREE.ShaderMaterial({
    vertexShader: WATER_VERTEX,
    fragmentShader: WATER_FRAGMENT,
    transparent: true,
    depthWrite: false,
    uniforms: {
      uTime: { value: 0 },
      uGlowIntensity: { value: 0.75 },
    },
  });
  const water = new THREE.Mesh(waterGeo, waterMat);
  water.rotation.x = -Math.PI / 2;
  water.position.set(0, -3.55, -2.0);
  group.add(water);

  const dummy = new THREE.Object3D();

  const update = (time: number, dt: number, waterGlow: number) => {
    waterMat.uniforms.uTime.value = time;
    waterMat.uniforms.uGlowIntensity.value = waterGlow;

    for (let i = 0; i < count; i++) {
      const p = agents[i];
      p.x += (p.vx + Math.sin(time * 0.72 + p.phase) * 0.22) * dt;
      p.y += p.vy * dt;
      p.z += (p.vz + Math.cos(time * 0.55 + p.phase) * 0.12) * dt;

      p.rx += p.vrx * dt;
      p.ry += p.vry * dt;
      p.rz += p.vrz * dt;

      if (p.y < -4.4) {
        p.y = 4.6 + Math.random() * 1.5;
        p.x = (Math.random() - 0.5) * 14 + 1.4;
      }
      if (p.x < -7.6) p.x = 7.6;

      dummy.position.set(p.x, p.y, p.z);
      dummy.rotation.set(p.rx, p.ry, p.rz);
      dummy.scale.setScalar(p.scale);
      dummy.updateMatrix();
      petals.setMatrixAt(i, dummy.matrix);
    }
    petals.instanceMatrix.needsUpdate = true;
  };

  const dispose = () => {
    petalGeo.dispose();
    petalMat.dispose();
    waterGeo.dispose();
    waterMat.dispose();
  };

  return { group, update, dispose };
}
