import { useRef, useState } from "react";
import { mobileInputRef } from "../world/sharedRefs";
import { useGameStore } from "../store/useGameStore";

export function MobileControls() {
  const started = useGameStore((s) => s.started);
  const activeModal = useGameStore((s) => s.activeModal);
  const photoMode = useGameStore((s) => s.photoMode);
  const nearestInteractable = useGameStore((s) => s.nearestInteractable);
  const openVillagerDialogue = useGameStore((s) => s.openVillagerDialogue);
  const openCraftModal = useGameStore((s) => s.openCraftModal);
  const enterDecorMode = useGameStore((s) => s.enterDecorMode);
  const setActiveModal = useGameStore((s) => s.setActiveModal);

  const padRef = useRef<HTMLDivElement>(null);
  const [knobOffset, setKnobOffset] = useState({ x: 0, y: 0 });

  if (!started || activeModal !== null || photoMode) return null;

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
