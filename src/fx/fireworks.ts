type Kind = 'peony' | 'ring' | 'heart' | 'text';

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  max: number;
  color: string;
  size: number;
  friction: number;
  gravity: number;
  twinkle: boolean;
}

interface Rocket {
  x: number;
  y: number;
  vx: number;
  vy: number;
  targetY: number;
  color: string;
  kind: Kind;
}

const PINK = ['#ff9ec4', '#ec4899', '#ffb3d9', '#ff6fae', '#ffc8dd'];
const GOLD = ['#ffd79a', '#fff1c9', '#ffe3b3'];
const LILAC = ['#e9c6ff', '#d8b4fe', '#f5d0fe'];
const PALETTE = [...PINK, ...GOLD, ...LILAC];

const rand = (a: number, b: number) => a + Math.random() * (b - a);
const pick = <T,>(arr: readonly T[]) => arr[(Math.random() * arr.length) | 0];

/**
 * Pháo hoa Canvas 2D: một vòng rAF duy nhất, pool hạt có giới hạn,
 * tự dừng khi tab ẩn → nhẹ trên điện thoại.
 */
class Fireworks {
  private canvas: HTMLCanvasElement | null = null;
  private ctx: CanvasRenderingContext2D | null = null;
  private w = 0;
  private h = 0;
  private particles: Particle[] = [];
  private rockets: Rocket[] = [];
  private raf = 0;
  private last = 0;
  private autoIn = 600;
  private specialIn = 2500;
  private specialToggle = false;
  private maxParticles = 1500;
  private textPoints: { x: number; y: number }[] | null = null;
  private reduced = false;

  mount(canvas: HTMLCanvasElement) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.reduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;
    this.resize();
    window.addEventListener('resize', this.resize);
    document.addEventListener('visibilitychange', this.onVisibility);
    this.start();
    // tính lại điểm chữ "2027" khi font đã tải xong
    document.fonts?.ready.then(() => {
      this.textPoints = null;
    });
  }

  unmount() {
    cancelAnimationFrame(this.raf);
    this.raf = 0;
    window.removeEventListener('resize', this.resize);
    document.removeEventListener('visibilitychange', this.onVisibility);
    this.canvas = null;
    this.ctx = null;
  }

  private resize = () => {
    const c = this.canvas;
    if (!c || !this.ctx) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 1.75);
    this.w = window.innerWidth;
    this.h = window.innerHeight;
    c.width = Math.floor(this.w * dpr);
    c.height = Math.floor(this.h * dpr);
    c.style.width = `${this.w}px`;
    c.style.height = `${this.h}px`;
    this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    this.maxParticles = this.w < 640 ? 900 : 1600;
  };

  private onVisibility = () => {
    if (document.hidden) {
      cancelAnimationFrame(this.raf);
      this.raf = 0;
    } else this.start();
  };

  private start() {
    if (this.raf || !this.ctx) return;
    this.last = performance.now();
    this.raf = requestAnimationFrame(this.loop);
  }

  private get scale() {
    return Math.max(0.6, Math.min(1.25, Math.min(this.w, this.h) / 700));
  }

  // ───────────── API công khai ─────────────

  /** Bắn pháo hoa ngay tại điểm chạm */
  burstAt(x: number, y: number) {
    const r = Math.random();
    this.explode(x, y, r < 0.55 ? 'peony' : r < 0.8 ? 'heart' : 'ring', pick(PALETTE));
  }

  launch(kind: Kind = 'peony', x?: number, targetY?: number) {
    const tx = x ?? rand(this.w * 0.15, this.w * 0.85);
    const ty = targetY ?? rand(this.h * 0.14, this.h * 0.42);
    const g = 0.05;
    const vy = -Math.sqrt(2 * g * Math.max(80, this.h - ty));
    this.rockets.push({ x: tx + rand(-30, 30), y: this.h + 8, vx: rand(-0.35, 0.35), vy, targetY: ty, color: pick(GOLD), kind });
  }

  /** Màn bắn lớn: chữ 2027 + tim + pháo tròn */
  celebrate() {
    this.launch('text', this.w / 2, this.h * 0.3);
    const seq: Array<[Kind, number]> = [
      ['heart', 500], ['peony', 700], ['peony', 900], ['ring', 1200], ['heart', 1500], ['peony', 1800], ['peony', 2100],
    ];
    seq.forEach(([k, t]) => window.setTimeout(() => this.launch(k), t));
  }

  // ───────────── nội bộ ─────────────

  private add(p: Particle) {
    if (this.particles.length >= this.maxParticles) this.particles.shift();
    this.particles.push(p);
  }

  private getTextPoints() {
    if (this.textPoints) return this.textPoints;
    const off = document.createElement('canvas');
    off.width = 600;
    off.height = 220;
    const c = off.getContext('2d');
    if (!c) return [];
    c.fillStyle = '#fff';
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.font = '800 180px "Baloo 2", "Arial Black", sans-serif';
    c.fillText('2027', 300, 115);
    const textW = c.measureText('2027').width || 400;
    const data = c.getImageData(0, 0, 600, 220).data;
    const pts: { x: number; y: number }[] = [];
    const step = 7;
    for (let y = 0; y < 220; y += step) {
      for (let x = 0; x < 600; x += step) {
        if (data[(y * 600 + x) * 4 + 3] > 128) pts.push({ x: (x - 300) / textW, y: (y - 110) / textW });
      }
    }
    // giới hạn số điểm cho nhẹ
    while (pts.length > 240) pts.splice((Math.random() * pts.length) | 0, 1);
    this.textPoints = pts;
    return pts;
  }

  private explode(x: number, y: number, kind: Kind, color: string) {
    const s = this.scale;
    const mobile = this.w < 640;
    // chớp sáng
    this.add({ x, y, vx: 0, vy: 0, life: 7, max: 7, color: '#fff6ea', size: 14 * s, friction: 1, gravity: 0, twinkle: false });

    if (kind === 'peony' || kind === 'ring') {
      const n = kind === 'ring' ? (mobile ? 36 : 52) : mobile ? 54 : 80;
      const second = pick(PALETTE);
      for (let i = 0; i < n; i++) {
        const a = (i / n) * Math.PI * 2 + rand(-0.08, 0.08);
        const sp = (kind === 'ring' ? 3.6 : rand(1.2, 4.6)) * s;
        this.add({
          x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp,
          life: rand(55, 90), max: 90, color: Math.random() < 0.3 ? second : color,
          size: rand(1.4, 2.5), friction: 0.965, gravity: 0.045, twinkle: Math.random() < 0.3,
        });
      }
      return;
    }

    const f = 0.93;
    if (kind === 'heart') {
      const n = mobile ? 64 : 90;
      const k = (Math.min(this.w, this.h) * 0.3) / 32;
      const c = pick(PINK);
      for (let i = 0; i < n; i++) {
        const t = (i / n) * Math.PI * 2;
        const hx = 16 * Math.sin(t) ** 3;
        const hy = -(13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t));
        this.add({
          x, y, vx: hx * k * (1 - f), vy: hy * k * (1 - f),
          life: rand(95, 120), max: 120, color: Math.random() < 0.2 ? '#fff1c9' : c,
          size: rand(1.6, 2.6), friction: f, gravity: 0.008, twinkle: Math.random() < 0.25,
        });
      }
      return;
    }

    // text "2027"
    const pts = this.getTextPoints();
    const width = Math.min(this.w * 0.8, 560);
    pts.forEach((p, i) => {
      this.add({
        x, y, vx: p.x * width * (1 - f), vy: p.y * width * (1 - f),
        life: rand(115, 140), max: 140, color: i % 3 === 0 ? pick(PINK) : pick(GOLD),
        size: rand(1.6, 2.4), friction: f, gravity: 0.006, twinkle: Math.random() < 0.2,
      });
    });
  }

  private loop = (now: number) => {
    const ctx = this.ctx;
    if (!ctx) return;
    const dtMs = Math.min(50, now - this.last);
    this.last = now;
    const k = dtMs / 16.67;

    // lịch bắn tự động
    this.autoIn -= dtMs;
    this.specialIn -= dtMs;
    if (this.autoIn <= 0) {
      this.launch(Math.random() < 0.8 ? 'peony' : 'ring');
      this.autoIn = (this.reduced ? 2.5 : 1) * rand(this.w < 640 ? 1100 : 850, this.w < 640 ? 1900 : 1500);
    }
    if (this.specialIn <= 0) {
      this.specialToggle = !this.specialToggle;
      this.launch(this.specialToggle ? 'text' : 'heart', this.w * rand(0.35, 0.65), this.h * rand(0.24, 0.34));
      this.specialIn = rand(6500, 8000);
    }

    // mờ dần vệt cũ (canvas trong suốt, nền là CSS)
    ctx.globalCompositeOperation = 'destination-out';
    ctx.globalAlpha = 1;
    ctx.fillStyle = 'rgba(0,0,0,0.26)';
    ctx.fillRect(0, 0, this.w, this.h);
    ctx.globalCompositeOperation = 'lighter';

    // tên lửa
    for (let i = this.rockets.length - 1; i >= 0; i--) {
      const r = this.rockets[i];
      r.vy += 0.05 * k;
      r.x += r.vx * k;
      r.y += r.vy * k;
      if (Math.random() < 0.6) {
        this.add({ x: r.x, y: r.y + 4, vx: rand(-0.3, 0.3), vy: rand(0.3, 1), life: 16, max: 16, color: r.color, size: 1.3, friction: 0.95, gravity: 0.02, twinkle: true });
      }
      ctx.globalAlpha = 1;
      ctx.fillStyle = '#fff4dc';
      ctx.beginPath();
      ctx.arc(r.x, r.y, 2.1, 0, Math.PI * 2);
      ctx.fill();
      if (r.vy >= -0.4 || r.y <= r.targetY) {
        this.rockets.splice(i, 1);
        this.explode(r.x, r.y, r.kind, pick(PALETTE));
      }
    }

    // hạt
    const ps = this.particles;
    let w = 0;
    for (let i = 0; i < ps.length; i++) {
      const p = ps[i];
      p.life -= k;
      if (p.life <= 0) continue;
      const fr = Math.pow(p.friction, k);
      p.vx *= fr;
      p.vy = p.vy * fr + p.gravity * k;
      p.x += p.vx * k;
      p.y += p.vy * k;
      let a = Math.min(1, p.life / (p.max * 0.6));
      if (p.twinkle && Math.random() < 0.4) a *= 0.3;
      ctx.globalAlpha = a;
      ctx.fillStyle = p.color;
      if (p.size < 2) ctx.fillRect(p.x - p.size / 2, p.y - p.size / 2, p.size, p.size);
      else {
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size / 2, 0, Math.PI * 2);
        ctx.fill();
      }
      ps[w++] = p;
    }
    ps.length = w;

    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = 'source-over';
    this.raf = requestAnimationFrame(this.loop);
  };
}

export const fireworks = new Fireworks();
