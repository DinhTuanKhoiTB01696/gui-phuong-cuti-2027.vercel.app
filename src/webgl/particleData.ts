/**
 * Tạo dữ liệu các bộ BufferAttribute cho tập hạt GPU trong không gian 3D:
 * - aPosIntro / aColorIntro: Chữ "2 0 2 7" rõ từng nét (vàng champagne - hồng pastel, không chói trắng) + dải ngân hà xoáy 3D
 * - aPosHeart / aColorHeart: Trái Tim 3D phồng thể tích (nền dịu phía sau)
 * - aPosPortrait / aColorPortrait: Vầng hào quang & dải bụi sao lấp lánh vây quanh VIỀN NGOÀI chân dung ở Grand Finale
 *   (tâm hoàn toàn thoáng sạch để bức ảnh gốc sắc nét 100% nổi khối phía trước không bị hạt nhiễu đè lên mặt/hoa!)
 * - aRandom: Vector nhiễu 3D + độ trễ bán kính cho hiệu ứng xoáy ngân hà khi morph bằng GSAP
 */

export interface ParticleBuffers {
  count: number;
  posIntro: Float32Array;
  colorIntro: Float32Array;
  posHeart: Float32Array;
  colorHeart: Float32Array;
  posPortrait: Float32Array;
  colorPortrait: Float32Array;
  random: Float32Array;
}

const INTRO_PALETTE: [number, number, number][] = [
  [0.95, 0.8, 0.52], // champagne gold dịu
  [0.95, 0.52, 0.72], // rose pastel
  [0.96, 0.9, 0.92], // pearl soft
  [0.8, 0.66, 0.95], // soft lavender
];

function seededRng(seed: number) {
  let s = seed >>> 0 || 1;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

/** Mẫu hóa chữ "2 0 2 7" tách nét rõ ràng (không bị cục sáng nuốt số 0 & 2) + dải ngân hà xoáy 3D */
function buildIntroTargets(count: number, rng: () => number) {
  const pos = new Float32Array(count * 3);
  const col = new Float32Array(count * 3);

  const cw = 1100;
  const ch = 360;
  const canvas = document.createElement('canvas');
  canvas.width = cw;
  canvas.height = ch;
  const ctx = canvas.getContext('2d');

  const textCoords: Array<[number, number, number]> = [];
  if (ctx) {
    ctx.clearRect(0, 0, cw, ch);
    ctx.fillStyle = '#ffffff';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    // Tách giãn chữ nhẹ để đọc rõ từng nét "2 0 2 7"
    ctx.font = '700 232px "Cormorant Garamond", Georgia, serif';
    const digits = ['2', '0', '2', '7'];
    const xs = [cw * 0.23, cw * 0.41, cw * 0.59, cw * 0.77];
    digits.forEach((d, idx) => ctx.fillText(d, xs[idx], ch / 2 + 12));

    const data = ctx.getImageData(0, 0, cw, ch).data;
    for (let y = 0; y < ch; y += 2) {
      for (let x = 0; x < cw; x += 2) {
        const a = data[(y * cw + x) * 4 + 3];
        if (a > 110) {
          textCoords.push([(x / cw - 0.5) * 7.2, (0.5 - y / ch) * 2.35 + 0.32, a / 255]);
        }
      }
    }
  }

  const textCount = Math.floor(count * 0.56);
  const hasText = textCoords.length > 0;

  for (let i = 0; i < count; i++) {
    const i3 = i * 3;
    if (i < textCount && hasText) {
      const sample = textCoords[Math.floor(rng() * textCoords.length)];
      pos[i3] = sample[0] + (rng() - 0.5) * 0.018;
      pos[i3 + 1] = sample[1] + (rng() - 0.5) * 0.018;
      pos[i3 + 2] = (rng() - 0.5) * 0.18 * sample[2];

      // Vàng champagne → hồng đào dịu mắt (giữ dưới ngưỡng Bloom 0.88, chỉ lấp lánh nhẹ 4% hạt)
      const ny = Math.min(1, Math.max(0, (sample[1] + 0.7) / 2.0));
      const sparkle = rng() < 0.04 ? 1.05 : 0.78;
      col[i3] = (0.94 * (1 - ny) + 0.98 * ny) * sparkle;
      col[i3 + 1] = (0.52 * (1 - ny) + 0.82 * ny) * sparkle;
      col[i3 + 2] = (0.72 * (1 - ny) + 0.56 * ny) * sparkle;
    } else {
      // Dải ngân hà xoáy 3D ôm quanh phía sau chữ 2027
      const arm = i % 3;
      const t = Math.pow(rng(), 0.75);
      const radius = 1.9 + t * 6.2;
      const angle = arm * ((Math.PI * 2) / 3) + radius * 0.65 + (rng() - 0.5) * 0.9;
      const spread = (rng() - 0.5) * (0.4 + radius * 0.2);

      pos[i3] = Math.cos(angle) * radius;
      pos[i3 + 1] = Math.sin(angle) * radius * 0.44 + spread * 0.65;
      pos[i3 + 2] = Math.sin(angle * 0.5) * 1.3 + (rng() - 0.5) * 2.2 - 1.3;

      const c = INTRO_PALETTE[Math.floor(rng() * INTRO_PALETTE.length)];
      const dim = 0.42 + rng() * 0.36;
      col[i3] = c[0] * dim;
      col[i3 + 1] = c[1] * dim;
      col[i3 + 2] = c[2] * dim;
    }
  }

  return { pos, col };
}

/** Hình Trái Tim 3D phồng thể tích dịu mắt (nền chiều sâu khi đọc) */
function buildHeartTargets(count: number, rng: () => number) {
  const pos = new Float32Array(count * 3);
  const col = new Float32Array(count * 3);

  for (let i = 0; i < count; i++) {
    const i3 = i * 3;
    const isHalo = i > count * 0.8;

    if (isHalo) {
      const a = rng() * Math.PI * 2;
      const r = 3.4 + Math.pow(rng(), 0.8) * 5.0;
      pos[i3] = Math.cos(a) * r;
      pos[i3 + 1] = Math.sin(a) * r * 0.65 + (rng() - 0.5) * 1.8;
      pos[i3 + 2] = (rng() - 0.5) * 3.8 - 1.5;

      const c = INTRO_PALETTE[Math.floor(rng() * INTRO_PALETTE.length)];
      const d = 0.36 + rng() * 0.3;
      col[i3] = c[0] * d;
      col[i3 + 1] = c[1] * d;
      col[i3 + 2] = c[2] * d;
      continue;
    }

    const t = rng() * Math.PI * 2;
    const shell = Math.pow(rng(), 0.36);
    const hx = 16 * Math.pow(Math.sin(t), 3);
    const hy = 13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t);

    const scale = 0.145 * shell;
    const x = hx * scale;
    const y = hy * scale + 0.32;

    const radialNorm = Math.min(1, Math.hypot(x, y - 0.25) / 2.5);
    const thickness = Math.sqrt(Math.max(0.02, 1.0 - radialNorm * radialNorm)) * 1.15;
    const zSign = rng() < 0.5 ? 1 : -1;
    const z = zSign * Math.pow(rng(), 0.55) * thickness;

    pos[i3] = x;
    pos[i3 + 1] = y;
    pos[i3 + 2] = z - 0.8;

    const rim = Math.min(1, shell * 0.85 + Math.abs(z) * 0.18);
    col[i3] = (0.86 + rim * 0.08) * 0.82;
    col[i3 + 1] = (0.34 + rim * 0.38) * 0.82;
    col[i3 + 2] = (0.56 + rim * 0.2) * 0.82;
  }

  return { pos, col };
}

/**
 * Giai đoạn 2 của Grand Finale:
 * Toàn bộ hạt bụi sao tản thành VẦNG HÀO QUANG & DẢI SAO LUNG LINH VÂY QUANH VIỀN NGOÀI
 * (giữ sạch 100% khoảng giữa bán kính < 2.65 để ảnh gốc Phương hiện lên sắc nét tuyệt đối, không hạt nhiễu đè mặt/hoa!)
 */
function buildFinaleOuterHalo(count: number, rng: () => number) {
  const pos = new Float32Array(count * 3);
  const col = new Float32Array(count * 3);

  for (let i = 0; i < count; i++) {
    const i3 = i * 3;
    const band = i % 10;

    if (band < 4) {
      // Vầng hào quang sao mềm bao sát viền ngoài khung ảnh chân dung (r: 2.75 → 3.65)
      const a = rng() * Math.PI * 2;
      const r = 2.78 + Math.pow(rng(), 1.35) * 1.05;
      pos[i3] = Math.cos(a) * r * 1.06;
      pos[i3 + 1] = Math.sin(a) * r * 0.96 + 0.34;
      pos[i3 + 2] = (rng() - 0.5) * 0.9 - 0.45;
    } else {
      // Dải ngân hà bụi sao hồng-vàng trải rộng phía sau (r: 3.3 → 8.2)
      const arm = i % 3;
      const t = Math.pow(rng(), 0.72);
      const r = 3.3 + t * 5.2;
      const a = arm * ((Math.PI * 2) / 3) + r * 0.48 + (rng() - 0.5) * 1.1;
      pos[i3] = Math.cos(a) * r * 1.2;
      pos[i3 + 1] = Math.sin(a) * r * 0.72 + 0.25 + (rng() - 0.5) * 0.9;
      pos[i3 + 2] = -0.8 - rng() * 3.4;
    }

    const c = INTRO_PALETTE[Math.floor(rng() * INTRO_PALETTE.length)];
    const dim = 0.42 + rng() * 0.46;
    col[i3] = c[0] * dim;
    col[i3 + 1] = c[1] * dim;
    col[i3 + 2] = c[2] * dim;
  }

  return { pos, col };
}

export function createInitialParticleBuffers(count: number): ParticleBuffers {
  const rng = seededRng(20270101);
  const intro = buildIntroTargets(count, rng);
  const heart = buildHeartTargets(count, rng);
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
    posIntro: intro.pos,
    colorIntro: intro.col,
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
