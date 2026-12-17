import { useEffect, useMemo, useState } from "react";
import * as THREE from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { useGameStore, type AssetManifest } from "../store/useGameStore";

const gltfLoader = new GLTFLoader();
const glbCache = new Map<string, Promise<THREE.Group | null>>();

const C_TMP_A = new THREE.Color();
const C_TMP_B = new THREE.Color();

function clamp01(v: number): number {
  return Math.max(0, Math.min(1, v));
}

function hasAuthoredAppearance(mesh: THREE.Mesh): boolean {
  if (mesh.geometry.attributes.color) return true;
  const mats = Array.isArray(mesh.material)
    ? mesh.material
    : mesh.material
      ? [mesh.material]
      : [];
  return mats.some((mat) => {
    const std = mat as THREE.MeshStandardMaterial;
    if (std.map || std.emissiveMap) return true;
    if (std.color && (std.color.r < 0.98 || std.color.g < 0.98 || std.color.b < 0.98)) {
      return true;
    }
    return false;
  });
}

function samplePastelClayColor(slotId: string, t: number, out: THREE.Color): void {
  switch (slotId) {
    case "bakery":
      if (t < 0.48) out.set("#fff1dc");
      else if (t <= 0.56) out.set("#ffd4b0");
      else out.set("#ef7c6c");
      return;
    case "lighthouse":
      if (t >= 0.78) out.set("#ffe078");
      else out.set(Math.floor(t * 7) % 2 === 1 ? "#ee7465" : "#fff6e6");
      return;
    case "sakura_tree":
      if (t < 0.36) {
        out.set("#a67a58");
      } else if (t < 0.42) {
        C_TMP_A.set("#a67a58");
        C_TMP_B.set("#f9b4c9");
        out.copy(C_TMP_A).lerp(C_TMP_B, (t - 0.36) / 0.06);
      } else {
        C_TMP_A.set("#f9b4c9");
        C_TMP_B.set("#ffd9e6");
        out.copy(C_TMP_A).lerp(C_TMP_B, (t - 0.42) / 0.58);
      }
      return;
    case "palm_tree":
      if (t < 0.54) {
        out.set("#b9875c");
      } else if (t < 0.62) {
        C_TMP_A.set("#b9875c");
        C_TMP_B.set("#5cc878");
        out.copy(C_TMP_A).lerp(C_TMP_B, (t - 0.54) / 0.08);
      } else {
        C_TMP_A.set("#5cc878");
        C_TMP_B.set("#8ee29c");
        out.copy(C_TMP_A).lerp(C_TMP_B, (t - 0.62) / 0.38);
      }
      return;
    case "biscuit":
      if (t > 0.78) out.set("#fffaf2");
      else if (t >= 0.55) out.set("#e4b282");
      else if (t >= 0.42) out.set("#f07c6e");
      else out.set("#d69b6a");
      return;
    case "pip":
      if (t > 0.72) out.set("#76c7ed");
      else if (t >= 0.22 && t <= 0.46) out.set("#b6ecc2");
      else out.set("#7fd99d");
      return;
    case "mallow":
      if (t > 0.72) {
        C_TMP_A.set("#f6c9a8");
        C_TMP_B.set("#fff2e2");
        out.copy(C_TMP_A).lerp(C_TMP_B, (t - 0.72) / 0.28);
      } else if (t >= 0.4 && t <= 0.56) {
        out.set("#b69ef0");
      } else {
        out.set("#e68967");
      }
      return;
    case "clover":
      if (t > 0.74) out.set("#f9abc5");
      else if (t >= 0.38 && t <= 0.52) out.set("#a8e0b8");
      else out.set("#f8ebd8");
      return;
    case "koji":
      if (t > 0.72) out.set("#f6ca8c");
      else if (t >= 0.26 && t <= 0.42) out.set("#a8744e");
      else out.set("#e8a05a");
      return;
    case "cinnapup":
      if (t >= 0.36 && t <= 0.48) out.set("#7cc9f7");
      else out.set("#ffffff");
      return;
    case "craft_gazebo":
      if (t < 0.6) out.set("#c99362");
      else out.set("#5bb88a");
      return;
    case "observatory":
      if (t < 0.55) out.set("#e8dff5");
      else out.set("#8d72d9");
      return;
    case "sakura_arch":
      if (t < 0.72) out.set("#f287aa");
      else out.set("#e86f98");
      return;
    case "picnic_pavilion":
      if (t < 0.55) out.set("#ffd8e4");
      else out.set("#f59e62");
      return;
    case "fountain":
      if (t > 0.78) out.set("#f7a8b8");
      else if (t >= 0.22 && t <= 0.35) out.set("#67d5e8");
      else out.set("#f5ebe0");
      return;
    case "picnic_table":
      if (t > 0.68) out.set("#ffd6e0");
      else out.set("#c99362");
      return;
    case "blossom_pergola":
      if (t < 0.68) out.set("#b9855a");
      else out.set("#f9a8c4");
      return;
    case "hot_tub":
      if (t > 0.72) out.set("#8ef0e6");
      else out.set("#b9855a");
      return;
    case "mochi_plushie":
      if (t >= 0.36 && t <= 0.5) out.set("#7cc9f7");
      else out.set("#fffaf5");
      return;
    case "signpost":
      if (t > 0.55) out.set("#f2b679");
      else out.set("#9e7147");
      return;
    case "star_lantern":
      if (t > 0.5) out.set("#ffe178");
      else out.set("#d9a973");
      return;
    default:
      C_TMP_A.set("#f8dbc6");
      C_TMP_B.set("#fff3e6");
      out.copy(C_TMP_A).lerp(C_TMP_B, t);
      return;
  }
}

function applyPastelClayShading(mesh: THREE.Mesh, slotId: string): void {
  const geom = mesh.geometry;
  const pos = geom.attributes.position;
  if (!pos || pos.count === 0) return;

  geom.computeBoundingBox();
  if (!geom.attributes.normal) {
    geom.computeVertexNormals();
  }
  const norm = geom.attributes.normal;
  const minY = geom.boundingBox?.min.y ?? 0;
  const maxY = geom.boundingBox?.max.y ?? 1;
  const spanY = Math.max(maxY - minY, 1e-4);

  const colors = new Float32Array(pos.count * 3);
  const sample = new THREE.Color();

  for (let i = 0; i < pos.count; i++) {
    const t = clamp01((pos.getY(i) - minY) / spanY);
    samplePastelClayColor(slotId, t, sample);
    const ny = norm ? norm.getY(i) : 0;
    const shade = 0.93 + 0.09 * Math.max(0, ny);
    colors[i * 3] = Math.min(1, sample.r * shade);
    colors[i * 3 + 1] = Math.min(1, sample.g * shade);
    colors[i * 3 + 2] = Math.min(1, sample.b * shade);
  }

  geom.setAttribute("color", new THREE.BufferAttribute(colors, 3));
  mesh.material = new THREE.MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.74,
    metalness: 0.04,
    ...(slotId === "lighthouse"
      ? { emissive: new THREE.Color("#ffcf66"), emissiveIntensity: 0.06 }
      : {}),
  });
}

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

function loadGlb(url: string, slotId: string): Promise<THREE.Group | null> {
  const cacheKey = `${slotId}::${url}`;
  const existing = glbCache.get(cacheKey);
  if (existing) return existing;

  const promise = new Promise<THREE.Group | null>((resolve) => {
    gltfLoader.load(
      url,
      (gltf) => {
        const scene = gltf.scene;
        scene.traverse((child) => {
          if ((child as THREE.Mesh).isMesh) {
            const mesh = child as THREE.Mesh;
            mesh.castShadow = slotId !== "palm_tree" && slotId !== "sakura_tree";
            mesh.receiveShadow = false;
            if (!mesh.geometry.attributes.normal) {
              mesh.geometry.computeVertexNormals();
            }
            if (!hasAuthoredAppearance(mesh)) {
              applyPastelClayShading(mesh, slotId);
            }
          }
        });
        resolve(scene);
      },
      undefined,
      () => resolve(null),
    );
  });

  glbCache.set(cacheKey, promise);
  return promise;
}

/**
 * Returns a cloned GLB scene if a custom Colab asset is registered for `slotId`
 * (either via drag-and-drop override in Asset Studio or `public/assets/manifest.json`),
 * or null so the procedural stylized 3D fallback renders instead.
 */
export function useCustomAsset(slotId: string, enabled = true): THREE.Group | null {
  const overrideUrl = useGameStore((s) => s.customGlbOverrides[slotId]);
  const manifestUrl = useGameStore(
    (s) => s.manifestAssets.props[slotId] ?? s.manifestAssets.villagers[slotId],
  );
  const url = enabled ? overrideUrl || manifestUrl : undefined;

  const [template, setTemplate] = useState<THREE.Group | null>(null);

  useEffect(() => {
    let active = true;
    if (!url || !enabled) {
      setTemplate(null);
      return;
    }
    void loadGlb(url, slotId).then((loaded) => {
      if (active) setTemplate(loaded);
    });
    return () => {
      active = false;
    };
  }, [url, slotId, enabled]);

  return useMemo(() => (enabled && template ? template.clone(true) : null), [enabled, template]);
}
