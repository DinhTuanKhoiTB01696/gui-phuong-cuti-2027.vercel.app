import { useRef, type PointerEvent } from 'react';
import { motion, useMotionValue, useSpring } from 'framer-motion';
import { ArrowLeft, Sparkles } from 'lucide-react';
import confetti from 'canvas-confetti';

interface FinaleOverlayProps {
  onMoreFireworks: () => void;
  onBack: () => void;
}

/**
 * Màn Kết "Mở bất ngờ ánh sáng":
 * - BỎ HẲN hạt pixel khoét lỗ / phủ nhiễu che mặt
 * - Dải ánh sáng vàng hồng mở ra bức ảnh gốc SẮC NÉT 100% của Phương ôm bó cẩm tú cầu hồng
 * - Nổi 3D nghiêng nhẹ theo chuột / ngón tay trong vầng hào quang hồng-champagne mềm mại
 * - Bên dưới có nền tối mờ nhẹ sau dòng chữ chúc & 2 nút gọn (Bắn thêm pháo hoa / Quay lại xem thiệp)
 */
export function FinaleOverlay({ onMoreFireworks, onBack }: FinaleOverlayProps) {
  const frameRef = useRef<HTMLDivElement>(null);

  const rawX = useMotionValue(0);
  const rawY = useMotionValue(0);
  const tiltX = useSpring(rawX, { stiffness: 150, damping: 20 });
  const tiltY = useSpring(rawY, { stiffness: 150, damping: 20 });

  const onPointerMove = (e: PointerEvent<HTMLDivElement>) => {
    const el = frameRef.current;
    if (!el) return;
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return;
    const rect = el.getBoundingClientRect();
    const nx = Math.min(1, Math.max(-1, ((e.clientX - rect.left) / rect.width - 0.5) * 2));
    const ny = Math.min(1, Math.max(-1, ((e.clientY - rect.top) / rect.height - 0.5) * 2));
    rawY.set(nx * 12);
    rawX.set(-ny * 8);
  };

  const resetTilt = () => {
    rawX.set(0);
    rawY.set(0);
  };

  const handleMoreFireworks = () => {
    onMoreFireworks();
    if (!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) {
      confetti({
        colors: ['#ff9ec4', '#ffd88a', '#fff5ec', '#d8b4fe'],
        particleCount: 44,
        spread: 76,
        startVelocity: 38,
        scalar: 0.9,
        origin: { x: 0.5, y: 0.52 },
      });
    }
  };

  return (
    <section className="relative z-20 flex min-h-[100dvh] flex-col items-center justify-center px-4 pb-24 pt-16 sm:pb-28">
      {/* Khối ảnh chân dung sắc nét 100% nghiêng nhẹ 3D */}
      <div
        ref={frameRef}
        data-no-sky
        onPointerMove={onPointerMove}
        onPointerLeave={resetTilt}
        onPointerUp={resetTilt}
        className="relative flex items-center justify-center"
        style={{ perspective: 1200 }}
      >
        {/* Vầng hào quang hồng-champagne mềm mại bao quanh phía sau ảnh */}
        <motion.div
          aria-hidden
          initial={{ opacity: 0, scale: 0.55 }}
          animate={{ opacity: 1, scale: [0.98, 1.04, 0.98] }}
          transition={{
            opacity: { duration: 1.1, ease: 'easeOut' },
            scale: { duration: 5.5, repeat: Infinity, ease: 'easeInOut' },
          }}
          className="portrait-aura pointer-events-none absolute -inset-12 rounded-full blur-2xl sm:-inset-16"
        />

        {/* Vệt sáng vàng hồng xoay nhẹ lúc vừa mở màn */}
        <motion.div
          aria-hidden
          initial={{ opacity: 0.85, scale: 0.4, rotate: -35 }}
          animate={{ opacity: 0, scale: 1.45, rotate: 40 }}
          transition={{ duration: 1.4, ease: [0.22, 1, 0.36, 1] }}
          className="pointer-events-none absolute h-[320px] w-[320px] rounded-full border border-champagne/40 bg-gradient-to-tr from-blush/20 via-champagne/25 to-transparent blur-md sm:h-[420px] sm:w-[420px]"
        />

        {/* Bức ảnh gốc 100% sắc nét của Nguyễn Mỹ Phương ôm bó cẩm tú cầu hồng */}
        <motion.div
          initial={{ opacity: 0, scale: 0.86, y: 18 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          transition={{ duration: 1.05, ease: [0.22, 1, 0.36, 1] }}
          style={{ rotateX: tiltX, rotateY: tiltY }}
          className="relative z-10 w-[min(82vw,360px)] will-change-transform sm:w-[min(62vw,420px)]"
        >
          <img
            src="/art/phuong-particle-portrait.png"
            alt="Nguyễn Mỹ Phương ôm bó hoa cẩm tú cầu hồng"
            draggable={false}
            className="block h-auto w-full select-none object-contain drop-shadow-[0_18px_40px_rgba(14,5,18,0.65)]"
          />
        </motion.div>
      </div>

      {/* Dòng chữ sắc nét đặt trên nền tối mờ nhẹ để không bao giờ bị chói + 2 nút gọn */}
      <motion.div
        data-no-sky
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.55, duration: 0.75, ease: [0.22, 1, 0.36, 1] }}
        className="relative z-20 mt-4 flex max-w-xl flex-col items-center text-center"
      >
        <div className="rounded-2xl border border-champagne/20 bg-[#120614]/76 px-5 py-3 shadow-lg backdrop-blur-md">
          <p className="pb-0.5 font-serif text-xl font-semibold italic leading-[1.25] tracking-wide text-paper sm:text-[1.6rem]">
            Happy New Year 2027, Nguyễn Mỹ Phương — Golden Hour của tui 🩷
          </p>
        </div>

        <div className="mt-4 flex flex-wrap items-center justify-center gap-2.5">
          <button
            type="button"
            onClick={handleMoreFireworks}
            className="glass-surface inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-4 py-2.5 font-ui text-xs font-semibold text-paper transition hover:border-champagne/45 active:scale-[0.97] sm:text-sm"
          >
            <Sparkles className="h-3.5 w-3.5 text-champagne" strokeWidth={1.8} />
            <span>🎆 Bắn thêm pháo hoa</span>
          </button>

          <button
            type="button"
            onClick={onBack}
            className="glass-surface inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-4 py-2.5 font-ui text-xs font-medium text-paper/90 transition hover:border-champagne/45 active:scale-[0.97] sm:text-sm"
          >
            <ArrowLeft className="h-3.5 w-3.5 text-champagne" strokeWidth={1.8} />
            <span>Quay lại xem thiệp</span>
          </button>
        </div>
      </motion.div>
    </section>
  );
}
