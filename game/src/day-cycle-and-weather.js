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
      [5, 20, 26, 56, 0.58, 0.92],
      [6.8, 215, 138, 92, 0.20, 0.45],
      [9.5, 255, 245, 225, 0.0, 0.1],
      [15.8, 255, 242, 214, 0.02, 0.12],
      [18.2, 162, 86, 72, 0.28, 0.80],
      [19.2, 24, 30, 68, 0.54, 1.0],
      [21.2, 12, 20, 50, 0.68, 1.0],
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
   * lighthouse beam, village lamp posts, summit great lantern, embermoths).
   */
  drawLightingAndWeather(ctx, viewW, viewH, camX, camY, lights, timeSec) {
    const state = this.getLightingState();

    // Subtle warm golden-hour wash at dawn/dusk
    if (this.timeOfDay > 17.0 && this.timeOfDay < 19.8) {
      const duskPeak = 1 - Math.abs(this.timeOfDay - 18.4) / 1.4;
      if (duskPeak > 0) {
        const g = ctx.createLinearGradient(0, 0, 0, viewH);
        g.addColorStop(0, `rgba(255, 138, 66, ${(0.14 * duskPeak).toFixed(3)})`);
        g.addColorStop(0.55, `rgba(210, 96, 72, ${(0.07 * duskPeak).toFixed(3)})`);
        g.addColorStop(1, `rgba(38, 34, 72, ${(0.16 * duskPeak).toFixed(3)})`);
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
        grad.addColorStop(0.55, `rgba(0,0,0,${((l.intensity ?? 0.96) * 0.45).toFixed(3)})`);
        grad.addColorStop(1, 'rgba(0,0,0,0)');
        lctx.fillStyle = grad;
        lctx.beginPath();
        lctx.arc(sx, sy, r, 0, Math.PI * 2);
        lctx.fill();
      }
      ctx.drawImage(this.lightCanvas, 0, 0);
    }

    // Additive warm glow halos for lanterns, braziers, moths, and great shrine beacon
    if (state.lanternStrength > 0.14) {
      ctx.save();
      ctx.globalCompositeOperation = 'screen';
      for (const l of lights) {
        const sx = l.x - camX;
        const sy = l.y - camY;
        const r = l.radius * 0.78;
        if (sx + r < 0 || sx - r > viewW || sy + r < 0 || sy - r > viewH) continue;
        const col = l.color || '255, 196, 102';
        const a = (l.glowAlpha ?? 0.34) * state.lanternStrength;
        const grad = ctx.createRadialGradient(sx, sy, 2, sx, sy, r);
        grad.addColorStop(0, `rgba(${col}, ${Math.min(0.85, a).toFixed(3)})`);
        grad.addColorStop(0.45, `rgba(${col}, ${(a * 0.35).toFixed(3)})`);
        grad.addColorStop(1, `rgba(${col}, 0)`);
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(sx, sy, r, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }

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
  }
}
