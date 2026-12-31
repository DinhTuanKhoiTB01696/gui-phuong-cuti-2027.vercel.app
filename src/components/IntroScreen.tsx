import { Sparkles } from 'lucide-react';
import { audioEngine } from '../audio/audioEngine';
import { useCountdown } from '../hooks/useCountdown';
import { BlurFade } from './ui/BlurFade';
import { ShimmerButton } from './ui/ShimmerButton';

const pad = (n: number) => String(n).padStart(2, '0');

export function IntroScreen({ onEnter }: { onEnter: () => void }) {
  const { done, days, hours, minutes, seconds } = useCountdown();
  const units = [
    ...(days > 0 ? [{ v: days, l: 'Ngày' }] : []),
    { v: hours, l: 'Giờ' },
    { v: minutes, l: 'Phút' },
    { v: seconds, l: 'Giây' },
  ];

  return (
    <section className="flex min-h-[100dvh] flex-col items-center justify-center px-5 py-20 text-center">
      <BlurFade delay={0.05}>
        <p className="font-script text-2xl text-champagne/90 sm:text-3xl">01 · 01 · 2027</p>
      </BlurFade>

      <BlurFade delay={0.16}>
        <p className="mt-3 font-ui text-xs font-medium uppercase tracking-[0.34em] text-blush/80">
          Món quà nhỏ đầu năm gửi
        </p>
        <h1 className="mt-2 font-serif text-4xl font-semibold italic tracking-wide text-paper sm:text-6xl">
          Nguyễn Mỹ Phương
        </h1>
      </BlurFade>

      <BlurFade delay={0.28}>
        <div className="year-foil mt-1 font-serif text-[6rem] font-bold leading-[0.92] tracking-tight sm:text-[9.5rem]">
          2027
        </div>
      </BlurFade>

      <BlurFade delay={0.42} className="mt-7">
        {done ? (
          <p className="font-serif text-3xl font-semibold italic tracking-wide text-champagne sm:text-4xl">
            HAPPY NEW YEAR 2027 ✨
          </p>
        ) : (
          <>
            <p className="mb-3.5 font-ui text-xs tracking-wide text-paper/65">
              Đếm ngược tới khoảnh khắc giao thừa 2027
            </p>
            <div className="flex items-start justify-center gap-2 sm:gap-3.5" role="timer" aria-live="off">
              {units.map((u, i) => (
                <div key={u.l} className="flex items-start gap-2 sm:gap-3.5">
                  <div className="count-box">
                    <span className="font-serif text-3xl font-bold tabular-nums text-paper sm:text-5xl">
                      {pad(u.v)}
                    </span>
                    <span className="mt-1 font-ui text-[10px] font-medium uppercase tracking-[0.2em] text-blush/75">
                      {u.l}
                    </span>
                  </div>
                  {i < units.length - 1 && (
                    <span className="pt-3 font-serif text-2xl text-champagne/45 sm:pt-4 sm:text-4xl">:</span>
                  )}
                </div>
              ))}
            </div>
          </>
        )}
      </BlurFade>

      <BlurFade delay={0.56} className="mt-10">
        <ShimmerButton
          data-no-sky
          // Gọi trực tiếp audio.play() ĐỒNG BỘ trong cả onPointerDown lẫn onClick cho iOS Safari & Android Chrome
          onPointerDown={() => audioEngine.startSync()}
          onClick={onEnter}
          className="px-8 py-4 text-base sm:px-9 sm:py-4 sm:text-lg"
        >
          <Sparkles className="h-4 w-4 text-champagne" />
          <span>Chạm để châm pháo hoa 2027 🫶</span>
        </ShimmerButton>
      </BlurFade>

      <BlurFade delay={0.68}>
        <p className="mt-4 font-ui text-xs text-paper/50">
          Bật âm lượng lên để nghe <span className="text-blush/80">golden hour</span> nha • Chạm bầu trời để bắn pháo hoa
        </p>
      </BlurFade>
    </section>
  );
}
