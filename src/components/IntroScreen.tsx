import { Sparkles } from 'lucide-react';
import { audioEngine } from '../audio/audioEngine';
import { useCountdown } from '../hooks/useCountdown';
import { BlurFade } from './ui/BlurFade';
import { ShimmerButton } from './ui/ShimmerButton';

const pad = (n: number) => String(n).padStart(2, '0');

/**
 * Màn mở đầu chuẩn taste-skill: tên Nguyễn Mỹ Phương nổi bật làm tâm điểm (gradient kem–hồng–champagne
 * trên vầng nền mờ tối không viền), nhường giữa cho chữ 2026 → 2027 3D WebGL, đáy là đồng hồ & 1 nút duy nhất.
 */
export function IntroScreen({ onIgnite }: { onIgnite: () => void }) {
  const { done, days, hours, minutes, seconds } = useCountdown();
  const units = [
    ...(days > 0 ? [{ v: days, l: 'Ngày' }] : []),
    { v: hours, l: 'Giờ' },
    { v: minutes, l: 'Phút' },
    { v: seconds, l: 'Giây' },
  ];

  return (
    <section className="pointer-events-none flex min-h-[100dvh] flex-col items-center justify-between px-4 pb-10 pt-10 text-center sm:pb-12 sm:pt-14">
      {/* Đầu màn hình: Vầng sáng nền mờ tối nhẹ (không đóng hộp) giúp tên & ngày nổi bật bần bật khỏi cánh hoa/pháo hoa */}
      <div
        className="relative px-8 py-4 sm:px-14 sm:py-5"
        style={{
          background:
            'radial-gradient(ellipse 68% 66% at 50% 50%, rgba(9, 4, 16, 0.8) 0%, rgba(9, 4, 16, 0.44) 56%, rgba(9, 4, 16, 0) 100%)',
        }}
      >
        <BlurFade delay={0.05}>
          <p
            className="font-script text-2xl font-bold tracking-wider text-champagne sm:text-[1.85rem]"
            style={{ textShadow: '0 2px 14px rgba(8, 2, 14, 0.95)' }}
          >
            01 · 01 · 2027
          </p>
        </BlurFade>
        <BlurFade delay={0.16}>
          <h1
            className="mt-1 whitespace-nowrap bg-gradient-to-r from-[#fff9fc] via-[#ffd6e8] to-[#ffe4a3] bg-clip-text pb-1 font-serif text-[clamp(2.1rem,8.4vw,3.75rem)] font-bold italic leading-[1.15] tracking-wide text-transparent sm:text-5xl md:text-6xl"
            style={{
              filter:
                'drop-shadow(0 2px 5px rgba(8, 2, 14, 0.95)) drop-shadow(0 4px 20px rgba(8, 2, 14, 0.95))',
            }}
          >
            Nguyễn Mỹ Phương
          </h1>
        </BlurFade>
      </div>

      {/* Khoảng thở ở giữa để chữ 2026 → 2027 GPU & bướm 3D tỏa sáng nguyên vẹn */}
      <div className="flex-1" aria-hidden />

      {/* Đáy màn hình: Đếm ngược tinh gọn + Nút Thắp sáng 2027 */}
      <div className="pointer-events-auto flex flex-col items-center">
        <BlurFade delay={0.3}>
          {done ? (
            <p
              className="pb-1 font-serif text-2xl font-semibold italic leading-[1.15] text-champagne sm:text-3xl"
              style={{ textShadow: '0 2px 14px rgba(8, 2, 14, 0.9)' }}
            >
              Happy New Year 2027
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
        </BlurFade>

        <BlurFade delay={0.44} className="mt-6">
          <ShimmerButton
            data-no-sky
            // Mở khóa nhạc ĐỒNG BỘ trực tiếp trong cử chỉ chạm cho iOS Safari & Android Chrome
            onPointerDown={() => audioEngine.startSync()}
            onClick={onIgnite}
            className="whitespace-nowrap px-8 py-3.5 text-sm sm:px-9 sm:py-4 sm:text-base"
          >
            <Sparkles className="h-4 w-4 text-champagne" strokeWidth={1.8} />
            <span>Thắp sáng 2027 ✨</span>
          </ShimmerButton>
        </BlurFade>
      </div>
    </section>
  );
}
