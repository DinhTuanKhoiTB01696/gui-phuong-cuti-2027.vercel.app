import { forwardRef, useEffect, useImperativeHandle, useRef } from 'react';
import * as THREE from 'three';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import gsap from 'gsap';
import { createButterflySystem } from '../webgl/butterflies';
import { createFireworks3DSystem } from '../webgl/fireworks3D';
import { createInitialParticleBuffers, loadPortraitImage } from '../webgl/particleData';
import { createPetalsAndHorizon } from '../webgl/petalsAndHorizon';
import { createPortraitParticleSystem } from '../webgl/portraitParticles';

export type WebGLSceneStage = 'intro' | 'igniting' | 'sky2027' | 'reading' | 'finale';

export interface WebGLStageHandle {
  burstFireworkAtClient: (clientX: number, clientY: number) => void;
  launchSalvo: (count?: number) => void;
  launchHeartSalvo: (count?: number) => void;
}

interface WebGLStageProps {
  stage: WebGLSceneStage;
  replayNonce: number;
}

const MAX_ORBIT_YAW = THREE.MathUtils.degToRad(25);
const MAX_ORBIT_PITCH = THREE.MathUtils.degToRad(14);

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
    const bright = 0.32 + Math.random() * 0.45;
    col[i3] = bright;
    col[i3 + 1] = bright * (tint < 0.5 ? 0.92 : 0.82);
    col[i3 + 2] = bright * (tint < 0.5 ? 0.84 : 0.96);
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
  const mat = new THREE.PointsMaterial({
    size: 0.056,
    vertexColors: true,
    transparent: true,
    opacity: 0.76,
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
  { stage, replayNonce },
  ref,
) {
  const hostRef = useRef<HTMLDivElement>(null);

  const engineRef = useRef<{
    scene: THREE.Scene;
    camera: THREE.PerspectiveCamera;
    bloomPass: UnrealBloomPass;
    particles: ReturnType<typeof createPortraitParticleSystem>;
    butterflies: ReturnType<typeof createButterflySystem>;
    fireworks: ReturnType<typeof createFireworks3DSystem>;
    currentStateIdx: number;
    portraitReady: boolean;
    stage: WebGLSceneStage;
    targetYaw: number;
    targetPitch: number;
    baseCamZ: number;
    bgColor: THREE.Color;
    waterGlow: number;
    raycaster: THREE.Raycaster;
    skyPlane: THREE.Plane;
    portraitPlane: THREE.Plane;
    finaleTimer: number | null;
    morphTo: (nextStateIdx: number, duration: number, scatterPeak?: number) => void;
    runFinaleSequence: () => void;
    hidePortrait: (immediate?: boolean) => void;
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
        let bx = THREE.MathUtils.clamp(hit.x, -6.5, 6.5);
        let by = THREE.MathUtils.clamp(hit.y, -1.0, 4.3);
        // Ở màn Finale, nếu chạm đúng giữa khuôn mặt Phương thì dịch nhẹ sang rìa để không che ảnh
        if (eng.stage === 'finale' && Math.abs(bx) < 1.9 && by > -1.2 && by < 2.2) {
          bx = bx >= 0 ? 2.85 : -2.85;
          by = Math.max(by, 1.4);
        }
        eng.fireworks.burstAt(bx, by, hit.z);
      }
    },
    launchSalvo(count = 5) {
      engineRef.current?.fireworks.launchSalvo(count);
    },
    launchHeartSalvo(count = 4) {
      engineRef.current?.fireworks.launchHeartSalvo(count);
    },
  }));

  useEffect(() => {
    const container = hostRef.current;
    if (!container) return;

    const isMobile = window.innerWidth < 768 || /iPhone|iPad|iPod|Android/i.test(navigator.userAgent);
    const particleCount = isMobile ? 42000 : 88000;
    const butterflyCount = isMobile ? 40 : 48;
    const reducedMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;

    const width = window.innerWidth;
    const height = window.innerHeight;
    const pixelRatio = Math.min(window.devicePixelRatio || 1, 2);

    const scene = new THREE.Scene();
    const bgColor = new THREE.Color('#0d0611');
    scene.background = bgColor;
    scene.fog = new THREE.FogExp2('#0d0611', 0.032);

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
    renderer.toneMappingExposure = 0.94;
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.domElement.style.display = 'block';
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    container.appendChild(renderer.domElement);

    // UnrealBloomPass lung linh cho bướm ánh kim (0.95–1.18) & pháo bông đa sắc HDR (1.65–1.95), KHÔNG cháy trắng
    const composer = new EffectComposer(renderer);
    composer.setPixelRatio(pixelRatio);
    composer.setSize(width, height);
    const renderPass = new RenderPass(scene, camera);
    const bloomPass = new UnrealBloomPass(new THREE.Vector2(width, height), 0.52, 0.38, 0.78);
    const outputPass = new OutputPass();
    composer.addPass(renderPass);
    composer.addPass(bloomPass);
    composer.addPass(outputPass);

    const starfield = createStarfield(isMobile);
    scene.add(starfield.points);

    // Trạng thái hạt: 0 = 2026 | 1 = 2027 | 2 = Trái Tim 3D Taubin | 3 = Vầng hào quang sao ngoài Finale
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
    const skyPlane = new THREE.Plane(new THREE.Vector3(0, 0, 1), 2.2);
    const portraitPlane = new THREE.Plane(new THREE.Vector3(0, 0, 1), 0);

    const stateObj = {
      scene,
      camera,
      bloomPass,
      particles,
      butterflies,
      fireworks,
      currentStateIdx: 0,
      portraitReady: false,
      stage,
      targetYaw: 0,
      targetPitch: 0,
      baseCamZ,
      bgColor,
      waterGlow: 0.85,
      raycaster,
      skyPlane,
      portraitPlane,
      finaleTimer: null as number | null,
      morphTo(nextStateIdx: number, duration: number, scatterPeak = 0.25) {
        const u = particles.material.uniforms;
        gsap.killTweensOf(u.uMorph);
        gsap.killTweensOf(u.uScatter);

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
      },
      hidePortrait(immediate = false) {
        gsap.killTweensOf(particles.portraitMesh.material);
        gsap.killTweensOf(particles.portraitMesh.scale);
        gsap.killTweensOf(particles.auraMesh.material.uniforms.uOpacity);
        gsap.killTweensOf(particles.material.uniforms.uParticleFade);

        if (immediate) {
          particles.portraitMesh.material.opacity = 0;
          particles.portraitMesh.scale.setScalar(0.88);
          particles.auraMesh.material.uniforms.uOpacity.value = 0;
          particles.material.uniforms.uParticleFade.value = 1;
          return;
        }
        gsap.to(particles.portraitMesh.material, { opacity: 0, duration: 0.45, ease: 'power2.out' });
        gsap.to(particles.auraMesh.material.uniforms.uOpacity, { value: 0, duration: 0.45, ease: 'power2.out' });
        gsap.to(particles.material.uniforms.uParticleFade, { value: 1, duration: 0.6, ease: 'power2.out' });
      },
      /**
       * Kịch bản Grand Finale 2 giai đoạn điện ảnh:
       * - Giai đoạn 1 (1.8s đầu): Đàn bướm 3D & dải hạt bụi sao hồng-vàng xoáy tụ về trung tâm + pháo bông đa sắc rực rỡ
       * - Giai đoạn 2 (sau 1.8s): Hạt bụi sao tản nhẹ ra vầng hào quang viền ngoài (state 3), đàn bướm bay tự do quanh rìa,
       *   ĐỒNG THỜI fade-in 100% ảnh gốc sắc nét của Phương nổi khối trong không gian 3D (0 hạt đè lên mặt/hoa!)
       */
      runFinaleSequence() {
        if (stateObj.finaleTimer !== null) {
          window.clearTimeout(stateObj.finaleTimer);
          stateObj.finaleTimer = null;
        }
        stateObj.hidePortrait(true);
        stateObj.targetYaw = 0;
        stateObj.targetPitch = 0;

        // Giai đoạn 1 (0s → 1.8s): tụ xoáy về trung tâm (state 2) + pháo bông ăn mừng
        stateObj.butterflies.setMode('finaleConverge');
        stateObj.fireworks.setDensity('finale');
        stateObj.fireworks.launchSalvo(6);
        stateObj.morphTo(2, 1.75, 0.52);

        // Giai đoạn 2 (sau 1.8s): tản hạt ra vầng hào quang ngoài (state 3) + ảnh gốc Phương sắc nét 100%
        stateObj.finaleTimer = window.setTimeout(() => {
          stateObj.butterflies.setMode('finaleFree');
          stateObj.morphTo(3, 1.85, 0.34);

          gsap.to(particles.material.uniforms.uParticleFade, {
            value: 0.86,
            duration: 1.2,
            ease: 'power2.out',
          });
          gsap.to(particles.auraMesh.material.uniforms.uOpacity, {
            value: 1,
            duration: 1.35,
            ease: 'power2.out',
          });
          gsap.fromTo(
            particles.portraitMesh.scale,
            { x: 0.88, y: 0.88, z: 0.88 },
            { x: 1, y: 1, z: 1, duration: 1.4, ease: 'power3.out' },
          );
          gsap.to(particles.portraitMesh.material, {
            opacity: 1,
            duration: 1.35,
            ease: 'power2.out',
          });
        }, 1800);
      },
    };
    engineRef.current = stateObj;

    // Tải ảnh gốc sắc nét /art/phuong-particle-portrait.png
    let disposed = false;
    void loadPortraitImage('/art/phuong-particle-portrait.png').then((img) => {
      if (disposed || !img) return;
      particles.setPortraitTexture(img);
      stateObj.portraitReady = true;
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

    let rafId = 0;
    let lastTime = performance.now();
    let elapsed = 0;
    let curYaw = 0;
    let curPitch = 0;
    let curHeartScale = 1;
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

      const desiredStrength = pointerActive && stateObj.stage !== 'reading' ? 1 : 0;
      pointerStrength += (desiredStrength - pointerStrength) * Math.min(1, dt * 6.5);
      pointerVel.multiplyScalar(Math.pow(0.86, dt * 60));

      const pu = particles.material.uniforms;
      pu.uTime.value = elapsed;
      pu.uPointer.value.copy(pointerWorld);
      pu.uPointerVel.value.copy(pointerVel);
      pu.uPointerStrength.value = pointerStrength;

      // Nhịp tim đập êm (lub-dub) + xoay 3D chậm khi hiển thị Trái Tim 3D Taubin (reading)
      if (stateObj.stage === 'reading') {
        particles.group.rotation.y += dt * 0.34;
        if (!reducedMotion) {
          const beatPhase = (elapsed % 1.28) / 1.28;
          const lub = Math.exp(-Math.pow((beatPhase - 0.12) / 0.055, 2)) * 0.052;
          const dub = Math.exp(-Math.pow((beatPhase - 0.27) / 0.072, 2)) * 0.032;
          const desiredScale = 1 + lub + dub;
          curHeartScale += (desiredScale - curHeartScale) * Math.min(1, dt * 14);
          particles.group.scale.setScalar(curHeartScale);
        }
      } else {
        // Đưa góc xoay về 0 theo đường ngắn nhất [-PI, PI] và trả scale về 1 êm mượt
        let ry = particles.group.rotation.y % (Math.PI * 2);
        if (ry > Math.PI) ry -= Math.PI * 2;
        if (ry < -Math.PI) ry += Math.PI * 2;
        particles.group.rotation.y = ry + (0 - ry) * Math.min(1, dt * 3.8);
        curHeartScale += (1 - curHeartScale) * Math.min(1, dt * 6.0);
        particles.group.scale.setScalar(curHeartScale);
      }

      // Nổi bồng bềnh cực nhẹ trên bức ảnh 3D ở Finale
      if (stateObj.stage === 'finale') {
        const floatY = 0.34 + Math.sin(elapsed * 1.1) * 0.04;
        particles.portraitMesh.position.y = floatY;
        particles.auraMesh.position.y = floatY;
      }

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
          ? stateObj.baseCamZ + 1.15
          : stateObj.stage === 'finale'
            ? stateObj.baseCamZ - 0.1
            : stateObj.baseCamZ;

      camera.position.x = Math.sin(curYaw) * Math.cos(curPitch) * camRadius;
      camera.position.y = 0.28 + Math.sin(curPitch) * camRadius;
      camera.position.z = Math.cos(curYaw) * Math.cos(curPitch) * camRadius;
      camera.lookAt(lookCenter);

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
      if (stateObj.finaleTimer !== null) window.clearTimeout(stateObj.finaleTimer);

      gsap.killTweensOf(particles.material.uniforms.uMorph);
      gsap.killTweensOf(particles.material.uniforms.uScatter);
      gsap.killTweensOf(particles.material.uniforms.uParticleFade);
      gsap.killTweensOf(particles.portraitMesh.material);
      gsap.killTweensOf(particles.portraitMesh.scale);
      gsap.killTweensOf(particles.auraMesh.material.uniforms.uOpacity);
      gsap.killTweensOf(bloomPass);
      gsap.killTweensOf(bgColor);

      window.removeEventListener('resize', onResize);
      window.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', onPointerUp);
      window.removeEventListener('pointercancel', onPointerUp);
      document.removeEventListener('pointerleave', onPointerLeave);
      document.removeEventListener('visibilitychange', onVisibility);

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

  // ───────── CHUYỂN CẢNH 3D THEO STAGE ─────────
  useEffect(() => {
    const eng = engineRef.current;
    if (!eng) return;
    eng.stage = stage;
    if (eng.finaleTimer !== null) {
      window.clearTimeout(eng.finaleTimer);
      eng.finaleTimer = null;
    }

    const setSkyTone = (hex: string, bloomStrength: number, waterGlow: number) => {
      const target = new THREE.Color(hex);
      gsap.killTweensOf(eng.bgColor);
      gsap.to(eng.bgColor, {
        r: target.r,
        g: target.g,
        b: target.b,
        duration: 1.4,
        ease: 'power2.out',
        onUpdate: () => {
          if (eng.scene.fog instanceof THREE.FogExp2) eng.scene.fog.color.copy(eng.bgColor);
        },
      });
      gsap.to(eng.bloomPass, { strength: Math.min(0.56, bloomStrength), duration: 1.1, ease: 'power2.out' });
      eng.waterGlow = waterGlow;
    };

    if (stage === 'intro') {
      // Hiển thị số 2026 (state 0) + đàn bướm 3D bay tứ tung lung linh
      eng.hidePortrait();
      eng.butterflies.setMode('free');
      eng.fireworks.setDensity('calm');
      setSkyTone('#0e0613', 0.48, 0.8);
      if (eng.currentStateIdx !== 0) eng.morphTo(0, 1.6, 0.25);
    } else if (stage === 'igniting') {
      // Biến hình 3D 2026 → 2027 (state 0 → 1) trong ~1.8s + bắn 5 quả pháo bông 3D nhiều màu ăn mừng!
      eng.hidePortrait();
      eng.butterflies.setMode('free');
      eng.fireworks.setDensity('finale');
      eng.fireworks.launchSalvo(5);
      setSkyTone('#120718', 0.54, 1.05);
      eng.morphTo(1, 1.8, 0.42);
    } else if (stage === 'sky2027') {
      // Đóng thư quay ra ngắm chữ 2027 & vườn hoa hồng + bướm 3D tự do
      eng.hidePortrait();
      eng.butterflies.setMode('free');
      eng.fireworks.setDensity('calm');
      setSkyTone('#0f0615', 0.52, 0.9);
      if (eng.currentStateIdx !== 1) eng.morphTo(1, 1.6, 0.28);
    } else if (stage === 'reading') {
      // Trái Tim 3D Taubin căng tròn đầy đặn đập nhịp lub-dub (state 2)
      eng.hidePortrait();
      eng.butterflies.setMode('reading');
      eng.fireworks.setDensity('reading');
      setSkyTone('#0e0612', 0.46, 0.65);
      eng.targetYaw = 0;
      eng.targetPitch = 0;
      if (eng.currentStateIdx !== 2) eng.morphTo(2, 1.9, 0.32);
    } else if (stage === 'finale') {
      // Grand Finale: pháo bông 3D đa sắc rực rỡ + đàn bướm lung linh + ảnh Phương sắc nét 100%
      setSkyTone('#08030c', 0.52, 1.0);
      eng.runFinaleSequence();
    }
  }, [stage]);

  // Phát lại toàn bộ màn hội tụ 2 giai đoạn
  useEffect(() => {
    if (replayNonce === 0) return;
    const eng = engineRef.current;
    if (!eng || eng.stage !== 'finale') return;
    eng.runFinaleSequence();
  }, [replayNonce]);

  return (
    <div
      ref={hostRef}
      className="fixed inset-0 z-0 h-[100dvh] w-full overflow-hidden touch-none"
      aria-hidden
    />
  );
});
