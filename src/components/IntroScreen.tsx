import { useCountdown } from '../hooks/useCountdown';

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
    <section className="flex min-h-[100dvh] flex-col items-center justify-center px-5 py-16 text-center">
      <p className="fade-up font-round text-sm font-semibold uppercase tracking-[0.35em] text-blush/90">
        Gửi Nguyễn Mỹ Phương 🩷
      </p>
      <h1 className="fade-up mt-4 font-display text-5xl font-semibold italic leading-tight text-paper sm:text-7xl" style={{ animationDelay: '.1s' }}>
        Happy New Year
      </h1>
      <div className="fade-up year-glow font-display text-[5.5rem] font-extrabold leading-none sm:text-[9rem]" style={{ animationDelay: '.2s' }}>
        2027
      </div>

      <div className="fade-up mt-8" style={{ animationDelay: '.35s' }}>
        {done ? (
          <p className="font-display text-3xl font-semibold text-champagne sm:text-4xl">HAPPY NEW YEAR 2027 ✨</p>
        ) : (
          <>
            <p className="mb-3 font-round text-sm text-paper/70">Còn chút xíu nữa là tới giao thừa nè ⏳</p>
            <div className="flex items-start justify-center gap-2 sm:gap-4" role="timer" aria-live="off">
              {units.map((u, i) => (
                <div key={u.l} className="flex items-start gap-2 sm:gap-4">
                  <div className="count-box">
                    <span className="font-display text-3xl font-extrabold tabular-nums text-paper sm:text-5xl">{pad(u.v)}</span>
                    <span className="mt-1 font-round text-[11px] font-semibold uppercase tracking-widest text-blush/80">{u.l}</span>
                  </div>
                  {i < units.length - 1 && <span className="pt-3 font-display text-3xl text-blush/60 sm:pt-4 sm:text-4xl">:</span>}
                </div>
              ))}
            </div>
          </>
        )}
      </div>

      <button
        type="button"
        data-no-sky
        // iOS chỉ coi click/touchend là "cử chỉ kích hoạt" → phát nhạc ĐỒNG BỘ trong onClick
        onClick={onEnter}
        className="fade-up glow-button mt-10 rounded-full px-8 py-4 font-round text-lg font-bold text-white sm:text-xl"
        style={{ animationDelay: '.5s' }}
      >
        Chạm để châm pháo hoa 2027 🫶
      </button>
      <p className="fade-up mt-4 font-round text-xs text-paper/55" style={{ animationDelay: '.6s' }}>
        Bật âm lượng lên nha 🔊 • Chạm lên bầu trời để bắn pháo hoa
      </p>
    </section>
  );
}
