import { motion } from 'framer-motion';
import { Volume2, VolumeX } from 'lucide-react';
import { audioEngine, useAudioState } from '../audio/audioEngine';

function SoundWave({ active }: { active: boolean }) {
  const heights = [
    ['28%', '100%', '42%', '85%', '28%'],
    ['64%', '28%', '100%', '38%', '64%'],
    ['38%', '90%', '32%', '74%', '38%'],
  ];

  return (
    <span className="flex h-3.5 items-end gap-[2.5px]" aria-hidden>
      {heights.map((seq, i) => (
        <motion.span
          key={i}
          className="w-[2px] rounded-full bg-champagne"
          animate={active ? { height: seq } : { height: '24%' }}
          transition={
            active
              ? { duration: 1.05 + i * 0.14, repeat: Infinity, ease: 'easeInOut' }
              : { duration: 0.25 }
          }
        />
      ))}
    </span>
  );
}

/** Nút loa tối giản sang trọng góc trên phải cho duy nhất 1 bài: golden hour — JVKE */
export function MusicToggle() {
  const { playing } = useAudioState();

  return (
    <motion.button
      type="button"
      data-no-sky
      onClick={() => audioEngine.toggle()}
      initial={{ opacity: 0, y: -8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
      whileTap={{ scale: 0.97 }}
      aria-label={playing ? 'Tắt nhạc nền golden hour — JVKE' : 'Bật nhạc nền golden hour — JVKE'}
      aria-pressed={playing}
      className="glass-surface music-pill fixed right-3 z-50 flex items-center gap-2.5 rounded-full px-3.5 py-2 text-paper sm:right-5 sm:px-4"
    >
      <span className="flex h-5 w-5 items-center justify-center rounded-full bg-white/10 text-champagne">
        {playing ? <Volume2 className="h-3.5 w-3.5" strokeWidth={1.75} /> : <VolumeX className="h-3.5 w-3.5 opacity-70" strokeWidth={1.75} />}
      </span>
      <span className="whitespace-nowrap font-ui text-xs font-medium tracking-wide text-paper/95 sm:text-[13px]">
        ♪ golden hour — JVKE
      </span>
      <SoundWave active={playing} />
    </motion.button>
  );
}
