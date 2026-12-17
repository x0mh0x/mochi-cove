import { create } from "zustand";
import { persist } from "zustand/middleware";
import { BASE_ITEMS, RECIPES } from "../data/items";
import { INITIAL_QUESTS, createRadiantOfflineQuest } from "../data/quests";
import { STORY_CHAPTERS } from "../data/story";
import { VILLAGERS } from "../data/villagers";
import { cozyAudio } from "../services/audio";
import type {
  ActiveModal,
  ActiveTool,
  AiSettings,
  BiomeId,
  ChatLine,
  FishingSession,
  GlideChallengeState,
  GossipEntry,
  GuestbookEntry,
  InteractableTarget,
  ItemDef,
  PlacedFurniture,
  PlayerAppearance,
  PostcardEntry,
  QuestDef,
  StoryChapterId,
  StoryState,
  TimeOfDay,
  ToastNotice,
  VillagerId,
  VillagerState,
  WeatherType,
} from "../types/game";

function createInitialVillagers(): Record<VillagerId, VillagerState> {
  return {
    biscuit: {
      hearts: 1,
      xp: 25,
      talkCount: 0,
      giftedCount: 0,
      memories: ["Welcomed you to Mochi Plaza on your first morning."],
      chatHistory: [],
    },
    pip: {
      hearts: 1,
      xp: 10,
      talkCount: 0,
      giftedCount: 0,
      memories: ["Spotted your arrival from Sunbeam Pier."],
      chatHistory: [],
    },
    mallow: {
      hearts: 1,
      xp: 0,
      talkCount: 0,
      giftedCount: 0,
      memories: ["Watching the clouds over Starlight Peak."],
      chatHistory: [],
    },
    clover: {
      hearts: 1,
      xp: 15,
      talkCount: 0,
      giftedCount: 0,
      memories: ["Pressed a lucky clover in her journal for you."],
      chatHistory: [],
    },
    koji: {
      hearts: 1,
      xp: 20,
      talkCount: 0,
      giftedCount: 0,
      memories: ["Swept both Visitor Cabin decks ready for decorating."],
      chatHistory: [],
    },
  };
}

const INITIAL_INVENTORY: Record<string, number> = {
  sunblossom: 2,
  wild_berry: 2,
  honeycomb: 1,
  coconut: 1,
  driftwood_lantern: 1,
};

const INITIAL_GOSSIP: GossipEntry[] = [
  {
    id: "gossip_init_1",
    speakerId: "biscuit",
    aboutVillagerId: "pip",
    text: "Pip tried balancing a coconut on his surfboard yesterday and accidentally invented a splash trick.",
    timestamp: Date.now() - 3600_000,
  },
  {
    id: "gossip_init_2",
    speakerId: "koji",
    aboutVillagerId: "mallow",
    text: "Mallow asked if I could build an escalator up Starlight Peak—told her ear-gliding down is half the fun!",
    timestamp: Date.now() - 1800_000,
  },
];

const INITIAL_STORY: StoryState = {
  chapter: 1,
  completedChapters: [],
  awakenedBells: [],
  introSeen: false,
  festivalActive: false,
  pendingStoryModal: null,
};

const INITIAL_GUESTBOOK: GuestbookEntry[] = [
  {
    id: "gb_init_koji",
    authorId: "koji",
    plotId: "meadow_cabin",
    milestoneScore: 0,
    note: "Swept both Visitor Cabin decks shiny and clean! Drop your favorite furniture anytime to welcome the whole cove.",
    timestamp: Date.now() - 2400_000,
  },
];

const INITIAL_FISHING: FishingSession = {
  phase: "idle",
  spotName: "",
};

const INITIAL_GLIDE: GlideChallengeState = {
  active: false,
  ringsCleared: 0,
  totalRings: 6,
  timeLeft: 36,
  bestTime: null,
  completedCount: 0,
};

export interface AssetManifest {
  version: number;
  props: Record<string, string>;
  villagers: Record<string, string>;
}

export interface GameState {
  started: boolean;
  hasMoved: boolean;
  playerAppearance: PlayerAppearance;
  timeOfDay: TimeOfDay;
  weather: WeatherType;
  activeTool: ActiveTool;
  currentBiome: BiomeId;
  muted: boolean;
  activeModal: ActiveModal;
  activeVillagerId: VillagerId | null;
  craftStationFilter: "all" | "bakery" | "workbench";
  decorMode: boolean;
  decorPlotId: "meadow_cabin" | "breeze_cabin";
  selectedFurnitureId: string | null;
  decorRotation: number;
  photoMode: boolean;
  nearestInteractable: InteractableTarget | null;

  inventory: Record<string, number>;
  customItems: Record<string, ItemDef>;
  villagers: Record<VillagerId, VillagerState>;
  villageGossip: GossipEntry[];
  quests: QuestDef[];
  placedFurniture: PlacedFurniture[];
  postcards: PostcardEntry[];
  story: StoryState;
  guestbook: GuestbookEntry[];
  fishing: FishingSession;
  glideChallenge: GlideChallengeState;
  bestGlideTime: number | null;
  glideCompletions: number;
  aiSettings: AiSettings;

  toastQueue: ToastNotice[];
  manifestAssets: AssetManifest;
  customGlbOverrides: Record<string, string>;

  // Actions
  startGame: () => void;
  returnToTitle: () => void;
  markMoved: () => void;
  setPlayerAppearance: (patch: Partial<PlayerAppearance>) => void;
  cycleTimeOfDay: () => void;
  setTimeOfDay: (time: TimeOfDay) => void;
  setWeather: (weather: WeatherType) => void;
  cycleWeather: () => void;
  setActiveTool: (tool: ActiveTool) => void;
  setCurrentBiome: (biome: BiomeId) => void;
  toggleMuted: () => void;
  setActiveModal: (modal: ActiveModal) => void;
  openVillagerDialogue: (villagerId: VillagerId) => void;
  openCraftModal: (station?: "all" | "bakery" | "workbench") => void;
  setNearestInteractable: (target: InteractableTarget | null) => void;

  enterDecorMode: (plotId: "meadow_cabin" | "breeze_cabin") => void;
  exitDecorMode: () => void;
  setSelectedFurnitureId: (id: string | null) => void;
  rotateDecor: () => void;

  enterPhotoMode: () => void;
  exitPhotoMode: () => void;

  pushToast: (text: string, tone?: ToastNotice["tone"]) => void;
  dismissToast: (id: string) => void;

  addItem: (itemId: string, count?: number, silent?: boolean) => void;
  consumeItems: (items: Array<{ itemId: string; count: number }>) => boolean;
  craftRecipe: (recipeId: string) => { ok: boolean; item?: ItemDef };
  addCustomCraft: (
    ingredients: Array<{ itemId: string; count: number }>,
    newItem: Omit<ItemDef, "id" | "category" | "rarity" | "isAiCreated">,
  ) => ItemDef | null;

  addVillagerFriendship: (
    villagerId: VillagerId,
    xpDelta: number,
    memory?: string,
  ) => { heartLeveledUp: boolean; newHearts: number };
  recordVillagerChat: (
    villagerId: VillagerId,
    playerLine: ChatLine | null,
    villagerLine: ChatLine,
    xpDelta?: number,
    memory?: string,
    gossip?: Omit<GossipEntry, "id" | "timestamp">,
  ) => void;
  giveGift: (
    villagerId: VillagerId,
    itemId: string,
    reactionText: string,
    heartPoints: number,
    memory?: string,
  ) => { heartLeveledUp: boolean; newHearts: number };

  claimQuestReward: (questId: string) => void;
  addNewQuest: (quest: QuestDef) => void;
  generateOfflineQuest: () => QuestDef;

  placeFurniture: (itemId: string, plotId: "meadow_cabin" | "breeze_cabin", x: number, y: number, z: number) => boolean;
  removeFurniture: (uid: string) => void;
  addGuestbookEntry: (entry: Omit<GuestbookEntry, "id" | "timestamp">) => void;

  markStoryIntroSeen: () => void;
  dismissStoryModal: () => void;
  toggleFestival: () => void;
  awakenStoryBell: (bellId: string) => void;

  startFishing: (spotName: string) => void;
  setFishingPhase: (patch: Partial<FishingSession>) => void;
  cancelFishing: () => void;
  completeFishCatch: (fishId: string) => void;

  startGlideChallenge: () => void;
  hitGlideRing: (index: number) => void;
  tickGlideChallenge: (dt: number) => void;
  finishGlideChallenge: (success: boolean) => void;

  savePostcard: (entry: Omit<PostcardEntry, "id" | "createdAt">) => PostcardEntry;
  updatePostcardIllustration: (id: string, illustratedDataUrl: string, caption: string, style: string) => void;
  deletePostcard: (id: string) => void;

  setAiSettings: (patch: Partial<AiSettings>) => void;
  setManifestAssets: (manifest: AssetManifest) => void;
  setCustomGlbOverride: (slotId: string, blobUrl: string | null) => void;

  exportSaveJson: () => string;
  importSaveJson: (jsonText: string) => boolean;
  resetSave: () => void;
}

function advanceQuestsForEvent(
  quests: QuestDef[],
  eventType: QuestDef["objectiveType"],
  targetId: string,
  amount = 1,
): { updated: QuestDef[]; newlyCompleted: QuestDef[] } {
  const newlyCompleted: QuestDef[] = [];
  const updated = quests.map((q) => {
    if (q.completed) return q;
    if (q.objectiveType !== eventType) return q;
    if (q.targetId !== "any" && q.targetId !== targetId) return q;
    const nextProgress = Math.min(q.targetCount, q.progress + amount);
    const nowDone = nextProgress >= q.targetCount;
    const nextQuest = { ...q, progress: nextProgress, completed: nowDone };
    if (nowDone) newlyCompleted.push(nextQuest);
    return nextQuest;
  });
  return { updated, newlyCompleted };
}

export const useGameStore = create<GameState>()(
  persist(
    (set, get) => ({
      started: false,
      hasMoved: false,
      playerAppearance: {
        name: "Mochi",
        species: "cinnapup",
        furColor: "#ffffff",
        scarfColor: "#7cc9f7",
      },
      timeOfDay: "morning",
      weather: "sunny",
      activeTool: "hands",
      currentBiome: "village",
      muted: false,
      activeModal: null,
      activeVillagerId: null,
      craftStationFilter: "all",
      decorMode: false,
      decorPlotId: "meadow_cabin",
      selectedFurnitureId: null,
      decorRotation: 0,
      photoMode: false,
      nearestInteractable: null,

      inventory: { ...INITIAL_INVENTORY },
      customItems: {},
      villagers: createInitialVillagers(),
      villageGossip: INITIAL_GOSSIP,
      quests: INITIAL_QUESTS.map((q) => ({ ...q })),
      placedFurniture: [],
      postcards: [],
      story: { ...INITIAL_STORY },
      guestbook: INITIAL_GUESTBOOK,
      fishing: { ...INITIAL_FISHING },
      glideChallenge: { ...INITIAL_GLIDE },
      bestGlideTime: null,
      glideCompletions: 0,
      aiSettings: {
        apiKey: "",
        textModel: "gemini-3.8-flash",
        imageModel: "gemini-3.1-flash-image",
        enabled: false,
        verified: false,
        verifiedModels: [],
      },

      toastQueue: [],
      manifestAssets: { version: 1, props: {}, villagers: {} },
      customGlbOverrides: {},

      startGame: () => {
        const state = get();
        if (!state.story.introSeen) {
          set({
            started: true,
            activeModal: "story",
            story: {
              ...state.story,
              introSeen: true,
              pendingStoryModal: state.story.chapter,
            },
          });
        } else {
          set({ started: true });
        }
      },
      returnToTitle: () => set({ started: false, activeModal: null, decorMode: false, photoMode: false }),
      markMoved: () => {
        if (!get().hasMoved) set({ hasMoved: true });
      },

      setPlayerAppearance: (patch) =>
        set((s) => ({
          playerAppearance: { ...s.playerAppearance, ...patch },
        })),

      cycleTimeOfDay: () =>
        set((s) => {
          const order: TimeOfDay[] = ["morning", "sunset", "starlight"];
          const next = order[(order.indexOf(s.timeOfDay) + 1) % order.length];
          return { timeOfDay: next };
        }),

      setTimeOfDay: (timeOfDay) => set({ timeOfDay }),

      setWeather: (weather) => set({ weather }),
      cycleWeather: () =>
        set((s) => {
          const order: WeatherType[] = ["sunny", "sakura", "rain", "meteor"];
          const next = order[(order.indexOf(s.weather) + 1) % order.length];
          return { weather: next };
        }),

      setActiveTool: (activeTool) => set({ activeTool }),

      setCurrentBiome: (currentBiome) => {
        if (get().currentBiome !== currentBiome) {
          set({ currentBiome });
        }
      },

      toggleMuted: () => set((s) => ({ muted: !s.muted })),
      setActiveModal: (activeModal) => set({ activeModal }),

      openVillagerDialogue: (villagerId) =>
        set({
          activeVillagerId: villagerId,
          activeModal: "dialogue",
          decorMode: false,
          photoMode: false,
        }),

      openCraftModal: (station = "all") =>
        set({
          craftStationFilter: station,
          activeModal: "craft",
          decorMode: false,
          photoMode: false,
        }),

      setNearestInteractable: (nearestInteractable) => set({ nearestInteractable }),

      enterDecorMode: (plotId) => {
        const inv = get().inventory;
        const firstOwned = Object.keys(inv).find(
          (id) => (inv[id] ?? 0) > 0 && BASE_ITEMS[id]?.category === "furniture",
        );
        set({
          decorMode: true,
          decorPlotId: plotId,
          selectedFurnitureId: firstOwned ?? null,
          activeModal: null,
          photoMode: false,
        });
      },

      exitDecorMode: () => set({ decorMode: false }),
      setSelectedFurnitureId: (selectedFurnitureId) => set({ selectedFurnitureId }),
      rotateDecor: () => set((s) => ({ decorRotation: (s.decorRotation + Math.PI / 4) % (Math.PI * 2) })),

      enterPhotoMode: () => set({ photoMode: true, decorMode: false, activeModal: null }),
      exitPhotoMode: () => set({ photoMode: false }),

      pushToast: (text, tone = "mint") => {
        const id = `toast_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
        set((s) => ({
          toastQueue: [...s.toastQueue.slice(-3), { id, text, tone }],
        }));
        setTimeout(() => {
          get().dismissToast(id);
        }, 3800);
      },

      dismissToast: (id) =>
        set((s) => ({
          toastQueue: s.toastQueue.filter((t) => t.id !== id),
        })),

      addItem: (itemId, count = 1, silent = false) => {
        const state = get();
        const item = state.customItems[itemId] ?? BASE_ITEMS[itemId];
        const nextInv = {
          ...state.inventory,
          [itemId]: (state.inventory[itemId] ?? 0) + count,
        };
        let { updated, newlyCompleted } = advanceQuestsForEvent(state.quests, "gather", itemId, count);
        if (item?.category === "critter") {
          const caught = advanceQuestsForEvent(updated, "catch", itemId, count);
          updated = caught.updated;
          newlyCompleted = [...newlyCompleted, ...caught.newlyCompleted];
        }
        set({ inventory: nextInv, quests: updated });
        if (!silent && item) {
          get().pushToast(`+${count} ${item.emoji} ${item.name}`, "mint");
        }
        newlyCompleted.forEach((q) => {
          get().pushToast(`Quest Ready: ${q.title}!`, "butter");
        });
      },

      consumeItems: (items) => {
        const inv = get().inventory;
        for (const req of items) {
          if ((inv[req.itemId] ?? 0) < req.count) return false;
        }
        const nextInv = { ...inv };
        for (const req of items) {
          nextInv[req.itemId] = Math.max(0, (nextInv[req.itemId] ?? 0) - req.count);
        }
        set({ inventory: nextInv });
        return true;
      },

      craftRecipe: (recipeId) => {
        const recipe = RECIPES.find((r) => r.id === recipeId);
        if (!recipe) return { ok: false };
        if (!get().consumeItems(recipe.ingredients)) return { ok: false };

        const state = get();
        const item = BASE_ITEMS[recipe.resultItemId];
        const nextInv = {
          ...state.inventory,
          [recipe.resultItemId]: (state.inventory[recipe.resultItemId] ?? 0) + 1,
        };
        const { updated, newlyCompleted } = advanceQuestsForEvent(
          state.quests,
          "craft",
          recipe.resultItemId,
          1,
        );
        set({ inventory: nextInv, quests: updated });
        if (item) {
          get().pushToast(`Crafted ${item.emoji} ${item.name}!`, "coral");
        }
        newlyCompleted.forEach((q) => {
          get().pushToast(`Quest Ready: ${q.title}!`, "butter");
        });
        if (
          item?.category === "treat" &&
          state.story.chapter === 1 &&
          !state.story.awakenedBells.includes("hearth")
        ) {
          get().awakenStoryBell("hearth");
        }
        return { ok: true, item };
      },

      addCustomCraft: (ingredients, newItem) => {
        if (!get().consumeItems(ingredients)) return null;
        const id = `ai_dish_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`;
        const fullItem: ItemDef = {
          ...newItem,
          id,
          category: "treat",
          rarity: "rare",
          isAiCreated: true,
        };
        set((s) => ({
          customItems: { ...s.customItems, [id]: fullItem },
          inventory: { ...s.inventory, [id]: (s.inventory[id] ?? 0) + 1 },
        }));
        get().pushToast(`Invented ${fullItem.emoji} ${fullItem.name}!`, "butter");
        if (get().story.chapter === 1 && !get().story.awakenedBells.includes("hearth")) {
          get().awakenStoryBell("hearth");
        }
        return fullItem;
      },

      addVillagerFriendship: (villagerId, xpDelta, memory) => {
        const state = get();
        const current = state.villagers[villagerId];
        let totalXp = current.xp + xpDelta;
        let hearts = current.hearts;
        let leveled = false;

        while (totalXp >= 100 && hearts < 10) {
          totalXp -= 100;
          hearts += 1;
          leveled = true;
        }
        if (hearts >= 10) totalXp = Math.min(totalXp, 100);

        const nextMemories =
          memory && !current.memories.includes(memory)
            ? [...current.memories.slice(-7), memory]
            : current.memories;

        set({
          villagers: {
            ...state.villagers,
            [villagerId]: {
              ...current,
              hearts,
              xp: totalXp,
              memories: nextMemories,
            },
          },
        });

        if (leveled) {
          get().pushToast(`${VILLAGERS[villagerId].name} reached ❤️ ${hearts} Hearts!`, "coral");
        }
        return { heartLeveledUp: leveled, newHearts: hearts };
      },

      recordVillagerChat: (villagerId, playerLine, villagerLine, xpDelta = 12, memory, gossip) => {
        const state = get();
        const current = state.villagers[villagerId];
        const nextHistory = [
          ...current.chatHistory,
          ...(playerLine ? [playerLine] : []),
          villagerLine,
        ].slice(-20);

        set({
          villagers: {
            ...state.villagers,
            [villagerId]: {
              ...current,
              talkCount: current.talkCount + 1,
              chatHistory: nextHistory,
            },
          },
          villageGossip: gossip
            ? [
                {
                  id: `gossip_${Date.now()}`,
                  ...gossip,
                  timestamp: Date.now(),
                },
                ...state.villageGossip,
              ].slice(0, 14)
            : state.villageGossip,
        });

        if (xpDelta > 0 || memory) {
          get().addVillagerFriendship(villagerId, xpDelta, memory);
        }
      },

      giveGift: (villagerId, itemId, reactionText, heartPoints, memory) => {
        const state = get();
        if ((state.inventory[itemId] ?? 0) < 1) {
          return { heartLeveledUp: false, newHearts: state.villagers[villagerId].hearts };
        }
        const item = state.customItems[itemId] ?? BASE_ITEMS[itemId];
        const nextInv = {
          ...state.inventory,
          [itemId]: Math.max(0, (state.inventory[itemId] ?? 0) - 1),
        };
        const currentV = state.villagers[villagerId];
        const giftLine: ChatLine = {
          role: "player",
          text: `Gave ${item?.emoji ?? "🎁"} ${item?.name ?? itemId}`,
          timestamp: Date.now(),
        };
        const replyLine: ChatLine = {
          role: "villager",
          text: reactionText,
          mood: "happy",
          timestamp: Date.now() + 1,
        };

        const { updated, newlyCompleted } = advanceQuestsForEvent(
          state.quests,
          "gift",
          villagerId,
          1,
        );

        set({
          inventory: nextInv,
          quests: updated,
          villagers: {
            ...state.villagers,
            [villagerId]: {
              ...currentV,
              giftedCount: currentV.giftedCount + 1,
              chatHistory: [...currentV.chatHistory, giftLine, replyLine].slice(-20),
            },
          },
        });

        newlyCompleted.forEach((q) => {
          get().pushToast(`Quest Ready: ${q.title}!`, "butter");
        });

        return get().addVillagerFriendship(villagerId, heartPoints, memory);
      },

      claimQuestReward: (questId) => {
        const state = get();
        const quest = state.quests.find((q) => q.id === questId);
        if (!quest || !quest.completed || quest.claimed) return;

        const nextInv = { ...state.inventory };
        for (const r of quest.rewardItems) {
          nextInv[r.itemId] = (nextInv[r.itemId] ?? 0) + r.count;
        }
        const nextQuests = state.quests.map((q) =>
          q.id === questId ? { ...q, claimed: true } : q,
        );
        set({ inventory: nextInv, quests: nextQuests });

        get().addVillagerFriendship(
          quest.giverId,
          quest.rewardHearts * 100,
          `Completed quest: ${quest.title}`,
        );
        get().pushToast(`Claimed rewards for "${quest.title}"!`, "butter");
      },

      addNewQuest: (quest) => {
        set((s) => ({ quests: [quest, ...s.quests] }));
        get().pushToast(`New Quest: ${quest.title}`, "sky");
      },

      generateOfflineQuest: () => {
        const quest = createRadiantOfflineQuest(get().quests.length);
        get().addNewQuest(quest);
        return quest;
      },

      placeFurniture: (itemId, plotId, x, y, z) => {
        const state = get();
        if ((state.inventory[itemId] ?? 0) < 1) return false;
        const item = BASE_ITEMS[itemId];
        if (!item || item.category !== "furniture") return false;

        const nextInv = {
          ...state.inventory,
          [itemId]: Math.max(0, (state.inventory[itemId] ?? 0) - 1),
        };
        const placed: PlacedFurniture = {
          uid: `furn_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
          itemId,
          plotId,
          x,
          y,
          z,
          rotationY: state.decorRotation,
        };
        const { updated, newlyCompleted } = advanceQuestsForEvent(state.quests, "decorate", plotId, 1);

        const nextPlaced = [...state.placedFurniture, placed];
        const plotScore = nextPlaced
          .filter((f) => f.plotId === plotId)
          .reduce((sum, f) => sum + (BASE_ITEMS[f.itemId]?.cozyPoints ?? 15), 0);

        const plotName = plotId === "meadow_cabin" ? "Meadow Cabin" : "Breeze Cabin";
        const thresholds = [20, 35, 60, 100];
        const authors: VillagerId[] = ["biscuit", "clover", "pip", "mallow", "koji"];
        const newNotes: GuestbookEntry[] = [];

        thresholds.forEach((m, idx) => {
          const alreadySigned = state.guestbook.some(
            (g) => g.plotId === plotId && g.milestoneScore === m,
          );
          if (plotScore >= m && !alreadySigned) {
            const authorId = authors[(idx + (plotId === "breeze_cabin" ? 2 : 0)) % authors.length];
            newNotes.push({
              id: `gb_${plotId}_${m}_${Date.now()}`,
              authorId,
              plotId,
              milestoneScore: m,
              note: `Stopped by ${plotName} right after you placed the ${item.name}! Reaching Cozy Score ${plotScore} makes the whole plaza feel like home.`,
              timestamp: Date.now() + idx,
            });
          }
        });

        const remainingSame = nextInv[itemId] ?? 0;
        const nextSelected =
          remainingSame > 0
            ? itemId
            : Object.keys(nextInv).find(
                (id) => (nextInv[id] ?? 0) > 0 && BASE_ITEMS[id]?.category === "furniture",
              ) ?? null;

        set({
          inventory: nextInv,
          placedFurniture: nextPlaced,
          quests: updated,
          selectedFurnitureId: nextSelected,
          guestbook: newNotes.length > 0 ? [...newNotes, ...state.guestbook].slice(0, 32) : state.guestbook,
        });
        get().pushToast(`Placed ${item.emoji} ${item.name}!`, "mint");
        newNotes.forEach((entry) => {
          get().pushToast(`📖 ${VILLAGERS[entry.authorId].name} signed your ${plotName} Guestbook!`, "sky");
        });
        newlyCompleted.forEach((q) => {
          get().pushToast(`Quest Ready: ${q.title}!`, "butter");
        });

        if (plotScore >= 35 && !get().story.awakenedBells.includes("breeze")) {
          get().awakenStoryBell("breeze");
        }
        return true;
      },

      removeFurniture: (uid) => {
        const state = get();
        const found = state.placedFurniture.find((f) => f.uid === uid);
        if (!found) return;
        const nextInv = {
          ...state.inventory,
          [found.itemId]: (state.inventory[found.itemId] ?? 0) + 1,
        };
        set({
          inventory: nextInv,
          placedFurniture: state.placedFurniture.filter((f) => f.uid !== uid),
          selectedFurnitureId: found.itemId,
        });
        const item = BASE_ITEMS[found.itemId];
        if (item) get().pushToast(`Picked up ${item.emoji} ${item.name}`, "sky");
      },

      addGuestbookEntry: (entry) => {
        const full: GuestbookEntry = {
          ...entry,
          id: `gb_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`,
          timestamp: Date.now(),
        };
        set((s) => ({
          guestbook: [full, ...s.guestbook].slice(0, 32),
        }));
      },

      markStoryIntroSeen: () =>
        set((s) => ({
          story: { ...s.story, introSeen: true },
        })),

      dismissStoryModal: () =>
        set((s) => ({
          activeModal: s.activeModal === "story" ? null : s.activeModal,
          story: { ...s.story, pendingStoryModal: null },
        })),

      toggleFestival: () =>
        set((s) => {
          const next = !s.story.festivalActive;
          return {
            story: { ...s.story, festivalActive: next },
            timeOfDay: next ? "starlight" : s.timeOfDay,
            weather: next ? "meteor" : "sunny",
          };
        }),

      awakenStoryBell: (bellId) => {
        const state = get();
        if (state.story.awakenedBells.includes(bellId)) return;
        const chapterDef = Object.values(STORY_CHAPTERS).find((c) => c.bellId === bellId);
        if (!chapterDef) return;

        const nextBells = [...state.story.awakenedBells, bellId];
        const nextCompleted = Array.from(
          new Set([...state.story.completedChapters, chapterDef.id]),
        ) as StoryChapterId[];
        const nextChapterNum = ([1, 2, 3, 4, 5].find(
          (n) => !nextCompleted.includes(n as StoryChapterId),
        ) ?? 5) as StoryChapterId;
        const isFinale = nextCompleted.length >= 5;

        const nextInv = { ...state.inventory };
        for (const r of chapterDef.rewardItems) {
          nextInv[r.itemId] = (nextInv[r.itemId] ?? 0) + r.count;
        }

        const nextWeather: WeatherType =
          bellId === "blossom" ? "sakura" : isFinale ? "meteor" : state.weather;
        const nextTime: TimeOfDay = isFinale ? "starlight" : state.timeOfDay;

        const { updated, newlyCompleted } = advanceQuestsForEvent(state.quests, "bell", bellId, 1);

        set({
          inventory: nextInv,
          quests: updated,
          weather: nextWeather,
          timeOfDay: nextTime,
          activeModal: "story",
          story: {
            ...state.story,
            introSeen: true,
            chapter: nextChapterNum,
            completedChapters: nextCompleted,
            awakenedBells: nextBells,
            festivalActive: isFinale || state.story.festivalActive,
            pendingStoryModal: isFinale ? "finale" : nextChapterNum,
          },
        });
        cozyAudio.playBellChime();
        get().pushToast(
          isFinale
            ? "All 5 Harmony Bells Awakened! Starlight Festival begins!"
            : `${chapterDef.bellEmoji} ${chapterDef.bellName} Awakened!`,
          "butter",
        );
        newlyCompleted.forEach((q) => get().pushToast(`Quest Ready: ${q.title}!`, "butter"));
      },

      startFishing: (spotName) => {
        cozyAudio.playSplash();
        set({
          activeTool: "rod",
          fishing: { phase: "casting", spotName },
        });
      },

      setFishingPhase: (patch) =>
        set((s) => ({
          fishing: { ...s.fishing, ...patch },
        })),

      cancelFishing: () =>
        set({
          fishing: { phase: "idle", spotName: "" },
        }),

      completeFishCatch: (fishId) => {
        const state = get();
        const item = BASE_ITEMS[fishId];
        const nextInv = {
          ...state.inventory,
          [fishId]: (state.inventory[fishId] ?? 0) + 1,
        };
        const { updated: fishQuests, newlyCompleted } = advanceQuestsForEvent(
          state.quests,
          "fish",
          fishId,
          1,
        );
        const { updated: gatherQuests, newlyCompleted: newlyGathered } = advanceQuestsForEvent(
          fishQuests,
          "gather",
          fishId,
          1,
        );
        set({
          inventory: nextInv,
          quests: gatherQuests,
          fishing: {
            phase: "caught",
            spotName: state.fishing.spotName,
            fishId,
          },
        });
        cozyAudio.playCatch();
        if (item) {
          get().pushToast(`Reeled in ${item.emoji} ${item.name}!`, "mint");
        }
        [...newlyCompleted, ...newlyGathered].forEach((q) => {
          get().pushToast(`Quest Ready: ${q.title}!`, "butter");
        });
        if (!get().story.awakenedBells.includes("tide")) {
          get().awakenStoryBell("tide");
        }
      },

      startGlideChallenge: () =>
        set((s) => ({
          glideChallenge: {
            active: true,
            ringsCleared: 0,
            totalRings: 6,
            timeLeft: 36,
            bestTime: s.bestGlideTime,
            completedCount: s.glideCompletions,
          },
        })),

      hitGlideRing: (index) => {
        const state = get();
        const gc = state.glideChallenge;
        if (!gc.active || index !== gc.ringsCleared) return;
        const nextCleared = gc.ringsCleared + 1;
        set({
          glideChallenge: {
            ...gc,
            ringsCleared: nextCleared,
            timeLeft: Math.min(48, gc.timeLeft + 4.5),
          },
        });
        cozyAudio.playRingBoost(index);
        get().pushToast(`Cloud Ring ${nextCleared}/${gc.totalRings}! (+4.5s & +Stamina)`, "sky");
        if (nextCleared >= 3 && !get().story.awakenedBells.includes("starlight")) {
          get().awakenStoryBell("starlight");
        }
        if (nextCleared >= gc.totalRings) {
          get().finishGlideChallenge(true);
        }
      },

      tickGlideChallenge: (dt) => {
        const gc = get().glideChallenge;
        if (!gc.active) return;
        const nextTime = gc.timeLeft - dt;
        if (nextTime <= 0) {
          get().finishGlideChallenge(false);
        } else {
          set({ glideChallenge: { ...gc, timeLeft: nextTime } });
        }
      },

      finishGlideChallenge: (success) => {
        const state = get();
        const gc = state.glideChallenge;
        if (!gc.active) return;
        if (!success) {
          set({
            glideChallenge: {
              ...gc,
              active: false,
              ringsCleared: 0,
              timeLeft: 36,
            },
          });
          get().pushToast("Glide timer ended — hop back to Moonrise Arch anytime!", "coral");
          return;
        }
        const elapsed = Number(Math.max(1, 36 + gc.totalRings * 4.5 - gc.timeLeft).toFixed(1));
        const nextBest =
          state.bestGlideTime === null ? elapsed : Math.min(state.bestGlideTime, elapsed);
        const nextCount = state.glideCompletions + 1;
        const nextInv = {
          ...state.inventory,
          star_shard: (state.inventory.star_shard ?? 0) + 3,
          ...(nextCount === 1
            ? { starlight_trophy: (state.inventory.starlight_trophy ?? 0) + 1 }
            : {}),
        };
        const { updated, newlyCompleted } = advanceQuestsForEvent(state.quests, "glide", "any", 1);
        set({
          inventory: nextInv,
          quests: updated,
          bestGlideTime: nextBest,
          glideCompletions: nextCount,
          glideChallenge: {
            active: false,
            ringsCleared: 0,
            totalRings: 6,
            timeLeft: 36,
            bestTime: nextBest,
            completedCount: nextCount,
          },
        });
        cozyAudio.playCatch();
        get().pushToast(
          nextCount === 1
            ? `Moonrise Glide Cleared in ${elapsed}s! +3 Starlight Shards & Star-Ribbon Keepsake!`
            : `Moonrise Glide Cleared in ${elapsed}s! (Best: ${nextBest}s)`,
          "butter",
        );
        newlyCompleted.forEach((q) => get().pushToast(`Quest Ready: ${q.title}!`, "butter"));
      },

      savePostcard: (entry) => {
        const postcard: PostcardEntry = {
          ...entry,
          id: `pc_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`,
          createdAt: Date.now(),
        };
        const state = get();
        const { updated, newlyCompleted } = advanceQuestsForEvent(state.quests, "photo", "any", 1);
        set({
          postcards: [postcard, ...state.postcards].slice(0, 24),
          quests: updated,
          photoMode: false,
          activeModal: "postcards",
        });
        get().pushToast("Saved Island Postcard!", "sky");
        newlyCompleted.forEach((q) => {
          get().pushToast(`Quest Ready: ${q.title}!`, "butter");
        });
        return postcard;
      },

      updatePostcardIllustration: (id, illustratedDataUrl, caption, style) => {
        set((s) => ({
          postcards: s.postcards.map((p) =>
            p.id === id ? { ...p, illustratedDataUrl, caption, style } : p,
          ),
        }));
        get().pushToast("Painted illustrated AI postcard!", "butter");
      },

      deletePostcard: (id) =>
        set((s) => ({ postcards: s.postcards.filter((p) => p.id !== id) })),

      setAiSettings: (patch) =>
        set((s) => ({
          aiSettings: { ...s.aiSettings, ...patch },
        })),

      setManifestAssets: (manifestAssets) => set({ manifestAssets }),

      setCustomGlbOverride: (slotId, blobUrl) =>
        set((s) => {
          const next = { ...s.customGlbOverrides };
          if (blobUrl === null) {
            delete next[slotId];
          } else {
            next[slotId] = blobUrl;
          }
          return { customGlbOverrides: next };
        }),

      exportSaveJson: () => {
        const s = get();
        return JSON.stringify(
          {
            version: 3,
            playerAppearance: s.playerAppearance,
            timeOfDay: s.timeOfDay,
            weather: s.weather,
            inventory: s.inventory,
            customItems: s.customItems,
            villagers: s.villagers,
            villageGossip: s.villageGossip,
            quests: s.quests,
            placedFurniture: s.placedFurniture,
            postcards: s.postcards,
            story: s.story,
            guestbook: s.guestbook,
            bestGlideTime: s.bestGlideTime,
            glideCompletions: s.glideCompletions,
          },
          null,
          2,
        );
      },

      importSaveJson: (jsonText) => {
        try {
          const parsed = JSON.parse(jsonText);
          if (!parsed || typeof parsed !== "object" || !parsed.inventory || !parsed.villagers) {
            return false;
          }
          set((s) => ({
            playerAppearance: parsed.playerAppearance ?? s.playerAppearance,
            timeOfDay: parsed.timeOfDay ?? s.timeOfDay,
            weather: parsed.weather ?? s.weather,
            inventory: parsed.inventory ?? s.inventory,
            customItems: parsed.customItems ?? s.customItems,
            villagers: parsed.villagers ?? s.villagers,
            villageGossip: parsed.villageGossip ?? s.villageGossip,
            quests: parsed.quests ?? s.quests,
            placedFurniture: parsed.placedFurniture ?? s.placedFurniture,
            postcards: parsed.postcards ?? s.postcards,
            story: parsed.story ?? s.story,
            guestbook: parsed.guestbook ?? s.guestbook,
            bestGlideTime: parsed.bestGlideTime ?? s.bestGlideTime,
            glideCompletions: parsed.glideCompletions ?? s.glideCompletions,
          }));
          get().pushToast("Island save imported!", "mint");
          return true;
        } catch {
          return false;
        }
      },

      resetSave: () => {
        set({
          started: true,
          hasMoved: false,
          timeOfDay: "morning",
          weather: "sunny",
          activeTool: "hands",
          currentBiome: "village",
          inventory: { ...INITIAL_INVENTORY },
          customItems: {},
          villagers: createInitialVillagers(),
          villageGossip: INITIAL_GOSSIP,
          quests: INITIAL_QUESTS.map((q) => ({ ...q })),
          placedFurniture: [],
          postcards: [],
          story: { ...INITIAL_STORY, introSeen: true, pendingStoryModal: 1 },
          guestbook: INITIAL_GUESTBOOK,
          fishing: { ...INITIAL_FISHING },
          glideChallenge: { ...INITIAL_GLIDE },
          bestGlideTime: null,
          glideCompletions: 0,
          activeModal: "story",
          decorMode: false,
          photoMode: false,
        });
        get().pushToast("Fresh island morning started!", "sky");
      },
    }),
    {
      name: "mochi-cove-save-v1",
      version: 3,
      migrate: (persistedState, version) => {
        const state = (persistedState ?? {}) as Partial<GameState>;
        if (
          version < 2 &&
          state.playerAppearance?.species === "bunny" &&
          state.playerAppearance?.furColor === "#fff4eb"
        ) {
          state.playerAppearance = {
            ...state.playerAppearance,
            species: "cinnapup",
            furColor: "#ffffff",
            scarfColor: "#7cc9f7",
          };
        }
        if (version < 3) {
          state.weather ??= "sunny";
          state.story ??= { ...INITIAL_STORY };
          state.guestbook ??= INITIAL_GUESTBOOK;
          state.bestGlideTime ??= null;
          state.glideCompletions ??= 0;
          state.glideChallenge = {
            ...INITIAL_GLIDE,
            bestTime: state.bestGlideTime ?? null,
            completedCount: state.glideCompletions ?? 0,
          };
        }
        return state as GameState;
      },
      partialize: (state) => ({
        started: state.started,
        hasMoved: state.hasMoved,
        playerAppearance: state.playerAppearance,
        timeOfDay: state.timeOfDay,
        weather: state.weather,
        muted: state.muted,
        inventory: state.inventory,
        customItems: state.customItems,
        villagers: state.villagers,
        villageGossip: state.villageGossip,
        quests: state.quests,
        placedFurniture: state.placedFurniture,
        postcards: state.postcards,
        story: state.story,
        guestbook: state.guestbook,
        bestGlideTime: state.bestGlideTime,
        glideCompletions: state.glideCompletions,
        aiSettings: state.aiSettings,
      }),
    },
  ),
);

export function resolveItemDef(itemId: string, customItems: Record<string, ItemDef>): ItemDef | undefined {
  return customItems[itemId] ?? BASE_ITEMS[itemId];
}
