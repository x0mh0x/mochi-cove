import { useState } from "react";
import { Backpack, X } from "lucide-react";
import { resolveItemDef, useGameStore } from "../store/useGameStore";
import type { ItemCategory } from "../types/game";

export function InventoryModal() {
  const activeModal = useGameStore((s) => s.activeModal);
  const inventory = useGameStore((s) => s.inventory);
  const customItems = useGameStore((s) => s.customItems);
  const setActiveModal = useGameStore((s) => s.setActiveModal);

  const [filter, setFilter] = useState<"all" | ItemCategory>("all");

  if (activeModal !== "inventory") return null;

  const owned = Object.entries(inventory)
    .filter(([, count]) => count > 0)
    .map(([id, count]) => ({ item: resolveItemDef(id, customItems), count }))
    .filter(
      (entry): entry is { item: NonNullable<typeof entry.item>; count: number } =>
        Boolean(entry.item) && (filter === "all" || entry.item!.category === filter),
    );

  return (
    <div className="modal-backdrop" onClick={() => setActiveModal(null)}>
      <div className="modal-panel" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <h2 className="modal-title">
            <Backpack size={20} color="var(--mint)" />
            <span>Explorer Satchel</span>
          </h2>
          <button
            type="button"
            className="modal-close-btn"
            onClick={() => setActiveModal(null)}
            aria-label="Close bag"
          >
            <X size={18} />
          </button>
        </div>

        <div className="modal-body">
          <div className="tab-bar">
            {(
              [
                ["all", "Everything"],
                ["resource", "Foraged"],
                ["critter", "Critters"],
                ["fish", "Fish"],
                ["treat", "Treats"],
                ["furniture", "Furniture"],
              ] as const
            ).map(([k, label]) => (
              <button
                key={k}
                type="button"
                className={`tab-btn ${filter === k ? "active" : ""}`}
                onClick={() => setFilter(k)}
              >
                {label}
              </button>
            ))}
          </div>

          {owned.length === 0 ? (
            <p className="item-desc">Nothing in this pocket yet — explore the beach, woods, or peak!</p>
          ) : (
            <div className="cozy-grid">
              {owned.map(({ item, count }) => (
                <div key={item.id} className="item-tile">
                  <div className="item-tile-top">
                    <span className="item-emoji">{item.emoji}</span>
                    <span className="count-badge">×{count}</span>
                  </div>
                  <div className="item-name">{item.name}</div>
                  <div className="item-desc">{item.description}</div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
