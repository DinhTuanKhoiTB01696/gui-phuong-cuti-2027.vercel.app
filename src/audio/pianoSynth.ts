import type { DemoSong } from '../data/tracks';

const midiToFreq = (m: number) => 440 * Math.pow(2, (m - 69) / 12);

/** PRNG nhỏ, có seed → giai điệu lặp lại giống nhau mỗi vòng */
function seeded(seed: number) {
  let s = seed >>> 0 || 1;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

const ARP: Record<DemoSong['feel'], number[]> = {
  soft: [0, 1, 2, 1, 3, 2, 1, 2],
  bright: [0, 2, 1, 3, 2, 1, 3, 2],
  bouncy: [0, 2, 0, 1, 0, 2, 3, 1],
};
const MELODY_STEPS: Record<DemoSong['feel'], number[]> = {
  soft: [0, 4, 6],
  bright: [0, 3, 6],
  bouncy: [0, 2, 3, 5, 6],
};

/**
 * Piano Web Audio rất nhẹ (2 oscillator + envelope) dùng làm nhạc demo.
 * Chạy bằng bộ lập lịch lookahead nên không giật khi tab bận.
 */
export class PianoSynth {
  private ctx: AudioContext;
  private master: GainNode;
  private session: GainNode | null = null;
  private timer: number | null = null;
  private song: DemoSong | null = null;
  private melody: number[] = [];
  private step = 0;
  private nextTime = 0;

  constructor(ctx: AudioContext) {
    this.ctx = ctx;
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 2600;
    this.master = ctx.createGain();
    this.master.gain.value = 0.5;
    this.master.connect(filter);

    // vang nhẹ kiểu "phòng thu nhỏ"
    const delay = ctx.createDelay(1);
    delay.delayTime.value = 0.27;
    const feedback = ctx.createGain();
    feedback.gain.value = 0.3;
    const wet = ctx.createGain();
    wet.gain.value = 0.28;
    filter.connect(ctx.destination);
    filter.connect(delay);
    delay.connect(feedback);
    feedback.connect(delay);
    delay.connect(wet);
    wet.connect(ctx.destination);
  }

  get isPlaying() {
    return this.timer !== null;
  }

  play(song: DemoSong) {
    this.stop();
    this.song = song;
    this.step = 0;
    // dựng sẵn giai điệu 32 bước (4 ô nhịp) để lặp
    const rnd = seeded(song.seed);
    this.melody = Array.from({ length: 32 }, (_, i) => {
      const chord = song.chords[Math.floor(i / 8) % song.chords.length];
      return chord[Math.floor(rnd() * chord.length)] + 12;
    });
    this.session = this.ctx.createGain();
    this.session.gain.value = 1;
    this.session.connect(this.master);
    this.nextTime = this.ctx.currentTime + 0.08;
    this.timer = window.setInterval(() => this.tick(), 40);
    this.tick();
  }

  stop() {
    if (this.timer !== null) {
      clearInterval(this.timer);
      this.timer = null;
    }
    const s = this.session;
    if (s) {
      const t = this.ctx.currentTime;
      s.gain.cancelScheduledValues(t);
      s.gain.setValueAtTime(s.gain.value, t);
      s.gain.linearRampToValueAtTime(0, t + 0.35);
      window.setTimeout(() => s.disconnect(), 600);
      this.session = null;
    }
  }

  private tick() {
    const song = this.song;
    const out = this.session;
    if (!song || !out) return;
    const eighth = 60 / song.bpm / 2;
    while (this.nextTime < this.ctx.currentTime + 0.3) {
      const t = this.nextTime;
      const s = this.step % 32;
      const inBar = s % 8;
      const chord = song.chords[Math.floor(s / 8) % song.chords.length];
      const staccato = song.feel === 'bouncy';

      if (inBar === 0) this.note(out, t, Math.min(...chord) - 12, 0.32, eighth * 8);
      if (staccato && inBar === 4) this.note(out, t, Math.min(...chord) - 12, 0.22, eighth * 3);

      const arpNote = chord[ARP[song.feel][inBar] % chord.length];
      this.note(out, t, arpNote, staccato ? 0.12 : 0.1, staccato ? eighth * 1.6 : eighth * 5);

      if (MELODY_STEPS[song.feel].includes(inBar)) {
        this.note(out, t, this.melody[s], 0.2, staccato ? eighth * 2.5 : eighth * 6);
      }
      this.nextTime += eighth;
      this.step++;
    }
  }

  private note(out: AudioNode, t: number, midi: number, vel: number, len: number) {
    const ctx = this.ctx;
    const f = midiToFreq(midi);
    const o1 = ctx.createOscillator();
    o1.type = 'triangle';
    o1.frequency.value = f;
    const o2 = ctx.createOscillator();
    o2.type = 'sine';
    o2.frequency.value = f * 2;
    const g2 = ctx.createGain();
    g2.gain.value = 0.25;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vel, t + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0001, t + len + 0.4);
    o1.connect(g);
    o2.connect(g2);
    g2.connect(g);
    g.connect(out);
    o1.start(t);
    o2.start(t);
    o1.stop(t + len + 0.5);
    o2.stop(t + len + 0.5);
  }
}
