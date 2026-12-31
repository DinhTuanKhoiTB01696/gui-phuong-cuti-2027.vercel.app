import { motion } from 'framer-motion';

export type ReadingTab = 'letter' | 'blessing' | 'guestbook';

interface BottomDockProps {
  activeTab: ReadingTab | null;
  onSelect: (tab: ReadingTab) => void;
}

const TABS: Array<{ id: ReadingTab; emoji: string; label: string; shortLabel: string }> = [
  { id: 'letter', emoji: '🌹', label: 'Thiệp Sến & Thư Tay', shortLabel: 'Thiệp & Thư' },
  { id: 'blessing', emoji: '✨', label: 'Hồng Ân 2027', shortLabel: 'Hồng Ân' },
  { id: 'guestbook', emoji: '💌', label: 'Chốt Kèo & Lưu Bút', shortLabel: 'Chốt Kèo' },
];

/** Thanh điều hướng 3 mục tinh gọn ở đáy màn hình (kính mờ chuẩn taste-skill, 1 dòng duy nhất) */
export function BottomDock({ activeTab, onSelect }: BottomDockProps) {
  return (
    <motion.nav
      data-no-sky
      aria-label="Điều hướng nội dung"
      initial={{ opacity: 0, y: 26 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: 20 }}
      transition={{ duration: 0.65, ease: [0.22, 1, 0.36, 1] }}
      className="bottom-dock fixed left-1/2 z-40 w-[min(94vw,560px)] -translate-x-1/2"
    >
      <div className="glass-surface grid grid-cols-3 gap-1 rounded-full p-1.5">
        {TABS.map((tab) => {
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => onSelect(tab.id)}
              aria-current={active ? 'page' : undefined}
              className={`relative flex items-center justify-center gap-1.5 rounded-full px-2.5 py-2.5 font-ui text-xs font-medium transition-colors sm:px-3.5 sm:text-[13px] ${
                active ? 'text-paper' : 'text-paper/70 hover:text-paper'
              }`}
            >
              {active && (
                <motion.span
                  layoutId="dock-active-pill"
                  transition={{ type: 'spring', stiffness: 360, damping: 30 }}
                  className="absolute inset-0 rounded-full border border-champagne/35 bg-gradient-to-r from-[#b82d69]/85 to-[#962055]/85 shadow-sm"
                />
              )}
              <span className="relative z-10 text-sm leading-none" aria-hidden>
                {tab.emoji}
              </span>
              <span className="relative z-10 hidden whitespace-nowrap sm:inline">{tab.label}</span>
              <span className="relative z-10 whitespace-nowrap sm:hidden">{tab.shortLabel}</span>
            </button>
          );
        })}
      </div>
    </motion.nav>
  );
}
