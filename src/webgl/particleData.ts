/**
 * Tạo dữ liệu các bộ BufferAttribute cho tập hạt GPU trong không gian 3D:
 * - aPos2026 / aColor2026: Chữ "2 0 2 6" (màn Intro) + dải ngân hà xoáy 3D
 * - aPos2027 / aColor2027: Chữ "2 0 2 7" (biến hình 3D từ 2026, số 6 xoáy thành 7)
 * - aPosHeart / aColorHeart / aHeartNormal: Trái Tim 3D Taubin SẮC NÉT CĂNG KHỐI
 *   (85% hạt chiếu chuẩn lên bề mặt vỏ f(x,y,z)=0 bằng Newton-Raphson + 15% lõi hồng rực,
 *   kèm vector pháp tuyến 3D thật cho hiệu ứng Fresnel rim glow + HDR champagne 1.22–1.38!)
 * - aPosPortrait / aColorPortrait: Vầng sao ngoài xa (r >= 3.25, z <= -0.95) ở Finale
 * - aRandom: Vector nhiễu 3D + pha cá nhân
 */

export interface ParticleBuffers {
  count: number;
  pos2026: Float32Array;
  color2026: Float32Array;
  pos2027: Float32Array;
  color2027: Float32Array;
  posHeart: Float32Array;
  colorHeart: Float32Array;
  heartNormal: Float32Array;
  posPortrait: Float32Array;
  colorPortrait: Float32Array;
  random: Float32Array;
}

const INTRO_PALETTE: [number, number, number][] = [
  [0.98, 0.82, 0.54], // champagne gold
  [0.98, 0.52, 0.74], // lotus pink
  [0.98, 0.92, 0.95], // soft pearl
  [0.82, 0.66, 0.98], // lavender
];

function seededRng(seed: number) {
  let s = seed >>> 0 || 1;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

/** Mẫu hóa 1 ký tự hoặc chuỗi trên offscreen canvas */
function sampleGlyphPoints(chars: Array<{ ch: string; xFrac: number }>): Array<[number, number, number]> {
  const cw = 1100;
  const ch = 360;
  const canvas = document.createElement('canvas');
  canvas.width = cw;
  canvas.height = ch;
  const ctx = canvas.getContext('2d');
  const pts: Array<[number, number, number]> = [];
  if (!ctx) return pts;

  ctx.clearRect(0, 0, cw, ch);
  ctx.fillStyle = '#ffffff';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = '700 236px "Cormorant Garamond", Georgia, serif';
  for (const item of chars) {
    ctx.fillText(item.ch, cw * item.xFrac, ch / 2 + 12);
  }
  const data = ctx.getImageData(0, 0, cw, ch).data;
  for (let y = 0; y < ch; y += 2) {
    for (let x = 0; x < cw; x += 2) {
      const a = data[(y * cw + x) * 4 + 3];
      if (a > 105) {
        pts.push([(x / cw - 0.5) * 7.2, (0.5 - y / ch) * 2.38 + 0.32, a / 255]);
      }
    }
  }
  return pts;
}

/**
 * Tạo đồng bộ cặp `2026` & `2027`:
 * - Phần "2 0 2" giữ chung điểm neo
 * - Riêng chữ số "6" biến hình 3D xoáy mạnh sang chữ số "7" rực sáng
 */
function buildYearPairTargets(count: number, rng: () => number) {
  const pos2026 = new Float32Array(count * 3);
  const col2026 = new Float32Array(count * 3);
  const pos2027 = new Float32Array(count * 3);
  const col2027 = new Float32Array(count * 3);

  const prefixPts = sampleGlyphPoints([
    { ch: '2', xFrac: 0.23 },
    { ch: '0', xFrac: 0.41 },
    { ch: '2', xFrac: 0.59 },
  ]);
  const digit6Pts = sampleGlyphPoints([{ ch: '6', xFrac: 0.77 }]);
  const digit7Pts = sampleGlyphPoints([{ ch: '7', xFrac: 0.77 }]);

  const prefixCount = Math.floor(count * 0.42);
  const lastDigitCount = Math.floor(count * 0.16);
  const textEnd = prefixCount + lastDigitCount;

  const writeYearColor = (
    arr: Float32Array,
    i3: number,
    y: number,
    brightBoost: number,
    isSparkle: boolean,
  ) => {
    const ny = Math.min(1, Math.max(0, (y + 0.7) / 2.0));
    const sp = isSparkle ? 1.18 : 0.86 * brightBoost;
    arr[i3] = (0.95 * (1 - ny) + 1.0 * ny) * sp;
    arr[i3 + 1] = (0.52 * (1 - ny) + 0.83 * ny) * sp;
    arr[i3 + 2] = (0.74 * (1 - ny) + 0.56 * ny) * sp;
  };

  for (let i = 0; i < count; i++) {
    const i3 = i * 3;
    const isSparkle = rng() < 0.05;

    if (i < prefixCount && prefixPts.length > 0) {
      const s = prefixPts[Math.floor(rng() * prefixPts.length)];
      const jx = (rng() - 0.5) * 0.02;
      const jy = (rng() - 0.5) * 0.02;
      const jz = (rng() - 0.5) * 0.18 * s[2];

      pos2026[i3] = s[0] + jx;
      pos2026[i3 + 1] = s[1] + jy;
      pos2026[i3 + 2] = jz;

      pos2027[i3] = s[0] + jx;
      pos2027[i3 + 1] = s[1] + jy;
      pos2027[i3 + 2] = jz;

      writeYearColor(col2026, i3, s[1], 0.92, isSparkle);
      writeYearColor(col2027, i3, s[1], 1.06, isSparkle);
    } else if (i < textEnd && digit6Pts.length > 0 && digit7Pts.length > 0) {
      const s6 = digit6Pts[Math.floor(rng() * digit6Pts.length)];
      const s7 = digit7Pts[Math.floor(rng() * digit7Pts.length)];

      pos2026[i3] = s6[0] + (rng() - 0.5) * 0.02;
      pos2026[i3 + 1] = s6[1] + (rng() - 0.5) * 0.02;
      pos2026[i3 + 2] = (rng() - 0.5) * 0.18 * s6[2];

      pos2027[i3] = s7[0] + (rng() - 0.5) * 0.02;
      pos2027[i3 + 1] = s7[1] + (rng() - 0.5) * 0.02;
      pos2027[i3 + 2] = (rng() - 0.5) * 0.2 * s7[2];

      writeYearColor(col2026, i3, s6[1], 0.9, isSparkle);
      writeYearColor(col2027, i3, s7[1], 1.14, isSparkle || rng() < 0.08);
    } else {
      const arm = i % 3;
      const t = Math.pow(rng(), 0.76);
      const radius = 2.0 + t * 6.4;
      const angle = arm * ((Math.PI * 2) / 3) + radius * 0.62 + (rng() - 0.5) * 0.9;
      const spread = (rng() - 0.5) * (0.4 + radius * 0.22);

      const gx = Math.cos(angle) * radius;
      const gy = Math.sin(angle) * radius * 0.44 + spread * 0.65;
      const gz = Math.sin(angle * 0.5) * 1.3 + (rng() - 0.5) * 2.2 - 1.3;

      pos2026[i3] = gx;
      pos2026[i3 + 1] = gy;
      pos2026[i3 + 2] = gz;

      const rot = 0.28;
      pos2027[i3] = gx * Math.cos(rot) - gy * Math.sin(rot);
      pos2027[i3 + 1] = gx * Math.sin(rot) + gy * Math.cos(rot);
      pos2027[i3 + 2] = gz;

      const c = INTRO_PALETTE[Math.floor(rng() * INTRO_PALETTE.length)];
      const dim = 0.42 + rng() * 0.36;
      col2026[i3] = c[0] * dim;
      col2026[i3 + 1] = c[1] * dim;
      col2026[i3 + 2] = c[2] * dim;

      col2027[i3] = c[0] * dim * 1.12;
      col2027[i3 + 1] = c[1] * dim * 1.12;
      col2027[i3 + 2] = c[2] * dim * 1.12;
    }
  }

  return { pos2026, col2026, pos2027, col2027 };
}

/**
 * Trái Tim 3D Taubin SÁNG RÕ, CĂNG KHỐI & NỔI BẬT (HẾT LU MỜ):
 * - 85% hạt bám chặt đúng bề mặt vỏ cong f(x,y,z)=0 bằng 3 bước Newton-Raphson → đường viền & khối căng sắc nét tuyệt đối
 * - 15% hạt lấp lánh bên trong lõi (hồng cánh sen rực #ff3b8d)
 * - Xuất thêm `normal` (pháp tuyến vỏ 3D thật) để Vertex Shader tính hiệu ứng Fresnel Rim Glow màu vàng hồng champagne HDR 1.22–1.38!
 */
function buildTaubinHeartTargets(count: number, rng: () => number) {
  const pos = new Float32Array(count * 3);
  const col = new Float32Array(count * 3);
  const normal = new Float32Array(count * 3);

  const shellTarget = Math.floor(count * 0.85);
  const scale = 2.12;

  const evalTaubin = (x: number, y: number, z: number) => {
    const a = x * x + 2.25 * y * y + z * z - 1.0;
    const z3 = z * z * z;
    return a * a * a - x * x * z3 - 0.1125 * y * y * z3;
  };

  let shellFilled = 0;
  let coreFilled = shellTarget;
  let guard = 0;
  const maxIter = count * 28;

  while ((shellFilled < shellTarget || coreFilled < count) && guard < maxIter) {
    guard++;
    let x = (rng() * 2 - 1) * 1.24;
    let y = (rng() * 2 - 1) * 0.78;
    let z = (rng() * 2 - 1) * 1.28;
    const val = evalTaubin(x, y, z);

    // 85% hạt bám sát vỏ bề mặt: lấy mẫu dải gần mặt vỏ rồi chiếu chuẩn lên f(x,y,z) = 0 bằng Newton-Raphson
    if (shellFilled < shellTarget && val >= -0.14 && val <= 0.12) {
      let valid = true;
      let gx = 0;
      let gy = 0;
      let gz = 0;

      for (let step = 0; step < 3; step++) {
        const a = x * x + 2.25 * y * y + z * z - 1.0;
        const z2 = z * z;
        const z3 = z2 * z;
        const f = a * a * a - x * x * z3 - 0.1125 * y * y * z3;
        const a2 = a * a;
        gx = 6 * a2 * x - 2 * x * z3;
        gy = 13.5 * a2 * y - 0.225 * y * z3;
        gz = 6 * a2 * z - 3 * x * x * z2 - 0.3375 * y * y * z2;
        const gSq = gx * gx + gy * gy + gz * gz;
        if (gSq < 1e-6) {
          valid = false;
          break;
        }
        const delta = Math.max(-0.18, Math.min(0.18, f / gSq));
        x -= gx * delta;
        y -= gy * delta;
        z -= gz * delta;
      }

      if (!valid || Math.abs(evalTaubin(x, y, z)) > 0.015) continue;

      const gLen = Math.hypot(gx, gy, gz) || 1;
      const wnx = gx / gLen;
      const wny = gz / gLen;
      const wnz = gy / gLen;

      // Rất mảnh độ dày hữu cơ (±0.016) để vỏ tim cực đặc, căng tròn, không có vệt kẻ dọc x=0
      const jitter = (rng() - 0.5) * 0.032;
      const idx = shellFilled++;
      const i3 = idx * 3;

      pos[i3] = (x + wnx * jitter) * scale;
      pos[i3 + 1] = (z + wny * jitter) * scale + 0.26;
      pos[i3 + 2] = (y + wnz * jitter) * scale - 0.35;

      normal[i3] = wnx;
      normal[i3 + 1] = wny;
      normal[i3 + 2] = wnz;

      // Đổ màu 3D có chiều sâu: hồng cánh sen #ff3b8d → mặt nổi hồng pastel #ff99cc → đỉnh cong vàng hồng #ffd6e8
      // #ff3b8d = (1.0, 0.231, 0.553) | #ff99cc = (1.0, 0.6, 0.8) | #ffd6e8 = (1.0, 0.839, 0.91)
      const faceFront = Math.max(0, Math.min(1, 0.45 + wnz * 0.55));
      const upperLobe = Math.max(0, Math.min(1, (z - 0.05) * 1.05));
      const midMix = 0.25 + faceFront * 0.65;

      let r = 1.0;
      let g = 0.231 * (1 - midMix) + 0.6 * midMix;
      let b = 0.553 * (1 - midMix) + 0.8 * midMix;

      const crest = Math.min(0.85, upperLobe * (0.45 + Math.max(0, wny) * 0.55));
      g = g * (1 - crest) + 0.839 * crest;
      b = b * (1 - crest) + 0.91 * crest;

      col[i3] = r;
      col[i3 + 1] = g;
      col[i3 + 2] = b;
      continue;
    }

    // 15% hạt lấp lánh bên trong lõi (hồng cánh sen rực #ff3b8d)
    if (coreFilled < count && val < -0.05) {
      const idx = coreFilled++;
      const i3 = idx * 3;
      pos[i3] = x * scale;
      pos[i3 + 1] = z * scale + 0.26;
      pos[i3 + 2] = y * scale - 0.35;

      // Pháp tuyến = 0 báo hiệu hạt lõi (không kích Fresnel rim mạnh như vỏ ngoài)
      normal[i3] = 0;
      normal[i3 + 1] = 0;
      normal[i3 + 2] = 0;

      const coreGlow = 0.85 + rng() * 0.25;
      col[i3] = 1.0 * coreGlow;
      col[i3 + 1] = 0.231 * coreGlow;
      col[i3 + 2] = 0.553 * coreGlow;
    }
  }

  return { pos, col, normal };
}

/** Giai đoạn 2 của Grand Finale: vầng hào quang & dải sao lung linh vây quanh viền ngoài chân dung */
function buildFinaleOuterHalo(count: number, rng: () => number) {
  const pos = new Float32Array(count * 3);
  const col = new Float32Array(count * 3);

  for (let i = 0; i < count; i++) {
    const i3 = i * 3;
    const band = i % 10;

    if (band < 4) {
      const a = rng() * Math.PI * 2;
      const r = 3.25 + Math.pow(rng(), 1.35) * 1.15;
      pos[i3] = Math.cos(a) * r * 1.08;
      pos[i3 + 1] = Math.sin(a) * r * 0.96 + 0.34;
      pos[i3 + 2] = -0.95 - rng() * 0.9;
    } else {
      const arm = i % 3;
      const t = Math.pow(rng(), 0.72);
      const r = 3.6 + t * 5.2;
      const a = arm * ((Math.PI * 2) / 3) + r * 0.48 + (rng() - 0.5) * 1.1;
      pos[i3] = Math.cos(a) * r * 1.2;
      pos[i3 + 1] = Math.sin(a) * r * 0.72 + 0.25 + (rng() - 0.5) * 0.9;
      pos[i3 + 2] = -1.25 - rng() * 3.2;
    }

    const c = INTRO_PALETTE[Math.floor(rng() * INTRO_PALETTE.length)];
    const dim = 0.44 + rng() * 0.44;
    col[i3] = c[0] * dim;
    col[i3 + 1] = c[1] * dim;
    col[i3 + 2] = c[2] * dim;
  }

  return { pos, col };
}

export function createInitialParticleBuffers(count: number): ParticleBuffers {
  const rng = seededRng(20270101);
  const years = buildYearPairTargets(count, rng);
  const heart = buildTaubinHeartTargets(count, rng);
  const finaleHalo = buildFinaleOuterHalo(count, rng);

  const random = new Float32Array(count * 4);
  for (let i = 0; i < count; i++) {
    const i4 = i * 4;
    const u = rng();
    const v = rng();
    const theta = 2 * Math.PI * u;
    const phi = Math.acos(2 * v - 1);
    random[i4] = Math.sin(phi) * Math.cos(theta);
    random[i4 + 1] = Math.sin(phi) * Math.sin(theta);
    random[i4 + 2] = Math.cos(phi);
    random[i4 + 3] = rng();
  }

  return {
    count,
    pos2026: years.pos2026,
    color2026: years.col2026,
    pos2027: years.pos2027,
    color2027: years.col2027,
    posHeart: heart.pos,
    colorHeart: heart.col,
    heartNormal: heart.normal,
    posPortrait: finaleHalo.pos,
    colorPortrait: finaleHalo.col,
    random,
  };
}

/** Tải ảnh gốc sắc nét `/art/phuong-particle-portrait.png` làm texture 3D cho Grand Finale */
export async function loadPortraitImage(url: string): Promise<HTMLImageElement | null> {
  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = url;
  });
}
