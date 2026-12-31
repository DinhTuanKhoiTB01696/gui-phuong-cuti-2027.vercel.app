import { forwardRef, useEffect, useImperativeHandle, useRef } from 'react';
import * as THREE from 'three';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import gsap from 'gsap';
import { createButterflySystem } from '../webgl/butterflies';
import { createFireworks3DSystem } from '../webgl/fireworks3D';
import { createPetalsAndHorizon } from '../webgl/petalsAndHorizon';

export type WebGLSceneStage = 'intro' | 'celebrate' | 'reading' | 'finale';

export interface WebGLStageHandle {
  burstFireworkAtClient: (clientX: number, clientY: number) => void;
  launchSalvo: (count?: number) => void;
  launchHeartSalvo: (count?: number) => void;
}

/** Mái vòm trời đêm nhung sâu (#120614 → #240b26) dịu mắt, tương phản sâu */
function createVelvetSkyDome() {
  const geo = new THREE.SphereGeometry(42, 24, 16);
  const mat = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    uniforms: {
      uTopColor: { value: new THREE.Color('#120614') },
      uBottomColor: { value: new THREE.Color('#240b26') },
    },
    vertexShader: /* glsl */ `
      varying vec3 vDir;
      void main() {
        vDir = normalize(position);
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform vec3 uTopColor;
      uniform vec3 uBottomColor;
      varying vec3 vDir;
      void main() {
        float h = smoothstep(-0.35, 0.55, vDir.y);
        vec3 col = mix(uBottomColor, uTopColor, h);
        gl_FragColor = vec4(col, 1.0);
      }
    `,
  });
  const mesh = new THREE.Mesh(geo, mat);
  return {
    mesh,
    mat,
    dispose: () => {
      geo.dispose();
      mat.dispose();
    },
  };
}

/** Nền sao sâu lấp lánh dịu */
function createStarfield(isMobile: boolean) {
  const count = isMobile ? 420 : 800;
  const pos = new Float32Array(count * 3);
  const col = new Float32Array(count * 3);

  for (let i = 0; i < count; i++) {
    const i3 = i * 3;
    const r = 15 + Math.random() * 18;
    const theta = Math.random() * Math.PI * 2;
    const phi = Math.acos(2 * Math.random() - 1);
    pos[i3] = r * Math.sin(phi) * Math.cos(theta);
    pos[i3 + 1] = r * Math.cos(phi) * 0.72 + 1.8;
    pos[i3 + 2] = -Math.abs(r * Math.sin(phi) * Math.sin(theta)) - 4.0;

    const tint = Math.random();
    const bright = 0.28 + Math.random() * 0.44;
    col[i3] = bright;
    col[i3 + 1] = bright * (tint < 0.5 ? 0.9 : 0.8);
    col[i3 + 2] = bright * (tint < 0.5 ? 0.82 : 0.94);
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
  const mat = new THREE.PointsMaterial({
    size: 0.052,
    vertexColors: true,
    transparent: true,
    opacity: 0.72,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
  const points = new THREE.Points(geo, mat);
  return {
    points,
    dispose: () => {
      geo.dispose();
      mat.dispose();
    },
  };
}

/**
 * Sân khấu WebGL 3D sạch, dịu mắt (KHÔNG còn đám mây hạt cháy trắng hay trái tim nhiễu):
 * - UnrealBloomPass nhẹ (strength: 0.25, radius: 0.35, threshold: 0.90)
 * - 16–20 chú bướm pastel bay lượn ở rìa màn hình
 * - Pháo bông 3D volumetric nhiều kiểu + 200 cánh hoa anh đào/hồng 3D + mặt hồ phản chiếu
 */
export const WebGLStage = forwardRef<WebGLStageHandle, { stage: WebGLSceneStage }>(function WebGLStage(
  { stage },
  ref,
) {
  const hostRef = useRef<HTMLDivElement>(null);

  const engineRef = useRef<{
    scene: THREE.Scene;
    camera: THREE.PerspectiveCamera;
    bloomPass: UnrealBloomPass;
    skyMat: THREE.ShaderMaterial;
    butterflies: ReturnType<typeof createButterflySystem>;
    fireworks: ReturnType<typeof createFireworks3DSystem>;
    bgColor: THREE.Color;
    waterGlow: number;
    raycaster: THREE.Raycaster;
    skyPlane: THREE.Plane;
  } | null>(null);

  useImperativeHandle(ref, () => ({
    burstFireworkAtClient(clientX: number, clientY: number) {
      const eng = engineRef.current;
      if (!eng) return;
      const ndc = new THREE.Vector2(
        (clientX / window.innerWidth) * 2 - 1,
        -(clientY / window.innerHeight) * 2 + 1,
      );
      eng.raycaster.setFromCamera(ndc, eng.camera);
      const hit = new THREE.Vector3();
      if (eng.raycaster.ray.intersectPlane(eng.skyPlane, hit)) {
        eng.fireworks.burstAt(
          THREE.MathUtils.clamp(hit.x, -6.2, 6.2),
          THREE.MathUtils.clamp(hit.y, -0.5, 4.0),
          hit.z,
        );
      }
    },
    launchSalvo(count = 5) {
      engineRef.current?.fireworks.launchSalvo(count);
    },
    launchHeartSalvo(count = 5) {
      engineRef.current?.fireworks.launchHeartSalvo(count);
    },
  }));

  useEffect(() => {
    const container = hostRef.current;
    if (!container) return;

    const isMobile = window.innerWidth < 768 || /iPhone|iPad|iPod|Android/i.test(navigator.userAgent);
    const butterflyCount = isMobile ? 16 : 20;

    const width = window.innerWidth;
    const height = window.innerHeight;
    const pixelRatio = Math.min(window.devicePixelRatio || 1, 2);

    const scene = new THREE.Scene();
    const bgColor = new THREE.Color('#120614');
    scene.background = bgColor;
    scene.fog = new THREE.FogExp2('#18081b', 0.025);

    const skyDome = createVelvetSkyDome();
    scene.add(skyDome.mesh);

    const camera = new THREE.PerspectiveCamera(46, width / height, 0.1, 60);
    camera.position.set(0, 0.25, isMobile ? 9.4 : 7.8);

    const renderer = new THREE.WebGLRenderer({
      antialias: !isMobile,
      alpha: false,
      powerPreference: 'high-performance',
    });
    renderer.setPixelRatio(pixelRatio);
    renderer.setSize(width, height);
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 0.98;
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.domElement.style.display = 'block';
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    container.appendChild(renderer.domElement);

    // Hạ dịu UnrealBloomPass: strength 0.25 (tối đa 0.30), radius 0.35, threshold 0.90 → hết cháy trắng
    const composer = new EffectComposer(renderer);
    composer.setPixelRatio(pixelRatio);
    composer.setSize(width, height);
    const renderPass = new RenderPass(scene, camera);
    const bloomPass = new UnrealBloomPass(new THREE.Vector2(width, height), 0.25, 0.35, 0.9);
    const outputPass = new OutputPass();
    composer.addPass(renderPass);
    composer.addPass(bloomPass);
    composer.addPass(outputPass);

    const starfield = createStarfield(isMobile);
    scene.add(starfield.points);

    const butterflies = createButterflySystem(butterflyCount);
    scene.add(butterflies.mesh);

    const fireworks = createFireworks3DSystem(isMobile);
    scene.add(fireworks.points);

    const petalsHorizon = createPetalsAndHorizon(isMobile);
    scene.add(petalsHorizon.group);

    const raycaster = new THREE.Raycaster();
    const skyPlane = new THREE.Plane(new THREE.Vector3(0, 0, 1), 2.4);

    engineRef.current = {
      scene,
      camera,
      bloomPass,
      skyMat: skyDome.mat,
      butterflies,
      fireworks,
      bgColor,
      waterGlow: 0.75,
      raycaster,
      skyPlane,
    };

    const onResize = () => {
      const w = window.innerWidth;
      const h = window.innerHeight;
      const pr = Math.min(window.devicePixelRatio || 1, 2);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setPixelRatio(pr);
      renderer.setSize(w, h);
      composer.setPixelRatio(pr);
      composer.setSize(w, h);
      bloomPass.resolution.set(w, h);
      fireworks.points.material.uniforms.uPixelRatio.value = pr;
    };
    window.addEventListener('resize', onResize);

    let rafId = 0;
    let lastTime = performance.now();
    let elapsed = 0;
    let paused = false;

    const onVisibility = () => {
      paused = document.hidden;
      if (!paused) lastTime = performance.now();
    };
    document.addEventListener('visibilitychange', onVisibility);

    const lookCenter = new THREE.Vector3(0, 0.25, 0);

    const animate = (now: number) => {
      rafId = requestAnimationFrame(animate);
      if (paused) return;

      const dt = Math.min(0.05, (now - lastTime) / 1000);
      lastTime = now;
      elapsed += dt;

      // Camera thở siêu nhẹ tạo chiều sâu điện ảnh
      camera.position.x = Math.sin(elapsed * 0.2) * 0.45;
      camera.position.y = 0.25 + Math.cos(elapsed * 0.16) * 0.18;
      camera.lookAt(lookCenter);

      butterflies.update(elapsed, dt);
      fireworks.update(elapsed, dt);
      petalsHorizon.update(elapsed, dt, engineRef.current?.waterGlow ?? 0.75);
      starfield.points.rotation.y = elapsed * 0.006;

      composer.render();
    };

    rafId = requestAnimationFrame(animate);

    return () => {
      cancelAnimationFrame(rafId);
      gsap.killTweensOf(bloomPass);
      gsap.killTweensOf(bgColor);
      gsap.killTweensOf(skyDome.mat.uniforms.uTopColor.value);
      gsap.killTweensOf(skyDome.mat.uniforms.uBottomColor.value);

      window.removeEventListener('resize', onResize);
      document.removeEventListener('visibilitychange', onVisibility);

      skyDome.dispose();
      starfield.dispose();
      butterflies.dispose();
      fireworks.dispose();
      petalsHorizon.dispose();

      bloomPass.dispose();
      composer.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
      engineRef.current = null;
    };
  }, []);

  useEffect(() => {
    const eng = engineRef.current;
    if (!eng) return;

    const setSkyTone = (topHex: string, bottomHex: string, bloomStrength: number, waterGlow: number) => {
      const topTarget = new THREE.Color(topHex);
      const botTarget = new THREE.Color(bottomHex);
      gsap.killTweensOf(eng.bgColor);
      gsap.killTweensOf(eng.skyMat.uniforms.uTopColor.value);
      gsap.killTweensOf(eng.skyMat.uniforms.uBottomColor.value);

      gsap.to(eng.bgColor, {
        r: topTarget.r,
        g: topTarget.g,
        b: topTarget.b,
        duration: 1.2,
        ease: 'power2.out',
        onUpdate: () => {
          if (eng.scene.fog instanceof THREE.FogExp2) eng.scene.fog.color.copy(eng.bgColor);
        },
      });
      gsap.to(eng.skyMat.uniforms.uTopColor.value, {
        r: topTarget.r,
        g: topTarget.g,
        b: topTarget.b,
        duration: 1.2,
        ease: 'power2.out',
      });
      gsap.to(eng.skyMat.uniforms.uBottomColor.value, {
        r: botTarget.r,
        g: botTarget.g,
        b: botTarget.b,
        duration: 1.2,
        ease: 'power2.out',
      });
      gsap.to(eng.bloomPass, { strength: Math.min(0.32, bloomStrength), duration: 1.0, ease: 'power2.out' });
      eng.waterGlow = waterGlow;
    };

    if (stage === 'intro') {
      eng.butterflies.setMode('intro');
      eng.fireworks.setDensity('calm');
      setSkyTone('#120614', '#240b26', 0.24, 0.72);
    } else if (stage === 'celebrate') {
      eng.butterflies.setMode('celebrate');
      eng.fireworks.setDensity('finale');
      eng.fireworks.launchSalvo(6);
      setSkyTone('#150719', '#2b0e2e', 0.3, 0.95);
    } else if (stage === 'reading') {
      eng.butterflies.setMode('reading');
      eng.fireworks.setDensity('reading');
      setSkyTone('#120614', '#220a24', 0.22, 0.55);
    } else if (stage === 'finale') {
      eng.butterflies.setMode('finale');
      eng.fireworks.setDensity('finale');
      eng.fireworks.launchSalvo(6);
      setSkyTone('#0e0512', '#200a23', 0.28, 0.9);
    }
  }, [stage]);

  return (
    <div
      ref={hostRef}
      className="fixed inset-0 z-0 h-[100dvh] w-full overflow-hidden"
      aria-hidden
    />
  );
});
