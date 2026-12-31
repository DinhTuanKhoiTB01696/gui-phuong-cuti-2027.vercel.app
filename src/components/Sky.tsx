import { useEffect, useMemo, useRef, useState, type CSSProperties } from 'react';
import { fireworks } from '../fx/fireworks';
import { emojiRain, type EmojiItem } from '../fx/emojiRain';

/** Nền trời đêm tím rượu + sao lấp lánh (CSS tĩnh, rất nhẹ) */
export function SkyBackdrop() {
  const stars = useMemo(
    () =>
      Array.from({ length: 70 }, (_, i) => ({
        id: i,
        left: Math.random() * 100,
        top: Math.random() * 75,
        size: Math.random() * 2 + 0.8,
        delay: Math.random() * 4,
        dur: 2.5 + Math.random() * 3,
      })),
    [],
  );
  return (
    <div className="sky-backdrop" aria-hidden>
      {stars.map((s) => (
        <span
          key={s.id}
          className="star"
          style={{ left: `${s.left}%`, top: `${s.top}%`, width: s.size, height: s.size, animationDelay: `${s.delay}s`, animationDuration: `${s.dur}s` }}
        />
      ))}
      <div className="sky-haze" />
    </div>
  );
}

export function FireworksCanvas() {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    if (!ref.current) return;
    fireworks.mount(ref.current);
    return () => fireworks.unmount();
  }, []);
  return <canvas ref={ref} className="pointer-events-none fixed inset-0 z-0" aria-hidden />;
}

export function EmojiRain() {
  const [items, setItems] = useState<EmojiItem[]>([]);
  useEffect(
    () =>
      emojiRain.subscribe((batch) => {
        setItems((prev) => [...prev, ...batch].slice(-110));
        const ids = new Set(batch.map((b) => b.id));
        const life = Math.max(...batch.map((b) => b.dur + b.delay)) * 1000 + 200;
        window.setTimeout(() => setItems((prev) => prev.filter((it) => !ids.has(it.id))), life);
      }),
    [],
  );
  return (
    <div className="pointer-events-none fixed inset-0 z-40 overflow-hidden" aria-hidden>
      {items.map((it) => (
        <span
          key={it.id}
          className={it.fall ? 'emoji-fall' : 'emoji-pop'}
          style={
            {
              left: it.x,
              top: it.y,
              '--dx': `${it.dx}px`,
              '--up': `${it.up}px`,
              '--dy': `${it.dy}px`,
              '--rot': `${it.rot}deg`,
              '--s': it.scale,
              animationDuration: `${it.dur}s`,
              animationDelay: `${it.delay}s`,
            } as CSSProperties
          }
        >
          {it.emoji}
        </span>
      ))}
    </div>
  );
}
