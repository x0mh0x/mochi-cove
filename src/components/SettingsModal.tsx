import { useState } from "react";
import {
  Box,
  CheckCircle2,
  Download,
  Eye,
  EyeOff,
  RotateCcw,
  Settings,
  Sparkles,
  Upload,
  X,
} from "lucide-react";
import { useGameStore } from "../store/useGameStore";
import { verifyGeminiKey } from "../services/gemini";

const ASSET_SLOTS: Array<{ id: string; label: string; hint: string }> = [
  { id: "bakery", label: "Mochi Bakery Cottage", hint: "Building prop (~4 units wide)" },
  { id: "lighthouse", label: "Sunbeam Lighthouse", hint: "Tower prop (~8 units tall)" },
  { id: "biscuit", label: "Biscuit (Otter Baker)", hint: "Villager character (~1.8 units tall)" },
  { id: "pip", label: "Pip (Surf Frog)", hint: "Villager character (~1.8 units tall)" },
  { id: "mallow", label: "Mallow (Red Panda)", hint: "Villager character (~1.8 units tall)" },
  { id: "clover", label: "Clover (Woods Bunny)", hint: "Villager character (~1.8 units tall)" },
  { id: "koji", label: "Koji (Carpenter Shiba)", hint: "Villager character (~1.8 units tall)" },
  { id: "palm_tree", label: "Coastal Palm Tree", hint: "Foliage prop (~3 units tall)" },
  { id: "sakura_tree", label: "Sakura Puff Tree", hint: "Foliage prop (~3.5 units tall)" },
  { id: "cinnapup", label: "Cloud Pup Hero", hint: "Playable hero character (~1.7 units tall)" },
  { id: "craft_gazebo", label: "Craft Gazebo", hint: "Workbench pavilion (~4 units wide)" },
  { id: "observatory", label: "Starlight Observatory", hint: "Peak telescope gazebo (~3.8 units wide)" },
  { id: "sakura_arch", label: "Sakura Sanctuary Arch", hint: "Pink torii blossom arch (~4.2 units tall)" },
  { id: "picnic_pavilion", label: "Cloudberry Picnic Pavilion", hint: "Cozy coastal pavilion (~3.6 units wide)" },
  { id: "fountain", label: "Mochi Plaza Fountain", hint: "Centerpiece plaza fountain (~3.4 units wide)" },
  { id: "picnic_table", label: "Pastel Picnic Table", hint: "Cabin decor furniture (~1.4 units wide)" },
  { id: "blossom_pergola", label: "Blossom Pergola", hint: "Cabin decor trellis (~1.8 units tall)" },
  { id: "hot_tub", label: "Cedar Yuzu Hot Tub", hint: "Cabin decor soak tub (~1.8 units wide)" },
  { id: "mochi_plushie", label: "Cloud Pup Plushie", hint: "Cabin decor giant plushie (~1 unit tall)" },
  { id: "signpost", label: "Fast-Travel Signpost", hint: "Island directional signpost (~1.9 units tall)" },
  { id: "star_lantern", label: "Star-Lantern Topper", hint: "Story bell shrine star lantern (~1.5 units tall)" },
];

export function SettingsModal() {
  const activeModal = useGameStore((s) => s.activeModal);
  const aiSettings = useGameStore((s) => s.aiSettings);
  const customGlbOverrides = useGameStore((s) => s.customGlbOverrides);
  const manifestAssets = useGameStore((s) => s.manifestAssets);

  const setActiveModal = useGameStore((s) => s.setActiveModal);
  const returnToTitle = useGameStore((s) => s.returnToTitle);
  const setAiSettings = useGameStore((s) => s.setAiSettings);
  const setCustomGlbOverride = useGameStore((s) => s.setCustomGlbOverride);
  const exportSaveJson = useGameStore((s) => s.exportSaveJson);
  const importSaveJson = useGameStore((s) => s.importSaveJson);
  const resetSave = useGameStore((s) => s.resetSave);
  const pushToast = useGameStore((s) => s.pushToast);

  const [tab, setTab] = useState<"ai" | "assets" | "save">("ai");
  const [showKey, setShowKey] = useState(false);
  const [verifying, setVerifying] = useState(false);
  const [verifyMsg, setVerifyMsg] = useState<string | null>(null);
  const [confirmReset, setConfirmReset] = useState(false);

  if (activeModal !== "settings") return null;

  const handleVerifyKey = async () => {
    if (!aiSettings.apiKey.trim()) {
      setVerifyMsg("Paste your Google AI Studio Gemini API key first.");
      return;
    }
    setVerifying(true);
    setVerifyMsg(null);
    const res = await verifyGeminiKey(aiSettings.apiKey);
    setVerifying(false);
    if (res.ok) {
      setAiSettings({
        verified: true,
        enabled: true,
        verifiedModels: res.models,
      });
      setVerifyMsg(`Verified! Found ${res.models.length} Gemini models. Live AI villagers enabled!`);
      pushToast("Gemini AI Live enabled!", "mint");
    } else {
      setAiSettings({ verified: false });
      setVerifyMsg(`Verification failed: ${res.error}`);
    }
  };

  const handleGlbFile = (slotId: string, file: File | undefined) => {
    if (!file) return;
    const prev = customGlbOverrides[slotId];
    if (prev) URL.revokeObjectURL(prev);
    const url = URL.createObjectURL(file);
    setCustomGlbOverride(slotId, url);
    pushToast(`Loaded 3D model for ${slotId}!`, "sky");
  };

  const handleExportSave = () => {
    const json = exportSaveJson();
    const blob = new Blob([json], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `mochi-cove-save-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleImportSave = (file: File | undefined) => {
    if (!file) return;
    void file.text().then((txt) => {
      const ok = importSaveJson(txt);
      if (!ok) pushToast("Invalid save file format.", "coral");
    });
  };

  const defaultTextModels = Array.from(
    new Set([
      "gemini-3.8-flash",
      "gemini-4-hydrogen",
      "gemini-3.5-flash-lite",
      ...aiSettings.verifiedModels.filter((m) => !m.includes("image") && !m.includes("tts")),
    ]),
  ).slice(0, 12);

  return (
    <div className="modal-backdrop" onClick={() => setActiveModal(null)}>
      <div className="modal-panel" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <h2 className="modal-title">
            <Settings size={20} color="var(--ink)" />
            <span>AI &amp; Colab Asset Studio</span>
          </h2>
          <button
            type="button"
            className="modal-close-btn"
            onClick={() => setActiveModal(null)}
            aria-label="Close settings"
          >
            <X size={18} />
          </button>
        </div>

        <div className="modal-body">
          <div className="tab-bar">
            <button
              type="button"
              className={`tab-btn ${tab === "ai" ? "active" : ""}`}
              onClick={() => setTab("ai")}
            >
              <Sparkles size={14} style={{ marginRight: 4, verticalAlign: -2 }} />
              Gemini AI (BYOK)
            </button>
            <button
              type="button"
              className={`tab-btn ${tab === "assets" ? "active" : ""}`}
              onClick={() => setTab("assets")}
            >
              <Box size={14} style={{ marginRight: 4, verticalAlign: -2 }} />
              Colab 3D Assets
            </button>
            <button
              type="button"
              className={`tab-btn ${tab === "save" ? "active" : ""}`}
              onClick={() => setTab("save")}
            >
              Save Backup
            </button>
          </div>

          {tab === "ai" && (
            <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
              <div className="item-tile">
                <div className="item-name">Bring Your Own Gemini API Key (Google AI Pro Credits)</div>
                <div className="item-desc">
                  Use your <strong>$10/month Google AI Pro Gemini API credits</strong> from Google AI
                  Studio to unlock unscripted villager memory &amp; gossip, dynamic quests,
                  experimental cooking, and painted Postcard illustrations.
                  <br />
                  <strong>Privacy guarantee:</strong> Your key is stored{" "}
                  <em>only in your browser&apos;s localStorage</em> and forwarded statelessly over
                  HTTPS through <code>/api/gemini</code> — never stored or logged on any server.
                </div>
              </div>

              <div>
                <label className="title-label" htmlFor="gemini-api-key-input">
                  Gemini API Key
                </label>
                <div style={{ display: "flex", gap: 8 }}>
                  <input
                    id="gemini-api-key-input"
                    type={showKey ? "text" : "password"}
                    className="cozy-input"
                    value={aiSettings.apiKey}
                    onChange={(e) =>
                      setAiSettings({ apiKey: e.target.value, verified: false })
                    }
                    placeholder="AIza..."
                    autoComplete="off"
                  />
                  <button
                    type="button"
                    className="toy-btn sm"
                    onClick={() => setShowKey((s) => !s)}
                    title={showKey ? "Hide key" : "Show key"}
                  >
                    {showKey ? <EyeOff size={16} /> : <Eye size={16} />}
                  </button>
                </div>
              </div>

              <div style={{ display: "flex", gap: 10, alignItems: "center", flexWrap: "wrap" }}>
                <button
                  type="button"
                  className="toy-btn mint sm"
                  disabled={verifying}
                  onClick={() => void handleVerifyKey()}
                >
                  <CheckCircle2 size={15} />
                  <span>{verifying ? "Verifying..." : "Verify Key & Enable AI"}</span>
                </button>

                <label style={{ display: "inline-flex", alignItems: "center", gap: 7, fontSize: 13.5, fontWeight: 700 }}>
                  <input
                    type="checkbox"
                    checked={aiSettings.enabled}
                    onChange={(e) => setAiSettings({ enabled: e.target.checked })}
                  />
                  <span>Enable AI Features</span>
                </label>
              </div>

              {verifyMsg && (
                <div className="item-tile" style={{ padding: "9px 12px" }}>
                  <div style={{ fontSize: 13, fontWeight: 700 }}>{verifyMsg}</div>
                </div>
              )}

              <div className="cozy-grid">
                <div>
                  <label className="title-label" htmlFor="text-model-select">
                    Villager &amp; Quest Model
                  </label>
                  <select
                    id="text-model-select"
                    className="cozy-input"
                    value={aiSettings.textModel}
                    onChange={(e) => setAiSettings({ textModel: e.target.value })}
                  >
                    {defaultTextModels.map((m) => (
                      <option key={m} value={m}>
                        {m}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="title-label" htmlFor="image-model-input">
                    Postcard Image Model
                  </label>
                  <input
                    id="image-model-input"
                    className="cozy-input"
                    value={aiSettings.imageModel}
                    onChange={(e) => setAiSettings({ imageModel: e.target.value })}
                    placeholder="gemini-3.1-flash-image"
                  />
                </div>
              </div>
            </div>
          )}

          {tab === "assets" && (
            <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
              <div className="item-tile">
                <div className="item-name">Google Colab 3D Asset Forge (200 Compute Units/mo)</div>
                <div className="item-desc">
                  Run <code>colab/mochi_cove_asset_forge.ipynb</code> on a Google Colab L4 or A100
                  GPU to generate custom pastel clay <code>.glb</code> models via Hunyuan3D-2,
                  save them to your 5 TB Google Drive, and drop any <code>.glb</code> below to
                  preview it live on the island!
                </div>
              </div>

              {ASSET_SLOTS.map((slot) => {
                const hasOverride = Boolean(customGlbOverrides[slot.id]);
                const hasManifest = Boolean(
                  manifestAssets.props[slot.id] ?? manifestAssets.villagers[slot.id],
                );
                return (
                  <div
                    key={slot.id}
                    className={`asset-slot-row ${hasOverride || hasManifest ? "loaded" : ""}`}
                    onDragOver={(e) => e.preventDefault()}
                    onDrop={(e) => {
                      e.preventDefault();
                      handleGlbFile(slot.id, e.dataTransfer.files[0]);
                    }}
                  >
                    <div>
                      <div className="item-name">{slot.label}</div>
                      <div className="item-desc">
                        Slot: <code>{slot.id}</code> · {slot.hint}
                        {hasOverride
                          ? " · Live .glb preview active!"
                          : hasManifest
                            ? " · Loaded from manifest.json"
                            : " · Using procedural 3D"}
                      </div>
                    </div>

                    <div style={{ display: "flex", gap: 6 }}>
                      <label className="toy-btn sm" style={{ cursor: "pointer" }}>
                        <Upload size={13} />
                        <span>Load .glb</span>
                        <input
                          type="file"
                          accept=".glb,.gltf"
                          hidden
                          onChange={(e) => handleGlbFile(slot.id, e.target.files?.[0])}
                        />
                      </label>
                      {hasOverride && (
                        <button
                          type="button"
                          className="toy-btn sm"
                          onClick={() => setCustomGlbOverride(slot.id, null)}
                        >
                          Revert
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {tab === "save" && (
            <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
              <div className="item-tile">
                <div className="item-name">Local Island Progress</div>
                <div className="item-desc">
                  All friendships, quests, cabin furniture, inventory, and postcards auto-save in
                  your browser. Export a JSON snapshot anytime before switching devices.
                </div>
              </div>

              <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
                <button
                  type="button"
                  className="toy-btn mint sm"
                  onClick={() => {
                    setActiveModal(null);
                    returnToTitle();
                  }}
                >
                  <Sparkles size={14} />
                  <span>Change Character Look</span>
                </button>

                <button type="button" className="toy-btn sky sm" onClick={handleExportSave}>
                  <Download size={14} />
                  <span>Export Save JSON</span>
                </button>

                <label className="toy-btn sm" style={{ cursor: "pointer" }}>
                  <Upload size={14} />
                  <span>Import Save JSON</span>
                  <input
                    type="file"
                    accept="application/json"
                    hidden
                    onChange={(e) => handleImportSave(e.target.files?.[0])}
                  />
                </label>

                {!confirmReset ? (
                  <button
                    type="button"
                    className="toy-btn sm"
                    onClick={() => setConfirmReset(true)}
                  >
                    <RotateCcw size={14} />
                    <span>Reset Island</span>
                  </button>
                ) : (
                  <button
                    type="button"
                    className="toy-btn primary sm"
                    onClick={() => {
                      resetSave();
                      setConfirmReset(false);
                    }}
                  >
                    Confirm Full Reset?
                  </button>
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
