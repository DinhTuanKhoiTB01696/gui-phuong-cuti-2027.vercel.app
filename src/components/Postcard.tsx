import { useId, useRef, useState, type PointerEvent, type ReactNode } from 'react';
import type { Postcard } from '../data/postcards';
import { Polaroid } from './Polaroid';
import { RichText } from './RichText';

const FLOWERS = ['🌸', '🌹', '🌷', '🌹'];

/* ───────────── MẶT TRƯỚC: "THIỆP SẾN" ───────────── */
export function PostcardFront({ card, children }: { card: Postcard; children?: ReactNode }) {
  const [tl, tr, bl, br] = card.front.stickers;
  const row = (n: number, offset = 0) => Array.from({ length: n }, (_, i) => FLOWERS[(i + offset) % FLOWERS.length]);
  return (
    <div className="sen-card relative flex h-full min-h-[480px] flex-col items-center justify-center overflow-hidden rounded-[28px] px-6 py-14 text-center sm:min-h-[540px] sm:px-14">
      {/* viền hoa hồng phấn */}
      <div className="flower-row top-1.5" aria-hidden>{row(11).map((f, i) => <span key={i}>{f}</span>)}</div>
      <div className="flower-row bottom-1.5" aria-hidden>{row(11, 2).map((f, i) => <span key={i}>{f}</span>)}</div>
      <div className="flower-col left-1.5" aria-hidden>{row(7, 1).map((f, i) => <span key={i}>{f}</span>)}</div>
      <div className="flower-col right-1.5" aria-hidden>{row(7, 3).map((f, i) => <span key={i}>{f}</span>)}</div>
      <div className="pointer-events-none absolute inset-7 rounded-[20px] border-[3px] border-dashed border-white/80 sm:inset-9" aria-hidden />

      {/* sticker góc */}
      <span className="sticker left-9 top-9 -rotate-12" aria-hidden>{tl}</span>
      <span className="sticker right-9 top-9 rotate-12" aria-hidden>{tr}</span>
      <span className="sticker bottom-12 left-9 rotate-6" aria-hidden>{bl}</span>
      <span className="sticker bottom-12 right-9 -rotate-6" aria-hidden>{br}</span>

      {/* bươm bướm phát sáng + lấp lánh */}
      <span className="butterfly left-[16%] top-[22%]" aria-hidden>🦋</span>
      <span className="butterfly right-[14%] top-[40%]" style={{ animationDelay: '-1.4s' }} aria-hidden>🦋</span>
      <span className="butterfly bottom-[24%] left-[24%]" style={{ animationDelay: '-2.6s' }} aria-hidden>🦋</span>
      <span className="sparkle left-[30%] top-[14%]" aria-hidden>✨</span>
      <span className="sparkle right-[26%] top-[18%]" style={{ animationDelay: '-.8s' }} aria-hidden>✨</span>
      <span className="sparkle bottom-[18%] right-[30%]" style={{ animationDelay: '-1.6s' }} aria-hidden>✨</span>

      <div className="relative z-10 max-w-xl">
        <h2 className="wordart text-[2.1rem] leading-[1.1] sm:text-6xl">{card.front.title}</h2>
        <div className="mt-6 space-y-2 sm:mt-8">
          {card.front.lines.map((l, i) => (
            <p key={i} className={`wordart-line text-xl sm:text-[1.9rem] ${i % 2 ? 'alt' : ''}`}>
              {l}
            </p>
          ))}
        </div>
        {children}
      </div>

      <p className="absolute bottom-9 left-0 right-0 z-10 px-10 text-center font-round text-[11px] font-bold text-[#9d174d]/80 sm:bottom-11 sm:text-xs">
        Thương lắm mới chúc sến vầy đó nha 🌹✨
      </p>
    </div>
  );
}

/* ───────────── MẶT SAU: "POST CARD" ───────────── */
function Postmark() {
  const id = useId().replace(/:/g, '');
  return (
    <svg viewBox="0 0 120 120" className="postmark" aria-label="Con dấu Khôi ✈ Mỹ Phương 01.01.2027">
      <defs>
        <path id={`pm-${id}`} d="M60,60 m-45,0 a45,45 0 1,1 90,0 a45,45 0 1,1 -90,0" />
      </defs>
      <circle cx="60" cy="60" r="56" fill="none" stroke="currentColor" strokeWidth="2.5" />
      <circle cx="60" cy="60" r="34" fill="none" stroke="currentColor" strokeWidth="1.5" />
      <text fontSize="10.5" fontWeight="700" fill="currentColor" letterSpacing="0.5">
        <textPath href={`#pm-${id}`} textLength="276" lengthAdjust="spacing">
          Khôi ✈ Mỹ Phương • 01.01.2027 •
        </textPath>
      </text>
      <text x="60" y="58" textAnchor="middle" fontSize="17" fontWeight="800" fill="currentColor">2027</text>
      <text x="60" y="74" textAnchor="middle" fontSize="10" fontWeight="700" fill="currentColor">♥ HNY ♥</text>
    </svg>
  );
}

function StampCorner({ no }: { no: number }) {
  return (
    <div className="relative h-[104px] w-[150px] shrink-0 sm:h-[118px] sm:w-[170px]">
      <div className="stamp-slot">
        <span>PLACE STAMP HERE</span>
      </div>
      <div className="stamp">
        <div className="stamp-inner">
          <span className="text-2xl leading-none sm:text-3xl">{no % 2 ? '😻' : '🩷'}</span>
          <span className="mt-1 font-round text-[8px] font-bold tracking-widest text-[#9d174d]">VIỆT NAM • 2027</span>
        </div>
      </div>
      <div className="absolute -left-4 top-6 text-[#c0266d]/70">
        <Postmark />
      </div>
    </div>
  );
}

export function PostcardBack({ card, children }: { card: Postcard; children?: ReactNode }) {
  const { back } = card;
  return (
    <div className="paper-card relative h-full rounded-[22px] p-5 text-[#3b1a2a] sm:p-8">
      <header className="flex items-start justify-between gap-3">
        <div>
          <p className="font-display text-3xl font-extrabold tracking-[0.18em] text-[#7a1846] sm:text-4xl">POST CARD</p>
          <p className="mt-1 font-round text-[11px] font-semibold uppercase tracking-[0.25em] text-[#b0577f]">
            Bưu thiếp 2027 • No. {String(card.no).padStart(2, '0')}/05
          </p>
        </div>
        <StampCorner no={card.no} />
      </header>

      <div className="mt-5 grid gap-6 md:grid-cols-[minmax(0,0.85fr)_1px_minmax(0,1.15fr)] md:gap-7">
        <div className="flex items-start justify-center pt-2">
          <Polaroid src={card.image} fileName={card.imageFile} index={card.no} caption={card.photoCaption} />
        </div>
        <div className="hidden bg-[#e9b9cd] md:block" aria-hidden />
        <div className="h-px bg-[#e9b9cd] md:hidden" aria-hidden />

        <div className="min-w-0">
          <h3 className="font-display text-2xl font-semibold italic leading-snug text-[#9d174d] sm:text-[1.7rem]">{back.heading}</h3>

          {back.verse && (
            <div className="verse-box mt-4">
              <p className="font-display text-[15px] italic leading-relaxed text-[#5b1838] sm:text-base">“{back.verse.quote}”</p>
              <p className="mt-2 text-right font-round text-sm font-bold text-[#b45309]">— {back.verse.source}</p>
              <p className="mt-2 border-t border-[#f3c9a0]/70 pt-2 font-round text-xs italic text-[#8a5a3c]">{back.verse.lead}</p>
            </div>
          )}

          <div className="mt-4 space-y-3 font-body text-[15px] leading-[1.8] sm:text-base">
            {back.paragraphs.map((p, i) => (
              <p key={i}>
                <RichText text={p} />
              </p>
            ))}
          </div>

          {children}

          <div className="mt-6 space-y-2 font-round text-sm text-[#7a4560]">
            <p className="address-line">Gửi: <b className="text-[#9d174d]">Nguyễn Mỹ Phương</b> 🩷</p>
            <p className="address-line">Địa chỉ: Ngay trong tim tui nè =)))</p>
          </div>
          <p className="mt-4 text-right font-script text-3xl text-[#be185d]">— Khôi 🫶</p>
        </div>
      </div>
    </div>
  );
}

/* ───────────── TẤM 5: CHỐT KÈO ───────────── */
const TEASES = ['Ấy khoan suy nghĩ gì nữa =)))', 'Bấm nút màu hồng kìa bà ơi', 'Nút này đang bảo trì nha 🛠️', 'Hông có đường lui đâu 🥺', 'Suy nghĩ chi mệt, chốt luôn đi 🩷'];

export function ChotKeo({ accepted, onAccept, light = false }: { accepted: boolean; onAccept: () => void; light?: boolean }) {
  const [pos, setPos] = useState({ x: 0, y: 0 });
  const [tease, setTease] = useState('');
  const count = useRef(0);
  const lastDodge = useRef(0);
  const boxRef = useRef<HTMLDivElement>(null);

  const dodge = () => {
    const now = Date.now();
    if (now - lastDodge.current < 160) return;
    lastDodge.current = now;
    const width = boxRef.current?.clientWidth ?? 260;
    const rx = Math.max(52, Math.min(120, width * 0.28));
    const ry = 46;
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
      <p className={`mt-6 font-round text-base font-bold ${light ? 'text-[#7a1846]' : 'text-[#9d174d]'}`}>
        Đã chốt đơn! Hẹn bà cả năm 2027 nha 🫶
      </p>
    );
  }

  return (
    <div ref={boxRef} className="relative mt-7 flex min-h-[146px] w-full flex-col items-center">
      <div className="relative flex flex-wrap items-center justify-center gap-4">
        <button type="button" onClick={onAccept} className="glow-button relative z-10 rounded-full px-7 py-3 font-round text-base font-bold text-white">
          Chốt đơn liền 🩷
        </button>
        <button
          type="button"
          onPointerEnter={onEnter}
          onPointerDown={onDown}
          onClick={dodge}
          className="dodge-btn rounded-full border-2 border-[#f0a3c4] bg-white/90 px-5 py-2.5 font-round text-sm font-bold text-[#9d4b73]"
          style={{ transform: `translate(${pos.x}px, ${pos.y}px)` }}
        >
          Để suy nghĩ...
        </button>
      </div>
      <p className="mt-7 min-h-[1.5rem] font-round text-sm font-bold text-[#be185d]" aria-live="polite">{tease}</p>
    </div>
  );
}
