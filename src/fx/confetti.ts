import confetti from 'canvas-confetti';

const PALETTE = ['#ff9ec4', '#ec4899', '#ffd79a', '#fff5ec', '#e9c6ff'];

const prefersReducedMotion = () =>
  typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

/** Màn pháo giấy rực rỡ khi chốt kèo 2027 */
export function burstCelebrationConfetti() {
  if (prefersReducedMotion()) return;
  const base = { colors: PALETTE, disableForReducedMotion: true };
  confetti({ ...base, particleCount: 75, spread: 86, startVelocity: 44, origin: { x: 0.5, y: 0.55 } });
  window.setTimeout(() => {
    confetti({ ...base, particleCount: 42, angle: 60, spread: 58, startVelocity: 42, origin: { x: 0.14, y: 0.65 } });
    confetti({ ...base, particleCount: 42, angle: 120, spread: 58, startVelocity: 42, origin: { x: 0.86, y: 0.65 } });
  }, 260);
  window.setTimeout(() => {
    confetti({ ...base, particleCount: 44, spread: 96, startVelocity: 32, scalar: 1.05, origin: { x: 0.5, y: 0.36 } });
  }, 560);
}
