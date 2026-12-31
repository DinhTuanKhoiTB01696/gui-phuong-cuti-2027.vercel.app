import { useId, useRef, useState, type PointerEvent, type ReactNode } from 'react';
import { motion } from 'framer-motion';
import type { Postcard } from '../data/postcards';
import { Polaroid } from './Polaroid';
import { RichText } from './RichText';
import { PaperGrain } from './ui/PaperGrain';
import { ShimmerButton } from './ui/ShimmerButton';

/* ───────────── WordArt 2 lớp (viền trắng dày + fill gradient hồng magenta → vàng champagne) ───────────── */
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
      ? 'linear-gradient(135deg, #ec4899 0%, #db2777 52%, #e08e36 100%)'
      : gradient === 'warm-rose'
        ? 'linear-gradient(135deg, #be185d 0%, #ec4899 58%, #f2b453 100%)'
        : 'linear-gradient(180deg, #f43f8e 0%, #db2777 54%, #d9822b 100%)';

  return (
    <span className={`relative inline-block ${className ?? ''}`}>
      {/* Lớp viền trắng dày + bóng mềm bên dưới */}
      <span
        aria-hidden
        className="block select-none"
        style={{
          color: '#ffffff',
          WebkitTextStroke: `${strokeWidth}px #ffffff`,
          paintOrder: 'stroke fill',
          filter: 'drop-shadow(0 3px 0 rgba(190, 24, 93, 0.28)) drop-shadow(0 8px 16px rgba(131, 24, 67, 0.18))',
        }}
      >
        {text}
      </span>
      {/* Lớp chữ gradient sắc nét bên trên */}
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

const GLINTS = [
  { left: '22%', top: '18%', delay: 0, size: 15 },
  { left: '78%', top: '20%', delay: 0.9, size: 13 },
  { left: '16%', top: '52%', delay: 1.5, size: 12 },
  { left: '84%', top: '54%', delay: 0.4, size: 14 },
  { left: '50%', top: '11%', delay: 1.1, size: 12 },
];

/* ───────────── MẶT TRƯỚC: "THIỆP SẾN" ẢNH HOA THẬT + STICKER TÁCH NỀN ───────────── */
export function PostcardFront({ card, children }: { card: Postcard; children?: ReactNode }) {
  return (
    <div className="sen-art-card relative flex h-full min-h-[500px] flex-col items-center justify-center overflow-hidden rounded-[26px] px-7 py-14 text-center sm:min-h-[560px] sm:px-20 sm:py-16">
      {/* Ảnh nền hoa hồng / pháo hoa thật */}
      <img
        src={card.frontBg}
        alt=""
        aria-hidden
        draggable={false}
        className="pointer-events-none absolute inset-0 h-full w-full object-cover object-center select-none"
      />

      {/* Vầng sáng mềm giữ khoảng trời thoáng giữa khung hoa để đọc cực rõ mà không che viền hoa 4 góc */}
      <div className="sen-halo pointer-events-none absolute inset-[10%] rounded-full" aria-hidden />

      {/* Hạt lấp lánh nhẹ */}
      {GLINTS.map((g, i) => (
        <motion.span
          key={i}
          aria-hidden
          className="pointer-events-none absolute select-none text-[#fff9e8]"
          style={{ left: g.left, top: g.top, fontSize: g.size }}
          animate={{ opacity: [0.25, 1, 0.25], scale: [0.75, 1.15, 0.75], rotate: [0, 18, 0] }}
          transition={{ duration: 2.8, delay: g.delay, repeat: Infinity, ease: 'easeInOut' }}
        >
          ✦
        </motion.span>
      ))}

      {/* Khối thơ WordArt nằm gọn trong khoảng thoáng giữa khung hoa */}
      <div className="relative z-10 mx-auto max-w-[36rem] px-2 pb-10 sm:pb-6">
        <p className="wordart-flourish text-2xl leading-tight sm:text-[2.15rem]">
          {card.front.flourish}
        </p>

        <h2 className="mt-2 font-sen text-[1.95rem] font-extrabold leading-[1.12] tracking-tight sm:text-[2.85rem]">
          <WordArtText text={card.front.title} strokeWidth={8} gradient="rose-gold" />
        </h2>

        <div className="mt-5 space-y-1.5 sm:mt-6 sm:space-y-2">
          {card.front.lines.map((line, i) => (
            <p key={i} className="font-sen text-[1.18rem] font-extrabold leading-[1.32] sm:text-[1.55rem]">
              <WordArtText
                text={line}
                strokeWidth={6}
                gradient={i % 2 === 0 ? 'magenta-champagne' : 'warm-rose'}
              />
            </p>
          ))}
        </div>

        {children}
      </div>

      {/* 2 Sticker tách nền thật ló ra duyên dáng ở 2 góc dưới — KHÔNG đóng khung vuông */}
      <motion.img
        src="/art/sticker-kitten.png"
        alt="Sticker mèo trắng ôm hoa hồng"
        draggable={false}
        className="sticker-cutout absolute bottom-1.5 left-1.5 z-20 w-[76px] sm:bottom-2 sm:left-3 sm:w-[116px] md:w-[132px]"
        animate={{ rotate: [-3, 3, -3] }}
        transition={{ duration: 4.2, repeat: Infinity, ease: 'easeInOut' }}
      />
      <motion.img
        src="/art/sticker-chihuahua.png"
        alt="Sticker chihuahua đội vương miện nơ hồng"
        draggable={false}
        className="sticker-cutout absolute bottom-1.5 right-1.5 z-20 w-[78px] sm:bottom-2 sm:right-3 sm:w-[120px] md:w-[136px]"
        animate={{ rotate: [3, -3, 3] }}
        transition={{ duration: 4.5, repeat: Infinity, ease: 'easeInOut' }}
      />

      {/* Caption viết tay mềm mại dưới chân thiệp */}
      <p
        className="pointer-events-none absolute bottom-4 left-0 right-0 z-10 px-20 text-center font-script text-base font-bold text-[#8f174d] sm:bottom-5 sm:px-32 sm:text-xl"
        style={{ textShadow: '0 0 8px rgba(255,250,247,0.95), 0 1px 0 rgba(255,255,255,0.9)' }}
      >
        Thương lắm mới chúc sến vầy đó nha 🌹✨
      </p>
    </div>
  );
}

/* ───────────── MẶT SAU: BƯU THIẾP "POST CARD" VIẾT TAY MALI ───────────── */
function Postmark() {
  const id = useId().replace(/:/g, '');
  return (
    <svg viewBox="0 0 120 120" className="postmark-ink" aria-label="Con dấu Khôi ✈ Mỹ Phương 01.01.2027">
      <defs>
        <path id={`pm-${id}`} d="M60,60 m-45,0 a45,45 0 1,1 90,0 a45,45 0 1,1 -90,0" />
      </defs>
      <circle cx="60" cy="60" r="56" fill="none" stroke="currentColor" strokeWidth="2.2" />
      <circle cx="60" cy="60" r="34" fill="none" stroke="currentColor" strokeWidth="1.3" strokeDasharray="3 2" />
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

function StampCorner({ no }: { no: number }) {
  return (
    <div className="relative h-[102px] w-[148px] shrink-0 sm:h-[116px] sm:w-[168px]">
      <div className="stamp-slot">
        <span>PLACE STAMP HERE</span>
      </div>
      <div className="stamp-perforated">
        <div className="stamp-inner">
          <span className="text-2xl leading-none sm:text-3xl">{no % 2 ? '😻' : '🩷'}</span>
          <span className="mt-1 font-ui text-[7.5px] font-semibold tracking-widest text-[#9d174d]">
            VIỆT NAM • 2027
          </span>
        </div>
      </div>
      <div className="absolute -left-3.5 top-5 text-[#c0266d]/70">
        <Postmark />
      </div>
    </div>
  );
}

export function PostcardBack({
  card,
  isBackVisible,
  children,
}: {
  card: Postcard;
  isBackVisible: boolean;
  children?: ReactNode;
}) {
  const { back } = card;

  return (
    <div className="paper-card relative h-full overflow-hidden rounded-[24px] p-5 text-ink sm:p-8 md:p-9">
      <PaperGrain opacity={0.045} />

      <div className="relative z-10">
        <header className="flex items-start justify-between gap-3">
          <div>
            <p className="font-serif text-3xl font-bold tracking-[0.22em] text-[#6d1940] sm:text-[2.45rem]">
              POST CARD
            </p>
            <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-0.5">
              <span className="font-script text-lg font-bold text-[#be185d] sm:text-xl">01 · 01 · 2027</span>
              <span className="font-ui text-[11px] font-medium uppercase tracking-[0.2em] text-[#a5617f]">
                No. {String(card.no).padStart(2, '0')} / 05
              </span>
            </div>
          </div>
          <StampCorner no={card.no} />
        </header>

        <div className="mt-5 grid gap-7 md:grid-cols-[minmax(0,0.82fr)_1px_minmax(0,1.18fr)] md:gap-8">
          {/* Cột trái: Ảnh Polaroid nghiêng dán washi tape */}
          <div className="flex flex-col items-center justify-start pt-2">
            <Polaroid src={card.image} fileName={card.imageFile} index={card.no} caption={card.photoCaption} />
          </div>

          <div className="hidden bg-gradient-to-b from-transparent via-[#dfadc2]/70 to-transparent md:block" aria-hidden />
          <div className="h-px bg-gradient-to-r from-transparent via-[#dfadc2]/70 to-transparent md:hidden" aria-hidden />

          {/* Cột phải: Thư viết tay font Mali trên dòng kẻ ngang */}
          <div className="min-w-0">
            <h3 className="font-serif text-[1.65rem] font-semibold italic leading-snug text-[#8b184a] sm:text-[1.95rem]">
              {back.heading}
            </h3>

            {/* Tấm 4: Trích dẫn Lời Chúa Công giáo bằng Cormorant Garamond trang trọng */}
            {back.verse && (
              <blockquote className="verse-box mt-4">
                <p className="font-serif text-[1.15rem] font-semibold italic leading-relaxed text-[#551a34] sm:text-[1.25rem]">
                  “{back.verse.quote}”
                </p>
                <p className="mt-2 text-right font-serif text-base font-bold tracking-wide text-[#9a5514]">
                  — {back.verse.source}
                </p>
                <p className="mt-2.5 border-t border-[#e5c198]/60 pt-2 font-serif text-[0.98rem] italic text-[#7a4b2a]">
                  {back.verse.lead}
                </p>
              </blockquote>
            )}

            {/* Nội dung thư tay Mali ngồi ngay ngắn trên dòng kẻ ngang */}
            <div className="lined-paper mt-4 space-y-2 text-[#422031]">
              {back.paragraphs.map((p, i) => (
                <p key={i}>
                  <RichText text={p} lit={isBackVisible} baseDelay={0.35 + i * 0.35} />
                </p>
              ))}
            </div>

            {children}

            <div className="mt-6 flex items-end justify-between gap-4 border-t border-dashed border-[#dfb5c8] pt-4">
              <div className="space-y-0.5 font-hand text-sm text-[#7f4662]">
                <p>
                  Gửi: <span className="font-semibold text-[#9d174d]">Nguyễn Mỹ Phương</span> 🩷
                </p>
                <p className="text-xs text-[#9c637e]">Địa chỉ: Ngay trong tim tui nè =)))</p>
              </div>
              <p className="shrink-0 font-script text-3xl font-bold text-[#be185d] sm:text-[2.1rem]">— Khôi 🫶</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

/* ───────────── TẤM 5: CHỐT KÈO 2027 ───────────── */
const TEASES = [
  'Ấy khoan suy nghĩ gì nữa =)))',
  'Bấm nút màu hồng kìa bà ơi',
  'Nút này đang bảo trì nha 🛠️',
  'Hông có đường lui đâu 🥺',
  'Suy nghĩ chi mệt, chốt luôn đi 🩷',
];

export function ChotKeo({ accepted, onAccept }: { accepted: boolean; onAccept: () => void }) {
  const [pos, setPos] = useState({ x: 0, y: 0 });
  const [tease, setTease] = useState('');
  const count = useRef(0);
  const lastDodge = useRef(0);
  const boxRef = useRef<HTMLDivElement>(null);

  const dodge = () => {
    const now = Date.now();
    if (now - lastDodge.current < 150) return;
    lastDodge.current = now;
    const width = boxRef.current?.clientWidth ?? 260;
    const rx = Math.max(54, Math.min(120, width * 0.28));
    const ry = 42;
    setPos((p) => {
      let x = 0;
      let y = 0;
      for (let tries = 0; tries < 8; tries++) {
        x = (Math.random() * 2 - 1) * rx;
        y = (Math.random() * 2 - 1) * ry;
        if (Math.hypot(x - p.x, y - p.y) >= 48) break;
      }
      return { x, y };
    });
    setTease(TEASES[count.current++ % TEASES.length]);
  };

  const onEnter = (e: PointerEvent<HTMLButtonElement>) => {
    if (e.pointerType === 'mouse') dodge();
  };

  const onDown = (e: PointerEvent<HTMLButtonElement>) => {
    if (e.pointerType !== 'mouse') {
      e.preventDefault();
      dodge();
    }
  };

  if (accepted) {
    return (
      <p className="mt-5 font-hand text-base font-semibold text-[#9d174d]">
        Đã chốt đơn! Hẹn bà cả năm 2027 nha 🫶
      </p>
    );
  }

  return (
    <div ref={boxRef} className="relative mt-6 flex min-h-[136px] w-full flex-col items-center">
      <div className="relative flex flex-wrap items-center justify-center gap-3.5">
        <ShimmerButton onClick={onAccept} className="px-7 py-3 text-sm sm:text-base">
          Chốt đơn liền 🩷
        </ShimmerButton>
        <motion.button
          type="button"
          onPointerEnter={onEnter}
          onPointerDown={onDown}
          onClick={dodge}
          animate={{ x: pos.x, y: pos.y }}
          transition={{ type: 'spring', stiffness: 360, damping: 20 }}
          className="rounded-full border border-[#e6a4c2] bg-white/90 px-5 py-2.5 font-ui text-sm font-medium text-[#8a3d61] shadow-sm backdrop-blur-sm"
        >
          Để suy nghĩ...
        </motion.button>
      </div>
      <p className="mt-6 min-h-[1.5rem] font-hand text-sm font-semibold text-[#be185d]" aria-live="polite">
        {tease}
      </p>
    </div>
  );
}
