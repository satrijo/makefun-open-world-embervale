// Named NPC villagers with wandering patrols & quest-aware one-liners,
// plus soaring valley birds, sheep in the wheatfields, and glowing pine-forest embermoths.

import { createRng, WORLD_W, WORLD_H } from './world-layout.js';

const NPC_DEFS = [
  {
    id: 'mara',
    name: 'Hearthkeeper Mara',
    role: 'Village Elder',
    homeX: 2375,
    homeY: 2430,
    cloak: '#7b3a2e',
    lines: {
      'q1-oil': 'Take the oil cask beside Hearth Hall — Orin needs it before dusk falls!',
      'q2-moths': 'Five embermoths dance among the northwest pines as the sun dips low.',
      default: 'May your lantern keep the road warm, traveler. Briar waits at the stable.',
    },
  },
  {
    id: 'orin',
    name: 'Keeper Orin',
    role: 'Lighthouse Keeper',
    homeX: 1195,
    homeY: 2820,
    cloak: '#37586c',
    lines: {
      'q1-oil': 'Bring the lantern oil close and press E — the sea mist thickens tonight!',
      default: 'With fresh oil in the lamp, ships can spot Lantern Point from leagues out.',
    },
  },
  {
    id: 'tess',
    name: 'Harbourmaster Tess',
    role: 'Harbourmaster',
    homeX: 1255,
    homeY: 2915,
    cloak: '#4e6340',
    lines: {
      'q3-windmill': 'Ring Bramblecrest bell and fetch Bram’s flour down to the pier for me!',
      default: 'The evening tide is calm. Look east if you want the finest view of the valley.',
    },
  },
  {
    id: 'bram',
    name: 'Miller Bram',
    role: 'Hill Miller',
    homeX: 1625,
    homeY: 1715,
    cloak: '#9a723c',
    lines: {
      'q3-windmill': 'Pull that brass bell on the mill wall, then carry this flour to Tess at Harbour!',
      default: 'Golden wheat as far as the eye can see — wind’s good for grinding today.',
    },
  },
  {
    id: 'fenn',
    name: 'Ranger Fenn',
    role: 'Pine Scout',
    homeX: 1180,
    homeY: 1240,
    cloak: '#2e5a3b',
    lines: {
      'q2-moths': 'Step softly into Whispering Pines — the embermoths glow brightest at twilight.',
      default: 'Watch the deer trails under the tall firs; a shard glints deep in the moss.',
    },
  },
  {
    id: 'lira',
    name: 'Stonekeeper Lira',
    role: 'Chronicle Keeper',
    homeX: 2055,
    homeY: 1035,
    cloak: '#55496d',
    lines: {
      default: 'The Standing Stones of Eld hum whenever a lantern-bearer crosses the northern road.',
    },
  },
  {
    id: 'hal',
    name: 'Watchman Hal',
    role: 'Highland Guide',
    homeX: 3290,
    homeY: 1855,
    cloak: '#5b564e',
    lines: {
      'q4-braziers': 'Light all three highland braziers along the climb so travelers never lose the switchback.',
      'q5-shrine': 'Skycrest Summit lies just up the ridge — ignite the Great Lantern for all Embervale!',
      default: 'From Cragwatch Ruins you can see Mirror Lake sparkling far below.',
    },
  },
  {
    id: 'pip',
    name: 'Shepherd Pip',
    role: 'Field Hand',
    homeX: 1745,
    homeY: 2145,
    cloak: '#6d7845',
    lines: {
      default: 'Ride Briar along the wheatfield road — nothing beats a gallop toward Bramblecrest Mill!',
    },
  },
];

export class NpcsAndWildlife {
  constructor(seed = 909) {
    const rng = createRng(seed);
    this.npcs = NPC_DEFS.map((n, idx) => ({
      ...n,
      x: n.homeX,
      y: n.homeY,
      targetX: n.homeX,
      targetY: n.homeY,
      pauseTimer: 1 + idx * 0.5,
      walkPhase: rng() * 6.28,
      facing: 1,
    }));

    this.birds = Array.from({ length: 14 }, () => ({
      x: rng() * WORLD_W,
      y: rng() * WORLD_H,
      angle: rng() * Math.PI * 2,
      speed: 48 + rng() * 28,
      turnRate: (rng() - 0.5) * 0.4,
      wingPhase: rng() * Math.PI * 2,
    }));

    // Grazing sheep near wheatfields & village pasture
    this.sheep = [
      { x: 1765, y: 2215, phase: 0.4 },
      { x: 1815, y: 2235, phase: 1.7 },
      { x: 1790, y: 2185, phase: 3.1 },
      { x: 2495, y: 2375, phase: 2.2 },
      { x: 2535, y: 2395, phase: 4.1 },
    ];
  }

  update(dt) {
    for (const n of this.npcs) {
      const dx = n.targetX - n.x;
      const dy = n.targetY - n.y;
      const dist = Math.hypot(dx, dy);
      if (dist > 4) {
        const spd = 28;
        n.x += (dx / dist) * spd * dt;
        n.y += (dy / dist) * spd * dt;
        n.facing = dx >= 0 ? 1 : -1;
        n.walkPhase += dt * 5;
      } else {
        n.pauseTimer -= dt;
        if (n.pauseTimer <= 0) {
          n.pauseTimer = 2.5 + ((n.homeX + n.walkPhase * 13) % 3);
          const ang = (n.walkPhase * 2.3 + n.homeX) % (Math.PI * 2);
          const rad = 18 + (n.homeY % 24);
          n.targetX = n.homeX + Math.cos(ang) * rad;
          n.targetY = n.homeY + Math.sin(ang) * rad;
        }
      }
    }

    for (const b of this.birds) {
      b.angle += b.turnRate * dt;
      b.x = (b.x + Math.cos(b.angle) * b.speed * dt + WORLD_W) % WORLD_W;
      b.y = (b.y + Math.sin(b.angle) * b.speed * dt + WORLD_H) % WORLD_H;
      b.wingPhase += dt * 7.5;
    }
  }

  findNearbyNpc(px, py, maxDist = 76) {
    let best = null;
    let bestD = maxDist;
    for (const n of this.npcs) {
      const d = Math.hypot(px - n.x, py - n.y);
      if (d < bestD) {
        bestD = d;
        best = n;
      }
    }
    return best;
  }

  getNpcLine(npc, activeQuestId) {
    return (activeQuestId && npc.lines[activeQuestId]) || npc.lines.default;
  }

  /** Collect depth-sorted NPCs and grazing sheep for main world render queue. */
  collectRenderables(camX, camY, viewW, viewH, timeSec) {
    const out = [];
    const pad = 100;

    for (const n of this.npcs) {
      if (n.x < camX - pad || n.x > camX + viewW + pad || n.y < camY - pad || n.y > camY + viewH + pad) continue;
      out.push({
        y: n.y + 8,
        draw: (ctx) => this._drawNpc(ctx, n, timeSec),
      });
    }

    for (const s of this.sheep) {
      if (s.x < camX - pad || s.x > camX + viewW + pad || s.y < camY - pad || s.y > camY + viewH + pad) continue;
      out.push({
        y: s.y + 6,
        draw: (ctx) => this._drawSheep(ctx, s, timeSec),
      });
    }
    return out;
  }

  _drawNpc(ctx, n, timeSec) {
    const bob = Math.abs(Math.sin(n.walkPhase)) * 1.8;
    ctx.save();
    ctx.translate(n.x, n.y);

    // Soft layered ground shadow
    ctx.fillStyle = 'rgba(14, 18, 22, 0.24)';
    ctx.beginPath();
    ctx.ellipse(1, 10, 12.5, 6, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(12, 16, 20, 0.18)';
    ctx.beginPath();
    ctx.ellipse(0, 9.5, 8.5, 4, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.translate(0, -bob);
    // Boots
    ctx.fillStyle = '#3c2a1d';
    ctx.beginPath();
    ctx.arc(-3.5, 7.5, 2.8, 0, Math.PI * 2);
    ctx.arc(3.5, 7.5, 2.8, 0, Math.PI * 2);
    ctx.fill();

    // Layered villager cloak & warm shawl trim
    ctx.fillStyle = n.cloak;
    ctx.beginPath();
    ctx.moveTo(-9.5, 7);
    ctx.lineTo(-7, -11.5);
    ctx.lineTo(7, -11.5);
    ctx.lineTo(9.5, 7);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = 'rgba(245, 230, 198, 0.22)';
    ctx.fillRect(-7.5, -10.5, 15, 4);
    ctx.fillStyle = 'rgba(24, 16, 12, 0.18)';
    ctx.fillRect(-8.5, 4.5, 17, 2.5);

    // Head
    ctx.fillStyle = '#efc8a3';
    ctx.beginPath();
    ctx.arc(0, -15.5, 6.0, 0, Math.PI * 2);
    ctx.fill();
    // Hair / rustic villager cap
    ctx.fillStyle = '#4e3929';
    ctx.beginPath();
    ctx.arc(0, -17.5, 6.4, Math.PI, 0);
    ctx.fill();

    // Subtle nameplate above villager
    ctx.font = '600 11px Georgia, serif';
    ctx.textAlign = 'center';
    const w = ctx.measureText(n.name).width + 12;
    ctx.fillStyle = 'rgba(18, 22, 28, 0.68)';
    ctx.beginPath();
    ctx.roundRect(-w / 2, -41, w, 16, 5);
    ctx.fill();
    ctx.strokeStyle = 'rgba(232, 198, 128, 0.28)';
    ctx.lineWidth = 1;
    ctx.stroke();
    ctx.fillStyle = '#f8ecd0';
    ctx.fillText(n.name, 0, -29);

    ctx.restore();
  }

  _drawSheep(ctx, s, timeSec) {
    const nibble = Math.sin(timeSec * 2 + s.phase) * 1.2;
    ctx.save();
    ctx.translate(s.x, s.y);
    ctx.fillStyle = 'rgba(14, 20, 14, 0.24)';
    ctx.beginPath();
    ctx.ellipse(1, 6, 12.5, 5.8, 0, 0, Math.PI * 2);
    ctx.fill();
    // Tiny legs
    ctx.fillStyle = '#3b332c';
    ctx.fillRect(-6, 3, 2.2, 4);
    ctx.fillRect(3, 3, 2.2, 4);
    // Shaded wool puffs
    ctx.fillStyle = '#dbd3c2';
    ctx.beginPath();
    ctx.arc(-4.5, 0.5, 7, 0, Math.PI * 2);
    ctx.arc(3.5, 0, 7.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#f6f1e6';
    ctx.beginPath();
    ctx.arc(-3.5, -1.5, 6.2, 0, Math.PI * 2);
    ctx.arc(3, -2, 6.5, 0, Math.PI * 2);
    ctx.arc(0, -4.5, 6, 0, Math.PI * 2);
    ctx.fill();
    // Head & tiny ear
    ctx.fillStyle = '#3c352f';
    ctx.beginPath();
    ctx.arc(9.5, 1 + nibble, 3.8, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(7.5, -1.5 + nibble, 2.5, 1.3, -0.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  /** Draw glowing Embermoths (pine forest + cover showcase motes) & overhead soaring birds. */
  drawAirborne(ctx, moths, camX, camY, viewW, viewH, timeSec, extraShowcaseMoths = []) {
    ctx.save();
    ctx.translate(-camX, -camY);

    const allMoths = [...moths.filter((m) => !m.collected), ...extraShowcaseMoths];
    for (const m of allMoths) {
      if (m.x < camX - 40 || m.x > camX + viewW + 40 || m.y < camY - 40 || m.y > camY + viewH + 40) continue;
      const flap = Math.sin(timeSec * 16 + m.phase) * 5;
      const grad = ctx.createRadialGradient(m.x, m.y, 1, m.x, m.y, 18);
      grad.addColorStop(0, 'rgba(255, 240, 155, 0.92)');
      grad.addColorStop(0.5, 'rgba(255, 198, 86, 0.42)');
      grad.addColorStop(1, 'rgba(255, 180, 60, 0)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(m.x, m.y, 18, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#fff5bd';
      ctx.beginPath();
      ctx.ellipse(m.x - 4, m.y - flap * 0.3, 4.5, 2.5, -0.4, 0, Math.PI * 2);
      ctx.ellipse(m.x + 4, m.y - flap * 0.3, 4.5, 2.5, 0.4, 0, Math.PI * 2);
      ctx.fill();
    }

    // Soaring valley birds high above
    ctx.strokeStyle = 'rgba(32, 42, 52, 0.58)';
    ctx.lineWidth = 2;
    for (const b of this.birds) {
      if (b.x < camX - 40 || b.x > camX + viewW + 40 || b.y < camY - 40 || b.y > camY + viewH + 40) continue;
      const w = Math.sin(b.wingPhase) * 5;
      ctx.save();
      ctx.translate(b.x, b.y);
      ctx.rotate(b.angle);
      ctx.beginPath();
      ctx.moveTo(-7, -6 + w);
      ctx.quadraticCurveTo(0, -1, 4, 0);
      ctx.quadraticCurveTo(0, 1, -7, 6 - w);
      ctx.stroke();
      ctx.restore();
    }

    ctx.restore();
  }
}
