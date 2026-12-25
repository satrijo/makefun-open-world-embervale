// Minimap (bottom-right live valley radar) and Full Parchment Map Overlay (M / Tab):
// cached world overview terrain, inked roads, river & bridges, landmark icons & labels,
// gold route line to active objective, Briar horse icon, waypoint click support, and legend.

import {
  WORLD_W,
  WORLD_H,
  ROADS,
  RIVER_POINTS,
  BRIDGES,
  WHEAT_FIELDS,
  LAKE,
  LANDMARKS,
  coastYAt,
  getElevation,
  riverDistance,
  valueNoise2D,
} from './world-layout.js';

export class MapAndMinimap {
  constructor() {
    this.overviewW = 480;
    this.overviewH = 360;
    this.terrainCanvas = this._buildOverviewCanvas(false);
    this.parchmentCanvas = this._buildOverviewCanvas(true);
    this.fullMapBounds = null;
  }

  _buildOverviewCanvas(parchmentStyle) {
    const w = this.overviewW;
    const h = this.overviewH;
    const c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    const ctx = c.getContext('2d');
    const img = ctx.createImageData(w, h);
    const data = img.data;

    for (let py = 0; py < h; py++) {
      const wy = (py / h) * WORLD_H;
      for (let px = 0; px < w; px++) {
        const wx = (px / w) * WORLD_W;
        const elev = getElevation(wx, wy);
        const cy = coastYAt(wx);
        const lx = (wx - LAKE.cx) / LAKE.rx;
        const ly = (wy - LAKE.cy) / LAKE.ry;
        const lakeD = Math.hypot(lx, ly) + (valueNoise2D(wx / 180, wy / 180, 71) - 0.5) * 0.14;
        const rv = riverDistance(wx, wy);
        const dForest = Math.hypot((wx - 940) / 1.1, (wy - 980) / 1.05);
        const grain = (valueNoise2D(px / 18, py / 18, 31) - 0.5) * 16;

        let r, g, b;
        if (parchmentStyle) {
          // Warm antique vellum palette
          r = 224 + grain;
          g = 205 + grain * 0.9;
          b = 165 + grain * 0.7;
          if (dForest < 580) {
            r -= 32;
            g -= 12;
            b -= 34;
          }
          if (elev > 0.56) {
            const hb = Math.min(1, (elev - 0.56) / 0.3);
            r = r * (1 - hb) + 178 * hb;
            g = g * (1 - hb) + 162 * hb;
            b = b * (1 - hb) + 136 * hb;
            if (Math.abs(((elev * 13) % 1) - 0.5) < 0.08) {
              r -= 24;
              g -= 22;
              b -= 18;
            }
          }
          if (wy > cy + 6 || lakeD < 0.98 || rv.dist < rv.halfWidth * 1.02) {
            r = 122 + grain * 0.5;
            g = 158 + grain * 0.5;
            b = 172 + grain * 0.5;
          }
          if (wy > cy + 56 || lakeD < 0.86 || rv.dist < rv.halfWidth * 0.74) {
            r = 92 + grain * 0.4;
            g = 132 + grain * 0.4;
            b = 152 + grain * 0.4;
          }
        } else {
          // Vivid terrain colours for minimap
          r = 98 + grain * 0.7;
          g = 140 + grain * 0.7;
          b = 76 + grain * 0.5;
          if (dForest < 580) {
            r = 56;
            g = 102;
            b = 64;
          }
          if (elev > 0.56) {
            r = 134;
            g = 130;
            b = 118;
          }
          if (wy > cy - 48 || lakeD < 1.12) {
            r = 208;
            g = 188;
            b = 138;
          }
          if (wy > cy + 8 || lakeD < 0.98 || rv.dist < rv.halfWidth * 1.04) {
            r = 52;
            g = 120;
            b = 152;
          }
        }

        const idx = (py * w + px) * 4;
        data[idx] = Math.max(0, Math.min(255, r | 0));
        data[idx + 1] = Math.max(0, Math.min(255, g | 0));
        data[idx + 2] = Math.max(0, Math.min(255, b | 0));
        data[idx + 3] = 255;
      }
    }
    ctx.putImageData(img, 0, 0);

    // Smooth vector water & cartographic accents on top of overview canvas
    const sx = w / WORLD_W;
    const sy = h / WORLD_H;

    // Smooth coastline bay fill
    ctx.fillStyle = parchmentStyle ? '#6c96aa' : '#2d6d90';
    ctx.beginPath();
    ctx.moveTo(0, h + 10);
    for (let x = 0; x <= 2160; x += 40) {
      ctx.lineTo(x * sx, (coastYAt(x) + 12) * sy);
    }
    ctx.lineTo(2160 * sx, h + 10);
    ctx.closePath();
    ctx.fill();

    // Smooth Mirror Lake fill
    ctx.fillStyle = parchmentStyle ? '#6c96aa' : '#2d6d90';
    ctx.beginPath();
    ctx.ellipse(LAKE.cx * sx, LAKE.cy * sy, LAKE.rx * sx, LAKE.ry * sy, 0, 0, Math.PI * 2);
    ctx.fill();

    // Smooth Ember River stroke
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.strokeStyle = parchmentStyle ? '#6b95a8' : '#32789b';
    for (let i = 0; i < RIVER_POINTS.length - 1; i++) {
      const a = RIVER_POINTS[i];
      const b = RIVER_POINTS[i + 1];
      ctx.lineWidth = Math.max(3, (a.w + b.w) * sx * 0.95);
      ctx.beginPath();
      ctx.moveTo(a.x * sx, a.y * sy);
      ctx.lineTo(b.x * sx, b.y * sy);
      ctx.stroke();
    }

    // Illustrated mini pine icons in Whispering Pines & peak chevrons in NE highlands (parchment only)
    if (parchmentStyle) {
      ctx.fillStyle = 'rgba(72, 102, 58, 0.52)';
      const pineSpots = [
        [720, 820], [840, 740], [1080, 790], [1220, 940], [740, 1140], [900, 1260], [1160, 1180],
      ];
      for (const [tx, ty] of pineSpots) {
        const px = tx * sx;
        const py = ty * sy;
        ctx.beginPath();
        ctx.moveTo(px, py - 8);
        ctx.lineTo(px - 5, py + 2);
        ctx.lineTo(px + 5, py + 2);
        ctx.closePath();
        ctx.fill();
      }
      ctx.strokeStyle = 'rgba(98, 76, 52, 0.55)';
      ctx.lineWidth = 1.4;
      const peakSpots = [
        [3680, 620], [4180, 660], [4260, 940], [3460, 1020], [3120, 560],
      ];
      for (const [mx, my] of peakSpots) {
        const px = mx * sx;
        const py = my * sy;
        ctx.beginPath();
        ctx.moveTo(px - 9, py + 5);
        ctx.lineTo(px, py - 6);
        ctx.lineTo(px + 9, py + 5);
        ctx.stroke();
      }
    }

    // Wheatfields
    ctx.fillStyle = parchmentStyle ? 'rgba(214, 174, 88, 0.78)' : '#d9ae4b';
    for (const wf of WHEAT_FIELDS) {
      ctx.fillRect(wf.x * sx, wf.y * sy, wf.w * sx, wf.h * sy);
    }

    // Roads
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    for (const road of ROADS) {
      ctx.strokeStyle = parchmentStyle ? '#8b6844' : '#d5b789';
      ctx.lineWidth = Math.max(2, road.width * sx * 1.15);
      ctx.beginPath();
      road.points.forEach((p, i) => (i === 0 ? ctx.moveTo(p.x * sx, p.y * sy) : ctx.lineTo(p.x * sx, p.y * sy)));
      ctx.stroke();
    }

    // Bridges
    ctx.fillStyle = parchmentStyle ? '#583b21' : '#966c44';
    for (const b of BRIDGES) {
      ctx.save();
      ctx.translate(b.x * sx, b.y * sy);
      ctx.rotate(b.angle);
      ctx.fillRect(-b.length * sx * 0.55, -b.width * sy * 0.55, b.length * sx * 1.1, b.width * sy * 1.1);
      ctx.restore();
    }

    return c;
  }

  /** Draw the bottom-right Minimap showing terrain, roads, river, route, horse, and player arrow. */
  drawMinimap(ctx, viewW, viewH, player, quests, timeSec) {
    const mapW = 216;
    const mapH = 162;
    const x0 = viewW - mapW - 18;
    const y0 = viewH - mapH - 18;

    ctx.save();
    // Outer brass & slate frame
    ctx.fillStyle = 'rgba(20, 24, 30, 0.86)';
    ctx.beginPath();
    ctx.roundRect(x0 - 6, y0 - 6, mapW + 12, mapH + 12, 12);
    ctx.fill();
    ctx.strokeStyle = '#d4a84e';
    ctx.lineWidth = 2;
    ctx.stroke();

    // Clip inner map viewport
    ctx.beginPath();
    ctx.roundRect(x0, y0, mapW, mapH, 8);
    ctx.clip();

    // Draw whole valley scaled crisply so minimap matches world & shows full route context
    ctx.drawImage(this.terrainCanvas, x0, y0, mapW, mapH);

    const toMini = (wx, wy) => ({
      x: x0 + (wx / WORLD_W) * mapW,
      y: y0 + (wy / WORLD_H) * mapH,
    });

    // Gold route polyline to active objective
    const route = quests.getObjectiveRoute(player.x, player.y);
    if (route.length >= 2) {
      ctx.strokeStyle = '#ffd65c';
      ctx.lineWidth = 2.4;
      ctx.setLineDash([5, 4]);
      ctx.lineDashOffset = -timeSec * 16;
      ctx.beginPath();
      route.forEach((p, i) => {
        const m = toMini(p.x, p.y);
        if (i === 0) ctx.moveTo(m.x, m.y);
        else ctx.lineTo(m.x, m.y);
      });
      ctx.stroke();
      ctx.setLineDash([]);
    }

    // Discovered landmark pins
    for (const lm of LANDMARKS) {
      const m = toMini(lm.x, lm.y);
      const disc = quests.discoveredLandmarks.has(lm.id);
      ctx.fillStyle = disc ? '#fff1c4' : 'rgba(255,255,255,0.32)';
      ctx.beginPath();
      ctx.arc(m.x, m.y, disc ? 3.2 : 2, 0, Math.PI * 2);
      ctx.fill();
    }

    // Horse Briar icon when unmounted
    if (!player.mounted) {
      const hm = toMini(player.horse.x, player.horse.y);
      ctx.fillStyle = '#c8733c';
      ctx.strokeStyle = '#fff5dc';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.arc(hm.x, hm.y, 4.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }

    // Custom waypoint pin
    if (player.waypoint) {
      const wp = toMini(player.waypoint.x, player.waypoint.y);
      ctx.fillStyle = '#5ee8ff';
      ctx.beginPath();
      ctx.arc(wp.x, wp.y, 4.2, 0, Math.PI * 2);
      ctx.fill();
    }

    // Pulsing objective diamond
    const obj = quests.getObjectiveInfo();
    if (obj.target) {
      const om = toMini(obj.target.x, obj.target.y);
      const pulse = 5.5 + Math.sin(timeSec * 5) * 1.8;
      ctx.strokeStyle = 'rgba(255, 224, 102, 0.78)';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.arc(om.x, om.y, pulse + 2, 0, Math.PI * 2);
      ctx.stroke();

      ctx.fillStyle = '#ffcf48';
      ctx.beginPath();
      ctx.moveTo(om.x, om.y - 5.5);
      ctx.lineTo(om.x + 5.5, om.y);
      ctx.lineTo(om.x, om.y + 5.5);
      ctx.lineTo(om.x - 5.5, om.y);
      ctx.closePath();
      ctx.fill();
    }

    // Player directional chevron
    const pm = toMini(player.x, player.y);
    ctx.save();
    ctx.translate(pm.x, pm.y);
    ctx.rotate(player.facingAngle);
    ctx.fillStyle = '#ffffff';
    ctx.strokeStyle = '#1b2b34';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(7, 0);
    ctx.lineTo(-5, -4.8);
    ctx.lineTo(-2.5, 0);
    ctx.lineTo(-5, 4.8);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();

    ctx.restore();

    // Small label pill on top-left corner of minimap frame
    ctx.save();
    ctx.fillStyle = 'rgba(22, 26, 32, 0.88)';
    ctx.beginPath();
    ctx.roundRect(x0 + 6, y0 + 6, 74, 18, 5);
    ctx.fill();
    ctx.fillStyle = '#f2dfb0';
    ctx.font = '600 10.5px Georgia, serif';
    ctx.textAlign = 'left';
    ctx.fillText('EMBERVALE', x0 + 12, y0 + 18.5);

    ctx.fillStyle = 'rgba(22, 26, 32, 0.86)';
    ctx.beginPath();
    ctx.roundRect(x0 + mapW - 56, y0 + mapH - 22, 50, 17, 5);
    ctx.fill();
    ctx.fillStyle = '#e7cf96';
    ctx.font = '600 10.5px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('[M] Map', x0 + mapW - 31, y0 + mapH - 10);
    ctx.restore();
  }

  /** Draw the full antique parchment valley map overlay (toggled with M or Tab). */
  drawFullMap(ctx, viewW, viewH, player, quests, timeSec) {
    ctx.save();
    ctx.fillStyle = 'rgba(10, 14, 20, 0.72)';
    ctx.fillRect(0, 0, viewW, viewH);

    // Parchment frame dimensions (centered, balanced aspect ratio)
    const padX = 76;
    const padY = 44;
    const panelW = viewW - padX * 2;
    const panelH = viewH - padY * 2;
    const px = padX;
    const py = padY;

    // Outer parchment card
    ctx.fillStyle = '#e8d8b5';
    ctx.beginPath();
    ctx.roundRect(px, py, panelW, panelH, 16);
    ctx.fill();
    ctx.strokeStyle = '#6e4c2a';
    ctx.lineWidth = 4;
    ctx.stroke();

    ctx.strokeStyle = '#b48a4e';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.roundRect(px + 9, py + 9, panelW - 18, panelH - 18, 11);
    ctx.stroke();

    // Header title
    ctx.fillStyle = '#382515';
    ctx.font = '700 25px Georgia, serif';
    ctx.textAlign = 'left';
    ctx.fillText('Cartographer’s Map of Embervale', px + 28, py + 42);

    const discCount = quests.discoveredLandmarks.size;
    ctx.font = '600 13px system-ui, sans-serif';
    ctx.fillStyle = '#684a2a';
    ctx.textAlign = 'right';
    ctx.fillText(
      `Landmarks ${discCount}/${LANDMARKS.length}  ·  Shards ${quests.getCollectedShardsCount()}/${quests.shards.length}  ·  Click map to set waypoint  ·  [M / Esc] Close`,
      px + panelW - 28,
      py + 39
    );

    // Map viewport rectangle inside parchment
    const mapX = px + 26;
    const mapY = py + 58;
    const mapW = panelW - 270;
    const mapH = panelH - 84;
    this.fullMapBounds = { x: mapX, y: mapY, w: mapW, h: mapH };

    ctx.save();
    ctx.beginPath();
    ctx.roundRect(mapX, mapY, mapW, mapH, 8);
    ctx.clip();
    ctx.drawImage(this.parchmentCanvas, mapX, mapY, mapW, mapH);

    const toMap = (wx, wy) => ({
      x: mapX + (wx / WORLD_W) * mapW,
      y: mapY + (wy / WORLD_H) * mapH,
    });

    // Subtle map grid lines
    ctx.strokeStyle = 'rgba(92, 66, 38, 0.14)';
    ctx.lineWidth = 1;
    for (let i = 1; i < 6; i++) {
      ctx.beginPath();
      ctx.moveTo(mapX + (mapW * i) / 6, mapY);
      ctx.lineTo(mapX + (mapW * i) / 6, mapY + mapH);
      ctx.stroke();
    }
    for (let j = 1; j < 4; j++) {
      ctx.beginPath();
      ctx.moveTo(mapX, mapY + (mapH * j) / 4);
      ctx.lineTo(mapX + mapW, mapY + (mapH * j) / 4);
      ctx.stroke();
    }

    // Region water & geographic ink labels
    ctx.font = 'italic 600 13px Georgia, serif';
    ctx.fillStyle = 'rgba(38, 66, 84, 0.82)';
    ctx.textAlign = 'center';
    const lakePos = toMap(LAKE.cx, LAKE.cy);
    ctx.fillText('Mirror Lake', lakePos.x, lakePos.y + 4);
    const seaPos = toMap(760, 3280);
    ctx.fillText('Lantern Bay', seaPos.x, seaPos.y);
    const riverPos = toMap(2380, 1980);
    ctx.fillText('Ember River', riverPos.x + 38, riverPos.y);

    // Gold dashed route to active objective
    const route = quests.getObjectiveRoute(player.x, player.y);
    if (route.length >= 2) {
      ctx.strokeStyle = 'rgba(130, 74, 12, 0.55)';
      ctx.lineWidth = 5;
      ctx.beginPath();
      route.forEach((p, i) => {
        const m = toMap(p.x, p.y);
        if (i === 0) ctx.moveTo(m.x, m.y);
        else ctx.lineTo(m.x, m.y);
      });
      ctx.stroke();

      ctx.strokeStyle = '#ffd24c';
      ctx.lineWidth = 3;
      ctx.setLineDash([10, 7]);
      ctx.lineDashOffset = -timeSec * 24;
      ctx.beginPath();
      route.forEach((p, i) => {
        const m = toMap(p.x, p.y);
        if (i === 0) ctx.moveTo(m.x, m.y);
        else ctx.lineTo(m.x, m.y);
      });
      ctx.stroke();
      ctx.setLineDash([]);
    }

    // Landmark icons + labels (discovered vs undiscovered)
    for (const lm of LANDMARKS) {
      const m = toMap(lm.x, lm.y);
      const disc = quests.discoveredLandmarks.has(lm.id);
      if (disc) {
        ctx.fillStyle = '#3c2514';
        ctx.beginPath();
        ctx.arc(m.x, m.y, 7.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#f2c14e';
        ctx.beginPath();
        ctx.arc(m.x, m.y, 4.2, 0, Math.PI * 2);
        ctx.fill();

        // Inked parchment pill label
        ctx.font = '700 12.5px Georgia, serif';
        const tw = ctx.measureText(lm.name).width;
        const lx = Math.max(mapX + tw / 2 + 8, Math.min(mapX + mapW - tw / 2 - 8, m.x));
        const ly = m.y - 16;
        ctx.fillStyle = 'rgba(246, 236, 208, 0.90)';
        ctx.beginPath();
        ctx.roundRect(lx - tw / 2 - 6, ly - 12, tw + 12, 18, 5);
        ctx.fill();
        ctx.strokeStyle = 'rgba(110, 76, 42, 0.55)';
        ctx.lineWidth = 1;
        ctx.stroke();
        ctx.fillStyle = '#2d1c0e';
        ctx.textAlign = 'center';
        ctx.fillText(lm.name, lx, ly + 1);
      } else {
        ctx.fillStyle = 'rgba(72, 54, 36, 0.62)';
        ctx.beginPath();
        ctx.arc(m.x, m.y, 7.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#f4e6c6';
        ctx.font = '700 11px Georgia, serif';
        ctx.textAlign = 'center';
        ctx.fillText('?', m.x, m.y + 4);
        ctx.fillStyle = 'rgba(66, 48, 30, 0.72)';
        ctx.font = 'italic 11px Georgia, serif';
        ctx.fillText('Undiscovered', m.x, m.y - 11);
      }
    }

    // Active quest target beacon
    const obj = quests.getObjectiveInfo();
    if (obj.target) {
      const om = toMap(obj.target.x, obj.target.y);
      const pulse = 11 + Math.sin(timeSec * 4.5) * 3;
      ctx.strokeStyle = '#c87212';
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.arc(om.x, om.y, pulse, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = '#ffcb3d';
      ctx.strokeStyle = '#5c3108';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(om.x, om.y - 9);
      ctx.lineTo(om.x + 9, om.y);
      ctx.lineTo(om.x, om.y + 9);
      ctx.lineTo(om.x - 9, om.y);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }

    // Briar Horse marker
    const hm = toMap(player.horse.x, player.horse.y);
    ctx.fillStyle = '#9a4d28';
    ctx.strokeStyle = '#fff5dc';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(hm.x, hm.y, 7, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#fff7e2';
    ctx.font = '700 10px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('H', hm.x, hm.y + 3.5);

    // Custom waypoint pin
    if (player.waypoint) {
      const wm = toMap(player.waypoint.x, player.waypoint.y);
      ctx.fillStyle = '#2cb4cc';
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(wm.x, wm.y, 6.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }

    // Player marker
    const pm = toMap(player.x, player.y);
    ctx.save();
    ctx.translate(pm.x, pm.y);
    ctx.rotate(player.facingAngle);
    ctx.fillStyle = '#25525e';
    ctx.strokeStyle = '#fff3cf';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(11, 0);
    ctx.lineTo(-7, -7);
    ctx.lineTo(-3.5, 0);
    ctx.lineTo(-7, 7);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();

    // Ornate compass rose in bottom-left corner of map canvas
    this._drawCompassRose(ctx, mapX + 52, mapY + mapH - 52, 30);

    ctx.restore();

    // Map border stroke
    ctx.strokeStyle = '#7b5834';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.roundRect(mapX, mapY, mapW, mapH, 8);
    ctx.stroke();

    // Right sidebar: Active Quest + Legend
    const sideX = mapX + mapW + 18;
    const sideY = mapY;
    const sideW = px + panelW - sideX - 24;

    ctx.fillStyle = 'rgba(255, 249, 232, 0.72)';
    ctx.beginPath();
    ctx.roundRect(sideX, sideY, sideW, mapH, 8);
    ctx.fill();
    ctx.strokeStyle = '#b48a4e';
    ctx.lineWidth = 1.4;
    ctx.stroke();

    ctx.fillStyle = '#472d16';
    ctx.font = '700 15px Georgia, serif';
    ctx.textAlign = 'left';
    ctx.fillText('Active Task', sideX + 14, sideY + 28);

    ctx.fillStyle = '#8b4e16';
    ctx.font = '700 14px Georgia, serif';
    ctx.fillText(obj.title, sideX + 14, sideY + 52);

    ctx.fillStyle = '#4a3520';
    ctx.font = '12.5px system-ui, sans-serif';
    this._wrapText(ctx, obj.detail, sideX + 14, sideY + 72, sideW - 28, 17);

    // Divider
    ctx.strokeStyle = 'rgba(130, 96, 54, 0.35)';
    ctx.beginPath();
    ctx.moveTo(sideX + 14, sideY + 140);
    ctx.lineTo(sideX + sideW - 14, sideY + 140);
    ctx.stroke();

    // Legend
    ctx.fillStyle = '#472d16';
    ctx.font = '700 14.5px Georgia, serif';
    ctx.fillText('Map Legend', sideX + 14, sideY + 158);

    const legendItems = [
      { col: '#25525e', label: 'You (Lantern-Bearer)' },
      { col: '#ffcb3d', label: 'Quest Objective & Route' },
      { col: '#9a4d28', label: 'Briar (Horse)' },
      { col: '#f2c14e', label: 'Discovered Landmark' },
      { col: '#5a4632', label: 'Undiscovered Site (?)' },
      { col: '#2cb4cc', label: 'Custom Waypoint Pin' },
    ];
    legendItems.forEach((item, idx) => {
      const ly = sideY + 183 + idx * 24;
      ctx.fillStyle = item.col;
      ctx.beginPath();
      ctx.arc(sideX + 23, ly - 4, 5.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#3b2816';
      ctx.font = '600 12px system-ui, sans-serif';
      ctx.fillText(item.label, sideX + 38, ly);
    });

    // Landmarks checklist at bottom of sidebar (all 8 cleanly padded inside card)
    ctx.strokeStyle = 'rgba(130, 96, 54, 0.35)';
    ctx.beginPath();
    ctx.moveTo(sideX + 14, sideY + 332);
    ctx.lineTo(sideX + sideW - 14, sideY + 332);
    ctx.stroke();

    ctx.fillStyle = '#472d16';
    ctx.font = '700 14px Georgia, serif';
    ctx.fillText('Valley Landmarks', sideX + 14, sideY + 354);
    LANDMARKS.forEach((lm, idx) => {
      const disc = quests.discoveredLandmarks.has(lm.id);
      const ly = sideY + 375 + idx * 19;
      ctx.fillStyle = disc ? '#3a2715' : '#8d7960';
      ctx.font = disc ? '600 11.5px system-ui, sans-serif' : 'italic 11.5px system-ui, sans-serif';
      ctx.fillText(`${disc ? '✦' : '○'} ${disc ? lm.name : 'Undiscovered Landmark'}`, sideX + 14, ly);
    });

    ctx.restore();
  }

  /** Convert click on full parchment map into world coordinates for setting a waypoint. */
  screenToWorldOnFullMap(sx, sy) {
    const b = this.fullMapBounds;
    if (!b) return null;
    if (sx < b.x || sx > b.x + b.w || sy < b.y || sy > b.y + b.h) return null;
    return {
      x: ((sx - b.x) / b.w) * WORLD_W,
      y: ((sy - b.y) / b.h) * WORLD_H,
    };
  }

  _drawCompassRose(ctx, cx, cy, r) {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.fillStyle = 'rgba(242, 229, 198, 0.85)';
    ctx.beginPath();
    ctx.arc(0, 0, r + 4, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#6f4e2d';
    ctx.lineWidth = 1.6;
    ctx.stroke();

    const dirs = [0, Math.PI / 2, Math.PI, (3 * Math.PI) / 2];
    dirs.forEach((a, idx) => {
      ctx.save();
      ctx.rotate(a);
      ctx.fillStyle = idx === 3 ? '#b53b2c' : '#583b21';
      ctx.beginPath();
      ctx.moveTo(0, -r + 2);
      ctx.lineTo(5, 0);
      ctx.lineTo(0, -5);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#c49b56';
      ctx.beginPath();
      ctx.moveTo(0, -r + 2);
      ctx.lineTo(-5, 0);
      ctx.lineTo(0, -5);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    });
    ctx.fillStyle = '#3c2514';
    ctx.font = '700 10px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText('N', 0, -r + 12);
    ctx.restore();
  }

  _wrapText(ctx, text, x, y, maxW, lineH) {
    const words = text.split(' ');
    let line = '';
    let cy = y;
    for (const w of words) {
      const test = line ? `${line} ${w}` : w;
      if (ctx.measureText(test).width > maxW && line) {
        ctx.fillText(line, x, cy);
        line = w;
        cy += lineH;
      } else {
        line = test;
      }
    }
    if (line) ctx.fillText(line, x, cy);
  }
}
