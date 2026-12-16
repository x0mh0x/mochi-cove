import { useRef, useState } from "react";
import { useFrame } from "@react-three/fiber";
import { Html } from "@react-three/drei";
import * as THREE from "three";
import { VILLAGER_LIST } from "../data/villagers";
import { useCustomAsset } from "./CustomAssetLoader";
import { playerPosRef } from "./sharedRefs";
import { useGameStore } from "../store/useGameStore";
import type { VillagerDef } from "../types/game";

function VillagerCharacter({ villager }: { villager: VillagerDef }) {
  const custom = useCustomAsset(villager.id);
  const openVillagerDialogue = useGameStore((s) => s.openVillagerDialogue);
  const villagerState = useGameStore((s) => s.villagers[villager.id]);
  const quests = useGameStore((s) => s.quests);
  const started = useGameStore((s) => s.started);

  const groupRef = useRef<THREE.Group>(null);
  const [isNear, setIsNear] = useState(false);

  const hasClaimable = quests.some(
    (q) => q.giverId === villager.id && q.completed && !q.claimed,
  );

  useFrame(({ clock }) => {
    const g = groupRef.current;
    if (!g) return;
    const t = clock.getElapsedTime();
    g.position.y = villager.homePos[1] + Math.sin(t * 2.2 + villager.homePos[0]) * 0.04;

    const dx = playerPosRef.current.x - villager.homePos[0];
    const dz = playerPosRef.current.z - villager.homePos[2];
    const dist = Math.hypot(dx, dz);

    const nearNow = started && dist < 6.0;
    if (nearNow !== isNear) setIsNear(nearNow);

    if (dist < 7.5) {
      const targetYaw = Math.atan2(dx, dz);
      let diff = targetYaw - g.rotation.y;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;
      g.rotation.y += diff * 0.08;
    }
  });

  return (
    <group
      ref={groupRef}
      position={villager.homePos}
      onClick={(e) => {
        e.stopPropagation();
        if (started) openVillagerDialogue(villager.id);
      }}
    >
      {custom ? (
        <primitive object={custom} />
      ) : (
        <group>
          {/* Chibi body */}
          <mesh position={[0, 0.52, 0]} castShadow>
            <capsuleGeometry args={[0.38, 0.36, 8, 14]} />
            <meshStandardMaterial color={villager.coatColor} roughness={0.78} />
          </mesh>
          {/* Belly patch */}
          <mesh position={[0, 0.48, 0.24]}>
            <sphereGeometry args={[0.25, 12, 12]} />
            <meshStandardMaterial color={villager.secondaryColor} roughness={0.85} />
          </mesh>
          {/* Accent scarf / collar */}
          <mesh position={[0, 0.85, 0]} rotation={[Math.PI / 2, 0, 0]} castShadow>
            <torusGeometry args={[0.34, 0.09, 8, 16]} />
            <meshStandardMaterial color={villager.accentColor} roughness={0.7} />
          </mesh>
          {/* Round Head */}
          <mesh position={[0, 1.24, 0]} castShadow>
            <sphereGeometry args={[0.45, 16, 16]} />
            <meshStandardMaterial color={villager.coatColor} roughness={0.78} />
          </mesh>
          {/* Eyes & Rosy Cheeks */}
          {[-0.16, 0.16].map((ex) => (
            <group key={ex}>
              <mesh position={[ex, 1.28, 0.39]}>
                <sphereGeometry args={[0.055, 8, 8]} />
                <meshStandardMaterial color="#2b1e18" roughness={0.2} />
              </mesh>
              <mesh position={[ex * 1.45, 1.16, 0.35]}>
                <sphereGeometry args={[0.06, 8, 8]} />
                <meshStandardMaterial color="#ff9ea8" roughness={0.9} />
              </mesh>
            </group>
          ))}
          {/* Snout */}
          <mesh position={[0, 1.18, 0.42]}>
            <sphereGeometry args={[0.12, 10, 10]} />
            <meshStandardMaterial color={villager.secondaryColor} />
          </mesh>
          {/* Species Signature Silhouette */}
          {villager.id === "biscuit" && (
            <>
              {/* Otter ears + Baker Toque */}
              {[-0.34, 0.34].map((ex) => (
                <mesh key={ex} position={[ex, 1.56, 0]} castShadow>
                  <sphereGeometry args={[0.11, 10, 10]} />
                  <meshStandardMaterial color={villager.coatColor} />
                </mesh>
              ))}
              <mesh position={[0, 1.78, 0]} castShadow>
                <cylinderGeometry args={[0.28, 0.22, 0.32, 12]} />
                <meshStandardMaterial color="#ffffff" />
              </mesh>
              <mesh position={[0, 1.96, 0]} castShadow>
                <sphereGeometry args={[0.3, 12, 12]} />
                <meshStandardMaterial color="#ffffff" />
              </mesh>
            </>
          )}
          {villager.id === "pip" && (
            <>
              {/* Big Frog eyes on top + Beach visor */}
              {[-0.22, 0.22].map((ex) => (
                <mesh key={ex} position={[ex, 1.64, 0.12]} castShadow>
                  <sphereGeometry args={[0.14, 12, 12]} />
                  <meshStandardMaterial color={villager.coatColor} />
                </mesh>
              ))}
              <mesh position={[0, 1.42, 0.34]} rotation={[0.25, 0, 0]} castShadow>
                <boxGeometry args={[0.58, 0.08, 0.3]} />
                <meshStandardMaterial color="#4da9d6" />
              </mesh>
            </>
          )}
          {villager.id === "mallow" && (
            <>
              {/* Red Panda ears + Fluffy striped tail */}
              {[-0.3, 0.3].map((ex) => (
                <mesh key={ex} position={[ex, 1.64, 0]} castShadow>
                  <coneGeometry args={[0.14, 0.26, 8]} />
                  <meshStandardMaterial color="#fff0e2" />
                </mesh>
              ))}
              <mesh position={[0, 0.5, -0.46]} rotation={[-0.6, 0, 0]} castShadow>
                <capsuleGeometry args={[0.16, 0.45, 8, 10]} />
                <meshStandardMaterial color="#c95b3c" />
              </mesh>
            </>
          )}
          {villager.id === "clover" && (
            <>
              {/* Long Bunny ears + Flower */}
              {[-0.2, 0.2].map((ex, i) => (
                <mesh
                  key={ex}
                  position={[ex, 1.82, 0]}
                  rotation={[0, 0, i === 0 ? 0.18 : -0.18]}
                  castShadow
                >
                  <capsuleGeometry args={[0.09, 0.42, 8, 10]} />
                  <meshStandardMaterial color={villager.coatColor} />
                </mesh>
              ))}
              <mesh position={[0.28, 1.56, 0.2]}>
                <sphereGeometry args={[0.12, 10, 10]} />
                <meshStandardMaterial color="#f9b4c9" />
              </mesh>
            </>
          )}
          {villager.id === "koji" && (
            <>
              {/* Shiba triangle ears + Curled tail */}
              {[-0.28, 0.28].map((ex, i) => (
                <mesh
                  key={ex}
                  position={[ex, 1.66, 0.04]}
                  rotation={[0, 0, i === 0 ? 0.2 : -0.2]}
                  castShadow
                >
                  <coneGeometry args={[0.13, 0.28, 6]} />
                  <meshStandardMaterial color={villager.coatColor} />
                </mesh>
              ))}
              <mesh position={[0, 0.6, -0.4]} rotation={[0.4, 0, 0]} castShadow>
                <torusGeometry args={[0.16, 0.08, 8, 12, Math.PI * 1.4]} />
                <meshStandardMaterial color={villager.coatColor} />
              </mesh>
            </>
          )}
        </group>
      )}

      {/* Nearby / Claimable Floating Badge */}
      {(isNear || hasClaimable) && started && (
        <Html position={[0, 2.35, 0]} center distanceFactor={11} zIndexRange={[10, 0]}>
          <div className={`world-nameplate ${hasClaimable ? "has-quest" : ""}`}>
            <span>{villager.name}</span>
            <span className="world-nameplate-hearts">❤️{villagerState.hearts}</span>
            {hasClaimable && <span className="world-quest-dot">!</span>}
          </div>
        </Html>
      )}
    </group>
  );
}

export function VillagerMeshes() {
  return (
    <group>
      {VILLAGER_LIST.map((v) => (
        <VillagerCharacter key={v.id} villager={v} />
      ))}
    </group>
  );
}
