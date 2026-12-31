/**
 * Tạo dữ liệu các bộ BufferAttribute cho tập hạt GPU trong không gian 3D:
 * - aPos2026 / aColor2026: Chữ "2 0 2 6" (màn Intro) + dải ngân hà xoáy 3D
 * - aPos2027 / aColor2027: Chữ "2 0 2 7" (biến hình 3D từ 2026, đặc biệt số 6 bùng xoáy thành 7)
 * - aPosHeart / aColorHeart: Trái Tim 3D đầy đặn căng tròn theo phương trình Taubin (Rejection Sampling 3D,
 *   65% vỏ cong ngoài + 35% lõi đặc bên trong, KHÔNG còn vệt kẻ dọc x=0)
 * - aPosPortrait / aColorPortrait: Vầng hào quang & dải sao lung linh vây quanh viền ngoài ảnh chân dung ở Finale
 * - aRandom: Vector nhiễu 3D + pha cá nhân cho hiệu ứng Curl/Swirl
 */

export interface ParticleBuffers {
  count: number;
  pos2026: Float32Array;
  color2026: Float32Array;
  pos2027: Float32Array;
  color2027: Float32Array;
  posHeart: Float32Array;
  colorHeart: Float32Array;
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
 * - Phần "2 0 2" giữ chung điểm neo (nhấp nháy & rung nhẹ trong lúc chuyển năm)
 * - Riêng chữ số "6" biến hình 3D xoáy mạnh sang chữ số "7" rực sáng!
 * - Phần ngoài là dải ngân hà xoáy 3D ôm quanh.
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
    const sp = isSparkle ? 1.12 : 0.82 * brightBoost;
    arr[i3] = (0.95 * (1 - ny) + 1.0 * ny) * sp;
    arr[i3 + 1] = (0.52 * (1 - ny) + 0.83 * ny) * sp;
    arr[i3 + 2] = (0.74 * (1 - ny) + 0.56 * ny) * sp;
  };

  for (let i = 0; i < count; i++) {
    const i3 = i * 3;
    const isSparkle = rng() < 0.05;

    if (i < prefixCount && prefixPts.length > 0) {
      // 3 chữ số "2 0 2" đồng bộ giữa 2026 và 2027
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

      writeYearColor(col2026, i3, s[1], 0.9, isSparkle);
      writeYearColor(col2027, i3, s[1], 1.04, isSparkle);
    } else if (i < textEnd && digit6Pts.length > 0 && digit7Pts.length > 0) {
      // Số "6" → biến hình xoáy 3D sang số "7" rực rỡ hơn!
      const s6 = digit6Pts[Math.floor(rng() * digit6Pts.length)];
      const s7 = digit7Pts[Math.floor(rng() * digit7Pts.length)];

      pos2026[i3] = s6[0] + (rng() - 0.5) * 0.02;
      pos2026[i3 + 1] = s6[1] + (rng() - 0.5) * 0.02;
      pos2026[i3 + 2] = (rng() - 0.5) * 0.18 * s6[2];

      pos2027[i3] = s7[0] + (rng() - 0.5) * 0.02;
      pos2027[i3 + 1] = s7[1] + (rng() - 0.5) * 0.02;
      pos2027[i3 + 2] = (rng() - 0.5) * 0.2 * s7[2];

      writeYearColor(col2026, i3, s6[1], 0.88, isSparkle);
      // Số 7 mới sáng rực vàng-hồng champagne hơn 1 chút tạo điểm nhấn chuyển năm
      writeYearColor(col2027, i3, s7[1], 1.12, isSparkle || rng() < 0.08);
    } else {
      // Dải ngân hà xoáy 3D ôm quanh chữ năm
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

      // Khi sang 2027, dải ngân hà xoay nhẹ góc & bừng sáng nhẹ
      const rot = 0.28;
      pos2027[i3] = gx * Math.cos(rot) - gy * Math.sin(rot);
      pos2027[i3 + 1] = gx * Math.sin(rot) + gy * Math.cos(rot);
      pos2027[i3 + 2] = gz;

      const c = INTRO_PALETTE[Math.floor(rng() * INTRO_PALETTE.length)];
      const dim = 0.4 + rng() * 0.36;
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
 * Trái Tim 3D CĂNG TRÒN ĐẦY ĐẶN bằng Rejection Sampling phương trình Taubin 3D Heart:
 *   f(x, y, z) = (x² + 2.25*y² + z² - 1)³ - x²*z³ - 0.1125*y²*z³ <= 0
 * - 65% hạt dày mịn trên lớp vỏ cong ngoài (-0.06 <= f <= 0)
 * - 35% hạt phủ đều toàn bộ lõi đặc bên trong (f < -0.06)
 * → TUYỆT ĐỐI KHÔNG còn đường kẻ dọc x=0 hay rỗng lõi!
 * - Gradient 3D: rìa hồng ruby đậm (#e11d68) → thân hồng phấn (#ff7eb6) → điểm sáng đỉnh cong vàng hồng (#ffe0b2)
 */
function buildTaubinHeartTargets(count: number, rng: () => number) {
  const pos = new Float32Array(count * 3);
  const col = new Float32Array(count * 3);

  const shellTarget = Math.floor(count * 0.65);
  const coreTarget = Math.floor(count * 0.9); // 25–35% lõi đặc + 10% sao bụi xa
  const scale = 2.05;

  const taubin = (x: number, y: number, z: number) => {
    const a = x * x + 2.25 * y * y + z * z - 1.0;
    const z3 = z * z * z;
    return a * a * a - x * x * z3 - 0.1125 * y * y * z3;
  };

  let shellFilled = 0;
  let coreFilled = shellTarget;

  // Vòng rejection sampling nhanh & đều khắp thể tích 3D
  let guard = 0;
  const maxIter = count * 28;
  while ((shellFilled < shellTarget || coreFilled < coreTarget) && guard < maxIter) {
    guard++;
    const x = (rng() * 2 - 1) * 1.24;
    const y = (rng() * 2 - 1) * 0.78;
    const z = (rng() * 2 - 1) * 1.28;
    const val = taubin(x, y, z);
    if (val > 0) continue;

    // Ước lượng gần vỏ ngoài: |val| nhỏ => nằm sát bề mặt cong 3D
    const isShell = val >= -0.068;
    let idx = -1;
    if (isShell && shellFilled < shellTarget) {
      idx = shellFilled++;
    } else if (!isShell && coreFilled < coreTarget) {
      idx = coreFilled++;
    } else {
      continue;
    }

    const i3 = idx * 3;
    // Trong phương trình Taubin: x = ngang, z = trục ĐỨNG (đỉnh tim ở z > 0, mũi nhọn ở z < 0), y = chiều sâu
    const wx = x * scale;
    const wy = z * scale + 0.22;
    const wz = y * scale - 0.45;

    pos[i3] = wx;
    pos[i3 + 1] = wy;
    pos[i3 + 2] = wz;

    // Gradient 3D rực rỡ: rìa hồng ruby #e11d68 → thân hồng phấn #ff7eb6 → đỉnh cong vàng hồng #ffe0b2
    const rimDist = Math.min(1, Math.hypot(x / 1.15, y / 0.7, z / 1.15));
    const upperCrest = Math.max(0, Math.min(1, (z - 0.15) * 1.15)) * Math.max(0, 0.55 + y * 0.75);

    // #e11d68 = (0.882, 0.114, 0.408), #ff7eb6 = (1.0, 0.494, 0.714), #ffe0b2 = (1.0, 0.878, 0.698)
    const bodyMix = isShell ? 0.35 + (1 - rimDist) * 0.5 : 0.78;
    let r = 0.882 * (1 - bodyMix) + 1.0 * bodyMix;
    let g = 0.114 * (1 - bodyMix) + 0.494 * bodyMix;
    let b = 0.408 * (1 - bodyMix) + 0.714 * bodyMix;

    // Ánh đỉnh cong vàng hồng champagne
    const crestWeight = Math.min(0.82, upperCrest * (isShell ? 0.88 : 0.38));
    r = r * (1 - crestWeight) + 1.0 * crestWeight;
    g = g * (1 - crestWeight) + 0.878 * crestWeight;
    b = b * (1 - crestWeight) + 0.698 * crestWeight;

    const shade = isShell ? 0.96 : 0.76;
    col[i3] = r * shade;
    col[i3 + 1] = g * shade;
    col[i3 + 2] = b * shade;
  }

  // Nếu còn slot dự phòng (trường hợp cực hiếm) hoặc 10% cuối: trải sao bụi nhẹ bao quanh không gian xa
  for (let i = 0; i < count; i++) {
    const i3 = i * 3;
    const isUnfilled = (i < shellTarget && i >= shellFilled) || (i >= shellTarget && i < coreTarget && i >= coreFilled);
    if (i >= coreTarget || isUnfilled) {
      const a = rng() * Math.PI * 2;
      const r = 3.8 + Math.pow(rng(), 0.75) * 4.8;
      pos[i3] = Math.cos(a) * r;
      pos[i3 + 1] = Math.sin(a) * r * 0.68 + (rng() - 0.5) * 1.6;
      pos[i3 + 2] = (rng() - 0.5) * 3.6 - 1.6;

      const c = INTRO_PALETTE[Math.floor(rng() * INTRO_PALETTE.length)];
      const d = 0.35 + rng() * 0.32;
      col[i3] = c[0] * d;
      col[i3 + 1] = c[1] * d;
      col[i3 + 2] = c[2] * d;
    }
  }

  return { pos, col };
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
      // Giữ bán kính >= 3.25 và z sâu hơn hẳn ảnh Phương (<= -0.95) để 0 hạt nào đè lên mặt hay bó hoa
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
    const dim = 0.44 + rng() * 0.46;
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
