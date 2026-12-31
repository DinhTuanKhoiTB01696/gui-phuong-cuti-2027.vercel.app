import confetti from 'canvas-confetti';

const PALETTE = ['#ff9ec4', '#ec4899', '#ffd79a', '#fff5ec', '#e9c6ff'];

const prefersReducedMotion = () =>
  typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

/** Pháo giấy hồng phấn & vàng champagne khi mở phong bì 3D */
export function burstEnvelopeConfetti() {
  if (prefersReducedMotion()) return;
  const base = { colors: PALETTE, disableForReducedMotion: true, scalar: 0.95 };
  confetti({ ...base, particleCount: 55, spread: 72, startVelocity: 42, origin: { x: 0.5, y: 0.56 } });
  window.setTimeout(() => {
    confetti({ ...base, particleCount: 32, angle: 62, spread: 54, startVelocity: 36, origin: { x: 0.25, y: 0.6 } });
    confetti({ ...base, particleCount: 32, angle: 118, spread: 54, startVelocity: 36, origin: { x: 0.75, y: 0.6 } });
  }, 220);
}

/** Màn pháo giấy rực rỡ cho nút "Chốt đơn liền 🩷" ở Tấm 5 */
export function burstCelebrationConfetti() {
  if (prefersReducedMotion()) return;
  const base = { colors: PALETTE, disableForReducedMotion: true };
  confetti({ ...base, particleCount: 80, spread: 88, startVelocity: 46, origin: { x: 0.5, y: 0.55 } });
  window.setTimeout(() => {
    confetti({ ...base, particleCount: 45, angle: 60, spread: 60, startVelocity: 44, origin: { x: 0.12, y: 0.65 } });
    confetti({ ...base, particleCount: 45, angle: 120, spread: 60, startVelocity: 44, origin: { x: 0.88, y: 0.65 } });
  }, 260);
  window.setTimeout(() => {
    confetti({ ...base, particleCount: 50, spread: 100, startVelocity: 34, scalar: 1.1, origin: { x: 0.5, y: 0.35 } });
  }, 600);
}

/** Pháo giấy nhẹ từ vị trí nút "Dán lên bảng lưu bút 📌" */
export function burstNoteConfetti(clientX: number, clientY: number) {
  if (prefersReducedMotion()) return;
  const x = Math.min(0.95, Math.max(0.05, clientX / window.innerWidth));
  const y = Math.min(0.92, Math.max(0.08, clientY / window.innerHeight));
  confetti({
    colors: PALETTE,
    particleCount: 46,
    spread: 68,
    startVelocity: 34,
    scalar: 0.9,
    origin: { x, y },
    disableForReducedMotion: true,
  });
}
