import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { ArrowLeft, RotateCcw, Sparkles } from 'lucide-react';
import type { PortraitBlendMode } from './WebGLStage';

interface FinaleOverlayProps {
  portraitMode: PortraitBlendMode;
  portraitReady: boolean;
  onToggleMode: () => void;
  onReplay: () => void;
  onBack: () => void;
}

/**
 * Lớp giao diện tối giản cho Grand Finale:
 * - Nhường 100% tâm khung hình cho 80.000+ hạt pixel chân dung 3D + bướm + pháo bông 3D
 * - Phía dưới chỉ có 1 dòng lời chúc mỏng Cormorant Garamond + 3 nút kính siêu gọn
 */
export function FinaleOverlay({
  portraitMode,
  portraitReady,
  onToggleMode,
  onReplay,
  onBack,
}: FinaleOverlayProps) {
  const [showHint, setShowHint] = useState(true);

  useEffect(() => {
    const id = window.setTimeout(() => setShowHint(false), 4800);
    return () => clearTimeout(id);
  }, []);

  return (
    <section className="pointer-events-none fixed inset-0 z-20 flex flex-col items-center justify-between px-4 pb-6 pt-16 sm:pb-8">
      {/* Gợi ý tương tác cực nhẹ ở trên, tự tan biến sau 4.8s */}
      <div className="min-h-[2rem]">
        <AnimatePresence>
          {showHint && (
            <motion.p
              initial={{ opacity: 0, y: -6 }}
              animate={{ opacity: 0.72, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.6 }}
              className="font-ui text-[11px] tracking-wide text-paper/75 sm:text-xs"
            >
              Chạm vuốt để lướt hạt 3D · Kéo nhẹ xoay góc nhìn
            </motion.p>
          )}
        </AnimatePresence>
      </div>

      {/* Đáy màn hình: 1 dòng lời chúc phát sáng nhẹ + 3 nút kính tinh gọn */}
      <motion.div
        data-no-sky
        initial={{ opacity: 0, y: 18 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 1.5, duration: 0.9, ease: [0.22, 1, 0.36, 1] }}
        className="pointer-events-auto flex w-full max-w-2xl flex-col items-center text-center"
      >
        <p
          className="pb-1 font-serif text-xl font-semibold italic leading-[1.25] tracking-wide text-paper/95 sm:text-[1.7rem]"
          style={{ textShadow: '0 2px 20px rgba(255, 216, 138, 0.32)' }}
        >
          Happy New Year 2027, Nguyễn Mỹ Phương — Golden Hour của tui 🩷
        </p>

        <div className="mt-3.5 flex flex-wrap items-center justify-center gap-2">
          <button
            type="button"
            onClick={onReplay}
            className="glass-surface inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-3.5 py-2 font-ui text-xs font-medium text-paper/95 transition hover:border-champagne/40 active:scale-[0.97]"
          >
            <RotateCcw className="h-3.5 w-3.5 text-champagne" strokeWidth={1.8} />
            <span>Phát lại hội tụ</span>
          </button>

          <button
            type="button"
            onClick={onToggleMode}
            disabled={!portraitReady}
            title={portraitReady ? 'Chuyển giữa Hạt Pixel 3D và Ảnh Gốc Sắc Nét' : 'Đang chờ thêm public/art/phuong-particle-portrait.png'}
            className="glass-surface inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-3.5 py-2 font-ui text-xs font-medium text-paper/95 transition hover:border-champagne/40 active:scale-[0.97] disabled:opacity-50"
          >
            <Sparkles className="h-3.5 w-3.5 text-blush" strokeWidth={1.8} />
            <span>{portraitMode === 'particles' ? 'Hạt Pixel 3D ✨' : 'Ảnh Gốc Sắc Nét 🌹'}</span>
          </button>

          <button
            type="button"
            onClick={onBack}
            className="glass-surface inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-3.5 py-2 font-ui text-xs font-medium text-paper/90 transition hover:border-champagne/40 active:scale-[0.97]"
          >
            <ArrowLeft className="h-3.5 w-3.5 text-champagne" strokeWidth={1.8} />
            <span>Quay lại xem thiệp</span>
          </button>
        </div>
      </motion.div>
    </section>
  );
}
