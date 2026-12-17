import type { RecipeIngredient, StoryChapterId, VillagerId } from "../types/game";

export interface StoryChapterDef {
  id: StoryChapterId;
  title: string;
  bellId: "hearth" | "tide" | "blossom" | "breeze" | "starlight";
  bellName: string;
  bellEmoji: string;
  speakerId: VillagerId;
  beaconPos: [number, number];
  introText: string;
  objectiveSummary: string;
  completionText: string;
  rewardItems: RecipeIngredient[];
}

export const STORY_CHAPTERS: Record<StoryChapterId, StoryChapterDef> = {
  1: {
    id: 1,
    title: "Warmth of the First Hearth",
    bellId: "hearth",
    bellName: "Hearth Bell",
    bellEmoji: "🔔",
    speakerId: "biscuit",
    beaconPos: [-8.5, -2.5],
    introText:
      "Long ago, a golden ribbon of starlight arched across Mochi Cove—kept bright by five Harmony Bells. When a sleepy sea mist hushed the bells, the island fell quiet. As Cloud Pup drifts down onto Mochi Plaza, Biscuit waves from the Bakery: 'The Hearth Bell misses the smell of warm pastries! Help me bake any treat at the Mochi Oven to wake the first chime.'",
    objectiveSummary: "Visit Biscuit's Mochi Bakery Oven and bake any treat.",
    completionText:
      "A warm amber chime rings out over Mochi Plaza! The Hearth Bell glows brightly by the fountain, and the island breeze feels softer already.",
    rewardItems: [
      { itemId: "driftwood_lantern", count: 1 },
      { itemId: "sunblossom", count: 2 },
    ],
  },
  2: {
    id: 2,
    title: "Song of the Southern Tide",
    bellId: "tide",
    bellName: "Tide Bell",
    bellEmoji: "🐚",
    speakerId: "pip",
    beaconPos: [0, 42.2],
    introText:
      "Down along Sunbeam Pier, Pip notices shimmering ripples circling Starfish Reef Cay. 'The Tide Bell remembers every splash and silvery fish!' he grins. 'Press 2 to hold your Bamboo Fishing Rod, head to a bubbly fishing spot off the pier or reef, and reel in a catch!'",
    objectiveSummary: "Use your Fishing Rod (press 2, then F or click prompt) at any Fishing Spot to catch 1 fish.",
    completionText:
      "Silver water droplets dance into the sky as the Tide Bell answers the surf with a crisp oceanic chord!",
    rewardItems: [
      { itemId: "coral_pearl", count: 1 },
      { itemId: "coconut_smoothie", count: 1 },
    ],
  },
  3: {
    id: 3,
    title: "Petals of the Forgotten Shrine",
    bellId: "blossom",
    bellName: "Blossom Bell",
    bellEmoji: "🌸",
    speakerId: "clover",
    beaconPos: [-46.2, -41.5],
    introText:
      "Clover hurries in from Whispering Woods, ribbons fluttering: 'Across the northwest arch bridge lies Sakura Sanctuary! The old Wish Bell under the pink archway has been waiting for a gentle paw to ring it. Bring your Critter Net (3) along the blossom path too!'",
    objectiveSummary: "Cross the Sakura Arch Bridge (or open Island Map M) and ring the Blossom Wish Bell at Sakura Sanctuary (-46, -42).",
    completionText:
      "Thousands of pastel cherry petals swirl across the cove as the Blossom Bell chimes, awakening spring winds everywhere!",
    rewardItems: [
      { itemId: "sakura_rug", count: 1 },
      { itemId: "honey_mochi", count: 2 },
    ],
  },
  4: {
    id: 4,
    title: "A Home for Every Heart",
    bellId: "breeze",
    bellName: "Breeze Bell",
    bellEmoji: "🏡",
    speakerId: "koji",
    beaconPos: [-8.5, 7.5],
    introText:
      "Koji taps his carpenter pencil on the cabin blueprints: 'The fourth bell sleeps where neighbors gather. Craft furniture at my Craft Gazebo and decorate Meadow Cabin or Breeze Cabin until your Cozy Score hits 35—our villagers will line up to sign the Cabin Guestbook!'",
    objectiveSummary: "Decorate Meadow Cabin or Breeze Cabin to reach a Cozy Score of 35+.",
    completionText:
      "Warm lantern light spills across the cabin deck, and your neighbors happily ink their memories into the Guestbook as the Breeze Bell rings!",
    rewardItems: [
      { itemId: "mochi_plushie", count: 1 },
      { itemId: "star_shard", count: 2 },
    ],
  },
  5: {
    id: 5,
    title: "Reigniting the Star-Ribbon",
    bellId: "starlight",
    bellName: "Starlight Bell",
    bellEmoji: "✨",
    speakerId: "mallow",
    beaconPos: [61.2, -23.5],
    introText:
      "High atop eastern Moonrise Spire, Mallow points her brass telescope toward the twilight horizon: 'Four bells are singing again! Launch from the Moonrise Glide Arch and flap your ears through at least 3 glowing Cloud Rings—or ring the Grand Star-Lantern Shrine—to ignite the Starlight Lantern Festival!'",
    objectiveSummary: "Launch from Moonrise Spire (58, -26) and glide through 3+ Cloud Rings, or ring the Summit Star-Lantern Bell.",
    completionText:
      "All five Harmony Bells resonate in one breathtaking chord! Golden paper sky lanterns lift above Mochi Cove and meteors shimmer across the night sky.",
    rewardItems: [
      { itemId: "starlight_trophy", count: 1 },
      { itemId: "star_shard", count: 3 },
    ],
  },
};

export const STORY_CHAPTER_LIST: StoryChapterDef[] = [
  STORY_CHAPTERS[1],
  STORY_CHAPTERS[2],
  STORY_CHAPTERS[3],
  STORY_CHAPTERS[4],
  STORY_CHAPTERS[5],
];

export const FINALE_STORY = {
  title: "The Grand Starlight Lantern Festival",
  subtitle: "All 5 Harmony Bells Awakened!",
  body: "Warm sky lanterns drift upward over Mochi Plaza as Biscuit, Pip, Mallow, Clover, and Koji gather around the fountain to celebrate. Keep fishing the coves, catching rare critters, racing Moonrise Glide rings for new best times, painting Gemini postcards, and decorating your island sanctuary!",
};
