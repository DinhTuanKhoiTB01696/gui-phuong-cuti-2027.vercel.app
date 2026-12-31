import { useEffect, useRef, useState, type PointerEvent } from 'react';
import { AnimatePresence, motion, useMotionValue, useSpring } from 'framer-motion';
import { ArrowRight, Maximize2, Pause, Play, RotateCw, X } from 'lucide-react';
import { audioEngine, useAudioState } from '../audio/audioEngine';
import { StepBadge } from './StepBadge';
import { PaperGrain } from './ui/PaperGrain';
import { ShimmerButton } from './ui/ShimmerButton';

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
  'Noel vừa rồi là lần đầu tiên trong đời tui chở một người con gái đi lễ, đi thử ẩm thực nhà thờ và đón Giáng Sinh cùng nhau đó ✨. Lúc đưa bà về, cả xóm quanh nhà thờ ai cũng siêu bất ngờ khi thấy tui "về đích" trước cả ông bạn tui luôn =)))) 😂. Mấy đứa nhỏ cứ hỏi đi hỏi lại rồi khen bà xinh quá trời — nghe mà lòng tui tự hào ghê á 🥹🫶.',
  'Tính ra tui với bà mới quen nhau đúng 1 tháng thôi mà ngoảnh đi ngoảnh lại đã hết năm. 2026 của tui coi như chạy đủ 100% KPI gòi hehehe 🥳. Từ mấy lần vu vơ nhắn tin đá note nhau mà gặp được bà, tự nhiên tui vui hơn hẳn, tự tin hơn, chịu khó từ bỏ những thói quen xấu và học được cách quan tâm, chăm sóc người mình thương đàng hoàng hơn 💗.',
  'Bước sang 2027, tui chỉ mong bà luôn nhẹ đầu, ăn ngon ngủ kỹ, tự tin mua mọi món màu hồng bà thích 💐 — và có một ước mơ nhỏ xíu: tụi mình sẽ cùng nhau đi chơi một nơi thật xa, nơi chỉ có hai đứa thôi, tạm gác hết mệt mỏi để tận hưởng bình yên bên nhau nha ✨🩷✈️.',
];

const POEM_LINES = [
  'Hôm nay năm mới tới rồi',
  'Bồi hồi tui kể chuyện cười Noel',
  'Tháng 12 chạy đủ KPI',
  'Gặp được người đẹp, năm nay quá hời 🌹✨',
];

/* ───────────── Góc dưới trái: Thẻ nhạc mini Spotify + Polaroid mini dán 2 miếng washi tape hồng ───────────── */
function SpotifyPolaroidCluster() {
  const { playing } = useAudioState();
  const [polaroidSrc, setPolaroidSrc] = useState('/art/phuong-particle-portrait.png');

  return (
    <div
      data-no-sky
      className="relative z-30 mt-4 hidden self-start lg:fixed lg:bottom-5 lg:left-5 lg:mt-0 lg:block"
    >
      <div className="relative pt-12 pl-2">
        <div className="absolute left-3 top-0 z-10 w-[82px] -rotate-[7deg] rounded-[3px] bg-white p-1.5 pb-3.5 shadow-[0_12px_22px_-10px_rgba(36,8,18,0.55)]">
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

        <span
          aria-hidden
          className="washi-pink pointer-events-none absolute -left-1 top-9 z-30 h-3.5 w-11 -rotate-[34deg]"
        />
        <span
          aria-hidden
          className="washi-pink pointer-events-none absolute -right-2 bottom-2 z-30 h-3.5 w-11 -rotate-[28deg]"
        />

        <div className="spotify-mini relative z-20 flex w-[236px] items-center gap-3 rounded-2xl p-2 pr-3">
          <div className="relative h-11 w-11 shrink-0 overflow-hidden rounded-lg">
            <img
              src="/art/card-bg-fireworks.jpg"
              alt="golden hour — JVKE"
              draggable={false}
              className="h-full w-full object-cover"
            />
            <span className="absolute inset-0 bg-gradient-to-t from-black/35 to-transparent" aria-hidden />
          </div>

          <div className="min-w-0 flex-1">
            <p className="truncate font-ui text-[12.5px] font-semibold leading-tight text-paper">golden hour</p>
            <p className="mt-0.5 truncate font-ui text-[10.5px] text-paper/65">JVKE</p>
            <div className="mt-1.5 h-[3px] w-full overflow-hidden rounded-full bg-white/15">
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
            className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-paper text-[#1b0e15] shadow-md transition hover:scale-105 active:scale-95"
          >
            {playing ? (
              <Pause className="h-3.5 w-3.5 fill-current" strokeWidth={2} />
            ) : (
              <Play className="ml-0.5 h-3.5 w-3.5 fill-current" strokeWidth={2} />
            )}
          </button>
        </div>
      </div>
    </div>
  );
}

/* ───────────── Tờ thư viết tay răng cưa lồng phong bì hồng phấn — Vừa gọn 1 khung màn hình (mặt 0°) ───────────── */
function HeartpostLetterFace() {
  return (
    <div className="letter-shell relative mx-auto w-full select-none">
      {/* Tờ thư giấy kem đục 100% (#FAF4E8) rộng rãi, tối ưu chiều cao gọn gàng không phải kéo cuộn */}
      <div className="relative z-20 mx-[2.5%] -mb-9 flex flex-col sm:mx-[3%] sm:-mb-10">
        <div className="scallop-top w-full" aria-hidden />
        <div className="flex w-full">
          <div className="scallop-left shrink-0" aria-hidden />

          <div className="relative min-w-0 flex-1 overflow-hidden bg-[#faf4e8] px-4 pb-11 pt-4 opacity-100 sm:px-6 sm:pb-12 sm:pt-4">
            <PaperGrain opacity={0.045} />

            {/* Sticker mèo ôm tim Noel cũ ló duyên ở góc trên phải (không che chữ) */}
            <motion.img
              src="/art/sticker-heart-cat.png"
              alt="Sticker mèo ôm tim"
              draggable={false}
              className="sticker-cutout absolute right-2 top-1.5 z-20 w-[54px] sm:right-3 sm:top-2 sm:w-[64px]"
              animate={{ rotate: [4, 10, 4], y: [0, -2, 0] }}
              transition={{ duration: 4.4, repeat: Infinity, ease: 'easeInOut' }}
            />

            <div className="relative z-10">
              <h2 className="pr-[60px] pb-1 font-script text-[1.45rem] font-bold leading-[1.2] text-[#751d44] sm:pr-[74px] sm:text-[1.75rem]">
                Happy New Year 2027, Mỹ Phương 🩷
              </h2>

              <div className="heartpost-lined mt-1 space-y-1.5">
                {LETTER_PARAGRAPHS.map((para, i) => (
                  <p key={i}>{para}</p>
                ))}
              </div>

              <div className="mt-2 flex items-baseline justify-end gap-2 text-right">
                <span className="font-script text-[1.25rem] font-bold leading-snug text-[#751d44] sm:text-[1.4rem]">
                  Thương bà thật nhiều,
                </span>
                <span className="font-script text-[1.7rem] font-bold leading-none text-[#9c2257] sm:text-[1.95rem]">
                  Khôi ♡
                </span>
              </div>
            </div>
          </div>

          <div className="scallop-right shrink-0" aria-hidden />
        </div>
      </div>

      {/* Túi phong bì giấy hồng phấn pastel (#FADADD / #F7C6D4) gọn gàng ôm lấy đáy tờ thư */}
      <div className="hp-envelope-pocket relative z-20 h-[84px] w-full sm:h-[96px]">
        <PaperGrain opacity={0.055} />
        <div className="hp-fold-left" aria-hidden />
        <div className="hp-fold-right" aria-hidden />
        <div className="hp-fold-bottom" aria-hidden />

        <div className="pointer-events-none absolute inset-x-0 bottom-2.5 z-10 flex flex-col items-center justify-center">
          <span className="font-script text-sm font-bold text-[#9c4260]/85 sm:text-base">01 · 01 · 2027</span>
        </div>
      </div>

      {/* 2 sticker mini dễ thương bám duyên hai bên mép túi phong bì hồng (TUYỆT ĐỐI không che chữ) */}
      <motion.img
        src="/art/sticker-bouquet-cat.png"
        alt="Sticker mèo ôm bó hoa"
        draggable={false}
        className="sticker-cutout absolute -bottom-2.5 left-1.5 z-30 w-[56px] sm:-bottom-3 sm:left-2.5 sm:w-[68px]"
        animate={{ rotate: [-7, -2, -7] }}
        transition={{ duration: 4.8, repeat: Infinity, ease: 'easeInOut' }}
      />
      <motion.img
        src="/art/sticker-chihuahua.png"
        alt="Sticker cún chihuahua vui nhộn"
        draggable={false}
        className="sticker-cutout absolute -bottom-2 right-1.5 z-30 w-[52px] sm:-bottom-2.5 sm:right-2.5 sm:w-[62px]"
        animate={{ rotate: [5, 10, 5] }}
        transition={{ duration: 4.2, repeat: Infinity, ease: 'easeInOut' }}
      />
    </div>
  );
}

/* ───────────── Mặt sau (180°): Thiệp Sến Hoa Hồng — Chữ thơ nổi rõ, sticker gọn góc KHÔNG đè caption ───────────── */
function SenPostcardFace() {
  return (
    <div className="sen-art-card relative flex h-full min-h-[430px] w-full flex-col items-center justify-center overflow-hidden rounded-[22px] px-6 pb-20 pt-8 text-center select-none sm:min-h-[465px] sm:px-10 sm:pb-24 sm:pt-10">
      <img
        src="/art/card-bg-roses.jpg"
        alt=""
        aria-hidden
        draggable={false}
        className="pointer-events-none absolute inset-0 h-full w-full object-cover object-center"
      />
      <div className="sen-halo pointer-events-none absolute inset-[8%] rounded-full" aria-hidden />

      <div className="relative z-10 mx-auto max-w-[30rem] px-2">
        <p className="wordart-flourish text-xl leading-tight sm:text-2xl">Happy New Year 2027</p>
        <h2 className="mt-1.5 font-sen text-2xl font-extrabold leading-[1.14] tracking-tight sm:text-3xl">
          <WordArtText text="Năm Mới Tới Rồi!" strokeWidth={8} gradient="rose-gold" />
        </h2>
        <div className="mt-4 space-y-1.5 sm:mt-5 sm:space-y-2">
          {POEM_LINES.map((line, i) => (
            <p key={i} className="font-sen text-base font-extrabold leading-[1.35] sm:text-lg">
              <WordArtText
                text={line}
                strokeWidth={6}
                gradient={i % 2 === 0 ? 'magenta-champagne' : 'warm-rose'}
              />
            </p>
          ))}
        </div>
      </div>

      {/* 2 Sticker tách nền gọn ở 2 góc dưới, chừa đệm rộng ở giữa để KHÔNG đè lên câu caption */}
      <motion.img
        src="/art/sticker-kitten.png"
        alt="Sticker mèo trắng ôm hoa hồng"
        draggable={false}
        className="sticker-cutout absolute bottom-2 left-2 z-20 w-[62px] sm:bottom-2.5 sm:left-3 sm:w-[82px]"
        animate={{ rotate: [-3, 3, -3] }}
        transition={{ duration: 4.2, repeat: Infinity, ease: 'easeInOut' }}
      />
      <motion.img
        src="/art/sticker-chihuahua.png"
        alt="Sticker chihuahua đội vương miện nơ hồng"
        draggable={false}
        className="sticker-cutout absolute bottom-2 right-2 z-20 w-[62px] sm:bottom-2.5 sm:right-3 sm:w-[82px]"
        animate={{ rotate: [3, -3, 3] }}
        transition={{ duration: 4.5, repeat: Infinity, ease: 'easeInOut' }}
      />

      <p
        className="pointer-events-none absolute bottom-3.5 left-0 right-0 z-10 px-20 text-center font-script text-[15px] font-bold leading-snug text-[#8b174b] sm:bottom-4 sm:px-24 sm:text-lg"
        style={{ textShadow: '0 0 8px rgba(255,250,247,0.96), 0 1px 0 rgba(255,255,255,0.95)' }}
      >
        Thương lắm mới chúc sến vầy đó nha 🌹✨
      </p>
    </div>
  );
}

interface FeaturedPostcardProps {
  onClose: () => void;
  onNextStep: () => void;
}

/* ───────────── Bước 1/4: Bức thư phong cách heartpost xoay 360° vừa gọn 1 màn hình ───────────── */
export function FeaturedPostcard({ onClose, onNextStep }: FeaturedPostcardProps) {
  const [expanded, setExpanded] = useState(false);
  const [dragging, setDragging] = useState(false);
  const { playing } = useAudioState();

  const rawY = useMotionValue(0);
  const rawX = useMotionValue(0);
  const springY = useSpring(rawY, { stiffness: 125, damping: 18, mass: 0.85 });
  const springX = useSpring(rawX, { stiffness: 140, damping: 20, mass: 0.75 });

  const dragRef = useRef<{
    active: boolean;
    pointerId: number;
    lastX: number;
    lastY: number;
    velX: number;
    lastTime: number;
  }>({ active: false, pointerId: -1, lastX: 0, lastY: 0, velX: 0, lastTime: 0 });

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
    d.velX = (dx / dt) * 16;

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

    const projectedY = rawY.get() + d.velX * 7.5;
    const snappedY = Math.round(projectedY / 180) * 180;
    rawY.set(snappedY);
    rawX.set(0);
  };

  const flipQuick = () => {
    const currentSnap = Math.round(rawY.get() / 180) * 180;
    rawY.set(currentSnap + 180);
    rawX.set(0);
  };

  return (
    <div className="relative flex w-full flex-col items-center">
      {/* Lớp phủ mờ tông hồng đất / hoa hồng khô dịu mắt */}
      <div className="heartpost-backdrop pointer-events-none fixed inset-0 z-0" aria-hidden>
        <PaperGrain opacity={0.055} />
      </div>

      {/* Góc trên phải: Thanh pill dọc tối mờ độ tương phản cao */}
      <aside
        data-no-sky
        aria-label="Tùy chọn xem thư"
        className="fixed right-3 top-3 z-40 flex flex-col items-center gap-1 rounded-full border border-white/20 bg-black/45 p-1.5 text-paper shadow-[0_14px_30px_-14px_rgba(0,0,0,0.65)] backdrop-blur-md sm:right-5 sm:top-4"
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
          onClick={() => audioEngine.toggle()}
          title={playing ? 'Tạm dừng nhạc' : 'Phát nhạc'}
          aria-label={playing ? 'Tạm dừng golden hour' : 'Phát golden hour'}
          className="grid h-9 w-9 place-items-center rounded-full text-champagne transition hover:bg-white/20 active:scale-95 lg:hidden"
        >
          {playing ? <Pause className="h-4 w-4" strokeWidth={1.8} /> : <Play className="ml-0.5 h-4 w-4" strokeWidth={1.8} />}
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

      {/* Khung thư rộng rãi cân đối max-w-[540px], vừa khít trọn 1 màn hình không cần kéo cuộn */}
      <div className="relative z-30 flex w-[92vw] max-w-[540px] flex-col items-center">
        <div className="mb-2 flex flex-col items-center gap-1.5 text-center">
          <StepBadge step={1} />
          <p
            data-no-sky
            className="rounded-full border border-white/15 bg-black/45 px-3 py-1 font-ui text-[11px] leading-snug text-paper/95 shadow-sm backdrop-blur-md sm:text-xs"
          >
            👆 Kéo ngang tờ thư hoặc bấm nút xoay bên phải để lật mặt sau xem Thiệp Sến nha ↻
          </p>
        </div>

        <div
          data-no-sky
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMove}
          onPointerUp={releaseDrag}
          onPointerCancel={releaseDrag}
          className={`flip-scene h-auto w-full touch-none ${dragging ? 'cursor-grabbing' : 'cursor-grab'}`}
        >
          <motion.div
            className="flip-inner"
            style={{
              rotateY: springY,
              rotateX: springX,
            }}
          >
            <div className="face face-front">
              <HeartpostLetterFace />
            </div>

            <div className="face face-back">
              <SenPostcardFace />
            </div>
          </motion.div>
        </div>

        <div data-no-sky className="mt-4 flex justify-center">
          <ShimmerButton onClick={onNextStep} className="whitespace-nowrap px-6 py-2.5 text-xs sm:px-7 sm:py-3 sm:text-sm">
            <span>Đọc xong rồi • Sang Bước 2: Lời Nguyện</span>
            <ArrowRight className="h-4 w-4 text-champagne" strokeWidth={2} />
          </ShimmerButton>
        </div>
      </div>

      {/* Góc dưới trái (desktop rộng): Thẻ nhạc mini Spotify + Polaroid mini */}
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
                <h2 className="pr-10 pb-2 font-script text-3xl font-bold text-[#751d44] sm:text-4xl">
                  Happy New Year 2027, Mỹ Phương 🩷
                </h2>
                <div className="heartpost-lined mt-2 space-y-2.5 text-[16px] sm:text-[17px]">
                  {LETTER_PARAGRAPHS.map((para, i) => (
                    <p key={i}>{para}</p>
                  ))}
                </div>
                <div className="mt-6 text-right">
                  <p className="font-script text-2xl font-bold text-[#751d44]">Thương bà thật nhiều,</p>
                  <p className="font-script text-4xl font-bold text-[#9c2257]">Khôi ♡</p>
                </div>
              </div>
            </motion.article>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
