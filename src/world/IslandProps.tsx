import { useMemo, useRef } from "react";
import { useFrame, type ThreeEvent } from "@react-three/fiber";
import * as THREE from "three";
import { useCustomAsset } from "./CustomAssetLoader";
import {
  CABIN_PLOTS,
  CLOUD_JUMP_PADS,
  FAST_TRAVEL_SIGNPOSTS,
  FISHING_SPOTS,
  GLIDE_RINGS,
  STATION_LOCATIONS,
  STORY_BELLS,
  WATER_LEVEL,
  getTerrainHeight,
} from "./terrain";
import { glideTriggerRef } from "./sharedRefs";
import { useGameStore } from "../store/useGameStore";
import { cozyAudio } from "../services/audio";
import type { FurnitureMeshType, PlacedFurniture } from "../types/game";

function PalmTree({
  position,
  rotation = 0,
  useCustomModel = true,
}: {
  position: [number, number, number];
  rotation?: number;
  useCustomModel?: boolean;
}) {
  const custom = useCustomAsset("palm_tree", useCustomModel);
  if (useCustomModel && custom) {
    return <primitive object={custom} position={position} rotation={[0, rotation, 0]} />;
  }
  return (
    <group position={position} rotation={[0, rotation, 0]}>
      <mesh position={[0, 1.3, 0]} rotation={[0.08, 0, 0.07]} castShadow>
        <cylinderGeometry args={[0.16, 0.28, 2.7, 8]} />
        <meshStandardMaterial color="#b9875c" roughness={0.9} />
      </mesh>
      <group position={[0.2, 2.6, 0.15]}>
        {[0, 1, 2, 3, 4].map((i) => (
          <mesh
            key={i}
            rotation={[0.45, (i * Math.PI * 2) / 5, 0.1]}
            position={[Math.sin((i * Math.PI * 2) / 5) * 0.75, 0.1, Math.cos((i * Math.PI * 2) / 5) * 0.75]}
            castShadow
          >
            <boxGeometry args={[0.55, 0.08, 1.65]} />
            <meshStandardMaterial color="#67c77c" roughness={0.75} />
          </mesh>
        ))}
        {/* Coconuts */}
        {[0, 2.1, 4.2].map((a, idx) => (
          <mesh key={idx} position={[Math.cos(a) * 0.25, -0.18, Math.sin(a) * 0.25]} castShadow>
            <sphereGeometry args={[0.15, 10, 10]} />
            <meshStandardMaterial color="#8f5f3c" roughness={0.85} />
          </mesh>
        ))}
      </group>
    </group>
  );
}

function PuffTree({
  position,
  canopyColor = "#85d68a",
  scale = 1,
  slotId,
  useCustomModel = true,
}: {
  position: [number, number, number];
  canopyColor?: string;
  scale?: number;
  slotId?: string;
  useCustomModel?: boolean;
}) {
  const custom = useCustomAsset(slotId ?? "sakura_tree", useCustomModel && canopyColor === "#f9b4c9");
  if (useCustomModel && custom && canopyColor === "#f9b4c9") {
    return <primitive object={custom} position={position} scale={scale} />;
  }
  return (
    <group position={position} scale={scale}>
      <mesh position={[0, 1.0, 0]} castShadow>
        <cylinderGeometry args={[0.18, 0.28, 2.0, 8]} />
        <meshStandardMaterial color="#9e7453" roughness={0.9} />
      </mesh>
      <mesh position={[0, 2.3, 0]} castShadow>
        <sphereGeometry args={[1.15, 14, 14]} />
        <meshStandardMaterial color={canopyColor} roughness={0.85} />
      </mesh>
      <mesh position={[0.62, 2.05, 0.35]} castShadow>
        <sphereGeometry args={[0.72, 12, 12]} />
        <meshStandardMaterial color={canopyColor} roughness={0.85} />
      </mesh>
      <mesh position={[-0.58, 2.1, -0.3]} castShadow>
        <sphereGeometry args={[0.78, 12, 12]} />
        <meshStandardMaterial color={canopyColor} roughness={0.85} />
      </mesh>
    </group>
  );
}

function BakeryCottage() {
  const custom = useCustomAsset("bakery");
  const openCraftModal = useGameStore((s) => s.openCraftModal);
  const timeOfDay = useGameStore((s) => s.timeOfDay);
  const smokeRef = useRef<THREE.Group>(null);

  useFrame(({ clock }) => {
    const t = clock.getElapsedTime();
    if (smokeRef.current) {
      smokeRef.current.children.forEach((puff, idx) => {
        const phase = (t * 0.45 + idx * 0.33) % 1;
        puff.position.y = 3.95 + phase * 1.9;
        puff.position.x = -1.25 + Math.sin(t + idx) * 0.18;
        puff.scale.setScalar(Math.max(0.05, 0.22 + phase * 0.35));
      });
    }
  });

  if (custom) {
    return (
      <group
        position={[-8.5, 2.2, -2.5]}
        onClick={(e) => {
          e.stopPropagation();
          openCraftModal("bakery");
        }}
      >
        <primitive object={custom} />
      </group>
    );
  }

  return (
    <group
      position={[-8.5, 2.2, -2.5]}
      onClick={(e) => {
        e.stopPropagation();
        openCraftModal("bakery");
      }}
    >
      {/* Cream cottage walls */}
      <mesh position={[0, 1.35, 0]} castShadow receiveShadow>
        <boxGeometry args={[4.0, 2.7, 3.4]} />
        <meshStandardMaterial color="#fff4e4" roughness={0.8} />
      </mesh>
      {/* Coral sloped roof */}
      <mesh position={[0, 3.15, 0]} rotation={[0, Math.PI / 4, 0]} castShadow>
        <coneGeometry args={[3.25, 1.65, 4]} />
        <meshStandardMaterial color="#ee7868" roughness={0.72} />
      </mesh>
      {/* Chimney */}
      <mesh position={[-1.25, 3.4, -0.7]} castShadow>
        <boxGeometry args={[0.55, 1.1, 0.55]} />
        <meshStandardMaterial color="#d4967e" roughness={0.85} />
      </mesh>
      {/* Chimney smoke */}
      <group ref={smokeRef} position={[0, 0, -0.7]}>
        {[0, 1, 2].map((i) => (
          <mesh key={i} position={[-1.25, 4.1, 0]}>
            <sphereGeometry args={[0.25, 10, 10]} />
            <meshStandardMaterial color="#fff8f2" transparent opacity={0.45} depthWrite={false} />
          </mesh>
        ))}
      </group>
      {/* Front Door & Glowing Windows */}
      <mesh position={[0, 0.85, 1.72]}>
        <boxGeometry args={[0.95, 1.7, 0.08]} />
        <meshStandardMaterial color="#a76e4a" roughness={0.85} />
      </mesh>
      {[-1.15, 1.15].map((wx) => (
        <mesh key={wx} position={[wx, 1.45, 1.72]}>
          <boxGeometry args={[0.72, 0.72, 0.08]} />
          <meshStandardMaterial
            color="#ffe599"
            emissive="#ffbe55"
            emissiveIntensity={timeOfDay === "starlight" ? 1.2 : 0.4}
          />
        </mesh>
      ))}
      {/* Striped Coral Awning */}
      <mesh position={[0, 1.95, 2.15]} rotation={[0.38, 0, 0]} castShadow>
        <boxGeometry args={[3.6, 0.14, 1.0]} />
        <meshStandardMaterial color="#f89b8d" roughness={0.7} />
      </mesh>
      {/* Interactive Counter Pad */}
      <mesh position={[2.7, 0.55, 0]} castShadow>
        <boxGeometry args={[1.1, 1.1, 1.4]} />
        <meshStandardMaterial color="#e8b888" roughness={0.85} />
      </mesh>
      <mesh position={[2.7, 1.16, 0.2]} castShadow>
        <cylinderGeometry args={[0.28, 0.34, 0.2, 12]} />
        <meshStandardMaterial color="#f26b82" />
      </mesh>
    </group>
  );
}

function CraftGazebo() {
  const custom = useCustomAsset("craft_gazebo");
  const openCraftModal = useGameStore((s) => s.openCraftModal);
  const timeOfDay = useGameStore((s) => s.timeOfDay);

  if (custom) {
    return (
      <group
        position={[8.5, 2.2, -1.5]}
        onClick={(e) => {
          e.stopPropagation();
          openCraftModal("workbench");
        }}
      >
        <primitive object={custom} />
      </group>
    );
  }

  return (
    <group
      position={[8.5, 2.2, -1.5]}
      onClick={(e) => {
        e.stopPropagation();
        openCraftModal("workbench");
      }}
    >
      {/* Wooden Deck */}
      <mesh position={[0, 0.12, 0]} receiveShadow castShadow>
        <cylinderGeometry args={[2.1, 2.2, 0.24, 8]} />
        <meshStandardMaterial color="#d29f6d" roughness={0.85} />
      </mesh>
      {/* 4 Posts */}
      {[
        [-1.3, -1.3],
        [1.3, -1.3],
        [-1.3, 1.3],
        [1.3, 1.3],
      ].map(([px, pz], idx) => (
        <mesh key={idx} position={[px, 1.35, pz]} castShadow>
          <cylinderGeometry args={[0.1, 0.1, 2.3, 8]} />
          <meshStandardMaterial color="#9e6d44" roughness={0.85} />
        </mesh>
      ))}
      {/* Mint Pagoda Roof */}
      <mesh position={[0, 2.9, 0]} castShadow>
        <coneGeometry args={[2.55, 1.25, 8]} />
        <meshStandardMaterial color="#5bb88a" roughness={0.75} />
      </mesh>
      {/* Workbench facing plaza */}
      <group position={[-2.1, 0, 0]}>
        <mesh position={[0, 0.52, 0]} castShadow>
          <boxGeometry args={[1.2, 0.9, 1.8]} />
          <meshStandardMaterial color="#c88d55" roughness={0.85} />
        </mesh>
        <mesh position={[0, 1.02, 0.3]} castShadow>
          <boxGeometry args={[0.6, 0.1, 0.45]} />
          <meshStandardMaterial color="#87d9f2" />
        </mesh>
        <mesh position={[0, 1.15, -0.45]}>
          <sphereGeometry args={[0.18, 10, 10]} />
          <meshStandardMaterial
            color="#ffd15c"
            emissive="#ffae34"
            emissiveIntensity={timeOfDay === "starlight" ? 1.1 : 0.35}
          />
        </mesh>
      </group>
    </group>
  );
}

function MochiPlazaFountain({ isStarlight }: { isStarlight: boolean }) {
  const custom = useCustomAsset("fountain");
  const waterRef = useRef<THREE.Mesh>(null);
  const starRef = useRef<THREE.Mesh>(null);

  useFrame(({ clock }) => {
    const t = clock.getElapsedTime();
    if (waterRef.current) {
      waterRef.current.rotation.y = t * 0.45;
      waterRef.current.position.y = 0.34 + Math.sin(t * 2.4) * 0.02;
    }
    if (starRef.current) {
      starRef.current.rotation.y = -t * 1.1;
      starRef.current.position.y = 1.98 + Math.sin(t * 2.0) * 0.08;
    }
  });

  if (custom) {
    return <primitive object={custom} position={[0, 2.2, 2.0]} />;
  }

  return (
    <group position={[0, 2.2, 2.0]}>
      <mesh position={[0, 0.18, 0]} receiveShadow castShadow>
        <cylinderGeometry args={[1.65, 1.82, 0.36, 18]} />
        <meshStandardMaterial color="#fff1e3" roughness={0.82} />
      </mesh>
      <mesh position={[0, 0.34, 0]} rotation={[-Math.PI / 2, 0, 0]} ref={waterRef}>
        <circleGeometry args={[1.42, 20]} />
        <meshStandardMaterial
          color="#7be0eb"
          emissive="#4dc7d8"
          emissiveIntensity={isStarlight ? 0.35 : 0.15}
          roughness={0.22}
          metalness={0.12}
        />
      </mesh>
      <mesh position={[0, 0.72, 0]} castShadow>
        <cylinderGeometry args={[0.32, 0.45, 0.9, 12]} />
        <meshStandardMaterial color="#f5d9c6" roughness={0.8} />
      </mesh>
      <mesh position={[0, 1.18, 0]} castShadow>
        <cylinderGeometry args={[0.72, 0.45, 0.2, 14]} />
        <meshStandardMaterial color="#fff1e3" roughness={0.78} />
      </mesh>
      <mesh position={[0, 1.48, 0]} castShadow>
        <cylinderGeometry args={[0.16, 0.24, 0.55, 10]} />
        <meshStandardMaterial color="#ffd7a8" roughness={0.72} />
      </mesh>
      <mesh ref={starRef} position={[0, 1.98, 0]}>
        <octahedronGeometry args={[0.26, 0]} />
        <meshStandardMaterial
          color="#ffe07d"
          emissive="#ffca45"
          emissiveIntensity={isStarlight ? 1.3 : 0.5}
          roughness={0.25}
          metalness={0.2}
        />
      </mesh>
      {isStarlight && <pointLight position={[0, 2.2, 0]} color="#ffe18c" intensity={2.4} distance={10} />}
    </group>
  );
}

function SunbeamLighthouse() {
  const custom = useCustomAsset("lighthouse");
  const beaconRef = useRef<THREE.Group>(null);
  const timeOfDay = useGameStore((s) => s.timeOfDay);

  useFrame((_, dt) => {
    if (beaconRef.current) {
      beaconRef.current.rotation.y += dt * 1.4;
    }
  });

  if (custom) {
    return <primitive object={custom} position={[21, 2.75, 18]} />;
  }

  return (
    <group position={[21, 2.75, 18]}>
      {/* Base */}
      <mesh position={[0, 0.6, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[1.7, 1.95, 1.2, 16]} />
        <meshStandardMaterial color="#f7f0e3" roughness={0.85} />
      </mesh>
      {/* Alternating coral & cream tower bands */}
      {[0, 1, 2, 3].map((band) => (
        <mesh key={band} position={[0, 1.9 + band * 1.35, 0]} castShadow>
          <cylinderGeometry args={[1.35 - band * 0.14, 1.48 - band * 0.14, 1.35, 16]} />
          <meshStandardMaterial color={band % 2 === 0 ? "#ee7868" : "#fff7eb"} roughness={0.75} />
        </mesh>
      ))}
      {/* Lantern Gallery */}
      <mesh position={[0, 6.8, 0]} castShadow>
        <cylinderGeometry args={[1.15, 1.0, 0.25, 16]} />
        <meshStandardMaterial color="#4b3832" />
      </mesh>
      <group ref={beaconRef} position={[0, 7.35, 0]}>
        <mesh>
          <cylinderGeometry args={[0.68, 0.68, 0.9, 12]} />
          <meshStandardMaterial
            color="#ffe580"
            emissive="#ffcb47"
            emissiveIntensity={timeOfDay === "starlight" ? 1.8 : 0.7}
          />
        </mesh>
        {timeOfDay !== "morning" && (
          <pointLight color="#ffd266" intensity={4.5} distance={18} decay={1.6} />
        )}
      </group>
      <mesh position={[0, 8.15, 0]} castShadow>
        <coneGeometry args={[1.05, 0.9, 16]} />
        <meshStandardMaterial color="#ee7868" />
      </mesh>
    </group>
  );
}

function ObservatoryGazebo() {
  const custom = useCustomAsset("observatory");
  const timeOfDay = useGameStore((s) => s.timeOfDay);

  if (custom) {
    return (
      <group position={[21.8, 11.2, -20.2]}>
        <primitive object={custom} />
        {timeOfDay === "starlight" && (
          <pointLight position={[0, 2.1, 0]} color="#c9b4ff" intensity={3.5} distance={12} />
        )}
      </group>
    );
  }

  return (
    <group position={[21.8, 11.2, -20.2]}>
      <mesh position={[0, 0.15, 0]} receiveShadow castShadow>
        <cylinderGeometry args={[1.85, 2.0, 0.3, 12]} />
        <meshStandardMaterial color="#e8dff5" roughness={0.85} />
      </mesh>
      {[0, 1, 2, 3].map((i) => {
        const a = (i * Math.PI) / 2 + Math.PI / 4;
        return (
          <mesh key={i} position={[Math.cos(a) * 1.4, 1.35, Math.sin(a) * 1.4]} castShadow>
            <cylinderGeometry args={[0.09, 0.09, 2.3, 8]} />
            <meshStandardMaterial color="#b39cd0" />
          </mesh>
        );
      })}
      <mesh position={[0, 2.8, 0]} castShadow>
        <coneGeometry args={[2.25, 1.2, 12]} />
        <meshStandardMaterial color="#8d72d9" roughness={0.7} />
      </mesh>
      {/* Brass Telescope */}
      <group position={[-0.4, 0.95, 0.3]} rotation={[-0.55, 0.6, 0]}>
        <mesh castShadow>
          <cylinderGeometry args={[0.12, 0.18, 1.15, 10]} />
          <meshStandardMaterial color="#e6be67" metalness={0.5} roughness={0.35} />
        </mesh>
      </group>
      {timeOfDay === "starlight" && (
        <pointLight position={[0, 2.1, 0]} color="#c9b4ff" intensity={3.5} distance={12} />
      )}
    </group>
  );
}

function QuestBulletinBoard() {
  const setActiveModal = useGameStore((s) => s.setActiveModal);
  return (
    <group
      position={STATION_LOCATIONS.quest_board}
      rotation={[0, -0.4, 0]}
      onClick={(e) => {
        e.stopPropagation();
        setActiveModal("quests");
      }}
    >
      {[-0.65, 0.65].map((px) => (
        <mesh key={px} position={[px, 0.75, 0]} castShadow>
          <cylinderGeometry args={[0.08, 0.08, 1.5, 8]} />
          <meshStandardMaterial color="#8f6342" />
        </mesh>
      ))}
      <mesh position={[0, 1.15, 0]} castShadow>
        <boxGeometry args={[1.7, 1.1, 0.14]} />
        <meshStandardMaterial color="#d29f6d" roughness={0.85} />
      </mesh>
      <mesh position={[0, 1.78, 0]} castShadow>
        <boxGeometry args={[1.95, 0.18, 0.35]} />
        <meshStandardMaterial color="#ee7868" />
      </mesh>
      {/* Pinned pastel notes */}
      {[-0.45, 0.05, 0.48].map((nx, idx) => (
        <mesh key={idx} position={[nx, 1.18 + (idx % 2) * 0.12, 0.09]}>
          <boxGeometry args={[0.36, 0.44, 0.02]} />
          <meshStandardMaterial color={["#fff3b0", "#ffd6e0", "#c8f4e2"][idx]} />
        </mesh>
      ))}
    </group>
  );
}

function FurnitureMesh({
  type,
  isStarlight,
}: {
  type: FurnitureMeshType;
  isStarlight: boolean;
}) {
  switch (type) {
    case "driftwood_lantern":
      return (
        <group>
          <mesh position={[0, 0.45, 0]} castShadow>
            <cylinderGeometry args={[0.09, 0.14, 0.9, 8]} />
            <meshStandardMaterial color="#b98a5f" roughness={0.9} />
          </mesh>
          <mesh position={[0, 1.02, 0]} castShadow>
            <cylinderGeometry args={[0.24, 0.24, 0.36, 8]} />
            <meshStandardMaterial
              color="#ffe28c"
              emissive="#ffb648"
              emissiveIntensity={isStarlight ? 1.4 : 0.45}
            />
          </mesh>
          <mesh position={[0, 1.28, 0]} castShadow>
            <coneGeometry args={[0.32, 0.22, 8]} />
            <meshStandardMaterial color="#8f6342" />
          </mesh>
          {isStarlight && <pointLight position={[0, 1.1, 0]} color="#ffcb70" intensity={2.2} distance={7} />}
        </group>
      );
    case "shell_windchime":
      return (
        <group>
          <mesh position={[0, 0.85, 0]} castShadow>
            <cylinderGeometry args={[0.05, 0.08, 1.7, 8]} />
            <meshStandardMaterial color="#c49468" />
          </mesh>
          <mesh position={[0.25, 1.65, 0]} rotation={[0, 0, Math.PI / 2]}>
            <cylinderGeometry args={[0.04, 0.04, 0.6, 8]} />
            <meshStandardMaterial color="#c49468" />
          </mesh>
          {[-0.14, 0, 0.14].map((offset, idx) => (
            <mesh key={idx} position={[0.32 + offset, 1.25 - idx * 0.06, 0]} castShadow>
              <coneGeometry args={[0.08, 0.22, 8]} />
              <meshStandardMaterial color={["#ff9e8e", "#a2e8f5", "#ffe49e"][idx]} />
            </mesh>
          ))}
        </group>
      );
    case "sakura_rug":
      return (
        <group>
          <mesh position={[0, 0.03, 0]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
            <circleGeometry args={[1.05, 24]} />
            <meshStandardMaterial color="#f7a8c4" roughness={0.95} />
          </mesh>
          <mesh position={[0, 0.04, 0]} rotation={[-Math.PI / 2, 0, 0]}>
            <circleGeometry args={[0.42, 16]} />
            <meshStandardMaterial color="#fff3b0" roughness={0.95} />
          </mesh>
        </group>
      );
    case "cozy_armchair":
      return (
        <group>
          <mesh position={[0, 0.28, 0]} castShadow receiveShadow>
            <boxGeometry args={[0.92, 0.42, 0.84]} />
            <meshStandardMaterial color="#f48c78" roughness={0.85} />
          </mesh>
          <mesh position={[0, 0.64, -0.3]} castShadow>
            <boxGeometry args={[0.92, 0.58, 0.26]} />
            <meshStandardMaterial color="#f48c78" roughness={0.85} />
          </mesh>
          <mesh position={[-0.42, 0.46, 0]} castShadow>
            <boxGeometry args={[0.2, 0.36, 0.78]} />
            <meshStandardMaterial color="#ee7868" roughness={0.85} />
          </mesh>
          <mesh position={[0.42, 0.46, 0]} castShadow>
            <boxGeometry args={[0.2, 0.36, 0.78]} />
            <meshStandardMaterial color="#ee7868" roughness={0.85} />
          </mesh>
          <mesh position={[0, 0.48, 0.06]} castShadow>
            <boxGeometry args={[0.62, 0.16, 0.58]} />
            <meshStandardMaterial color="#fff5e0" roughness={0.9} />
          </mesh>
        </group>
      );
    case "starlight_telescope":
      return (
        <group>
          <mesh position={[0, 0.45, 0]} castShadow>
            <cylinderGeometry args={[0.06, 0.28, 0.9, 6]} />
            <meshStandardMaterial color="#7a543e" />
          </mesh>
          <mesh position={[0, 0.95, 0]} rotation={[-0.55, 0, 0]} castShadow>
            <cylinderGeometry args={[0.1, 0.16, 0.95, 10]} />
            <meshStandardMaterial color="#e6be67" metalness={0.5} roughness={0.35} />
          </mesh>
        </group>
      );
    case "picnic_table":
      return <PicnicTableFurniture />;
    case "blossom_pergola":
      return <BlossomPergolaFurniture isStarlight={isStarlight} />;
    case "hot_tub":
      return <HotTubFurniture isStarlight={isStarlight} />;
    case "mochi_plushie":
      return <MochiPlushieFurniture />;
    case "starlight_trophy":
      return <StarlightTrophyFurniture isStarlight={isStarlight} />;
  }
}

function PicnicTableFurniture() {
  const custom = useCustomAsset("picnic_table");
  if (custom) return <primitive object={custom} />;
  return (
    <group>
      <mesh position={[0, 0.58, 0]} castShadow receiveShadow>
        <boxGeometry args={[1.35, 0.08, 0.78]} />
        <meshStandardMaterial color="#d99f6c" roughness={0.82} />
      </mesh>
      <mesh position={[0, 0.63, 0]}>
        <boxGeometry args={[0.52, 0.02, 0.8]} />
        <meshStandardMaterial color="#f9b4c9" roughness={0.88} />
      </mesh>
      {[-0.52, 0.52].map((bz) => (
        <mesh key={bz} position={[0, 0.34, bz]} castShadow receiveShadow>
          <boxGeometry args={[1.25, 0.06, 0.24]} />
          <meshStandardMaterial color="#c98e59" roughness={0.84} />
        </mesh>
      ))}
      {[-0.48, 0.48].map((lx) => (
        <mesh key={lx} position={[lx, 0.28, 0]} rotation={[0.35, 0, 0]} castShadow>
          <boxGeometry args={[0.08, 0.58, 0.08]} />
          <meshStandardMaterial color="#9e6d44" />
        </mesh>
      ))}
      <mesh position={[0.14, 0.72, 0.05]} castShadow>
        <cylinderGeometry args={[0.08, 0.06, 0.14, 10]} />
        <meshStandardMaterial color="#ffffff" roughness={0.35} />
      </mesh>
      <mesh position={[-0.14, 0.67, -0.05]}>
        <cylinderGeometry args={[0.12, 0.1, 0.04, 12]} />
        <meshStandardMaterial color="#fff3b0" />
      </mesh>
    </group>
  );
}

function BlossomPergolaFurniture({ isStarlight }: { isStarlight: boolean }) {
  const custom = useCustomAsset("blossom_pergola");
  if (custom) return <primitive object={custom} />;
  return (
    <group>
      {[
        [-0.78, -0.58],
        [0.78, -0.58],
        [-0.78, 0.58],
        [0.78, 0.58],
      ].map(([px, pz], i) => (
        <mesh key={i} position={[px, 0.88, pz]} castShadow>
          <cylinderGeometry args={[0.065, 0.075, 1.76, 8]} />
          <meshStandardMaterial color="#fff2e6" roughness={0.78} />
        </mesh>
      ))}
      {[-0.55, 0, 0.55].map((rz, idx) => (
        <mesh key={idx} position={[0, 1.78, rz]} castShadow>
          <boxGeometry args={[1.82, 0.08, 0.1]} />
          <meshStandardMaterial color="#c9956b" roughness={0.82} />
        </mesh>
      ))}
      {[-0.65, 0.65].map((bx, i) => (
        <mesh key={i} position={[bx, 1.88, (i === 0 ? -0.25 : 0.25)]} castShadow>
          <sphereGeometry args={[0.36, 12, 10]} />
          <meshStandardMaterial color="#f9b4c9" roughness={0.85} />
        </mesh>
      ))}
      <mesh position={[0, 1.48, 0]}>
        <sphereGeometry args={[0.13, 10, 10]} />
        <meshStandardMaterial
          color="#ffe694"
          emissive="#ffbd4a"
          emissiveIntensity={isStarlight ? 1.4 : 0.45}
        />
      </mesh>
    </group>
  );
}

function HotTubFurniture({ isStarlight }: { isStarlight: boolean }) {
  const custom = useCustomAsset("hot_tub");
  if (custom) return <primitive object={custom} />;
  return (
    <group>
      <mesh position={[0, 0.34, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[0.92, 0.96, 0.68, 16]} />
        <meshStandardMaterial color="#c78b59" roughness={0.84} />
      </mesh>
      <mesh position={[0, 0.64, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <circleGeometry args={[0.8, 18]} />
        <meshStandardMaterial
          color="#79e0eb"
          emissive="#58d0df"
          emissiveIntensity={isStarlight ? 0.55 : 0.2}
          roughness={0.18}
        />
      </mesh>
      <mesh position={[0.28, 0.69, 0.14]}>
        <sphereGeometry args={[0.12, 10, 10]} />
        <meshStandardMaterial color="#ffd86b" roughness={0.45} />
      </mesh>
      <mesh position={[-0.25, 0.68, -0.2]}>
        <sphereGeometry args={[0.09, 10, 10]} />
        <meshStandardMaterial color="#ff9e8e" roughness={0.5} />
      </mesh>
    </group>
  );
}

function MochiPlushieFurniture() {
  const custom = useCustomAsset("mochi_plushie");
  if (custom) return <primitive object={custom} />;
  return (
    <group>
      <mesh position={[0, 0.34, 0]} castShadow>
        <sphereGeometry args={[0.38, 14, 14]} />
        <meshStandardMaterial color="#fff9f2" roughness={0.85} />
      </mesh>
      <mesh position={[0, 0.7, 0.04]} castShadow>
        <sphereGeometry args={[0.34, 14, 14]} />
        <meshStandardMaterial color="#fff9f2" roughness={0.85} />
      </mesh>
      {[-0.32, 0.32].map((ex, i) => (
        <mesh key={i} position={[ex, 0.64, 0.02]} rotation={[0, 0, i === 0 ? 0.35 : -0.35]} castShadow>
          <capsuleGeometry args={[0.09, 0.28, 6, 10]} />
          <meshStandardMaterial color="#d8f0ff" roughness={0.82} />
        </mesh>
      ))}
      <mesh position={[0, 0.46, 0.3]}>
        <sphereGeometry args={[0.07, 8, 8]} />
        <meshStandardMaterial color="#ffd76b" emissive="#ffb838" emissiveIntensity={0.25} />
      </mesh>
    </group>
  );
}

function StarlightTrophyFurniture({ isStarlight }: { isStarlight: boolean }) {
  const starRef = useRef<THREE.Mesh>(null);
  useFrame(({ clock }) => {
    if (starRef.current) {
      starRef.current.rotation.y = clock.getElapsedTime() * 1.3;
    }
  });
  return (
    <group>
      <mesh position={[0, 0.25, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[0.34, 0.42, 0.5, 10]} />
        <meshStandardMaterial color="#f5ece3" roughness={0.65} />
      </mesh>
      <mesh position={[0, 0.55, 0]} castShadow>
        <cylinderGeometry args={[0.22, 0.26, 0.14, 10]} />
        <meshStandardMaterial color="#e6be67" metalness={0.45} roughness={0.3} />
      </mesh>
      <mesh ref={starRef} position={[0, 0.96, 0]} castShadow>
        <octahedronGeometry args={[0.28, 0]} />
        <meshStandardMaterial
          color="#ffe07d"
          emissive="#ffca45"
          emissiveIntensity={isStarlight ? 1.25 : 0.45}
          metalness={0.35}
          roughness={0.22}
        />
      </mesh>
    </group>
  );
}

function CabinPlotMesh({
  plot,
  placedItems,
}: {
  plot: (typeof CABIN_PLOTS)[number];
  placedItems: PlacedFurniture[];
}) {
  const decorMode = useGameStore((s) => s.decorMode);
  const decorPlotId = useGameStore((s) => s.decorPlotId);
  const selectedFurnitureId = useGameStore((s) => s.selectedFurnitureId);
  const placeFurniture = useGameStore((s) => s.placeFurniture);
  const removeFurniture = useGameStore((s) => s.removeFurniture);
  const enterDecorMode = useGameStore((s) => s.enterDecorMode);
  const timeOfDay = useGameStore((s) => s.timeOfDay);

  const isEditingThis = decorMode && decorPlotId === plot.id;

  const handleDeckClick = (e: ThreeEvent<MouseEvent>) => {
    e.stopPropagation();
    if (!decorMode) {
      enterDecorMode(plot.id);
      return;
    }
    if (decorPlotId !== plot.id) {
      enterDecorMode(plot.id);
      return;
    }
    if (!selectedFurnitureId) return;
    const p = e.point;
    const clampedX = THREE.MathUtils.clamp(
      p.x,
      plot.center[0] - plot.halfSize + 0.55,
      plot.center[0] + plot.halfSize - 0.55,
    );
    const clampedZ = THREE.MathUtils.clamp(
      p.z,
      plot.center[2] - plot.halfSize + 0.55,
      plot.center[2] + plot.halfSize - 0.55,
    );
    const ok = placeFurniture(selectedFurnitureId, plot.id, clampedX, plot.center[1] + 0.18, clampedZ);
    if (ok) cozyAudio.playPlace();
  };

  return (
    <group>
      {/* Timber Cabin Deck */}
      <mesh
        position={[plot.center[0], plot.center[1] + 0.08, plot.center[2]]}
        receiveShadow
        castShadow
        onClick={handleDeckClick}
      >
        <boxGeometry args={[plot.halfSize * 2, 0.2, plot.halfSize * 2]} />
        <meshStandardMaterial
          color={isEditingThis ? "#fff0c2" : "#e3ba88"}
          roughness={0.85}
          emissive={isEditingThis ? "#ffd166" : "#000000"}
          emissiveIntensity={isEditingThis ? 0.2 : 0}
        />
      </mesh>
      {/* Little cozy sign arch at back of deck */}
      <group position={[plot.center[0], plot.center[1] + 0.18, plot.center[2] - plot.halfSize + 0.2]}>
        {[-1.5, 1.5].map((cx) => (
          <mesh key={cx} position={[cx, 0.9, 0]} castShadow>
            <cylinderGeometry args={[0.09, 0.09, 1.8, 8]} />
            <meshStandardMaterial color="#a77248" />
          </mesh>
        ))}
        <mesh position={[0, 1.85, 0]} castShadow>
          <boxGeometry args={[3.4, 0.26, 0.32]} />
          <meshStandardMaterial color={plot.accentColor} />
        </mesh>
      </group>

      {/* Placed Furniture Items */}
      {placedItems.map((item) => {
        const meshType = (
          {
            driftwood_lantern: "driftwood_lantern",
            shell_windchime: "shell_windchime",
            sakura_rug: "sakura_rug",
            cozy_armchair: "cozy_armchair",
            starlight_telescope: "starlight_telescope",
            picnic_table: "picnic_table",
            blossom_pergola: "blossom_pergola",
            hot_tub: "hot_tub",
            mochi_plushie: "mochi_plushie",
            starlight_trophy: "starlight_trophy",
          } as Record<string, FurnitureMeshType>
        )[item.itemId];
        if (!meshType) return null;

        return (
          <group
            key={item.uid}
            position={[item.x, item.y, item.z]}
            rotation={[0, item.rotationY, 0]}
            onClick={(e) => {
              if (decorMode) {
                e.stopPropagation();
                removeFurniture(item.uid);
                cozyAudio.playPickup();
              }
            }}
          >
            <FurnitureMesh type={meshType} isStarlight={timeOfDay === "starlight"} />
          </group>
        );
      })}
    </group>
  );
}

function SakuraSanctuaryArch({ isStarlight }: { isStarlight: boolean }) {
  const custom = useCustomAsset("sakura_arch");
  const y = useMemo(() => getTerrainHeight(-50, -38), []);
  if (custom) {
    return (
      <group position={[-50, y, -38]} rotation={[0, 0.72, 0]}>
        <primitive object={custom} />
      </group>
    );
  }
  return (
    <group position={[-50, y, -38]} rotation={[0, 0.72, 0]}>
      {[-1.55, 1.55].map((px) => (
        <mesh key={px} position={[px, 1.8, 0]} castShadow>
          <cylinderGeometry args={[0.18, 0.22, 3.6, 12]} />
          <meshStandardMaterial color="#f287aa" roughness={0.7} />
        </mesh>
      ))}
      <mesh position={[0, 3.55, 0]} castShadow>
        <boxGeometry args={[4.4, 0.28, 0.42]} />
        <meshStandardMaterial color="#e86f98" roughness={0.65} />
      </mesh>
      <mesh position={[0, 2.95, 0]} castShadow>
        <boxGeometry args={[3.5, 0.18, 0.26]} />
        <meshStandardMaterial color="#fff3eb" roughness={0.7} />
      </mesh>
      <mesh position={[0, 2.52, 0]} castShadow>
        <sphereGeometry args={[0.26, 14, 14]} />
        <meshStandardMaterial
          color="#ffe07d"
          emissive="#ffca45"
          emissiveIntensity={isStarlight ? 0.85 : 0.3}
          metalness={0.35}
          roughness={0.3}
        />
      </mesh>
      {[-2.2, 2.2].map((lx) => (
        <group key={lx} position={[lx, 0, 1.2]}>
          <mesh position={[0, 0.55, 0]} castShadow>
            <cylinderGeometry args={[0.1, 0.14, 1.1, 8]} />
            <meshStandardMaterial color="#e8dcd2" />
          </mesh>
          <mesh position={[0, 1.22, 0]}>
            <sphereGeometry args={[0.24, 10, 10]} />
            <meshStandardMaterial
              color="#ffd6e8"
              emissive="#ff9ec2"
              emissiveIntensity={isStarlight ? 1.1 : 0.4}
            />
          </mesh>
        </group>
      ))}
    </group>
  );
}

function AtollPicnicPavilion({ isStarlight }: { isStarlight: boolean }) {
  const custom = useCustomAsset("picnic_pavilion");
  const y = useMemo(() => getTerrainHeight(-43, 33), []);
  if (custom) {
    return (
      <group position={[-43, y, 33]} rotation={[0, -0.4, 0]}>
        <primitive object={custom} />
      </group>
    );
  }
  return (
    <group position={[-43, y, 33]} rotation={[0, -0.4, 0]}>
      <mesh position={[0, 0.04, 0]} receiveShadow>
        <boxGeometry args={[3.8, 0.08, 3.0]} />
        <meshStandardMaterial color="#ffd8e4" roughness={0.9} />
      </mesh>
      <mesh position={[0, 1.45, 0]} castShadow>
        <cylinderGeometry args={[0.07, 0.08, 2.9, 8]} />
        <meshStandardMaterial color="#fff5e8" />
      </mesh>
      <mesh position={[0, 2.85, 0]} castShadow>
        <coneGeometry args={[2.25, 0.85, 8]} />
        <meshStandardMaterial color="#f59e62" roughness={0.68} />
      </mesh>
      {[
        [-0.9, -0.6, "#7cc9f7"],
        [0.9, -0.6, "#a6e6b8"],
        [0, 0.75, "#ffe494"],
      ].map(([px, pz, col], i) => (
        <mesh key={i} position={[px as number, 0.16, pz as number]} castShadow>
          <boxGeometry args={[0.62, 0.18, 0.62]} />
          <meshStandardMaterial color={col as string} roughness={0.8} />
        </mesh>
      ))}
      <mesh position={[1.5, 0.25, 1.1]}>
        <sphereGeometry args={[0.22, 10, 10]} />
        <meshStandardMaterial
          color="#ffe085"
          emissive="#ffbc42"
          emissiveIntensity={isStarlight ? 1.0 : 0.3}
        />
      </mesh>
    </group>
  );
}

function StarfishCayLookout({ isStarlight }: { isStarlight: boolean }) {
  const y = useMemo(() => getTerrainHeight(0, 57), []);
  return (
    <group position={[0, y, 57]}>
      <mesh position={[0, 0.42, 0]} castShadow>
        <boxGeometry args={[2.2, 0.18, 0.72]} />
        <meshStandardMaterial color="#d8a26e" roughness={0.85} />
      </mesh>
      {[-0.85, 0.85].map((bx) => (
        <mesh key={bx} position={[bx, 0.2, 0]} castShadow>
          <boxGeometry args={[0.16, 0.42, 0.62]} />
          <meshStandardMaterial color="#9e6d44" />
        </mesh>
      ))}
      {[-1.7, 1.7].map((lx) => (
        <group key={lx} position={[lx, 0, -0.2]}>
          <mesh position={[0, 0.65, 0]} castShadow>
            <cylinderGeometry args={[0.07, 0.09, 1.3, 8]} />
            <meshStandardMaterial color="#9e6d44" />
          </mesh>
          <mesh position={[0, 1.38, 0]}>
            <sphereGeometry args={[0.22, 10, 10]} />
            <meshStandardMaterial
              color="#ffe296"
              emissive="#ffaa4d"
              emissiveIntensity={isStarlight ? 1.2 : 0.45}
            />
          </mesh>
        </group>
      ))}
    </group>
  );
}

function MoonriseGlideCourse({ isStarlight }: { isStarlight: boolean }) {
  const spireY = useMemo(() => getTerrainHeight(58, -26), []);
  const glideChallenge = useGameStore((s) => s.glideChallenge);
  const ringsRef = useRef<THREE.Group>(null);

  useFrame(({ clock }) => {
    const t = clock.getElapsedTime();
    if (ringsRef.current) {
      ringsRef.current.children.forEach((child, idx) => {
        const ringPos = GLIDE_RINGS[idx];
        if (!ringPos) return;
        child.position.y = ringPos[1] + Math.sin(t * 1.4 + idx * 0.9) * 0.22;
        if (glideChallenge.active && idx === glideChallenge.ringsCleared) {
          const pulse = 1.12 + Math.sin(t * 6.0) * 0.08;
          child.scale.setScalar(pulse);
        } else {
          child.scale.setScalar(1);
        }
      });
    }
  });

  return (
    <group>
      {/* Moonrise Glide Launch Arch at (58, spireY, -26) */}
      <group
        position={[58, spireY, -26]}
        rotation={[0, -0.5, 0]}
        onClick={(e) => {
          e.stopPropagation();
          glideTriggerRef.shouldStart = true;
          cozyAudio.playJump();
        }}
      >
        {[-1.5, 1.5].map((px) => (
          <mesh key={px} position={[px, 1.65, 0]} castShadow>
            <cylinderGeometry args={[0.16, 0.2, 3.3, 10]} />
            <meshStandardMaterial color="#b39cd0" roughness={0.75} />
          </mesh>
        ))}
        <mesh position={[0, 3.25, 0]} rotation={[Math.PI, 0, 0]} castShadow>
          <torusGeometry args={[1.5, 0.16, 10, 24, Math.PI]} />
          <meshStandardMaterial
            color={glideChallenge.active ? "#ffd768" : "#8e9cf8"}
            emissive={glideChallenge.active ? "#ffb636" : "#7c8ef7"}
            emissiveIntensity={glideChallenge.active ? 1.1 : isStarlight ? 0.85 : 0.3}
          />
        </mesh>
        {/* Glowing launch pedestal orb */}
        <mesh position={[0, 0.55, 0.9]}>
          <sphereGeometry args={[0.26, 12, 12]} />
          <meshStandardMaterial
            color="#ffe58c"
            emissive="#ffbf42"
            emissiveIntensity={isStarlight ? 1.2 : 0.55}
          />
        </mesh>
      </group>

      {/* Floating Pastel Cloud Rings descending toward Mochi Plaza */}
      <group ref={ringsRef}>
        {GLIDE_RINGS.map(([rx, ry, rz], idx) => {
          const isNext = glideChallenge.active && idx === glideChallenge.ringsCleared;
          const isCleared = glideChallenge.active && idx < glideChallenge.ringsCleared;
          const ringColor = isCleared ? "#82e3b0" : isNext ? "#ffe170" : idx % 2 === 0 ? "#9ecbff" : "#ffd0e2";
          const emissiveColor = isCleared ? "#47c485" : isNext ? "#ffb72b" : idx % 2 === 0 ? "#7cc9f7" : "#f79ec2";

          return (
            <group key={idx} position={[rx, ry, rz]} rotation={[0, -0.5, 0]}>
              <mesh>
                <torusGeometry args={[1.65, isNext ? 0.19 : 0.14, 12, 28]} />
                <meshStandardMaterial
                  color={ringColor}
                  emissive={emissiveColor}
                  emissiveIntensity={isNext ? 1.35 : isCleared ? 0.7 : isStarlight ? 0.9 : 0.35}
                  roughness={0.28}
                />
              </mesh>
            </group>
          );
        })}
      </group>
    </group>
  );
}

function SignpostNode({
  sign,
  isStarlight,
}: {
  sign: (typeof FAST_TRAVEL_SIGNPOSTS)[number];
  isStarlight: boolean;
}) {
  const custom = useCustomAsset("signpost");
  const setActiveModal = useGameStore((s) => s.setActiveModal);
  const groundY = useMemo(() => getTerrainHeight(sign.pos[0], sign.pos[2]), [sign.pos]);

  const handleOpen = (e: ThreeEvent<MouseEvent>) => {
    e.stopPropagation();
    cozyAudio.playDialogueBlip();
    setActiveModal("map");
  };

  if (custom) {
    return (
      <group position={[sign.pos[0], groundY, sign.pos[2]]} onClick={handleOpen}>
        <primitive object={custom} />
      </group>
    );
  }

  return (
    <group position={[sign.pos[0], groundY, sign.pos[2]]} onClick={handleOpen}>
      <mesh position={[0, 0.9, 0]} castShadow>
        <cylinderGeometry args={[0.09, 0.12, 1.8, 8]} />
        <meshStandardMaterial color="#8f6342" roughness={0.88} />
      </mesh>
      <mesh position={[0.16, 1.45, 0]} rotation={[0, 0.15, 0]} castShadow>
        <boxGeometry args={[0.92, 0.24, 0.1]} />
        <meshStandardMaterial color={sign.accentColor} roughness={0.75} />
      </mesh>
      <mesh position={[-0.14, 1.15, 0.04]} rotation={[0, -0.25, 0]} castShadow>
        <boxGeometry args={[0.78, 0.22, 0.1]} />
        <meshStandardMaterial color="#fff3e3" roughness={0.8} />
      </mesh>
      <mesh position={[0, 1.92, 0]}>
        <sphereGeometry args={[0.17, 10, 10]} />
        <meshStandardMaterial
          color={sign.accentColor}
          emissive={sign.accentColor}
          emissiveIntensity={isStarlight ? 1.15 : 0.45}
        />
      </mesh>
    </group>
  );
}

function FastTravelSignposts({ isStarlight }: { isStarlight: boolean }) {
  return (
    <group>
      {FAST_TRAVEL_SIGNPOSTS.map((sign) => (
        <SignpostNode key={sign.id} sign={sign} isStarlight={isStarlight} />
      ))}
    </group>
  );
}

function StoryBellShrineNode({
  bell,
  isStarlight,
}: {
  bell: (typeof STORY_BELLS)[number];
  isStarlight: boolean;
}) {
  const customLantern = useCustomAsset("star_lantern");
  const story = useGameStore((s) => s.story);
  const awakenStoryBell = useGameStore((s) => s.awakenStoryBell);
  const bellRef = useRef<THREE.Group>(null);
  const beaconRef = useRef<THREE.Mesh>(null);
  const groundY = useMemo(() => getTerrainHeight(bell.pos[0], bell.pos[2]), [bell.pos]);

  const isAwakened = story.awakenedBells.includes(bell.id);
  const isCurrentTarget = story.chapter === bell.chapter && !isAwakened;

  useFrame(({ clock }) => {
    const t = clock.getElapsedTime();
    if (bellRef.current) {
      const speed = isAwakened ? 2.8 : 1.1;
      const amp = isAwakened ? 0.14 : 0.04;
      bellRef.current.rotation.z = Math.sin(t * speed + bell.chapter) * amp;
    }
    if (beaconRef.current) {
      beaconRef.current.rotation.y = t * 0.9;
    }
  });

  const handleRing = (e: ThreeEvent<MouseEvent>) => {
    e.stopPropagation();
    if (isAwakened) {
      cozyAudio.playBellChime();
    } else {
      awakenStoryBell(bell.id);
    }
  };

  return (
    <group position={[bell.pos[0], groundY, bell.pos[2]]} onClick={handleRing}>
      <mesh position={[0, 0.2, 0]} receiveShadow castShadow>
        <cylinderGeometry args={[0.92, 1.08, 0.4, 12]} />
        <meshStandardMaterial color="#f2e6dc" roughness={0.85} />
      </mesh>
      {[-0.68, 0.68].map((px) => (
        <mesh key={px} position={[px, 1.45, 0]} castShadow>
          <cylinderGeometry args={[0.09, 0.11, 2.2, 8]} />
          <meshStandardMaterial color="#9e6d44" roughness={0.85} />
        </mesh>
      ))}
      <mesh position={[0, 2.55, 0]} castShadow>
        <boxGeometry args={[1.9, 0.2, 0.26]} />
        <meshStandardMaterial color={isAwakened ? bell.color : "#c9b3a3"} roughness={0.72} />
      </mesh>
      {customLantern && (
        <group position={[0, 2.8, 0]} scale={0.42}>
          <primitive object={customLantern} />
        </group>
      )}
      <group ref={bellRef} position={[0, 2.25, 0]}>
        <mesh position={[0, -0.35, 0]} castShadow>
          <cylinderGeometry args={[0.18, 0.34, 0.48, 14]} />
          <meshStandardMaterial
            color={isAwakened ? bell.color : "#d6c8bc"}
            emissive={isAwakened ? bell.color : isCurrentTarget ? bell.color : "#000000"}
            emissiveIntensity={isAwakened ? (isStarlight ? 1.35 : 0.65) : isCurrentTarget ? 0.35 : 0}
            metalness={0.45}
            roughness={0.28}
          />
        </mesh>
        <mesh position={[0, -0.62, 0]}>
          <sphereGeometry args={[0.1, 10, 10]} />
          <meshStandardMaterial color="#ffe494" emissive="#ffc442" emissiveIntensity={0.6} />
        </mesh>
      </group>
      {isCurrentTarget && (
        <mesh ref={beaconRef} position={[0, 5.2, 0]}>
          <cylinderGeometry args={[0.08, 0.36, 4.8, 10, 1, true]} />
          <meshBasicMaterial color={bell.color} transparent opacity={0.28} side={THREE.DoubleSide} />
        </mesh>
      )}
      {isAwakened && (
        <pointLight position={[0, 1.8, 0]} color={bell.color} intensity={isStarlight ? 3.2 : 1.5} distance={10} />
      )}
    </group>
  );
}

function StoryBellShrines({ isStarlight }: { isStarlight: boolean }) {
  return (
    <group>
      {STORY_BELLS.map((bell) => (
        <StoryBellShrineNode key={bell.id} bell={bell} isStarlight={isStarlight} />
      ))}
    </group>
  );
}

function FishingSpotMarkers({ isStarlight }: { isStarlight: boolean }) {
  const fishGroupRef = useRef<THREE.Group>(null);
  const startFishing = useGameStore((s) => s.startFishing);
  const setActiveTool = useGameStore((s) => s.setActiveTool);

  useFrame(({ clock }) => {
    const t = clock.getElapsedTime();
    if (fishGroupRef.current) {
      fishGroupRef.current.children.forEach((child, idx) => {
        const ring = child.getObjectByName("ripple");
        const shadow = child.getObjectByName("fish_shadow");
        if (ring) {
          const s = 0.85 + Math.sin(t * 2.2 + idx) * 0.22;
          ring.scale.set(s, s, 1);
        }
        if (shadow) {
          shadow.position.x = Math.cos(t * 1.4 + idx) * 0.48;
          shadow.position.z = Math.sin(t * 1.4 + idx) * 0.48;
          shadow.rotation.y = -(t * 1.4 + idx);
        }
      });
    }
  });

  return (
    <group ref={fishGroupRef}>
      {FISHING_SPOTS.map((spot) => {
        const waterX = spot.castOffset[0] * 0.55;
        const waterZ = spot.castOffset[1] * 0.55;
        return (
          <group
            key={spot.id}
            position={spot.pos}
            onClick={(e) => {
              e.stopPropagation();
              setActiveTool("rod");
              startFishing(spot.name);
              cozyAudio.playSplash();
            }}
          >
            {/* Mooring Post & Float */}
            <mesh position={[0, 0.55, 0]} castShadow>
              <cylinderGeometry args={[0.1, 0.12, 1.1, 8]} />
              <meshStandardMaterial color="#b9875c" roughness={0.88} />
            </mesh>
            <mesh position={[0, 1.12, 0]}>
              <sphereGeometry args={[0.16, 10, 10]} />
              <meshStandardMaterial
                color="#7be0eb"
                emissive="#4dc7d8"
                emissiveIntensity={isStarlight ? 0.95 : 0.35}
              />
            </mesh>
            {/* Floating Ripple & Fish Shadow in Water */}
            <group position={[waterX, WATER_LEVEL - spot.pos[1] + 0.06, waterZ]}>
              <mesh name="ripple" rotation={[-Math.PI / 2, 0, 0]}>
                <ringGeometry args={[0.45, 0.65, 24]} />
                <meshBasicMaterial color="#e6fbff" transparent opacity={0.62} side={THREE.DoubleSide} />
              </mesh>
              <mesh name="fish_shadow" position={[0.4, -0.05, 0]}>
                <capsuleGeometry args={[0.1, 0.32, 4, 8]} />
                <meshStandardMaterial color="#2c708a" transparent opacity={0.65} />
              </mesh>
            </group>
          </group>
        );
      })}
    </group>
  );
}

function PlazaPathLanterns({ isStarlight }: { isStarlight: boolean }) {
  const coords = useMemo<Array<[number, number]>>(
    () => [
      [-4.2, 4.2],
      [4.2, 1.2],
      [-5.2, -0.2],
      [5.5, 4.2],
      [-3.2, 11.2],
      [3.2, 11.2],
      [-11.5, 3.8],
      [11.5, 3.8],
    ],
    [],
  );

  return (
    <group>
      {coords.map(([lx, lz], idx) => (
        <group key={idx} position={[lx, getTerrainHeight(lx, lz), lz]}>
          <mesh position={[0, 0.35, 0]} castShadow>
            <cylinderGeometry args={[0.1, 0.14, 0.7, 8]} />
            <meshStandardMaterial color="#e0d2c3" roughness={0.9} />
          </mesh>
          <mesh position={[0, 0.82, 0]}>
            <boxGeometry args={[0.28, 0.3, 0.28]} />
            <meshStandardMaterial
              color="#ffe7a3"
              emissive="#ffbd4f"
              emissiveIntensity={isStarlight ? 1.35 : 0.35}
            />
          </mesh>
          <mesh position={[0, 1.04, 0]} castShadow>
            <coneGeometry args={[0.26, 0.18, 4]} />
            <meshStandardMaterial color="#9c7252" />
          </mesh>
          {isStarlight && idx % 3 === 0 && (
            <pointLight position={[0, 0.95, 0]} color="#ffc96b" intensity={1.8} distance={7} />
          )}
        </group>
      ))}
    </group>
  );
}

function CloudJumpPads() {
  const padsRef = useRef<THREE.Group>(null);

  useFrame(({ clock }) => {
    const t = clock.getElapsedTime();
    if (padsRef.current) {
      padsRef.current.children.forEach((pad, idx) => {
        pad.position.y = CLOUD_JUMP_PADS[idx].pos[1] + 0.32 + Math.sin(t * 2.6 + idx * 1.4) * 0.1;
      });
    }
  });

  return (
    <group ref={padsRef}>
      {CLOUD_JUMP_PADS.map((pad) => (
        <group key={pad.id} position={[pad.pos[0], pad.pos[1] + 0.32, pad.pos[2]]}>
          {/* Base sky-blue glow ring */}
          <mesh position={[0, -0.22, 0]} rotation={[-Math.PI / 2, 0, 0]}>
            <ringGeometry args={[1.05, 1.42, 24]} />
            <meshBasicMaterial color="#7cc9f7" transparent opacity={0.65} />
          </mesh>
          {/* Puffy 3-sphere cloud cushion */}
          <mesh castShadow>
            <sphereGeometry args={[0.78, 16, 14]} />
            <meshStandardMaterial color="#ffffff" emissive="#d8f0ff" emissiveIntensity={0.28} roughness={0.65} />
          </mesh>
          <mesh position={[-0.62, -0.08, 0.08]} castShadow>
            <sphereGeometry args={[0.56, 14, 12]} />
            <meshStandardMaterial color="#ffffff" emissive="#d8f0ff" emissiveIntensity={0.25} roughness={0.65} />
          </mesh>
          <mesh position={[0.62, -0.08, -0.06]} castShadow>
            <sphereGeometry args={[0.56, 14, 12]} />
            <meshStandardMaterial color="#ffffff" emissive="#d8f0ff" emissiveIntensity={0.25} roughness={0.65} />
          </mesh>
        </group>
      ))}
    </group>
  );
}

function Clouds() {
  const groupRef = useRef<THREE.Group>(null);
  const clouds = useMemo(
    () => [
      [-18, 22, -14, 1.2],
      [12, 24, -22, 1.5],
      [25, 21, 10, 1.1],
      [-24, 23, 18, 1.4],
      [0, 26, -30, 1.3],
      [-55, 25, -40, 1.6],
      [-50, 22, 42, 1.4],
      [62, 27, -20, 1.55],
      [18, 24, 62, 1.35],
      [68, 23, 28, 1.3],
    ],
    [],
  );

  useFrame(({ clock }) => {
    const t = clock.getElapsedTime();
    if (groupRef.current) {
      groupRef.current.children.forEach((cloud, idx) => {
        cloud.position.x = clouds[idx][0] + Math.sin(t * 0.08 + idx) * 6;
      });
    }
  });

  return (
    <group ref={groupRef}>
      {clouds.map(([cx, cy, cz, s], idx) => (
        <group key={idx} position={[cx, cy, cz]} scale={s}>
          <mesh position={[0, 0, 0]}>
            <sphereGeometry args={[1.8, 12, 12]} />
            <meshStandardMaterial color="#ffffff" roughness={0.95} />
          </mesh>
          <mesh position={[1.4, -0.25, 0.2]}>
            <sphereGeometry args={[1.35, 10, 10]} />
            <meshStandardMaterial color="#ffffff" roughness={0.95} />
          </mesh>
          <mesh position={[-1.4, -0.3, -0.1]}>
            <sphereGeometry args={[1.25, 10, 10]} />
            <meshStandardMaterial color="#ffffff" roughness={0.95} />
          </mesh>
        </group>
      ))}
    </group>
  );
}

export function IslandProps() {
  const placedFurniture = useGameStore((s) => s.placedFurniture);
  const timeOfDay = useGameStore((s) => s.timeOfDay);
  const isStarlight = timeOfDay === "starlight";

  const palmCoords = useMemo<Array<[number, number, number]>>(
    () => [
      // Heartland Sunbeam Beach
      [-13, 21.5, 0.3],
      [-9, 25.5, 1.2],
      [9, 25.2, 2.4],
      [13.5, 21.8, 0.8],
      [-18, 15.5, 1.8],
      [15.5, 13.5, 3.1],
      [-5.5, 23.0, 4.2],
      [-19, 24.5, 0.7],
      [-25, 21.5, 2.1],
      [19, 25.0, 1.5],
      [24, 10.0, 3.8],
      // Cloudberry Atoll (SW)
      [-52, 31, 0.9],
      [-55, 40, 2.6],
      [-41, 45, 4.1],
      [-37, 30, 1.4],
      [-51, 44, 5.2],
      // Starfish Reef Cay (Far South)
      [-7, 54, 1.1],
      [7, 55, 3.4],
      [-5, 63, 2.3],
      [6, 62, 4.9],
      [0, 64.5, 0.4],
    ],
    [],
  );

  const treeCoords = useMemo<Array<{ x: number; z: number; color: string; scale: number }>>(
    () => [
      // Heartland Woods & Plaza
      { x: -16, z: -4, color: "#f9b4c9", scale: 1.05 },
      { x: -19, z: -14, color: "#7bd184", scale: 1.15 },
      { x: -24, z: -6, color: "#f9b4c9", scale: 1.0 },
      { x: -26, z: -15, color: "#68c27a", scale: 1.2 },
      { x: -15, z: -18, color: "#f9b4c9", scale: 0.95 },
      { x: -29, z: -2, color: "#7bd184", scale: 1.1 },
      { x: -14, z: 5, color: "#85d68a", scale: 0.9 },
      { x: -4, z: -15, color: "#f9b4c9", scale: 1.0 },
      { x: 5, z: -14, color: "#85d68a", scale: 1.0 },
      { x: 14, z: -6, color: "#7bd184", scale: 0.95 },
      { x: 26, z: -11, color: "#f9b4c9", scale: 0.95 },
      { x: 24, z: -26, color: "#9c8ce8", scale: 0.9 },
      { x: 13, z: -25, color: "#85d68a", scale: 0.95 },
      // North Blossom Meadow
      { x: -8, z: -28, color: "#f9b4c9", scale: 1.05 },
      { x: 2, z: -31, color: "#f9b4c9", scale: 1.12 },
      { x: -12, z: -38, color: "#85d68a", scale: 1.0 },
      { x: 5, z: -41, color: "#f9b4c9", scale: 0.96 },
      { x: -2, z: -45, color: "#7bd184", scale: 1.08 },
      // Sakura Sanctuary Island (NW)
      { x: -57, z: -34, color: "#f9b4c9", scale: 1.18 },
      { x: -45, z: -47, color: "#f9b4c9", scale: 1.1 },
      { x: -59, z: -45, color: "#f9b4c9", scale: 1.05 },
      { x: -40, z: -39, color: "#f9b4c9", scale: 0.95 },
      { x: -53, z: -28, color: "#85d68a", scale: 1.0 },
      { x: -61, z: -37, color: "#f9b4c9", scale: 1.08 },
      // Moonrise Spire Foothills (East/NE)
      { x: 47, z: -12, color: "#9c8ce8", scale: 1.05 },
      { x: 64, z: -8, color: "#85d68a", scale: 1.0 },
      { x: 50, z: -24, color: "#9c8ce8", scale: 0.95 },
      { x: 66, z: -18, color: "#f9b4c9", scale: 1.02 },
      { x: 52, z: -5, color: "#7bd184", scale: 0.98 },
    ],
    [],
  );

  const mushroomCoords = useMemo<Array<[number, number]>>(
    () => [
      [-17, -9],
      [-23, -12],
      [-19, -4],
      [-25, -8],
      [-45, -42],
      [-55, -35],
    ],
    [],
  );

  return (
    <group>
      <BakeryCottage />
      <MochiPlazaFountain isStarlight={isStarlight} />
      <CraftGazebo />
      <SunbeamLighthouse />
      <ObservatoryGazebo />
      <QuestBulletinBoard />

      <SakuraSanctuaryArch isStarlight={isStarlight} />
      <AtollPicnicPavilion isStarlight={isStarlight} />
      <StarfishCayLookout isStarlight={isStarlight} />
      <MoonriseGlideCourse isStarlight={isStarlight} />
      <CloudJumpPads />
      <FastTravelSignposts isStarlight={isStarlight} />
      <StoryBellShrines isStarlight={isStarlight} />
      <FishingSpotMarkers isStarlight={isStarlight} />
      <PlazaPathLanterns isStarlight={isStarlight} />

      {CABIN_PLOTS.map((plot) => (
        <CabinPlotMesh
          key={plot.id}
          plot={plot}
          placedItems={placedFurniture.filter((f) => f.plotId === plot.id)}
        />
      ))}

      {palmCoords.map(([x, z, rot], idx) => (
        <PalmTree
          key={`palm_${idx}`}
          position={[x, getTerrainHeight(x, z), z]}
          rotation={rot}
          useCustomModel={idx < 4}
        />
      ))}

      {treeCoords.map((t, idx) => (
        <PuffTree
          key={`tree_${idx}`}
          position={[t.x, getTerrainHeight(t.x, t.z), t.z]}
          canopyColor={t.color}
          scale={t.scale}
          useCustomModel={t.color === "#f9b4c9" && idx < 6}
        />
      ))}

      {/* Decorative glowing forest mushrooms */}
      {mushroomCoords.map(([mx, mz], idx) => {
        const my = getTerrainHeight(mx, mz);
        return (
          <group key={`decor_shroom_${idx}`} position={[mx, my, mz]}>
            <mesh position={[0, 0.25, 0]} castShadow>
              <cylinderGeometry args={[0.12, 0.16, 0.5, 8]} />
              <meshStandardMaterial color="#fff3e6" />
            </mesh>
            <mesh position={[0, 0.55, 0]} castShadow>
              <sphereGeometry args={[0.38, 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.55]} />
              <meshStandardMaterial
                color="#c4a6ff"
                emissive="#a37df5"
                emissiveIntensity={isStarlight ? 0.85 : 0.25}
              />
            </mesh>
          </group>
        );
      })}

      <Clouds />
    </group>
  );
}
