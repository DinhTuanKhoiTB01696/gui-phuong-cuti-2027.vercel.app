import { forwardRef, useEffect, useImperativeHandle, useRef } from 'react';
import * as THREE from 'three';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import gsap from 'gsap';
import { createButterflySystem } from '../webgl/butterflies';
import { createFireworks3DSystem } from '../webgl/fireworks3D';
import { createInitialParticleBuffers, loadPortraitParticles } from '../webgl/particleData';
import { createPetalsAndHorizon } from '../webgl/petalsAndHorizon';
import { createPortraitParticleSystem } from '../webgl/portraitParticles';

export type WebGLSceneStage = 'intro' | 'igniting' | 'reading' | 'finale';
export type PortraitBlendMode = 'particles' | 'photo';

export interface WebGLStageHandle {
  burstFireworkAtClient: (clientX: number, clientY: number) => void;
  launchSalvo: (count?: number) => void;
  launchHeartSalvo: (count?: number) => void;
}

interface WebGLStageProps {
  stage: WebGLSceneStage;
  portraitMode: PortraitBlendMode;
  replayNonce: number;
  onPortraitLoaded?: (loaded: boolean) => void;
}

const MAX_ORBIT_YAW = THREE.MathUtils.degToRad(25);
const MAX_ORBIT_PITCH = THREE.MathUtils.degToRad(14);

/** Mái vòm trời đêm nhung sâu (#120614 → #240b26) trong WebGL (chuyển màu mượt theo màn) */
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

/** Nền sao sâu trong cùng không gian Three.js */
function createStarfield(isMobile: boolean) {
  const count = isMobile ? 550 : 1000;
  const pos = new Float32Array(count * 3);
  const col = new Float32Array(count * 3);

  for (let i = 0; i < count; i++) {
    const i3 = i * 3;
    const r = 14 + Math.random() * 18;
    const theta = Math.random() * Math.PI * 2;
    const phi = Math.acos(2 * Math.random() - 1);
    pos[i3] = r * Math.sin(phi) * Math.cos(theta);
    pos[i3 + 1] = r * Math.cos(phi) * 0.72 + 1.5;
    pos[i3 + 2] = -Math.abs(r * Math.sin(phi) * Math.sin(theta)) - 3.5;

    const tint = Math.random();
    const bright = 0.35 + Math.random() * 0.55;
    col[i3] = bright;
    col[i3 + 1] = bright * (tint < 0.5 ? 0.92 : 0.82);
    col[i3 + 2] = bright * (tint < 0.5 ? 0.84 : 0.96);
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
  const mat = new THREE.PointsMaterial({
    size: 0.06,
    vertexColors: true,
    transparent: true,
    opacity: 0.78,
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

export const WebGLStage = forwardRef<WebGLStageHandle, WebGLStageProps>(function WebGLStage(
  { stage, portraitMode, replayNonce, onPortraitLoaded },
  ref,
) {
  const hostRef = useRef<HTMLDivElement>(null);

  // Giữ tham chiếu hệ thống WebGL sống qua các lần đổi props mà không dựng lại Renderer
  const engineRef = useRef<{
    scene: THREE.Scene;
    camera: THREE.PerspectiveCamera;
    bloomPass: UnrealBloomPass;
    skyMat: THREE.ShaderMaterial;
    particles: ReturnType<typeof createPortraitParticleSystem>;
    butterflies: ReturnType<typeof createButterflySystem>;
    fireworks: ReturnType<typeof createFireworks3DSystem>;
    currentStateIdx: number;
    portraitReady: boolean;
    stage: WebGLSceneStage;
    portraitMode: PortraitBlendMode;
    targetYaw: number;
    targetPitch: number;
    baseCamZ: number;
    bgColor: THREE.Color;
    waterGlow: number;
    raycaster: THREE.Raycaster;
    skyPlane: THREE.Plane;
    portraitPlane: THREE.Plane;
    butterflyTimer: number | null;
    morphTo: (nextStateIdx: number, duration: number, scatterPeak?: number) => void;
    applyPortraitBlend: (mode: PortraitBlendMode, immediate?: boolean) => void;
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
          THREE.MathUtils.clamp(hit.x, -6.5, 6.5),
          THREE.MathUtils.clamp(hit.y, -1.2, 4.2),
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

  // ───────── KHỞI TẠO THREE.JS + EFFECTCOMPOSER + 4 HỆ THỐNG GLSL (CHỈ 1 LẦN) ─────────
  useEffect(() => {
    const container = hostRef.current;
    if (!container) return;

    const isMobile = window.innerWidth < 768 || /iPhone|iPad|iPod|Android/i.test(navigator.userAgent);
    const particleCount = isMobile ? 42000 : 90000;
    const butterflyCount = isMobile ? 36 : 48;
    const reducedMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;

    const width = window.innerWidth;
    const height = window.innerHeight;
    const pixelRatio = Math.min(window.devicePixelRatio || 1, 2);

    const scene = new THREE.Scene();
    const bgColor = new THREE.Color('#120614');
    scene.background = bgColor;
    scene.fog = new THREE.FogExp2('#18081b', 0.028);

    const skyDome = createVelvetSkyDome();
    scene.add(skyDome.mesh);

    const camera = new THREE.PerspectiveCamera(46, width / height, 0.1, 60);
    const baseCamZ = isMobile ? 9.6 : 7.8;
    camera.position.set(0, 0.25, baseCamZ);

    const renderer = new THREE.WebGLRenderer({
      antialias: !isMobile,
      alpha: false,
      powerPreference: 'high-performance',
    });
    renderer.setPixelRatio(pixelRatio);
    renderer.setSize(width, height);
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.04;
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.domElement.style.display = 'block';
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    container.appendChild(renderer.domElement);

    // Post-processing: RenderPass → UnrealBloomPass → OutputPass
    const composer = new EffectComposer(renderer);
    composer.setPixelRatio(pixelRatio);
    composer.setSize(width, height);
    const renderPass = new RenderPass(scene, camera);
    const bloomPass = new UnrealBloomPass(
      new THREE.Vector2(width, height),
      0.54, // strength tinh tế
      0.42, // radius mềm
      0.85, // threshold cao để pháo bông & bướm phát sáng rực, chân dung & cánh hoa cẩm tú cầu vẫn sắc nét không cháy trắng
    );
    const outputPass = new OutputPass();
    composer.addPass(renderPass);
    composer.addPass(bloomPass);
    composer.addPass(outputPass);

    // 4 hệ thống đồ họa GLSL + nền sao
    const starfield = createStarfield(isMobile);
    scene.add(starfield.points);

    const buffers = createInitialParticleBuffers(particleCount);
    const particles = createPortraitParticleSystem(buffers, isMobile);
    scene.add(particles.group);

    const butterflies = createButterflySystem(butterflyCount);
    scene.add(butterflies.mesh);

    const fireworks = createFireworks3DSystem(isMobile);
    scene.add(fireworks.points);

    const petalsHorizon = createPetalsAndHorizon(isMobile);
    scene.add(petalsHorizon.group);

    const raycaster = new THREE.Raycaster();
    const skyPlane = new THREE.Plane(new THREE.Vector3(0, 0, 1), 2.2); // z = -2.2
    const portraitPlane = new THREE.Plane(new THREE.Vector3(0, 0, 1), 0); // z = 0

    const stateObj = {
      scene,
      camera,
      bloomPass,
      skyMat: skyDome.mat,
      particles,
      butterflies,
      fireworks,
      currentStateIdx: 0,
      portraitReady: false,
      stage,
      portraitMode,
      targetYaw: 0,
      targetPitch: 0,
      baseCamZ,
      bgColor,
      waterGlow: 0.9,
      raycaster,
      skyPlane,
      portraitPlane,
      butterflyTimer: null as number | null,
      morphTo(nextStateIdx: number, duration: number, scatterPeak = 0.25) {
        const u = particles.material.uniforms;
        gsap.killTweensOf(u.uMorph);
        gsap.killTweensOf(u.uScatter);
        gsap.killTweensOf(u.uSharpness);

        u.uFromState.value = stateObj.currentStateIdx;
        u.uToState.value = nextStateIdx;
        u.uMorph.value = 0;
        stateObj.currentStateIdx = nextStateIdx;

        gsap.to(u.uMorph, {
          value: 1,
          duration: reducedMotion ? 0.45 : duration,
          ease: 'power2.inOut',
        });

        if (!reducedMotion && scatterPeak > 0) {
          gsap.fromTo(
            u.uScatter,
            { value: 0 },
            {
              value: scatterPeak,
              duration: duration * 0.42,
              ease: 'power2.out',
              yoyo: true,
              repeat: 1,
            },
          );
        }

        const isPortrait = nextStateIdx === 2;
        gsap.to(u.uSharpness, {
          value: isPortrait ? 1 : 0,
          duration: isPortrait ? duration * 0.7 : 0.7,
          delay: isPortrait ? duration * 0.35 : 0,
          ease: 'power2.out',
        });
      },
      applyPortraitBlend(mode: PortraitBlendMode, immediate = false) {
        const inFinale = stateObj.stage === 'finale';
        const showPhoto = inFinale && stateObj.portraitReady;
        const targetPlaneOpacity = !showPhoto ? 0 : mode === 'photo' ? 0.92 : 0.22;
        const targetParticleFade = !inFinale ? 1 : mode === 'photo' && stateObj.portraitReady ? 0.42 : 1;

        gsap.killTweensOf(particles.backplate.material);
        gsap.killTweensOf(particles.material.uniforms.uParticleFade);

        if (immediate) {
          particles.backplate.material.opacity = targetPlaneOpacity;
          particles.material.uniforms.uParticleFade.value = targetParticleFade;
          return;
        }
        gsap.to(particles.backplate.material, {
          opacity: targetPlaneOpacity,
          duration: 0.9,
          ease: 'power2.inOut',
        });
        gsap.to(particles.material.uniforms.uParticleFade, {
          value: targetParticleFade,
          duration: 0.9,
          ease: 'power2.inOut',
        });
      },
    };
    engineRef.current = stateObj;

    // Tải ảnh chân dung 800×800 nền trong suốt bất đồng bộ
    let disposed = false;
    void loadPortraitParticles('/art/phuong-particle-portrait.png', particleCount).then((res) => {
      if (disposed) return;
      if (res && res.loaded && res.image) {
        particles.updatePortraitData(res.positions, res.colors, res.image);
        stateObj.portraitReady = true;
        onPortraitLoaded?.(true);
        if (stateObj.stage === 'finale') {
          stateObj.applyPortraitBlend(stateObj.portraitMode, false);
        }
      } else {
        stateObj.portraitReady = false;
        onPortraitLoaded?.(false);
      }
    });

    // ───────── TƯƠNG TÁC CHUỘT / NGÓN TAY & KÉO XOAY ±25° ─────────
    const pointerNdc = new THREE.Vector2();
    const pointerWorld = new THREE.Vector3(99, 99, 0);
    const prevPointerWorld = new THREE.Vector3(0, 0, 0);
    const pointerVel = new THREE.Vector3(0, 0, 0);
    let pointerActive = false;
    let pointerStrength = 0;
    let dragging = false;
    let lastDragX = 0;
    let lastDragY = 0;

    const updatePointerHit = (clientX: number, clientY: number) => {
      pointerNdc.set((clientX / window.innerWidth) * 2 - 1, -(clientY / window.innerHeight) * 2 + 1);
      raycaster.setFromCamera(pointerNdc, camera);
      const hit = new THREE.Vector3();
      if (raycaster.ray.intersectPlane(portraitPlane, hit)) {
        pointerVel.subVectors(hit, prevPointerWorld).multiplyScalar(0.35).clampLength(0, 0.9);
        prevPointerWorld.copy(hit);
        pointerWorld.copy(hit);
      }
    };

    const onPointerDown = (e: PointerEvent) => {
      const target = e.target as HTMLElement | null;
      if (target?.closest('[data-no-sky], button, a, input, textarea, label, select')) return;
      pointerActive = true;
      updatePointerHit(e.clientX, e.clientY);
      pointerVel.set(0, 0, 0);
      if (stateObj.stage === 'finale') {
        dragging = true;
        lastDragX = e.clientX;
        lastDragY = e.clientY;
      }
    };

    const onPointerMove = (e: PointerEvent) => {
      if (stateObj.stage === 'reading') {
        pointerActive = false;
        return;
      }
      if (e.pointerType === 'mouse' || pointerActive) {
        pointerActive = true;
        updatePointerHit(e.clientX, e.clientY);
      }
      if (dragging && stateObj.stage === 'finale') {
        const dx = e.clientX - lastDragX;
        const dy = e.clientY - lastDragY;
        lastDragX = e.clientX;
        lastDragY = e.clientY;
        stateObj.targetYaw = THREE.MathUtils.clamp(stateObj.targetYaw - dx * 0.0042, -MAX_ORBIT_YAW, MAX_ORBIT_YAW);
        stateObj.targetPitch = THREE.MathUtils.clamp(
          stateObj.targetPitch + dy * 0.003,
          -MAX_ORBIT_PITCH,
          MAX_ORBIT_PITCH,
        );
      } else if (e.pointerType === 'mouse' && stateObj.stage === 'finale') {
        // Parallax cực nhẹ theo vị trí chuột
        const nx = (e.clientX / window.innerWidth - 0.5) * 2;
        const ny = (e.clientY / window.innerHeight - 0.5) * 2;
        stateObj.targetYaw = THREE.MathUtils.clamp(nx * THREE.MathUtils.degToRad(11), -MAX_ORBIT_YAW, MAX_ORBIT_YAW);
        stateObj.targetPitch = THREE.MathUtils.clamp(
          -ny * THREE.MathUtils.degToRad(6),
          -MAX_ORBIT_PITCH,
          MAX_ORBIT_PITCH,
        );
      }
    };

    const onPointerUp = () => {
      dragging = false;
      if (isMobile) pointerActive = false;
    };

    const onPointerLeave = () => {
      dragging = false;
      pointerActive = false;
    };

    window.addEventListener('pointerdown', onPointerDown, { passive: true });
    window.addEventListener('pointermove', onPointerMove, { passive: true });
    window.addEventListener('pointerup', onPointerUp, { passive: true });
    window.addEventListener('pointercancel', onPointerUp, { passive: true });
    document.addEventListener('pointerleave', onPointerLeave, { passive: true });

    // Resize mượt + cập nhật pixelRatio chuẩn
    const onResize = () => {
      const w = window.innerWidth;
      const h = window.innerHeight;
      const pr = Math.min(window.devicePixelRatio || 1, 2);
      const mobileNow = w < 768;
      stateObj.baseCamZ = mobileNow ? 9.6 : 7.8;

      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setPixelRatio(pr);
      renderer.setSize(w, h);
      composer.setPixelRatio(pr);
      composer.setSize(w, h);
      bloomPass.resolution.set(w, h);

      particles.material.uniforms.uPixelRatio.value = pr;
      fireworks.points.material.uniforms.uPixelRatio.value = pr;
    };
    window.addEventListener('resize', onResize);

    // ───────── VÒNG LẶP 60FPS TỐI ƯU ─────────
    let rafId = 0;
    let lastTime = performance.now();
    let elapsed = 0;
    let curYaw = 0;
    let curPitch = 0;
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

      // Damping lực đẩy chuột/ngón tay
      const desiredStrength = pointerActive && stateObj.stage !== 'reading' ? 1 : 0;
      pointerStrength += (desiredStrength - pointerStrength) * Math.min(1, dt * 6.5);
      pointerVel.multiplyScalar(Math.pow(0.86, dt * 60));

      const pu = particles.material.uniforms;
      pu.uTime.value = elapsed;
      pu.uPointer.value.copy(pointerWorld);
      pu.uPointerVel.value.copy(pointerVel);
      pu.uPointerStrength.value = pointerStrength;

      // Xoay nhẹ trái tim ở màn đọc thư; giữ chân dung chính diện cân đối ở Finale
      if (stateObj.stage === 'reading') {
        particles.group.rotation.y = Math.sin(elapsed * 0.35) * 0.42;
      } else {
        particles.group.rotation.y += (0 - particles.group.rotation.y) * Math.min(1, dt * 3.5);
      }

      // Nội suy góc nhìn camera (±25° ở Finale, thở siêu nhẹ ở Intro/Reading)
      const desiredYaw =
        stateObj.stage === 'finale'
          ? stateObj.targetYaw
          : Math.sin(elapsed * 0.22) * THREE.MathUtils.degToRad(5);
      const desiredPitch =
        stateObj.stage === 'finale'
          ? stateObj.targetPitch
          : Math.cos(elapsed * 0.18) * THREE.MathUtils.degToRad(2.5);

      curYaw += (desiredYaw - curYaw) * Math.min(1, dt * 4.2);
      curPitch += (desiredPitch - curPitch) * Math.min(1, dt * 4.2);

      const camRadius =
        stateObj.stage === 'reading'
          ? stateObj.baseCamZ + 1.25
          : stateObj.stage === 'finale'
            ? stateObj.baseCamZ - 0.15
            : stateObj.baseCamZ;

      camera.position.x = Math.sin(curYaw) * Math.cos(curPitch) * camRadius;
      camera.position.y = 0.28 + Math.sin(curPitch) * camRadius;
      camera.position.z = Math.cos(curYaw) * Math.cos(curPitch) * camRadius;
      camera.lookAt(lookCenter);

      // Cập nhật 3 hệ thống 3D còn lại
      butterflies.update(elapsed, dt);
      fireworks.update(elapsed, dt);
      petalsHorizon.update(elapsed, dt, stateObj.waterGlow);
      starfield.points.rotation.y = elapsed * 0.008;

      composer.render();
    };

    rafId = requestAnimationFrame(animate);

    return () => {
      disposed = true;
      cancelAnimationFrame(rafId);
      if (stateObj.butterflyTimer !== null) window.clearTimeout(stateObj.butterflyTimer);

      gsap.killTweensOf(particles.material.uniforms.uMorph);
      gsap.killTweensOf(particles.material.uniforms.uScatter);
      gsap.killTweensOf(particles.material.uniforms.uSharpness);
      gsap.killTweensOf(particles.material.uniforms.uParticleFade);
      gsap.killTweensOf(particles.backplate.material);
      gsap.killTweensOf(bloomPass);
      gsap.killTweensOf(bgColor);
      gsap.killTweensOf(skyDome.mat.uniforms.uTopColor.value);
      gsap.killTweensOf(skyDome.mat.uniforms.uBottomColor.value);

      window.removeEventListener('resize', onResize);
      window.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', onPointerUp);
      window.removeEventListener('pointercancel', onPointerUp);
      document.removeEventListener('pointerleave', onPointerLeave);
      document.removeEventListener('visibilitychange', onVisibility);

      skyDome.dispose();
      starfield.dispose();
      particles.dispose();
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

  // ───────── CHUYỂN CẢNH 3D THEO STAGE (GSAP + BƯỚM + PHÁO BÔNG) ─────────
  useEffect(() => {
    const eng = engineRef.current;
    if (!eng) return;
    eng.stage = stage;
    if (eng.butterflyTimer !== null) {
      window.clearTimeout(eng.butterflyTimer);
      eng.butterflyTimer = null;
    }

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
        duration: 1.4,
        ease: 'power2.out',
        onUpdate: () => {
          if (eng.scene.fog instanceof THREE.FogExp2) eng.scene.fog.color.copy(eng.bgColor);
        },
      });
      gsap.to(eng.skyMat.uniforms.uTopColor.value, {
        r: topTarget.r,
        g: topTarget.g,
        b: topTarget.b,
        duration: 1.4,
        ease: 'power2.out',
      });
      gsap.to(eng.skyMat.uniforms.uBottomColor.value, {
        r: botTarget.r,
        g: botTarget.g,
        b: botTarget.b,
        duration: 1.4,
        ease: 'power2.out',
      });
      gsap.to(eng.bloomPass, { strength: bloomStrength, duration: 1.2, ease: 'power2.out' });
      eng.waterGlow = waterGlow;
    };

    if (stage === 'intro') {
      eng.butterflies.setMode('introIdle');
      eng.fireworks.setDensity('calm');
      setSkyTone('#120614', '#240b26', 0.54, 0.85);
      eng.applyPortraitBlend(eng.portraitMode);
      if (eng.currentStateIdx !== 0) eng.morphTo(0, 1.8, 0.25);
    } else if (stage === 'igniting') {
      // Màn thắp sáng 2027 (3.5 giây): bướm bay xoáy tụ trung tâm + pháo bông 3D nổ tung + hạt xếp chữ 2027
      eng.butterflies.setMode('introSwirl');
      eng.fireworks.setDensity('finale');
      eng.fireworks.launchSalvo(6);
      setSkyTone('#140718', '#290d2c', 0.7, 1.25);
      eng.applyPortraitBlend(eng.portraitMode);
      eng.morphTo(0, 2.2, 0.52);
    } else if (stage === 'reading') {
      // Nền Trái Tim 3D phồng thể tích + bướm bay dịu ở rìa xa
      eng.butterflies.setMode('reading');
      eng.fireworks.setDensity('reading');
      setSkyTone('#120614', '#240b26', 0.44, 0.65);
      eng.targetYaw = 0;
      eng.targetPitch = 0;
      eng.applyPortraitBlend(eng.portraitMode);
      eng.morphTo(1, 2.1, 0.34);
    } else if (stage === 'finale') {
      // Grand Finale: Trời tối sâu tăng tương phản → bướm hội tụ → 90.000 hạt xoáy thành chân dung 3D
      eng.butterflies.setMode('finaleConverge');
      eng.fireworks.setDensity('finale');
      eng.fireworks.launchSalvo(7);
      setSkyTone('#08030b', '#140618', 0.56, 1.15);
      eng.targetYaw = 0;
      eng.targetPitch = 0;
      eng.applyPortraitBlend('particles', true);
      eng.particles.backplate.material.opacity = 0;
      eng.morphTo(2, 2.85, 0.55);

      eng.butterflyTimer = window.setTimeout(() => {
        eng.butterflies.setMode('finaleOrbit');
        eng.applyPortraitBlend(eng.portraitMode, false);
      }, 2150);
    }
  }, [stage]);

  // ───────── CHUYỂN TỶ LỆ "HẠT PIXEL 3D" ↔ "ẢNH GỐC SẮC NÉT" ─────────
  useEffect(() => {
    const eng = engineRef.current;
    if (!eng) return;
    eng.portraitMode = portraitMode;
    if (eng.stage === 'finale') {
      eng.applyPortraitBlend(portraitMode, false);
    }
  }, [portraitMode]);

  // ───────── PHÁT LẠI MÀN HỘI TỤ CHÂN DUNG ─────────
  useEffect(() => {
    if (replayNonce === 0) return;
    const eng = engineRef.current;
    if (!eng || eng.stage !== 'finale') return;
    if (eng.butterflyTimer !== null) window.clearTimeout(eng.butterflyTimer);

    eng.butterflies.setMode('finaleConverge');
    eng.fireworks.launchSalvo(5);
    eng.particles.backplate.material.opacity = 0;
    eng.particles.material.uniforms.uParticleFade.value = 1;
    // Bắt đầu xoáy từ hình Trái Tim 3D rồi tụ lại thành chân dung Phương
    eng.currentStateIdx = 1;
    eng.morphTo(2, 2.8, 0.62);

    eng.butterflyTimer = window.setTimeout(() => {
      eng.butterflies.setMode('finaleOrbit');
      eng.applyPortraitBlend(eng.portraitMode, false);
    }, 2200);
  }, [replayNonce]);

  return (
    <div
      ref={hostRef}
      className="fixed inset-0 z-0 h-[100dvh] w-full overflow-hidden touch-none"
      aria-hidden
    />
  );
});
