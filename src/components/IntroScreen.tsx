import { useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Sparkles } from 'lucide-react';
import confetti from 'canvas-confetti';
import { audioEngine } from '../audio/audioEngine';
import { useCountdown } from '../hooks/useCountdown';
import { BlurFade } from './ui/BlurFade';
import { PaperGrain } from './ui/PaperGrain';
import { ShimmerButton } from './ui/ShimmerButton';

const pad = (n: number) => String(n).padStart(2, '0');

interface IntroScreenProps {
  /** 'intro' hiện 2026 + nút Thắp sáng; 'celebrate' chuyển số 2026 → 2027 + hiện Phong Bì Thư */
  phase: 'intro' | 'celebrate';
  envelopeVisible: boolean;
  onIgnite: () => void;
  onOpenLetter: () => void;
}

/**
 * Màn Mở Đầu & Chuyển Giao 2026 → 2027:
 * 1) Hiện rõ số 2026 + đồng hồ đếm ngược + Nguyễn Mỹ Phương + nút "Thắp sáng 2027 ✨"
 * 2) Bấm nút → phát golden-hour.m4a đồng bộ → số 6 lật/rơi thành tia pháo, số 7 trượt lên tạo 2027 sắc nét dịu mắt
 * 3) Sau 2.5s → Phong Bì Hồng Pastel dán dấu sáp trái tim nổi lên chính giữa mời bấm mở thư!
 */
export function IntroScreen({ phase, envelopeVisible, onIgnite, onOpenLetter }: IntroScreenProps) {
  const { done, days, hours, minutes, seconds } = useCountdown();
  const [openingEnvelope, setOpeningEnvelope] = useState(false);

  const units = [
    ...(days > 0 ? [{ v: days, l: 'Ngày' }] : []),
    { v: hours, l: 'Giờ' },
    { v: minutes, l: 'Phút' },
    { v: seconds, l: 'Giây' },
  ];

  const handleIgniteClick = () => {
    audioEngine.startSync();
    // Chùm tia pháo nhỏ ngay vị trí số 6 tan biến sang số 7
    if (!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) {
      confetti({
        colors: ['#ffd88a', '#ff9ec4', '#fff5ec', '#e9c6ff'],
        particleCount: 42,
        spread: 62,
        startVelocity: 32,
        scalar: 0.85,
        origin: { x: 0.56, y: 0.42 },
      });
    }
    onIgnite();
  };

  const handleEnvelopeClick = () => {
    if (openingEnvelope) return;
    setOpeningEnvelope(true);
    if (!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) {
      confetti({
        colors: ['#ff9ec4', '#ffd88a', '#fff5ec'],
        particleCount: 46,
        spread: 68,
        startVelocity: 34,
        scalar: 0.9,
        origin: { x: 0.5, y: 0.62 },
      });
    }
    window.setTimeout(onOpenLetter, 620);
  };

  const is2027 = phase === 'celebrate';

  return (
    <section className="pointer-events-none relative flex min-h-[100dvh] flex-col items-center justify-center px-5 pb-32 pt-16 text-center sm:pb-36 sm:pt-20">
      {/* Tên người nhận & ngày */}
      <BlurFade delay={0.05}>
        <p className="font-script text-2xl text-champagne/90 sm:text-[1.75rem]">01 · 01 · 2027</p>
        <h1 className="mt-1 pb-1 font-serif text-4xl font-semibold italic leading-[1.15] tracking-wide text-paper sm:text-6xl">
          Nguyễn Mỹ Phương
        </h1>
      </BlurFade>

      {/* Số năm 2026 → 2027 sắc nét (vàng champagne ánh hồng dịu, KHÔNG cháy trắng lóa mắt) */}
      <div
        className="mt-3 flex items-baseline justify-center font-serif text-[5.4rem] font-bold leading-none tracking-tight sm:text-[8.6rem]"
        style={{ perspective: 900 }}
        aria-live="polite"
      >
        <span className="year-champagne">2</span>
        <span className="year-champagne">0</span>
        <span className="year-champagne">2</span>

        {/* Chữ số cuối: 6 rơi/lật tan đi → 7 trượt lên rạng rỡ */}
        <span className="relative inline-block w-[0.68em] text-left">
          <AnimatePresence mode="popLayout" initial={false}>
            {!is2027 ? (
              <motion.span
                key="digit-6"
                initial={{ opacity: 1, y: 0, rotateX: 0 }}
                exit={{ opacity: 0, y: 58, rotateX: -75, scale: 0.78, filter: 'blur(6px)' }}
                transition={{ duration: 0.72, ease: [0.4, 0, 0.2, 1] }}
                className="year-champagne inline-block"
              >
                6
              </motion.span>
            ) : (
              <motion.span
                key="digit-7"
                initial={{ opacity: 0, y: -62, rotateX: 70, scale: 0.72, filter: 'blur(5px)' }}
                animate={{ opacity: 1, y: 0, rotateX: 0, scale: 1, filter: 'blur(0px)' }}
                transition={{ type: 'spring', stiffness: 155, damping: 16, delay: 0.28 }}
                className="year-champagne-lit inline-block"
              >
                7
              </motion.span>
            )}
          </AnimatePresence>
        </span>
      </div>

      {/* Khu vực tương tác dưới số năm */}
      <div className="pointer-events-auto mt-6 flex min-h-[210px] flex-col items-center justify-start">
        <AnimatePresence mode="wait">
          {!is2027 ? (
            <motion.div
              key="intro-controls"
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -12 }}
              transition={{ duration: 0.45 }}
              className="flex flex-col items-center"
            >
              {done ? (
                <p className="font-serif text-xl italic text-champagne/90 sm:text-2xl">
                  Khoảnh khắc bước sang năm mới 2027 ✨
                </p>
              ) : (
                <div className="flex items-center justify-center gap-2 sm:gap-3" role="timer" aria-live="off">
                  {units.map((u, i) => (
                    <div key={u.l} className="flex items-center gap-2 sm:gap-3">
                      <div className="count-cell">
                        <span className="font-serif text-2xl font-bold tabular-nums text-paper sm:text-4xl">
                          {pad(u.v)}
                        </span>
                        <span className="mt-0.5 font-ui text-[10px] font-medium text-paper/65">{u.l}</span>
                      </div>
                      {i < units.length - 1 && <span className="font-serif text-xl text-champagne/45">:</span>}
                    </div>
                  ))}
                </div>
              )}

              <div className="mt-7">
                <ShimmerButton
                  data-no-sky
                  onPointerDown={() => audioEngine.startSync()}
                  onClick={handleIgniteClick}
                  className="whitespace-nowrap px-8 py-3.5 text-sm sm:px-9 sm:py-4 sm:text-base"
                >
                  <Sparkles className="h-4 w-4 text-champagne" strokeWidth={1.8} />
                  <span>Thắp sáng 2027 ✨</span>
                </ShimmerButton>
              </div>
            </motion.div>
          ) : (
            <motion.div
              key="celebrate-area"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="flex flex-col items-center"
            >
              {!envelopeVisible ? (
                <motion.p
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 0.92, y: 0 }}
                  transition={{ delay: 0.45, duration: 0.7 }}
                  className="mt-2 font-serif text-xl italic text-champagne/90 sm:text-2xl"
                >
                  Chúc mừng Năm Mới 2027 thật bình an & rực rỡ 🩷
                </motion.p>
              ) : (
                /* Phong Bì Hồng Pastel dán dấu sáp trái tim nổi lên ngay giữa mời bấm mở thư */
                <motion.button
                  type="button"
                  data-no-sky
                  onClick={handleEnvelopeClick}
                  disabled={openingEnvelope}
                  initial={{ opacity: 0, y: 34, scale: 0.88 }}
                  animate={
                    openingEnvelope
                      ? { opacity: 0, y: -18, scale: 1.06 }
                      : { opacity: 1, y: [0, -6, 0], scale: 1 }
                  }
                  transition={
                    openingEnvelope
                      ? { duration: 0.55, ease: 'easeInOut' }
                      : {
                          opacity: { duration: 0.65 },
                          scale: { type: 'spring', stiffness: 190, damping: 18 },
                          y: { duration: 3.2, repeat: Infinity, ease: 'easeInOut', delay: 0.6 },
                        }
                  }
                  whileHover={openingEnvelope ? undefined : { scale: 1.04 }}
                  whileTap={openingEnvelope ? undefined : { scale: 0.97 }}
                  aria-label="Chạm để mở thư đầu năm gửi Mỹ Phương"
                  className="group relative mt-1 flex flex-col items-center"
                >
                  <div
                    className="relative h-[138px] w-[224px] rounded-[14px] shadow-[0_22px_46px_-16px_rgba(0,0,0,0.75)] sm:h-[154px] sm:w-[252px]"
                    style={{ perspective: 900 }}
                  >
                    {/* Thân phong bì hồng phấn pastel */}
                    <div className="absolute inset-0 overflow-hidden rounded-[14px] bg-gradient-to-b from-[#fce3e8] to-[#f4bfd0] ring-1 ring-white/45">
                      <PaperGrain opacity={0.055} />
                    </div>

                    {/* Mé giấy kem hé lên khi mở */}
                    <motion.div
                      animate={openingEnvelope ? { y: -36 } : { y: 0 }}
                      transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
                      className="absolute inset-x-3 bottom-2 top-3 rounded-lg bg-[#faf4e8] shadow-inner"
                    />

                    {/* Nếp gấp tam giác mặt trước */}
                    <div
                      className="pointer-events-none absolute inset-0 rounded-[14px]"
                      style={{
                        background: 'linear-gradient(165deg, #fde8ec 0%, #f5c3d3 100%)',
                        clipPath: 'polygon(0 0, 50% 56%, 100% 0, 100% 100%, 0 100%)',
                      }}
                    />

                    {/* Nắp trên phong bì gập mở khi bấm */}
                    <motion.div
                      animate={openingEnvelope ? { rotateX: 165 } : { rotateX: 0 }}
                      transition={{ duration: 0.48, ease: [0.22, 1, 0.36, 1] }}
                      style={{
                        transformOrigin: 'top center',
                        background: 'linear-gradient(180deg, #fff0f3 0%, #f7cad8 100%)',
                        clipPath: 'polygon(0 0, 100% 0, 50% 100%)',
                      }}
                      className="pointer-events-none absolute inset-x-0 top-0 h-[58%] rounded-t-[14px] drop-shadow-[0_4px_6px_rgba(128,46,74,0.18)]"
                    />

                    {/* Dấu sáp trái tim đỏ hồng dập nổi */}
                    <motion.span
                      animate={openingEnvelope ? { scale: 0.3, opacity: 0 } : { scale: [1, 1.07, 1], opacity: 1 }}
                      transition={
                        openingEnvelope
                          ? { duration: 0.25 }
                          : { duration: 2.6, repeat: Infinity, ease: 'easeInOut' }
                      }
                      className="absolute left-1/2 top-[56%] z-10 grid h-11 w-11 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full bg-gradient-to-br from-[#e2558b] via-[#be2562] to-[#871242] text-base text-[#ffe8f0] shadow-[0_6px_14px_rgba(74,10,36,0.45),inset_0_1px_2px_rgba(255,228,240,0.5)] ring-2 ring-[#be2562]/30"
                    >
                      ❤
                    </motion.span>
                  </div>

                  {/* Nhãn mời gọi cực kỳ rõ ràng */}
                  <span className="glass-surface mt-4 inline-flex items-center gap-1.5 whitespace-nowrap rounded-full border-champagne/35 px-5 py-2.5 font-ui text-xs font-semibold text-paper shadow-lg transition group-hover:border-champagne/65 sm:text-sm">
                    💌 Chạm để mở thư đầu năm gửi Mỹ Phương
                  </span>
                </motion.button>
              )}
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </section>
  );
}
