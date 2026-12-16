import * as THREE from "three";

export const playerPosRef = {
  current: new THREE.Vector3(0, 2.2, 5.2),
};

export const playerYawRef = {
  current: 0,
};

export const mobileInputRef = {
  moveX: 0,
  moveZ: 0,
  jumpPressed: false,
  glideHeld: false,
};

export const captureScreenshotRef: { current: (() => string | null) | null } = {
  current: null,
};
