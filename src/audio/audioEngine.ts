import { useSyncExternalStore } from 'react';

export interface AudioState {
  /** Chỉ true khi thẻ <audio> thật sự đang chạy (!audio.paused) */
  playing: boolean;
  /** Đánh dấu user đã muốn bật nhạc (để gắn fallback 1 lần nếu trình duyệt chặn) */
  wanted: boolean;
}

/**
 * Bộ điều khiển 1 bài nhạc duy nhất (`/music/golden-hour.m4a`) phát trực tiếp từ
 * thẻ <audio playsInline preload="auto" loop> (KHÔNG nối qua AudioContext).
 *
 * - `startSync()` gọi đồng bộ ngay trong `onPointerDown` / `onClick` (không setTimeout,
 *   không await trước `play()`) để iOS Safari & Android Chrome phát tức thì.
 * - Nếu trình duyệt vẫn chặn ở lần mở màn, gắn fallback 1 lần duy nhất vào cú chạm tiếp theo.
 * - Trạng thái `playing` luôn phản ánh đúng `!audio.paused`.
 */
class GoldenHourAudio {
  private el: HTMLAudioElement | null = null;
  private listeners = new Set<() => void>();
  private fallbackAttached = false;
  private state: AudioState = { playing: false, wanted: false };

  subscribe = (fn: () => void) => {
    this.listeners.add(fn);
    return () => {
      this.listeners.delete(fn);
    };
  };

  getState = () => this.state;

  private sync(wanted?: boolean) {
    const playing = Boolean(this.el && !this.el.paused && !this.el.ended);
    const nextWanted = wanted ?? this.state.wanted;
    if (this.state.playing === playing && this.state.wanted === nextWanted) return;
    this.state = { playing, wanted: nextWanted };
    this.listeners.forEach((l) => l());
  }

  private onElementChange = () => {
    if (this.el && !this.el.paused) this.detachFallback();
    this.sync();
  };

  attach(el: HTMLAudioElement) {
    if (this.el === el) return;
    if (this.el) {
      this.el.removeEventListener('play', this.onElementChange);
      this.el.removeEventListener('playing', this.onElementChange);
      this.el.removeEventListener('pause', this.onElementChange);
      this.el.removeEventListener('ended', this.onElementChange);
    }
    this.el = el;
    el.addEventListener('play', this.onElementChange);
    el.addEventListener('playing', this.onElementChange);
    el.addEventListener('pause', this.onElementChange);
    el.addEventListener('ended', this.onElementChange);
    this.sync();
  }

  private onFirstGestureFallback = () => {
    this.fallbackAttached = false;
    if (!this.state.wanted || !this.el || !this.el.paused) return;
    this.playDirect();
  };

  private attachFallback() {
    if (this.fallbackAttached) return;
    this.fallbackAttached = true;
    window.addEventListener('pointerdown', this.onFirstGestureFallback, { capture: true, once: true });
    window.addEventListener('touchend', this.onFirstGestureFallback, { capture: true, once: true });
  }

  private detachFallback() {
    if (!this.fallbackAttached) return;
    this.fallbackAttached = false;
    window.removeEventListener('pointerdown', this.onFirstGestureFallback, { capture: true });
    window.removeEventListener('touchend', this.onFirstGestureFallback, { capture: true });
  }

  private playDirect() {
    const el = this.el;
    if (!el) return;
    const promise = el.play();
    this.sync(true);
    if (promise && typeof promise.catch === 'function') {
      promise
        .then(() => {
          this.detachFallback();
          this.sync(true);
        })
        .catch(() => {
          // Trình duyệt chặn autoplay ở cú chạm này -> thử lại đúng 1 lần ở cú chạm kế tiếp
          this.sync(true);
          if (this.state.wanted && el.paused) this.attachFallback();
        });
    }
  }

  /** Gọi ĐỒNG BỘ trực tiếp trong onPointerDown / onClick */
  startSync() {
    const el = this.el;
    if (!el) return;
    if (!el.paused) {
      this.sync(true);
      return;
    }
    this.playDirect();
  }

  pause() {
    this.detachFallback();
    this.el?.pause();
    this.sync(false);
  }

  toggle() {
    if (this.el && !this.el.paused) this.pause();
    else this.startSync();
  }
}

export const audioEngine = new GoldenHourAudio();

export function useAudioState(): AudioState {
  return useSyncExternalStore(audioEngine.subscribe, audioEngine.getState, audioEngine.getState);
}
