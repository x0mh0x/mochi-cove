import { useState } from "react";
import { BookHeart, Sparkles, X } from "lucide-react";
import { BASE_ITEMS } from "../data/items";
import { VILLAGERS, VILLAGER_LIST } from "../data/villagers";
import { CABIN_PLOTS } from "../world/terrain";
import { writeGuestbookNoteWithGemini } from "../services/gemini";
import { cozyAudio } from "../services/audio";
import { useGameStore } from "../store/useGameStore";
import type { VillagerId } from "../types/game";

const MILESTONES = [20, 35, 60, 100];

export function GuestbookModal() {
  const activeModal = useGameStore((s) => s.activeModal);
  const setActiveModal = useGameStore((s) => s.setActiveModal);
  const placedFurniture = useGameStore((s) => s.placedFurniture);
  const guestbook = useGameStore((s) => s.guestbook);
  const playerAppearance = useGameStore((s) => s.playerAppearance);
  const aiSettings = useGameStore((s) => s.aiSettings);
  const addGuestbookEntry = useGameStore((s) => s.addGuestbookEntry);
  const pushToast = useGameStore((s) => s.pushToast);

  const [selectedPlotId, setSelectedPlotId] = useState<"meadow_cabin" | "breeze_cabin">(
    "meadow_cabin",
  );
  const [selectedVillagerId, setSelectedVillagerId] = useState<VillagerId>("biscuit");
  const [inviting, setInviting] = useState(false);

  if (activeModal !== "guestbook") return null;

  const scoreForPlot = (plotId: "meadow_cabin" | "breeze_cabin") => {
    const items = placedFurniture.filter((f) => f.plotId === plotId);
    const score = items.reduce((sum, f) => sum + (BASE_ITEMS[f.itemId]?.cozyPoints ?? 15), 0);
    return { items, score };
  };

  const handleInviteNeighbor = async () => {
    if (inviting) return;
    setInviting(true);
    try {
      const villager = VILLAGERS[selectedVillagerId];
      const plot = CABIN_PLOTS.find((p) => p.id === selectedPlotId) ?? CABIN_PLOTS[0];
      const { items, score } = scoreForPlot(plot.id);
      const furnitureNames = Array.from(
        new Set(items.map((f) => BASE_ITEMS[f.itemId]?.name ?? f.itemId)),
      );
      const note = await writeGuestbookNoteWithGemini({
        villager,
        plotName: plot.name,
        furnitureNames,
        cozyScore: score,
        playerName: playerAppearance.name || "Mochi",
        settings: aiSettings,
      });
      addGuestbookEntry({
        authorId: villager.id,
        plotId: plot.id,
        milestoneScore: score,
        note,
      });
      cozyAudio.playHeartUp();
      pushToast(`${villager.name} left a warm note in ${plot.name}!`, "butter");
    } finally {
      setInviting(false);
    }
  };

  return (
    <div className="modal-backdrop" onClick={() => setActiveModal(null)}>
      <div className="modal-panel" style={{ width: "min(800px, 100%)" }} onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <h2 className="modal-title">
            <BookHeart size={22} color="var(--coral)" />
            <span>Cabin Guestbook &amp; Cozy Milestones</span>
          </h2>
          <button
            type="button"
            className="modal-close-btn"
            onClick={() => setActiveModal(null)}
            aria-label="Close Guestbook"
          >
            <X size={18} />
          </button>
        </div>

        <div className="modal-body">
          <div className="guestbook-cabins-grid">
            {CABIN_PLOTS.map((plot) => {
              const { items, score } = scoreForPlot(plot.id);
              const isSelected = selectedPlotId === plot.id;
              return (
                <div
                  key={plot.id}
                  className={`guestbook-cabin-card ${isSelected ? "selected" : ""}`}
                  onClick={() => setSelectedPlotId(plot.id)}
                >
                  <div className="cabin-card-top">
                    <strong style={{ color: plot.accentColor }}>{plot.name}</strong>
                    <span className="pill-badge">Cozy Score: {score}</span>
                  </div>
                  <div style={{ fontSize: 12, opacity: 0.78, marginBottom: 8 }}>
                    {items.length} placed piece{items.length === 1 ? "" : "s"}
                  </div>
                  <div className="milestone-row">
                    {MILESTONES.map((m) => (
                      <span key={m} className={`milestone-chip ${score >= m ? "done" : ""}`}>
                        {score >= m ? "✓ " : ""}
                        {m} pts
                      </span>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>

          <div className="guestbook-invite-bar">
            <label style={{ fontSize: 13, fontWeight: 700 }}>
              Invite Neighbor to sign{" "}
              {selectedPlotId === "meadow_cabin" ? "Meadow Cabin" : "Breeze Cabin"}:
            </label>
            <select
              className="cozy-input"
              style={{ width: "auto", minWidth: 150 }}
              value={selectedVillagerId}
              onChange={(e) => setSelectedVillagerId(e.target.value as VillagerId)}
            >
              {VILLAGER_LIST.map((v) => (
                <option key={v.id} value={v.id}>
                  {v.name} ({v.speciesLabel})
                </option>
              ))}
            </select>
            <button
              type="button"
              className="toy-btn primary sm"
              disabled={inviting}
              onClick={handleInviteNeighbor}
            >
              <Sparkles size={15} />
              <span>{inviting ? "Writing Note..." : "Invite Neighbor to Sign"}</span>
            </button>
          </div>

          <h3 className="section-label">Visitor Signatures ({guestbook.length})</h3>
          {guestbook.length === 0 ? (
            <div className="empty-state-box">
              Place cozy furniture on a cabin deck (Cozy Score 20 / 35 / 60 / 100) or invite a
              neighbor above to sign your guestbook!
            </div>
          ) : (
            <div className="guestbook-list">
              {guestbook.map((entry) => {
                const author = VILLAGERS[entry.authorId];
                const plotLabel =
                  entry.plotId === "meadow_cabin" ? "Meadow Cabin" : "Breeze Cabin";
                return (
                  <div key={entry.id} className="guestbook-entry-card">
                    <div className="guestbook-entry-head">
                      <span
                        className="villager-dot"
                        style={{ backgroundColor: author?.accentColor ?? "#ee7868" }}
                      >
                        {author?.name[0] ?? "?"}
                      </span>
                      <strong>{author?.name ?? entry.authorId}</strong>
                      <span className="pill-badge">{plotLabel}</span>
                      <span style={{ marginLeft: "auto", fontSize: 12, opacity: 0.72 }}>
                        Cozy Score {entry.milestoneScore}
                      </span>
                    </div>
                    <p className="guestbook-entry-note">"{entry.note}"</p>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
