import {
  Backpack,
  Camera,
  Hammer,
  Heart,
  Home,
  Moon,
  ScrollText,
  Settings,
  Sparkles,
  Sun,
  Sunset,
  Volume2,
  VolumeX,
} from "lucide-react";
import { BIOME_META } from "../world/terrain";
import { useGameStore } from "../store/useGameStore";
import { cozyAudio } from "../services/audio";
import type { InteractableTarget, TimeOfDay } from "../types/game";

const TIME_LABEL: Record<TimeOfDay, string> = {
  morning: "Morning",
  sunset: "Sunset",
  starlight: "Starlight",
};

export function Hud() {
  const started = useGameStore((s) => s.started);
  const hasMoved = useGameStore((s) => s.hasMoved);
  const currentBiome = useGameStore((s) => s.currentBiome);
  const timeOfDay = useGameStore((s) => s.timeOfDay);
  const muted = useGameStore((s) => s.muted);
  const activeModal = useGameStore((s) => s.activeModal);
  const decorMode = useGameStore((s) => s.decorMode);
  const photoMode = useGameStore((s) => s.photoMode);
  const nearestInteractable = useGameStore((s) => s.nearestInteractable);
  const quests = useGameStore((s) => s.quests);
  const aiSettings = useGameStore((s) => s.aiSettings);
  const toastQueue = useGameStore((s) => s.toastQueue);

  const cycleTimeOfDay = useGameStore((s) => s.cycleTimeOfDay);
  const toggleMuted = useGameStore((s) => s.toggleMuted);
  const setActiveModal = useGameStore((s) => s.setActiveModal);
  const openVillagerDialogue = useGameStore((s) => s.openVillagerDialogue);
  const openCraftModal = useGameStore((s) => s.openCraftModal);
  const enterDecorMode = useGameStore((s) => s.enterDecorMode);
  const enterPhotoMode = useGameStore((s) => s.enterPhotoMode);

  if (!started) return null;

  const activeQuest = quests.find((q) => !q.claimed);
  const claimableCount = quests.filter((q) => q.completed && !q.claimed).length;
  const biome = BIOME_META[currentBiome];

  const handleCycleTime = () => {
    cycleTimeOfDay();
    const order: TimeOfDay[] = ["morning", "sunset", "starlight"];
    const next = order[(order.indexOf(timeOfDay) + 1) % order.length];
    cozyAudio.setTimeOfDay(next);
  };

  const handleToggleMute = () => {
    toggleMuted();
    cozyAudio.setMuted(!muted);
  };

  const handleInteract = (target: InteractableTarget) => {
    if (target.kind === "villager") openVillagerDialogue(target.id);
    else if (target.kind === "station") {
      if (target.id === "bakery") openCraftModal("bakery");
      else if (target.id === "workbench") openCraftModal("workbench");
      else setActiveModal("quests");
    } else if (target.kind === "cabin") {
      enterDecorMode(target.id);
    }
  };

  if (photoMode) {
    return null;
  }

  return (
    <>
      <div className="toast-stack" aria-live="polite">
        {toastQueue.map((t) => (
          <div key={t.id} className={`toast-pill ${t.tone}`}>
            {t.text}
          </div>
        ))}
      </div>

      <div className="hud-layer">
        <div className="hud-top">
          <div className="hud-cluster">
            <div className="biome-pill" title={biome.subtitle}>
              <span className="biome-dot" style={{ backgroundColor: biome.badgeColor }} />
              <span>{biome.name}</span>
            </div>

            <button
              type="button"
              id="btn-cycle-time"
              className="icon-pill-btn"
              onClick={handleCycleTime}
              title="Switch Island Time of Day"
            >
              {timeOfDay === "morning" && <Sun size={16} color="#e89b3c" />}
              {timeOfDay === "sunset" && <Sunset size={16} color="#ee7868" />}
              {timeOfDay === "starlight" && <Moon size={16} color="#7c6be6" />}
              <span>{TIME_LABEL[timeOfDay]}</span>
            </button>

            <button
              type="button"
              id="btn-ai-status"
              className={`ai-status-pill ${aiSettings.enabled && aiSettings.apiKey ? "live" : ""}`}
              onClick={() => setActiveModal("settings")}
            >
              <Sparkles size={14} />
              <span>
                {aiSettings.enabled && aiSettings.apiKey ? "Gemini Live" : "Offline Cozy Mode"}
              </span>
            </button>
          </div>

          <div className="hud-cluster">
            {activeQuest && (
              <button
                type="button"
                className="hud-quest-chip"
                onClick={() => setActiveModal("quests")}
              >
                <ScrollText size={15} />
                <span>
                  {activeQuest.title} ({activeQuest.progress}/{activeQuest.targetCount})
                </span>
                {claimableCount > 0 && (
                  <span className="world-quest-dot" title="Reward ready!">
                    {claimableCount}
                  </span>
                )}
              </button>
            )}

            <button
              type="button"
              id="btn-hud-bag"
              className={`icon-pill-btn ${activeModal === "inventory" ? "active" : ""}`}
              onClick={() => setActiveModal(activeModal === "inventory" ? null : "inventory")}
            >
              <Backpack size={16} />
              <span>Bag</span>
            </button>

            <button
              type="button"
              id="btn-hud-craft"
              className={`icon-pill-btn ${activeModal === "craft" ? "active" : ""}`}
              onClick={() => openCraftModal("all")}
            >
              <Hammer size={16} />
              <span>Craft</span>
            </button>

            <button
              type="button"
              id="btn-hud-friends"
              className={`icon-pill-btn ${activeModal === "friends" ? "active" : ""}`}
              onClick={() => setActiveModal(activeModal === "friends" ? null : "friends")}
            >
              <Heart size={16} />
              <span>Friends</span>
            </button>

            <button
              type="button"
              id="btn-hud-quests"
              className={`icon-pill-btn ${activeModal === "quests" ? "active" : ""}`}
              onClick={() => setActiveModal(activeModal === "quests" ? null : "quests")}
            >
              <ScrollText size={16} />
              <span>Quests</span>
            </button>

            <button
              type="button"
              id="btn-hud-decor"
              className={`icon-pill-btn ${decorMode ? "active" : ""}`}
              onClick={() => enterDecorMode("meadow_cabin")}
            >
              <Home size={16} />
              <span>Cabins</span>
            </button>

            <button
              type="button"
              id="btn-hud-photo"
              className="icon-pill-btn"
              onClick={enterPhotoMode}
            >
              <Camera size={16} />
              <span>Photo</span>
            </button>

            <button
              type="button"
              id="btn-hud-settings"
              className={`icon-pill-btn ${activeModal === "settings" ? "active" : ""}`}
              onClick={() => setActiveModal(activeModal === "settings" ? null : "settings")}
              title="BYOK Gemini & Colab Asset Studio"
            >
              <Settings size={16} />
            </button>

            <button
              type="button"
              id="btn-hud-mute"
              className="icon-pill-btn"
              onClick={handleToggleMute}
              title={muted ? "Unmute Cozy Audio" : "Mute Audio"}
            >
              {muted ? <VolumeX size={16} /> : <Volume2 size={16} />}
            </button>
          </div>
        </div>

        <div className="hud-bottom">
          {nearestInteractable && !activeModal && !decorMode && (
            <button
              type="button"
              className="interact-prompt"
              onClick={() => handleInteract(nearestInteractable)}
            >
              <span className="keycap">E</span>
              <span>{nearestInteractable.label}</span>
            </button>
          )}

          {!hasMoved && !activeModal && !decorMode && (
            <div className="controls-hint">
              WASD / Arrows to walk · Shift to sprint · Space to jump &amp; hold mid-air to Glide ·
              Drag to orbit · E or click to interact
            </div>
          )}
        </div>
      </div>
    </>
  );
}
