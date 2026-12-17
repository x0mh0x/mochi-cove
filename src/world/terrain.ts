import type { BiomeId } from "../types/game";

export const WATER_LEVEL = 0.0;
export const ISLAND_WORLD_SIZE = 220;
export const WORLD_PLAY_LIMIT = 92;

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

function distToSegment2D(
  px: number,
  pz: number,
  ax: number,
  az: number,
  bx: number,
  bz: number,
): number {
  const dx = bx - ax;
  const dz = bz - az;
  const len2 = dx * dx + dz * dz;
  if (len2 < 1e-6) return Math.hypot(px - ax, pz - az);
  const t = clamp(((px - ax) * dx + (pz - az) * dz) / len2, 0, 1);
  return Math.hypot(px - (ax + dx * t), pz - (az + dz * t));
}

export interface WoodenBridgeDef {
  id: string;
  start: [number, number, number];
  end: [number, number, number];
  width: number;
  archHeight: number;
  accentColor: string;
}

export const WOODEN_BRIDGES: WoodenBridgeDef[] = [
  {
    id: "sakura_bridge",
    start: [-29, 3.4, -18],
    end: [-41, 5.3, -29],
    width: 3.4,
    archHeight: 1.15,
    accentColor: "#f9a8c4",
  },
  {
    id: "east_boardwalk",
    start: [28, 2.2, 12],
    end: [45, 4.5, -4],
    width: 3.4,
    archHeight: 1.25,
    accentColor: "#9c8ce8",
  },
];

export interface CloudJumpPadDef {
  id: string;
  pos: [number, number, number];
  boostVel: number;
}

export const CLOUD_JUMP_PADS: CloudJumpPadDef[] = [
  { id: "plaza_cloud", pos: [0, 2.2, -13.5], boostVel: 14.2 },
  { id: "atoll_cloud", pos: [-46, 2.3, 36], boostVel: 15.0 },
  { id: "spire_cloud", pos: [58, 13.8, -26], boostVel: 16.5 },
];

/**
 * Deterministic terrain heightfield for Mochi Cove's enlarged archipelago.
 * Preserves all 5 heartland building plateaus at their exact coordinates & heights
 * while adding 4 outer islands and shallow reef sandbars.
 */
export function getTerrainHeight(x: number, z: number): number {
  const angle = Math.atan2(z, x);
  const r = Math.hypot(x, z);

  // Organic main-island shoreline perturbation
  const wobble = 2.6 * Math.sin(angle * 3 + 0.4) + 1.6 * Math.cos(angle * 5 - 0.8);

  // Extended lobes for Lighthouse (SE), Woods (NW), and North Blossom Meadow
  const lighthouseLobe = 5.4 * Math.exp(-dist2(x, z, 21, 18) / 110);
  const woodsLobe = 4.6 * Math.exp(-dist2(x, z, -24, -10) / 170);
  const northLobe = 7.5 * Math.exp(-dist2(x, z, -4, -36) / 360);
  const effectiveR = r - wobble - lighthouseLobe - woodsLobe - northLobe;

  // Base island height fading smoothly into ocean
  let y = 2.35 * (1 - smoothstep(32, 54, effectiveR)) - 2.2 * smoothstep(42, 62, effectiveR);

  // Widened sandy slope down to Sunbeam Beach & shallow turquoise Lagoon in the south
  const beachMask = smoothstep(10, 18, z) * (1 - smoothstep(14, 26, Math.abs(x)));
  const beachCurve = lerp(2.2, -0.55, smoothstep(13, 40, z));
  y = lerp(y, beachCurve, beachMask * 0.85);

  // Whispering Woods rolling hills (west/northwest)
  const woodsHills =
    2.6 * Math.exp(-dist2(x, z, -22, -10) / 160) +
    0.45 * Math.sin(x * 0.19) * Math.cos(z * 0.21) * smoothstep(-6, -18, x);
  y += woodsHills;

  // Starlight Peak climbable dome (northeast)
  const peakDome = 9.5 * Math.exp(-dist2(x, z, 20, -21) / 170);
  y += peakDome;

  // Flat Plaza plateau (center) — covers Bakery, Koji's bench, Fountain, and both Cabins
  const dPlaza = Math.hypot(x, z - 2.0);
  const plazaWeight = 1 - smoothstep(12.5, 17.5, dPlaza);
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

  // Outer Island 1: Sakura Sanctuary Island (NW, center (-50, -38), flat plateau y = 5.4)
  const dSanctuary = Math.hypot(x + 50, z + 38);
  const sanctuaryY = lerp(5.4, -2.2, smoothstep(13, 22, dSanctuary));

  // Outer Island 2: Cloudberry Atoll (SW, center (-46, 36), flat plateau y = 2.3) + turquoise sandbar
  const dAtoll = Math.hypot(x + 46, z - 36);
  const atollY = lerp(2.3, -2.2, smoothstep(13, 21, dAtoll));
  const sandbarAtollDist = distToSegment2D(x, z, -20, 26, -36, 33);
  const sandbarAtollY = lerp(0.38, -2.2, smoothstep(2.6, 5.4, sandbarAtollDist));

  // Outer Island 3: Moonrise Spire Isle (East/NE, center (56, -16), base y = 4.6, summit (58, -26) y = 13.8)
  const dSpireBase = Math.hypot(x - 56, z + 16);
  const dSpireSummit = Math.hypot(x - 58, z + 26);
  const spireBaseY = lerp(4.6, -2.2, smoothstep(16, 26, dSpireBase));
  const spireSummitBoost = 9.2 * (1 - smoothstep(6.5, 11.5, dSpireSummit));
  const spireY = spireBaseY + spireSummitBoost;

  // Outer Island 4: Starfish Reef Cay (Far South, center (0, 56), flat sand y = 1.6) + sandbar connector
  const dCay = Math.hypot(x, z - 56);
  const cayY = lerp(1.6, -2.2, smoothstep(9, 15, dCay));
  const sandbarCayDist = distToSegment2D(x, z, 0, 41.5, 0, 49.5);
  const sandbarCayY = lerp(0.45, -2.2, smoothstep(3.2, 5.8, sandbarCayDist));

  return Math.max(y, sanctuaryY, atollY, sandbarAtollY, spireY, cayY, sandbarCayY);
}

export function getBridgeSurfaceHeight(
  x: number,
  z: number,
  bridge: WoodenBridgeDef,
): number | null {
  const dx = bridge.end[0] - bridge.start[0];
  const dz = bridge.end[2] - bridge.start[2];
  const len2 = dx * dx + dz * dz;
  if (len2 < 1e-4) return null;
  const tRaw = ((x - bridge.start[0]) * dx + (z - bridge.start[2]) * dz) / len2;
  if (tRaw < -0.02 || tRaw > 1.02) return null;
  const t = clamp(tRaw, 0, 1);
  const projX = bridge.start[0] + dx * t;
  const projZ = bridge.start[2] + dz * t;
  const perpDist = Math.hypot(x - projX, z - projZ);
  if (perpDist > bridge.width * 0.54) return null;
  return (
    lerp(bridge.start[1], bridge.end[1], t) +
    Math.sin(t * Math.PI) * bridge.archHeight +
    0.08
  );
}

export function getWalkableHeight(x: number, z: number): number {
  let height = getTerrainHeight(x, z);

  // Extended Sunbeam Pier walkable deck (z = 23..43)
  if (Math.abs(x) < 1.75 && z > 22.4 && z < 43.2) {
    height = Math.max(height, 0.94);
  }

  for (const bridge of WOODEN_BRIDGES) {
    const bridgeY = getBridgeSurfaceHeight(x, z, bridge);
    if (bridgeY !== null) {
      height = Math.max(height, bridgeY);
    }
  }

  return height;
}

export function getBiomeAt(x: number, z: number): BiomeId {
  const y = getTerrainHeight(x, z);
  if (y < 0.05) return "lagoon";
  if (Math.hypot(x + 50, z + 38) < 22) return "sanctuary";
  if (Math.hypot(x + 46, z - 36) < 21) return "atoll";
  if (Math.hypot(x - 56, z + 16) < 25) return "spire";
  if (z > 40 && Math.abs(x) < 18) return "beach";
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
    subtitle: "Warm golden sand, Sunbeam Pier & Starfish Reef Cay",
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
    subtitle: "Steaming hot spring lookout — ideal for cloud gliding!",
  },
  sanctuary: {
    name: "Sakura Sanctuary",
    badgeColor: "#f58eb2",
    subtitle: "Quiet cherry-blossom island across the northern arch bridge",
  },
  atoll: {
    name: "Cloudberry Atoll",
    badgeColor: "#f59e62",
    subtitle: "Sunny palm-fringed picnic island & cloud bounce pad",
  },
  spire: {
    name: "Moonrise Spire",
    badgeColor: "#7f8cf7",
    subtitle: "Lofty eastern lookout peak built for long ear-flap glides",
  },
};

/**
 * Returns RGB [0..1] pastel terrain vertex color based on position & height.
 */
export function getGroundColor(x: number, z: number, y: number): [number, number, number] {
  const sand: [number, number, number] = [0.97, 0.89, 0.7];
  const meadow: [number, number, number] = [0.64, 0.87, 0.56];
  const cobble: [number, number, number] = [0.94, 0.88, 0.78];
  const woodsGreen: [number, number, number] = [0.47, 0.78, 0.55];
  const peakStone: [number, number, number] = [0.76, 0.72, 0.84];
  const peakSummit: [number, number, number] = [0.76, 0.88, 0.72];
  const sakuraMoss: [number, number, number] = [0.72, 0.86, 0.68];
  const sakuraPetal: [number, number, number] = [0.97, 0.8, 0.87];
  const spireStone: [number, number, number] = [0.74, 0.72, 0.88];
  const spireTop: [number, number, number] = [0.76, 0.86, 0.84];
  const atollTurf: [number, number, number] = [0.62, 0.88, 0.62];

  let r = meadow[0];
  let g = meadow[1];
  let b = meadow[2];

  // Whispering Woods tint
  const woodsT = smoothstep(-6, -18, x);
  r = lerp(r, woodsGreen[0], woodsT);
  g = lerp(g, woodsGreen[1], woodsT);
  b = lerp(b, woodsGreen[2], woodsT);

  // Starlight Peak slope & summit tint
  const peakSlopeT = smoothstep(4.2, 8.8, y);
  r = lerp(r, peakStone[0], peakSlopeT);
  g = lerp(g, peakStone[1], peakSlopeT);
  b = lerp(b, peakStone[2], peakSlopeT);

  const summitT = 1 - smoothstep(4.5, 7.2, Math.hypot(x - 20, z + 21));
  r = lerp(r, peakSummit[0], summitT);
  g = lerp(g, peakSummit[1], summitT);
  b = lerp(b, peakSummit[2], summitT);

  // Sakura Sanctuary moss + pink blossom heart
  const sanctuaryT = 1 - smoothstep(14, 23, Math.hypot(x + 50, z + 38));
  if (sanctuaryT > 0.001) {
    const petalT = 1 - smoothstep(4.5, 11.5, Math.hypot(x + 50, z + 38));
    const sr = lerp(sakuraMoss[0], sakuraPetal[0], petalT * 0.45);
    const sg = lerp(sakuraMoss[1], sakuraPetal[1], petalT * 0.45);
    const sb = lerp(sakuraMoss[2], sakuraPetal[2], petalT * 0.45);
    r = lerp(r, sr, sanctuaryT);
    g = lerp(g, sg, sanctuaryT);
    b = lerp(b, sb, sanctuaryT);
  }

  // Moonrise Spire lavender slate & summit tint
  const spireT = 1 - smoothstep(16, 26, Math.hypot(x - 56, z + 16));
  if (spireT > 0.001) {
    const spireTopT = 1 - smoothstep(6.0, 10.0, Math.hypot(x - 58, z + 26));
    const mr = lerp(spireStone[0], spireTop[0], spireTopT);
    const mg = lerp(spireStone[1], spireTop[1], spireTopT);
    const mb = lerp(spireStone[2], spireTop[2], spireTopT);
    r = lerp(r, mr, spireT);
    g = lerp(g, mg, spireT);
    b = lerp(b, mb, spireT);
  }

  // Cloudberry Atoll mint palms turf
  const atollT = 1 - smoothstep(8, 14, Math.hypot(x + 46, z - 36));
  r = lerp(r, atollTurf[0], atollT);
  g = lerp(g, atollTurf[1], atollT);
  b = lerp(b, atollTurf[2], atollT);

  // Plaza cobblestone path circle
  const plazaPathT = 1 - smoothstep(4.8, 7.8, Math.hypot(x, z - 2.0));
  r = lerp(r, cobble[0], plazaPathT * 0.85);
  g = lerp(g, cobble[1], plazaPathT * 0.85);
  b = lerp(b, cobble[2], plazaPathT * 0.85);

  // Sand transition near beaches, sandbars, and Starfish Reef Cay
  const caySandT = 1 - smoothstep(11, 17, Math.hypot(x, z - 56));
  const shoreSandT = Math.max(
    1 - smoothstep(0.1, 1.45, y),
    smoothstep(13.5, 21.5, z) * (1 - smoothstep(12, 24, Math.abs(x))),
    caySandT,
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

export interface FastTravelSignpostDef {
  id: string;
  name: string;
  subtitle: string;
  pos: [number, number, number];
  spawn: [number, number, number];
  accentColor: string;
}

export const FAST_TRAVEL_SIGNPOSTS: FastTravelSignpostDef[] = [
  {
    id: "plaza",
    name: "Mochi Plaza",
    subtitle: "Bakery, Craft Gazebo & Cabins",
    pos: [4.8, 2.2, 8.6],
    spawn: [2.5, 2.2, 8.2],
    accentColor: "#ee7868",
  },
  {
    id: "beach",
    name: "Sunbeam Pier",
    subtitle: "Golden beach & fishing pier",
    pos: [3.4, 1.35, 24.8],
    spawn: [0, 1.35, 22.8],
    accentColor: "#f2a944",
  },
  {
    id: "sanctuary",
    name: "Sakura Sanctuary",
    subtitle: "Cherry-blossom shrine island",
    pos: [-44, 5.4, -33],
    spawn: [-46, 5.4, -34.5],
    accentColor: "#f58eb2",
  },
  {
    id: "atoll",
    name: "Cloudberry Atoll",
    subtitle: "Picnic pavilion & bounce cloud",
    pos: [-39, 2.3, 35],
    spawn: [-41, 2.3, 36.5],
    accentColor: "#f59e62",
  },
  {
    id: "spire",
    name: "Moonrise Spire",
    subtitle: "Lofty glide arch & star rings",
    pos: [50, 4.6, -12],
    spawn: [53, 13.8, -24],
    accentColor: "#7f8cf7",
  },
];

export interface FishingSpotDef {
  id: string;
  name: string;
  pos: [number, number, number];
  castOffset: [number, number];
  fishPool: string[];
}

export const FISHING_SPOTS: FishingSpotDef[] = [
  {
    id: "pier_end",
    name: "Sunbeam Pier End",
    pos: [0, 0.94, 42.2],
    castOffset: [0, 4.2],
    fishPool: ["sunbeam_koi", "lagoon_tang", "starlight_ray"],
  },
  {
    id: "reef_cay",
    name: "Starfish Reef Shallows",
    pos: [6.2, 0.85, 56],
    castOffset: [3.8, 0.4],
    fishPool: ["lagoon_tang", "starlight_ray", "mochi_puffer"],
  },
  {
    id: "atoll_cove",
    name: "Cloudberry Tidal Cove",
    pos: [-36.5, 1.0, 38],
    castOffset: [3.5, 3.2],
    fishPool: ["mochi_puffer", "sunbeam_koi", "lagoon_tang"],
  },
  {
    id: "sakura_cove",
    name: "Sakura Sanctuary Dock",
    pos: [-39.0, 3.0, -32.0],
    castOffset: [4.2, -1.8],
    fishPool: ["sakura_betta", "sunbeam_koi", "mochi_puffer"],
  },
];

export const GLIDE_RINGS: Array<[number, number, number]> = [
  [47, 15.2, -20],
  [37, 13.4, -14],
  [27, 11.6, -9],
  [18, 9.6, -4],
  [10, 7.4, 0],
  [3, 5.2, 2],
];

export interface StoryBellDef {
  id: "hearth" | "tide" | "blossom" | "breeze" | "starlight";
  chapter: 1 | 2 | 3 | 4 | 5;
  name: string;
  pos: [number, number, number];
  color: string;
}

export const STORY_BELLS: StoryBellDef[] = [
  { id: "hearth", chapter: 1, name: "Hearth Bell", pos: [0, 2.2, -2.2], color: "#f6a96e" },
  { id: "tide", chapter: 2, name: "Tide Bell", pos: [0, 1.6, 54.5], color: "#68d3e8" },
  { id: "blossom", chapter: 3, name: "Blossom Bell", pos: [-46.2, 5.4, -41.5], color: "#f79ec4" },
  { id: "breeze", chapter: 4, name: "Breeze Bell", pos: [-47.5, 2.3, 34.5], color: "#7ad9a8" },
  { id: "starlight", chapter: 5, name: "Starlight Bell", pos: [61.2, 13.8, -23.5], color: "#ffd86b" },
];
