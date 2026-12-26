// Chunked terrain painter: silky vector-painted river, lake, coastline, highland ridges,
// multi-octave organic grass/biome shading, golden wheatfields, dirt roads, wildflowers,
// riverside reeds, and live animated water ripples & Silverveil Falls cascade.

import {
  WORLD_W,
  WORLD_H,
  RIVER_POINTS,
  BRIDGES,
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
    // 1. Rich multi-layered organic ground biome color field
    const step = 6;
    const cols = TILE_SIZE / step;
    const rows = TILE_SIZE / step;
    const img = ctx.createImageData(TILE_SIZE, TILE_SIZE);
    const data = img.data;

    for (let gy = 0; gy < rows; gy++) {
      const wy = oy + gy * step + 3;
      for (let gx = 0; gx < cols; gx++) {
        const wx = ox + gx * step + 3;

        const n1 = fbm2D(wx / 260, wy / 260, 3, 17);
        const n2 = valueNoise2D(wx / 68, wy / 68, 63);
        const n3 = valueNoise2D(wx / 24, wy / 24, 131);
        const elev = getElevation(wx, wy);

        // Whispering Pines forest moss blend NW
        const dForest = Math.hypot((wx - 940) / 1.1, (wy - 980) / 1.05);
        const forestBlend = Math.max(0, Math.min(1, 1 - (dForest - 450) / 290));

        // Layered meadow patches: warm sunlit clover vs lush deeper moss hollows
        const patch = Math.max(0, (n1 - 0.52) * 2.1);
        const hollow = Math.max(0, (0.45 - n1) * 1.9);
        let r = 84 + n1 * 42 + patch * 16 - hollow * 18 + (n2 - 0.5) * 18 + (n3 - 0.5) * 8 - forestBlend * 34;
        let g = 132 + n1 * 34 + patch * 14 - hollow * 16 + (n2 - 0.5) * 16 + (n3 - 0.5) * 8 - forestBlend * 22;
        let b = 62 + n1 * 15 - hollow * 8 + (n2 - 0.5) * 10 + (n3 - 0.5) * 6 - forestBlend * 4;

        // Warm golden-olive central valley meadows & farmlands
        if (wy > 1550 && wy < 2900 && wx > 1100 && wx < 2950) {
          r += 18 * n1 + 6 * n2;
          g += 12 * n1 + 3 * n2;
        }

        // Smooth rocky highland heather & granite blend in NE
        if (elev > 0.50) {
          const hb = Math.min(1, (elev - 0.50) / 0.28);
          const smooth = hb * hb * (3 - 2 * hb);
          const frost = elev > 0.80 ? Math.min(1, (elev - 0.80) / 0.18) * 24 : 0;
          const rockR = 112 + n1 * 30 + n2 * 16 + (n3 - 0.5) * 10 + frost;
          const rockG = 114 + n1 * 26 + n2 * 14 + (n3 - 0.5) * 10 + frost;
          const rockB = 110 + n1 * 22 + n2 * 14 + (n3 - 0.5) * 8 + frost * 1.15;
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

    const tileRng = createRng(((ox / TILE_SIZE) | 0) * 92821 + ((oy / TILE_SIZE) | 0) * 68917 + 13);

    // 1b. Soft painterly meadow patches & mossy ground variation for depth
    for (let i = 0; i < 24; i++) {
      const px = ox + tileRng() * TILE_SIZE;
      const py = oy + tileRng() * TILE_SIZE;
      if (py > coastYAt(px) - 35) continue;
      const elev = getElevation(px, py);
      const rx = 28 + tileRng() * 68;
      const ry = 18 + tileRng() * 44;
      const ang = tileRng() * Math.PI;
      if (elev > 0.62) {
        ctx.fillStyle = tileRng() < 0.5 ? 'rgba(84, 88, 94, 0.14)' : 'rgba(168, 174, 178, 0.11)';
      } else {
        ctx.fillStyle = tileRng() < 0.48
          ? 'rgba(148, 176, 78, 0.15)'
          : tileRng() < 0.82
            ? 'rgba(54, 96, 46, 0.14)'
            : 'rgba(138, 114, 72, 0.10)';
      }
      ctx.beginPath();
      ctx.ellipse(px, py, rx, ry, ang, 0, Math.PI * 2);
      ctx.fill();
    }

    // 2. Smooth vector highland rock terraces & hill contours
    this._drawHighlandContours(ctx);

    // 3. Smooth vector SW Ocean Bay (sand beach -> wet sand -> foam -> shallow -> deep)
    this._drawCoastlineVector(ctx, ox, oy);

    // 4. Smooth vector Mirror Lake SE (sand bank -> wet edge -> foam -> shallow -> deep)
    this._drawLakeVector(ctx);

    // 5. Smooth vector Ember River (sandbanks -> wet edge -> foam -> shallows -> deep channel)
    this._drawRiverVector(ctx);

    // 6. Golden textured wheatfields with tilled borders, waving stalk rows & poppies
    for (const wf of WHEAT_FIELDS) {
      if (wf.x + wf.w < ox - 50 || wf.x > ox + TILE_SIZE + 50 || wf.y + wf.h < oy - 50 || wf.y > oy + TILE_SIZE + 50) {
        continue;
      }
      this._drawWheatField(ctx, wf);
    }

    // 7. Village cobblestone plaza & Skycrest Summit Shrine carved stone sanctuary
    const village = LANDMARKS[0];
    if (Math.hypot(ox + TILE_SIZE / 2 - village.x, oy + TILE_SIZE / 2 - village.y) < 760) {
      const grad = ctx.createRadialGradient(village.x, village.y, 18, village.x, village.y, 178);
      grad.addColorStop(0, 'rgba(176, 158, 128, 0.90)');
      grad.addColorStop(0.68, 'rgba(156, 138, 110, 0.56)');
      grad.addColorStop(1, 'rgba(156, 138, 110, 0)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(village.x, village.y, 178, 0, Math.PI * 2);
      ctx.fill();

      // Individual warm village cobblestones around well & Hearth Hall
      const cobRng = createRng(4041);
      for (let i = 0; i < 120; i++) {
        const ang = cobRng() * Math.PI * 2;
        const rad = 24 + Math.sqrt(cobRng()) * 134;
        const cx = village.x + Math.cos(ang) * rad;
        const cy = village.y + Math.sin(ang) * rad;
        const rw = 5 + cobRng() * 5;
        const rh = 3.5 + cobRng() * 3;
        const shade = Math.floor(156 + cobRng() * 44);
        ctx.fillStyle = `rgba(${shade}, ${shade - 10}, ${shade - 26}, ${(0.45 + (1 - rad / 160) * 0.35).toFixed(2)})`;
        ctx.beginPath();
        ctx.ellipse(cx, cy, rw, rh, cobRng() * Math.PI, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = 'rgba(84, 70, 52, 0.24)';
        ctx.lineWidth = 0.8;
        ctx.stroke();
      }
    }

    const shrine = LANDMARKS[7];
    if (Math.hypot(ox + TILE_SIZE / 2 - shrine.x, oy + TILE_SIZE / 2 - shrine.y) < 680) {
      // Stepped carved stone summit dais with radial flagstone joints & inlaid compass markings
      ctx.fillStyle = 'rgba(28, 34, 42, 0.35)';
      ctx.beginPath();
      ctx.arc(shrine.x + 4, shrine.y - 3, 158, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#687178';
      ctx.beginPath();
      ctx.arc(shrine.x, shrine.y - 8, 154, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#8b949a';
      ctx.beginPath();
      ctx.arc(shrine.x, shrine.y - 8, 130, 0, Math.PI * 2);
      ctx.fill();

      // Radial stone masonry joints
      ctx.strokeStyle = 'rgba(54, 62, 68, 0.45)';
      ctx.lineWidth = 1.6;
      for (let i = 0; i < 16; i++) {
        const a = (i / 16) * Math.PI * 2;
        ctx.beginPath();
        ctx.moveTo(shrine.x + Math.cos(a) * 52, shrine.y - 8 + Math.sin(a) * 52);
        ctx.lineTo(shrine.x + Math.cos(a) * 152, shrine.y - 8 + Math.sin(a) * 152);
        ctx.stroke();
      }

      // Inner inlaid bronze ring & cardinal compass ticks
      ctx.strokeStyle = '#d4b87c';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(shrine.x, shrine.y - 8, 128, 0, Math.PI * 2);
      ctx.stroke();

      ctx.strokeStyle = 'rgba(218, 190, 124, 0.62)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(shrine.x, shrine.y - 8, 92, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(shrine.x, shrine.y - 8, 52, 0, Math.PI * 2);
      ctx.stroke();
    }

    // 8. Dirt roads: grassy verge -> warm ochre roadbed -> pale crown -> wagon ruts
    for (const road of ROADS) {
      this._strokeSmoothPath(ctx, road.points, road.width + 18, 'rgba(68, 90, 44, 0.42)');
      this._strokeSmoothPath(ctx, road.points, road.width + 5, 'rgba(138, 108, 70, 0.55)');
      this._strokeSmoothPath(ctx, road.points, road.width, '#bc996a');
      this._strokeSmoothPath(ctx, road.points, road.width * 0.68, '#d4b687');
      this._strokeSmoothPath(ctx, road.points, road.width * 0.28, 'rgba(156, 122, 78, 0.36)');
    }

    // 8b. Subtle road gravel speckles & shoulder stones
    for (let i = 0; i < 90; i++) {
      const px = ox + tileRng() * TILE_SIZE;
      const py = oy + tileRng() * TILE_SIZE;
      const rd = roadDistance(px, py);
      if (rd.dist <= rd.halfWidth + 5) {
        const rv = riverDistance(px, py);
        if (rv.dist < rv.halfWidth * 1.05) continue;
        ctx.fillStyle = tileRng() < 0.5 ? 'rgba(126, 98, 64, 0.42)' : 'rgba(235, 214, 176, 0.48)';
        ctx.beginPath();
        ctx.ellipse(px, py, 1.5 + tileRng() * 2.5, 1 + tileRng() * 1.6, tileRng() * 3, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // 9. Rich painted grass clumps, flower clusters, dirt speckles, stones & riverside reeds
    for (let i = 0; i < 290; i++) {
      const px = ox + tileRng() * TILE_SIZE;
      const py = oy + tileRng() * TILE_SIZE;
      if (py > coastYAt(px) - 18) continue;
      if (this._inWheatField(px, py, 12)) continue;
      const rd = roadDistance(px, py);
      if (rd.dist < rd.halfWidth + 5) continue;

      const rv = riverDistance(px, py);
      const lakeD = Math.hypot((px - LAKE.cx) / LAKE.rx, (py - LAKE.cy) / LAKE.ry);
      if (lakeD < 1.01 || rv.dist < rv.halfWidth * 1.01) continue;

      // Sandy bank pebbles & lush riverside reeds/cattails along water
      if (rv.dist < rv.halfWidth * 1.56 || (lakeD >= 1.01 && lakeD < 1.20)) {
        if (tileRng() < 0.45) {
          // Small smooth river stones on sandbank
          ctx.fillStyle = tileRng() < 0.5 ? 'rgba(128, 122, 108, 0.60)' : 'rgba(166, 156, 134, 0.55)';
          ctx.beginPath();
          ctx.ellipse(px, py, 2.5 + tileRng() * 3.5, 1.8 + tileRng() * 2, tileRng() * 3, 0, Math.PI * 2);
          ctx.fill();
        } else {
          // Multi-stem reed & cattail clump
          ctx.fillStyle = 'rgba(26, 52, 24, 0.25)';
          ctx.beginPath();
          ctx.ellipse(px + 2, py + 1, 7, 3, 0, 0, Math.PI * 2);
          ctx.fill();
          const blades = 3 + ((tileRng() * 3) | 0);
          for (let b = 0; b < blades; b++) {
            const bx = px + (b - 1.5) * 3.2;
            const lean = (b - 1.5) * 1.6 + (tileRng() - 0.5) * 2;
            const bh = 8 + tileRng() * 7;
            ctx.strokeStyle = b % 2 === 0 ? '#3f6e38' : '#588c48';
            ctx.lineWidth = 1.6;
            ctx.beginPath();
            ctx.moveTo(bx, py + 1);
            ctx.quadraticCurveTo(bx + lean * 0.5, py - bh * 0.55, bx + lean, py - bh);
            ctx.stroke();
            if (b === 1 && tileRng() < 0.52) {
              ctx.fillStyle = '#6c4226';
              ctx.beginPath();
              ctx.ellipse(bx + lean * 0.85, py - bh + 2, 1.8, 3.6, 0.1, 0, Math.PI * 2);
              ctx.fill();
            }
          }
        }
        continue;
      }

      const elev = getElevation(px, py);
      if (elev > 0.58) {
        // Highland slate stones, heather tufts & scree speckles
        if (tileRng() < 0.65) {
          ctx.fillStyle = tileRng() < 0.5 ? 'rgba(72, 78, 84, 0.56)' : 'rgba(148, 152, 150, 0.45)';
          ctx.beginPath();
          ctx.ellipse(px, py, 2.5 + tileRng() * 5.5, 1.6 + tileRng() * 2.8, tileRng() * 3, 0, Math.PI * 2);
          ctx.fill();
        } else {
          // Alpine heather / mossy tuft
          ctx.fillStyle = tileRng() < 0.5 ? 'rgba(116, 94, 126, 0.46)' : 'rgba(84, 108, 72, 0.48)';
          ctx.beginPath();
          ctx.arc(px, py, 3 + tileRng() * 2.5, 0, Math.PI * 2);
          ctx.fill();
        }
        continue;
      }

      const roll = tileRng();
      if (roll < 0.24) {
        // Wildflower cluster (3-5 tiny blossoms + green stems)
        const paletteRoll = tileRng();
        const petalCol = paletteRoll < 0.34
          ? '#fae06b' // buttercup
          : paletteRoll < 0.64
            ? '#f4f7ff' // daisy
            : paletteRoll < 0.84
              ? '#c9b4f2' // wild lavender
              : '#ef7a5c'; // meadow poppy
        ctx.fillStyle = 'rgba(46, 86, 36, 0.40)';
        ctx.beginPath();
        ctx.ellipse(px, py + 1.5, 6.5, 3.8, 0, 0, Math.PI * 2);
        ctx.fill();
        const count = 3 + ((tileRng() * 3) | 0);
        for (let f = 0; f < count; f++) {
          const fx = px + (tileRng() - 0.5) * 10;
          const fy = py + (tileRng() - 0.5) * 6;
          ctx.fillStyle = petalCol;
          ctx.beginPath();
          ctx.arc(fx, fy, 1.9 + tileRng() * 1.1, 0, Math.PI * 2);
          ctx.fill();
          if (petalCol === '#f4f7ff') {
            ctx.fillStyle = '#f2c744';
            ctx.beginPath();
            ctx.arc(fx, fy, 0.9, 0, Math.PI * 2);
            ctx.fill();
          }
        }
      } else if (roll < 0.36) {
        // Dirt speckles & small mossy field stones
        if (tileRng() < 0.55) {
          ctx.fillStyle = 'rgba(118, 96, 66, 0.36)';
          ctx.beginPath();
          ctx.ellipse(px, py, 2 + tileRng() * 3, 1.3 + tileRng() * 1.8, tileRng() * 3, 0, Math.PI * 2);
          ctx.fill();
        } else {
          ctx.fillStyle = 'rgba(112, 118, 108, 0.55)';
          ctx.beginPath();
          ctx.ellipse(px, py, 3 + tileRng() * 3, 2 + tileRng() * 1.8, 0.2, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = 'rgba(164, 170, 158, 0.45)';
          ctx.beginPath();
          ctx.ellipse(px - 0.8, py - 0.6, 1.6, 1.1, 0.2, 0, Math.PI * 2);
          ctx.fill();
        }
      } else {
        // Multi-blade curved meadow grass tuft
        ctx.strokeStyle = 'rgba(42, 78, 32, 0.48)';
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.moveTo(px - 2, py + 1);
        ctx.quadraticCurveTo(px - 4.5, py - 3, px - 5.5, py - 6.5);
        ctx.moveTo(px, py + 1);
        ctx.quadraticCurveTo(px + 0.5, py - 4, px + 1, py - 7.5);
        ctx.moveTo(px + 2.5, py + 1);
        ctx.quadraticCurveTo(px + 5, py - 2.5, px + 6, py - 5.8);
        ctx.stroke();
        // Sunlit blade highlight
        ctx.strokeStyle = 'rgba(156, 196, 86, 0.42)';
        ctx.lineWidth = 1.0;
        ctx.beginPath();
        ctx.moveTo(px + 0.4, py);
        ctx.lineTo(px + 1.4, py - 6.2);
        ctx.stroke();
      }
    }

    // 10. Lily pads & tiny water lilies along Mirror Lake edge
    if (ox + TILE_SIZE > LAKE.cx - LAKE.rx - 40 && ox < LAKE.cx + LAKE.rx + 40 && oy + TILE_SIZE > LAKE.cy - LAKE.ry - 40 && oy < LAKE.cy + LAKE.ry + 40) {
      for (let i = 0; i < 32; i++) {
        const ang = tileRng() * Math.PI * 2;
        const rad = 0.72 + tileRng() * 0.21;
        const px = LAKE.cx + Math.cos(ang) * LAKE.rx * rad;
        const py = LAKE.cy + Math.sin(ang) * LAKE.ry * rad;
        const r = 6 + tileRng() * 4.5;
        ctx.fillStyle = 'rgba(18, 48, 52, 0.28)';
        ctx.beginPath();
        ctx.arc(px + 1.5, py + 2, r, 0.2, Math.PI * 1.9);
        ctx.fill();
        ctx.fillStyle = '#478b4e';
        ctx.beginPath();
        ctx.arc(px, py, r, 0.2, Math.PI * 1.9);
        ctx.lineTo(px, py);
        ctx.closePath();
        ctx.fill();
        if (tileRng() < 0.28) {
          ctx.fillStyle = '#ffe5ea';
          ctx.beginPath();
          ctx.arc(px - 1, py - 1, 2.8, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = '#ffd65c';
          ctx.beginPath();
          ctx.arc(px - 1, py - 1, 1.1, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    }

    ctx.restore();
  }

  _drawWheatField(ctx, wf) {
    const rng = createRng(Math.floor(wf.x * 13 + wf.y * 7));
    ctx.save();
    ctx.translate(wf.x + wf.w / 2, wf.y + wf.h / 2);
    ctx.rotate(wf.angle);

    const hw = wf.w / 2;
    const hh = wf.h / 2;

    // Soft earthy border & tilled perimeter soil
    ctx.fillStyle = 'rgba(72, 54, 28, 0.34)';
    ctx.beginPath();
    ctx.roundRect(-hw - 5, -hh - 3, wf.w + 10, wf.h + 10, 12);
    ctx.fill();

    ctx.fillStyle = '#7e5c30';
    ctx.beginPath();
    ctx.roundRect(-hw - 2, -hh - 2, wf.w + 4, wf.h + 4, 10);
    ctx.fill();

    // Rich golden wheat base clipped to rounded field
    ctx.save();
    ctx.beginPath();
    ctx.roundRect(-hw + 3, -hh + 3, wf.w - 6, wf.h - 6, 7);
    ctx.clip();

    const baseGrad = ctx.createLinearGradient(-hw, -hh, hw, hh);
    baseGrad.addColorStop(0, '#c69338');
    baseGrad.addColorStop(0.5, '#d9ab48');
    baseGrad.addColorStop(1, '#ba8630');
    ctx.fillStyle = baseGrad;
    ctx.fillRect(-hw, -hh, wf.w, wf.h);

    // Organic wind-dappled golden/amber patches across the wheat
    for (let i = 0; i < 14; i++) {
      const px = -hw + rng() * wf.w;
      const py = -hh + rng() * wf.h;
      ctx.fillStyle = i % 2 === 0 ? 'rgba(248, 222, 128, 0.26)' : 'rgba(148, 100, 32, 0.22)';
      ctx.beginPath();
      ctx.ellipse(px, py, 28 + rng() * 52, 16 + rng() * 30, rng() * 0.6, 0, Math.PI * 2);
      ctx.fill();
    }

    // Layered furrow shadows & swaying individual wheat tuft strokes
    for (let sy = -hh + 7; sy < hh - 3; sy += 10) {
      // Soft furrow shadow
      ctx.fillStyle = 'rgba(128, 86, 26, 0.36)';
      ctx.fillRect(-hw + 4, sy + 2, wf.w - 8, 3);

      // Textured wheat stalks along each harvest row
      for (let sx = -hw + 6; sx < hw - 6; sx += 7) {
        const wave = Math.sin(sx * 0.045 + sy * 0.06) * 2.4;
        const jitter = (rng() - 0.5) * 3;
        const h = 6 + rng() * 4.5;
        ctx.strokeStyle = rng() < 0.45 ? '#ebd06b' : rng() < 0.8 ? '#d6a440' : '#f7e496';
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.moveTo(sx + jitter, sy + 3);
        ctx.quadraticCurveTo(sx + jitter + wave * 0.6, sy - h * 0.4, sx + jitter + wave + 2.2, sy - h);
        ctx.stroke();
      }
    }

    // Wild red poppies & blue cornflowers peeking along wheat edges
    for (let i = 0; i < 22; i++) {
      const edge = rng() < 0.65;
      const fx = edge
        ? (rng() < 0.5 ? -hw + 8 + rng() * 24 : hw - 8 - rng() * 24)
        : -hw + 20 + rng() * (wf.w - 40);
      const fy = -hh + 8 + rng() * (wf.h - 16);
      ctx.fillStyle = rng() < 0.68 ? '#de4d3a' : '#6a96e2';
      ctx.beginPath();
      ctx.arc(fx, fy, 2.2, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.restore();

    // Crisp weathered wooden/earth field edge stroke
    ctx.strokeStyle = 'rgba(98, 68, 30, 0.72)';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.roundRect(-hw + 2, -hh + 2, wf.w - 4, wf.h - 4, 8);
    ctx.stroke();

    ctx.restore();
  }

  _drawHighlandContours(ctx) {
    // Smooth terraced mountain rings around Skycrest Summit (3980, 760)
    const rings = [
      { rx: 860, ry: 680, fill: 'rgba(98, 104, 102, 0.16)', stroke: 'rgba(58, 66, 72, 0.30)' },
      { rx: 640, ry: 500, fill: 'rgba(112, 116, 114, 0.21)', stroke: 'rgba(54, 62, 68, 0.36)' },
      { rx: 430, ry: 340, fill: 'rgba(128, 132, 130, 0.24)', stroke: 'rgba(52, 60, 68, 0.40)' },
      { rx: 245, ry: 195, fill: 'rgba(156, 162, 166, 0.26)', stroke: 'rgba(202, 210, 214, 0.36)' },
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
    ctx.strokeStyle = 'rgba(72, 106, 48, 0.26)';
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
    drawBand(-56, '#d9c48e');
    drawBand(-8, '#bfa672'); // wet sand edge
    drawBand(4, '#e6f5f8');  // shoreline foam rim
    drawBand(10, '#4fa0b2');
    drawBand(60, '#2a668a');
  }

  _drawLakeVector(ctx) {
    ctx.fillStyle = '#d6c18b';
    ctx.beginPath();
    ctx.ellipse(LAKE.cx, LAKE.cy, LAKE.rx * 1.13, LAKE.ry * 1.13, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#bca470';
    ctx.beginPath();
    ctx.ellipse(LAKE.cx, LAKE.cy, LAKE.rx * 1.03, LAKE.ry * 1.03, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#4e9fb0';
    ctx.beginPath();
    ctx.ellipse(LAKE.cx, LAKE.cy, LAKE.rx, LAKE.ry, 0, 0, Math.PI * 2);
    ctx.fill();

    // Soft shoreline foam outline
    ctx.strokeStyle = 'rgba(232, 248, 252, 0.56)';
    ctx.lineWidth = 4;
    ctx.stroke();

    ctx.fillStyle = '#2d6c8f';
    ctx.beginPath();
    ctx.ellipse(LAKE.cx, LAKE.cy, LAKE.rx * 0.85, LAKE.ry * 0.85, 0, 0, Math.PI * 2);
    ctx.fill();

    // Subtle deep-water inner shade
    ctx.fillStyle = 'rgba(26, 68, 98, 0.35)';
    ctx.beginPath();
    ctx.ellipse(LAKE.cx + 18, LAKE.cy + 12, LAKE.rx * 0.56, LAKE.ry * 0.54, 0, 0, Math.PI * 2);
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
    // Grassy bank shadow -> warm sandbank -> wet sand -> foam edge -> shallow turquoise -> deep blue -> pale current
    strokeRiver(1.38, 'rgba(64, 92, 46, 0.35)');
    strokeRiver(1.28, '#d6c18c');
    strokeRiver(1.12, '#bfa570');
    strokeRiver(1.06, 'rgba(232, 248, 252, 0.72)');
    strokeRiver(1.01, '#4f9fb2');
    strokeRiver(0.76, '#2c6b8e');
    strokeRiver(0.46, '#235a7c');
    strokeRiver(0.22, 'rgba(176, 224, 240, 0.24)');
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

  /** Draw visible terrain tiles + animated water flow, sparkles, foam, wheat breeze & waterfall. */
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

    // Smooth curved animated river current ribbons (3 offset streams)
    const offsets = [
      { dx: -24, dash: [22, 34], speed: 34, alpha: 0.24, width: 2.0 },
      { dx: 0, dash: [30, 28], speed: 46, alpha: 0.36, width: 2.4 },
      { dx: 22, dash: [18, 36], speed: 30, alpha: 0.22, width: 1.8 },
    ];
    ctx.lineCap = 'round';
    for (const o of offsets) {
      ctx.strokeStyle = `rgba(224, 246, 255, ${o.alpha})`;
      ctx.lineWidth = o.width;
      ctx.setLineDash(o.dash);
      ctx.lineDashOffset = -timeSec * o.speed;
      ctx.beginPath();
      ctx.moveTo(RIVER_POINTS[0].x + o.dx, RIVER_POINTS[0].y);
      for (let i = 1; i < RIVER_POINTS.length - 1; i++) {
        const mx = (RIVER_POINTS[i].x + RIVER_POINTS[i + 1].x) * 0.5 + o.dx;
        const my = (RIVER_POINTS[i].y + RIVER_POINTS[i + 1].y) * 0.5;
        ctx.quadraticCurveTo(RIVER_POINTS[i].x + o.dx, RIVER_POINTS[i].y, mx, my);
      }
      const last = RIVER_POINTS[RIVER_POINTS.length - 1];
      ctx.lineTo(last.x + o.dx, last.y);
      ctx.stroke();
    }
    ctx.setLineDash([]);

    // Animated water sparkles & shoreline foam glints along visible river segments
    for (let i = 0; i < RIVER_POINTS.length - 1; i++) {
      const a = RIVER_POINTS[i];
      const b = RIVER_POINTS[i + 1];
      const minX = Math.min(a.x, b.x) - 140;
      const maxX = Math.max(a.x, b.x) + 140;
      const minY = Math.min(a.y, b.y) - 140;
      const maxY = Math.max(a.y, b.y) + 140;
      if (maxX < camX || minX > camX + viewW || maxY < camY || minY > camY + viewH) continue;

      const dx = b.x - a.x;
      const dy = b.y - a.y;
      const len = Math.hypot(dx, dy) || 1;
      const nx = -dy / len;
      const ny = dx / len;

      // Flowing water glints
      for (let k = 0; k < 7; k++) {
        const u = ((k / 7) + timeSec * 0.08 + i * 0.13) % 1;
        const lat = Math.sin(k * 2.7 + i * 1.9) * ((a.w + b.w) * 0.30);
        const sx = a.x + dx * u + nx * lat;
        const sy = a.y + dy * u + ny * lat;
        const tw = 0.5 + 0.5 * Math.sin(timeSec * 3.8 + k * 2.1 + i * 3.3);
        if (tw < 0.25) continue;
        const al = (tw - 0.25) * 0.85;
        ctx.fillStyle = `rgba(248, 252, 255, ${al.toFixed(3)})`;
        ctx.beginPath();
        ctx.ellipse(sx, sy, 4.5 * tw, 1.5, Math.atan2(dy, dx), 0, Math.PI * 2);
        ctx.fill();
        if (tw > 0.78) {
          ctx.fillStyle = `rgba(255, 250, 224, ${(al * 0.9).toFixed(3)})`;
          ctx.beginPath();
          ctx.arc(sx, sy, 2.0, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      // Soft pulsing shoreline foam streaks along both riverbanks
      for (const side of [-1, 1]) {
        const pulse = Math.sin(timeSec * 2.2 + i + side) * 2.2;
        const edgeW = (a.w + b.w) * 0.495 + pulse;
        ctx.strokeStyle = 'rgba(240, 252, 255, 0.34)';
        ctx.lineWidth = 2.2;
        ctx.setLineDash([12, 20]);
        ctx.lineDashOffset = -timeSec * 12 * side;
        ctx.beginPath();
        ctx.moveTo(a.x + nx * side * edgeW, a.y + ny * side * edgeW);
        ctx.lineTo(b.x + nx * side * edgeW, b.y + ny * side * edgeW);
        ctx.stroke();
      }
      ctx.setLineDash([]);
    }

    // Gentle foam wake downstream of timber bridges
    for (const br of BRIDGES) {
      if (br.x < camX - 200 || br.x > camX + viewW + 200 || br.y < camY - 200 || br.y > camY + viewH + 200) continue;
      ctx.save();
      ctx.translate(br.x, br.y);
      ctx.rotate(br.angle);
      for (const px of [-br.length * 0.32, br.length * 0.32]) {
        const r = 10 + Math.sin(timeSec * 3 + px) * 2.5;
        ctx.strokeStyle = 'rgba(235, 250, 255, 0.42)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(px, br.width * 0.52 + 4, r, 0.15, Math.PI - 0.15);
        ctx.stroke();
      }
      ctx.restore();
    }

    // Mirror Lake shimmering sparkles
    if (LAKE.cx + LAKE.rx > camX && LAKE.cx - LAKE.rx < camX + viewW && LAKE.cy + LAKE.ry > camY && LAKE.cy - LAKE.ry < camY + viewH) {
      for (let i = 0; i < 18; i++) {
        const ang = i * 2.399 + timeSec * 0.05;
        const rad = 0.2 + ((i * 0.37) % 0.65);
        const sx = LAKE.cx + Math.cos(ang) * LAKE.rx * rad;
        const sy = LAKE.cy + Math.sin(ang) * LAKE.ry * rad;
        const tw = 0.5 + 0.5 * Math.sin(timeSec * 3.1 + i * 1.7);
        ctx.fillStyle = `rgba(245, 252, 255, ${(tw * 0.62).toFixed(3)})`;
        ctx.beginPath();
        ctx.ellipse(sx, sy, 5 * tw, 1.6, 0, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // Subtle sunlit wind-wave sheen drifting across visible wheatfields
    for (const wf of WHEAT_FIELDS) {
      if (wf.x + wf.w < camX - 40 || wf.x > camX + viewW + 40 || wf.y + wf.h < camY - 40 || wf.y > camY + viewH + 40) continue;
      ctx.save();
      ctx.translate(wf.x + wf.w / 2, wf.y + wf.h / 2);
      ctx.rotate(wf.angle);
      ctx.beginPath();
      ctx.roundRect(-wf.w / 2 + 4, -wf.h / 2 + 4, wf.w - 8, wf.h - 8, 7);
      ctx.clip();
      const waveX = ((timeSec * 36 + wf.x) % (wf.w + 140)) - wf.w / 2 - 70;
      const g = ctx.createLinearGradient(waveX - 45, 0, waveX + 45, 0);
      g.addColorStop(0, 'rgba(255, 245, 190, 0)');
      g.addColorStop(0.5, 'rgba(255, 246, 196, 0.18)');
      g.addColorStop(1, 'rgba(255, 245, 190, 0)');
      ctx.fillStyle = g;
      ctx.fillRect(-wf.w / 2, -wf.h / 2, wf.w, wf.h);
      ctx.restore();
    }

    // Coastal wave foam curves (double layered)
    const waveShift = Math.sin(timeSec * 1.8) * 6;
    for (let layer = 0; layer < 2; layer++) {
      ctx.strokeStyle = layer === 0 ? 'rgba(242, 252, 255, 0.50)' : 'rgba(220, 244, 252, 0.28)';
      ctx.lineWidth = layer === 0 ? 2.8 : 2.0;
      ctx.beginPath();
      const startWx = Math.max(0, camX - 40);
      for (let wx = startWx; wx <= Math.min(2100, camX + viewW + 40); wx += 26) {
        const wy = coastYAt(wx) + 14 + layer * 18 + waveShift * (1 - layer * 0.4) + Math.sin(wx * 0.022 + timeSec * 2 + layer) * 3;
        if (wx === startWx) ctx.moveTo(wx, wy);
        else ctx.lineTo(wx, wy);
      }
      ctx.stroke();
    }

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
