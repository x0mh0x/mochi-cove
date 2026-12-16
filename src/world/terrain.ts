import type { BiomeId } from "../types/game";

export const WATER_LEVEL = 0.0;
export const ISLAND_WORLD_SIZE = 116;

function clamp(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, v));
}

function smoothstep(edge0: number, edge1: number, x: number): number {
  const t = clamp((x - edge0) / (edge1 - edge0), 0, 1);
  return t * t * (3 - 2 * t);
}

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

function dist2(ax: number, az: number, bx: number, bz: number): number {
  const dx = ax - bx;
  const dz = az - bz;
  return dx * dx + dz * dz;
}

/**
 * Deterministic terrain heightfield for Mochi Cove.
 * Produces flat building plateaus in Village Plaza, Starlight Peak summit,
 * Lighthouse spit, and Clover's Clearing so 3D props sit cleanly on ground.
 */
export function getTerrainHeight(x: number, z: number): number {
  const angle = Math.atan2(z, x);
  const r = Math.hypot(x, z);

  // Organic island shoreline perturbation
  const wobble = 2.6 * Math.sin(angle * 3 + 0.4) + 1.6 * Math.cos(angle * 5 - 0.8);

  // Extended peninsula lobe for Sunbeam Lighthouse (SE) & Starlight Peak (NE)
  const lighthouseLobe = 4.6 * Math.exp(-dist2(x, z, 21, 18) / 88);
  const woodsLobe = 3.5 * Math.exp(-dist2(x, z, -24, -10) / 140);
  const effectiveR = r - wobble - lighthouseLobe - woodsLobe;

  // Base island height fading smoothly into ocean
  let y = 2.35 * (1 - smoothstep(23, 41, effectiveR)) - 2.2 * smoothstep(32, 47, effectiveR);

  // Gentle sandy slope down to Sunbeam Beach & shallow turquoise Lagoon in the south
  const beachMask =
    smoothstep(10, 18, z) * (1 - smoothstep(11, 20, Math.abs(x)));
  const beachCurve = lerp(2.2, -0.55, smoothstep(13, 33, z));
  y = lerp(y, beachCurve, beachMask * 0.85);

  // Whispering Woods soft rolling hills (west/northwest)
  const woodsHills =
    2.6 * Math.exp(-dist2(x, z, -22, -10) / 150) +
    0.45 * Math.sin(x * 0.19) * Math.cos(z * 0.21) * smoothstep(-6, -18, x);
  y += woodsHills;

  // Starlight Peak climbable dome (northeast)
  const peakDome = 9.5 * Math.exp(-dist2(x, z, 20, -21) / 170);
  y += peakDome;

  // Flat Plaza plateau (center) — covers Bakery, Koji's bench, Fountain, and both Cabins
  const dPlaza = Math.hypot(x, z - 2.0);
  const plazaWeight = 1 - smoothstep(11.5, 16.0, dPlaza);
  y = lerp(y, 2.2, plazaWeight);

  // Flat Sunbeam Lighthouse rocky spit
  const dLighthouse = Math.hypot(x - 21, z - 18);
  const lighthouseWeight = 1 - smoothstep(3.8, 7.2, dLighthouse);
  y = lerp(y, 2.75, lighthouseWeight);

  // Flat Clover's Woods clearing
  const dClover = Math.hypot(x + 21, z + 9);
  const cloverWeight = 1 - smoothstep(3.4, 6.6, dClover);
  y = lerp(y, 4.3, cloverWeight);

  // Flat Starlight Peak summit lookout & hot spring basin
  const dPeak = Math.hypot(x - 20, z + 21);
  const peakWeight = 1 - smoothstep(5.0, 8.2, dPeak);
  y = lerp(y, 11.2, peakWeight);

  // Gentle walkable beach entrance around Pip at (3.2, 22.8)
  const dPierEntry = Math.hypot(x - 1.5, z - 22.5);
  const pierWeight = 1 - smoothstep(2.8, 5.5, dPierEntry);
  y = lerp(y, 1.35, pierWeight);

  return y;
}

export function getBiomeAt(x: number, z: number): BiomeId {
  const y = getTerrainHeight(x, z);
  if (y < 0.05) return "lagoon";
  if (z > 13.5 && Math.hypot(x - 21, z - 18) > 6.5) return "beach";
  if (Math.hypot(x - 20, z + 21) < 13.5 || y > 6.2) return "peak";
  if (x < -12.5) return "woods";
  if (y < 0.95) return "beach";
  return "village";
}

export const BIOME_META: Record<
  BiomeId,
  { name: string; badgeColor: string; subtitle: string }
> = {
  village: {
    name: "Mochi Plaza",
    badgeColor: "#ee7868",
    subtitle: "Heart of the archipelago — bakery, craft bench & cabins",
  },
  beach: {
    name: "Sunbeam Beach",
    badgeColor: "#f2a944",
    subtitle: "Warm golden sand, seashells & Sunbeam Lighthouse",
  },
  lagoon: {
    name: "Crystal Lagoon",
    badgeColor: "#4da9d6",
    subtitle: "Shallow turquoise reef with floating starfish & pearls",
  },
  woods: {
    name: "Whispering Woods",
    badgeColor: "#5bb88a",
    subtitle: "Pastel blossom canopies, berries & glowing mushrooms",
  },
  peak: {
    name: "Starlight Peak",
    badgeColor: "#9c7cf0",
    subtitle: "Steaming hot spring lookout — ideal for leaf gliding!",
  },
};

/**
 * Returns RGB [0..1] pastel terrain vertex color based on position & height.
 */
export function getGroundColor(x: number, z: number, y: number): [number, number, number] {
  // Warm sandy shore & lagoon floor
  const sand: [number, number, number] = [0.97, 0.89, 0.7];
  // Mochi Plaza spring mint grass
  const meadow: [number, number, number] = [0.64, 0.87, 0.56];
  // Cobblestone plaza tint near center
  const cobble: [number, number, number] = [0.94, 0.88, 0.78];
  // Deep mossy woods
  const woodsGreen: [number, number, number] = [0.47, 0.78, 0.55];
  // Lavender mountain stone & pastel summit grass
  const peakStone: [number, number, number] = [0.76, 0.72, 0.84];
  const peakSummit: [number, number, number] = [0.76, 0.88, 0.72];

  let r = meadow[0];
  let g = meadow[1];
  let b = meadow[2];

  // Woods tint
  const woodsT = smoothstep(-6, -18, x);
  r = lerp(r, woodsGreen[0], woodsT);
  g = lerp(g, woodsGreen[1], woodsT);
  b = lerp(b, woodsGreen[2], woodsT);

  // Mountain slope & summit tint
  const peakSlopeT = smoothstep(4.2, 8.8, y);
  r = lerp(r, peakStone[0], peakSlopeT);
  g = lerp(g, peakStone[1], peakSlopeT);
  b = lerp(b, peakStone[2], peakSlopeT);

  const summitT = 1 - smoothstep(4.5, 7.2, Math.hypot(x - 20, z + 21));
  r = lerp(r, peakSummit[0], summitT);
  g = lerp(g, peakSummit[1], summitT);
  b = lerp(b, peakSummit[2], summitT);

  // Plaza cobblestone path circle
  const plazaPathT = 1 - smoothstep(4.8, 7.8, Math.hypot(x, z - 2.0));
  r = lerp(r, cobble[0], plazaPathT * 0.85);
  g = lerp(g, cobble[1], plazaPathT * 0.85);
  b = lerp(b, cobble[2], plazaPathT * 0.85);

  // Sand transition near beach & shoreline
  const shoreSandT = Math.max(
    1 - smoothstep(0.1, 1.45, y),
    smoothstep(13.5, 19.5, z) * (1 - smoothstep(10, 18, Math.abs(x))),
  );
  r = lerp(r, sand[0], clamp(shoreSandT, 0, 1));
  g = lerp(g, sand[1], clamp(shoreSandT, 0, 1));
  b = lerp(b, sand[2], clamp(shoreSandT, 0, 1));

  return [r, g, b];
}

export interface ObstacleCircle {
  id: string;
  x: number;
  z: number;
  radius: number;
}

export const ISLAND_OBSTACLES: ObstacleCircle[] = [
  { id: "fountain", x: 0, z: 2.0, radius: 1.9 },
  { id: "bakery", x: -8.5, z: -2.5, radius: 2.4 },
  { id: "craft_gazebo", x: 8.5, z: -1.5, radius: 1.9 },
  { id: "quest_board", x: 4.5, z: 4.5, radius: 0.9 },
  { id: "lighthouse", x: 21, z: 18, radius: 2.2 },
  { id: "observatory", x: 21.8, z: -20.2, radius: 1.8 },
];

export interface CabinPlotDef {
  id: "meadow_cabin" | "breeze_cabin";
  name: string;
  center: [number, number, number];
  halfSize: number;
  accentColor: string;
}

export const CABIN_PLOTS: CabinPlotDef[] = [
  {
    id: "meadow_cabin",
    name: "Meadow Cabin",
    center: [-8.5, 2.2, 7.5],
    halfSize: 2.4,
    accentColor: "#f0728b",
  },
  {
    id: "breeze_cabin",
    name: "Breeze Cabin",
    center: [8.5, 2.2, 7.5],
    halfSize: 2.4,
    accentColor: "#4da9d6",
  },
];

export const STATION_LOCATIONS = {
  bakery: [-5.8, 2.2, -2.5] as [number, number, number],
  workbench: [6.4, 2.2, -1.5] as [number, number, number],
  quest_board: [4.5, 2.2, 4.5] as [number, number, number],
};
