import { useState } from "react";
import { Gift, Heart, MessageCircle, ScrollText, Send, Sparkles, X } from "lucide-react";
import { VILLAGERS } from "../data/villagers";
import { resolveItemDef, useGameStore } from "../store/useGameStore";
import { chatWithVillager, judgeGiftWithGemini } from "../services/gemini";
import { cozyAudio } from "../services/audio";
import type { ChatLine } from "../types/game";

export function DialogueModal() {
  const activeModal = useGameStore((s) => s.activeModal);
  const villagerId = useGameStore((s) => s.activeVillagerId);
  const villagersState = useGameStore((s) => s.villagers);
  const playerAppearance = useGameStore((s) => s.playerAppearance);
  const timeOfDay = useGameStore((s) => s.timeOfDay);
  const inventory = useGameStore((s) => s.inventory);
  const customItems = useGameStore((s) => s.customItems);
  const villageGossip = useGameStore((s) => s.villageGossip);
  const quests = useGameStore((s) => s.quests);
  const aiSettings = useGameStore((s) => s.aiSettings);

  const setActiveModal = useGameStore((s) => s.setActiveModal);
  const recordVillagerChat = useGameStore((s) => s.recordVillagerChat);
  const giveGift = useGameStore((s) => s.giveGift);
  const claimQuestReward = useGameStore((s) => s.claimQuestReward);

  const [tab, setTab] = useState<"chat" | "gift" | "quests">("chat");
  const [input, setInput] = useState("");
  const [busy, setBusy] = useState(false);

  if (activeModal !== "dialogue" || !villagerId) return null;

  const villager = VILLAGERS[villagerId];
  const vState = villagersState[villagerId];
  const aiActive = aiSettings.enabled && Boolean(aiSettings.apiKey.trim());

  const ownedGiftItems = Object.entries(inventory)
    .filter(([, count]) => count > 0)
    .map(([id, count]) => ({ item: resolveItemDef(id, customItems), count }))
    .filter((entry): entry is { item: NonNullable<typeof entry.item>; count: number } => Boolean(entry.item));

  const villagerQuests = quests.filter((q) => q.giverId === villagerId && !q.claimed);

  const sendChat = async (text: string) => {
    const clean = text.trim();
    if (!clean || busy) return;
    setBusy(true);
    setInput("");
    cozyAudio.playDialogueBlip();

    const playerLine: ChatLine = { role: "player", text: clean, timestamp: Date.now() };
    const result = await chatWithVillager({
      villager,
      villagerState: vState,
      playerName: playerAppearance.name || "Mochi",
      playerMessage: clean,
      timeOfDay,
      recentGossip: villageGossip.map((g) => g.text),
      settings: aiSettings,
    });

    const replyLine: ChatLine = {
      role: "villager",
      text: result.reply,
      mood: result.mood,
      timestamp: Date.now() + 1,
    };
    recordVillagerChat(
      villagerId,
      playerLine,
      replyLine,
      result.heartDelta,
      result.newMemory,
      result.gossipForVillage
        ? {
            speakerId: villagerId,
            aboutVillagerId: result.gossipForVillage.aboutVillagerId,
            text: result.gossipForVillage.text,
          }
        : undefined,
    );
    cozyAudio.playDialogueBlip();
    setBusy(false);
  };

  const handleSendGift = async (itemId: string) => {
    if (busy) return;
    const item = resolveItemDef(itemId, customItems);
    if (!item) return;
    setBusy(true);

    const judged = await judgeGiftWithGemini({
      villager,
      villagerState: vState,
      item,
      playerName: playerAppearance.name || "Mochi",
      settings: aiSettings,
    });

    const { heartLeveledUp } = giveGift(
      villagerId,
      itemId,
      judged.reaction,
      judged.heartPoints,
      judged.newMemory,
    );
    if (heartLeveledUp) cozyAudio.playHeartUp();
    else cozyAudio.playCraft();
    setTab("chat");
    setBusy(false);
  };

  const defaultGreeting =
    villager.offlineGreetings[timeOfDay][0] ?? "Hello there, island friend!";

  return (
    <div className="modal-backdrop" onClick={() => setActiveModal(null)}>
      <div className="modal-panel" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <div>
            <h2 className="modal-title">
              <span
                style={{
                  width: 14,
                  height: 14,
                  borderRadius: "50%",
                  backgroundColor: villager.accentColor,
                  display: "inline-block",
                }}
              />
              <span>{villager.name}</span>
              <span style={{ fontSize: 13.5, fontWeight: 500, color: "var(--ink-soft)" }}>
                · {villager.title}
              </span>
            </h2>
            <div className="heart-strip" style={{ marginTop: 4 }}>
              <span>❤️ {vState.hearts}/10 Hearts</span>
              <span style={{ fontSize: 12, color: "var(--ink-soft)", marginLeft: 8 }}>
                ({vState.xp}/100 XP to next heart)
              </span>
              {aiActive && (
                <span
                  style={{
                    marginLeft: 8,
                    fontSize: 12,
                    color: "var(--mint-deep)",
                    fontWeight: 700,
                    display: "inline-flex",
                    alignItems: "center",
                    gap: 3,
                  }}
                >
                  <Sparkles size={12} /> Gemini Memory Active
                </span>
              )}
            </div>
          </div>
          <button
            type="button"
            className="modal-close-btn"
            onClick={() => setActiveModal(null)}
            aria-label="Close dialogue"
          >
            <X size={18} />
          </button>
        </div>

        <div className="modal-body">
          <div className="tab-bar">
            <button
              type="button"
              className={`tab-btn ${tab === "chat" ? "active" : ""}`}
              onClick={() => setTab("chat")}
            >
              <MessageCircle size={14} style={{ marginRight: 5, verticalAlign: -2 }} />
              Chat
            </button>
            <button
              type="button"
              className={`tab-btn ${tab === "gift" ? "active" : ""}`}
              onClick={() => setTab("gift")}
            >
              <Gift size={14} style={{ marginRight: 5, verticalAlign: -2 }} />
              Give Gift ({ownedGiftItems.length})
            </button>
            <button
              type="button"
              className={`tab-btn ${tab === "quests" ? "active" : ""}`}
              onClick={() => setTab("quests")}
            >
              <ScrollText size={14} style={{ marginRight: 5, verticalAlign: -2 }} />
              Quests ({villagerQuests.length})
            </button>
          </div>

          {tab === "chat" && (
            <>
              <div className="dialogue-chat-box">
                {vState.chatHistory.length === 0 ? (
                  <div className="chat-bubble villager">{defaultGreeting}</div>
                ) : (
                  vState.chatHistory.map((line, idx) => (
                    <div key={idx} className={`chat-bubble ${line.role}`}>
                      {line.text}
                    </div>
                  ))
                )}
                {busy && <div className="chat-bubble villager">...thinking cozily...</div>}
              </div>

              <div className="quick-chips">
                {villager.offlineChatReplies.map((opt) => (
                  <button
                    key={opt.prompt}
                    type="button"
                    className="quick-chip"
                    disabled={busy}
                    onClick={() => void sendChat(opt.prompt)}
                  >
                    {opt.prompt}
                  </button>
                ))}
              </div>

              <form
                className="chat-input-row"
                onSubmit={(e) => {
                  e.preventDefault();
                  void sendChat(input);
                }}
              >
                <input
                  className="cozy-input"
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  placeholder={
                    aiActive
                      ? `Say anything to ${villager.name} (Gemini AI remembers!)...`
                      : `Send a note to ${villager.name} (or enable Gemini in Settings for free-form AI)...`
                  }
                  disabled={busy}
                />
                <button type="submit" className="toy-btn primary" disabled={busy || !input.trim()}>
                  <Send size={16} />
                </button>
              </form>

              <div>
                <div className="title-label">Shared Memories</div>
                <ul className="memory-list">
                  {vState.memories.slice(-3).map((m, i) => (
                    <li key={i}>{m}</li>
                  ))}
                </ul>
              </div>
            </>
          )}

          {tab === "gift" && (
            <>
              <p className="item-desc" style={{ margin: 0 }}>
                Pick any item from your bag to gift to {villager.name}. Loved items award massive
                Friendship XP!
              </p>
              {ownedGiftItems.length === 0 ? (
                <p className="item-desc">Your bag is empty—gather items around the cove first!</p>
              ) : (
                <div className="cozy-grid">
                  {ownedGiftItems.map(({ item, count }) => (
                    <div key={item.id} className="item-tile">
                      <div className="item-tile-top">
                        <span className="item-emoji">{item.emoji}</span>
                        <span className="count-badge">×{count}</span>
                      </div>
                      <div className="item-name">{item.name}</div>
                      <div className="item-desc">{item.description}</div>
                      <button
                        type="button"
                        className="toy-btn primary sm"
                        disabled={busy}
                        onClick={() => void handleSendGift(item.id)}
                      >
                        <Heart size={13} />
                        <span>Gift</span>
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </>
          )}

          {tab === "quests" && (
            <>
              {villagerQuests.length === 0 ? (
                <p className="item-desc">
                  No open tasks with {villager.name} right now. Check the Quest Journal to ask the
                  Island Spirit for new quests!
                </p>
              ) : (
                villagerQuests.map((q) => (
                  <div key={q.id} className="item-tile">
                    <div className="item-tile-top">
                      <span className="item-name">{q.title}</span>
                      <span className="count-badge">
                        {q.progress}/{q.targetCount}
                      </span>
                    </div>
                    <div className="item-desc">{q.description}</div>
                    {q.completed && !q.claimed && (
                      <button
                        type="button"
                        className="toy-btn butter sm"
                        onClick={() => {
                          claimQuestReward(q.id);
                          cozyAudio.playHeartUp();
                        }}
                      >
                        Claim Reward (+{q.rewardHearts} ❤️)
                      </button>
                    )}
                  </div>
                ))
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
}
