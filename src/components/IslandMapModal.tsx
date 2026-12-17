import { useEffect, useState } from "react";
import { Compass, MapPin, X } from "lucide-react";
import { VILLAGER_LIST } from "../data/villagers";
import { FAST_TRAVEL_SIGNPOSTS, STORY_BELLS, getTerrainHeight } from "../world/terrain";
import { playerPosRef, teleportRequestRef, villagerLivePosRef } from "../world/sharedRefs";
import { useGameStore } from "../store/useGameStore";
import { cozyAudio } from "../services/audio";
import type { VillagerId } from "../types/game";

export function IslandMapModal() {
  const activeModal = useGameStore((s) => s.activeModal);
  const setActiveModal = useGameStore((s) => s.setActiveModal);
  const awakenedBells = useGameStore((s) => s.story.awakenedBells);
  const activeChapter = useGameStore((s) => s.story.chapter);
  const pushToast = useGameStore((s) => s.pushToast);

  const [playerCoord, setPlayerCoord] = useState<[number, number]>([0, 5.2]);
  const [villagerCoords, setVillagerCoords] = useState<Record<VillagerId, [number, number]>>({
    biscuit: [-5.8, -1.6],
    pip: [3.2, 22.8],
    mallow: [20.5, -18.8],
    clover: [-20.5, -8.5],
    koji: [6.8, -1.5],
  });

  useEffect(() => {
    if (activeModal !== "map") return;
    const sync = () => {
      setPlayerCoord([playerPosRef.current.x, playerPosRef.current.z]);
      setVillagerCoords({
        biscuit: [villagerLivePosRef.biscuit.x, villagerLivePosRef.biscuit.z],
        pip: [villagerLivePosRef.pip.x, villagerLivePosRef.pip.z],
        mallow: [villagerLivePosRef.mallow.x, villagerLivePosRef.mallow.z],
        clover: [villagerLivePosRef.clover.x, villagerLivePosRef.clover.z],
        koji: [villagerLivePosRef.koji.x, villagerLivePosRef.koji.z],
      });
    };
    sync();
    const id = window.setInterval(sync, 250);
    return () => window.clearInterval(id);
  }, [activeModal]);

  if (activeModal !== "map") return null;

  const handleTeleport = (sign: (typeof FAST_TRAVEL_SIGNPOSTS)[number]) => {
    const groundY = Math.max(sign.spawn[1], getTerrainHeight(sign.spawn[0], sign.spawn[2]));
    teleportRequestRef.current = {
      x: sign.spawn[0],
      y: groundY,
      z: sign.spawn[2],
      label: sign.name,
    };
    cozyAudio.playTeleport();
    pushToast(`Whisked away to ${sign.name}!`, "sky");
    setActiveModal(null);
  };

  return (
    <div className="modal-backdrop" onClick={() => setActiveModal(null)}>
      <div className="modal-panel" style={{ width: "min(840px, 100%)" }} onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <h2 className="modal-title">
            <Compass size={22} color="var(--sky-deep)" />
            <span>Mochi Cove Island Map</span>
          </h2>
          <button
            type="button"
            className="modal-close-btn"
            onClick={() => setActiveModal(null)}
            aria-label="Close Map"
          >
            <X size={18} />
          </button>
        </div>

        <div className="modal-body">
          <div className="map-legend-row">
            <span className="map-legend-chip">
              <span className="map-dot player" /> You
            </span>
            <span className="map-legend-chip">
              <span className="map-dot signpost" /> Signpost Teleport
            </span>
            <span className="map-legend-chip">
              <span className="map-dot bell-lit" /> Awakened Bell ({awakenedBells.length}/5)
            </span>
            <span className="map-legend-chip">
              <span className="map-dot villager" /> Living Neighbors
            </span>
          </div>

          <div className="island-map-frame">
            <svg viewBox="-85 -75 170 160" className="island-map-svg" role="img" aria-label="Mochi Cove Map">
              {/* Ocean background */}
              <rect x="-85" y="-75" width="170" height="160" rx="8" fill="#bfefff" />

              {/* Shallow Lagoon Ripples */}
              <circle cx="0" cy="4" r="56" fill="#9ee5f7" opacity="0.55" />

              {/* Wooden Arch Bridges */}
              <line x1="-22" y1="-15" x2="-41" y2="-30" stroke="#c8925a" strokeWidth="3.2" strokeLinecap="round" />
              <line x1="-22" y1="15" x2="-36" y2="27" stroke="#c8925a" strokeWidth="3.2" strokeLinecap="round" />
              <line x1="25" y1="-10" x2="45" y2="-16" stroke="#c8925a" strokeWidth="3.2" strokeLinecap="round" />

              {/* Sakura Sanctuary NW */}
              <ellipse cx="-50" cy="-38" rx="18" ry="15" fill="#f7c8d9" stroke="#f0a2bf" strokeWidth="1.5" />
              <text x="-50" y="-49" textAnchor="middle" fontSize="4.6" fontWeight="700" fill="#6b3e52">
                Sakura Sanctuary
              </text>

              {/* Cloudberry Atoll SW */}
              <ellipse cx="-44" cy="34" rx="15" ry="12" fill="#8bd694" stroke="#68b972" strokeWidth="1.5" />
              <text x="-44" y="45" textAnchor="middle" fontSize="4.5" fontWeight="700" fill="#35583a">
                Cloudberry Atoll
              </text>

              {/* Moonrise Spire E */}
              <ellipse cx="56" cy="-18" rx="19" ry="16" fill="#bcb1ea" stroke="#988bd6" strokeWidth="1.5" />
              <text x="56" y="-31" textAnchor="middle" fontSize="4.6" fontWeight="700" fill="#3e3468">
                Moonrise Spire
              </text>

              {/* Central Heart Island */}
              <path
                d="M -28 -20 Q 0 -36 28 -18 Q 34 8 22 25 Q 0 31 -22 24 Q -33 6 -28 -20 Z"
                fill="#9ee091"
                stroke="#f5dfb3"
                strokeWidth="3"
              />
              {/* Mochi Plaza Circle */}
              <circle cx="0" cy="2" r="9.5" fill="#f6e9d5" stroke="#dec9a8" strokeWidth="1" />
              <text x="0" y="2" textAnchor="middle" fontSize="4.6" fontWeight="700" fill="#5c4338">
                Mochi Plaza
              </text>

              {/* Sunbeam Pier & Starfish Reef Cay */}
              <rect x="-2" y="22" width="4" height="21" rx="1" fill="#d9a973" />
              <ellipse cx="0" cy="56" rx="14" ry="10" fill="#fce4a6" stroke="#edd088" strokeWidth="1.4" />
              <text x="0" y="57.5" textAnchor="middle" fontSize="4.5" fontWeight="700" fill="#6b5030">
                Starfish Reef Cay
              </text>

              {/* Story Bells */}
              {STORY_BELLS.map((bell) => {
                const lit = awakenedBells.includes(bell.id);
                const isNext = !lit && bell.chapter === activeChapter;
                return (
                  <g key={bell.id} transform={`translate(${bell.pos[0]}, ${bell.pos[2]})`}>
                    <circle
                      r={isNext ? 3.2 : 2.2}
                      fill={lit ? "#ffe066" : isNext ? "#ff9e8e" : "#cfc4b8"}
                      stroke="#5c4338"
                      strokeWidth="0.7"
                    />
                  </g>
                );
              })}

              {/* Villagers (live positions) */}
              {VILLAGER_LIST.map((v) => {
                const [vx, vz] = villagerCoords[v.id] ?? [v.homePos[0], v.homePos[2]];
                return (
                  <g key={v.id} transform={`translate(${vx}, ${vz})`}>
                    <circle r="2.7" fill={v.accentColor} stroke="#ffffff" strokeWidth="0.9" />
                    <text y="0.9" textAnchor="middle" fontSize="3.2" fontWeight="800" fill="#ffffff">
                      {v.name[0]}
                    </text>
                  </g>
                );
              })}

              {/* Fast Travel Signposts (clickable) */}
              {FAST_TRAVEL_SIGNPOSTS.map((sign) => (
                <g
                  key={sign.id}
                  transform={`translate(${sign.pos[0]}, ${sign.pos[2]})`}
                  onClick={() => handleTeleport(sign)}
                  style={{ cursor: "pointer" }}
                >
                  <circle r="4.2" fill={sign.accentColor} opacity="0.28" />
                  <circle r="2.3" fill={sign.accentColor} stroke="#3b2b23" strokeWidth="0.8" />
                </g>
              ))}

              {/* Player Marker */}
              <g transform={`translate(${playerCoord[0]}, ${playerCoord[1]})`}>
                <circle r="4.8" fill="#7cc9f7" opacity="0.35" />
                <circle r="2.8" fill="#ffffff" stroke="#3b9be8" strokeWidth="1.2" />
              </g>
            </svg>
          </div>

          <h3 className="section-label">Fast-Travel Signposts</h3>
          <div className="map-signpost-grid">
            {FAST_TRAVEL_SIGNPOSTS.map((sign) => (
              <button
                key={sign.id}
                type="button"
                className="map-signpost-card"
                onClick={() => handleTeleport(sign)}
              >
                <span className="map-sign-badge" style={{ backgroundColor: sign.accentColor }}>
                  <MapPin size={15} color="#fff" />
                </span>
                <span className="map-sign-info">
                  <strong>{sign.name}</strong>
                  <small>{sign.subtitle}</small>
                </span>
                <span className="toy-btn sm sky">Travel</span>
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
