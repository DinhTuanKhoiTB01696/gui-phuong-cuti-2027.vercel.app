import { useId } from 'react';
import { cn } from '../../lib/cn';

/** Vân giấy cotton siêu mịn bằng SVG fractalNoise turbulence (opacity 0.045) */
export function PaperGrain({ className, opacity = 0.045 }: { className?: string; opacity?: number }) {
  const id = `grain-${useId().replace(/:/g, '')}`;
  return (
    <svg
      aria-hidden
      className={cn('pointer-events-none absolute inset-0 h-full w-full rounded-[inherit]', className)}
      style={{ opacity }}
    >
      <filter id={id}>
        <feTurbulence type="fractalNoise" baseFrequency="0.82" numOctaves="3" stitchTiles="stitch" />
        <feColorMatrix type="saturate" values="0" />
      </filter>
      <rect width="100%" height="100%" filter={`url(#${id})`} />
    </svg>
  );
}
