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

/** Vẽ tờ giấy nhớ thành ảnh PNG 1080×1350 (tỉ lệ 4:5 hợp gửi Messenger/Zalo) */
export async function renderNotePng(note: GuestNote): Promise<Blob> {
  try {
    await Promise.all([
      document.fonts.load('500 44px "Mali"'),
      document.fonts.load('600 36px "Be Vietnam Pro"'),
      document.fonts.load('700 64px "Dancing Script"'),
      document.fonts.load('italic 700 64px "Cormorant Garamond"'),
    ]);
  } catch {
    /* thiếu font → dùng font hệ thống */
  }

  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas không khả dụng');

  // Nền đêm nhung sâu
  const bg = ctx.createLinearGradient(0, 0, 0, H);
  bg.addColorStop(0, '#120614');
  bg.addColorStop(1, '#240b26');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, W, H);
  for (let i = 0; i < 120; i++) {
    ctx.globalAlpha = Math.random() * 0.75 + 0.15;
    ctx.fillStyle = ['#ffd79a', '#ff9ec4', '#fbf6f0'][i % 3];
    ctx.beginPath();
    ctx.arc(Math.random() * W, Math.random() * H, Math.random() * 2.2 + 0.5, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;

  // Tờ giấy nhớ viết tay
  ctx.save();
  ctx.translate(W / 2, 640);
  ctx.rotate(-0.022);
  const nw = 880;
  const nh = 1000;
  ctx.shadowColor = 'rgba(6,1,8,0.52)';
  ctx.shadowBlur = 54;
  ctx.shadowOffsetY = 26;
  const paper = ctx.createLinearGradient(0, -nh / 2, 0, nh / 2);
  paper.addColorStop(0, '#fce4ee');
  paper.addColorStop(1, '#f8cee0');
  ctx.fillStyle = paper;
  roundRect(ctx, -nw / 2, -nh / 2, nw, nh, 18);
  ctx.fill();
  ctx.shadowColor = 'transparent';

  // Dòng kẻ ngang mảnh
  ctx.strokeStyle = 'rgba(190, 24, 93, 0.14)';
  ctx.lineWidth = 2;
  for (let y = -nh / 2 + 265; y < nh / 2 - 150; y += 64) {
    ctx.beginPath();
    ctx.moveTo(-nw / 2 + 64, y);
    ctx.lineTo(nw / 2 - 64, y);
    ctx.stroke();
  }

  // Băng keo washi mờ
  ctx.save();
  ctx.rotate(0.05);
  ctx.fillStyle = 'rgba(255, 250, 246, 0.58)';
  ctx.fillRect(-130, -nh / 2 - 28, 260, 60);
  ctx.restore();

  ctx.textAlign = 'center';
  ctx.fillStyle = '#8b184a';
  ctx.font = 'italic 700 66px "Cormorant Garamond", Georgia, serif';
  ctx.fillText('Lưu bút 2027 gửi Khôi 💌', 0, -nh / 2 + 122);

  // Chip cảm xúc
  ctx.font = '600 34px "Be Vietnam Pro", sans-serif';
  const chipW = Math.min(nw - 120, ctx.measureText(note.mood).width + 72);
  ctx.fillStyle = 'rgba(255, 253, 251, 0.92)';
  roundRect(ctx, -chipW / 2, -nh / 2 + 160, chipW, 64, 32);
  ctx.fill();
  ctx.fillStyle = '#be185d';
  ctx.fillText(note.mood, 0, -nh / 2 + 204);

  // Lời nhắn viết tay Mali
  ctx.textAlign = 'left';
  ctx.fillStyle = '#461b30';
  let size = 44;
  let lines: string[] = [];
  const maxW = nw - 140;
  const message = note.message || '(Phương chỉ gửi cảm xúc thôi nè 🩷)';
  for (; size >= 26; size -= 2) {
    ctx.font = `500 ${size}px "Mali", "Be Vietnam Pro", sans-serif`;
    lines = wrapLines(ctx, message, maxW);
    if (lines.length * size * 1.48 <= 550) break;
  }
  const lh = size * 1.48;
  lines.slice(0, 20).forEach((l, i) => ctx.fillText(l, -nw / 2 + 70, -nh / 2 + 312 + i * lh));

  // Chữ ký Dancing Script
  ctx.textAlign = 'right';
  ctx.fillStyle = '#be185d';
  ctx.font = '700 66px "Dancing Script", cursive';
  ctx.fillText(`— ${note.author}`, nw / 2 - 64, nh / 2 - 90);
  ctx.font = '500 26px "Be Vietnam Pro", sans-serif';
  ctx.fillStyle = '#9b5b78';
  ctx.fillText(formatDateVi(note.createdAt), nw / 2 - 64, nh / 2 - 42);

  // Ghim hồng
  ctx.fillStyle = '#d12e6e';
  ctx.beginPath();
  ctx.arc(nw / 2 - 70, -nh / 2 + 52, 17, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffd79a';
  ctx.font = '500 32px "Be Vietnam Pro", sans-serif';
  ctx.fillText('💌 Happy New Year 2027 • Khôi ✈ Mỹ Phương 🩷', W / 2, H - 68);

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
