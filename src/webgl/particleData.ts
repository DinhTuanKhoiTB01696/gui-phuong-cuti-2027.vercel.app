/**
 * Tạo dữ liệu 4 bộ BufferAttribute cho cùng 1 tập hạt GPU:
 * - aPosIntro / aColorIntro: Chữ "2027" sắc nét + dải ngân hà xoáy 3D
 * - aPosHeart / aColorHeart: Trái Tim 3D phồng thể tích (làm nền khi đọc thư)
 * - aPosPortrait / aColorPortrait: Tọa độ (x, y, z) từng pixel của /art/phuong-particle-portrait.png
 *   với z theo độ sáng (luminance Z-relief) + giữ nguyên RGB gốc của Phương & bó cẩm tú cầu hồng
 * - aRandom: Vector nhiễu 3D + độ trễ bán kính cho hiệu ứng Curl/Simplex swirl khi morph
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

export interface PortraitSampleResult {
  positions: Float32Array;
  colors: Float32Array;
  loaded: boolean;
  image: HTMLImageElement | null;
}

const INTRO_PALETTE: [number, number, number][] = [
  [1.0, 0.85, 0.56], // champagne gold
  [1.0, 0.56, 0.76], // rose peach
  [1.0, 0.96, 0.97], // diamond white
  [0.86, 0.72, 1.0], // soft lavender
];

function seededRng(seed: number) {
  let s = seed >>> 0 || 1;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

/** Mẫu hóa chữ "2027" sắc nét + dải ngân hà xoáy 3D xung quanh */
function buildIntroTargets(count: number, rng: () => number) {
  const pos = new Float32Array(count * 3);
  const col = new Float32Array(count * 3);

  const cw = 1024;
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
    ctx.font = '700 250px "Cormorant Garamond", "Baloo 2", Georgia, serif';
    ctx.fillText('2027', cw / 2, ch / 2 + 12);
    const data = ctx.getImageData(0, 0, cw, ch).data;
    for (let y = 0; y < ch; y += 2) {
      for (let x = 0; x < cw; x += 2) {
        const a = data[(y * cw + x) * 4 + 3];
        if (a > 90) {
          textCoords.push([(x / cw - 0.5) * 6.8, (0.5 - y / ch) * 2.4 + 0.35, a / 255]);
        }
      }
    }
  }

  const textCount = Math.floor(count * 0.62);
  const hasText = textCoords.length > 0;

  for (let i = 0; i < count; i++) {
    const i3 = i * 3;
    if (i < textCount && hasText) {
      const sample = textCoords[Math.floor(rng() * textCoords.length)];
      pos[i3] = sample[0] + (rng() - 0.5) * 0.025;
      pos[i3 + 1] = sample[1] + (rng() - 0.5) * 0.025;
      pos[i3 + 2] = (rng() - 0.5) * 0.28 * sample[2];

      // Gradient vàng champagne phía trên → hồng phấn phía dưới trên chữ 2027
      const ny = Math.min(1, Math.max(0, (sample[1] + 0.8) / 2.2));
      const sparkle = rng() < 0.09 ? 1.35 : 1.0;
      col[i3] = (0.98 * (1 - ny) + 1.0 * ny) * sparkle;
      col[i3 + 1] = (0.56 * (1 - ny) + 0.87 * ny) * sparkle;
      col[i3 + 2] = (0.76 * (1 - ny) + 0.62 * ny) * sparkle;
    } else {
      // Đám mây thiên hà xoáy 3D ôm quanh chữ 2027
      const arm = i % 3;
      const t = Math.pow(rng(), 0.72);
      const radius = 1.4 + t * 6.4;
      const angle = arm * ((Math.PI * 2) / 3) + radius * 0.68 + (rng() - 0.5) * 0.9;
      const spread = (rng() - 0.5) * (0.4 + radius * 0.2);

      pos[i3] = Math.cos(angle) * radius;
      pos[i3 + 1] = Math.sin(angle) * radius * 0.44 + spread * 0.65;
      pos[i3 + 2] = Math.sin(angle * 0.5) * 1.4 + (rng() - 0.5) * 2.2 - 1.0;

      const c = INTRO_PALETTE[Math.floor(rng() * INTRO_PALETTE.length)];
      const dim = 0.52 + rng() * 0.48;
      col[i3] = c[0] * dim;
      col[i3 + 1] = c[1] * dim;
      col[i3 + 2] = c[2] * dim;
    }
  }

  return { pos, col };
}

/** Hình Trái Tim 3D có độ phồng thể tích (làm nền khi đang đọc thư) */
function buildHeartTargets(count: number, rng: () => number) {
  const pos = new Float32Array(count * 3);
  const col = new Float32Array(count * 3);

  for (let i = 0; i < count; i++) {
    const i3 = i * 3;
    const isHalo = i > count * 0.84;

    if (isHalo) {
      // Dải sao bụi nhẹ quanh trái tim
      const a = rng() * Math.PI * 2;
      const r = 3.2 + Math.pow(rng(), 0.8) * 5.2;
      pos[i3] = Math.cos(a) * r;
      pos[i3 + 1] = Math.sin(a) * r * 0.65 + (rng() - 0.5) * 1.8;
      pos[i3 + 2] = (rng() - 0.5) * 3.8 - 1.2;

      const c = INTRO_PALETTE[Math.floor(rng() * INTRO_PALETTE.length)];
      const d = 0.45 + rng() * 0.35;
      col[i3] = c[0] * d;
      col[i3 + 1] = c[1] * d;
      col[i3 + 2] = c[2] * d;
      continue;
    }

    // Phương trình tim 2D + phồng mặt cầu 3D theo độ sâu
    const t = rng() * Math.PI * 2;
    const shell = Math.pow(rng(), 0.34); // tập trung nhiều ở lớp vỏ ngoài để rõ khối tim
    const hx = 16 * Math.pow(Math.sin(t), 3);
    const hy = 13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t);

    const scale = 0.145 * shell;
    const x = hx * scale;
    const y = hy * scale + 0.32;

    // Độ dày thể tích Z lớn nhất ở giữa trái tim, thuôn dần ra viền
    const radialNorm = Math.min(1, Math.hypot(x, y - 0.25) / 2.5);
    const thickness = Math.sqrt(Math.max(0.02, 1.0 - radialNorm * radialNorm)) * 1.18;
    const zSign = rng() < 0.5 ? 1 : -1;
    const z = zSign * Math.pow(rng(), 0.55) * thickness;

    pos[i3] = x;
    pos[i3 + 1] = y;
    pos[i3 + 2] = z - 0.4;

    // Chuyển sắc từ hồng đào tâm tim → vàng champagne mép sáng
    const rim = Math.min(1, shell * 0.85 + Math.abs(z) * 0.18);
    col[i3] = 0.94 + rim * 0.06;
    col[i3 + 1] = 0.34 + rim * 0.42;
    col[i3 + 2] = 0.58 + rim * 0.22;
  }

  return { pos, col };
}

/**
 * Fallback thẩm mỹ khi chưa thả file `/art/phuong-particle-portrait.png`:
 * Bó hoa cẩm tú cầu hồng 3D + hào quang tinh tú (để web không bao giờ vỡ hay đen màn).
 */
function buildHydrangeaFallback(count: number, rng: () => number) {
  const pos = new Float32Array(count * 3);
  const col = new Float32Array(count * 3);

  // 28 cụm hoa nhỏ ghép thành 1 bó cẩm tú cầu tròn phồng 3D
  const clusters: Array<[number, number, number, number]> = [];
  for (let c = 0; c < 34; c++) {
    const phi = Math.acos(1 - (2 * (c + 0.5)) / 34);
    const theta = Math.PI * (1 + Math.sqrt(5)) * c;
    const r = 1.15 + (c % 3) * 0.22;
    clusters.push([
      Math.sin(phi) * Math.cos(theta) * r,
      Math.cos(phi) * r * 0.9 + 0.35,
      Math.sin(phi) * Math.sin(theta) * r * 0.65,
      0.34 + (c % 4) * 0.05,
    ]);
  }

  for (let i = 0; i < count; i++) {
    const i3 = i * 3;
    if (i < count * 0.82) {
      const cl = clusters[i % clusters.length];
      // 4 cánh hoa nhỏ quanh tâm mỗi bông cẩm tú cầu
      const petal = Math.floor(rng() * 4);
      const a = (petal * Math.PI) / 2 + (rng() - 0.5) * 0.9;
      const pr = Math.pow(rng(), 0.55) * cl[3];
      pos[i3] = cl[0] + Math.cos(a) * pr;
      pos[i3 + 1] = cl[1] + Math.sin(a) * pr;
      pos[i3 + 2] = cl[2] + (rng() - 0.5) * 0.22;

      const tint = rng();
      col[i3] = 0.96;
      col[i3 + 1] = 0.56 + tint * 0.24;
      col[i3 + 2] = 0.74 + tint * 0.16;
    } else {
      // Vòng tinh tú nhẹ bao quanh
      const a = rng() * Math.PI * 2;
      const r = 2.0 + rng() * 1.4;
      pos[i3] = Math.cos(a) * r;
      pos[i3 + 1] = Math.sin(a) * r * 0.85 + 0.25;
      pos[i3 + 2] = (rng() - 0.5) * 1.1;
      col[i3] = 1.0;
      col[i3 + 1] = 0.84;
      col[i3 + 2] = 0.62;
    }
  }

  return { pos, col };
}

/** Tạo toàn bộ bộ đệm khởi tạo ngay lập tức (không chặn render khung hình đầu tiên) */
export function createInitialParticleBuffers(count: number): ParticleBuffers {
  const rng = seededRng(20270101);
  const intro = buildIntroTargets(count, rng);
  const heart = buildHeartTargets(count, rng);
  const fallback = buildHydrangeaFallback(count, rng);

  const random = new Float32Array(count * 4);
  for (let i = 0; i < count; i++) {
    const i4 = i * 4;
    // Vector phân bố đều trên mặt cầu đơn vị để xoáy Curl/Simplex đẹp mắt
    const u = rng();
    const v = rng();
    const theta = 2 * Math.PI * u;
    const phi = Math.acos(2 * v - 1);
    random[i4] = Math.sin(phi) * Math.cos(theta);
    random[i4 + 1] = Math.sin(phi) * Math.sin(theta);
    random[i4 + 2] = Math.cos(phi);
    random[i4 + 3] = rng(); // pha & độ trễ cá nhân
  }

  return {
    count,
    posIntro: intro.pos,
    colorIntro: intro.col,
    posHeart: heart.pos,
    colorHeart: heart.col,
    posPortrait: fallback.pos,
    colorPortrait: fallback.col,
    random,
  };
}

/**
 * Đọc pixel từ `/art/phuong-particle-portrait.png` (alpha > 20)
 * -> tọa độ (x, y, z) nổi khối 3D theo luminance + màu RGB gốc sắc nét.
 */
export async function loadPortraitParticles(
  url: string,
  count: number,
): Promise<PortraitSampleResult | null> {
  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      try {
        const size = 800;
        const canvas = document.createElement('canvas');
        canvas.width = size;
        canvas.height = size;
        const ctx = canvas.getContext('2d', { willReadFrequently: true });
        if (!ctx) {
          resolve(null);
          return;
        }

        // Vẽ căn giữa giữ đúng tỷ lệ gốc trên khung 800×800 trong suốt
        const aspect = img.naturalWidth / Math.max(1, img.naturalHeight);
        let dw = size;
        let dh = size;
        if (aspect > 1) dh = size / aspect;
        else dw = size * aspect;
        const dx = (size - dw) / 2;
        const dy = (size - dh) / 2;
        ctx.clearRect(0, 0, size, size);
        ctx.drawImage(img, dx, dy, dw, dh);

        const data = ctx.getImageData(0, 0, size, size).data;

        // Gom tất cả pixel hợp lệ (alpha > 20)
        const validIndices: number[] = [];
        let minX = size;
        let maxX = 0;
        let minY = size;
        let maxY = 0;

        for (let y = 0; y < size; y++) {
          for (let x = 0; x < size; x++) {
            const idx = y * size + x;
            if (data[idx * 4 + 3] > 20) {
              validIndices.push(idx);
              if (x < minX) minX = x;
              if (x > maxX) maxX = x;
              if (y < minY) minY = y;
              if (y > maxY) maxY = y;
            }
          }
        }

        if (validIndices.length < 100) {
          resolve(null);
          return;
        }

        // Xáo trộn đều deterministic để trải kín khuôn mặt & bó hoa không bị sọc ngang
        const rng = seededRng(2027);
        for (let i = validIndices.length - 1; i > 0; i--) {
          const j = Math.floor(rng() * (i + 1));
          const tmp = validIndices[i];
          validIndices[i] = validIndices[j];
          validIndices[j] = tmp;
        }

        const positions = new Float32Array(count * 3);
        const colors = new Float32Array(count * 3);

        // Giữ đúng khung hình 5.3 × 5.3 unit trong không gian WebGL (khớp khít mặt phẳng ảnh backplate)
        const worldSize = 5.3;
        const centerOffsetY = 0.28;
        const cx = (minX + maxX) * 0.5;
        const cy = (minY + maxY) * 0.5;
        const span = Math.max(1, Math.max(maxX - minX, maxY - minY));

        for (let i = 0; i < count; i++) {
          const pixelIdx = validIndices[i % validIndices.length];
          const px = pixelIdx % size;
          const py = (pixelIdx - px) / size;
          const p4 = pixelIdx * 4;

          const r = data[p4] / 255;
          const g = data[p4 + 1] / 255;
          const b = data[p4 + 2] / 255;
          const a = data[p4 + 3] / 255;

          const lum = 0.299 * r + 0.587 * g + 0.114 * b;

          // Tọa độ khớp chính xác với backplate plane 5.3 × 5.3
          const wx = ((px / size) - 0.5) * worldSize;
          const wy = (0.5 - (py / size)) * worldSize + centerOffsetY;

          // Luminance Z-relief: vùng sáng (khuôn mặt, cánh hoa) nhô nổi khối về phía camera
          const radial = Math.hypot((px - cx) / (span * 0.5), (py - cy) / (span * 0.5));
          const dome = Math.max(0, 1.0 - radial * radial * 0.6) * 0.32;
          const wz = (lum - 0.42) * 0.62 + dome + (rng() - 0.5) * 0.018;

          const i3 = i * 3;
          positions[i3] = wx;
          positions[i3 + 1] = wy;
          positions[i3 + 2] = wz;

          // Giữ trung thực sắc da & màu hồng cẩm tú cầu, tránh cháy trắng dưới UnrealBloomPass
          const boost = 0.94 + a * 0.08;
          colors[i3] = Math.min(1.0, r * boost);
          colors[i3 + 1] = Math.min(1.0, g * boost);
          colors[i3 + 2] = Math.min(1.0, b * boost);
        }

        resolve({ positions, colors, loaded: true, image: img });
      } catch {
        resolve(null);
      }
    };
    img.onerror = () => resolve(null);
    img.src = url;
  });
}
