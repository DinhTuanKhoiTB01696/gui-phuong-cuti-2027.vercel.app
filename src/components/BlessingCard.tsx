import { ArrowRight } from 'lucide-react';
import { RichText } from './RichText';
import { StepBadge } from './StepBadge';
import { PaperGrain } from './ui/PaperGrain';
import { ShimmerButton } from './ui/ShimmerButton';

/** Bước 2/4: Thẻ Hồng Ân 2027 — Lời Chúa Công giáo ngày 01/01 (Ds 6,24-26 & Gv 3,11) */
export function BlessingCard({ onNextStep }: { onNextStep: () => void }) {
  return (
    <div className="mx-auto flex w-full max-w-2xl flex-col items-center gap-3">
      <StepBadge step={2} />

      <article
        data-no-sky
        className="paper-card relative w-full overflow-hidden rounded-[24px] text-ink"
      >
        <PaperGrain opacity={0.045} />

        {/* Dải ảnh hoa pháo hoa mảnh trên đầu thẻ tạo nhịp thị giác thanh lịch */}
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

          <div className="mt-6 flex flex-wrap items-center justify-between gap-4 border-t border-dashed border-[#ddb4c7] pt-4">
            <p className="font-script text-3xl font-bold text-[#b82266]">— Khôi 🤍</p>
            <ShimmerButton onClick={onNextStep} className="whitespace-nowrap px-5 py-3 text-xs sm:px-6 sm:text-sm">
              <span>Amen 🤍 • Sang Bước 3: Chốt Kèo 2027</span>
              <ArrowRight className="h-4 w-4 text-champagne" strokeWidth={2} />
            </ShimmerButton>
          </div>
        </div>
      </article>
    </div>
  );
}
