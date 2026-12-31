import { motion } from 'framer-motion';
import { Sparkles } from 'lucide-react';

export type ReadingTab = 'letter' | 'blessing' | 'promise';

interface BottomDockProps {
  activeTab: ReadingTab | null;
  onSelect: (tab: ReadingTab) => void;
  onOpenFinale: () => void;
}

const TABS: Array<{ id: ReadingTab; label: string; shortLabel: string }> = [
  { id: 'letter', label: 'Thư tay', shortLabel: 'Thư tay' },
  { id: 'blessing', label: 'Lời Nguyện', shortLabel: 'Hồng Ân' },
  { id: 'promise', label: '🩷 Chốt Kèo 2027', shortLabel: 'Chốt Kèo' },
];

/** Thanh điều hướng đáy gọn đẹp: Thư tay · Lời Nguyện · 🩷 Chốt Kèo 2027 + Mở bất ngờ ánh sáng ✨ */
export function BottomDock({ activeTab, onSelect, onOpenFinale }: BottomDockProps) {
  return (
    <motion.nav
      data-no-sky
      aria-label="Điều hướng nội dung"
      initial={{ opacity: 0, y: 24 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: 18 }}
      transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
      className="bottom-dock fixed left-1/2 z-40 max-w-[96vw] -translate-x-1/2"
    >
      <div className="glass-surface flex items-center gap-1 rounded-full p-1.5">
        {TABS.map((tab) => {
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => onSelect(tab.id)}
              aria-current={active ? 'page' : undefined}
              className={`relative whitespace-nowrap rounded-full px-3 py-2 font-ui text-xs font-medium transition-colors sm:px-4 sm:text-[13px] ${
                active ? 'text-[#28111b]' : 'text-paper/80 hover:text-paper'
              }`}
            >
              {active && (
                <motion.span
                  layoutId="dock-active-pill"
                  transition={{ type: 'spring', stiffness: 360, damping: 30 }}
                  className="absolute inset-0 rounded-full bg-[#faf4e8] shadow-sm"
                />
              )}
              <span className="relative z-10 hidden sm:inline">{tab.label}</span>
              <span className="relative z-10 sm:hidden">{tab.shortLabel}</span>
            </button>
          );
        })}

        <span className="mx-0.5 h-5 w-px bg-white/15" aria-hidden />

        <button
          type="button"
          onClick={onOpenFinale}
          className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-full border border-champagne/40 bg-gradient-to-r from-[#b82d69] to-[#942054] px-3.5 py-2 font-ui text-xs font-semibold text-paper shadow-sm transition hover:brightness-110 active:scale-[0.97] sm:px-4 sm:text-[13px]"
        >
          <Sparkles className="h-3.5 w-3.5 text-champagne" strokeWidth={1.8} />
          <span className="hidden sm:inline">Mở bất ngờ ánh sáng ✨</span>
          <span className="sm:hidden">Bất ngờ ✨</span>
        </button>
      </div>
    </motion.nav>
  );
}
