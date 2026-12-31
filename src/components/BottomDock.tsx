import { motion } from 'framer-motion';
import { Sparkles } from 'lucide-react';

export type ReadingTab = 'letter' | 'blessing' | 'guestbook';

interface BottomDockProps {
  activeTab: ReadingTab | null;
  onSelect: (tab: ReadingTab) => void;
  onOpenFinale: () => void;
}

const TABS: Array<{ id: ReadingTab; step: string; label: string }> = [
  { id: 'letter', step: '1', label: 'Thư tay' },
  { id: 'blessing', step: '2', label: 'Lời nguyện' },
  { id: 'guestbook', step: '3', label: 'Chốt kèo' },
];

/**
 * Thanh pill bo tròn gọn ở đáy màn hình cho phép chuyển nhanh 4 bước bất cứ lúc nào.
 */
export function BottomDock({ activeTab, onSelect, onOpenFinale }: BottomDockProps) {
  return (
    <motion.nav
      data-no-sky
      aria-label="Điều hướng 4 bước"
      initial={{ opacity: 0, y: 24 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: 18 }}
      transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
      className="bottom-dock fixed left-1/2 z-40 max-w-[96vw] -translate-x-1/2"
    >
      <div className="flex items-center gap-1 rounded-full border border-white/15 bg-black/50 p-1.5 shadow-[0_16px_40px_-14px_rgba(0,0,0,0.85)] backdrop-blur-md">
        {TABS.map((tab) => {
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => onSelect(tab.id)}
              aria-current={active ? 'page' : undefined}
              className={`relative whitespace-nowrap rounded-full px-2.5 py-2 font-ui text-[11.5px] font-medium transition-colors sm:px-3.5 sm:text-[13px] ${
                active ? 'text-[#28111b]' : 'text-paper/85 hover:text-paper'
              }`}
            >
              {active && (
                <motion.span
                  layoutId="dock-active-pill"
                  transition={{ type: 'spring', stiffness: 360, damping: 30 }}
                  className="absolute inset-0 rounded-full bg-[#faf4e8] shadow-sm"
                />
              )}
              <span className="relative z-10">
                <span className="mr-1 opacity-70">{tab.step}.</span>
                {tab.label}
              </span>
            </button>
          );
        })}

        <span className="mx-0.5 h-5 w-px bg-white/15" aria-hidden />

        <button
          type="button"
          onClick={onOpenFinale}
          className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-full border border-champagne/40 bg-gradient-to-r from-[#b82d69] to-[#962055] px-3 py-2 font-ui text-[11.5px] font-semibold text-paper shadow-sm transition hover:brightness-110 active:scale-[0.97] sm:px-4 sm:text-[13px]"
        >
          <Sparkles className="h-3.5 w-3.5 text-champagne" strokeWidth={1.8} />
          <span className="hidden sm:inline">4. Bất ngờ ánh sáng ✨</span>
          <span className="sm:hidden">4. Bất ngờ ✨</span>
        </button>
      </div>
    </motion.nav>
  );
}
