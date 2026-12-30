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
  size: number;
  alpha: number;
  decay: number;
  gravity: number;
  drag: number;
  trail: Array<{ x: number; y: number }>;
  isText?: boolean;
  twinklePhase: number;
}

interface CountdownDigit {
  label: string;
  points: Array<{ x: number; y: number }>;
}

export class Demo1Engine {
  private particles: Particle[] = [];
  private textTargets: Array<{ x: number; y: number; isYear: boolean }> = [];
  private countdownTargets: Record<string, Array<{ x: number; y: number }>> = {};
  private elapsed = 0;
  private width = 0;
  private height = 0;

  private lastCountdownShown = '';
  private rocketLaunched = false;
  private mainExploded = false;
  private satellitesExploded = false;
  private textFormed = false;
  private sideBurstsFired = false;
  private secondSideBurstsFired = false;
  private rainStarted = false;
  private completed = false;

  private rocketX = 0;
  private rocketY = 0;
  private centerX = 0;
  private centerY = 0;

  public reset(width: number, height: number): void {
    this.width = width;
    this.height = height;
    this.particles = [];
    this.elapsed = 0;
    this.lastCountdownShown = '';
    this.rocketLaunched = false;
    this.mainExploded = false;
    this.satellitesExploded = false;
    this.textFormed = false;
    this.sideBurstsFired = false;
    this.secondSideBurstsFired = false;
    this.rainStarted = false;
    this.completed = false;

    const anchor = getCrackerAnchor(width, height);
    this.rocketX = anchor.cx;
    this.rocketY = anchor.baseY;
    this.centerX = width * 0.5;
    this.centerY = height * 0.34;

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

  private prepareCountdownTargets(): void {
    const digits: CountdownDigit[] = ['3', '2', '1'].map((label) => {
      const off = document.createElement('canvas');
      const box = Math.round(Math.min(this.width, this.height) * 0.24);
      off.width = Math.max(120, box);
      off.height = Math.max(120, box);
      const octx = off.getContext('2d');
      const points: Array<{ x: number; y: number }> = [];
      if (!octx) return { label, points };

      octx.fillStyle = '#ffffff';
      octx.font = `700 ${Math.round(off.height * 0.72)}px "Cinzel", Georgia, serif`;
      octx.textAlign = 'center';
      octx.textBaseline = 'middle';
      octx.fillText(label, off.width / 2, off.height / 2);

      const img = octx.getImageData(0, 0, off.width, off.height).data;
      const step = Math.max(3, Math.round(off.width / 38));
      const baseX = this.width > 640 ? this.width * 0.74 : this.width * 0.76;
      const baseY = this.height * 0.19;

      for (let y = 0; y < off.height; y += step) {
        for (let x = 0; x < off.width; x += step) {
          if (img[(y * off.width + x) * 4 + 3] > 110) {
            points.push({
              x: baseX + (x - off.width / 2),
              y: baseY + (y - off.height / 2),
            });
          }
        }
      }
      return { label, points };
    });

    this.countdownTargets = {};
    for (const d of digits) {
      this.countdownTargets[d.label] = d.points;
    }
  }

  private prepareTextTargets(): void {
    const off = document.createElement('canvas');
    const targetW = Math.min(this.width * 0.9, 780);
    const targetH = Math.min(this.height * 0.44, 340);
    off.width = Math.max(300, Math.round(targetW));
    off.height = Math.max(180, Math.round(targetH));
    const octx = off.getContext('2d');
    this.textTargets = [];
    if (!octx) return;

    octx.fillStyle = '#ffffff';
    octx.textAlign = 'center';
    octx.textBaseline = 'middle';

    // Line 1: "Happy New Year" in glowing script like Demo 1
    const scriptSize = Math.max(34, Math.min(76, Math.round(off.width * 0.125)));
    octx.font = `400 ${scriptSize}px "Great Vibes", "Alex Brush", cursive`;
    octx.fillText('Happy New Year', off.width / 2, off.height * 0.3);

    const scriptImg = octx.getImageData(0, 0, off.width, off.height).data;
    const step1 = this.width < 500 ? 3 : 4;
    const topOffset = this.height * 0.33;
    const leftOffset = this.width * 0.5;

    for (let y = 0; y < off.height * 0.52; y += step1) {
      for (let x = 0; x < off.width; x += step1) {
        if (scriptImg[(y * off.width + x) * 4 + 3] > 100) {
          this.textTargets.push({
            x: leftOffset + (x - off.width / 2),
            y: topOffset + (y - off.height / 2),
            isYear: false,
          });
        }
      }
    }

    // Line 2: "2027" bold serif gold like Demo 1
    octx.clearRect(0, 0, off.width, off.height);
    const yearSize = Math.max(66, Math.min(156, Math.round(off.width * 0.25)));
    octx.font = `700 ${yearSize}px "Cinzel", Georgia, serif`;
    octx.fillText('2027', off.width / 2, off.height * 0.7);

    const yearImg = octx.getImageData(0, 0, off.width, off.height).data;
    const step2 = this.width < 500 ? 3 : 4;
    for (let y = Math.floor(off.height * 0.42); y < off.height; y += step2) {
      for (let x = 0; x < off.width; x += step2) {
        if (yearImg[(y * off.width + x) * 4 + 3] > 100) {
          this.textTargets.push({
            x: leftOffset + (x - off.width / 2),
            y: topOffset + (y - off.height / 2),
            isYear: true,
          });
        }
      }
    }
  }

  public isDone(): boolean {
    return this.completed;
  }

  public getSkyGlow(): { r: number; g: number; b: number; alpha: number } {
    if (this.elapsed > 3.2 && this.elapsed < 6.0) {
      const fade = 1 - Math.abs(this.elapsed - 4.2) / 1.8;
      return { r: 255, g: 190, b: 90, alpha: Math.max(0, fade * 0.24) };
    }
    if (this.elapsed >= 6.0 && this.elapsed < 9.5) {
      return { r: 245, g: 185, b: 80, alpha: 0.14 };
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

    // 1. Fuse burning on cracker (0.0s -> 1.1s)
    if (t < 1.15) {
      if (t < 0.05) {
        soundEngine.playFuseSizzle(1.1);
      }
      drawStandbyCracker(ctx, this.width, this.height, timeSec, t / 1.1);
    }

    // 2. Countdown 3 -> 2 -> 1 in sky (0.8s -> 3.2s)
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

    // 3. Rocket launches upward (1.15s -> 3.35s)
    if (t >= 1.15 && t < 3.35) {
      if (!this.rocketLaunched) {
        this.rocketLaunched = true;
        soundEngine.playRocketLaunch(1.8);
      }
      const progress = Math.min(1, (t - 1.15) / 2.15);
      const eased = 1 - Math.pow(1 - progress, 2.2);
      const anchor = getCrackerAnchor(this.width, this.height);
      this.rocketX = anchor.cx + Math.sin(progress * Math.PI * 3) * 3;
      this.rocketY = anchor.baseY + (this.centerY - anchor.baseY) * eased;

      // Rocket glow & golden exhaust trail
      this.drawRocketHead(ctx, this.rocketX, this.rocketY);
      for (let i = 0; i < 4; i++) {
        this.particles.push({
          x: this.rocketX + (Math.random() - 0.5) * 5,
          y: this.rocketY + 6,
          vx: (Math.random() - 0.5) * 24,
          vy: 45 + Math.random() * 65,
          color: Math.random() > 0.35 ? '#fde047' : '#fb923c',
          size: 1.8 + Math.random() * 1.8,
          alpha: 0.95,
          decay: 1.2 + Math.random() * 0.7,
          gravity: 50,
          drag: 0.96,
          trail: [],
          twinklePhase: Math.random() * 6,
        });
      }
    }

    // 4. Main Chrysanthemum Burst at CENTER (3.35s)
    if (t >= 3.35 && !this.mainExploded) {
      this.mainExploded = true;
      soundEngine.playFireworkBoom(1.15);
      this.spawnChrysanthemumBurst(this.centerX, this.centerY);
    }

    // 5. Inner multi-color satellite blooms (4.15s) - exact Demo 1 look!
    if (t >= 4.15 && !this.satellitesExploded) {
      this.satellitesExploded = true;
      soundEngine.playFireworkBoom(0.85);
      this.spawnSatelliteRings(this.centerX, this.centerY);
    }

    // 6. Glitter particles form "Happy New Year 2027" (5.6s)
    if (t >= 5.6 && !this.textFormed) {
      this.textFormed = true;
      soundEngine.playMagicChime();
      this.spawnTextFormation();
    }

    // 7. Side celebration bursts while "Happy New Year 2027" is visible (6.6s & 7.25s)
    if (t >= 6.6 && !this.sideBurstsFired) {
      this.sideBurstsFired = true;
      soundEngine.playFireworkBoom(0.75);
      this.spawnColorBurst(this.width * 0.22, this.height * 0.22, '#f43f5e', '#38bdf8');
      this.spawnColorBurst(this.width * 0.78, this.height * 0.22, '#38bdf8', '#f472b6');
    }
    if (t >= 7.25 && !this.secondSideBurstsFired) {
      this.secondSideBurstsFired = true;
      this.spawnColorBurst(this.width * 0.28, this.height * 0.52, '#a855f7', '#fbbf24');
      this.spawnColorBurst(this.width * 0.72, this.height * 0.52, '#f97316', '#fde047');
    }

    // 8. Golden spark rain fall down into water (8.8s)
    if (t >= 8.8 && !this.rainStarted) {
      this.rainStarted = true;
      for (const p of this.particles) {
        if (p.isText) {
          p.targetX = undefined;
          p.targetY = undefined;
          p.vx = (Math.random() - 0.5) * 18;
          p.vy = 20 + Math.random() * 55;
          p.gravity = 190 + Math.random() * 90;
          p.drag = 0.992;
          p.decay = 0.36 + Math.random() * 0.22;
        }
      }
    }

    // 9. Mark Demo 1 complete at 11.4s
    if (t >= 11.4 && !this.completed) {
      this.completed = true;
    }

    // Update & render all particles + water reflections
    this.updateParticles(ctx, dt, horizonY, timeSec);
  }

  private drawRocketHead(ctx: CanvasRenderingContext2D, x: number, y: number): void {
    const glow = ctx.createRadialGradient(x, y, 1, x, y, 32);
    glow.addColorStop(0, '#ffffff');
    glow.addColorStop(0.25, '#fef08a');
    glow.addColorStop(0.6, 'rgba(251, 146, 60, 0.55)');
    glow.addColorStop(1, 'rgba(251, 146, 60, 0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(x, y, 32, 0, Math.PI * 2);
    ctx.fill();
  }

  private spawnCountdownParticles(digit: string): void {
    const pts = this.countdownTargets[digit] || [];
    for (const pt of pts) {
      this.particles.push({
        x: pt.x + (Math.random() - 0.5) * 20,
        y: pt.y + (Math.random() - 0.5) * 20,
        vx: (Math.random() - 0.5) * 20,
        vy: (Math.random() - 0.5) * 20,
        targetX: pt.x,
        targetY: pt.y,
        color: Math.random() > 0.3 ? '#fde047' : '#f59e0b',
        size: this.width < 500 ? 1.8 : 2.3,
        alpha: 1,
        decay: 1.05,
        gravity: 8,
        drag: 0.9,
        trail: [],
        twinklePhase: Math.random() * 6,
      });
    }
  }

  private spawnChrysanthemumBurst(cx: number, cy: number): void {
    const maxSpeed = Math.min(this.width, this.height) * 0.42;
    const count = this.width < 500 ? 190 : 280;
    const colors = ['#fffbeb', '#fde047', '#fbbf24', '#f59e0b', '#fb7185'];

    for (let i = 0; i < count; i++) {
      const angle = (i / count) * Math.PI * 2 + (Math.random() - 0.5) * 0.08;
      const speed = maxSpeed * (0.45 + Math.random() * 0.65);
      this.particles.push({
        x: cx,
        y: cy,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        color: colors[i % colors.length],
        size: 1.6 + Math.random() * 1.8,
        alpha: 1,
        decay: 0.42 + Math.random() * 0.25,
        gravity: 58,
        drag: 0.962,
        trail: [],
        twinklePhase: Math.random() * 6,
      });
    }
  }

  private spawnSatelliteRings(cx: number, cy: number): void {
    const ringRadius = Math.min(this.width, this.height) * 0.14;
    const satelliteColors = ['#f43f5e', '#22c55e', '#38bdf8', '#eab308', '#a855f7', '#fb7185'];

    for (let s = 0; s < 6; s++) {
      const baseAngle = (s / 6) * Math.PI * 2;
      const sx = cx + Math.cos(baseAngle) * ringRadius;
      const sy = cy + Math.sin(baseAngle) * ringRadius;
      const col = satelliteColors[s];
      const count = this.width < 500 ? 45 : 65;

      for (let i = 0; i < count; i++) {
        const ang = (i / count) * Math.PI * 2 + Math.random() * 0.2;
        const speed = Math.min(this.width, this.height) * (0.12 + Math.random() * 0.14);
        this.particles.push({
          x: sx,
          y: sy,
          vx: Math.cos(ang) * speed,
          vy: Math.sin(ang) * speed,
          color: col,
          size: 1.6 + Math.random() * 1.4,
          alpha: 1,
          decay: 0.55 + Math.random() * 0.25,
          gravity: 48,
          drag: 0.955,
          trail: [],
          twinklePhase: Math.random() * 6,
        });
      }
    }
  }

  private spawnColorBurst(cx: number, cy: number, c1: string, c2: string): void {
    const count = this.width < 500 ? 60 : 85;
    const maxSpeed = Math.min(this.width, this.height) * 0.22;
    for (let i = 0; i < count; i++) {
      const ang = (i / count) * Math.PI * 2 + Math.random() * 0.15;
      const speed = maxSpeed * (0.35 + Math.random() * 0.7);
      this.particles.push({
        x: cx,
        y: cy,
        vx: Math.cos(ang) * speed,
        vy: Math.sin(ang) * speed,
        color: i % 2 === 0 ? c1 : c2,
        size: 1.6 + Math.random() * 1.4,
        alpha: 1,
        decay: 0.52 + Math.random() * 0.25,
        gravity: 50,
        drag: 0.955,
        trail: [],
        twinklePhase: Math.random() * 6,
      });
    }
  }

  private spawnTextFormation(): void {
    const goldPalette = ['#fef08a', '#fde047', '#fbbf24', '#f59e0b', '#fffbeb'];
    for (let i = 0; i < this.textTargets.length; i++) {
      const pt = this.textTargets[i];
      const spreadX = this.centerX + (Math.random() - 0.5) * this.width * 0.48;
      const spreadY = this.centerY + (Math.random() - 0.5) * this.height * 0.3;
      this.particles.push({
        x: spreadX,
        y: spreadY,
        vx: 0,
        vy: 0,
        targetX: pt.x,
        targetY: pt.y,
        color: goldPalette[i % goldPalette.length],
        size: pt.isYear
          ? this.width < 500
            ? 1.75
            : 2.35
          : this.width < 500
          ? 1.45
          : 1.9,
        alpha: 1,
        decay: 0.08,
        gravity: 0,
        drag: 0.86,
        trail: [],
        isText: true,
        twinklePhase: Math.random() * Math.PI * 2,
      });
    }
  }

  private updateParticles(
    ctx: CanvasRenderingContext2D,
    dt: number,
    horizonY: number,
    timeSec: number
  ): void {
    const clampedDt = Math.min(dt, 0.04);

    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];

      p.trail.push({ x: p.x, y: p.y });
      if (p.trail.length > (this.rainStarted && p.isText ? 7 : 4)) {
        p.trail.shift();
      }

      if (p.targetX !== undefined && p.targetY !== undefined) {
        const dx = p.targetX - p.x;
        const dy = p.targetY - p.y;
        p.vx = p.vx * 0.72 + dx * 6.5 * clampedDt * 8;
        p.vy = p.vy * 0.72 + dy * 6.5 * clampedDt * 8;
        p.x += p.vx * clampedDt;
        p.y += p.vy * clampedDt;
        if (!p.isText) {
          p.alpha -= p.decay * clampedDt;
        }
      } else {
        p.vx *= Math.pow(p.drag, clampedDt * 60);
        p.vy *= Math.pow(p.drag, clampedDt * 60);
        p.vy += p.gravity * clampedDt;
        p.x += p.vx * clampedDt;
        p.y += p.vy * clampedDt;
        p.alpha -= p.decay * clampedDt;
      }

      if (p.alpha <= 0.02 || p.y > this.height + 20) {
        this.particles.splice(i, 1);
        continue;
      }

      const twinkle = p.isText
        ? 0.68 + 0.32 * Math.sin(timeSec * 8 + p.twinklePhase)
        : 1;
      const drawAlpha = Math.max(0, Math.min(1, p.alpha * twinkle));

      // Draw streak trail
      if (p.trail.length > 1) {
        ctx.strokeStyle = p.color;
        ctx.globalAlpha = drawAlpha * 0.55;
        ctx.lineWidth = p.size * 0.85;
        ctx.beginPath();
        ctx.moveTo(p.trail[0].x, p.trail[0].y);
        for (let tIdx = 1; tIdx < p.trail.length; tIdx++) {
          ctx.lineTo(p.trail[tIdx].x, p.trail[tIdx].y);
        }
        ctx.lineTo(p.x, p.y);
        ctx.stroke();
      }

      // Draw glowing spark core
      ctx.globalAlpha = drawAlpha;
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
      ctx.fill();

      // Mirror falling golden rain sparks in the water reflection
      if (p.y < horizonY && p.y > horizonY - this.height * 0.48 && drawAlpha > 0.25) {
        const reflY = horizonY + (horizonY - p.y) * 0.32;
        if (reflY < this.height) {
          ctx.globalAlpha = drawAlpha * 0.16;
          ctx.fillRect(p.x - 1, reflY, 2.2, 4);
        }
      }
    }

    ctx.globalAlpha = 1;
  }
}
