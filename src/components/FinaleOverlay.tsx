import { motion } from 'framer-motion';
import { ArrowLeft, RotateCcw, Sparkles } from 'lucide-react';
import { StepBadge } from './StepBadge';

interface FinaleOverlayProps {
  onReplay: () => void;
  onMoreFireworks: () => void;
  onBack: () => void;
}

/**
 * Bước 4/4: Lớp giao diện tối giản cho Grand Finale:
 * - Đặt thanh Bước 4/4 sát mép trên (top-3 / top-4) để KHÔNG bao giờ che rãnh đầu Trái Tim 3D hay đầu Phương
 * - Lời chúc 2 dòng sang trọng, KHÔNG rớt chữ mồ côi
 */
export function FinaleOverlay({ onReplay, onMoreFireworks, onBack }: FinaleOverlayProps) {
  return (
    <section className="pointer-events-none fixed inset-0 z-20 flex flex-col items-center justify-between pt-3 sm:pt-4">
      <div className="pointer-events-auto flex flex-col items-center px-4">
        <StepBadge step={4} />
      </div>

      {/* Nền gradient mờ tối nhẹ sau lời chúc 2 dòng & cụm nút đáy */}
      <motion.div
        data-no-sky
        initial={{ opacity: 0, y: 18 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 1.85, duration: 0.85, ease: [0.22, 1, 0.36, 1] }}
        className="pointer-events-auto flex w-full flex-col items-center bg-gradient-to-t from-[#08030c]/92 via-[#08030c]/62 to-transparent px-4 pb-5 pt-10 text-center sm:pb-7"
      >
        <p
          className="font-ui text-[11px] font-semibold uppercase tracking-[0.28em] text-champagne sm:text-xs"
          style={{ textShadow: '0 2px 10px rgba(8, 3, 12, 0.95)' }}
        >
          HAPPY NEW YEAR 2027
        </p>
        <p
          className="mt-1 max-w-2xl pb-1 font-serif text-xl font-semibold italic leading-[1.25] tracking-wide text-paper sm:text-[1.8rem]"
          style={{ textShadow: '0 2px 16px rgba(8, 3, 12, 0.95)' }}
        >
          <span className="whitespace-nowrap">Nguyễn Mỹ Phương</span> —{' '}
          <span className="whitespace-nowrap">Người đẹp của tui 🩷</span>
        </p>

        {/* Gợi ý cực mảnh dễ đọc ngay trên cụm nút đáy */}
        <p className="mt-2 rounded-full border border-white/15 bg-black/45 px-3.5 py-1 font-ui text-[11px] font-medium tracking-wide text-paper/95 backdrop-blur-md sm:text-xs">
          ✨ Chạm bầu trời bắn pháo hoa 3D · Chạm vườn đáy trồng thêm cẩm tú cầu hồng 💐
        </p>

        <div className="mt-2.5 flex flex-wrap items-center justify-center gap-2">
          <button
            type="button"
            onClick={onReplay}
            className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-full border border-white/18 bg-black/45 px-3.5 py-2 font-ui text-xs font-medium text-paper/95 backdrop-blur-md transition hover:border-champagne/45 hover:bg-black/60 active:scale-[0.97]"
          >
            <RotateCcw className="h-3.5 w-3.5 text-champagne" strokeWidth={1.8} />
            <span>Phát lại hội tụ</span>
          </button>

          <button
            type="button"
            onClick={onMoreFireworks}
            className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-full border border-white/18 bg-black/45 px-3.5 py-2 font-ui text-xs font-medium text-paper/95 backdrop-blur-md transition hover:border-champagne/45 hover:bg-black/60 active:scale-[0.97]"
          >
            <Sparkles className="h-3.5 w-3.5 text-blush" strokeWidth={1.8} />
            <span>Pháo hoa 3D 🎆</span>
          </button>

          <button
            type="button"
            onClick={onBack}
            className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-full border border-white/18 bg-black/45 px-3.5 py-2 font-ui text-xs font-medium text-paper/95 backdrop-blur-md transition hover:border-champagne/45 hover:bg-black/60 active:scale-[0.97]"
          >
            <ArrowLeft className="h-3.5 w-3.5 text-champagne" strokeWidth={1.8} />
            <span>Quay lại xem thiệp</span>
          </button>
        </div>
      </motion.div>
    </section>
  );
}
