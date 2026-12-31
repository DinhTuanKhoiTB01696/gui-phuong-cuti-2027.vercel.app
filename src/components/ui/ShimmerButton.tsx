import { motion, type HTMLMotionProps } from 'framer-motion';
import type { ReactNode } from 'react';
import { cn } from '../../lib/cn';

interface ShimmerButtonProps extends Omit<HTMLMotionProps<'button'>, 'children'> {
  children: ReactNode;
  variant?: 'rose' | 'champagne';
}

/** Nút ánh kim tinh tế với vệt sáng vàng hồng quét ngang (style Magic UI / Aceternity UI) */
export function ShimmerButton({
  children,
  className,
  variant = 'rose',
  type = 'button',
  ...rest
}: ShimmerButtonProps) {
  return (
    <motion.button
      type={type}
      whileHover={{ scale: 1.025, y: -1 }}
      whileTap={{ scale: 0.97 }}
      transition={{ type: 'spring', stiffness: 420, damping: 26 }}
      className={cn(
        'shimmer-btn group relative inline-flex items-center justify-center gap-2 overflow-hidden rounded-full font-ui font-semibold tracking-wide text-paper',
        variant === 'rose' ? 'shimmer-btn-rose' : 'shimmer-btn-champagne',
        className,
      )}
      {...rest}
    >
      {/* Vệt ánh sáng vàng-hồng quét ngang */}
      <span className="shimmer-sweep pointer-events-none absolute inset-0" aria-hidden />
      {/* Ánh viền mảnh trên */}
      <span
        className="pointer-events-none absolute inset-x-4 top-0 h-px bg-gradient-to-r from-transparent via-champagne/80 to-transparent"
        aria-hidden
      />
      <span className="relative z-10 inline-flex items-center justify-center gap-2">{children}</span>
    </motion.button>
  );
}
