import { useEffect } from "react";
import { IslandScene } from "./world/IslandScene";
import { loadManifestFromPublic } from "./world/CustomAssetLoader";
import { TitleScreen } from "./components/TitleScreen";
import { Hud } from "./components/Hud";
import { DialogueModal } from "./components/DialogueModal";
import { CraftCookModal } from "./components/CraftCookModal";
import { InventoryModal } from "./components/InventoryModal";
import { QuestJournalModal } from "./components/QuestJournalModal";
import { FriendsModal } from "./components/FriendsModal";
import { CabinDecorBar } from "./components/CabinDecorBar";
import { PhotoPostcardModal } from "./components/PhotoPostcardModal";
import { SettingsModal } from "./components/SettingsModal";
import { IslandMapModal } from "./components/IslandMapModal";
import { StoryModal } from "./components/StoryModal";
import { FishingOverlay } from "./components/FishingOverlay";
import { GuestbookModal } from "./components/GuestbookModal";
import { MobileControls } from "./components/MobileControls";

export function App() {
  useEffect(() => {
    void loadManifestFromPublic();
  }, []);

  return (
    <main className="app-root">
      <IslandScene />
      <TitleScreen />
      <Hud />
      <CabinDecorBar />
      <FishingOverlay />
      <MobileControls />
      <DialogueModal />
      <CraftCookModal />
      <InventoryModal />
      <QuestJournalModal />
      <FriendsModal />
      <PhotoPostcardModal />
      <IslandMapModal />
      <StoryModal />
      <GuestbookModal />
      <SettingsModal />
    </main>
  );
}

export default App;
