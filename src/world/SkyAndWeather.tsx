import { useEffect, useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { STORY_CHAPTERS } from "../data/story";
import { useGameStore } from "../store/useGameStore";
import { getTerrainHeight } from "./terrain";
import type { TimeOfDay } from "../types/game";

const SKY_GRADIENT_PALETTE: Record<
  TimeOfDay,
  { zenith: string; horizon: string; nadir: string; sunColor: string; sunPos: [number, number, number] }
> = {
  morning: {
    zenith: "#6dcbf6",
    horizon: "#dff6ff",
    nadir: "#9fdce8",
    sunColor: "#fff4c2",
    sunPos: [78, 86, 48],
  },
  sunset: {
    zenith: "#7869b8",
    horizon: "#ffb494",
    nadir: "#e88b76",
    sunColor: "#ffd085",
    sunPos: [-92, 34, 64],
  },
  starlight: {
    zenith: "#151738",
    horizon: "#353973",
    nadir: "#212650",
    sunColor: "#eef2ff",
    sunPos: [68, 76, -54],
  },
};

function mulberry32(seed: number) {
  let a = seed;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function SkyAndWeather() {
  const timeOfDay = useGameStore((s) => s.timeOfDay);
  const weather = useGameStore((s) => s.weather);
  const story = useGameStore((s) => s.story);

  const skyPalette = SKY_GRADIENT_PALETTE[timeOfDay];

  const skyGeo = useMemo(() => {
    const geo = new THREE.SphereGeometry(300, 16, 12);
    const pos = geo.attributes.position;
    const colors = new Float32Array(pos.count * 3);
    const cZenith = new THREE.Color(skyPalette.zenith);
    const cHorizon = new THREE.Color(skyPalette.horizon);
    const cNadir = new THREE.Color(skyPalette.nadir);
    const tmp = new THREE.Color();

    for (let i = 0; i < pos.count; i++) {
      const y = pos.getY(i) / 300;
      if (y >= 0) {
        tmp.copy(cHorizon).lerp(cZenith, Math.pow(Math.min(1, y), 0.55));
      } else {
        tmp.copy(cHorizon).lerp(cNadir, Math.min(1, -y * 2.5));
      }
      colors[i * 3] = tmp.r;
      colors[i * 3 + 1] = tmp.g;
      colors[i * 3 + 2] = tmp.b;
    }
    geo.setAttribute("color", new THREE.BufferAttribute(colors, 3));
    return geo;
  }, [skyPalette.zenith, skyPalette.horizon, skyPalette.nadir]);

  useEffect(() => {
    return () => {
      skyGeo.dispose();
    };
  }, [skyGeo]);

  const particleRef = useRef<THREE.InstancedMesh>(null);
  const lanternRef = useRef<THREE.InstancedMesh>(null);
  const beaconRef = useRef<THREE.Mesh>(null);
  const frameRef = useRef(0);
  const dummy = useMemo(() => new THREE.Object3D(), []);

  const particles = useMemo(() => {
    const rng = mulberry32(4219);
    return Array.from({ length: 75 }, () => ({
      x: (rng() - 0.5) * 145,
      y: 2 + rng() * 34,
      z: (rng() - 0.5) * 145,
      speed: 1.5 + rng() * 3.5,
      phase: rng() * Math.PI * 2,
      drift: (rng() - 0.5) * 1.4,
    }));
  }, []);

  const lanterns = useMemo(() => {
    const rng = mulberry32(8801);
    return Array.from({ length: 40 }, () => ({
      x: (rng() - 0.5) * 110,
      y: 4 + rng() * 28,
      z: (rng() - 0.5) * 110,
      speed: 0.7 + rng() * 1.1,
      phase: rng() * Math.PI * 2,
    }));
  }, []);

  useFrame(({ clock }) => {
    const t = clock.getElapsedTime();

    if (beaconRef.current) {
      beaconRef.current.rotation.y = t * 0.6;
      const mat = beaconRef.current.material as THREE.MeshBasicMaterial;
      mat.opacity = 0.16 + Math.sin(t * 2.4) * 0.05;
    }

    frameRef.current = (frameRef.current + 1) % 2;
    const mesh = particleRef.current;
    if (mesh && frameRef.current === 0) {
      const activeCount =
        weather === "rain"
          ? 75
          : weather === "sakura"
            ? 60
            : weather === "meteor"
              ? 45
              : 25;

      for (let i = 0; i < 75; i++) {
        if (i >= activeCount) {
          dummy.scale.setScalar(0);
          dummy.updateMatrix();
          mesh.setMatrixAt(i, dummy.matrix);
          continue;
        }
        const p = particles[i];
        if (weather === "rain") {
          const y = 32 - ((t * p.speed * 4.2 + p.phase * 5) % 32);
          dummy.position.set(p.x + Math.sin(t + p.phase) * 0.4, y, p.z);
          dummy.rotation.set(0, 0, 0.18);
          dummy.scale.set(0.035, 0.58, 0.035);
        } else if (weather === "sakura") {
          const y = 28 - ((t * p.speed * 0.8 + p.phase * 4) % 27);
          dummy.position.set(
            p.x + Math.sin(t * 0.9 + p.phase) * 3.5,
            y,
            p.z + Math.cos(t * 0.7 + p.phase) * 3.5,
          );
          dummy.rotation.set(t * 1.6 + p.phase, t * 1.2, t * 2.1);
          dummy.scale.set(0.24, 0.04, 0.16);
        } else if (weather === "meteor") {
          if (i < 12) {
            const cycle = (t * 0.45 + p.phase) % 1;
            dummy.position.set(
              p.x + cycle * 44 - 22,
              46 - cycle * 24,
              p.z - cycle * 26,
            );
            dummy.rotation.set(0.2, 0.4, -0.55);
            dummy.scale.set(1.6, 0.08, 0.08);
          } else {
            dummy.position.set(
              p.x + Math.sin(t * 0.5 + p.phase) * 2.5,
              3.5 + ((p.y + Math.sin(t + p.phase) * 1.5) % 18),
              p.z,
            );
            dummy.rotation.set(0, 0, 0);
            dummy.scale.setScalar(0.11 + Math.sin(t * 3 + p.phase) * 0.04);
          }
        } else {
          dummy.position.set(
            p.x + Math.sin(t * 0.35 + p.phase) * 2.2,
            2.5 + ((p.y + t * 0.25) % 16),
            p.z + Math.cos(t * 0.3 + p.phase) * 2.2,
          );
          dummy.rotation.set(0, 0, 0);
          dummy.scale.setScalar(0.085);
        }
        dummy.updateMatrix();
        mesh.setMatrixAt(i, dummy.matrix);
      }
      mesh.instanceMatrix.needsUpdate = true;
    }

    const lMesh = lanternRef.current;
    if (lMesh && story.festivalActive && frameRef.current === 0) {
      for (let i = 0; i < lanterns.length; i++) {
        const l = lanterns[i];
        const y = 3 + ((l.y + t * l.speed) % 34);
        dummy.position.set(
          l.x + Math.sin(t * 0.5 + l.phase) * 1.8,
          y,
          l.z + Math.cos(t * 0.45 + l.phase) * 1.8,
        );
        dummy.rotation.set(0, t * 0.4 + l.phase, 0);
        dummy.scale.set(0.45, 0.65, 0.45);
        dummy.updateMatrix();
        lMesh.setMatrixAt(i, dummy.matrix);
      }
      lMesh.instanceMatrix.needsUpdate = true;
    }
  });

  const particleColor =
    weather === "sakura"
      ? "#ffb8d2"
      : weather === "rain"
        ? "#a6e6ff"
        : weather === "meteor"
          ? "#ffe88a"
          : "#fff7c8";

  const activeChapterDef = STORY_CHAPTERS[story.chapter];
  const showStoryBeacon = story.completedChapters.length < 5;
  const beaconGroundY = useMemo(
    () =>
      getTerrainHeight(activeChapterDef.beaconPos[0], activeChapterDef.beaconPos[1]),
    [activeChapterDef.beaconPos],
  );

  return (
    <group>
      {/* Vertex-Colored Gradient Sky Dome */}
      <mesh geometry={skyGeo} renderOrder={-10}>
        <meshBasicMaterial vertexColors side={THREE.BackSide} depthWrite={false} fog={false} />
      </mesh>

      {/* Sun Disc or Crescent Moon Glow */}
      <mesh position={skyPalette.sunPos}>
        <sphereGeometry args={[timeOfDay === "starlight" ? 6.5 : 8.5, 20, 20]} />
        <meshBasicMaterial color={skyPalette.sunColor} />
      </mesh>

      {/* Pastel Archipelago Rainbow during Sunshower Rain */}
      {weather === "rain" && (
        <group position={[0, -4, -95]} rotation={[0, 0.15, 0]}>
          {[
            { r: 82, c: "#ff9aa2" },
            { r: 80.2, c: "#ffdac1" },
            { r: 78.4, c: "#e2f0cb" },
            { r: 76.6, c: "#b5ead7" },
            { r: 74.8, c: "#c7ceea" },
          ].map((band) => (
            <mesh key={band.c}>
              <torusGeometry args={[band.r, 0.9, 8, 56, Math.PI]} />
              <meshBasicMaterial color={band.c} transparent opacity={0.34} />
            </mesh>
          ))}
        </group>
      )}

      {/* Weather Particles */}
      <instancedMesh ref={particleRef} args={[undefined, undefined, 75]} frustumCulled={false}>
        <boxGeometry args={[1, 1, 1]} />
        <meshBasicMaterial color={particleColor} transparent opacity={0.85} />
      </instancedMesh>

      {/* Grand Starlight Lantern Festival Paper Sky Lanterns */}
      {story.festivalActive && (
        <instancedMesh ref={lanternRef} args={[undefined, undefined, 40]} frustumCulled={false}>
          <cylinderGeometry args={[0.7, 0.52, 1.15, 8]} />
          <meshStandardMaterial
            color="#ffd17a"
            emissive="#ff9f38"
            emissiveIntensity={1.25}
            roughness={0.4}
          />
        </instancedMesh>
      )}

      {/* Active Story Chapter Sky-Beacon */}
      {showStoryBeacon && (
        <mesh
          ref={beaconRef}
          position={[activeChapterDef.beaconPos[0], beaconGroundY + 14, activeChapterDef.beaconPos[1]]}
        >
          <cylinderGeometry args={[0.55, 1.05, 28, 14, 1, true]} />
          <meshBasicMaterial
            color="#ffe175"
            transparent
            opacity={0.18}
            side={THREE.DoubleSide}
            depthWrite={false}
          />
        </mesh>
      )}
    </group>
  );
}
