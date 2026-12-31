import { LOVE_EMOJIS } from '../data/constants';

export interface EmojiItem {
  id: number;
  emoji: string;
  x: number;
  y: number;
  dx: number;
  up: number;
  dy: number;
  rot: number;
  dur: number;
  scale: number;
  delay: number;
  fall: boolean;
}

type Listener = (batch: EmojiItem[]) => void;

let uid = 0;
const listeners = new Set<Listener>();
const rand = (a: number, b: number) => a + Math.random() * (b - a);
const pickEmoji = () => LOVE_EMOJIS[(Math.random() * LOVE_EMOJIS.length) | 0];

function emit(batch: EmojiItem[]) {
  listeners.forEach((l) => l(batch));
}

export const emojiRain = {
  subscribe(fn: Listener) {
    listeners.add(fn);
    return () => {
      listeners.delete(fn);
    };
  },

  /** Tung icon tại điểm chạm */
  spawn(x: number, y: number, count = window.innerWidth < 640 ? 9 : 13) {
    emit(
      Array.from({ length: count }, () => ({
        id: ++uid,
        emoji: pickEmoji(),
        x,
        y,
        dx: rand(-150, 150),
        up: rand(-150, -50),
        dy: rand(160, 340),
        rot: rand(-120, 120),
        dur: rand(1.6, 2.5),
        scale: rand(0.8, 1.5),
        delay: 0,
        fall: false,
      })),
    );
  },

  /** Mưa icon rơi từ trên xuống toàn màn hình */
  rain(count = window.innerWidth < 640 ? 22 : 36) {
    emit(
      Array.from({ length: count }, () => ({
        id: ++uid,
        emoji: pickEmoji(),
        x: rand(0, window.innerWidth),
        y: -40,
        dx: rand(-60, 60),
        up: 0,
        dy: window.innerHeight + 80,
        rot: rand(-180, 180),
        dur: rand(2.6, 4.2),
        scale: rand(0.8, 1.6),
        delay: rand(0, 1.4),
        fall: true,
      })),
    );
  },
};
