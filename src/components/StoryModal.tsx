import { useEffect, useState } from "react";
import { BookOpen, Compass, Sparkles, X } from "lucide-react";
import { BASE_ITEMS } from "../data/items";
import { FINALE_STORY, STORY_CHAPTERS, STORY_CHAPTER_LIST } from "../data/story";
import { VILLAGERS } from "../data/villagers";
import { FAST_TRAVEL_SIGNPOSTS, getTerrainHeight } from "../world/terrain";
import { teleportRequestRef } from "../world/sharedRefs";
import { useGameStore } from "../store/useGameStore";
import { cozyAudio } from "../services/audio";
import type { StoryChapterId } from "../types/game";

const CHAPTER_TO_SIGNPOST: Record<StoryChapterId, string> = {
  1: "plaza",
  2: "beach",
  3: "sanctuary",
  4: "plaza",
  5: "spire",
};

export function StoryModal() {
  const activeModal = useGameStore((s) => s.activeModal);
  const story = useGameStore((s) => s.story);
  const dismissStoryModal = useGameStore((s) => s.dismissStoryModal);
  const toggleFestival = useGameStore((s) => s.toggleFestival);
  const pushToast = useGameStore((s) => s.pushToast);

  const [selectedTab, setSelectedTab] = useState<StoryChapterId | "finale">(story.chapter);

  useEffect(() => {
    if (activeModal === "story") {
      setSelectedTab(story.pendingStoryModal ?? (story.completedChapters.length >= 5 ? "finale" : story.chapter));
    }
  }, [activeModal, story.pendingStoryModal, story.chapter, story.completedChapters.length]);

  if (activeModal !== "story") return null;

  const isFinale = selectedTab === "finale";
  const chapterDef = !isFinale ? STORY_CHAPTERS[selectedTab] : STORY_CHAPTERS[5];
  const isChapterDone = !isFinale && story.completedChapters.includes(chapterDef.id);
  const speaker = VILLAGERS[chapterDef.speakerId];

  const handleQuickTravelNear = () => {
    if (isFinale) return;
    const signId = CHAPTER_TO_SIGNPOST[chapterDef.id];
    const sign = FAST_TRAVEL_SIGNPOSTS.find((s) => s.id === signId) ?? FAST_TRAVEL_SIGNPOSTS[0];
    const gy = Math.max(sign.spawn[1], getTerrainHeight(sign.spawn[0], sign.spawn[2]));
    teleportRequestRef.current = {
      x: sign.spawn[0],
      y: gy,
      z: sign.spawn[2],
      label: sign.name,
    };
    cozyAudio.playTeleport();
    pushToast(`Traveled near Chapter ${chapterDef.id} (${sign.name})!`, "sky");
    dismissStoryModal();
  };

  return (
    <div className="modal-backdrop" onClick={dismissStoryModal}>
      <div className="modal-panel" style={{ width: "min(820px, 100%)" }} onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <h2 className="modal-title">
            <BookOpen size={22} color="var(--coral)" />
            <span>The Legend of the Sleeping Star-Lantern</span>
          </h2>
          <button
            type="button"
            className="modal-close-btn"
            onClick={dismissStoryModal}
            aria-label="Close Story"
          >
            <X size={18} />
          </button>
        </div>

        <div className="modal-body">
          <div className="story-bell-strip">
            {STORY_CHAPTER_LIST.map((ch) => {
              const lit = story.awakenedBells.includes(ch.bellId);
              const selected = selectedTab === ch.id;
              return (
                <button
                  key={ch.id}
                  type="button"
                  className={`story-bell-pill ${lit ? "lit" : ""} ${selected ? "active" : ""}`}
                  onClick={() => setSelectedTab(ch.id)}
                >
                  <span>{ch.bellEmoji}</span>
                  <span>
                    Ch.{ch.id} {ch.bellName.replace(" Bell", "")}
                  </span>
                </button>
              );
            })}
            {story.completedChapters.length >= 5 && (
              <button
                type="button"
                className={`story-bell-pill lit ${selectedTab === "finale" ? "active" : ""}`}
                onClick={() => setSelectedTab("finale")}
              >
                <span>🏮</span>
                <span>Finale</span>
              </button>
            )}
          </div>

          {isFinale ? (
            <div className="story-chapter-box finale">
              <div className="story-chapter-meta">
                <span className="pill-badge">{FINALE_STORY.subtitle}</span>
                <span>🏮 Harmony Restored: 5 / 5 Bells</span>
              </div>
              <h3>{FINALE_STORY.title}</h3>
              <p className="story-narrative">{FINALE_STORY.body}</p>
              <div style={{ display: "flex", gap: 10, flexWrap: "wrap", marginTop: 12 }}>
                <button type="button" className="toy-btn primary" onClick={toggleFestival}>
                  <Sparkles size={16} />
                  <span>
                    {story.festivalActive
                      ? "End Starlight Lantern Festival"
                      : "Start Starlight Lantern Festival"}
                  </span>
                </button>
                <button type="button" className="toy-btn" onClick={dismissStoryModal}>
                  Continue Exploring
                </button>
              </div>
            </div>
          ) : (
            <div className="story-chapter-box">
              <div className="story-chapter-meta">
                <span className="speaker-chip" style={{ backgroundColor: speaker.accentColor }}>
                  {speaker.name} · {speaker.title}
                </span>
                <span className="pill-badge">
                  {chapterDef.bellEmoji} {chapterDef.bellName}{" "}
                  {isChapterDone ? "Awakened ✓" : "Sleeping"}
                </span>
              </div>

              <h3>
                Chapter {chapterDef.id}: {chapterDef.title}
              </h3>

              <p className="story-narrative">
                {isChapterDone ? chapterDef.completionText : chapterDef.introText}
              </p>

              <div className="story-objective-box">
                <strong>{isChapterDone ? "Chapter Complete:" : "Current Objective:"}</strong>
                <span>{chapterDef.objectiveSummary}</span>
              </div>

              <div className="story-rewards-row">
                <span style={{ fontSize: 13, fontWeight: 700, opacity: 0.8 }}>Bell Rewards:</span>
                {chapterDef.rewardItems.map((r) => {
                  const item = BASE_ITEMS[r.itemId];
                  return (
                    <span key={r.itemId} className="item-pill">
                      {item?.emoji ?? "🎁"} {r.count}× {item?.name ?? r.itemId}
                    </span>
                  );
                })}
              </div>

              <div style={{ display: "flex", gap: 10, flexWrap: "wrap", marginTop: 14 }}>
                {!isChapterDone && (
                  <button type="button" className="toy-btn sky" onClick={handleQuickTravelNear}>
                    <Compass size={16} />
                    <span>Quick Travel Near Objective</span>
                  </button>
                )}
                <button type="button" className="toy-btn primary" onClick={dismissStoryModal}>
                  Continue Adventure
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
