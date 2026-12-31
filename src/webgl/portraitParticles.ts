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

  attribute vec3 aPos2026;
  attribute vec3 aColor2026;
  attribute vec3 aPos2027;
  attribute vec3 aColor2027;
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
    if (idx < 0.5) return aPos2026;
    if (idx < 1.5) return aPos2027;
    if (idx < 2.5) return aPosHeart;
    return aPosPortrait;
  }

  vec3 getColor(float idx) {
    if (idx < 0.5) return aColor2026;
    if (idx < 1.5) return aColor2027;
    if (idx < 2.5) return aColorHeart;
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

    float radialDelay = clamp(length(toP.xy) * 0.05 + aRandom.w * 0.2, 0.0, 0.35);
    float localT = clamp((uMorph - radialDelay) / max(0.001, 1.0 - radialDelay), 0.0, 1.0);
    float eased = easeInOutCubic(localT);

    // Khi đổi 2026 → 2027, hạt di chuyển xa (số 6→7) bùng xoáy mạnh hơn, còn "2 0 2" rung lấp lánh nhẹ
    float travel = clamp(length(toP - fromP) * 0.55, 0.15, 1.0);
    vec3 pos = mix(fromP, toP, eased);
    float burst = sin(localT * 3.14159265);
    float swirlIntensity = max(burst * travel, uScatter * (0.35 + 0.65 * travel));

    if (swirlIntensity > 0.001) {
      float spin = swirlIntensity * (2.2 + aRandom.w * 1.2);
      float cs = cos(spin);
      float sn = sin(spin);
      vec2 spun = mat2(cs, -sn, sn, cs) * pos.xy;
      pos.xy = mix(pos.xy, spun, swirlIntensity * 0.45);
      pos += curlOffset(pos, uTime, aRandom) * (swirlIntensity * 1.05);
    }

    float driftAmp = 0.02;
    pos.x += sin(uTime * 1.05 + aRandom.w * 6.2831) * driftAmp;
    pos.y += cos(uTime * 0.95 + aRandom.x * 6.2831) * driftAmp;
    pos.z += sin(uTime * 0.85 + aRandom.y * 6.2831) * (driftAmp * 1.4);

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

    float randSize = mix(0.68, 1.18, aRandom.w);
    float size = uBaseSize * randSize * uPixelRatio * (1.0 + swirlIntensity * 0.25);
    gl_PointSize = clamp(size * (6.8 / max(1.8, -mvPos.z)), 1.15, 13.0);

    vec3 mixedColor = mix(fromC, toC, eased);
    float glint = smoothstep(0.93, 1.0, sin(uTime * 2.3 + aRandom.w * 42.0) * 0.5 + 0.5);
    vSparkle = glint * 0.32;

    float hdrLift = 0.84 + vSparkle * 0.32 + swirlIntensity * 0.16;
    vColor = mixedColor * hdrLift;
    vAlpha = uParticleFade * 0.82;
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

    vec3 col = mix(vColor, vec3(0.98, 0.94, 0.96), core * (0.1 + vSparkle * 0.3));
    gl_FragColor = vec4(col, edge * vAlpha);
  }
`;

const AURA_FRAGMENT = /* glsl */ `
  uniform float uOpacity;
  varying vec2 vUv;
  void main() {
    // Vầng hào quang hồng tím tối cực dịu PHÍA SAU ảnh để tách nhẹ tóc Phương khỏi nền đêm (tuyến tính <= 0.36, ZERO bloom)
    float d = length(vUv - 0.5) * 2.0;
    float glow = exp(-d * d * 2.9) * (1.0 - smoothstep(0.68, 1.0, d));
    vec3 col = mix(vec3(0.32, 0.09, 0.26), vec3(0.42, 0.16, 0.34), smoothstep(0.15, 0.85, vUv.y));
    gl_FragColor = vec4(col, glow * uOpacity * 0.52);
  }
`;

export interface PortraitParticleSystem {
  group: THREE.Group;
  points: THREE.Points<THREE.BufferGeometry, THREE.ShaderMaterial>;
  material: THREE.ShaderMaterial;
  portraitMesh: THREE.Mesh<THREE.PlaneGeometry, THREE.MeshBasicMaterial>;
  auraMesh: THREE.Mesh<THREE.PlaneGeometry, THREE.ShaderMaterial>;
  setPortraitTexture: (img: HTMLImageElement) => void;
  dispose: () => void;
}

export function createPortraitParticleSystem(buffers: ParticleBuffers, isMobile: boolean): PortraitParticleSystem {
  const group = new THREE.Group();

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.BufferAttribute(buffers.pos2026, 3));
  geometry.setAttribute('aPos2026', new THREE.BufferAttribute(buffers.pos2026, 3));
  geometry.setAttribute('aColor2026', new THREE.BufferAttribute(buffers.color2026, 3));
  geometry.setAttribute('aPos2027', new THREE.BufferAttribute(buffers.pos2027, 3));
  geometry.setAttribute('aColor2027', new THREE.BufferAttribute(buffers.color2027, 3));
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
      uBaseSize: { value: isMobile ? 1.88 : 1.56 },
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

  const auraGeo = new THREE.PlaneGeometry(6.6, 6.6);
  const auraMat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.NormalBlending,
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
  // Nằm SÂU PHÍA SAU mặt phẳng ảnh chân dung để tách nhẹ tóc khỏi nền đêm mà KHÔNG gây lóa
  auraMesh.position.set(0, 0.34, -0.35);
  auraMesh.renderOrder = 4;
  group.add(auraMesh);

  // Khóa màu ảnh Phương <= 0.92 tuyến tính (THẤP HƠN ngưỡng UnrealBloomPass 1.05) → 100% sắc nét, ZERO cháy trắng!
  const planeGeo = new THREE.PlaneGeometry(4.75, 4.75);
  const planeMat = new THREE.MeshBasicMaterial({
    color: new THREE.Color(0.92, 0.92, 0.92),
    transparent: true,
    opacity: 0,
    depthWrite: false,
    toneMapped: true,
  });
  const portraitMesh = new THREE.Mesh(planeGeo, planeMat);
  portraitMesh.position.set(0, 0.34, 0.35);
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
