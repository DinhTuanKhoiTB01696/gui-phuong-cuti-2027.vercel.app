import { motion } from 'framer-motion';
import { Volume2, VolumeX } from 'lucide-react';
import { audioEngine, useAudioState } from '../audio/audioEngine';

function SoundWave({ active }: { active: boolean }) {
  const heights = [
    ['30%', '100%', '45%', '85%', '30%'],
    ['65%', '30%', '100%', '40%', '65%'],
    ['40%', '90%', '35%', '75%', '40%'],
  ];

  return (
    <span className="flex h-3.5 items-end gap-[2.5px]" aria-hidden>
      {heights.map((seq, i) => (
        <motion.span
          key={i}
          className="w-[2.5px] rounded-full bg-gradient-to-t from-blush to-champagne"
          animate={active ? { height: seq } : { height: '26%' }}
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
      initial={{ opacity: 0, y: -10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
      whileHover={{ scale: 1.03 }}
      whileTap={{ scale: 0.96 }}
      aria-label={playing ? 'Tắt nhạc nền golden hour — JVKE' : 'Bật nhạc nền golden hour — JVKE'}
      aria-pressed={playing}
      className="music-pill fixed right-3 z-50 flex items-center gap-2.5 rounded-full px-3.5 py-2 text-paper sm:right-5 sm:px-4"
    >
      <span className="flex h-5 w-5 items-center justify-center rounded-full bg-white/10 text-champagne">
        {playing ? <Volume2 className="h-3.5 w-3.5" /> : <VolumeX className="h-3.5 w-3.5 opacity-75" />}
      </span>
      <span className="font-ui text-xs font-medium tracking-wide text-paper/95 sm:text-[13px]">
        ♪ golden hour <span className="text-blush/85">— JVKE</span>
      </span>
      <SoundWave active={playing} />
    </motion.button>
  );
}
