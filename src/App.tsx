import { useEffect, useRef, useState, type PointerEvent } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { audioEngine } from './audio/audioEngine';
import { BlessingCard } from './components/BlessingCard';
import { BloomingGarden } from './components/BloomingGarden';
import { BottomDock, type ReadingTab } from './components/BottomDock';
import { ChotKeoCard } from './components/ChotKeoCard';
import { EmojiOverlay } from './components/EmojiOverlay';
import { FeaturedPostcard } from './components/FeaturedPostcard';
import { FinaleOverlay } from './components/FinaleOverlay';
import { IntroScreen } from './components/IntroScreen';
import { MusicToggle } from './components/MusicToggle';
import { WebGLStage, type WebGLSceneStage, type WebGLStageHandle } from './components/WebGLStage';
import { NEW_YEAR_TARGET } from './data/constants';
import { emojiRain } from './fx/emojiRain';

export default function App() {
  const [stage, setStage] = useState<WebGLSceneStage>('intro');
  const [envelopeReady, setEnvelopeReady] = useState(false);
  const [activeTab, setActiveTab] = useState<ReadingTab | null>(null);

  const audioRef = useRef<HTMLAudioElement>(null);
  const webglRef = useRef<WebGLStageHandle>(null);
  const envelopeTimerRef = useRef<number | null>(null);

  useEffect(() => {
    if (audioRef.current) audioEngine.attach(audioRef.current);
  }, []);

  useEffect(() => {
    return () => {
      if (envelopeTimerRef.current !== null) window.clearTimeout(envelopeTimerRef.current);
    };
  }, []);

  // Đúng 0h giao thừa 2027 → pháo bông 3D rực sáng
  useEffect(() => {
    const ms = NEW_YEAR_TARGET - Date.now();
    if (ms <= 0 || ms > 2_147_000_000) return;
    const id = window.setTimeout(() => {
      webglRef.current?.launchSalvo(7);
      emojiRain.rain();
    }, ms);
    return () => clearTimeout(id);
  }, []);

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, [stage, activeTab]);

  /** Chạm bầu trời đêm → raycast bắn pháo bông 3D + 3–5 icon nổi nhẹ */
  const onSkyPointerDown = (e: PointerEvent<HTMLDivElement>) => {
    const t = e.target as HTMLElement;
    if (t.closest('[data-no-sky], button, a, input, textarea, label, select')) return;
    webglRef.current?.burstFireworkAtClient(e.clientX, e.clientY);
    emojiRain.spawn(e.clientX, e.clientY);
  };

  /** Bấm "Thắp sáng 2027 ✨": chạy nhạc đồng bộ → 2026→2027 + vườn hoa nở rộ → 2.5s sau hiện Phong Bì Thư */
  const handleIgnite = () => {
    audioEngine.startSync();
    setStage('celebrate');
    setEnvelopeReady(false);
    setActiveTab(null);
    if (envelopeTimerRef.current !== null) window.clearTimeout(envelopeTimerRef.current);
    envelopeTimerRef.current = window.setTimeout(() => {
      setEnvelopeReady(true);
    }, 2500);
  };

  const handleOpenLetterFromEnvelope = () => {
    setActiveTab('letter');
    setStage('reading');
  };

  const handleSelectTab = (tab: ReadingTab) => {
    setActiveTab(tab);
    setStage('reading');
  };

  const handleCloseToSky = () => {
    setActiveTab(null);
    setEnvelopeReady(true);
    setStage('celebrate');
  };

  const handleOpenFinale = () => {
    setStage('finale');
  };

  const handleBackToReading = () => {
    setActiveTab((prev) => prev ?? 'letter');
    setStage('reading');
  };

  const showTopMusicToggle = !(stage === 'reading' && activeTab === 'letter');

  return (
    <div className="relative min-h-[100dvh] overflow-x-hidden" onPointerDown={onSkyPointerDown}>
      {/* Sân khấu WebGL 3D dịu mắt: pháo bông 3D + 16–20 bướm pastel + cánh hoa rơi */}
      <WebGLStage ref={webglRef} stage={stage} />

      {/* Vườn Hoa Hồng & Hoa Anh Đào Nở Rộ tương tác dọc đáy màn hình */}
      <BloomingGarden
        bloomed={stage !== 'intro'}
        dimmed={stage === 'reading' && activeTab === 'letter'}
        interactive={stage !== 'reading'}
      />

      <EmojiOverlay />

      <audio ref={audioRef} src="/music/golden-hour.m4a" preload="auto" loop playsInline />

      {showTopMusicToggle && <MusicToggle />}

      <AnimatePresence mode="wait">
        {(stage === 'intro' || stage === 'celebrate') && (
          <motion.main
            key="opening"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.45 }}
            className="relative z-10"
          >
            <IntroScreen
              phase={stage === 'intro' ? 'intro' : 'celebrate'}
              envelopeVisible={envelopeReady}
              onIgnite={handleIgnite}
              onOpenLetter={handleOpenLetterFromEnvelope}
            />
          </motion.main>
        )}

        {stage === 'reading' && activeTab && (
          <motion.main
            key={`reading-${activeTab}`}
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -12 }}
            transition={{ duration: 0.42, ease: [0.22, 1, 0.36, 1] }}
            className={`relative z-10 flex min-h-[100dvh] flex-col items-center justify-center px-3 pb-28 sm:px-6 ${
              activeTab === 'letter' ? 'pt-12' : 'pt-20'
            }`}
          >
            {activeTab === 'letter' && <FeaturedPostcard onClose={handleCloseToSky} />}
            {activeTab === 'blessing' && (
              <BlessingCard
                onHeartFireworks={() => webglRef.current?.launchHeartSalvo(5)}
                onOpenFinale={handleOpenFinale}
              />
            )}
            {activeTab === 'promise' && (
              <ChotKeoCard
                onCelebrate3D={() => webglRef.current?.launchSalvo(6)}
                onOpenFinale={handleOpenFinale}
              />
            )}
          </motion.main>
        )}

        {stage === 'finale' && (
          <motion.main
            key="finale"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.5 }}
            className="relative z-20"
          >
            <FinaleOverlay
              onMoreFireworks={() => {
                webglRef.current?.launchSalvo(5);
                webglRef.current?.launchHeartSalvo(3);
              }}
              onBack={handleBackToReading}
            />
          </motion.main>
        )}
      </AnimatePresence>

      {/* Thanh điều hướng gọn hiện khi đang xem 3 mục đọc */}
      <AnimatePresence>
        {stage === 'reading' && (
          <BottomDock activeTab={activeTab} onSelect={handleSelectTab} onOpenFinale={handleOpenFinale} />
        )}
      </AnimatePresence>
    </div>
  );
}
