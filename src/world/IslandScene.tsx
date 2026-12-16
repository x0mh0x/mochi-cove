import { useEffect } from "react";
import { Canvas, useThree } from "@react-three/fiber";
import { Stars } from "@react-three/drei";
import * as THREE from "three";
import { TerrainMesh } from "./TerrainMesh";
import { IslandProps } from "./IslandProps";
import { VillagerMeshes } from "./VillagerMesh";
import { Collectibles } from "./Collectibles";
import { PlayerController } from "./PlayerController";
import { captureScreenshotRef } from "./sharedRefs";
import { useGameStore } from "../store/useGameStore";
import type { TimeOfDay } from "../types/game";

const SKY_PALETTE: Record<
  TimeOfDay,
  {
    bg: string;
    fog: string;
    sunColor: string;
    sunIntensity: number;
    sunPos: [number, number, number];
    hemiSky: string;
    hemiGround: string;
    hemiIntensity: number;
  }
> = {
  morning: {
    bg: "#aee8fb",
    fog: "#cceffb",
    sunColor: "#fff4d6",
    sunIntensity: 1.75,
    sunPos: [28, 36, 22],
    hemiSky: "#dff6ff",
    hemiGround: "#a8d695",
    hemiIntensity: 1.0,
  },
  sunset: {
    bg: "#ffbe9e",
    fog: "#ffd2b8",
    sunColor: "#ffb880",
    sunIntensity: 1.55,
    sunPos: [-32, 16, 26],
    hemiSky: "#ffd6c4",
    hemiGround: "#9d7968",
    hemiIntensity: 0.9,
  },
  starlight: {
    bg: "#262854",
    fog: "#33366d",
    sunColor: "#b8c6ff",
    sunIntensity: 0.75,
    sunPos: [22, 30, -18],
    hemiSky: "#6f77ba",
    hemiGround: "#3b425c",
    hemiIntensity: 0.75,
  },
};

function SceneBridge() {
  const { gl, scene, camera } = useThree();
  useEffect(() => {
    captureScreenshotRef.current = () => {
      gl.render(scene, camera);
      return gl.domElement.toDataURL("image/png");
    };
    return () => {
      captureScreenshotRef.current = null;
    };
  }, [gl, scene, camera]);
  return null;
}

export function IslandScene() {
  const timeOfDay = useGameStore((s) => s.timeOfDay);
  const pal = SKY_PALETTE[timeOfDay];

  return (
    <div className="canvas-shell">
      <Canvas
        shadows
        dpr={[1, 2]}
        camera={{ fov: 48, near: 0.2, far: 260, position: [0, 14, 34] }}
        gl={{
          preserveDrawingBuffer: true,
          antialias: true,
          toneMapping: THREE.ACESFilmicToneMapping,
          toneMappingExposure: 1.05,
        }}
      >
        <color attach="background" args={[pal.bg]} />
        <fog attach="fog" args={[pal.fog, 52, 148]} />

        <hemisphereLight args={[pal.hemiSky, pal.hemiGround, pal.hemiIntensity]} />
        <directionalLight
          position={pal.sunPos}
          color={pal.sunColor}
          intensity={pal.sunIntensity}
          castShadow
          shadow-mapSize-width={2048}
          shadow-mapSize-height={2048}
          shadow-camera-near={1}
          shadow-camera-far={120}
          shadow-camera-left={-44}
          shadow-camera-right={44}
          shadow-camera-top={44}
          shadow-camera-bottom={-44}
          shadow-bias={-0.0005}
        />

        {timeOfDay === "starlight" && (
          <Stars radius={95} depth={35} count={1600} factor={3.2} saturation={0.4} fade speed={0.5} />
        )}

        <SceneBridge />
        <TerrainMesh />
        <IslandProps />
        <VillagerMeshes />
        <Collectibles />
        <PlayerController />
      </Canvas>
    </div>
  );
}
