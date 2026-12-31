import { useEffect, useRef, useState, type PointerEvent } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { audioEngine } from './audio/audioEngine';
import { BlessingCard } from './components/BlessingCard';
import { BottomDock, type ReadingTab } from './components/BottomDock';
import { EmojiOverlay } from './components/EmojiOverlay';
import { FeaturedPostcard } from './components/FeaturedPostcard';
import { FinaleOverlay } from './components/FinaleOverlay';
import { GardenForeground } from './components/GardenForeground';
import { IntroScreen } from './components/IntroScreen';
import { MusicToggle } from './components/MusicToggle';
import { PromiseAndGuestbook } from './components/PromiseAndGuestbook';
import { WebGLStage, type WebGLSceneStage, type WebGLStageHandle } from './components/WebGLStage';
import { NEW_YEAR_TARGET } from './data/constants';
import { emojiRain } from './fx/emojiRain';

export default function App() {
  const [stage, setStage] = useState<WebGLSceneStage>('intro');
  const [dockVisible, setDockVisible] = useState(false);
  const [activeTab, setActiveTab] = useState<ReadingTab | null>(null);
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

  /** Chạm nền trời 3D → raycast bắn pháo bông 3D đúng tọa độ + icon nổi nhẹ */
  const onSkyPointerDown = (e: PointerEvent<HTMLDivElement>) => {
    const t = e.target as HTMLElement;
    if (t.closest('[data-no-sky], button, a, input, textarea, label, select')) return;
    webglRef.current?.burstFireworkAtClient(e.clientX, e.clientY);
    emojiRain.spawn(e.clientX, e.clientY);
  };

  /**
   * Bấm "Thắp sáng 2027 ✨":
   * 1) Mở khóa và phát đồng bộ /music/golden-hour.m4a cho iOS & Android
   * 2) Chạy animation biến hình 3D 2026 → 2027 (~1.8s) + bắn 5 quả pháo bông 3D nhiều màu
   * 3) Sau ~2.4s tự động mở Bước 1/4: Thư tay (FeaturedPostcard) để Phương đọc ngay không cần tự mò nút
   */
  const handleIgnite = () => {
    audioEngine.startSync();
    setStage('igniting');
    setDockVisible(false);
    setActiveTab(null);
    if (igniteTimerRef.current !== null) window.clearTimeout(igniteTimerRef.current);
    igniteTimerRef.current = window.setTimeout(() => {
      setDockVisible(true);
      setActiveTab('letter');
      setStage('reading');
    }, 2400);
  };

  const handleSelectTab = (tab: ReadingTab) => {
    setActiveTab(tab);
    setStage('reading');
  };

  /** Nút X góc trên phải của Thư tay → quay ra ngắm chữ 2027 & vườn hoa hồng 3D */
  const handleCloseLetter = () => {
    setActiveTab(null);
    setDockVisible(true);
    setStage('sky2027');
  };

  const handleNextFromLetter = () => {
    setActiveTab('blessing');
    setStage('reading');
  };

  const handleNextFromBlessing = () => {
    webglRef.current?.launchHeartSalvo(4);
    setActiveTab('guestbook');
    setStage('reading');
  };

  const handleOpenFinale = () => {
    setStage('finale');
  };

  const handleBackToReading = () => {
    setActiveTab((prev) => prev ?? 'letter');
    setDockVisible(true);
    setStage('reading');
  };

  const showTopMusicToggle = !(stage === 'reading' && activeTab === 'letter');

  return (
    <div className="relative min-h-[100dvh] overflow-x-hidden" onPointerDown={onSkyPointerDown}>
      <WebGLStage ref={webglRef} stage={stage} replayNonce={replayNonce} />

      {/* Vườn hoa hồng & hoa anh đào thật ở đáy màn hình kèm đom đóm bay nhẹ */}
      <GardenForeground dimmed={stage === 'reading' && activeTab === 'letter'} />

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
            transition={{ duration: 0.45 }}
            className="pointer-events-none relative z-10 flex min-h-[100dvh] flex-col items-center justify-end pb-24 text-center"
          >
            <motion.p
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.45, duration: 0.6 }}
              className="rounded-full border border-white/15 bg-black/45 px-4 py-1.5 font-serif text-lg italic text-paper shadow-md backdrop-blur-md sm:text-xl"
            >
              Chào mừng năm mới 2027 ✨ Đang mở thư gửi Mỹ Phương...
            </motion.p>
          </motion.main>
        )}

        {stage === 'sky2027' && (
          <motion.main
            key="sky2027"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.45 }}
            className="pointer-events-none relative z-10 flex min-h-[100dvh] flex-col items-center justify-end pb-24 text-center"
          >
            <motion.p
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5 }}
              className="rounded-full border border-white/15 bg-black/45 px-4 py-1.5 font-ui text-xs font-medium text-paper/95 shadow-md backdrop-blur-md sm:text-sm"
            >
              ✨ Chạm trời bắn pháo hoa 3D · Chọn bước bên dưới để mở lại thư nha 💌
            </motion.p>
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
              activeTab === 'letter' ? 'sm:pt-12' : 'pt-16'
            }`}
          >
            {activeTab === 'letter' && (
              <FeaturedPostcard onClose={handleCloseLetter} onNextStep={handleNextFromLetter} />
            )}
            {activeTab === 'blessing' && <BlessingCard onNextStep={handleNextFromBlessing} />}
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
            onReplay={() => setReplayNonce((n) => n + 1)}
            onMoreFireworks={() => webglRef.current?.launchSalvo(6)}
            onBack={handleBackToReading}
          />
        )}
      </AnimatePresence>

      <AnimatePresence>
        {dockVisible && (stage === 'sky2027' || stage === 'reading') && (
          <BottomDock activeTab={activeTab} onSelect={handleSelectTab} onOpenFinale={handleOpenFinale} />
        )}
      </AnimatePresence>
    </div>
  );
}
