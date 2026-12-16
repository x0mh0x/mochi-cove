import { useEffect, useRef } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";
import {
  CABIN_PLOTS,
  ISLAND_OBSTACLES,
  STATION_LOCATIONS,
  WATER_LEVEL,
  getBiomeAt,
  getTerrainHeight,
} from "./terrain";
import { VILLAGER_LIST } from "../data/villagers";
import { mobileInputRef, playerPosRef, playerYawRef } from "./sharedRefs";
import { useGameStore } from "../store/useGameStore";
import { cozyAudio } from "../services/audio";
import type { InteractableTarget } from "../types/game";

export function PlayerController() {
  const { camera, gl } = useThree();
  const started = useGameStore((s) => s.started);
  const appearance = useGameStore((s) => s.playerAppearance);
  const activeModal = useGameStore((s) => s.activeModal);
  const photoMode = useGameStore((s) => s.photoMode);
  const setCurrentBiome = useGameStore((s) => s.setCurrentBiome);
  const setNearestInteractable = useGameStore((s) => s.setNearestInteractable);
  const openVillagerDialogue = useGameStore((s) => s.openVillagerDialogue);
  const openCraftModal = useGameStore((s) => s.openCraftModal);
  const enterDecorMode = useGameStore((s) => s.enterDecorMode);
  const setActiveModal = useGameStore((s) => s.setActiveModal);
  const markMoved = useGameStore((s) => s.markMoved);

  const playerGroupRef = useRef<THREE.Group>(null);
  const leftFootRef = useRef<THREE.Mesh>(null);
  const rightFootRef = useRef<THREE.Mesh>(null);
  const gliderRef = useRef<THREE.Group>(null);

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
      camDistRef.current = THREE.MathUtils.clamp(camDistRef.current + e.deltaY * 0.008, 5.5, 22);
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

  // Keyboard bindings
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
      keysRef.current[e.code] = true;
      if (e.code === "KeyR" && useGameStore.getState().decorMode) {
        useGameStore.getState().rotateDecor();
      }
      if (e.code === "Escape") {
        const s = useGameStore.getState();
        if (s.activeModal) s.setActiveModal(null);
        else if (s.decorMode) s.exitDecorMode();
        else if (s.photoMode) s.exitPhotoMode();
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

  const triggerInteract = (target: InteractableTarget | null) => {
    if (!target) return;
    if (target.kind === "villager") openVillagerDialogue(target.id);
    else if (target.kind === "station") {
      if (target.id === "bakery") openCraftModal("bakery");
      else if (target.id === "workbench") openCraftModal("workbench");
      else setActiveModal("quests");
    } else if (target.kind === "cabin") {
      enterDecorMode(target.id);
    }
  };

  useFrame(({ clock }, rawDt) => {
    const dt = Math.min(rawDt, 0.05);
    const t = clock.getElapsedTime();

    // Title Screen slow scenic island orbit
    if (!started) {
      const orbitAngle = t * 0.12;
      camera.position.set(
        Math.sin(orbitAngle) * 34,
        15.5 + Math.sin(t * 0.25) * 1.4,
        Math.cos(orbitAngle) * 34,
      );
      camera.lookAt(0, 3.2, 0);
      return;
    }

    const keys = keysRef.current;
    const modalBlocking = activeModal !== null;

    // Keyboard camera orbit with Q / C
    if (!modalBlocking) {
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

      const speed = glidingRef.current ? 9.6 : 7.6;
      playerPosRef.current.x += worldX * speed * dt;
      playerPosRef.current.z += worldZ * speed * dt;

      const targetYaw = Math.atan2(worldX, worldZ);
      let diff = targetYaw - playerYawRef.current;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;
      playerYawRef.current += diff * Math.min(1, dt * 12);
      walkPhaseRef.current += dt * 13;
    }

    // World bounds & obstacle sliding
    playerPosRef.current.x = THREE.MathUtils.clamp(playerPosRef.current.x, -42, 42);
    playerPosRef.current.z = THREE.MathUtils.clamp(playerPosRef.current.z, -42, 42);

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

    // Pier walkable deck height support
    let groundY = getTerrainHeight(playerPosRef.current.x, playerPosRef.current.z);
    if (
      Math.abs(playerPosRef.current.x) < 1.65 &&
      playerPosRef.current.z > 22.4 &&
      playerPosRef.current.z < 35.2
    ) {
      groundY = Math.max(groundY, 0.94);
    }
    const floorY = Math.max(groundY, WATER_LEVEL - 0.18);

    // Jump & Leaf Glider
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

    const wasGliding = glidingRef.current;
    glidingRef.current = !groundedRef.current && velYRef.current < 0.2 && spaceHeld;
    if (glidingRef.current && !wasGliding) {
      cozyAudio.playGlide();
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

    // Apply transform to player mesh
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
      if (gliderRef.current) {
        gliderRef.current.visible = glidingRef.current;
        if (glidingRef.current) {
          gliderRef.current.rotation.z = Math.sin(t * 6) * 0.07;
        }
      }
    }

    // Update Biome pill
    setCurrentBiome(getBiomeAt(playerPosRef.current.x, playerPosRef.current.z));

    // Proximity scan for nearest interactable
    let best: InteractableTarget | null = null;
    for (const v of VILLAGER_LIST) {
      const d = Math.hypot(
        playerPosRef.current.x - v.homePos[0],
        playerPosRef.current.z - v.homePos[2],
      );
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

    const prev = nearestRef.current;
    if (prev?.kind !== best?.kind || prev?.id !== best?.id) {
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
      {/* Feet */}
      <mesh ref={leftFootRef} position={[-0.18, 0.14, 0]} castShadow>
        <sphereGeometry args={[0.14, 10, 10]} />
        <meshStandardMaterial color={appearance.furColor} />
      </mesh>
      <mesh ref={rightFootRef} position={[0.18, 0.14, 0]} castShadow>
        <sphereGeometry args={[0.14, 10, 10]} />
        <meshStandardMaterial color={appearance.furColor} />
      </mesh>
      {/* Chibi Torso */}
      <mesh position={[0, 0.52, 0]} castShadow>
        <capsuleGeometry args={[0.32, 0.34, 8, 14]} />
        <meshStandardMaterial color={appearance.furColor} roughness={0.78} />
      </mesh>
      {/* Adventurer Backpack */}
      <mesh position={[0, 0.56, -0.3]} castShadow>
        <boxGeometry args={[0.42, 0.44, 0.24]} />
        <meshStandardMaterial color="#b9855a" roughness={0.85} />
      </mesh>
      {/* Scarf */}
      <mesh position={[0, 0.84, 0]} rotation={[Math.PI / 2, 0, 0]} castShadow>
        <torusGeometry args={[0.29, 0.085, 8, 16]} />
        <meshStandardMaterial color={appearance.scarfColor} roughness={0.7} />
      </mesh>
      {/* Head */}
      <mesh position={[0, 1.2, 0]} castShadow>
        <sphereGeometry args={[0.41, 16, 16]} />
        <meshStandardMaterial color={appearance.furColor} roughness={0.78} />
      </mesh>
      {/* Eyes + Blush */}
      {[-0.14, 0.14].map((ex) => (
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
      ))}
      {/* Species Ears */}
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

      {/* Giant Pastel Leaf Glider (visible when gliding!) */}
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
