import { useState } from 'react';
import { Heart, Sparkles } from 'lucide-react';
import { emojiRain } from '../fx/emojiRain';
import { PaperGrain } from './ui/PaperGrain';
import { RichText } from './RichText';
import { ShimmerButton } from './ui/ShimmerButton';

interface BlessingCardProps {
  onHeartFireworks: () => void;
  onOpenFinale: () => void;
}

/** Mục 2: Thẻ Hồng Ân 2027 — Lời Chúa Công giáo ngày 01/01 (Ds 6,24-26 & Gv 3,11) */
export function BlessingCard({ onHeartFireworks, onOpenFinale }: BlessingCardProps) {
  const [blessed, setBlessed] = useState(false);

  const handleAmen = () => {
    setBlessed(true);
    onHeartFireworks();
    emojiRain.spawn(window.innerWidth / 2, window.innerHeight * 0.45, 5);
  };

  return (
    <article
      data-no-sky
      className="paper-card relative mx-auto w-full max-w-2xl overflow-hidden rounded-[24px] text-ink"
    >
      <PaperGrain opacity={0.045} />

      {/* Viền mờ hoa pháo hoa từ /art/card-bg-fireworks.jpg */}
      <div className="relative h-28 w-full overflow-hidden sm:h-36">
        <img
          src="/art/card-bg-fireworks.jpg"
          alt=""
          aria-hidden
          draggable={false}
          className="h-full w-full object-cover object-center"
        />
        <div
          className="absolute inset-0 bg-gradient-to-b from-[#120614]/25 via-transparent to-[#fbf6f0]"
          aria-hidden
        />
        <div className="absolute bottom-3 left-6 right-6 flex items-baseline justify-between">
          <h2 className="pb-1 font-serif text-3xl font-semibold italic leading-[1.15] text-[#701841] sm:text-4xl">
            Hồng Ân Đầu Năm 2027
          </h2>
          <span className="font-script text-xl font-bold text-[#a9245d]">01 · 01</span>
        </div>
      </div>

      <div className="relative z-10 px-6 pb-8 pt-4 sm:px-9 sm:pb-10">
        <blockquote className="verse-box">
          <p className="pb-1 font-serif text-xl font-semibold italic leading-[1.55] text-[#531a34] sm:text-[1.4rem]">
            “Nguyện Đức Chúa chúc lành và gìn giữ con! Nguyện Đức Chúa tươi nét mặt nhìn đến con và dủ lòng thương con!
            Nguyện Đức Chúa ghé mắt nhìn và ban bình an cho con!”
          </p>
          <footer className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-[#e4c6a4]/60 pt-2.5">
            <span className="font-serif text-base italic text-[#7a4b2a]">
              “Mọi sự Người làm ra đều tốt đẹp đúng thời đúng buổi.” (Gv 3,11)
            </span>
            <cite className="font-serif text-base font-bold not-italic text-[#9a5514]">Sách Dân Số (Ds 6,24-26)</cite>
          </footer>
        </blockquote>

        <div className="lined-paper mt-6 text-[#402030]">
          <p>
            <RichText
              lit
              baseDelay={0.25}
              text="Tui tin việc gặp được bà cuối năm vừa qua là **sự sắp đặt thật đẹp của Chúa**. Sang năm mới 2027, tui xin tạ ơn Chúa và cầu chúc **Nguyễn Mỹ Phương** cùng gia đình luôn mạnh khỏe, **bình an trong tâm hồn** và mọi dự định đều được Chúa chúc lành. Amen 🤍."
            />
          </p>
        </div>

        <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-dashed border-[#ddb4c7] pt-5">
          <p className="font-script text-3xl font-bold text-[#b82266]">— Khôi 🤍</p>

          <div className="flex flex-wrap items-center gap-2.5">
            <ShimmerButton onClick={handleAmen} className="whitespace-nowrap px-5 py-2.5 text-sm">
              <Heart className="h-4 w-4 text-champagne" strokeWidth={1.8} />
              <span>Amen • Thả pháo hoa bình an 🤍</span>
            </ShimmerButton>

            {blessed && (
              <button
                type="button"
                onClick={onOpenFinale}
                className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-full border border-[#cfa1b7] bg-white px-4 py-2.5 font-ui text-xs font-semibold text-[#881647] transition hover:bg-[#fdf3f7]"
              >
                <Sparkles className="h-3.5 w-3.5 text-[#b82266]" strokeWidth={1.8} />
                <span>Mở bất ngờ ánh sáng ✨</span>
              </button>
            )}
          </div>
        </div>
      </div>
    </article>
  );
}
