import { useEffect, useRef, type PointerEvent } from 'react';

type FlowerKind = 'rose' | 'sakura' | 'bud';

interface FlowerStem {
  /** Vị trí ngang chuẩn hóa [0..1] */
  xNorm: number;
  /** Độ cao mục tiêu chuẩn hóa theo chiều cao canvas */
  targetHeight: number;
  curve: number;
  kind: FlowerKind;
  size: number;
  delay: number;
  growth: number;
  bloom: number;
  swayPhase: number;
  swaySpeed: number;
  hueVariant: number;
  leaves: Array<{ t: number; side: 1 | -1; len: number; angle: number }>;
  userSpawned?: boolean;
}

interface Firefly {
  x: number;
  y: number;
  vx: number;
  vy: number;
  phase: number;
  speed: number;
  radius: number;
}

function seeded(seed: number) {
  let s = seed >>> 0 || 1;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

/** Tạo bố cục vườn hoa hình vòng cung: 2 bên cao rậm, thấp dần ở giữa để không che nội dung */
function createInitialStems(isMobile: boolean): FlowerStem[] {
  const rng = seeded(202705);
  const total = isMobile ? 26 : 44;
  const stems: FlowerStem[] = [];

  for (let i = 0; i < total; i++) {
    const xNorm = (i + 0.15 + rng() * 0.7) / total;
    // Khoảng cách từ tâm (0 ở giữa → 1 ở mép trái/phải)
    const distFromCenter = Math.abs(xNorm - 0.5) * 2;
    const archFactor = 0.28 + Math.pow(distFromCenter, 1.45) * 0.72;
    const targetHeight = (0.28 + rng() * 0.44) * archFactor;

    const r = rng();
    const kind: FlowerKind = r < 0.46 ? 'rose' : r < 0.84 ? 'sakura' : 'bud';
    const size =
      kind === 'rose'
        ? (13 + rng() * 13) * (0.72 + archFactor * 0.45)
        : kind === 'sakura'
          ? (11 + rng() * 10) * (0.72 + archFactor * 0.4)
          : 7 + rng() * 5;

    const leafCount = 2 + Math.floor(rng() * 2);
    const leaves = Array.from({ length: leafCount }, (_, li) => ({
      t: 0.28 + li * 0.22 + rng() * 0.08,
      side: (li % 2 === 0 ? 1 : -1) as 1 | -1,
      len: 14 + rng() * 14,
      angle: 0.48 + rng() * 0.35,
    }));

    stems.push({
      xNorm,
      targetHeight,
      curve: (rng() - 0.5) * 0.12 + (xNorm < 0.5 ? 0.03 : -0.03),
      kind,
      size,
      delay: rng() * 1.15,
      growth: 0.26 + rng() * 0.14, // trạng thái nụ thấp ở màn Intro 2026
      bloom: 0.08,
      swayPhase: rng() * Math.PI * 2,
      swaySpeed: 0.7 + rng() * 0.55,
      hueVariant: rng(),
      leaves,
    });
  }

  // Sắp xếp bông lớn lên phía trước nhẹ cho có chiều sâu
  stems.sort((a, b) => a.size - b.size);
  return stems;
}

function drawLeaf(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  angle: number,
  len: number,
  alpha: number,
) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.globalAlpha = alpha;

  const grad = ctx.createLinearGradient(0, 0, len, 0);
  grad.addColorStop(0, '#132e23');
  grad.addColorStop(0.55, '#1f4d3a');
  grad.addColorStop(1, '#316b51');

  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.quadraticCurveTo(len * 0.45, -len * 0.32, len, 0);
  ctx.quadraticCurveTo(len * 0.45, len * 0.32, 0, 0);
  ctx.fill();

  // Gân lá mảnh
  ctx.strokeStyle = 'rgba(130, 198, 162, 0.28)';
  ctx.lineWidth = 0.8;
  ctx.beginPath();
  ctx.moveTo(2, 0);
  ctx.lineTo(len * 0.85, 0);
  ctx.stroke();

  ctx.restore();
}

/** Vẽ đóa hoa hồng phấn nhiều lớp cánh mở bung mềm mại */
function drawRose(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  radius: number,
  bloom: number,
  variant: number,
  tilt: number,
) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(tilt);

  const open = 0.35 + bloom * 0.65;
  const r = radius * open;

  // Đài hoa xanh nhỏ ở gốc
  ctx.fillStyle = '#1f4c39';
  ctx.beginPath();
  ctx.arc(0, r * 0.25, r * 0.42, 0, Math.PI * 2);
  ctx.fill();

  // 3 vòng cánh đồng tâm nở bung
  const rings = [
    { count: 6, dist: r * 0.56 * bloom, pr: r * 0.58, c1: variant > 0.5 ? '#d9487d' : '#e0588d', c2: '#ffb8d5' },
    { count: 5, dist: r * 0.34 * bloom, pr: r * 0.46, c1: '#e85d92', c2: '#ffd0e3' },
    { count: 4, dist: r * 0.16 * bloom, pr: r * 0.32, c1: '#c8346a', c2: '#ffe7f0' },
  ];

  rings.forEach((ring, ri) => {
    for (let i = 0; i < ring.count; i++) {
      const a = (i / ring.count) * Math.PI * 2 + ri * 0.62;
      const px = Math.cos(a) * ring.dist;
      const py = Math.sin(a) * ring.dist;
      ctx.save();
      ctx.translate(px, py);
      ctx.rotate(a);

      const g = ctx.createRadialGradient(-ring.pr * 0.2, 0, ring.pr * 0.1, 0, 0, ring.pr);
      g.addColorStop(0, ring.c1);
      g.addColorStop(0.75, ring.c2);
      g.addColorStop(1, '#fff2f7');

      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.ellipse(0, 0, ring.pr * 0.92, ring.pr * 0.74, 0, 0, Math.PI * 2);
      ctx.fill();

      ctx.strokeStyle = 'rgba(255, 240, 246, 0.32)';
      ctx.lineWidth = 0.7;
      ctx.stroke();
      ctx.restore();
    }
  });

  // Tâm hoa ấm dịu
  const center = ctx.createRadialGradient(0, 0, 0.5, 0, 0, r * 0.24);
  center.addColorStop(0, '#ffd89a');
  center.addColorStop(0.6, '#d9487d');
  center.addColorStop(1, 'rgba(217, 72, 125, 0)');
  ctx.fillStyle = center;
  ctx.beginPath();
  ctx.arc(0, 0, r * 0.24, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();
}

/** Vẽ bông hoa anh đào 5 cánh có khía đầu cánh & nhị vàng */
function drawSakura(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  radius: number,
  bloom: number,
  tilt: number,
) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(tilt);

  const r = radius * (0.38 + bloom * 0.62);

  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2 - Math.PI / 2;
    ctx.save();
    ctx.rotate(a);

    const g = ctx.createLinearGradient(0, 0, 0, -r);
    g.addColorStop(0, '#e56f9e');
    g.addColorStop(0.45, '#fcb4d1');
    g.addColorStop(1, '#fff3f8');

    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.bezierCurveTo(-r * 0.42, -r * 0.28, -r * 0.46, -r * 0.85, -r * 0.12, -r);
    ctx.lineTo(0, -r * 0.84); // khía cánh hoa anh đào
    ctx.lineTo(r * 0.12, -r);
    ctx.bezierCurveTo(r * 0.46, -r * 0.85, r * 0.42, -r * 0.28, 0, 0);
    ctx.fill();
    ctx.restore();
  }

  // Nhị vàng li ti
  ctx.fillStyle = '#ffe09e';
  for (let i = 0; i < 7; i++) {
    const a = (i / 7) * Math.PI * 2;
    const sr = r * 0.24 * bloom;
    ctx.beginPath();
    ctx.arc(Math.cos(a) * sr, Math.sin(a) * sr, 1.2, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = '#d94d80';
  ctx.beginPath();
  ctx.arc(0, 0, r * 0.12, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();
}

/** Vẽ nụ hoa hồng hé nở */
function drawBud(ctx: CanvasRenderingContext2D, x: number, y: number, radius: number, tilt: number) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(tilt);

  const g = ctx.createLinearGradient(0, radius, 0, -radius);
  g.addColorStop(0, '#c8346a');
  g.addColorStop(0.7, '#ff9ec4');
  g.addColorStop(1, '#ffe6f0');

  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.moveTo(0, -radius);
  ctx.bezierCurveTo(radius * 0.72, -radius * 0.2, radius * 0.55, radius * 0.65, 0, radius * 0.75);
  ctx.bezierCurveTo(-radius * 0.55, radius * 0.65, -radius * 0.72, -radius * 0.2, 0, -radius);
  ctx.fill();

  // Đài xanh ôm lấy nụ
  ctx.fillStyle = '#204e3b';
  ctx.beginPath();
  ctx.moveTo(-radius * 0.55, radius * 0.3);
  ctx.quadraticCurveTo(0, radius * 0.95, radius * 0.55, radius * 0.3);
  ctx.quadraticCurveTo(0, radius * 0.52, -radius * 0.55, radius * 0.3);
  ctx.fill();

  ctx.restore();
}

interface BloomingGardenProps {
  /** false ở màn 2026 (nụ thấp), true khi sang 2027 (đồng loạt mọc lên nở rộ) */
  bloomed: boolean;
  /** Dịu nhẹ xuống khi đang mở thư viết tay để ưu tiên tối đa khả năng đọc */
  dimmed?: boolean;
  /** Cho phép chạm vào vườn hoa để mọc thêm cành hoa mới */
  interactive?: boolean;
}

/**
 * Vườn Hoa Hồng & Hoa Anh Đào Nở Rộ dọc cạnh đáy màn hình:
 * - Cành lá xanh sẫm uốn cong, hoa hồng nhiều lớp cánh, hoa anh đào 5 cánh & nụ hoa
 * - Đom đóm vàng li ti bay quanh khóm hoa
 * - Chạm vào vùng vườn hoa dưới đáy mọc ngay cành hoa mới nở bung tại vị trí chạm
 */
export function BloomingGarden({ bloomed, dimmed = false, interactive = true }: BloomingGardenProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const bloomedRef = useRef(bloomed);
  bloomedRef.current = bloomed;

  const stateRef = useRef<{
    stems: FlowerStem[];
    fireflies: Firefly[];
    bloomElapsed: number;
    w: number;
    h: number;
  } | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const isMobile = window.innerWidth < 768;
    const stems = createInitialStems(isMobile);
    const fireflyCount = isMobile ? 18 : 30;
    const fireflies: Firefly[] = Array.from({ length: fireflyCount }, () => ({
      x: Math.random(),
      y: 0.25 + Math.random() * 0.72,
      vx: (Math.random() - 0.5) * 0.014,
      vy: (Math.random() - 0.5) * 0.018,
      phase: Math.random() * Math.PI * 2,
      speed: 1.4 + Math.random() * 1.8,
      radius: 1.3 + Math.random() * 1.6,
    }));

    const state = { stems, fireflies, bloomElapsed: bloomedRef.current ? 4 : 0, w: 0, h: 0 };
    stateRef.current = state;

    const resize = () => {
      const rect = canvas.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      state.w = rect.width;
      state.h = rect.height;
      canvas.width = Math.max(1, Math.floor(rect.width * dpr));
      canvas.height = Math.max(1, Math.floor(rect.height * dpr));
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();
    window.addEventListener('resize', resize);

    let rafId = 0;
    let last = performance.now();
    let time = 0;
    let paused = false;

    const onVisibility = () => {
      paused = document.hidden;
      if (!paused) last = performance.now();
    };
    document.addEventListener('visibilitychange', onVisibility);

    const render = (now: number) => {
      rafId = requestAnimationFrame(render);
      if (paused) return;

      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      time += dt;
      if (bloomedRef.current) state.bloomElapsed += dt;

      const { w, h } = state;
      if (w === 0 || h === 0) return;

      ctx.clearRect(0, 0, w, h);

      // Mép nền tối xanh rêu rất dịu sát đáy tạo độ bám cho khóm hoa
      const ground = ctx.createLinearGradient(0, h * 0.55, 0, h);
      ground.addColorStop(0, 'rgba(18, 6, 20, 0)');
      ground.addColorStop(1, 'rgba(14, 10, 18, 0.72)');
      ctx.fillStyle = ground;
      ctx.fillRect(0, h * 0.55, w, h * 0.45);

      // Vẽ từng cành, lá và đóa hoa
      for (let i = 0; i < state.stems.length; i++) {
        const s = state.stems[i];
        const canBloom = s.userSpawned || (bloomedRef.current && state.bloomElapsed >= s.delay);
        const goalGrowth = canBloom ? 1 : 0.32;
        const goalBloom = canBloom ? 1 : 0.1;

        s.growth += (goalGrowth - s.growth) * Math.min(1, dt * (s.userSpawned ? 3.8 : 1.75));
        s.bloom += (goalBloom - s.bloom) * Math.min(1, dt * (s.userSpawned ? 3.2 : 1.45));

        const baseX = s.xNorm * w;
        const baseY = h + 6;
        const sway = Math.sin(time * s.swaySpeed + s.swayPhase) * (6 + s.targetHeight * 14) * s.growth;
        const lenY = s.targetHeight * h * s.growth;

        const ctrlX = baseX + s.curve * w * 0.5 + sway * 0.45;
        const ctrlY = baseY - lenY * 0.55;
        const tipX = baseX + s.curve * w + sway;
        const tipY = baseY - lenY;

        // Cành cong xanh sẫm
        const stemGrad = ctx.createLinearGradient(baseX, baseY, tipX, tipY);
        stemGrad.addColorStop(0, '#10281f');
        stemGrad.addColorStop(0.65, '#1d4937');
        stemGrad.addColorStop(1, '#2f6b51');

        ctx.strokeStyle = stemGrad;
        ctx.lineWidth = Math.max(1.4, s.size * 0.14);
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(baseX, baseY);
        ctx.quadraticCurveTo(ctrlX, ctrlY, tipX, tipY);
        ctx.stroke();

        // Lá trên thân cành
        for (const leaf of s.leaves) {
          if (s.growth < 0.35) continue;
          const u = leaf.t;
          const inv = 1 - u;
          const lx = inv * inv * baseX + 2 * inv * u * ctrlX + u * u * tipX;
          const ly = inv * inv * baseY + 2 * inv * u * ctrlY + u * u * tipY;
          const leafAngle = -Math.PI / 2 + leaf.side * leaf.angle + sway * 0.008;
          drawLeaf(ctx, lx, ly, leafAngle, leaf.len * s.growth, Math.min(1, s.growth * 1.1));
        }

        // Bông hoa nở ở đầu cành
        const tipTilt = (tipX - ctrlX) * 0.007;
        if (s.kind === 'rose') {
          drawRose(ctx, tipX, tipY, s.size, s.bloom, s.hueVariant, tipTilt);
        } else if (s.kind === 'sakura') {
          drawSakura(ctx, tipX, tipY, s.size, s.bloom, tipTilt);
        } else {
          drawBud(ctx, tipX, tipY, s.size * (0.7 + s.bloom * 0.35), tipTilt);
        }
      }

      // Đom đóm vàng li ti bay lơ lửng quanh khóm hoa
      for (const ff of state.fireflies) {
        ff.x += ff.vx * dt;
        ff.y += (ff.vy + Math.sin(time * 0.9 + ff.phase) * 0.015) * dt;
        if (ff.x < 0.02) ff.x = 0.98;
        if (ff.x > 0.98) ff.x = 0.02;
        if (ff.y < 0.14) ff.vy = Math.abs(ff.vy);
        if (ff.y > 0.92) ff.vy = -Math.abs(ff.vy);

        const pulse = 0.25 + 0.75 * (0.5 + 0.5 * Math.sin(time * ff.speed + ff.phase));
        const fx = ff.x * w;
        const fy = ff.y * h;
        const glow = ctx.createRadialGradient(fx, fy, 0.2, fx, fy, ff.radius * 4.2);
        glow.addColorStop(0, `rgba(255, 232, 168, ${pulse * 0.95})`);
        glow.addColorStop(0.4, `rgba(255, 206, 128, ${pulse * 0.42})`);
        glow.addColorStop(1, 'rgba(255, 206, 128, 0)');
        ctx.fillStyle = glow;
        ctx.beginPath();
        ctx.arc(fx, fy, ff.radius * 4.2, 0, Math.PI * 2);
        ctx.fill();
      }
    };

    rafId = requestAnimationFrame(render);

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resize);
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, []);

  /** Chạm vào vườn hoa → mọc thêm 1 cành hoa mới nở bung ngay tại điểm chạm + 2 đom đóm */
  const onGardenTap = (e: PointerEvent<HTMLDivElement>) => {
    if (!interactive) return;
    const state = stateRef.current;
    const canvas = canvasRef.current;
    if (!state || !canvas) return;
    const rect = canvas.getBoundingClientRect();
    const xNorm = Math.min(0.97, Math.max(0.03, (e.clientX - rect.left) / Math.max(1, rect.width)));
    const clickYNorm = 1 - Math.min(0.92, Math.max(0.22, (e.clientY - rect.top) / Math.max(1, rect.height)));

    const kind: FlowerKind = Math.random() < 0.58 ? 'rose' : 'sakura';
    const newStem: FlowerStem = {
      xNorm,
      targetHeight: Math.min(0.82, Math.max(0.32, clickYNorm + 0.08)),
      curve: (Math.random() - 0.5) * 0.07,
      kind,
      size: kind === 'rose' ? 18 + Math.random() * 8 : 15 + Math.random() * 6,
      delay: 0,
      growth: 0.05,
      bloom: 0.05,
      swayPhase: Math.random() * Math.PI * 2,
      swaySpeed: 0.8 + Math.random() * 0.4,
      hueVariant: Math.random(),
      leaves: [
        { t: 0.38, side: -1, len: 18, angle: 0.6 },
        { t: 0.62, side: 1, len: 16, angle: 0.58 },
      ],
      userSpawned: true,
    };

    state.stems.push(newStem);
    if (state.stems.length > 72) {
      const idx = state.stems.findIndex((s) => s.userSpawned);
      if (idx >= 0) state.stems.splice(idx, 1);
    }

    for (let i = 0; i < 2; i++) {
      state.fireflies.push({
        x: xNorm + (Math.random() - 0.5) * 0.04,
        y: Math.max(0.2, 1 - newStem.targetHeight),
        vx: (Math.random() - 0.5) * 0.025,
        vy: -0.02 - Math.random() * 0.02,
        phase: Math.random() * Math.PI * 2,
        speed: 2.2,
        radius: 1.8,
      });
      if (state.fireflies.length > 42) state.fireflies.shift();
    }
  };

  return (
    <div
      data-no-sky={interactive ? '' : undefined}
      onPointerDown={onGardenTap}
      className={`fixed inset-x-0 bottom-0 z-[5] h-[27dvh] max-h-[250px] min-h-[148px] transition-opacity duration-700 ${
        dimmed ? 'pointer-events-none opacity-35' : interactive ? 'pointer-events-auto opacity-100' : 'pointer-events-none opacity-95'
      }`}
    >
      <canvas ref={canvasRef} className="block h-full w-full" aria-label="Vườn hoa hồng và hoa anh đào nở rộ" />
    </div>
  );
}
