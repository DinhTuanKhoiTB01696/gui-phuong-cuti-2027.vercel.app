import * as THREE from 'three';
import type { ParticleBuffers } from './particleData';

const VERTEX_SHADER = /* glsl */ `
  uniform float uTime;
  uniform float uPixelRatio;
  uniform float uBaseSize;
  uniform float uFromState;
  uniform float uToState;
  uniform float uMorph;
  uniform float uScatter;
  uniform float uParticleFade;
  uniform vec3 uPointer;
  uniform vec3 uPointerVel;
  uniform float uPointerStrength;

  attribute vec3 aPosIntro;
  attribute vec3 aColorIntro;
  attribute vec3 aPosHeart;
  attribute vec3 aColorHeart;
  attribute vec3 aPosPortrait;
  attribute vec3 aColorPortrait;
  attribute vec4 aRandom;

  varying vec3 vColor;
  varying float vAlpha;
  varying float vSparkle;

  vec3 curlOffset(vec3 p, float t, vec4 rnd) {
    float a = p.y * 0.95 + t * 0.9 + rnd.w * 6.2831;
    float b = p.z * 0.95 - t * 0.75 + rnd.x * 4.0;
    float c = p.x * 0.95 + t * 0.8 + rnd.y * 4.0;
    return vec3(
      sin(a) * cos(b) + rnd.x * 0.55,
      cos(c) * sin(a) + rnd.y * 0.55,
      sin(b) * cos(c) + rnd.z * 0.55
    );
  }

  vec3 getPos(float idx) {
    if (idx < 0.5) return aPosIntro;
    if (idx < 1.5) return aPosHeart;
    return aPosPortrait;
  }

  vec3 getColor(float idx) {
    if (idx < 0.5) return aColorIntro;
    if (idx < 1.5) return aColorHeart;
    return aColorPortrait;
  }

  float easeInOutCubic(float t) {
    return t < 0.5 ? 4.0 * t * t * t : 1.0 - pow(-2.0 * t + 2.0, 3.0) / 2.0;
  }

  void main() {
    vec3 fromP = getPos(uFromState);
    vec3 toP = getPos(uToState);
    vec3 fromC = getColor(uFromState);
    vec3 toC = getColor(uToState);

    float radialDelay = clamp(length(toP.xy) * 0.055 + aRandom.w * 0.22, 0.0, 0.38);
    float localT = clamp((uMorph - radialDelay) / max(0.001, 1.0 - radialDelay), 0.0, 1.0);
    float eased = easeInOutCubic(localT);

    vec3 pos = mix(fromP, toP, eased);
    float burst = sin(localT * 3.14159265);
    float swirlIntensity = max(burst, uScatter);

    if (swirlIntensity > 0.001) {
      float spin = swirlIntensity * (2.3 + aRandom.w * 1.3);
      float cs = cos(spin);
      float sn = sin(spin);
      vec2 spun = mat2(cs, -sn, sn, cs) * pos.xy;
      pos.xy = mix(pos.xy, spun, swirlIntensity * 0.56);
      pos += curlOffset(pos, uTime, aRandom) * (swirlIntensity * 1.18);
    }

    // Thở cực nhẹ trong không gian 3D
    float driftAmp = 0.022;
    pos.x += sin(uTime * 1.05 + aRandom.w * 6.2831) * driftAmp;
    pos.y += cos(uTime * 0.95 + aRandom.x * 6.2831) * driftAmp;
    pos.z += sin(uTime * 0.85 + aRandom.y * 6.2831) * (driftAmp * 1.4);

    // Tương tác chuột / ngón tay đẩy xoáy 3D rồi lò xo kéo về
    if (uPointerStrength > 0.001) {
      vec3 toParticle = pos - uPointer;
      float dist = length(toParticle.xy);
      float radius = 1.2;
      if (dist < radius) {
        float force = pow(1.0 - dist / radius, 2.0) * uPointerStrength;
        vec2 dir = dist > 0.001 ? normalize(toParticle.xy) : normalize(aRandom.xy + 0.001);
        vec2 tangent = vec2(-dir.y, dir.x);
        pos.xy += dir * force * 0.72 + tangent * force * 0.45 + uPointerVel.xy * force * 0.55;
        pos.z += force * (0.6 + aRandom.z * 0.4);
      }
    }

    vec4 mvPos = modelViewMatrix * vec4(pos, 1.0);
    gl_Position = projectionMatrix * mvPos;

    // Giảm kích thước hạt ~25% để nét chữ "2 0 2 7" rõ từng nét, không bết thành cục sáng trắng
    float randSize = mix(0.68, 1.2, aRandom.w);
    float size = uBaseSize * randSize * uPixelRatio * (1.0 + swirlIntensity * 0.28);
    gl_PointSize = clamp(size * (6.8 / max(1.8, -mvPos.z)), 1.15, 13.0);

    vec3 mixedColor = mix(fromC, toC, eased);
    float glint = smoothstep(0.93, 1.0, sin(uTime * 2.3 + aRandom.w * 42.0) * 0.5 + 0.5);
    vSparkle = glint * 0.32;

    // Giữ độ sáng dịu trong trẻo (dưới ngưỡng Bloom 0.88 trừ hạt lấp lánh nhẹ)
    float hdrLift = 0.86 + vSparkle * 0.32 + swirlIntensity * 0.16;
    vColor = mixedColor * hdrLift;
    vAlpha = uParticleFade * 0.78;
  }
`;

const FRAGMENT_SHADER = /* glsl */ `
  varying vec3 vColor;
  varying float vAlpha;
  varying float vSparkle;

  void main() {
    vec2 uv = gl_PointCoord * 2.0 - 1.0;

    float diamond = abs(uv.x) + abs(uv.y);
    float square = max(abs(uv.x), abs(uv.y));
    float shapeDist = mix(diamond, square, 0.36);

    if (shapeDist > 1.0) discard;

    float edge = 1.0 - smoothstep(0.52, 1.0, shapeDist);
    float core = 1.0 - smoothstep(0.0, 0.38, diamond);

    vec3 col = mix(vColor, vec3(0.98, 0.94, 0.96), core * (0.1 + vSparkle * 0.32));
    gl_FragColor = vec4(col, edge * vAlpha);
  }
`;

/** Vầng ánh sáng hồng-champagne mềm đặt ngay sau ảnh chân dung 3D */
const AURA_FRAGMENT = /* glsl */ `
  uniform float uOpacity;
  varying vec2 vUv;
  void main() {
    float d = length(vUv - 0.5) * 2.0;
    float glow = exp(-d * d * 3.2) * (1.0 - smoothstep(0.7, 1.0, d));
    vec3 col = mix(vec3(0.95, 0.54, 0.74), vec3(0.98, 0.82, 0.58), smoothstep(0.2, 0.85, vUv.y));
    gl_FragColor = vec4(col * 0.55, glow * uOpacity * 0.42);
  }
`;

export interface PortraitParticleSystem {
  group: THREE.Group;
  points: THREE.Points<THREE.BufferGeometry, THREE.ShaderMaterial>;
  material: THREE.ShaderMaterial;
  /** Mặt phẳng ảnh gốc sắc nét 100% nổi khối phía trước trong không gian 3D (không có hạt nhiễu đè lên) */
  portraitMesh: THREE.Mesh<THREE.PlaneGeometry, THREE.MeshBasicMaterial>;
  /** Vầng đổ bóng ánh hồng dịu phía sau ảnh chân dung 3D */
  auraMesh: THREE.Mesh<THREE.PlaneGeometry, THREE.ShaderMaterial>;
  setPortraitTexture: (img: HTMLImageElement) => void;
  dispose: () => void;
}

export function createPortraitParticleSystem(buffers: ParticleBuffers, isMobile: boolean): PortraitParticleSystem {
  const group = new THREE.Group();

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.BufferAttribute(buffers.posIntro, 3));
  geometry.setAttribute('aPosIntro', new THREE.BufferAttribute(buffers.posIntro, 3));
  geometry.setAttribute('aColorIntro', new THREE.BufferAttribute(buffers.colorIntro, 3));
  geometry.setAttribute('aPosHeart', new THREE.BufferAttribute(buffers.posHeart, 3));
  geometry.setAttribute('aColorHeart', new THREE.BufferAttribute(buffers.colorHeart, 3));
  geometry.setAttribute('aPosPortrait', new THREE.BufferAttribute(buffers.posPortrait, 3));
  geometry.setAttribute('aColorPortrait', new THREE.BufferAttribute(buffers.colorPortrait, 3));
  geometry.setAttribute('aRandom', new THREE.BufferAttribute(buffers.random, 4));
  geometry.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 0, 0), 12);

  const material = new THREE.ShaderMaterial({
    vertexShader: VERTEX_SHADER,
    fragmentShader: FRAGMENT_SHADER,
    transparent: true,
    depthWrite: false,
    blending: THREE.NormalBlending,
    uniforms: {
      uTime: { value: 0 },
      uPixelRatio: { value: Math.min(window.devicePixelRatio || 1, 2) },
      uBaseSize: { value: isMobile ? 1.88 : 1.56 }, // nhỏ hơn ~25% so với 2.55 / 2.15 để chữ 2027 sắc nét
      uFromState: { value: 0 },
      uToState: { value: 0 },
      uMorph: { value: 1 },
      uScatter: { value: 0 },
      uParticleFade: { value: 1 },
      uPointer: { value: new THREE.Vector3(99, 99, 0) },
      uPointerVel: { value: new THREE.Vector3(0, 0, 0) },
      uPointerStrength: { value: 0 },
    },
  });

  const points = new THREE.Points(geometry, material);
  points.frustumCulled = false;
  points.renderOrder = 2;
  group.add(points);

  // Vầng sáng hồng dịu phía sau bức chân dung 3D
  const auraGeo = new THREE.PlaneGeometry(6.4, 6.4);
  const auraMat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms: { uOpacity: { value: 0 } },
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: AURA_FRAGMENT,
  });
  const auraMesh = new THREE.Mesh(auraGeo, auraMat);
  auraMesh.position.set(0, 0.34, 0.05);
  auraMesh.renderOrder = 4;
  group.add(auraMesh);

  // Ảnh gốc sắc nét 100% nổi khối phía trước (z = 0.3, renderOrder = 6) — TUYỆT ĐỐI không hạt nào đè mặt/tóc/hoa
  const planeGeo = new THREE.PlaneGeometry(4.75, 4.75);
  const planeMat = new THREE.MeshBasicMaterial({
    transparent: true,
    opacity: 0,
    depthWrite: false,
    toneMapped: true,
  });
  const portraitMesh = new THREE.Mesh(planeGeo, planeMat);
  portraitMesh.position.set(0, 0.34, 0.3);
  portraitMesh.visible = false;
  portraitMesh.renderOrder = 6;
  group.add(portraitMesh);

  let portraitTexture: THREE.Texture | null = null;

  const setPortraitTexture = (img: HTMLImageElement) => {
    portraitTexture?.dispose();
    const tex = new THREE.Texture(img);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.minFilter = THREE.LinearMipmapLinearFilter;
    tex.magFilter = THREE.LinearFilter;
    tex.generateMipmaps = true;
    tex.anisotropy = 4;
    tex.needsUpdate = true;
    portraitTexture = tex;

    planeMat.map = tex;
    planeMat.needsUpdate = true;
    portraitMesh.visible = true;
  };

  const dispose = () => {
    geometry.dispose();
    material.dispose();
    auraGeo.dispose();
    auraMat.dispose();
    planeGeo.dispose();
    planeMat.dispose();
    portraitTexture?.dispose();
  };

  return { group, points, material, portraitMesh, auraMesh, setPortraitTexture, dispose };
}
