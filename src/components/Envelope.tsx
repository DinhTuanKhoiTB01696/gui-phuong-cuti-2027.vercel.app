import { useState } from 'react';
import { motion } from 'framer-motion';
import { MailOpen } from 'lucide-react';
import { burstEnvelopeConfetti } from '../fx/confetti';
import { BlurFade } from './ui/BlurFade';
import { PaperGrain } from './ui/PaperGrain';
import { ShimmerButton } from './ui/ShimmerButton';

const STACK_OFFSETS = [
  { rot: -5, x: -12, y: -125, bg: '#f8dce7' },
  { rot: 4, x: 10, y: -116, bg: '#fdf4e7' },
  { rot: -2.5, x: -5, y: -106, bg: '#f9e3ec' },
  { rot: 2, x: 4, y: -96, bg: '#fef7f0' },
  { rot: 0, x: 0, y: -88, bg: '#fbf6f0' },
];

export function Envelope({ onOpened }: { onOpened: () => void }) {
  const [open, setOpen] = useState(false);

  const handleOpen = () => {
    if (open) return;
    setOpen(true);
    burstEnvelopeConfetti();
    window.setTimeout(onOpened, 1650);
  };

  return (
    <section className="flex min-h-[100dvh] flex-col items-center justify-center px-5 py-20 text-center">
      <BlurFade delay={0.05}>
        <p className="font-script text-2xl text-champagne/90">01 · 01 · 2027</p>
        <h2 className="mt-1 font-serif text-3xl font-semibold italic leading-snug text-paper sm:text-5xl">
          Mở phong bì đầu năm gửi Nguyễn Mỹ Phương 💌
        </h2>
        <p className="mt-2 font-ui text-xs tracking-wide text-blush/80 sm:text-sm">
          Bên trong là 5 tấm bưu thiếp 2 mặt viết riêng cho bà
        </p>
      </BlurFade>

      <BlurFade delay={0.22} className="mt-16 sm:mt-20">
        <motion.button
          type="button"
          data-no-sky
          onClick={handleOpen}
          whileHover={open ? undefined : { y: -4, rotate: -0.6 }}
          whileTap={open ? undefined : { scale: 0.98 }}
          transition={{ type: 'spring', stiffness: 260, damping: 20 }}
          aria-label="Mở phong bì đầu năm"
          className="envelope-stage block text-left"
        >
          <div className="env-body">
            {/* Mặt lưng phong bì */}
            <div className="env-back-panel overflow-hidden">
              <PaperGrain opacity={0.055} />
            </div>

            {/* Xấp 5 tấm bưu thiếp trượt mượt lên bằng spring physics */}
            <div className="pointer-events-none absolute inset-x-[7%] bottom-[12%] top-[10%] z-[2]">
              {STACK_OFFSETS.map((card, i) => {
                const isTop = i === STACK_OFFSETS.length - 1;
                return (
                  <motion.div
                    key={i}
                    initial={{ y: 0, x: 0, rotate: 0, opacity: isTop ? 1 : 0.9 }}
                    animate={
                      open
                        ? { y: card.y, x: card.x, rotate: card.rot, opacity: 1 }
                        : { y: i * -1.2, x: 0, rotate: (i - 2) * 0.4, opacity: isTop ? 1 : 0.92 }
                    }
                    transition={{
                      type: 'spring',
                      stiffness: 118,
                      damping: 15,
                      delay: open ? 0.34 + i * 0.055 : 0,
                    }}
                    className="absolute inset-0 overflow-hidden rounded-xl border border-[#e6c4d2]/75 shadow-[0_10px_24px_-12px_rgba(78,20,48,0.35)]"
                    style={{ background: card.bg }}
                  >
                    <PaperGrain opacity={0.045} />
                    {isTop && (
                      <div className="relative z-10 flex h-full flex-col items-center justify-center px-4 text-center">
                        <span className="font-charm text-base text-[#be185d] sm:text-lg">Happy New Year</span>
                        <span className="font-serif text-4xl font-bold leading-none text-[#831843] sm:text-[2.7rem]">
                          2027
                        </span>
                        <span className="mt-1 font-script text-xl text-[#be185d]">gửi Mỹ Phương 🩷</span>
                      </div>
                    )}
                  </motion.div>
                );
              })}
            </div>

            {/* Nếp gấp tam giác hai bên & mặt trước phong bì */}
            <div className="env-fold-left" />
            <div className="env-fold-right" />
            <div className="env-pocket">
              <PaperGrain opacity={0.055} />
              <span className="absolute bottom-3.5 right-5 font-script text-lg text-[#a3265d] sm:text-xl">
                To: Nguyễn Mỹ Phương 🩷
              </span>
            </div>

            {/* Nắp phong bì gập mở 3D rotateX(180deg) */}
            <motion.div
              className="env-flap-3d"
              style={{ zIndex: open ? 1 : 6 }}
              initial={{ rotateX: 0 }}
              animate={{ rotateX: open ? 180 : 0 }}
              transition={{ type: 'spring', stiffness: 120, damping: 16 }}
            >
              <div className="env-flap-outer">
                <PaperGrain opacity={0.05} />
              </div>
              <div className="env-flap-inner">
                <PaperGrain opacity={0.04} />
              </div>
            </motion.div>

            {/* Dấu sáp trái tim đỏ hồng dập nổi */}
            <motion.div
              className="wax-seal-real"
              animate={
                open
                  ? { opacity: 0, scale: 0.45, rotate: -26, y: -12 }
                  : { opacity: 1, scale: [1, 1.045, 1], rotate: 0, y: 0 }
              }
              transition={
                open
                  ? { duration: 0.34, ease: 'easeOut' }
                  : { duration: 2.8, repeat: Infinity, ease: 'easeInOut' }
              }
            >
              <span className="text-2xl text-[#ffe4ef] drop-shadow-[0_1px_1px_rgba(64,5,32,0.5)]">❤</span>
            </motion.div>
          </div>
        </motion.button>
      </BlurFade>

      <BlurFade delay={0.38} className="mt-12">
        <ShimmerButton data-no-sky onClick={handleOpen} disabled={open} className="px-7 py-3.5 text-sm sm:text-base">
          <MailOpen className="h-4 w-4 text-champagne" />
          <span>{open ? 'Đang rút 5 tấm bưu thiếp... ✨' : 'Mở phong bì đầu năm 💌'}</span>
        </ShimmerButton>
      </BlurFade>
    </section>
  );
}
