import { drawStandbyCracker, getCrackerAnchor } from './cityRenderer';
import { soundEngine } from '../utils/soundEngine';

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  targetX?: number;
  targetY?: number;
  color: string;
  rgb: string;
  size: number;
  alpha: number;
  decay: number;
  gravity: number;
  drag: number;
  trail: Array<{ x: number; y: number }>;
  maxTrail: number;
  isText?: boolean;
  twinklePhase: number;
  twinkleSpeed: number;
  hotCore?: boolean;
}

interface FlashBloom {
  x: number;
  y: number;
  radius: number;
  rgb: string;
  alpha: number;
  decay: number;
}

interface RisingShell {
  x: number;
  y: number;
  vx: number;
  vy: number;
  targetY: number;
  c1: string;
  c1Rgb: string;
  c2: string;
  c2Rgb: string;
  exploded: boolean;
}

function hexToRgb(hex: string): string {
  const clean = hex.replace('#', '');
  const n = parseInt(clean, 16);
  const r = (n >> 16) & 255;
  const g = (n >> 8) & 255;
  const b = n & 255;
  return `${r}, ${g}, ${b}`;
}

export class Demo1Engine {
  private particles: Particle[] = [];
  private flashes: FlashBloom[] = [];
  private risingShells: RisingShell[] = [];

  private yearTargets: Array<{ x: number; y: number }> = [];
  private wishTargets: Array<{ x: number; y: number }> = [];
  private countdownTargets: Record<string, Array<{ x: number; y: number }>> = {};

  private elapsed = 0;
  private width = 0;
  private height = 0;

  private lastCountdownShown = '';
  private rocketLaunched = false;
  private mainExploded = false;
  private innerRingExploded = false;
  private satelliteIndex = 0;
  private yearFormed = false;
  private wishFormed = false;
  private finaleIndex = 0;
  private rainStarted = false;
  private completed = false;

  private rocketX = 0;
  private rocketY = 0;
  private centerX = 0;
  private centerY = 0;

  private satelliteSchedule: Array<{
    time: number;
    dx: number;
    dy: number;
    scale: number;
    color: string;
  }> = [];

  private finaleSchedule: Array<{
    time: number;
    xRatio: number;
    yRatio: number;
    c1: string;
    c2: string;
    hasTrailRocket: boolean;
  }> = [];

  public reset(width: number, height: number): void {
    this.width = width;
    this.height = height;
    this.particles = [];
    this.flashes = [];
    this.risingShells = [];
    this.elapsed = 0;
    this.lastCountdownShown = '';
    this.rocketLaunched = false;
    this.mainExploded = false;
    this.innerRingExploded = false;
    this.satelliteIndex = 0;
    this.yearFormed = false;
    this.wishFormed = false;
    this.finaleIndex = 0;
    this.rainStarted = false;
    this.completed = false;

    const anchor = getCrackerAnchor(width, height);
    this.rocketX = anchor.cx;
    this.rocketY = anchor.baseY;
    this.centerX = width * 0.5;
    this.centerY = height * 0.34;

    this.buildSchedules();
    this.prepareTextTargets();
    this.prepareCountdownTargets();
  }

  public resize(width: number, height: number): void {
    if (Math.abs(width - this.width) > 4 || Math.abs(height - this.height) > 4) {
      this.width = width;
      this.height = height;
      this.centerX = width * 0.5;
      this.centerY = height * 0.34;
      this.prepareTextTargets();
      this.prepareCountdownTargets();
    }
  }

  private buildSchedules(): void {
    // 14 secondary golden & champagne satellite shells popping across the big dome
    const colors = ['#fffbeb', '#fde68a', '#fef08a', '#fbbf24', '#fed7aa', '#fbcfe8'];
    this.satelliteSchedule = [];
    for (let i = 0; i < 14; i++) {
      const angle = (i / 14) * Math.PI * 2 + (i % 2 === 0 ? 0.22 : -0.18);
      const dist = 0.08 + ((i * 37) % 10) * 0.016;
      this.satelliteSchedule.push({
        time: 4.35 + i * 0.125,
        dx: Math.cos(angle) * dist,
        dy: Math.sin(angle) * dist * 0.85,
        scale: 0.65 + (i % 3) * 0.22,
        color: colors[i % colors.length],
      });
    }

    // sky.finale(shells=7) around "Happy New Year 2027"
    this.finaleSchedule = [
      { time: 7.35, xRatio: 0.19, yRatio: 0.20, c1: '#fb7185', c2: '#fda4af', hasTrailRocket: false },
      { time: 7.50, xRatio: 0.81, yRatio: 0.20, c1: '#38bdf8', c2: '#bae6fd', hasTrailRocket: false },
      { time: 7.85, xRatio: 0.50, yRatio: 0.18, c1: '#fde047', c2: '#fef9c3', hasTrailRocket: false },
      { time: 8.10, xRatio: 0.24, yRatio: 0.42, c1: '#f43f5e', c2: '#fecdd3', hasTrailRocket: false },
      { time: 8.25, xRatio: 0.77, yRatio: 0.42, c1: '#4ade80', c2: '#bbf7d0', hasTrailRocket: false },
      { time: 8.45, xRatio: 0.36, yRatio: 0.54, c1: '#f472b6', c2: '#fef08a', hasTrailRocket: true },
      { time: 8.60, xRatio: 0.68, yRatio: 0.54, c1: '#fde047', c2: '#fb923c', hasTrailRocket: true },
    ];
  }

  private prepareCountdownTargets(): void {
    this.countdownTargets = {};
    for (const label of ['3', '2', '1']) {
      const off = document.createElement('canvas');
      const box = Math.round(Math.min(this.width, this.height) * 0.23);
      off.width = Math.max(120, box);
      off.height = Math.max(120, box);
      const octx = off.getContext('2d');
      const points: Array<{ x: number; y: number }> = [];
      if (!octx) {
        this.countdownTargets[label] = points;
        continue;
      }

      octx.fillStyle = '#ffffff';
      octx.font = `700 ${Math.round(off.height * 0.72)}px "Cinzel", Georgia, serif`;
      octx.textAlign = 'center';
      octx.textBaseline = 'middle';
      octx.fillText(label, off.width / 2, off.height / 2);

      const img = octx.getImageData(0, 0, off.width, off.height).data;
      const step = Math.max(2, Math.round(off.width / 46));
      const baseX = this.width > 640 ? this.width * 0.74 : this.width * 0.77;
      const baseY = this.height * 0.19;

      for (let y = 0; y < off.height; y += step) {
        for (let x = 0; x < off.width; x += step) {
          if (img[(y * off.width + x) * 4 + 3] > 95) {
            points.push({
              x: baseX + (x - off.width / 2) + (Math.random() - 0.5) * 1.6,
              y: baseY + (y - off.height / 2) + (Math.random() - 0.5) * 1.6,
            });
          }
        }
      }
      this.countdownTargets[label] = points;
    }
  }

  private prepareTextTargets(): void {
    const off = document.createElement('canvas');
    const targetW = Math.min(this.width * 0.9, 780);
    const targetH = Math.min(this.height * 0.44, 340);
    off.width = Math.max(300, Math.round(targetW));
    off.height = Math.max(180, Math.round(targetH));
    const octx = off.getContext('2d');
    this.wishTargets = [];
    this.yearTargets = [];
    if (!octx) return;

    const leftOffset = this.width * 0.5;
    const topOffset = this.height * 0.34;

    // Line 1: "Happy New Year" crisp bold serif champagne-white glitter (matching video!)
    octx.fillStyle = '#ffffff';
    octx.textAlign = 'center';
    octx.textBaseline = 'middle';
    const wishSize = Math.max(30, Math.min(64, Math.round(off.width * 0.105)));
    octx.font = `700 ${wishSize}px "Cinzel", Georgia, serif`;
    octx.fillText('Happy New Year', off.width / 2, off.height * 0.27);

    const wishImg = octx.getImageData(0, 0, off.width, off.height).data;
    const step1 = this.width < 500 ? 3 : 3;
    for (let y = 0; y < off.height * 0.46; y += step1) {
      for (let x = 0; x < off.width; x += step1) {
        if (wishImg[(y * off.width + x) * 4 + 3] > 95) {
          this.wishTargets.push({
            x: leftOffset + (x - off.width / 2) + (Math.random() - 0.5) * 1.4,
            y: topOffset + (y - off.height / 2) + (Math.random() - 0.5) * 1.4,
          });
        }
      }
    }

    // Line 2: "2027" bold warm gold glitter
    octx.clearRect(0, 0, off.width, off.height);
    const yearSize = Math.max(72, Math.min(168, Math.round(off.width * 0.27)));
    octx.font = `700 ${yearSize}px "Cinzel", Georgia, serif`;
    octx.fillText('2027', off.width / 2, off.height * 0.68);

    const yearImg = octx.getImageData(0, 0, off.width, off.height).data;
    const step2 = this.width < 500 ? 3 : 4;
    for (let y = Math.floor(off.height * 0.38); y < off.height; y += step2) {
      for (let x = 0; x < off.width; x += step2) {
        if (yearImg[(y * off.width + x) * 4 + 3] > 95) {
          this.yearTargets.push({
            x: leftOffset + (x - off.width / 2) + (Math.random() - 0.5) * 1.8,
            y: topOffset + (y - off.height / 2) + (Math.random() - 0.5) * 1.8,
          });
        }
      }
    }
  }

  public isDone(): boolean {
    return this.completed;
  }

  public getSkyGlow(): { r: number; g: number; b: number; alpha: number } {
    if (this.elapsed >= 1.15 && this.elapsed < 3.35) {
      return { r: 255, g: 210, b: 120, alpha: 0.14 };
    }
    if (this.elapsed >= 3.35 && this.elapsed < 6.4) {
      const fade = Math.max(0, 1 - (this.elapsed - 3.35) / 3.05);
      return { r: 255, g: 205, b: 110, alpha: 0.28 * fade + 0.08 };
    }
    if (this.elapsed >= 6.4 && this.elapsed < 10.2) {
      return { r: 245, g: 185, b: 85, alpha: 0.12 };
    }
    return { r: 255, g: 180, b: 80, alpha: 0 };
  }

  public updateAndDraw(
    ctx: CanvasRenderingContext2D,
    dt: number,
    horizonY: number,
    timeSec: number
  ): void {
    this.elapsed += dt;
    const t = this.elapsed;

    // 1. Fuse burning on cracker (0.0s -> 1.15s)
    if (t < 1.15) {
      if (t < 0.05) {
        soundEngine.playFuseSizzle(1.1);
      }
      drawStandbyCracker(ctx, this.width, this.height, timeSec, t / 1.1);
    }

    // 2. Countdown 3 -> 2 -> 1
    if (t >= 0.7 && t < 1.55 && this.lastCountdownShown !== '3') {
      this.lastCountdownShown = '3';
      this.spawnCountdownParticles('3');
      soundEngine.playCountdownTick(560);
    } else if (t >= 1.55 && t < 2.4 && this.lastCountdownShown !== '2') {
      this.lastCountdownShown = '2';
      this.spawnCountdownParticles('2');
      soundEngine.playCountdownTick(660);
    } else if (t >= 2.4 && t < 3.25 && this.lastCountdownShown !== '1') {
      this.lastCountdownShown = '1';
      this.spawnCountdownParticles('1');
      soundEngine.playCountdownTick(780);
    }

    // 3. Rocket ascending with luminous halo + dense golden spark tail
    if (t >= 1.15 && t < 3.32) {
      if (!this.rocketLaunched) {
        this.rocketLaunched = true;
        soundEngine.playRocketLaunch(1.8);
      }
      const progress = Math.min(1, (t - 1.15) / 2.12);
      const eased = 1 - Math.pow(1 - progress, 2.0);
      const anchor = getCrackerAnchor(this.width, this.height);
      this.rocketX = anchor.cx + Math.sin(progress * Math.PI * 3.5) * 2.5;
      this.rocketY = anchor.baseY + (this.centerY - anchor.baseY) * eased;

      this.drawRocketHead(ctx, this.rocketX, this.rocketY);
      const tailCount = this.width < 500 ? 6 : 9;
      for (let i = 0; i < tailCount; i++) {
        const col = Math.random() > 0.25 ? '#fef08a' : '#fb923c';
        this.particles.push({
          x: this.rocketX + (Math.random() - 0.5) * 5,
          y: this.rocketY + 4 + Math.random() * 6,
          vx: (Math.random() - 0.5) * 22,
          vy: 55 + Math.random() * 90,
          color: col,
          rgb: hexToRgb(col),
          size: 1.1 + Math.random() * 1.4,
          alpha: 0.95,
          decay: 1.5 + Math.random() * 0.8,
          gravity: 75,
          drag: 0.95,
          trail: [],
          maxTrail: 4,
          twinklePhase: Math.random() * 6,
          twinkleSpeed: 6,
        });
      }
    }

    // 4. Main dense golden-white chrysanthemum explosion + white-hot flash
    if (t >= 3.32 && !this.mainExploded) {
      this.mainExploded = true;
      soundEngine.playFireworkBoom(1.2);
      this.flashes.push({
        x: this.centerX,
        y: this.centerY,
        radius: Math.min(this.width, this.height) * 0.26,
        rgb: '255, 245, 200',
        alpha: 0.95,
        decay: 3.1,
      });
      this.spawnChrysanthemumBurst(this.centerX, this.centerY);
    }

    // 5. Inner multi-color tight peony cluster (exact video 00:03.750-00:04.750)
    if (t >= 3.72 && !this.innerRingExploded) {
      this.innerRingExploded = true;
      soundEngine.playFireworkBoom(0.9);
      this.spawnInnerColorRing(this.centerX, this.centerY);
    }

    // 6. Staggered crackling secondary golden/amber satellite blooms across the sky
    while (
      this.satelliteIndex < this.satelliteSchedule.length &&
      t >= this.satelliteSchedule[this.satelliteIndex].time
    ) {
      const sat = this.satelliteSchedule[this.satelliteIndex];
      const minDim = Math.min(this.width, this.height);
      const sx = this.centerX + sat.dx * minDim * 1.3;
      const sy = this.centerY + sat.dy * minDim * 1.3;
      this.spawnSatelliteShell(sx, sy, sat.scale, sat.color);
      if (this.satelliteIndex % 4 === 0) {
        soundEngine.playFireworkBoom(0.5);
      }
      this.satelliteIndex++;
    }

    // 7. Glitter cloud snaps into "2027" first, then "Happy New Year"
    if (t >= 6.15 && !this.yearFormed) {
      this.yearFormed = true;
      soundEngine.playMagicChime();
      this.spawnYearGlitter();
    }
    if (t >= 6.65 && !this.wishFormed) {
      this.wishFormed = true;
      this.spawnWishGlitter();
    }

    // 8. sky.finale(shells=7)
    while (
      this.finaleIndex < this.finaleSchedule.length &&
      t >= this.finaleSchedule[this.finaleIndex].time
    ) {
      const fin = this.finaleSchedule[this.finaleIndex];
      const fx = this.width * fin.xRatio;
      const fy = this.height * fin.yRatio;
      if (fin.hasTrailRocket) {
        this.risingShells.push({
          x: fx,
          y: horizonY - 12,
          vx: (Math.random() - 0.5) * 14,
          vy: -(horizonY - fy) * 1.45,
          targetY: fy,
          c1: fin.c1,
          c1Rgb: hexToRgb(fin.c1),
          c2: fin.c2,
          c2Rgb: hexToRgb(fin.c2),
          exploded: false,
        });
      } else {
        this.spawnDensePeony(fx, fy, fin.c1, fin.c2, 0.85);
        soundEngine.playFireworkBoom(0.65);
      }
      this.finaleIndex++;
    }

    // 9. Golden spark rain fall down into water
    if (t >= 9.35 && !this.rainStarted) {
      this.rainStarted = true;
      for (const p of this.particles) {
        if (p.isText) {
          p.targetX = undefined;
          p.targetY = undefined;
          p.vx = (Math.random() - 0.5) * 16;
          p.vy = 18 + Math.random() * 52;
          p.gravity = 195 + Math.random() * 95;
          p.drag = 0.992;
          p.decay = 0.34 + Math.random() * 0.22;
          p.maxTrail = 10;
        }
      }
    }

    // 10. Transition to Demo 2 cleanly
    if (t >= 12.1 && !this.completed) {
      this.completed = true;
    }

    this.updateRisingShells(ctx, dt);
    this.updateAndDrawParticles(ctx, dt, horizonY, timeSec);
    this.drawFlashes(ctx, dt);
  }

  private drawRocketHead(ctx: CanvasRenderingContext2D, x: number, y: number): void {
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    const glow = ctx.createRadialGradient(x, y, 1, x, y, 48);
    glow.addColorStop(0, 'rgba(255, 255, 255, 1)');
    glow.addColorStop(0.22, 'rgba(254, 240, 138, 0.9)');
    glow.addColorStop(0.55, 'rgba(251, 146, 60, 0.35)');
    glow.addColorStop(1, 'rgba(251, 146, 60, 0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(x, y, 48, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  private spawnCountdownParticles(digit: string): void {
    const pts = this.countdownTargets[digit] || [];
    for (const pt of pts) {
      const col = Math.random() > 0.25 ? '#fef08a' : '#fbbf24';
      this.particles.push({
        x: pt.x + (Math.random() - 0.5) * 16,
        y: pt.y + (Math.random() - 0.5) * 16,
        vx: (Math.random() - 0.5) * 14,
        vy: (Math.random() - 0.5) * 14,
        targetX: pt.x,
        targetY: pt.y,
        color: col,
        rgb: hexToRgb(col),
        size: this.width < 500 ? 1.55 : 2.0,
        alpha: 1,
        decay: 1.0,
        gravity: 6,
        drag: 0.9,
        trail: [],
        maxTrail: 2,
        twinklePhase: Math.random() * 6,
        twinkleSpeed: 10,
      });
    }
  }

  private spawnChrysanthemumBurst(cx: number, cy: number): void {
    const minDim = Math.min(this.width, this.height);
    const maxSpeed = minDim * 0.48;
    const count = this.width < 500 ? 240 : 340;
    const colors = ['#fffbeb', '#fef9c3', '#fef08a', '#fde047', '#fed7aa'];

    for (let i = 0; i < count; i++) {
      const angle = (i / count) * Math.PI * 2 + (Math.random() - 0.5) * 0.045;
      // Layered shells so rays fill the sphere naturally rather than a single thin circle
      const layer = 0.55 + Math.random() * 0.55;
      const speed = maxSpeed * layer;
      const col = colors[i % colors.length];
      this.particles.push({
        x: cx,
        y: cy,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        color: col,
        rgb: hexToRgb(col),
        size: 1.3 + Math.random() * 1.4,
        alpha: 1,
        decay: 0.34 + Math.random() * 0.2,
        gravity: 54,
        drag: 0.958,
        trail: [],
        maxTrail: 12,
        twinklePhase: Math.random() * 6,
        twinkleSpeed: 6,
        hotCore: true,
      });
    }
  }

  private spawnInnerColorRing(cx: number, cy: number): void {
    const minDim = Math.min(this.width, this.height);
    const ringRadius = minDim * 0.135;
    const satelliteColors = [
      ['#f43f5e', '#fda4af'],
      ['#22c55e', '#86efac'],
      ['#38bdf8', '#bae6fd'],
      ['#ec4899', '#fbcfe8'],
      ['#eab308', '#fef08a'],
      ['#a855f7', '#e9d5ff'],
      ['#fb923c', '#fed7aa'],
    ];

    for (let s = 0; s < satelliteColors.length; s++) {
      const baseAngle = (s / satelliteColors.length) * Math.PI * 2 - 0.3;
      const sx = cx + Math.cos(baseAngle) * ringRadius;
      const sy = cy + Math.sin(baseAngle) * ringRadius;
      const [c1, c2] = satelliteColors[s];
      this.spawnDensePeony(sx, sy, c1, c2, 0.58);
    }
  }

  private spawnSatelliteShell(cx: number, cy: number, scale: number, baseColor: string): void {
    const count = Math.round((this.width < 500 ? 52 : 76) * scale);
    const maxSpeed = Math.min(this.width, this.height) * 0.16 * scale;
    this.flashes.push({
      x: cx,
      y: cy,
      radius: 26 * scale,
      rgb: '255, 250, 220',
      alpha: 0.85,
      decay: 4.5,
    });

    for (let i = 0; i < count; i++) {
      const ang = (i / count) * Math.PI * 2 + (Math.random() - 0.5) * 0.08;
      const speed = maxSpeed * (0.42 + Math.random() * 0.65);
      const col = i % 3 === 0 ? '#ffffff' : baseColor;
      this.particles.push({
        x: cx,
        y: cy,
        vx: Math.cos(ang) * speed,
        vy: Math.sin(ang) * speed,
        color: col,
        rgb: hexToRgb(col),
        size: 1.05 + Math.random() * 1.1,
        alpha: 1,
        decay: 0.56 + Math.random() * 0.28,
        gravity: 44,
        drag: 0.955,
        trail: [],
        maxTrail: 8,
        twinklePhase: Math.random() * 6,
        twinkleSpeed: 9,
        hotCore: true,
      });
    }
  }

  private spawnDensePeony(
    cx: number,
    cy: number,
    c1: string,
    c2: string,
    scale: number
  ): void {
    const count = Math.round((this.width < 500 ? 78 : 110) * scale);
    const maxSpeed = Math.min(this.width, this.height) * 0.22 * scale;
    this.flashes.push({
      x: cx,
      y: cy,
      radius: 28 * scale,
      rgb: hexToRgb(c2),
      alpha: 0.72,
      decay: 4.0,
    });

    for (let i = 0; i < count; i++) {
      const ang = (i / count) * Math.PI * 2 + (Math.random() - 0.5) * 0.06;
      const layer = i % 3 === 0 ? 0.55 : i % 3 === 1 ? 0.82 : 1.0;
      const speed = maxSpeed * layer * (0.85 + Math.random() * 0.28);
      const col = i % 2 === 0 ? c1 : c2;
      this.particles.push({
        x: cx,
        y: cy,
        vx: Math.cos(ang) * speed,
        vy: Math.sin(ang) * speed,
        color: col,
        rgb: hexToRgb(col),
        size: 1.1 + Math.random() * 1.0,
        alpha: 1,
        decay: 0.52 + Math.random() * 0.25,
        gravity: 42,
        drag: 0.954,
        trail: [],
        maxTrail: 8,
        twinklePhase: Math.random() * 6,
        twinkleSpeed: 8,
        hotCore: i % 4 === 0,
      });
    }
  }

  private spawnYearGlitter(): void {
    const goldPalette = ['#fffbeb', '#fef08a', '#fde047', '#fbbf24', '#f59e0b'];
    for (let i = 0; i < this.yearTargets.length; i++) {
      const pt = this.yearTargets[i];
      const col = goldPalette[i % goldPalette.length];
      this.particles.push({
        x: this.centerX + (Math.random() - 0.5) * this.width * 0.55,
        y: this.centerY + (Math.random() - 0.5) * this.height * 0.34,
        vx: 0,
        vy: 0,
        targetX: pt.x,
        targetY: pt.y,
        color: col,
        rgb: hexToRgb(col),
        size: this.width < 500 ? 1.25 + Math.random() * 0.7 : 1.55 + Math.random() * 0.9,
        alpha: 1,
        decay: 0.06,
        gravity: 0,
        drag: 0.85,
        trail: [],
        maxTrail: 3,
        isText: true,
        twinklePhase: Math.random() * Math.PI * 2,
        twinkleSpeed: 8 + Math.random() * 6,
      });
    }
  }

  private spawnWishGlitter(): void {
    const champagnePalette = ['#ffffff', '#fefce8', '#fef9c3', '#f3f4f6'];
    for (let i = 0; i < this.wishTargets.length; i++) {
      const pt = this.wishTargets[i];
      const col = champagnePalette[i % champagnePalette.length];
      this.particles.push({
        x: this.centerX + (Math.random() - 0.5) * this.width * 0.5,
        y: this.centerY - this.height * 0.08 + (Math.random() - 0.5) * this.height * 0.2,
        vx: 0,
        vy: 0,
        targetX: pt.x,
        targetY: pt.y,
        color: col,
        rgb: hexToRgb(col),
        size: this.width < 500 ? 1.15 + Math.random() * 0.55 : 1.45 + Math.random() * 0.7,
        alpha: 1,
        decay: 0.06,
        gravity: 0,
        drag: 0.85,
        trail: [],
        maxTrail: 3,
        isText: true,
        twinklePhase: Math.random() * Math.PI * 2,
        twinkleSpeed: 9 + Math.random() * 6,
      });
    }
  }

  private updateRisingShells(ctx: CanvasRenderingContext2D, dt: number): void {
    const clampedDt = Math.min(dt, 0.04);
    for (let i = this.risingShells.length - 1; i >= 0; i--) {
      const s = this.risingShells[i];
      s.x += s.vx * clampedDt;
      s.y += s.vy * clampedDt;
      s.vy += 120 * clampedDt;

      // Glowing rising flare
      this.drawRocketHead(ctx, s.x, s.y);
      this.particles.push({
        x: s.x,
        y: s.y + 4,
        vx: (Math.random() - 0.5) * 18,
        vy: 35 + Math.random() * 45,
        color: s.c2,
        rgb: s.c2Rgb,
        size: 1.3,
        alpha: 0.85,
        decay: 1.8,
        gravity: 40,
        drag: 0.94,
        trail: [],
        maxTrail: 4,
        twinklePhase: 0,
        twinkleSpeed: 6,
      });

      if (s.y <= s.targetY || s.vy >= 0) {
        this.spawnDensePeony(s.x, s.y, s.c1, s.c2, 0.78);
        soundEngine.playFireworkBoom(0.6);
        this.risingShells.splice(i, 1);
      }
    }
  }

  private drawFlashes(ctx: CanvasRenderingContext2D, dt: number): void {
    const clampedDt = Math.min(dt, 0.04);
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    for (let i = this.flashes.length - 1; i >= 0; i--) {
      const f = this.flashes[i];
      f.alpha -= f.decay * clampedDt;
      if (f.alpha <= 0.01) {
        this.flashes.splice(i, 1);
        continue;
      }
      const g = ctx.createRadialGradient(f.x, f.y, 0, f.x, f.y, f.radius);
      g.addColorStop(0, `rgba(255, 255, 255, ${f.alpha.toFixed(2)})`);
      g.addColorStop(0.35, `rgba(${f.rgb}, ${(f.alpha * 0.6).toFixed(2)})`);
      g.addColorStop(1, `rgba(${f.rgb}, 0)`);
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(f.x, f.y, f.radius, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  private updateAndDrawParticles(
    ctx: CanvasRenderingContext2D,
    dt: number,
    horizonY: number,
    timeSec: number
  ): void {
    const clampedDt = Math.min(dt, 0.04);

    ctx.save();
    ctx.globalCompositeOperation = 'lighter';

    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];

      p.trail.push({ x: p.x, y: p.y });
      if (p.trail.length > p.maxTrail) {
        p.trail.shift();
      }

      if (p.targetX !== undefined && p.targetY !== undefined) {
        const dx = p.targetX - p.x;
        const dy = p.targetY - p.y;
        p.vx = p.vx * 0.72 + dx * 6.8 * clampedDt * 8;
        p.vy = p.vy * 0.72 + dy * 6.8 * clampedDt * 8;
        p.x += p.vx * clampedDt;
        p.y += p.vy * clampedDt;
        if (!p.isText) {
          p.alpha -= p.decay * clampedDt;
        }
      } else {
        const dragPow = Math.pow(p.drag, clampedDt * 60);
        p.vx *= dragPow;
        p.vy *= dragPow;
        p.vy += p.gravity * clampedDt;
        p.x += p.vx * clampedDt;
        p.y += p.vy * clampedDt;
        p.alpha -= p.decay * clampedDt;
      }

      if (p.alpha <= 0.02 || p.y > this.height + 24) {
        this.particles.splice(i, 1);
        continue;
      }

      const twinkle = p.isText
        ? 0.55 + 0.45 * Math.sin(timeSec * p.twinkleSpeed + p.twinklePhase)
        : 0.85 + 0.15 * Math.sin(timeSec * p.twinkleSpeed + p.twinklePhase);
      const drawAlpha = Math.max(0, Math.min(1, p.alpha * twinkle));

      // Draw tapered glowing trail
      const trailLen = p.trail.length;
      if (trailLen > 1) {
        for (let tIdx = 0; tIdx < trailLen; tIdx++) {
          const ptA = p.trail[tIdx];
          const ptB = tIdx + 1 < trailLen ? p.trail[tIdx + 1] : { x: p.x, y: p.y };
          const segRatio = (tIdx + 1) / trailLen;
          ctx.strokeStyle = `rgba(${p.rgb}, ${(drawAlpha * segRatio * 0.65).toFixed(3)})`;
          ctx.lineWidth = Math.max(0.5, p.size * (0.4 + 0.75 * segRatio));
          ctx.beginPath();
          ctx.moveTo(ptA.x, ptA.y);
          ctx.lineTo(ptB.x, ptB.y);
          ctx.stroke();
        }
      }

      // Draw bright spark head (white-hot center for natural luminescence)
      ctx.fillStyle = `rgba(${p.rgb}, ${drawAlpha.toFixed(3)})`;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
      ctx.fill();

      if (p.hotCore && drawAlpha > 0.35) {
        ctx.fillStyle = `rgba(255, 255, 255, ${(drawAlpha * 0.72).toFixed(3)})`;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size * 0.52, 0, Math.PI * 2);
        ctx.fill();
      }

      // Shimmering water reflection flecks below horizon
      if (p.y < horizonY && drawAlpha > 0.25 && i % 2 === 0) {
        const distAbove = horizonY - p.y;
        const reflY = horizonY + distAbove * 0.34;
        if (reflY < this.height - 2) {
          const waveX = Math.sin(timeSec * 4 + reflY * 0.15) * 3;
          ctx.fillStyle = `rgba(${p.rgb}, ${(drawAlpha * 0.22).toFixed(3)})`;
          ctx.fillRect(p.x + waveX - 1.5, reflY, 3.2, 1.8);
        }
      }
    }

    ctx.restore();
  }
}
