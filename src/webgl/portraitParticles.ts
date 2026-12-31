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
  uniform float uSharpness;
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
  varying float vSharpness;

  // Nhiễu sóng 3D mượt mô phỏng Curl Noise cho hiệu ứng vỡ hạt xoáy lốc ngân hà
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

    // Độ trễ theo bán kính + pha cá nhân: hạt xoáy từ ngoài tụ vào tâm như ngân hà
    float radialDelay = clamp(length(toP.xy) * 0.065 + aRandom.w * 0.24, 0.0, 0.42);
    float localT = clamp((uMorph - radialDelay) / max(0.001, 1.0 - radialDelay), 0.0, 1.0);
    float eased = easeInOutCubic(localT);

    // Nội suy cơ bản + đường xoáy 3D mượt giữa 2 hình thái
    vec3 pos = mix(fromP, toP, eased);
    float burst = sin(localT * 3.14159265);
    float swirlIntensity = max(burst, uScatter);

    if (swirlIntensity > 0.001) {
      float spin = swirlIntensity * (2.2 + aRandom.w * 1.4);
      float cs = cos(spin);
      float sn = sin(spin);
      vec2 spun = mat2(cs, -sn, sn, cs) * pos.xy;
      pos.xy = mix(pos.xy, spun, swirlIntensity * 0.58);
      pos += curlOffset(pos, uTime, aRandom) * (swirlIntensity * 1.35);
    }

    // Thở cực nhẹ khi hội tụ thành chân dung (độ sắc nét cao, KHÔNG lòe nhòe)
    float driftAmp = mix(0.045, 0.005, uSharpness);
    pos.x += sin(uTime * 1.15 + aRandom.w * 6.2831) * driftAmp;
    pos.y += cos(uTime * 1.05 + aRandom.x * 6.2831) * driftAmp;
    pos.z += sin(uTime * 0.9 + aRandom.y * 6.2831) * (driftAmp * 1.5);

    // Tương tác chuột / ngón tay thời gian thực: đẩy văng theo trường xoáy 3D rồi lò xo kéo về
    if (uPointerStrength > 0.001) {
      vec3 toParticle = pos - uPointer;
      float dist = length(toParticle.xy);
      float radius = 1.18;
      if (dist < radius) {
        float force = pow(1.0 - dist / radius, 2.0) * uPointerStrength;
        vec2 dir = dist > 0.001 ? normalize(toParticle.xy) : normalize(aRandom.xy + 0.001);
        vec2 tangent = vec2(-dir.y, dir.x);
        pos.xy += dir * force * 0.72 + tangent * force * 0.45 + uPointerVel.xy * force * 0.6;
        pos.z += force * (0.65 + aRandom.z * 0.45);
      }
    }

    vec4 mvPos = modelViewMatrix * vec4(pos, 1.0);
    gl_Position = projectionMatrix * mvPos;

    // Kích thước tinh thể sắc gọn: chân dung nhỏ mịn hơn để chi tiết mặt cực rõ
    float portraitScale = mix(1.0, 0.84, uSharpness);
    float randSize = mix(0.72, 1.28, aRandom.w);
    float size = uBaseSize * portraitScale * randSize * uPixelRatio * (1.0 + swirlIntensity * 0.35);
    gl_PointSize = clamp(size * (7.2 / max(1.8, -mvPos.z)), 1.35, 18.0);

    // Màu sắc trung thực: tách ngưỡng HDR để mặt Phương sắc nét tự nhiên dưới UnrealBloomPass
    vec3 mixedColor = mix(fromC, toC, eased);
    float glint = smoothstep(0.92, 1.0, sin(uTime * 2.4 + aRandom.w * 42.0) * 0.5 + 0.5);
    vSparkle = glint * mix(0.45, 0.18, uSharpness);

    // Chỉ một lượng nhỏ hạt sáng lấp lánh vượt ngưỡng Bloom, phần lớn giữ màu RGB chuẩn
    float hdrLift = mix(1.06, 0.86, uSharpness) + vSparkle * 0.42 + swirlIntensity * 0.25;
    vColor = mixedColor * hdrLift;
    vAlpha = uParticleFade * mix(0.92, 0.96, uSharpness);
    vSharpness = uSharpness;
  }
`;

const FRAGMENT_SHADER = /* glsl */ `
  varying vec3 vColor;
  varying float vAlpha;
  varying float vSparkle;
  varying float vSharpness;

  void main() {
    vec2 uv = gl_PointCoord * 2.0 - 1.0;

    // Hình tinh thể pixel-diamond sắc cạnh (tâm sáng mịn, bỏ hẳn chấm tròn mờ đục)
    float diamond = abs(uv.x) + abs(uv.y);
    float square = max(abs(uv.x), abs(uv.y));
    float shapeDist = mix(diamond, square, 0.32 + vSharpness * 0.24);

    if (shapeDist > 1.0) discard;

    float edge = 1.0 - smoothstep(0.56, 1.0, shapeDist);
    float core = 1.0 - smoothstep(0.0, 0.42, diamond);

    // Tâm tinh thể ánh trắng nhẹ
    vec3 col = mix(vColor, vec3(1.0, 0.98, 0.99), core * (0.14 + vSparkle * 0.45));
    float alpha = edge * vAlpha;

    gl_FragColor = vec4(col, alpha);
  }
`;

export interface PortraitParticleSystem {
  group: THREE.Group;
  points: THREE.Points<THREE.BufferGeometry, THREE.ShaderMaterial>;
  material: THREE.ShaderMaterial;
  backplate: THREE.Mesh<THREE.PlaneGeometry, THREE.MeshBasicMaterial>;
  updatePortraitData: (positions: Float32Array, colors: Float32Array, img: HTMLImageElement) => void;
  dispose: () => void;
}

export function createPortraitParticleSystem(buffers: ParticleBuffers, isMobile: boolean): PortraitParticleSystem {
  const group = new THREE.Group();

  const geometry = new THREE.BufferGeometry();
  // `position` dùng chung với aPosIntro để frustum culling/bounding hoạt động chuẩn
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
      uBaseSize: { value: isMobile ? 2.55 : 2.15 },
      uFromState: { value: 0 },
      uToState: { value: 0 },
      uMorph: { value: 1 },
      uScatter: { value: 0 },
      uSharpness: { value: 0 },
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

  // Lớp ảnh gốc siêu sắc nét phía sau hạt (mặc định ẩn; fade lên ~22% khi hội tụ chân dung, ~92% khi bật Ảnh Sắc Nét)
  const planeGeo = new THREE.PlaneGeometry(5.3, 5.3);
  const planeMat = new THREE.MeshBasicMaterial({
    transparent: true,
    opacity: 0,
    depthWrite: false,
    toneMapped: true,
  });
  const backplate = new THREE.Mesh(planeGeo, planeMat);
  backplate.position.set(0, 0.28, -0.14);
  backplate.visible = false;
  backplate.renderOrder = 1;
  group.add(backplate);

  let portraitTexture: THREE.Texture | null = null;

  const updatePortraitData = (positions: Float32Array, colors: Float32Array, img: HTMLImageElement) => {
    const posAttr = geometry.getAttribute('aPosPortrait') as THREE.BufferAttribute;
    const colAttr = geometry.getAttribute('aColorPortrait') as THREE.BufferAttribute;
    posAttr.array.set(positions);
    colAttr.array.set(colors);
    posAttr.needsUpdate = true;
    colAttr.needsUpdate = true;

    portraitTexture?.dispose();
    const tex = new THREE.Texture(img);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.minFilter = THREE.LinearMipmapLinearFilter;
    tex.magFilter = THREE.LinearFilter;
    tex.generateMipmaps = true;
    tex.needsUpdate = true;
    portraitTexture = tex;

    planeMat.map = tex;
    planeMat.needsUpdate = true;
    backplate.visible = true;
  };

  const dispose = () => {
    geometry.dispose();
    material.dispose();
    planeGeo.dispose();
    planeMat.dispose();
    portraitTexture?.dispose();
  };

  return { group, points, material, backplate, updatePortraitData, dispose };
}
