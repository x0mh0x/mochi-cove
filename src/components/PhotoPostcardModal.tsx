import { useState } from "react";
import { Camera, Download, Image, Sparkles, Trash2, X } from "lucide-react";
import { VILLAGER_LIST } from "../data/villagers";
import { BIOME_META } from "../world/terrain";
import { captureScreenshotRef, playerPosRef } from "../world/sharedRefs";
import { useGameStore } from "../store/useGameStore";
import { paintIllustratedPostcard } from "../services/gemini";
import { cozyAudio } from "../services/audio";
import type { VillagerId } from "../types/game";

const POSTCARD_STYLES = ["Watercolor Storybook", "Pastel Gouache", "Cozy Anime"];

export function PhotoPostcardModal() {
  const photoMode = useGameStore((s) => s.photoMode);
  const activeModal = useGameStore((s) => s.activeModal);
  const currentBiome = useGameStore((s) => s.currentBiome);
  const timeOfDay = useGameStore((s) => s.timeOfDay);
  const postcards = useGameStore((s) => s.postcards);
  const aiSettings = useGameStore((s) => s.aiSettings);

  const exitPhotoMode = useGameStore((s) => s.exitPhotoMode);
  const setActiveModal = useGameStore((s) => s.setActiveModal);
  const savePostcard = useGameStore((s) => s.savePostcard);
  const updatePostcardIllustration = useGameStore((s) => s.updatePostcardIllustration);
  const deletePostcard = useGameStore((s) => s.deletePostcard);
  const pushToast = useGameStore((s) => s.pushToast);

  const [selectedStyle, setSelectedStyle] = useState(POSTCARD_STYLES[0]);
  const [paintingId, setPaintingId] = useState<string | null>(null);
  const [showRawById, setShowRawById] = useState<Record<string, boolean>>({});

  const findNearbyVillager = (): VillagerId | undefined => {
    let best: { id: VillagerId; dist: number } | null = null;
    for (const v of VILLAGER_LIST) {
      const d = Math.hypot(
        playerPosRef.current.x - v.homePos[0],
        playerPosRef.current.z - v.homePos[2],
      );
      if (d < 12 && (!best || d < best.dist)) best = { id: v.id, dist: d };
    }
    return best?.id;
  };

  const handleSnap = () => {
    const rawDataUrl = captureScreenshotRef.current?.();
    if (!rawDataUrl) {
      pushToast("Could not capture camera frame yet.", "coral");
      return;
    }
    cozyAudio.playShutter();
    const nearbyVillager = findNearbyVillager();
    savePostcard({
      biome: currentBiome,
      timeOfDay,
      nearbyVillager,
      caption: `Sunny greetings from ${BIOME_META[currentBiome].name}!`,
      rawDataUrl,
    });
  };

  if (photoMode) {
    return (
      <div className="photo-overlay">
        <div className="photo-frame-corners" />
        <div style={{ display: "flex", justifyContent: "space-between", pointerEvents: "auto" }}>
          <div className="biome-pill">
            <Camera size={16} color="var(--coral)" />
            <span>Viewfinder · Drag to frame shot</span>
          </div>
          <button
            type="button"
            className="toy-btn sm"
            onClick={() => {
              exitPhotoMode();
              setActiveModal("postcards");
            }}
          >
            <Image size={15} />
            <span>Album ({postcards.length})</span>
          </button>
        </div>

        <div className="photo-controls">
          <button type="button" className="toy-btn primary" onClick={handleSnap}>
            <Camera size={18} />
            <span>Snap Postcard</span>
          </button>
          <button type="button" className="toy-btn" onClick={exitPhotoMode}>
            <span>Cancel</span>
          </button>
        </div>
      </div>
    );
  }

  if (activeModal !== "postcards") return null;

  const aiReady = aiSettings.enabled && Boolean(aiSettings.apiKey.trim());

  const handlePaintAi = async (id: string) => {
    const pc = postcards.find((p) => p.id === id);
    if (!pc || paintingId) return;
    if (!aiReady) {
      pushToast("Add & enable your Gemini API key in Settings to paint AI postcards!", "coral");
      return;
    }
    setPaintingId(id);
    try {
      const result = await paintIllustratedPostcard({
        rawPngDataUrl: pc.rawDataUrl,
        style: selectedStyle,
        biome: pc.biome,
        timeOfDay: pc.timeOfDay,
        nearbyVillager: pc.nearbyVillager,
        settings: aiSettings,
      });
      updatePostcardIllustration(id, result.illustratedDataUrl, result.caption, selectedStyle);
      cozyAudio.playHeartUp();
    } catch (err) {
      pushToast(err instanceof Error ? err.message : "Postcard painting failed", "coral");
    } finally {
      setPaintingId(null);
    }
  };

  return (
    <div className="modal-backdrop" onClick={() => setActiveModal(null)}>
      <div className="modal-panel" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <h2 className="modal-title">
            <Image size={20} color="var(--sky)" />
            <span>Island Postcard Album</span>
          </h2>
          <button
            type="button"
            className="modal-close-btn"
            onClick={() => setActiveModal(null)}
            aria-label="Close postcard album"
          >
            <X size={18} />
          </button>
        </div>

        <div className="modal-body">
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 10, flexWrap: "wrap" }}>
            <div className="tab-bar">
              {POSTCARD_STYLES.map((st) => (
                <button
                  key={st}
                  type="button"
                  className={`tab-btn ${selectedStyle === st ? "active" : ""}`}
                  onClick={() => setSelectedStyle(st)}
                >
                  {st}
                </button>
              ))}
            </div>
            <button
              type="button"
              className="toy-btn primary sm"
              onClick={() => {
                setActiveModal(null);
                useGameStore.getState().enterPhotoMode();
              }}
            >
              <Camera size={15} />
              <span>Take New Photo</span>
            </button>
          </div>

          {postcards.length === 0 ? (
            <p className="item-desc">
              No postcards snapped yet! Click <strong>Take New Photo</strong> to frame a scenic shot
              and optionally transform it into a storybook painting with Gemini Image.
            </p>
          ) : (
            <div className="postcard-grid">
              {postcards.map((pc) => {
                const showingRaw = Boolean(showRawById[pc.id]) || !pc.illustratedDataUrl;
                const displaySrc = showingRaw ? pc.rawDataUrl : pc.illustratedDataUrl!;
                return (
                  <div key={pc.id} className="postcard-card">
                    <img
                      className="postcard-img"
                      src={displaySrc}
                      alt={pc.caption}
                    />
                    <div className="postcard-meta">
                      <div style={{ fontSize: 13.5, fontWeight: 700 }}>{pc.caption}</div>
                      <div className="item-desc">
                        {BIOME_META[pc.biome].name} · {pc.timeOfDay}
                        {pc.style ? ` · ${pc.style}` : ""}
                      </div>
                      <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
                        <button
                          type="button"
                          className="toy-btn butter sm"
                          disabled={paintingId === pc.id}
                          onClick={() => void handlePaintAi(pc.id)}
                        >
                          <Sparkles size={13} />
                          <span>
                            {paintingId === pc.id
                              ? "Painting..."
                              : pc.illustratedDataUrl
                                ? "Repaint AI"
                                : "Paint AI Postcard"}
                          </span>
                        </button>

                        {pc.illustratedDataUrl && (
                          <button
                            type="button"
                            className="toy-btn sm"
                            onClick={() =>
                              setShowRawById((prev) => ({ ...prev, [pc.id]: !prev[pc.id] }))
                            }
                          >
                            {showingRaw ? "Show AI Art" : "Show 3D"}
                          </button>
                        )}

                        <a
                          href={displaySrc}
                          download={`mochi-cove-${pc.id}.png`}
                          className="toy-btn sm"
                          style={{ textDecoration: "none" }}
                        >
                          <Download size={13} />
                        </a>

                        <button
                          type="button"
                          className="toy-btn sm"
                          onClick={() => deletePostcard(pc.id)}
                          title="Delete postcard"
                        >
                          <Trash2 size={13} />
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
