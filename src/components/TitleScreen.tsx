import { Sparkles, Play } from "lucide-react";
import { useGameStore } from "../store/useGameStore";
import { cozyAudio } from "../services/audio";
import type { Species } from "../types/game";

const SPECIES_OPTIONS: Array<{ id: Species; label: string; emoji: string }> = [
  { id: "cinnapup", label: "Cloud Pup", emoji: "☁️" },
  { id: "bunny", label: "Bunny", emoji: "🐰" },
  { id: "cat", label: "Cat", emoji: "🐱" },
  { id: "bear", label: "Bear", emoji: "🐻" },
  { id: "frog", label: "Frog", emoji: "🐸" },
];

const FUR_SWATCHES = ["#ffffff", "#fff4eb", "#f8d8c4", "#ffe4a8", "#d7f0d9", "#d8ecff", "#f6d6e6"];
const SCARF_SWATCHES = ["#7cc9f7", "#ee7868", "#5bb88a", "#f6c95e", "#9c7cf0", "#e87da0"];

export function TitleScreen() {
  const started = useGameStore((s) => s.started);
  const appearance = useGameStore((s) => s.playerAppearance);
  const muted = useGameStore((s) => s.muted);
  const timeOfDay = useGameStore((s) => s.timeOfDay);
  const setPlayerAppearance = useGameStore((s) => s.setPlayerAppearance);
  const startGame = useGameStore((s) => s.startGame);
  const setActiveModal = useGameStore((s) => s.setActiveModal);

  if (started) return null;

  const handlePlay = () => {
    cozyAudio.unlockAndStartAmbient(muted, timeOfDay);
    startGame();
  };

  return (
    <div className="title-overlay">
      <div className="title-card">
        <h1 className="title-heading">Mochi Cove</h1>
        <p className="title-subtitle">
          A cozy 3D pastel archipelago. Gather shells &amp; berries, bake island treats, furnish
          cabins, and befriend living neighbors.
        </p>

        <div className="title-field">
          <label className="title-label" htmlFor="explorer-name-input">
            Your Islander Name
          </label>
          <input
            id="explorer-name-input"
            className="cozy-input"
            maxLength={18}
            value={appearance.name}
            onChange={(e) => setPlayerAppearance({ name: e.target.value })}
            placeholder="Mochi"
          />
        </div>

        <div className="title-field">
          <span className="title-label">Choose Your Critter</span>
          <div className="species-row">
            {SPECIES_OPTIONS.map((sp) => (
              <button
                key={sp.id}
                type="button"
                className={`species-chip ${appearance.species === sp.id ? "selected" : ""}`}
                onClick={() => setPlayerAppearance({ species: sp.id })}
              >
                <span style={{ fontSize: 22 }}>{sp.emoji}</span>
                <span>{sp.label}</span>
              </button>
            ))}
          </div>
        </div>

        <div className="title-field">
          <span className="title-label">Coat Color</span>
          <div className="swatch-row">
            {FUR_SWATCHES.map((hex) => (
              <button
                key={hex}
                type="button"
                aria-label={`Fur color ${hex}`}
                className={`swatch-btn ${appearance.furColor === hex ? "selected" : ""}`}
                style={{ backgroundColor: hex }}
                onClick={() => setPlayerAppearance({ furColor: hex })}
              />
            ))}
          </div>
        </div>

        <div className="title-field">
          <span className="title-label">Adventurer Scarf</span>
          <div className="swatch-row">
            {SCARF_SWATCHES.map((hex) => (
              <button
                key={hex}
                type="button"
                aria-label={`Scarf color ${hex}`}
                className={`swatch-btn ${appearance.scarfColor === hex ? "selected" : ""}`}
                style={{ backgroundColor: hex }}
                onClick={() => setPlayerAppearance({ scarfColor: hex })}
              />
            ))}
          </div>
        </div>

        <div className="title-actions">
          <button
            type="button"
            id="btn-start-adventure"
            className="toy-btn primary"
            onClick={handlePlay}
          >
            <Play size={18} fill="currentColor" />
            <span>Step Onto the Island</span>
          </button>
          <button
            type="button"
            className="toy-btn"
            title="Configure Gemini AI Key & Colab 3D Assets"
            onClick={() => {
              cozyAudio.unlockAndStartAmbient(muted, timeOfDay);
              startGame();
              setActiveModal("settings");
            }}
          >
            <Sparkles size={17} />
          </button>
        </div>

        <p className="title-meta-note">
          Plays 100% offline in your browser. Optionally add your own Gemini API key (BYOK) or drop
          in Google Colab 3D <code>.glb</code> models anytime via <strong>AI &amp; Assets</strong>.
        </p>
      </div>
    </div>
  );
}
