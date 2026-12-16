import { useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import {
  ISLAND_WORLD_SIZE,
  WATER_LEVEL,
  WOODEN_BRIDGES,
  getGroundColor,
  getTerrainHeight,
  type WoodenBridgeDef,
} from "./terrain";
import { useGameStore } from "../store/useGameStore";

function WoodenBridgeMesh({ bridge, isStarlight }: { bridge: WoodenBridgeDef; isStarlight: boolean }) {
  const dx = bridge.end[0] - bridge.start[0];
  const dz = bridge.end[2] - bridge.start[2];
  const length = Math.hypot(dx, dz);
  const yaw = Math.atan2(dx, dz);
  const plankCount = Math.max(12, Math.round(length * 1.15));

  return (
    <group>
      {Array.from({ length: plankCount }).map((_, i) => {
        const t = i / (plankCount - 1);
        const px = bridge.start[0] + dx * t;
        const pz = bridge.start[2] + dz * t;
        const py =
          bridge.start[1] +
          (bridge.end[1] - bridge.start[1]) * t +
          Math.sin(t * Math.PI) * bridge.archHeight;
        return (
          <mesh
            key={`${bridge.id}_plank_${i}`}
            position={[px, py, pz]}
            rotation={[0, yaw, 0]}
            castShadow
            receiveShadow
          >
            <boxGeometry args={[bridge.width, 0.18, length / plankCount + 0.08]} />
            <meshStandardMaterial color={i % 2 === 0 ? "#dfb17c" : "#cf9e68"} roughness={0.85} />
          </mesh>
        );
      })}
      {[0.12, 0.5, 0.88].map((t, idx) => {
        const px = bridge.start[0] + dx * t;
        const pz = bridge.start[2] + dz * t;
        const py =
          bridge.start[1] +
          (bridge.end[1] - bridge.start[1]) * t +
          Math.sin(t * Math.PI) * bridge.archHeight;
        const nx = (dz / length) * (bridge.width * 0.45);
        const nz = (-dx / length) * (bridge.width * 0.45);
        return (
          <group key={`${bridge.id}_posts_${idx}`}>
            {[-1, 1].map((side) => (
              <group key={side} position={[px + nx * side, py, pz + nz * side]}>
                <mesh position={[0, -0.9, 0]} castShadow>
                  <cylinderGeometry args={[0.14, 0.16, 2.4, 8]} />
                  <meshStandardMaterial color="#8f6342" roughness={0.9} />
                </mesh>
                <mesh position={[0, 0.55, 0]} castShadow>
                  <cylinderGeometry args={[0.09, 0.1, 1.1, 8]} />
                  <meshStandardMaterial color="#9e7147" roughness={0.85} />
                </mesh>
                <mesh position={[0, 1.18, 0]}>
                  <sphereGeometry args={[0.2, 10, 10]} />
                  <meshStandardMaterial
                    color={bridge.accentColor}
                    emissive={bridge.accentColor}
                    emissiveIntensity={isStarlight ? 1.1 : 0.4}
                    roughness={0.35}
                  />
                </mesh>
              </group>
            ))}
          </group>
        );
      })}
    </group>
  );
}

export function TerrainMesh() {
  const timeOfDay = useGameStore((s) => s.timeOfDay);
  const waterRef = useRef<THREE.Mesh>(null);
  const foamRef = useRef<THREE.Mesh>(null);
  const fountainDropsRef = useRef<THREE.Group>(null);
  const steamRef = useRef<THREE.Group>(null);

  const terrainGeometry = useMemo(() => {
    const segs = 176;
    const geo = new THREE.PlaneGeometry(ISLAND_WORLD_SIZE, ISLAND_WORLD_SIZE, segs, segs);
    geo.rotateX(-Math.PI / 2);

    const pos = geo.attributes.position;
    const colors = new Float32Array(pos.count * 3);

    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i);
      const z = pos.getZ(i);
      const y = getTerrainHeight(x, z);
      pos.setY(i, y);

      const [r, g, b] = getGroundColor(x, z, y);
      colors[i * 3] = r;
      colors[i * 3 + 1] = g;
      colors[i * 3 + 2] = b;
    }

    geo.setAttribute("color", new THREE.BufferAttribute(colors, 3));
    geo.computeVertexNormals();
    return geo;
  }, []);

  useFrame(({ clock }) => {
    const t = clock.getElapsedTime();
    if (waterRef.current) {
      waterRef.current.position.y = WATER_LEVEL + Math.sin(t * 1.1) * 0.045;
    }
    if (foamRef.current) {
      foamRef.current.scale.setScalar(1 + Math.sin(t * 1.5) * 0.012);
    }
    if (fountainDropsRef.current) {
      fountainDropsRef.current.children.forEach((child, idx) => {
        const phase = (t * 1.8 + idx * 0.45) % 1;
        const angle = (idx / 6) * Math.PI * 2 + t * 0.35;
        const radius = 0.2 + phase * 0.95;
        child.position.set(
          Math.cos(angle) * radius,
          1.25 + Math.sin(phase * Math.PI) * 0.85,
          Math.sin(angle) * radius,
        );
        const s = 0.7 + (1 - phase) * 0.5;
        child.scale.setScalar(s);
      });
    }
    if (steamRef.current) {
      steamRef.current.children.forEach((puff, idx) => {
        const phase = (t * 0.42 + idx * 0.25) % 1;
        puff.position.y = 0.25 + phase * 1.8;
        puff.position.x = Math.sin(t * 1.1 + idx) * 0.25;
        const s = 0.4 + Math.sin(phase * Math.PI) * 0.65;
        puff.scale.setScalar(Math.max(0.05, s));
      });
    }
  });

  const waterColor =
    timeOfDay === "starlight" ? "#2d6d8f" : timeOfDay === "sunset" ? "#4aa6c4" : "#53c9db";

  return (
    <group>
      {/* Sculpted Island Terrain */}
      <mesh geometry={terrainGeometry} receiveShadow>
        <meshStandardMaterial vertexColors roughness={0.92} metalness={0.02} />
      </mesh>

      {/* Turquoise Ocean */}
      <mesh ref={waterRef} rotation={[-Math.PI / 2, 0, 0]} position={[0, WATER_LEVEL, 0]} receiveShadow>
        <circleGeometry args={[320, 72]} />
        <meshStandardMaterial
          color={waterColor}
          roughness={0.22}
          metalness={0.12}
          transparent
          opacity={0.86}
        />
      </mesh>

      {/* Shallow Lagoon Reef Accent Rings */}
      <mesh ref={foamRef} rotation={[-Math.PI / 2, 0, 0]} position={[0, WATER_LEVEL + 0.02, 2]}>
        <ringGeometry args={[40, 56, 72]} />
        <meshStandardMaterial
          color="#a3f0ef"
          transparent
          opacity={0.22}
          roughness={0.5}
        />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, WATER_LEVEL + 0.015, 0]}>
        <ringGeometry args={[74, 96, 72]} />
        <meshStandardMaterial
          color="#8fe8ed"
          transparent
          opacity={0.16}
          roughness={0.55}
        />
      </mesh>

      {/* Extended Wooden Sunbeam Pier (z = 23..43) toward Starfish Reef Cay */}
      <group position={[0, 0, 23]}>
        {Array.from({ length: 20 }).map((_, i) => (
          <mesh
            key={`plank_${i}`}
            position={[0, 0.85, i * 1.02]}
            castShadow
            receiveShadow
          >
            <boxGeometry args={[3.4, 0.16, 0.88]} />
            <meshStandardMaterial color={i % 2 === 0 ? "#d9a973" : "#cfa068"} roughness={0.85} />
          </mesh>
        ))}
        {[-1.5, 1.5].map((px) =>
          [0.5, 4.5, 8.5, 12.5, 16.5, 19.4].map((pz) => (
            <mesh key={`pile_${px}_${pz}`} position={[px, 0.25, pz]} castShadow>
              <cylinderGeometry args={[0.16, 0.18, 2.0, 10]} />
              <meshStandardMaterial color="#9e7147" roughness={0.9} />
            </mesh>
          )),
        )}
        <group position={[-1.1, 0.95, 12.5]}>
          <mesh position={[0, 0.95, 0]} castShadow>
            <cylinderGeometry args={[0.05, 0.05, 1.9, 8]} />
            <meshStandardMaterial color="#fff4e4" />
          </mesh>
          <mesh position={[0, 1.85, 0]} castShadow>
            <coneGeometry args={[1.35, 0.55, 8]} />
            <meshStandardMaterial color="#ee7868" roughness={0.65} />
          </mesh>
        </group>
      </group>

      {/* Arched Wooden Archipelago Bridges */}
      {WOODEN_BRIDGES.map((bridge) => (
        <WoodenBridgeMesh
          key={bridge.id}
          bridge={bridge}
          isStarlight={timeOfDay === "starlight"}
        />
      ))}

      {/* Mochi Plaza Centerpiece Fountain */}
      <group position={[0, 2.2, 2.0]}>
        <mesh position={[0, 0.25, 0]} castShadow receiveShadow>
          <cylinderGeometry args={[1.9, 2.05, 0.5, 24]} />
          <meshStandardMaterial color="#f5ebe0" roughness={0.8} />
        </mesh>
        <mesh position={[0, 0.42, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <circleGeometry args={[1.65, 24]} />
          <meshStandardMaterial color="#67d5e8" roughness={0.18} />
        </mesh>
        <mesh position={[0, 0.8, 0]} castShadow>
          <cylinderGeometry args={[0.38, 0.55, 0.95, 16]} />
          <meshStandardMaterial color="#f5ebe0" roughness={0.8} />
        </mesh>
        <mesh position={[0, 1.32, 0]} castShadow>
          <sphereGeometry args={[0.35, 16, 16]} />
          <meshStandardMaterial color="#f7a8b8" roughness={0.5} />
        </mesh>
        <group ref={fountainDropsRef}>
          {Array.from({ length: 6 }).map((_, i) => (
            <mesh key={`drop_${i}`}>
              <sphereGeometry args={[0.08, 8, 8]} />
              <meshStandardMaterial color="#c8f7ff" emissive="#8ee8f7" emissiveIntensity={0.25} />
            </mesh>
          ))}
        </group>
      </group>

      {/* Starlight Peak Hot Spring Pool */}
      <group position={[17.6, 11.2, -22.2]}>
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.06, 0]}>
          <circleGeometry args={[2.2, 24]} />
          <meshStandardMaterial
            color="#96f2e8"
            emissive="#58d5ca"
            emissiveIntensity={timeOfDay === "starlight" ? 0.45 : 0.15}
            roughness={0.2}
          />
        </mesh>
        {/* Ring stones */}
        {Array.from({ length: 12 }).map((_, i) => {
          const a = (i / 12) * Math.PI * 2;
          return (
            <mesh
              key={`hs_rock_${i}`}
              position={[Math.cos(a) * 2.25, 0.18, Math.sin(a) * 2.25]}
              scale={[1.1, 0.65, 0.9]}
              castShadow
            >
              <dodecahedronGeometry args={[0.42, 0]} />
              <meshStandardMaterial color={i % 2 === 0 ? "#c8bfd4" : "#b8aec9"} roughness={0.9} />
            </mesh>
          );
        })}
        {/* Rising steam puffs */}
        <group ref={steamRef}>
          {Array.from({ length: 4 }).map((_, i) => (
            <mesh key={`steam_${i}`} position={[0, 0.5, 0]}>
              <sphereGeometry args={[0.42, 12, 12]} />
              <meshStandardMaterial color="#ffffff" transparent opacity={0.35} depthWrite={false} />
            </mesh>
          ))}
        </group>
      </group>
    </group>
  );
}
