// Day/night cycle (dawn, day, dusk, night), dynamic lantern glow compositing,
// drifting cloud shadows, and atmospheric wind wisps.

import { WORLD_W, WORLD_H, createRng } from './world-layout.js';

export class DayCycleAndWeather {
  constructor(seed = 77) {
    // timeOfDay in [0, 24): 6=dawn, 12=day, 18.7=dusk, 22=night
    this.timeOfDay = 10.5;
    this.speed = 0.22; // in-game hours per real minute (~4.5 min full day)
    this.frozen = false;

    const rng = createRng(seed);
    this.clouds = Array.from({ length: 18 }, () => ({
      x: rng() * WORLD_W,
      y: rng() * WORLD_H,
      rx: 190 + rng() * 240,
      ry: 95 + rng() * 120,
      speed: 14 + rng() * 14,
      alpha: 0.08 + rng() * 0.08,
    }));

    this.wisps = Array.from({ length: 42 }, () => ({
      x: rng() * 1280,
      y: rng() * 720,
      vx: 16 + rng() * 26,
      vy: -4 + rng() * 8,
      len: 18 + rng() * 34,
      alpha: 0.08 + rng() * 0.14,
      phase: rng() * Math.PI * 2,
    }));

    // Ambient pollen motes (day) & glowing fireflies (dawn/dusk/night)
    this.ambientParticles = Array.from({ length: 64 }, () => ({
      x: rng() * 1400,
      y: rng() * 800,
      vx: 5 + rng() * 12,
      vy: -3 + rng() * 6,
      size: 1.6 + rng() * 2.2,
      phase: rng() * Math.PI * 2,
      pulseSpeed: 1.6 + rng() * 2.4,
      warmth: rng(),
    }));

    this.lightCanvas = null;
    this.lightCtx = null;
  }

  setTime(hours, freeze = false) {
    this.timeOfDay = ((hours % 24) + 24) % 24;
    this.frozen = freeze;
  }

  update(dt) {
    if (!this.frozen) {
      this.timeOfDay = (this.timeOfDay + (this.speed * dt) / 60) % 24;
    }
    for (const c of this.clouds) {
      c.x += c.speed * dt;
      c.y += c.speed * 0.18 * dt;
      if (c.x - c.rx > WORLD_W) c.x = -c.rx;
      if (c.y - c.ry > WORLD_H) c.y = -c.ry;
    }
    for (const w of this.wisps) {
      w.x = (w.x + w.vx * dt + 1400) % 1400;
      w.y = (w.y + w.vy * dt + 800) % 800;
      w.phase += dt * 1.4;
    }
  }

  getPhaseName() {
    const h = this.timeOfDay;
    if (h >= 5 && h < 8) return 'Dawn';
    if (h >= 8 && h < 17) return 'Day';
    if (h >= 17 && h < 20.5) return 'Dusk';
    return 'Night';
  }

  formatClock() {
    const h = Math.floor(this.timeOfDay);
    const m = Math.floor((this.timeOfDay - h) * 60);
    return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
  }

  /** Returns darkness [0..0.72] and ambient RGB tint for current hour. */
  getLightingState() {
    const h = this.timeOfDay;
    // Keyframes: hour -> [r, g, b, darkness, lanternStrength]
    const keys = [
      [0, 12, 20, 48, 0.68, 1.0],
      [5, 22, 26, 56, 0.56, 0.92],
      [6.8, 224, 142, 86, 0.18, 0.45],
      [9.5, 255, 245, 225, 0.0, 0.1],
      [15.8, 255, 240, 210, 0.02, 0.14],
      [18.2, 186, 98, 66, 0.24, 0.84],
      [19.1, 46, 36, 72, 0.48, 1.0],
      [20.2, 18, 24, 58, 0.62, 1.0],
      [21.4, 12, 20, 50, 0.68, 1.0],
      [24, 12, 20, 48, 0.68, 1.0],
    ];
    let k0 = keys[0];
    let k1 = keys[keys.length - 1];
    for (let i = 0; i < keys.length - 1; i++) {
      if (h >= keys[i][0] && h <= keys[i + 1][0]) {
        k0 = keys[i];
        k1 = keys[i + 1];
        break;
      }
    }
    const span = Math.max(0.001, k1[0] - k0[0]);
    const t = (h - k0[0]) / span;
    const lerp = (a, b) => a + (b - a) * t;
    return {
      r: Math.round(lerp(k0[1], k1[1])),
      g: Math.round(lerp(k0[2], k1[2])),
      b: Math.round(lerp(k0[3], k1[3])),
      darkness: lerp(k0[4], k1[4]),
      lanternStrength: lerp(k0[5], k1[5]),
    };
  }

  /** Draw drifting soft cloud shadows in world coordinates before lighting. */
  drawCloudShadows(ctx, camX, camY, viewW, viewH) {
    const light = this.getLightingState();
    const fade = Math.max(0.2, 1 - light.darkness * 1.1);
    ctx.save();
    for (const c of this.clouds) {
      if (c.x + c.rx < camX - 80 || c.x - c.rx > camX + viewW + 80) continue;
      if (c.y + c.ry < camY - 80 || c.y - c.ry > camY + viewH + 80) continue;
      const sx = c.x - camX;
      const sy = c.y - camY;
      const grad = ctx.createRadialGradient(sx, sy, c.ry * 0.2, sx, sy, c.rx);
      grad.addColorStop(0, `rgba(22, 34, 46, ${(c.alpha * fade).toFixed(3)})`);
      grad.addColorStop(1, 'rgba(22, 34, 46, 0)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.ellipse(sx, sy, c.rx, c.ry, -0.18, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  /**
   * Apply twilight/night darkness with carved warm light sources (lantern, braziers,
   * campfires, lighthouse beam, lamp posts, summit great lantern, embermoths),
   * warmer dusk grading, time-of-day ambient particles (pollen / fireflies), and subtle vignette.
   */
  drawLightingAndWeather(ctx, viewW, viewH, camX, camY, lights, timeSec) {
    const state = this.getLightingState();

    // Rich warm golden-hour & dusk twilight grading wash
    if (this.timeOfDay > 16.8 && this.timeOfDay < 20.1) {
      const duskPeak = 1 - Math.abs(this.timeOfDay - 18.55) / 1.75;
      if (duskPeak > 0) {
        const g = ctx.createLinearGradient(0, 0, viewW * 0.25, viewH);
        g.addColorStop(0, `rgba(255, 148, 68, ${(0.22 * duskPeak).toFixed(3)})`);
        g.addColorStop(0.5, `rgba(226, 114, 68, ${(0.11 * duskPeak).toFixed(3)})`);
        g.addColorStop(1, `rgba(48, 36, 78, ${(0.18 * duskPeak).toFixed(3)})`);
        ctx.fillStyle = g;
        ctx.fillRect(0, 0, viewW, viewH);
      }
    } else if (this.timeOfDay > 5.4 && this.timeOfDay < 8.2) {
      const dawnPeak = 1 - Math.abs(this.timeOfDay - 6.8) / 1.4;
      if (dawnPeak > 0) {
        const g = ctx.createLinearGradient(0, 0, 0, viewH);
        g.addColorStop(0, `rgba(255, 176, 108, ${(0.16 * dawnPeak).toFixed(3)})`);
        g.addColorStop(1, `rgba(92, 74, 116, ${(0.08 * dawnPeak).toFixed(3)})`);
        ctx.fillStyle = g;
        ctx.fillRect(0, 0, viewW, viewH);
      }
    }

    if (state.darkness > 0.02) {
      if (!this.lightCanvas || this.lightCanvas.width !== viewW || this.lightCanvas.height !== viewH) {
        this.lightCanvas = document.createElement('canvas');
        this.lightCanvas.width = viewW;
        this.lightCanvas.height = viewH;
        this.lightCtx = this.lightCanvas.getContext('2d');
      }
      const lctx = this.lightCtx;
      lctx.globalCompositeOperation = 'source-over';
      lctx.clearRect(0, 0, viewW, viewH);
      lctx.fillStyle = `rgba(${state.r}, ${state.g}, ${state.b}, ${state.darkness.toFixed(3)})`;
      lctx.fillRect(0, 0, viewW, viewH);

      // Carve light pools out of darkness
      lctx.globalCompositeOperation = 'destination-out';
      for (const l of lights) {
        const sx = l.x - camX;
        const sy = l.y - camY;
        const r = l.radius * (l.flicker ? 1 + Math.sin(timeSec * 6.5 + l.x) * 0.04 : 1);
        if (sx + r < 0 || sx - r > viewW || sy + r < 0 || sy - r > viewH) continue;
        const grad = lctx.createRadialGradient(sx, sy, r * 0.08, sx, sy, r);
        grad.addColorStop(0, `rgba(0,0,0,${Math.min(1, l.intensity ?? 0.96)})`);
        grad.addColorStop(0.55, `rgba(0,0,0,${((l.intensity ?? 0.96) * 0.48).toFixed(3)})`);
        grad.addColorStop(1, 'rgba(0,0,0,0)');
        lctx.fillStyle = grad;
        lctx.beginPath();
        lctx.arc(sx, sy, r, 0, Math.PI * 2);
        lctx.fill();
      }
      ctx.drawImage(this.lightCanvas, 0, 0);
    }

    // Additive warm glow halos for lanterns, campfires, braziers, moths & shrine beacon
    if (state.lanternStrength > 0.14) {
      ctx.save();
      ctx.globalCompositeOperation = 'screen';
      for (const l of lights) {
        const sx = l.x - camX;
        const sy = l.y - camY;
        const r = l.radius * 0.84;
        if (sx + r < 0 || sx - r > viewW || sy + r < 0 || sy - r > viewH) continue;
        const col = l.color || '255, 198, 102';
        const a = (l.glowAlpha ?? 0.38) * state.lanternStrength;
        const grad = ctx.createRadialGradient(sx, sy, 2, sx, sy, r);
        grad.addColorStop(0, `rgba(${col}, ${Math.min(0.88, a).toFixed(3)})`);
        grad.addColorStop(0.42, `rgba(${col}, ${(a * 0.40).toFixed(3)})`);
        grad.addColorStop(1, `rgba(${col}, 0)`);
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(sx, sy, r, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }

    // Ambient particles by time of day: sunlit pollen/petals by day, glowing fireflies at dusk/night
    ctx.save();
    const isFireflyTime = state.lanternStrength >= 0.45;
    for (const p of this.ambientParticles) {
      const spanW = viewW + 120;
      const spanH = viewH + 100;
      const rawX = p.x + timeSec * p.vx - camX * 0.45 + Math.sin(timeSec * 0.9 + p.phase) * 14;
      const rawY = p.y + timeSec * p.vy - camY * 0.45 + Math.cos(timeSec * 1.1 + p.phase) * 12;
      const sx = (((rawX % spanW) + spanW) % spanW) - 60;
      const sy = (((rawY % spanH) + spanH) % spanH) - 50;
      const pulse = 0.5 + 0.5 * Math.sin(timeSec * p.pulseSpeed + p.phase);

      if (isFireflyTime) {
        if (pulse < 0.18) continue;
        const glowR = p.size * (3.2 + pulse * 2.8);
        const col = p.warmth < 0.72 ? '255, 224, 112' : '192, 248, 168';
        const alpha = (0.35 + pulse * 0.55) * Math.min(1, state.lanternStrength);
        const fg = ctx.createRadialGradient(sx, sy, 0.5, sx, sy, glowR);
        fg.addColorStop(0, `rgba(${col}, ${alpha.toFixed(3)})`);
        fg.addColorStop(0.45, `rgba(${col}, ${(alpha * 0.35).toFixed(3)})`);
        fg.addColorStop(1, `rgba(${col}, 0)`);
        ctx.fillStyle = fg;
        ctx.beginPath();
        ctx.arc(sx, sy, glowR, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = `rgba(255, 252, 220, ${(alpha * 0.95).toFixed(3)})`;
        ctx.beginPath();
        ctx.arc(sx, sy, p.size * 0.65, 0, Math.PI * 2);
        ctx.fill();
      } else {
        // Sunlit drifting meadow pollen & occasional blossom petal
        const alpha = 0.24 + pulse * 0.34;
        if (p.warmth > 0.84) {
          ctx.fillStyle = `rgba(255, 224, 232, ${alpha.toFixed(3)})`;
          ctx.beginPath();
          ctx.ellipse(sx, sy, p.size * 1.15, p.size * 0.6, timeSec + p.phase, 0, Math.PI * 2);
          ctx.fill();
        } else {
          ctx.fillStyle = `rgba(255, 246, 198, ${alpha.toFixed(3)})`;
          ctx.beginPath();
          ctx.arc(sx, sy, p.size * 0.78, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    }
    ctx.restore();

    // Gentle atmospheric wind wisps / mist streaks
    ctx.save();
    for (const w of this.wisps) {
      const sx = (w.x - camX * 0.25) % (viewW + 120);
      const sy = (w.y - camY * 0.25) % (viewH + 80);
      const px = sx < -60 ? sx + viewW + 120 : sx;
      const py = sy < -40 ? sy + viewH + 80 : sy;
      ctx.strokeStyle = `rgba(255, 248, 228, ${(w.alpha * (0.65 + 0.35 * Math.sin(w.phase))).toFixed(3)})`;
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(px, py);
      ctx.quadraticCurveTo(px + w.len * 0.5, py + Math.sin(w.phase) * 4, px + w.len, py + 1.5);
      ctx.stroke();
    }
    ctx.restore();

    // Subtle cinematic edge vignette (keeps center crisp while framing the valley)
    ctx.save();
    const vigR = Math.hypot(viewW * 0.5, viewH * 0.5);
    const vig = ctx.createRadialGradient(viewW * 0.5, viewH * 0.5, vigR * 0.52, viewW * 0.5, viewH * 0.5, vigR * 1.05);
    const edgeAlpha = 0.20 + state.darkness * 0.16;
    vig.addColorStop(0, 'rgba(14, 16, 26, 0)');
    vig.addColorStop(0.76, `rgba(16, 18, 28, ${(edgeAlpha * 0.35).toFixed(3)})`);
    vig.addColorStop(1, `rgba(12, 14, 24, ${edgeAlpha.toFixed(3)})`);
    ctx.fillStyle = vig;
    ctx.fillRect(0, 0, viewW, viewH);
    ctx.restore();
  }
}
