import { useState } from "react";
import { ChefHat, Hammer, Sparkles, X } from "lucide-react";
import { RECIPES } from "../data/items";
import { resolveItemDef, useGameStore } from "../store/useGameStore";
import { inventExperimentalRecipe } from "../services/gemini";
import { cozyAudio } from "../services/audio";

export function CraftCookModal() {
  const activeModal = useGameStore((s) => s.activeModal);
  const stationFilter = useGameStore((s) => s.craftStationFilter);
  const inventory = useGameStore((s) => s.inventory);
  const customItems = useGameStore((s) => s.customItems);
  const aiSettings = useGameStore((s) => s.aiSettings);

  const setActiveModal = useGameStore((s) => s.setActiveModal);
  const openCraftModal = useGameStore((s) => s.openCraftModal);
  const craftRecipe = useGameStore((s) => s.craftRecipe);
  const addCustomCraft = useGameStore((s) => s.addCustomCraft);
  const pushToast = useGameStore((s) => s.pushToast);

  const [tab, setTab] = useState<"recipes" | "experimental">("recipes");
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [inventing, setInventing] = useState(false);

  if (activeModal !== "craft") return null;

  const filteredRecipes = RECIPES.filter(
    (r) => stationFilter === "all" || r.station === stationFilter,
  );

  const ownedIngredients = Object.entries(inventory)
    .filter(([, cnt]) => cnt > 0)
    .map(([id, cnt]) => ({ item: resolveItemDef(id, customItems), count: cnt }))
    .filter(
      (entry): entry is { item: NonNullable<typeof entry.item>; count: number } =>
        Boolean(entry.item) && entry.item!.category !== "furniture",
    );

  const toggleIngredient = (id: string) => {
    setSelectedIds((prev) => {
      if (prev.includes(id)) return prev.filter((x) => x !== id);
      if (prev.length >= 3) return prev;
      return [...prev, id];
    });
  };

  const handleExperimentalCook = async () => {
    if (selectedIds.length < 2 || inventing) return;
    if (!aiSettings.enabled || !aiSettings.apiKey.trim()) {
      pushToast("Enable BYOK Gemini AI in Settings to invent experimental dishes!", "coral");
      return;
    }
    setInventing(true);
    try {
      const items = selectedIds
        .map((id) => resolveItemDef(id, customItems))
        .filter((x): x is NonNullable<typeof x> => Boolean(x));
      const invented = await inventExperimentalRecipe(items, aiSettings);
      addCustomCraft(
        selectedIds.map((itemId) => ({ itemId, count: 1 })),
        invented,
      );
      cozyAudio.playCraft();
      setSelectedIds([]);
    } catch (err) {
      pushToast(err instanceof Error ? err.message : "Experimental cook failed", "coral");
    } finally {
      setInventing(false);
    }
  };

  return (
    <div className="modal-backdrop" onClick={() => setActiveModal(null)}>
      <div className="modal-panel" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <h2 className="modal-title">
            <Hammer size={20} color="var(--coral)" />
            <span>Mochi Bakery &amp; Craft Bench</span>
          </h2>
          <button
            type="button"
            className="modal-close-btn"
            onClick={() => setActiveModal(null)}
            aria-label="Close crafting"
          >
            <X size={18} />
          </button>
        </div>

        <div className="modal-body">
          <div className="tab-bar">
            <button
              type="button"
              className={`tab-btn ${tab === "recipes" && stationFilter === "all" ? "active" : ""}`}
              onClick={() => {
                setTab("recipes");
                openCraftModal("all");
              }}
            >
              All Recipes
            </button>
            <button
              type="button"
              className={`tab-btn ${tab === "recipes" && stationFilter === "bakery" ? "active" : ""}`}
              onClick={() => {
                setTab("recipes");
                openCraftModal("bakery");
              }}
            >
              <ChefHat size={14} style={{ marginRight: 4, verticalAlign: -2 }} />
              Bakery Oven
            </button>
            <button
              type="button"
              className={`tab-btn ${tab === "recipes" && stationFilter === "workbench" ? "active" : ""}`}
              onClick={() => {
                setTab("recipes");
                openCraftModal("workbench");
              }}
            >
              <Hammer size={14} style={{ marginRight: 4, verticalAlign: -2 }} />
              Craft Bench
            </button>
            <button
              type="button"
              className={`tab-btn ${tab === "experimental" ? "active" : ""}`}
              onClick={() => setTab("experimental")}
            >
              <Sparkles size={14} style={{ marginRight: 4, verticalAlign: -2 }} />
              Experimental Pot (AI)
            </button>
          </div>

          {tab === "recipes" ? (
            <div className="cozy-grid">
              {filteredRecipes.map((recipe) => {
                const out = resolveItemDef(recipe.resultItemId, customItems);
                if (!out) return null;
                const canCraft = recipe.ingredients.every(
                  (ing) => (inventory[ing.itemId] ?? 0) >= ing.count,
                );
                return (
                  <div key={recipe.id} className="item-tile">
                    <div className="item-tile-top">
                      <span className="item-emoji">{out.emoji}</span>
                      <span className="count-badge">Owned: {inventory[out.id] ?? 0}</span>
                    </div>
                    <div className="item-name">{out.name}</div>
                    <div className="item-desc">{out.description}</div>
                    <div className="ingredient-row">
                      {recipe.ingredients.map((ing) => {
                        const ingDef = resolveItemDef(ing.itemId, customItems);
                        const have = inventory[ing.itemId] ?? 0;
                        const missing = have < ing.count;
                        return (
                          <span key={ing.itemId} className={`ing-chip ${missing ? "missing" : ""}`}>
                            {ingDef?.emoji} {have}/{ing.count}
                          </span>
                        );
                      })}
                    </div>
                    <button
                      type="button"
                      className="toy-btn primary sm"
                      disabled={!canCraft}
                      onClick={() => {
                        const res = craftRecipe(recipe.id);
                        if (res.ok) cozyAudio.playCraft();
                      }}
                    >
                      {recipe.station === "bakery" ? "Bake" : "Craft"}
                    </button>
                  </div>
                );
              })}
            </div>
          ) : (
            <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
              <p className="item-desc" style={{ margin: 0, fontSize: 14 }}>
                Toss any <strong>2 or 3 ingredients</strong> into Biscuit&apos;s Experimental Pot
                and Gemini AI will invent a brand-new named treat or keepsake you can gift to
                villagers!
              </p>

              <div className="cozy-grid">
                {ownedIngredients.map(({ item, count }) => {
                  const isSel = selectedIds.includes(item.id);
                  return (
                    <button
                      key={item.id}
                      type="button"
                      className="item-tile"
                      style={{
                        textAlign: "left",
                        cursor: "pointer",
                        borderColor: isSel ? "var(--coral)" : undefined,
                        background: isSel ? "#fff0e6" : undefined,
                      }}
                      onClick={() => toggleIngredient(item.id)}
                    >
                      <div className="item-tile-top">
                        <span className="item-emoji">{item.emoji}</span>
                        <span className="count-badge">×{count}</span>
                      </div>
                      <div className="item-name">{item.name}</div>
                    </button>
                  );
                })}
              </div>

              <button
                type="button"
                className="toy-btn butter"
                disabled={selectedIds.length < 2 || inventing}
                onClick={() => void handleExperimentalCook()}
              >
                <Sparkles size={16} />
                <span>
                  {inventing
                    ? "Whisking up a custom island creation..."
                    : `Invent Custom Dish (${selectedIds.length}/3 selected)`}
                </span>
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
