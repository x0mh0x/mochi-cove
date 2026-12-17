import { BookHeart, Check, Home, RotateCw } from "lucide-react";
import { BASE_ITEMS } from "../data/items";
import { CABIN_PLOTS } from "../world/terrain";
import { useGameStore } from "../store/useGameStore";

export function CabinDecorBar() {
  const decorMode = useGameStore((s) => s.decorMode);
  const decorPlotId = useGameStore((s) => s.decorPlotId);
  const selectedFurnitureId = useGameStore((s) => s.selectedFurnitureId);
  const inventory = useGameStore((s) => s.inventory);
  const placedFurniture = useGameStore((s) => s.placedFurniture);
  const guestbookCount = useGameStore((s) => s.guestbook.length);

  const enterDecorMode = useGameStore((s) => s.enterDecorMode);
  const exitDecorMode = useGameStore((s) => s.exitDecorMode);
  const setSelectedFurnitureId = useGameStore((s) => s.setSelectedFurnitureId);
  const rotateDecor = useGameStore((s) => s.rotateDecor);
  const openCraftModal = useGameStore((s) => s.openCraftModal);
  const setActiveModal = useGameStore((s) => s.setActiveModal);

  if (!decorMode) return null;

  const plot = CABIN_PLOTS.find((p) => p.id === decorPlotId) ?? CABIN_PLOTS[0];
  const plotFurniture = placedFurniture.filter((f) => f.plotId === plot.id);
  const cozyScore = plotFurniture.reduce(
    (sum, f) => sum + (BASE_ITEMS[f.itemId]?.cozyPoints ?? 15),
    0,
  );

  const ownedFurniture = Object.values(BASE_ITEMS).filter(
    (item) => item.category === "furniture" && (inventory[item.id] ?? 0) > 0,
  );

  return (
    <div className="decor-bar">
      <div className="decor-bar-top">
        <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
          <Home size={18} color="var(--coral)" />
          <strong style={{ fontFamily: "var(--font-display)", fontSize: 16 }}>
            {plot.name}
          </strong>
          <span className="count-badge">Cozy Score: {cozyScore}</span>
          <button
            type="button"
            id="btn-decor-guestbook"
            className="toy-btn sm sky"
            onClick={() => setActiveModal("guestbook")}
          >
            <BookHeart size={14} />
            <span>Guestbook ({guestbookCount})</span>
          </button>
          {CABIN_PLOTS.map((p) => (
            <button
              key={p.id}
              type="button"
              className={`tab-btn ${p.id === plot.id ? "active" : ""}`}
              onClick={() => enterDecorMode(p.id)}
            >
              {p.name}
            </button>
          ))}
        </div>

        <div style={{ display: "flex", gap: 8 }}>
          <button type="button" className="toy-btn sm" onClick={rotateDecor} title="Rotate (R)">
            <RotateCw size={14} />
            <span>Rotate (R)</span>
          </button>
          <button type="button" className="toy-btn mint sm" onClick={exitDecorMode}>
            <Check size={14} />
            <span>Done</span>
          </button>
        </div>
      </div>

      {ownedFurniture.length === 0 ? (
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 10 }}>
          <span className="item-desc">
            No furniture in your bag yet — craft lanterns, rugs, or chairs at Koji&apos;s Bench!
            (Click placed items on the deck to pick them back up.)
          </span>
          <button
            type="button"
            className="toy-btn primary sm"
            onClick={() => openCraftModal("workbench")}
          >
            Craft Furniture
          </button>
        </div>
      ) : (
        <>
          <div className="decor-items-row">
            {ownedFurniture.map((item) => {
              const selected = selectedFurnitureId === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  className={`toy-btn sm ${selected ? "butter" : ""}`}
                  onClick={() => setSelectedFurnitureId(item.id)}
                >
                  <span>{item.emoji}</span>
                  <span>{item.name}</span>
                  <span className="count-badge">×{inventory[item.id] ?? 0}</span>
                </button>
              );
            })}
          </div>
          <div className="item-desc">
            Click the glowing <strong>{plot.name}</strong> deck in 3D to place furniture · Click any
            placed item to return it to your bag.
          </div>
        </>
      )}
    </div>
  );
}
