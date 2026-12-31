import { useEffect, useRef, useState, type PointerEvent } from 'react';
import { AnimatePresence, motion, useMotionTemplate, useMotionValue, useSpring, useTransform } from 'framer-motion';
import { Maximize2, Pause, Play, RotateCw, X } from 'lucide-react';
import { audioEngine, useAudioState } from '../audio/audioEngine';
import { PaperGrain } from './ui/PaperGrain';

/* ───────────── Họa tiết bươm bướm nét mảnh màu nước (hồng phấn & xanh pastel + sao nhỏ) ───────────── */
function WatercolorButterfly({
  className,
  flip = false,
  idSuffix,
}: {
  className?: string;
  flip?: boolean;
  idSuffix: string;
}) {
  return (
    <svg
      viewBox="0 0 92 78"
      aria-hidden
      className={`pointer-events-none select-none ${className ?? ''}`}
      style={{ transform: flip ? 'scaleX(-1)' : undefined }}
    >
      <defs>
        <linearGradient id={`bf-pink-${idSuffix}`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#f9b4cc" stopOpacity="0.68" />
          <stop offset="55%" stopColor="#f6cddc" stopOpacity="0.52" />
          <stop offset="100%" stopColor="#b8d8ee" stopOpacity="0.58" />
        </linearGradient>
        <linearGradient id={`bf-blue-${idSuffix}`} x1="0" y1="1" x2="1" y2="0">
          <stop offset="0%" stopColor="#c4dff2" stopOpacity="0.62" />
          <stop offset="100%" stopColor="#f8bfd3" stopOpacity="0.54" />
        </linearGradient>
      </defs>
      {/* Chấm sao mảnh xung quanh */}
      <path d="M13 15 L14.6 18.4 L18 20 L14.6 21.6 L13 25 L11.4 21.6 L8 20 L11.4 18.4 Z" fill="#d996ad" opacity="0.65" />
      <circle cx="80" cy="14" r="1.6" fill="#9fc2dc" opacity="0.7" />
      <circle cx="75" cy="64" r="1.4" fill="#d996ad" opacity="0.6" />
      <circle cx="19" cy="60" r="1.2" fill="#9fc2dc" opacity="0.65" />

      {/* Cánh trái trên & dưới */}
      <path
        d="M46 37 C36 16, 16 12, 17 28 C18 37, 30 41, 46 40 Z"
        fill={`url(#bf-pink-${idSuffix})`}
        stroke="#8d5567"
        strokeWidth="1.05"
        strokeLinecap="round"
      />
      <path
        d="M45 41 C34 44, 22 52, 27 62 C32 69, 43 60, 46 45 Z"
        fill={`url(#bf-blue-${idSuffix})`}
        stroke="#8d5567"
        strokeWidth="1"
        strokeLinecap="round"
      />
      {/* Cánh phải trên & dưới */}
      <path
        d="M46 37 C56 16, 76 12, 75 28 C74 37, 62 41, 46 40 Z"
        fill={`url(#bf-pink-${idSuffix})`}
        stroke="#8d5567"
        strokeWidth="1.05"
        strokeLinecap="round"
      />
      <path
        d="M47 41 C58 44, 70 52, 65 62 C60 69, 49 60, 46 45 Z"
        fill={`url(#bf-blue-${idSuffix})`}
        stroke="#8d5567"
        strokeWidth="1"
        strokeLinecap="round"
      />
      {/* Đường gân cánh & râu mảnh */}
      <path d="M46 37 C36 27, 26 24, 22 27" fill="none" stroke="#8d5567" strokeWidth="0.65" opacity="0.55" />
      <path d="M46 37 C56 27, 66 24, 70 27" fill="none" stroke="#8d5567" strokeWidth="0.65" opacity="0.55" />
      <ellipse cx="46" cy="43" rx="1.7" ry="9" fill="#6f4352" opacity="0.82" />
      <path d="M45 34 C42 25, 37 21, 34 21" fill="none" stroke="#6f4352" strokeWidth="0.95" strokeLinecap="round" />
      <path d="M47 34 C50 25, 55 21, 58 21" fill="none" stroke="#6f4352" strokeWidth="0.95" strokeLinecap="round" />
    </svg>
  );
}

/* ───────────── WordArt 2 lớp cho mặt sau Thiệp Sến Hoa Hồng ───────────── */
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

const LETTER_PARAGRAPHS = [
  'Noel vừa rồi là lần đầu tiên trong đời tui chở một người con gái đi lễ, đi thử ẩm thực nhà thờ và đón Giáng Sinh cùng nhau đó. Lúc đưa bà về, cả xóm quanh nhà thờ ai cũng siêu bất ngờ khi thấy tui "về đích" trước cả ông bạn tui luôn =)))). Mấy đứa nhỏ cứ hỏi đi hỏi lại rồi khen bà xinh quá trời — nghe mà lòng tui tự hào ghê á 🫶.',
  'Tính ra tui với bà mới quen nhau đúng 1 tháng thôi mà ngoảnh đi ngoảnh lại đã hết năm. 2026 của tui coi như chạy đủ 100% KPI gòi hehehe. Từ mấy lần vu vơ nhắn tin đá note nhau mà gặp được bà, tự nhiên tui vui hơn hẳn, tự tin hơn, chịu khó từ bỏ những thói quen xấu và học được cách quan tâm, chăm sóc người mình thương đàng hoàng hơn 💗.',
  'Bước sang 2027, tui chỉ mong bà luôn nhẹ đầu, ăn ngon ngủ kỹ, tự tin mua mọi món màu hồng bà thích — và có một ước mơ nhỏ xíu: tụi mình sẽ cùng nhau đi chơi một nơi thật xa, nơi chỉ có hai đứa thôi, tạm gác hết mệt mỏi để tận hưởng bình yên bên nhau nha 🩷✈️.',
];

const POEM_LINES = [
  'Hôm nay năm mới tới rồi',
  'Bồi hồi tui chúc mấy lời như sau',
  'Chúc bà cuộc sống muôn màu',
  'Tiền vô như nước, buồn rầu bay xa',
];

/* ───────────── Góc dưới trái: Thẻ nhạc mini Spotify + Polaroid mini dán 2 miếng washi tape hồng ───────────── */
function SpotifyPolaroidCluster() {
  const { playing } = useAudioState();
  const [polaroidSrc, setPolaroidSrc] = useState('/art/phuong-particle-portrait.png');

  return (
    <div
      data-no-sky
      className="relative z-30 mt-5 self-start sm:fixed sm:bottom-20 sm:left-5 sm:mt-0 xl:bottom-6 xl:left-6"
    >
      <div className="relative pt-14 pl-2">
        {/* Tấm ảnh Polaroid mini kẹp ló phía trên bên trái */}
        <div
          className="absolute left-3 top-0 z-10 w-[86px] -rotate-[7deg] rounded-[3px] bg-white p-1.5 pb-4 shadow-[0_12px_22px_-10px_rgba(36,8,18,0.55)] sm:w-[96px]"
        >
          <div className="relative aspect-square w-full overflow-hidden rounded-[2px] bg-gradient-to-b from-[#2b1422] via-[#3c1b2e] to-[#582940]">
            <img
              src={polaroidSrc}
              alt="Nguyễn Mỹ Phương"
              draggable={false}
              onError={() => {
                if (polaroidSrc !== '/art/sticker-kitten.png') setPolaroidSrc('/art/sticker-kitten.png');
              }}
              className="h-full w-full object-cover object-top"
            />
          </div>
          <p className="mt-1 text-center font-script text-[11px] font-bold leading-none text-[#8f2454]">Mỹ Phương</p>
        </div>

        {/* 2 miếng băng keo giấy màu hồng dán chéo góc */}
        <span
          aria-hidden
          className="washi-pink pointer-events-none absolute -left-1 top-11 z-30 h-4 w-12 -rotate-[34deg]"
        />
        <span
          aria-hidden
          className="washi-pink pointer-events-none absolute -right-2 bottom-2 z-30 h-4 w-12 -rotate-[28deg]"
        />

        {/* Thẻ nhạc mini kiểu Spotify đồng bộ trực tiếp với <audio> */}
        <div className="spotify-mini relative z-20 flex w-[238px] items-center gap-3 rounded-2xl p-2.5 pr-3 sm:w-[258px]">
          <div className="relative h-12 w-12 shrink-0 overflow-hidden rounded-lg">
            <img
              src="/art/card-bg-fireworks.jpg"
              alt="golden hour — JVKE"
              draggable={false}
              className="h-full w-full object-cover"
            />
            <span className="absolute inset-0 bg-gradient-to-t from-black/35 to-transparent" aria-hidden />
          </div>

          <div className="min-w-0 flex-1">
            <p className="truncate font-ui text-[13px] font-semibold leading-tight text-paper">golden hour</p>
            <p className="mt-0.5 truncate font-ui text-[11px] text-paper/65">JVKE</p>
            {/* Thanh tiến trình nhịp nhạc tinh tế */}
            <div className="mt-2 h-[3px] w-full overflow-hidden rounded-full bg-white/15">
              <motion.div
                className="h-full rounded-full bg-gradient-to-r from-[#ff9ec4] to-[#ffd88a]"
                animate={playing ? { width: ['22%', '86%', '48%', '94%', '22%'] } : { width: '34%' }}
                transition={playing ? { duration: 12, repeat: Infinity, ease: 'easeInOut' } : { duration: 0.4 }}
              />
            </div>
          </div>

          <button
            type="button"
            onClick={() => audioEngine.toggle()}
            aria-label={playing ? 'Tạm dừng golden hour' : 'Phát golden hour'}
            aria-pressed={playing}
            className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-paper text-[#1b0e15] shadow-md transition hover:scale-105 active:scale-95"
          >
            {playing ? (
              <Pause className="h-4 w-4 fill-current" strokeWidth={2} />
            ) : (
              <Play className="ml-0.5 h-4 w-4 fill-current" strokeWidth={2} />
            )}
          </button>
        </div>
      </div>
    </div>
  );
}

/* ───────────── Tờ thư viết tay răng cưa lồng phong bì hồng phấn (mặt 0°) ───────────── */
function HeartpostLetterFace() {
  return (
    <div className="letter-shell relative mx-auto w-full select-none">
      {/* Tờ thư giấy kem #FAF4E8 có viền răng cưa tem thư 3 cạnh (trên, trái, phải) */}
      <div className="relative z-10 mx-[5.5%] -mb-14 flex flex-col sm:mx-[6.5%] sm:-mb-16">
        <div className="scallop-top w-full" aria-hidden />
        <div className="flex w-full">
          <div className="scallop-left shrink-0" aria-hidden />

          <div className="relative min-w-0 flex-1 overflow-hidden bg-[#faf4e8] px-5 pb-20 pt-6 sm:px-9 sm:pb-24 sm:pt-7">
            <PaperGrain opacity={0.05} />

            {/* Bươm bướm nét mảnh màu nước góc trên phải & góc dưới trái */}
            <WatercolorButterfly idSuffix="tr" className="absolute right-2.5 top-2 w-16 opacity-90 sm:right-4 sm:top-3 sm:w-20" />
            <WatercolorButterfly
              idSuffix="bl"
              flip
              className="absolute bottom-14 left-2.5 w-14 opacity-85 sm:bottom-16 sm:left-4 sm:w-[4.5rem]"
            />

            <div className="relative z-10">
              <h2 className="pr-14 pb-1 font-letter text-[16px] font-normal leading-[2.2] text-[#6d2642] sm:text-[18.5px]">
                Happy New Year 2027, Mỹ Phương 🩷
              </h2>

              <div className="heartpost-lined mt-2 space-y-2.5">
                {LETTER_PARAGRAPHS.map((para, i) => (
                  <p key={i}>{para}</p>
                ))}
              </div>

              <div className="mt-4 text-right">
                <p className="font-letter text-[14.5px] leading-[1.9] text-[#6d2642] sm:text-[16px]">
                  Thương bà thật nhiều,
                </p>
                <p className="font-script text-[1.9rem] font-bold leading-none text-[#982555] sm:text-[2.15rem]">
                  Khôi ♡
                </p>
              </div>
            </div>
          </div>

          <div className="scallop-right shrink-0" aria-hidden />
        </div>
      </div>

      {/* Túi phong bì giấy hồng phấn pastel (#FADADD / #F7C6D4) ôm lấy đáy tờ thư */}
      <div className="hp-envelope-pocket relative z-20 h-[132px] w-full sm:h-[154px]">
        <PaperGrain opacity={0.055} />
        <div className="hp-fold-left" aria-hidden />
        <div className="hp-fold-right" aria-hidden />
        <div className="hp-fold-bottom" aria-hidden />

        {/* Con dấu chìm cực mảnh ở đỉnh nếp gấp phong bì */}
        <div className="pointer-events-none absolute inset-x-0 bottom-4 z-10 flex flex-col items-center justify-center">
          <span className="font-script text-base font-bold text-[#9c4260]/80 sm:text-lg">01 · 01 · 2027</span>
        </div>
      </div>
    </div>
  );
}

/* ───────────── Mặt sau (180°): Thiệp Sến Hoa Hồng ───────────── */
function SenPostcardFace() {
  return (
    <div className="sen-art-card relative flex h-full min-h-[560px] w-full flex-col items-center justify-center overflow-hidden rounded-[22px] px-7 py-14 text-center select-none sm:min-h-[620px] sm:px-14 sm:py-16">
      <img
        src="/art/card-bg-roses.jpg"
        alt=""
        aria-hidden
        draggable={false}
        className="pointer-events-none absolute inset-0 h-full w-full object-cover object-center"
      />
      <div className="sen-halo pointer-events-none absolute inset-[10%] rounded-full" aria-hidden />

      <div className="relative z-10 mx-auto max-w-[30rem] px-2 pb-12 sm:pb-8">
        <p className="wordart-flourish text-2xl leading-tight sm:text-[2.1rem]">Happy New Year 2027</p>
        <h2 className="mt-2 font-sen text-[1.85rem] font-extrabold leading-[1.12] tracking-tight sm:text-[2.5rem]">
          <WordArtText text="Năm Mới Tới Rồi!" strokeWidth={8} gradient="rose-gold" />
        </h2>
        <div className="mt-5 space-y-1.5 sm:mt-6 sm:space-y-2">
          {POEM_LINES.map((line, i) => (
            <p key={i} className="font-sen text-[1.1rem] font-extrabold leading-[1.34] sm:text-[1.4rem]">
              <WordArtText
                text={line}
                strokeWidth={6}
                gradient={i % 2 === 0 ? 'magenta-champagne' : 'warm-rose'}
              />
            </p>
          ))}
        </div>
      </div>

      {/* 2 Sticker tách nền thật ló ra duyên dáng */}
      <motion.img
        src="/art/sticker-kitten.png"
        alt="Sticker mèo trắng ôm hoa hồng"
        draggable={false}
        className="sticker-cutout absolute bottom-2 left-2 z-20 w-[78px] sm:bottom-3 sm:left-3 sm:w-[112px]"
        animate={{ rotate: [-3, 3, -3] }}
        transition={{ duration: 4.2, repeat: Infinity, ease: 'easeInOut' }}
      />
      <motion.img
        src="/art/sticker-chihuahua.png"
        alt="Sticker chihuahua đội vương miện nơ hồng"
        draggable={false}
        className="sticker-cutout absolute bottom-2 right-2 z-20 w-[80px] sm:bottom-3 sm:right-3 sm:w-[116px]"
        animate={{ rotate: [3, -3, 3] }}
        transition={{ duration: 4.5, repeat: Infinity, ease: 'easeInOut' }}
      />

      <p
        className="pointer-events-none absolute bottom-4 left-0 right-0 z-10 px-20 text-center font-script text-base font-bold text-[#8b174b] sm:bottom-5 sm:px-28 sm:text-xl"
        style={{ textShadow: '0 0 8px rgba(255,250,247,0.95), 0 1px 0 rgba(255,255,255,0.9)' }}
      >
        Thương lắm mới chúc sến vầy đó nha 🌹✨
      </p>
    </div>
  );
}

/* ───────────── Component chính: Bức thư phong cách heartpost xoay 360° tự do ───────────── */
export function FeaturedPostcard({ onClose }: { onClose: () => void }) {
  const [expanded, setExpanded] = useState(false);
  const [dragging, setDragging] = useState(false);
  const [showDragHint, setShowDragHint] = useState(true);

  // Vật lý xoay 3D tự do: rotateY 360° không giới hạn + rotateX ±28° với quán tính & tự hít 0°/180°
  const rawY = useMotionValue(0);
  const rawX = useMotionValue(0);
  const springY = useSpring(rawY, { stiffness: 125, damping: 18, mass: 0.85 });
  const springX = useSpring(rawX, { stiffness: 140, damping: 20, mass: 0.75 });

  // Ánh sáng lướt mềm theo góc xoay 3D
  const sheenPos = useTransform(springY, (y) => {
    const mod = ((y % 180) + 180) % 180;
    return 15 + (mod / 180) * 70;
  });
  const sheenOpacity = useTransform(springY, (y) => {
    const rad = (y * Math.PI) / 180;
    return Math.abs(Math.sin(rad)) * 0.28 + 0.04;
  });
  const sheenBg = useMotionTemplate`linear-gradient(115deg, transparent ${sheenPos}%, rgba(255, 248, 236, 0.72) calc(${sheenPos}% + 10%), transparent calc(${sheenPos}% + 22%))`;

  const dragRef = useRef<{
    active: boolean;
    pointerId: number;
    lastX: number;
    lastY: number;
    velX: number;
    lastTime: number;
  }>({ active: false, pointerId: -1, lastX: 0, lastY: 0, velX: 0, lastTime: 0 });

  useEffect(() => {
    const id = window.setTimeout(() => setShowDragHint(false), 5200);
    return () => clearTimeout(id);
  }, []);

  useEffect(() => {
    if (!expanded) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setExpanded(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [expanded]);

  const onPointerDown = (e: PointerEvent<HTMLDivElement>) => {
    const target = e.target as HTMLElement;
    if (target.closest('button, a')) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    dragRef.current = {
      active: true,
      pointerId: e.pointerId,
      lastX: e.clientX,
      lastY: e.clientY,
      velX: 0,
      lastTime: performance.now(),
    };
    setDragging(true);
    setShowDragHint(false);
  };

  const onPointerMove = (e: PointerEvent<HTMLDivElement>) => {
    const d = dragRef.current;
    if (!d.active || d.pointerId !== e.pointerId) return;
    const now = performance.now();
    const dt = Math.max(8, now - d.lastTime);
    const dx = e.clientX - d.lastX;
    const dy = e.clientY - d.lastY;

    d.lastX = e.clientX;
    d.lastY = e.clientY;
    d.lastTime = now;
    d.velX = (dx / dt) * 16; // px per frame (~60fps)

    rawY.set(rawY.get() + dx * 0.56);
    const nextX = Math.max(-28, Math.min(28, rawX.get() - dy * 0.34));
    rawX.set(nextX);
  };

  const releaseDrag = (e: PointerEvent<HTMLDivElement>) => {
    const d = dragRef.current;
    if (!d.active || d.pointerId !== e.pointerId) return;
    d.active = false;
    setDragging(false);
    if (e.currentTarget.hasPointerCapture(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId);
    }

    // Quán tính nhẹ rồi tự hít mượt về bội số gần nhất của 180° (0° Thư tay / 180° Thiệp sến)
    const projectedY = rawY.get() + d.velX * 7.5;
    const snappedY = Math.round(projectedY / 180) * 180;
    rawY.set(snappedY);
    rawX.set(0);
  };

  const flipQuick = () => {
    setShowDragHint(false);
    const currentSnap = Math.round(rawY.get() / 180) * 180;
    rawY.set(currentSnap + 180);
    rawX.set(0);
  };

  return (
    <div className="relative flex w-full flex-col items-center">
      {/* Lớp phủ mờ tông hồng đất / hoa hồng khô dịu mắt (~88% opacity, vẫn thấy mờ pháo bông & bướm 3D phía sau) */}
      <div className="heartpost-backdrop pointer-events-none fixed inset-0 z-0" aria-hidden>
        <PaperGrain opacity={0.055} />
      </div>

      {/* Góc trên phải: Thanh pill dọc trắng mờ với 3 nút icon gọn gàng */}
      <aside
        data-no-sky
        aria-label="Tùy chọn xem thư"
        className="vertical-hud-pill fixed right-3 top-4 z-40 flex flex-col items-center gap-1 rounded-full p-1.5 text-paper sm:right-5 sm:top-5"
      >
        <button
          type="button"
          onClick={() => setExpanded(true)}
          title="Phóng to đọc rõ"
          aria-label="Phóng to đọc rõ"
          className="grid h-9 w-9 place-items-center rounded-full text-paper/95 transition hover:bg-white/20 active:scale-95"
        >
          <Maximize2 className="h-4 w-4" strokeWidth={1.8} />
        </button>
        <button
          type="button"
          onClick={flipQuick}
          title="Xoay lật mặt Thiệp Sến"
          aria-label="Xoay lật mặt Thiệp Sến"
          className="grid h-9 w-9 place-items-center rounded-full text-paper/95 transition hover:bg-white/20 active:scale-95"
        >
          <RotateCw className="h-4 w-4" strokeWidth={1.8} />
        </button>
        <button
          type="button"
          onClick={onClose}
          title="Quay lại bầu trời 2027"
          aria-label="Quay lại bầu trời 2027"
          className="grid h-9 w-9 place-items-center rounded-full text-paper/95 transition hover:bg-white/20 active:scale-95"
        >
          <X className="h-4 w-4" strokeWidth={1.8} />
        </button>
      </aside>

      {/* Khối Thư Viết Tay Lồng Phong Bì Xoay 360° Tự Do */}
      <div className="relative z-20 flex w-full max-w-[540px] flex-col items-center">
        <div className="mb-2 min-h-[1.35rem] text-center">
          <AnimatePresence>
            {showDragHint && (
              <motion.p
                initial={{ opacity: 0, y: -4 }}
                animate={{ opacity: 0.85, y: 0 }}
                exit={{ opacity: 0, y: -4 }}
                transition={{ duration: 0.45 }}
                className="font-ui text-xs text-paper/85"
              >
                Kéo xoay 360° để lật xem mặt Thiệp Sến 🌹
              </motion.p>
            )}
          </AnimatePresence>
        </div>

        <div
          data-no-sky
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMove}
          onPointerUp={releaseDrag}
          onPointerCancel={releaseDrag}
          className={`flip-scene w-full touch-none ${dragging ? 'cursor-grabbing' : 'cursor-grab'}`}
        >
          <motion.div
            className="flip-inner"
            style={{
              rotateY: springY,
              rotateX: springX,
            }}
          >
            {/* Lớp độ dày mép giấy 3D nằm kẹp giữa 2 mặt khi xoay 360° */}
            <div
              aria-hidden
              className="pointer-events-none col-start-1 row-start-1 rounded-[22px] bg-[#ead5dc]"
              style={{ transform: 'translateZ(-1px)' }}
            />

            {/* Mặt 0°: Tờ thư viết tay răng cưa lồng phong bì hồng phấn */}
            <div className="face face-front relative">
              <HeartpostLetterFace />
              <motion.div
                aria-hidden
                className="pointer-events-none absolute inset-0 z-30 rounded-[18px] mix-blend-soft-light"
                style={{ background: sheenBg, opacity: sheenOpacity }}
              />
            </div>

            {/* Mặt 180°: Thiệp Sến Hoa Hồng hài hước */}
            <div className="face face-back relative">
              <SenPostcardFace />
              <motion.div
                aria-hidden
                className="pointer-events-none absolute inset-0 z-30 rounded-[22px] mix-blend-soft-light"
                style={{ background: sheenBg, opacity: sheenOpacity }}
              />
            </div>
          </motion.div>
        </div>
      </div>

      {/* Góc dưới trái: Thẻ nhạc mini Spotify + Polaroid mini dán 2 miếng washi tape hồng */}
      <SpotifyPolaroidCluster />

      {/* Modal Phóng To Đọc Rõ */}
      <AnimatePresence>
        {expanded && (
          <motion.div
            data-no-sky
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.25 }}
            onClick={() => setExpanded(false)}
            className="fixed inset-0 z-50 flex items-center justify-center bg-[#1c0c14]/82 p-4 backdrop-blur-md"
          >
            <motion.article
              initial={{ opacity: 0, scale: 0.94, y: 12 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 10 }}
              transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
              onClick={(e) => e.stopPropagation()}
              className="relative max-h-[88dvh] w-full max-w-2xl overflow-y-auto rounded-2xl bg-[#faf4e8] p-6 text-[#36272b] shadow-2xl sm:p-10"
            >
              <PaperGrain opacity={0.05} />
              <button
                type="button"
                onClick={() => setExpanded(false)}
                aria-label="Đóng chế độ phóng to"
                className="absolute right-4 top-4 z-20 grid h-9 w-9 place-items-center rounded-full bg-[#36272b]/10 text-[#36272b] transition hover:bg-[#36272b]/20"
              >
                <X className="h-4 w-4" strokeWidth={2} />
              </button>

              <div className="relative z-10">
                <h2 className="pr-10 font-letter text-lg leading-[2.2] text-[#6d2642] sm:text-xl">
                  Happy New Year 2027, Mỹ Phương 🩷
                </h2>
                <div className="heartpost-lined mt-3 space-y-3 text-[15px] sm:text-[16px]">
                  {LETTER_PARAGRAPHS.map((para, i) => (
                    <p key={i}>{para}</p>
                  ))}
                </div>
                <div className="mt-6 text-right">
                  <p className="font-letter text-base text-[#6d2642]">Thương bà thật nhiều,</p>
                  <p className="font-script text-4xl font-bold text-[#982555]">Khôi ♡</p>
                </div>
              </div>
            </motion.article>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
