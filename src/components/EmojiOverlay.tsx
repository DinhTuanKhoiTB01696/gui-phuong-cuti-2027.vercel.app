import { useEffect, useState, type CSSProperties } from 'react';
import { emojiRain, type EmojiItem } from '../fx/emojiRain';

export function EmojiOverlay() {
  const [items, setItems] = useState<EmojiItem[]>([]);

  useEffect(
    () =>
      emojiRain.subscribe((batch) => {
        setItems((prev) => [...prev, ...batch].slice(-70));
        const ids = new Set(batch.map((b) => b.id));
        const life = Math.max(...batch.map((b) => b.dur + b.delay)) * 1000 + 250;
        window.setTimeout(() => setItems((prev) => prev.filter((it) => !ids.has(it.id))), life);
      }),
    [],
  );

  return (
    <div className="pointer-events-none fixed inset-0 z-30 overflow-hidden" aria-hidden>
      {items.map((it) => (
        <span
          key={it.id}
          className={it.fall ? 'emoji-fall' : 'emoji-float'}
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
