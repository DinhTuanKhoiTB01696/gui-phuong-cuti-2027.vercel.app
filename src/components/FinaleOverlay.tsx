import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { ArrowLeft, RotateCcw, Sparkles } from 'lucide-react';

interface FinaleOverlayProps {
  onReplay: () => void;
  onMoreFireworks: () => void;
  onBack: () => void;
}

/**
 * Lớp giao diện tối giản cho Grand Finale:
 * - Nhường trọn tâm khung hình cho chân dung 100% sắc nét nổi khối trong không gian 3D & vầng hào quang bụi sao viền ngoài
 * - Phía dưới có dải gradient mờ tối cực nhẹ sau dòng chữ chúc để đọc rõ ràng, không trùng màu vào bó hoa
 */
export function FinaleOverlay({ onReplay, onMoreFireworks, onBack }: FinaleOverlayProps) {
  const [showHint, setShowHint] = useState(true);

  useEffect(() => {
    const id = window.setTimeout(() => setShowHint(false), 4800);
    return () => clearTimeout(id);
  }, []);

  return (
    <section className="pointer-events-none fixed inset-0 z-20 flex flex-col items-center justify-between pt-16">
      <div className="min-h-[2rem] px-4">
        <AnimatePresence>
          {showHint && (
            <motion.p
              initial={{ opacity: 0, y: -6 }}
              animate={{ opacity: 0.78, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.6 }}
              className="font-ui text-[11px] tracking-wide text-paper/80 sm:text-xs"
            >
              Chạm vuốt đẩy dải sao 3D · Kéo nhẹ xoay góc nhìn
            </motion.p>
          )}
        </AnimatePresence>
      </div>

      {/* Nền gradient mờ tối cực nhẹ sau chữ để đọc rõ, không trùng vào bó cẩm tú cầu */}
      <motion.div
        data-no-sky
        initial={{ opacity: 0, y: 18 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 1.9, duration: 0.85, ease: [0.22, 1, 0.36, 1] }}
        className="pointer-events-auto flex w-full flex-col items-center bg-gradient-to-t from-[#08030c]/90 via-[#08030c]/58 to-transparent px-4 pb-6 pt-12 text-center sm:pb-8"
      >
        <p
          className="max-w-2xl pb-1 font-serif text-xl font-semibold italic leading-[1.25] tracking-wide text-paper sm:text-[1.7rem]"
          style={{ textShadow: '0 2px 14px rgba(8, 3, 12, 0.85)' }}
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
            onClick={onMoreFireworks}
            className="glass-surface inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-3.5 py-2 font-ui text-xs font-medium text-paper/95 transition hover:border-champagne/40 active:scale-[0.97]"
          >
            <Sparkles className="h-3.5 w-3.5 text-blush" strokeWidth={1.8} />
            <span>Pháo hoa 3D 🎆</span>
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
