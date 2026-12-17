import { useRef, useState } from "react";
import {
  glideTriggerRef,
  mobileInputRef,
  netSwingRef,
  playerPosRef,
  playerYawRef,
} from "../world/sharedRefs";
import { FISHING_SPOTS, WATER_LEVEL, getTerrainHeight } from "../world/terrain";
import { cozyAudio } from "../services/audio";
import { useGameStore } from "../store/useGameStore";

export function MobileControls() {
  const started = useGameStore((s) => s.started);
  const activeModal = useGameStore((s) => s.activeModal);
  const photoMode = useGameStore((s) => s.photoMode);
  const activeTool = useGameStore((s) => s.activeTool);
  const fishing = useGameStore((s) => s.fishing);
  const awakenedBells = useGameStore((s) => s.story.awakenedBells);
  const nearestInteractable = useGameStore((s) => s.nearestInteractable);
  const openVillagerDialogue = useGameStore((s) => s.openVillagerDialogue);
  const openCraftModal = useGameStore((s) => s.openCraftModal);
  const enterDecorMode = useGameStore((s) => s.enterDecorMode);
  const setActiveModal = useGameStore((s) => s.setActiveModal);
  const startFishing = useGameStore((s) => s.startFishing);
  const awakenStoryBell = useGameStore((s) => s.awakenStoryBell);
  const pushToast = useGameStore((s) => s.pushToast);

  const padRef = useRef<HTMLDivElement>(null);
  const [knobOffset, setKnobOffset] = useState({ x: 0, y: 0 });

  if (!started || activeModal !== null || photoMode || fishing.phase !== "idle") return null;

  const updateStick = (clientX: number, clientY: number) => {
    const pad = padRef.current;
    if (!pad) return;
    const rect = pad.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    const maxR = rect.width * 0.36;
    const dx = clientX - cx;
    const dy = clientY - cy;
    const dist = Math.hypot(dx, dy);
    const clamped = Math.min(dist, maxR);
    const angle = Math.atan2(dy, dx);
    const kx = Math.cos(angle) * clamped;
    const ky = Math.sin(angle) * clamped;
    setKnobOffset({ x: kx, y: ky });
    mobileInputRef.moveX = kx / maxR;
    mobileInputRef.moveZ = ky / maxR;
  };

  const resetStick = () => {
    setKnobOffset({ x: 0, y: 0 });
    mobileInputRef.moveX = 0;
    mobileInputRef.moveZ = 0;
  };

  const handleInteract = () => {
    if (!nearestInteractable) return;
    if (nearestInteractable.kind === "villager") openVillagerDialogue(nearestInteractable.id);
    else if (nearestInteractable.kind === "station") {
      if (nearestInteractable.id === "bakery") openCraftModal("bakery");
      else if (nearestInteractable.id === "workbench") openCraftModal("workbench");
      else setActiveModal("quests");
    } else if (nearestInteractable.kind === "cabin") {
      enterDecorMode(nearestInteractable.id);
    } else if (nearestInteractable.kind === "signpost") {
      cozyAudio.playDialogueBlip();
      setActiveModal("map");
    } else if (nearestInteractable.kind === "fishing_spot") {
      const spot = FISHING_SPOTS.find((f) => f.id === nearestInteractable.id);
      startFishing(spot?.name ?? "Sunbeam Pier");
    } else if (nearestInteractable.kind === "bell") {
      if (awakenedBells.includes(nearestInteractable.id)) {
        cozyAudio.playBellChime();
      } else {
        awakenStoryBell(nearestInteractable.id);
      }
    } else if (nearestInteractable.kind === "glide_start") {
      glideTriggerRef.shouldStart = true;
    }
  };

  const handleUseTool = () => {
    if (activeTool === "net") {
      netSwingRef.triggeredAt = Date.now();
      netSwingRef.activeUntil = Date.now() + 450;
      cozyAudio.playNetSwing();
    } else if (activeTool === "rod") {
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
        pushToast("Move near a bubbly Fishing Spot or water's edge to cast!", "sky");
      }
    }
  };

  return (
    <div className="mobile-controls">
      <div
        ref={padRef}
        className="joystick-pad"
        onPointerDown={(e) => {
          (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
          updateStick(e.clientX, e.clientY);
        }}
        onPointerMove={(e) => {
          if (e.buttons > 0) updateStick(e.clientX, e.clientY);
        }}
        onPointerUp={resetStick}
        onPointerCancel={resetStick}
      >
        <div
          className="joystick-knob"
          style={{
            transform: `translate(calc(-50% + ${knobOffset.x}px), calc(-50% + ${knobOffset.y}px))`,
          }}
        />
      </div>

      <div className="mobile-action-btns">
        {activeTool !== "hands" && (
          <button type="button" className="toy-btn sky" onClick={handleUseTool}>
            {activeTool === "rod" ? "Cast Rod" : "Swing Net"}
          </button>
        )}
        {nearestInteractable && (
          <button type="button" className="toy-btn primary" onClick={handleInteract}>
            Interact
          </button>
        )}
        <button
          type="button"
          className="toy-btn mint"
          onPointerDown={() => {
            mobileInputRef.jumpPressed = true;
            mobileInputRef.glideHeld = true;
          }}
          onPointerUp={() => {
            mobileInputRef.glideHeld = false;
          }}
          onPointerCancel={() => {
            mobileInputRef.glideHeld = false;
          }}
        >
          Jump / Glide
        </button>
      </div>
    </div>
  );
}
