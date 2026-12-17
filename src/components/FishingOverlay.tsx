import { useEffect, useState } from "react";
import { Fish, Sparkles, X } from "lucide-react";
import { BASE_ITEMS } from "../data/items";
import { FISHING_SPOTS } from "../world/terrain";
import { useGameStore } from "../store/useGameStore";
import { cozyAudio } from "../services/audio";

const DEFAULT_FISH_POOL = [
  "sunbeam_koi",
  "lagoon_tang",
  "mochi_puffer",
  "sakura_betta",
  "starlight_ray",
];

export function FishingOverlay() {
  const started = useGameStore((s) => s.started);
  const activeModal = useGameStore((s) => s.activeModal);
  const fishing = useGameStore((s) => s.fishing);
  const timeOfDay = useGameStore((s) => s.timeOfDay);
  const setFishingPhase = useGameStore((s) => s.setFishingPhase);
  const completeFishCatch = useGameStore((s) => s.completeFishCatch);
  const startFishing = useGameStore((s) => s.startFishing);
  const cancelFishing = useGameStore((s) => s.cancelFishing);

  const [biteProgress, setBiteProgress] = useState(100);

  // Drive casting -> waiting -> biting -> missed transitions
  useEffect(() => {
    if (!started || activeModal !== null) return;

    if (fishing.phase === "casting") {
      const timer = window.setTimeout(() => {
        setFishingPhase({ phase: "waiting" });
      }, 650);
      return () => window.clearTimeout(timer);
    }

    if (fishing.phase === "waiting") {
      const waitMs = 1700 + Math.random() * 1500;
      const timer = window.setTimeout(() => {
        const spot = FISHING_SPOTS.find((s) => s.name === fishing.spotName);
        const pool = spot?.fishPool ?? DEFAULT_FISH_POOL;
        let pickedId = pool[Math.floor(Math.random() * pool.length)];
        if (timeOfDay === "starlight" && Math.random() < 0.42) {
          pickedId = "starlight_ray";
        }
        cozyAudio.playBite();
        setBiteProgress(100);
        setFishingPhase({
          phase: "biting",
          fishId: pickedId,
          biteStartedAt: Date.now(),
          biteWindowMs: 2200,
        });
      }, waitMs);
      return () => window.clearTimeout(timer);
    }

    if (fishing.phase === "biting") {
      const startedAt = fishing.biteStartedAt ?? Date.now();
      const windowMs = fishing.biteWindowMs ?? 2200;
      const interval = window.setInterval(() => {
        const elapsed = Date.now() - startedAt;
        const leftPct = Math.max(0, 100 - (elapsed / windowMs) * 100);
        setBiteProgress(leftPct);
        if (elapsed >= windowMs) {
          window.clearInterval(interval);
          setFishingPhase({ phase: "missed" });
        }
      }, 50);
      return () => window.clearInterval(interval);
    }

    if (fishing.phase === "missed") {
      const timer = window.setTimeout(() => {
        cancelFishing();
      }, 1300);
      return () => window.clearTimeout(timer);
    }
  }, [
    started,
    activeModal,
    fishing.phase,
    fishing.spotName,
    fishing.biteStartedAt,
    fishing.biteWindowMs,
    timeOfDay,
    setFishingPhase,
    cancelFishing,
  ]);

  // Keyboard Space/F/Enter to reel in during biting
  useEffect(() => {
    if (!started || activeModal !== null || fishing.phase !== "biting") return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.code === "Space" || e.code === "KeyF" || e.code === "Enter") {
        e.preventDefault();
        completeFishCatch(fishing.fishId || "sunbeam_koi");
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [started, activeModal, fishing.phase, fishing.fishId, completeFishCatch]);

  if (!started || activeModal !== null || fishing.phase === "idle") return null;

  const caughtFish = fishing.fishId ? BASE_ITEMS[fishing.fishId] : undefined;

  return (
    <div className="fishing-overlay" role="status" aria-live="polite">
      <div className="fishing-header">
        <span style={{ display: "flex", alignItems: "center", gap: 6, fontWeight: 800 }}>
          <Fish size={17} /> {fishing.spotName || "Mochi Shoreline"}
        </span>
        <button
          type="button"
          className="toy-btn sm"
          onClick={cancelFishing}
          title="Put away line (Esc)"
        >
          <X size={14} /> Cancel
        </button>
      </div>

      {fishing.phase === "casting" && (
        <p className="fishing-status">Casting bobber into the lagoon...</p>
      )}

      {fishing.phase === "waiting" && (
        <p className="fishing-status">Watching the ripples... wait for a nibble!</p>
      )}

      {fishing.phase === "biting" && (
        <div className="fishing-bite-box">
          <p className="fishing-bite-alert">A fish is biting!! Press Space / F or Reel In!</p>
          <div className="bite-bar-track">
            <div className="bite-bar-fill" style={{ width: `${biteProgress}%` }} />
          </div>
          <button
            type="button"
            className="toy-btn primary"
            onClick={() => completeFishCatch(fishing.fishId || "sunbeam_koi")}
          >
            <Sparkles size={16} />
            <span>Reel In!</span>
          </button>
        </div>
      )}

      {fishing.phase === "missed" && (
        <p className="fishing-status" style={{ color: "#b6483e" }}>
          Oh no, the nibbler slipped away! Try casting again.
        </p>
      )}

      {fishing.phase === "caught" && (
        <div className="fishing-caught-box">
          <div className="caught-fish-row">
            <span style={{ fontSize: 30 }}>{caughtFish?.emoji ?? "🐟"}</span>
            <div>
              <strong>Caught {caughtFish?.name ?? "Island Fish"}!</strong>
              <div style={{ fontSize: 12, opacity: 0.78 }}>
                {caughtFish?.rarity.toUpperCase() ?? "COZY"} · Added to Fish Bag
              </div>
            </div>
          </div>
          <div style={{ display: "flex", gap: 8 }}>
            <button
              type="button"
              className="toy-btn primary sm"
              onClick={() => startFishing(fishing.spotName)}
            >
              Cast Again
            </button>
            <button type="button" className="toy-btn sm" onClick={cancelFishing}>
              Done
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
