import { useMemo } from 'react';
import { motion } from 'framer-motion';

interface GardenForegroundProps {
  /** Dịu xuống nhẹ khi đang đọc thư viết tay */
  dimmed?: boolean;
}

/**
 * Lớp tiền cảnh vườn hoa hồng & hoa anh đào thật (`/art/garden-roses-foreground.png`)
 * phủ full chiều ngang đáy màn hình, đung đưa siêu nhẹ theo gió + đom đóm vàng li ti bay lơ lửng.
 * Nằm trên canvas WebGL (`z-[5]`), dưới modal thư & thanh dock, `pointer-events-none`.
 */
export function GardenForeground({ dimmed = false }: GardenForegroundProps) {
  const fireflies = useMemo(
    () =>
      Array.from({ length: 18 }, (_, i) => {
        const left = 3 + ((i * 5.4 + (i % 3) * 2.1) % 94);
        const distFromCenter = Math.abs(left - 50) / 50;
        // Đom đóm bay bám theo hình vòng cung của khóm hoa (2 bên cao hơn, giữa thấp hơn)
        const bottom = 10 + distFromCenter * 46 + ((i * 17) % 24);
        return {
          id: i,
          left: `${left}%`,
          bottom: `${bottom}%`,
          size: 3 + (i % 3) * 1.4,
          dur: 2.8 + (i % 5) * 0.65,
          delay: (i % 7) * 0.4,
          dx: (i % 2 === 0 ? 1 : -1) * (8 + (i % 4) * 4),
          dy: -(10 + (i % 3) * 7),
        };
      }),
    [],
  );

  return (
    <div
      aria-hidden
      className={`pointer-events-none fixed inset-x-0 bottom-0 z-[5] overflow-hidden transition-opacity duration-700 ${
        dimmed ? 'opacity-35' : 'opacity-95'
      }`}
    >
      {/* Khóm hoa hồng & anh đào thật đung đưa cực nhẹ theo gió */}
      <motion.div
        animate={{ rotate: [-0.35, 0.35, -0.35], x: [-3, 3, -3] }}
        transition={{ duration: 9, repeat: Infinity, ease: 'easeInOut' }}
        style={{ transformOrigin: 'bottom center' }}
        className="relative mx-auto w-[104%] -translate-x-[2%]"
      >
        <img
          src="/art/garden-roses-foreground.png"
          alt=""
          draggable={false}
          className="block max-h-[30dvh] w-full select-none object-cover object-bottom sm:max-h-[34dvh]"
          style={{ filter: 'drop-shadow(0 -8px 24px rgba(10, 4, 14, 0.55))' }}
        />

        {/* Đom đóm vàng li ti bay lơ lửng trên cụm hoa hồng */}
        <div className="absolute inset-0">
          {fireflies.map((ff) => (
            <motion.span
              key={ff.id}
              className="absolute rounded-full bg-[#ffe89e]"
              style={{
                left: ff.left,
                bottom: ff.bottom,
                width: ff.size,
                height: ff.size,
                boxShadow: '0 0 8px 2px rgba(255, 224, 138, 0.82)',
              }}
              animate={{
                opacity: [0.15, 0.95, 0.2],
                x: [0, ff.dx, 0],
                y: [0, ff.dy, 0],
                scale: [0.75, 1.25, 0.75],
              }}
              transition={{
                duration: ff.dur,
                delay: ff.delay,
                repeat: Infinity,
                ease: 'easeInOut',
              }}
            />
          ))}
        </div>
      </motion.div>
    </div>
  );
}
