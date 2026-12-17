import { useEffect, useMemo, useRef } from "react";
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
import type { TimeOfDay } from "../types/game";

function seededRng(seed: number) {
  let s = seed;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

const OCEAN_PALETTE: Record<
  TimeOfDay,
  { shallow: string; deep: string; sun: string; sunDir: [number, number, number] }
> = {
  morning: {
    shallow: "#6ee2eb",
    deep: "#2a93bd",
    sun: "#fff8db",
    sunDir: [0.5, 0.72, 0.45],
  },
  sunset: {
    shallow: "#6dc7cf",
    deep: "#38689c",
    sun: "#ffc98e",
    sunDir: [-0.65, 0.35, 0.55],
  },
  starlight: {
    shallow: "#2c7394",
    deep: "#183359",
    sun: "#c2d4ff",
    sunDir: [0.45, 0.65, -0.4],
  },
};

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
  const foamRef = useRef<THREE.Mesh>(null);
  const steamRef = useRef<THREE.Group>(null);
  const grassRef = useRef<THREE.InstancedMesh>(null);
  const flowerRef = useRef<THREE.InstancedMesh>(null);
  const frameRef = useRef(0);
  const dummy = useMemo(() => new THREE.Object3D(), []);

  const oceanPal = OCEAN_PALETTE[timeOfDay];
  const oceanMaterial = useMemo(
    () =>
      new THREE.ShaderMaterial({
        uniforms: {
          uTime: { value: 0 },
          uShallowColor: { value: new THREE.Color(oceanPal.shallow) },
          uDeepColor: { value: new THREE.Color(oceanPal.deep) },
          uSunColor: { value: new THREE.Color(oceanPal.sun) },
          uSunDir: { value: new THREE.Vector3(...oceanPal.sunDir).normalize() },
        },
        vertexShader: `
          uniform float uTime;
          uniform vec3 uShallowColor;
          uniform vec3 uDeepColor;
          uniform vec3 uSunColor;
          uniform vec3 uSunDir;
          varying vec3 vColor;
          void main() {
            vec3 p = position;
            float w = sin(p.x * 0.11 + uTime * 1.45) * 0.085 + cos(p.y * 0.13 + uTime * 1.15) * 0.075;
            p.z += w;
            vec4 wp = modelMatrix * vec4(p, 1.0);
            float dist = length(wp.xz);
            float depthFactor = smoothstep(32.0, 125.0, dist);
            vec3 base = mix(uShallowColor, uDeepColor, depthFactor);
            float caustic = sin(wp.x * 0.35 + uTime * 1.8) * cos(wp.z * 0.35 - uTime * 1.4);
            base += vec3(0.05, 0.08, 0.09) * max(0.0, caustic) * (1.0 - depthFactor * 0.65);
            vec3 viewDir = normalize(cameraPosition - wp.xyz);
            vec3 n = normalize(vec3(sin(wp.x * 0.4 + uTime * 2.0) * 0.09, 1.0, cos(wp.z * 0.4 + uTime * 1.7) * 0.09));
            vec3 halfV = normalize(uSunDir + viewDir);
            float spec = pow(max(dot(n, halfV), 0.0001), 24.0);
            vColor = base + uSunColor * spec * 0.45 + vec3(0.06) * max(0.0, w);
            gl_Position = projectionMatrix * viewMatrix * wp;
          }
        `,
        fragmentShader: `
          varying vec3 vColor;
          void main() {
            gl_FragColor = vec4(vColor, 0.88);
          }
        `,
        transparent: true,
      }),
    [],
  );

  useEffect(() => {
    oceanMaterial.uniforms.uShallowColor.value.set(oceanPal.shallow);
    oceanMaterial.uniforms.uDeepColor.value.set(oceanPal.deep);
    oceanMaterial.uniforms.uSunColor.value.set(oceanPal.sun);
    oceanMaterial.uniforms.uSunDir.value.set(...oceanPal.sunDir).normalize();
  }, [oceanMaterial, oceanPal.shallow, oceanPal.deep, oceanPal.sun, oceanPal.sunDir]);

  useEffect(() => {
    return () => {
      oceanMaterial.dispose();
    };
  }, [oceanMaterial]);

  const terrainGeometry = useMemo(() => {
    const segs = 112;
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

  const grassData = useMemo(() => {
    const rng = seededRng(2026);
    const items: Array<{ x: number; y: number; z: number; scale: number; phase: number; color: string }> = [];
    const palette = ["#7dd672", "#69c76a", "#8ae082", "#59b86c"];
    let tries = 0;
    while (items.length < 140 && tries < 2200) {
      tries += 1;
      const x = (rng() - 0.5) * 140;
      const z = (rng() - 0.5) * 135;
      if (Math.hypot(x, z - 2) < 9.5) continue;
      if (Math.hypot(x + 8.5, z - 7.5) < 4 || Math.hypot(x - 8.5, z - 7.5) < 4) continue;
      const y = getTerrainHeight(x, z);
      if (y < 1.55 || y > 7.5) continue;
      items.push({
        x,
        y,
        z,
        scale: 0.9 + rng() * 0.6,
        phase: rng() * Math.PI * 2,
        color: palette[Math.floor(rng() * palette.length)],
      });
    }
    return items;
  }, []);

  const flowerData = useMemo(() => {
    const rng = seededRng(9001);
    const items: Array<{ x: number; y: number; z: number; color: string }> = [];
    const palette = ["#ffd6e8", "#fff0a8", "#bfe6ff", "#ffd1a8", "#e2ccff"];
    let tries = 0;
    while (items.length < 75 && tries < 1600) {
      tries += 1;
      const x = (rng() - 0.5) * 135;
      const z = (rng() - 0.5) * 130;
      if (Math.hypot(x, z - 2) < 9.5) continue;
      const y = getTerrainHeight(x, z);
      if (y < 1.65 || y > 7.0) continue;
      items.push({
        x,
        y,
        z,
        color: palette[Math.floor(rng() * palette.length)],
      });
    }
    return items;
  }, []);

  const steppingStones = useMemo<Array<[number, number, number]>>(() => {
    const pts: Array<[number, number, number]> = [
      // Plaza -> Sunbeam Pier
      [0, 0, 10.5],
      [0.4, 0, 13.0],
      [-0.3, 0, 15.5],
      [0.2, 0, 18.0],
      [0.6, 0, 20.5],
      // Plaza -> Whispering Woods
      [-11.5, 0, -4.5],
      [-14.2, 0, -6.2],
      [-16.8, 0, -7.8],
      [-24.2, 0, -12.5],
      [-26.8, 0, -15.2],
      // Plaza -> Starlight Peak & East Boardwalk
      [11.5, 0, -4.2],
      [14.0, 0, -7.0],
      [16.5, 0, -10.5],
      [21.5, 0, 6.0],
      [24.5, 0, 8.8],
    ];
    return pts.map(([x, , z]) => [x, getTerrainHeight(x, z), z]);
  }, []);

  const coastalRocks = useMemo<Array<{ x: number; y: number; z: number; s: number; rot: number }>>(() => {
    const coords: Array<[number, number, number]> = [
      [17, 21, 1.3],
      [25, 22, 1.7],
      [27, 15, 1.1],
      [-21, 20, 1.4],
      [-28, 12, 1.6],
      [-48, 28, 1.5],
      [-56, 36, 1.8],
      [-43, -46, 1.4],
      [-58, -31, 1.6],
      [48, -24, 1.9],
      [65, -22, 2.1],
      [-8, 60, 1.3],
      [9, 59, 1.4],
    ];
    return coords.map(([x, z, s], idx) => ({
      x,
      y: getTerrainHeight(x, z) + 0.15,
      z,
      s,
      rot: idx * 0.9,
    }));
  }, []);

  useEffect(() => {
    const col = new THREE.Color();
    if (grassRef.current) {
      grassData.forEach((g, i) => {
        dummy.position.set(g.x, g.y + 0.14 * g.scale, g.z);
        dummy.rotation.set(0, g.phase, 0);
        dummy.scale.set(0.14 * g.scale, 0.32 * g.scale, 0.08 * g.scale);
        dummy.updateMatrix();
        grassRef.current!.setMatrixAt(i, dummy.matrix);
        col.set(g.color);
        grassRef.current!.setColorAt(i, col);
      });
      grassRef.current.instanceMatrix.needsUpdate = true;
      if (grassRef.current.instanceColor) grassRef.current.instanceColor.needsUpdate = true;
    }

    if (flowerRef.current) {
      flowerData.forEach((f, i) => {
        dummy.position.set(f.x, f.y + 0.18, f.z);
        dummy.rotation.set(0, i * 0.7, 0);
        dummy.scale.set(0.16, 0.07, 0.16);
        dummy.updateMatrix();
        flowerRef.current!.setMatrixAt(i, dummy.matrix);
        col.set(f.color);
        flowerRef.current!.setColorAt(i, col);
      });
      flowerRef.current.instanceMatrix.needsUpdate = true;
      if (flowerRef.current.instanceColor) flowerRef.current.instanceColor.needsUpdate = true;
    }
    dummy.scale.setScalar(1);
  }, [grassData, flowerData, dummy]);

  useFrame(({ clock }) => {
    const t = clock.getElapsedTime();
    oceanMaterial.uniforms.uTime.value = t;

    if (foamRef.current) {
      foamRef.current.scale.setScalar(1 + Math.sin(t * 1.5) * 0.012);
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

    frameRef.current = (frameRef.current + 1) % 4;
    if (frameRef.current === 0 && grassRef.current) {
      for (let i = 0; i < grassData.length; i++) {
        const g = grassData[i];
        dummy.position.set(g.x, g.y + 0.14 * g.scale, g.z);
        dummy.rotation.set(0, g.phase, Math.sin(t * 1.9 + g.phase) * 0.14);
        dummy.scale.set(0.14 * g.scale, 0.32 * g.scale, 0.08 * g.scale);
        dummy.updateMatrix();
        grassRef.current.setMatrixAt(i, dummy.matrix);
      }
      grassRef.current.instanceMatrix.needsUpdate = true;
      dummy.scale.setScalar(1);
    }
  });

  return (
    <group>
      {/* Sculpted Island Terrain */}
      <mesh geometry={terrainGeometry} receiveShadow>
        <meshStandardMaterial vertexColors roughness={0.92} metalness={0.02} />
      </mesh>

      {/* Shimmering GLSL Ocean Water */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, WATER_LEVEL, 0]}>
        <planeGeometry args={[360, 360, 24, 24]} />
        <primitive object={oceanMaterial} attach="material" />
      </mesh>

      {/* Shallow Lagoon Reef Accent Rings */}
      <mesh ref={foamRef} rotation={[-Math.PI / 2, 0, 0]} position={[0, WATER_LEVEL + 0.025, 2]}>
        <ringGeometry args={[40, 56, 72]} />
        <meshStandardMaterial color="#a3f0ef" transparent opacity={0.18} roughness={0.5} />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, WATER_LEVEL + 0.02, 0]}>
        <ringGeometry args={[74, 96, 72]} />
        <meshStandardMaterial color="#8fe8ed" transparent opacity={0.14} roughness={0.55} />
      </mesh>

      {/* Swaying Instanced Grass Tufts & Pastel Wildflowers */}
      <instancedMesh
        ref={grassRef}
        args={[undefined, undefined, grassData.length]}
        frustumCulled={false}
      >
        <coneGeometry args={[0.8, 1.2, 5]} />
        <meshLambertMaterial />
      </instancedMesh>

      <instancedMesh
        ref={flowerRef}
        args={[undefined, undefined, flowerData.length]}
        frustumCulled={false}
      >
        <dodecahedronGeometry args={[0.85, 0]} />
        <meshLambertMaterial />
      </instancedMesh>

      {/* Cobblestone Stepping-Stone Paths */}
      {steppingStones.map(([sx, sy, sz], idx) => (
        <mesh key={`stone_${idx}`} position={[sx, sy + 0.04, sz]} rotation={[0, idx * 0.6, 0]} receiveShadow>
          <cylinderGeometry args={[0.62, 0.7, 0.08, 7]} />
          <meshStandardMaterial color={idx % 2 === 0 ? "#efe3d0" : "#e5d4bd"} roughness={0.92} />
        </mesh>
      ))}

      {/* Coastal Rocks & Cliff Accents */}
      {coastalRocks.map((rock, idx) => (
        <mesh
          key={`rock_${idx}`}
          position={[rock.x, rock.y, rock.z]}
          rotation={[0, rock.rot, 0]}
          scale={[rock.s, rock.s * 0.62, rock.s * 0.85]}
          castShadow
          receiveShadow
        >
          <dodecahedronGeometry args={[0.8, 0]} />
          <meshStandardMaterial color={idx % 2 === 0 ? "#c9bfb6" : "#b8afa6"} roughness={0.95} />
        </mesh>
      ))}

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
