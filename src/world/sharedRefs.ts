import * as THREE from "three";
import type { VillagerId } from "../types/game";

export const playerPosRef = {
  current: new THREE.Vector3(0, 2.2, 5.2),
};

export const playerYawRef = {
  current: 0,
};

export const playerStaminaRef = {
  current: 100,
};

export const mobileInputRef = {
  moveX: 0,
  moveZ: 0,
  jumpPressed: false,
  glideHeld: false,
};

export const netSwingRef = {
  activeUntil: 0,
  triggeredAt: 0,
};

export const teleportRequestRef: {
  current: { x: number; y: number; z: number; label: string } | null;
} = {
  current: null,
};

export const villagerLivePosRef: Record<VillagerId, THREE.Vector3> = {
  biscuit: new THREE.Vector3(-5.8, 2.2, -1.6),
  pip: new THREE.Vector3(3.2, 1.35, 22.8),
  mallow: new THREE.Vector3(20.5, 11.2, -18.8),
  clover: new THREE.Vector3(-20.5, 4.3, -8.5),
  koji: new THREE.Vector3(6.8, 2.2, -1.5),
};

export const glideTriggerRef = {
  shouldStart: false,
};

export const captureScreenshotRef: { current: (() => string | null) | null } = {
  current: null,
};
