import type { QuestDef, VillagerId } from "../types/game";

export const INITIAL_QUESTS: QuestDef[] = [
  {
    id: "q_welcome_shells",
    title: "Shells for Sunbeam Pier",
    giverId: "pip",
    description: "Gather 3 Coral Seashells along Sunbeam Beach so Pip can build a shell windchime.",
    objectiveType: "gather",
    targetId: "seashell",
    targetCount: 3,
    progress: 0,
    rewardItems: [{ itemId: "coconut_smoothie", count: 1 }],
    rewardHearts: 1,
    completed: false,
    claimed: false,
  },
  {
    id: "q_bakery_tart",
    title: "Biscuit's Morning Bake",
    giverId: "biscuit",
    description: "Cook a Blush Berry Tart at the Village Bakery and share a warm bite with someone!",
    objectiveType: "craft",
    targetId: "berry_tart",
    targetCount: 1,
    progress: 0,
    rewardItems: [
      { itemId: "honey_mochi", count: 1 },
      { itemId: "sunblossom", count: 2 },
    ],
    rewardHearts: 1,
    completed: false,
    claimed: false,
  },
  {
    id: "q_gift_friend",
    title: "Island Kindness",
    giverId: "clover",
    description: "Give any gift (treat, flower, or treasure) to a villager to spark a new friendship memory.",
    objectiveType: "gift",
    targetId: "any",
    targetCount: 1,
    progress: 0,
    rewardItems: [{ itemId: "driftwood_lantern", count: 1 }],
    rewardHearts: 1,
    completed: false,
    claimed: false,
  },
  {
    id: "q_decorate_cabin",
    title: "Cozy Cabin Welcome",
    giverId: "koji",
    description: "Place 2 pieces of furniture on Meadow Cabin or Breeze Cabin deck in Mochi Plaza.",
    objectiveType: "decorate",
    targetId: "any",
    targetCount: 2,
    progress: 0,
    rewardItems: [
      { itemId: "sakura_rug", count: 1 },
      { itemId: "star_shard", count: 1 },
    ],
    rewardHearts: 1,
    completed: false,
    claimed: false,
  },
  {
    id: "q_starlight_climb",
    title: "Postcard from the Cove",
    giverId: "mallow",
    description: "Open Photo Mode and snap a scenic Island Postcard anywhere around Mochi Cove.",
    objectiveType: "photo",
    targetId: "any",
    targetCount: 1,
    progress: 0,
    rewardItems: [{ itemId: "starlight_tea", count: 1 }],
    rewardHearts: 1,
    completed: false,
    claimed: false,
  },
];

export const RADIANT_OFFLINE_QUEST_TEMPLATES: Array<
  Omit<QuestDef, "id" | "progress" | "completed" | "claimed">
> = [
  {
    title: "Glowing Forest Specimen",
    giverId: "clover",
    description: "Collect 2 Glowcap Shrooms in Whispering Woods for Clover's field journal.",
    objectiveType: "gather",
    targetId: "glow_mushroom",
    targetCount: 2,
    rewardItems: [{ itemId: "flower_crown", count: 1 }],
    rewardHearts: 1,
  },
  {
    title: "Lantern Light Plaza",
    giverId: "koji",
    description: "Craft a Driftwood Lantern at Koji's Workbench to keep the plaza bright at dusk.",
    objectiveType: "craft",
    targetId: "driftwood_lantern",
    targetCount: 1,
    rewardItems: [{ itemId: "honey_mochi", count: 2 }],
    rewardHearts: 1,
  },
  {
    title: "Summit Tea Time",
    giverId: "mallow",
    description: "Gather 2 Starlight Shards near Starlight Peak's hot spring.",
    objectiveType: "gather",
    targetId: "star_shard",
    targetCount: 2,
    rewardItems: [{ itemId: "starlight_telescope", count: 1 }],
    rewardHearts: 1,
  },
  {
    title: "Coconut Rush Hour",
    giverId: "pip",
    description: "Blend a Breeze Coconut Shake at the Bakery for thirsty beachgoers.",
    objectiveType: "craft",
    targetId: "coconut_smoothie",
    targetCount: 1,
    rewardItems: [{ itemId: "coral_pearl", count: 1 }],
    rewardHearts: 1,
  },
  {
    title: "Sweet Memory Swap",
    giverId: "biscuit",
    description: "Deliver 2 gifts to island neighbors to keep village spirits bubbly.",
    objectiveType: "gift",
    targetId: "any",
    targetCount: 2,
    rewardItems: [{ itemId: "cozy_armchair", count: 1 }],
    rewardHearts: 1,
  },
];

export function createRadiantOfflineQuest(existingCount: number, giverHint?: VillagerId): QuestDef {
  const pool = giverHint
    ? RADIANT_OFFLINE_QUEST_TEMPLATES.filter((q) => q.giverId === giverHint)
    : RADIANT_OFFLINE_QUEST_TEMPLATES;
  const list = pool.length > 0 ? pool : RADIANT_OFFLINE_QUEST_TEMPLATES;
  const tpl = list[existingCount % list.length];
  return {
    ...tpl,
    id: `q_radiant_${Date.now()}_${existingCount}`,
    progress: 0,
    completed: false,
    claimed: false,
  };
}
