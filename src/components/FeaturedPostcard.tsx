import { useId, useState } from 'react';
import { motion } from 'framer-motion';
import { RotateCw, Sparkles } from 'lucide-react';
import { Polaroid } from './Polaroid';
import { RichText } from './RichText';
import { PaperGrain } from './ui/PaperGrain';
import { ShimmerButton } from './ui/ShimmerButton';
import { TiltCard3D } from './ui/TiltCard3D';

function WordArtText({
  text,
  className,
  strokeWidth = 7,
  gradient = 'rose-gold',
}: {
  text: string;
  className?: string;
  strokeWidth?: number;
  gradient?: 'rose-gold' | 'magenta-champagne' | 'warm-rose';
}) {
  const fillBg =
    gradient === 'magenta-champagne'
      ? 'linear-gradient(135deg, #d9307e 0%, #be185d 52%, #cf7b24 100%)'
      : gradient === 'warm-rose'
        ? 'linear-gradient(135deg, #ad1657 0%, #d9307e 56%, #d99130 100%)'
        : 'linear-gradient(180deg, #e02d7b 0%, #be185d 56%, #c87622 100%)';

  return (
    <span className={`relative inline-block ${className ?? ''}`}>
      <span
        aria-hidden
        className="block select-none"
        style={{
          color: '#ffffff',
          WebkitTextStroke: `${strokeWidth}px #ffffff`,
          paintOrder: 'stroke fill',
          filter: 'drop-shadow(0 3px 0 rgba(169, 24, 84, 0.25)) drop-shadow(0 8px 16px rgba(120, 20, 62, 0.16))',
        }}
      >
        {text}
      </span>
      <span
        className="absolute inset-0 block"
        style={{
          backgroundImage: fillBg,
          WebkitBackgroundClip: 'text',
          backgroundClip: 'text',
          color: 'transparent',
        }}
      >
        {text}
      </span>
    </span>
  );
}

function Postmark() {
  const id = useId().replace(/:/g, '');
  return (
    <svg viewBox="0 0 120 120" className="postmark-ink" aria-label="Con dấu Khôi ✈ Mỹ Phương 01.01.2027">
      <defs>
        <path id={`pm-${id}`} d="M60,60 m-45,0 a45,45 0 1,1 90,0 a45,45 0 1,1 -90,0" />
      </defs>
      <circle cx="60" cy="60" r="56" fill="none" stroke="currentColor" strokeWidth="2.1" />
      <circle cx="60" cy="60" r="34" fill="none" stroke="currentColor" strokeWidth="1.2" strokeDasharray="3 2" />
      <text fontSize="10.2" fontWeight="600" fill="currentColor" letterSpacing="0.4">
        <textPath href={`#pm-${id}`} textLength="276" lengthAdjust="spacing">
          Khôi ✈ Mỹ Phương • 01.01.2027 •
        </textPath>
      </text>
      <text x="60" y="58" textAnchor="middle" fontSize="16" fontWeight="700" fill="currentColor">
        2027
      </text>
      <text x="60" y="73" textAnchor="middle" fontSize="9.5" fontWeight="600" fill="currentColor">
        ♥ HNY ♥
      </text>
    </svg>
  );
}

const POEM_LINES = [
  'Hôm nay năm mới tới rồi',
  'Bồi hồi tui kể chuyện cười Noel',
  'Tháng 12 chạy đủ KPI',
  'Gặp được người đẹp, năm nay quá hời 🌹✨',
];

const LETTER_PARAGRAPHS = [
  'Chắc bà không biết đâu, Noel vừa rồi là **lần đầu tiên trong đời tui chở một người con gái đi lễ, đi thử ẩm thực nhà thờ và đón Giáng Sinh cùng nhau** đó. Với tui, đó thiệt sự là kỷ niệm đỉnh nhất năm qua, vui tới mức không biết diễn tả sao luôn. Lúc đưa bà về, mọi người quanh nhà thờ ai cũng bất ngờ khi thấy tui "về đích" trước cả ông bạn tui =)))). Mấy đứa nhỏ cứ hỏi đi hỏi lại rồi **khen bà xinh quá trời**, nghe mà lòng tui tự hào ghê á 🫶.',
  'Tính ra tụi mình mới quen nhau **đúng 1 tháng** thôi mà ngoảnh đi ngoảnh lại đã hết năm. 2026 của tui coi như **chạy đủ 100% KPI gòi hehehe**. Từ mấy lần vu vơ nhắn tin đá note nhau thôi mà gặp được bà, tự nhiên tui thấy mình vui hơn hẳn, tự tin hơn, chịu khó **bỏ dần những thói quen xấu** và học được cách quan tâm, chăm sóc người mình thương đàng hoàng hơn 💗.',
  'Bước sang **2027**, ngoài việc mong bà luôn nhẹ đầu, ăn ngon ngủ kỹ và tự tin mua mọi món màu hồng bà thích, tui còn có một ước mơ nhỏ xíu: tụi mình sẽ cùng nhau **đi chơi một nơi thật xa, nơi chỉ có hai đứa thôi**, tạm gác hết mệt mỏi để tận hưởng bình yên bên nhau nha 🩷✈️.',
];

/** Mục 1: 1 tấm Thiệp Sến & Thư Tay 2 mặt lật 3D trọn vẹn, cuối mặt sau mở thẳng Grand Finale */
export function FeaturedPostcard({ onOpenFinale }: { onOpenFinale: () => void }) {
  const [flipped, setFlipped] = useState(false);

  return (
    <div data-no-sky className="mx-auto w-full max-w-4xl">
      <TiltCard3D maxTilt={3.5} className="rounded-[24px]">
        <div className="flip-scene w-full">
          <motion.div
            className="flip-inner"
            animate={{ rotateY: flipped ? 180 : 0 }}
            transition={{ type: 'spring', stiffness: 140, damping: 18, mass: 0.9 }}
          >
            {/* ───────── MẶT TRƯỚC: THIỆP SẾN HOA THẬT + STICKER CÚN/MÈO ───────── */}
            <div
              className={`face face-front ${flipped ? 'pointer-events-none' : 'pointer-events-auto'}`}
              aria-hidden={flipped}
            >
              <div className="sen-art-card relative flex h-full min-h-[480px] flex-col items-center justify-center overflow-hidden rounded-[24px] px-7 py-14 text-center sm:min-h-[540px] sm:px-20 sm:py-16">
                <img
                  src="/art/card-bg-roses.jpg"
                  alt=""
                  aria-hidden
                  draggable={false}
                  className="pointer-events-none absolute inset-0 h-full w-full object-cover object-center select-none"
                />
                <div className="sen-halo pointer-events-none absolute inset-[10%] rounded-full" aria-hidden />

                <div className="relative z-10 mx-auto max-w-[34rem] px-2 pb-10 sm:pb-6">
                  <p className="wordart-flourish text-2xl leading-tight sm:text-[2.1rem]">Happy New Year 2027</p>

                  <h2 className="mt-2 font-sen text-[1.9rem] font-extrabold leading-[1.12] tracking-tight sm:text-[2.65rem]">
                    <WordArtText text="Năm Mới Tới Rồi!" strokeWidth={8} gradient="rose-gold" />
                  </h2>

                  <div className="mt-5 space-y-1.5 sm:mt-6 sm:space-y-2">
                    {POEM_LINES.map((line, i) => (
                      <p key={i} className="font-sen text-[1.12rem] font-extrabold leading-[1.34] sm:text-[1.45rem]">
                        <WordArtText
                          text={line}
                          strokeWidth={6}
                          gradient={i % 2 === 0 ? 'magenta-champagne' : 'warm-rose'}
                        />
                      </p>
                    ))}
                  </div>
                </div>

                {/* 2 Sticker tách nền thật ló ra duyên dáng ở 2 góc dưới */}
                <motion.img
                  src="/art/sticker-kitten.png"
                  alt="Sticker mèo trắng ôm hoa hồng"
                  draggable={false}
                  className="sticker-cutout absolute bottom-1.5 left-1.5 z-20 w-[76px] sm:bottom-2 sm:left-3 sm:w-[114px] md:w-[128px]"
                  animate={{ rotate: [-3, 3, -3] }}
                  transition={{ duration: 4.2, repeat: Infinity, ease: 'easeInOut' }}
                />
                <motion.img
                  src="/art/sticker-chihuahua.png"
                  alt="Sticker chihuahua đội vương miện nơ hồng"
                  draggable={false}
                  className="sticker-cutout absolute bottom-1.5 right-1.5 z-20 w-[78px] sm:bottom-2 sm:right-3 sm:w-[118px] md:w-[132px]"
                  animate={{ rotate: [3, -3, 3] }}
                  transition={{ duration: 4.5, repeat: Infinity, ease: 'easeInOut' }}
                />

                <p
                  className="pointer-events-none absolute bottom-4 left-0 right-0 z-10 px-20 text-center font-script text-base font-bold text-[#8b174b] sm:bottom-5 sm:px-32 sm:text-xl"
                  style={{ textShadow: '0 0 8px rgba(255,250,247,0.95), 0 1px 0 rgba(255,255,255,0.9)' }}
                >
                  Thương lắm mới chúc sến vầy đó nha 🌹✨
                </p>
              </div>
            </div>

            {/* ───────── MẶT SAU: POST CARD GIẤY KEM DÒNG KẺ CHỮ VIẾT TAY MALI ───────── */}
            <div
              className={`face face-back ${flipped ? 'pointer-events-auto' : 'pointer-events-none'}`}
              aria-hidden={!flipped}
            >
              <div className="paper-card relative h-full overflow-hidden rounded-[24px] p-5 text-ink sm:p-8 md:p-9">
                <PaperGrain opacity={0.045} />

                <div className="relative z-10">
                  <header className="flex items-start justify-between gap-3">
                    <div>
                      <p className="font-serif text-3xl font-bold tracking-[0.2em] text-[#6d1940] sm:text-4xl">
                        POST CARD
                      </p>
                      <p className="mt-0.5 font-script text-lg font-bold text-[#b82266] sm:text-xl">01 · 01 · 2027</p>
                    </div>

                    <div className="relative h-[100px] w-[146px] shrink-0 sm:h-[112px] sm:w-[164px]">
                      <div className="stamp-slot">
                        <span>PLACE STAMP HERE</span>
                      </div>
                      <div className="stamp-perforated">
                        <div className="stamp-inner">
                          <span className="text-2xl leading-none sm:text-3xl">😻</span>
                          <span className="mt-1 font-ui text-[7px] font-semibold tracking-widest text-[#9d174d]">
                            VIỆT NAM · 2027
                          </span>
                        </div>
                      </div>
                      <div className="absolute -left-3.5 top-5 text-[#b82266]/70">
                        <Postmark />
                      </div>
                    </div>
                  </header>

                  <div className="mt-5 grid gap-7 md:grid-cols-[minmax(0,0.78fr)_1px_minmax(0,1.22fr)] md:gap-8">
                    <div className="flex flex-col items-center justify-start pt-2">
                      <Polaroid
                        src="/images/ny-01.jpg"
                        fileName="ny-01.jpg"
                        index={1}
                        caption="Noel 2026 · đỉnh nhất năm"
                      />
                    </div>

                    <div
                      className="hidden bg-gradient-to-b from-transparent via-[#dcb0c3]/65 to-transparent md:block"
                      aria-hidden
                    />
                    <div
                      className="h-px bg-gradient-to-r from-transparent via-[#dcb0c3]/65 to-transparent md:hidden"
                      aria-hidden
                    />

                    <div className="min-w-0">
                      <h3 className="pb-1 font-serif text-[1.6rem] font-semibold italic leading-[1.2] text-[#831846] sm:text-[1.9rem]">
                        Gửi người đẹp tháng 12 của tui
                      </h3>

                      <div className="lined-paper mt-3 space-y-2 text-[#402030]">
                        {LETTER_PARAGRAPHS.map((p, i) => (
                          <p key={i}>
                            <RichText text={p} lit={flipped} baseDelay={0.3 + i * 0.35} />
                          </p>
                        ))}
                      </div>

                      <div className="mt-5 flex items-end justify-between gap-4 border-t border-dashed border-[#ddb4c7] pt-3.5">
                        <p className="font-hand text-sm text-[#78425c]">
                          Gửi: <span className="font-semibold text-[#9d174d]">Nguyễn Mỹ Phương</span> 🩷
                        </p>
                        <p className="shrink-0 font-script text-3xl font-bold text-[#b82266]">— Khôi 🫶</p>
                      </div>

                      {/* Nút mở thẳng Grand Finale ngay cuối mặt sau */}
                      <div className="mt-6 flex justify-center sm:justify-end">
                        <ShimmerButton onClick={onOpenFinale} className="whitespace-nowrap px-6 py-3 text-sm">
                          <Sparkles className="h-4 w-4 text-champagne" strokeWidth={1.8} />
                          <span>Đọc xong rồi • Mở bất ngờ cuối ✨</span>
                        </ShimmerButton>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </motion.div>
        </div>
      </TiltCard3D>

      {/* Nút lật 2 mặt gọn gàng bên dưới thẻ */}
      <div className="mt-5 flex justify-center">
        <button
          type="button"
          onClick={() => setFlipped((f) => !f)}
          className="glass-surface inline-flex items-center gap-2 whitespace-nowrap rounded-full px-6 py-2.5 font-ui text-sm font-medium text-paper transition hover:border-champagne/40 active:scale-[0.98]"
        >
          <RotateCw
            className={`h-4 w-4 text-champagne transition-transform duration-500 ${flipped ? 'rotate-180' : ''}`}
            strokeWidth={1.8}
          />
          <span>{flipped ? 'Lật lại mặt trước ↺' : 'Lật mặt sau đọc thư tay ↻'}</span>
        </button>
      </div>
    </div>
  );
}
