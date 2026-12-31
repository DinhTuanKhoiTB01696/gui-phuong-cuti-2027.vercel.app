import { useRef, useState, type TouchEvent } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { ChevronLeft, ChevronRight, RotateCw } from 'lucide-react';
import { POSTCARDS } from '../data/postcards';
import { burstCelebrationConfetti } from '../fx/confetti';
import { emojiRain } from '../fx/emojiRain';
import { fireworks } from '../fx/fireworks';
import { ChotKeo, PostcardBack, PostcardFront } from './Postcard';
import { BlurFade } from './ui/BlurFade';
import { ShimmerButton } from './ui/ShimmerButton';
import { TiltCard3D } from './ui/TiltCard3D';

const ACCEPT_KEY = 'hny2027:accepted';

export function PostcardDeck({ onFinish }: { onFinish: () => void }) {
  const [index, setIndex] = useState(0);
  const [direction, setDirection] = useState(1);
  const [flipped, setFlipped] = useState(false);
  const [accepted, setAccepted] = useState(() => {
    try {
      return localStorage.getItem(ACCEPT_KEY) === '1';
    } catch {
      return false;
    }
  });
  const [justAccepted, setJustAccepted] = useState(false);

  const touchStart = useRef<{ x: number; y: number } | null>(null);
  const card = POSTCARDS[index];
  const total = POSTCARDS.length;

  const go = (next: number) => {
    if (next < 0 || next >= total || next === index) return;
    setDirection(next > index ? 1 : -1);
    setFlipped(false);
    setIndex(next);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  /** Hỗ trợ vuốt ngang chuyển thẻ trên mobile mà không cản cuộn dọc */
  const onTouchStart = (e: TouchEvent<HTMLDivElement>) => {
    const t = e.touches[0];
    if (t) touchStart.current = { x: t.clientX, y: t.clientY };
  };

  const onTouchEnd = (e: TouchEvent<HTMLDivElement>) => {
    const start = touchStart.current;
    touchStart.current = null;
    const t = e.changedTouches[0];
    if (!start || !t) return;
    const dx = t.clientX - start.x;
    const dy = t.clientY - start.y;
    if (Math.abs(dx) >= 54 && Math.abs(dx) > Math.abs(dy) * 1.4) {
      if (dx < 0) go(index + 1);
      else go(index - 1);
    }
  };

  const accept = () => {
    setAccepted(true);
    setJustAccepted(true);
    try {
      localStorage.setItem(ACCEPT_KEY, '1');
    } catch {
      /* ignore */
    }
    burstCelebrationConfetti();
    fireworks.celebrate();
    emojiRain.rain();
    window.setTimeout(onFinish, 3100);
  };

  const showStamp = card.interactive && accepted;

  return (
    <section className="mx-auto flex min-h-[100dvh] w-full max-w-5xl flex-col items-center px-3 pb-16 pt-20 sm:px-6">
      <BlurFade delay={0.04} className="mb-5 text-center">
        <p className="font-script text-xl text-champagne/90">01 · 01 · 2027</p>
        <p className="font-serif text-2xl font-semibold italic text-paper/95 sm:text-3xl">
          Bưu thiếp đầu năm gửi Nguyễn Mỹ Phương 💌
        </p>
      </BlurFade>

      <div data-no-sky className="w-full" onTouchStart={onTouchStart} onTouchEnd={onTouchEnd}>
        <AnimatePresence mode="wait" custom={direction}>
          <motion.div
            key={index}
            custom={direction}
            initial={{ opacity: 0, x: direction * 36, scale: 0.985 }}
            animate={{ opacity: 1, x: 0, scale: 1 }}
            exit={{ opacity: 0, x: direction * -36, scale: 0.985 }}
            transition={{ duration: 0.34, ease: [0.22, 1, 0.36, 1] }}
            className="relative w-full"
          >
            <TiltCard3D maxTilt={4} className="rounded-[26px]">
              <div className="flip-scene w-full">
                <motion.div
                  className="flip-inner"
                  animate={{ rotateY: flipped ? 180 : 0 }}
                  transition={{ type: 'spring', stiffness: 140, damping: 18, mass: 0.9 }}
                >
                  <div
                    className={`face face-front ${flipped ? 'pointer-events-none' : 'pointer-events-auto'}`}
                    aria-hidden={flipped}
                  >
                    <PostcardFront card={card}>
                      {card.interactive && <ChotKeo accepted={accepted} onAccept={accept} />}
                    </PostcardFront>
                  </div>
                  <div
                    className={`face face-back ${flipped ? 'pointer-events-auto' : 'pointer-events-none'}`}
                    aria-hidden={!flipped}
                  >
                    <PostcardBack card={card} isBackVisible={flipped}>
                      {card.interactive && <ChotKeo accepted={accepted} onAccept={accept} />}
                    </PostcardBack>
                  </div>
                </motion.div>
              </div>
            </TiltCard3D>

            {/* Con dấu hồng đóng cộp nảy spring khi chốt kèo */}
            {showStamp && (
              <motion.div
                initial={justAccepted ? { opacity: 0, scale: 2.3, rotate: -18, x: '-50%' } : { opacity: 1, scale: 1, rotate: -10, x: '-50%' }}
                animate={{ opacity: 1, scale: 1, rotate: -10, x: '-50%' }}
                transition={{ type: 'spring', stiffness: 280, damping: 15 }}
                className="approve-stamp"
                aria-live="polite"
              >
                ĐÃ DUYỆT ĐỒNG HÀNH 2027 🫶
              </motion.div>
            )}
          </motion.div>
        </AnimatePresence>

        {/* Thanh điều khiển */}
        <div className="mt-6 flex flex-col items-center gap-4">
          <ShimmerButton onClick={() => setFlipped((f) => !f)} className="px-7 py-3 text-sm sm:text-base">
            <RotateCw className={`h-4 w-4 text-champagne transition-transform duration-500 ${flipped ? 'rotate-180' : ''}`} />
            <span>{flipped ? 'Lật lại mặt trước ↺' : 'Lật mặt sau đọc thật lòng ↻'}</span>
          </ShimmerButton>

          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => go(index - 1)}
              disabled={index === 0}
              className="nav-btn"
              aria-label="Tấm trước"
            >
              <ChevronLeft className="h-5 w-5" />
            </button>

            <div className="flex items-center gap-1.5">
              {POSTCARDS.map((c, i) => (
                <button
                  key={c.no}
                  type="button"
                  onClick={() => go(i)}
                  aria-label={`Tấm ${i + 1}`}
                  className={`h-2 rounded-full transition-all duration-300 ${
                    i === index ? 'w-7 bg-gradient-to-r from-blush to-champagne' : 'w-2 bg-white/30 hover:bg-white/55'
                  }`}
                />
              ))}
            </div>

            <span className="min-w-[3.2rem] text-center font-ui text-xs font-semibold tracking-wider text-paper/85">
              {index + 1} / {total}
            </span>

            <button
              type="button"
              onClick={() => go(index + 1)}
              disabled={index === total - 1}
              className="nav-btn"
              aria-label="Tấm sau"
            >
              <ChevronRight className="h-5 w-5" />
            </button>
          </div>

          <p className="font-ui text-[11px] text-paper/45 sm:hidden">Vuốt ngang trên thiệp để chuyển tấm</p>

          {accepted && !justAccepted && (
            <button
              type="button"
              onClick={onFinish}
              className="font-ui text-sm font-medium text-champagne underline decoration-dotted underline-offset-4 transition hover:text-paper"
            >
              Tới Bảng Lưu Bút 2027 📌
            </button>
          )}
        </div>
      </div>
    </section>
  );
}
