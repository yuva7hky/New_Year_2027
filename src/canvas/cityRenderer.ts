export interface Building {
  xRatio: number;
  wRatio: number;
  hRatio: number;
  tone: string;
  windows: Array<{ rx: number; ry: number; color: string; flickerOffset: number }>;
}

export interface Star {
  xRatio: number;
  yRatio: number;
  radius: number;
  phase: number;
  speed: number;
}

export interface CitySceneData {
  stars: Star[];
  buildings: Building[];
}

export function createCitySceneData(): CitySceneData {
  const stars: Star[] = Array.from({ length: 105 }, () => ({
    xRatio: Math.random(),
    yRatio: Math.random() * 0.72,
    radius: Math.random() * 1.45 + 0.35,
    phase: Math.random() * Math.PI * 2,
    speed: 0.8 + Math.random() * 1.8,
  }));

  const buildings: Building[] = [];
  let cursor = 0;
  let idx = 0;
  while (cursor < 1.02) {
    const wRatio = 0.028 + ((idx * 17) % 7) * 0.0055;
    // Leave a distinct gap/tower zone around x=0.14
    const isClockZone = cursor > 0.11 && cursor < 0.19;
    const hRatio = isClockZone
      ? 0.06
      : 0.055 + (Math.sin(idx * 2.31) * 0.5 + 0.5) * 0.12;

    const windows: Building['windows'] = [];
    const cols = Math.max(2, Math.floor(wRatio * 140));
    const rows = Math.max(4, Math.floor(hRatio * 120));
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        if (Math.random() > 0.52) {
          const isWarm = Math.random() > 0.28;
          windows.push({
            rx: (c + 0.35) / cols,
            ry: (r + 0.35) / rows,
            color: isWarm ? 'rgba(255, 214, 130, 0.72)' : 'rgba(147, 210, 255, 0.65)',
            flickerOffset: Math.random() * 10,
          });
        }
      }
    }

    buildings.push({
      xRatio: cursor,
      wRatio: wRatio + 0.003,
      hRatio,
      tone: idx % 2 === 0 ? '#070e22' : '#09122b',
      windows,
    });

    cursor += wRatio;
    idx++;
  }

  return { stars, buildings };
}

export function drawNightSkyAndCity(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  timeSec: number,
  scene: CitySceneData,
  skyGlowColor?: { r: number; g: number; b: number; alpha: number },
  clockSecondsToMidnight = 3
): number {
  const horizonY = Math.round(height * 0.8);

  // Night sky gradient
  const skyGrad = ctx.createLinearGradient(0, 0, 0, horizonY);
  skyGrad.addColorStop(0, '#01030a');
  skyGrad.addColorStop(0.55, '#050b1d');
  skyGrad.addColorStop(1, '#0b1736');
  ctx.fillStyle = skyGrad;
  ctx.fillRect(0, 0, width, horizonY);

  // Subtle ambient firework glow in sky
  if (skyGlowColor && skyGlowColor.alpha > 0.01) {
    const rad = Math.max(width, height) * 0.55;
    const glow = ctx.createRadialGradient(
      width * 0.5,
      height * 0.36,
      10,
      width * 0.5,
      height * 0.36,
      rad
    );
    glow.addColorStop(
      0,
      `rgba(${skyGlowColor.r}, ${skyGlowColor.g}, ${skyGlowColor.b}, ${skyGlowColor.alpha})`
    );
    glow.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, width, horizonY);
  }

  // Stars
  for (const star of scene.stars) {
    const alpha = 0.25 + 0.65 * (0.5 + 0.5 * Math.sin(timeSec * star.speed + star.phase));
    ctx.fillStyle = `rgba(225, 236, 255, ${alpha.toFixed(2)})`;
    ctx.beginPath();
    ctx.arc(star.xRatio * width, star.yRatio * height, star.radius, 0, Math.PI * 2);
    ctx.fill();
  }

  // Distant horizon atmospheric haze
  const hazeGrad = ctx.createLinearGradient(0, horizonY - height * 0.12, 0, horizonY);
  hazeGrad.addColorStop(0, 'rgba(15, 28, 64, 0)');
  hazeGrad.addColorStop(1, 'rgba(30, 52, 105, 0.38)');
  ctx.fillStyle = hazeGrad;
  ctx.fillRect(0, horizonY - height * 0.12, width, height * 0.12);

  // City buildings
  for (const b of scene.buildings) {
    const bx = b.xRatio * width;
    const bw = b.wRatio * width;
    const bh = b.hRatio * height;
    const by = horizonY - bh;

    ctx.fillStyle = b.tone;
    ctx.fillRect(bx, by, bw, bh);

    // Lit windows
    const winW = Math.max(1.2, bw * 0.14);
    const winH = Math.max(1.5, bh * 0.045);
    for (const w of b.windows) {
      const shimmer = 0.72 + 0.28 * Math.sin(timeSec * 1.4 + w.flickerOffset);
      ctx.globalAlpha = shimmer;
      ctx.fillStyle = w.color;
      ctx.fillRect(bx + w.rx * bw, by + w.ry * bh, winW, winH);
    }
    ctx.globalAlpha = 1;
  }

  // Iconic Clock Tower on left (matching reference video with ticking hands!)
  drawClockTower(ctx, width, height, horizonY, timeSec, clockSecondsToMidnight);

  // Water base below horizon
  const waterGrad = ctx.createLinearGradient(0, horizonY, 0, height);
  waterGrad.addColorStop(0, '#09142e');
  waterGrad.addColorStop(0.35, '#050c1f');
  waterGrad.addColorStop(1, '#020510');
  ctx.fillStyle = waterGrad;
  ctx.fillRect(0, horizonY, width, height - horizonY);

  // Shimmering water reflections of city lights & clock tower
  drawWaterCityReflections(ctx, width, height, horizonY, timeSec, scene);

  // Subtle shoreline rim
  ctx.fillStyle = 'rgba(130, 170, 255, 0.22)';
  ctx.fillRect(0, horizonY, width, 1.5);

  return horizonY;
}

function drawClockTower(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  horizonY: number,
  timeSec: number,
  secondsToMidnight: number
): void {
  const towerX = width * 0.145;
  const towerW = Math.max(22, Math.min(44, width * 0.062));
  const towerH = height * 0.255;
  const towerTop = horizonY - towerH;
  const roofBottomY = towerTop + towerH * 0.22;
  const dialSectionH = towerW * 1.15;
  const clockY = roofBottomY + dialSectionH * 0.52;
  const clockR = towerW * 0.42;

  ctx.save();

  // Subtle dark tower body silhouette
  ctx.fillStyle = 'rgba(7, 12, 28, 0.92)';
  ctx.fillRect(towerX - towerW / 2, roofBottomY, towerW, horizonY - roofBottomY);

  // Spire tip orb (exact match to Clock_tower_correction.mp4)
  const spireTipY = towerTop - towerH * 0.06;
  ctx.strokeStyle = 'rgba(255, 206, 110, 0.72)';
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.moveTo(towerX, spireTipY);
  ctx.lineTo(towerX, towerTop);
  ctx.stroke();

  const orbGlow = ctx.createRadialGradient(towerX, spireTipY, 0.5, towerX, spireTipY, 6);
  orbGlow.addColorStop(0, '#fef08a');
  orbGlow.addColorStop(0.5, 'rgba(251, 191, 36, 0.5)');
  orbGlow.addColorStop(1, 'rgba(251, 191, 36, 0)');
  ctx.fillStyle = orbGlow;
  ctx.beginPath();
  ctx.arc(towerX, spireTipY, 6, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#fef9c3';
  ctx.beginPath();
  ctx.arc(towerX, spireTipY, 1.8, 0, Math.PI * 2);
  ctx.fill();

  // Triangular peaked wireframe roof
  ctx.beginPath();
  ctx.moveTo(towerX, towerTop);
  ctx.lineTo(towerX - towerW * 0.52, roofBottomY);
  ctx.lineTo(towerX + towerW * 0.52, roofBottomY);
  ctx.closePath();
  ctx.fillStyle = 'rgba(12, 18, 38, 0.9)';
  ctx.fill();
  ctx.strokeStyle = 'rgba(255, 206, 110, 0.78)';
  ctx.lineWidth = 1.2;
  ctx.stroke();

  // Wireframe tower outline & vertical ribs (matching reference clock tower)
  ctx.strokeStyle = 'rgba(255, 204, 108, 0.45)';
  ctx.lineWidth = 1.0;
  ctx.strokeRect(towerX - towerW / 2, roofBottomY, towerW, horizonY - roofBottomY);

  // Horizontal divider under the clock box
  const boxBottomY = roofBottomY + dialSectionH;
  ctx.beginPath();
  ctx.moveTo(towerX - towerW / 2, boxBottomY);
  ctx.lineTo(towerX + towerW / 2, boxBottomY);
  ctx.stroke();

  // Vertical architectural wireframe lines down the tower shaft
  const ribOffsets = [-0.28, -0.09, 0.09, 0.28];
  for (const off of ribOffsets) {
    ctx.strokeStyle = 'rgba(255, 204, 108, 0.32)';
    ctx.beginPath();
    ctx.moveTo(towerX + towerW * off, boxBottomY);
    ctx.lineTo(towerX + towerW * off, horizonY);
    ctx.stroke();
  }

  // Subtle ambient warm glow behind dial (brightens slightly at midnight!)
  const isMidnight = secondsToMidnight <= 0.05;
  const dialGlowAlpha = isMidnight ? 0.42 + 0.1 * Math.sin(timeSec * 3) : 0.2;
  const dialGlow = ctx.createRadialGradient(towerX, clockY, 1, towerX, clockY, clockR * 1.9);
  dialGlow.addColorStop(0, `rgba(255, 200, 105, ${dialGlowAlpha.toFixed(2)})`);
  dialGlow.addColorStop(1, 'rgba(255, 180, 70, 0)');
  ctx.fillStyle = dialGlow;
  ctx.beginPath();
  ctx.arc(towerX, clockY, clockR * 1.9, 0, Math.PI * 2);
  ctx.fill();

  // Dark clock dial background & crisp thin golden rim
  ctx.fillStyle = 'rgba(14, 16, 30, 0.92)';
  ctx.beginPath();
  ctx.arc(towerX, clockY, clockR, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255, 210, 120, 0.65)';
  ctx.lineWidth = 1.0;
  ctx.stroke();

  // 12 Clock hour markers around the dial (12, 3, 6, 9 prominent)
  for (let h = 0; h < 12; h++) {
    const ang = (h / 12) * Math.PI * 2 - Math.PI / 2;
    const isCardinal = h % 3 === 0;
    const markR = clockR * 0.82;
    const mx = towerX + Math.cos(ang) * markR;
    const my = clockY + Math.sin(ang) * markR;
    ctx.fillStyle = isCardinal ? 'rgba(254, 240, 138, 0.95)' : 'rgba(253, 224, 71, 0.55)';
    ctx.beginPath();
    ctx.arc(mx, my, isCardinal ? 1.35 : 0.8, 0, Math.PI * 2);
    ctx.fill();
  }

  // Clock Hands synced with countdown (3 -> 2 -> 1 -> 12:00 Midnight!)
  const clampedSec = Math.max(0, Math.min(3, secondsToMidnight));
  // Minute/second hand sweeps from -36 deg (left of 12) to 0 deg (12:00)
  // so the motion is clearly visible even on small mobile dials!
  const minuteAngle = -Math.PI / 2 - (clampedSec / 3) * (Math.PI / 5);
  const hourAngle = -Math.PI / 2 - (clampedSec / 3) * (Math.PI / 18);

  // Hour hand (glowing warm rose-gold)
  ctx.strokeStyle = '#fda4af';
  ctx.lineWidth = Math.max(1.8, clockR * 0.16);
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(towerX, clockY);
  ctx.lineTo(
    towerX + Math.cos(hourAngle) * clockR * 0.54,
    clockY + Math.sin(hourAngle) * clockR * 0.54
  );
  ctx.stroke();

  // Minute / countdown hand (bright coral-amber)
  ctx.strokeStyle = '#fb7185';
  ctx.lineWidth = Math.max(1.3, clockR * 0.12);
  ctx.beginPath();
  ctx.moveTo(towerX, clockY);
  ctx.lineTo(
    towerX + Math.cos(minuteAngle) * clockR * 0.78,
    clockY + Math.sin(minuteAngle) * clockR * 0.78
  );
  ctx.stroke();

  // Center pin
  ctx.fillStyle = '#fef08a';
  ctx.beginPath();
  ctx.arc(towerX, clockY, Math.max(1.3, clockR * 0.1), 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();
}

function drawWaterCityReflections(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  horizonY: number,
  timeSec: number,
  scene: CitySceneData
): void {
  const waterH = height - horizonY;
  const strips = 18;

  for (let i = 0; i < strips; i++) {
    const t = i / strips;
    const y = horizonY + t * waterH;
    const h = waterH / strips + 1;
    const wave = Math.sin(timeSec * 2.4 + i * 0.75) * (2 + t * 5);
    const alpha = (1 - t) * 0.22;

    // Clock tower golden reflection
    const towerX = width * 0.145 + wave;
    ctx.fillStyle = `rgba(255, 200, 95, ${(alpha * 1.4).toFixed(3)})`;
    ctx.fillRect(towerX - 8, y, 16, h * 0.6);

    // City window shimmer streaks
    for (let j = 0; j < scene.buildings.length; j += 2) {
      const b = scene.buildings[j];
      if (b.hRatio < 0.08) continue;
      const bx = b.xRatio * width + b.wRatio * width * 0.5 + wave * 0.8;
      ctx.fillStyle = j % 4 === 0
        ? `rgba(255, 205, 120, ${(alpha * 0.75).toFixed(3)})`
        : `rgba(120, 190, 255, ${(alpha * 0.6).toFixed(3)})`;
      ctx.fillRect(bx, y, Math.max(2, b.wRatio * width * 0.35), h * 0.5);
    }
  }
}

/**
 * Draws the unlit (or fizzing) festive rocket cracker sitting at bottom center
 * and returns the wick tip coordinates so the Liquid Glass hand indicator can align cleanly.
 */
export function getCrackerAnchor(width: number, height: number) {
  const horizonY = Math.round(height * 0.8);
  const scale = Math.max(0.82, Math.min(1.18, Math.min(width, height) / 720));
  const cx = width * 0.5;
  const baseY = Math.min(height - 34, horizonY + height * 0.115);
  const bodyH = 68 * scale;
  const bodyW = 24 * scale;
  const wickTipX = cx + bodyW * 1.05;
  const wickTipY = baseY - bodyH * 0.35;
  return { cx, baseY, bodyW, bodyH, wickTipX, wickTipY, scale };
}

export function drawStandbyCracker(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  timeSec: number,
  fuseProgress = -1 // -1 = unlit, 0..1 = burning down
): void {
  const { cx, baseY, bodyW, bodyH, scale } = getCrackerAnchor(width, height);

  ctx.save();

  // Launchpad glow on water/pier
  const padGlow = ctx.createRadialGradient(cx, baseY + 6, 2, cx, baseY + 6, 48 * scale);
  padGlow.addColorStop(0, 'rgba(251, 191, 36, 0.38)');
  padGlow.addColorStop(1, 'rgba(251, 191, 36, 0)');
  ctx.fillStyle = padGlow;
  ctx.beginPath();
  ctx.ellipse(cx, baseY + 6, 48 * scale, 12 * scale, 0, 0, Math.PI * 2);
  ctx.fill();

  // Wooden launch stick
  ctx.fillStyle = '#a16207';
  ctx.fillRect(cx - 2 * scale, baseY - 6 * scale, 4 * scale, 26 * scale);

  // Rocket body (crimson + gold diagonal bands)
  const topY = baseY - bodyH;
  const grad = ctx.createLinearGradient(cx - bodyW / 2, topY, cx + bodyW / 2, baseY);
  grad.addColorStop(0, '#f43f5e');
  grad.addColorStop(0.5, '#be123c');
  grad.addColorStop(1, '#881337');

  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.roundRect(cx - bodyW / 2, topY + bodyH * 0.28, bodyW, bodyH * 0.68, 4 * scale);
  ctx.fill();

  // Gold festive stripes on rocket body
  ctx.fillStyle = '#fbbf24';
  ctx.fillRect(cx - bodyW / 2, topY + bodyH * 0.44, bodyW, 5 * scale);
  ctx.fillRect(cx - bodyW / 2, topY + bodyH * 0.72, bodyW, 4 * scale);

  // Pointed golden nose cone
  ctx.beginPath();
  ctx.moveTo(cx, topY);
  ctx.lineTo(cx - bodyW * 0.7, topY + bodyH * 0.32);
  ctx.lineTo(cx + bodyW * 0.7, topY + bodyH * 0.32);
  ctx.closePath();
  const coneGrad = ctx.createLinearGradient(cx - bodyW * 0.7, topY, cx + bodyW * 0.7, topY + bodyH * 0.32);
  coneGrad.addColorStop(0, '#fde68a');
  coneGrad.addColorStop(0.5, '#f59e0b');
  coneGrad.addColorStop(1, '#b45309');
  ctx.fillStyle = coneGrad;
  ctx.fill();

  // Curved fuse/wick sticking out to the right
  const wickStartX = cx + bodyW * 0.3;
  const wickStartY = baseY - bodyH * 0.14;
  const wickCtrlX = cx + bodyW * 0.95;
  const wickCtrlY = baseY - bodyH * 0.12;
  const wickEndX = cx + bodyW * 1.05;
  const wickEndY = baseY - bodyH * 0.35;

  ctx.strokeStyle = '#e5e7eb';
  ctx.lineWidth = 2.4 * scale;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(wickStartX, wickStartY);
  ctx.quadraticCurveTo(wickCtrlX, wickCtrlY, wickEndX, wickEndY);
  ctx.stroke();

  if (fuseProgress < 0) {
    // Soft inviting pulse at wick tip
    const pulse = 0.55 + 0.45 * Math.sin(timeSec * 4.5);
    const tipGlow = ctx.createRadialGradient(wickEndX, wickEndY, 0, wickEndX, wickEndY, 13 * scale);
    tipGlow.addColorStop(0, `rgba(253, 224, 71, ${(0.9 * pulse).toFixed(2)})`);
    tipGlow.addColorStop(0.5, `rgba(249, 115, 22, ${(0.45 * pulse).toFixed(2)})`);
    tipGlow.addColorStop(1, 'rgba(249, 115, 22, 0)');
    ctx.fillStyle = tipGlow;
    ctx.beginPath();
    ctx.arc(wickEndX, wickEndY, 13 * scale, 0, Math.PI * 2);
    ctx.fill();
  } else {
    // Burning spark traveling along the quadratic curve from tip (0) to body (1)
    const t = 1 - Math.min(1, Math.max(0, fuseProgress));
    const sx = (1 - t) * (1 - t) * wickStartX + 2 * (1 - t) * t * wickCtrlX + t * t * wickEndX;
    const sy = (1 - t) * (1 - t) * wickStartY + 2 * (1 - t) * t * wickCtrlY + t * t * wickEndY;

    const sparkGlow = ctx.createRadialGradient(sx, sy, 0, sx, sy, 22 * scale);
    sparkGlow.addColorStop(0, '#ffffff');
    sparkGlow.addColorStop(0.3, '#fde047');
    sparkGlow.addColorStop(0.7, 'rgba(249, 115, 22, 0.7)');
    sparkGlow.addColorStop(1, 'rgba(249, 115, 22, 0)');
    ctx.fillStyle = sparkGlow;
    ctx.beginPath();
    ctx.arc(sx, sy, 22 * scale, 0, Math.PI * 2);
    ctx.fill();

    // Mini fuse sparks
    for (let i = 0; i < 6; i++) {
      const ang = Math.random() * Math.PI * 2;
      const dist = Math.random() * 16 * scale;
      ctx.fillStyle = i % 2 === 0 ? '#fef08a' : '#fb923c';
      ctx.beginPath();
      ctx.arc(sx + Math.cos(ang) * dist, sy + Math.sin(ang) * dist, 1.8 * scale, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  ctx.restore();
}
