import { Heart, MessageCircle, X } from "lucide-react";
import { BASE_ITEMS } from "../data/items";
import { VILLAGER_LIST, VILLAGERS } from "../data/villagers";
import { useGameStore } from "../store/useGameStore";

export function FriendsModal() {
  const activeModal = useGameStore((s) => s.activeModal);
  const villagersState = useGameStore((s) => s.villagers);
  const villageGossip = useGameStore((s) => s.villageGossip);
  const setActiveModal = useGameStore((s) => s.setActiveModal);
  const openVillagerDialogue = useGameStore((s) => s.openVillagerDialogue);

  if (activeModal !== "friends") return null;

  return (
    <div className="modal-backdrop" onClick={() => setActiveModal(null)}>
      <div className="modal-panel" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <h2 className="modal-title">
            <Heart size={20} color="var(--coral)" />
            <span>Island Neighbors &amp; Gossip</span>
          </h2>
          <button
            type="button"
            className="modal-close-btn"
            onClick={() => setActiveModal(null)}
            aria-label="Close friends"
          >
            <X size={18} />
          </button>
        </div>

        <div className="modal-body">
          <div className="cozy-grid">
            {VILLAGER_LIST.map((v) => {
              const st = villagersState[v.id];
              const favNames = v.lovedItems
                .slice(0, 2)
                .map((id) => BASE_ITEMS[id]?.name ?? id)
                .join(", ");
              return (
                <div key={v.id} className="item-tile">
                  <div className="item-tile-top">
                    <div className="item-name">
                      <span
                        style={{
                          display: "inline-block",
                          width: 10,
                          height: 10,
                          borderRadius: "50%",
                          background: v.accentColor,
                          marginRight: 6,
                        }}
                      />
                      {v.name}
                    </div>
                    <span className="count-badge">❤️ {st.hearts}/10</span>
                  </div>
                  <div style={{ fontSize: 12, fontWeight: 700, color: "var(--ink-soft)" }}>
                    {v.speciesLabel} · {v.title}
                  </div>
                  <div className="item-desc">{v.bio}</div>
                  <div className="item-desc">
                    <strong>Loves:</strong> {favNames}
                  </div>
                  <div className="item-desc">
                    <strong>Latest memory:</strong> {st.memories[st.memories.length - 1]}
                  </div>
                  <button
                    type="button"
                    className="toy-btn sm"
                    onClick={() => openVillagerDialogue(v.id)}
                  >
                    <MessageCircle size={13} />
                    <span>Talk</span>
                  </button>
                </div>
              );
            })}
          </div>

          <div>
            <div className="title-label">Village Gossip Board</div>
            <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
              {villageGossip.slice(0, 6).map((g) => (
                <div key={g.id} className="item-tile" style={{ padding: "10px 13px" }}>
                  <div style={{ fontSize: 13.5, lineHeight: 1.45 }}>
                    <strong>{VILLAGERS[g.speakerId]?.name}:</strong> &ldquo;{g.text}&rdquo;
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
