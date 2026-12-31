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

  /** Nổi nhẹ 3–5 icon tình cảm tại điểm chạm trời đêm */
  spawn(x: number, y: number, count = 3 + Math.floor(Math.random() * 3)) {
    emit(
      Array.from({ length: count }, (_, i) => ({
        id: ++uid,
        emoji: pickEmoji(),
        x: x + rand(-18, 18),
        y: y + rand(-10, 10),
        dx: rand(-78, 78),
        up: rand(-155, -85),
        dy: 0,
        rot: rand(-35, 35),
        dur: rand(1.7, 2.4),
        scale: rand(0.95, 1.35),
        delay: i * 0.05,
        fall: false,
      })),
    );
  },

  /** Mưa icon nhẹ rơi từ trên xuống khi chốt kèo / giao thừa */
  rain(count = window.innerWidth < 640 ? 18 : 28) {
    emit(
      Array.from({ length: count }, () => ({
        id: ++uid,
        emoji: pickEmoji(),
        x: rand(24, window.innerWidth - 24),
        y: -40,
        dx: rand(-55, 55),
        up: 0,
        dy: window.innerHeight + 80,
        rot: rand(-140, 140),
        dur: rand(2.8, 4.4),
        scale: rand(0.85, 1.45),
        delay: rand(0, 1.5),
        fall: true,
      })),
    );
  },
};
