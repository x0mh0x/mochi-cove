import { useEffect, useState } from "react";
import {
  Backpack,
  Bell,
  Bug,
  Camera,
  CloudRain,
  Compass,
  Fish,
  Flower2,
  Hammer,
  Hand,
  Heart,
  Home,
  Moon,
  ScrollText,
  Settings,
  Sparkles,
  Sun,
  Sunset,
  Timer,
  Volume2,
  VolumeX,
} from "lucide-react";
import { BIOME_META, FISHING_SPOTS, WATER_LEVEL, getTerrainHeight } from "../world/terrain";
import {
  glideTriggerRef,
  netSwingRef,
  playerPosRef,
  playerStaminaRef,
  playerYawRef,
} from "../world/sharedRefs";
import { useGameStore } from "../store/useGameStore";
import { cozyAudio } from "../services/audio";
import type { ActiveTool, InteractableTarget, TimeOfDay, WeatherType } from "../types/game";

const TIME_LABEL: Record<TimeOfDay, string> = {
  morning: "Morning",
  sunset: "Sunset",
  starlight: "Starlight",
};

const WEATHER_LABEL: Record<WeatherType, string> = {
  sunny: "Sunny",
  sakura: "Sakura",
  rain: "Sunshower",
  meteor: "Meteors",
};

const TOOL_OPTIONS: Array<{ id: ActiveTool; keyNum: string; label: string }> = [
  { id: "hands", keyNum: "1", label: "Hands" },
  { id: "rod", keyNum: "2", label: "Rod" },
  { id: "net", keyNum: "3", label: "Net" },
];

export function Hud() {
  const started = useGameStore((s) => s.started);
  const hasMoved = useGameStore((s) => s.hasMoved);
  const currentBiome = useGameStore((s) => s.currentBiome);
  const timeOfDay = useGameStore((s) => s.timeOfDay);
  const weather = useGameStore((s) => s.weather);
  const activeTool = useGameStore((s) => s.activeTool);
  const fishing = useGameStore((s) => s.fishing);
  const story = useGameStore((s) => s.story);
  const glideChallenge = useGameStore((s) => s.glideChallenge);
  const muted = useGameStore((s) => s.muted);
  const activeModal = useGameStore((s) => s.activeModal);
  const decorMode = useGameStore((s) => s.decorMode);
  const photoMode = useGameStore((s) => s.photoMode);
  const nearestInteractable = useGameStore((s) => s.nearestInteractable);
  const quests = useGameStore((s) => s.quests);
  const aiSettings = useGameStore((s) => s.aiSettings);
  const toastQueue = useGameStore((s) => s.toastQueue);

  const cycleTimeOfDay = useGameStore((s) => s.cycleTimeOfDay);
  const cycleWeather = useGameStore((s) => s.cycleWeather);
  const setActiveTool = useGameStore((s) => s.setActiveTool);
  const startFishing = useGameStore((s) => s.startFishing);
  const awakenStoryBell = useGameStore((s) => s.awakenStoryBell);
  const pushToast = useGameStore((s) => s.pushToast);
  const toggleMuted = useGameStore((s) => s.toggleMuted);
  const setActiveModal = useGameStore((s) => s.setActiveModal);
  const openVillagerDialogue = useGameStore((s) => s.openVillagerDialogue);
  const openCraftModal = useGameStore((s) => s.openCraftModal);
  const enterDecorMode = useGameStore((s) => s.enterDecorMode);
  const enterPhotoMode = useGameStore((s) => s.enterPhotoMode);

  const [stamina, setStamina] = useState(100);

  useEffect(() => {
    if (!started) return;
    const id = window.setInterval(() => {
      setStamina(Math.round(playerStaminaRef.current));
    }, 100);
    return () => window.clearInterval(id);
  }, [started]);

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
    } else if (target.kind === "signpost") {
      cozyAudio.playDialogueBlip();
      setActiveModal("map");
    } else if (target.kind === "fishing_spot") {
      const spot = FISHING_SPOTS.find((f) => f.id === target.id);
      startFishing(spot?.name ?? "Sunbeam Pier");
    } else if (target.kind === "bell") {
      if (story.awakenedBells.includes(target.id)) {
        cozyAudio.playBellChime();
      } else {
        awakenStoryBell(target.id);
      }
    } else if (target.kind === "glide_start") {
      glideTriggerRef.shouldStart = true;
    }
  };

  const handleUseTool = () => {
    if (activeTool === "net") {
      netSwingRef.triggeredAt = Date.now();
      netSwingRef.activeUntil = Date.now() + 450;
      cozyAudio.playNetSwing();
    } else if (activeTool === "rod" && fishing.phase === "idle") {
      const nearSpot = FISHING_SPOTS.find(
        (sp) => Math.hypot(playerPosRef.current.x - sp.pos[0], playerPosRef.current.z - sp.pos[2]) < 5.5,
      );
      const frontX = playerPosRef.current.x + Math.sin(playerYawRef.current) * 2.4;
      const frontZ = playerPosRef.current.z + Math.cos(playerYawRef.current) * 2.4;
      const nearWater =
        getTerrainHeight(frontX, frontZ) < WATER_LEVEL + 0.15 ||
        getTerrainHeight(playerPosRef.current.x, playerPosRef.current.z) < WATER_LEVEL + 0.25;
      if (nearSpot || nearWater) {
        startFishing(nearSpot?.name ?? "Mochi Shoreline");
      } else {
        pushToast("Stand near a bubbly Fishing Spot or water's edge to cast!", "sky");
      }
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
              id="btn-cycle-weather"
              className="icon-pill-btn"
              onClick={cycleWeather}
              title="Cycle Island Weather"
            >
              {weather === "sunny" && <Sun size={16} color="#f5a623" />}
              {weather === "sakura" && <Flower2 size={16} color="#ec7aa3" />}
              {weather === "rain" && <CloudRain size={16} color="#4da9d6" />}
              {weather === "meteor" && <Sparkles size={16} color="#9c7cf0" />}
              <span>{WEATHER_LABEL[weather]}</span>
            </button>

            <button
              type="button"
              id="btn-hud-story"
              className={`icon-pill-btn ${activeModal === "story" ? "active" : ""}`}
              onClick={() => setActiveModal(activeModal === "story" ? null : "story")}
              title="Story & Harmony Bells"
            >
              <Bell size={15} color="#ee7868" />
              <span>Bells {story.awakenedBells.length}/5</span>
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
              id="btn-hud-map"
              className={`icon-pill-btn ${activeModal === "map" ? "active" : ""}`}
              onClick={() => setActiveModal(activeModal === "map" ? null : "map")}
              title="Island Map & Fast Travel (M)"
            >
              <Compass size={16} />
              <span>Map (M)</span>
            </button>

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

        {glideChallenge.active && (
          <div className="glide-hud-banner">
            <Timer size={16} />
            <strong>
              Moonrise Glide Trial: {glideChallenge.ringsCleared}/{glideChallenge.totalRings} Rings
            </strong>
            <span className="pill-badge">{glideChallenge.timeLeft.toFixed(1)}s</span>
            {glideChallenge.bestTime !== null && (
              <span style={{ fontSize: 12, opacity: 0.8 }}>Best: {glideChallenge.bestTime}s</span>
            )}
          </div>
        )}

        <div className="hud-bottom">
          {stamina < 99 && (
            <div className="stamina-meter" title="Sprint & Glide Stamina">
              <span>⚡ Stamina</span>
              <div className="stamina-track">
                <div className="stamina-fill" style={{ width: `${stamina}%` }} />
              </div>
            </div>
          )}

          {nearestInteractable && !activeModal && !decorMode && fishing.phase === "idle" && (
            <button
              type="button"
              className="interact-prompt"
              onClick={() => handleInteract(nearestInteractable)}
            >
              <span className="keycap">E</span>
              <span>{nearestInteractable.label}</span>
            </button>
          )}

          {!activeModal && !decorMode && fishing.phase === "idle" && (
            <div className="tool-bar">
              {TOOL_OPTIONS.map((t) => (
                <button
                  key={t.id}
                  type="button"
                  id={`btn-tool-${t.id}`}
                  className={`tool-chip ${activeTool === t.id ? "active" : ""}`}
                  onClick={() => setActiveTool(t.id)}
                >
                  <span className="keycap sm">{t.keyNum}</span>
                  {t.id === "hands" && <Hand size={15} />}
                  {t.id === "rod" && <Fish size={15} />}
                  {t.id === "net" && <Bug size={15} />}
                  <span>{t.label}</span>
                </button>
              ))}
              {activeTool !== "hands" && (
                <button
                  type="button"
                  id="btn-use-tool"
                  className="toy-btn sm sky"
                  onClick={handleUseTool}
                >
                  <span>{activeTool === "rod" ? "Cast Rod (F)" : "Swing Net (F)"}</span>
                </button>
              )}
            </div>
          )}

          {!hasMoved && !activeModal && !decorMode && (
            <div className="controls-hint">
              WASD walk · Shift sprint · Space jump/glide · 1/2/3 tools · F cast/net · M map · E
              interact
            </div>
          )}
        </div>
      </div>
    </>
  );
}
