import { useRef, useState, type PointerEvent } from 'react';
import { motion } from 'framer-motion';
import { ArrowRight, Sparkles } from 'lucide-react';
import { burstCelebrationConfetti } from '../fx/confetti';
import { emojiRain } from '../fx/emojiRain';
import { StepBadge } from './StepBadge';
import { PaperGrain } from './ui/PaperGrain';
import { ShimmerButton } from './ui/ShimmerButton';

const TEASES = [
  'Ấy khoan suy nghĩ gì nữa =)))',
  'Bấm nút màu hồng kìa bà ơi',
  'Nút này đang bảo trì nha 🛠️',
  'Hông có đường lui đâu 🥺',
  'Suy nghĩ chi mệt, chốt luôn đi 🩷',
];

interface PromiseAndGuestbookProps {
  onOpenFinale: () => void;
  onCelebrate3D: () => void;
}

/** Bước 3/4: Chốt Kèo 2027 gọn gàng — bấm chốt nổ confetti & mở ngay nút bước cuối phát sáng */
export function PromiseAndGuestbook({ onOpenFinale, onCelebrate3D }: PromiseAndGuestbookProps) {
  const [accepted, setAccepted] = useState(false);
  const [dodgePos, setDodgePos] = useState({ x: 0, y: 0 });
  const [tease, setTease] = useState('');

  const dodgeCount = useRef(0);
  const lastDodge = useRef(0);
  const boxRef = useRef<HTMLDivElement>(null);

  const dodge = () => {
    const now = Date.now();
    if (now - lastDodge.current < 150) return;
    lastDodge.current = now;
    const width = boxRef.current?.clientWidth ?? 280;
    const rx = Math.max(54, Math.min(130, width * 0.28));
    const ry = 36;
    setDodgePos((p) => {
      let x = 0;
      let y = 0;
      for (let tries = 0; tries < 8; tries++) {
        x = (Math.random() * 2 - 1) * rx;
        y = (Math.random() * 2 - 1) * ry;
        if (Math.hypot(x - p.x, y - p.y) >= 48) break;
      }
      return { x, y };
    });
    setTease(TEASES[dodgeCount.current++ % TEASES.length]);
  };

  const onDodgeEnter = (e: PointerEvent<HTMLButtonElement>) => {
    if (e.pointerType === 'mouse') dodge();
  };

  const onDodgeDown = (e: PointerEvent<HTMLButtonElement>) => {
    if (e.pointerType !== 'mouse') {
      e.preventDefault();
      dodge();
    }
  };

  const accept = () => {
    setAccepted(true);
    burstCelebrationConfetti();
    onCelebrate3D();
    emojiRain.rain();
  };

  return (
    <div data-no-sky className="mx-auto flex w-[92vw] max-w-[520px] flex-col items-center gap-3">
      <StepBadge step={3} />

      <section className="paper-card relative w-full overflow-hidden rounded-[24px] p-6 text-center text-ink sm:p-9">
        <PaperGrain opacity={0.045} />
        <div className="relative z-10 mx-auto max-w-xl">
          <p className="font-script text-2xl font-bold text-[#a32158]">01 · 01 · 2027</p>
          <h2 className="mt-1 pb-1 font-serif text-3xl font-semibold italic leading-[1.2] text-[#7a1846] sm:text-4xl">
            Chốt kèo 2027 nha người đẹp?
          </h2>
          <p className="mt-3 font-hand text-[16px] font-medium leading-[1.8] text-[#2f2024] sm:text-[17px]">
            Năm 2027 tiếp tục đồng hành &amp; đi chơi một nơi thật xa cùng tui tiếp nha{' '}
            <span className="whitespace-nowrap">người đẹp? 🥺🩷</span>
          </p>

          {accepted ? (
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.4 }}
              className="mt-6 flex flex-col items-center gap-4"
            >
              <motion.div
                initial={{ opacity: 0, scale: 2.1, rotate: -14 }}
                animate={{ opacity: 1, scale: 1, rotate: -4 }}
                transition={{ type: 'spring', stiffness: 280, damping: 16 }}
                className="approve-stamp"
              >
                ĐÃ DUYỆT ĐỒNG HÀNH 2027 🫶
              </motion.div>

              <p className="font-hand text-[15.5px] font-medium leading-relaxed text-[#7c1f47]">
                Chốt kèo rồi nha! Đọc xong nhớ nhắn cho tui cảm nhận & chúc năm mới tui đó =)))
              </p>

              {/* Nút phát sáng rực rỡ có mũi tên nhịp nhẹ dẫn thẳng sang Bước cuối 4/4 */}
              <motion.div
                animate={{
                  boxShadow: [
                    '0 0 18px 2px rgba(236, 72, 153, 0.35), 0 0 36px 4px rgba(255, 216, 138, 0.25)',
                    '0 0 28px 6px rgba(236, 72, 153, 0.58), 0 0 48px 10px rgba(255, 216, 138, 0.42)',
                    '0 0 18px 2px rgba(236, 72, 153, 0.35), 0 0 36px 4px rgba(255, 216, 138, 0.25)',
                  ],
                }}
                transition={{ duration: 2.2, repeat: Infinity, ease: 'easeInOut' }}
                className="mt-1 rounded-full"
              >
                <ShimmerButton
                  onClick={onOpenFinale}
                  className="whitespace-nowrap px-6 py-3.5 text-xs sm:px-7 sm:text-base"
                >
                  <Sparkles className="h-4 w-4 text-champagne" strokeWidth={1.8} />
                  <span>Bước cuối (4/4): Mở bất ngờ ánh sáng ✨</span>
                  <motion.span
                    aria-hidden
                    animate={{ x: [0, 5, 0] }}
                    transition={{ duration: 1.15, repeat: Infinity, ease: 'easeInOut' }}
                    className="inline-flex"
                  >
                    <ArrowRight className="h-4 w-4 text-champagne" strokeWidth={2.2} />
                  </motion.span>
                </ShimmerButton>
              </motion.div>
            </motion.div>
          ) : (
            <div ref={boxRef} className="relative mt-7 flex min-h-[126px] w-full flex-col items-center">
              <div className="relative flex flex-wrap items-center justify-center gap-3.5">
                <ShimmerButton onClick={accept} className="whitespace-nowrap px-7 py-3 text-sm sm:text-base">
                  Chốt đơn liền 🩷
                </ShimmerButton>
                <motion.button
                  type="button"
                  onPointerEnter={onDodgeEnter}
                  onPointerDown={onDodgeDown}
                  onClick={dodge}
                  animate={{ x: dodgePos.x, y: dodgePos.y }}
                  transition={{ type: 'spring', stiffness: 360, damping: 20 }}
                  className="whitespace-nowrap rounded-full border border-[#d99ab6] bg-white px-5 py-2.5 font-ui text-sm font-medium text-[#7c3556] shadow-sm"
                >
                  Để suy nghĩ...
                </motion.button>
              </div>
              <p className="mt-5 min-h-[1.4rem] font-hand text-sm font-semibold text-[#b82266]" aria-live="polite">
                {tease}
              </p>
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
