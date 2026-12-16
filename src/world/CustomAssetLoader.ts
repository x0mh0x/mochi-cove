import { useEffect, useMemo, useState } from "react";
import * as THREE from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { useGameStore, type AssetManifest } from "../store/useGameStore";

const gltfLoader = new GLTFLoader();
const glbCache = new Map<string, Promise<THREE.Group | null>>();

export async function loadManifestFromPublic(): Promise<void> {
  try {
    const res = await fetch("/assets/manifest.json", { cache: "no-store" });
    if (!res.ok) return;
    const data = (await res.json()) as AssetManifest;
    if (data && typeof data === "object") {
      useGameStore.getState().setManifestAssets({
        version: data.version ?? 1,
        props: data.props ?? {},
        villagers: data.villagers ?? {},
      });
    }
  } catch {
    // Manifest missing or unavailable; procedural geometry renders seamlessly.
  }
}

function loadGlb(url: string): Promise<THREE.Group | null> {
  const existing = glbCache.get(url);
  if (existing) return existing;

  const promise = new Promise<THREE.Group | null>((resolve) => {
    gltfLoader.load(
      url,
      (gltf) => {
        const scene = gltf.scene;
        scene.traverse((child) => {
          if ((child as THREE.Mesh).isMesh) {
            child.castShadow = true;
            child.receiveShadow = true;
          }
        });
        resolve(scene);
      },
      undefined,
      () => resolve(null),
    );
  });

  glbCache.set(url, promise);
  return promise;
}

/**
 * Returns a cloned GLB scene if a custom Colab asset is registered for `slotId`
 * (either via drag-and-drop override in Asset Studio or `public/assets/manifest.json`),
 * or null so the procedural stylized 3D fallback renders instead.
 */
export function useCustomAsset(slotId: string): THREE.Group | null {
  const overrideUrl = useGameStore((s) => s.customGlbOverrides[slotId]);
  const manifestUrl = useGameStore(
    (s) => s.manifestAssets.props[slotId] ?? s.manifestAssets.villagers[slotId],
  );
  const url = overrideUrl || manifestUrl;

  const [template, setTemplate] = useState<THREE.Group | null>(null);

  useEffect(() => {
    let active = true;
    if (!url) {
      setTemplate(null);
      return;
    }
    void loadGlb(url).then((loaded) => {
      if (active) setTemplate(loaded);
    });
    return () => {
      active = false;
    };
  }, [url]);

  return useMemo(() => (template ? template.clone(true) : null), [template]);
}
