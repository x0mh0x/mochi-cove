import { useEffect, useState } from "react";
import { Canvas, useThree } from "@react-three/fiber";
import { Stars } from "@react-three/drei";
import * as THREE from "three";
import { TerrainMesh } from "./TerrainMesh";
import { SkyAndWeather } from "./SkyAndWeather";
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
  const [isVisible, setIsVisible] = useState(() =>
    typeof document === "undefined" ? true : document.visibilityState !== "hidden",
  );

  useEffect(() => {
    const onVisibilityChange = () => {
      setIsVisible(document.visibilityState !== "hidden");
    };
    document.addEventListener("visibilitychange", onVisibilityChange);
    return () => {
      document.removeEventListener("visibilitychange", onVisibilityChange);
    };
  }, []);

  const pal = SKY_PALETTE[timeOfDay];

  return (
    <div className="canvas-shell">
      <Canvas
        shadows
        frameloop={isVisible ? "always" : "never"}
        dpr={[1, 1.5]}
        camera={{ fov: 48, near: 0.2, far: 420, position: [0, 18, 46] }}
        gl={{
          preserveDrawingBuffer: true,
          antialias: true,
          toneMapping: THREE.ACESFilmicToneMapping,
          toneMappingExposure: 1.05,
        }}
      >
        <color attach="background" args={[pal.bg]} />
        <fog attach="fog" args={[pal.fog, 88, 250]} />

        <hemisphereLight args={[pal.hemiSky, pal.hemiGround, pal.hemiIntensity]} />
        <directionalLight
          position={pal.sunPos}
          color={pal.sunColor}
          intensity={pal.sunIntensity}
          castShadow
          shadow-mapSize-width={1024}
          shadow-mapSize-height={1024}
          shadow-camera-near={1}
          shadow-camera-far={220}
          shadow-camera-left={-88}
          shadow-camera-right={88}
          shadow-camera-top={88}
          shadow-camera-bottom={-88}
          shadow-bias={-0.0005}
        />

        {timeOfDay === "starlight" && (
          <Stars radius={150} depth={45} count={2000} factor={3.4} saturation={0.4} fade speed={0.5} />
        )}

        <SkyAndWeather />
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
