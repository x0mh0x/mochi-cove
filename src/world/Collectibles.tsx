import { useMemo, useRef, useState } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { BASE_ITEMS } from "../data/items";
import { getTerrainHeight } from "./terrain";
import { netSwingRef, playerPosRef } from "./sharedRefs";
import { useGameStore } from "../store/useGameStore";
import { cozyAudio } from "../services/audio";

interface SpawnPoint {
  id: string;
  itemId: string;
  x: number;
  z: number;
  isCritter?: boolean;
}

const SPAWN_POINTS: SpawnPoint[] = [
  // Sunbeam Beach & Lagoon
  { id: "c_shell_1", itemId: "seashell", x: -4.5, z: 21.5 },
  { id: "c_shell_2", itemId: "seashell", x: 5.8, z: 24.5 },
  { id: "c_shell_3", itemId: "seashell", x: -9.5, z: 23.0 },
  { id: "c_shell_4", itemId: "seashell", x: 11.2, z: 22.0 },
  { id: "c_coco_1", itemId: "coconut", x: -12.0, z: 20.5 },
  { id: "c_coco_2", itemId: "coconut", x: 9.8, z: 24.0 },
  { id: "c_drift_1", itemId: "driftwood", x: -7.5, z: 26.0 },
  { id: "c_drift_2", itemId: "driftwood", x: 14.5, z: 18.0 },
  { id: "c_drift_3", itemId: "driftwood", x: -15.5, z: 16.5 },
  { id: "c_pearl_1", itemId: "coral_pearl", x: -4.0, z: 31.5 },
  { id: "c_pearl_2", itemId: "coral_pearl", x: 4.5, z: 32.0 },
  { id: "c_crab_1", itemId: "lagoon_crab", x: -2.2, z: 25.0, isCritter: true },
  { id: "c_crab_2", itemId: "lagoon_crab", x: 8.0, z: 26.2, isCritter: true },

  // Mochi Plaza outskirts
  { id: "c_sun_1", itemId: "sunblossom", x: -3.5, z: -6.5 },
  { id: "c_sun_2", itemId: "sunblossom", x: 4.8, z: -6.8 },
  { id: "c_sun_3", itemId: "sunblossom", x: -12.2, z: 2.5 },
  { id: "c_sun_4", itemId: "sunblossom", x: 12.2, z: 3.5 },

  // Whispering Woods
  { id: "c_berry_1", itemId: "wild_berry", x: -16.0, z: -6.5 },
  { id: "c_berry_2", itemId: "wild_berry", x: -23.0, z: -4.0 },
  { id: "c_berry_3", itemId: "wild_berry", x: -18.5, z: -13.5 },
  { id: "c_shroom_1", itemId: "glow_mushroom", x: -24.5, z: -12.5 },
  { id: "c_shroom_2", itemId: "glow_mushroom", x: -16.5, z: -15.5 },
  { id: "c_honey_1", itemId: "honeycomb", x: -21.0, z: -1.5 },
  { id: "c_honey_2", itemId: "honeycomb", x: -27.5, z: -9.5 },
  { id: "c_butt_1", itemId: "monarch_butterfly", x: -18.0, z: -8.0, isCritter: true },
  { id: "c_butt_2", itemId: "monarch_butterfly", x: -11.5, z: -10.5, isCritter: true },

  // Starlight Peak
  { id: "c_star_1", itemId: "star_shard", x: 16.5, z: -18.0 },
  { id: "c_star_2", itemId: "star_shard", x: 23.0, z: -22.5 },
  { id: "c_star_3", itemId: "star_shard", x: 15.0, z: -23.5 },
  { id: "c_fire_1", itemId: "starlight_firefly", x: 18.8, z: -21.5, isCritter: true },

  // North Blossom Meadow
  { id: "c_north_sun_1", itemId: "sunblossom", x: -4.0, z: -31.5 },
  { id: "c_north_sun_2", itemId: "sunblossom", x: 3.5, z: -37.0 },
  { id: "c_north_berry_1", itemId: "wild_berry", x: -9.5, z: -36.5 },
  { id: "c_north_butt_1", itemId: "monarch_butterfly", x: -3.0, z: -39.5, isCritter: true },

  // Sakura Sanctuary Island (NW)
  { id: "c_sanc_berry_1", itemId: "wild_berry", x: -46.5, z: -35.0 },
  { id: "c_sanc_berry_2", itemId: "wild_berry", x: -55.0, z: -41.5 },
  { id: "c_sanc_honey_1", itemId: "honeycomb", x: -53.5, z: -32.0 },
  { id: "c_sanc_shroom_1", itemId: "glow_mushroom", x: -44.5, z: -43.0 },
  { id: "c_sanc_shroom_2", itemId: "glow_mushroom", x: -57.0, z: -37.5 },
  { id: "c_sanc_butt_1", itemId: "monarch_butterfly", x: -50.5, z: -39.0, isCritter: true },
  { id: "c_sanc_butt_2", itemId: "monarch_butterfly", x: -47.0, z: -41.5, isCritter: true },

  // Cloudberry Atoll (SW)
  { id: "c_atoll_shell_1", itemId: "seashell", x: -39.0, z: 33.5 },
  { id: "c_atoll_shell_2", itemId: "seashell", x: -49.5, z: 42.5 },
  { id: "c_atoll_coco_1", itemId: "coconut", x: -53.0, z: 33.5 },
  { id: "c_atoll_coco_2", itemId: "coconut", x: -43.5, z: 41.0 },
  { id: "c_atoll_drift_1", itemId: "driftwood", x: -35.5, z: 31.5 },
  { id: "c_atoll_pearl_1", itemId: "coral_pearl", x: -54.5, z: 38.5 },
  { id: "c_atoll_crab_1", itemId: "lagoon_crab", x: -40.5, z: 39.0, isCritter: true },

  // Starfish Reef Cay (Far South)
  { id: "c_cay_pearl_1", itemId: "coral_pearl", x: -4.5, z: 58.0 },
  { id: "c_cay_pearl_2", itemId: "coral_pearl", x: 5.5, z: 59.5 },
  { id: "c_cay_shell_1", itemId: "seashell", x: 0.5, z: 51.5 },
  { id: "c_cay_crab_1", itemId: "lagoon_crab", x: 3.2, z: 55.5, isCritter: true },

  // Moonrise Spire Isle (East/NE)
  { id: "c_spire_star_1", itemId: "star_shard", x: 53.5, z: -22.5 },
  { id: "c_spire_star_2", itemId: "star_shard", x: 61.5, z: -27.5 },
  { id: "c_spire_star_3", itemId: "star_shard", x: 52.0, z: -12.0 },
  { id: "c_spire_fire_1", itemId: "starlight_firefly", x: 57.5, z: -24.0, isCritter: true },
  { id: "c_spire_fire_2", itemId: "starlight_firefly", x: 59.5, z: -18.5, isCritter: true },
];

function CollectibleItem({ spawn }: { spawn: SpawnPoint }) {
  const started = useGameStore((s) => s.started);
  const activeTool = useGameStore((s) => s.activeTool);
  const addItem = useGameStore((s) => s.addItem);
  const [collectedAt, setCollectedAt] = useState<number | null>(null);
  const meshRef = useRef<THREE.Group>(null);
  const burstRef = useRef<THREE.Mesh>(null);
  const fleeOffsetRef = useRef(new THREE.Vector2(0, 0));

  const item = BASE_ITEMS[spawn.itemId];
  const baseY = useMemo(() => Math.max(0.18, getTerrainHeight(spawn.x, spawn.z)), [spawn.x, spawn.z]);

  const tryCollect = (withNet = false) => {
    if (!started || collectedAt !== null) return;
    setCollectedAt(Date.now());
    addItem(spawn.itemId, 1);
    if (withNet || spawn.isCritter) {
      cozyAudio.playCatch();
    } else {
      cozyAudio.playPickup();
    }
    if (burstRef.current && meshRef.current) {
      burstRef.current.position.copy(meshRef.current.position);
    }
    fleeOffsetRef.current.set(0, 0);
  };

  useFrame(({ clock }, rawDt) => {
    const dt = Math.min(rawDt, 0.05);
    const now = Date.now();
    if (collectedAt !== null) {
      const elapsed = (now - collectedAt) / 1000;
      if (burstRef.current && elapsed < 0.45) {
        burstRef.current.visible = true;
        burstRef.current.scale.setScalar(1 + elapsed * 6);
        const mat = burstRef.current.material as THREE.MeshBasicMaterial;
        mat.opacity = Math.max(0, 0.85 * (1 - elapsed / 0.45));
      } else if (burstRef.current) {
        burstRef.current.visible = false;
      }
      if (elapsed > 42) {
        setCollectedAt(null);
      }
      return;
    }

    const g = meshRef.current;
    if (!g) return;
    const t = clock.getElapsedTime();

    const fx = fleeOffsetRef.current.x;
    const fz = fleeOffsetRef.current.y;

    if (spawn.itemId === "monarch_butterfly" || spawn.itemId === "starlight_firefly") {
      g.position.set(
        spawn.x + fx + Math.sin(t * 1.6 + spawn.z) * 1.1,
        baseY + 0.9 + Math.sin(t * 3.1 + spawn.x) * 0.25,
        spawn.z + fz + Math.cos(t * 1.3 + spawn.x) * 1.1,
      );
      g.rotation.y = Math.cos(t * 1.5) * 0.8;
    } else if (spawn.itemId === "lagoon_crab") {
      g.position.set(
        spawn.x + fx + Math.sin(t * 1.4 + spawn.x) * 0.85,
        baseY + 0.16,
        spawn.z + fz,
      );
      g.rotation.y = Math.sin(t * 1.4) * 0.2;
    } else {
      g.position.set(spawn.x, baseY + 0.36 + Math.sin(t * 2.2 + spawn.x) * 0.09, spawn.z);
      g.rotation.y = t * 0.9 + spawn.z;
    }

    if (started) {
      const dx = g.position.x - playerPosRef.current.x;
      const dz = g.position.z - playerPosRef.current.z;
      const d = Math.hypot(dx, dz);
      const dy = Math.abs(playerPosRef.current.y - g.position.y);

      if (spawn.isCritter) {
        const isSwingingNet = netSwingRef.activeUntil > now;
        if (isSwingingNet && d < 3.8 && dy < 2.6) {
          tryCollect(true);
          return;
        }
        if (d < 1.35 && dy < 2.2) {
          tryCollect(activeTool === "net");
          return;
        }
        if (d < 3.0 && d > 0.05 && activeTool !== "net" && !isSwingingNet) {
          fleeOffsetRef.current.x += (dx / d) * dt * 2.4;
          fleeOffsetRef.current.y += (dz / d) * dt * 2.4;
          if (fleeOffsetRef.current.length() > 2.2) {
            fleeOffsetRef.current.setLength(2.2);
          }
        } else {
          fleeOffsetRef.current.multiplyScalar(Math.max(0, 1 - dt * 0.6));
        }
      } else if (d < 1.65 && dy < 2.2) {
        tryCollect(false);
      }
    }
  });

  const color = item?.color ?? "#ffd15c";

  return (
    <group>
      {collectedAt === null && (
        <group
          ref={meshRef}
          position={[spawn.x, baseY + 0.36, spawn.z]}
          onClick={(e) => {
            e.stopPropagation();
            tryCollect(activeTool === "net");
          }}
        >
          {/* Glow ring on ground */}
          <mesh position={[0, -0.22, 0]} rotation={[-Math.PI / 2, 0, 0]}>
            <ringGeometry args={[0.22, 0.35, 16]} />
            <meshBasicMaterial color={color} transparent opacity={0.4} />
          </mesh>

          {spawn.itemId === "star_shard" || spawn.itemId === "starlight_firefly" ? (
            <mesh castShadow>
              <octahedronGeometry args={[0.28, 0]} />
              <meshStandardMaterial
                color={color}
                emissive={color}
                emissiveIntensity={0.85}
                roughness={0.25}
              />
            </mesh>
          ) : spawn.itemId === "monarch_butterfly" ? (
            <group>
              {[-0.16, 0.16].map((wx, i) => (
                <mesh key={wx} position={[wx, 0, 0]} rotation={[0, 0, i === 0 ? 0.35 : -0.35]}>
                  <boxGeometry args={[0.28, 0.04, 0.24]} />
                  <meshStandardMaterial color={color} emissive={color} emissiveIntensity={0.25} />
                </mesh>
              ))}
            </group>
          ) : spawn.itemId === "driftwood" ? (
            <mesh rotation={[0, 0.5, Math.PI / 2]} castShadow>
              <cylinderGeometry args={[0.1, 0.13, 0.65, 8]} />
              <meshStandardMaterial color={color} roughness={0.9} />
            </mesh>
          ) : (
            <mesh castShadow>
              <dodecahedronGeometry args={[0.26, 0]} />
              <meshStandardMaterial
                color={color}
                emissive={spawn.itemId === "glow_mushroom" ? color : "#000000"}
                emissiveIntensity={spawn.itemId === "glow_mushroom" ? 0.55 : 0}
                roughness={0.45}
              />
            </mesh>
          )}
        </group>
      )}

      {/* Sparkle burst when picked up */}
      <mesh
        ref={burstRef}
        position={[spawn.x, baseY + 0.4, spawn.z]}
        visible={false}
      >
        <sphereGeometry args={[0.28, 12, 12]} />
        <meshBasicMaterial color={color} transparent opacity={0} wireframe />
      </mesh>
    </group>
  );
}

export function Collectibles() {
  return (
    <group>
      {SPAWN_POINTS.map((sp) => (
        <CollectibleItem key={sp.id} spawn={sp} />
      ))}
    </group>
  );
}
