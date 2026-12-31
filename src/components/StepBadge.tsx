interface StepBadgeProps {
  step: 1 | 2 | 3 | 4;
  className?: string;
}

const STEP_LABELS: Record<1 | 2 | 3 | 4, string> = {
  1: 'Bước 1/4 · Thư tay',
  2: 'Bước 2/4 · Lời nguyện',
  3: 'Bước 3/4 · Chốt kèo',
  4: 'Bước 4/4 · Bất ngờ ánh sáng',
};

/**
 * Thanh tiến trình mini 4 bước có nền kính mờ tối nhẹ (`bg-black/45 backdrop-blur-md`)
 * giúp đọc rõ tuyệt đối trên nền WebGL 3D ở cả máy tính lẫn điện thoại.
 */
export function StepBadge({ step, className }: StepBadgeProps) {
  return (
    <div
      data-no-sky
      role="status"
      aria-label={STEP_LABELS[step]}
      className={`inline-flex items-center gap-2.5 rounded-full border border-white/15 bg-black/45 px-3.5 py-1.5 text-paper shadow-[0_8px_24px_-12px_rgba(0,0,0,0.75)] backdrop-blur-md ${className ?? ''}`}
    >
      <div className="flex items-center gap-1" aria-hidden>
        {([1, 2, 3, 4] as const).map((idx) => (
          <span
            key={idx}
            className={`h-1.5 rounded-full transition-all duration-300 ${
              idx === step
                ? 'w-4 bg-gradient-to-r from-[#ff9ec4] to-[#ffd88a]'
                : idx < step
                  ? 'w-1.5 bg-[#ff9ec4]/85'
                  : 'w-1.5 bg-white/25'
            }`}
          />
        ))}
      </div>
      <span className="font-ui text-[11px] font-medium tracking-wide text-paper/95 sm:text-xs">
        {STEP_LABELS[step]}
      </span>
    </div>
  );
}
