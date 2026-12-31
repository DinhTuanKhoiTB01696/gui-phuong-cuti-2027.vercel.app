import { useEffect, useRef, useState, type PointerEvent } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { audioEngine } from './audio/audioEngine';
import { NEW_YEAR_TARGET } from './data/constants';
import { emojiRain } from './fx/emojiRain';
import { fireworks } from './fx/fireworks';
import { Envelope } from './components/Envelope';
import { Guestbook } from './components/Guestbook';
import { IntroScreen } from './components/IntroScreen';
import { MusicToggle } from './components/MusicToggle';
import { PostcardDeck } from './components/PostcardDeck';
import { EmojiRain, FireworksCanvas, SkyBackdrop } from './components/Sky';

type Stage = 'intro' | 'envelope' | 'cards' | 'guestbook';

export default function App() {
  const [stage, setStage] = useState<Stage>('intro');
  const audioRef = useRef<HTMLAudioElement>(null);

  useEffect(() => {
    if (audioRef.current) audioEngine.attach(audioRef.current);
  }, []);

  // Đúng 0h giao thừa 2027 → bắn màn lớn
  useEffect(() => {
    const ms = NEW_YEAR_TARGET - Date.now();
    if (ms <= 0 || ms > 2_147_000_000) return;
    const id = window.setTimeout(() => {
      fireworks.celebrate();
      emojiRain.rain();
    }, ms);
    return () => clearTimeout(id);
  }, []);

  useEffect(() => {
    window.scrollTo({ top: 0 });
  }, [stage]);

  /** Chạm nền trời đêm → bắn tia pháo hoa mềm + 3–5 icon nổi */
  const onSkyPointerDown = (e: PointerEvent<HTMLDivElement>) => {
    const t = e.target as HTMLElement;
    if (t.closest('[data-no-sky], button, a, input, textarea, label, select')) return;
    fireworks.burstAt(e.clientX, e.clientY);
    emojiRain.spawn(e.clientX, e.clientY);
  };

  /** Gọi đồng bộ trực tiếp trong onClick của nút mở màn → mở khóa audio trên iOS & Android */
  const enter = () => {
    audioEngine.startSync();
    fireworks.celebrate();
    setStage('envelope');
  };

  return (
    <div className="relative min-h-[100dvh] overflow-x-hidden" onPointerDown={onSkyPointerDown}>
      <SkyBackdrop />
      <FireworksCanvas />
      <EmojiRain />

      {/* 1 thẻ <audio> duy nhất phát trực tiếp ra loa (KHÔNG qua AudioContext) */}
      <audio ref={audioRef} src="/music/golden-hour.m4a" preload="auto" loop playsInline />

      <MusicToggle />

      <AnimatePresence mode="wait">
        <motion.main
          key={stage}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
          className="relative z-10"
        >
          {stage === 'intro' && <IntroScreen onEnter={enter} />}
          {stage === 'envelope' && <Envelope onOpened={() => setStage('cards')} />}
          {stage === 'cards' && <PostcardDeck onFinish={() => setStage('guestbook')} />}
          {stage === 'guestbook' && <Guestbook onBack={() => setStage('cards')} />}
        </motion.main>
      </AnimatePresence>
    </div>
  );
}
