// Hand-authored layout of Embervale (4800x3600): biomes, river, lake, coast, roads,
// bridges, 8 discoverable landmarks, 12 ember shards, 3 highland braziers, and colliders.

export const WORLD_W = 4800;
export const WORLD_H = 3600;

/** Mulberry32 deterministic PRNG so every world detail and demo shot is reproducible. */
export function createRng(seed = 1337) {
  let a = seed >>> 0;
  return function rng() {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** 2D smooth value noise for natural terrain patches, grass variation, and rock strata. */
export function valueNoise2D(x, y, seed = 42) {
  const xi = Math.floor(x);
  const yi = Math.floor(y);
  const xf = x - xi;
  const yf = y - yi;
  const hash = (ix, iy) => {
    let h = (ix * 374761393 + iy * 668265263 + seed * 1442695041) | 0;
    h = (h ^ (h >>> 13)) * 1274126177;
    return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
  };
  const u = xf * xf * (3 - 2 * xf);
  const v = yf * yf * (3 - 2 * yf);
  const n00 = hash(xi, yi);
  const n10 = hash(xi + 1, yi);
  const n01 = hash(xi, yi + 1);
  const n11 = hash(xi + 1, yi + 1);
  return (n00 * (1 - u) + n10 * u) * (1 - v) + (n01 * (1 - u) + n11 * u) * v;
}

export function fbm2D(x, y, octaves = 3, seed = 42) {
  let sum = 0;
  let amp = 0.5;
  let freq = 1;
  let norm = 0;
  for (let i = 0; i < octaves; i++) {
    sum += valueNoise2D(x * freq, y * freq, seed + i * 97) * amp;
    norm += amp;
    amp *= 0.5;
    freq *= 2.02;
  }
  return sum / norm;
}

/** River centerline points from Silverveil Waterfall (north) down to the southern cove. */
export const RIVER_POINTS = [
  { x: 2940, y: 420, w: 46 },
  { x: 2920, y: 660, w: 66 },
  { x: 2760, y: 980, w: 72 },
  { x: 2560, y: 1320, w: 78 },
  { x: 2500, y: 1640, w: 80 },
  { x: 2430, y: 1960, w: 82 },
  { x: 2210, y: 2280, w: 84 },
  { x: 2010, y: 2540, w: 88 },
  { x: 1860, y: 2820, w: 96 },
  { x: 1640, y: 3120, w: 118 },
  { x: 1360, y: 3440, w: 155 },
  { x: 1120, y: 3640, w: 190 },
];

/** Two bridges spanning the Ember River. */
export const BRIDGES = [
  {
    id: 'south-bridge',
    name: 'Lantern Bridge',
    x: 2020,
    y: 2525,
    angle: -0.34,
    length: 235,
    width: 78,
  },
  {
    id: 'north-bridge',
    name: 'Millford Bridge',
    x: 2522,
    y: 1500,
    angle: 0.14,
    length: 220,
    width: 74,
  },
];

/** Mirror Lake in the SE valley. */
export const LAKE = {
  cx: 3680,
  cy: 2780,
  rx: 460,
  ry: 310,
};

/** 8 Named Landmarks discoverable by proximity. */
export const LANDMARKS = [
  {
    id: 'village',
    name: 'Emberhearth Village',
    subtitle: 'Lantern-makers of the southern ford',
    x: 2340,
    y: 2440,
    radius: 340,
    icon: 'village',
    discoveredByDefault: true,
  },
  {
    id: 'lighthouse',
    name: 'Lantern Point Harbour',
    subtitle: 'Coastal piers & coastal beacon',
    x: 1180,
    y: 2860,
    radius: 340,
    icon: 'lighthouse',
    discoveredByDefault: false,
  },
  {
    id: 'windmill',
    name: 'Bramblecrest Windmill',
    subtitle: 'Golden wheatfields & hill mill',
    x: 1660,
    y: 1680,
    radius: 280,
    icon: 'windmill',
    discoveredByDefault: false,
  },
  {
    id: 'pineforest',
    name: 'Whispering Pines',
    subtitle: 'Mossy evergreens & twilight moths',
    x: 980,
    y: 1020,
    radius: 350,
    icon: 'forest',
    discoveredByDefault: false,
  },
  {
    id: 'stones',
    name: 'Standing Stones of Eld',
    subtitle: 'Ancient moss-carved monolith ring',
    x: 2060,
    y: 940,
    radius: 240,
    icon: 'stones',
    discoveredByDefault: false,
  },
  {
    id: 'waterfall',
    name: 'Silverveil Falls',
    subtitle: 'Highland cascade feeding the river',
    x: 2930,
    y: 640,
    radius: 250,
    icon: 'waterfall',
    discoveredByDefault: false,
  },
  {
    id: 'watchtower',
    name: 'Cragwatch Ruins',
    subtitle: 'Fallen bastion overlooking Mirror Lake',
    x: 3320,
    y: 1860,
    radius: 250,
    icon: 'ruin',
    discoveredByDefault: false,
  },
  {
    id: 'shrine',
    name: 'Skycrest Summit Shrine',
    subtitle: 'Sanctuary of the Great Lantern',
    x: 3960,
    y: 780,
    radius: 290,
    icon: 'shrine',
    discoveredByDefault: false,
  },
];

/** Road splines connecting the valley into readable travel routes. */
export const ROADS = [
  {
    id: 'harbour-road',
    width: 64,
    points: [
      { x: 2340, y: 2440 },
      { x: 2150, y: 2480 },
      { x: 2020, y: 2525 },
      { x: 1830, y: 2595 },
      { x: 1610, y: 2675 },
      { x: 1380, y: 2770 },
      { x: 1180, y: 2850 },
    ],
  },
  {
    id: 'windmill-road',
    width: 58,
    points: [
      { x: 1830, y: 2595 },
      { x: 1700, y: 2340 },
      { x: 1620, y: 2040 },
      { x: 1660, y: 1720 },
      { x: 1900, y: 1560 },
      { x: 2240, y: 1510 },
      { x: 2522, y: 1500 },
    ],
  },
  {
    id: 'forest-trail',
    width: 44,
    points: [
      { x: 1660, y: 1720 },
      { x: 1420, y: 1520 },
      { x: 1190, y: 1310 },
      { x: 1020, y: 1080 },
    ],
  },
  {
    id: 'stones-trail',
    width: 38,
    points: [
      { x: 1900, y: 1560 },
      { x: 1990, y: 1260 },
      { x: 2060, y: 980 },
    ],
  },
  {
    id: 'village-north-road',
    width: 54,
    points: [
      { x: 2340, y: 2440 },
      { x: 2580, y: 2220 },
      { x: 2710, y: 1910 },
      { x: 2750, y: 1630 },
      { x: 2522, y: 1500 },
    ],
  },
  {
    id: 'highland-road',
    width: 56,
    points: [
      { x: 2750, y: 1630 },
      { x: 3030, y: 1750 },
      { x: 3320, y: 1840 },
      { x: 3560, y: 1610 },
      { x: 3740, y: 1340 },
      { x: 3880, y: 1060 },
      { x: 3960, y: 810 },
    ],
  },
  {
    id: 'lake-trail',
    width: 40,
    points: [
      { x: 2580, y: 2220 },
      { x: 2920, y: 2420 },
      { x: 3200, y: 2630 },
    ],
  },
  {
    id: 'falls-trail',
    width: 38,
    points: [
      { x: 2750, y: 1630 },
      { x: 2880, y: 1260 },
      { x: 3040, y: 940 },
      { x: 2990, y: 710 },
    ],
  },
];

/** Golden wheat field rectangles (world coords). */
export const WHEAT_FIELDS = [
  { x: 1210, y: 1860, w: 340, h: 250, angle: -0.05 },
  { x: 1260, y: 2150, w: 320, h: 240, angle: 0.04 },
  { x: 1730, y: 1940, w: 330, h: 260, angle: 0.03 },
  { x: 1810, y: 1650, w: 290, h: 220, angle: -0.04 },
];

/** 3 roadside braziers along the highland route for Quest 4. */
export const BRAZIERS = [
  { id: 'brazier-1', name: 'Watchtower Gate Brazier', x: 3255, y: 1805, lit: false },
  { id: 'brazier-2', name: 'Switchback Overlook Brazier', x: 3630, y: 1475, lit: false },
  { id: 'brazier-3', name: 'Summit Approach Brazier', x: 3860, y: 1110, lit: false },
];

/** 12 hidden Ember Shards placed near vistas, ruins, shores, and trails. */
export const EMBER_SHARDS = [
  { id: 'shard-1', x: 2140, y: 2365, hint: 'By the riverside willow north of Lantern Bridge' },
  { id: 'shard-2', x: 1020, y: 2960, hint: 'At the tip of Lantern Point pier' },
  { id: 'shard-3', x: 1380, y: 2010, hint: 'Hidden in the golden wheatfield rows' },
  { id: 'shard-4', x: 1690, y: 1525, hint: 'Behind Bramblecrest Windmill' },
  { id: 'shard-5', x: 760, y: 840, hint: 'Deep in Whispering Pines mossy clearing' },
  { id: 'shard-6', x: 2060, y: 920, hint: 'Center of the Standing Stones of Eld' },
  { id: 'shard-7', x: 3060, y: 650, hint: 'Mist-wet ledge beside Silverveil Falls' },
  { id: 'shard-8', x: 2620, y: 1440, hint: 'East bank beside Millford Bridge' },
  { id: 'shard-9', x: 3425, y: 1895, hint: 'Inside the courtyard of Cragwatch Ruins' },
  { id: 'shard-10', x: 3265, y: 2820, hint: 'Reedy west shore of Mirror Lake' },
  { id: 'shard-11', x: 4160, y: 2650, hint: 'Quiet eastern cove of Mirror Lake' },
  { id: 'shard-12', x: 4060, y: 675, hint: 'Overlook behind Skycrest Summit Shrine' },
];

/** Key interactive points for quests & stable. */
export const POINTS_OF_INTEREST = {
  stable: { x: 2250, y: 2395 },
  villageWell: { x: 2350, y: 2450 },
  oilCrate: { x: 2410, y: 2425 },
  lighthouseBeacon: { x: 1090, y: 2865 },
  lighthouseKeeper: { x: 1195, y: 2820 },
  windmillBell: { x: 1655, y: 1660 },
  harbourDock: { x: 1255, y: 2925 },
  greatLantern: { x: 3960, y: 760 },
};

/** Distance from point (px, py) to segment (ax, ay)-(bx, by). */
export function distToSegment(px, py, ax, ay, bx, by) {
  const dx = bx - ax;
  const dy = by - ay;
  const lenSq = dx * dx + dy * dy || 1;
  let t = ((px - ax) * dx + (py - ay) * dy) / lenSq;
  t = Math.max(0, Math.min(1, t));
  const cx = ax + t * dx;
  const cy = ay + t * dy;
  return { dist: Math.hypot(px - cx, py - cy), t, cx, cy };
}

/** Distance from point to the river polyline, returning both distance and local half-width. */
export function riverDistance(x, y) {
  let bestDist = Infinity;
  let bestWidth = 70;
  for (let i = 0; i < RIVER_POINTS.length - 1; i++) {
    const a = RIVER_POINTS[i];
    const b = RIVER_POINTS[i + 1];
    const r = distToSegment(x, y, a.x, a.y, b.x, b.y);
    if (r.dist < bestDist) {
      bestDist = r.dist;
      bestWidth = a.w + (b.w - a.w) * r.t;
    }
  }
  return { dist: bestDist, halfWidth: bestWidth };
}

/** Distance to nearest road centerline (and half-width). */
export function roadDistance(x, y) {
  let bestDist = Infinity;
  let bestHalf = 28;
  for (const road of ROADS) {
    for (let i = 0; i < road.points.length - 1; i++) {
      const a = road.points[i];
      const b = road.points[i + 1];
      const r = distToSegment(x, y, a.x, a.y, b.x, b.y);
      const eff = r.dist - road.width * 0.5;
      if (eff < bestDist - bestHalf) {
        bestDist = r.dist;
        bestHalf = road.width * 0.5;
      }
    }
  }
  return { dist: bestDist, halfWidth: bestHalf };
}

/** Check whether (x, y) stands on one of the two traversable bridges. */
export function isOnBridge(x, y) {
  for (const b of BRIDGES) {
    const dx = x - b.x;
    const dy = y - b.y;
    const ca = Math.cos(-b.angle);
    const sa = Math.sin(-b.angle);
    const lx = dx * ca - dy * sa;
    const ly = dx * sa + dy * ca;
    if (Math.abs(lx) <= b.length * 0.52 && Math.abs(ly) <= b.width * 0.48) {
      return true;
    }
  }
  return false;
}

/** Check whether (x, y) is on the Harbour wooden pier. */
export function isOnPier(x, y) {
  return x >= 975 && x <= 1300 && y >= 2905 && y <= 2985;
}

/** Coastline Y threshold on the SW side (ocean lies south/west below this curve). */
export function coastYAt(x) {
  if (x > 2100) return WORLD_H + 400;
  // Curved cove near Harbour (x ~ 1100, y ~ 2970) rising toward W edge
  const t = Math.max(0, Math.min(1, x / 2100));
  const base = 2640 + t * 880;
  const cove = Math.sin(t * Math.PI * 1.4) * 185;
  return base + cove;
}

/** Elevation field [0..1]: highlands in NE, windmill hill, low coast SW. */
export function getElevation(x, y) {
  // NE rocky highland plateau
  const dSummit = Math.hypot((x - 3980) / 1.15, (y - 760) / 0.95);
  const highland = Math.max(0, 1 - dSummit / 1450);

  // Northern ridge near waterfall
  const dNorth = Math.hypot((x - 2940) / 1.5, (y - 380) / 0.8);
  const northRidge = Math.max(0, 1 - dNorth / 950) * 0.65;

  // Bramblecrest windmill hill
  const dMill = Math.hypot(x - 1660, y - 1670);
  const millHill = Math.max(0, 1 - dMill / 430) * 0.36;

  // Cragwatch ridge
  const dWatch = Math.hypot(x - 3320, y - 1860);
  const watchHill = Math.max(0, 1 - dWatch / 480) * 0.32;

  const noise = (fbm2D(x / 600, y / 600, 3, 19) - 0.5) * 0.14;
  return Math.max(0, Math.min(1, highland * 0.92 + northRidge * 0.45 + millHill + watchHill + noise + 0.16));
}

/**
 * Classify terrain at (x, y):
 * 'deep_water' | 'shallow_water' | 'sand' | 'road' | 'bridge' | 'highland' | 'forest' | 'meadow' | 'cliff'
 */
export function sampleTerrain(x, y) {
  if (isOnBridge(x, y) || isOnPier(x, y)) return 'bridge';

  // World border cliffs on north/east/west mountain edges
  if (x < 95 || x > WORLD_W - 95 || y < 95) return 'cliff';

  // SW ocean & bay
  const cy = coastYAt(x);
  if (y > cy + 62) return 'deep_water';
  if (y > cy + 8) return 'shallow_water';

  // Mirror Lake SE
  const lx = (x - LAKE.cx) / LAKE.rx;
  const ly = (y - LAKE.cy) / LAKE.ry;
  const lakeNoise = (valueNoise2D(x / 180, y / 180, 71) - 0.5) * 0.14;
  const lakeD = Math.hypot(lx, ly) + lakeNoise;
  if (lakeD < 0.88) return 'deep_water';
  if (lakeD < 1.0) return 'shallow_water';

  // Winding Ember River
  const rv = riverDistance(x, y);
  if (rv.dist < rv.halfWidth * 0.78) return 'deep_water';
  if (rv.dist < rv.halfWidth * 1.06) return 'shallow_water';

  // Roads
  const rd = roadDistance(x, y);
  if (rd.dist <= rd.halfWidth) return 'road';

  // Sandy shores
  if (y > cy - 58 || lakeD < 1.14 || rv.dist < rv.halfWidth * 1.32) return 'sand';

  // Highlands vs forest vs meadow
  const elev = getElevation(x, y);
  if (elev > 0.64) return 'highland';

  const dForest = Math.hypot((x - 940) / 1.1, (y - 980) / 1.05);
  if (dForest < 640 + (valueNoise2D(x / 220, y / 220, 88) - 0.5) * 160) return 'forest';

  return 'meadow';
}

/** Build static collision circles/rects for buildings, lighthouse, cliffs, stones, and trees. */
export function buildWorldPropsAndColliders(seed = 2026) {
  const rng = createRng(seed);
  const buildings = [
    // Emberhearth Village cottages
    { id: 'hearth-hall', type: 'hall', x: 2380, y: 2340, w: 124, h: 84, roof: '#8c3f2f', label: 'Hearth Hall' },
    { id: 'stable', type: 'stable', x: 2235, y: 2335, w: 112, h: 68, roof: '#7c5130', label: 'Briar Stable' },
    { id: 'cottage-e1', type: 'cottage', x: 2515, y: 2450, w: 86, h: 66, roof: '#984c35' },
    { id: 'cottage-s1', type: 'cottage', x: 2395, y: 2560, w: 88, h: 66, roof: '#5a6372' },
    { id: 'cottage-w1', type: 'cottage', x: 2215, y: 2545, w: 82, h: 64, roof: '#8f4732' },
    { id: 'cottage-n1', type: 'cottage', x: 2540, y: 2305, w: 82, h: 62, roof: '#655444' },
    // Lantern Point Harbour & Lighthouse
    { id: 'lighthouse', type: 'lighthouse', x: 1090, y: 2865, w: 72, h: 72, roof: '#b33b2e', label: 'Lighthouse' },
    { id: 'keeper-house', type: 'cottage', x: 1215, y: 2770, w: 88, h: 64, roof: '#506070' },
    { id: 'harbour-shed', type: 'cottage', x: 1365, y: 2875, w: 94, h: 62, roof: '#7d5034' },
    // Bramblecrest Windmill & Miller's Cottage
    { id: 'windmill', type: 'windmill', x: 1655, y: 1620, w: 86, h: 86, roof: '#73452c', label: 'Windmill' },
    { id: 'miller-house', type: 'cottage', x: 1525, y: 1695, w: 84, h: 62, roof: '#8d5336' },
    // Cragwatch Ruins
    { id: 'watchtower', type: 'ruin', x: 3355, y: 1795, w: 92, h: 92, roof: '#6a6d73', label: 'Watchtower' },
    // Skycrest Summit Shrine
    { id: 'shrine', type: 'shrine', x: 3960, y: 745, w: 130, h: 96, roof: '#465d68', label: 'Summit Shrine' },
  ];

  const colliders = [];
  for (const b of buildings) {
    if (b.type === 'shrine') {
      // Allow player to walk right up to the central Great Lantern pedestal
      colliders.push({ kind: 'circle', x: b.x - 58, y: b.y - 26, r: 16 });
      colliders.push({ kind: 'circle', x: b.x + 58, y: b.y - 26, r: 16 });
      continue;
    }
    if (b.type === 'lighthouse' || b.type === 'windmill' || b.type === 'ruin') {
      colliders.push({ kind: 'circle', x: b.x, y: b.y, r: b.w * 0.45 });
    } else {
      colliders.push({ kind: 'rect', x: b.x - b.w * 0.46, y: b.y - b.h * 0.42, w: b.w * 0.92, h: b.h * 0.84 });
    }
  }

  // Village well
  colliders.push({ kind: 'circle', x: POINTS_OF_INTEREST.villageWell.x, y: POINTS_OF_INTEREST.villageWell.y, r: 22 });

  // Standing Stones ring (8 monoliths)
  const stones = [];
  for (let i = 0; i < 8; i++) {
    const ang = (i / 8) * Math.PI * 2 + 0.15;
    const sx = 2060 + Math.cos(ang) * 112;
    const sy = 940 + Math.sin(ang) * 92;
    stones.push({ x: sx, y: sy, h: 36 + (i % 3) * 9, w: 18 + (i % 2) * 5, tilt: (i % 2 ? 1 : -1) * 0.08 });
    colliders.push({ kind: 'circle', x: sx, y: sy, r: 14 });
  }

  // Roadside lantern posts around village, bridges, harbour, and windmill
  const lampPosts = [
    { x: 2290, y: 2435 },
    { x: 2445, y: 2465 },
    { x: 2115, y: 2465 },
    { x: 1925, y: 2545 },
    { x: 1850, y: 2630 },
    { x: 1475, y: 2745 },
    { x: 1275, y: 2825 },
    { x: 1150, y: 2895 },
    { x: 1705, y: 1745 },
    { x: 2430, y: 1470 },
    { x: 2610, y: 1525 },
    { x: 2785, y: 1665 },
    { x: 3890, y: 830 },
    { x: 4030, y: 830 },
  ];

  // Deterministic trees (pines in NW + highlands, warm oaks/birches in valley)
  const trees = [];
  const rocks = [];
  const haystacks = [
    { x: 1495, y: 2050 },
    { x: 1535, y: 2110 },
    { x: 1835, y: 2165 },
    { x: 1945, y: 1785 },
  ];

  const isClearOfKeySpots = (tx, ty, pad = 75) => {
    const rd = roadDistance(tx, ty);
    if (rd.dist < rd.halfWidth + pad * 0.58) return false;
    for (const b of buildings) {
      if (Math.hypot(tx - b.x, ty - b.y) < Math.max(b.w, b.h) * 0.72 + pad) return false;
    }
    for (const lm of LANDMARKS) {
      if (lm.id === 'village' && Math.hypot(tx - lm.x, ty - lm.y) < 270) return false;
      if (lm.id === 'stones' && Math.hypot(tx - lm.x, ty - lm.y) < 185) return false;
      if (lm.id === 'shrine' && Math.hypot(tx - lm.x, ty - lm.y) < 190) return false;
      if (lm.id === 'windmill' && Math.hypot(tx - lm.x, ty - lm.y) < 180) return false;
    }
    for (const wf of WHEAT_FIELDS) {
      if (tx > wf.x - 28 && tx < wf.x + wf.w + 28 && ty > wf.y - 28 && ty < wf.y + wf.h + 28) return false;
    }
    for (const br of BRAZIERS) {
      if (Math.hypot(tx - br.x, ty - br.y) < 65) return false;
    }
    return true;
  };

  // Scatter ~360 lush trees with seasonal & botanical variety (oak, pine, autumn, blossom)
  for (let i = 0; i < 740 && trees.length < 360; i++) {
    const tx = 160 + rng() * (WORLD_W - 320);
    const ty = 160 + rng() * (WORLD_H - 320);
    const t = sampleTerrain(tx, ty);
    if (t !== 'forest' && t !== 'meadow' && t !== 'highland') continue;
    // Higher density in pine forest
    if (t === 'meadow' && rng() > 0.42) continue;
    if (t === 'highland' && rng() > 0.36) continue;
    if (!isClearOfKeySpots(tx, ty, 58)) continue;
    // Keep spacing so player & horse never get wedged
    let tooClose = false;
    for (let j = trees.length - 1; j >= Math.max(0, trees.length - 60); j--) {
      if (Math.hypot(tx - trees[j].x, ty - trees[j].y) < 54) {
        tooClose = true;
        break;
      }
    }
    if (tooClose) continue;
    const isPine = t === 'forest' || t === 'highland' || ty < 1350 || rng() < 0.24;
    let type = isPine ? 'pine' : 'oak';
    if (!isPine) {
      const vr = rng();
      if (vr < 0.17) type = 'autumn';
      else if (vr < 0.29) type = 'blossom';
    }
    const radius = isPine ? 24 + rng() * 16 : 26 + rng() * 18;
    const hueShift = (rng() - 0.5) * 22;
    const frosted = t === 'highland' && getElevation(tx, ty) > 0.72;
    trees.push({ x: tx, y: ty, r: radius, type, hueShift, frosted, phase: rng() * 6.28 });
    colliders.push({ kind: 'circle', x: tx, y: ty + radius * 0.22, r: radius * 0.35 });
  }

  // Scatter ~115 highland boulders & coastal rocks
  for (let i = 0; i < 290 && rocks.length < 115; i++) {
    const rx = 180 + rng() * (WORLD_W - 360);
    const ry = 180 + rng() * (WORLD_H - 360);
    const t = sampleTerrain(rx, ry);
    if (t !== 'highland' && t !== 'sand' && !(t === 'meadow' && ry < 1050)) continue;
    if (!isClearOfKeySpots(rx, ry, 55)) continue;
    const size = t === 'highland' ? 18 + rng() * 22 : 12 + rng() * 14;
    rocks.push({ x: rx, y: ry, r: size, seed: Math.floor(rng() * 1000) });
    if (size > 16) colliders.push({ kind: 'circle', x: rx, y: ry, r: size * 0.72 });
  }

  // Decorative leafy bushes & flowering hedgerow shrubs across meadows, village edges & riverbanks
  const bushes = [];
  for (let i = 0; i < 420 && bushes.length < 165; i++) {
    const bx = 180 + rng() * (WORLD_W - 360);
    const by = 180 + rng() * (WORLD_H - 360);
    const t = sampleTerrain(bx, by);
    if (t !== 'meadow' && t !== 'forest') continue;
    const rd = roadDistance(bx, by);
    if (rd.dist < rd.halfWidth + 18) continue;
    let blocked = false;
    for (const b of buildings) {
      if (Math.hypot(bx - b.x, by - b.y) < Math.max(b.w, b.h) * 0.68 + 18) {
        blocked = true;
        break;
      }
    }
    if (blocked) continue;
    for (const wf of WHEAT_FIELDS) {
      if (bx > wf.x - 16 && bx < wf.x + wf.w + 16 && by > wf.y - 16 && by < wf.y + wf.h + 16) {
        blocked = true;
        break;
      }
    }
    if (blocked) continue;
    bushes.push({
      x: bx,
      y: by,
      r: 9 + rng() * 8,
      variant: rng() < 0.36 ? 'berry' : rng() < 0.68 ? 'flower' : 'leafy',
      hueShift: (rng() - 0.5) * 18,
      phase: rng() * 6.28,
    });
  }

  // Hand-placed bushes around village cottages, bridge approaches, and windmill farm
  const scenicBushes = [
    { x: 2158, y: 2535, r: 13, variant: 'flower', hueShift: 4, phase: 0.5 },
    { x: 2274, y: 2582, r: 12, variant: 'berry', hueShift: -3, phase: 1.4 },
    { x: 2462, y: 2566, r: 14, variant: 'flower', hueShift: 6, phase: 2.1 },
    { x: 2582, y: 2472, r: 13, variant: 'leafy', hueShift: -5, phase: 2.8 },
    { x: 2138, y: 2376, r: 12, variant: 'berry', hueShift: 3, phase: 3.3 },
    { x: 1848, y: 2510, r: 14, variant: 'flower', hueShift: 5, phase: 0.8 },
    { x: 1812, y: 2665, r: 13, variant: 'leafy', hueShift: -4, phase: 1.9 },
    { x: 2115, y: 2642, r: 12, variant: 'flower', hueShift: 4, phase: 2.5 },
    { x: 1465, y: 1712, r: 14, variant: 'flower', hueShift: 8, phase: 1.1 },
    { x: 1585, y: 1742, r: 12, variant: 'berry', hueShift: 2, phase: 2.6 },
    { x: 1735, y: 1665, r: 13, variant: 'leafy', hueShift: -2, phase: 3.9 },
    { x: 1715, y: 1885, r: 12, variant: 'flower', hueShift: 6, phase: 0.4 },
    { x: 1555, y: 2005, r: 11, variant: 'berry', hueShift: -4, phase: 2.2 },
  ];
  bushes.push(...scenicBushes);

  // Wooden boats moored near Harbour pier & Lake shore
  const boats = [
    { x: 1030, y: 3020, angle: 0.25 },
    { x: 1170, y: 3030, angle: -0.18 },
    { x: 3325, y: 2740, angle: 0.45 },
  ];

  // Fences around village pastures, gardens & wheatfield margins
  const fences = [
    { x1: 2145, y1: 2395, x2: 2215, y2: 2395 },
    { x1: 2145, y1: 2395, x2: 2145, y2: 2450 },
    { x1: 2465, y1: 2388, x2: 2585, y2: 2388 },
    { x1: 2585, y1: 2388, x2: 2585, y2: 2430 },
    { x1: 2265, y1: 2592, x2: 2345, y2: 2592 },
    { x1: 1210, y1: 1852, x2: 1545, y2: 1838 },
    { x1: 1202, y1: 1858, x2: 1214, y2: 2095 },
    { x1: 1730, y1: 1932, x2: 2055, y2: 1942 },
    { x1: 1805, y1: 1644, x2: 2095, y2: 1632 },
  ];

  // Tended village & farm garden patches (vegetable beds & flower plots)
  const gardens = [
    { x: 2455, y: 2555, w: 46, h: 32, kind: 'veg' },
    { x: 2585, y: 2450, w: 38, h: 42, kind: 'flower' },
    { x: 2152, y: 2555, w: 40, h: 30, kind: 'flower' },
    { x: 1468, y: 1742, w: 50, h: 32, kind: 'veg' },
    { x: 1280, y: 2770, w: 42, h: 30, kind: 'veg' },
  ];

  // Village crates, barrels, woodpiles, flour sacks & wooden farm carts
  const villageProps = [
    // Emberhearth Village (Hearth Hall, stable & cottages)
    { kind: 'crates', x: 2448, y: 2378 },
    { kind: 'barrels', x: 2305, y: 2378 },
    { kind: 'woodpile', x: 2566, y: 2486 },
    { kind: 'barrels', x: 2268, y: 2565 },
    { kind: 'crates', x: 2452, y: 2488 },
    { kind: 'cart', x: 2182, y: 2418, angle: 0.22 },
    // Bramblecrest Windmill & Miller's farm
    { kind: 'sacks', x: 1698, y: 1656 },
    { kind: 'barrels', x: 1574, y: 1714 },
    { kind: 'cart', x: 1755, y: 1682, angle: -0.25 },
    { kind: 'woodpile', x: 1476, y: 1692 },
    // Lantern Point Harbour
    { kind: 'crates', x: 1295, y: 2906 },
    { kind: 'barrels', x: 1326, y: 2895 },
    { kind: 'crates', x: 1418, y: 2888 },
    { kind: 'sacks', x: 1222, y: 2918 },
    // Cragwatch Ruins camp supplies
    { kind: 'crates', x: 3282, y: 1882 },
  ];

  // Cozy interactive traveler campfires (press E to rest & recover full stamina)
  const campfires = [
    { id: 'camp-village', name: 'Emberhearth Riverside Camp', x: 2178, y: 2628 },
    { id: 'camp-pines', name: 'Whispering Pines Trail Camp', x: 1270, y: 1368 },
    { id: 'camp-cragwatch', name: 'Cragwatch Overlook Camp', x: 3222, y: 1912 },
  ];
  for (const cf of campfires) {
    colliders.push({ kind: 'circle', x: cf.x, y: cf.y, r: 12 });
  }

  // Hand-placed scenic framing trees around Lantern Bridge, Emberhearth & Bramblecrest Windmill
  const scenicTrees = [
    { x: 1755, y: 2430, r: 35, type: 'autumn', hueShift: 6, phase: 0.4 },
    { x: 1855, y: 2350, r: 29, type: 'pine', hueShift: -4, phase: 1.2 },
    { x: 1620, y: 2775, r: 33, type: 'oak', hueShift: 10, phase: 2.1 },
    { x: 2175, y: 2735, r: 36, type: 'oak', hueShift: 4, phase: 0.9 },
    { x: 2295, y: 2775, r: 31, type: 'pine', hueShift: -2, phase: 1.7 },
    { x: 2560, y: 2635, r: 34, type: 'blossom', hueShift: 8, phase: 3.0 },
    { x: 2610, y: 2365, r: 30, type: 'autumn', hueShift: -3, phase: 1.5 },
    { x: 2376, y: 2222, r: 30, type: 'blossom', hueShift: 4, phase: 2.7 },
    { x: 1475, y: 1785, r: 33, type: 'blossom', hueShift: 5, phase: 2.4 },
    { x: 1765, y: 1565, r: 31, type: 'pine', hueShift: -5, phase: 1.1 },
    { x: 1360, y: 1630, r: 35, type: 'autumn', hueShift: 7, phase: 0.7 },
    { x: 2150, y: 1835, r: 34, type: 'oak', hueShift: 3, phase: 1.8 },
  ];
  for (const st of scenicTrees) {
    trees.push(st);
    colliders.push({ kind: 'circle', x: st.x, y: st.y + st.r * 0.22, r: st.r * 0.34 });
  }

  return { buildings, colliders, stones, lampPosts, trees, bushes, rocks, haystacks, boats, fences, gardens, villageProps, campfires };
}
