import { useEffect, useRef, useState, type PointerEvent } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { audioEngine } from './audio/audioEngine';
import { BlessingCard } from './components/BlessingCard';
import { BottomDock, type ReadingTab } from './components/BottomDock';
import { EmojiOverlay } from './components/EmojiOverlay';
import { FeaturedPostcard } from './components/FeaturedPostcard';
import { FinaleOverlay } from './components/FinaleOverlay';
import { IntroScreen } from './components/IntroScreen';
import { MusicToggle } from './components/MusicToggle';
import { PromiseAndGuestbook } from './components/PromiseAndGuestbook';
import {
  WebGLStage,
  type PortraitBlendMode,
  type WebGLSceneStage,
  type WebGLStageHandle,
} from './components/WebGLStage';
import { NEW_YEAR_TARGET } from './data/constants';
import { emojiRain } from './fx/emojiRain';

export default function App() {
  const [stage, setStage] = useState<WebGLSceneStage>('intro');
  const [dockVisible, setDockVisible] = useState(false);
  const [activeTab, setActiveTab] = useState<ReadingTab | null>(null);
  const [portraitMode, setPortraitMode] = useState<PortraitBlendMode>('particles');
  const [portraitReady, setPortraitReady] = useState(false);
  const [replayNonce, setReplayNonce] = useState(0);

  const audioRef = useRef<HTMLAudioElement>(null);
  const webglRef = useRef<WebGLStageHandle>(null);
  const igniteTimerRef = useRef<number | null>(null);

  useEffect(() => {
    if (audioRef.current) audioEngine.attach(audioRef.current);
  }, []);

  useEffect(() => {
    return () => {
      if (igniteTimerRef.current !== null) window.clearTimeout(igniteTimerRef.current);
    };
  }, []);

  // Đúng 0h giao thừa 2027 → pháo bông 3D rực sáng
  useEffect(() => {
    const ms = NEW_YEAR_TARGET - Date.now();
    if (ms <= 0 || ms > 2_147_000_000) return;
    const id = window.setTimeout(() => {
      webglRef.current?.launchSalvo(8);
      emojiRain.rain();
    }, ms);
    return () => clearTimeout(id);
  }, []);

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, [stage, activeTab]);

  /** Chạm nền trời 3D → raycast bắn pháo bông 3D đúng tọa độ + 3–5 icon nổi nhẹ */
  const onSkyPointerDown = (e: PointerEvent<HTMLDivElement>) => {
    const t = e.target as HTMLElement;
    if (t.closest('[data-no-sky], button, a, input, textarea, label, select')) return;
    if (stage === 'finale') {
      const nx = Math.abs(e.clientX / window.innerWidth - 0.5);
      const ny = Math.abs(e.clientY / window.innerHeight - 0.46);
      if (nx < 0.24 && ny < 0.28) return;
    }
    webglRef.current?.burstFireworkAtClient(e.clientX, e.clientY);
    emojiRain.spawn(e.clientX, e.clientY);
  };

  /** Bấm "Thắp sáng 2027 ✨": chạy nhạc đồng bộ + 3.5s bướm xoáy/pháo bông/2027 → hiện thanh điều hướng đáy */
  const handleIgnite = () => {
    audioEngine.startSync();
    setStage('igniting');
    setDockVisible(false);
    setActiveTab(null);
    if (igniteTimerRef.current !== null) window.clearTimeout(igniteTimerRef.current);
    igniteTimerRef.current = window.setTimeout(() => {
      setDockVisible(true);
    }, 3500);
  };

  const handleSelectTab = (tab: ReadingTab) => {
    setActiveTab(tab);
    setStage('reading');
  };

  const handleCloseLetter = () => {
    setActiveTab(null);
    setDockVisible(true);
    setStage('igniting');
  };

  const handleOpenFinale = () => {
    setPortraitMode('particles');
    setStage('finale');
  };

  const handleBackToReading = () => {
    setActiveTab((prev) => prev ?? 'letter');
    setDockVisible(true);
    setStage('reading');
  };

  // Khi đang xem Thư Tay, góc trên phải dành cho thanh 3 icon dọc & góc dưới trái có thẻ nhạc mini Spotify
  const showTopMusicToggle = !(stage === 'reading' && activeTab === 'letter');

  return (
    <div className="relative min-h-[100dvh] overflow-x-hidden" onPointerDown={onSkyPointerDown}>
      <WebGLStage
        ref={webglRef}
        stage={stage}
        portraitMode={portraitMode}
        replayNonce={replayNonce}
        onPortraitLoaded={setPortraitReady}
      />

      <EmojiOverlay />

      <audio ref={audioRef} src="/music/golden-hour.m4a" preload="auto" loop playsInline />

      {showTopMusicToggle && <MusicToggle />}

      <AnimatePresence mode="wait">
        {stage === 'intro' && (
          <motion.main
            key="intro"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.55 }}
            className="relative z-10"
          >
            <IntroScreen onIgnite={handleIgnite} />
          </motion.main>
        )}

        {stage === 'igniting' && (
          <motion.main
            key="igniting"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.5 }}
            className="pointer-events-none relative z-10 flex min-h-[100dvh] flex-col items-center justify-end pb-28 text-center"
          >
            {dockVisible && (
              <motion.p
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 0.86, y: 0 }}
                transition={{ duration: 0.6 }}
                className="font-serif text-lg italic text-paper/85 sm:text-xl"
              >
                Chọn một mục bên dưới để mở thư đầu năm nha 💌
              </motion.p>
            )}
          </motion.main>
        )}

        {stage === 'reading' && activeTab && (
          <motion.main
            key={`reading-${activeTab}`}
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -12 }}
            transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
            className={`relative z-10 flex min-h-[100dvh] flex-col items-center justify-center px-3 pb-28 pt-14 sm:px-6 ${
              activeTab === 'letter' ? 'sm:pt-12' : 'pt-20'
            }`}
          >
            {activeTab === 'letter' && <FeaturedPostcard onClose={handleCloseLetter} />}
            {activeTab === 'blessing' && (
              <BlessingCard
                onHeartFireworks={() => webglRef.current?.launchHeartSalvo(5)}
                onOpenFinale={handleOpenFinale}
              />
            )}
            {activeTab === 'guestbook' && (
              <PromiseAndGuestbook
                onOpenFinale={handleOpenFinale}
                onCelebrate3D={() => webglRef.current?.launchSalvo(6)}
              />
            )}
          </motion.main>
        )}

        {stage === 'finale' && (
          <FinaleOverlay
            key="finale"
            portraitMode={portraitMode}
            portraitReady={portraitReady}
            onToggleMode={() => setPortraitMode((m) => (m === 'particles' ? 'photo' : 'particles'))}
            onReplay={() => setReplayNonce((n) => n + 1)}
            onBack={handleBackToReading}
          />
        )}
      </AnimatePresence>

      <AnimatePresence>
        {dockVisible && (stage === 'igniting' || stage === 'reading') && (
          <BottomDock activeTab={activeTab} onSelect={handleSelectTab} onOpenFinale={handleOpenFinale} />
        )}
      </AnimatePresence>
    </div>
  );
}
