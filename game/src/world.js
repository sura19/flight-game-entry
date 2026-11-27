// The archipelago of Sky Courier: four islands, three hops, target rings,
// clouds and storms. Everything is built from one seed, so the same seed
// always flies the same route.
import { mulberry32, range, clamp } from './random.js';
import { WORLD, STAGES } from './config.js';

function islandProfile(island, x) {
  const d = Math.abs(x - island.cx);
  if (d <= island.runwayHalf) return island.peak;
  const u = clamp((d - island.runwayHalf) / (island.halfWidth - island.runwayHalf), 0, 1);
  return island.peak + (WORLD.seaLevel - island.peak) * (0.5 - 0.5 * Math.cos(Math.PI * u));
}

export function groundHeightAt(world, x) {
  let ground = WORLD.seaLevel;
  for (const island of world.islands) {
    if (x < island.cx - island.halfWidth || x > island.cx + island.halfWidth) continue;
    ground = Math.min(ground, islandProfile(island, x));
  }
  return ground;
}

export function runwayAt(world, x) {
  for (const runway of world.runways) {
    if (x >= runway.x0 && x <= runway.x1) return runway;
  }
  return null;
}

export function buildWorld(seed) {
  const rand = mulberry32(seed);
  const islandDefs = [
    // Peaks spread further apart than before, so each island has its own
    // silhouette instead of four near-identical humps.
    { cx: 500, halfWidth: 620, peak: 500, runwayHalf: 230 },
    { cx: 3300, halfWidth: 690, peak: 545, runwayHalf: 240 },
    { cx: 6100, halfWidth: 610, peak: 520, runwayHalf: 230 },
    { cx: 8900, halfWidth: 700, peak: 560, runwayHalf: 250 },
  ];
  const islands = islandDefs.map((def) => {
    const trees = [];
    const treeCount = 5 + Math.floor(rand() * 4);
    for (let i = 0; i < treeCount; i++) {
      const tx = def.cx + range(rand, -def.halfWidth * 0.85, def.halfWidth * 0.85);
      if (Math.abs(tx - def.cx) < def.runwayHalf + 30) continue; // keep the strip clear
      trees.push({ x: tx, h: range(rand, 26, 44), lean: range(rand, -0.25, 0.25) });
    }
    return { ...def, peak: def.peak + range(rand, -8, 8), trees };
  });

  const runways = islands.map((island, i) => ({
    index: i,
    x0: island.cx - island.runwayHalf,
    x1: island.cx + island.runwayHalf,
    y: island.peak,
    name: ['CORAL BAY', 'PALM POINT', 'GULL ROCK', 'LIGHTHOUSE ISLE'][i],
  }));

  // Three target rings per hop, floating between the islands.
  const rings = [];
  STAGES.forEach((stage, s) => {
    const from = runways[stage.from];
    const to = runways[stage.to];
    const span = to.x0 - from.x1;
    // Same heights every hop: the first ring is an easy climb after takeoff,
    // the last ring leaves the plane low and close to the strip, so the
    // final descent is short and gentle instead of a dive.
    const heights = [300, 250, 360];
    for (let r = 0; r < 3; r++) {
      rings.push({
        stage: s,
        // The last ring sits well before the strip, so the plane has room
        // to slow down and settle onto the glide slope after taking it.
        x: from.x1 + span * (0.25 + r * 0.235),
        y: heights[r] + range(rand, -15, 15),
        radius: 56,
        taken: false,
      });
    }
  });

  // Fair-weather clouds drifting over the sea: more of them, spread
  // deeper through the sky, so the upper frame is never empty blue.
  const clouds = [];
  for (let i = 0; i < 22; i++) {
    clouds.push({
      x: range(rand, 0, WORLD.length),
      y: range(rand, 50, 300),
      scale: range(rand, 0.7, 1.6),
      speed: range(rand, 4, 11),
    });
  }

  // Two storm cells: flying through one batters the hull and shoves the plane.
  const storms = [
    { x: 1950, y: 240, radius: 110, drift: 6 },
    { x: 7450, y: 200, radius: 120, drift: -5 },
  ];

  // Seabirds, ambient life over the water.
  const birds = [];
  for (let i = 0; i < 9; i++) {
    birds.push({
      x: range(rand, 300, WORLD.length - 300),
      y: range(rand, 300, 480),
      speed: range(rand, 18, 34),
      phase: range(rand, 0, Math.PI * 2),
    });
  }

  return { islands, runways, rings, clouds, storms, birds, length: WORLD.length };
}
