import type { GuestNote } from './notesSync';
import { formatDateVi } from './clipboard';

const W = 1080;
const H = 1350;

function wrapLines(ctx: CanvasRenderingContext2D, text: string, maxWidth: number): string[] {
  const out: string[] = [];
  for (const para of text.split(/\n/)) {
    const words = para.split(/\s+/).filter(Boolean);
    let line = '';
    for (const word of words) {
      const test = line ? `${line} ${word}` : word;
      if (ctx.measureText(test).width <= maxWidth) {
        line = test;
        continue;
      }
      if (line) out.push(line);
      // từ quá dài → cắt theo ký tự
      if (ctx.measureText(word).width > maxWidth) {
        let chunk = '';
        for (const ch of Array.from(word)) {
          if (ctx.measureText(chunk + ch).width > maxWidth) {
            out.push(chunk);
            chunk = ch;
          } else chunk += ch;
        }
        line = chunk;
      } else line = word;
    }
    out.push(line);
  }
  return out;
}

function roundRect(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

/** Vẽ tờ giấy nhớ thành ảnh PNG 1080×1350 (tỉ lệ 4:5 hợp gửi chat / story) */
export async function renderNotePng(note: GuestNote): Promise<Blob> {
  try {
    await Promise.all([
      document.fonts.load('700 48px "Quicksand"'),
      document.fonts.load('500 44px "Be Vietnam Pro"'),
      document.fonts.load('700 64px "Dancing Script"'),
      document.fonts.load('italic 700 60px "Playfair Display"'),
    ]);
  } catch {
    /* thiếu font → dùng font hệ thống */
  }

  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas không khả dụng');

  // nền đêm pháo hoa
  const bg = ctx.createLinearGradient(0, 0, 0, H);
  bg.addColorStop(0, '#2b0d2d');
  bg.addColorStop(1, '#140718');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, W, H);
  for (let i = 0; i < 140; i++) {
    ctx.globalAlpha = Math.random() * 0.8 + 0.2;
    ctx.fillStyle = ['#ffd79a', '#ff9ec4', '#ffffff'][i % 3];
    ctx.beginPath();
    ctx.arc(Math.random() * W, Math.random() * H, Math.random() * 2.4 + 0.6, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;

  // tờ giấy nhớ
  ctx.save();
  ctx.translate(W / 2, 640);
  ctx.rotate(-0.025);
  const nw = 880;
  const nh = 1000;
  ctx.shadowColor = 'rgba(0,0,0,0.45)';
  ctx.shadowBlur = 50;
  ctx.shadowOffsetY = 24;
  const paper = ctx.createLinearGradient(0, -nh / 2, 0, nh / 2);
  paper.addColorStop(0, '#ffe1ee');
  paper.addColorStop(1, '#ffc6dd');
  ctx.fillStyle = paper;
  roundRect(ctx, -nw / 2, -nh / 2, nw, nh, 18);
  ctx.fill();
  ctx.shadowColor = 'transparent';

  // dòng kẻ
  ctx.strokeStyle = 'rgba(236,72,153,0.16)';
  ctx.lineWidth = 2;
  for (let y = -nh / 2 + 260; y < nh / 2 - 150; y += 66) {
    ctx.beginPath();
    ctx.moveTo(-nw / 2 + 60, y);
    ctx.lineTo(nw / 2 - 60, y);
    ctx.stroke();
  }

  // băng keo washi
  ctx.save();
  ctx.rotate(0.06);
  ctx.fillStyle = 'rgba(255,255,255,0.6)';
  ctx.fillRect(-130, -nh / 2 - 30, 260, 64);
  ctx.restore();

  ctx.textAlign = 'center';
  ctx.fillStyle = '#9d174d';
  ctx.font = 'italic 700 58px "Playfair Display", Georgia, serif';
  ctx.fillText('Lưu bút 2027 gửi Khôi 💌', 0, -nh / 2 + 120);

  // chip cảm xúc
  ctx.font = '700 38px "Quicksand", sans-serif';
  const chipW = Math.min(nw - 120, ctx.measureText(note.mood).width + 70);
  ctx.fillStyle = '#ffffff';
  roundRect(ctx, -chipW / 2, -nh / 2 + 160, chipW, 66, 33);
  ctx.fill();
  ctx.fillStyle = '#db2777';
  ctx.fillText(note.mood, 0, -nh / 2 + 206);

  // lời nhắn (tự thu nhỏ chữ nếu dài)
  ctx.textAlign = 'left';
  ctx.fillStyle = '#4a1230';
  let size = 46;
  let lines: string[] = [];
  const maxW = nw - 140;
  const message = note.message || '(Phương chỉ gửi cảm xúc thôi nè 🩷)';
  for (; size >= 26; size -= 2) {
    ctx.font = `500 ${size}px "Be Vietnam Pro", "Quicksand", sans-serif`;
    lines = wrapLines(ctx, message, maxW);
    if (lines.length * size * 1.45 <= 560) break;
  }
  const lh = size * 1.45;
  lines.slice(0, 22).forEach((l, i) => ctx.fillText(l, -nw / 2 + 70, -nh / 2 + 310 + i * lh));

  // chữ ký
  ctx.textAlign = 'right';
  ctx.fillStyle = '#be185d';
  ctx.font = '700 64px "Dancing Script", cursive';
  ctx.fillText(`— ${note.author}`, nw / 2 - 60, nh / 2 - 90);
  ctx.font = '600 28px "Quicksand", sans-serif';
  ctx.fillStyle = '#9d4b73';
  ctx.fillText(formatDateVi(note.createdAt), nw / 2 - 60, nh / 2 - 40);

  // ghim
  ctx.fillStyle = '#ec4899';
  ctx.beginPath();
  ctx.arc(nw / 2 - 70, -nh / 2 + 50, 18, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffd79a';
  ctx.font = '700 36px "Quicksand", sans-serif';
  ctx.fillText('💌 Happy New Year 2027 • Khôi ✈ Mỹ Phương 🩷', W / 2, H - 70);

  return new Promise((resolve, reject) =>
    canvas.toBlob((b) => (b ? resolve(b) : reject(new Error('Không xuất được ảnh'))), 'image/png'),
  );
}

export function downloadBlob(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 4000);
}
