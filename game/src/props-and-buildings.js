// Depth-sorted world structures & props: bridges, harbour pier & moored boats,
// tended gardens, detailed cottages with shaded shingled roofs, varied warm windows
// & curling chimney smoke, stable, lighthouse, turning windmill, ruined watchtower,
// standing stones, Summit Shrine & Great Lantern, braziers, campfires, crates/barrels/carts,
// ember shards, lamp posts with glow pools, fences, haystacks, rocks, bushes & varied trees.

import { BRIDGES, POINTS_OF_INTEREST } from './world-layout.js';

/** Draw bridges, piers, boats, tended gardens, fences, and village well underneath characters. */
export function drawGroundStructures(ctx, props, timeSec, camX, camY, viewW, viewH, lightStrength = 0.2) {
  ctx.save();
  ctx.translate(-camX, -camY);

  // Tended village & farm garden patches (vegetable beds & flower plots)
  if (props.gardens) {
    for (const g of props.gardens) {
      if (g.x + g.w < camX - 40 || g.x > camX + viewW + 40 || g.y + g.h < camY - 40 || g.y > camY + viewH + 40) continue;
      // Timber garden frame & rich tilled soil
      ctx.fillStyle = 'rgba(20, 24, 16, 0.24)';
      ctx.fillRect(g.x - 1, g.y + 2, g.w + 4, g.h + 3);
      ctx.fillStyle = '#6c4d30';
      ctx.fillRect(g.x - 2, g.y - 2, g.w + 4, g.h + 4);
      ctx.fillStyle = '#533b25';
      ctx.fillRect(g.x, g.y, g.w, g.h);

      // Soil rows & crops/flowers
      const rows = Math.max(2, Math.floor(g.h / 9));
      for (let r = 0; r < rows; r++) {
        const ry = g.y + 5 + r * ((g.h - 10) / Math.max(1, rows - 1));
        ctx.fillStyle = '#3f2b1a';
        ctx.fillRect(g.x + 3, ry - 2, g.w - 6, 4);
        for (let cx = g.x + 7; cx < g.x + g.w - 5; cx += 9) {
          if (g.kind === 'veg') {
            ctx.fillStyle = (cx + r) % 2 === 0 ? '#558c44' : '#6ca852';
            ctx.beginPath();
            ctx.arc(cx, ry, 3.6, 0, Math.PI * 2);
            ctx.fill();
            ctx.fillStyle = '#97cc6e';
            ctx.beginPath();
            ctx.arc(cx - 1, ry - 1, 1.5, 0, Math.PI * 2);
            ctx.fill();
          } else {
            ctx.fillStyle = '#477a3c';
            ctx.beginPath();
            ctx.arc(cx, ry, 3.4, 0, Math.PI * 2);
            ctx.fill();
            ctx.fillStyle = (cx + r * 3) % 3 === 0 ? '#f7b944' : (cx + r) % 2 === 0 ? '#ea6f7c' : '#d2b4f8';
            ctx.beginPath();
            ctx.arc(cx + 0.5, ry - 0.8, 2.0, 0, Math.PI * 2);
            ctx.fill();
          }
        }
      }
    }
  }

  // Harbour wooden pier (SW cove)
  if (960 < camX + viewW && 1320 > camX && 2890 < camY + viewH && 3020 > camY) {
    ctx.fillStyle = 'rgba(14, 30, 44, 0.36)';
    ctx.fillRect(982, 2920, 318, 66);
    ctx.fillStyle = '#8b623f';
    ctx.fillRect(980, 2912, 316, 60);
    // Alternating plank shades
    for (let px = 984, i = 0; px < 1292; px += 14, i++) {
      ctx.fillStyle = i % 2 === 0 ? 'rgba(255, 224, 180, 0.08)' : 'rgba(42, 24, 12, 0.12)';
      ctx.fillRect(px, 2912, 12, 60);
      ctx.strokeStyle = '#5c3f26';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(px, 2912);
      ctx.lineTo(px, 2972);
      ctx.stroke();
    }
    // Side stringer rails & mooring bollards
    ctx.fillStyle = '#68472b';
    ctx.fillRect(980, 2912, 316, 5);
    ctx.fillRect(980, 2967, 316, 5);
    for (let px = 1005; px <= 1275; px += 65) {
      ctx.fillStyle = '#3f2918';
      ctx.beginPath();
      ctx.arc(px, 2916, 5.5, 0, Math.PI * 2);
      ctx.arc(px, 2968, 5.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#8a6242';
      ctx.beginPath();
      ctx.arc(px - 1, 2915, 2.5, 0, Math.PI * 2);
      ctx.arc(px - 1, 2967, 2.5, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // Moored wooden boats gently bobbing
  for (const boat of props.boats) {
    if (boat.x < camX - 80 || boat.x > camX + viewW + 80 || boat.y < camY - 80 || boat.y > camY + viewH + 80) continue;
    const bob = Math.sin(timeSec * 2 + boat.x * 0.05) * 2.5;
    ctx.save();
    ctx.translate(boat.x, boat.y + bob);
    ctx.rotate(boat.angle + Math.sin(timeSec * 1.4 + boat.x) * 0.04);
    ctx.fillStyle = 'rgba(10, 24, 38, 0.34)';
    ctx.beginPath();
    ctx.ellipse(2, 6, 32, 13, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#7b4f2e';
    ctx.beginPath();
    ctx.moveTo(-31, 0);
    ctx.quadraticCurveTo(0, -15, 31, 0);
    ctx.quadraticCurveTo(0, 15, -31, 0);
    ctx.fill();
    ctx.fillStyle = '#9c6c45';
    ctx.beginPath();
    ctx.moveTo(-25, 0);
    ctx.quadraticCurveTo(0, -11, 25, 0);
    ctx.quadraticCurveTo(0, 11, -25, 0);
    ctx.fill();
    ctx.fillStyle = '#c09060';
    ctx.fillRect(-14, -7, 5, 14);
    ctx.fillRect(6, -7, 5, 14);
    ctx.restore();
  }

  // Timber & stone bridges spanning Ember River
  for (const b of BRIDGES) {
    if (b.x < camX - 240 || b.x > camX + viewW + 240 || b.y < camY - 240 || b.y > camY + viewH + 240) continue;
    ctx.save();
    ctx.translate(b.x, b.y);
    ctx.rotate(b.angle);

    // Bridge shadow on water
    ctx.fillStyle = 'rgba(10, 24, 38, 0.38)';
    ctx.fillRect(-b.length / 2, -b.width / 2 + 12, b.length, b.width);

    // Stone abutments & mid-span piers
    ctx.fillStyle = '#7d7c74';
    ctx.fillRect(-b.length / 2 - 12, -b.width / 2 - 7, 26, b.width + 14);
    ctx.fillRect(b.length / 2 - 14, -b.width / 2 - 7, 26, b.width + 14);
    ctx.fillStyle = '#9c9b92';
    ctx.fillRect(-b.length / 2 - 10, -b.width / 2 - 5, 22, b.width + 10);
    ctx.fillRect(b.length / 2 - 12, -b.width / 2 - 5, 22, b.width + 10);

    // Timber bridge deck with weathered alternating plank shading
    ctx.fillStyle = '#9c724a';
    ctx.fillRect(-b.length / 2, -b.width / 2, b.length, b.width);

    for (let x = -b.length / 2 + 2, idx = 0; x < b.length / 2 - 4; x += 12, idx++) {
      ctx.fillStyle = idx % 3 === 0 ? 'rgba(240, 206, 158, 0.14)' : idx % 2 === 0 ? 'rgba(58, 36, 20, 0.14)' : 'rgba(182, 134, 86, 0.08)';
      ctx.fillRect(x, -b.width / 2 + 3, 10, b.width - 6);
      ctx.strokeStyle = '#65452b';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(x, -b.width / 2 + 2);
      ctx.lineTo(x, b.width / 2 - 2);
      ctx.stroke();
      // Iron nail studs
      ctx.fillStyle = 'rgba(42, 28, 18, 0.55)';
      ctx.fillRect(x + 4, -b.width / 2 + 8, 2, 2);
      ctx.fillRect(x + 4, b.width / 2 - 10, 2, 2);
    }

    // Subtle worn central wheel-path sheen across bridge
    ctx.fillStyle = 'rgba(235, 205, 160, 0.16)';
    ctx.fillRect(-b.length / 2, -b.width * 0.24, b.length, b.width * 0.48);

    // Wooden side railings with highlight & stone posts
    ctx.fillStyle = '#583a22';
    ctx.fillRect(-b.length / 2, -b.width / 2 - 5, b.length, 8);
    ctx.fillRect(-b.length / 2, b.width / 2 - 3, b.length, 8);
    ctx.fillStyle = '#8b6340';
    ctx.fillRect(-b.length / 2, -b.width / 2 - 4, b.length, 2.5);
    ctx.fillRect(-b.length / 2, b.width / 2 - 2, b.length, 2.5);

    for (let i = 0; i <= 4; i++) {
      const x = -b.length / 2 + (b.length * i) / 4;
      ctx.fillStyle = '#86847b';
      ctx.fillRect(x - 6, -b.width / 2 - 8, 12, 13);
      ctx.fillRect(x - 6, b.width / 2 - 5, 12, 13);
      ctx.fillStyle = '#c4c0b4';
      ctx.fillRect(x - 4, -b.width / 2 - 6, 8, 8);
      ctx.fillRect(x - 4, b.width / 2 - 3, 8, 8);

      // Warm iron bridge lanterns on the end pillars
      if ((i === 0 || i === 4) && lightStrength > 0.16) {
        const pulse = 0.88 + Math.sin(timeSec * 5 + x) * 0.12;
        for (const py of [-b.width / 2 - 2, b.width / 2 + 1]) {
          const glow = ctx.createRadialGradient(x, py, 2, x, py, 28 * pulse);
          glow.addColorStop(0, `rgba(255, 224, 132, ${(0.72 * lightStrength).toFixed(3)})`);
          glow.addColorStop(1, 'rgba(255, 184, 72, 0)');
          ctx.fillStyle = glow;
          ctx.beginPath();
          ctx.arc(x, py, 28 * pulse, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = '#fff0b2';
          ctx.beginPath();
          ctx.arc(x, py, 3.2, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    }
    ctx.restore();
  }

  // Wooden pasture & field double-rail fences
  for (const f of props.fences) {
    // Fence shadow
    ctx.strokeStyle = 'rgba(18, 26, 16, 0.24)';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(f.x1 + 2, f.y1 + 4);
    ctx.lineTo(f.x2 + 2, f.y2 + 4);
    ctx.stroke();

    // Lower & upper rail
    ctx.strokeStyle = '#6c492d';
    ctx.lineWidth = 3.2;
    ctx.beginPath();
    ctx.moveTo(f.x1, f.y1 + 1);
    ctx.lineTo(f.x2, f.y2 + 1);
    ctx.stroke();
    ctx.strokeStyle = '#8b623f';
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.moveTo(f.x1, f.y1 - 4);
    ctx.lineTo(f.x2, f.y2 - 4);
    ctx.stroke();

    const dist = Math.hypot(f.x2 - f.x1, f.y2 - f.y1);
    const steps = Math.max(2, Math.round(dist / 26));
    for (let i = 0; i <= steps; i++) {
      const px = f.x1 + ((f.x2 - f.x1) * i) / steps;
      const py = f.y1 + ((f.y2 - f.y1) * i) / steps;
      ctx.fillStyle = '#523620';
      ctx.fillRect(px - 2.6, py - 8, 5.2, 12);
      ctx.fillStyle = '#9a714c';
      ctx.fillRect(px - 1.8, py - 8, 3.6, 2.5);
    }
  }

  // Village well with stone masonry & tiled roof
  const well = POINTS_OF_INTEREST.villageWell;
  if (well.x > camX - 60 && well.x < camX + viewW + 60 && well.y > camY - 60 && well.y < camY + viewH + 60) {
    ctx.fillStyle = 'rgba(14, 18, 22, 0.30)';
    ctx.beginPath();
    ctx.ellipse(well.x + 4, well.y + 7, 24, 17, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#7c7b74';
    ctx.beginPath();
    ctx.arc(well.x, well.y, 19, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#a2a096';
    ctx.beginPath();
    ctx.arc(well.x, well.y - 1, 16.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#2d627c';
    ctx.beginPath();
    ctx.arc(well.x, well.y, 11, 0, Math.PI * 2);
    ctx.fill();
    // Water glint in well
    ctx.fillStyle = 'rgba(205, 240, 255, 0.55)';
    ctx.beginPath();
    ctx.arc(well.x - 3, well.y - 2, 3, 0, Math.PI * 2);
    ctx.fill();
    // Wooden posts & crossbeam
    ctx.strokeStyle = '#5e3f25';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(well.x - 16, well.y);
    ctx.lineTo(well.x - 16, well.y - 23);
    ctx.lineTo(well.x + 16, well.y - 23);
    ctx.lineTo(well.x + 16, well.y);
    ctx.stroke();
    // Shingled well canopy
    ctx.fillStyle = '#8b402c';
    ctx.beginPath();
    ctx.moveTo(well.x - 23, well.y - 20);
    ctx.lineTo(well.x, well.y - 36);
    ctx.lineTo(well.x + 23, well.y - 20);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#582518';
    ctx.lineWidth = 1.6;
    ctx.stroke();
  }

  ctx.restore();
}

/** Collect all depth-sorted world drawables (buildings, trees, bushes, rocks, props, campfires, etc.). */
export function collectPropRenderables(props, questState, timeSec, lightStrength, camX, camY, viewW, viewH) {
  const list = [];
  const pad = 175;
  const inView = (x, y) => x >= camX - pad && x <= camX + viewW + pad && y >= camY - pad && y <= camY + viewH + pad;

  for (const b of props.buildings) {
    if (!inView(b.x, b.y)) continue;
    list.push({
      y: b.y + b.h * 0.35,
      draw: (ctx) => drawBuilding(ctx, b, timeSec, lightStrength, questState),
    });
  }

  for (const t of props.trees) {
    if (!inView(t.x, t.y)) continue;
    list.push({
      y: t.y + t.r * 0.35,
      draw: (ctx) => drawTree(ctx, t, timeSec),
    });
  }

  if (props.bushes) {
    for (const bu of props.bushes) {
      if (!inView(bu.x, bu.y)) continue;
      list.push({
        y: bu.y + bu.r * 0.35,
        draw: (ctx) => drawBush(ctx, bu, timeSec),
      });
    }
  }

  for (const r of props.rocks) {
    if (!inView(r.x, r.y)) continue;
    list.push({
      y: r.y + r.r * 0.25,
      draw: (ctx) => drawRock(ctx, r),
    });
  }

  for (const s of props.stones) {
    if (!inView(s.x, s.y)) continue;
    list.push({
      y: s.y + 8,
      draw: (ctx) => drawStandingStone(ctx, s, timeSec),
    });
  }

  for (const h of props.haystacks) {
    if (!inView(h.x, h.y)) continue;
    list.push({
      y: h.y + 12,
      draw: (ctx) => drawHaystack(ctx, h),
    });
  }

  if (props.villageProps) {
    for (const vp of props.villageProps) {
      if (!inView(vp.x, vp.y)) continue;
      list.push({
        y: vp.y + 8,
        draw: (ctx) => drawVillageProp(ctx, vp),
      });
    }
  }

  if (props.campfires) {
    for (const cf of props.campfires) {
      if (!inView(cf.x, cf.y)) continue;
      list.push({
        y: cf.y + 6,
        draw: (ctx) => drawCampfire(ctx, cf, timeSec, lightStrength),
      });
    }
  }

  for (const lp of props.lampPosts) {
    if (!inView(lp.x, lp.y)) continue;
    list.push({
      y: lp.y + 4,
      draw: (ctx) => drawLampPost(ctx, lp, lightStrength, timeSec),
    });
  }

  for (const br of questState.braziers) {
    if (!inView(br.x, br.y)) continue;
    list.push({
      y: br.y + 8,
      draw: (ctx) => drawBrazier(ctx, br, timeSec),
    });
  }

  for (const sh of questState.shards) {
    if (sh.collected || !inView(sh.x, sh.y)) continue;
    list.push({
      y: sh.y + 4,
      draw: (ctx) => drawEmberShard(ctx, sh, timeSec),
    });
  }

  return list;
}

function shadeHex(hex, amount) {
  const num = parseInt(hex.slice(1), 16);
  const r = Math.max(0, Math.min(255, ((num >> 16) & 255) + amount));
  const g = Math.max(0, Math.min(255, ((num >> 8) & 255) + amount));
  const b = Math.max(0, Math.min(255, (num & 255) + amount));
  return `rgb(${r},${g},${b})`;
}

function drawBuilding(ctx, b, timeSec, lightStrength, questState) {
  ctx.save();
  ctx.translate(b.x, b.y);

  if (b.type === 'lighthouse') {
    // Rotating warm lighthouse beacon beam
    const beamAngle = timeSec * 0.55 + 0.6;
    ctx.save();
    ctx.translate(0, -68);
    ctx.rotate(beamAngle);
    const beamGrad = ctx.createLinearGradient(0, 0, 340, 0);
    const ba = 0.24 + lightStrength * 0.30;
    beamGrad.addColorStop(0, `rgba(255, 234, 154, ${ba.toFixed(3)})`);
    beamGrad.addColorStop(1, 'rgba(255, 234, 154, 0)');
    ctx.fillStyle = beamGrad;
    ctx.beginPath();
    ctx.moveTo(0, -9);
    ctx.lineTo(340, -72);
    ctx.lineTo(340, 72);
    ctx.lineTo(0, 9);
    ctx.closePath();
    ctx.fill();
    ctx.restore();

    // Soft elliptical ground shadow
    ctx.fillStyle = 'rgba(14, 20, 28, 0.36)';
    ctx.beginPath();
    ctx.ellipse(12, 16, 46, 26, 0.14, 0, Math.PI * 2);
    ctx.fill();

    // Stone masonry base
    ctx.fillStyle = '#aca89c';
    ctx.beginPath();
    ctx.arc(0, 4, 34, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#cfcabd';
    ctx.beginPath();
    ctx.arc(-2, 2, 30, 0, Math.PI * 2);
    ctx.fill();

    // Tapered striped tower with subtle cylindrical shading
    const bands = [
      { y: -8, w: 26, c: '#ece7dc' },
      { y: -24, w: 23, c: '#b83c2f' },
      { y: -40, w: 20, c: '#ece7dc' },
      { y: -56, w: 17, c: '#b83c2f' },
    ];
    for (const band of bands) {
      ctx.fillStyle = band.c;
      ctx.fillRect(-band.w, band.y - 16, band.w * 2, 18);
      ctx.fillStyle = 'rgba(24, 18, 22, 0.18)';
      ctx.fillRect(band.w * 0.3, band.y - 16, band.w * 0.7, 18);
    }
    // Arched door at base
    ctx.fillStyle = '#4e331f';
    ctx.beginPath();
    ctx.roundRect(-7, -8, 14, 16, [6, 6, 0, 0]);
    ctx.fill();

    // Iron lantern gallery & glowing lamp room
    ctx.fillStyle = '#2d3740';
    ctx.fillRect(-20, -75, 40, 7);
    ctx.fillStyle = '#ffdf7e';
    ctx.fillRect(-13, -89, 26, 15);
    ctx.strokeStyle = '#333d45';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(-13, -89, 26, 15);
    ctx.beginPath();
    ctx.moveTo(0, -89);
    ctx.lineTo(0, -74);
    ctx.stroke();

    // Conical copper-red dome & finial
    ctx.fillStyle = '#9a3126';
    ctx.beginPath();
    ctx.moveTo(-19, -89);
    ctx.lineTo(0, -108);
    ctx.lineTo(19, -89);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#e0b85c';
    ctx.beginPath();
    ctx.arc(0, -110, 3, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    return;
  }

  if (b.type === 'windmill') {
    // Soft ground shadow
    ctx.fillStyle = 'rgba(16, 22, 24, 0.32)';
    ctx.beginPath();
    ctx.ellipse(14, 18, 52, 28, 0.12, 0, Math.PI * 2);
    ctx.fill();

    // Stone plinth & tapered cream-stone mill tower
    ctx.fillStyle = '#8b8579';
    ctx.beginPath();
    ctx.ellipse(0, 18, 36, 12, 0, 0, Math.PI * 2);
    ctx.fill();

    const bodyGrad = ctx.createLinearGradient(-34, 0, 34, 0);
    bodyGrad.addColorStop(0, '#e3d8c2');
    bodyGrad.addColorStop(0.58, '#d4c5aa');
    bodyGrad.addColorStop(1, '#afa088');
    ctx.fillStyle = bodyGrad;
    ctx.beginPath();
    ctx.moveTo(-35, 18);
    ctx.lineTo(-22, -54);
    ctx.lineTo(22, -54);
    ctx.lineTo(35, 18);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#6f5c45';
    ctx.lineWidth = 2.2;
    ctx.stroke();

    // Subtle stone masonry bands & timber cross-band
    ctx.strokeStyle = 'rgba(116, 98, 76, 0.36)';
    ctx.lineWidth = 1.3;
    for (let my = -38; my <= 6; my += 14) {
      const half = 24 + ((my + 54) / 72) * 10;
      ctx.beginPath();
      ctx.moveTo(-half + 2, my);
      ctx.lineTo(half - 2, my);
      ctx.stroke();
    }
    ctx.fillStyle = '#6c492d';
    ctx.fillRect(-25, -46, 50, 4);

    // Arched oak doorway with stone threshold & window with shutters
    ctx.fillStyle = '#9a9386';
    ctx.fillRect(-13, 16, 26, 5);
    ctx.fillStyle = '#563720';
    ctx.beginPath();
    ctx.roundRect(-10, -4, 20, 22, [8, 8, 0, 0]);
    ctx.fill();
    ctx.fillStyle = '#d9ae54';
    ctx.beginPath();
    ctx.arc(5, 8, 1.8, 0, Math.PI * 2);
    ctx.fill();

    // Shuttered loft window
    ctx.fillStyle = '#5a3d26';
    ctx.fillRect(-12, -33, 5, 13);
    ctx.fillRect(7, -33, 5, 13);
    ctx.fillStyle = lightStrength > 0.25 ? '#ffd46a' : '#4a6478';
    ctx.fillRect(-7, -32, 14, 11);
    ctx.strokeStyle = '#4a301c';
    ctx.lineWidth = 1.2;
    ctx.strokeRect(-7, -32, 14, 11);
    ctx.beginPath();
    ctx.moveTo(0, -32);
    ctx.lineTo(0, -21);
    ctx.stroke();

    // Shingled conical roof cap with ridge shade
    ctx.fillStyle = '#6e3f27';
    ctx.beginPath();
    ctx.moveTo(-31, -50);
    ctx.lineTo(0, -82);
    ctx.lineTo(31, -50);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = 'rgba(255, 224, 182, 0.16)';
    ctx.beginPath();
    ctx.moveTo(-29, -50);
    ctx.lineTo(0, -82);
    ctx.lineTo(4, -50);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#462615';
    ctx.lineWidth = 2;
    ctx.stroke();

    // Turning 4-blade timber & latticed linen sails
    ctx.save();
    ctx.translate(0, -44);
    ctx.rotate(timeSec * 0.72);
    for (let i = 0; i < 4; i++) {
      ctx.rotate(Math.PI / 2);
      ctx.strokeStyle = '#52341e';
      ctx.lineWidth = 4.2;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(68, 0);
      ctx.stroke();
      ctx.fillStyle = 'rgba(248, 239, 216, 0.92)';
      ctx.fillRect(14, 2, 50, 14);
      ctx.strokeStyle = '#8b6a46';
      ctx.lineWidth = 1.2;
      ctx.strokeRect(14, 2, 50, 14);
      // Lattice sail cross-ribs
      for (let sx = 24; sx < 60; sx += 11) {
        ctx.beginPath();
        ctx.moveTo(sx, 2);
        ctx.lineTo(sx, 16);
        ctx.stroke();
      }
      ctx.beginPath();
      ctx.moveTo(14, 9);
      ctx.lineTo(64, 9);
      ctx.stroke();
    }
    ctx.fillStyle = '#3f2614';
    ctx.beginPath();
    ctx.arc(0, 0, 7.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#c89e4e';
    ctx.beginPath();
    ctx.arc(0, 0, 3, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // Brass bell hanging on timber bracket beside mill porch
    const bellSwing = questState.windmillBellRung ? Math.sin(timeSec * 9) * 0.25 : 0;
    ctx.strokeStyle = '#5a3b22';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(28, 4);
    ctx.lineTo(40, 4);
    ctx.lineTo(40, 10);
    ctx.stroke();
    ctx.save();
    ctx.translate(40, 12);
    ctx.rotate(bellSwing);
    ctx.fillStyle = '#dfae42';
    ctx.beginPath();
    ctx.arc(0, 0, 7.5, Math.PI, 0);
    ctx.lineTo(9, 9);
    ctx.lineTo(-9, 9);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#fff0a6';
    ctx.fillRect(-3, 0, 2.5, 6);
    ctx.restore();

    ctx.restore();
    return;
  }

  if (b.type === 'ruin') {
    ctx.fillStyle = 'rgba(16, 20, 26, 0.34)';
    ctx.beginPath();
    ctx.ellipse(9, 14, 48, 28, 0, 0, Math.PI * 2);
    ctx.fill();
    // Broken stone watchtower walls with inner shadow
    ctx.fillStyle = '#7b7f84';
    ctx.beginPath();
    ctx.arc(0, 0, 39, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#52575c';
    ctx.beginPath();
    ctx.arc(0, 0, 26, 0, Math.PI * 2);
    ctx.fill();
    // Jagged crenellated stonework + clinging moss
    ctx.fillStyle = '#979b9e';
    ctx.fillRect(-37, -36, 22, 36);
    ctx.fillRect(14, -46, 23, 46);
    ctx.fillStyle = '#b4b7b8';
    ctx.fillRect(-37, -36, 22, 5);
    ctx.fillRect(14, -46, 23, 5);
    ctx.fillStyle = '#557842';
    ctx.beginPath();
    ctx.arc(-26, -32, 8.5, 0, Math.PI * 2);
    ctx.arc(24, -44, 7.5, 0, Math.PI * 2);
    ctx.arc(16, -24, 5.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    return;
  }

  if (b.type === 'shrine') {
    const lit = questState.greatLanternLit;
    // Soft stone arch ground shadow
    ctx.fillStyle = 'rgba(12, 18, 28, 0.42)';
    ctx.beginPath();
    ctx.ellipse(0, 14, 74, 26, 0, 0, Math.PI * 2);
    ctx.fill();

    // Twin carved stone pillars with bronze trim
    ctx.fillStyle = '#748188';
    ctx.fillRect(-64, -64, 18, 66);
    ctx.fillRect(46, -64, 18, 66);
    ctx.fillStyle = '#9aa6ac';
    ctx.fillRect(-64, -64, 6, 66);
    ctx.fillRect(46, -64, 6, 66);
    ctx.fillStyle = '#c8a454';
    ctx.fillRect(-66, -16, 22, 4);
    ctx.fillRect(44, -16, 22, 4);

    // Curved sanctuary lintel roof with snow/frost highlight & bronze eaves
    ctx.fillStyle = '#39505d';
    ctx.beginPath();
    ctx.moveTo(-82, -60);
    ctx.quadraticCurveTo(0, -88, 82, -60);
    ctx.lineTo(70, -45);
    ctx.quadraticCurveTo(0, -64, -70, -45);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#dfb55c';
    ctx.lineWidth = 2.6;
    ctx.stroke();

    // Hanging golden prayer lanterns under eaves
    for (const hx of [-46, 46]) {
      const sway = Math.sin(timeSec * 2 + hx) * 1.5;
      ctx.strokeStyle = '#c9a24c';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(hx, -51);
      ctx.lineTo(hx + sway, -38);
      ctx.stroke();
      ctx.fillStyle = lit ? '#ffdf82' : '#7b8a92';
      ctx.beginPath();
      ctx.arc(hx + sway, -35, 4, 0, Math.PI * 2);
      ctx.fill();
    }

    // Central Great Lantern carved pedestal
    ctx.fillStyle = '#8b9499';
    ctx.beginPath();
    ctx.arc(0, 14, 26, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#aeb6ba';
    ctx.beginPath();
    ctx.arc(0, 12, 20, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#424b52';
    ctx.fillRect(-14, -26, 28, 36);

    // Great Lantern crystal chamber
    if (lit) {
      const pulse = 1 + Math.sin(timeSec * 4.5) * 0.08;
      // Radiant light beams behind Great Lantern
      ctx.save();
      ctx.translate(0, -14);
      ctx.rotate(timeSec * 0.18);
      for (let i = 0; i < 8; i++) {
        ctx.rotate(Math.PI / 4);
        const rayGrad = ctx.createLinearGradient(0, 0, 115 * pulse, 0);
        rayGrad.addColorStop(0, 'rgba(255, 240, 170, 0.34)');
        rayGrad.addColorStop(1, 'rgba(255, 200, 90, 0)');
        ctx.fillStyle = rayGrad;
        ctx.beginPath();
        ctx.moveTo(0, -4);
        ctx.lineTo(115 * pulse, -14);
        ctx.lineTo(115 * pulse, 14);
        ctx.lineTo(0, 4);
        ctx.closePath();
        ctx.fill();
      }
      ctx.restore();

      const g = ctx.createRadialGradient(0, -14, 5, 0, -14, 134 * pulse);
      g.addColorStop(0, 'rgba(255, 252, 222, 1)');
      g.addColorStop(0.28, 'rgba(255, 208, 102, 0.78)');
      g.addColorStop(0.65, 'rgba(255, 162, 52, 0.28)');
      g.addColorStop(1, 'rgba(255, 150, 42, 0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(0, -14, 134 * pulse, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#fff9d6';
      ctx.fillRect(-11, -25, 22, 23);

      // Rising swirling golden embers
      for (let i = 0; i < 16; i++) {
        const p = (timeSec * 0.36 + i * 0.0625) % 1;
        const ey = -26 - p * 98;
        const ex = Math.sin(timeSec * 2.4 + i * 1.7) * (12 + p * 22);
        ctx.fillStyle = `rgba(255, 234, 146, ${((1 - p) * 0.95).toFixed(3)})`;
        ctx.beginPath();
        ctx.arc(ex, ey, 3.0 * (1 - p * 0.45), 0, Math.PI * 2);
        ctx.fill();
      }
    } else {
      ctx.fillStyle = '#73828b';
      ctx.fillRect(-9, -22, 18, 20);
    }

    // Lantern bronze pagoda cap
    ctx.fillStyle = '#363f46';
    ctx.beginPath();
    ctx.moveTo(-18, -24);
    ctx.lineTo(0, -40);
    ctx.lineTo(18, -24);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#d9b054';
    ctx.lineWidth = 1.6;
    ctx.stroke();

    ctx.restore();
    return;
  }

  // Cottages, Hearth Hall, and Briar Stable
  const hw = b.w / 2;
  const hh = b.h / 2;

  // Soft layered drop shadow underneath building
  ctx.fillStyle = 'rgba(14, 20, 22, 0.24)';
  ctx.beginPath();
  ctx.roundRect(-hw + 5, -hh + 10, b.w + 8, b.h + 4, 10);
  ctx.fill();
  ctx.fillStyle = 'rgba(14, 20, 22, 0.20)';
  ctx.beginPath();
  ctx.roundRect(-hw + 10, -hh + 14, b.w + 4, b.h, 8);
  ctx.fill();

  // Warm ground light spill pools beneath lit windows at dusk/night
  if (b.type !== 'stable' && lightStrength > 0.22) {
    const winSpill = (wx, warmTint) => {
      const sp = ctx.createRadialGradient(wx, hh + 6, 2, wx, hh + 8, 28);
      sp.addColorStop(0, `rgba(${warmTint}, ${(0.34 * lightStrength).toFixed(3)})`);
      sp.addColorStop(1, `rgba(${warmTint}, 0)`);
      ctx.fillStyle = sp;
      ctx.beginPath();
      ctx.ellipse(wx, hh + 7, 26, 15, 0, 0, Math.PI * 2);
      ctx.fill();
    };
    winSpill(-hw + 19, '255, 198, 96');
    winSpill(hw - 19, '255, 182, 84');
  }

  // Stone plinth foundation + warm plaster/timber wall
  ctx.fillStyle = '#8b877d';
  ctx.fillRect(-hw - 1, hh - 7, b.w + 2, 8);
  ctx.fillStyle = b.type === 'stable' ? '#a5784c' : b.type === 'hall' ? '#eae0c8' : '#e4d8be';
  ctx.fillRect(-hw, -hh + 8, b.w, b.h - 14);

  // Under-eaves wall shadow
  ctx.fillStyle = 'rgba(42, 30, 18, 0.22)';
  ctx.fillRect(-hw, hh - 20, b.w, 6);

  // Half-timbered vertical & corner beams
  ctx.fillStyle = '#6c4d32';
  ctx.fillRect(-hw, -hh + 10, 4, b.h - 16);
  ctx.fillRect(hw - 4, -hh + 10, 4, b.h - 16);
  if (b.type === 'hall') {
    ctx.fillRect(-hw * 0.38, hh - 22, 3.5, 16);
    ctx.fillRect(hw * 0.38 - 3.5, hh - 22, 3.5, 16);
  }
  ctx.strokeStyle = '#5c4129';
  ctx.lineWidth = 1.8;
  ctx.strokeRect(-hw, -hh + 8, b.w, b.h - 8);

  // South facade: door, doorstep & shuttered mullioned windows with varied warmth
  if (b.type !== 'stable') {
    // Stone doorstep & wooden door
    ctx.fillStyle = '#9a958b';
    ctx.fillRect(-12, hh - 1, 24, 5);
    ctx.fillStyle = '#5d3b22';
    ctx.beginPath();
    ctx.roundRect(-9.5, hh - 21, 19, 21, [4, 4, 0, 0]);
    ctx.fill();
    ctx.strokeStyle = '#3c2414';
    ctx.lineWidth = 1.4;
    ctx.stroke();
    // Brass doorknob
    ctx.fillStyle = '#e5be5e';
    ctx.beginPath();
    ctx.arc(5, hh - 10, 1.6, 0, Math.PI * 2);
    ctx.fill();

    // Hearth Hall porch lantern & decorative hanging sign
    if (b.type === 'hall') {
      ctx.fillStyle = '#733425';
      ctx.fillRect(-16, hh - 24, 32, 4);
      if (lightStrength > 0.2) {
        ctx.fillStyle = '#ffe284';
        ctx.beginPath();
        ctx.arc(14, hh - 17, 3.2, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // Two shuttered windows with deterministic warmth variation per building & side
    const seed = Math.abs(Math.floor(b.x * 7 + b.y * 13));
    const warmPalettes = ['#ffe082', '#ffbe55', '#ffd06b', '#f2a449'];
    const winPositions = [-hw + 12, hw - 26];
    winPositions.forEach((wx, idx) => {
      const isLit = lightStrength > 0.22 && ((seed + idx) % 5 !== 0 || b.type === 'hall');
      const wy = hh - 19;
      // Wooden shutters
      ctx.fillStyle = shadeHex(b.roof, -16);
      ctx.fillRect(wx - 3.5, wy, 3.5, 12);
      ctx.fillRect(wx + 14, wy, 3.5, 12);
      // Window glass
      ctx.fillStyle = isLit ? warmPalettes[(seed + idx * 2) % warmPalettes.length] : '#4e6c82';
      ctx.fillRect(wx, wy, 14, 12);
      // Warm inner highlight when lit
      if (isLit) {
        ctx.fillStyle = 'rgba(255, 252, 224, 0.55)';
        ctx.fillRect(wx + 2, wy + 2, 5, 4);
      }
      // 4-pane mullions & sill
      ctx.strokeStyle = '#4a311e';
      ctx.lineWidth = 1.3;
      ctx.strokeRect(wx, wy, 14, 12);
      ctx.beginPath();
      ctx.moveTo(wx + 7, wy);
      ctx.lineTo(wx + 7, wy + 12);
      ctx.moveTo(wx, wy + 6);
      ctx.lineTo(wx + 14, wy + 6);
      ctx.stroke();
      // Window box with tiny flowers on cottages
      ctx.fillStyle = '#6d4a2d';
      ctx.fillRect(wx - 1, wy + 11.5, 16, 3.2);
      ctx.fillStyle = '#4b823f';
      ctx.fillRect(wx, wy + 10.5, 14, 2);
      ctx.fillStyle = (seed + idx) % 2 === 0 ? '#f47b6a' : '#fae068';
      ctx.fillRect(wx + 2, wy + 9.8, 2.5, 2.2);
      ctx.fillRect(wx + 9, wy + 9.8, 2.5, 2.2);

      // Soft bloom right around lit panes
      if (isLit) {
        const wGlow = ctx.createRadialGradient(wx + 7, wy + 6, 2, wx + 7, wy + 6, 22);
        wGlow.addColorStop(0, `rgba(255, 214, 112, ${(0.34 * lightStrength).toFixed(3)})`);
        wGlow.addColorStop(1, 'rgba(255, 180, 68, 0)');
        ctx.fillStyle = wGlow;
        ctx.beginPath();
        ctx.arc(wx + 7, wy + 6, 22, 0, Math.PI * 2);
        ctx.fill();
      }
    });
  } else {
    // Briar Stable: open timber bay, hay trough, water bucket & hanging lantern
    ctx.fillStyle = '#432c19';
    ctx.fillRect(-30, hh - 22, 60, 22);
    ctx.fillStyle = '#6c492c';
    ctx.fillRect(-30, hh - 22, 60, 3.5);
    ctx.fillRect(-2, hh - 22, 4, 22);
    // Golden hay mound & wooden feed trough
    ctx.fillStyle = '#dfb554';
    ctx.beginPath();
    ctx.arc(-16, hh - 4, 9, Math.PI, 0);
    ctx.fill();
    ctx.fillStyle = '#7b5230';
    ctx.fillRect(-27, hh - 6, 22, 6);
    // Water trough on right
    ctx.fillStyle = '#6c492d';
    ctx.fillRect(8, hh - 7, 18, 7);
    ctx.fillStyle = '#4f99b0';
    ctx.fillRect(10, hh - 6, 14, 4);
  }

  // Pitched roof with shaded north/south slopes, shingle rows & ridge beam
  const roofDark = shadeHex(b.roof, -24);
  const roofLight = shadeHex(b.roof, 14);
  const ridgeY = -hh - 4;
  const peakY = -hh - 22;
  const eaveY = hh - 16;

  // Back/upper shaded roof face
  ctx.fillStyle = roofDark;
  ctx.beginPath();
  ctx.moveTo(-hw - 7, -hh + 10);
  ctx.lineTo(-hw + 12, peakY + 4);
  ctx.lineTo(hw - 12, peakY + 4);
  ctx.lineTo(hw + 7, -hh + 10);
  ctx.closePath();
  ctx.fill();

  // Main sunlit front/south pitched roof slope
  const roofGrad = ctx.createLinearGradient(0, peakY + 4, 0, eaveY);
  roofGrad.addColorStop(0, roofLight);
  roofGrad.addColorStop(0.55, b.roof);
  roofGrad.addColorStop(1, roofDark);
  ctx.fillStyle = roofGrad;
  ctx.beginPath();
  ctx.moveTo(-hw - 7, eaveY);
  ctx.lineTo(-hw - 7, -hh + 10);
  ctx.lineTo(-hw + 12, peakY + 4);
  ctx.lineTo(hw - 12, peakY + 4);
  ctx.lineTo(hw + 7, -hh + 10);
  ctx.lineTo(hw + 7, eaveY);
  ctx.closePath();
  ctx.fill();

  // Layered shingle/tile texture rows along the roof slope
  ctx.save();
  ctx.clip();
  ctx.strokeStyle = 'rgba(28, 14, 8, 0.24)';
  ctx.lineWidth = 1.2;
  for (let sy = peakY + 12; sy < eaveY; sy += 8) {
    ctx.beginPath();
    ctx.moveTo(-hw - 8, sy);
    ctx.lineTo(hw + 8, sy);
    ctx.stroke();
    // Staggered vertical shingle notches
    const offset = ((sy / 8) | 0) % 2 === 0 ? 0 : 6;
    for (let sx = -hw - 4 + offset; sx < hw + 6; sx += 12) {
      ctx.beginPath();
      ctx.moveTo(sx, sy);
      ctx.lineTo(sx, sy + 8);
      ctx.stroke();
    }
  }
  ctx.restore();

  // Roof eaves trim outline
  ctx.strokeStyle = 'rgba(34, 18, 12, 0.56)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(-hw - 7, eaveY);
  ctx.lineTo(-hw - 7, -hh + 10);
  ctx.lineTo(-hw + 12, peakY + 4);
  ctx.lineTo(hw - 12, peakY + 4);
  ctx.lineTo(hw + 7, -hh + 10);
  ctx.lineTo(hw + 7, eaveY);
  ctx.closePath();
  ctx.stroke();

  // Prominent timber ridge cap with warm highlight & end finials
  ctx.strokeStyle = shadeHex(b.roof, -38);
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(-hw + 10, peakY + 4);
  ctx.lineTo(hw - 10, peakY + 4);
  ctx.stroke();
  ctx.strokeStyle = 'rgba(255, 232, 198, 0.45)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(-hw + 11, peakY + 3);
  ctx.lineTo(hw - 11, peakY + 3);
  ctx.stroke();

  // Subtle decorative ridge line below peak
  ctx.strokeStyle = 'rgba(255, 224, 182, 0.16)';
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.moveTo(-hw - 4, ridgeY + 14);
  ctx.lineTo(hw + 4, ridgeY + 14);
  ctx.stroke();

  // Brick/stone chimney & rich curling smoke puffs
  if (b.type !== 'stable') {
    const cx = hw - 18;
    const cy = peakY - 2;
    ctx.fillStyle = '#6f6c66';
    ctx.fillRect(cx - 6, cy, 12, 20);
    ctx.fillStyle = '#8e8a82';
    ctx.fillRect(cx - 6, cy, 5, 20);
    // Chimney crown cap & dark flue
    ctx.fillStyle = '#53514c';
    ctx.fillRect(cx - 7.5, cy - 2, 15, 4);

    // 5 soft curling drifting smoke puffs
    for (let i = 0; i < 5; i++) {
      const p = (timeSec * 0.34 + i * 0.2 + b.x * 0.013) % 1;
      const sx = cx + p * 34 + Math.sin(timeSec * 1.3 + i * 1.8) * (3 + p * 5);
      const sy = cy - 5 - p * 48;
      const rad = 4.5 + p * 11.5;
      const alpha = Math.sin(p * Math.PI) * 0.46;
      ctx.fillStyle = `rgba(238, 236, 232, ${alpha.toFixed(3)})`;
      ctx.beginPath();
      ctx.arc(sx, sy, rad, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  ctx.restore();
}

function drawTree(ctx, t, timeSec) {
  const sway = Math.sin(timeSec * 1.4 + t.phase) * 2.2;
  ctx.save();
  ctx.translate(t.x, t.y);

  // Soft two-layer canopy ground shadow
  ctx.fillStyle = 'rgba(14, 24, 18, 0.22)';
  ctx.beginPath();
  ctx.ellipse(7, t.r * 0.44, t.r * 1.05, t.r * 0.60, 0.12, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(12, 20, 16, 0.16)';
  ctx.beginPath();
  ctx.ellipse(4, t.r * 0.38, t.r * 0.72, t.r * 0.40, 0.1, 0, Math.PI * 2);
  ctx.fill();

  // Rooted trunk with warm highlight side
  ctx.fillStyle = '#523824';
  ctx.beginPath();
  ctx.moveTo(-5, t.r * 0.48);
  ctx.lineTo(-3.5, -2);
  ctx.lineTo(3.5, -2);
  ctx.lineTo(5.5, t.r * 0.48);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#745136';
  ctx.fillRect(-3, 0, 2.5, t.r * 0.44);

  if (t.type === 'pine') {
    // 4-tier layered evergreen silhouette (with subtle frost tips in highlands)
    const tiers = [
      { y: 2, rad: t.r * 1.02, col: '#1e4230' },
      { y: -t.r * 0.34, rad: t.r * 0.84, col: '#27543c' },
      { y: -t.r * 0.68, rad: t.r * 0.64, col: '#326849' },
      { y: -t.r * 0.98, rad: t.r * 0.42, col: '#407c58' },
    ];
    for (let i = 0; i < tiers.length; i++) {
      const tier = tiers[i];
      const sw = sway * (0.35 + i * 0.22);
      ctx.fillStyle = tier.col;
      ctx.beginPath();
      ctx.moveTo(sw, tier.y - tier.rad * 1.16);
      ctx.lineTo(-tier.rad, tier.y + tier.rad * 0.36);
      ctx.lineTo(0, tier.y + tier.rad * 0.18);
      ctx.lineTo(tier.rad, tier.y + tier.rad * 0.36);
      ctx.closePath();
      ctx.fill();

      // Sunlit left-slope needle accent or highland frost dusting
      ctx.fillStyle = t.frosted ? 'rgba(222, 236, 244, 0.34)' : 'rgba(138, 194, 128, 0.14)';
      ctx.beginPath();
      ctx.moveTo(sw, tier.y - tier.rad * 1.16);
      ctx.lineTo(-tier.rad * 0.62, tier.y + tier.rad * 0.16);
      ctx.lineTo(sw * 0.5, tier.y - tier.rad * 0.08);
      ctx.closePath();
      ctx.fill();
    }
  } else if (t.type === 'autumn') {
    // Warm russet-amber-gold maple/autumn accent canopy
    const s = Math.round(t.hueShift * 0.6);
    ctx.fillStyle = `rgb(${142 + s}, ${62 + Math.round(s * 0.4)}, 34)`;
    ctx.beginPath();
    ctx.arc(-t.r * 0.36 + sway * 0.5, -t.r * 0.14, t.r * 0.66, 0, Math.PI * 2);
    ctx.arc(t.r * 0.38 + sway * 0.5, -t.r * 0.12, t.r * 0.62, 0, Math.PI * 2);
    ctx.arc(sway * 0.8, -t.r * 0.44, t.r * 0.72, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = `rgb(${198 + s}, ${106 + Math.round(s * 0.5)}, 42)`;
    ctx.beginPath();
    ctx.arc(-t.r * 0.24 + sway * 0.7, -t.r * 0.34, t.r * 0.56, 0, Math.PI * 2);
    ctx.arc(t.r * 0.22 + sway * 0.7, -t.r * 0.30, t.r * 0.52, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = 'rgba(248, 192, 86, 0.76)';
    ctx.beginPath();
    ctx.arc(-t.r * 0.16 + sway, -t.r * 0.56, t.r * 0.40, 0, Math.PI * 2);
    ctx.arc(t.r * 0.18 + sway, -t.r * 0.48, t.r * 0.28, 0, Math.PI * 2);
    ctx.fill();
  } else if (t.type === 'blossom') {
    // Delicate orchard blossom canopy (soft rose & sunlit cream petals)
    ctx.fillStyle = '#c47b8c';
    ctx.beginPath();
    ctx.arc(-t.r * 0.36 + sway * 0.5, -t.r * 0.14, t.r * 0.64, 0, Math.PI * 2);
    ctx.arc(t.r * 0.36 + sway * 0.5, -t.r * 0.14, t.r * 0.62, 0, Math.PI * 2);
    ctx.arc(sway * 0.8, -t.r * 0.42, t.r * 0.70, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#ebb6c2';
    ctx.beginPath();
    ctx.arc(-t.r * 0.22 + sway * 0.7, -t.r * 0.32, t.r * 0.54, 0, Math.PI * 2);
    ctx.arc(t.r * 0.22 + sway * 0.7, -t.r * 0.28, t.r * 0.50, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = 'rgba(255, 240, 244, 0.84)';
    ctx.beginPath();
    ctx.arc(-t.r * 0.14 + sway, -t.r * 0.54, t.r * 0.38, 0, Math.PI * 2);
    ctx.arc(t.r * 0.16 + sway, -t.r * 0.46, t.r * 0.26, 0, Math.PI * 2);
    ctx.fill();
  } else {
    // Rich multi-layered sunlit oak canopy
    const gShift = Math.round(t.hueShift);
    // Deep shadow under-canopy
    ctx.fillStyle = `rgb(${38 + Math.round(gShift * 0.5)}, ${78 + Math.round(gShift * 0.6)}, 38)`;
    ctx.beginPath();
    ctx.arc(-t.r * 0.38 + sway * 0.4, -t.r * 0.10, t.r * 0.64, 0, Math.PI * 2);
    ctx.arc(t.r * 0.38 + sway * 0.4, -t.r * 0.08, t.r * 0.62, 0, Math.PI * 2);
    ctx.arc(sway * 0.6, -t.r * 0.34, t.r * 0.70, 0, Math.PI * 2);
    ctx.fill();

    // Mid foliage puffs
    ctx.fillStyle = `rgb(${60 + gShift}, ${112 + gShift}, 50)`;
    ctx.beginPath();
    ctx.arc(-t.r * 0.32 + sway * 0.6, -t.r * 0.24, t.r * 0.58, 0, Math.PI * 2);
    ctx.arc(t.r * 0.32 + sway * 0.6, -t.r * 0.22, t.r * 0.55, 0, Math.PI * 2);
    ctx.arc(sway * 0.85, -t.r * 0.48, t.r * 0.64, 0, Math.PI * 2);
    ctx.fill();

    // Sunlit warm-lime crown clusters
    ctx.fillStyle = `rgba(${140 + gShift}, ${184 + gShift}, 78, 0.78)`;
    ctx.beginPath();
    ctx.arc(-t.r * 0.16 + sway, -t.r * 0.58, t.r * 0.40, 0, Math.PI * 2);
    ctx.arc(t.r * 0.18 + sway, -t.r * 0.44, t.r * 0.26, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.restore();
}

function drawBush(ctx, bu, timeSec) {
  const sway = Math.sin(timeSec * 1.8 + bu.phase) * 0.9;
  const g = Math.round(bu.hueShift);
  ctx.save();
  ctx.translate(bu.x, bu.y);

  // Soft shadow
  ctx.fillStyle = 'rgba(14, 24, 16, 0.24)';
  ctx.beginPath();
  ctx.ellipse(2, bu.r * 0.42, bu.r * 1.12, bu.r * 0.56, 0, 0, Math.PI * 2);
  ctx.fill();

  // Dark base leaves
  ctx.fillStyle = `rgb(${38 + Math.round(g * 0.5)}, ${78 + Math.round(g * 0.5)}, 36)`;
  ctx.beginPath();
  ctx.arc(-bu.r * 0.45, 0, bu.r * 0.65, 0, Math.PI * 2);
  ctx.arc(bu.r * 0.45, 0.5, bu.r * 0.62, 0, Math.PI * 2);
  ctx.arc(sway, -bu.r * 0.28, bu.r * 0.72, 0, Math.PI * 2);
  ctx.fill();

  // Sunlit top leaf puffs
  ctx.fillStyle = `rgb(${76 + g}, ${126 + g}, 54)`;
  ctx.beginPath();
  ctx.arc(-bu.r * 0.22 + sway, -bu.r * 0.34, bu.r * 0.46, 0, Math.PI * 2);
  ctx.arc(bu.r * 0.26 + sway, -bu.r * 0.22, bu.r * 0.38, 0, Math.PI * 2);
  ctx.fill();

  if (bu.variant === 'berry') {
    ctx.fillStyle = '#d94848';
    ctx.beginPath();
    ctx.arc(-bu.r * 0.35 + sway, -bu.r * 0.15, 2.0, 0, Math.PI * 2);
    ctx.arc(bu.r * 0.15 + sway, -bu.r * 0.38, 2.0, 0, Math.PI * 2);
    ctx.arc(bu.r * 0.42 + sway, -bu.r * 0.05, 1.8, 0, Math.PI * 2);
    ctx.fill();
  } else if (bu.variant === 'flower') {
    ctx.fillStyle = '#fce888';
    ctx.beginPath();
    ctx.arc(-bu.r * 0.3 + sway, -bu.r * 0.25, 2.2, 0, Math.PI * 2);
    ctx.arc(bu.r * 0.24 + sway, -bu.r * 0.35, 2.0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#fff5fa';
    ctx.beginPath();
    ctx.arc(0 + sway, -bu.r * 0.12, 2.0, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.restore();
}

function drawVillageProp(ctx, vp) {
  ctx.save();
  ctx.translate(vp.x, vp.y);

  if (vp.kind === 'crates') {
    ctx.fillStyle = 'rgba(14, 18, 20, 0.26)';
    ctx.beginPath();
    ctx.ellipse(3, 8, 17, 9, 0, 0, Math.PI * 2);
    ctx.fill();
    // Back crate
    ctx.fillStyle = '#8b6138';
    ctx.fillRect(-13, -11, 15, 14);
    ctx.strokeStyle = '#4e331b';
    ctx.lineWidth = 1.4;
    ctx.strokeRect(-13, -11, 15, 14);
    ctx.beginPath();
    ctx.moveTo(-13, -11);
    ctx.lineTo(2, 3);
    ctx.stroke();
    // Front smaller crate
    ctx.fillStyle = '#a87847';
    ctx.fillRect(-1, -5, 14, 13);
    ctx.strokeRect(-1, -5, 14, 13);
    ctx.beginPath();
    ctx.moveTo(-1, -5);
    ctx.lineTo(13, 8);
    ctx.stroke();
  } else if (vp.kind === 'barrels') {
    ctx.fillStyle = 'rgba(14, 18, 20, 0.26)';
    ctx.beginPath();
    ctx.ellipse(2, 7, 15, 8, 0, 0, Math.PI * 2);
    ctx.fill();
    for (const [bx, by] of [[-6, -2], [6, 1]]) {
      ctx.fillStyle = '#7e522e';
      ctx.beginPath();
      ctx.ellipse(bx, by, 7, 8.5, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#3b3c40';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(bx - 6.5, by - 3);
      ctx.lineTo(bx + 6.5, by - 3);
      ctx.moveTo(bx - 6.5, by + 3);
      ctx.lineTo(bx + 6.5, by + 3);
      ctx.stroke();
      ctx.fillStyle = '#a87849';
      ctx.beginPath();
      ctx.ellipse(bx, by - 6, 5.5, 2.8, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (vp.kind === 'woodpile') {
    ctx.fillStyle = 'rgba(14, 18, 20, 0.24)';
    ctx.beginPath();
    ctx.ellipse(2, 7, 18, 7, 0, 0, Math.PI * 2);
    ctx.fill();
    for (let row = 0; row < 2; row++) {
      for (let i = 0; i < 4 - row; i++) {
        const lx = -11 + i * 7 + row * 3.5;
        const ly = 2 - row * 5;
        ctx.fillStyle = '#6c472a';
        ctx.fillRect(lx - 4, ly - 3, 12, 5.5);
        ctx.fillStyle = '#d4b384';
        ctx.beginPath();
        ctx.arc(lx - 4, ly, 2.8, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  } else if (vp.kind === 'sacks') {
    ctx.fillStyle = 'rgba(14, 18, 20, 0.24)';
    ctx.beginPath();
    ctx.ellipse(2, 7, 16, 8, 0, 0, Math.PI * 2);
    ctx.fill();
    for (const [sx, sy] of [[-6, 1], [6, 2], [0, -5]]) {
      ctx.fillStyle = '#d6c6a2';
      ctx.beginPath();
      ctx.ellipse(sx, sy, 7.5, 6, 0.1, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#8b7756';
      ctx.lineWidth = 1.2;
      ctx.stroke();
      ctx.fillStyle = '#a88f64';
      ctx.fillRect(sx - 3, sy - 6.5, 6, 2.5);
    }
  } else if (vp.kind === 'cart') {
    ctx.rotate(vp.angle || 0);
    ctx.fillStyle = 'rgba(14, 18, 20, 0.28)';
    ctx.beginPath();
    ctx.ellipse(2, 8, 24, 12, 0, 0, Math.PI * 2);
    ctx.fill();
    // Wooden wheels
    ctx.fillStyle = '#4e321c';
    ctx.fillRect(-10, -13, 6, 4);
    ctx.fillRect(-10, 9, 6, 4);
    ctx.fillRect(7, -13, 6, 4);
    ctx.fillRect(7, 9, 6, 4);
    // Pull shafts
    ctx.strokeStyle = '#6e492b';
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.moveTo(14, -5);
    ctx.lineTo(28, -4);
    ctx.moveTo(14, 5);
    ctx.lineTo(28, 4);
    ctx.stroke();
    // Cart bed & golden hay cargo
    ctx.fillStyle = '#8d5f38';
    ctx.fillRect(-17, -10, 32, 20);
    ctx.strokeStyle = '#53351d';
    ctx.lineWidth = 1.6;
    ctx.strokeRect(-17, -10, 32, 20);
    ctx.fillStyle = '#e0b752';
    ctx.beginPath();
    ctx.ellipse(-2, 0, 12, 7.5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#f2d57c';
    ctx.beginPath();
    ctx.ellipse(-4, -2, 7, 4, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.restore();
}

function drawCampfire(ctx, cf, timeSec, lightStrength) {
  ctx.save();
  ctx.translate(cf.x, cf.y);

  // Warm ambient ground glow pool around campfire
  const pulse = 0.92 + Math.sin(timeSec * 8.5 + cf.x) * 0.08;
  const gRad = (34 + lightStrength * 28) * pulse;
  const glow = ctx.createRadialGradient(0, 0, 3, 0, 0, gRad);
  glow.addColorStop(0, `rgba(255, 178, 72, ${(0.42 + lightStrength * 0.34).toFixed(3)})`);
  glow.addColorStop(0.55, `rgba(255, 122, 42, ${(0.16 + lightStrength * 0.16).toFixed(3)})`);
  glow.addColorStop(1, 'rgba(255, 110, 36, 0)');
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(0, 0, gRad, 0, Math.PI * 2);
  ctx.fill();

  // Two rustic sitting logs beside campfire
  ctx.fillStyle = 'rgba(14, 18, 20, 0.26)';
  ctx.fillRect(-28, 12, 22, 7);
  ctx.fillRect(10, 10, 22, 7);
  ctx.fillStyle = '#6c472b';
  ctx.beginPath();
  ctx.roundRect(-29, 9, 22, 7, 3);
  ctx.roundRect(9, 7, 22, 7, 3);
  ctx.fill();
  ctx.fillStyle = '#926744';
  ctx.fillRect(-27, 10, 18, 2);
  ctx.fillRect(11, 8, 18, 2);

  // Ash bed & ring of river stones
  ctx.fillStyle = '#332d2b';
  ctx.beginPath();
  ctx.ellipse(0, 1, 13, 9, 0, 0, Math.PI * 2);
  ctx.fill();
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    ctx.fillStyle = i % 2 === 0 ? '#7e817e' : '#9c9e99';
    ctx.beginPath();
    ctx.arc(Math.cos(a) * 12, Math.sin(a) * 8.5, 3.6, 0, Math.PI * 2);
    ctx.fill();
  }

  // Crossed firewood logs
  ctx.strokeStyle = '#5a3820';
  ctx.lineWidth = 4;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(-7, 4);
  ctx.lineTo(7, -4);
  ctx.moveTo(-7, -4);
  ctx.lineTo(7, 4);
  ctx.stroke();

  // Animated crackling flames & glowing core
  const fl = Math.sin(timeSec * 13 + cf.x) * 2.4;
  const fl2 = Math.cos(timeSec * 10.5 + cf.y) * 1.8;
  ctx.fillStyle = '#ff7b24';
  ctx.beginPath();
  ctx.moveTo(-7, 1);
  ctx.quadraticCurveTo(-2 + fl2, -18 + fl, 1, -20 + fl);
  ctx.quadraticCurveTo(6 - fl2, -13, 7, 1);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = '#ffcf54';
  ctx.beginPath();
  ctx.moveTo(-4, 1);
  ctx.quadraticCurveTo(0, -13 - fl * 0.5, 4, 1);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = '#fff6cc';
  ctx.beginPath();
  ctx.arc(0, -3, 2.5, 0, Math.PI * 2);
  ctx.fill();

  // Rising campfire sparks
  for (let i = 0; i < 4; i++) {
    const p = (timeSec * 0.85 + i * 0.25 + cf.x * 0.01) % 1;
    const sx = Math.sin(timeSec * 4 + i * 2.1) * 7;
    const sy = -8 - p * 26;
    ctx.fillStyle = `rgba(255, 224, 128, ${((1 - p) * 0.9).toFixed(3)})`;
    ctx.beginPath();
    ctx.arc(sx, sy, 1.5, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.restore();
}

function drawRock(ctx, r) {
  ctx.save();
  ctx.translate(r.x, r.y);
  ctx.fillStyle = 'rgba(16, 20, 24, 0.28)';
  ctx.beginPath();
  ctx.ellipse(5, r.r * 0.36, r.r * 1.08, r.r * 0.58, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#717572';
  ctx.beginPath();
  ctx.ellipse(0, 0, r.r, r.r * 0.72, 0.15, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#9aa09b';
  ctx.beginPath();
  ctx.ellipse(-r.r * 0.18, -r.r * 0.18, r.r * 0.65, r.r * 0.42, 0.1, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = 'rgba(218, 222, 216, 0.45)';
  ctx.beginPath();
  ctx.ellipse(-r.r * 0.28, -r.r * 0.26, r.r * 0.28, r.r * 0.16, 0.1, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawStandingStone(ctx, s, timeSec) {
  ctx.save();
  ctx.translate(s.x, s.y);
  ctx.fillStyle = 'rgba(16, 20, 26, 0.30)';
  ctx.beginPath();
  ctx.ellipse(6, 7, s.w * 0.95, s.w * 0.48, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.rotate(s.tilt);
  ctx.fillStyle = '#7e8589';
  ctx.beginPath();
  ctx.moveTo(-s.w * 0.5, 4);
  ctx.lineTo(-s.w * 0.38, -s.h);
  ctx.lineTo(s.w * 0.1, -s.h - 6);
  ctx.lineTo(s.w * 0.48, -s.h * 0.85);
  ctx.lineTo(s.w * 0.52, 4);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = 'rgba(195, 204, 208, 0.32)';
  ctx.beginPath();
  ctx.moveTo(-s.w * 0.44, 2);
  ctx.lineTo(-s.w * 0.34, -s.h + 2);
  ctx.lineTo(0, -s.h - 4);
  ctx.lineTo(-s.w * 0.08, 2);
  ctx.closePath();
  ctx.fill();

  // Subtle carved glowing rune
  const glow = 0.45 + 0.35 * Math.sin(timeSec * 2.2 + s.x * 0.02);
  ctx.strokeStyle = `rgba(148, 238, 225, ${glow.toFixed(3)})`;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(0, -s.h * 0.72);
  ctx.lineTo(0, -s.h * 0.25);
  ctx.moveTo(-4, -s.h * 0.52);
  ctx.lineTo(4, -s.h * 0.42);
  ctx.stroke();
  ctx.restore();
}

function drawHaystack(ctx, h) {
  ctx.save();
  ctx.translate(h.x, h.y);
  ctx.fillStyle = 'rgba(20, 22, 14, 0.26)';
  ctx.beginPath();
  ctx.ellipse(5, 8, 25, 13, 0, 0, Math.PI * 2);
  ctx.fill();

  // Loose straw wisps on ground
  ctx.strokeStyle = '#d6ac48';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(-24, 7);
  ctx.lineTo(-16, 5);
  ctx.moveTo(16, 9);
  ctx.lineTo(25, 7);
  ctx.stroke();

  // Layered straw mound
  ctx.fillStyle = '#c49334';
  ctx.beginPath();
  ctx.arc(0, 0, 20, Math.PI, 0);
  ctx.lineTo(22, 9);
  ctx.lineTo(-22, 9);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = '#dcb24c';
  ctx.beginPath();
  ctx.arc(-2, -2, 17, Math.PI, 0);
  ctx.lineTo(16, 5);
  ctx.lineTo(-18, 5);
  ctx.closePath();
  ctx.fill();

  // Sunlit crown highlight & twine rope band
  ctx.fillStyle = '#f2da82';
  ctx.beginPath();
  ctx.arc(-5, -8, 9.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#8b6324';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(-19, 3);
  ctx.quadraticCurveTo(0, 7, 19, 3);
  ctx.stroke();
  ctx.restore();
}

function drawLampPost(ctx, lp, lightStrength, timeSec) {
  ctx.save();
  ctx.translate(lp.x, lp.y);

  // Warm ground glow pool underneath lit lamp post
  if (lightStrength > 0.16) {
    const pulse = 0.92 + Math.sin(timeSec * 5 + lp.x) * 0.08;
    const poolR = (28 + lightStrength * 26) * pulse;
    const pool = ctx.createRadialGradient(5, 2, 2, 5, 2, poolR);
    pool.addColorStop(0, `rgba(255, 212, 112, ${(0.42 * lightStrength).toFixed(3)})`);
    pool.addColorStop(0.5, `rgba(255, 182, 72, ${(0.18 * lightStrength).toFixed(3)})`);
    pool.addColorStop(1, 'rgba(255, 170, 60, 0)');
    ctx.fillStyle = pool;
    ctx.beginPath();
    ctx.ellipse(5, 2, poolR, poolR * 0.65, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.fillStyle = 'rgba(0,0,0,0.28)';
  ctx.beginPath();
  ctx.ellipse(2, 3, 8, 4.5, 0, 0, Math.PI * 2);
  ctx.fill();

  // Wrought-iron post, base & curved bracket
  ctx.fillStyle = '#32363c';
  ctx.fillRect(-3.5, -2, 7, 4);
  ctx.fillRect(-2, -29, 4, 29);
  ctx.strokeStyle = '#32363c';
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.moveTo(0, -28);
  ctx.quadraticCurveTo(6, -32, 9, -24);
  ctx.stroke();

  // Glass lantern housing
  const pulse = 0.88 + Math.sin(timeSec * 5 + lp.x) * 0.12;
  ctx.fillStyle = lightStrength > 0.18 ? '#ffe284' : '#b7c7cf';
  ctx.beginPath();
  ctx.arc(9, -20, 4.6 * pulse, 0, Math.PI * 2);
  ctx.fill();
  if (lightStrength > 0.18) {
    ctx.fillStyle = '#fff9dc';
    ctx.beginPath();
    ctx.arc(9, -20, 2.2, 0, Math.PI * 2);
    ctx.fill();
  }
  // Tiny iron lantern cap
  ctx.fillStyle = '#2a2d32';
  ctx.beginPath();
  ctx.moveTo(4, -24);
  ctx.lineTo(9, -28);
  ctx.lineTo(14, -24);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

function drawBrazier(ctx, br, timeSec) {
  ctx.save();
  ctx.translate(br.x, br.y);
  ctx.fillStyle = 'rgba(0,0,0,0.30)';
  ctx.beginPath();
  ctx.ellipse(3, 6, 17, 10, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#555a5e';
  ctx.beginPath();
  ctx.arc(0, 0, 14, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#757b80';
  ctx.beginPath();
  ctx.arc(-2, -1, 11, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#2d3135';
  ctx.beginPath();
  ctx.arc(0, -4, 9, 0, Math.PI * 2);
  ctx.fill();

  if (br.lit) {
    const fl = Math.sin(timeSec * 12 + br.x) * 2.5;
    ctx.fillStyle = '#ff9233';
    ctx.beginPath();
    ctx.moveTo(-7.5, -4);
    ctx.quadraticCurveTo(0, -26 + fl, 7.5, -4);
    ctx.fill();
    ctx.fillStyle = '#fff0a4';
    ctx.beginPath();
    ctx.moveTo(-3.8, -4);
    ctx.quadraticCurveTo(0, -17 - fl * 0.5, 3.8, -4);
    ctx.fill();
  }
  ctx.restore();
}

function drawEmberShard(ctx, sh, timeSec) {
  const bob = Math.sin(timeSec * 3.2 + sh.x * 0.04) * 4;
  ctx.save();
  ctx.translate(sh.x, sh.y + bob);
  // Glow halo
  const grad = ctx.createRadialGradient(0, -6, 2, 0, -6, 22);
  grad.addColorStop(0, 'rgba(255, 228, 128, 0.72)');
  grad.addColorStop(1, 'rgba(255, 168, 56, 0)');
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.arc(0, -6, 22, 0, Math.PI * 2);
  ctx.fill();

  // Faceted amber crystal
  ctx.fillStyle = '#ffbc42';
  ctx.beginPath();
  ctx.moveTo(0, -17);
  ctx.lineTo(8.5, -6);
  ctx.lineTo(0, 4.5);
  ctx.lineTo(-8.5, -6);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = '#fff3b8';
  ctx.beginPath();
  ctx.moveTo(0, -15);
  ctx.lineTo(3.5, -6);
  ctx.lineTo(-2, -4);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}
