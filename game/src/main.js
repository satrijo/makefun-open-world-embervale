// Main game orchestrator for "Embervale: The Lantern Road":
// initializes world, terrain, props, player & Briar, quests, NPCs, maps, HUD,
// day/night lighting, procedural audio, UI overlays, and deterministic ?shot= states.

import { WORLD_W, WORLD_H, LANDMARKS, buildWorldPropsAndColliders } from './world-layout.js';
import { TerrainPainter } from './terrain-paint.js';
import { drawGroundStructures, collectPropRenderables } from './props-and-buildings.js';
import { PlayerAndHorse } from './player-and-horse.js';
import { QuestSystem, QUEST_DEFS } from './quests-and-journal.js';
import { NpcsAndWildlife } from './npcs-and-wildlife.js';
import { MapAndMinimap } from './map-and-minimap.js';
import { HudAndCompass } from './hud-and-compass.js';
import { DayCycleAndWeather } from './day-cycle-and-weather.js';
import { AudioEngine } from './audio.js';
import { InputManager } from './input.js';

const VIEW_W = 1280;
const VIEW_H = 720;

const canvas = document.getElementById('game-canvas');
const ctx = canvas.getContext('2d');
canvas.width = VIEW_W;
canvas.height = VIEW_H;

const ui = {
  titleOverlay: document.getElementById('title-overlay'),
  howOverlay: document.getElementById('how-overlay'),
  pauseOverlay: document.getElementById('pause-overlay'),
  journalOverlay: document.getElementById('journal-overlay'),
  journalBody: document.getElementById('journal-body'),
  winOverlay: document.getElementById('win-overlay'),
  winStats: document.getElementById('win-stats'),
  btnStart: document.getElementById('btn-start'),
  btnHow: document.getElementById('btn-how'),
  btnHowClose: document.getElementById('btn-how-close'),
  btnResume: document.getElementById('btn-resume'),
  btnRestart: document.getElementById('btn-restart'),
  btnJournalClose: document.getElementById('btn-journal-close'),
  btnFreeRoam: document.getElementById('btn-free-roam'),
  btnPlayAgain: document.getElementById('btn-play-again'),
};

const params = new URLSearchParams(window.location.search);
const shotMode = params.get('shot'); // 'cover' | 'map' | 'ride' | 'shrine' | null

const worldProps = buildWorldPropsAndColliders(2026);
const terrain = new TerrainPainter();
const player = new PlayerAndHorse();
const quests = new QuestSystem();
const npcs = new NpcsAndWildlife(909);
const maps = new MapAndMinimap();
const hud = new HudAndCompass();
const dayCycle = new DayCycleAndWeather(77);
const audio = new AudioEngine();
const input = new InputManager(canvas);

let screen = 'title'; // 'title' | 'play' | 'pause' | 'map' | 'journal' | 'win'
let timeSec = 0;
let camX = player.x - VIEW_W / 2;
let camY = player.y - VIEW_H / 2;
let showcaseMoths = [];

function formatTime(sec) {
  const m = Math.floor(sec / 60);
  const s = Math.floor(sec % 60);
  return `${m}m ${String(s).padStart(2, '0')}s`;
}

function syncOverlays() {
  ui.titleOverlay.classList.toggle('hidden', screen !== 'title');
  ui.pauseOverlay.classList.toggle('hidden', screen !== 'pause');
  ui.journalOverlay.classList.toggle('hidden', screen !== 'journal');
  ui.winOverlay.classList.toggle('hidden', screen !== 'win');
  if (screen === 'journal') renderJournalHtml();
  if (screen === 'win') renderWinStatsHtml();
}

function renderJournalHtml() {
  const rows = QUEST_DEFS.map((q, idx) => {
    const done = quests.completedIds.has(q.id);
    const active = idx === quests.activeIndex;
    const status = done ? 'Completed' : active ? 'Active' : 'Upcoming';
    const cls = done ? 'done' : active ? 'active' : 'locked';
    return `<div class="quest-item ${cls}">
      <div class="quest-head"><span>${idx + 1}. ${q.title}</span><span class="badge">${status}</span></div>
      <p>${q.summary}</p>
    </div>`;
  }).join('');

  ui.journalBody.innerHTML = `
    <div class="journal-stats">
      <span>Landmarks: <strong>${quests.discoveredLandmarks.size}/${LANDMARKS.length}</strong></span>
      <span>Ember Shards: <strong>${quests.getCollectedShardsCount()}/${quests.shards.length}</strong></span>
      <span>Embermoths: <strong>${quests.getCollectedMothsCount()}/5</strong></span>
    </div>
    <div class="quest-list">${rows}</div>
  `;
}

function renderWinStatsHtml() {
  ui.winStats.innerHTML = `
    <div class="stat-box"><span>Journey Time</span><strong>${formatTime(quests.elapsedSec)}</strong></div>
    <div class="stat-box"><span>Landmarks Found</span><strong>${quests.discoveredLandmarks.size} / ${LANDMARKS.length}</strong></div>
    <div class="stat-box"><span>Embermoths</span><strong>${quests.getCollectedMothsCount()} / 5</strong></div>
    <div class="stat-box"><span>Ember Shards</span><strong>${quests.getCollectedShardsCount()} / ${quests.shards.length}</strong></div>
  `;
}

function resetGame() {
  quests.reset();
  player.x = 2310;
  player.y = 2470;
  player.vx = 0;
  player.vy = 0;
  player.mounted = false;
  player.horse.x = 2250;
  player.horse.y = 2395;
  player.stamina = 100;
  player.waypoint = null;
  player.particles = [];
  dayCycle.setTime(10.5, false);
  showcaseMoths = [];
  hud.toasts = [];
  hud.dialogue = null;
  screen = 'play';
  syncOverlays();
  hud.pushToast('Embervale: The Lantern Road', 'Collect Lantern Oil at Hearth Hall, or mount Briar at the stable [E].');
}

/** Configure deterministic, hand-composed showcase states for ?shot=cover|map|ride|shrine. */
function applyShotState(mode) {
  quests.reset();
  showcaseMoths = [];
  ui.howOverlay.classList.add('hidden');

  if (mode === 'cover') {
    // Rich blue-gold twilight on horseback crossing Lantern Bridge with Village + glowing route + moths
    dayCycle.setTime(19.05, true);
    timeSec = 14.2;
    quests.hasOil = true;
    quests.discoveredLandmarks.add('village');
    quests.discoveredLandmarks.add('lighthouse');
    quests.discoveredLandmarks.add('windmill');
    quests.shards[0].collected = true;
    quests.shards[1].collected = true;
    quests.shards[2].collected = true;
    quests.shards[3].collected = true;
    quests.elapsedSec = 215;

    player.mounted = true;
    player.x = 2005;
    player.y = 2528;
    player.facing = 'left';
    player.facingAngle = Math.PI - 0.28;
    player.lanternAngle = Math.PI - 0.16;
    player.moving = true;
    player.walkPhase = 2.4;
    player.stamina = 78;
    player.horse.x = player.x;
    player.horse.y = player.y;
    player.horse.angle = player.facingAngle;

    // Seed dust puffs behind hooves + twilight embermoths fluttering over bridge & village road
    player.particles = [
      { kind: 'dust', x: 2046, y: 2522, vx: 0, vy: 0, r: 10, life: 0.44, maxLife: 0.55 },
      { kind: 'dust', x: 2070, y: 2514, vx: 0, vy: 0, r: 14, life: 0.30, maxLife: 0.55 },
    ];
    showcaseMoths = [
      { x: 1895, y: 2450, phase: 0.5 },
      { x: 1945, y: 2610, phase: 1.9 },
      { x: 2110, y: 2435, phase: 3.2 },
      { x: 1790, y: 2585, phase: 4.1 },
      { x: 2215, y: 2595, phase: 2.4 },
      { x: 1655, y: 2655, phase: 1.1 },
    ];

    // Frame Emberhearth Village (right), Lantern Bridge & Rider (center), curving golden road & wheatfields (left)
    camX = 1445;
    camY = 2165;
    screen = 'play';
    syncOverlays();
  } else if (mode === 'map') {
    dayCycle.setTime(13.5, true);
    timeSec = 22.0;
    quests.completedIds.add('q1-oil');
    quests.completedIds.add('q2-moths');
    quests.completedIds.add('q3-windmill');
    quests.activeIndex = 3; // Highland Road braziers
    quests.hasOil = true;
    quests.windmillBellRung = true;
    quests.hasFlour = true;
    quests.braziers[0].lit = true;
    quests.moths.forEach((m) => (m.collected = true));
    quests.shards.slice(0, 7).forEach((s) => (s.collected = true));
    ['village', 'lighthouse', 'windmill', 'pineforest', 'stones', 'watchtower'].forEach((id) =>
      quests.discoveredLandmarks.add(id)
    );

    player.mounted = false;
    player.x = 2490;
    player.y = 1525;
    player.facingAngle = 0.2;
    player.horse.x = 2410;
    player.horse.y = 1545;
    player.waypoint = { x: 3630, y: 1475 };

    camX = player.x - VIEW_W / 2;
    camY = player.y - VIEW_H / 2;
    screen = 'map';
    syncOverlays();
  } else if (mode === 'ride') {
    // Bright sunlit day galloping through golden wheatfields toward Bramblecrest Windmill
    dayCycle.setTime(11.2, true);
    timeSec = 18.6;
    quests.completedIds.add('q1-oil');
    quests.completedIds.add('q2-moths');
    quests.activeIndex = 2; // Windmill bell quest
    quests.hasOil = true;
    quests.moths.forEach((m) => (m.collected = true));
    quests.shards.slice(0, 5).forEach((s) => (s.collected = true));
    ['village', 'lighthouse', 'windmill', 'pineforest'].forEach((id) => quests.discoveredLandmarks.add(id));

    player.mounted = true;
    player.x = 1640;
    player.y = 2005;
    player.facing = 'up';
    player.facingAngle = -Math.PI * 0.45;
    player.lanternAngle = -Math.PI * 0.42;
    player.moving = true;
    player.walkPhase = 1.6;
    player.stamina = 64;
    player.horse.x = player.x;
    player.horse.y = player.y;

    player.particles = [
      { kind: 'dust', x: 1632, y: 2044, vx: 0, vy: 0, r: 11, life: 0.50, maxLife: 0.55 },
      { kind: 'dust', x: 1624, y: 2074, vx: 0, vy: 0, r: 15, life: 0.38, maxLife: 0.55 },
      { kind: 'dust', x: 1618, y: 2104, vx: 0, vy: 0, r: 18, life: 0.25, maxLife: 0.55 },
    ];

    camX = 1045;
    camY = 1485;
    screen = 'play';
    syncOverlays();
  } else if (mode === 'shrine') {
    // Night at Skycrest Summit Shrine with Great Lantern blazing & Victory stats card
    dayCycle.setTime(21.75, true);
    timeSec = 31.4;
    QUEST_DEFS.forEach((q) => quests.completedIds.add(q.id));
    quests.activeIndex = QUEST_DEFS.length;
    quests.hasOil = true;
    quests.windmillBellRung = true;
    quests.hasFlour = true;
    quests.braziers.forEach((b) => (b.lit = true));
    quests.moths.forEach((m) => (m.collected = true));
    quests.shards.slice(0, 10).forEach((s) => (s.collected = true));
    LANDMARKS.forEach((l) => quests.discoveredLandmarks.add(l.id));
    quests.greatLanternLit = true;
    quests.won = true;
    quests.elapsedSec = 524;

    player.mounted = false;
    player.x = 3925;
    player.y = 830;
    player.facing = 'up';
    player.facingAngle = -Math.PI * 0.35;
    player.lanternAngle = -Math.PI * 0.35;
    player.horse.x = 3855;
    player.horse.y = 868;
    player.horse.angle = -0.3;

    showcaseMoths = [
      { x: 3885, y: 745, phase: 0.6 },
      { x: 4045, y: 755, phase: 2.1 },
      { x: 3960, y: 690, phase: 3.7 },
    ];

    // Shift camera slightly so the blazing shrine sits cleanly left-of-center beside the win panel
    camX = 3520;
    camY = 470;
    screen = 'win';
    syncOverlays();
  }
}

// Wire HTML UI controls
ui.btnStart.addEventListener('click', () => {
  audio.unlock();
  resetGame();
});
ui.btnHow.addEventListener('click', () => {
  ui.howOverlay.classList.remove('hidden');
});
ui.btnHowClose.addEventListener('click', () => {
  ui.howOverlay.classList.add('hidden');
});
ui.btnResume.addEventListener('click', () => {
  screen = 'play';
  syncOverlays();
});
ui.btnRestart.addEventListener('click', () => {
  resetGame();
});
ui.btnJournalClose.addEventListener('click', () => {
  screen = 'play';
  syncOverlays();
});
ui.btnFreeRoam.addEventListener('click', () => {
  quests.winDismissed = true;
  screen = 'play';
  syncOverlays();
});
ui.btnPlayAgain.addEventListener('click', () => {
  resetGame();
});

function handleEvents(events) {
  for (const ev of events) {
    if (ev.type === 'discovery') {
      hud.pushToast(`Discovered: ${ev.title}`, ev.subtitle, '#8ee6d4');
      audio.playChime(587.33);
    } else if (ev.type === 'shard') {
      hud.pushToast(ev.title, ev.subtitle, '#ffd35c');
      audio.playChime(783.99);
    } else if (ev.type === 'moth') {
      hud.pushToast(ev.title, ev.subtitle, '#ffdf86');
      audio.playChime(659.25);
    } else if (ev.type === 'bell') {
      hud.pushToast(ev.title, ev.subtitle, '#f5c754');
      audio.playBell();
    } else if (ev.type === 'brazier') {
      hud.pushToast(ev.title, ev.subtitle, '#ff9d42');
      audio.playBrazierIgnite();
    } else if (ev.type === 'step') {
      hud.pushToast(ev.title, ev.subtitle, '#ffd468');
      audio.playChime(523.25);
    } else if (ev.type === 'quest_complete') {
      hud.pushToast(ev.title, ev.subtitle, '#ffe066');
      audio.playQuestFanfare();
      // Gentle dusk shift when starting Quest 2 (embermoths at dusk)
      if (ev.questId === 'q1-oil' && dayCycle.timeOfDay < 17.5) {
        dayCycle.setTime(18.1, false);
      }
      if (quests.won && !quests.winDismissed) {
        dayCycle.setTime(21.6, false);
        screen = 'win';
        syncOverlays();
      }
    }
  }
}

function update(dt) {
  timeSec += dt;

  // Global mute toggle (N)
  if (input.consumePress('KeyN')) {
    audio.unlock();
    const muted = audio.toggleMute();
    hud.pushToast(muted ? 'Audio Muted' : 'Audio Enabled', 'Press N anytime to toggle sound.', '#cfd8dc');
  }

  // Title vista gently animates valley behind start card
  if (screen === 'title') {
    dayCycle.update(dt * 0.4);
    npcs.update(dt);
    camX = 1650 + Math.sin(timeSec * 0.12) * 140;
    camY = 2120 + Math.cos(timeSec * 0.09) * 80;
    if (input.consumePress(['Enter', 'Space'])) {
      audio.unlock();
      resetGame();
    }
    input.endFrame();
    return;
  }

  // Map toggle (M or Tab)
  if (input.consumePress(['KeyM', 'Tab'])) {
    if (screen === 'play') screen = 'map';
    else if (screen === 'map') screen = 'play';
    syncOverlays();
  }

  // Journal toggle (J)
  if (input.consumePress('KeyJ')) {
    if (screen === 'play') screen = 'journal';
    else if (screen === 'journal') screen = 'play';
    syncOverlays();
  }

  // Pause / Escape
  if (input.consumePress(['KeyP', 'Escape'])) {
    if (screen === 'play') screen = 'pause';
    else if (screen === 'pause' || screen === 'map' || screen === 'journal') screen = 'play';
    syncOverlays();
  }

  if (screen === 'map') {
    const click = input.consumeClick();
    if (click) {
      const worldPt = maps.screenToWorldOnFullMap(click.x, click.y);
      if (worldPt) {
        player.waypoint = worldPt;
        audio.playChime(620);
      }
    }
    input.endFrame();
    return;
  }

  if (screen !== 'play') {
    input.endFrame();
    return;
  }

  // Gameplay tick
  const move = input.getMoveVector();
  const sprinting = input.isSprinting();
  const mouseWorldX = camX + input.mouseX;
  const mouseWorldY = camY + input.mouseY;

  if (Math.hypot(move.x, move.y) > 0.1) audio.unlock();

  player.update(dt, move, sprinting, mouseWorldX, mouseWorldY, worldProps.colliders);
  dayCycle.update(dt);
  npcs.update(dt);
  hud.update(dt);

  const isDaytime = dayCycle.timeOfDay >= 6.5 && dayCycle.timeOfDay <= 18.5;
  audio.update(dt, player.moving, player.mounted, sprinting, isDaytime);

  // Left-click sets custom waypoint pin in world
  const click = input.consumeClick();
  if (click) {
    audio.unlock();
    player.waypoint = { x: camX + click.x, y: camY + click.y };
    audio.playChime(580);
  }
  if (player.waypoint && Math.hypot(player.x - player.waypoint.x, player.y - player.waypoint.y) < 38) {
    player.waypoint = null;
  }

  // Proximity quests, shards, moths, landmarks
  handleEvents(quests.update(dt, player.x, player.y, timeSec));

  // E interaction priority: Quest action -> NPC dialogue -> Campfire rest -> Mount/Dismount Briar
  if (input.consumePress('KeyE')) {
    audio.unlock();
    const questEvents = quests.interact(player.x, player.y);
    if (questEvents.length > 0) {
      handleEvents(questEvents);
    } else {
      const nearNpc = npcs.findNearbyNpc(player.x, player.y, 78);
      if (nearNpc) {
        const activeQ = quests.getActiveQuest();
        hud.showDialogue(`${nearNpc.name} · ${nearNpc.role}`, npcs.getNpcLine(nearNpc, activeQ?.id));
        audio.playChime(490);
      } else {
        const nearCamp = findNearbyCampfire(player.x, player.y, 78);
        if (nearCamp) {
          player.stamina = player.maxStamina;
          player.exhausted = false;
          hud.pushToast(`Rested at ${nearCamp.name}`, 'Warm hearthlight restores your stamina and steadies Briar.', '#ffba66');
          audio.playBrazierIgnite();
        } else {
          const mountResult = player.toggleMount();
          if (mountResult === 'mounted') {
            hud.pushToast('Mounted Briar', 'Hold Shift to gallop swiftly along Embervale’s roads.', '#e8b648');
            audio.playGallop();
          } else if (mountResult === 'dismounted') {
            hud.pushToast('Dismounted Briar', 'Briar will wait here until you return.', '#d7c9a6');
          }
        }
      }
    }
  }

  // Smooth camera with subtle velocity look-ahead
  const lookAheadX = player.vx * 0.24;
  const lookAheadY = player.vy * 0.24;
  const targetCamX = Math.max(0, Math.min(WORLD_W - VIEW_W, player.x + lookAheadX - VIEW_W / 2));
  const targetCamY = Math.max(0, Math.min(WORLD_H - VIEW_H, player.y + lookAheadY - VIEW_H / 2));
  camX += (targetCamX - camX) * Math.min(1, dt * 6.5);
  camY += (targetCamY - camY) * Math.min(1, dt * 6.5);

  input.endFrame();
}

function gatherLights() {
  const lights = [];
  const lanternPos = player.getLanternPosition();
  lights.push({ x: lanternPos.x, y: lanternPos.y, radius: 310, intensity: 1.0, glowAlpha: 0.40, color: '255, 190, 86', flicker: true });

  // Lamp posts
  for (const lp of worldProps.lampPosts) {
    lights.push({ x: lp.x + 8, y: lp.y - 18, radius: 155, intensity: 0.90, glowAlpha: 0.36, color: '255, 194, 92', flicker: true });
  }

  // Warm bridge corner lanterns (Lantern Bridge & Millford Bridge)
  for (const b of [
    { x: 1915, y: 2565 },
    { x: 2125, y: 2485 },
    { x: 2418, y: 1485 },
    { x: 2626, y: 1515 },
  ]) {
    lights.push({ x: b.x, y: b.y, radius: 120, intensity: 0.84, glowAlpha: 0.28, color: '255, 196, 98', flicker: true });
  }

  // Cozy traveler campfires
  if (worldProps.campfires) {
    for (const cf of worldProps.campfires) {
      lights.push({ x: cf.x, y: cf.y - 4, radius: 190, intensity: 0.96, glowAlpha: 0.50, color: '255, 162, 68', flicker: true });
    }
  }

  // Cottage windows (warm varied glow)
  for (const b of worldProps.buildings) {
    if (b.type === 'cottage' || b.type === 'hall' || b.type === 'windmill') {
      lights.push({ x: b.x, y: b.y + b.h * 0.24, radius: 138, intensity: 0.78, glowAlpha: 0.34, color: '255, 192, 92' });
    } else if (b.type === 'lighthouse') {
      lights.push({ x: b.x, y: b.y - 75, radius: 260, intensity: 0.96, glowAlpha: 0.50, color: '255, 218, 124' });
    }
  }

  // Lit highland braziers
  for (const br of quests.braziers) {
    if (br.lit) {
      lights.push({ x: br.x, y: br.y - 10, radius: 195, intensity: 0.96, glowAlpha: 0.48, color: '255, 168, 72', flicker: true });
    }
  }

  // Summit Great Lantern when lit
  if (quests.greatLanternLit) {
    lights.push({ x: 3960, y: 730, radius: 420, intensity: 1.0, glowAlpha: 0.48, color: '255, 202, 98', flicker: true });
  }

  // Glowing embermoths
  for (const m of [...quests.moths.filter((x) => !x.collected), ...showcaseMoths]) {
    lights.push({ x: m.x, y: m.y, radius: 64, intensity: 0.82, glowAlpha: 0.46, color: '255, 232, 130' });
  }
  return lights;
}

function findNearbyCampfire(px, py, maxDist = 76) {
  if (!worldProps.campfires) return null;
  for (const cf of worldProps.campfires) {
    if (Math.hypot(px - cf.x, py - cf.y) < maxDist) return cf;
  }
  return null;
}

function getActionPrompt() {
  if (screen !== 'play') return null;
  const qp = quests.getNearbyActionPrompt(player.x, player.y);
  if (qp) return qp;
  const npc = npcs.findNearbyNpc(player.x, player.y, 76);
  if (npc) return `[E] Speak with ${npc.name}`;
  const camp = findNearbyCampfire(player.x, player.y, 76);
  if (camp) return `[E] Rest at ${camp.name}`;
  if (player.canMountHorse()) return '[E] Mount Briar';
  return null;
}

function render() {
  ctx.clearRect(0, 0, VIEW_W, VIEW_H);

  // 1. Painted valley terrain & animated water
  terrain.draw(ctx, camX, camY, VIEW_W, VIEW_H, timeSec);

  // 2. Bridges, harbour pier, moored boats, gardens, pasture fences, village well
  const lightState = dayCycle.getLightingState();
  drawGroundStructures(ctx, worldProps, timeSec, camX, camY, VIEW_W, VIEW_H, lightState.lanternStrength);

  // 3. World route stepping dots & waypoint pin
  if (screen !== 'title') {
    hud.drawWorldGuides(ctx, player, quests, camX, camY, timeSec);
  }

  // 4. Hoof dust puffs & shallow water ripples
  player.drawParticles(ctx, camX, camY);

  // 5. Y-sorted props, buildings, trees, bushes, campfires, NPCs, sheep, Briar, and player
  const renderables = [
    ...collectPropRenderables(worldProps, quests, timeSec, lightState.lanternStrength, camX, camY, VIEW_W, VIEW_H),
    ...npcs.collectRenderables(camX, camY, VIEW_W, VIEW_H, timeSec),
  ];

  if (screen !== 'title') {
    if (!player.mounted) {
      renderables.push({ y: player.horse.y + 10, draw: (c) => player.drawParkedHorse(c, timeSec) });
    }
    renderables.push({ y: player.y + 10, draw: (c) => player.drawPlayer(c, timeSec) });
  }

  renderables.sort((a, b) => a.y - b.y);
  ctx.save();
  ctx.translate(-camX, -camY);
  for (const item of renderables) {
    item.draw(ctx);
  }
  ctx.restore();

  // 6. Airborne embermoths & soaring valley birds
  npcs.drawAirborne(ctx, quests.moths, camX, camY, VIEW_W, VIEW_H, timeSec, showcaseMoths);

  // 7. Drifting cloud shadows + Day/Dusk/Night lantern lighting + wind wisps
  dayCycle.drawCloudShadows(ctx, camX, camY, VIEW_W, VIEW_H);
  dayCycle.drawLightingAndWeather(ctx, VIEW_W, VIEW_H, camX, camY, gatherLights(), timeSec);

  // 8. Gameplay HUD & Minimap (or Full Parchment Map)
  if (screen === 'play' || screen === 'pause' || screen === 'journal') {
    hud.drawHud(ctx, VIEW_W, VIEW_H, player, quests, dayCycle, audio.muted, getActionPrompt(), timeSec);
    maps.drawMinimap(ctx, VIEW_W, VIEW_H, player, quests, timeSec);
  } else if (screen === 'map') {
    maps.drawFullMap(ctx, VIEW_W, VIEW_H, player, quests, timeSec);
  }
}

// Initialize either deterministic screenshot mode or live title vista
if (shotMode) {
  applyShotState(shotMode);
  render();
  // Signal screenshot harnesses that deterministic frame is fully painted
  window.__EMBERVALE_READY = true;
} else {
  dayCycle.setTime(17.9, false);
  syncOverlays();
  let last = performance.now();
  function frame(now) {
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    update(dt);
    render();
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
}
