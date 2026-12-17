import { BASE_ITEMS } from "../data/items";
import { VILLAGERS } from "../data/villagers";
import type {
  AiSettings,
  BiomeId,
  ItemDef,
  QuestDef,
  TimeOfDay,
  VillagerDef,
  VillagerId,
  VillagerState,
} from "../types/game";

interface GeminiPart {
  text?: string;
  inlineData?: { mimeType?: string; data?: string };
  inline_data?: { mime_type?: string; data?: string };
}

interface GeminiGenerateResponse {
  candidates?: Array<{
    content?: {
      parts?: GeminiPart[];
    };
  }>;
  error?: {
    message?: string;
  };
}

export async function verifyGeminiKey(
  apiKey: string,
): Promise<{ ok: boolean; models: string[]; error?: string }> {
  try {
    const res = await fetch("/api/gemini/verify", {
      method: "GET",
      headers: {
        "X-Gemini-Api-Key": apiKey.trim(),
      },
      signal: AbortSignal.timeout(15000),
    });
    const data = (await res.json()) as { ok?: boolean; models?: string[]; error?: string };
    if (!res.ok || !data.ok) {
      return { ok: false, models: [], error: data.error || `HTTP ${res.status}` };
    }
    return { ok: true, models: data.models ?? [] };
  } catch (err) {
    return {
      ok: false,
      models: [],
      error: err instanceof Error ? err.message : "Failed to verify key",
    };
  }
}

async function callGeminiProxy(
  settings: AiSettings,
  model: string,
  payload: unknown,
  timeoutMs = 25000,
): Promise<GeminiGenerateResponse> {
  if (!settings.apiKey.trim()) {
    throw new Error("No Gemini API key configured");
  }
  const res = await fetch("/api/gemini", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "X-Gemini-Api-Key": settings.apiKey.trim(),
      "X-Gemini-Model": model,
    },
    body: JSON.stringify(payload),
    signal: AbortSignal.timeout(timeoutMs),
  });
  const data = (await res.json()) as GeminiGenerateResponse;
  if (!res.ok) {
    throw new Error(data.error?.message || `Gemini API error (${res.status})`);
  }
  return data;
}

function extractTextFromGemini(res: GeminiGenerateResponse): string {
  const parts = res.candidates?.[0]?.content?.parts ?? [];
  return parts
    .map((p) => p.text ?? "")
    .join("")
    .trim();
}

function parseJsonObject<T>(raw: string): T {
  const cleaned = raw.replace(/^```json\s*/i, "").replace(/```$/i, "").trim();
  return JSON.parse(cleaned) as T;
}

export interface VillagerChatResult {
  reply: string;
  mood: string;
  newMemory?: string;
  gossipForVillage?: {
    aboutVillagerId?: VillagerId;
    text: string;
  };
  heartDelta: number;
  usedAi: boolean;
}

export async function chatWithVillager(params: {
  villager: VillagerDef;
  villagerState: VillagerState;
  playerName: string;
  playerMessage: string;
  timeOfDay: TimeOfDay;
  recentGossip: string[];
  settings: AiSettings;
}): Promise<VillagerChatResult> {
  const { villager, villagerState, playerName, playerMessage, timeOfDay, recentGossip, settings } =
    params;

  if (!settings.enabled || !settings.apiKey.trim()) {
    const canned =
      villager.offlineChatReplies.find((r) => r.prompt === playerMessage) ??
      villager.offlineChatReplies[
        Math.floor(Math.random() * villager.offlineChatReplies.length)
      ];
    return {
      reply: canned.reply,
      mood: canned.mood,
      heartDelta: 12,
      usedAi: false,
    };
  }

  try {
    const recentChat = villagerState.chatHistory
      .slice(-6)
      .map((m) => `${m.role === "player" ? playerName : villager.name}: ${m.text}`)
      .join("\n");

    const systemPrompt = [
      `You roleplay ${villager.name}, the ${villager.speciesLabel} (${villager.title}) in the wholesome 3D cozy game "Mochi Cove".`,
      `Bio: ${villager.bio}`,
      `Current time of day: ${timeOfDay}. Friendship level: ${villagerState.hearts}/10 hearts.`,
      `Your memories of ${playerName}: ${villagerState.memories.join(" | ") || "Just met!"}`,
      `Recent island gossip: ${recentGossip.slice(0, 3).join(" | ") || "Quiet morning on the cove."}`,
      `Neighbors on the island: Biscuit (otter baker), Pip (surf frog), Mallow (peak stargazer red panda), Clover (woods botanist bunny), Koji (carpenter shiba).`,
      `Reply warmly in character in 1-3 short cozy sentences. Never break character.`,
      `Return strict JSON: {"reply": string, "mood": string, "newMemory": string|null, "gossipText": string|null, "gossipAboutId": "biscuit"|"pip"|"mallow"|"clover"|"koji"|null, "heartDelta": number (10 to 25)}.`,
    ].join("\n");

    const res = await callGeminiProxy(settings, settings.textModel, {
      systemInstruction: { parts: [{ text: systemPrompt }] },
      contents: [
        {
          role: "user",
          parts: [
            {
              text: `${recentChat ? `Recent conversation:\n${recentChat}\n\n` : ""}${playerName} says: "${playerMessage}"`,
            },
          ],
        },
      ],
      generationConfig: {
        temperature: 0.85,
        responseMimeType: "application/json",
      },
    });

    const parsed = parseJsonObject<{
      reply: string;
      mood?: string;
      newMemory?: string | null;
      gossipText?: string | null;
      gossipAboutId?: VillagerId | null;
      heartDelta?: number;
    }>(extractTextFromGemini(res));

    return {
      reply: parsed.reply || villager.offlineChatReplies[0].reply,
      mood: parsed.mood || "happy",
      newMemory: parsed.newMemory || undefined,
      gossipForVillage: parsed.gossipText
        ? {
            aboutVillagerId: parsed.gossipAboutId ?? undefined,
            text: parsed.gossipText,
          }
        : undefined,
      heartDelta: Math.min(30, Math.max(8, Number(parsed.heartDelta ?? 15))),
      usedAi: true,
    };
  } catch {
    const fallback = villager.offlineChatReplies[0];
    return {
      reply: fallback.reply,
      mood: fallback.mood,
      heartDelta: 12,
      usedAi: false,
    };
  }
}

export interface GiftJudgeResult {
  reaction: string;
  tier: "loved" | "liked" | "okay";
  heartPoints: number;
  newMemory?: string;
  usedAi: boolean;
}

export async function judgeGiftWithGemini(params: {
  villager: VillagerDef;
  villagerState: VillagerState;
  item: ItemDef;
  playerName: string;
  settings: AiSettings;
}): Promise<GiftJudgeResult> {
  const { villager, villagerState, item, playerName, settings } = params;

  const baseTier: "loved" | "liked" | "okay" = villager.lovedItems.includes(item.id)
    ? "loved"
    : villager.likedItems.includes(item.id)
      ? "liked"
      : "okay";
  const basePoints = baseTier === "loved" ? 65 : baseTier === "liked" ? 38 : 20;

  if (!settings.enabled || !settings.apiKey.trim()) {
    const lines = villager.offlineGiftReactions[baseTier];
    return {
      reaction: lines[Math.floor(Math.random() * lines.length)],
      tier: baseTier,
      heartPoints: basePoints,
      newMemory:
        baseTier === "loved" ? `${playerName} gifted me a beloved ${item.name}!` : undefined,
      usedAi: false,
    };
  }

  try {
    const prompt = [
      `You are ${villager.name}, ${villager.title} (${villager.bio}).`,
      `${playerName} just gifted you: ${item.name} (${item.description}).`,
      `Your favorite items include: ${villager.lovedItems.join(", ")}. Current hearts: ${villagerState.hearts}/10.`,
      `Judge how much ${villager.name} loves this gift and reply in character (1-2 sentences).`,
      `Return strict JSON: {"reaction": string, "tier": "loved"|"liked"|"okay", "heartPoints": number (20..80), "newMemory": string|null}.`,
    ].join("\n");

    const res = await callGeminiProxy(settings, settings.textModel, {
      contents: [{ role: "user", parts: [{ text: prompt }] }],
      generationConfig: {
        temperature: 0.75,
        responseMimeType: "application/json",
      },
    });

    const parsed = parseJsonObject<{
      reaction: string;
      tier?: "loved" | "liked" | "okay";
      heartPoints?: number;
      newMemory?: string | null;
    }>(extractTextFromGemini(res));

    return {
      reaction: parsed.reaction || villager.offlineGiftReactions[baseTier][0],
      tier: parsed.tier ?? baseTier,
      heartPoints: Math.min(90, Math.max(15, Number(parsed.heartPoints ?? basePoints))),
      newMemory: parsed.newMemory || undefined,
      usedAi: true,
    };
  } catch {
    return {
      reaction: villager.offlineGiftReactions[baseTier][0],
      tier: baseTier,
      heartPoints: basePoints,
      usedAi: false,
    };
  }
}

export async function inventExperimentalRecipe(
  ingredients: ItemDef[],
  settings: AiSettings,
): Promise<{ name: string; emoji: string; color: string; description: string }> {
  const ingText = ingredients.map((i) => `${i.name} (${i.description})`).join(" + ");
  const prompt = [
    `In the cozy island baking game Mochi Cove, the player combined: ${ingText}.`,
    `Invent a charming original cozy island treat or craft keepsake made from these ingredients.`,
    `Return strict JSON: {"name": string (max 28 chars), "emoji": string (single food/cozy emoji), "color": string (pastel hex like #f6a6b2), "description": string (1 joyful sentence)}.`,
  ].join("\n");

  const res = await callGeminiProxy(settings, settings.textModel, {
    contents: [{ role: "user", parts: [{ text: prompt }] }],
    generationConfig: {
      temperature: 0.9,
      responseMimeType: "application/json",
    },
  });

  const parsed = parseJsonObject<{
    name?: string;
    emoji?: string;
    color?: string;
    description?: string;
  }>(extractTextFromGemini(res));

  return {
    name: parsed.name || "Cove Surprise Treat",
    emoji: parsed.emoji || "🧁",
    color: parsed.color || "#f6a6b2",
    description: parsed.description || `A warm homemade treat blended from ${ingredients.map((i) => i.name).join(" and ")}.`,
  };
}

export async function generateDynamicQuest(params: {
  playerName: string;
  villagers: Record<VillagerId, VillagerState>;
  recentGossip: string[];
  settings: AiSettings;
}): Promise<QuestDef> {
  const validItems = Object.keys(BASE_ITEMS).filter(
    (id) => BASE_ITEMS[id].category === "resource" || BASE_ITEMS[id].category === "treat" || BASE_ITEMS[id].category === "furniture",
  );
  const villagerIds = Object.keys(VILLAGERS) as VillagerId[];

  const prompt = [
    `Create one wholesome cozy quest for ${params.playerName} in Mochi Cove.`,
    `Villager IDs: ${villagerIds.join(", ")}.`,
    `Valid gather/craft item IDs: ${validItems.join(", ")}.`,
    `Recent gossip: ${params.recentGossip.slice(0, 3).join(" | ") || "Sunny day on the cove"}`,
    `Return strict JSON matching:`,
    `{"title": string (max 34 chars), "giverId": "biscuit"|"pip"|"mallow"|"clover"|"koji", "description": string (1-2 sentences), "objectiveType": "gather"|"craft"|"gift"|"photo"|"decorate", "targetId": string (valid item id, villager id, or "any"), "targetCount": number (1 to 3), "rewardItemId": string (valid item id), "rewardCount": number (1 to 2)}`,
  ].join("\n");

  const res = await callGeminiProxy(params.settings, params.settings.textModel, {
    contents: [{ role: "user", parts: [{ text: prompt }] }],
    generationConfig: {
      temperature: 0.85,
      responseMimeType: "application/json",
    },
  });

  const parsed = parseJsonObject<{
    title?: string;
    giverId?: VillagerId;
    description?: string;
    objectiveType?: QuestDef["objectiveType"];
    targetId?: string;
    targetCount?: number;
    rewardItemId?: string;
    rewardCount?: number;
  }>(extractTextFromGemini(res));

  const giverId = villagerIds.includes(parsed.giverId as VillagerId)
    ? (parsed.giverId as VillagerId)
    : "biscuit";
  const objType = parsed.objectiveType ?? "gather";
  const safeTargetId =
    objType === "photo" || objType === "decorate"
      ? "any"
      : parsed.targetId && (BASE_ITEMS[parsed.targetId] || parsed.targetId === "any")
        ? parsed.targetId
        : "seashell";
  const safeRewardId =
    parsed.rewardItemId && BASE_ITEMS[parsed.rewardItemId] ? parsed.rewardItemId : "honey_mochi";

  return {
    id: `q_ai_${Date.now()}`,
    title: parsed.title || "Island Favor",
    giverId,
    description: parsed.description || "Help a neighbor around Mochi Cove today!",
    objectiveType: objType,
    targetId: safeTargetId,
    targetCount: Math.min(3, Math.max(1, Number(parsed.targetCount ?? 2))),
    progress: 0,
    rewardItems: [{ itemId: safeRewardId, count: Math.min(2, Math.max(1, Number(parsed.rewardCount ?? 1))) }],
    rewardHearts: 1,
    completed: false,
    claimed: false,
    isAiGenerated: true,
  };
}

export async function paintIllustratedPostcard(params: {
  rawPngDataUrl: string;
  style: string;
  biome: BiomeId;
  timeOfDay: TimeOfDay;
  nearbyVillager?: VillagerId;
  settings: AiSettings;
}): Promise<{ illustratedDataUrl: string; caption: string }> {
  const base64 = params.rawPngDataUrl.replace(/^data:image\/\w+;base64,/, "");
  const neighborText = params.nearbyVillager
    ? ` with ${VILLAGERS[params.nearbyVillager].name} (${VILLAGERS[params.nearbyVillager].speciesLabel})`
    : "";

  const prompt = [
    `Transform this 3D cozy island snapshot of ${params.biome} at ${params.timeOfDay}${neighborText} into a charming ${params.style} picture-book postcard illustration.`,
    `Keep the exact composition, pastel palette, and cute rounded character silhouettes, elevating it with warm painterly textures and storybook atmosphere.`,
    `Also write a short 1-sentence postcard greeting caption as text.`,
  ].join(" ");

  const res = await callGeminiProxy(
    params.settings,
    params.settings.imageModel || "gemini-3.1-flash-image",
    {
      contents: [
        {
          role: "user",
          parts: [
            { text: prompt },
            {
              inlineData: {
                mimeType: "image/png",
                data: base64,
              },
            },
          ],
        },
      ],
      generationConfig: {
        responseModalities: ["TEXT", "IMAGE"],
      },
    },
    45000,
  );

  const parts = res.candidates?.[0]?.content?.parts ?? [];
  let imageBase64: string | null = null;
  let imageMime = "image/png";
  const captionParts: string[] = [];

  for (const part of parts) {
    if (part.text) captionParts.push(part.text.trim());
    const inline = part.inlineData ?? part.inline_data;
    if (inline?.data) {
      imageBase64 = inline.data;
      imageMime =
        ("mimeType" in inline ? inline.mimeType : undefined) ??
        ("mime_type" in inline ? inline.mime_type : undefined) ??
        "image/png";
    }
  }

  if (!imageBase64) {
    throw new Error("Image model did not return an illustrated image.");
  }

  return {
    illustratedDataUrl: `data:${imageMime};base64,${imageBase64}`,
    caption: captionParts.join(" ").slice(0, 140) || `Greetings from ${params.biome}!`,
  };
}

export async function writeGuestbookNoteWithGemini(params: {
  villager: VillagerDef;
  plotName: string;
  furnitureNames: string[];
  cozyScore: number;
  playerName: string;
  settings: AiSettings;
}): Promise<string> {
  const { villager, plotName, furnitureNames, cozyScore, playerName, settings } = params;
  const fallbackList = [
    `Dropped by ${plotName} and couldn't stop admiring the ${furnitureNames[0] || "cozy vibe"}! Cozy Score ${cozyScore} feels like pure magic, ${playerName}.`,
    `Five paws up for ${plotName}! The ${furnitureNames.slice(0, 2).join(" & ") || "decor"} made my whole afternoon brighter.`,
    `Left a warm thank-you doodle in the ${plotName} guestbook—can't wait to visit again!`,
  ];
  const fallback = fallbackList[(cozyScore + villager.name.length) % fallbackList.length];

  if (!settings.enabled || !settings.apiKey.trim()) {
    return fallback;
  }

  try {
    const res = await callGeminiProxy(settings, settings.textModel, {
      contents: [
        {
          role: "user",
          parts: [
            {
              text: `You are ${villager.name} (${villager.speciesLabel}) signing ${playerName}'s "${plotName}" cabin guestbook in Mochi Cove (Cozy Score: ${cozyScore}). Featured items: ${furnitureNames.join(", ") || "warm starter lantern"}. Write 1 cheerful short guestbook note (under 24 words). Return plain text only.`,
            },
          ],
        },
      ],
      generationConfig: { temperature: 0.85 },
    });
    const text = extractTextFromGemini(res).replace(/^["']|["']$/g, "");
    return text || fallback;
  } catch {
    return fallback;
  }
}
