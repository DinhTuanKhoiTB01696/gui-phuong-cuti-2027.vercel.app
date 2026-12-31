import { useEffect, useRef, useState, type PointerEvent } from 'react';
import { audioEngine } from './audio/audioEngine';
import { NEW_YEAR_TARGET } from './data/constants';
import { emojiRain } from './fx/emojiRain';
import { fireworks } from './fx/fireworks';
import { Envelope } from './components/Envelope';
import { Guestbook } from './components/Guestbook';
import { IntroScreen } from './components/IntroScreen';
import { Jukebox } from './components/Jukebox';
import { PostcardDeck } from './components/PostcardDeck';
import { EmojiRain, FireworksCanvas, SkyBackdrop } from './components/Sky';

type Stage = 'intro' | 'envelope' | 'cards' | 'guestbook';

export default function App() {
  const [stage, setStage] = useState<Stage>('intro');
  const audioRef = useRef<HTMLAudioElement>(null);

  useEffect(() => {
    if (audioRef.current) audioEngine.attach(audioRef.current);
  }, []);

  // Đúng 0h giao thừa → bắn màn lớn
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

  /** Chạm trời → pháo hoa + mưa icon (bỏ qua khi chạm vào nút/thiệp) */
  const onSkyPointerDown = (e: PointerEvent<HTMLDivElement>) => {
    const t = e.target as HTMLElement;
    if (t.closest('[data-no-sky], button, a, input, textarea, label, select')) return;
    fireworks.burstAt(e.clientX, e.clientY);
    emojiRain.spawn(e.clientX, e.clientY);
  };

  /** Gọi ĐỒNG BỘ trong onClick của nút → mở khóa nhạc trên iPhone/Android */
  const enter = () => {
    audioEngine.start();
    fireworks.celebrate();
    setStage('envelope');
  };

  return (
    <div className="relative min-h-[100dvh] overflow-x-hidden" onPointerDown={onSkyPointerDown}>
      <SkyBackdrop />
      <FireworksCanvas />
      <EmojiRain />
      <audio ref={audioRef} playsInline preload="auto" loop />

      <Jukebox />

      <main key={stage} className="stage-enter relative z-10">
        {stage === 'intro' && <IntroScreen onEnter={enter} />}
        {stage === 'envelope' && <Envelope onOpened={() => setStage('cards')} />}
        {stage === 'cards' && <PostcardDeck onFinish={() => setStage('guestbook')} />}
        {stage === 'guestbook' && <Guestbook onBack={() => setStage('cards')} />}
      </main>
    </div>
  );
}
