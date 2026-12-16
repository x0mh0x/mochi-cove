export type Species = "cinnapup" | "bunny" | "cat" | "bear" | "frog";

export type TimeOfDay = "morning" | "sunset" | "starlight";

export type BiomeId =
  | "beach"
  | "village"
  | "woods"
  | "peak"
  | "lagoon"
  | "sanctuary"
  | "atoll"
  | "spire";

export type VillagerId = "biscuit" | "pip" | "mallow" | "clover" | "koji";

export type ActiveModal =
  | null
  | "dialogue"
  | "craft"
  | "inventory"
  | "quests"
  | "friends"
  | "postcards"
  | "settings";

export interface PlayerAppearance {
  name: string;
  species: Species;
  furColor: string;
  scarfColor: string;
}

export type ItemCategory = "resource" | "critter" | "treat" | "furniture";

export type FurnitureMeshType =
  | "driftwood_lantern"
  | "shell_windchime"
  | "sakura_rug"
  | "cozy_armchair"
  | "starlight_telescope";

export interface ItemDef {
  id: string;
  name: string;
  emoji: string;
  color: string;
  category: ItemCategory;
  biome?: BiomeId;
  rarity: "common" | "uncommon" | "rare";
  description: string;
  cozyPoints?: number;
  furnitureMeshType?: FurnitureMeshType;
  isAiCreated?: boolean;
}

export interface RecipeIngredient {
  itemId: string;
  count: number;
}

export interface RecipeDef {
  id: string;
  resultItemId: string;
  station: "bakery" | "workbench";
  ingredients: RecipeIngredient[];
  unlockHearts?: { villagerId: VillagerId; hearts: number };
}

export interface PlacedFurniture {
  uid: string;
  itemId: string;
  plotId: "meadow_cabin" | "breeze_cabin";
  x: number;
  y: number;
  z: number;
  rotationY: number;
}

export interface VillagerDef {
  id: VillagerId;
  name: string;
  title: string;
  speciesLabel: string;
  biome: BiomeId;
  homePos: [number, number, number];
  accentColor: string;
  coatColor: string;
  secondaryColor: string;
  lovedItems: string[];
  likedItems: string[];
  bio: string;
  offlineGreetings: Record<TimeOfDay, string[]>;
  offlineChatReplies: { prompt: string; reply: string; mood: string }[];
  offlineGiftReactions: {
    loved: string[];
    liked: string[];
    okay: string[];
  };
  unlockMilestones: Array<{ hearts: number; label: string }>;
}

export interface ChatLine {
  role: "player" | "villager";
  text: string;
  mood?: string;
  timestamp: number;
}

export interface VillagerState {
  hearts: number; // 0..10
  xp: number; // 0..100 per heart
  talkCount: number;
  giftedCount: number;
  memories: string[];
  chatHistory: ChatLine[];
}

export interface GossipEntry {
  id: string;
  speakerId: VillagerId;
  aboutVillagerId?: VillagerId;
  text: string;
  timestamp: number;
}

export type QuestObjectiveType = "gather" | "craft" | "gift" | "photo" | "decorate";

export interface QuestDef {
  id: string;
  title: string;
  giverId: VillagerId;
  description: string;
  objectiveType: QuestObjectiveType;
  targetId: string; // itemId, villagerId, "any", or plotId
  targetCount: number;
  progress: number;
  rewardItems: RecipeIngredient[];
  rewardHearts: number;
  completed: boolean;
  claimed: boolean;
  isAiGenerated?: boolean;
}

export interface PostcardEntry {
  id: string;
  createdAt: number;
  biome: BiomeId;
  timeOfDay: TimeOfDay;
  nearbyVillager?: VillagerId;
  caption: string;
  rawDataUrl: string;
  illustratedDataUrl?: string;
  style?: string;
}

export interface AiSettings {
  apiKey: string;
  textModel: string;
  imageModel: string;
  enabled: boolean;
  verified: boolean;
  verifiedModels: string[];
}

export interface ToastNotice {
  id: string;
  text: string;
  tone: "mint" | "coral" | "sky" | "butter";
}

export type InteractableTarget =
  | { kind: "villager"; id: VillagerId; label: string; distance: number }
  | { kind: "station"; id: "bakery" | "workbench" | "quest_board"; label: string; distance: number }
  | { kind: "cabin"; id: "meadow_cabin" | "breeze_cabin"; label: string; distance: number }
  | { kind: "collectible"; id: string; itemId: string; label: string; distance: number };
