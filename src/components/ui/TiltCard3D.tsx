import { useRef, type PointerEvent, type ReactNode } from 'react';
import { motion, useMotionTemplate, useMotionValue, useSpring } from 'framer-motion';
import { cn } from '../../lib/cn';

interface TiltCard3DProps {
  children: ReactNode;
  className?: string;
  maxTilt?: number;
  disabled?: boolean;
}

/** Hiệu ứng nghiêng 3D theo chuột/chạm kèm lớp ánh bóng (glare sheen) mềm mượt */
export function TiltCard3D({ children, className, maxTilt = 4.5, disabled = false }: TiltCard3DProps) {
  const ref = useRef<HTMLDivElement>(null);

  const rawX = useMotionValue(0);
  const rawY = useMotionValue(0);
  const glareX = useMotionValue(50);
  const glareY = useMotionValue(50);
  const glareOpacity = useMotionValue(0);

  const rotateX = useSpring(rawX, { stiffness: 180, damping: 24, mass: 0.6 });
  const rotateY = useSpring(rawY, { stiffness: 180, damping: 24, mass: 0.6 });
  const smoothOpacity = useSpring(glareOpacity, { stiffness: 180, damping: 26 });

  const glareBg = useMotionTemplate`radial-gradient(420px circle at ${glareX}% ${glareY}%, rgba(255, 241, 224, 0.24), rgba(255, 182, 213, 0.08) 42%, transparent 72%)`;

  const onMove = (e: PointerEvent<HTMLDivElement>) => {
    if (disabled || !ref.current) return;
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return;
    const rect = ref.current.getBoundingClientRect();
    const px = Math.min(1, Math.max(0, (e.clientX - rect.left) / rect.width));
    const py = Math.min(1, Math.max(0, (e.clientY - rect.top) / rect.height));
    rawX.set((0.5 - py) * maxTilt * 2);
    rawY.set((px - 0.5) * maxTilt * 2);
    glareX.set(px * 100);
    glareY.set(py * 100);
    glareOpacity.set(1);
  };

  const onLeave = () => {
    rawX.set(0);
    rawY.set(0);
    glareOpacity.set(0);
  };

  return (
    <div
      ref={ref}
      onPointerMove={onMove}
      onPointerLeave={onLeave}
      onPointerCancel={onLeave}
      className={cn('relative', className)}
      style={{ perspective: 1600 }}
    >
      <motion.div
        style={{
          rotateX: disabled ? 0 : rotateX,
          rotateY: disabled ? 0 : rotateY,
        }}
        className="relative w-full will-change-transform"
      >
        {children}
        <motion.div
          aria-hidden
          className="pointer-events-none absolute inset-0 z-20 rounded-[inherit]"
          style={{
            background: glareBg,
            opacity: disabled ? 0 : smoothOpacity,
            mixBlendMode: 'soft-light',
          }}
        />
      </motion.div>
    </div>
  );
}
