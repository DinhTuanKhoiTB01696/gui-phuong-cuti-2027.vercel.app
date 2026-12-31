import { ArrowRight } from 'lucide-react';
import { StepBadge } from './StepBadge';
import { PaperGrain } from './ui/PaperGrain';
import { ShimmerButton } from './ui/ShimmerButton';

/**
 * Bước 2/4: Thẻ Hồng Ân Đầu Năm 2027 (Ds 6,24-26 & Gv 3,11)
 * - Đã xóa sạch nền vàng chói mặc định của thẻ <mark>
 * - Nhấn nhá tinh tế bằng chữ đậm hồng rượu (#9d174d) + nền hồng phấn siêu dịu & khóa whitespace-nowrap không bao giờ ngắt dòng tên
 * - Đồng bộ Cormorant Garamond cho tiêu đề/Kinh Thánh & Mali viết tay cho lời chúc của Khôi
 */
export function BlessingCard({ onNextStep }: { onNextStep: () => void }) {
  return (
    <div className="mx-auto flex w-[92vw] max-w-2xl flex-col items-center gap-2.5">
      <StepBadge step={2} />

      <article
        data-no-sky
        className="paper-card relative w-full overflow-hidden rounded-[24px] text-ink"
      >
        <PaperGrain opacity={0.045} />

        {/* Dải ảnh hoa pháo hoa mảnh trên đầu thẻ */}
        <div className="relative h-24 w-full overflow-hidden sm:h-28">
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
          <div className="absolute bottom-2.5 left-6 right-6 flex items-baseline justify-between">
            <h2 className="pb-1 font-serif text-2xl font-semibold italic leading-[1.15] text-[#701841] sm:text-4xl">
              Hồng Ân Đầu Năm 2027
            </h2>
            <span className="font-script text-xl font-bold text-[#a9245d]">01 · 01</span>
          </div>
        </div>

        <div className="relative z-10 px-5 pb-6 pt-3 sm:px-8 sm:pb-7">
          <blockquote className="verse-box">
            <p className="pb-1 font-serif text-lg font-semibold italic leading-[1.55] text-[#531a34] sm:text-[1.32rem]">
              “Nguyện Đức Chúa chúc lành và gìn giữ con! Nguyện Đức Chúa tươi nét mặt nhìn đến con và dủ lòng thương con!
              Nguyện Đức Chúa ghé mắt nhìn và ban bình an cho con!”
            </p>
            <footer className="mt-2.5 flex flex-wrap items-center justify-between gap-2 border-t border-[#e4c6a4]/60 pt-2">
              <span className="font-serif text-[15px] italic text-[#7a4b2a] sm:text-base">
                “Mọi sự Người làm ra đều tốt đẹp đúng thời đúng buổi.” (Gv 3,11)
              </span>
              <cite className="font-serif text-[15px] font-bold not-italic text-[#9a5514] sm:text-base">
                Sách Dân Số (Ds 6,24-26)
              </cite>
            </footer>
          </blockquote>

          {/* Đoạn lời chúc viết tay Mali hài hòa — ZERO highlight vàng chói, CẤM ngắt dòng tên người */}
          <p className="mt-5 font-hand text-[15.5px] font-medium leading-[1.85] text-[#3a242c]">
            Tui tin việc gặp được bà cuối năm vừa qua là{' '}
            <span className="whitespace-nowrap rounded bg-[#fde7f0]/80 px-1.5 py-0.5 font-semibold text-[#9d174d]">
              sự sắp đặt thật đẹp của Chúa
            </span>
            . Sang năm mới 2027, tui xin tạ ơn Chúa và cầu chúc{' '}
            <span className="whitespace-nowrap rounded bg-[#fde7f0]/80 px-1.5 py-0.5 font-semibold text-[#9d174d]">
              Nguyễn Mỹ Phương
            </span>{' '}
            cùng gia đình luôn mạnh khỏe,{' '}
            <span className="whitespace-nowrap rounded bg-[#fde7f0]/80 px-1.5 py-0.5 font-semibold text-[#9d174d]">
              bình an trong tâm hồn
            </span>{' '}
            và mọi dự định đều được Chúa chúc lành. Amen 🤍.
          </p>

          <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-dashed border-[#ddb4c7] pt-3.5">
            <p className="font-script text-3xl font-bold text-[#b82266]">— Khôi 🤍</p>
            <ShimmerButton onClick={onNextStep} className="whitespace-nowrap px-5 py-2.5 text-xs sm:px-6 sm:text-sm">
              <span>Amen 🤍 • Sang Bước 3: Chốt Kèo 2027</span>
              <ArrowRight className="h-4 w-4 text-champagne" strokeWidth={2} />
            </ShimmerButton>
          </div>
        </div>
      </article>
    </div>
  );
}
