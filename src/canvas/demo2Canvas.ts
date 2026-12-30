import type { AppStage } from '../types/wish';
import { soundEngine } from '../utils/soundEngine';

interface SwirlParticle {
  x: number;
  y: number;
  angle: number;
  radius: number;
  yOffset: number;
  speed: number;
  color: string;
  size: number;
  alpha: number;
  life: number;
  maxLife: number;
}

interface VortexRibbon {
  angle: number;
  radiusX: number;
  yRatio: number; // -0.5 (top) to +0.5 (bottom)
  speed: number;
  arcLen: number;
  color: string;
  lineWidth: number;
  alpha: number;
}

interface BgFireworkSpark {
  x: number;
  y: number;
  vx: number;
  vy: number;
  color: string;
  alpha: number;
  size: number;
  decay: number;
}

interface SkyLantern {
  x: number;
  y: number;
  w: number;
  h: number;
  vy: number;
  swayPhase: number;
  swayAmp: number;
  tilt: number;
  isHero: boolean;
  tint: 'pink' | 'amber';
  alpha: number;
}

export class Demo2CanvasEngine {
  private width = 0;
  private height = 0;
  private swirls: SwirlParticle[] = [];
  private vortexRibbons: VortexRibbon[] = [];
  private sparks: BgFireworkSpark[] = [];
  private lanterns: SkyLantern[] = [];

  private loadedPhoto: HTMLImageElement | null = null;
  private featheredPhotoCanvas: HTMLCanvasElement | null = null;
  private loadedPhotoUrl = '';
  private messagePreviewText = '';

  private stageTimer = 0;
  private lastStage: AppStage | null = null;
  private fireworkCooldown = 0;
  private lanternsSpawned = false;

  public setPhotoUrl(url: string): void {
    if (!url || url === this.loadedPhotoUrl) return;
    this.loadedPhotoUrl = url;
    const img = new Image();
    if (!url.startsWith('data:')) {
      img.crossOrigin = 'anonymous';
    }
    img.onload = () => {
      this.loadedPhoto = img;
      this.featheredPhotoCanvas = this.buildFeatheredPhotoCanvas(img);
    };
    img.src = url;
  }

  public setMessagePreview(text: string): void {
    this.messagePreviewText = text.trim();
  }

  /**
   * Pre-renders the user's photo onto an offscreen square canvas with a smooth
   * radial vignette alpha mask: 100% full opacity in the center, gradually fading
   * to 0% opacity at the outer edges so it sits cleanly inside every sky lantern
   * without ever overflowing or showing hard borders.
   */
  private buildFeatheredPhotoCanvas(img: HTMLImageElement): HTMLCanvasElement {
    const size = 320;
    const off = document.createElement('canvas');
    off.width = size;
    off.height = size;
    const octx = off.getContext('2d');
    if (!octx) return off;

    // 1. Center-crop (object-cover) onto square canvas
    const scale = Math.max(size / img.width, size / img.height);
    const dw = img.width * scale;
    const dh = img.height * scale;
    const dx = (size - dw) / 2;
    const dy = (size - dh) / 2;
    octx.drawImage(img, dx, dy, dw, dh);

    // 2. Apply soft radial alpha mask: full opacity middle -> transparent outer edge
    octx.globalCompositeOperation = 'destination-in';
    const cx = size * 0.5;
    const cy = size * 0.48;
    const maskGrad = octx.createRadialGradient(cx, cy, size * 0.14, cx, cy, size * 0.49);
    maskGrad.addColorStop(0, 'rgba(0, 0, 0, 1)');
    maskGrad.addColorStop(0.45, 'rgba(0, 0, 0, 0.96)');
    maskGrad.addColorStop(0.72, 'rgba(0, 0, 0, 0.48)');
    maskGrad.addColorStop(0.92, 'rgba(0, 0, 0, 0.08)');
    maskGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
    octx.fillStyle = maskGrad;
    octx.fillRect(0, 0, size, size);

    octx.globalCompositeOperation = 'source-over';
    return off;
  }

  public reset(width: number, height: number): void {
    this.width = width;
    this.height = height;
    this.swirls = [];
    this.vortexRibbons = [];
    this.sparks = [];
    this.lanterns = [];
    this.stageTimer = 0;
    this.lastStage = null;
    this.fireworkCooldown = 0.4;
    this.lanternsSpawned = false;
  }

  public resize(width: number, height: number): void {
    this.width = width;
    this.height = height;
  }

  private getHeroDimensions() {
    const minDim = Math.min(this.width, this.height);
    const heroW = Math.max(140, Math.min(206, minDim * 0.38));
    const heroH = heroW * 1.28;
    const heroX = this.width * 0.5;
    const heroY = this.height * 0.47;
    return { heroX, heroY, heroW, heroH };
  }

  public updateAndDraw(
    ctx: CanvasRenderingContext2D,
    stage: AppStage,
    dt: number,
    timeSec: number
  ): void {
    const clampedDt = Math.min(dt, 0.04);

    if (stage !== this.lastStage) {
      this.lastStage = stage;
      this.stageTimer = 0;

      if (stage === 'demo2-envelope') {
        this.spawnEnvelopeIntroSwirls();
        soundEngine.playMagicChime();
      } else if (stage === 'demo2-morph') {
        this.lanterns = [];
        this.lanternsSpawned = false;
        this.spawnMorphVortexRibbons();
        soundEngine.playMagicChime();
      } else if (stage === 'demo2-lanterns') {
        if (!this.lanternsSpawned) {
          this.lanternsSpawned = true;
          this.spawnSkyLanternField();
        }
      }
    }

    this.stageTimer += clampedDt;

    // Background gentle celebration fireworks during Demo 2
    if (
      stage === 'demo2-envelope' ||
      stage === 'demo2-lanterns' ||
      stage === 'share' ||
      stage === 'receiver-done'
    ) {
      this.fireworkCooldown -= clampedDt;
      if (this.fireworkCooldown <= 0) {
        this.fireworkCooldown = stage === 'demo2-envelope' ? 1.35 : 1.55;
        const fx = this.width * (0.12 + Math.random() * 0.76);
        const fy = this.height * (0.14 + Math.random() * 0.32);
        this.spawnBgFirework(fx, fy);
      }
    }

    this.updateBgFireworks(ctx, clampedDt);
    this.updateSwirls(ctx, clampedDt);

    if (stage === 'demo2-morph') {
      this.updateAndDrawMorphVortex(ctx, clampedDt, timeSec);
    }

    if (
      stage === 'demo2-lanterns' ||
      stage === 'share' ||
      stage === 'receiver-done'
    ) {
      // Fade out lingering top vortex strands smoothly during early demo2-lanterns
      if (this.vortexRibbons.length > 0 && this.stageTimer < 1.2) {
        this.updateAndDrawMorphVortex(ctx, clampedDt, timeSec, Math.max(0, 1 - this.stageTimer / 1.1));
      } else if (this.stageTimer >= 1.2) {
        this.vortexRibbons = [];
      }
      this.updateAndDrawLanterns(ctx, clampedDt, timeSec, stage);
    }
  }

  private spawnEnvelopeIntroSwirls(): void {
    const cx = this.width * 0.5;
    const cy = this.height * 0.45;
    const palette = ['#ec4899', '#f472b6', '#f43f5e', '#fb7185', '#fbcfe8'];
    const count = this.width < 500 ? 110 : 160;

    for (let i = 0; i < count; i++) {
      const ang = Math.random() * Math.PI * 2;
      const rad = Math.min(this.width, this.height) * (0.28 + Math.random() * 0.45);
      this.swirls.push({
        x: cx + Math.cos(ang) * rad,
        y: cy + Math.sin(ang) * rad,
        angle: ang,
        radius: rad,
        yOffset: 0,
        speed: 1.8 + Math.random() * 2.2,
        color: palette[i % palette.length],
        size: 1.3 + Math.random() * 1.8,
        alpha: 0.9,
        life: 0,
        maxLife: 1.6 + Math.random() * 0.9,
      });
    }
  }

  /**
   * Builds horizontal swirling ribbon threads: pink/magenta at the top and
   * warm amber/gold near the glowing bottom lantern base (matching Demo 2's
   * exact `words.turnInto(lantern)` animation).
   */
  private spawnMorphVortexRibbons(): void {
    const { heroW } = this.getHeroDimensions();
    const count = this.width < 500 ? 58 : 78;
    this.vortexRibbons = [];

    for (let i = 0; i < count; i++) {
      const yRatio = -0.52 + (i / (count - 1)) * 1.04;
      const isBottomGold = yRatio > 0.08;
      const color = isBottomGold
        ? i % 2 === 0
          ? '#fde047'
          : '#fb923c'
        : i % 2 === 0
        ? '#f472b6'
        : '#ec4899';

      this.vortexRibbons.push({
        angle: Math.random() * Math.PI * 2,
        radiusX: heroW * (0.42 + Math.random() * 0.65),
        yRatio,
        speed: (3.8 + Math.random() * 3.4) * (i % 2 === 0 ? 1 : -1),
        arcLen: 0.7 + Math.random() * 1.3,
        color,
        lineWidth: 1.1 + Math.random() * 1.6,
        alpha: 0.65 + Math.random() * 0.35,
      });
    }
  }

  private updateAndDrawMorphVortex(
    ctx: CanvasRenderingContext2D,
    dt: number,
    timeSec: number,
    overrideFade = 1
  ): void {
    const { heroX, heroY, heroW, heroH } = this.getHeroDimensions();
    const progress = overrideFade < 1 ? 1 : Math.min(1, this.stageTimer / 1.85);

    // 1. Emerging Hero Lantern fades in behind/inside the spinning vortex ribbons
    const lanternAlpha = overrideFade < 1 ? 0 : Math.max(0, (progress - 0.28) / 0.72);
    if (lanternAlpha > 0.02) {
      this.drawSingleLantern(
        ctx,
        heroX,
        heroY,
        {
          x: heroX,
          y: heroY,
          w: heroW,
          h: heroH,
          vy: 0,
          swayPhase: 0,
          swayAmp: 0,
          tilt: 0,
          isHero: true,
          tint: 'pink',
          alpha: lanternAlpha,
        },
        timeSec
      );
    }

    // 2. Glowing golden-yellow bottom ring forming the lantern flame base
    if (overrideFade > 0.05) {
      const baseGlowAlpha = Math.min(1, progress * 1.35) * overrideFade;
      const baseY = heroY + heroH * 0.44;
      const baseRad = heroW * 0.36;
      const baseGlow = ctx.createRadialGradient(heroX, baseY, 2, heroX, baseY, baseRad * 1.8);
      baseGlow.addColorStop(0, `rgba(254, 240, 138, ${(0.95 * baseGlowAlpha).toFixed(2)})`);
      baseGlow.addColorStop(0.45, `rgba(251, 146, 60, ${(0.55 * baseGlowAlpha).toFixed(2)})`);
      baseGlow.addColorStop(1, 'rgba(251, 146, 60, 0)');
      ctx.fillStyle = baseGlow;
      ctx.beginPath();
      ctx.ellipse(heroX, baseY, baseRad * 1.7, baseRad * 0.65, 0, 0, Math.PI * 2);
      ctx.fill();
    }

    // 3. Swirling elliptical pink -> gold threads wrapping horizontally around lantern
    ctx.save();
    for (const r of this.vortexRibbons) {
      r.angle += r.speed * dt;
      // Tightening radius as threads weave into the lantern shape
      const tighten = 1 - progress * 0.36;
      const rx = r.radiusX * tighten;
      const ry = rx * 0.24;
      const cy = heroY + r.yRatio * heroH * (1.08 - progress * 0.08);

      ctx.strokeStyle = r.color;
      ctx.lineWidth = r.lineWidth;
      ctx.globalAlpha = r.alpha * overrideFade * (0.45 + 0.55 * Math.sin(progress * Math.PI * 0.85));
      ctx.beginPath();
      ctx.ellipse(heroX, cy, rx, ry, 0, r.angle, r.angle + r.arcLen);
      ctx.stroke();
    }
    ctx.restore();
  }

  private spawnBgFirework(x: number, y: number): void {
    const colors = [
      ['#fde047', '#fbbf24'],
      ['#f472b6', '#ec4899'],
      ['#fb7185', '#fef08a'],
    ][Math.floor(Math.random() * 3)];

    const count = this.width < 500 ? 34 : 52;
    const maxV = Math.min(this.width, this.height) * 0.14;
    for (let i = 0; i < count; i++) {
      const ang = (i / count) * Math.PI * 2 + Math.random() * 0.15;
      const spd = maxV * (0.35 + Math.random() * 0.65);
      this.sparks.push({
        x,
        y,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd,
        color: colors[i % 2],
        alpha: 0.88,
        size: 1.3 + Math.random() * 1.2,
        decay: 0.55 + Math.random() * 0.3,
      });
    }
  }

  private spawnSkyLanternField(): void {
    const { heroX, heroY, heroW, heroH } = this.getHeroDimensions();

    // Hero lantern carrying the user's photo in center
    this.lanterns.push({
      x: heroX,
      y: heroY,
      w: heroW,
      h: heroH,
      vy: 8,
      swayPhase: 0,
      swayAmp: 6,
      tilt: 0,
      isHero: true,
      tint: 'pink',
      alpha: 1,
    });

    // Surrounding floating sky lanterns — ALL carrying the radially feathered photo inside
    const bgCount = this.width < 500 ? 14 : 22;
    for (let i = 0; i < bgCount; i++) {
      const sizeScale = 0.28 + Math.random() * 0.34;
      const w = heroW * sizeScale;
      const h = w * 1.28;
      this.lanterns.push({
        x: this.width * (0.06 + Math.random() * 0.88),
        y: this.height * (0.25 + Math.random() * 0.8),
        w,
        h,
        vy: 16 + Math.random() * 20,
        swayPhase: Math.random() * Math.PI * 2,
        swayAmp: 4 + Math.random() * 7,
        tilt: (Math.random() - 0.5) * 0.08,
        isHero: false,
        tint: i % 3 === 0 ? 'amber' : 'pink',
        alpha: 0,
      });
    }
  }

  private updateBgFireworks(ctx: CanvasRenderingContext2D, dt: number): void {
    for (let i = this.sparks.length - 1; i >= 0; i--) {
      const s = this.sparks[i];
      s.vx *= 0.965;
      s.vy = s.vy * 0.965 + 32 * dt;
      s.x += s.vx * dt;
      s.y += s.vy * dt;
      s.alpha -= s.decay * dt;
      if (s.alpha <= 0.02) {
        this.sparks.splice(i, 1);
        continue;
      }
      ctx.globalAlpha = s.alpha;
      ctx.fillStyle = s.color;
      ctx.beginPath();
      ctx.arc(s.x, s.y, s.size, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  private updateSwirls(ctx: CanvasRenderingContext2D, dt: number): void {
    const cx = this.width * 0.5;
    const cy = this.height * 0.45;

    for (let i = this.swirls.length - 1; i >= 0; i--) {
      const p = this.swirls[i];
      p.life += dt;
      if (p.life >= p.maxLife) {
        this.swirls.splice(i, 1);
        continue;
      }
      const progress = p.life / p.maxLife;
      p.angle += p.speed * dt;
      const targetRad = p.radius * (1 - progress * 0.72);
      const nx = cx + Math.cos(p.angle) * targetRad;
      const ny = cy + Math.sin(p.angle) * targetRad * 0.7;

      ctx.globalAlpha = (1 - progress) * p.alpha;
      ctx.strokeStyle = p.color;
      ctx.lineWidth = p.size;
      ctx.beginPath();
      ctx.moveTo(p.x, p.y);
      ctx.lineTo(nx, ny);
      ctx.stroke();

      p.x = nx;
      p.y = ny;
    }
    ctx.globalAlpha = 1;
  }

  private updateAndDrawLanterns(
    ctx: CanvasRenderingContext2D,
    dt: number,
    timeSec: number,
    stage: AppStage
  ): void {
    if (this.lanterns.length === 0) return;

    const sorted = [...this.lanterns].sort((a, b) => Number(a.isHero) - Number(b.isHero));

    for (const l of sorted) {
      l.alpha = Math.min(1, l.alpha + dt * 0.95);
      l.y -= l.vy * dt;

      if (l.isHero) {
        const minHeroY = this.height * 0.44;
        if (l.y < minHeroY && (stage === 'demo2-lanterns' || stage === 'share' || stage === 'receiver-done')) {
          l.y = minHeroY + Math.sin(timeSec * 0.9) * 5;
          l.vy = 0;
        }
      } else if (l.y < -l.h) {
        l.y = this.height * 0.95 + Math.random() * 60;
        l.x = this.width * (0.06 + Math.random() * 0.88);
      }

      const drawX = l.x + Math.sin(timeSec * 1.1 + l.swayPhase) * l.swayAmp;
      this.drawSingleLantern(ctx, drawX, l.y, l, timeSec);
    }
  }

  private drawSingleLantern(
    ctx: CanvasRenderingContext2D,
    cx: number,
    cy: number,
    l: SkyLantern,
    timeSec: number
  ): void {
    const { w, h, isHero, tint, alpha, tilt } = l;

    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(tilt + Math.sin(timeSec * 0.9 + l.swayPhase) * 0.022);
    ctx.globalAlpha = alpha;

    const topW = w * 0.44;
    const midW = w * 0.54;
    const botW = w * 0.29;
    const topY = -h * 0.5;
    const midY = -h * 0.16;
    const botY = h * 0.5;

    // Outer ambient lantern halo
    const outerGlow = ctx.createRadialGradient(0, 0, w * 0.1, 0, 0, h * 0.92);
    if (tint === 'pink') {
      outerGlow.addColorStop(0, isHero ? 'rgba(244, 114, 182, 0.34)' : 'rgba(236, 72, 153, 0.26)');
      outerGlow.addColorStop(0.6, 'rgba(251, 146, 60, 0.10)');
      outerGlow.addColorStop(1, 'rgba(0,0,0,0)');
    } else {
      outerGlow.addColorStop(0, 'rgba(251, 191, 36, 0.30)');
      outerGlow.addColorStop(1, 'rgba(0,0,0,0)');
    }
    ctx.fillStyle = outerGlow;
    ctx.beginPath();
    ctx.arc(0, 0, h * 0.92, 0, Math.PI * 2);
    ctx.fill();

    // Lantern silhouette path (dome top + curved sides + flat glowing rim)
    const defineLanternPath = () => {
      ctx.beginPath();
      ctx.moveTo(-topW, topY + h * 0.13);
      ctx.quadraticCurveTo(0, topY - h * 0.07, topW, topY + h * 0.13);
      ctx.quadraticCurveTo(midW, midY, botW, botY);
      ctx.lineTo(-botW, botY);
      ctx.quadraticCurveTo(-midW, midY, -topW, topY + h * 0.13);
      ctx.closePath();
    };

    // Clip strictly inside the lantern silhouette
    ctx.save();
    defineLanternPath();
    ctx.clip();

    // Warm paper body gradient
    const bodyGrad = ctx.createLinearGradient(0, topY, 0, botY);
    if (tint === 'pink') {
      bodyGrad.addColorStop(0, 'rgba(112, 18, 56, 0.90)');
      bodyGrad.addColorStop(0.55, 'rgba(190, 24, 93, 0.78)');
      bodyGrad.addColorStop(0.84, 'rgba(251, 146, 60, 0.90)');
      bodyGrad.addColorStop(1, 'rgba(254, 240, 138, 0.98)');
    } else {
      bodyGrad.addColorStop(0, 'rgba(146, 64, 14, 0.86)');
      bodyGrad.addColorStop(0.58, 'rgba(245, 158, 11, 0.84)');
      bodyGrad.addColorStop(1, 'rgba(254, 243, 199, 0.96)');
    }
    ctx.fillStyle = bodyGrad;
    ctx.fillRect(-w, topY - 10, w * 2, h + 20);

    // Draw the radially feathered photo strictly INSIDE EVERY lantern!
    // Center of photo = 100% full opacity; outer edges = smoothly faded to 0%
    // and strictly smaller than the lantern body so it never overflows!
    const photoSource = this.featheredPhotoCanvas || this.loadedPhoto;
    if (photoSource) {
      const boxSize = Math.min(w * 0.76, h * 0.58);
      const photoCenterY = -h * 0.01;
      ctx.save();
      ctx.globalAlpha = alpha * (isHero ? 1 : 0.78);
      ctx.drawImage(
        photoSource,
        -boxSize * 0.5,
        photoCenterY - boxSize * 0.5,
        boxSize,
        boxSize
      );
      ctx.restore();

      // Subtle warm golden glow rising from the bottom candle over the lower edge
      const warmBottomRise = ctx.createLinearGradient(0, h * 0.12, 0, botY);
      warmBottomRise.addColorStop(0, 'rgba(251, 146, 60, 0)');
      warmBottomRise.addColorStop(0.65, 'rgba(251, 191, 36, 0.35)');
      warmBottomRise.addColorStop(1, 'rgba(254, 240, 138, 0.92)');
      ctx.fillStyle = warmBottomRise;
      ctx.fillRect(-w, h * 0.12, w * 2, h * 0.45);
    }

    // Wireframe mesh lines + subtle woven script lines on upper dome
    ctx.globalAlpha = alpha * (isHero ? 0.36 : 0.42);
    ctx.strokeStyle = tint === 'pink' ? '#fbcfe8' : '#fde68a';
    ctx.lineWidth = isHero ? 0.9 : 0.6;
    for (let r = -2; r <= 2; r++) {
      ctx.beginPath();
      ctx.moveTo(r * topW * 0.38, topY);
      ctx.quadraticCurveTo(r * midW * 0.42, midY, r * botW * 0.4, botY);
      ctx.stroke();
    }
    for (let row = 1; row <= 4; row++) {
      const ry = topY + (row / 5) * h;
      ctx.beginPath();
      ctx.moveTo(-w * 0.6, ry);
      ctx.lineTo(w * 0.6, ry);
      ctx.stroke();
    }

    if (isHero && this.messagePreviewText) {
      ctx.globalAlpha = alpha * 0.24;
      ctx.fillStyle = '#fbcfe8';
      ctx.font = `400 ${Math.max(7, Math.round(w * 0.055))}px "Great Vibes", cursive`;
      ctx.textAlign = 'center';
      ctx.fillText(this.messagePreviewText.slice(0, 32), 0, topY + h * 0.16);
      ctx.fillText(this.messagePreviewText.slice(32, 64), 0, topY + h * 0.23);
    }

    ctx.restore();

    // Glowing lantern outer rim
    ctx.globalAlpha = alpha;
    defineLanternPath();
    ctx.strokeStyle = tint === 'pink' ? 'rgba(249, 168, 212, 0.76)' : 'rgba(253, 230, 138, 0.78)';
    ctx.lineWidth = isHero ? 1.5 : 0.9;
    ctx.stroke();

    // Warm flame glow at bottom opening
    const flamePulse = 0.85 + 0.15 * Math.sin(timeSec * 8 + l.swayPhase);
    const flameGrad = ctx.createRadialGradient(0, botY - 2, 1, 0, botY - 2, w * 0.28 * flamePulse);
    flameGrad.addColorStop(0, '#ffffff');
    flameGrad.addColorStop(0.35, '#fef08a');
    flameGrad.addColorStop(1, 'rgba(251, 146, 60, 0)');
    ctx.fillStyle = flameGrad;
    ctx.beginPath();
    ctx.arc(0, botY - 2, w * 0.28 * flamePulse, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
  }
}
