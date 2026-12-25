// Depth-sorted world structures & props: bridges, harbour pier & moored boats,
// village cottages with lit windows & chimney smoke, stable, lighthouse with sweeping
// beacon, turning windmill, ruined watchtower, standing stones, Summit Shrine & Great Lantern,
// braziers, ember shards, roadside lamp posts, fences, haystacks, rocks, and layered trees.

import { BRIDGES, POINTS_OF_INTEREST } from './world-layout.js';

/** Draw bridges, piers, boats, and ground fences underneath characters & tall structures. */
export function drawGroundStructures(ctx, props, timeSec, camX, camY, viewW, viewH) {
  ctx.save();
  ctx.translate(-camX, -camY);

  // Harbour wooden pier (SW cove)
  if (960 < camX + viewW && 1320 > camX && 2890 < camY + viewH && 3020 > camY) {
    ctx.fillStyle = 'rgba(18, 35, 48, 0.32)';
    ctx.fillRect(982, 2918, 318, 66);
    ctx.fillStyle = '#8b623f';
    ctx.fillRect(980, 2912, 316, 60);
    ctx.strokeStyle = '#5c3f26';
    ctx.lineWidth = 2;
    for (let px = 992; px < 1294; px += 14) {
      ctx.beginPath();
      ctx.moveTo(px, 2912);
      ctx.lineTo(px, 2972);
      ctx.stroke();
    }
    // Mooring bollards
    for (let px = 1005; px <= 1275; px += 65) {
      ctx.fillStyle = '#4e3521';
      ctx.beginPath();
      ctx.arc(px, 2916, 5, 0, Math.PI * 2);
      ctx.arc(px, 2968, 5, 0, Math.PI * 2);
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
    ctx.fillStyle = 'rgba(12, 28, 42, 0.32)';
    ctx.beginPath();
    ctx.ellipse(2, 6, 30, 12, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#8d5d38';
    ctx.beginPath();
    ctx.moveTo(-30, 0);
    ctx.quadraticCurveTo(0, -14, 30, 0);
    ctx.quadraticCurveTo(0, 14, -30, 0);
    ctx.fill();
    ctx.fillStyle = '#b98657';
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
    ctx.fillStyle = 'rgba(12, 28, 42, 0.35)';
    ctx.fillRect(-b.length / 2, -b.width / 2 + 10, b.length, b.width);

    // Stone abutments at both ends
    ctx.fillStyle = '#8b8a82';
    ctx.fillRect(-b.length / 2 - 10, -b.width / 2 - 5, 24, b.width + 10);
    ctx.fillRect(b.length / 2 - 14, -b.width / 2 - 5, 24, b.width + 10);

    // Timber bridge deck
    ctx.fillStyle = '#9c734c';
    ctx.fillRect(-b.length / 2, -b.width / 2, b.length, b.width);

    // Planks
    ctx.strokeStyle = '#6f4e32';
    ctx.lineWidth = 2;
    for (let x = -b.length / 2 + 10; x < b.length / 2; x += 13) {
      ctx.beginPath();
      ctx.moveTo(x, -b.width / 2);
      ctx.lineTo(x, b.width / 2);
      ctx.stroke();
    }

    // Wooden side railings & stone posts
    ctx.fillStyle = '#634329';
    ctx.fillRect(-b.length / 2, -b.width / 2 - 4, b.length, 7);
    ctx.fillRect(-b.length / 2, b.width / 2 - 3, b.length, 7);
    for (let x = -b.length / 2; x <= b.length / 2; x += b.length / 4) {
      ctx.fillStyle = '#b4b1a6';
      ctx.fillRect(x - 5, -b.width / 2 - 7, 10, 12);
      ctx.fillRect(x - 5, b.width / 2 - 5, 10, 12);
    }
    ctx.restore();
  }

  // Wooden pasture fences
  ctx.strokeStyle = '#755033';
  ctx.lineWidth = 4;
  for (const f of props.fences) {
    ctx.beginPath();
    ctx.moveTo(f.x1, f.y1);
    ctx.lineTo(f.x2, f.y2);
    ctx.stroke();
    const dist = Math.hypot(f.x2 - f.x1, f.y2 - f.y1);
    const steps = Math.max(2, Math.round(dist / 26));
    for (let i = 0; i <= steps; i++) {
      const px = f.x1 + ((f.x2 - f.x1) * i) / steps;
      const py = f.y1 + ((f.y2 - f.y1) * i) / steps;
      ctx.fillStyle = '#583b24';
      ctx.fillRect(px - 2.5, py - 5, 5, 9);
    }
  }

  // Village well
  const well = POINTS_OF_INTEREST.villageWell;
  if (well.x > camX - 60 && well.x < camX + viewW + 60 && well.y > camY - 60 && well.y < camY + viewH + 60) {
    ctx.fillStyle = 'rgba(0,0,0,0.22)';
    ctx.beginPath();
    ctx.ellipse(well.x + 3, well.y + 6, 22, 16, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#8b8a82';
    ctx.beginPath();
    ctx.arc(well.x, well.y, 18, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#336b84';
    ctx.beginPath();
    ctx.arc(well.x, well.y, 11, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#6c492d';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(well.x - 16, well.y);
    ctx.lineTo(well.x - 16, well.y - 22);
    ctx.lineTo(well.x + 16, well.y - 22);
    ctx.lineTo(well.x + 16, well.y);
    ctx.stroke();
    ctx.fillStyle = '#8c442d';
    ctx.beginPath();
    ctx.moveTo(well.x - 21, well.y - 20);
    ctx.lineTo(well.x, well.y - 34);
    ctx.lineTo(well.x + 21, well.y - 20);
    ctx.closePath();
    ctx.fill();
  }

  ctx.restore();
}

/** Collect all depth-sorted world drawables (buildings, trees, rocks, stones, lamps, braziers, shards). */
export function collectPropRenderables(props, questState, timeSec, lightStrength, camX, camY, viewW, viewH) {
  const list = [];
  const pad = 160;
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

function drawBuilding(ctx, b, timeSec, lightStrength, questState) {
  ctx.save();
  ctx.translate(b.x, b.y);

  if (b.type === 'lighthouse') {
    // Rotating warm lighthouse beacon beam
    const beamAngle = timeSec * 0.55 + 0.6;
    ctx.save();
    ctx.translate(0, -68);
    ctx.rotate(beamAngle);
    const beamGrad = ctx.createLinearGradient(0, 0, 320, 0);
    const ba = 0.22 + lightStrength * 0.28;
    beamGrad.addColorStop(0, `rgba(255, 232, 150, ${ba.toFixed(3)})`);
    beamGrad.addColorStop(1, 'rgba(255, 232, 150, 0)');
    ctx.fillStyle = beamGrad;
    ctx.beginPath();
    ctx.moveTo(0, -8);
    ctx.lineTo(320, -68);
    ctx.lineTo(320, 68);
    ctx.lineTo(0, 8);
    ctx.closePath();
    ctx.fill();
    ctx.restore();

    // Ground shadow
    ctx.fillStyle = 'rgba(18, 22, 28, 0.34)';
    ctx.beginPath();
    ctx.ellipse(10, 14, 42, 24, 0.12, 0, Math.PI * 2);
    ctx.fill();

    // Stone base
    ctx.fillStyle = '#c9c4b8';
    ctx.beginPath();
    ctx.arc(0, 4, 32, 0, Math.PI * 2);
    ctx.fill();

    // Tapered striped tower rising upward
    const bands = [
      { y: -8, w: 26, c: '#ece7dc' },
      { y: -24, w: 23, c: '#b83c2f' },
      { y: -40, w: 20, c: '#ece7dc' },
      { y: -56, w: 17, c: '#b83c2f' },
    ];
    for (const band of bands) {
      ctx.fillStyle = band.c;
      ctx.fillRect(-band.w, band.y - 16, band.w * 2, 18);
    }
    // Lantern gallery
    ctx.fillStyle = '#333d45';
    ctx.fillRect(-19, -74, 38, 6);
    ctx.fillStyle = '#ffdf7e';
    ctx.fillRect(-13, -88, 26, 15);
    // Dome roof
    ctx.fillStyle = '#9a3126';
    ctx.beginPath();
    ctx.moveTo(-18, -88);
    ctx.lineTo(0, -106);
    ctx.lineTo(18, -88);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
    return;
  }

  if (b.type === 'windmill') {
    ctx.fillStyle = 'rgba(18, 22, 28, 0.30)';
    ctx.beginPath();
    ctx.ellipse(12, 16, 48, 26, 0.1, 0, Math.PI * 2);
    ctx.fill();

    // Round stone & timber mill body
    ctx.fillStyle = '#d7cab3';
    ctx.beginPath();
    ctx.moveTo(-34, 18);
    ctx.lineTo(-22, -52);
    ctx.lineTo(22, -52);
    ctx.lineTo(34, 18);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#7e6a52';
    ctx.lineWidth = 2.5;
    ctx.stroke();

    // Warm arched door & window
    ctx.fillStyle = '#5c3c24';
    ctx.fillRect(-9, -2, 18, 20);
    ctx.fillStyle = lightStrength > 0.25 ? '#ffd470' : '#43586a';
    ctx.fillRect(-6, -30, 12, 12);

    // Conical roof
    ctx.fillStyle = '#74442b';
    ctx.beginPath();
    ctx.moveTo(-29, -50);
    ctx.lineTo(0, -78);
    ctx.lineTo(29, -50);
    ctx.closePath();
    ctx.fill();

    // Turning 4-blade wooden sails
    ctx.save();
    ctx.translate(0, -44);
    ctx.rotate(timeSec * 0.75);
    for (let i = 0; i < 4; i++) {
      ctx.rotate(Math.PI / 2);
      ctx.strokeStyle = '#583821';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(64, 0);
      ctx.stroke();
      ctx.fillStyle = 'rgba(247, 238, 214, 0.88)';
      ctx.fillRect(14, 2, 48, 13);
      ctx.strokeStyle = '#9a7a56';
      ctx.lineWidth = 1.2;
      ctx.strokeRect(14, 2, 48, 13);
    }
    ctx.fillStyle = '#472c18';
    ctx.beginPath();
    ctx.arc(0, 0, 7, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // Brass bell hanging beside mill porch
    const bellSwing = questState.windmillBellRung ? Math.sin(timeSec * 9) * 0.25 : 0;
    ctx.save();
    ctx.translate(36, 12);
    ctx.rotate(bellSwing);
    ctx.fillStyle = '#d9aa43';
    ctx.beginPath();
    ctx.arc(0, 0, 7, Math.PI, 0);
    ctx.lineTo(8, 8);
    ctx.lineTo(-8, 8);
    ctx.closePath();
    ctx.fill();
    ctx.restore();

    ctx.restore();
    return;
  }

  if (b.type === 'ruin') {
    ctx.fillStyle = 'rgba(18, 22, 28, 0.30)';
    ctx.beginPath();
    ctx.ellipse(8, 12, 46, 26, 0, 0, Math.PI * 2);
    ctx.fill();
    // Broken stone watchtower walls
    ctx.fillStyle = '#7e8185';
    ctx.beginPath();
    ctx.arc(0, 0, 38, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#5b6064';
    ctx.beginPath();
    ctx.arc(0, 0, 26, 0, Math.PI * 2);
    ctx.fill();
    // Jagged upper stonework + moss
    ctx.fillStyle = '#999c9f';
    ctx.fillRect(-36, -34, 22, 34);
    ctx.fillRect(14, -44, 22, 44);
    ctx.fillStyle = '#5c7c48';
    ctx.beginPath();
    ctx.arc(-26, -30, 8, 0, Math.PI * 2);
    ctx.arc(24, -42, 7, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    return;
  }

  if (b.type === 'shrine') {
    const lit = questState.greatLanternLit;
    // Ornate carved stone archway (torii/shrine gate) behind pedestal
    ctx.fillStyle = 'rgba(15, 20, 30, 0.36)';
    ctx.beginPath();
    ctx.ellipse(0, 12, 68, 24, 0, 0, Math.PI * 2);
    ctx.fill();

    // Twin stone pillars
    ctx.fillStyle = '#7b878c';
    ctx.fillRect(-62, -62, 16, 62);
    ctx.fillRect(46, -62, 16, 62);
    // Curved shrine lintel roof
    ctx.fillStyle = '#3f5662';
    ctx.beginPath();
    ctx.moveTo(-78, -60);
    ctx.quadraticCurveTo(0, -84, 78, -60);
    ctx.lineTo(68, -46);
    ctx.quadraticCurveTo(0, -64, -68, -46);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#d4aa52';
    ctx.lineWidth = 2.5;
    ctx.stroke();

    // Central Great Lantern pedestal
    ctx.fillStyle = '#98a0a3';
    ctx.beginPath();
    ctx.arc(0, 14, 24, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#474f55';
    ctx.fillRect(-13, -24, 26, 34);

    // Great Lantern crystal chamber
    if (lit) {
      const pulse = 1 + Math.sin(timeSec * 4.5) * 0.08;
      const g = ctx.createRadialGradient(0, -14, 5, 0, -14, 118 * pulse);
      g.addColorStop(0, 'rgba(255, 250, 212, 1)');
      g.addColorStop(0.32, 'rgba(255, 204, 96, 0.72)');
      g.addColorStop(0.7, 'rgba(255, 162, 52, 0.24)');
      g.addColorStop(1, 'rgba(255, 150, 42, 0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(0, -14, 118 * pulse, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#fff8cf';
      ctx.fillRect(-10, -24, 20, 22);
      // Rising golden embers
      for (let i = 0; i < 12; i++) {
        const ey = -28 - ((timeSec * 28 + i * 15) % 88);
        const ex = Math.sin(timeSec * 2.2 + i * 1.7) * 26;
        ctx.fillStyle = 'rgba(255, 232, 142, 0.92)';
        ctx.beginPath();
        ctx.arc(ex, ey, 2.8, 0, Math.PI * 2);
        ctx.fill();
      }
    } else {
      ctx.fillStyle = '#73828b';
      ctx.fillRect(-9, -22, 18, 20);
    }

    // Lantern bronze cap
    ctx.fillStyle = '#3a4248';
    ctx.beginPath();
    ctx.moveTo(-16, -24);
    ctx.lineTo(0, -38);
    ctx.lineTo(16, -24);
    ctx.closePath();
    ctx.fill();

    ctx.restore();
    return;
  }

  // Cottages, Hearth Hall, and Briar Stable
  const hw = b.w / 2;
  const hh = b.h / 2;

  // Drop shadow
  ctx.fillStyle = 'rgba(18, 24, 28, 0.28)';
  ctx.fillRect(-hw + 8, -hh + 10, b.w, b.h);

  // Cream plaster / timber walls
  ctx.fillStyle = b.type === 'stable' ? '#a67b4f' : '#e4d8be';
  ctx.fillRect(-hw, -hh + 8, b.w, b.h - 8);
  ctx.strokeStyle = '#6c543c';
  ctx.lineWidth = 2;
  ctx.strokeRect(-hw, -hh + 8, b.w, b.h - 8);

  // Door & glowing windows on south facade
  ctx.fillStyle = '#613f25';
  ctx.fillRect(-9, hh - 20, 18, 20);
  if (b.type !== 'stable') {
    const winCol = lightStrength > 0.25 ? '#ffd468' : '#56758c';
    ctx.fillStyle = winCol;
    ctx.fillRect(-hw + 12, hh - 19, 14, 12);
    ctx.fillRect(hw - 26, hh - 19, 14, 12);
    if (lightStrength > 0.25) {
      ctx.fillStyle = 'rgba(255, 204, 92, 0.22)';
      ctx.beginPath();
      ctx.arc(-hw + 19, hh - 12, 18, 0, Math.PI * 2);
      ctx.arc(hw - 19, hh - 12, 18, 0, Math.PI * 2);
      ctx.fill();
    }
  } else {
    // Open stable archway + hay trough
    ctx.fillStyle = '#47301d';
    ctx.fillRect(-28, hh - 22, 56, 22);
    ctx.fillStyle = '#dfb554';
    ctx.fillRect(-22, hh - 8, 20, 7);
  }

  // Pitched roof with ridge beam
  ctx.fillStyle = b.roof;
  ctx.beginPath();
  ctx.moveTo(-hw - 6, -hh + 12);
  ctx.lineTo(0, -hh - 20);
  ctx.lineTo(hw + 6, -hh + 12);
  ctx.lineTo(hw + 6, hh - 16);
  ctx.lineTo(-hw - 6, hh - 16);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = 'rgba(40, 22, 14, 0.45)';
  ctx.lineWidth = 2;
  ctx.stroke();

  // Roof ridge highlight
  ctx.strokeStyle = 'rgba(255, 232, 198, 0.35)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(-hw + 2, -hh - 2);
  ctx.lineTo(hw - 2, -hh - 2);
  ctx.stroke();

  // Stone chimney & gently drifting smoke puffs
  if (b.type !== 'stable') {
    const cx = hw - 18;
    const cy = -hh - 14;
    ctx.fillStyle = '#7a7770';
    ctx.fillRect(cx - 5, cy, 10, 18);
    for (let i = 0; i < 3; i++) {
      const p = (timeSec * 0.45 + i * 0.33 + b.x * 0.01) % 1;
      const sx = cx + p * 22 + Math.sin(timeSec + i * 2) * 3;
      const sy = cy - 4 - p * 34;
      ctx.fillStyle = `rgba(235, 234, 232, ${((1 - p) * 0.42).toFixed(3)})`;
      ctx.beginPath();
      ctx.arc(sx, sy, 4 + p * 8, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  ctx.restore();
}

function drawTree(ctx, t, timeSec) {
  const sway = Math.sin(timeSec * 1.4 + t.phase) * 2.2;
  ctx.save();
  ctx.translate(t.x, t.y);

  // Soft canopy ground shadow
  ctx.fillStyle = 'rgba(18, 28, 22, 0.26)';
  ctx.beginPath();
  ctx.ellipse(6, t.r * 0.42, t.r * 0.95, t.r * 0.56, 0.1, 0, Math.PI * 2);
  ctx.fill();

  // Trunk
  ctx.fillStyle = '#5e412b';
  ctx.fillRect(-4, 0, 8, t.r * 0.48);

  if (t.type === 'pine') {
    // Layered evergreen tiers
    const tiers = [
      { y: -2, rad: t.r * 0.95, col: '#244b36' },
      { y: -t.r * 0.42, rad: t.r * 0.76, col: '#2d5c42' },
      { y: -t.r * 0.82, rad: t.r * 0.52, col: '#3a7250' },
    ];
    for (const tier of tiers) {
      ctx.fillStyle = tier.col;
      ctx.beginPath();
      ctx.moveTo(sway * 0.6, tier.y - tier.rad * 1.15);
      ctx.lineTo(-tier.rad, tier.y + tier.rad * 0.35);
      ctx.lineTo(tier.rad, tier.y + tier.rad * 0.35);
      ctx.closePath();
      ctx.fill();
    }
  } else {
    // Warm sunlit oak canopy puffs
    const gShift = Math.round(t.hueShift);
    ctx.fillStyle = `rgb(${58 + gShift}, ${106 + gShift}, 52)`;
    ctx.beginPath();
    ctx.arc(-t.r * 0.35 + sway * 0.5, -t.r * 0.2, t.r * 0.68, 0, Math.PI * 2);
    ctx.arc(t.r * 0.35 + sway * 0.5, -t.r * 0.18, t.r * 0.64, 0, Math.PI * 2);
    ctx.arc(sway, -t.r * 0.48, t.r * 0.72, 0, Math.PI * 2);
    ctx.fill();

    // Sunlit crown highlight
    ctx.fillStyle = `rgba(${136 + gShift}, ${178 + gShift}, 82, 0.72)`;
    ctx.beginPath();
    ctx.arc(-t.r * 0.14 + sway, -t.r * 0.58, t.r * 0.44, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.restore();
}

function drawRock(ctx, r) {
  ctx.save();
  ctx.translate(r.x, r.y);
  ctx.fillStyle = 'rgba(18, 22, 26, 0.24)';
  ctx.beginPath();
  ctx.ellipse(4, r.r * 0.34, r.r * 1.04, r.r * 0.56, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#7e817d';
  ctx.beginPath();
  ctx.ellipse(0, 0, r.r, r.r * 0.72, 0.15, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#a4a7a1';
  ctx.beginPath();
  ctx.ellipse(-r.r * 0.2, -r.r * 0.18, r.r * 0.62, r.r * 0.4, 0.1, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawStandingStone(ctx, s, timeSec) {
  ctx.save();
  ctx.translate(s.x, s.y);
  ctx.fillStyle = 'rgba(18, 22, 28, 0.28)';
  ctx.beginPath();
  ctx.ellipse(5, 6, s.w * 0.9, s.w * 0.45, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.rotate(s.tilt);
  ctx.fillStyle = '#858b8e';
  ctx.beginPath();
  ctx.moveTo(-s.w * 0.5, 4);
  ctx.lineTo(-s.w * 0.38, -s.h);
  ctx.lineTo(s.w * 0.1, -s.h - 6);
  ctx.lineTo(s.w * 0.48, -s.h * 0.85);
  ctx.lineTo(s.w * 0.52, 4);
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
  ctx.fillStyle = 'rgba(20, 22, 16, 0.22)';
  ctx.beginPath();
  ctx.ellipse(4, 7, 22, 12, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#d5a846';
  ctx.beginPath();
  ctx.arc(0, 0, 18, Math.PI, 0);
  ctx.lineTo(20, 8);
  ctx.lineTo(-20, 8);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#ebd074';
  ctx.beginPath();
  ctx.arc(-4, -6, 9, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawLampPost(ctx, lp, lightStrength, timeSec) {
  ctx.save();
  ctx.translate(lp.x, lp.y);
  ctx.fillStyle = 'rgba(0,0,0,0.25)';
  ctx.beginPath();
  ctx.ellipse(2, 3, 7, 4, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#3c3e42';
  ctx.fillRect(-2, -26, 4, 28);
  ctx.fillRect(-2, -26, 10, 3);
  const pulse = 0.85 + Math.sin(timeSec * 5 + lp.x) * 0.15;
  ctx.fillStyle = lightStrength > 0.2 ? '#ffdb78' : '#b7c7cf';
  ctx.beginPath();
  ctx.arc(7, -20, 4.2 * pulse, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawBrazier(ctx, br, timeSec) {
  ctx.save();
  ctx.translate(br.x, br.y);
  ctx.fillStyle = 'rgba(0,0,0,0.28)';
  ctx.beginPath();
  ctx.ellipse(3, 6, 16, 9, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#555a5e';
  ctx.beginPath();
  ctx.arc(0, 0, 13, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#2d3135';
  ctx.beginPath();
  ctx.arc(0, -4, 9, 0, Math.PI * 2);
  ctx.fill();

  if (br.lit) {
    const fl = Math.sin(timeSec * 12 + br.x) * 2.5;
    ctx.fillStyle = '#ff9233';
    ctx.beginPath();
    ctx.moveTo(-7, -4);
    ctx.quadraticCurveTo(0, -24 + fl, 7, -4);
    ctx.fill();
    ctx.fillStyle = '#fff0a4';
    ctx.beginPath();
    ctx.moveTo(-3.5, -4);
    ctx.quadraticCurveTo(0, -16 - fl * 0.5, 3.5, -4);
    ctx.fill();
  }
  ctx.restore();
}

function drawEmberShard(ctx, sh, timeSec) {
  const bob = Math.sin(timeSec * 3.2 + sh.x * 0.04) * 4;
  ctx.save();
  ctx.translate(sh.x, sh.y + bob);
  // Glow halo
  const grad = ctx.createRadialGradient(0, -6, 2, 0, -6, 20);
  grad.addColorStop(0, 'rgba(255, 224, 120, 0.65)');
  grad.addColorStop(1, 'rgba(255, 168, 56, 0)');
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.arc(0, -6, 20, 0, Math.PI * 2);
  ctx.fill();

  // Faceted amber crystal
  ctx.fillStyle = '#ffbc42';
  ctx.beginPath();
  ctx.moveTo(0, -16);
  ctx.lineTo(8, -6);
  ctx.lineTo(0, 4);
  ctx.lineTo(-8, -6);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = '#fff3b8';
  ctx.beginPath();
  ctx.moveTo(0, -14);
  ctx.lineTo(3, -6);
  ctx.lineTo(-2, -4);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}
