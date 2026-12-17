import { useEffect, useRef } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";
import { useCustomAsset } from "./CustomAssetLoader";
import {
  CABIN_PLOTS,
  CLOUD_JUMP_PADS,
  FAST_TRAVEL_SIGNPOSTS,
  FISHING_SPOTS,
  GLIDE_RINGS,
  ISLAND_OBSTACLES,
  STATION_LOCATIONS,
  STORY_BELLS,
  WATER_LEVEL,
  WORLD_PLAY_LIMIT,
  getBiomeAt,
  getTerrainHeight,
  getWalkableHeight,
} from "./terrain";
import { VILLAGER_LIST } from "../data/villagers";
import {
  glideTriggerRef,
  mobileInputRef,
  netSwingRef,
  playerPosRef,
  playerStaminaRef,
  playerYawRef,
  teleportRequestRef,
  villagerLivePosRef,
} from "./sharedRefs";
import { useGameStore } from "../store/useGameStore";
import { cozyAudio } from "../services/audio";
import type { InteractableTarget } from "../types/game";

export function PlayerController() {
  const { camera, gl } = useThree();
  const customCinnapup = useCustomAsset("cinnapup");
  const started = useGameStore((s) => s.started);
  const appearance = useGameStore((s) => s.playerAppearance);
  const activeModal = useGameStore((s) => s.activeModal);
  const photoMode = useGameStore((s) => s.photoMode);
  const activeTool = useGameStore((s) => s.activeTool);
  const fishing = useGameStore((s) => s.fishing);
  const glideChallenge = useGameStore((s) => s.glideChallenge);
  const setCurrentBiome = useGameStore((s) => s.setCurrentBiome);
  const setNearestInteractable = useGameStore((s) => s.setNearestInteractable);
  const openVillagerDialogue = useGameStore((s) => s.openVillagerDialogue);
  const openCraftModal = useGameStore((s) => s.openCraftModal);
  const enterDecorMode = useGameStore((s) => s.enterDecorMode);
  const setActiveModal = useGameStore((s) => s.setActiveModal);
  const markMoved = useGameStore((s) => s.markMoved);
  const startFishing = useGameStore((s) => s.startFishing);
  const startGlideChallenge = useGameStore((s) => s.startGlideChallenge);
  const hitGlideRing = useGameStore((s) => s.hitGlideRing);
  const tickGlideChallenge = useGameStore((s) => s.tickGlideChallenge);
  const awakenStoryBell = useGameStore((s) => s.awakenStoryBell);

  const playerGroupRef = useRef<THREE.Group>(null);
  const leftFootRef = useRef<THREE.Mesh>(null);
  const rightFootRef = useRef<THREE.Mesh>(null);
  const leftArmRef = useRef<THREE.Mesh>(null);
  const rightArmRef = useRef<THREE.Mesh>(null);
  const leftEarRef = useRef<THREE.Group>(null);
  const rightEarRef = useRef<THREE.Group>(null);
  const earSparkleRef = useRef<THREE.Group>(null);
  const gliderRef = useRef<THREE.Group>(null);
  const netPivotRef = useRef<THREE.Group>(null);
  const rodPivotRef = useRef<THREE.Group>(null);
  const bobberRef = useRef<THREE.Group>(null);
  const rippleRef = useRef<THREE.Mesh>(null);

  const keysRef = useRef<Record<string, boolean>>({});
  const velYRef = useRef(0);
  const groundedRef = useRef(true);
  const glidingRef = useRef(false);
  const walkPhaseRef = useRef(0);
  const camYawRef = useRef(0.35);
  const camPitchRef = useRef(0.42);
  const camDistRef = useRef(11.5);
  const draggingRef = useRef(false);
  const lastPointerRef = useRef<{ x: number; y: number }>({ x: 0, y: 0 });
  const nearestRef = useRef<InteractableTarget | null>(null);
  const lastInteractKeyRef = useRef(false);
  const glideTickAccumRef = useRef(0);

  const isCinnapup = appearance.species === "cinnapup";

  // Sync camera drag & wheel zoom
  useEffect(() => {
    const dom = gl.domElement;
    const onPointerDown = (e: PointerEvent) => {
      if (e.button !== 0 && e.button !== 2) return;
      draggingRef.current = true;
      lastPointerRef.current = { x: e.clientX, y: e.clientY };
    };
    const onPointerMove = (e: PointerEvent) => {
      if (!draggingRef.current) return;
      const dx = e.clientX - lastPointerRef.current.x;
      const dy = e.clientY - lastPointerRef.current.y;
      lastPointerRef.current = { x: e.clientX, y: e.clientY };
      camYawRef.current -= dx * 0.007;
      camPitchRef.current = THREE.MathUtils.clamp(camPitchRef.current + dy * 0.005, 0.16, 1.05);
    };
    const onPointerUp = () => {
      draggingRef.current = false;
    };
    const onWheel = (e: WheelEvent) => {
      camDistRef.current = THREE.MathUtils.clamp(camDistRef.current + e.deltaY * 0.008, 5.5, 24);
    };

    dom.addEventListener("pointerdown", onPointerDown);
    window.addEventListener("pointermove", onPointerMove);
    window.addEventListener("pointerup", onPointerUp);
    dom.addEventListener("wheel", onWheel, { passive: true });
    return () => {
      dom.removeEventListener("pointerdown", onPointerDown);
      window.removeEventListener("pointermove", onPointerMove);
      window.removeEventListener("pointerup", onPointerUp);
      dom.removeEventListener("wheel", onWheel);
    };
  }, [gl]);

  const triggerInteract = (target: InteractableTarget | null) => {
    if (!target) return;
    if (target.kind === "villager") {
      openVillagerDialogue(target.id);
    } else if (target.kind === "station") {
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
      const isAwakened = useGameStore.getState().story.awakenedBells.includes(target.id);
      if (isAwakened) {
        cozyAudio.playBellChime();
      } else {
        awakenStoryBell(target.id);
      }
    } else if (target.kind === "glide_start") {
      glideTriggerRef.shouldStart = true;
    }
  };

  // Keyboard bindings
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
      keysRef.current[e.code] = true;
      const s = useGameStore.getState();

      if (e.code === "KeyM" && s.started) {
        e.preventDefault();
        s.setActiveModal(s.activeModal === "map" ? null : "map");
        return;
      }
      if (e.code === "Escape") {
        if (s.activeModal) s.setActiveModal(null);
        else if (s.fishing.phase !== "idle") s.cancelFishing();
        else if (s.decorMode) s.exitDecorMode();
        else if (s.photoMode) s.exitPhotoMode();
        return;
      }

      if (!s.started || s.activeModal !== null) return;

      if (e.code === "Digit1") s.setActiveTool("hands");
      else if (e.code === "Digit2") s.setActiveTool("rod");
      else if (e.code === "Digit3") s.setActiveTool("net");
      else if (e.code === "KeyF") {
        if (s.activeTool === "net") {
          netSwingRef.triggeredAt = Date.now();
          netSwingRef.activeUntil = Date.now() + 450;
          cozyAudio.playNetSwing();
        } else if (s.activeTool === "rod" && s.fishing.phase === "idle") {
          const nearSpot = FISHING_SPOTS.find(
            (sp) => Math.hypot(playerPosRef.current.x - sp.pos[0], playerPosRef.current.z - sp.pos[2]) < 5.5,
          );
          const frontX = playerPosRef.current.x + Math.sin(playerYawRef.current) * 2.4;
          const frontZ = playerPosRef.current.z + Math.cos(playerYawRef.current) * 2.4;
          const nearWater =
            getTerrainHeight(frontX, frontZ) < WATER_LEVEL + 0.15 ||
            getTerrainHeight(playerPosRef.current.x, playerPosRef.current.z) < WATER_LEVEL + 0.25;
          if (nearSpot || nearWater) {
            s.startFishing(nearSpot?.name ?? "Mochi Shoreline");
          } else {
            s.pushToast("Stand near a bubbly Fishing Spot or water's edge to cast!", "sky");
          }
        } else if (s.activeTool === "hands") {
          triggerInteract(nearestRef.current);
        }
      } else if (e.code === "KeyR" && s.decorMode) {
        s.rotateDecor();
      }
    };
    const onKeyUp = (e: KeyboardEvent) => {
      keysRef.current[e.code] = false;
    };
    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("keyup", onKeyUp);
    return () => {
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("keyup", onKeyUp);
    };
  }, []);

  useFrame(({ clock }, rawDt) => {
    const dt = Math.min(rawDt, 0.05);
    const t = clock.getElapsedTime();

    // Title Screen slow scenic archipelago orbit
    if (!started) {
      const orbitAngle = t * 0.1;
      camera.position.set(
        Math.sin(orbitAngle) * 48,
        18.5 + Math.sin(t * 0.25) * 1.6,
        Math.cos(orbitAngle) * 48,
      );
      camera.lookAt(0, 3.2, 0);
      return;
    }

    // Fast-travel teleport request
    if (teleportRequestRef.current) {
      const req = teleportRequestRef.current;
      teleportRequestRef.current = null;
      const safeY = Math.max(req.y, getWalkableHeight(req.x, req.z));
      playerPosRef.current.set(req.x, safeY, req.z);
      velYRef.current = 0;
      groundedRef.current = true;
      glidingRef.current = false;
      playerStaminaRef.current = 100;
      camera.position.set(
        req.x + Math.sin(camYawRef.current) * camDistRef.current,
        safeY + 4.5,
        req.z + Math.cos(camYawRef.current) * camDistRef.current,
      );
      cozyAudio.playTeleport();
    }

    // Moonrise Glide Trial launch trigger
    if (glideTriggerRef.shouldStart) {
      glideTriggerRef.shouldStart = false;
      const launchY = getTerrainHeight(58, -26) + 0.25;
      playerPosRef.current.set(58, launchY, -26);
      playerYawRef.current = -2.1;
      velYRef.current = 7.5;
      groundedRef.current = false;
      glidingRef.current = true;
      playerStaminaRef.current = 100;
      glideTickAccumRef.current = 0;
      startGlideChallenge();
      cozyAudio.playGlide();
    }

    const keys = keysRef.current;
    const modalBlocking = activeModal !== null || fishing.phase !== "idle";

    // Keyboard camera orbit with Q / C
    if (activeModal === null) {
      if (keys["KeyQ"]) camYawRef.current += dt * 1.9;
      if (keys["KeyC"]) camYawRef.current -= dt * 1.9;
    }

    let ix = 0;
    let iz = 0;
    if (!modalBlocking) {
      if (keys["KeyW"] || keys["ArrowUp"]) iz -= 1;
      if (keys["KeyS"] || keys["ArrowDown"]) iz += 1;
      if (keys["KeyA"] || keys["ArrowLeft"]) ix -= 1;
      if (keys["KeyD"] || keys["ArrowRight"]) ix += 1;
      ix += mobileInputRef.moveX;
      iz += mobileInputRef.moveZ;
    }

    const wantSprint =
      !modalBlocking && (Boolean(keys["ShiftLeft"]) || Boolean(keys["ShiftRight"]));
    const sprinting = wantSprint && playerStaminaRef.current > 2;

    const mag = Math.hypot(ix, iz);
    const moving = mag > 0.08;
    if (moving) {
      markMoved();
      const nx = ix / Math.max(1, mag);
      const nz = iz / Math.max(1, mag);

      // Move relative to camera yaw
      const sinY = Math.sin(camYawRef.current);
      const cosY = Math.cos(camYawRef.current);
      const worldX = nx * cosY + nz * sinY;
      const worldZ = -nx * sinY + nz * cosY;

      const speed = glidingRef.current ? 12.2 : sprinting ? 11.6 : 8.2;
      playerPosRef.current.x += worldX * speed * dt;
      playerPosRef.current.z += worldZ * speed * dt;

      const targetYaw = Math.atan2(worldX, worldZ);
      let diff = targetYaw - playerYawRef.current;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;
      playerYawRef.current += diff * Math.min(1, dt * 12);
      walkPhaseRef.current += dt * (sprinting ? 17 : 13);
    }

    // Expanded archipelago world bounds & obstacle sliding
    playerPosRef.current.x = THREE.MathUtils.clamp(
      playerPosRef.current.x,
      -WORLD_PLAY_LIMIT,
      WORLD_PLAY_LIMIT,
    );
    playerPosRef.current.z = THREE.MathUtils.clamp(
      playerPosRef.current.z,
      -WORLD_PLAY_LIMIT,
      WORLD_PLAY_LIMIT,
    );

    for (const obs of ISLAND_OBSTACLES) {
      const dx = playerPosRef.current.x - obs.x;
      const dz = playerPosRef.current.z - obs.z;
      const dist = Math.hypot(dx, dz);
      const minDist = obs.radius + 0.55;
      if (dist < minDist && dist > 0.001) {
        const push = (minDist - dist) / dist;
        playerPosRef.current.x += dx * push;
        playerPosRef.current.z += dz * push;
      }
    }

    // Walkable height supports terrain, extended Sunbeam Pier, and arched wooden bridges
    const groundY = getWalkableHeight(playerPosRef.current.x, playerPosRef.current.z);
    const floorY = Math.max(groundY, WATER_LEVEL - 0.18);

    // Jump & Ear-Flap / Leaf Glider
    const spaceHeld = !modalBlocking && (Boolean(keys["Space"]) || mobileInputRef.glideHeld);
    if (
      !modalBlocking &&
      (Boolean(keys["Space"]) || mobileInputRef.jumpPressed) &&
      groundedRef.current
    ) {
      velYRef.current = 8.4;
      groundedRef.current = false;
      mobileInputRef.jumpPressed = false;
      cozyAudio.playJump();
    }

    // Cloud Jump Pad boost
    for (const pad of CLOUD_JUMP_PADS) {
      const dp = Math.hypot(
        playerPosRef.current.x - pad.pos[0],
        playerPosRef.current.z - pad.pos[2],
      );
      if (
        dp < 1.65 &&
        playerPosRef.current.y <= pad.pos[1] + 0.85 &&
        playerPosRef.current.y >= pad.pos[1] - 0.8 &&
        velYRef.current <= 0.5
      ) {
        velYRef.current = pad.boostVel;
        groundedRef.current = false;
        playerStaminaRef.current = Math.min(100, playerStaminaRef.current + 30);
        cozyAudio.playJump();
        break;
      }
    }

    const wasGliding = glidingRef.current;
    glidingRef.current =
      !groundedRef.current && velYRef.current < 0.2 && spaceHeld && playerStaminaRef.current > 1;
    if (glidingRef.current && !wasGliding) {
      cozyAudio.playGlide();
    }

    // Stamina drain / regen
    if (moving && sprinting && groundedRef.current) {
      playerStaminaRef.current = Math.max(0, playerStaminaRef.current - 18 * dt);
    } else if (glidingRef.current) {
      playerStaminaRef.current = Math.max(0, playerStaminaRef.current - 11 * dt);
    } else {
      playerStaminaRef.current = Math.min(
        100,
        playerStaminaRef.current + (groundedRef.current ? 26 : 6) * dt,
      );
    }

    const gravity = glidingRef.current ? -4.2 : -22.0;
    const maxFall = glidingRef.current ? -2.4 : -18.0;
    velYRef.current = Math.max(maxFall, velYRef.current + gravity * dt);
    playerPosRef.current.y += velYRef.current * dt;

    if (playerPosRef.current.y <= floorY) {
      playerPosRef.current.y = floorY;
      velYRef.current = 0;
      groundedRef.current = true;
      glidingRef.current = false;
    } else if (playerPosRef.current.y > floorY + 0.18) {
      groundedRef.current = false;
    }

    // Moonrise Glide Challenge tick & ring collision
    if (glideChallenge.active) {
      glideTickAccumRef.current += dt;
      if (glideTickAccumRef.current >= 0.1) {
        tickGlideChallenge(glideTickAccumRef.current);
        glideTickAccumRef.current = 0;
      }
      const nextRing = GLIDE_RINGS[glideChallenge.ringsCleared];
      if (nextRing) {
        const dRing = Math.hypot(
          playerPosRef.current.x - nextRing[0],
          playerPosRef.current.y + 0.7 - nextRing[1],
          playerPosRef.current.z - nextRing[2],
        );
        if (dRing < 3.2) {
          hitGlideRing(glideChallenge.ringsCleared);
          velYRef.current = Math.max(velYRef.current, 4.8);
          playerStaminaRef.current = Math.min(100, playerStaminaRef.current + 35);
        }
      }
    }

    // Apply transform & limb/ear/tool/ripple animation to player mesh
    const pg = playerGroupRef.current;
    if (pg) {
      const swimBob =
        groundY < WATER_LEVEL - 0.05 && groundedRef.current ? Math.sin(t * 4) * 0.06 : 0;
      pg.position.set(
        playerPosRef.current.x,
        playerPosRef.current.y + swimBob,
        playerPosRef.current.z,
      );
      pg.rotation.y = playerYawRef.current;

      if (leftFootRef.current && rightFootRef.current) {
        const swing = moving && groundedRef.current ? Math.sin(walkPhaseRef.current) * 0.22 : 0;
        leftFootRef.current.position.z = swing;
        rightFootRef.current.position.z = -swing;
      }

      if (leftArmRef.current && rightArmRef.current) {
        const armSwing =
          moving && groundedRef.current ? Math.sin(walkPhaseRef.current) * 0.35 : 0;
        leftArmRef.current.rotation.x = 0.2 - armSwing;
        rightArmRef.current.rotation.x = 0.2 + armSwing;
      }

      if (leftEarRef.current && rightEarRef.current) {
        if (glidingRef.current) {
          const flap = Math.sin(t * 14) * 0.28;
          leftEarRef.current.rotation.z = -0.22 + flap;
          rightEarRef.current.rotation.z = 0.22 - flap;
          leftEarRef.current.rotation.x = 0;
          rightEarRef.current.rotation.x = 0;
        } else if (moving) {
          const bounce = Math.sin(walkPhaseRef.current) * 0.11;
          leftEarRef.current.rotation.z = 0.04 + Math.abs(bounce) * 0.25;
          rightEarRef.current.rotation.z = -0.04 - Math.abs(bounce) * 0.25;
          leftEarRef.current.rotation.x = bounce;
          rightEarRef.current.rotation.x = bounce;
        } else {
          const sway = Math.sin(t * 2.2) * 0.045;
          leftEarRef.current.rotation.z = 0.06 + sway;
          rightEarRef.current.rotation.z = -0.06 - sway;
          leftEarRef.current.rotation.x = 0;
          rightEarRef.current.rotation.x = 0;
        }
      }

      if (gliderRef.current) {
        gliderRef.current.visible = glidingRef.current && !isCinnapup;
        if (gliderRef.current.visible) {
          gliderRef.current.rotation.z = Math.sin(t * 6) * 0.07;
        }
      }
      if (earSparkleRef.current) {
        earSparkleRef.current.visible = glidingRef.current && isCinnapup;
        if (earSparkleRef.current.visible) {
          earSparkleRef.current.position.y = 1.05 + Math.sin(t * 12) * 0.08;
        }
      }

      if (netPivotRef.current) {
        const now = Date.now();
        if (netSwingRef.activeUntil > now) {
          const progress = Math.min(1, Math.max(0, (now - netSwingRef.triggeredAt) / 450));
          netPivotRef.current.rotation.x = Math.sin(progress * Math.PI) * 1.45;
          netPivotRef.current.rotation.z = -Math.sin(progress * Math.PI) * 0.35;
        } else {
          netPivotRef.current.rotation.x = Math.sin(t * 2.2) * 0.06;
          netPivotRef.current.rotation.z = 0;
        }
      }

      if (rodPivotRef.current) {
        rodPivotRef.current.rotation.x =
          fishing.phase === "biting"
            ? 0.25 + Math.sin(t * 22) * 0.14
            : fishing.phase !== "idle"
              ? 0.32
              : Math.sin(t * 2) * 0.05;
      }

      if (bobberRef.current) {
        const activeFish = fishing.phase !== "idle";
        bobberRef.current.visible = activeFish;
        if (activeFish) {
          const bob =
            fishing.phase === "biting" ? Math.sin(t * 26) * 0.12 - 0.08 : Math.sin(t * 3.5) * 0.04;
          bobberRef.current.position.set(0.32, WATER_LEVEL - pg.position.y + 0.05 + bob, 2.8);
        }
      }

      if (rippleRef.current) {
        const wading = groundY < WATER_LEVEL + 0.15 && groundedRef.current && moving;
        rippleRef.current.visible = wading;
        if (wading) {
          const rp = (t * 2.4) % 1;
          rippleRef.current.position.y = WATER_LEVEL - pg.position.y + 0.04;
          rippleRef.current.scale.setScalar(0.65 + rp * 1.45);
          const mat = rippleRef.current.material as THREE.MeshBasicMaterial;
          mat.opacity = 0.55 * (1 - rp);
        }
      }
    }

    // Update Biome pill
    setCurrentBiome(getBiomeAt(playerPosRef.current.x, playerPosRef.current.z));

    // Proximity scan for nearest interactable
    let best: InteractableTarget | null = null;
    for (const v of VILLAGER_LIST) {
      const vp = villagerLivePosRef[v.id];
      const d = Math.hypot(playerPosRef.current.x - vp.x, playerPosRef.current.z - vp.z);
      if (d < 3.4 && (!best || d < best.distance)) {
        best = { kind: "villager", id: v.id, label: `Talk to ${v.name}`, distance: d };
      }
    }
    const dBakery = Math.hypot(
      playerPosRef.current.x - STATION_LOCATIONS.bakery[0],
      playerPosRef.current.z - STATION_LOCATIONS.bakery[2],
    );
    if (dBakery < 3.4 && (!best || dBakery < best.distance)) {
      best = { kind: "station", id: "bakery", label: "Bake at Mochi Oven", distance: dBakery };
    }
    const dBench = Math.hypot(
      playerPosRef.current.x - STATION_LOCATIONS.workbench[0],
      playerPosRef.current.z - STATION_LOCATIONS.workbench[2],
    );
    if (dBench < 3.4 && (!best || dBench < best.distance)) {
      best = { kind: "station", id: "workbench", label: "Craft at Koji's Bench", distance: dBench };
    }
    const dBoard = Math.hypot(
      playerPosRef.current.x - STATION_LOCATIONS.quest_board[0],
      playerPosRef.current.z - STATION_LOCATIONS.quest_board[2],
    );
    if (dBoard < 2.8 && (!best || dBoard < best.distance)) {
      best = { kind: "station", id: "quest_board", label: "Read Quest Board", distance: dBoard };
    }
    for (const plot of CABIN_PLOTS) {
      const d = Math.hypot(
        playerPosRef.current.x - plot.center[0],
        playerPosRef.current.z - plot.center[2],
      );
      if (d < 3.6 && (!best || d < best.distance)) {
        best = { kind: "cabin", id: plot.id, label: `Decorate ${plot.name}`, distance: d };
      }
    }
    for (const sign of FAST_TRAVEL_SIGNPOSTS) {
      const d = Math.hypot(
        playerPosRef.current.x - sign.pos[0],
        playerPosRef.current.z - sign.pos[2],
      );
      if (d < 3.2 && (!best || d < best.distance)) {
        best = { kind: "signpost", id: sign.id, label: `Open Island Map (${sign.name})`, distance: d };
      }
    }
    for (const sp of FISHING_SPOTS) {
      const d = Math.hypot(playerPosRef.current.x - sp.pos[0], playerPosRef.current.z - sp.pos[2]);
      if (d < 3.6 && (!best || d < best.distance)) {
        best = { kind: "fishing_spot", id: sp.id, label: `Fish at ${sp.name}`, distance: d };
      }
    }
    const awakenedBells = useGameStore.getState().story.awakenedBells;
    for (const bell of STORY_BELLS) {
      const d = Math.hypot(
        playerPosRef.current.x - bell.pos[0],
        playerPosRef.current.z - bell.pos[2],
      );
      if (d < 3.6 && (!best || d < best.distance)) {
        const awakened = awakenedBells.includes(bell.id);
        best = {
          kind: "bell",
          id: bell.id,
          label: awakened ? `Chime ${bell.name}` : `Awaken ${bell.name}`,
          distance: d,
        };
      }
    }
    const dGlideLaunch = Math.hypot(
      playerPosRef.current.x - 58,
      playerPosRef.current.z + 26,
    );
    if (dGlideLaunch < 3.8 && (!best || dGlideLaunch < best.distance)) {
      best = {
        kind: "glide_start",
        id: "moonrise_launch",
        label: "Start Moonrise Glide Trial",
        distance: dGlideLaunch,
      };
    }

    const prev = nearestRef.current;
    if (prev?.kind !== best?.kind || prev?.id !== best?.id || prev?.label !== best?.label) {
      nearestRef.current = best;
      setNearestInteractable(best);
    }

    // E / Enter to trigger nearest interactable
    const eDown = !modalBlocking && !photoMode && (Boolean(keys["KeyE"]) || Boolean(keys["Enter"]));
    if (eDown && !lastInteractKeyRef.current) {
      triggerInteract(best);
    }
    lastInteractKeyRef.current = eDown;

    // Smooth third-person camera
    const dist = camDistRef.current;
    const horiz = Math.cos(camPitchRef.current) * dist;
    const camX = playerPosRef.current.x + Math.sin(camYawRef.current) * horiz;
    const camZ = playerPosRef.current.z + Math.cos(camYawRef.current) * horiz;
    const minCamY = getTerrainHeight(camX, camZ) + 1.2;
    const camY = Math.max(
      minCamY,
      playerPosRef.current.y + 1.6 + Math.sin(camPitchRef.current) * dist,
    );

    camera.position.lerp(new THREE.Vector3(camX, camY, camZ), Math.min(1, dt * 8));
    camera.lookAt(
      playerPosRef.current.x,
      playerPosRef.current.y + 1.25,
      playerPosRef.current.z,
    );
  });

  return (
    <group ref={playerGroupRef} position={[0, 2.2, 5.2]}>
      {isCinnapup && customCinnapup ? (
        <primitive object={customCinnapup} />
      ) : (
        <>
          {/* Feet */}
          <mesh ref={leftFootRef} position={[-0.17, 0.13, 0]} scale={[1, 0.85, 1.2]} castShadow>
            <sphereGeometry args={[0.135, 12, 12]} />
            <meshStandardMaterial color={appearance.furColor} roughness={0.68} />
          </mesh>
          <mesh ref={rightFootRef} position={[0.17, 0.13, 0]} scale={[1, 0.85, 1.2]} castShadow>
            <sphereGeometry args={[0.135, 12, 12]} />
            <meshStandardMaterial color={appearance.furColor} roughness={0.68} />
          </mesh>

      {/* Chibi Torso */}
      <mesh position={[0, 0.5, 0]} castShadow>
        <capsuleGeometry args={[0.3, 0.3, 10, 16]} />
        <meshStandardMaterial color={appearance.furColor} roughness={isCinnapup ? 0.65 : 0.78} />
      </mesh>

      {/* Stubby Swinging Paws */}
      <mesh
        ref={leftArmRef}
        position={[-0.3, 0.54, 0.08]}
        rotation={[0.2, 0, 0.42]}
        castShadow
      >
        <capsuleGeometry args={[0.085, 0.16, 8, 10]} />
        <meshStandardMaterial color={appearance.furColor} roughness={0.68} />
      </mesh>
      <mesh
        ref={rightArmRef}
        position={[0.3, 0.54, 0.08]}
        rotation={[0.2, 0, -0.42]}
        castShadow
      >
        <capsuleGeometry args={[0.085, 0.16, 8, 10]} />
        <meshStandardMaterial color={appearance.furColor} roughness={0.68} />
      </mesh>

      {/* Back Silhouette: Cinnamon-Roll Spiral Tail for Cloud Pup, Adventurer Backpack for others */}
      {isCinnapup ? (
        <group position={[0, 0.4, -0.34]}>
          <mesh rotation={[0.15, 0, 0.25]} castShadow>
            <torusGeometry args={[0.165, 0.088, 10, 20, Math.PI * 1.75]} />
            <meshStandardMaterial color={appearance.furColor} roughness={0.64} />
          </mesh>
          <mesh position={[0.02, 0, -0.02]} castShadow>
            <sphereGeometry args={[0.105, 10, 10]} />
            <meshStandardMaterial color={appearance.furColor} roughness={0.64} />
          </mesh>
          <mesh position={[0, 0, -0.072]} rotation={[0.15, 0, 0.25]}>
            <torusGeometry args={[0.135, 0.02, 8, 18, Math.PI * 1.4]} />
            <meshStandardMaterial color="#f4d9c6" roughness={0.7} />
          </mesh>
        </group>
      ) : (
        <mesh position={[0, 0.56, -0.3]} castShadow>
          <boxGeometry args={[0.42, 0.44, 0.24]} />
          <meshStandardMaterial color="#b9855a" roughness={0.85} />
        </mesh>
      )}

      {/* Collar & Cute Ribbon Bowtie for Cloud Pup, Cozy Scarf for others */}
      {isCinnapup ? (
        <group>
          <mesh position={[0, 0.82, 0]} rotation={[Math.PI / 2, 0, 0]} castShadow>
            <torusGeometry args={[0.265, 0.065, 8, 18]} />
            <meshStandardMaterial color={appearance.scarfColor} roughness={0.6} />
          </mesh>
          <group position={[0, 0.78, 0.28]}>
            <mesh castShadow>
              <sphereGeometry args={[0.065, 10, 10]} />
              <meshStandardMaterial color={appearance.scarfColor} roughness={0.55} />
            </mesh>
            {[-0.125, 0.125].map((bx, i) => (
              <mesh
                key={bx}
                position={[bx, 0, 0]}
                rotation={[0, 0, i === 0 ? 0.22 : -0.22]}
                scale={[1.35, 0.85, 0.6]}
                castShadow
              >
                <sphereGeometry args={[0.075, 10, 10]} />
                <meshStandardMaterial color={appearance.scarfColor} roughness={0.55} />
              </mesh>
            ))}
          </group>
        </group>
      ) : (
        <mesh position={[0, 0.84, 0]} rotation={[Math.PI / 2, 0, 0]} castShadow>
          <torusGeometry args={[0.29, 0.085, 8, 16]} />
          <meshStandardMaterial color={appearance.scarfColor} roughness={0.7} />
        </mesh>
      )}

      {/* Marshmallow Head */}
      <mesh
        position={[0, isCinnapup ? 1.18 : 1.2, 0]}
        scale={isCinnapup ? [1.18, 0.94, 1.02] : [1, 1, 1]}
        castShadow
      >
        <sphereGeometry args={[isCinnapup ? 0.42 : 0.41, 20, 20]} />
        <meshStandardMaterial color={appearance.furColor} roughness={isCinnapup ? 0.62 : 0.78} />
      </mesh>

      {/* Face: Sky-Blue Oval Eyes, Catchlights, Pink Oval Cheeks & 'w' Smile */}
      {isCinnapup ? (
        <group>
          {[-0.175, 0.175].map((ex) => (
            <group key={ex}>
              <mesh position={[ex, 1.19, 0.39]} scale={[0.92, 1.28, 0.55]}>
                <sphereGeometry args={[0.056, 12, 12]} />
                <meshStandardMaterial color="#3b9be8" roughness={0.12} metalness={0.05} />
              </mesh>
              <mesh position={[ex - 0.015, 1.22, 0.418]}>
                <sphereGeometry args={[0.017, 8, 8]} />
                <meshBasicMaterial color="#ffffff" />
              </mesh>
              <mesh
                position={[ex * 1.58, 1.07, 0.34]}
                scale={[1.55, 0.82, 0.42]}
              >
                <sphereGeometry args={[0.058, 10, 10]} />
                <meshStandardMaterial color="#ff9ab8" roughness={0.75} />
              </mesh>
            </group>
          ))}
          {[-0.032, 0.032].map((mx, i) => (
            <mesh
              key={mx}
              position={[mx, 1.1, 0.415]}
              rotation={[0, 0, Math.PI + (i === 0 ? -0.15 : 0.15)]}
            >
              <torusGeometry args={[0.032, 0.011, 6, 10, Math.PI]} />
              <meshStandardMaterial color="#5c4338" roughness={0.5} />
            </mesh>
          ))}
        </group>
      ) : (
        [-0.14, 0.14].map((ex) => (
          <group key={ex}>
            <mesh position={[ex, 1.24, 0.36]}>
              <sphereGeometry args={[0.052, 8, 8]} />
              <meshStandardMaterial color="#2b1e18" roughness={0.2} />
            </mesh>
            <mesh position={[ex * 1.5, 1.13, 0.32]}>
              <sphereGeometry args={[0.055, 8, 8]} />
              <meshStandardMaterial color="#ff9ea8" />
            </mesh>
          </group>
        ))
      )}

      {/* Species Ears */}
      {isCinnapup && (
        <>
          <group ref={leftEarRef} position={[-0.36, 1.21, -0.02]}>
            <mesh
              position={[-0.38, -0.05, 0]}
              rotation={[0.08, 0.12, 0.34]}
              scale={[2.35, 0.86, 0.56]}
              castShadow
            >
              <sphereGeometry args={[0.2, 20, 16]} />
              <meshStandardMaterial color={appearance.furColor} roughness={0.62} />
            </mesh>
          </group>
          <group ref={rightEarRef} position={[0.36, 1.21, -0.02]}>
            <mesh
              position={[0.38, -0.05, 0]}
              rotation={[0.08, -0.12, -0.34]}
              scale={[2.35, 0.86, 0.56]}
              castShadow
            >
              <sphereGeometry args={[0.2, 20, 16]} />
              <meshStandardMaterial color={appearance.furColor} roughness={0.62} />
            </mesh>
          </group>
        </>
      )}
      {appearance.species === "bunny" &&
        [-0.16, 0.16].map((ex, i) => (
          <mesh
            key={ex}
            position={[ex, 1.78, 0]}
            rotation={[0, 0, i === 0 ? 0.14 : -0.14]}
            castShadow
          >
            <capsuleGeometry args={[0.085, 0.42, 8, 10]} />
            <meshStandardMaterial color={appearance.furColor} />
          </mesh>
        ))}
      {appearance.species === "cat" &&
        [-0.25, 0.25].map((ex, i) => (
          <mesh
            key={ex}
            position={[ex, 1.6, 0]}
            rotation={[0, 0, i === 0 ? 0.24 : -0.24]}
            castShadow
          >
            <coneGeometry args={[0.13, 0.26, 6]} />
            <meshStandardMaterial color={appearance.furColor} />
          </mesh>
        ))}
      {appearance.species === "bear" &&
        [-0.3, 0.3].map((ex) => (
          <mesh key={ex} position={[ex, 1.55, 0]} castShadow>
            <sphereGeometry args={[0.12, 10, 10]} />
            <meshStandardMaterial color={appearance.furColor} />
          </mesh>
        ))}
      {appearance.species === "frog" &&
        [-0.2, 0.2].map((ex) => (
          <mesh key={ex} position={[ex, 1.56, 0.1]} castShadow>
            <sphereGeometry args={[0.12, 10, 10]} />
            <meshStandardMaterial color={appearance.furColor} />
          </mesh>
        ))}
        </>
      )}

      {/* Held Bamboo Fishing Rod */}
      {activeTool === "rod" && (
        <group ref={rodPivotRef} position={[0.32, 0.62, 0.18]}>
          <mesh position={[0, 0.52, 0.62]} rotation={[0.78, 0, 0]} castShadow>
            <cylinderGeometry args={[0.022, 0.036, 1.75, 8]} />
            <meshStandardMaterial color="#cfa168" roughness={0.75} />
          </mesh>
          <mesh position={[0, 1.12, 1.24]}>
            <sphereGeometry args={[0.04, 8, 8]} />
            <meshStandardMaterial color="#ff9e8e" />
          </mesh>
        </group>
      )}

      {/* Held Pastel Critter Net */}
      {activeTool === "net" && (
        <group ref={netPivotRef} position={[0.34, 0.6, 0.15]}>
          <mesh position={[0, 0.42, 0.42]} rotation={[0.7, 0, 0]} castShadow>
            <cylinderGeometry args={[0.028, 0.032, 1.25, 8]} />
            <meshStandardMaterial color="#b9875c" roughness={0.82} />
          </mesh>
          <mesh position={[0, 0.88, 0.88]} rotation={[0.2, 0, 0]}>
            <torusGeometry args={[0.24, 0.026, 8, 18]} />
            <meshStandardMaterial color="#7cc9f7" roughness={0.4} />
          </mesh>
          <mesh position={[0, 0.88, 0.94]} rotation={[Math.PI * 0.4, 0, 0]}>
            <coneGeometry args={[0.22, 0.36, 12, 1, true]} />
            <meshStandardMaterial color="#ffffff" transparent opacity={0.62} side={THREE.DoubleSide} />
          </mesh>
        </group>
      )}

      {/* Animated Fishing Bobber */}
      <group ref={bobberRef} position={[0.32, 0, 2.8]} visible={false}>
        <mesh position={[0, 0.04, 0]}>
          <sphereGeometry args={[0.09, 10, 10]} />
          <meshStandardMaterial color="#ffffff" />
        </mesh>
        <mesh position={[0, 0.08, 0]}>
          <sphereGeometry args={[0.075, 10, 10, 0, Math.PI * 2, 0, Math.PI * 0.5]} />
          <meshStandardMaterial color="#ff6f61" emissive="#ff6f61" emissiveIntensity={0.3} />
        </mesh>
      </group>

      {/* Wading Water Ripple Ring */}
      <mesh ref={rippleRef} rotation={[-Math.PI / 2, 0, 0]} visible={false}>
        <ringGeometry args={[0.32, 0.46, 20]} />
        <meshBasicMaterial color="#e0fbff" transparent opacity={0.5} side={THREE.DoubleSide} />
      </mesh>

      {/* Ear-Flap Cloud Sparkles when Cloud Pup is Gliding */}
      <group ref={earSparkleRef} position={[0, 1.05, -0.05]} visible={false}>
        {[-0.68, -1.02, 0.68, 1.02].map((sx, idx) => (
          <mesh key={sx} position={[sx, idx % 2 === 0 ? 0 : 0.14, -0.04]}>
            <sphereGeometry args={[idx % 2 === 0 ? 0.1 : 0.075, 10, 10]} />
            <meshStandardMaterial
              color="#dff4ff"
              emissive="#7cc9f7"
              emissiveIntensity={0.85}
              transparent
              opacity={0.85}
            />
          </mesh>
        ))}
      </group>

      {/* Giant Pastel Leaf Glider (visible when non-cinnapup species glide) */}
      <group ref={gliderRef} position={[0, 2.25, 0]} visible={false}>
        <mesh rotation={[0.1, 0, 0]} castShadow>
          <boxGeometry args={[2.3, 0.08, 1.3]} />
          <meshStandardMaterial color="#7ae096" roughness={0.65} />
        </mesh>
        <mesh position={[0, 0.05, 0]}>
          <boxGeometry args={[0.1, 0.08, 1.45]} />
          <meshStandardMaterial color="#f6e29c" />
        </mesh>
      </group>
    </group>
  );
}
