import { useState } from 'react';
import { POSTCARDS } from '../data/postcards';
import { fireworks } from '../fx/fireworks';
import { emojiRain } from '../fx/emojiRain';
import { ChotKeo, PostcardBack, PostcardFront } from './Postcard';

const ACCEPT_KEY = 'hny2027:accepted';

export function PostcardDeck({ onFinish }: { onFinish: () => void }) {
  const [index, setIndex] = useState(0);
  const [flipped, setFlipped] = useState(false);
  const [accepted, setAccepted] = useState(() => {
    try {
      return localStorage.getItem(ACCEPT_KEY) === '1';
    } catch {
      return false;
    }
  });
  const [justAccepted, setJustAccepted] = useState(false);
  const card = POSTCARDS[index];
  const total = POSTCARDS.length;

  const go = (n: number) => {
    if (n < 0 || n >= total) return;
    setFlipped(false);
    setIndex(n);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const accept = () => {
    setAccepted(true);
    setJustAccepted(true);
    try {
      localStorage.setItem(ACCEPT_KEY, '1');
    } catch {
      /* ignore */
    }
    fireworks.celebrate();
    emojiRain.rain();
    emojiRain.spawn(window.innerWidth / 2, window.innerHeight / 2, 18);
    window.setTimeout(onFinish, 3200);
  };

  const showStamp = card.interactive && accepted;

  return (
    <section className="mx-auto flex min-h-[100dvh] w-full max-w-5xl flex-col items-center px-3 pb-16 pt-20 sm:px-6">
      <p className="fade-up mb-5 text-center font-display text-xl italic text-paper/90 sm:text-2xl">
        Bưu thiếp đầu năm gửi Mỹ Phương 💌
      </p>

      <div data-no-sky className="w-full">
        <div key={index} className="card-enter flip-scene w-full">
          <div className={`flip-inner ${flipped ? 'is-flipped' : ''}`}>
            <div className="face face-front" aria-hidden={flipped}>
              <PostcardFront card={card}>{card.interactive && <ChotKeo accepted={accepted} onAccept={accept} />}</PostcardFront>
            </div>
            <div className="face face-back" aria-hidden={!flipped}>
              <PostcardBack card={card}>{card.interactive && <ChotKeo accepted={accepted} onAccept={accept} light />}</PostcardBack>
            </div>
          </div>
          {showStamp && (
            <div className={`approve-stamp ${justAccepted ? 'animate' : ''}`} aria-live="polite">
              ĐÃ DUYỆT ĐỒNG HÀNH 2027 🫶
            </div>
          )}
        </div>

        {/* điều khiển */}
        <div className="mt-6 flex flex-col items-center gap-4">
          <button
            type="button"
            onClick={() => setFlipped((f) => !f)}
            className="glow-button rounded-full px-7 py-3 font-round text-base font-bold text-white"
          >
            {flipped ? 'Lật lại mặt trước ↺' : 'Lật mặt sau đọc thật lòng ↻'}
          </button>

          <div className="flex items-center gap-3">
            <button type="button" onClick={() => go(index - 1)} disabled={index === 0} className="nav-btn" aria-label="Tấm trước">
              ←
            </button>
            <div className="flex items-center gap-1.5">
              {POSTCARDS.map((c, i) => (
                <button
                  key={c.no}
                  type="button"
                  onClick={() => go(i)}
                  aria-label={`Tấm ${i + 1}`}
                  className={`h-2.5 rounded-full transition-all ${i === index ? 'w-7 bg-blush' : 'w-2.5 bg-white/35 hover:bg-white/60'}`}
                />
              ))}
            </div>
            <span className="min-w-[3.2rem] text-center font-round text-sm font-bold text-paper">
              {index + 1}/{total}
            </span>
            <button type="button" onClick={() => go(index + 1)} disabled={index === total - 1} className="nav-btn" aria-label="Tấm sau">
              →
            </button>
          </div>

          {accepted && !justAccepted && (
            <button type="button" onClick={onFinish} className="font-round text-sm font-semibold text-champagne underline decoration-dotted underline-offset-4">
              Tới Bảng Lưu Bút 2027 📌
            </button>
          )}
        </div>
      </div>
    </section>
  );
}
