import { useSyncExternalStore } from 'react';
import { TRACKS } from '../data/tracks';
import { PianoSynth } from './pianoSynth';

export type AudioMode = 'idle' | 'file' | 'demo';

export interface AudioState {
  trackIndex: number;
  playing: boolean;
  mode: AudioMode;
  /** index các bài chưa có file trong public/music → đang dùng bản demo piano */
  missing: number[];
}

type AnyWindow = Window & { webkitAudioContext?: typeof AudioContext };

const mp3FallbackOf = (src: string) => (src.endsWith('.m4a') ? src.replace(/\.m4a$/, '.mp3') : null);

/**
 * Quản lý nhạc nền.
 * - Ưu tiên phát file thật qua thẻ <audio playsInline preload="auto">.
 * - `start()` / `selectTrack()` PHẢI được gọi đồng bộ trong onClick để iOS/Android
 *   cho phép phát: gọi `audio.play()` ngay lập tức, không setTimeout, không
 *   createMediaElementSource.
 * - Nếu chưa có file `.m4a` (và `.mp3` dự phòng) → tự chuyển êm sang piano Web Audio.
 */
class AudioEngine {
  private el: HTMLAudioElement | null = null;
  private ctx: AudioContext | null = null;
  private synth: PianoSynth | null = null;
  private wantPlay = false;
  private missing = new Set<number>();
  private triedMp3 = new Set<number>();
  private listeners = new Set<() => void>();
  private state: AudioState = { trackIndex: 0, playing: false, mode: 'idle', missing: [] };

  subscribe = (fn: () => void) => {
    this.listeners.add(fn);
    return () => {
      this.listeners.delete(fn);
    };
  };

  getState = () => this.state;

  private set(patch: Partial<AudioState>) {
    this.state = { ...this.state, ...patch, missing: [...this.missing] };
    this.listeners.forEach((l) => l());
  }

  attach(el: HTMLAudioElement) {
    if (this.el === el) return;
    this.el = el;
    el.loop = true;
    el.addEventListener('error', this.onMediaError);
    el.addEventListener('playing', () => {
      if (this.wantPlay) this.set({ playing: true, mode: 'file' });
    });
    el.src = TRACKS[this.state.trackIndex].src;
  }

  private onMediaError = () => {
    const el = this.el;
    const src = el?.getAttribute('src');
    if (!el || !src) return;
    this.handleSourceFailed(this.state.trackIndex, src);
  };

  private handleSourceFailed(idx: number, failedSrc: string) {
    const el = this.el;
    if (el && el.getAttribute('src') !== failedSrc) return;
    const mp3 = mp3FallbackOf(TRACKS[idx].src);
    if (el && mp3 && failedSrc !== mp3 && !this.triedMp3.has(idx) && !this.missing.has(idx)) {
      this.triedMp3.add(idx);
      el.src = mp3;
      if (this.wantPlay && this.state.trackIndex === idx) {
        el.play().catch((err: DOMException) => {
          if (err?.name === 'AbortError') return;
          this.handleSourceFailed(idx, mp3);
        });
      }
      return;
    }
    this.markMissing(idx);
  }

  private markMissing(idx: number) {
    const isNew = !this.missing.has(idx);
    this.missing.add(idx);
    if (this.wantPlay && this.state.trackIndex === idx) this.startDemo(idx);
    else if (isNew) this.set({});
  }

  /** Mở khóa AudioContext trong cùng cử chỉ chạm (cho bản demo piano) */
  private unlockContext() {
    if (!this.ctx) {
      const AC = window.AudioContext || (window as AnyWindow).webkitAudioContext;
      if (!AC) return;
      this.ctx = new AC();
      this.synth = new PianoSynth(this.ctx);
    }
    if (this.ctx.state !== 'running') void this.ctx.resume();
    // phát 1 buffer im lặng → iOS mở khóa hẳn
    const buf = this.ctx.createBuffer(1, 1, 22050);
    const src = this.ctx.createBufferSource();
    src.buffer = buf;
    src.connect(this.ctx.destination);
    src.start(0);
  }

  private startDemo(idx: number) {
    if (!this.wantPlay || !this.synth) return;
    this.el?.pause();
    this.synth.play(TRACKS[idx].demo);
    this.set({ playing: true, mode: 'demo' });
  }

  /** Gọi đồng bộ trong onClick */
  start() {
    const el = this.el;
    const idx = this.state.trackIndex;
    this.wantPlay = true;

    if (!el || this.missing.has(idx)) {
      this.unlockContext();
      this.startDemo(idx);
      return;
    }

    // 1) play() NGAY LẬP TỨC trong cử chỉ người dùng
    const attemptedSrc = el.getAttribute('src') ?? TRACKS[idx].src;
    const p = el.play();
    // 2) mở khóa thêm AudioContext để sẵn sàng fallback
    this.unlockContext();
    this.set({ playing: true, mode: 'file' });

    p?.catch((err: DOMException) => {
      if (err?.name === 'AbortError') return; // đổi bài giữa chừng
      if (err?.name === 'NotAllowedError') {
        this.wantPlay = false;
        this.set({ playing: false, mode: 'idle' });
        return;
      }
      this.handleSourceFailed(idx, attemptedSrc); // NotSupportedError: file chưa có
    });
  }

  pause() {
    this.wantPlay = false;
    this.el?.pause();
    this.synth?.stop();
    this.set({ playing: false });
  }

  toggle() {
    if (this.state.playing) this.pause();
    else this.start();
  }

  /** Gọi đồng bộ trong onClick */
  selectTrack(idx: number) {
    if (idx === this.state.trackIndex && this.state.playing) return;
    this.synth?.stop();
    const el = this.el;
    this.state = { ...this.state, trackIndex: idx };
    if (el) {
      el.pause();
      if (!this.missing.has(idx)) {
        const mp3 = mp3FallbackOf(TRACKS[idx].src);
        el.src = this.triedMp3.has(idx) && mp3 ? mp3 : TRACKS[idx].src;
      }
    }
    this.start();
  }
}

export const audioEngine = new AudioEngine();

export function useAudioState(): AudioState {
  return useSyncExternalStore(audioEngine.subscribe, audioEngine.getState, audioEngine.getState);
}
