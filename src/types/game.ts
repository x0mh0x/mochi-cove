export type Species = "cinnapup" | "bunny" | "cat" | "bear" | "frog";

export type TimeOfDay = "morning" | "sunset" | "starlight";

export type WeatherType = "sunny" | "sakura" | "rain" | "meteor";

export type ActiveTool = "hands" | "rod" | "net";

export type StoryChapterId = 1 | 2 | 3 | 4 | 5;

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
  | "settings"
  | "map"
  | "story"
  | "guestbook";

export interface PlayerAppearance {
  name: string;
  species: Species;
  furColor: string;
  scarfColor: string;
}

export type ItemCategory = "resource" | "critter" | "fish" | "treat" | "furniture" | "relic";

export type FurnitureMeshType =
  | "driftwood_lantern"
  | "shell_windchime"
  | "sakura_rug"
  | "cozy_armchair"
  | "starlight_telescope"
  | "picnic_table"
  | "blossom_pergola"
  | "hot_tub"
  | "mochi_plushie"
  | "starlight_trophy";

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

export type QuestObjectiveType =
  | "gather"
  | "craft"
  | "gift"
  | "photo"
  | "decorate"
  | "fish"
  | "catch"
  | "glide"
  | "bell";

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

export interface StoryState {
  chapter: StoryChapterId;
  completedChapters: StoryChapterId[];
  awakenedBells: string[];
  introSeen: boolean;
  festivalActive: boolean;
  pendingStoryModal: StoryChapterId | "finale" | null;
}

export interface GuestbookEntry {
  id: string;
  authorId: VillagerId;
  plotId: "meadow_cabin" | "breeze_cabin";
  milestoneScore: number;
  note: string;
  timestamp: number;
}

export interface FishingSession {
  phase: "idle" | "casting" | "waiting" | "biting" | "caught" | "missed";
  spotName: string;
  fishId?: string;
  biteStartedAt?: number;
  biteWindowMs?: number;
}

export interface GlideChallengeState {
  active: boolean;
  ringsCleared: number;
  totalRings: number;
  timeLeft: number;
  bestTime: number | null;
  completedCount: number;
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
  | { kind: "collectible"; id: string; itemId: string; label: string; distance: number }
  | { kind: "signpost"; id: string; label: string; distance: number }
  | { kind: "fishing_spot"; id: string; label: string; distance: number }
  | { kind: "bell"; id: string; label: string; distance: number }
  | { kind: "glide_start"; id: string; label: string; distance: number };
