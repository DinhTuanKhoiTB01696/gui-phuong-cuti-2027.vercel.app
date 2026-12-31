import { useEffect, useRef, useState } from 'react';
import { audioEngine, useAudioState } from '../audio/audioEngine';
import { TRACKS } from '../data/tracks';

function EqBars() {
  return (
    <span className="eq" aria-hidden>
      <i />
      <i />
      <i />
    </span>
  );
}

export function Jukebox() {
  const s = useAudioState();
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const current = TRACKS[s.trackIndex];

  useEffect(() => {
    if (!open) return;
    const onDown = (e: PointerEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener('pointerdown', onDown);
    return () => document.removeEventListener('pointerdown', onDown);
  }, [open]);

  return (
    <div ref={ref} data-no-sky className="jukebox fixed right-3 z-50 flex flex-col items-end sm:right-5">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
        className="glass-pill flex items-center gap-2 rounded-full px-4 py-2 font-round text-sm font-bold text-paper"
      >
        🎵 Chọn nhạc {s.playing && <EqBars />}
      </button>

      {open && (
        <div className="jukebox-panel mt-2 w-[min(92vw,360px)] rounded-3xl p-4 text-left">
          <div className="flex items-center justify-between gap-3">
            <div>
              <p className="font-display text-lg font-semibold italic text-paper">Máy chọn nhạc của Phương</p>
              <p className="font-round text-xs text-blush/80">Thích bài nào bấm bài đó nha 🎶</p>
            </div>
            <button
              type="button"
              onClick={() => audioEngine.toggle()}
              aria-label={s.playing ? 'Tạm dừng' : 'Phát nhạc'}
              className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-gradient-to-br from-blush to-magenta text-lg text-white shadow-lg shadow-magenta/40"
            >
              {s.playing ? '❚❚' : '▶'}
            </button>
          </div>

          <div className="mt-3 rounded-2xl bg-white/10 px-3 py-2">
            <p className="truncate font-round text-sm font-bold text-paper">{current.title}</p>
            <div className="mt-1 flex flex-wrap items-center gap-1.5">
              <span className="font-round text-[11px] text-champagne/90">{current.tag}</span>
              {s.mode === 'demo' && <span className="demo-tag">Bản demo • chờ thêm file nhạc</span>}
            </div>
          </div>

          <ul className="mt-3 max-h-[52vh] space-y-1.5 overflow-y-auto pr-1">
            {TRACKS.map((t, i) => {
              const active = i === s.trackIndex;
              return (
                <li key={t.id}>
                  <button
                    type="button"
                    onClick={() => audioEngine.selectTrack(i)}
                    className={`flex w-full items-center gap-3 rounded-2xl px-3 py-2 text-left transition ${
                      active ? 'bg-gradient-to-r from-magenta/70 to-blush/50 shadow-md' : 'hover:bg-white/10'
                    }`}
                  >
                    <span className="grid h-7 w-7 shrink-0 place-items-center rounded-full bg-white/15 font-round text-xs font-bold text-paper">
                      {active && s.playing ? <EqBars /> : i + 1}
                    </span>
                    <span className="min-w-0">
                      <span className="block truncate font-round text-sm font-semibold text-paper">{t.title}</span>
                      <span className="block font-round text-[11px] text-paper/65">
                        {t.tag}
                        {s.missing.includes(i) && ' • demo piano'}
                      </span>
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>
        </div>
      )}
    </div>
  );
}
