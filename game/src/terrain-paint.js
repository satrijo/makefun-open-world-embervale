// Chunked terrain painter: silky vector-painted river, lake, coastline, highland ridges,
// multi-octave organic grass/biome shading, golden wheatfields, dirt roads, wildflowers,
// riverside reeds, and live animated water ripples & Silverveil Falls cascade.

import {
  WORLD_W,
  WORLD_H,
  RIVER_POINTS,
  ROADS,
  WHEAT_FIELDS,
  LAKE,
  LANDMARKS,
  createRng,
  fbm2D,
  valueNoise2D,
  coastYAt,
  getElevation,
  riverDistance,
  roadDistance,
} from './world-layout.js';

const TILE_SIZE = 600;

export class TerrainPainter {
  constructor() {
    this.tiles = new Map();
  }

  _getTile(tx, ty) {
    const key = `${tx},${ty}`;
    if (this.tiles.has(key)) return this.tiles.get(key);

    const canvas = document.createElement('canvas');
    canvas.width = TILE_SIZE;
    canvas.height = TILE_SIZE;
    const ctx = canvas.getContext('2d');
    this._paintTile(ctx, tx * TILE_SIZE, ty * TILE_SIZE);
    this.tiles.set(key, canvas);
    return canvas;
  }

  _inWheatField(wx, wy, pad = 6) {
    for (const wf of WHEAT_FIELDS) {
      if (wx >= wf.x - pad && wx <= wf.x + wf.w + pad && wy >= wf.y - pad && wy <= wf.y + wf.h + pad) {
        return true;
      }
    }
    return false;
  }

  _paintTile(ctx, ox, oy) {
    // 1. Smooth organic ground biome color field (no hard stair-stepped water or contour edges!)
    const step = 6;
    const cols = TILE_SIZE / step;
    const rows = TILE_SIZE / step;
    const img = ctx.createImageData(TILE_SIZE, TILE_SIZE);
    const data = img.data;

    for (let gy = 0; gy < rows; gy++) {
      const wy = oy + gy * step + 3;
      for (let gx = 0; gx < cols; gx++) {
        const wx = ox + gx * step + 3;

        const n1 = fbm2D(wx / 280, wy / 280, 3, 17);
        const n2 = valueNoise2D(wx / 78, wy / 78, 63);
        const elev = getElevation(wx, wy);

        // Whispering Pines forest moss blend NW
        const dForest = Math.hypot((wx - 940) / 1.1, (wy - 980) / 1.05);
        const forestBlend = Math.max(0, Math.min(1, 1 - (dForest - 450) / 290));

        // Base rich meadow grass with warm/cool organic noise
        let r = 92 + n1 * 36 + (n2 - 0.5) * 14 - forestBlend * 34;
        let g = 136 + n1 * 30 + (n2 - 0.5) * 14 - forestBlend * 24;
        let b = 68 + n1 * 14 + (n2 - 0.5) * 10 - forestBlend * 6;

        // Warm golden-olive central valley meadows
        if (wy > 1650 && wy < 2850 && wx > 1150 && wx < 2950) {
          r += 16 * n1;
          g += 11 * n1;
        }

        // Smooth rocky highland heather & granite blend in NE (no pixel bands!)
        if (elev > 0.50) {
          const hb = Math.min(1, (elev - 0.50) / 0.28);
          const smooth = hb * hb * (3 - 2 * hb);
          const rockR = 118 + n1 * 26 + n2 * 14;
          const rockG = 118 + n1 * 24 + n2 * 12;
          const rockB = 112 + n1 * 20 + n2 * 12;
          r = r * (1 - smooth) + rockR * smooth;
          g = g * (1 - smooth) + rockG * smooth;
          b = b * (1 - smooth) + rockB * smooth;
        }

        r = Math.max(0, Math.min(255, r | 0));
        g = Math.max(0, Math.min(255, g | 0));
        b = Math.max(0, Math.min(255, b | 0));

        for (let py = 0; py < step; py++) {
          let idx = ((gy * step + py) * TILE_SIZE + gx * step) * 4;
          for (let px = 0; px < step; px++) {
            data[idx] = r;
            data[idx + 1] = g;
            data[idx + 2] = b;
            data[idx + 3] = 255;
            idx += 4;
          }
        }
      }
    }
    ctx.putImageData(img, 0, 0);

    ctx.save();
    ctx.translate(-ox, -oy);

    // 2. Smooth vector highland rock terraces & hill contours (silky anti-aliased ellipses!)
    this._drawHighlandContours(ctx);

    // 3. Smooth vector SW Ocean Bay (sand beach -> shallow turquoise -> deep navy sea)
    this._drawCoastlineVector(ctx, ox, oy);

    // 4. Smooth vector Mirror Lake SE (sand bank -> shallow -> deep -> reeds)
    this._drawLakeVector(ctx);

    // 5. Smooth vector Ember River (warm sandbanks -> shallow shallows -> deep blue channel -> current sheen)
    this._drawRiverVector(ctx);

    // 6. Golden wheatfields with harvest stripes
    for (const wf of WHEAT_FIELDS) {
      if (wf.x + wf.w < ox - 40 || wf.x > ox + TILE_SIZE + 40 || wf.y + wf.h < oy - 40 || wf.y > oy + TILE_SIZE + 40) {
        continue;
      }
      ctx.save();
      ctx.translate(wf.x + wf.w / 2, wf.y + wf.h / 2);
      ctx.rotate(wf.angle);
      ctx.fillStyle = '#c8983f';
      ctx.fillRect(-wf.w / 2, -wf.h / 2, wf.w, wf.h);
      for (let sy = -wf.h / 2 + 4; sy < wf.h / 2 - 4; sy += 11) {
        ctx.fillStyle = ((sy / 11) | 0) % 2 === 0 ? '#e3bc58' : '#be8f36';
        ctx.fillRect(-wf.w / 2 + 5, sy, wf.w - 10, 6);
        ctx.fillStyle = 'rgba(255, 240, 172, 0.38)';
        ctx.fillRect(-wf.w / 2 + 8, sy, wf.w - 16, 2);
      }
      ctx.strokeStyle = '#8b682e';
      ctx.lineWidth = 3;
      ctx.strokeRect(-wf.w / 2, -wf.h / 2, wf.w, wf.h);
      ctx.restore();
    }

    // 7. Village cobblestone plaza & Skycrest Summit Shrine stone sanctuary
    const village = LANDMARKS[0];
    if (Math.hypot(ox + TILE_SIZE / 2 - village.x, oy + TILE_SIZE / 2 - village.y) < 760) {
      const grad = ctx.createRadialGradient(village.x, village.y, 18, village.x, village.y, 165);
      grad.addColorStop(0, 'rgba(186, 170, 142, 0.88)');
      grad.addColorStop(0.72, 'rgba(166, 148, 118, 0.45)');
      grad.addColorStop(1, 'rgba(166, 148, 118, 0)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(village.x, village.y, 165, 0, Math.PI * 2);
      ctx.fill();
    }

    const shrine = LANDMARKS[7];
    if (Math.hypot(ox + TILE_SIZE / 2 - shrine.x, oy + TILE_SIZE / 2 - shrine.y) < 680) {
      // Stepped carved stone summit dais
      ctx.fillStyle = '#6f777c';
      ctx.beginPath();
      ctx.arc(shrine.x, shrine.y - 8, 152, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#8e969a';
      ctx.beginPath();
      ctx.arc(shrine.x, shrine.y - 8, 128, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#c9b484';
      ctx.lineWidth = 3;
      ctx.stroke();
      ctx.strokeStyle = '#687075';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(shrine.x, shrine.y - 8, 92, 0, Math.PI * 2);
      ctx.stroke();
    }

    // 8. Dirt roads: grassy verge -> warm ochre roadbed -> pale crown -> wagon ruts
    for (const road of ROADS) {
      this._strokeSmoothPath(ctx, road.points, road.width + 14, 'rgba(78, 98, 52, 0.46)');
      this._strokeSmoothPath(ctx, road.points, road.width, '#bd9c6e');
      this._strokeSmoothPath(ctx, road.points, road.width * 0.68, '#d4b688');
      this._strokeSmoothPath(ctx, road.points, road.width * 0.22, 'rgba(158, 124, 82, 0.42)');
    }

    // 9. Painted grass tufts, wildflowers, riverside reeds, and highland pebbles
    const rng = createRng(((ox / TILE_SIZE) | 0) * 92821 + ((oy / TILE_SIZE) | 0) * 68917 + 13);
    for (let i = 0; i < 140; i++) {
      const px = ox + rng() * TILE_SIZE;
      const py = oy + rng() * TILE_SIZE;
      if (py > coastYAt(px) - 22) continue;
      if (this._inWheatField(px, py, 10)) continue;
      if (roadDistance(px, py).dist < roadDistance(px, py).halfWidth + 8) continue;

      const rv = riverDistance(px, py);
      const lakeD = Math.hypot((px - LAKE.cx) / LAKE.rx, (py - LAKE.cy) / LAKE.ry);
      if (lakeD < 1.02 || rv.dist < rv.halfWidth * 1.02) continue;

      // Riverside reeds & cattails along banks
      if (rv.dist < rv.halfWidth * 1.48 || (lakeD >= 1.02 && lakeD < 1.18)) {
        ctx.strokeStyle = '#477640';
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.moveTo(px, py);
        ctx.lineTo(px - 2, py - 9);
        ctx.moveTo(px + 3, py + 1);
        ctx.lineTo(px + 5, py - 8);
        ctx.stroke();
        if (rng() < 0.35) {
          ctx.fillStyle = '#6f482b';
          ctx.fillRect(px - 3, py - 11, 2.5, 4);
        }
        continue;
      }

      const elev = getElevation(px, py);
      if (elev > 0.60) {
        ctx.fillStyle = 'rgba(78, 82, 84, 0.52)';
        ctx.beginPath();
        ctx.ellipse(px, py, 3 + rng() * 5, 2 + rng() * 2.5, rng() * 3, 0, Math.PI * 2);
        ctx.fill();
      } else if (rng() < 0.32) {
        ctx.fillStyle = rng() < 0.58 ? '#f8dc65' : rng() < 0.85 ? '#dce9ff' : '#f29e74';
        ctx.beginPath();
        ctx.arc(px, py, 2.3, 0, Math.PI * 2);
        ctx.fill();
      } else {
        ctx.strokeStyle = 'rgba(48, 84, 38, 0.45)';
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.moveTo(px, py);
        ctx.lineTo(px - 2.2, py - 5.5);
        ctx.moveTo(px + 2.2, py);
        ctx.lineTo(px + 4.4, py - 6.2);
        ctx.stroke();
      }
    }

    // 10. Lily pads along Mirror Lake edge
    if (ox + TILE_SIZE > LAKE.cx - LAKE.rx - 40 && ox < LAKE.cx + LAKE.rx + 40 && oy + TILE_SIZE > LAKE.cy - LAKE.ry - 40 && oy < LAKE.cy + LAKE.ry + 40) {
      for (let i = 0; i < 26; i++) {
        const ang = rng() * Math.PI * 2;
        const rad = 0.72 + rng() * 0.2;
        const px = LAKE.cx + Math.cos(ang) * LAKE.rx * rad;
        const py = LAKE.cy + Math.sin(ang) * LAKE.ry * rad;
        ctx.fillStyle = '#48884f';
        ctx.beginPath();
        ctx.arc(px, py, 6 + rng() * 4, 0.2, Math.PI * 1.9);
        ctx.lineTo(px, py);
        ctx.closePath();
        ctx.fill();
      }
    }

    ctx.restore();
  }

  _drawHighlandContours(ctx) {
    // Smooth terraced mountain rings around Skycrest Summit (3980, 760)
    const rings = [
      { rx: 860, ry: 680, fill: 'rgba(104, 108, 104, 0.16)', stroke: 'rgba(66, 72, 74, 0.28)' },
      { rx: 640, ry: 500, fill: 'rgba(116, 118, 114, 0.20)', stroke: 'rgba(62, 68, 72, 0.34)' },
      { rx: 430, ry: 340, fill: 'rgba(128, 130, 126, 0.22)', stroke: 'rgba(58, 64, 70, 0.38)' },
      { rx: 245, ry: 195, fill: 'rgba(142, 144, 140, 0.24)', stroke: 'rgba(182, 184, 178, 0.32)' },
    ];
    for (const r of rings) {
      ctx.fillStyle = r.fill;
      ctx.strokeStyle = r.stroke;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.ellipse(3965, 755, r.rx, r.ry, -0.18, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }

    // Gentle hill crest under Bramblecrest Windmill
    ctx.strokeStyle = 'rgba(72, 106, 48, 0.25)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.ellipse(1660, 1650, 210, 150, -0.1, 0, Math.PI * 2);
    ctx.stroke();
  }

  _drawCoastlineVector(ctx, ox, oy) {
    if (ox > 2200 || oy + TILE_SIZE < 2520) return;
    const drawBand = (offsetY, fillStyle) => {
      ctx.fillStyle = fillStyle;
      ctx.beginPath();
      ctx.moveTo(0, WORLD_H + 200);
      for (let x = 0; x <= 2160; x += 24) {
        ctx.lineTo(x, coastYAt(x) + offsetY);
      }
      ctx.lineTo(2160, WORLD_H + 200);
      ctx.closePath();
      ctx.fill();
    };
    drawBand(-54, '#d9c48e');
    drawBand(6, '#4fa0b2');
    drawBand(60, '#2a668a');
  }

  _drawLakeVector(ctx) {
    ctx.fillStyle = '#d6c18b';
    ctx.beginPath();
    ctx.ellipse(LAKE.cx, LAKE.cy, LAKE.rx * 1.12, LAKE.ry * 1.12, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#4e9fb0';
    ctx.beginPath();
    ctx.ellipse(LAKE.cx, LAKE.cy, LAKE.rx, LAKE.ry, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#2d6c8f';
    ctx.beginPath();
    ctx.ellipse(LAKE.cx, LAKE.cy, LAKE.rx * 0.86, LAKE.ry * 0.86, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  _drawRiverVector(ctx) {
    const strokeRiver = (mult, color) => {
      ctx.save();
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.strokeStyle = color;
      for (let i = 0; i < RIVER_POINTS.length - 1; i++) {
        const a = RIVER_POINTS[i];
        const b = RIVER_POINTS[i + 1];
        ctx.lineWidth = (a.w + b.w) * mult;
        ctx.beginPath();
        ctx.moveTo(a.x, a.y);
        ctx.lineTo(b.x, b.y);
        ctx.stroke();
      }
      ctx.restore();
    };
    // Warm sandbank -> shallow turquoise edge -> deep river channel -> pale current
    strokeRiver(1.28, '#d6c18c');
    strokeRiver(1.04, '#509eb0');
    strokeRiver(0.78, '#2d6d90');
    strokeRiver(0.24, 'rgba(182, 226, 240, 0.25)');
  }

  _strokeSmoothPath(ctx, pts, width, color) {
    if (pts.length < 2) return;
    ctx.save();
    ctx.strokeStyle = color;
    ctx.lineWidth = width;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(pts[0].x, pts[0].y);
    for (let i = 1; i < pts.length - 1; i++) {
      const mx = (pts[i].x + pts[i + 1].x) * 0.5;
      const my = (pts[i].y + pts[i + 1].y) * 0.5;
      ctx.quadraticCurveTo(pts[i].x, pts[i].y, mx, my);
    }
    const last = pts[pts.length - 1];
    ctx.lineTo(last.x, last.y);
    ctx.stroke();
    ctx.restore();
  }

  /** Draw visible terrain tiles + animated water ripples and Silverveil Falls cascade. */
  draw(ctx, camX, camY, viewW, viewH, timeSec) {
    const startTx = Math.max(0, Math.floor(camX / TILE_SIZE));
    const endTx = Math.min(Math.ceil(WORLD_W / TILE_SIZE) - 1, Math.floor((camX + viewW) / TILE_SIZE));
    const startTy = Math.max(0, Math.floor(camY / TILE_SIZE));
    const endTy = Math.min(Math.ceil(WORLD_H / TILE_SIZE) - 1, Math.floor((camY + viewH) / TILE_SIZE));

    for (let ty = startTy; ty <= endTy; ty++) {
      for (let tx = startTx; tx <= endTx; tx++) {
        const tile = this._getTile(tx, ty);
        ctx.drawImage(tile, Math.round(tx * TILE_SIZE - camX), Math.round(ty * TILE_SIZE - camY));
      }
    }

    ctx.save();
    ctx.translate(-camX, -camY);

    // River flowing dashes
    ctx.strokeStyle = 'rgba(232, 248, 255, 0.36)';
    ctx.lineWidth = 2.4;
    ctx.setLineDash([16, 26]);
    ctx.lineDashOffset = -timeSec * 38;
    ctx.beginPath();
    RIVER_POINTS.forEach((p, i) => (i === 0 ? ctx.moveTo(p.x, p.y) : ctx.lineTo(p.x, p.y)));
    ctx.stroke();
    ctx.setLineDash([]);

    // Coastal wave foam curve
    ctx.strokeStyle = 'rgba(240, 250, 255, 0.44)';
    ctx.lineWidth = 2.6;
    const waveShift = Math.sin(timeSec * 1.8) * 6;
    ctx.beginPath();
    for (let wx = Math.max(0, camX - 40); wx <= Math.min(2100, camX + viewW + 40); wx += 28) {
      const wy = coastYAt(wx) + 18 + waveShift + Math.sin(wx * 0.02 + timeSec * 2) * 3;
      if (wx === Math.max(0, camX - 40)) ctx.moveTo(wx, wy);
      else ctx.lineTo(wx, wy);
    }
    ctx.stroke();

    // Silverveil Falls animated cascade & mist pool
    const fx = 2930;
    const fy = 560;
    if (fx > camX - 240 && fx < camX + viewW + 240 && fy > camY - 240 && fy < camY + viewH + 240) {
      ctx.fillStyle = '#6c7276';
      ctx.beginPath();
      ctx.ellipse(fx, fy - 42, 74, 24, 0, 0, Math.PI * 2);
      ctx.fill();
      for (let i = -3; i <= 3; i++) {
        const rx = fx + i * 11;
        const offset = (timeSec * 90 + i * 17) % 58;
        ctx.strokeStyle = 'rgba(225, 246, 255, 0.80)';
        ctx.lineWidth = 5;
        ctx.beginPath();
        ctx.moveTo(rx, fy - 35);
        ctx.lineTo(rx + Math.sin(timeSec * 4 + i) * 2, fy + 48);
        ctx.stroke();
        ctx.fillStyle = 'rgba(255,255,255,0.88)';
        ctx.beginPath();
        ctx.arc(rx, fy - 30 + offset, 3.5, 0, Math.PI * 2);
        ctx.fill();
      }
      for (let i = 0; i < 6; i++) {
        const ang = timeSec * 1.4 + i * 1.05;
        const r = 18 + Math.sin(timeSec * 2 + i) * 7;
        ctx.fillStyle = 'rgba(240, 250, 255, 0.45)';
        ctx.beginPath();
        ctx.arc(fx + Math.cos(ang) * 28, fy + 58 + Math.sin(ang) * 10, r, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    ctx.restore();
  }
}
