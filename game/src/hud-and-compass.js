// In-world HUD & Compass renderer: top-left Quest Tracker with distance readout,
// top-centre Compass Strip with landmark & objective ticks, top-right Stamina/Shards/Clock,
// bottom-left Controls Hint, contextual [E] prompts, toasts, dialogue, and ground route guide.

import { LANDMARKS } from './world-layout.js';

export class HudAndCompass {
  constructor() {
    this.toasts = [];
    this.dialogue = null; // { speaker, text, timer }
  }

  pushToast(title, subtitle, accent = '#f6c858') {
    this.toasts.push({ title, subtitle, accent, timer: 4.2, maxTimer: 4.2 });
    if (this.toasts.length > 2) this.toasts.shift();
  }

  showDialogue(speaker, text) {
    this.dialogue = { speaker, text, timer: 4.5 };
  }

  update(dt) {
    for (let i = this.toasts.length - 1; i >= 0; i--) {
      this.toasts[i].timer -= dt;
      if (this.toasts[i].timer <= 0) this.toasts.splice(i, 1);
    }
    if (this.dialogue) {
      this.dialogue.timer -= dt;
      if (this.dialogue.timer <= 0) this.dialogue = null;
    }
  }

  /** Draw subtle glowing golden road guide dots + waypoint pin in world space. */
  drawWorldGuides(ctx, player, quests, camX, camY, timeSec) {
    ctx.save();
    ctx.translate(-camX, -camY);

    // Glowing golden trail stepping stones along active quest route
    const route = quests.getObjectiveRoute(player.x, player.y);
    if (route.length >= 2) {
      ctx.strokeStyle = 'rgba(255, 224, 118, 0.56)';
      ctx.lineWidth = 4.5;
      ctx.setLineDash([12, 16]);
      ctx.lineDashOffset = -timeSec * 32;
      ctx.beginPath();
      route.forEach((p, i) => (i === 0 ? ctx.moveTo(p.x, p.y) : ctx.lineTo(p.x, p.y)));
      ctx.stroke();
      ctx.setLineDash([]);

      // Objective world beacon ring
      const last = route[route.length - 1];
      const pulse = 18 + Math.sin(timeSec * 4) * 5;
      ctx.strokeStyle = 'rgba(255, 224, 118, 0.78)';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(last.x, last.y, pulse, 0, Math.PI * 2);
      ctx.stroke();
    }

    // Custom player waypoint pin
    if (player.waypoint) {
      const wx = player.waypoint.x;
      const wy = player.waypoint.y;
      const bob = Math.sin(timeSec * 4) * 3;
      ctx.strokeStyle = 'rgba(94, 232, 255, 0.72)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(wx, wy, 14 + Math.sin(timeSec * 3) * 3, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = '#5ee8ff';
      ctx.beginPath();
      ctx.moveTo(wx, wy - 2 + bob);
      ctx.lineTo(wx - 7, wy - 18 + bob);
      ctx.lineTo(wx + 7, wy - 18 + bob);
      ctx.closePath();
      ctx.fill();
    }

    ctx.restore();
  }

  /** Draw the complete gameplay HUD across 1280x720 canvas with crisp margins. */
  drawHud(ctx, viewW, viewH, player, quests, dayCycle, audioMuted, actionPrompt, timeSec) {
    ctx.save();

    // 1. Top-Left Quest Tracker Card
    const obj = quests.getObjectiveInfo();
    const qx = 18;
    const qy = 16;
    const qw = 336;
    const qh = 92;

    ctx.fillStyle = 'rgba(18, 24, 30, 0.80)';
    ctx.beginPath();
    ctx.roundRect(qx, qy, qw, qh, 11);
    ctx.fill();
    ctx.strokeStyle = 'rgba(218, 174, 86, 0.72)';
    ctx.lineWidth = 1.6;
    ctx.stroke();

    // Gold emblem bar
    ctx.fillStyle = '#e7b952';
    ctx.fillRect(qx + 10, qy + 12, 4, qh - 24);

    // Header row: quest title + progress pill
    ctx.fillStyle = '#ffd97d';
    ctx.font = '700 14.5px Georgia, serif';
    ctx.textAlign = 'left';
    ctx.fillText(obj.title, qx + 22, qy + 27);

    // Progress pill on right
    ctx.fillStyle = 'rgba(235, 192, 92, 0.22)';
    ctx.beginPath();
    ctx.roundRect(qx + qw - 76, qy + 12, 64, 20, 6);
    ctx.fill();
    ctx.fillStyle = '#ffe5a3';
    ctx.font = '700 11px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(obj.progress, qx + qw - 44, qy + 25.5);

    // Objective description
    ctx.fillStyle = '#f2ede0';
    ctx.font = '500 12.2px system-ui, sans-serif';
    ctx.textAlign = 'left';
    this._drawWrapped(ctx, obj.detail, qx + 22, qy + 47, qw - 34, 16, 2);

    // Distance & journal hint footer
    let distStr = 'Free Roam';
    if (obj.target) {
      const meters = Math.round(Math.hypot(obj.target.x - player.x, obj.target.y - player.y) * 0.42);
      distStr = `${meters}m away`;
    }
    ctx.fillStyle = '#c5d1d8';
    ctx.font = '600 11px system-ui, sans-serif';
    ctx.fillText(`✦ ${distStr}   ·   [J] Journal`, qx + 22, qy + qh - 10);

    // 2. Top-Centre Compass Strip
    this._drawCompassStrip(ctx, viewW / 2, 18, 344, 34, player, quests, obj);

    // 3. Top-Right Status Pill (Stamina, Shards, Clock, Audio)
    const rx = viewW - 284;
    const ry = 16;
    const rw = 266;
    const rh = 72;

    ctx.fillStyle = 'rgba(18, 24, 30, 0.80)';
    ctx.beginPath();
    ctx.roundRect(rx, ry, rw, rh, 11);
    ctx.fill();
    ctx.strokeStyle = 'rgba(218, 174, 86, 0.65)';
    ctx.lineWidth = 1.5;
    ctx.stroke();

    // Row 1: Mount/Foot icon + Stamina bar
    ctx.fillStyle = '#efe2c2';
    ctx.font = '600 11.5px system-ui, sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText(player.mounted ? 'Briar (Gallop)' : 'Stamina', rx + 13, ry + 23);

    const barX = rx + 104;
    const barY = ry + 13;
    const barW = 148;
    const barH = 12;
    ctx.fillStyle = 'rgba(255, 255, 255, 0.14)';
    ctx.beginPath();
    ctx.roundRect(barX, barY, barW, barH, 6);
    ctx.fill();

    const stamFrac = Math.max(0, Math.min(1, player.stamina / player.maxStamina));
    ctx.fillStyle = player.exhausted ? '#d96b52' : player.mounted ? '#e8b648' : '#73c97d';
    ctx.beginPath();
    ctx.roundRect(barX, barY, Math.max(6, barW * stamFrac), barH, 6);
    ctx.fill();

    // Row 2: Shards, Time-of-Day clock, Sound status
    const shardText = `◆ ${quests.getCollectedShardsCount()}/${quests.shards.length} Shards`;
    const clockText = `${dayCycle.formatClock()} · ${dayCycle.getPhaseName()}`;
    const muteText = audioMuted ? 'Muted' : 'Sound';

    ctx.fillStyle = '#ffd56c';
    ctx.font = '600 12px system-ui, sans-serif';
    ctx.fillText(shardText, rx + 13, ry + 53);

    ctx.fillStyle = '#dce6ec';
    ctx.textAlign = 'center';
    ctx.fillText(clockText, rx + 158, ry + 53);

    ctx.fillStyle = audioMuted ? '#d98a78' : '#9ed4aa';
    ctx.textAlign = 'right';
    ctx.fillText(muteText, rx + rw - 13, ry + 53);

    // 4. Bottom-Left Controls Hint Bar
    const hint = 'WASD Move · Shift Sprint · E Interact / Mount · Click Waypoint · M Map · J Journal · P Pause · N Mute';
    ctx.font = '500 11.5px system-ui, sans-serif';
    const hw = Math.min(viewW - 280, ctx.measureText(hint).width + 24);
    const hx = 18;
    const hy = viewH - 42;
    ctx.fillStyle = 'rgba(16, 22, 28, 0.74)';
    ctx.beginPath();
    ctx.roundRect(hx, hy, hw, 26, 7);
    ctx.fill();
    ctx.strokeStyle = 'rgba(218, 174, 86, 0.35)';
    ctx.lineWidth = 1;
    ctx.stroke();
    ctx.fillStyle = '#e5dfd0';
    ctx.textAlign = 'left';
    ctx.fillText(hint, hx + 12, hy + 17);

    // 5. Contextual [E] Interaction Prompt (lower centre)
    if (actionPrompt) {
      ctx.font = '700 13.5px system-ui, sans-serif';
      const pw = ctx.measureText(actionPrompt).width + 32;
      const px = viewW / 2 - pw / 2;
      const py = viewH - 96;
      ctx.fillStyle = 'rgba(24, 30, 38, 0.90)';
      ctx.beginPath();
      ctx.roundRect(px, py, pw, 34, 17);
      ctx.fill();
      ctx.strokeStyle = '#f2c14e';
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.fillStyle = '#fff1c4';
      ctx.textAlign = 'center';
      ctx.fillText(actionPrompt, viewW / 2, py + 22);
    }

    // 6. NPC Dialogue Banner (lower centre)
    if (this.dialogue) {
      const dw = 520;
      const dh = 66;
      const dx = viewW / 2 - dw / 2;
      const dy = viewH - 132;
      ctx.fillStyle = 'rgba(22, 26, 32, 0.90)';
      ctx.beginPath();
      ctx.roundRect(dx, dy, dw, dh, 12);
      ctx.fill();
      ctx.strokeStyle = '#d4a64a';
      ctx.lineWidth = 1.8;
      ctx.stroke();
      ctx.fillStyle = '#ffd97d';
      ctx.font = '700 13.5px Georgia, serif';
      ctx.textAlign = 'left';
      ctx.fillText(this.dialogue.speaker, dx + 18, dy + 23);
      ctx.fillStyle = '#f4efe2';
      ctx.font = '500 12.8px system-ui, sans-serif';
      this._drawWrapped(ctx, `“${this.dialogue.text}”`, dx + 18, dy + 43, dw - 36, 16, 2);
    }

    // 7. Discovery / Quest Toasts (upper centre below compass)
    this.toasts.forEach((toast, idx) => {
      const alpha = Math.min(1, toast.timer * 1.4, (toast.maxTimer - toast.timer) * 4 + 0.1);
      const tw = 380;
      const th = 56;
      const tx = viewW / 2 - tw / 2;
      const ty = 70 + idx * 66;
      ctx.save();
      ctx.globalAlpha = Math.max(0, Math.min(1, alpha));
      ctx.fillStyle = 'rgba(20, 25, 32, 0.88)';
      ctx.beginPath();
      ctx.roundRect(tx, ty, tw, th, 11);
      ctx.fill();
      ctx.strokeStyle = toast.accent;
      ctx.lineWidth = 1.8;
      ctx.stroke();
      ctx.fillStyle = toast.accent;
      ctx.font = '700 14.5px Georgia, serif';
      ctx.textAlign = 'center';
      ctx.fillText(toast.title, viewW / 2, ty + 24);
      ctx.fillStyle = '#eae5d8';
      ctx.font = '500 12px system-ui, sans-serif';
      ctx.fillText(toast.subtitle, viewW / 2, ty + 43);
      ctx.restore();
    });

    ctx.restore();
  }

  _drawCompassStrip(ctx, cx, y, width, height, player, quests, obj) {
    const x0 = cx - width / 2;
    ctx.save();
    ctx.fillStyle = 'rgba(18, 24, 30, 0.78)';
    ctx.beginPath();
    ctx.roundRect(x0, y, width, height, 10);
    ctx.fill();
    ctx.strokeStyle = 'rgba(218, 174, 86, 0.65)';
    ctx.lineWidth = 1.4;
    ctx.stroke();

    ctx.beginPath();
    ctx.roundRect(x0 + 4, y + 2, width - 8, height - 4, 8);
    ctx.clip();

    // Bearing 0 = East, -PI/2 = North; map player heading onto compass tape
    const heading = player.facingAngle;
    const fov = Math.PI * 1.15;
    const angleToX = (ang) => {
      let diff = ang - heading;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;
      return cx + (diff / (fov / 2)) * (width * 0.46);
    };

    const cardinals = [
      { label: 'N', ang: -Math.PI / 2 },
      { label: 'NE', ang: -Math.PI / 4 },
      { label: 'E', ang: 0 },
      { label: 'SE', ang: Math.PI / 4 },
      { label: 'S', ang: Math.PI / 2 },
      { label: 'SW', ang: (3 * Math.PI) / 4 },
      { label: 'W', ang: Math.PI },
      { label: 'NW', ang: (-3 * Math.PI) / 4 },
    ];
    ctx.font = '700 11px Georgia, serif';
    ctx.textAlign = 'center';
    for (const c of cardinals) {
      const tx = angleToX(c.ang);
      if (tx < x0 || tx > x0 + width) continue;
      ctx.fillStyle = c.label.length === 1 ? '#f2dfb0' : 'rgba(220, 212, 192, 0.58)';
      ctx.fillText(c.label, tx, y + 16);
      ctx.fillRect(tx - 0.5, y + 21, 1, c.label.length === 1 ? 7 : 4);
    }

    // Landmark ticks
    for (const lm of LANDMARKS) {
      const ang = Math.atan2(lm.y - player.y, lm.x - player.x);
      const tx = angleToX(ang);
      if (tx < x0 + 8 || tx > x0 + width - 8) continue;
      const disc = quests.discoveredLandmarks.has(lm.id);
      ctx.fillStyle = disc ? 'rgba(242, 224, 178, 0.85)' : 'rgba(180, 190, 200, 0.45)';
      ctx.beginPath();
      ctx.arc(tx, y + 25, disc ? 2.8 : 2, 0, Math.PI * 2);
      ctx.fill();
    }

    // Waypoint cyan pip
    if (player.waypoint) {
      const ang = Math.atan2(player.waypoint.y - player.y, player.waypoint.x - player.x);
      const tx = Math.max(x0 + 12, Math.min(x0 + width - 12, angleToX(ang)));
      ctx.fillStyle = '#5ee8ff';
      ctx.beginPath();
      ctx.arc(tx, y + 24, 4.2, 0, Math.PI * 2);
      ctx.fill();
    }

    // Active quest gold diamond
    if (obj.target) {
      const ang = Math.atan2(obj.target.y - player.y, obj.target.x - player.x);
      const tx = Math.max(x0 + 14, Math.min(x0 + width - 14, angleToX(ang)));
      ctx.fillStyle = '#ffcf48';
      ctx.strokeStyle = '#33220c';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(tx, y + 17);
      ctx.lineTo(tx + 5.5, y + 23.5);
      ctx.lineTo(tx, y + 30);
      ctx.lineTo(tx - 5.5, y + 23.5);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }

    // Center heading notch
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.moveTo(cx, y + 2);
    ctx.lineTo(cx - 4, y + 7);
    ctx.lineTo(cx + 4, y + 7);
    ctx.closePath();
    ctx.fill();

    ctx.restore();
  }

  _drawWrapped(ctx, text, x, y, maxW, lineH, maxLines) {
    const words = text.split(' ');
    let line = '';
    let count = 0;
    for (const w of words) {
      const test = line ? `${line} ${w}` : w;
      if (ctx.measureText(test).width > maxW && line) {
        ctx.fillText(line, x, y + count * lineH);
        count++;
        if (count >= maxLines) return;
        line = w;
      } else {
        line = test;
      }
    }
    if (line && count < maxLines) {
      ctx.fillText(line, x, y + count * lineH);
    }
  }
}
