// Pure separable 5-quest chain, landmark discovery tracker, embermoth & shard collectibles,
// and route-point builder for minimap/full map gold objective lines.

import { LANDMARKS, BRAZIERS, EMBER_SHARDS, POINTS_OF_INTEREST } from './world-layout.js';

export const QUEST_DEFS = [
  {
    id: 'q1-oil',
    title: 'Oil for the Beacon',
    summary: 'Carry a cask of Emberhearth lantern oil along the coastal road to Keeper Orin at Lantern Point Lighthouse.',
    step1Text: 'Collect Lantern Oil at Emberhearth Village Hall (E)',
    step2Text: 'Deliver Lantern Oil to Keeper Orin at Lantern Point Lighthouse (E)',
  },
  {
    id: 'q2-moths',
    title: 'Lanterns of the Pine',
    summary: 'Venture into Whispering Pines in the northwest and gather 5 glowing Embermoths as twilight settles.',
    objectiveText: 'Gather Embermoths in Whispering Pines',
  },
  {
    id: 'q3-windmill',
    title: "The Miller's Charge",
    summary: 'Climb Bramblecrest Windmill, ring the brass bell for Miller Bram, and carry his flour sack to Lantern Point Harbour.',
    step1Text: 'Ring the brass bell at Bramblecrest Windmill (E)',
    step2Text: "Deliver Miller Bram's flour to Harbourmaster Tess at the pier (E)",
  },
  {
    id: 'q4-braziers',
    title: 'The Highland Road',
    summary: 'Cross Millford Bridge past Cragwatch Ruins and ignite all 3 roadside braziers guiding travelers up the peaks.',
    objectiveText: 'Light the 3 roadside braziers along the highland ascent (E)',
  },
  {
    id: 'q5-shrine',
    title: 'The Great Lantern',
    summary: 'Ascend to Skycrest Summit Shrine in the northeast and ignite the Great Lantern overlooking Embervale.',
    objectiveText: 'Ignite the Great Lantern at Skycrest Summit Shrine (E)',
  },
];

/** Five Embermoths fluttering in Whispering Pines clearings. */
export const INITIAL_MOTHS = [
  { id: 'moth-1', baseX: 1120, baseY: 1190, phase: 0.4 },
  { id: 'moth-2', baseX: 930, baseY: 1110, phase: 1.8 },
  { id: 'moth-3', baseX: 835, baseY: 960, phase: 3.1 },
  { id: 'moth-4', baseX: 1020, baseY: 880, phase: 4.5 },
  { id: 'moth-5', baseX: 1160, baseY: 975, phase: 5.7 },
];

export class QuestSystem {
  constructor() {
    this.reset();
  }

  reset() {
    this.activeIndex = 0; // 0..4, 5 = all complete
    this.completedIds = new Set();
    this.hasOil = false;
    this.windmillBellRung = false;
    this.hasFlour = false;
    this.greatLanternLit = false;
    this.won = false;
    this.winDismissed = false;
    this.elapsedSec = 0;

    this.discoveredLandmarks = new Set(
      LANDMARKS.filter((l) => l.discoveredByDefault).map((l) => l.id)
    );

    this.braziers = BRAZIERS.map((b) => ({ ...b, lit: false }));
    this.shards = EMBER_SHARDS.map((s) => ({ ...s, collected: false }));
    this.moths = INITIAL_MOTHS.map((m) => ({
      ...m,
      x: m.baseX,
      y: m.baseY,
      collected: false,
    }));
  }

  getActiveQuest() {
    if (this.activeIndex >= QUEST_DEFS.length) return null;
    return QUEST_DEFS[this.activeIndex];
  }

  getCollectedMothsCount() {
    return this.moths.filter((m) => m.collected).length;
  }

  getCollectedShardsCount() {
    return this.shards.filter((s) => s.collected).length;
  }

  getLitBraziersCount() {
    return this.braziers.filter((b) => b.lit).length;
  }

  /** Returns current objective title, detail line, progress pill, and world target {x, y}. */
  getObjectiveInfo() {
    const q = this.getActiveQuest();
    if (!q) {
      return {
        title: 'The Valley Illuminated',
        detail: 'All 5 quests complete — roam Embervale freely to find remaining shards & landmarks.',
        progress: '5/5',
        target: null,
      };
    }

    if (q.id === 'q1-oil') {
      if (!this.hasOil) {
        return {
          title: q.title,
          detail: q.step1Text,
          progress: 'Step 1/2',
          target: POINTS_OF_INTEREST.oilCrate,
        };
      }
      return {
        title: q.title,
        detail: q.step2Text,
        progress: 'Step 2/2',
        target: POINTS_OF_INTEREST.lighthouseKeeper,
      };
    }

    if (q.id === 'q2-moths') {
      const n = this.getCollectedMothsCount();
      const next = this.moths.find((m) => !m.collected) || { x: 980, y: 1020 };
      return {
        title: q.title,
        detail: `${q.objectiveText} (${n}/5)`,
        progress: `${n}/5`,
        target: { x: next.x, y: next.y },
      };
    }

    if (q.id === 'q3-windmill') {
      if (!this.windmillBellRung) {
        return {
          title: q.title,
          detail: q.step1Text,
          progress: 'Step 1/2',
          target: POINTS_OF_INTEREST.windmillBell,
        };
      }
      return {
        title: q.title,
        detail: q.step2Text,
        progress: 'Step 2/2',
        target: POINTS_OF_INTEREST.harbourDock,
      };
    }

    if (q.id === 'q4-braziers') {
      const lit = this.getLitBraziersCount();
      const next = this.braziers.find((b) => !b.lit) || this.braziers[2];
      return {
        title: q.title,
        detail: `${q.objectiveText} (${lit}/3)`,
        progress: `${lit}/3`,
        target: { x: next.x, y: next.y },
      };
    }

    return {
      title: q.title,
      detail: q.objectiveText,
      progress: 'Final',
      target: POINTS_OF_INTEREST.greatLantern,
    };
  }

  /**
   * Returns an ordered polyline of road waypoints from player -> current objective
   * for crisp gold route guides on minimap, full parchment map, and subtle ground trail.
   */
  getObjectiveRoute(px, py) {
    const info = this.getObjectiveInfo();
    if (!info.target) return [];
    const tx = info.target.x;
    const ty = info.target.y;

    // Road-aware key junctions so routes naturally hug bridges & highland roads
    const q = this.getActiveQuest();
    const pts = [{ x: px, y: py }];
    if (q) {
      if (q.id === 'q1-oil' && this.hasOil && px > 1950) {
        pts.push({ x: 2020, y: 2525 }, { x: 1610, y: 2675 });
      } else if (q.id === 'q2-moths' && py > 1800) {
        pts.push({ x: 1660, y: 1720 }, { x: 1320, y: 1420 });
      } else if (q.id === 'q3-windmill' && this.windmillBellRung && py < 2350) {
        pts.push({ x: 1620, y: 2040 }, { x: 1830, y: 2595 }, { x: 1500, y: 2720 });
      } else if (q.id === 'q4-braziers' && px < 2600) {
        pts.push({ x: 2522, y: 1500 }, { x: 2750, y: 1630 }, { x: 3150, y: 1785 });
      } else if (q.id === 'q5-shrine' && py > 1200) {
        pts.push({ x: 3560, y: 1610 }, { x: 3740, y: 1340 }, { x: 3880, y: 1060 });
      }
    }
    pts.push({ x: tx, y: ty });
    return pts;
  }

  /** Proximity tick: updates fluttering moths, checks landmark discoveries, shard pickups, moth catches. */
  update(dt, px, py, timeSec) {
    const events = [];
    if (!this.won) this.elapsedSec += dt;

    // Landmark discovery by proximity
    for (const lm of LANDMARKS) {
      if (!this.discoveredLandmarks.has(lm.id) && Math.hypot(px - lm.x, py - lm.y) <= lm.radius) {
        this.discoveredLandmarks.add(lm.id);
        events.push({ type: 'discovery', title: lm.name, subtitle: lm.subtitle });
      }
    }

    // Ember Shard auto-pickup by proximity
    for (const sh of this.shards) {
      if (!sh.collected && Math.hypot(px - sh.x, py - sh.y) <= 40) {
        sh.collected = true;
        events.push({
          type: 'shard',
          title: `Ember Shard Found (${this.getCollectedShardsCount()}/${this.shards.length})`,
          subtitle: sh.hint,
        });
      }
    }

    // Embermoth flutter + catch
    for (const m of this.moths) {
      if (m.collected) continue;
      m.x = m.baseX + Math.cos(timeSec * 1.1 + m.phase) * 34;
      m.y = m.baseY + Math.sin(timeSec * 1.6 + m.phase * 1.3) * 24;
      if (Math.hypot(px - m.x, py - m.y) <= 44) {
        m.collected = true;
        const count = this.getCollectedMothsCount();
        events.push({
          type: 'moth',
          title: `Embermoth Caught (${count}/5)`,
          subtitle: count < 5 ? 'Its soft amber wings warm your lantern.' : 'All five twilight moths gathered!',
        });
        if (this.activeIndex === 1 && count >= 5) {
          this._completeActiveQuest(events);
        }
      }
    }

    return events;
  }

  /** Returns a short contextual action prompt if player stands near an interactive quest point. */
  getNearbyActionPrompt(px, py) {
    const q = this.getActiveQuest();
    if (!q) return null;

    if (q.id === 'q1-oil') {
      if (!this.hasOil && Math.hypot(px - POINTS_OF_INTEREST.oilCrate.x, py - POINTS_OF_INTEREST.oilCrate.y) < 88) {
        return '[E] Take Lantern Oil Cask';
      }
      if (this.hasOil && Math.hypot(px - POINTS_OF_INTEREST.lighthouseKeeper.x, py - POINTS_OF_INTEREST.lighthouseKeeper.y) < 105) {
        return '[E] Deliver Oil to Keeper Orin';
      }
    } else if (q.id === 'q3-windmill') {
      if (!this.windmillBellRung && Math.hypot(px - POINTS_OF_INTEREST.windmillBell.x, py - POINTS_OF_INTEREST.windmillBell.y) < 95) {
        return '[E] Ring Windmill Bell & Take Flour';
      }
      if (this.windmillBellRung && Math.hypot(px - POINTS_OF_INTEREST.harbourDock.x, py - POINTS_OF_INTEREST.harbourDock.y) < 110) {
        return '[E] Deliver Flour to Harbourmaster Tess';
      }
    } else if (q.id === 'q4-braziers') {
      for (const b of this.braziers) {
        if (!b.lit && Math.hypot(px - b.x, py - b.y) < 86) {
          return `[E] Light ${b.name}`;
        }
      }
    } else if (q.id === 'q5-shrine') {
      if (!this.greatLanternLit && Math.hypot(px - POINTS_OF_INTEREST.greatLantern.x, py - POINTS_OF_INTEREST.greatLantern.y) < 105) {
        return '[E] Ignite the Great Lantern';
      }
    }
    return null;
  }

  /** Execute E interaction at player's position. Returns list of emitted events. */
  interact(px, py) {
    const events = [];
    const q = this.getActiveQuest();
    if (!q) return events;

    if (q.id === 'q1-oil') {
      if (!this.hasOil && Math.hypot(px - POINTS_OF_INTEREST.oilCrate.x, py - POINTS_OF_INTEREST.oilCrate.y) < 88) {
        this.hasOil = true;
        events.push({
          type: 'step',
          title: 'Lantern Oil Collected',
          subtitle: 'Follow the south road across Lantern Bridge to Lantern Point.',
        });
      } else if (this.hasOil && Math.hypot(px - POINTS_OF_INTEREST.lighthouseKeeper.x, py - POINTS_OF_INTEREST.lighthouseKeeper.y) < 105) {
        this._completeActiveQuest(events);
        // If player already collected moths early, check completion immediately
        if (this.activeIndex === 1 && this.getCollectedMothsCount() >= 5) {
          this._completeActiveQuest(events);
        }
      }
    } else if (q.id === 'q3-windmill') {
      if (!this.windmillBellRung && Math.hypot(px - POINTS_OF_INTEREST.windmillBell.x, py - POINTS_OF_INTEREST.windmillBell.y) < 95) {
        this.windmillBellRung = true;
        this.hasFlour = true;
        events.push({
          type: 'bell',
          title: 'Windmill Bell Rung!',
          subtitle: "Miller Bram hands you a flour sack for Lantern Point Harbour.",
        });
      } else if (this.windmillBellRung && Math.hypot(px - POINTS_OF_INTEREST.harbourDock.x, py - POINTS_OF_INTEREST.harbourDock.y) < 110) {
        this._completeActiveQuest(events);
      }
    } else if (q.id === 'q4-braziers') {
      for (const b of this.braziers) {
        if (!b.lit && Math.hypot(px - b.x, py - b.y) < 86) {
          b.lit = true;
          const lit = this.getLitBraziersCount();
          events.push({
            type: 'brazier',
            title: `${b.name} Lit (${lit}/3)`,
            subtitle: lit < 3 ? 'Golden fire answers down the highland road.' : 'All highland braziers blaze bright!',
          });
          if (lit >= 3) this._completeActiveQuest(events);
          break;
        }
      }
    } else if (q.id === 'q5-shrine') {
      if (!this.greatLanternLit && Math.hypot(px - POINTS_OF_INTEREST.greatLantern.x, py - POINTS_OF_INTEREST.greatLantern.y) < 105) {
        this.greatLanternLit = true;
        this.won = true;
        this._completeActiveQuest(events);
      }
    }

    return events;
  }

  _completeActiveQuest(events) {
    const q = QUEST_DEFS[this.activeIndex];
    if (!q) return;
    this.completedIds.add(q.id);
    this.activeIndex += 1;
    const next = QUEST_DEFS[this.activeIndex];
    events.push({
      type: 'quest_complete',
      questId: q.id,
      title: `Quest Complete: ${q.title}`,
      subtitle: next ? `New Quest: ${next.title}` : 'The Great Lantern illuminates all of Embervale!',
    });
  }
}
