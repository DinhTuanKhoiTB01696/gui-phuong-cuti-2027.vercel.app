import { useRef, useState, type PointerEvent } from 'react';
import { motion } from 'framer-motion';
import { Sparkles } from 'lucide-react';
import { burstCelebrationConfetti } from '../fx/confetti';
import { emojiRain } from '../fx/emojiRain';
import { PaperGrain } from './ui/PaperGrain';
import { ShimmerButton } from './ui/ShimmerButton';

const TEASES = [
  'Ấy khoan suy nghĩ gì nữa =)))',
  'Bấm nút màu hồng kìa bà ơi',
  'Nút này đang bảo trì nha 🛠️',
  'Hông có đường lui đâu 🥺',
  'Suy nghĩ chi mệt, chốt luôn đi 🩷',
];

interface ChotKeoCardProps {
  onCelebrate3D: () => void;
  onOpenFinale: () => void;
}

/** Mục 3: 🩷 Chốt Kèo 2027 — 1 tấm thẻ tương tác vui gọn gàng (đã bỏ hoàn toàn Lưu Bút localStorage giả) */
export function ChotKeoCard({ onCelebrate3D, onOpenFinale }: ChotKeoCardProps) {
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
    const rx = Math.max(56, Math.min(130, width * 0.28));
    const ry = 38;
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

  const handleAccept = () => {
    setAccepted(true);
    burstCelebrationConfetti();
    onCelebrate3D();
    emojiRain.rain();
  };

  return (
    <article
      data-no-sky
      className="paper-card relative mx-auto w-[92vw] max-w-[520px] overflow-hidden rounded-[24px] px-6 py-8 text-center text-ink sm:px-10 sm:py-10"
    >
      <PaperGrain opacity={0.045} />

      <div className="relative z-10">
        <p className="font-script text-2xl font-bold text-[#a32158]">01 · 01 · 2027</p>
        <h2 className="mt-1 pb-1 font-serif text-3xl font-semibold italic leading-[1.2] text-[#701841] sm:text-4xl">
          Chốt Kèo 2027 🩷
        </h2>

        <p className="mt-4 font-hand text-[17px] font-medium leading-[1.8] text-[#36272b]">
          Năm 2027 tiếp tục đồng hành & đi chơi một nơi thật xa cùng tui tiếp nha người đẹp? 🥺🩷
        </p>

        {accepted ? (
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.45 }}
            className="mt-7 flex flex-col items-center gap-5"
          >
            <motion.div
              initial={{ opacity: 0, scale: 2.2, rotate: -14 }}
              animate={{ opacity: 1, scale: 1, rotate: -4 }}
              transition={{ type: 'spring', stiffness: 280, damping: 16 }}
              className="approve-stamp"
            >
              ĐÃ DUYỆT ĐỒNG HÀNH 2027 🫶
            </motion.div>

            <p className="max-w-md font-hand text-[16px] font-medium leading-relaxed text-[#7c1f47]">
              Chốt kèo rồi nha! Đọc xong nhớ nhắn cho tui cảm nhận & chúc năm mới tui đó =)))
            </p>

            <ShimmerButton onClick={onOpenFinale} className="whitespace-nowrap px-7 py-3.5 text-sm sm:text-base">
              <Sparkles className="h-4 w-4 text-champagne" strokeWidth={1.8} />
              <span>✨ Mở bất ngờ ánh sáng</span>
            </ShimmerButton>
          </motion.div>
        ) : (
          <div ref={boxRef} className="relative mt-8 flex min-h-[132px] w-full flex-col items-center">
            <div className="relative flex flex-wrap items-center justify-center gap-3.5">
              <ShimmerButton onClick={handleAccept} className="whitespace-nowrap px-7 py-3 text-sm sm:text-base">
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
            <p className="mt-6 min-h-[1.5rem] font-hand text-sm font-semibold text-[#b82266]" aria-live="polite">
              {tease}
            </p>
          </div>
        )}
      </div>
    </article>
  );
}
