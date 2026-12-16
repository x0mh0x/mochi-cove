import { useState } from "react";
import { CheckCircle2, ScrollText, Sparkles, X } from "lucide-react";
import { VILLAGERS } from "../data/villagers";
import { resolveItemDef, useGameStore } from "../store/useGameStore";
import { generateDynamicQuest } from "../services/gemini";
import { cozyAudio } from "../services/audio";

export function QuestJournalModal() {
  const activeModal = useGameStore((s) => s.activeModal);
  const quests = useGameStore((s) => s.quests);
  const customItems = useGameStore((s) => s.customItems);
  const playerAppearance = useGameStore((s) => s.playerAppearance);
  const villagers = useGameStore((s) => s.villagers);
  const villageGossip = useGameStore((s) => s.villageGossip);
  const aiSettings = useGameStore((s) => s.aiSettings);

  const setActiveModal = useGameStore((s) => s.setActiveModal);
  const claimQuestReward = useGameStore((s) => s.claimQuestReward);
  const addNewQuest = useGameStore((s) => s.addNewQuest);
  const generateOfflineQuest = useGameStore((s) => s.generateOfflineQuest);
  const pushToast = useGameStore((s) => s.pushToast);

  const [generating, setGenerating] = useState(false);

  if (activeModal !== "quests") return null;

  const activeQuests = quests.filter((q) => !q.claimed);
  const completedQuests = quests.filter((q) => q.claimed);
  const aiReady = aiSettings.enabled && Boolean(aiSettings.apiKey.trim());

  const handleAskIslandSpirit = async () => {
    if (generating) return;
    if (!aiReady) {
      generateOfflineQuest();
      cozyAudio.playPickup();
      return;
    }
    setGenerating(true);
    try {
      const quest = await generateDynamicQuest({
        playerName: playerAppearance.name || "Mochi",
        villagers,
        recentGossip: villageGossip.map((g) => g.text),
        settings: aiSettings,
      });
      addNewQuest(quest);
      cozyAudio.playHeartUp();
    } catch (err) {
      pushToast(
        err instanceof Error ? err.message : "Fell back to a local island quest",
        "sky",
      );
      generateOfflineQuest();
    } finally {
      setGenerating(false);
    }
  };

  return (
    <div className="modal-backdrop" onClick={() => setActiveModal(null)}>
      <div className="modal-panel" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <h2 className="modal-title">
            <ScrollText size={20} color="var(--butter-deep)" />
            <span>Island Quest Journal</span>
          </h2>
          <button
            type="button"
            className="modal-close-btn"
            onClick={() => setActiveModal(null)}
            aria-label="Close quests"
          >
            <X size={18} />
          </button>
        </div>

        <div className="modal-body">
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 10, flexWrap: "wrap" }}>
            <span className="item-desc">
              Complete neighbor favors to earn cozy furniture, snacks, and Friendship Hearts.
            </span>
            <button
              type="button"
              className="toy-btn butter sm"
              disabled={generating}
              onClick={() => void handleAskIslandSpirit()}
            >
              <Sparkles size={14} />
              <span>
                {generating
                  ? "Consulting Island Spirit..."
                  : aiReady
                    ? "Generate AI Quest"
                    : "New Island Favor"}
              </span>
            </button>
          </div>

          {activeQuests.map((q) => {
            const giver = VILLAGERS[q.giverId];
            return (
              <div key={q.id} className="item-tile">
                <div className="item-tile-top">
                  <div className="item-name">
                    {q.title}{" "}
                    <span style={{ fontSize: 12.5, color: "var(--ink-soft)", fontWeight: 600 }}>
                      · from {giver?.name ?? q.giverId}
                    </span>
                  </div>
                  <span className="count-badge">
                    {q.progress}/{q.targetCount}
                  </span>
                </div>
                <div className="item-desc">{q.description}</div>
                <div className="ingredient-row">
                  <span className="ing-chip">+{q.rewardHearts} ❤️</span>
                  {q.rewardItems.map((r) => {
                    const def = resolveItemDef(r.itemId, customItems);
                    return (
                      <span key={r.itemId} className="ing-chip">
                        {def?.emoji} {def?.name} ×{r.count}
                      </span>
                    );
                  })}
                </div>
                {q.completed && !q.claimed && (
                  <button
                    type="button"
                    className="toy-btn mint sm"
                    onClick={() => {
                      claimQuestReward(q.id);
                      cozyAudio.playHeartUp();
                    }}
                  >
                    <CheckCircle2 size={14} />
                    <span>Claim Reward</span>
                  </button>
                )}
              </div>
            );
          })}

          {completedQuests.length > 0 && (
            <div>
              <div className="title-label">Completed Memories ({completedQuests.length})</div>
              <div className="cozy-grid">
                {completedQuests.slice(0, 6).map((q) => (
                  <div key={q.id} className="item-tile" style={{ opacity: 0.78 }}>
                    <div className="item-name">✓ {q.title}</div>
                    <div className="item-desc">From {VILLAGERS[q.giverId]?.name}</div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
